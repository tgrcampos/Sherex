function finishGroup(s,live){
 if(!live)return;
 live.off?.();live.clear();
 if(s.group===live)s.group=null;
 if(!s.stop&&s.conn?.joinConfig&&!s.conn.joinConfig.selfDeaf)s.conn.rejoin({selfDeaf:true});
}
import {recommend} from './sources.js';
import {nodeConfig,identifier,loadRemote,connectNode} from './lavalink.js';
import {measure} from './release.js';
import {group} from './voice-group.js';
import {playback,unavailable} from './radio.js';
import {speechParts,waitForNext,staysInVoice} from './parts.js';
import {pickSound,onlineSounds,searchLink} from './effects.js';
import {Transform,Readable} from 'node:stream';
import {instant,instantChoices,scare} from './instants.js';
import {speak} from './sounds.js';
import {answer} from './listen.js';
import {ChannelType,PermissionFlagsBits as P} from 'discord.js';
import {joinVoiceChannel,createAudioPlayer,createAudioResource,StreamType,AudioPlayerStatus as A,VoiceConnectionStatus as V,entersState} from '@discordjs/voice';
import {fileURLToPath} from 'node:url';

export function voiceTitle(name){
 const clean=String(name||'').split(/\r?\n/)[0]
  .replace(/\s*(?:·\s*(?:SoundCloud|YouTube(?: Music)?|Audius)|\(Audius\))\s*$/i,'')
  .replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F\u200D]/gu,'')
  .replace(/\s+/g,' ').trim();
 return Array.from(clean||'Música').slice(0,120).join('');
}
const sessions=new Map();
export async function remoteDJ(guild,user,action='state',key=''){
 const s=sessions.get(guild.id),member=guild.members.cache.get(user);
 if(!s||s.stop||!member||member.voice?.channelId!==s.room)return {connected:false};
 if(action!=='state'){
  if(!['pausar','continuar','pular','misturar'].includes(action)||!s.song||s.song.key!==key)return {changed:true};
  const result=await call({guildId:guild.id,guild,member},action==='misturar'?'fila':action,action==='misturar'?'misturar':'',undefined,process.env,{trackKey:key});
  return {message:result||'Faixa pulada.'};
 }
 return {connected:true,key:s.song?.key||null,title:s.now||'',paused:!!s.paused,
  elapsed:Math.floor((s.resource?.playbackDuration||0)/1000+(s.offset||0)),duration:s.duration||0,
  queue:s.queue.filter(x=>x.cmd==='play').map(x=>x.label)};
}
const updates=new Map();
// Preserve Discord status order without blocking audio on REST rate limits.
export function updateNote(room,send){
 const job=(updates.get(room)||Promise.resolve()).then(send).catch(()=>false);
 updates.set(room,job);
 job.finally(()=>{if(updates.get(room)===job)updates.delete(room)});
 return job;
}
const recentTracks=new Map();
const forget=key=>{clearTimeout(recentTracks.get(key)?.timer);recentTracks.delete(key)};
export function prepareTrack(item,resolve=playback){
 const ctrl=new AbortController();
 const request=item.arg.trim();
 const canonical=/https?:|spotify:/i.test(request)?request:request.replace(/\s+/g,' ').toLowerCase();
 const key=!item.options.saved&&!item.options.attachment&&item.scope&&JSON.stringify([item.scope,canonical,item.options.djVolume||100]);
 const cached=key&&recentTracks.get(key);
 if(cached)return {ctrl,promise:Promise.resolve({track:cached.track,source:Readable.from(cached.blocks,{objectMode:false})})};
 const promise=resolve(item.arg,item.options,ctrl.signal).then(result=>{
  if(!result||typeof result.source==='string')return result;
  const raw=result.source;
  const blocks=[];
  let bytes=0;
  const audio=new Transform({highWaterMark:512*1024,
   transform(chunk,_,done){
    bytes+=chunk.length;
    if(key&&(result.track.publicLink||result.track.audius)&&bytes<=4000000)blocks.push(chunk);
    else blocks.length=0;
    done(null,chunk);
   },
   flush(done){
    if(blocks.length&&!ctrl.signal.aborted){
     const tail=Buffer.concat(blocks.slice(-3)),pos=tail.lastIndexOf('OggS');
     if(pos>=0&&tail.length>=pos+27&&(tail[pos+5]&4)&&Number(tail.readBigInt64LE(pos+6))/48000>=result.track.duration-1){
      if(recentTracks.size>=2)forget(recentTracks.keys().next().value);
      forget(key);
      const timer=setTimeout(()=>forget(key),300000);
      timer.unref();recentTracks.set(key,{blocks,track:result.track,timer});
     }
    }
    done();
   }
  });
  raw.on('error',()=>audio.end());
  raw.once('close',()=>{if(!raw.readableEnded&&!audio.destroyed&&!audio.writableEnded)audio.end()});
  ctrl.signal.addEventListener('abort',()=>{raw.destroy();audio.destroy()},{once:true});
  raw.pipe(audio);
  return {...result,source:audio};
 }).catch(()=>null);
 return {ctrl,promise};
}
export function prepareDJ(item,remote,prepare=prepareTrack,load=loadRemote){
 const local=item.options.saved?.track?.lava?{...item,options:{...item.options,saved:undefined}}:item;
 if(!remote||!identifier(item.arg,item.options))return prepare(local);
 const ctrl=new AbortController();
 const promise=(async()=>{
  const hit=await load(item,ctrl.signal).catch(()=>null);
  if(ctrl.signal.aborted)return null;
  if(hit)return hit;
  const job=prepare(local);
  ctrl.signal.addEventListener('abort',()=>job.ctrl.abort(),{once:true});
  return job.promise;
 })().catch(()=>null);
 return {ctrl,promise};
}
export function ahead(s,prepare=item=>prepareDJ(item,s.useNode)){
 const next=s.queue[0];
 if(s.warm&&s.warm!==next){s.warm.load.ctrl.abort();delete s.warm.load;s.warm=null}
 if(!s.stop&&s.song&&next?.cmd==='play'&&!next.load){
  const job=next.load=prepare(next);s.warm=next;
  // A transient miss during prefetch must not discard a queued request.
  job.promise.then(result=>{
   if(!result&&s.warm===next&&next.load===job){
    s.warm=null;delete next.load;job.ctrl.abort();
   }
  });
 }
}
// Playback duration advances only when the Discord player consumes audio.
export async function waitForAudio(s,resource,signal,wait=entersState,clock=Date.now){
 const controller=new AbortController();
 let position=resource.playbackDuration,last=clock();
 const check=setInterval(()=>{
  if(signal.aborted||s.stop||s.skip)return;
  if(s.paused||s.recovering||resource.playbackDuration!==position){
   position=resource.playbackDuration;last=clock();
  }else if(clock()-last>=8000){
   clearInterval(check);
   s.player.stop(true);
  }
 },1000);
 try{
  await wait(s.player,A.Idle,AbortSignal.any([signal,controller.signal]));
 }catch(e){if(!signal.aborted)throw e}
 finally{clearInterval(check);controller.abort()}
}
export const interrupted=(track,elapsed)=>!!(track.publicLink||track.audius)&&track.duration>0&&Number.isFinite(elapsed)&&elapsed+3<track.duration;
// Preserve soft consonants. Allow Discord to open the voice path before the first sample.
export function speechStart(stream){
 if(!stream?.[Symbol.asyncIterator])return stream;
 return Readable.from((async function*(){
  yield Buffer.alloc(3840*9);
  yield* stream;
 })(),{objectMode:false});
}
const prepareSpeech=async(part,options,first=false)=>{
 const start=Date.now();
 try{const stream=await speak(part,false,options);if(first)measure(options.metricsGuild,'fala',start,true);return {stream:first?speechStart(stream):stream}}
 catch(error){if(first)measure(options.metricsGuild,'fala',start,false);return {error}}
};
function startSpeech(speech,options){
   const limit=options.voiceTurn?136:100;
   // Preserve short clauses instead of breaking a long sentence mid-phrase.
   const parts=speech?speechParts(speech,limit,!options.voiceTurn):[null];
   if(speech){
    for(let j=1;j<parts.length;){
     if(!options.voiceTurn&&j===1&&speech.length>limit&&parts[0].length>=35){j++;continue}
     if((parts[j-1]+' '+parts[j]).length<=limit)parts.splice(j-1,2,parts[j-1]+' '+parts[j]);
     else j++;
    }
   }
   return {parts,first:parts.length?prepareSpeech(parts[0],options,true):null};
}

