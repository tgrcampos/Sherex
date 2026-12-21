import {parseTrack,youtubeReply} from './music.js';

const cache=new Map();
const spotify=id=>'https://open.spotify.com/track/'+id;
const youtube=id=>'https://www.youtube.com/watch?v='+id;
const button=(label,url)=>({type:2,style:5,label,url});
const safe=s=>String(s||'').replace(/[<>@*_~\x60\[\]\\\r\n]/g,' ').replace(/\s+/g,' ').trim().slice(0,110);
export function input(arg){
 const raw=arg.trim().replace(/^<([^>]+)>$/,'$1').replace(/^(?:spotify|sp|ytm|yt|youtube music|youtube)(?:\s+|$)/i,'').trim().replace(/^<([^>]+)>$/,'$1');
 const sp=raw.match(/^(?:https?:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?track\/|spotify:track:)([A-Za-z0-9]{22})(?:[?#].*)?$/i);
 if(sp)return {s:sp[1]};
 if(/^https?:\/\//i.test(raw)){
  const id=youtubeReply(raw).match(/#youtube=([\w-]{11})>/)?.[1];
  return id?{y:id}:null;
 }
 if(!raw||raw.length>180||/[:<>@]|www\.|https?:|\d{8}/i.test(raw))return null;
 const {title,creator}=parseTrack(raw);
 return title?{q:[title,creator].filter(Boolean).join(' ')}:null;
}
async function read(url,signal){
 const r=await fetch(url,{signal,redirect:'error'});
 if(!r.ok)throw Error('Catálogo indisponível');
 return r.text();
}
let auth;
async function api(url,signal,headers,body){
 const response=await fetch(url,{headers,signal,redirect:'error',...(body?{method:'POST',body}:{})});
 if(!response.ok)throw Error('Busca indisponível');
 return response.json();
}
async function official(item,env,signal){
 const query=encodeURIComponent(item.term||item.name||item.q||'');
 if(!query)return;
 await Promise.allSettled([
  (async()=>{
   if(item.s||!env.SPOTIFY_CLIENT_ID||!env.SPOTIFY_CLIENT_SECRET)return;
   if(!auth||auth.until<Date.now()){
    const basic=Buffer.from(env.SPOTIFY_CLIENT_ID+':'+env.SPOTIFY_CLIENT_SECRET).toString('base64');
    const token=await api('https://accounts.spotify.com/api/token',signal,{Authorization:'Basic '+basic,'Content-Type':'application/x-www-form-urlencoded'},'grant_type=client_credentials');
    auth={value:token.access_token,until:Date.now()+1000*(token.expires_in-90)};
   }
   const r=await api('https://api.spotify.com/v1/search?type=track&market=BR&limit=1&q='+query,signal,{Authorization:'Bearer '+auth.value});
   const id=r.tracks?.items?.[0]?.id;
   if(/^[A-Za-z0-9]{22}$/.test(id||''))item.s=id;
  })(),
  (async()=>{
   if(item.y||!env.YOUTUBE_API_KEY)return;
   const r=await api('https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=1&videoEmbeddable=true&regionCode=BR&q='+query,signal,{'X-Goog-Api-Key':env.YOUTUBE_API_KEY});
   const id=r.items?.[0]?.id?.videoId;
   if(/^[\w-]{11}$/.test(id||''))item.y=id;
  })()
 ]);
}
async function lookup(data,readText){
 const signal=AbortSignal.timeout(5500);
 const item={...data};
 let path;
 if(item.q){
  const r=JSON.parse(await readText('https://api.deezer.com/search?limit=5&q='+encodeURIComponent(item.q),signal));
  const hit=r.data?.find(x=>x.title&&x.artist?.name&&Number.isSafeInteger(x.id));
  if(!hit)return item;
  item.name=safe(hit.title)+' · '+safe(hit.artist.name);
  item.term=safe(hit.title)+' '+safe(hit.artist.name);
  path='d/'+hit.id;
 }else path=item.s?'s/'+item.s:'y/'+item.y;
 try{
  const html=(await readText('https://song.link/'+path,signal)).replaceAll('\\/','/').replaceAll('&amp;','&');
  item.s??=html.match(/open\.spotify\.com\/track\/([a-zA-Z0-9]{22})/)?.[1];
  item.y??=html.match(/(?:youtu\.be\/|youtube\.com\/watch\?v=)([\w-]{11})/)?.[1];
  const title=html.match(/<title[^>]*>([^<]+) by ([^<]+)<\/title>/i);
  if(!item.name&&title){item.name=safe(title[1])+' · '+safe(title[2]);item.song=true}
 }catch{}
 if(!item.name&&data.s){
  try{
   const html=await readText(spotify(data.s),AbortSignal.timeout(3500));
   const title=html.match(/<title[^>]*>([^<]+) - song(?: and lyrics)? by ([^<]+) \| Spotify/i);
   if(title)item.name=safe(title[1])+' · '+safe(title[2]);
  }catch{}
 }
 if(!item.name){
  const url=data.s?'https://open.spotify.com/oembed?url='+encodeURIComponent(spotify(data.s)):'https://www.youtube.com/oembed?format=json&url='+encodeURIComponent(youtube(data.y));
  try{item.name=safe(JSON.parse(await readText(url,AbortSignal.timeout(3000))).title)}catch{}
 }
 return item;
}
// Share in-flight metadata across concurrent requests. Never cache audio URLs here.
const identifying=new Map();
export async function identify(data){
 const key=JSON.stringify(data);
 if(identifying.has(key))return identifying.get(key);
 const job=resolveTitle(data).finally(()=>identifying.delete(key));
 identifying.set(key,job);
 return job;
}
async function resolveTitle(data){
 const key=JSON.stringify(data);
 const hit=cache.get(key);
 if(hit&&hit.until>Date.now())return hit.promise;
 let item;
 if(data.s){
  const url=spotify(data.s);
  const ctrl=new AbortController();
  const signal=AbortSignal.any([ctrl.signal,AbortSignal.timeout(3400)]);
  const direct=async()=>{
   const page=await read(url,signal);
   const found=page.match(/<title[^>]*>([^<]+) - song(?: and lyrics)? by ([^<]+) \| Spotify/i);
   if(!found)throw Error('sem artista');
   return {...data,name:safe(found[1])+' · '+safe(found[2])};
  };
  const mirror=async()=>{
   const page=await read('https://song.link/s/'+data.s,signal);
   const found=page.match(/<title[^>]*>([^<]+) by ([^<]+)<\/title>/i);
   if(!found)throw Error('sem título');
   const y=page.match(/(?:youtu\.be\/|youtube\.com\/watch\?v=)([\w-]{11})/)?.[1];
   return {...data,name:safe(found[1])+' · '+safe(found[2]),song:true,...(y?{y}:{})};
  };
  try{item=await Promise.any([direct(),mirror()])}
  catch{
   item={...data};
   try{
    const raw=await read('https://open.spotify.com/oembed?url='+encodeURIComponent(url),AbortSignal.timeout(2000));
    item.name=safe(JSON.parse(raw).title);
   }catch{}
  }finally{ctrl.abort()}
 }else item=await lookup(data,read);
 if(item.name){
  if(cache.size>=150)cache.delete(cache.keys().next().value);
  cache.set(key,{until:Date.now()+600000,promise:Promise.resolve(item)});
 }
 return item;
}
export async function songTitle(arg){
 const data=input(arg);
 if(!data)return '';
 if(data.q){
  const {title,creator}=parseTrack(arg.replace(/^(?:spotify|sp|youtube music|youtube|ytm|yt)\s+/i,''));
  return creator?title+' · '+creator:data.q;
 }
 const hit=await identify(data);
 return hit.name||'';
}
export async function musicSearch(arg,readText=read,env=process.env){
 const data=input(arg);
 if(!data)return 'Manda .play música e artista, ou um link de faixa do Spotify ou vídeo do YouTube.';
 const key=JSON.stringify(data);
 let hit=cache.get(key);
 if(!hit||hit.until<Date.now()||readText!==read){
  hit={until:Date.now()+600000,promise:lookup(data,readText).catch(()=>data).then(async item=>{await official(item,env,AbortSignal.timeout(3200));return item})};
  if(readText===read){
   if(cache.size>=150)cache.delete(cache.keys().next().value);
   cache.set(key,hit);
  }
 }
 const item=await hit.promise;
 if(!item.name&&readText===read&&cache.get(key)===hit)cache.delete(key);
 const q=encodeURIComponent(item.term||item.name||item.q||'');
 const buttons=[];
 if(item.s)buttons.push(button('Spotify',spotify(item.s)));
 else if(q)buttons.push(button('Buscar no Spotify','https://open.spotify.com/search/'+q));
 if(item.y)buttons.push(button('YouTube',youtube(item.y)),button('Player do Sherex','https://sherex-rgk.apps.bot-hosting.cloud/#youtube='+item.y));
 else if(q)buttons.push(button('Buscar no YouTube','https://www.youtube.com/results?search_query='+q));
 if(/^(?:yt|youtube)\s/i.test(arg)&&buttons.length>1&&buttons[0].label.includes('Spotify'))buttons.unshift(buttons.splice(1,1)[0]);
 const head=item.name?'🎵 **'+item.name+'**':item.q?'🔍 **'+safe(item.q)+'**':'🎧 **Abrir faixa**';
 return {content:head+'\nOs botões abrem o app ou navegador. Na call, use .play e o nome para buscar uma versão disponível.',components:[{type:1,components:buttons}],allowedMentions:{parse:[]}};
}
export function useCatalog(arg){
 if(/^arquivo(?:\s|$)/i.test(arg))return false;
 if(/^(?:spotify|sp|youtube music|youtube|ytm|yt)(?:\s|$)/i.test(arg))return true;
 return !/^(?:\(.+\)\s*\(.+\)|"[^"]+"\s+"[^"]+"|hava nagila|israel|sherex funk|funk)$/i.test(arg)&&!arg.includes('|');
}
