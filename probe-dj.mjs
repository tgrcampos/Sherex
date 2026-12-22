// Manual check on the music host. Only processes the beginning, never joins a call.
import {playback,stopRadio} from './radio.js';
const examples={ytm:'https://music.youtube.com/watch?v=4NRXx6U8ABQ',sc:'https://soundcloud.com/giovannisarani/mezzo-valzer',yt:'https://youtu.be/jNQXAC9IVRw',sp:'https://open.spotify.com/track/0QglpM23kl9ldvVdoYNZwF'};
const name=process.argv[2];
if(name==='perfil'){
 const {glitter,art}=await import('./cards.js');
 const pic=await art('PERFIL',[{username:'Teste'}],12,'Sherex',{banner:'lua',moldura:'menta'});
 const badge=await glitter('Sherex');
 console.log('Perfil',pic.attachment.length,badge.attachment.subarray(0,3).toString());
}else if(examples[name]){
 const ctrl=new AbortController(),signal=AbortSignal.any([ctrl.signal,AbortSignal.timeout(25000)]);
 const t=Date.now();
 try{
  const result=await playback(examples[name],{},signal);
  let bytes=0,ogg=false;
  if(result?.source)for await(const part of result.source){
   if(!bytes)ogg=part.subarray(0,4).toString()==='OggS';
   bytes+=part.length;
   if(bytes>16384)break;
  }
  console.log('DJ',name,ogg&&bytes>2048?'OGG OK':'sem fluxo',result?.track?.name?.split('\n')[0]||'-',bytes,Date.now()-t,'ms');
 }catch(e){console.log('DJ',name,e.name)}finally{ctrl.abort();stopRadio()}
}
