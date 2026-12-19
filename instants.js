import {draw} from './shuffle.js';
import {decode} from './effects.js';
import {Readable} from 'node:stream';
const catalog=[
 [
  "faaah.mp3",
  "faaah-63455"
 ],
 [
  "o-palmeiras-nao-tem-mundial.mp3",
  "o-palmeiras-nao-tem-mundial-54785"
 ],
 [
  "e-o-pix-nada-ainda.mp3",
  "e-o-pix-nada-ainda-72418"
 ],
 [
  "dexter-meme.mp3",
  "dexter-meme-26140"
 ],
 [
  "a-risada-do-kiko.mp3",
  "a-risada-do-kiko-65965"
 ],
 [
  "song-aura.mp3",
  "song-aura-34116"
 ],
 [
  "pi-de-palavrao-da-tv-08112013.mp3",
  "efeito-pi-censura-82327"
 ],
 [
  "record-scratch-sound-effect.mp3",
  "disco-arranhado-efeito-sonoro"
 ],
 [
  "videoplayback-online-audio-converter_0xZy2wv.mp3",
  "buzina-dj-67503"
 ],
 [
  "mola-boina-boing.mp3",
  "mola-boina-boing-24631"
 ],
 [
  "buzina-de-palhaco-efeito-sonoro-completo.mp3",
  "buzina-de-palhaco-efeito-sonoro-completo-94247"
 ],
 [
  "zoeira-efeito-caixa-registradora.mp3",
  "zoeira-efeito-caixa-registradora-60469"
 ],
 [
  "efeito-sonoro-alerta.mp3",
  "efeito-sonoro-alerta-76179"
 ]
];
const root='https://www.myinstants.com';
const names=catalog.map(([,slug])=>slug);
const fold=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export function instantChoices(arg){
 const match=arg.match(/^https:\/\/(?:www\.)?myinstants\.com\/[a-z]{2}(?:-[a-z]{2})?\/instant\/([a-z0-9_-]{1,180})\/?(?:\?[^\s<>]*)?$/i);
 if(match)return [match[1]];
 if(!arg)return names;
 const q=fold(arg);
 return q?names.filter(slug=>fold(slug).includes(q)):[];
}
async function limited(url,max,signal){
 const res=await fetch(url,{signal,redirect:'error'});
 if(!res.ok||Number(res.headers.get('content-length'))>max){await res.body?.cancel();throw Error('indisponível')}
 const chunks=[];let size=0;
 for await(const b of res.body){size+=b.length;if(size>max)throw Error('tamanho');chunks.push(b)}
 return Buffer.concat(chunks);
}
const blocked=/gemid|gemi[-_]|gemer|putar|porn|sexo|sexual|estourad|earrape|nsfw|pinto[-_]|gozand|orgasm|xvideo|xxx|safad|[-_]cu[-_]|[-_]uc[-_]|penis|buceta|caralh|foder|viado|veado|rapazes|troll|pedof|kys|suicid|nazis?|hitler|casino|aposta|betano|[-_]bet[-_]/i;
export function parseBrazil(html){
 const entries=new Map(),files=new Set();
 for(const [,file,slug] of html.matchAll(/play\('\/media\/sounds\/([a-z0-9_-]{1,200}\.mp3)',\s*'loader-\d+',\s*'([a-z0-9_-]{1,180})'\)/gi)){
  if(blocked.test(file+'-'+slug)||files.has(file)||entries.has(slug))continue;
  entries.set(slug,file);files.add(file);
  if(entries.size>=80)break;
 }
 return entries;
}
let chart=new Map(),expires=0,refresh;
const lastPlayed=new Map(),skipped=new Set();
const titles=new Map(),compressed=new Map(),downloads=new Map();
export function chartDetails(){
 return currentBrazil().map(slug=>({slug,name:titles.get(slug)||slug.replace(/-\d+$/,'').replaceAll('-',' ')}));
}
export async function preview(slug){
 const file=chart.get(slug);
 if(!file||skipped.has(slug))throw Error('indisponível');
 const cached=compressed.get(file);
 if(cached&&cached.until>Date.now())return cached.bytes;
 if(downloads.has(file))return downloads.get(file);
 if(downloads.size>=4)throw Error('ocupado');
 const job=limited(root+'/media/sounds/'+file,550000,AbortSignal.timeout(4000)).then(bytes=>{
  if(bytes.length<500)throw Error('vazio');
  if(compressed.size>=8)compressed.delete(compressed.keys().next().value);
  compressed.set(file,{bytes,until:Date.now()+1800000});
  return bytes;
 }).catch(e=>{if(['vazio','tamanho'].includes(e.message))skipped.add(slug);throw e})
 .finally(()=>downloads.delete(file));
 downloads.set(file,job);
 return job;
}
function readTitles(html){
 titles.clear();
 for(const [,slug,label] of html.matchAll(/'([a-z0-9_-]{1,180})'\)"[^>]*title="Tocar o som de ([^"]+)"/gi)){
  if(!chart.has(slug))continue;
  const text=label.replace(/&amp;/g,'&').replace(/&#x27;|&#39;/g,"'").replace(/&quot;/g,'"').trim();
  titles.set(slug,text.slice(0,95));
 }
}
export async function brazil(){
 if(expires>Date.now())return chart;
 if(!refresh)refresh=(async()=>{
  try{
   const html=await limited(root+'/pt/index/br/',650000,AbortSignal.timeout(4000));
   const entries=parseBrazil(html.toString());
   if(entries.size<2)throw Error('ranking');
   chart=entries;readTitles(html.toString());skipped.clear();expires=Date.now()+1800000;
  }catch{expires=Date.now()+300000}
  finally{refresh=null}
  return chart;
 })();
 return refresh;
}
export function currentBrazil(){return [...chart.keys()].filter(x=>!skipped.has(x))}
export function trimIntro(pcm){
 // Cut quiet leading frames, keeping 20 ms before the first audible sound.
 for(let i=0;i<pcm.length;i+=4){
  if(Math.abs(pcm.readInt16LE(i))>250)return pcm.subarray(Math.max(0,Math.floor(i/3840)-1)*3840);
 }
 return pcm;
}
export async function trending(g,allowBackup=true){
 await brazil();
 const pool=currentBrazil().sort();
 const signal=AbortSignal.timeout(6500);
 for(let i=0;i<Math.min(4,pool.length)&&!signal.aborted;i++){
  const slug=draw('br:'+g,pool);
  if(lastPlayed.get(g)===slug)continue;
  try{
   const mp3=await preview(slug);
   const pcm=await decode(mp3,35,false);
   lastPlayed.set(g,slug);
   return {stream:Readable.from([pcm]),slug};
  }catch(e){if(!signal.aborted&&['tamanho','vazio','formato','duração'].includes(e.message))skipped.add(slug)}
 }
 if(allowBackup){
  let result=await instant(g,[...names]);
  if(result&&result.slug===lastPlayed.get(g))result=await instant(g,[...names]);
  if(result)lastPlayed.set(g,result.slug);
  return result;
 }
}
export async function instant(g,choices=names){
 if(choices===names)return trending(g);
 if(!choices.length)return;
 const signal=AbortSignal.timeout(5500);
 for(let i=0;i<Math.min(2,choices.length);i++){
  const slug=draw('my:'+g+':'+(choices.length===names.length?'all':'tema'),choices);
  if(!/^[a-z0-9_-]{1,180}$/i.test(slug))return;
  try{
   let file=catalog.find(x=>x[1]===slug)?.[0];
   if(!file){
    const page=await limited(root+'/pt/instant/'+slug+'/',400000,signal);
    file=page.toString().match(/property="og:audio"\s+content="https:\/\/www\.myinstants\.com\/media\/sounds\/([a-z0-9_-]+\.mp3)"/i)?.[1];
   }
   if(!file)continue;
   const mp3=await limited(root+'/media/sounds/'+file,550000,signal);
   const pcm=await decode(mp3);
   return {stream:Readable.from([pcm]),slug};
  }catch{if(signal.aborted)break}
 }
}


let scares=new Map(),scareExpiry=0;
export function parseScares(html){
 return new Map([...parseBrazil(html)].filter(([slug,file])=>{
  const name=fold(slug+' '+file);
  return /\b(?:sustos?|jump ?scare|terror|horror|grito|scary)\b/.test(name)&&!/\b(?:alto|loud|bass|boost|estourado|volume|explosao|moan|18|ear|rape|earrape|altofalante)\b/.test(name);
 }));
}
export async function scare(g){
 if(Date.now()>=scareExpiry){
  scareExpiry=Date.now()+60000;
  try{
   const html=await limited(root+'/pt/search/?name=susto',800000,AbortSignal.timeout(4000));
   const entries=parseScares(html.toString());
   if(entries.size){scares=entries;scareExpiry=Date.now()+1800000}
  }catch{}
 }
 const pool=[...scares.keys()].sort();
 const signal=AbortSignal.timeout(7000);
 for(let i=0;i<Math.min(pool.length,4)&&!signal.aborted;i++){
  const slug=draw('susto:'+g,pool);
  try{
   const bytes=await limited(root+'/media/sounds/'+scares.get(slug),550000,signal);
   const pcm=await decode(bytes,10,false);
   for(let j=0;j<pcm.length;j+=2)pcm.writeInt16LE(Math.round(pcm.readInt16LE(j)*.45),j);
   return {stream:Readable.from([pcm]),slug};
  }catch{}
 }
 // Curto acorde de suspense local quando o catálogo estiver indisponível.
 const pcm=Buffer.alloc(192000);
 for(let i=0;i<48000;i++){
  const t=i/48000;
  const sample=Math.round(2200*Math.min(1,t*120)*Math.exp(-4*t)*(Math.sin(6.283*t*(430-170*t))+Math.sin(6.283*t*(465-180*t))+Math.sin(6.283*t*68)));
  pcm.writeInt16LE(sample,i*4);pcm.writeInt16LE(sample,i*4+2);
 }
 return {stream:Readable.from([pcm])};
}
