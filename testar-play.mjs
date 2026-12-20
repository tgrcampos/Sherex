// Verifica se o áudio vira pacotes Opus. Não entra na call.
import {playback,unavailable,warmRadio,stopRadio} from './radio.js';
import {demuxProbe,StreamType} from '@discordjs/voice';
const examples=['https://open.spotify.com/intl-pt/track/0QglpM23kl9ldvVdoYNZwF','https://youtu.be/jNQXAC9IVRw','Blinding Lights'];
for(const query of process.argv.length>2?process.argv.slice(2):examples){
 if(process.env.DJ_WARM){
  warmRadio();
  await new Promise(resolve=>setTimeout(resolve,5500));
 }
 const ctrl=new AbortController(),start=Date.now();
 try{
  const r=await playback(query,{},AbortSignal.any([ctrl.signal,AbortSignal.timeout(85000)]));
  if(!r){console.log('Sem transmissão',unavailable(query).split('\n')[0]);continue}
  if(typeof r.source==='string')continue;
  const ready=Date.now()-start;
  const {stream,type}=await demuxProbe(r.source);
  let bytes=0,first;
  for await(const chunk of stream){first??=Date.now()-start;bytes+=chunk.length;if(bytes>=21000)break}
  console.log('Prova de áudio '+r.track.name.split('\n')[0]+' Opus '+(type===StreamType.OggOpus)+' origem '+ready+' primeiro '+first+' ms '+(Date.now()-start));
 }catch(e){console.log('Falha na prova',e.name)}
 finally{ctrl.abort()}
}
stopRadio();
console.log('Fim da prova');
