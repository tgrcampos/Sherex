import test from 'node:test';
import assert from 'node:assert/strict';
import {detect,memeReply,memeHint,memeGuide,memeCount} from './memes.js';
import {helpFor} from './ajuda.js';
import {definitions,register} from './slash.js';
import {guide} from './guia.js';
import {createBot} from './sherex.js';
import {spokenReply} from './conversa-voz.js';

test('repertório, explicação e contexto',()=>{
 const titles=memeGuide('').split('\n')[1].split(' · ');
 assert.equal(titles.length,memeCount);
 for(const title of titles){
  assert.ok(detect(title)?.exact,title);
  assert.ok(memeGuide(title).includes('Exemplo'),title);
 }
 assert.match(memeReply('O que significa o meme Bora Bill?'),/Ceará/);
 assert.match(memeReply('explica a gíria tankar'),/dano/);
 assert.equal(memeReply('não tankei o lag, como resolvo?'),undefined);
 assert.match(memeHint('não tankei o lag, como resolvo?'),/dano/);
 for(const q of ['hospital, fui de base','https://example.org/bait','@bill','sem meme','.play caneta azul'])assert.equal(memeHint(q),'');
});
test('chat e voz reconhecem memes sem rede',async()=>{
 let calls=0;
 const get=async()=>{calls++;throw Error('offline')};
 const bot=createBot({names:new Map(),env:{},cooldown:0,get});
 const answer=await bot.handle({text:'sherex bora Bill kkkkk',channel:'1',user:'2',id:'3',guild:'4',display:'Teste'});
 assert.match(answer,/Bill/);
 const session={};
 const a=await spokenReply('Bora Bil',session,{},'resenha',get);
 const b=await spokenReply('Bora Bill',session,{},'resenha',get);
 assert.match(a,/Bill/);assert.match(b,/Bill/);assert.notEqual(a,b);
 assert.match(await spokenReply('Bora Bill',session,{},'inteligente',get),/Ceará/);
 assert.equal(calls,0);
});
test('ajuda cobre catálogo e barra e cabe no Discord',()=>{
 for(const d of definitions)assert.ok(helpFor(d.name).includes(d.description),d.name);
 for(const [section,rows] of Object.entries(guide)){
  for(const k of [section,...rows.map(x=>x[0])]){
   const answer=helpFor(k);
   assert.ok(answer.length<2000&&!answer.startsWith('Tente'),k);
  }
 }
 assert.match(helpFor('paly'),/ajuda play/);
});
test('sincroniza só opções antigas',async()=>{
 const live=structuredClone(definitions);
 live.find(x=>x.name==='jogos').options[0].choices.pop();
 live.find(x=>x.name==='ajuda').options=[];
 const changes=[];
 for(const x of live)x.id=x.name;
 await register({application:{commands:{fetch:async()=>live,edit:async id=>changes.push(id)}}});
 assert.deepEqual(changes.sort(),['ajuda','jogos']);
});

test('referências do TikTok e contexto sem trocar contas por meme',async()=>{
 assert.match(memeReply('O que significa POV no TikTok?'),/ponto de vista/);
 assert.match(memeReply('explica a trend do six seven'),/basquete/);
 assert.match(memeReply('o que significa o meme 6-7?'),/TikTok/);
 assert.equal(memeReply('6-7'),undefined);
 assert.equal(memeReply('67'),undefined);
 assert.equal(memeReply('meu vídeo flopou, como melhorar?'),undefined);
 assert.match(memeHint('POV: você entrou atrasado'),/ponto de vista/);
 const s={};
 await spokenReply('evento canônico',s,{},'resenha',assert.fail);
 assert.match(await spokenReply('qual a referência?',s,{},'resenha',assert.fail),/inevitável/);
 assert.equal(memeReply('qual a referência?','','','Qual o clima em Recife?'),undefined);
});
