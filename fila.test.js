import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {alerts,streamer} from './lives.js';
import {cleanup,purgeClick} from './limpeza.js';
import {playable} from './music.js';
test('alertas persistem sem duplicar e validam plataforma',async()=>{
 assert.equal(streamer('twitch','https://kick.com/gaules'),undefined);
 assert.equal(streamer('kick','https://kick.com/xqc?abc'),'xqc');
 let posts=0;
 const channel={send:async x=>{assert.deepEqual(x.allowedMentions.parse,[]);posts++},permissionsFor:()=>({has:()=>true})};
 const client={once(){},guilds:{cache:new Map([['g',{channels:{cache:new Map([['c',channel]])}}]])}};
 const m={guildId:'g',channelId:'c',channel,guild:{members:{}}};
 const db=new DatabaseSync(':memory:');
 let state={id:'1',title:'ao vivo'};
 const init=()=>alerts(client,db,async()=>state);
 let a=init();
 await a.command(m,'twitch','https://twitch.tv/gaules');await new Promise(setImmediate);
 a=init();await a.run();assert.equal(posts,1);
 state=null;await a.run();assert.equal(a.rows('g','c')[0].live,false);
 a=init();state={id:'1'};await a.run();assert.equal(posts,1);
 assert.equal(a.rows('g','c')[0].live,true);
 state=null;await a.run();state={id:'2',title:'voltei'};await a.run();assert.equal(posts,2);
 await a.command(m,'twitch','remover gaules');state={id:'3'};await a.run();assert.equal(posts,2);
 db.close();
});
test('limpeza exige confirmação do autor e percorre lotes, preservando fixadas',async()=>{
 const rows=Array.from({length:210},(_,i)=>({id:String(299-i),pinned:i===1,deletable:true,createdTimestamp:i<150?Date.now():0}));
 const deleted=new Set();
 const channel={id:'123',permissionsFor:who=>({has:()=>who?.allow}),messages:{fetch:async({before})=>rows.filter(x=>+x.id<+before).slice(0,100),delete:async id=>deleted.add(id)},bulkDelete:async list=>{list.forEach(x=>deleted.add(x.id));return new Set(list)}};
 const m={id:'300',author:{id:'1'},guild:{members:{me:{allow:true}}},channel};
 assert.match(cleanup(m,''),/Gerenciar/);m.member={allow:true};
 const customId=cleanup(m,'').components[0].components[0].custom_id;
 const i={...m,customId,user:{id:'2'},reply:async()=>{},update:async()=>{},message:{id:'305',edit:async()=>{}}};
 await purgeClick(i);assert.equal(deleted.size,0);
 i.user.id='1';await purgeClick(i);assert.equal(deleted.size,209);assert(!deleted.has('298'));
});
test('Mds de Kawe não vira palestra sobre MDS',async()=>{
 const save=global.fetch;
 try{
 global.fetch=async url=>({ok:true,text:async()=>'<title>Mds by Kawe, Mc Lele JP</title>',json:async()=>({data:[{title:'MDS Process Verification',user:{name:'Monir'},id:'abc',is_streamable:true}],response:{docs:[]}})});
 assert.equal(await playable('https://open.spotify.com/track/0QglpM23kl9ldvVdoYNZwF',new AbortController().signal),undefined);
 }finally{global.fetch=save}
});
