import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {group,nextSpeaker} from './voice-group.js';
import {dashboard} from './dashboard.js';
import {spokenReply} from './conversa-voz.js';

test('grupo escolhe um microfone autorizado, isola contexto e descarta saídas',async()=>{
 const s=group({id:'a'},{style:'curtas'},'olá');
 assert.equal(s.initial,'olá');
 assert.match(await spokenReply(s.initial,s.users.get('a'),{},'resenha',async()=>{throw Error()}),/escuta/);
 s.join({id:'b'},{canListen:()=>true});
 assert.deepEqual(s.users.get('b').history,[]);
 s.join({id:'c'},{canListen:()=>false});
 const chosen=[],receiver={speaking:new EventEmitter(),subscribe:id=>chosen.push(id)};
 const ctrl=new AbortController();
 const pending=nextSpeaker(receiver,s,ctrl.signal,()=>true);
 for(const id of ['z','c','b','a'])receiver.speaking.emit('start',id);
 assert.equal((await pending).id,'b');assert.deepEqual(chosen,['b']);
 s.leave('b');
 const waiting=nextSpeaker(receiver,s,ctrl.signal,()=>true);
 receiver.speaking.emit('start','b');ctrl.abort();
 assert.equal(await waiting,undefined);assert.deepEqual(chosen,['b']);
 assert.equal(receiver.speaking.listenerCount('start'),0);
});

test('diretório não aparece em estado comum, exige sessão do fundador e expira no logout',async t=>{
 const guild={id:'1',name:'Canal',ownerId:'manager',channels:{cache:new Map([['c',{name:'chat'}]])}};
 const client={once(){},isReady:()=>true,ws:{ping:20},guilds:{cache:new Map([['1',guild],['2',{id:'2',name:'Reservado',memberCount:3}]])}};
 const d=dashboard(client,{},()=>({management:true}),()=>{},uid=>uid==='founder');
 await new Promise(r=>d.server.listen(0,'127.0.0.1',r));t.after(()=>d.server.close());
 const post=(path,key)=>fetch('http://127.0.0.1:'+d.server.address().port+path,{method:'POST',headers:{origin:'https://sherex-rgk.apps.bot-hosting.cloud',authorization:'Bearer '+key}});
 const login=async id=>{
  const code=d.issue('1','c',id).match(/[0-9a-f]{20}/)[0];
  assert.equal((await post('/directory',code)).status,401);
  const data=await (await post('/login',code)).json();
  assert.ok(data.token);assert.doesNotMatch(JSON.stringify(data),/Reservado/);return data.token;
 };
 assert.equal((await post('/directory',await login('manager'))).status,403);
 const key=await login('founder'),res=await post('/directory',key);
 assert.equal(res.headers.get('cache-control'),'no-store');
 assert.equal((await res.json()).servers[1].name,'Reservado');
 await post('/logout',key);assert.equal((await post('/directory',key)).status,401);
});


import {entry,shareInvite} from './directory.js';
test('convite exige o dono, valida servidor, respeita revogação e evita links privados',async()=>{
 const state=new Map(),get=k=>state.get(k)||{},put=(k,v)=>state.set(k,v);
 const guild={id:'55',ownerId:'a',vanityURLCode:'private'};
 const m={slash:true,id:'msg',guild,author:{id:'b'},client:{fetchInvite:async code=>({code,guild:{id:'55'}})}};
 assert.equal(entry(guild,get),null);
 assert.equal(entry({...guild,features:['DISCOVERABLE']},get),'https://discord.gg/private');
 const invite='convite https://discord.gg/AbCd';
 assert.match(await shareInvite(m,invite,get,put),/Só o dono/);
 m.author.id='a';await shareInvite(m,invite,get,put);
 assert.equal(entry(guild,get),'https://discord.gg/AbCd');
 assert.equal(entry({...guild,ownerId:'b'},get),null);
 await shareInvite(m,'convite off',get,put);assert.equal(entry(guild,get),null);
 m.client.fetchInvite=async code=>({code,guild:{id:'99'}});
 assert.match(await shareInvite(m,invite,get,put),/não é válido/);
 assert.equal(entry(guild,get),null);
});
test('voz sem apresentação espontânea mantém respostas sobre o criador quando pedidas',async()=>{
 const ask=(q,response)=>spokenReply(q,{}, {},'resenha',async()=>({result:{response}}));
 assert.match(await ask('quem te criou?'),/Kamps/);
 assert.doesNotMatch(await ask('qual é sua IA?'),/Kamps|criado/);
 const out=await ask('Qual a capital do Japão?', 'Eu sou o Sherex, criado pelo Kamps. É Tóquio.');
 assert.doesNotMatch(out,/Kamps|Sherex/);assert.match(out,/Tóquio/);
});

test('só interrompe a fala referente a quem realmente saiu',()=>{
 const session=group({id:'a'},{},'');
 session.join({id:'b'},{});
 let stops=0;session.current='a';session.interrupt=()=>stops++;
 session.leave('b');assert.equal(stops,0);
 session.leave('a');session.leave('a');assert.equal(stops,1);
});
