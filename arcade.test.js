import test from 'node:test';
import assert from 'node:assert/strict';
import {play,quizGuess} from './games.js';
import {spokenReply} from './conversa-voz.js';
import {registerHooks} from 'node:module';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
test('quiz, dica, moedas e rotação',()=>{
 const u={},seen=new Set(),run=(cmd,arg='')=>play(cmd,arg,u,'dia','c');
 for(let i=0;i<32;i++){
  const q=run('quiz').split('\n')[0];assert(!seen.has(q));seen.add(q);
  const {answer,choices}=u.quiz;
  assert.equal(new Set(choices).size,4);
  assert(run('dica').includes(answer));assert.equal(run('dica'),run('dica'));
  assert.equal(quizGuess(u,'c','pq?'),undefined);
  assert.equal(quizGuess(u,'c',answer),answer);
  assert.match(run('resposta','ABCD'[choices.indexOf(answer)]),/Acertou/);
  assert.match(run('resposta',answer),/Comece/);
 }
 assert.equal(u.coins,30);assert.equal(u.best,32);
 run('forca');run('dica');run('dica');assert.equal(u.hang.letters.length,1);
 assert.match(run('letra',u.hang.word),/Acertou/);
});
test('Stop tem um vencedor por canal e batalha encerra em dois pontos',()=>{
 const a={},b={},row=play('stop','',a,'d','123',10);
 const positions=[...row.matchAll(/([1-5]) (\p{L}+)/gu)];
 const code=['Ana Bruno Clara Fabio Marina Pedro Lara Gabriel','Aracaju Belém Curitiba Fortaleza Manaus Palmas Londrina Goiânia','Ameixa Banana Caju Figo Manga Pera Limão Goiaba','Among Bingo Canastra Futebol Minecraft Peteca Ludo Golfe','Anta Baleia Cavalo Foca Macaco Panda Leão Gato'].map(list=>positions.find(x=>list.split(' ').includes(x[2]))[1]).join('');
 assert.match(play('stop',code,b,'d','123',200),/Acertou/);
 assert.match(play('stop',code,a,'d','123',210),/encerrada/);
 play('batalha','',a,'d','123');
 for(let i=0;i<100&&a.duel;i++)play('batalha','pedra',a,'d','123');
 assert(!a.duel);
});
test('voz mantém histórico, conhece regras, repete e esconde modelo',async()=>{
 const session={history:[]};
 const ask=(q,answer)=>spokenReply(q,session,{},'resenha',async(url,_,options)=>{
 const {messages}=JSON.parse(options.body);assert.match(messages.at(-1).content,/cinco números/);
 if(session.history.length)assert.equal(messages.at(-2).content,'São dois pontos.');
 return {result:{response:answer}};
 });
 await ask('Como ganho uma batalha?','São dois pontos.');
 await ask('E o empate?','Joga de novo.');
 assert.equal(await ask('Repete!'),'Joga de novo.');
 assert.doesNotMatch(await ask('Qual o seu modelo de IA?'),/mistral/i);
});
test('botões só do dono e da rodada, letras consecutivas',async()=>{
 registerHooks({resolve(name,ctx,next){if(name==='./voice.js')return {url:'data:text/javascript,export async function call(){}',shortCircuit:true};return next(name,ctx)}});
 const {club}=await import('./club.js'),events={};
 const bot=club({application:{owner:{id:'3'}},on(k,f){events[k]=f},once(){},guilds:{cache:new Map()}},{DATA_DIR:mkdtempSync(join(tmpdir(),'arcade-'))});
 const run=content=>bot.handle({id:'9',content,guildId:'1',channelId:'2',author:{id:'3',username:'teste'},mentions:{users:new Map()},channel:{permissionsFor:()=>null},guild:{members:{}}});
 const msg=await run('.quiz');
 let result;
 const click=async id=>events.interactionCreate({guildId:'1',channelId:'2',user:{id},isButton:()=>true,customId:msg.components[0].components[0].custom_id,reply:async x=>result=x,update:async x=>result=x});
 await click('4');assert.equal(result.flags,64);
 await click('3');assert.match(result.content,/Era |Acertou/);
 await click('3');assert.equal(result.flags,64);
 await run('.forca');await run('a');assert.match((await run('b')).content,/AB/);
});

test('quiz só consome alternativas da pergunta atual e preserva a rodada vazia',()=>{
 const u={quiz:{channel:'c',answer:'3600',choices:['60','3600','600','7200'],until:Date.now()+90000,start:Date.now()}};
 for(const text of ['Recife','CO2','Tokyo','12','Marte'])assert.equal(quizGuess(u,'c',text),undefined);
 assert.equal(quizGuess(u,'c','3.600!'),'3600');
 assert.equal(quizGuess(u,'c','letra B'),'B');
 assert.match(play('resposta','',u,'hoje','c'),/Mande/);
 assert.match(play('resposta','alternativa B',u,'hoje','c'),/Acertou/);
});
