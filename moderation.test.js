import test from 'node:test';
import assert from 'node:assert/strict';
import {moderate} from './moderation.js';
import {definitions,asMessage} from './slash.js';
const id='111111111111111111',tag='<@'+id+'>';
function fixture(){
 const actions=[],target={roles:{highest:{}},kickable:true,moderatable:true,user:{username:'teste'},isCommunicationDisabled:()=>false,kick:r=>actions.push(['kick',r]),timeout:(v,r)=>actions.push([v,r])};
 const permissions={has:()=>true},me={permissions,id:'222222222222222222'};
 const m={author:{id:'333333333333333333'},member:{permissions,roles:{highest:{comparePositionTo:()=>1}}},guild:{ownerId:'444444444444444444',members:{me,fetch:async()=>target}}};
 return {m,target,actions,me};
}
test('moderação exige permissões, hierarquia e alvo válido',async()=>{
 for(const change of [f=>f.me.permissions={has:()=>false},f=>f.m.member.permissions={has:()=>false},f=>f.m.guild.ownerId=id,f=>f.me.id=id,f=>f.m.author.id=id,f=>f.m.member.roles.highest.comparePositionTo=()=>0,f=>{f.target.kickable=false;f.target.moderatable=false}]){
 const f=fixture();change(f);
 for(const cmd of ['mute','unmute','expulsar'])await moderate(f.m,cmd,tag+' spam');
 assert.deepEqual(f.actions,[]);
 }
});
test('mute padrão, duração, remoção e expulsão com motivo',async()=>{
 const {m,actions,target}=fixture();
 for(const arg of [' 0m',' 29d',' -3',' '+tag])await moderate(m,'mute',tag+arg);
 await moderate(m,'expulsar',tag);
 assert.equal(actions.length,0);
 await moderate(m,'mute',tag);await moderate(m,'mute',tag+' 2h flood');
 target.isCommunicationDisabled=()=>true;
 await moderate(m,'unmute',tag);await moderate(m,'expulsar',tag+' spam');
 assert.deepEqual(actions.map(x=>x[0]),[600000,7200000,null,'kick']);assert.match(actions[3][1],/spam/);
});
test('barra exige permissão e separa motivo numérico',()=>{
 for(const name of ['expulsar','mute','unmute'])assert.equal(definitions.find(x=>x.name===name).defaultMemberPermissions,name==='expulsar'?'2':'1099511627776');
 const msg=asMessage({commandName:'mute',options:{data:[{user:{id}},{name:'motivo',value:'3 alertas'}]}},Map);
 assert.equal(msg.content,'.mute '+tag+' 10m 3 alertas');
});
