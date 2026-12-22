import {source as mediaSource,identifyExternal,shortLink,expandLink,videoCredit} from './sources.js';
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {input,identify,songTitle} from './busca-musica.js';
import {playable,trackStream,transcode,youtubeReply} from './music.js';

const installed=existsSync(new URL('./video-sherex.pyz',import.meta.url));
const script=fileURLToPath(new URL('./radio.py',import.meta.url));
const label=x=>String(x||'').replace(/[@<>*_~\x60[\]\\\r\n]/g,' ').replace(/\s+/g,' ').slice(0,105).trim();
let youtubeRetry=0,active=0;
const direct=id=>'https://www.youtube.com/watch?v='+id;
const linkSC=/^https:\/\/soundcloud\.com\/[\w-]+\/[\w-]+$/;
let idle,idleTimer;
function worker(){
 const p=spawn('python3',['-I',script,'wait'],{env:{PATH:process.env.PATH,LANG:'C.UTF-8',MALLOC_ARENA_MAX:'2'},windowsHide:true,stdio:['pipe','pipe','pipe']});
 p.stdin.on('error',()=>{});
 p.on('error',()=>{});
 p.once('close',()=>{if(idle===p){clearTimeout(idleTimer);idle=null}});
 return p;
}
export function warmRadio(){
 if(!installed||idle||active)return;
 idle=worker();
 idleTimer=setTimeout(stopRadio,12000);
 idleTimer.unref();
}
export function stopRadio(){clearTimeout(idleTimer);idle?.kill();idle=null}
export function publicAudio(site,query,artist,signal,offset=0,volume=100){
 const music=['ym','music'].includes(site);
 const yt=music||['video','yt'].includes(site);
 if(!installed||signal.aborted||active>=3||yt&&Date.now()<youtubeRetry)return Promise.resolve();
 return new Promise(resolve=>{
  const proc=idle||worker();
  if(proc===idle){clearTimeout(idleTimer);idle=null}
  proc.stdin.end(JSON.stringify([site,query,artist])+'\n');
  active++;
  let started=false,metadata='',info;
  const stop=()=>{if(proc.exitCode===null)proc.kill();proc.stdout.destroy()};
  const timeout=setTimeout(stop,yt?18000:15000);
  const clean=()=>{active--;clearTimeout(timeout);signal.removeEventListener('abort',stop);if(!started)resolve()};
  proc.once('close',clean);
  proc.once('error',stop);
  proc.stdout.on('error',stop);
  proc.stdout.once('close',stop);
  signal.addEventListener('abort',stop,{once:true});
  function start(){
   if(started||!info||!proc.stdout.readableLength||signal.aborted)return;
   const external=mediaSource(query);
   const link=external?.site===site?external.url:music?String(site==='music'?direct(query):info.link).replace('www.youtube.com','music.youtube.com'):yt&&site==='video'?direct(query):info.link;
   if(!external&&(yt?!/^https:\/\/(?:www|music)\.youtube\.com\/watch\?v=[\w-]{11}$/.test(link):!linkSC.test(link))){stop();return}
   started=true;clearTimeout(timeout);
   const name=label(info.title)+' · '+(external?.label||(music?'YouTube Music':yt?'YouTube':'SoundCloud'))+'\n<'+link+'>';
   const source=transcode(proc.stdout,signal,undefined,undefined,offset,volume);
   source.once('close',stop);
   // A winning search must produce actual transcoded audio, not just metadata.
   const ready=setTimeout(()=>source.destroy(),6500);
   const finish=()=>{
    clearTimeout(ready);
    source.off('readable',finish);source.off('close',finish);source.off('error',finish);
    if(!source.readableLength||signal.aborted){source.destroy();resolve();return}
    resolve({track:{name,title:label(info.title),artist:label(info.artist),publicLink:link,duration:Math.round(info.duration)},source});
   };
   source.once('readable',finish);source.once('close',finish);source.once('error',finish);
  }
  proc.stdout.once('readable',start);
  proc.stderr.setEncoding('utf8');
  proc.stderr.on('data',chunk=>{
   const lines=(metadata+chunk).split('\n');
   metadata=lines.pop().slice(-4096);
   for(const line of lines){
    if(!line.startsWith('SHEREX '))continue;
    let msg;try{msg=JSON.parse(line.slice(7))}catch{continue}
    if(process.env.SHEREX_PROBE&&(msg.segments||msg.error))console.log('Manifesto',JSON.stringify(msg));
    if(msg.reason==='login'&&yt)youtubeRetry=Date.now()+15*60000;
    if(msg.title&&msg.link){info=msg;start()}
   }
  });
 });
}

