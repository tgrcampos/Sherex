import {warmRadio,stopRadio,playback} from './radio.js';
import {createAudioResource,StreamType} from '@discordjs/voice';
process.env.SHEREX_PROBE='1';warmRadio();
await new Promise(r=>setTimeout(r,5500));
for(const arg of process.argv.length>2?process.argv.slice(2):['Poker Face | Lady Gaga','https://open.spotify.com/track/0QglpM23kl9ldvVdoYNZwF']){
 const start=Date.now(),ctrl=new AbortController();
 try{
  const result=await playback(arg,{},AbortSignal.any([ctrl.signal,AbortSignal.timeout(360000)]));
  if(!result){console.log('indisponível');continue}
  const resource=createAudioResource(result.source,{inputType:StreamType.OggOpus});
  let frames=0;
  for await(const packet of resource.playStream){
   if(!frames)console.log('Início '+result.track.name.split('\n')[0]+' '+(Date.now()-start)+' ms');
   frames++;
   if(frames%3000===0)console.log('Progresso '+frames/50+' s');
  }
  console.log('Duração recebida '+result.track.name.split('\n')[0]+' '+frames*.02+' de '+result.track.duration+' segundos');
 }catch(e){console.log('Erro de teste '+e.name)}
 finally{ctrl.abort()}
 warmRadio();
}
stopRadio();console.log('Final do teste');
