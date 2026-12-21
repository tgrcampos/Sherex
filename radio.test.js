import test from 'node:test';
import assert from 'node:assert/strict';
import {playback,unavailable} from './radio.js';
import {input} from './busca-musica.js';
import {play,stopGuess,quizGuess} from './games.js';
import {tabuleiro} from './tabuleiro.js';
import {definitions} from './slash.js';
const signal=new AbortController().signal;
test('Spotify internacional, vídeo exato, vídeo indisponível e retorno da faixa salva',async()=>{
 const original=global.fetch;
 const log=[];
 const pick=async(...args)=>{if(args[0]==='ym')return;log.push(args.slice(0,3));return {track:{name:'teste'}}};
 global.fetch=async url=>({ok:true,text:async()=>url.includes('spotify.com')?'<title>Mds - song and lyrics by Kawe, MC | Spotify</title>':'{"title":"Dicas de futebol"}'});
 try{
  await playback('https://open.spotify.com/intl-pt/track/0QglpM23kl9ldvVdoYNZwF?si=x',{},signal,pick);
  assert.deepEqual(log.pop(),['sc','Mds','Kawe']);
  await playback('<https://www.youtube.com/shorts/Ab_c1234567>',{},signal,pick);
  assert.deepEqual(log.pop(),['video','Ab_c1234567','']);
  await playback('https://youtu.be/Ab_c1234567',{},signal,async site=>{assert.equal(site,'video')});
  assert.match(unavailable('https://youtu.be/Ab_c1234567'),/#youtube=Ab_c1234567/);
  await playback('Mds | Kawe',{},signal,pick);
  assert.deepEqual(log.pop(),['sc','Mds','Kawe']);
  await playback('Mds',{saved:{track:{publicLink:'https://soundcloud.com/a/b'}}},signal,pick);
  assert.equal(log.pop()[0],'sound');
  for(const url of ['https://example.org/', 'https://open.spotify.com.fake/track/0QglpM23kl9ldvVdoYNZwF','http://127.0.0.1/a.webm']){
   assert.equal(input(url),null);
   assert.equal(await playback(url,{},signal,pick),undefined);
  }
  assert.equal(log.length,0);
 }finally{global.fetch=original}
});
test('Temas, recordes, respostas sem ponto e melhor de cinco',()=>{
 const u={},run=(cmd,arg='')=>play(cmd,arg,u,'dia','teste');
 for(const type of ['geo','ciência','contas']){
  run('quiz',type);
  assert.equal(quizGuess(u,'teste','amanhã'),undefined);
  assert.equal(quizGuess(u,'teste','a'),'a');
  assert.match(run('resposta',u.quiz.answer),/Acertou!/);
 }
 assert.equal(u.arcadeWins.quiz,3);
 run('forca','comida');assert.equal(u.hang.topic,'comida');
 for(const x of ['xyz','zyx','xyz'])run('letra',x);
 assert.equal(u.hang.miss,2);
 assert.match(run('letra',u.hang.word),/Acertou!/);
 assert.match(run('batalha','md5'),/cinco/);
 assert.equal(u.duel.target,3);
 run('stop');assert.equal(stopGuess('teste','54321'),true);
 assert.equal(stopGuess('outro','54321'),false);
 assert.equal(stopGuess('teste','11111'),false);
 for(const name of ['quiz','forca'])assert.equal(definitions.find(d=>d.name===name).options[0].name,'tema');
});
test('Modo difícil evita a derrota e preserva o tabuleiro durante a análise',()=>{
 for(const kind of ['velha','conecta']){
  const b=tabuleiro(kind);
  b.play(0);
  const state=b.cells.slice(),choice=b.suggest(true);
  assert.deepEqual(state,b.cells);
  assert.ok(b.play(choice));
  if(kind==='velha')assert.equal(choice,4);
 }
});

test('DJ • usa YouTube Music e cancela a busca que ficou para trás',async()=>{
 const {firstAvailable}=await import('./radio.js');
 let cancelled=false;
 const hit=await firstAvailable('Poker Face','Lady Gaga',async(site,q,a,sig)=>{
  if(site==='ym')return {site};
  sig.addEventListener('abort',()=>cancelled=true);
 },signal);
 assert.equal(hit.site,'ym');assert.ok(cancelled);
 const r=await playback('https://music.youtube.com/watch?v=bESGLojNYSo',{},signal,async site=>({site}));
 assert.equal(r.site,'music');
});
test('DJ cancela as duas buscas lentas quando a terceira inicia',async()=>{
 const {firstAvailable}=await import('./radio.js');
 const cancelled=[];
 const result=await firstAvailable('Mds','Kawe',(site,q,a,sig)=>new Promise(resolve=>{
  sig.onabort=()=>{cancelled.push(site);resolve()};
 }),signal,async(q,a,sig)=>({q,a,sig}));
 assert.deepEqual(cancelled,['sc','ym']);
 assert.equal(result.sig.aborted,false);
});
test('Audius recusa remix e artista errado antes da disputa',async()=>{
 const {playable}=await import('./music.js');
 const previous=global.fetch;
 const row={title:'Mds',user:{name:'Kawe'},duration:126,is_streamable:true,id:'abc'};
 const rows=[{...row,title:'Mds remix'},{...row,user:{name:'Kawe Cover'}}];
 global.fetch=async()=>({ok:true,json:async()=>({data:rows})});
 try{
  assert.equal(await playable('Mds | Kawe',signal,'audius'),undefined);
  rows.push(row);
  assert.equal((await playable('Mds | Kawe',signal,'audius')).audius,'abc');
 }finally{global.fetch=previous}
});

test('DJ ignora título de vídeo sem correspondência musical',async()=>{
 const previous=global.fetch;
 global.fetch=async()=>({ok:true,text:async()=>'<title>Me at the zoo by jawed</title>'});
 try{
  const calls=[];
  await playback('https://youtu.be/jNQXAC9IVRw',{},signal,async site=>{calls.push(site)});
  assert.deepEqual(calls,['video']);
 }finally{global.fetch=previous}
});

test('pedido explícito de YouTube Music recebe o leitor livre primeiro',async()=>{
 const {firstAvailable}=await import('./radio.js');
 const order=[];
 await firstAvailable('Judas','Lady Gaga',async site=>{order.push(site);return {site}},signal,null,true);
 assert.equal(order[0],'ym');
});
