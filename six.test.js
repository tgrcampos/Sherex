import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {PassThrough} from 'node:stream';
import {group,nextSpeaker} from './voice-group.js';
import {modeArg,styles,context,turn,barge} from './call6.js';
const session=()=>group({id:'a'},{callMode:'gamer'},'');
test('oito modos e perguntas livres',()=>{
 assert.equal(Object.keys(styles).length,8);
 for(const mode of Object.keys(styles))assert.deepEqual(modeArg(mode.toUpperCase()+' teste'),{mode,question:'teste'});
 assert.deepEqual(modeArg('qual a boa?'),{question:'qual a boa?'});
 assert.equal(modeArg('constructor').mode,undefined);
});
test('grupo mantém só seis trocas recentes e remove o contexto ao sair',async()=>{
 const s=session();s.join({id:'b'},{});
 for(let i=0;i<10;i++)await turn(s,'a','q'+i,async()=>String(i));
 assert.equal(context(s,'b').length,6);
 await turn(s,'b','e aí?',async(q,p)=>{assert.equal(p.shared[0].autor,'voz 1');return 'oi'});
 assert.equal(s.users.get('b').shared,undefined);
 const answer=await turn(s,'a','algo',async()=>{s.leave('b');return 'não ler'});
 assert.equal(answer,undefined);assert.deepEqual(context(s,'a'),[]);
});
test('resumo dispensa captura e exige participante ativo',async()=>{
 const s=session(),receiver={speaking:new EventEmitter()};
 const next=nextSpeaker(receiver,s,new AbortController().signal,()=>true);
 assert.equal(s.requestSummary('fora'),false);
 assert.equal(s.requestSummary('a'),true);
 assert.equal((await next).summary,true);
 assert.equal(s.requestSummary,null);
 assert.match(await turn(s,'a','resumo da call',()=>assert.fail()),/Ainda/);
});
test('interrupção descarta estalos e guarda primeiro pacote de quem participa',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const s=session(),speaking=new EventEmitter(),inputs=[];
 const receiver={speaking,subscribe:()=>{const stream=new PassThrough();inputs.push(stream);return stream}};
 let cuts=0;
 const off=barge(receiver,s,()=>true,()=>cuts++);
 speaking.emit('start','fora');assert.equal(inputs.length,0);
 speaking.emit('start','a');t.mock.timers.tick(90);speaking.emit('end','a');
 t.mock.timers.tick(500);assert.equal(cuts,0);assert.ok(inputs[0].destroyed);
 speaking.emit('start','a');inputs[1].write('primeira');t.mock.timers.tick(365);
 assert.equal(cuts,1);off();
 const next=await nextSpeaker(receiver,s,new AbortController().signal,()=>true);
 assert.equal(next.input.read().toString(),'primeira');next.input.destroy();
 assert.equal(speaking.listenerCount('start'),0);assert.equal(speaking.listenerCount('end'),0);
});
test('revogação durante fala impede interrupção',t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const s=session(),speaking=new EventEmitter(),input=new PassThrough();
 s.join({id:'b'},{});
 const off=barge({speaking,subscribe:()=>input},s,()=>true,()=>assert.fail());
 speaking.emit('start','b');s.leave('b');t.mock.timers.tick(400);
 assert.ok(input.destroyed);assert.ok(!s.next);off();
});
test('perguntas independentes não carregam respostas da outra pessoa',async()=>{
 const s=session();s.join({id:'b'},{});
 await turn(s,'a','Onde fica Recife?',async()=> 'Pernambuco.');
 await turn(s,'b','Qual a capital do Japão?',async(q,p)=>{assert.deepEqual(p.shared,[]);return 'Tóquio.'});
 await turn(s,'a','E quantos habitantes tem lá?',async(q,p)=>{
  assert.deepEqual(p.shared.map(x=>x.resposta),['Pernambuco.']);return 'Resposta A';
 });
 await turn(s,'a','resumo da call',async(q,p)=>{assert.equal(p.shared.length,3);return 'fim'});
});
test('ao terminar de falar não começa a gravar no meio da frase',async()=>{
 const s=session(),speaking=new EventEmitter();speaking.users=new Map([['a',1]]);
 const received=[],r={speaking,subscribe:id=>received.push(id)};
 const pending=nextSpeaker(r,s,new AbortController().signal,()=>true);
 assert.deepEqual(received,[]);
 speaking.emit('end','a');speaking.emit('start','a');
 assert.equal((await pending).id,'a');assert.deepEqual(received,['a']);
});
