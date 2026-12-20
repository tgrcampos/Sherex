import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

test('Cartão do DJ substitui o aviso de busca, inclui a arte e encaminha cada botão',async()=>{
 registerHooks({resolve(name,ctx,next){
  if(name==='./voice.js')return {url:'data:text/javascript,export const call=(...args)=>globalThis.fakeAudio(...args)',shortCircuit:true};
  return next(name,ctx);
 }});
 const {club}=await import('./club.js'),events={};
 const bot=club({application:{owner:{id:'3'}},on(k,f){events[k]=f},once(){},guilds:{cache:new Map()}},{DATA_DIR:mkdtempSync(join(tmpdir(),'dj-'))});
 let post,edited,action;
 globalThis.fakeAudio=async(m,cmd,arg,notify,env,opt)=>{
  if(cmd!=='play'){action=[cmd,opt.trackKey];return 'ok'}
  assert.equal(opt.attachment.name,'show.mp4');
  await notify('🔎 Procurando…');
  await notify('🎵 Tocando show.mp4',m.id);
 };
 const m={id:'42',guildId:'1',channelId:'2',author:{id:'3',username:'teste'},member:{id:'3',voice:{channelId:'v'}},mentions:{users:new Map()},channel:{permissionsFor:()=>({has:()=>true})},guild:{members:{}},content:'.play',attachments:new Map([['a',{name:'show.mp4',size:100,url:'https://cdn.discordapp.com/attachments/1/2/show.mp4'}]]),reply:async x=>{post=x;return {edit:async x=>{edited=x}}}};
 await bot.handle(m);
 assert.match(post.content,/Procurando/);
 assert.match(edited.embeds[0].thumbnail.url,/sherex-dj.png$/);
 assert.equal(edited.embeds[0].description,'show.mp4');
 assert.equal(edited.components[0].components.length,3);
 for(const b of edited.components[0].components){
  await events.interactionCreate({...m,customId:b.custom_id,isButton:()=>true});
  assert.deepEqual(action,[b.custom_id.split(':')[2],'42']);
  assert.equal(post.flags,64);
 }
 delete globalThis.fakeAudio;
});
