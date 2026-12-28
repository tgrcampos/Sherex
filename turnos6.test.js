import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {group,nextSpeaker,overlaps} from './voice-group.js';
import {turn} from './call6.js';
import {spokenReply} from './conversa-voz.js';
import {queryFor} from './busca-voz.js';

const setup=()=>{
 const s=group({id:'a'},{},'');
 for(const id of ['b','c','d'])s.join({id},{});
 return s;
};
test('duas pessoas, respostas e cálculos independentes',async()=>{
 const s=setup();
 let requests=0;
 const ask=(id,q)=>turn(s,id,q,(line,p)=>spokenReply(line,p,{},'resenha',async()=>{requests++;throw Error()}));
 const a=await ask('a','Ah, quanto é oito mais quatro?');
 assert.match(a,/12/);
 assert.match(await ask('b','sete mais dois'),/9/);
 assert.equal(await ask('a','Sherex, repete!'),a);
 assert.equal(await ask('b','e o dobro?'),'18');
 assert.equal(await ask('b','a metade disso?'),'9');
 assert.equal(requests,0);
});
test('pedido de confirmação só consulta o assunto do autor',async()=>{
 const s=setup();
 await turn(s,'a','Onde fica Recife?',async()=> 'Pernambuco.');
 await turn(s,'b','Outra coisa',async()=> 'Beleza.');
 await turn(s,'a','confere isso',async(q,p)=>{
  assert.equal(queryFor(q,p).term,'Onde fica Recife');return 'ok';
 });
 assert.ok(queryFor('confirma isso',{shared:[],history:[{role:'user',content:'Outro tema'}]}).blocked);
 assert.ok(queryFor('confere isso',{shared:[{autor:'atual',fala:'meu CPF'}]}).blocked);
});
test('a conversa não força previsão ao mudar de assunto',async()=>{
 const p={city:'Recife'};
 await spokenReply('dois mais dois',p,{},'resenha',assert.fail);
 assert.equal(p.city,undefined);
});
test('vozes simultâneas mantêm a ordem, limite e autorização',async()=>{
 const s=setup(),c=new AbortController(),heard=[];
 const r={speaking:new EventEmitter(),subscribe:id=>{heard.push(id);return id}};
 const valid=()=>true;
 const ready=nextSpeaker(r,s,c.signal,valid,first=>overlaps(r,s,c.signal,valid,first,async id=>id));
 for(const id of ['a','unknown','b','b','c','d'])r.speaking.emit('start',id);
 const first=await ready;
 first.detach();
 assert.deepEqual(heard,['a','b','c']);
 assert.equal(r.speaking.listenerCount('start'),0);
 const second=await nextSpeaker(r,s,c.signal,valid);
 assert.equal(await second.pcm,'b');second.cancel();
 s.leave('c');
 assert.equal(s.waiting.size,0);
 s.clear();
});
test('cancelar o grupo remove a captura pendente',()=>{
 const s=setup(),c=new AbortController();
 const r={speaking:new EventEmitter(),subscribe:id=>id};
 let stopped=false;
 const detach=overlaps(r,s,c.signal,()=>true,'a',async(id,signal)=>signal.addEventListener('abort',()=>stopped=true));
 r.speaking.emit('start','b');
 s.clear();detach();assert.ok(stopped);assert.equal(s.waiting.size,0);
});
