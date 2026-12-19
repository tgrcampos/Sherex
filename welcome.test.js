import test from 'node:test';
import assert from 'node:assert/strict';
import {welcomeHandler,thanks} from './welcome.js';
function mock(){
 const sent=[],requests=[],now=200000;
 const event={targetId:'bot',id:'123',executorId:'user',createdTimestamp:now,executor:{id:'user',bot:false,send:async payload=>sent.push(payload)}};
 const entries=[{...event,targetId:'another',executorId:'other'},event];
 const guild={available:true,id:'guild',joinedTimestamp:now,client:{guilds:{cache:new Map()}},
 members:{me:{id:'bot',permissions:{has:p=>p==='ViewAuditLog'}}},fetchAuditLogs:async options=>{requests.push(options);return {entries}}};
 guild.client.guilds.cache.set(guild.id,guild);
 return {guild,event,sent,requests,entries,welcome:welcomeHandler(28,async()=>{},()=>now)};
}
test('agradece uma vez para quem adicionou o Sherex e repete numa nova instalação',async()=>{
 const {guild,event,sent,welcome,requests}=mock();
 await Promise.all([welcome(guild),welcome(guild)]);
 assert.equal(sent.length,1);assert.equal(sent[0].content,thanks);
 assert.match(thanks,/https:\/\/sherex-rgk\.apps\.bot-hosting\.cloud\//);
 assert.deepEqual(requests,[{type:28,limit:10}]);
 guild.joinedTimestamp+=3000;event.createdTimestamp+=3000;event.id='124';
 await welcome(guild);assert.equal(sent.length,2);
});
test('não envia para servidores antigos, autor incerto, bots ou sem permissão',async()=>{
 for(const change of [f=>f.guild.joinedTimestamp=1,f=>f.event.executorId=null,f=>f.event.executor.bot=true,f=>f.event.createdTimestamp-=60000,f=>f.guild.members.me.permissions.has=()=>false,f=>f.guild.available=false]){
 const f=mock();change(f);await f.welcome(f.guild);assert.equal(f.sent.length,0);
 }
});
test('registro atrasado e DM fechada não geram mensagem no canal',async()=>{
 const f=mock();let n=0;
 f.guild.fetchAuditLogs=async()=>({entries:++n===1?[]:f.entries});
 f.event.executor.send=async()=>{throw Object.assign(Error('DM fechada'),{code:50007})};
 await assert.rejects(f.welcome(f.guild),{code:50007});assert.equal(n,2);
 await f.welcome(f.guild);assert.equal(n,2);
});
