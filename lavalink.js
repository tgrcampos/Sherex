import {input} from './busca-musica.js';
import {randomUUID} from 'node:crypto';

export function nodeConfig(env=process.env){
 if(env.LAVALINK_ENABLED!=='true'||!env.LAVALINK_URL||!env.LAVALINK_PASSWORD)return;
 try{
  const u=new URL(env.LAVALINK_URL);
  if(u.protocol!=='https:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash)return;
  return {origin:u.origin,password:env.LAVALINK_PASSWORD};
 }catch{return}
}
export function identifier(arg,opts={}){
 if(opts.attachment||opts.saved?.track&&!opts.saved.track.lava||/^(?:arquivo\b|israel$|hava nagila$|(?:sherex )?funk$)/i.test(arg.trim()))return;
 const parsed=input(arg);
 if(parsed?.s)return 'https://open.spotify.com/track/'+parsed.s;
 if(parsed?.y)return 'https://www.youtube.com/watch?v='+parsed.y;
 if(parsed?.q&&!/https?:|www\.|@|[<>]/i.test(arg))return 'ytmsearch:'+parsed.q;
}
const text=s=>String(s||'').replace(/[<>@*_~\x60\r\n]/g,' ').trim().slice(0,105);
async function api(config,path,signal,body,method=body?'PATCH':'GET',request=fetch){
 const res=await request(config.origin+'/v4/'+path,{
  method,redirect:'error',signal,headers:{Authorization:config.password,'Content-Type':'application/json'},
  body:body?JSON.stringify(body):undefined
 });
 if(!res.ok)throw Error('Lavalink '+res.status);
 return res.status===204?null:res.json();
}
let retryAt=0;
export async function loadRemote(item,signal,config=nodeConfig(),request=fetch){
 if(!config||Date.now()<retryAt)return;
 const id=identifier(item.arg,item.options);
 if(!id)return;
 try{
  const r=await api(config,'loadtracks?identifier='+encodeURIComponent(id),AbortSignal.any([signal,AbortSignal.timeout(2000)]),undefined,'GET',request);
  const list=r.loadType==='track'?[r.data]:r.loadType==='search'?r.data:[];
  const hit=list.find(t=>t?.encoded&&t.info?.title&&!t.info.isStream&&t.info.length>0&&t.info.length<=1200000);
  if(!hit)return;
  const {title,author,length}=hit.info;
  return {encoded:hit.encoded,track:{lava:true,name:[text(title),text(author)].filter(Boolean).join(' · '),duration:Math.round(length/1000)}};
 }catch{if(!signal.aborted)retryAt=Date.now()+30000}
}
function waitFor(signal,subscribe){
 return new Promise((resolve,reject)=>{
  signal.throwIfAborted();
  const abort=()=>finish(null,true);
  const finish=(value,failed=false)=>{
   signal.removeEventListener('abort',abort);
   if(failed)reject(Error('Lavalink indisponível'));else resolve(value);
  };
  signal.addEventListener('abort',abort,{once:true});
  subscribe(finish);
 });
}

// A separate, non-resumable session per guild. Only the voice gateway data goes to the node.
export async function connectNode(guild,room,signal,config=nodeConfig(),Socket,request=fetch){
 if(!config)throw Error('Sem nó');
 Socket??=(await import('ws')).default;
 signal.throwIfAborted();
 const id=guild.id,userId=guild.members.me.id;
 const ws=new Socket(config.origin.replace(/^https:/,'wss:')+'/v4/websocket',{headers:{Authorization:config.password,'User-Id':userId,'Client-Name':'Sherex/6.0'},handshakeTimeout:2500,followRedirects:false,maxPayload:1048576});
 let adapter,session,voice,active,closed=false,joined=false;
 const lifetime=new AbortController();
 const deadline=AbortSignal.any([signal,lifetime.signal,AbortSignal.timeout(5000)]);
 const update=(body,method)=>api(config,'sessions/'+encodeURIComponent(session)+'/players/'+id,AbortSignal.timeout(2500),body,method,request);
 const destroy=()=>{
  if(closed)return;
  closed=true;lifetime.abort();active?.finish('failed');
  if(joined)adapter?.sendPayload({op:4,d:{guild_id:id,channel_id:null,self_deaf:true,self_mute:false}});
  adapter?.destroy();
  ws.terminate();
 };
 const lost=()=>{lifetime.abort();active?.finish('failed')};
 ws.on('close',lost);ws.on('error',lost);
 try{
  session=await waitFor(deadline,finish=>{
   ws.on('message',raw=>{
    let p;try{p=JSON.parse(raw.toString())}catch{return}
    if(p.op==='ready'&&p.sessionId)return finish(p.sessionId);
    if(p.guildId!==id||!active)return;
    if(p.op==='playerUpdate'){
     const position=Math.max(0,Number(p.state?.position)||0);
     if(active.paused||position>active.position)active.last=Date.now();
     active.position=position;
     if(p.state?.connected&&active.position>0)active.started(true);
     return;
    }
    if(p.type==='WebSocketClosedEvent')return active.finish('failed');
    if(p.track?.userData?.key!==active.key)return;
    if(p.type==='TrackEndEvent')active.finish(p.reason==='finished'?'finished':'failed');
    if(['TrackExceptionEvent','TrackStuckEvent'].includes(p.type))active.finish('failed');
   });
  });
  voice=await waitFor(deadline,finish=>{
   let sessionId,endpoint,token;
   const check=()=>{if(sessionId&&endpoint&&token)finish({sessionId,endpoint,token,channelId:room})};
   adapter=guild.voiceAdapterCreator({
    onVoiceStateUpdate(d){if(d.user_id===userId&&d.channel_id===room){sessionId=d.session_id;check()}},
    onVoiceServerUpdate(d){if(d.guild_id===id){endpoint=d.endpoint;token=d.token;check()}},
    destroy
   });
   joined=!!adapter.sendPayload({op:4,d:{guild_id:id,channel_id:room,self_mute:false,self_deaf:true}});
   if(!joined)finish(null,true);
  });
 }catch(e){destroy();throw e}
 let first=true;
 return {
  destroy,get closed(){return closed||lifetime.signal.aborted},
  async pause(paused){
   const current=active;if(!current||closed)return false;
   try{await update({paused});current.paused=paused;current.last=Date.now();return active===current&&!closed}catch{current.finish('failed');return false}
  },
  async play(result,abort){
   if(this.closed||active)throw Error('Nó ocupado');
   abort.throwIfAborted();
   const key=randomUUID();
   let ready,done;
   const started=new Promise(resolve=>ready=resolve);
   const ended=new Promise(resolve=>done=resolve);
   const state=active={key,position:0,last:Date.now(),started:ready,finish(reason){
    if(active!==state)return;
    active=null;clearInterval(watch);abort.removeEventListener('abort',stop);
    ready(reason==='finished');done(reason);
   }};
   const stop=()=>state.finish('cancelled');
   abort.addEventListener('abort',stop,{once:true});
   const watch=setInterval(()=>{if(Date.now()-state.last>16000)state.finish('failed')},2000);
   watch.unref();
   const timer=setTimeout(()=>state.finish('failed'),7500);
   try{
    await update({...(first?{voice}:{}),track:{encoded:result.encoded,userData:{key}},paused:false,position:0});
    first=false;
    if(!await started)throw Error('Sem áudio');
    return {ended,get playbackDuration(){return state.position}};
   }catch(e){state.finish('failed');throw e}finally{clearTimeout(timer)}
  },
  async stop(){if(!this.closed)try{await update({track:{encoded:null}})}catch{lost()}}
 };
}
