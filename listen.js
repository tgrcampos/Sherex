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
 return data.result?.text?.trim()||'';
}

export async function answer(receiver,id,signal,notify,valid,env,mode,session){
 const decoder=new Opus(16000,1,Opus.Application.VOIP);
 let input,timer,silence;
 const close=()=>input?.destroy();
 const parts=[];
 let size=0;
 try{
  if(!valid())return;
  await notify(session?'🎙️ Pode falar! Só seu microfone, até 12 segundos. Outra pergunta depois da minha resposta. Use .parar para encerrar.':'🎙️ Pode falar! Uma pergunta de até 12 segundos.');
  if(!valid())return;
  input=receiver.subscribe(id);
  signal.addEventListener('abort',close,{once:true});
  timer=setTimeout(close,Math.min(12000,session?session.until-Date.now():12000));

  try{
   for await(const packet of input){
    if(!valid())return;
    const block=Buffer.from(decoder.decode(packet));
    if(session&&!size){clearTimeout(timer);timer=setTimeout(close,Math.min(12000,session.until-Date.now()))}
    parts.push(block);size+=block.length;
    if(size>=384000)break;
    clearTimeout(silence);silence=setTimeout(close,680);
   }
  }catch(e){if(e.code!=='ERR_STREAM_PREMATURE_CLOSE')throw e}
 }finally{
  signal.removeEventListener('abort',close);
  clearTimeout(timer);clearTimeout(silence);close();decoder.delete();
 }
 if(!valid())return;
 if(size<4480){await notify('Não ouvi uma pergunta. Escuta encerrada.');return}
 void Promise.resolve(notify('Terminei de ouvir. Estou preparando a resposta.')).catch(()=>{});
 if(!valid())return;
 const text=await transcribe(Buffer.concat(parts,Math.min(size,384000)),env);
 if(!valid())return;
 if(!text||/\d{7,}|https?:|@/i.test(text)){
  if(session)session.resume=true;
  return text?'Repete a pergunta sem dados pessoais, por favor.':'Não peguei bem. Pode repetir?';
 }
 if(/^(?:parar|encerrar|pode parar|parar de ouvir|fim da conversa|tchau sherex)[!. ]*$/i.test(text)){
  await notify('Escuta encerrada.');return;
 }
 const result=await spokenReply(text,session,env,mode);
 if(!valid())return;
 if(session)session.resume=true;
 return result;
}
