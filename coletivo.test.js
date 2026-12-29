import test from 'node:test';
import assert from 'node:assert/strict';
import {channelTalk} from './channel.js';
import {together,context} from './call6.js';
import {respostaColetiva} from './conversa-voz.js';
import {group} from './voice-group.js';
import {setTimeout as wait} from 'node:timers/promises';

function room(log,answer='Vamos às 20h.'){
 const social={disabled:()=>false,privateProfile:()=>false,participant:()=>true,groupFor:()=>[{autor:'pessoa 2',fala:'Só até 21h.'}],recordReply(){}};
 const bot={active:()=>false,handle:async x=>{log.push(x);return answer}};
 const chat=channelTalk({bot,social,wait:40});
 let id=0;
 return (user,text)=>chat.enqueue({guildId:'g',channelId:'c',id:++id,author:{id:user},channel:{send:x=>log.push(x.content)}},{guild:'g',channel:'c',user,text,id:'bot',person:{pref:'privado'}},()=>log.push('individual'));
}
test('aguarda pausa, incorpora correções e envia uma síntese ao canal',async()=>{
 const log=[],send=room(log);
 send('a','Sherex, que horário dá pra jogar?');
 await wait(12);
 send('b','Só posso depois das 19h');
 send('b','Corrigindo, depois das 20h');
 await wait(90);
 assert.equal(log.length,2);
 assert.equal(log[0].batch.length,3);
 assert.equal(log[0].person.pref,undefined);
 assert.equal(log[1],'Vamos às 20h.');
 send('a','kkkk');send('b','valeu');send('b','vou sair pra jantar');
 await wait(90);
 assert.equal(log.length,2);
});
test('pergunta em contexto de grupo não gera resposta individual nem publica PULAR',async()=>{
 const log=[],send=room(log,'PULAR');
 send('a','que horário é melhor?');
 await wait(90);
 assert.equal(log.length,1);
 assert.ok(log[0].person.espontaneo);
});
function call(){
 const s=group({id:'abc'},{});
 s.join({id:'xyz'},{});
 s.join({id:'www'},{});
 const rows=[...s.users].map(([id,profile],i)=>({id,profile,text:['Sherex, quando jogamos?','Só depois das oito','Antes das nove'][i]}));
 return {s,rows};
}
test('três falas autorizadas em uma consulta, sem IDs e sem repetir resposta no histórico',async()=>{
 const {s,rows}=call();
 const payloads=[];
 const reply=await together(s,rows,(lines,prior)=>respostaColetiva(lines,prior,{},'resenha',async(_,__,o)=>{
  payloads.push(JSON.parse(o.body));
  return {result:{response:'Que tal entre oito e nove?'}};
 }));
 assert.equal(reply,'Que tal entre oito e nove?');
 assert.equal(payloads.length,1);
 const msg=payloads[0].messages.at(-1).content;
 assert.match(msg,/Antes das nove/);
 assert.match(msg,/depois das oito/);
 assert.doesNotMatch(msg,/abc|xyz|www/);
 assert.equal(context(s,'abc').filter(x=>x.resposta).length,1);
});
test('saída durante síntese cancela a fala e o registro',async()=>{
 const {s,rows}=call();
 assert.equal(await together(s,rows,async()=>{s.leave('abc');return 'descartar'}),undefined);
 assert.deepEqual(s.history,[]);
});
