import test from 'node:test';
import assert from 'node:assert/strict';
import {createBot,localClock} from './sherex.js';
import {spokenReply} from './conversa-voz.js';
const now=Date.parse('2026-12-29T05:49:00Z');
test('confere a correção em vez de aceitar o horário sugerido',async()=>{
 const bot=createBot({clock:()=>now,env:{},names:new Map(),cooldown:0});
 const ask=text=>bot.handle({user:'123',channel:'3',guild:'2',id:'88',text});
 await ask('sherex que horas são');
 const answer=await ask('não caralho mato grosso é 01 hora atrasado');
 assert.match(answer,/Mato Grosso: 01:49.*Brasília: 02:49.*1h atrás/);
 assert.doesNotMatch(answer,/demais estados/i);
 assert.match(await ask('já é 7h no Mato Grosso'),/01:49/);
 assert.match(await ask('e no Acre?'),/00:49/);
 assert.match(await ask('e os outros estados?'),/quatro fusos/);
});
test('conversões e exceções de fuso',()=>{
 for(const [q,re] of [['que horas são em MT',/01:49/],['horário em Mato Grosso do Sul',/do Sul: 01:49/],['que horas são em Noronha',/03:49/],['que horas são no Amazonas',/Qual cidade/],['que horas são em Tabatinga',/00:49/],['Se em Brasília são 00:15 que horas são no Acre?',/22:15.*dia anterior/],['que horas são em Brasília se no Acre são 23h?',/01:00.*dia seguinte/]])assert.match(localClock(q,now).text,re,q);
 for(const q of ['que horas começa o jogo em Cuiabá?','clima no Acre','e no Acre?','que horas faltam para 7h?'])assert.equal(localClock(q,now),undefined);
});
test('voz usa hora local e mantém contexto sem API',async()=>{
 const session={};
 const ask=q=>spokenReply(q,session,{},'resenha',()=>{throw Error('rede')});
 assert.match(await ask('que horas são em Cuiabá?'),/1h atrás/);
 assert.match(await ask('e em Rio Branco?'),/2h atrás/);
});
