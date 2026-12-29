import {turn as respondTurn,together} from './call6.js';
import {shareable} from './resenha.js';
import {pauta} from './reuniao.js';
import {nextSpeaker,overlaps} from './voice-group.js';
import {spokenReply,respostaColetiva} from './conversa-voz.js';
import Opus from 'opusscript';
import {request} from './services.js';

export function wav16(pcm){
 const h=Buffer.alloc(44);
 h.write('RIFF');h.writeUInt32LE(36+pcm.length,4);h.write('WAVEfmt ',8);
 h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);
 h.writeUInt32LE(16000,24);h.writeUInt32LE(32000,28);
 h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);
 h.writeUInt32LE(pcm.length,40);
 return Buffer.concat([h,pcm]);
}
export async function transcribe(pcm,env,get=request){
 const data=await get('https://api.cloudflare.com/client/v4/accounts/'+encodeURIComponent(env.CF_ACCOUNT_ID)+'/ai/run/@cf/openai/whisper-large-v3-turbo',{},{
 method:'POST',headers:{Authorization:'Bearer '+env.CF_API_TOKEN,'Content-Type':'application/json'},
 body:JSON.stringify({audio:wav16(pcm).toString('base64'),language:'pt',vad_filter:true})});
 const result=data.result;
 return result?.text?.trim()||result?.segments?.map(x=>x.text?.trim()).filter(Boolean).join(' ')||'';
}

// Look at PCM energy even when an open mic sends packets continuously.
export function level(block){
 let sum=0;
 for(let i=0;i+1<block.length;i+=4)sum+=block.readInt16LE(i)**2;
 return Math.sqrt(sum/Math.max(1,Math.ceil(block.length/4)));
}
export function prepareInput(pcm){
 let peak=0;
 for(let i=0;i+1<pcm.length;i+=2)peak=Math.max(peak,Math.abs(pcm.readInt16LE(i)));
 if(peak<40||peak>10000)return pcm;
 const gain=Math.min(6,12000/peak);
 const out=Buffer.alloc(pcm.length);
 for(let i=0;i+1<pcm.length;i+=2)out.writeInt16LE(Math.round(pcm.readInt16LE(i)*gain),i);
 return out;
}
export async function capture(input,signal,valid,session){
 const decoder=new Opus(16000,1,Opus.Application.VOIP);
 const close=()=>input.destroy(),parts=[];
 let size=0,lastVoice=0,peak=0,silence=setTimeout(close,1200);
 const timer=setTimeout(close,Math.min(12000,session.until-Date.now()));
 session.interrupt=close;
 signal.addEventListener('abort',close,{once:true});
 try{
  if(!valid())return;
  for await(const packet of input){
   if(!valid())return;
   let block;
   try{block=Buffer.from(decoder.decode(packet))}catch{continue}
   parts.push(block);size+=block.length;
   const rms=level(block);
   peak=Math.max(rms,peak*.99);
   if(rms>=Math.max(24,Math.min(140,peak*.055))){
    lastVoice=size;
    clearTimeout(silence);
    silence=setTimeout(close,lastVoice<24000?820:620);
   }
   if(size>=384000||size-lastVoice>=(lastVoice?(lastVoice<24000?26240:19840):32000))break;
  }
 }catch(e){if(e.code!=='ERR_STREAM_PREMATURE_CLOSE')throw e}
 finally{
  session.interrupt=null;
  signal.removeEventListener('abort',close);
  clearTimeout(timer);clearTimeout(silence);close();decoder.delete();
 }
 if(size>=4480&&valid())return Buffer.concat(parts,Math.min(size,lastVoice?lastVoice+4480:size,384000));
}

