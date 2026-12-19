import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {dashboard} from './dashboard.js';
import {definitions} from './slash.js';
import {alerts} from './lives.js';
import {commandContext} from './services.js';
import {playable} from './music.js';
test('painel por canal, acesso, estado da live, pausa e everyone',async t=>{
 const db=new DatabaseSync(':memory:');
 db.exec("CREATE TABLE sx_lives(g TEXT,c TEXT,site TEXT,name TEXT,last TEXT DEFAULT '',PRIMARY KEY(g,c,site,name)); INSERT INTO sx_lives VALUES('g','outra','kick','antiga','')");
 const out=[];let id=0,ping=true;
 const ch={name:'lives',permissionsFor:()=>({has:p=>p==='MentionEveryone'?ping:true}),send:async obj=>out.push(obj)};
 const guild={members:{me:{}},ownerId:'k',name:'Teste',channels:{cache:new Map([['c',ch]])}};
 const client={once(){},guilds:{cache:new Map([['g',guild]])},isReady:()=>true};
 const a=alerts(client,db,async()=>id?{title:'Teste @everyone',id:String(id)}:null);
 const d=dashboard(client,{},()=>({}),()=>{},u=>u==='k',undefined,undefined,a);
 await new Promise(r=>d.server.listen(0,'127.0.0.1',r));t.after(()=>{d.server.close();db.close()});
 const base='http://127.0.0.1:'+d.server.address().port;
 const post=(path,key)=>fetch(base+path,{method:'POST',headers:{origin:'https://sherex-rgk.apps.bot-hosting.cloud',authorization:'Bearer '+key}});
 const code=d.issue('g','c','k').match(/[0-9a-f]{20}/)[0];
 const {token}=await (await post('/login',code)).json();
 const change=(action,k=token)=>post('/lives/twitch/canal/'+action,k);
 assert.equal((await change('addping','x')).status,401);
 assert.equal((await (await change('addping')).json()).lives.length,1);
 await new Promise(setImmediate);id++;await a.run();await a.run();
 assert.equal(out.length,1);assert.deepEqual(out[0].allowedMentions.parse,['everyone']);
 await change('pausar');id++;await a.run();assert.equal(out.length,1);
 await change('ativar');await change('silencioso');await a.run();assert.deepEqual(out[1].allowedMentions.parse,[]);
 ping=false;assert.equal((await change('everyone')).status,403);
 await change('remover');assert.equal(a.rows('g','c').length,0);assert.equal(a.rows('g','outra').length,1);
 const js=await (await fetch(base+'/app.js')).text();
 const catalog=JSON.parse(js.split('\n')[0].slice('const slashIndex='.length,-1));
 assert.deepEqual(catalog.map(x=>x[0]).sort(),definitions.map(x=>'/'+x.name).sort());
 const guide=Function('return '+js.split('const guide = ')[1].split(';\n    const slashTab')[0])();
 const names=Object.values(guide).flat().map(x=>x[0].split(' ')[0].slice(1));
 assert.deepEqual(definitions.filter(d=>!names.includes(d.name)),[]);
 assert.match(commandContext('Como funciona o comando twitch?'),/\/twitch/);
});
test('play entende nome simples e pedido informal sem URL',async()=>{
 const old=global.fetch;
 try{
 global.fetch=async url=>({ok:true,json:async()=>({data:[{id:'abcd',is_streamable:true,title:'Flowers (Acoustic)',user:{name:'Teste'}},{id:'efgh',is_streamable:true,title:'Flowers',user:{name:'Teste'}}]})});
 for(const q of ['Flowers','toca a música Flowers'])assert.equal((await playable(q,new AbortController().signal)).audius,'efgh');
 }finally{global.fetch=old}
});
