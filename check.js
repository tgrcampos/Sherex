import {spawnSync} from 'node:child_process';
import {ffmpeg} from './music.js';
import {writeFileSync} from 'node:fs';
import {createAudioResource,StreamType} from '@discordjs/voice';
import {speak} from './sounds.js';
export async function check(env,owner){
 console.log('Sherex 6.2 | painel '+(owner?.id?'OK':'sem dono'));
 try{writeFileSync('.check-preview-br-d3','ok',{flag:'wx'})}catch{return}
 try{
 const media=spawnSync(ffmpeg,['-v','error','-i','israel.ogg','-t','0.1','-f','null','-'],{timeout:6000,windowsHide:true});
 console.log('Player de música e Israel '+(media.status===0?'OK':media.error?.code||'falhou'));
 const {brazil}=await import('./instants.js');
 console.log('Bombando Brasil: '+(await brazil()).size+' candidatos');

 }catch{console.warn('Myinstants indisponível')}
 try{
 const {web}=await import('./services.js');
 const result=await web('Discord',env.BRAVE_SEARCH_KEY);
 console.log('Teste web '+(result.startsWith('**')?'OK':'reserva'));
 }catch{console.warn('Teste web indisponível')}
 try{
 const {gameArt,trophyCard}=await import('./cards.js');
 const trophy=await trophyCard({username:'Sherex'},{title:'Veterano',goal:'500 XP'},4,8);
 console.log('Card de conquista OK • '+trophy.attachment.length+' bytes');
 const card=await gameArt('quiz','Qual é a capital do Brasil?',{username:'Sherex'});
 console.log('Arte de quiz OK • '+card.attachment.length+' bytes');
 }catch(e){console.warn('Falha na arte: '+e.name)}
 try{
 const start=Date.now();
 const voice=await speak('Oi, eu sou o Sherex! Que bom te ver por aqui. Como você tá?',true,{speaker:'sherex-br2',preview:true});
 const ms=Date.now()-start;
 const chunks=[];for await(const part of voice)chunks.push(part);
 const pcm=Buffer.concat(chunks),wav=Buffer.alloc(44);
 wav.write('RIFF');wav.writeUInt32LE(pcm.length+36,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);
 wav.writeUInt16LE(1,20);wav.writeUInt16LE(2,22);wav.writeUInt32LE(48000,24);
 wav.writeUInt32LE(192000,28);wav.writeUInt16LE(4,32);wav.writeUInt16LE(16,34);
 wav.write('data',36);wav.writeUInt32LE(pcm.length,40);

 console.log('Prévia 75% • silêncio final '+pcm.subarray(-19200).every(x=>x===0));
 const {Readable}=await import('node:stream');
 const out=createAudioResource(Readable.from([pcm]),{inputType:StreamType.Raw});
 let count=0;for await(const packet of out.playStream)count++;
 if(count<20||count>600||!pcm.some(b=>b))throw Error('sem som');
 writeFileSync(new URL('./mel.wav',import.meta.url),Buffer.concat([wav,pcm]));
 console.log('Prévia curta PT-BR: '+count+' pacotes Opus, síntese '+ms+' ms, pico '+Math.round(process.resourceUsage().maxRSS/1024)+' MB');
 }catch(e){console.warn('Falha neural '+(e.code||e.name)+' '+e.message.slice(0,140))}
}
