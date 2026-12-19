import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {community} from './community.js';
import {spokenReply} from './conversa-voz.js';
function setup(){
 const db=new DatabaseSync(':memory:'),state=new Map();
 const get=k=>structuredClone(state.get(k)||{}),put=(k,v)=>state.set(k,structuredClone(v));
 const sent=[],ch={messages:{edit:async(id,data)=>sent.push(data)}};
 const guild={available:true,id:'g',channels:{cache:new Map([['c',ch]])},members:{me:{}}};
 const client={isReady:()=>true,guilds:{cache:new Map([['g',guild]])}};
 const hub=community(client,db,get,put,{});
 const m={guildId:'g',guild,channelId:'c',author:{id:'a'},channel:ch,member:{permissions:{has:()=>true}},reply:async p=>{sent.push(p);return {id:'id'}}};
 return {hub,db,m,sent,get,put,client,guild};
}
test('sorteio exige gestor, rejeita duplicados, permite saída e termina após reinício',async()=>{
 const {hub,db,m,sent,get,put,client}=setup();
 assert.match(await hub.command({...m,member:{}},'sorteio','30m Teste'),/gestão/);
 assert.match(await hub.command(m,'sorteio','8d Teste'),/Limite/);
 await hub.command(m,'sorteio','1m Teste');
 assert.equal(sent[0].components[0].components.length,2);
 const click=(id,action='join')=>hub.click({guildId:'g',channelId:'c',message:{id:'id'},customId:'sxdraw:'+action,user:{id},reply:async()=>{}});
 await click('a');await click('a');await click('b');await click('b','leave');
 assert.equal(db.prepare('SELECT count(*) n FROM tickets').get().n,1);
 db.exec('UPDATE draws SET ends=1');
 await click('c');
 community(client,db,get,put,{}).sweep();await new Promise(setImmediate);
 assert.match(sent[1].embeds[0].description,/<@a>/);
 assert.equal(sent[1].components.length,0);
 assert.equal(db.prepare('SELECT count(*) n FROM tickets').get().n,0);
});
test('proteção opcional distingue spam, mensagens coordenadas e servidores',()=>{
 const {hub,put}=setup();
 const msg=id=>({guildId:'g',author:{id},member:{joinedTimestamp:Date.now()},content:'mesmo spam de teste'});
 for(let i=0;i<10;i++)assert.equal(hub.guard(msg('a')),false);
 put('g',{guard:true});
 for(const id of ['a','b','c'])assert.equal(hub.guard(msg(id)),false);
 assert.equal(hub.guard(msg('d')),true);
 const normal={...msg('x'),content:'repetida',member:{}};
 for(let i=0;i<4;i++)assert.equal(hub.guard(normal),false);
 assert.equal(hub.guard(normal),true);
 assert.equal(hub.report('g').at(-1).blocked,2);
 assert.equal(hub.report('z').at(-1).blocked,0);
});
test('presentes respeitam saldo, dupla, privacidade e limite diário',async()=>{
 const {hub,m,get,put}=setup();
 put('g:a',{coins:10,partner:'b'});put('g:b',{partner:'a'});
 assert.match(await hub.command(m,'dupla','estrela'),/Faltam/);
 await hub.command(m,'dupla','flor');
 assert.equal(get('g:a').coins,5);assert.equal(get('g:b').duoScore,4);
 assert.match(await hub.command(m,'dupla','flor'),/já enviou/);
 put('g:b',{hidden:true});assert.match(await hub.command(m,'dupla','flor'),/Primeiro/);
});
test('autocall copia permissões da entrada e reaproveita sala do membro',async()=>{
 const {hub,m,guild}=setup();let moved=0,created=0;
 const lobby={id:'in',type:2,permissionsFor:()=>({has:()=>true}),permissionOverwrites:{cache:[{id:'role',type:0,allow:{bitfield:0n},deny:{bitfield:1024n}}]}};
 m.member.voice={channel:lobby,channelId:'in',setChannel:async()=>moved++};
 m.member.user={bot:false};m.member.displayName='Teste';
 guild.channels.create=async opts=>{assert.equal(opts.permissionOverwrites[0].deny,1024n);created++;const room={id:'out'};guild.channels.cache.set('out',room);return room};
 await hub.command(m,'autocall','on');
 const join=()=>hub.move({},{guild,member:m.member,channel:lobby,channelId:'in',id:'a'});
 await join();await join();await hub.command(m,'autocall','off');await join();
 assert.equal(moved,2);assert.equal(created,1);
});
test('atividade soma sete dias por servidor, sem nomes',()=>{
 const {hub}=setup();hub.count('g',12,3,120000);hub.count('g',1);
 const rows=hub.report('g');assert.equal(rows.length,7);
 assert.deepEqual(rows.at(-1),{d:rows.at(-1).d,msg:13,cmd:3,min:2,blocked:0});
});
test('voz resolve horário e continuação sem consulta externa',async()=>{
 const session={},ask=q=>spokenReply(q,session,{},'resenha',async()=>{throw Error('rede')});
 assert.match(await ask('Quanto falta para 10:30?'),/10:30/);
 assert.match(await ask('da noite'),/22:30/);
 assert.match(await ask('que dia é hoje?'),/Hoje/);
});

