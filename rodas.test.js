import test from 'node:test';
import assert from 'node:assert/strict';
import {rodas,melody} from './rodas.js';
import {regionalHint,autoQuestion,calculate} from './resenha.js';
import {spokenReply} from './conversa-voz.js';
function mock(){
 const r=rodas(),msg={id:'message',edit:async()=>{}};
 let current;
 const open=kind=>r.open({author:{id:'a'},channelId:'x',reply:async p=>{current=p;return msg}},kind);
 const click=(id,key)=>r.click({channelId:'x',message:msg,user:{id},customId:'roda:'+key,reply:async p=>p,update:async p=>current=p});
 return {open,click,read:()=>current};
}
test('impostor protege papéis, votos e encerra ao último voto',async()=>{
 const {open,click,read}=mock();
 await open('impostor');assert.match(await open('karaoke'),/rodada/);
 await click('b','join');await click('c','join');
 assert.equal((await click('b','start')).flags,64);
 await click('a','start');
 const roles=await Promise.all(['a','b','c'].map(id=>click(id,'role')));
 assert.equal(roles.filter(x=>x.content.includes('impostor')).length,1);
 assert.ok(roles.every(x=>x.flags===64));
 assert.match((await click('z','role')).content,/entrou/);
 await click('a','1');assert.match((await click('a','2')).content,/já votou/);
 await click('b','2');await click('c','0');
 assert.match(read().embeds[0].description,/Empate/);assert.deepEqual(read().components,[]);
});
test('karaokê aceita público, impede voto próprio e desempata por contagem',async()=>{
 const {open,click,read}=mock();
 await open('karaoke');await click('b','join');await click('a','start');
 assert.match((await click('b','1')).content,/outra/);
 await click('z','1');await click('a','close');
 assert.match(read().embeds[0].description,/Venceu <@b>/);
});
test('música em WAV e quatro opções válidas',async()=>{
 const {open,click,read}=mock();
 await open('adivinhemusica');
 assert.equal(read().files[0].attachment.toString('ascii',0,4),'RIFF');
 assert.equal(new Set(Array.from({length:6},(_,i)=>melody(i).toString('base64'))).size,6);
 assert.equal(read().components.flatMap(c=>c.components).length,5);
 for(let j=0;j<4&&read().components.length;j++)await click('p'+j,String(j));
 assert.match(read().embeds[0].description,/acertou/);
});
test('200 conversões locais e continuações de voz sem rede',async()=>{
 for(let i=1;i<=100;i++){
  assert.equal(calculate(i+' horas em minutos').value,i*60);
  assert.equal(calculate('quanto é '+i+' kg em gramas').value,i*1000);
 }
 assert.equal(calculate('1 km em segundos'),undefined);
 const p={shared:[{autor:'atual',fala:'Qual o horário?',a:'Oito horas.'},{autor:'voz 2',fala:'Que dia?',a:'Hoje.'}]};
 const ask=q=>spokenReply(q,p,{},'resenha',async()=>assert.fail());
 assert.equal(await ask('repete'),'Hoje.');
 assert.match(await ask('o que eu perguntei?'),/horário/);
 assert.match(await ask('tá me ouvindo?'),/ouvindo/);
 assert.equal(await ask('duas horas em minutos'),'120 minutos');
});

test('240 perguntas informais e variação regional sem repetir a última dica',()=>{
 const calls=['mano','oxe','uai','bah','vei','galera','rapaziada','cara','gente','tropa'];
 const questions=['quem ganhou','que dia é hoje','o que é gravidade','como funciona','por que chove','quanto custa','quem é você','vai chover','clima em Natal','qual é o jogo','me explica isso','e agora'];
 for(const c of calls)for(const q of questions)for(const suffix of ['','?']){
  const line=c+', '+q+suffix;
  assert.ok(autoQuestion(line),line);
  const hint=regionalHint(line,[]);
  assert.notEqual(regionalHint(line,[{role:'assistant',content:hint}]),hint);
 }
});
