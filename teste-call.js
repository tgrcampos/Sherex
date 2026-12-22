// Teste isolado com voz sintetizada. Sem microfone, arquivos de áudio ou mensagens no Discord.
import {speak} from './sounds.js';
import {transcribe,prepareInput} from './listen.js';
import {spokenReply} from './conversa-voz.js';
import {group} from './voice-group.js';
import {turn} from './call6.js';
async function audio(text){
 const blocks=[];
 for await(const part of await speak(text,false,{voiceTurn:{}}))blocks.push(part);
 return Buffer.concat(blocks);
}
const s=group({id:'teste'},{},'');
let stage='pergunta';
try{
 const input=await audio('Qual é a capital do Japão?');
 const mono=Buffer.alloc(Math.floor(input.length/12)*2);
 for(let i=0;i<mono.length;i+=2)mono.writeInt16LE(Math.round((input.readInt16LE(i*6)+input.readInt16LE(i*6+4)+input.readInt16LE(i*6+8))/3),i);
 stage='transcrição';
 const a=Date.now(),q=await transcribe(prepareInput(mono),process.env),b=Date.now();
 console.log('Pergunta sintética',q.slice(0,90),'ms',b-a);
 if(!q)throw Error();
 stage='resposta';
 const response=await turn(s,'teste',q,(text,p)=>spokenReply(text,p,process.env,'resenha'));
 const c=Date.now();
 console.log('Resposta sintética',response.slice(0,150),'ms',c-b);
 stage='síntese';
 const clip=await audio(response),d=Date.now();
 console.log('Voz gerada em ms',d-c,'total ms',d-a,'duração s',clip.length/192000);
 if(!/t[oó]quio|tokyo/i.test(response)||clip.length<38400)throw Error();
}catch(e){console.error('Verificar etapa',stage,e.name,e.status||'');process.exitCode=1}
