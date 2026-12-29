import test from 'node:test';
import assert from 'node:assert/strict';
import {createBot} from './sherex.js';
import {contar,todas,pedidoPiada} from './piadas.js';
import {spokenReply} from './conversa-voz.js';
import {relevant,turn} from './call6.js';
import {group} from './voice-group.js';
import {definitions} from './slash.js';
import {ai} from './services.js';

function fixture(){
 const payloads=[];
 const get=async(_,__,req)=>{
  payloads.push(JSON.parse(req.body));
  return {result:{response:'Resposta de teste.'}};
 };
 const env={CF_ACCOUNT_ID:'test',CF_API_TOKEN:'fake'};
 const bot=createBot({names:new Map(),env,cooldown:0,get});
 const ask=(text,channel='c')=>bot.handle({text,guild:'g',channel,user:'u',display:'Teste'});
 return {ask,get,env,payloads};
}
test('piadas em rodadas completas e primeira do ciclo seguinte diferente',()=>{
 assert.equal(new Set(todas).size,44);
 for(const [tema,size] of [['',44],['gamer',8],['tecnologia',6],['trabalho',6],['escola',6],['cotidiano',6],['sherex',6],['trocadilho',6]]){
  let prev;
  for(let i=0;i<10;i++){
   const lote=Array.from({length:size},()=>contar('guild',tema).text);
   assert.notEqual(lote[0],prev);
   assert.equal(new Set(lote).size,size);
   prev=lote.at(-1);
  }
 }
 assert.match(contar('guild','temas').text,/gamer/);
 assert.equal(definitions.find(x=>x.name==='piada').options[0].name,'tema');
 assert.equal(pedidoPiada('manda outra',undefined,'x'),undefined);
 assert.equal(pedidoPiada('explica a piada',undefined,'x'),undefined);
});
test('chat entende outra no mesmo tema sem rede e lembra a pergunta só no canal',async()=>{
 const {ask,payloads}=fixture();
 const a=await ask('sherex me conta uma piada gamer');
 const b=await ask('manda outra');
 assert.ok(todas.slice(0,8).includes(a)&&todas.slice(0,8).includes(b));
 assert.notEqual(a,b);
 assert.match(await ask('sherex o que eu perguntei?'),/manda outra/);
 assert.match(await ask('sherex o que eu perguntei?','y'),/Não tenho/);
 assert.equal(payloads.length,0);
});
test('voz conta outra no mesmo tema mesmo sem IA',async()=>{
 const s={};
 const a=await spokenReply('Conta uma piada de escola',s,{},'resenha',assert.fail);
 const b=await spokenReply('Mais uma',s,{},'resenha',assert.fail);
 assert.equal(s.temaPiada,'escola');
 assert.notEqual(a,b);
});
test('comparação inclui participantes autorizados e exclui revogados',async()=>{
 const s=group({id:'a'},{});
 s.join({id:'b'},{});
 let ok=true;
 s.join({id:'c'},{canListen:()=>ok});
 for(const id of ['a','b','c'])await turn(s,id,id,async()=> 'ok');
 ok=false;
 await turn(s,'a','Qual das duas ideias é melhor?',async(_,p)=>{
  assert.deepEqual(p.shared.map(x=>x.fala),['a','b']);
  assert.deepEqual(relevant(p.shared,'mudando de assunto, qual dos dois?'),[]);
  return 'ok';
 });
});
test('retoma tópico anterior, reinicia e diferencia correção de análise',async()=>{
 const {get,env,payloads}=fixture();
 const past=['monitor','pizza'].flatMap(content=>[{role:'user',content},{role:'assistant',content:'ok'}]);
 for(const q of ['voltando ao monitor, qual vale mais?','mudando de assunto, explica esse erro','tem certeza? por que?']){
  await ai(q,past,null,env,get,{chat:true,group:[{autor:'atual',fala:'grupo antigo'}]});
 }
 assert.equal(payloads[0].messages[1].content,'monitor');
 assert.doesNotMatch(JSON.stringify(payloads[0]),/pizza/);
 assert.doesNotMatch(JSON.stringify(payloads[1]),/pizza|grupo antigo/);
 assert.match(payloads[1].messages[0].content,/hipóteses/);
 assert.match(payloads[2].messages[0].content,/recalcule/);
 assert.match(payloads[2].messages[0].content,/cada pergunta/);
});
