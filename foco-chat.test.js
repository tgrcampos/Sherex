import test from 'node:test';
import assert from 'node:assert/strict';
import {focoChat,memeQuery} from './foco-chat.js';
import {createBot} from './sherex.js';
const group=[{autor:'atual',fala:'Pizza às 19h'},{autor:'pessoa 2',fala:'Como funciona xadrez?'},{autor:'pessoa 3',fala:'Eu jogo de brancas'},{autor:'pessoa 2',fala:'kkkk'}];
const history=['quem criou o rádio?','Resposta antiga','como funciona xadrez?','Peças'].map((content,i)=>({content,role:i%2?'assistant':'user'}));
test('troca implícita, continuação, retomada e reset',()=>{
 const run=q=>focoChat([q],history,{group});
 assert.deepEqual(run('como instalar linux?'),{history:[],group:[]});
 assert.deepEqual(run('e quem começa?').history,history.slice(2));
 assert.deepEqual(run('e quem começa?').group,group.slice(1,3));
 assert.deepEqual(run('voltando ao rádio').history,history.slice(0,2));
 assert.deepEqual(run('enfim, outra dúvida'),{history:[],group:[]});
 assert.equal(run('resume a conversa').group.length,3);
});
test('termos públicos, gírias locais e dados privados',()=>{
 assert.equal(memeQuery('explica o meme do gato azul?'),'gato azul');
 assert.equal(memeQuery('e a origem?','Bora Bill'),'bora bill');
 assert.equal(memeQuery('explica o meme Bora Bill'),undefined);
 for(const q of ['explica o meme @maria','explica o meme da minha turma','meme senha 123','que horas são?','de onde veio o rádio?'])assert.equal(memeQuery(q),undefined);
});
function setup(get){
 const bot=createBot({cooldown:0,names:new Map(),get,env:{CF_ACCOUNT_ID:'test',CF_API_TOKEN:'fake',BRAVE_SEARCH_KEY:'test'}});
 return (text,options={})=>bot.handle({channel:'c',guild:'g',user:'u',id:'1',display:'teste',text:'sherex '+text,...options});
}
test('pesquisa meme desconhecido e cita somente resultado pertinente',async()=>{
 const calls=[];
 const ask=setup(async(url,params,opts)=>{
  calls.push(url);
  if(url.includes('brave.com')){
   assert.equal(params.q,'meme gato azul significado origem');
   return {web:{results:[{title:'Gato azul',description:'Um gato fazendo careta. INSCREVA-SE no canal',url:'https://exemplo.org/gato'},{title:'Outros animais',url:'https://outro.org/'}]}};
  }
  const body=JSON.parse(opts.body);
  assert.match(body.messages.at(-1).content,/fazendo careta/);
  assert.doesNotMatch(opts.body,/Pizza|outro.org|INSCREVA-SE/);
  return {result:{response:'A graça é a careta do gato.'}};
 });
 assert.match(await ask('explica o meme do gato azul?',{person:{group}}),/careta.*\n<https:\/\/exemplo.org\/gato>/);
 assert.equal(calls.length,2);
});
test('referência do grupo sem rede e sem vazar entre canais',async()=>{
 let requests=0;
 const ask=setup(async()=>{requests++;return {result:{response:'Outra conversa'}}});
 assert.match(await ask('qual a piada?',{person:{group:[{autor:'pessoa 2',fala:'Bora Bill'},{autor:'atual',fala:'kkkk'}]}}),/Ceará/);
 assert.equal(requests,0);
 assert.doesNotMatch(await ask('qual a piada?',{channel:'outro'}),/Ceará/);
});
test('sem evidência não inventa origem',async()=>{
 const ask=setup(async()=>({web:{results:[{title:'Nada a ver',url:'https://outro.org/'}]}}));
 assert.match(await ask('qual a origem do meme gato azul?'),/Não consegui confirmar/);
});
