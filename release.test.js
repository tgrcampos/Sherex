import {test} from 'node:test';
import assert from 'node:assert/strict';
import {island,level,measure,performanceReport,emojis} from './release.js';
import {cleanText} from './sounds.js';
import {speechParts} from './parts.js';
test('pescaria, inventário, pontos e virada do dia',()=>{
 const u={};for(let i=0;i<8;i++)island('pescaria','',u,'hoje',1,()=>99);
 assert.equal(u.coins,64);assert.match(island('pescaria','',u,'hoje'),/amanhã/);
 assert.equal(u.coins,64);assert.match(island('aquario','',u,'hoje'),/menta × 8/);
 island('pet','alimentar',u,'hoje');assert.equal(level(u),2);assert.equal(u.coins,59);
 island('pescaria','',u,'amanhã',1,()=>0);assert.equal(u.casts,1);
});
test('21 encerra rodada e aumenta a evolução sem cobrar moedas',()=>{
 const u={};island('21','',u,'hoje',1,()=>9);
 const r=island('21','parar',u,'hoje',2,()=>6);
 assert.match(r,/Ganhou/);assert.equal(u.victories,1);assert.equal(u.hand,undefined);
});
test('diagnóstico separado por servidor e limitado',()=>{
 for(let i=0;i<70;i++)measure('a','play',Date.now(),i!==69);
 assert.equal(performanceReport('a')[0].count,64);assert.equal(performanceReport('a')[0].failed,1);
 assert.equal(performanceReport('b')[0].count,0);
});
test('reação original do app e fallback local',async()=>{
 const art=emojis({isReady:()=>true,application:{emojis:{fetch:async()=>[{id:'123',name:'sherex_oi'},{id:'1234',name:'outro'}]}}});
 assert.equal((await art.catalog()).length,1);assert.equal(art.face('oi','-'),'<:sherex_oi:123>');assert.equal(art.face('x','-'),'-');
});
test('pronúncia de moeda, temperatura e pausa natural',()=>{
 assert.equal(cleanText('R$ 2,50 e 23°C'),'2 reais e 50 centavos e 23 graus Celsius');
 assert.equal(speechParts('Quem quiser entrar pra jogar na nossa call hoje, o convite tá no chat.',100,true).length,2);
});

import {dashboard} from './dashboard.js';
test('ouvir a fila requer sessão válida e controles não operam depois de sair',async t=>{
 const guild={id:'g',ownerId:'x',name:'Servidor',channels:{cache:new Map([['c',{name:'chat'}]])}};
 const cli={guilds:{cache:new Map([['g',guild]])},isReady:()=>true};
 const calls=[];
 const d=dashboard(cli,{},()=>({}),()=>{},x=>x==='x',null,undefined,null,undefined,{
  remoteDJ:async(g,u,cmd,key)=>{calls.push([g.id,u,cmd,key]);return {connected:true}}
 });
 await new Promise(done=>d.server.listen(0,'127.0.0.1',done));
 t.after(()=>d.server.close());
 const base='http://127.0.0.1:'+d.server.address().port;
 const req=(url,key)=>fetch(base+url,{method:'POST',headers:{origin:'https://sherex-rgk.apps.bot-hosting.cloud',authorization:'Bearer '+key}});
 const once=d.issue('g','c','x').match(/[a-f0-9]{20}/)[0];
 assert.equal((await req('/dj/state',once)).status,401);
 const {token}=await (await req('/login',once)).json();
 assert.equal((await req('/dj/pausar/123',token)).status,200);
 assert.deepEqual(calls,[['g','x','pausar','123']]);
 assert.equal((await req('/dj/unknown',token)).status,404);
 await req('/logout',token);
 assert.equal((await req('/dj/state',token)).status,401);
});
test('21 compartilha a missão de duas vitórias e paga uma vez por dia',()=>{
 const u={};
 for(let i=0;i<3;i++){island('21','',u,'hoje',1,()=>9);island('21','parar',u,'hoje',2,()=>6)}
 assert.equal(u.coins,30);assert.equal(u.wins,3);
});
