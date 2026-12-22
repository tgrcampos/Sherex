import {Readable} from 'node:stream';
import {decode} from './effects.js';
export const voiceRate=options=>(options.velocidade??75)-100;
export function soften(pcm){
 // 48 kHz stereo, signed 16-bit. Keep a short tail after the last audible frame.
 let end=pcm.length/4;
 while(end>0&&Math.max(Math.abs(pcm.readInt16LE((end-1)*4)),Math.abs(pcm.readInt16LE((end-1)*4+2)))<150)end--;
 const fade=Math.min(end,1920);
 for(let j=0;j<fade;j++){
  const gain=.5+.5*Math.cos(Math.PI*(j+1)/fade);
  for(const offset of [0,2]){
   const pos=(end-fade+j)*4+offset;
   pcm.writeInt16LE(Math.round(pcm.readInt16LE(pos)*gain),pos);
  }
 }
 pcm.fill(0,end*4);
 return Buffer.concat([pcm,Buffer.alloc(3840*5)]);
}
import {spawn} from 'node:child_process';
import {ffmpeg} from './music.js';

// Interpret WAV chunks with the decoder, never treat metadata as PCM.
export function formatVoice(raw,options={},wav=raw.toString('ascii',0,4)==='RIFF'){
 if(raw.length<480||raw.length>2400000||(!wav&&raw.length%2))throw Error('áudio inválido');
 const rate=Math.min(2,Math.max(.5,Number(options.velocidade??75)/100));
 const filters=['highpass=f=70','lowpass=f=10300'];
 if(wav!=='mp3')filters.push('afftdn=nr=7:nf=-49');
 if(rate!==1)filters.push('atempo='+rate);
 filters.push('apad=pad_len=960','alimiter=limit=0.85:level=false');
 return new Promise((resolve,reject)=>{
  const proc=spawn(ffmpeg,['-nostdin','-v','error','-f',...(wav==='mp3'?['mp3']:wav==='stereo'?['s16le','-ar','48000','-ac','2']:wav?['wav']:['s16le','-ar','24000','-ac','1']),'-i','pipe:0','-af',filters.join(','),'-ac','2','-ar','48000','-f','s16le','pipe:1'],{windowsHide:true,timeout:5000,stdio:['pipe','pipe','ignore']});
  const chunks=[];let n=0;
  proc.on('error',reject);proc.stdin.on('error',reject);
  proc.stdout.on('data',b=>{n+=b.length;if(n>48*192000)proc.kill();else chunks.push(b)});
  proc.on('close',code=>{
   if(code!==0||n<3840||n>48*192000)return reject(Error('formato de voz inválido'));
   const pcm=Buffer.concat(chunks,Math.ceil(n/3840)*3840);
   resolve(soften(pcm));
  });
  proc.stdin.end(raw);
 });
}
async function geminiTTS(clean,options){
 const model=options.preview?'gemini-3.8-flash-tts':'gemini-3.8-flash-lite-tts';
 const res=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{
  method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':process.env.GEMINI_API_KEY},
  body:JSON.stringify({
   contents:[{parts:[{text:options.preview?clean:'Leia em português brasileiro com dicção nítida, entonação natural de uma jovem adulta e início bem articulado. Use pausas leves nas vírgulas, tom de conversa entre amigos e inflexão de pergunta quando couber. Leia só o texto após a quebra de linha, sem responder ou acrescentar palavras.\n'+clean}]}],
   generationConfig:{responseModalities:['AUDIO'],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:'Despina'}}}}
  }),signal:AbortSignal.timeout(options.preview?12000:8500)
 });
 if(!res.ok)throw Error('HTTP '+res.status);
 const data=await res.json();
 const audio=data?.candidates?.[0]?.content?.parts?.find(x=>x.inlineData?.data)?.inlineData;
 if(!audio||audio.data.length>3200000)throw Error('resposta de voz inválida');
 const raw=Buffer.from(audio.data,'base64');
 if(raw.length<480)throw Error('resposta vazia');
 if(raw.toString('ascii',0,4)!=='RIFF'&&!/^audio\/(l16|pcm)\b/i.test(audio.mimeType||''))throw Error('formato');
 return formatVoice(raw,options);
}
const pronounce=new Map(Object.entries({
 'rgk':'érre gê cá','ia':'i á','fps':'éfe pê ésse','cpu':'cê pê u','gpu':'gê pê u','pc':'pê cê','xp':'xis pê','gb':'giga bytes','br':'bê érre','discord':'Discórdi','online':'on láine','afk':'á éfe cá','pvp':'pê vê pê','pq':'por que','vlw':'valeu','pfv':'por favor','msg':'mensagem','vdd':'verdade','hj':'hoje','vc':'você','vcs':'vocês','tbm':'também','dps':'depois','oq':'o que','qnd':'quando','q':'que','kd':'cadê','obg':'obrigado','dnv':'de novo','flw':'falou','slk':'cê é louco','msm':'mesmo','gnt':'gente','cmg':'comigo','ctz':'certeza','pprt':'papo reto','mdss':'meu Deus','ngm':'ninguém','tb':'também','bjs':'beijos'
}));
const letters='á bê cê dê é éfe gê agá i jota cá éle ême êne ó pê quê érre ésse tê u vê dáblio xis ípsilon zê'.split(' ');
export function cleanText(text){
 return text.replace(/https?:\/\/\S+|<[@#][!&]?\d+>|<a?:\w+:\d+>/gi,' ')
 .replace(/\b(?:kkkk+|rsrs(?:rs)*)\b/gi,'ha ha')
 .replace(/\b(placar|ganhou|perdeu|ficou) (\d+)\s*x\s*(\d+)\b/gi,'$1 $2 a $3')
 .replace(/\b(\d+)\s*km\/h\b/gi,'$1 quilômetros por hora')
 .replace(/(\d+)\s*°\s*C\b/gi,'$1 graus Celsius')
 .replace(/R\$\s*(\d+)(?:,(\d{2}))?(?![\d.,]\d)/gi,(_,r,c)=>Number(r)+(Number(r)===1?' real':' reais')+(Number(c)?' e '+Number(c)+(Number(c)===1?' centavo':' centavos'):''))
 .replace(/\b(\d+)\s*ms\b/gi,'$1 milissegundos')
 .replace(/\b(\d+)\s*%/g,'$1 por cento')
 .replace(/\bsoletr(?:a|e|ar)\s+([a-z]{1,28})\b/gi,(_,word)=>word.toLowerCase().split('').map(l=>letters[l.charCodeAt(0)-97]).join(', '))
 .replace(/\b([01]?\d|2[0-3]):([0-5]\d)\b/g,(_,h,m)=>Number(h)+(Number(h)===1?' hora':' horas')+(Number(m)?' e '+Number(m)+(Number(m)===1?' minuto':' minutos'):''))
 .replace(/\b(\d+)\s*GB\b/gi,'$1 gigabytes')
 .replace(/(?<![\p{L}\d])[a-z]+(?![\p{L}\d])/giu,w=>w.toLowerCase()==='ia'&&w!=='IA'?w:pronounce.get(w.toLowerCase())||w)
 .replace(/https?:\/\/\S+/gi,' ').replace(/[*_`~]+/g,'').replace(/\s*\n+/g,', ').replace(/([.!?])[, ]+,/g,'$1 ').replace(/([!?])\1+/g,'$1').replace(/\b(?:kkkk*|rsrs)+\b/gi,'').replace(/\s+/g,' ').replace(/\bsher[eé][xk]\b/gi,'Xeréx').replace(/\b(?:gg)\b/gi,'gê gê').replace(/\b(?:mds)\b/gi,'meu Deus').replace(/\b(?:tmj)\b/gi,'tamo junto').replace(/\bcall\b/gi,'cól').replace(/\bvcs?\b/gi,w=>w.length===3?'vocês':'você').replace(/\btbm\b/gi,'também').replace(/\bblz\b/gi,'beleza').replace(/\bpq\b/gi,'por que').replace(/\bkkk+\b/gi,'ha ha').replace(/[<>&\u0000-\u001f]/g,' ').trim();
}
export async function natural(text,options={}){
 const voice='pt-BR-ThalitaMultilingualNeural';
 const clean=cleanText(text);
 if(!clean)return Buffer.alloc(3840);
 if(process.env.GEMINI_API_KEY&&options.preview===true&&options.speaker==='sherex-br2'){
  try{return await geminiTTS(clean,options).catch(async err=>{
   if(err.message!=='HTTP 503')throw err;
   await new Promise(resolve=>setTimeout(resolve,2500));
   return geminiTTS(clean,options);
  })}catch(e){
   console.warn('[TTS] Despina indisponível',/^HTTP [0-9]{3}$/.test(e.message)?e.message:'falha de síntese');
   throw Error('prévia indisponível');
  }
 }
 if(options.preview)throw Error('prévia sem chave');
 const edgeRaw=async()=>{
 const {EdgeTTS}=await import('@andresaya/edge-tts');
 const speed=voiceRate(options);
 const {audio}=await new EdgeTTS().generate(clean,voice,{rate:(speed>0?'+':'')+speed+'%',pitch:'+0Hz',timeout:5500,signal:AbortSignal.timeout(7500)});
 if(!audio?.length||audio.length>600000)throw Error('áudio');
 try{return await formatVoice(Buffer.from(audio),{velocidade:100},'mp3')}catch{return soften(await decode(audio,26))}
 };
 const edge=async()=>{
  if(Date.now()<edgeAt)throw Error('HTTP 429');
  try{return await edgeRaw()}catch(err){
   if(Number(err.status)===429||/\b429\b/.test(err.message)){
    edgeAt=Date.now()+15000;
    throw Error('HTTP 429');
   }
   throw err;
  }
 };
 const choice=options.voiceTurn;
 if(choice?.engine==='edge')return edge();
 if(choice?.engine==='gemini'&&Date.now()>=resumeAt)return geminiTTS(clean,options).catch(err=>{
  if(err.message==='HTTP 429')resumeAt=Date.now()+60000;
  throw err;
 });
 if(!process.env.GEMINI_API_KEY||Date.now()<resumeAt){
  const pcm=await edge();if(choice)choice.engine='edge';return pcm;
 }
 let timer;
 const primary=geminiTTS(clean,options).catch(err=>{
  // A slow request must not disable the next clause. Back off for explicit limits only.
  if(err.message==='HTTP 429')resumeAt=Date.now()+60000;
  else if(/^HTTP (400|401|403|404)$/.test(err.message))resumeAt=Date.now()+30000;
  throw err;
 });
 const backup=new Promise((resolve,reject)=>{
   let started=false;
   function start(){if(!started){started=true;edge().then(resolve,reject)}}
   if(Date.now()>=edgeAt)timer=setTimeout(start,140);
   primary.catch(start);
 });
 try{
  const {engine,pcm}=await Promise.any([primary.then(pcm=>({engine:'gemini',pcm})),backup.then(pcm=>({engine:'edge',pcm}))]);
  if(choice)choice.engine=engine;
  return pcm;
 }finally{clearTimeout(timer)}
}
let resumeAt=0,edgeAt=0;
const cache=new Map();
function storeSpeech(key,pcm){
 if(cache.size>=3&&!cache.has(key))cache.delete(cache.keys().next().value);
 const expiry=Symbol();
 cache.set(key,{clip:Buffer.from(pcm),expiry});
 expireSpeech(key,expiry);
}
function expireSpeech(key,expiry){
 // The timer must never retain evicted PCM buffers.
 setTimeout(()=>{if(cache.get(key)?.expiry===expiry)cache.delete(key)},60000).unref();
}
const lanes=[Promise.resolve(),Promise.resolve()];
const depth=[0,0];
export async function speak(text,strict=false,options={}){
 const lane=depth[0]<=depth[1]?0:1;
 depth[lane]++;
 const job=lanes[lane].then(async()=>{
  let pcm;
  const key=options.cacheScope&&JSON.stringify([options.cacheScope,text,options.velocidade,options.speaker,options.preview]);
  if(key&&cache.has(key))pcm=Buffer.from(cache.get(key).clip);
  else{
   pcm=await natural(text,options);
   if(key&&pcm.length<=1000000)storeSpeech(key,pcm);
  }
  const gain=(options.volume??100)/100;
  if(gain<1)for(let i=0;i<pcm.length;i+=2)pcm.writeInt16LE(Math.round(pcm.readInt16LE(i)*gain),i);
  return Readable.from([pcm]);
 });
 lanes[lane]=job.then(()=>{},()=>{}).finally(()=>{depth[lane]--});
 return job;
}
