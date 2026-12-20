import test from 'node:test';
import assert from 'node:assert/strict';
import {asMessage,definitions,register} from './slash.js';
import {voiceRate,soften} from './sounds.js';
test('75 por padrão, velocidade pessoal e fim em silêncio',()=>{
 assert.equal(voiceRate({}),-25);assert.equal(voiceRate({velocidade:90}),-10);
 const buf=Buffer.alloc(3840*4,12),result=soften(buf);
 assert.ok(result.readInt16LE(0)>0);
 assert.ok(result.subarray(buf.length-4).every(x=>x===0));
});
test('comandos de barra únicos e registro preserva comandos externos',async()=>{
 assert.equal(new Set(definitions.map(d=>d.name)).size,definitions.length);
 const live=[{name:'externo',type:1}];
 const commands={fetch:async()=>live,create:async d=>live.push(d)};
 await register({application:{commands}});await register({application:{commands}});
 assert.equal(live.length,definitions.length+1);
});
test('a barra encaminha argumentos, anexo e respostas',async()=>{
 const sent=[];
 const msg=asMessage({commandName:'fala',options:{data:[{value:'oi pessoal'}]},editReply:r=>sent.push(r.content),followUp:r=>sent.push(r.content)},Map);
 assert.equal(msg.content,'.fala oi pessoal');await msg.reply('a');await msg.reply({content:'b'});assert.deepEqual(sent,['a','b']);
 const img=asMessage({commandName:'imagem',options:{data:[{attachment:{id:'9'}},{value:'o que é?'}]}},Map);
 assert.ok(img.attachments.has('9'));assert.equal(img.content,'.imagem o que é?');
});

test('/play sem título abre formulário e o envio preserva a consulta',async()=>{
 const {install}=await import('./slash.js');
 let run,modal;
 const seen=[];
 install({on:(k,fn)=>run=fn},{},async m=>{seen.push(m.content);await m.reply('Recebido')},Map);
 const base={inCachedGuild:()=>true,isChatInputCommand:()=>true,commandName:'play',guildId:'g',options:{data:[]},showModal:x=>modal=x,deferReply:async()=>{},editReply:async()=>{}};
 await run(base);
 assert.equal(modal.custom_id,'dj-search');
 await run({...base,isModalSubmit:()=>true,isChatInputCommand:()=>false,commandName:undefined,options:undefined,customId:modal.custom_id,fields:{getTextInputValue:()=> ' Poker Face | Lady Gaga '}});
 await run({...base,options:{data:[{value:'Mds',name:'titulo_ou_link'}]}});
 assert.deepEqual(seen,['.play Poker Face | Lady Gaga','.play Mds']);
});