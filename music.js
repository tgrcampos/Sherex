import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {Readable} from 'node:stream';
import {mkdtemp,rm} from 'node:fs/promises';
import {pipeline} from 'node:stream/promises';
import {createWriteStream} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const bundled=fileURLToPath(new URL('node_modules/@defrex/ffmpeg-linux-x64/ffmpeg',import.meta.url));
export const ffmpeg=existsSync(bundled)?bundled:process.platform==='win32'?'C:/Program Files/VMS/ffmpeg.exe':'ffmpeg';
const root='https://archive.org';
const clean=s=>String(s||'').replace(/[^\p{L}\p{N} ]/gu,' ').replace(/\s+/g,' ').trim().slice(0,90);
export function parseTrack(arg){
 const m=arg.trim().match(/^\(([^()]+)\)\s*\(([^()]+)\)$/)||arg.trim().match(/^"([^"]+)"\s+"([^"]+)"$/);
 const [title,creator]=(m?m.slice(1):arg.split('|')).map(clean);
 return {title,creator:creator||''};
}
const blocked=/porn|nsfw|xxx|hentai|explicit|sex tape|cassino|casino|apostas|18\+/i;
async function json(url,signal){
 const r=await fetch(url,{signal,redirect:'error'});
 if(!r.ok)throw Error('catálogo');
 return r.json();
}
export async function findTrack(arg,signal){
 const {title,creator}=parseTrack(arg);
 if(!title||blocked.test(arg))return;
 if(!creator||/^sherex$/i.test(creator)){
  if(/^(hava nagila|israel)$/i.test(title))return {file:'israel.ogg',name:'Hava Nagila'};
  if(/^(sherex funk|funk)$/i.test(title))return {file:'funk.ogg',name:'Sherex Funk'};
 }
 const q='title:("'+title+'")'+(creator?' AND creator:("'+creator+'")':'')+' AND (mediatype:audio OR mediatype:movies) AND licenseurl:*creativecommons* AND NOT collection:opensource_porn';
 const url=new URL('/advancedsearch.php',root);
 url.search=new URLSearchParams({q,'fl[]':'identifier,title,creator,licenseurl',rows:8,output:'json'});
 const {response}=await json(url,signal);
 let attempts=0;
 for(const doc of response?.docs||[]){
  const id=doc.identifier;
  if(!/^[\w.-]+$/.test(id)||id.startsWith('.')||blocked.test(JSON.stringify(doc)))continue;
  const license=String(doc.licenseurl||'').replace(/^http:/,'https:');
  if(!/^https:\/\/creativecommons\.org\/(?:licenses\/by(?:-nc)?(?:-sa|-nd)?|publicdomain\/(?:zero|mark))\/\d\.\d\/?$/i.test(license))continue;
  if(++attempts>3)break;
  const info=await json(root+'/metadata/'+id,signal);
  const files=(info.files||[]).filter(f=>/\.(mp3|ogg|webm|mp4|m4a)$/i.test(f.name)&&!/[\\\/]/.test(f.name)&&!blocked.test(f.name)&&+f.size>0&&+f.size<=45000000&&(!f.length||Number(f.length)<=600));
  const score=f=>(clean(f.title||f.name).toLowerCase().includes(title.toLowerCase())?10:0)+(/\.mp3$/i.test(f.name)?2:0);
  const file=files.sort((a,b)=>score(b)-score(a))[0];
  if(!file)continue;
  return {url:root+'/download/'+id+'/'+encodeURIComponent(file.name),name:clean(file.title||doc.title)+' · '+clean(doc.creator)+'\n<'+root+'/details/'+id+'> · <'+license+'>'};
 }
}
export async function playable(arg,signal,mode='all'){
 if(/^arquivo\s/i.test(arg))return findTrack(arg.replace(/^arquivo\s+/i,''),signal);
 if(/^(?:hava nagila|israel|funk|sherex funk)$/i.test(arg))return findTrack(arg,signal);
 const {songTitle}=await import('./busca-musica.js');
 const query=await songTitle(arg);
 if(!query||blocked.test(query)||signal.aborted)return;
 const norm=s=>clean(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
 const title=clean(query.split('·')[0].replace(/^(?:toca(?:r)?|bota|coloca|põe)\s+(?:(?:a )?música\s+)?/i,'').replace(/\s*\((?:official|video|audio|lyrics|clipe).*$/i,''));
 const author=clean(query.split('·')[1]?.split(',')[0]);
 const matchesAuthor=line=>!author||(' '+norm(line)+' ').includes(' '+norm(author)+' ');
 const tokens=norm(title).split(' ').filter(x=>x.length>0&&!['feat','ft','official','video','audio','lyrics','oficial','clipe'].includes(x));
 if(!tokens.length)return;
 async function audio(q){
  const result=await json('https://api.audius.co/v1/tracks/search?limit=12&app_name=Sherex&query='+encodeURIComponent(q),AbortSignal.any([signal,AbortSignal.timeout(5000)]));
  const rows=[];
  for(const t of result.data||[]){
   if(!/^[a-zA-Z0-9_-]{3,32}$/.test(t.id)||!t.is_streamable||t.is_stream_gated||t.duration>600||!t.title||blocked.test(t.title))continue;
   const artist=clean(t.user?.name),name=clean(t.title),line=norm(name+' '+artist).split(' ');
   const pct=tokens.filter(w=>line.includes(w)).length/tokens.length;
   const sameTitle=norm(name)===norm(title);
   const version=norm(name).startsWith(norm(title)+' ')&&/^(?:remix|cover|ao vivo|live|acustico|versao|sped up|slowed|remaster)\b/.test(norm(name).slice(norm(title).length+1));
   if(pct<0.8||!matchesAuthor(name+' '+artist)||tokens.length===1&&!author&&!sameTitle&&!version||!tokens.some(w=>norm(name).split(' ').includes(w)))continue;
   if(mode==='audius'){
    const variant=/\b(remix|cover|live|ao vivo|acustico|versao|sped up|slowed|instrumental|karaoke|edit|bootleg|mashup|preview|snippet)\b/g;
    if(!t.duration||t.duration<45||pct<1||!artist||author&&norm(artist)!==norm(author))continue;
    if((norm(name).match(variant)||[]).some(v=>!norm(query).includes(v)))continue;
    if(!sameTitle&&![name+' '+artist,artist+' '+name].some(v=>norm(v)===norm(title)))continue;
   }
   const score=pct*10+(norm(name)===norm(title)?5:0)+(artist&&norm(query).includes(norm(artist))?3:0);
   const link=/^\/[\w.-]+\/[\w.-]+$/.test(t.permalink)?'\n<https://audius.co'+t.permalink+'>':'';
   rows.push({score,duration:Math.round(t.duration),audius:t.id,name:name+' · '+artist+' (Audius)'+link});
  }
  return rows.sort((a,b)=>b.score-a.score)[0];
 }
 if(mode!=='archive'){
 const searches=[audio(clean(title+' '+author)).catch(()=>null)];
 if(author)searches.push(audio(title).catch(()=>null));
 if(mode==='audius'){
  // Every accepted result here already matched the requested title and artist.
  return Promise.any(searches.map(async request=>{
   const row=await request;
   if(!row)throw Error('miss');
   return row;
  })).catch(()=>undefined);
 }
 const [hit]= (await Promise.all(searches)).filter(Boolean).sort((a,b)=>b.score-a.score);
 if(hit)return hit;
 }
 const candidate=await findTrack(author?'('+title+') ('+author+')':title,signal);
 if(!candidate)return;
 const line=candidate.name.split('\n')[0];
 if(!matchesAuthor(line)||!tokens.every(w=>norm(line).split(' ').includes(w)))return;
 if(tokens.length===1&&!author&&norm(line.split('·')[0])!==norm(title))return;
 return candidate;
}
export async function trackStream(track,signal,offset=0,volume=100){
 let url=track.url,r;
 if(track.audius&&/^[a-zA-Z0-9_-]{3,32}$/.test(track.audius)){
  r=await fetch('https://api.audius.co/v1/tracks/'+track.audius+'/stream?app_name=Sherex',{signal});
  if(!/^audio\//i.test(r.headers.get('content-type')||''))throw Error('audio');
 }else if(track.attachment&&/^https:\/\/cdn\.discordapp\.com\/attachments\/\d+\/\d+\//.test(track.attachment)){
  r=await fetch(track.attachment,{signal,redirect:'error'});
 }else for(let i=0;i<5;i++){
  if(!/^https:\/\/(?:[\w-]+\.)*archive\.org\//i.test(url))throw Error('origem');
  r=await fetch(url,{signal,redirect:'manual'});
  if(r.status===200)break;
  await r.body?.cancel();
  if(r.status<300||r.status>=400||!r.headers.get('location'))throw Error('arquivo');
  url=new URL(r.headers.get('location'),url).href;
 }
 if(r.status!==200||Number(r.headers.get('content-length'))>45000000)throw Error('arquivo');
 const input=Readable.fromWeb(r.body);
 if(track.attachment&&/\.(mp4|mov|m4a)$/i.test(track.name)){
  // O índice de alguns vídeos fica no final. Um arquivo temporário permite ao FFmpeg voltar ao início.
  const dir=await mkdtemp(join(tmpdir(),'sherex-'));
  const clear=()=>rm(dir,{recursive:true,force:true}).catch(()=>{});
  try{
   const path=join(dir,'video');
   let size=0;
   input.on('data',chunk=>{size+=chunk.length;if(size>45000000)input.destroy(Error('tamanho'))});
   await pipeline(input,createWriteStream(path,{mode:0o600}),{signal:AbortSignal.any([signal,AbortSignal.timeout(25000)])});
   return transcode(null,signal,path,clear,offset,volume);
  }catch(e){await clear();throw e}
 }
 return transcode(input,signal,undefined,undefined,offset,volume);
}
export function transcode(input,signal,path,clear,offset=0,volume=100){
 signal.throwIfAborted();
 const child=spawn(ffmpeg,['-nostdin','-loglevel','error','-protocol_whitelist',path?'file':'pipe',...(path?['-f','mov']:['-analyzeduration','300000','-probesize','131072']),'-threads','1','-i',path||'pipe:0',...(offset>0?['-ss',String(offset)]:[]),'-vn',...(Number.isInteger(volume)&&volume>=10&&volume<100?['-af','volume='+(volume/100)]:[]),'-t','1200','-ar','48000','-ac','2','-c:a','libopus','-b:a','80k','-threads','1','-f','ogg','-page_duration','100000','pipe:1'],{windowsHide:true,stdio:['pipe','pipe','ignore']});
 const close=()=>{input?.destroy();if(child.exitCode===null)child.kill()};
 let size=0;
 input?.on('data',b=>{size+=b.length;if(size>90000000)close()});
 input?.on('error',close);child.on('error',close);child.stdin.on('error',()=>input?.destroy());
 child.stdout.once('close',close);
 signal.addEventListener('abort',close,{once:true});
 child.once('close',()=>{signal.removeEventListener('abort',close);clear?.()});
 if(input)input.pipe(child.stdin);else child.stdin.end();
 return child.stdout;
}


export function youtubeReply(arg){
 const raw=arg.trim().replace(/^<([^>]+)>$/,'$1');
 const q=raw.replace(/^(?:yt|youtube)(?:\s+|$)/i,'');
 if(/^https?:\/\//i.test(q)){
  let url;
  try{url=new URL(q)}catch{return 'Confere o link do YouTube.'}
  const host=url.hostname.replace(/^(www|m|music)\./,'');
  const id=host==='youtu.be'?url.pathname.slice(1):host==='youtube.com'?
   (url.pathname==='/watch'?url.searchParams.get('v'):url.pathname.match(/^\/(?:shorts|live|embed)\/([^/]+)/)?.[1]):null;
  if(!id||!/^[\w-]{11}$/.test(id))return 'Manda o link de um vídeo do YouTube ou .play (título) (autor).';
  return '▶ **YouTube** · abra o player e aperte play no navegador.\n<https://sherex-rgk.apps.bot-hosting.cloud/#youtube='+id+'>\nVídeo original · <https://www.youtube.com/watch?v='+id+'>';
 }
 if(q===raw)return '';
 const {title,creator}=parseTrack(q);
 if(!title)return 'Use .play youtube (título) (canal) ou .play link-do-vídeo';
 return '🔎 **Buscar no YouTube** · <https://www.youtube.com/results?search_query='+encodeURIComponent([title,creator].filter(Boolean).join(' '))+'>\nPra abrir no player do site, manda .play e o link do vídeo. O som sai no navegador.';
}
