import {createHash} from 'node:crypto';
import {readdirSync,mkdirSync,readFileSync,writeFileSync,unlinkSync} from 'node:fs';
import {join} from 'node:path';
import {Readable} from 'node:stream';
import {draw} from './shuffle.js';

const safe=/^[a-f0-9]{16}$/;
const dir=env=>join(env.DATA_DIR||'./data','memes');
function files(env){
 try{return readdirSync(dir(env)).filter(f=>/^\d+-[a-f0-9]{16}\.mp3$/.test(f))}
 catch{return []}
}
function list(env,g){
 return files(env).filter(f=>f.startsWith(g+'-')).sort();
}
export async function decode(bytes,seconds=12,clip=false){
 const {MPEGDecoder}=await import('mpg123-decoder');
 const d=new MPEGDecoder();
 await d.ready;
 try{
  const blocks=[];let total=0,peak=.15;
  for(let start=0;start<bytes.length;start+=16384){
   const {channelData,sampleRate,samplesDecoded}=d.decode(bytes.subarray(start,start+16384));
   if(!samplesDecoded)continue;
   if(sampleRate<8000||sampleRate>48000||!channelData[0])throw Error('formato');
   let n=Math.floor(samplesDecoded*48000/sampleRate);
   if(clip)n=Math.min(n,48000*seconds-total);
   if(n<=0)break;
   total+=n;if(total>48000*seconds)throw Error('duração');
   const mono=new Float32Array(n);
   for(let j=0;j<n;j++){
    const p=j*sampleRate/48000,i=Math.floor(p);
    const a=channelData[0],b=channelData[1]||a;
    const x=(a[i]+b[i])/2,y=((a[i+1]??a[i])+(b[i+1]??b[i]))/2;
    mono[j]=x+(p-i)*(y-x);peak=Math.max(peak,Math.abs(mono[j]));
   }
   blocks.push(mono);
  }
  if(total<4800||!Number.isFinite(peak))throw Error('vazio');
  const pcm=Buffer.alloc(Math.ceil(total/960)*3840);
  let i=0;
  for(const block of blocks)for(const v of block){
   const x=Math.round(v*18000/peak*Math.min(1,i/300,(total-i)/400));
   pcm.writeInt16LE(x,4*i);pcm.writeInt16LE(x,4*i+2);i++;
  }
  return pcm;
 }finally{d.free()}
}
let adding=false;
export async function manageSound(m,cmd,arg,env){
 const g=m.guildId;
 if(!/^\d+$/.test(g))return 'Servidor inválido.';
 const saved=list(env,g);
 const ids=saved.map(f=>f.slice(g.length+1,-4));
 if(cmd==='meusmemes')return ids.length?'MP3 deste servidor • '+ids.join(', ')+'\n.removermeme código':'Nenhum MP3 adicionado. Use .addmeme com um arquivo seu.';
 if(cmd==='removermeme'){
  if(!safe.test(arg)||!ids.includes(arg))return 'Veja o código em .meusmemes.';
  unlinkSync(join(dir(env),g+'-'+arg+'.mp3'));return 'Removi esse efeito do sorteio.';
 }
 const a=m.attachments.first();
 if(!a||!a.name?.toLowerCase().endsWith('.mp3')||a.size>550000||!/^https:\/\/cdn\.discordapp\.com\/attachments\//.test(a.url))return 'Anexe um MP3 autorizado com até 12 segundos e 550 KB.';
 if(adding)return 'Já estou processando um som.';
 if(saved.length>=50||files(env).length>=160)return 'Coleção cheia. Use .removermeme código.';
 adding=true;
 try{
  const res=await fetch(a.url,{redirect:'error',signal:AbortSignal.timeout(9000)});
  if(!res.ok)throw Error();
  const chunks=[];let len=0;
  for await(const chunk of res.body){
   len+=chunk.length;if(len>550000)throw Error();
   chunks.push(chunk);
  }
  const bytes=Buffer.concat(chunks);
  const id=createHash('sha256').update(bytes).digest('hex').slice(0,16);
  if(ids.includes(id))return 'Esse áudio já está no sorteio.';
  await decode(bytes);
  mkdirSync(dir(env),{recursive:true});
  writeFileSync(join(dir(env),g+'-'+id+'.mp3'),bytes,{flag:'wx'});
  return 'Som adicionado ao .meme! Código '+id+' · '+(13+ids.length)+' efeitos disponíveis aqui.';
 }catch{return 'Não consegui ler o MP3. Confira o formato e os 12 segundos.'}
 finally{adding=false}
}
const normalize=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
const boards=new WeakMap();
export async function onlineSounds(guild,query=''){
 const q=normalize(query);
 let entry=boards.get(guild);
 if(!entry||entry.expires<Date.now()){
  entry={expires:Date.now()+60000,items:Promise.resolve().then(()=>guild.soundboardSounds.fetch()).then(s=>[...s.values()].filter(x=>x.available!==false).sort((a,b)=>a.soundId.localeCompare(b.soundId))).catch(()=>[])};
  boards.set(guild,entry);
 }
 const all=await entry.items;
 const matches=all.filter(x=>normalize(x.name).includes(q));
 const exact=matches.filter(x=>normalize(x.name)===q);
 return (exact.length?exact:matches).map(x=>x.soundId);
}
export function searchLink(q){
 return q?'Buscar no Myinstants • <https://www.myinstants.com/pt/search/?name='+encodeURIComponent(q)+'>':'Myinstants Brasil • <https://www.myinstants.com/pt/index/br/>';
}
export async function pickSound(env,g,online=[],onlyOnline=false,custom){
 if(onlyOnline&&!online.length)return null;
 const local=Array.from({length:12},(_,i)=>'meme'+(i+1)+'.ogg');
 const extra=list(env,g);
 if(custom&&!extra.includes(custom))return null;
 const pick=custom|| (onlyOnline?draw('mi:'+g,online):draw(g,[...local,...extra,...online]));
 if(online.includes(pick))return {soundId:pick};
 if(local.includes(pick))return {file:pick};
 try{return {custom:pick,stream:Readable.from([await decode(readFileSync(join(dir(env),pick)))])}}
 catch{if(custom)return null;return {file:local[draw('fallback:'+g)-1]}}
}
