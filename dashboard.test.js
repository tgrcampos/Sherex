import {EventEmitter} from 'node:events';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dashboard} from './dashboard.js';
import {draw} from './shuffle.js';
test('todos os sons antes de repetir',()=>{
 let last;
 for(let r=0;r<50;r++){
 const ids=Array.from({length:12},()=>draw('g'));
 assert.notEqual(ids[0],last);assert.equal(new Set(ids).size,12);last=ids[11];
 }
});
test('acesso exclusivo, código único, controles e encerramento',async t=>{
 let config={};

 const guild={ownerId:'local',name:'Teste',channels:{cache:new Map([['c',{name:'sala'}]])}};
 const client={guilds:{cache:new Map([['g',guild]])},isReady:()=>true};
 const d=dashboard(client,{},()=>config,(_,v)=>config=v,u=>u==='k');
 assert.throws(()=>d.issue('g','c','x'));
 await new Promise(done=>d.server.listen(0,'127.0.0.1',done));t.after(()=>d.server.close());
 const base='http://127.0.0.1:'+d.server.address().port;
 for(const path of ['/sherex','/sherex/','/sherex?src=rgk','/']){
  const response=await fetch(base+path);
  assert.equal(response.status,200);
  assert.match(await response.text(),/id="discordSign"/);
 }
 const req=(url,key,origin='https://sherex-rgk.apps.bot-hosting.cloud')=>fetch(base+url,{method:'POST',headers:{origin,authorization:'Bearer '+key}});
 const code=d.issue('g','c','k').match(/[0-9a-f]{20}/)[0];
 assert.equal((await req('/set/auto/1',code)).status,401);
 assert.equal((await req('/login',code,'https://example.org')).status,403);
 assert.equal((await req('/login',code,'https://rgkteam.com.br.example.org')).status,403);
 const {token}=await (await req('/login',code,'https://rgkteam.com.br')).json();assert.ok(token);
 assert.equal((await req('/login',code)).status,401);
 for(const k of ['auto','bday','pause','voice','fun','talk','notices','management'])for(const n of [1,0]){
 const json=await (await req('/set/'+k+'/'+n,token)).json();assert.equal(json.state[k],!!n);
 }
 assert.throws(()=>d.issue('g','c','local'));
 await req('/set/management/1',token);
 const otherCode=d.issue('g','c','local').match(/[0-9a-f]{20}/)[0];
 const other=await (await req('/login',otherCode)).json();
 assert.equal(other.master,false);
 assert.ok(other.remaining>0&&other.remaining<=1800000);
 assert.equal((await req('/set/management/0',other.token)).status,403);
 assert.equal((await req('/set/talk/1',other.token)).status,200);
 await req('/set/management/0',token);
 await req('/set/management/1',token);
 // Re-enabling management requires a fresh login.
 assert.equal((await req('/state',other.token)).status,401);
 assert.equal((await req('/logout',token)).status,204);
 assert.equal((await req('/state',token)).status,401);
 for(let i=1;i<=12;i++)assert.equal(Buffer.from(await (await fetch(base+'/som/'+i)).arrayBuffer()).subarray(0,4).toString(),'OggS');
});
test('site público, voz e status sem dados privados',async t=>{
 const client=Object.assign(new EventEmitter(),{guilds:{cache:new Map([['private-id',{}]])},isReady:()=>true});
 const d=dashboard(client,{CF_API_TOKEN:'abc123'},()=>({}),()=>{},()=>false,{status:()=>'em pausa'});
 await new Promise(done=>d.server.listen(0,'127.0.0.1',done));t.after(()=>d.server.close());
 const base='http://127.0.0.1:'+d.server.address().port;
 const data=await (await fetch(base+'/status')).json();
 assert.deepEqual(Object.keys(data),['online','servers','ai','web','provider','minutes']);assert.equal(data.ai,'em pausa');assert.equal(data.web,true);assert.equal(data.provider,'Mwmbl');
 assert.equal(data.servers,1);
 const stream=await fetch(base+'/servidores',{signal:AbortSignal.timeout(3500)});
 const reader=stream.body.getReader();
 const read=async()=>new TextDecoder().decode((await reader.read()).value);
 try{
  assert.equal(await read(),'retry: 10000\ndata: 1\n\n');
  client.guilds.cache.set('private-2',{});client.emit('guildCreate');
  assert.equal(await read(),'data: 2\n\n');
  client.guilds.cache.delete('private-2');client.emit('guildDelete');
  assert.equal(await read(),'data: 1\n\n');
  client.isReady=()=>false;client.emit('shardResume');
  assert.equal(await read(),'data: null\n\n');
 }finally{await reader.cancel()}
 const home=await fetch(base);
 assert.match(home.headers.get('Content-Security-Policy'),/style-src 'self'/);
 const html=await home.text();
 assert.match(html,/Guia de comandos/);
 assert.equal(html.match(/permissions=8&amp;integration_type=0/g)?.length,2);
 assert.match(html,/pedido de Administrador/);
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);
 assert.equal(ids.length,new Set(ids).size);
 for(const [path,type] of [['/sky.css','text/css'],['/app.js','text/javascript'],['/locale.js','text/javascript'],['/sherex-hero.png','image/png'],['/sherex-icons.png','image/png']]){
  const response=await fetch(base+path);
  assert.equal(response.status,200);
  assert.ok(response.headers.get('Content-Type').startsWith(type));
  await response.arrayBuffer();
 }
 assert.equal(Buffer.from(await (await fetch(base+'/sherex-voz.wav')).arrayBuffer()).subarray(0,4).toString(),'RIFF');
});

test('mídias sob demanda preservam conteúdo e tamanho sem expor outros arquivos',async t=>{
 const {readFile}=await import('node:fs/promises');
 const {server}=dashboard({}, {},()=>({}),()=>{},()=>false);
 await new Promise(done=>server.listen(0,'127.0.0.1',done));
 t.after(()=>server.close());
 const base='http://127.0.0.1:'+server.address().port;
 for(const [path,file] of [['/som/1','meme1.ogg'],['/som/12','meme12.ogg'],['/sherex-dj.png','sherex-dj.png'],['/sherex-voz.wav','mel.wav']]){
  const bytes=await readFile(new URL(file,import.meta.url));
  const head=await fetch(base+path,{method:'HEAD'});
  assert.equal(Number(head.headers.get('content-length')),bytes.length);
  assert.equal((await head.arrayBuffer()).byteLength,0);
  const res=await fetch(base+path);
  assert.ok(Buffer.from(await res.arrayBuffer()).equals(bytes));
 }
 for(const path of ['/index.js','/som/13','/som/0','/radio.py'])assert.notEqual((await fetch(base+path)).status,200);
});