// Reject digital silence before a network request. Keep quiet real speech.
export function audible(pcm){
 let peaks=0;
 for(let j=0;j+1<pcm.length;j+=8)if(Math.abs(pcm.readInt16LE(j))>=40&&++peaks>=12)return true;
 return false;
}
export async function answer(receiver,id,signal,notify,valid,env,mode,session){
 if(!session?.users||!valid())return;
 if(session.initial){
  session.heardAt=Date.now();
  session.sttMs=0;
  const q=session.initial;session.initial='';
  const profile=session.users.get(id);
  if(!profile?.allowed())return;
  const result=await respondTurn(session,id,q,(line,p)=>spokenReply(line,p,env,session.mode||mode));
  session.thinkMs=Date.now()-session.heardAt;
  if(valid()&&profile.allowed()){session.resume=true;return result}
  return;
 }
 let announced=false;
 while(valid()&&!signal.aborted&&Date.now()<session.until){
  session.current=null;
  const queued=session.waiting?.size;
  const ready=nextSpeaker(receiver,session,signal,valid,first=>overlaps(receiver,session,signal,valid,first,capture));
  if(!announced&&!queued)void Promise.resolve().then(()=>valid()&&!signal.aborted&&notify('🎙️ Pode falar! Vou juntar as falas simultâneas. Para entrar, use .ouvir ou clique em Participar.')).catch(()=>{});
  announced=!queued;
  const turn=await ready;
  if(!turn)return;
  session.current=turn.id;
  const active=()=>valid()&&!signal.aborted&&session.users.get(turn.id)===turn.profile&&turn.profile.allowed();
  let pcm;
  try{
   if(turn.pcm){
    session.interrupt=turn.cancel;
    signal.addEventListener('abort',turn.cancel,{once:true});
    pcm=await turn.pcm;
   }else if(!turn.summary)pcm=await capture(turn.input,signal,active,session);
  }finally{
   turn.detach?.();
   if(turn.cancel){
    signal.removeEventListener('abort',turn.cancel);
    turn.cancel();session.interrupt=null;
   }
  }
  if((!turn.summary&&(!pcm||!audible(pcm)))||!active())continue;
  session.heardAt=Date.now();
  announced=session.mode==='reuniao';
  if(!announced)void Promise.resolve(notify('Preparando a resposta…')).catch(()=>{});
  const text=turn.summary?'resumo da call':await transcribe(prepareInput(pcm),env,(url,params,opts)=>request(url,params,{...opts,signal}));
  session.sttMs=Date.now()-session.heardAt;
  if(!active())continue;
  if(!turn.summary&&session.mode==='silencioso'&&!/^(parar|encerrar|parar de ouvir)[.! ]*$/i.test(text)&&!/\b(?:shere[xk]|xerex|chere[xk])\b/i.test(text))continue;
  if(!text)continue;
  if(/\d{7,}|https?:|@/i.test(text)){
   session.resume=true;
   return 'Repete a pergunta sem dados pessoais, por favor.';
  }
  if(/^(?:parar|encerrar|pode parar|parar de ouvir|fim da conversa|tchau sherex)[!. ]*$/i.test(text)){
   if(turn.id===id)return;
   session.leave(turn.id);continue;
  }
  const normalized=text.toLowerCase().replace(/[.!?, ]+/g,' ').trim();
  if(session.lastAt>session.heardAt-2400&&normalized.length>14&&session.lastLine===normalized)continue;
  if(/^(?:hum+|aham+|uhum+|hmm+|ah+|eh+|hã+|obrigado por assistir|legendas pela comunidade amara org)$/.test(normalized))continue;
  const revision=session.revision;
  const extras=!turn.summary&&shareable(text)?[...session.waiting.values()]:[];
  let encerrar=false;
  const others=await Promise.all(extras.map(async item=>{
   const live=()=>active()&&Date.now()<session.until&&session.waiting.get(item.id)===item&&session.users.get(item.id)===item.profile&&item.profile.allowed();
   try{
    const audio=await item.pcm;
    if(!live()||!audio||!audible(audio))return;
    const line=await transcribe(prepareInput(audio),env,(url,params,opts)=>request(url,params,{...opts,signal}));
    if(!live()||!line||!shareable(line)||/^(?:hum+|aham+|uhum+|hmm+|ah+|eh+|obrigado por assistir)[.! ]*$/i.test(line))return;
    if(/^(?:parar|encerrar|pode parar|parar de ouvir|fim da conversa|tchau sherex)[!. ]*$/i.test(line)){
     if(item.id===id)encerrar=true;
     else session.leave(item.id);
     return;
    }
    if(session.mode==='silencioso'&&!/\b(?:shere[xk]|xerex|chere[xk])\b/i.test(line))return;
    return {id:item.id,profile:item.profile,text:line};
   }catch{return}
   finally{item.cancel()}
  }));
  if(encerrar)return;
  if(!active()||revision!==session.revision||Date.now()>=session.until)continue;
  const rows=[{id:turn.id,profile:turn.profile,text},...others.filter(Boolean)];
  const reuniao=pauta(session,rows,turn.summary);
  if(reuniao===null)continue;
  const result=reuniao
   ?await respondTurn(session,reuniao.id,reuniao.text,(line,p)=>spokenReply(line,p,env,'reuniao'),reuniao.tipo)
   :rows.length>1
   ?await together(session,rows,(lines,prior)=>respostaColetiva(lines,prior,env,session.mode||mode))
   :await respondTurn(session,turn.id,text,(line,p)=>spokenReply(line,p,env,session.mode||p.mode||mode));
  session.thinkMs=Date.now()-session.heardAt-session.sttMs;
  if(!active()||!result)continue;
  session.lastLine=result.toLowerCase().replace(/[.!?, ]+/g,' ').trim();
  session.resume=true;
  return result;
 }
}
