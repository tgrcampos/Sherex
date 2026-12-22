import {turn as respondTurn} from './call6.js';
import {nextSpeaker} from './voice-group.js';
import {spokenReply} from './conversa-voz.js';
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

export async function capture(input,signal,valid,session){
 const decoder=new Opus(16000,1,Opus.Application.VOIP);
 const close=()=>input.destroy(),parts=[];
 let size=0,silence=setTimeout(close,1200);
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
   if(size>=384000)break;
   clearTimeout(silence);silence=setTimeout(close,size<24000?900:720);
  }
 }catch(e){if(e.code!=='ERR_STREAM_PREMATURE_CLOSE')throw e}
 finally{
  session.interrupt=null;
  signal.removeEventListener('abort',close);
  clearTimeout(timer);clearTimeout(silence);close();decoder.delete();
 }
 if(size>=4480&&valid())return Buffer.concat(parts,Math.min(size,384000));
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
  const q=session.initial;session.initial='';
  const profile=session.users.get(id);
  if(!profile?.allowed())return;
  const result=await respondTurn(session,id,q,(line,p)=>spokenReply(line,p,env,session.mode||mode));
  if(valid()&&profile.allowed()){session.resume=true;return result}
  return;
 }
 let announced=false;
 while(valid()&&!signal.aborted&&Date.now()<session.until){
  session.current=null;
  const ready=nextSpeaker(receiver,session,signal,valid);
  if(!announced)void Promise.resolve().then(()=>valid()&&!signal.aborted&&notify('🎙️ Pode falar! Uma pessoa por vez. Para entrar, use .ouvir ou clique em Participar.')).catch(()=>{});
  announced=true;
  const turn=await ready;
  if(!turn)return;
  session.current=turn.id;
  const active=()=>valid()&&!signal.aborted&&session.users.get(turn.id)===turn.profile&&turn.profile.allowed();
  const pcm=turn.summary?null:await capture(turn.input,signal,active,session);
  if((!turn.summary&&(!pcm||!audible(pcm)))||!active())continue;
  session.heardAt=Date.now();
  announced=false;
  void Promise.resolve(notify('Preparando a resposta…')).catch(()=>{});
  const text=turn.summary?'resumo da call':await transcribe(pcm,env,(url,params,opts)=>request(url,params,{...opts,signal}));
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
  const result=await respondTurn(session,turn.id,text,(line,p)=>spokenReply(line,p,env,session.mode||p.mode||mode));
  if(!active()||!result)continue;
  session.lastLine=result.toLowerCase().replace(/[.!?, ]+/g,' ').trim();
  session.resume=true;
  return result;
 }
}
