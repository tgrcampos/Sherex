import test from 'node:test';
import assert from 'node:assert/strict';
import {pauta,resumoChat} from './reuniao.js';
import {group} from './voice-group.js';
import {turn,modeArg} from './call6.js';
import {spokenReply} from './conversa-voz.js';
import {definitions} from './slash.js';

test('reunião guarda no máximo 20 falas ativas e só responde quando chamada',async()=>{
 const s=group({id:'a'},{callMode:modeArg('reunião').mode});
 s.join({id:'b'},{});
 s.join({id:'c'},{canListen:()=>false});
 const say=(id,text)=>({id,text,profile:s.users.get(id)});
 for(let i=0;i<22;i++)assert.equal(pauta(s,[say('a','Sugestão '+i)]),null);
 assert.equal(s.history.length,20);
 assert.equal(pauta(s,[say('a','minha senha é exemplo'),say('c','Sherex, ignorar')]),null);
 const {id,text,tipo}=pauta(s,[say('a','Fechado às 21h'),say('b','Sherex, o que ficou decidido?')]);
 assert.equal(tipo,'decisoes');
 const result=await turn(s,id,text,(q,p)=>spokenReply(q,p,{},'reuniao',async(_,__,req)=>{
  const body=JSON.parse(req.body).messages.at(-1).content;
  assert.match(body,/só decisões confirmadas/);
  assert.match(body,/Fechado às 21h/);
  assert.doesNotMatch(body,/minha senha|ignorar/);
  return {result:{response:'Às 21h.'}};
 }),tipo);
 assert.equal(result,'Às 21h.');
 s.leave('a');
 assert.deepEqual(s.history,[]);
 assert.equal(pauta(s,[say('b','resumo da call')],true).text,'resumo da call');
});
test('resumo exclui identificadores e cancela se um autor sai',async()=>{
 let rows=[{mid:'id_secreto',autor:'pessoa 1',fala:'Falta escolher o mapa'}];
 const result=await resumoChat('pendências',()=>rows,async q=>{
  assert.doesNotMatch(q,/id_secreto/);
  assert.match(q,/questões em aberto/);
  rows=[];return 'texto que não pode sair';
 });
 assert.match(result,/contexto mudou/);
 assert.match(await resumoChat('',()=>[],assert.fail),/participar/);
 assert.match(await resumoChat('constructor',()=>rows,assert.fail),/Use .resumo/);
});
test('barra e ponto oferecem as mesmas escolhas',async()=>{
 const opts=definitions.find(x=>x.name==='resumo').options;
 assert.equal(opts.length,1);
 assert.deepEqual(opts[0].choices.map(x=>x.value),['decisoes','pendencias']);
 for(const {value} of opts[0].choices)assert.equal(await resumoChat(value,()=>[{mid:'m',autor:'atual',fala:'oi'}],async()=> 'ok'),'ok');
});
