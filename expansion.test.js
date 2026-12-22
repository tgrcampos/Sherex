import test from 'node:test';
import assert from 'node:assert/strict';
import {playback} from './radio.js';
import {source,recommend,expandLink} from './sources.js';
import {party} from './party.js';
import {closeSeason,learn,topics} from './season.js';
const sig=new AbortController().signal;
test('DJ reconhece links, limpa compartilhamento e retoma favoritos no ponto certo',async()=>{
 for(const [host,site] of [['soundcloud.com/dj/song','sound'],['a.bandcamp.com/track/song','band'],['mixcloud.com/a/b/','mix'],['vimeo.com/123456','vimeo'],['dai.ly/abc123','daily']]){
  const url='https://'+host;
  const reader=async(type,query,_,signal,offset)=>({type,query,offset});
  const hit=await playback('<'+url+'?si=info>',{},sig,reader);
  assert.equal(hit.type,site);assert.ok(!hit.query.includes('?'));
  assert.equal((await playback('saved',{saved:{track:{publicLink:hit.query}},offset:17},sig,reader)).offset,17);
 }
 for(const host of ['127.0.0.1/a/b','soundcloud.com.fake.org/a/b','vimeo.com@other.com/123456','soundcloud.com/sets','a.bandcamp.com/album/a'])assert.equal(source('https://'+host),undefined);
});
test('Apple Music e Deezer resolvem artista e título, DJ indica outra faixa',async t=>{
 t.mock.method(global,'fetch',async url=>({ok:true,json:async()=>url.includes('/lookup')?{results:[{trackId:123456,trackName:'Um',artistName:'Ana'}]}:url.includes('deezer')?{title:'Um',artist:{name:'Ana'}}:{results:[{trackName:'Um',artistName:'Ana'},{trackName:'Dois',artistName:'Ana'}]},headers:{get:()=> 'https://localhost/test'}}));
 for(const arg of ['https://music.apple.com/br/album/um/789123?i=123456','https://www.deezer.com/br/track/123456']){
  const r=await playback(arg,{},sig,async(site,title,artist)=>({track:{name:title+' '+artist}}));
  assert.equal(r.track.name,'Um Ana');assert.ok(r.track.alternate);
  assert.equal(await recommend(r.track,sig),'Dois | Ana');
 }
 assert.equal(await expandLink('https://spotify.link/abc',sig),undefined);
});
test('temporada premia só uma vez, memória usa categorias e respeita privacidade',()=>{
 const store={},get=k=>store[k]||{},put=(k,x)=>store[k]=x;
 const stats=()=>[1,2,3,4].map(id=>({id:String(id),mes:{stamp:'202612',xp:id*10}}));
 for(const stamp of ['202701','202701','202702'])closeSeason('g',stamp,stats,get,put);
 assert.equal(get('g:4').coins,100);assert.equal(get('g:2').coins,30);assert.equal(get('g:1').coins,undefined);
 const u={learn:true};learn(u,'música');assert.equal(topics(u),'');learn(u,'rock');assert.equal(topics(u),'música');
 u.hidden=true;learn(u,'rock');assert.equal(topics(u),'');assert.equal(u.topics.música,2);
});
test('Pulso, Pixel e torneio separam jogadores, turnos e canais',()=>{
 const run=(cmd,arg='',id='1',time=1)=>party({guildId:'g',channelId:'c',author:{id}},cmd,arg,time);
 run('pulso');run('pulso','entrar','2');assert.match(run('pulso','iniciar'),/centro/);
 assert.match(run('pulso','1','2'),/Vez de/);run('pixel');
 assert.match(run('pixel','verde a1 b2'),/🟩/);assert.match(run('pixel','verde a1','2'),/artista/);
 assert.match(run('torneio'),/1\/5/);
 for(let i=1;i<=5;i++)assert.match(run('torneio','','1',1+i*90001),i<5?/Torneio/:/Fim do torneio/);
});

test('créditos oficiais recuperam música sem ID Spotify e descartam vídeos comuns',async t=>{
 const {musicCredit}=await import('./sources.js');
 const item={title:'The Weeknd - Blinding Lights (Official Video)',author_name:'TheWeekndVEVO'};
 assert.equal(musicCredit(item).name,'Blinding Lights · The Weeknd');
 assert.equal(musicCredit({title:'Viagem - passeio',author_name:'Viagem'}),undefined);
 assert.equal(musicCredit({...item,author_name:'canal de fãs'}),undefined);
 t.mock.method(global,'fetch',async()=>({ok:true,text:async()=>'',json:async()=>item}));
 const hit=await playback('https://music.youtube.com/watch?v=4NRXx6U8ABQ',{},sig,async site=>site==='sc'?{track:{}}:undefined);
 assert.ok(hit.track.alternate);assert.equal(hit.track.title,'Blinding Lights');
});