const prepareMeme=id=>instant(id).catch(()=>null);
const warm=new Map();
function nextMeme(id){
 const saved=warm.get(id);
 warm.delete(id);
 if(saved){
  clearTimeout(saved.timer);
  if(saved.ready){console.log('Meme em memória · início imediato');return saved.ready}
  return saved.clip.then(result=>result||prepareMeme(id));
 }
 return prepareMeme(id);
}
export function warmUp(id){
 if(!id||warm.has(id)||warm.size>=2)return;
 const entry={};
 entry.timer=setTimeout(()=>warm.delete(id),180000);
 entry.timer.unref();
 warm.set(id,entry);
 entry.clip=prepareMeme(id).then(clip=>{
  if(!clip&&warm.get(id)===entry){clearTimeout(entry.timer);warm.delete(id)}
  entry.ready=clip;
  if(clip)console.log('Meme pronto em memória');
  return clip;
 });
}
export function initializeMemes(client){
 client.on('voiceStateUpdate',(old,next)=>{
  if(next.channelId&&!next.member?.user.bot&&old.channelId!==next.channelId&&!sessions.has(next.guild.id))warmUp(next.guild.id);
 });
}
async function disconnect(s){
 if(s.closing)return s.closing;
 const active=s.player?.state?.status===A.Playing;
 if(s.paused)s.player.stop(true);
 s.stop=true;s.warm?.load?.ctrl.abort();s.skip=true;s.queue.length=0;
 s.closing=(async()=>{
  if(active){
   s.player.stop(false);
   await entersState(s.player,A.Idle,450).catch(()=>{});
  }
  s.music?.abort();s.capture?.abort();s.wake?.();
  s.remote?.destroy();if(s.conn&&s.conn.state.status!==V.Destroyed)s.conn.destroy();
 })();
 return s.closing;
}
function end(s){
 if(s.stop)return;
 s.group?.signalCut?.();s.music?.abort();s.stop=true;s.warm?.load?.ctrl.abort();s.queue.length=0;s.capture?.abort();s.wake?.();
 s.player?.stop(true);
 s.remote?.destroy();if(s.conn&&s.conn.state.status!==V.Destroyed)s.conn.destroy();
}
export async function call(m,cmd='call',arg='',notify,env=process.env,options={}){
 const room=m.member?.voice.channel;
 if(cmd==='play'&&!options.attachment&&(!arg.trim()||arg.length>350))return 'Use .play música, link ou anexe áudio ou vídeo.';
 const isMi=cmd==='mi';
 if(isMi&&/^aleat[oó]rio$/i.test(arg))arg='';
 const choices=isMi||cmd==='meme'?instantChoices(isMi?arg:''):[];
 if(isMi&&!choices.length&&(/[@<>]|\d{7}|https?:/i.test(arg)||arg.length>60))return 'Use .mi e um nome curto, como .mi risada.';
 if(isMi&&!room)return choices.length&&arg.startsWith('https:')?'Entre na call pra tocar o link.':searchLink(arg);
 if(!room||room.type!==ChannelType.GuildVoice)return 'Entra numa call de voz normal primeiro.';
 const id=m.guildId,running=sessions.get(id);
 if(cmd==='resumocall'){
  const live=running?.group;
  if(!live||running.room!==room.id||!live.users.get(m.member.id)?.allowed())return 'Entre na conversa com .ouvir primeiro.';
  if(!live.history.length)return 'Ainda não tenho papo suficiente pra resumir.';
  return live.requestSummary?.(m.member.id)?'Vou resumir em voz alta.':'Aguarde o aviso de falar e tente de novo.';
 }
 if(options.trackKey){
  if(!running?.song||running.room!==room.id||running.song.key!==options.trackKey)return 'Essa faixa já passou ou você está em outra call.';
  if(cmd==='alternar')cmd=running.paused?'continuar':'pausar';
  if(cmd==='pular'&&running.song.member.id!==m.member.id&&!room.permissionsFor(m.member)?.has('ManageChannels'))return 'Só quem pediu a faixa ou gerencia a call pode pular pelo cartão.';
 }
 if(cmd==='call'&&running)return running.room===room.id?'Já estou aqui. Use .ouvir pra conversar.':'Já tô em outra call.';
 if(['pausar','continuar','removerfila'].includes(cmd)){
  if(!running||running.room!==room.id||running.stop)return 'Não estou tocando nessa call.';
  const allowed=item=>item?.member?.id===m.member.id||room.permissionsFor(m.member)?.has('ManageChannels');
  if(cmd==='removerfila'){
   const list=running.queue.filter(x=>x.cmd==='play');
   const item=list[Number(arg)-1];
   if(!/^[1-9]\d?$/.test(arg)||!item)return 'Veja a posição em .fila e use .removerfila 2, por exemplo.';
   if(!allowed(item))return 'Só quem pediu a faixa ou gerencia a call pode removê-la.';
   running.queue.splice(running.queue.indexOf(item),1);ahead(running);
   return 'Removi da fila • '+item.label;
  }
  if(!running.music||!running.song||running.skip)return 'Não tem música tocando agora.';
  if(!allowed(running.song)&&room.members.some(x=>x.id===running.song.member.id))return 'Só quem pediu a faixa ou gerencia a call pode pausar e retomar.';
  if(cmd==='pausar'){
   if(running.paused||!(running.remote?await running.remote.pause(true):running.player.pause()))return 'A faixa já está pausada ou ainda está carregando.';
   running.paused=true;
   running.resumeTimer=setTimeout(()=>{
    if(running.paused&&running.song&&!running.stop){if(running.remote)void running.remote.pause(false);else running.player.unpause();running.paused=false}
   },120000);
   running.resumeTimer.unref();
   return '⏸️ '+running.now+' • Use .continuar para retomar. Volta automaticamente em 2 minutos.';
  }
  if(!running.paused||!(running.remote?await running.remote.pause(false):running.player.unpause()))return 'Nenhuma música pausada.';
  clearTimeout(running.resumeTimer);running.paused=false;
  return '▶️ Tocando de novo • '+running.now;
 }
 if(cmd==='fila'){
  if(!running||running.room!==room.id)return 'Nenhuma música nesta call.';
  const list=running.queue.filter(x=>x.cmd==='play');
  if(arg==='agora')return [(running.paused?'⏸️ ':'🎧 ')+(running.now||'Nenhuma música tocando'),list.length?'A seguir • '+list[0].label+' · '+list.length+' na fila':'Fila vazia.'].join('\n');
  if(arg==='misturar'){
   if(list.length<2)return 'Coloque pelo menos duas músicas na fila.';
   if(!list.every(x=>x.member.id===m.member.id)&&!room.permissionsFor(m.member)?.has('ManageChannels'))return 'Só quem gerencia a call pode misturar pedidos de outras pessoas.';
   const mix=list.slice();
   for(let k=mix.length-1;k>0;k--){
    const j=Math.floor(Math.random()*(k+1));
    [mix[k],mix[j]]=[mix[j],mix[k]];
   }
   if(mix.every((x,i)=>x===list[i]))mix.push(mix.shift());
   let next=0;
   running.queue.forEach((x,i)=>{if(x.cmd==='play')running.queue[i]=mix[next++]});ahead(running);
   return '🔀 Misturei '+mix.length+' músicas. A seguir • '+mix[0].label;
  }
  const pages=Math.max(1,Math.ceil(list.length/12)),page=arg?Number(arg):1;
  if(!Number.isInteger(page)||page<1||page>pages)return 'Escolha uma página entre 1 e '+pages+'.';
  const start=(page-1)*12;
  return [(running.paused?'⏸️ ':'🎧 ')+(running.now||'Nenhuma música tocando'),...list.slice(start,start+12).map((x,i)=>(start+i+1)+'. '+x.label),list.length?'Página '+page+'/'+pages+' · '+list.length+' na fila'+(page<pages?' · .fila '+(page+1):''):'Fila vazia.'].join('\n');
 }
 if(cmd==='pular'&&(!running||running.room!==room.id||!running.music))return 'Não tem música tocando agora.';
 if(cmd==='parar'||cmd==='pular'){
  if(!running||running.room!==room.id||running.wake)return 'Nada tocando aqui.';
  if(running.music&&running.requester!==m.member.id&&room.members.some(x=>x.id===running.requester)&&!room.permissionsFor(m.member)?.has('ManageChannels'))return 'Só quem pediu ou gerencia a call pode interromper essa faixa.';
  running.skip=true;running.group?.signalCut?.();running.music?.abort();running.capture?.abort();running.player?.stop(!!running.paused);return;
 }
 if(cmd==='sair'){
  if(!running||running.room!==room.id)return 'Não tô nessa sala.';
  await disconnect(running);return;
 }
 if(!room.permissionsFor(m.guild.members.me)?.has([P.ViewChannel,P.Connect,P.Speak]))return 'Preciso de permissão pra ver, conectar e falar nessa call.';
 if(cmd==='fala'&&(!arg||/https?:|[@<>]|\d{7}/i.test(arg)))return 'Manda .fala seguido do texto, sem links, dados pessoais ou marcações.';
 if(cmd==='ouvir'&&(!notify||!env.CF_API_TOKEN||!env.CF_ACCOUNT_ID))return 'A conversa por voz não está disponível.';
 let online=[];
 if(isMi&&!choices.length){
  const canUse=who=>room.permissionsFor(who)?.has(P.UseSoundboard);
  if(canUse(m.member)&&canUse(m.guild.members.me))online=await onlineSounds(m.guild,isMi?arg:'');
  else if(isMi)return 'Você e o Sherex precisam da permissão de usar a mesa de som. '+searchLink(arg);
  if(options.saved?.soundId)online=online.filter(x=>x===options.saved.soundId);
  if(isMi&&!online.length)return 'Não achei esse som disponível na mesa do servidor. '+searchLink(arg);
  if(m.member.voice.channelId!==room.id||sessions.get(id)!==running)return 'A call mudou. Manda o comando de novo.';
 }
 if(cmd==='fala')options={...options,metricsGuild:id,cacheScope:id+':'+m.member.id};
 if(cmd==='ouvir'&&running?.group&&running.room===room.id&&!running.stop&&Date.now()<running.group.until){
  const live=running.group;
  if(options.joinOnly&&options.joinOnly!==live.notice)return 'Esse botão expirou. Use .ouvir.';
  if(options.readAnswer){
   const profile=live.users.get(m.member.id);
   return profile?.allowed()&&profile.fallback?profile.fallback.slice(0,1900):'Não há resposta pendente para você nesta sessão.';
  }
  if(options.skipAnswer){
   if(live.host!==m.member.id&&live.current!==m.member.id)return 'Só quem perguntou ou abriu a conversa pode pular.';
   if(!live.replying||live.cut)return 'Não tem resposta tocando agora.';
   live.cut=true;live.signalCut?.();
   running.player?.stop(true);
   return 'Resposta interrompida. Pode continuar a conversa.';
  }
  if(arg==='sair'){
   if(live.host===m.member.id){running.skip=true;live.signalCut?.();running.capture?.abort();running.player?.stop(true);live.clear();running.group=null;return 'Sessão encerrada.'}
   if(!live.users.has(m.member.id))return 'Você não está em uma sessão.'
   live.leave(m.member.id);return 'Seu microfone saiu da sessão.';
  }
  if(options.callMode&&!arg&&live.host===m.member.id){
   live.mode=options.callMode;
   return 'Modo '+live.mode+' ativado para a próxima pergunta.';
  }
  if(arg)return 'A conversa já está aberta. Use .ouvir sem texto para entrar e faça sua pergunta em voz alta.';
  return live.join(m.member,options)?'Você entrou! Aguarde o aviso de falar. Use .ouvir sair para sair.':'Você já está na conversa. Uma pergunta por vez.';
 }
 if(options.readAnswer)return 'Resposta expirada.';
 if(options.joinOnly)return 'Sessão encerrada. Use .ouvir para iniciar outra.';
 if(cmd==='ouvir'&&arg==='sair')return 'Você não está em uma sessão.';
 const conversation=cmd==='ouvir'&&options.continuous?group(m.member,options,arg):null;
 const item={scope:id,key:m.id,label:(options.attachment?.name||options.saved?.label||arg.replace(/[?#].*$/,'').replace(/^https?:\/\/.*$/i,'Link de música')).replace(/[@<>*_~\x60]/g,' ').slice(0,90),cmd,arg,choices,online,member:m.member,notify,options,conversation,memberVoiceError:()=>m.reply('Não consegui gerar a voz agora. Tenta outra frase.')};
 const batch=(options.batch||[]).map((saved,i)=>({...item,key:m.id+'-'+i,arg:saved.arg,label:saved.label,options:{...options,saved,batch:undefined}}));
 if(running){
  if(running.stop||running.room!==room.id)return 'Já tô em outra call.';
  if(cmd==='ouvir'&&(!running.wake||running.queue.length))return 'Já tem um áudio em andamento. Tenta quando acabar.';
  if(running.queue.length+batch.length>=50)return 'Fila cheia. Já tem 50 pedidos aguardando.';
  if(cmd==='fala'&&!running.queue.length&&(running.wake||running.lastPart))item.synthesis=startSpeech(arg,options);
  if(conversation)running.group=conversation;
  else if(running.group&&running.capture&&!running.group.current)running.capture.abort();
  running.queue.push(item,...batch);ahead(running);running.wake?.();return cmd==='play'?'🎶 Pedido na fila • posição '+running.queue.filter(x=>x.cmd==='play').length:undefined;
 }
 const useNode=!!(cmd==='play'&&nodeConfig()&&identifier(arg,options));
 const join=deaf=>joinVoiceChannel({channelId:room.id,guildId:id,adapterCreator:m.guild.voiceAdapterCreator,selfDeaf:deaf,selfMute:false});
 let conn=useNode?null:join(cmd!=='ouvir');
 if(cmd==='fala')item.synthesis=startSpeech(arg,options);
 if(cmd==='susto')item.prepared=scare(id);
 if(cmd==='meme')item.prepared=nextMeme(id);
 const s={conn,useNode,guild:id,room:room.id,queue:[item,...batch],group:conversation};
 sessions.set(id,s);
 if(cmd==='play'){
  item.begun=Date.now();item.load=prepareDJ(item,s.useNode);s.warm=item;
  if(notify&&!options.attachment&&!/^(funk|sherex funk|israel|hava nagila)$/i.test(arg)){
   item.announced=true;
   void Promise.resolve(notify('🔎 Buscando '+item.label+'…')).catch(()=>{});
  }
 }
 const me=m.guild.members.me;
 const humans=()=>room.members.some(x=>!x.user.bot);
 const change=(old,v)=>{
  if(v.guild.id!==id)return;
  if(v.id===me.id&&!v.channelId&&s.switching){s.left?.();return}
  if(v.id===me.id&&v.channelId!==room.id)return end(s);
  if(old.channelId!==room.id)return;
  if(v.channelId!==room.id){
   if(s.group?.host===v.id&&s.group.replying)s.player?.stop(true);
   s.group?.leave(v.id);
  }
  if((s.speaker===v.id||s.group?.host===v.id)&&v.channelId!==room.id){s.group?.signalCut?.();s.capture?.abort();s.group=null}
  if(!humans())end(s);
 };
 m.client.on('voiceStateUpdate',change);
 const player=s.player=createAudioPlayer({behaviors:{maxMissedFrames:500}});
 player.on('error',()=>console.warn('Voz: falha na reprodução'));
 async function local(deaf=true){
  if(s.useNode){
   s.useNode=false;
   s.switching=true;
   if(s.warm){s.warm.load.ctrl.abort();delete s.warm.load;s.warm=null}
   const left=me.voice.channelId===room.id?new Promise(resolve=>s.left=resolve):null;
   s.remote?.destroy();s.remote=null;
   if(left)await Promise.race([left,new Promise(resolve=>setTimeout(resolve,1600))]);
   s.switching=false;s.left=null;
  }
  if(s.stop||!humans())throw Error('Sala vazia');
  if(!conn)conn=s.conn=join(deaf);
  conn.on('error',()=>console.warn('Voz: falha na conexão'));
  conn.once(V.Destroyed,()=>end(s));
  conn.on(V.Disconnected,()=>{
   if(s.stop||s.recovering)return;
   s.recovering=true;
   entersState(conn,V.Ready,15000).catch(()=>end(s)).finally(()=>{s.recovering=false});
  });
  await entersState(conn,V.Ready,20000);
  conn.subscribe(player);
 }
 try{
  if(conn)await local();
  while(!s.stop&&(!conn||me.voice.channelId===room.id)&&humans()){
   if(!s.queue.length){
    if(!conn&&!s.remote||!await waitForNext(s))break;
    continue;
   }
   s.capture=null;s.speaker=null;
   s.skip=false;
   const current=s.queue.shift();
   let {member,cmd,arg,synthesis,prepared,choices:clips,online:pool,notify,options,memberVoiceError,conversation}=current;
   current.prepared=current.synthesis=null;
   if(cmd!=='play'&&member.voice.channelId!==room.id){finishGroup(s,conversation);continue;}
   if(cmd!=='play'&&!conn)await local(cmd!=='ouvir');
   s.turn=(s.turn||0)+1;s.lastCommand=cmd;s.lastPart=false;
   if(cmd==='fala'&&!s.keepCall)s.stay=false;
   if(conversation)s.keepCall=true;
   if(staysInVoice(cmd)||conversation)s.stay=true;
   if(cmd==='call')s.stay=true;
   if(cmd==='call'&&/^sil[eê]ncio$/i.test(arg.trim())){
    if(notify)void Promise.resolve(notify('🎧 Entrei em silêncio. Use .ouvir pra conversar ou .sair pra desconectar.')).catch(()=>{});
    continue;
   }
   if(cmd==='play'){
    const begun=current.begun??Date.now();let played=false;
    const job=current.load||prepareDJ(current,s.useNode);
    if(current===s.warm)s.warm=null;
    current.load=null;
    const ctrl=s.music=job.ctrl;
    s.requester=member.id;
    s.now='Buscando '+current.label;
    let status;
    const setNote=value=>m.client.rest.put('/channels/'+room.id+'/voice-status',{body:{status:value}});
    try{
     const sig=AbortSignal.any([ctrl.signal,AbortSignal.timeout(1440000)]);
     const pending=job.promise;
     let cancel;
     const aborted=new Promise(resolve=>{cancel=()=>resolve(null);if(sig.aborted)cancel();else sig.addEventListener('abort',cancel,{once:true})});
     const hint=current.announced?null:setTimeout(()=>{if(!s.skip&&!s.stop)void notify('🔎 Procurando áudio para '+current.label+'… Use .pular para avançar.').catch(()=>{})},120);
     let result;
     try{result=await Promise.race([pending,aborted])}finally{clearTimeout(hint)}
     if(s.skip||s.stop)continue;
     if(!result){void Promise.resolve(notify(unavailable(arg))).catch(()=>{});continue}
     let resource;
     if(result.encoded){
      try{
       s.switching=true;
       s.remote??=await connectNode(m.guild,room.id,sig);
       s.switching=false;
       resource=await s.remote.play(result,sig);
      }catch{
       if(!s.stop)await local();
       if(!s.skip&&!s.stop&&!sig.aborted)s.queue.unshift({...current,load:null,announced:true});
       continue;
      }
     }
     const {track,source}=result;
     if(!resource){
      if(!conn)await local();
      if(s.skip||s.stop)continue;
      resource=createAudioResource(source,{inputType:StreamType.OggOpus});
      player.play(resource);
      await Promise.race([entersState(player,A.Playing,14000),aborted]);
     }
     if(s.skip||s.stop){if(s.remote)await s.remote.stop();else player.stop(true);continue}
     if(!track.attachment)options.remember?.({cmd,arg,track});
     s.resource=resource;s.duration=track.duration;s.offset=0;played=true;measure(id,'play',begun,true);
     s.song=current;ahead(s);
     s.now=track.name.split('\n')[0].slice(0,125);
     const time=track.duration?' • '+Math.floor(track.duration/60)+':'+String(track.duration%60).padStart(2,'0'):'';
     const origin=track.publicLink&&/spotify/i.test(arg)?' • pedido via Spotify':'';
     if(m.client.rest?.put&&!s.skip&&!s.stop){
      const note=voiceTitle(track.name);
      status=updateNote(room.id,async()=>{
       try{await setNote(note);return true}
       catch{void notify('Sem acesso para definir o status da call.').catch(()=>{});return false}
      });
     }
     void notify('🎵 Tocando '+track.name.replace(/\n|$/,sep=>time+origin+sep)+(track.alternate?'\nVersão encontrada por título e artista. Pode ser outra gravação.':''),current.key).catch(()=>{});
     if(track.lava){
      const reason=await resource.ended;
      if(reason==='finished')continue;
      if(s.skip||s.stop||sig.aborted){await s.remote.stop();continue}
      void notify('O áudio caiu. Vou tentar o mesmo pedido do início no player de reserva.').catch(()=>{});
      await local();
      if(!s.skip&&!s.stop&&!sig.aborted)s.queue.unshift({...current,load:null,announced:true});
      continue;
     }
     let offset=0;
     for(let attempt=0;attempt<3;attempt++){
      await waitForAudio(s,resource,sig);
      offset+=resource.playbackDuration/1000;
      if(sig.aborted||s.skip||s.stop||!interrupted(track,offset))break;
      if(attempt===2)throw Error('stream interrompido');
      if(!attempt)void notify('O áudio falhou. Retomando a mesma faixa em '+Math.floor(offset)+' s…').catch(()=>{});
      const retry=await Promise.race([playback(arg,{saved:{track},offset,djVolume:options.djVolume},sig).catch(()=>null),aborted]);
      if(!retry||sig.aborted)throw Error('indisponível');
      resource=createAudioResource(retry.source,{inputType:StreamType.OggOpus});
      s.resource=resource;s.offset=offset;
      player.play(resource);
      await Promise.race([entersState(player,A.Playing,18000),aborted]);
     }
     if(!s.queue.length&&!s.stop&&!sig.aborted&&!s.skip&&track.artist&&offset>=track.duration-3){
      const turn=s.turn;
      void recommend(track,AbortSignal.timeout(3800)).then(q=>{
       if(q&&!s.stop&&!s.queue.length&&s.turn===turn)return notify('Fila encerrada. Mais do mesmo artista? Experimente `.play '+q+'`');
      }).catch(()=>{});
     }
    }catch{
     if(!s.skip&&!s.stop)void notify(options.attachment?'Não consegui ler o áudio desse arquivo. Veja se o vídeo tem som ou envie um MP3.':unavailable(arg)).catch(()=>{});
     player.stop(true);
    }finally{
     if(!played&&!s.skip&&!s.stop)measure(id,'play',begun,false);
     s.resource=null;s.duration=0;s.offset=0;clearTimeout(s.resumeTimer);s.paused=false;s.song=null;
     ctrl.abort();s.requester=null;s.music=null;s.now=null;
     if(status)void updateNote(room.id,async()=>await status&&setNote(null));
    }
    continue;
   }
   let speech=cmd==='fala'?arg:null;
   if(cmd==='ouvir'){
    options={...options,voiceTurn:{}};
    s.capture=new AbortController();s.speaker=member.id;
    const capture=s.capture;
    if(conversation){conversation.heardAt=0;conversation.cut=false;conversation.replying=false;conversation.resume=false;conversation.current=conversation.initial?member.id:null;}
    const valid=()=>!s.stop&&!s.skip&&!capture.signal.aborted&&(!conversation||Date.now()<conversation.until)&&options.canListen?.()!==false&&member.voice.channelId===room.id&&me.voice.channelId===room.id;
    try{
     if(conn.joinConfig.selfDeaf)conn.rejoin({selfDeaf:false});
     await entersState(conn,V.Ready,12000);
     if(valid()){
      let stop;
      const cancelled=new Promise(resolve=>{stop=()=>resolve(null);capture.signal.addEventListener('abort',stop,{once:true})});
      try{speech=await Promise.race([answer(conn.receiver,member.id,capture.signal,notify,valid,env,options.mode,conversation),cancelled])}
      finally{capture.signal.removeEventListener('abort',stop)}
     }
    }catch(e){
     console.warn('Pergunta de voz: '+(e.status||e.name));
     if(valid()){
      if(conversation&&e.status!==429)conversation.resume=true;
      speech='Não consegui responder agora. Tenta de novo daqui a pouco.';
     }
    }finally{
     if(speech&&valid())synthesis=startSpeech(speech,options);
     if(!conversation&&!s.stop&&!conn.joinConfig.selfDeaf)conn.rejoin({selfDeaf:true});
    }
    if(!speech||!valid()){finishGroup(s,conversation);if(conversation)void notify('Escuta encerrada. Use .ouvir para começar de novo.').catch(()=>{});continue;}
    await entersState(conn,V.Ready,12000);
    if(!valid()){finishGroup(s,conversation);continue;}
    if(conversation){
     conversation.replying=true;
     conversation.cutWait=new Promise(resolve=>conversation.signalCut=resolve);
     conversation.interrupt=()=>{conversation.cut=true;conversation.signalCut();player.stop(true)};
     // Only the explicit skip control or a participant leaving may cut a reply.
     // Never stop the player on Discord speaking events (open mics and echo).
    }
    void notify('🔊 '+speech).catch(()=>{});
    if(!valid()){finishGroup(s,conversation);continue;}
   }
   let effect=cmd==='susto'?await (prepared??scare(id)):cmd==='custom'?await pickSound(env,id,[],false,arg):cmd==='meme'?await (prepared??nextMeme(id)):clips?.length?await instant(id,clips):null;
   if(s.stop||s.skip||member.voice.channelId!==room.id){finishGroup(s,conversation);continue;}
   if(!effect&&cmd==='custom'){await notify('Este áudio saiu da coleção do servidor.');continue}
   if(!effect&&cmd==='meme'&&room.permissionsFor(member)?.has(P.UseSoundboard)&&room.permissionsFor(me)?.has(P.UseSoundboard)){
    pool.push(...await onlineSounds(m.guild));
   }
   if(!effect&&cmd==='mi'&&clips?.length){await notify('Esse som não abriu. Tente outro MP3 do Myinstants de até 12 s e 550 KB.').catch(()=>{});continue}
   if(!effect)effect=['meme','mi'].includes(cmd)?await pickSound(env,id,room.permissionsFor(member)?.has(P.UseSoundboard)?pool:[],cmd==='mi'):null;
   if(cmd==='mi'&&!effect?.soundId&&!effect?.stream){await notify('Som indisponível. '+searchLink(arg)).catch(()=>{});continue}
   if(effect?.soundId){
    if(s.stop||s.skip||member.voice.channelId!==room.id)continue;
    try{
     await room.sendSoundboardSound({soundId:effect.soundId});
     options.remember?.({cmd,arg,effect});
     for(let tick=0;tick<60&&!s.stop&&!s.skip;tick++)await new Promise(resolve=>setTimeout(resolve,200));
     continue;
    }catch{
     if(cmd==='mi'){await notify('Não consegui tocar pela mesa do Discord. '+searchLink(arg)).catch(()=>{});continue}
     effect=await pickSound(env,id);
    }
   }
   const file=cmd==='pad'&&/^(?:[1-9]|1[0-2])$/.test(arg)?'meme'+arg+'.ogg':cmd==='usherex'?'elgato.ogg':cmd==='israel'?'israel.ogg':cmd==='funk'?'funk.ogg':effect?.file||'sherex.ogg';
   const parts=speech?(synthesis??=startSpeech(speech,options)).parts:[null];
   const active=()=>!s.skip&&!s.stop&&member.voice.channelId===room.id&&me.voice.channelId===room.id&&!s.capture?.signal.aborted;
   const prepare=part=>prepareSpeech(part,options);
   let next=synthesis?.first;
   for(let j=0;j<parts.length&&!conversation?.cut&&active();j++){
    const pending=speech?(next??prepare(parts[j])):null;
    let ready=conversation?await Promise.race([pending,conversation.cutWait]):await pending;
    const problems=ready?.error?.errors||[ready?.error];
    const limited=problems.every(e=>e?.message==='HTTP 429');
    if(ready?.error&&active()&&!conversation?.cut&&(!limited||options.voiceTurn?.engine)){
     // Retry only the unplayed part, preserving the opening audio padding.
     if(options.voiceTurn)options.voiceTurn.engine=null;
     const retry=prepareSpeech(parts[j],options,j===0);
     ready=conversation?await Promise.race([retry,conversation.cutWait]):await retry;
    }
    if(!active()||conversation?.cut)break;
    if(ready?.error){
     if(conversation)conversation.resume=Date.now()<conversation.until&&!s.stop&&!s.skip;
     if(conversation?.heardAt&&j===0)measure(id,'ouvir',conversation.heardAt,false);
     const codes=(ready.error.errors||[ready.error]).map(e=>/^HTTP \d{3}$/.test(e?.message)?e.message:e?.name==='TimeoutError'?'timeout':'síntese');
     console.warn('Falha de voz',cmd,j+1,parts.length,codes.join('/'));
     if(conversation){
      const person=conversation.users.get(conversation.current);
      if(person?.allowed())person.fallback=speech;
      void notify('🎙️ Voz indisponível').catch(()=>{});
     }else if(notify)await notify('Não consegui gerar a voz agora.').catch(()=>{});
     else await memberVoiceError().catch(()=>{});
     break;
    }
    s.lastPart=!!speech&&j===parts.length-1;
    if(s.lastPart&&s.queue[0]?.cmd==='fala'&&s.queue[0].member.voice.channelId===room.id){
     const queued=s.queue[0];queued.synthesis??=startSpeech(queued.arg,queued.options);
    }
    player.play(speech||effect?.stream?createAudioResource(ready?.stream||speechStart(effect.stream),{inputType:StreamType.Raw,silencePaddingFrames:5}):createAudioResource(fileURLToPath(new URL('./'+file,import.meta.url)),{inputType:StreamType.OggOpus}));
    try{await entersState(player,A.Playing,6000)}catch(e){if(s.skip||conversation?.cut)break;if(conversation){player.stop(true);break}throw e}
    if(conversation?.heardAt&&j===0&&active()&&!conversation.cut){
     measure(id,'ouvir',conversation.heardAt,true);
     console.log('Voz ms • transcrição '+(conversation.sttMs||0)+' • resposta '+(conversation.thinkMs||0)+' • total '+(Date.now()-conversation.heardAt));
    }
    if(!speech&&active())options.remember?.({cmd,arg,effect});
    if(cmd==='meme'&&active())warmUp(id);
    if(j+1<parts.length&&active())next=prepare(parts[j+1]);
    await entersState(player,A.Idle,cmd==='funk'?125000:40000);
   }
   if(conversation){
    conversation.lastAt=Date.now();
    conversation.off?.();conversation.off=null;
    conversation.replying=false;conversation.interrupt=null;
    if(conversation.resume&&active()&&!s.queue.length&&Date.now()<conversation.until&&options.canListen?.()!==false){
     s.queue.push(current);
    }else{
     finishGroup(s,conversation);
     await notify('Escuta encerrada. Use .ouvir para começar de novo.').catch(()=>{});
    }
   }
   if(!s.stop)console.log('Voz: '+cmd+' concluído.');
   s.capture=null;s.speaker=null;
  }
 }catch(e){
  if(!s.stop){console.warn('Voz: '+e.name);return 'Não consegui tocar o áudio. Confere as permissões da sala.';}
 }finally{
  s.group?.off?.();s.group?.clear?.();
  m.client.off('voiceStateUpdate',change);if(s.closing)await s.closing;else end(s);sessions.delete(id);
 }
}