async function fastAudius(q,artist,signal,volume){
 const track=await playable(artist?q+' | '+artist:q,signal,'audius');
 if(!track)return;
 const source=await trackStream(track,signal,0,volume);
 if(!source.readableLength)await new Promise((resolve,reject)=>{
  source.once('readable',resolve);
  source.once('close',reject);
  source.once('error',reject);
 });
 if(source.readableLength)return {track,source};
}
// Avoid starting a second extractor while the warm one is making progress.
let searchWindow=3900;
export async function firstAvailable(q,artist,reader,signal,extra=reader===publicAudio?fastAudius:null,preferYT=false,volume=100){
 const sites=preferYT?['ym','sc']:['sc','ym'];
 const startedAt=Date.now();
 if(extra)sites.push('audius');
 const controllers=sites.map(()=>new AbortController());
 let release;
 const headStart=new Promise(resolve=>{release=resolve});
 const calls=sites.map(async(site,i)=>{
  const combined=AbortSignal.any([signal,controllers[i].signal]);
  if(i===1&&reader===publicAudio){
   // Give the warm reader CPU time before starting a second Python process.
   const timer=setTimeout(release,preferYT?1500:searchWindow);
   combined.addEventListener('abort',release,{once:true});
   try{await headStart}finally{clearTimeout(timer);combined.removeEventListener('abort',release)}
   combined.throwIfAborted();
  }
  const deadline=site==='audius'?setTimeout(()=>controllers[i].abort(),8500):null;
  try{
   const r=await (site==='audius'?extra(q,artist,combined,volume):reader(site,q,artist,combined,...(reader===publicAudio?[0,volume]:[])));
   if(!r||combined.aborted)throw Error('offline');
   return {r,i};
  }catch(e){if(i===0)release();controllers[i].abort();throw e}finally{clearTimeout(deadline)}
 });
 try{
  const {r,i}=await Promise.any(calls);
  if(reader===publicAudio&&sites[i]==='sc'&&!preferYT)searchWindow=Math.max(1500,Math.min(4800,Math.round(searchWindow*.6+(Date.now()-startedAt+500)*.4)));
  controllers.forEach((c,j)=>{if(i!==j)c.abort()});
  return r;
 }catch{return}
}
export function unavailable(arg){
 const ext=mediaSource(arg);
 if(ext)return 'Não consegui tocar esse link do '+ext.label+'. Tente .play título | artista ou anexe o áudio. Limite de 20 minutos.';
 if(/^<?https?:/i.test(arg)&&!input(arg))return 'Link não reconhecido. Use um vídeo ou uma faixa individual. Veja .fontes.';
 const data=input(arg);
 if(data?.y)return 'O YouTube não liberou o áudio desse vídeo na call. Anexe o vídeo com .play ou abra o original.\n'+youtubeReply(direct(data.y));
 if(data?.s)return 'Não achei uma versão pública compatível com essa faixa do Spotify. Tente .play título | artista ou anexe o arquivo.';
 return 'Não consegui tocar essa faixa. Use .play título | artista ou anexe áudio, MP4 ou WebM.';
}

export async function playback(arg,options,signal,reader=publicAudio){
 const volume=options.djVolume||100;
 const directRead=(...args)=>reader===publicAudio?reader(...args.slice(0,4),args[4]||0,volume):reader(...args);
 const saved=options.saved?.track||options.attachment;
 async function ordinary(track){
  if(!track||signal.aborted)return;
  return {track,source:track.file?fileURLToPath(new URL('./'+track.file,import.meta.url)):await trackStream(track,signal,options.offset,volume)};
 }
 if(saved?.publicLink){
  const link=saved.publicLink;
  const ext=mediaSource(link);
  if(ext?.url)return directRead(ext.site,ext.url,'',signal,options.offset);
  const data=input(link);
  if(data?.y)return directRead(/music\.youtube\.com/i.test(link)?'music':'video',data.y,'',signal,options.offset);
  return;
 }
 if(saved)return ordinary(saved);
 if(/^(?:arquivo\s|(?:hava nagila|israel|funk|sherex funk)$)/i.test(arg))return ordinary(await playable(arg,signal));
 arg=arg.trim().replace(/^<([^>]+)>$/,'$1');
 if(shortLink(arg)){
  arg=await expandLink(arg,signal).catch(()=>null);
  if(!arg)return;
 }
 const ext=mediaSource(arg);
 if(ext?.url)return directRead(ext.site,ext.url,'',signal,options.offset);
 const data=ext?{}:input(arg);
 if(!data)return;
 // Overlap extractor startup with title and Spotify lookup only when needed.
 if(reader===publicAudio&&!data.y&&!signal.aborted)warmRadio();
 const match=data.y||data.s?identify(data).catch(()=>null):null;
 let song;
 if(ext){
  song=await identifyExternal(ext,signal).catch(()=>null);
  if(!song?.name||signal.aborted)return;
 }
 if(data.y){
  const credits=videoCredit(data.y,signal);
  const original=await directRead(/music\.youtube\.com/i.test(arg)?'music':'video',data.y,'',signal);
  if(original||signal.aborted)return original;
  const verified=async p=>{
   const item=await p;
   if((p===match&&!item?.s)||!item?.song||!item.name?.includes(' · '))throw Error('sem faixa');
   return item;
  };
  song=await Promise.any([verified(match),verified(credits)]).catch(()=>null);
  if(!song||signal.aborted)return;
 }else if(data.s){
  song=await match;
  if(!song?.name)return;
 }
 const title=song?.name||await songTitle(arg);
 if(!title||signal.aborted)return;
 const [q,who='']=title.split('·').map(x=>x.trim());
 const artist=who.split(',')[0].trim();
 const preferYT=/^(?:ytm|yt|youtube)\s+/i.test(arg);
 const sc=await firstAvailable(q,artist,reader,signal,undefined,preferYT,volume);
 if(sc){
  if(data.y||ext||data.s)sc.track.alternate=true;
  if(artist){sc.track.artist=artist;sc.track.title=q}
 }
 if(sc||signal.aborted)return sc;
 if(!data.y&&!preferYT&&song?.y){
  const yt=await directRead('video',song.y,'',signal);
  if(yt||signal.aborted)return yt;
 }
 const query=artist?q+' | '+artist:q;
 const candidate=await playable(query,AbortSignal.any([signal,AbortSignal.timeout(13000)]),'archive').catch(()=>null);
 if(candidate){if(data.y)candidate.alternate=true;return ordinary(candidate)}

}
