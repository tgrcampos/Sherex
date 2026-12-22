import test from 'node:test';
import assert from 'node:assert/strict';
import {queryFor} from './busca-voz.js';
import {spokenReply} from './conversa-voz.js';
test('pesquisa o tema falado, sem links nem contexto privado na consulta',async()=>{
 const requests=[];
 const get=async(url,p,o)=>{
  requests.push({url,p});
  if(url.includes('mwmbl'))return {results:[{url:'https://exemplo.com.br/planetas',title:'Saturno',content:'Saturno tem anéis.'}]};
  assert.match(JSON.parse(o.body).messages.at(-1).content,/Saturno tem anéis/);
  return {result:{response:'Saturno tem anéis.'}};
 };
 const result=await spokenReply('Ei, Sherex, pesquisa aí pra mim sobre Saturno?',{history:[{role:'user',content:'meu apelido'}]}, {},'resenha',get);
 assert.equal(result,'Saturno tem anéis.');assert.deepEqual(requests[0].p,{q:'Saturno'});
 assert.equal(queryFor('pesquise Portugal').term,'Portugal');
 assert.equal(queryFor('pesquisa meu CPF').blocked,true);
});
test('busque isso usa a pergunta do próprio participante e não a do colega',()=>{
 const s={shared:[{autor:'atual',fala:'Onde fica Recife?'},{autor:'voz 2',fala:'outra pergunta'}]};
 assert.equal(queryFor('busque isso',s).term,'Onde fica Recife');
 assert.equal(queryFor('pesquise isso',{shared:[s.shared[1]]}).blocked,true);
});
test('placar sem fonte atual não vira palpite',async()=>{
 const get=async url=>url.includes('mwmbl')?{results:[]}:{query:{pages:[{pageid:1,title:'Futebol',extract:'Artigo antigo.'}]}};
 assert.match(await spokenReply('Quem ganhou o jogo hoje?',{}, {},'resenha',get),/confirmar/);
});
test('consulta a Wikipédia se a resposta factual falhar e o buscador estiver vazio',async()=>{
 const get=async url=>{
  if(url.includes('mwmbl'))return {results:[]};
  if(url.includes('wikipedia'))return {query:{pages:[{pageid:1,title:'Recife',extract:'Fica em Pernambuco.'}]}};
  throw Error('cota');
 };
 assert.match(await spokenReply('Onde fica Recife?',{}, {},'resenha',get),/Pernambuco/);
});
