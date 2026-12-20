import {spawn} from 'node:child_process';
import {firstAvailable,publicAudio} from './radio.js';
import {demuxProbe,StreamType} from '@discordjs/voice';
for(const [q,a] of [['Poker Face','Lady Gaga'],['Mds','Kawe']]){
 const c=new AbortController(),start=Date.now();
 try{
  const result=await firstAvailable(q,a,publicAudio,c.signal);
  if(!result){console.log('Sem áudio '+q);continue}
  const {type,stream}=await demuxProbe(result.source);
  console.log('Primeiro Opus '+result.track.name.split('\n')[0]+' '+(type===StreamType.OggOpus)+' '+(Date.now()-start)+'ms');
  stream.destroy();
 }finally{c.abort()}
}
console.log('Fim Music');