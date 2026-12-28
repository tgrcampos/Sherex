import {failures} from './release.js';
import {open} from 'node:fs/promises';
import {pipeline} from 'node:stream/promises';
import {discordLogin} from './discord-login.js';
import {entry} from './directory.js';
import {definitions} from './slash.js';
const slashIndex=definitions.map(({name,description,options})=>['/'+name,description,options.map(x=>x.required?'<'+x.name+'>':'['+x.name+']').join(' ')]).sort(([a],[b])=>a.localeCompare(b));
import {currentBrazil,brazil,chartDetails,preview} from './instants.js';
import {createServer} from 'node:http';
import {randomBytes} from 'node:crypto';
import {readFileSync} from 'node:fs';
const origin='https://sherex-rgk.apps.bot-hosting.cloud';
const panelOrigins=new Set([origin,'https://rgkteam.com.br','https://www.rgkteam.com.br']);
export function dashboard(client,env,get,put,owner,bot,ranking=()=>[],liveAlerts,report=()=>[],release={}){
 const keys=new Map();
 const trend=[];
 const sample=()=>{
  trend.push({memory:Math.round(process.memoryUsage().rss/1048576),ping:client.ws?.ping>=0?Math.round(client.ws.ping):null});
  if(trend.length>60)trend.shift();
 };
 sample();
 const allowed=(g,user)=>owner(user)||!!(get(g).management&&client.guilds.cache.get(g)?.ownerId===user);
 function makeCode(g,c,user){
  if(!allowed(g,user))throw Error('Acesso negado');
  for(const [k,v] of keys)if(v.exp<Date.now()||v.user===user)keys.delete(k);
  const code=randomBytes(10).toString('hex');
  keys.set('Bearer '+code,{g,c,user,once:true,exp:Date.now()+180000});
  return code;
 }
 const oauth=discordLogin(client,origin,allowed,makeCode);
 const count=()=>client.isReady()?client.guilds.cache.size:null;
 const watchers=new Set();
 const publish=()=>{
  if(!watchers.size)return;
  const frame='data: '+JSON.stringify(count())+'\n\n';
  for(const res of watchers)if(!res.destroyed&&!res.writableNeedDrain)res.write(frame);
 };
 for(const event of ['guildCreate','guildDelete','clientReady','shardResume'])client.on?.(event,publish);
 let heartbeat;

 const file=n=>readFileSync(new URL(n,import.meta.url));

 const images=new Map(['sherex-dj.png','sherex-arcade.png','sherex-hero.png','sherex-icons.png','lua.png','som.png','festa.png','medal-1.jpg','medal-2.jpg','medal-3.jpg','site-sherex-logo.jpg','site-sherex-banner.jpg','site-demo-quiz.jpg','sherex-logo.jpg','sherex-banner.jpg','demo-quiz.jpg','demo-forca.jpg','demo-stop.jpg','demo-loja.jpg'].map(n=>['/'+n,n]));
 async function media(req,res,name,type){
  let handle;
  try{
   handle=await open(new URL('./'+name,import.meta.url),'r');
   const {size}=await handle.stat();
   if(res.destroyed)return;
   res.writeHead(200,{'Content-Type':type,'Content-Length':size});
   if(req.method==='HEAD')return res.end();
   await pipeline(handle.createReadStream({autoClose:false}),res);
  }catch(err){
   if(!res.destroyed&&!res.headersSent)res.writeHead(err.code==='ENOENT'?404:500).end();
   else if(!res.destroyed)res.destroy();
  }finally{await handle?.close().catch(()=>{})}
 }
 const server=createServer(async(req,res)=>{
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: https://cdn.discordapp.com/emojis/; media-src 'self'; connect-src 'self'; frame-src https://www.youtube-nocookie.com; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  const send=(status,data='',type='application/json')=>{res.writeHead(status,{'Content-Type':type});res.end(data)};
  try{
   if(req.url.startsWith('/discord/'))return await oauth(req,res,send);
   if(req.method==='GET'||req.method==='HEAD'){
    if(req.url==='/emotes'){
     const items=await release.art?.catalog()||[];
     res.setHeader('Cache-Control','public, max-age=300');
     return send(200,JSON.stringify(items));
    }
    if(req.url==='/ranking-sons')return brazil().then(()=>send(200,JSON.stringify(chartDetails())));
    const sound=req.url.match(/^\/previa\/([a-z0-9_-]{1,180})\.mp3$/i);
    if(sound)return preview(sound[1]).then(bytes=>{
     const size=bytes.length;
     res.setHeader('Accept-Ranges','bytes');
     res.setHeader('Cache-Control','public, max-age=600');
     const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
     let from=0,to=size-1;
     if(range){
      from=Number(range[1]);if(range[2])to=Math.min(to,Number(range[2]));
      if(from>to){res.setHeader('Content-Range','bytes */'+size);return send(416)}
      res.setHeader('Content-Range','bytes '+from+'-'+to+'/'+size);
     }
     res.setHeader('Content-Length',to-from+1);
     send(range?206:200,bytes.subarray(from,to+1),'audio/mpeg');
    },()=>send(404));
    if(req.url==='/bombando')return brazil().then(()=>send(200,JSON.stringify(currentBrazil())));
    const rank=req.url.match(/^\/ranking-geral\?periodo=(semana|mes)$/);
    if(rank)return send(200,JSON.stringify(ranking(null,rank[1])));
    if(req.url==='/servidores'&&req.method==='GET'){
     if(watchers.size>=100)return send(503);
     res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-transform','X-Accel-Buffering':'no'});
     res.write('retry: 10000\ndata: '+JSON.stringify(count())+'\n\n');
     watchers.add(res);
     heartbeat??=setInterval(publish,15000);
     res.once('close',()=>{
      watchers.delete(res);
      if(!watchers.size){clearInterval(heartbeat);heartbeat=null}
     });
     return;
    }
    if(req.url==='/status')return send(200,JSON.stringify({online:client.isReady(),servers:count(),ai:bot?.status()||'desligada',web:true,provider:env.BRAVE_SEARCH_KEY?'Brave':'Mwmbl',minutes:Math.floor(process.uptime()/60)}));
    if(req.url==='/sherex-voz.wav')return media(req,res,'mel.wav','audio/wav');
    if(images.has(req.url)){
      res.setHeader('Cache-Control','public, max-age=3600');
      return media(req,res,images.get(req.url),req.url.endsWith('.png')?'image/png':'image/jpeg');
    }
    if(/^\/(?:sherex\/?)?(?:\?.*)?$/.test(req.url))return send(200,file('./painel.html'),'text/html; charset=utf-8');
    if(req.url==='/sky.css')return send(200,file('./sky.css'),'text/css; charset=utf-8');
    if(req.url==='/locale.js')return send(200,file('./locale.js'),'text/javascript; charset=utf-8');
    if(req.url==='/app.js')return send(200,'const slashIndex='+JSON.stringify(slashIndex)+';\n'+file('./tabuleiro.js').toString('utf8').replace('export function tabuleiro','function tabuleiro')+'\n'+file('./web.js').toString('utf8').replace('/* GUIA_DO_SHEREX */',()=>file('./guia.js').toString('utf8').replace('export const guide','const guide').trim()),'text/javascript; charset=utf-8');
    const match=req.url.match(/^\/som\/([1-9]|1[0-2])$/);
    if(match)return media(req,res,'meme'+match[1]+'.ogg','audio/ogg');
   }
   if(req.method!=='POST'||!panelOrigins.has(req.headers.origin))return send(403);
   const key=req.headers.authorization||'',s=keys.get(key);
   if(!s||s.exp<=Date.now()){keys.delete(key);return send(401)}
   if(req.url==='/logout'&&!s.once){keys.delete(key);return send(204)}
   const {g,c}=s;
   const guild=client.guilds.cache.get(g);
   if(!guild||!guild.channels.cache.has(c))return send(404);
   const master=owner(s.user);
   if(!master&&(!get(g).management||guild.ownerId!==s.user)){keys.delete(key);return send(401)}
   const room=guild.channels.cache.get(c);
   const canPing=!!room.permissionsFor?.(guild.members?.me)?.has('MentionEveryone')&&!!(guild.ownerId===s.user||room.permissionsFor?.(guild.members?.cache?.get(s.user)||s.user)?.has('MentionEveryone'));
   let token;
   if(req.url==='/login'&&s.once){
    keys.delete(key);token=randomBytes(32).toString('hex');
    keys.set('Bearer '+token,{g,c,user:s.user,exp:Date.now()+1800000});
   }else if(s.once)return send(401);

   else if(req.url.startsWith('/dj/')){
    const task=req.url.match(/^\/dj\/(state|pular|pausar|continuar|misturar)(?:\/([\w-]{1,80}))?$/);
    if(!task||!release.remoteDJ)return send(404);
    if(get(g).voice)return send(403);
    const result=await release.remoteDJ(guild,s.user,task[1],task[2]);
    return send(200,JSON.stringify(result));
   }
   else if(req.url==='/directory'){
    if(!master)return send(403);
    const servers=[...client.guilds.cache].map(([id,x])=>({id,name:x.name||'Servidor indisponível',members:x.memberCount??0,available:x.available!==false,invite:entry(x,get)}))
      .sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
    return send(200,JSON.stringify({servers,remaining:s.exp-Date.now()}));
   }
   else if(req.url.startsWith('/lives/')&&liveAlerts){
    const m=req.url.match(/^\/lives\/(twitch|kick)\/([a-z0-9_-]{1,25})\/(addping|add|ativar|pausar|everyone|silencioso|remover)$/);
    if(!m)return send(400);
    if((m[3]==='everyone'||m[3]==='addping')&&!canPing)return send(403);
    if(!room.permissionsFor(guild.members.me)?.has(['ViewChannel','SendMessages'])&&m[3].startsWith('add'))return send(403);
    try{if(!await liveAlerts.panel(g,c,m[1],m[2],m[3],canPing))return send(409)}catch{return send(422)}
   }
   else if(req.url!=='/state'){
    const match=req.url.match(/^\/set\/(auto|bday|voice|pause|fun|talk|notices|management)\/(0|1)$/);
    if(!match)return send(404);
    const [,name,flag]=match,f=get(g);
    if(name==='management'&&!master)return send(403);
    if(name==='management'){
     f.management=flag==='1';
     if(!f.management)for(const [id,session] of keys)if(session.g===g&&!owner(session.user))keys.delete(id);
    }else if(['auto','bday'].includes(name))f[name]=flag==='1'?c:null;else f[name]=flag==='0';
    f.log=[{time:Date.now(),event:name+' '+(flag==='1'?'on':'off')},...(f.log||[])].slice(0,25);
    put(g,f);
   }
   const f=get(g);
   const state={notices:!f.notices,management:!!f.management,talk:!f.talk,auto:f.auto!==null,bday:!!f.bday,voice:!f.voice,pause:!f.pause,fun:!f.fun};
   const channel=id=>guild.channels.cache.get(id)?.name||'canal indisponível';
   send(200,JSON.stringify({token,remaining:Math.max(0,(token?keys.get('Bearer '+token):s).exp-Date.now()),master,canPing,trend,failures:failures(g),metrics:release.performanceReport?.(g),activity:report(g),guard:!!f.guard,autocall:!!f.lobby,lives:liveAlerts?.rows(g,c)||[],state,ranks:{semana:ranking(g,'semana'),mes:ranking(g,'mes')},log:f.log||[],memory:Math.round(process.memoryUsage().rss/1048576),latency:client.ws?.ping,guild:guild.name,online:client.isReady(),channel:channel(c),auto:f.auto===undefined?'canais com participantes':channel(f.auto),bday:channel(f.bday),members:guild.memberCount}));
  }catch{send(500)}
 });
 let sampler;
 server.on('listening',()=>{sampler=setInterval(sample,30000);sampler.unref()});
 server.on('close',()=>clearInterval(sampler));
 server.on('error',e=>console.warn('Painel web '+e.code));
 if(env.SERVER_PORT)server.listen(Number(env.SERVER_PORT),'0.0.0.0',()=>console.log('Painel web pronto | Bombando Brasil'));
 return {server,issue(g,c,user){
  const code=makeCode(g,c,user);
  return 'Acesse <'+origin+'> e cole o código privado de uso único em até 3 minutos.\n\`'+code+'\`\nNão compartilhe. A sessão dura 30 minutos.';
 }};
}


