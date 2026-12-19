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

