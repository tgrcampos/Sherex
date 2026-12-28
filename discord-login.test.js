import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {discordLogin} from './discord-login.js';
const origin='https://example.com';
test('Discord valida PKCE, origem, estado, servidor, canal, permissão e uso único',async()=>{
 const rooms=new Map([['3',{id:'3',type:0,name:'chat',permissionsFor:()=>({has:()=>true})}]]);
 const guild={channels:{cache:rooms},members:{}};
 const client={isReady:()=>true,guilds:{cache:new Map([['1',guild],['2',guild]])}};
 let allowed=true,challenge;
 const login=discordLogin(client,origin,(g,u)=>allowed&&g==='1'&&u==='5',()=>1,async(url,opts)=>{
  if(url.endsWith('/token'))assert.equal(createHash('sha256').update(opts.body.get('code_verifier')).digest('base64url'),challenge);
  return {ok:true,json:()=>url.endsWith('/token')?{access_token:'fake'}:url.includes('guilds')?[{id:'1'},{id:'2'}]:{id:'5'}};
 });
 let cookie='';
 async function call(url,method='POST',from=origin){
  let result;
  await login({url:'/discord/'+url,method,headers:{origin:from,cookie}},{setHeader:(k,v)=>cookie=v.split(';')[0],writeHead:(_,h)=>result=h.Location,end(){}},(s,v)=>result=v?JSON.parse(v):s);
  return result;
 }
 const url=new URL(await call('login','GET'));challenge=url.searchParams.get('code_challenge');
 const cb='callback?code=x&state='+url.searchParams.get('state');
 assert.equal(await call(cb+'1','GET'),'/#painel/expirado');
 assert.equal(await call(cb,'GET'),'/#painel/discord');
 assert.equal(await call(cb,'GET'),'/#painel/expirado');
 assert.equal(await call('servers','POST','x'),403);
 assert.deepEqual((await call('servers')).servers.map(g=>g.id),['1']);
 assert.equal(await call('select/2/3'),403);
 assert.equal(await call('select/1/4'),403);
 allowed=false;assert.equal(await call('select/1/3'),403);allowed=true;
 assert.equal((await call('select/1/3')).code,1);
 assert.equal(await call('select/1/3'),401);
});
test('duas abas mantêm estados separados e uma sessão sem cookie não ganha acesso',async()=>{
 const auth=discordLogin({isReady:()=>true},origin,()=>false,()=>{},async()=>assert.fail());
 const cookies=[];
 async function open(url,cookie=cookies.join('; ')){
  let result;
  await auth({url,method:'GET',headers:{cookie}},{setHeader:(k,v)=>cookies.push(v.split(';')[0]),writeHead:(_,h)=>result=h.Location,end(){}},assert.fail);
  return result;
 }
 const first=new URL(await open('/discord/login')),second=new URL(await open('/discord/login'));
 assert.notEqual(cookies[0].split('=')[0],cookies[1].split('=')[0]);
 for(const item of [first,second]){
  const cb='/discord/callback?state='+item.searchParams.get('state');
  assert.equal(await open(cb,''),'/#painel/expirado');
  assert.equal(await open(cb),'/#painel/cancelado');
  assert.equal(await open(cb),'/#painel/expirado');
 }
});
