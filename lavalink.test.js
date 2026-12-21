import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {nodeConfig,identifier,loadRemote,connectNode} from './lavalink.js';
const env={LAVALINK_URL:'https://node.invalid',LAVALINK_PASSWORD:'fixture'};
const config=nodeConfig({...env,LAVALINK_ENABLED:'true'});
test('só ativa explicitamente com HTTPS e senha',()=>{
 assert.equal(nodeConfig(env),undefined);
 assert.equal(config.origin,env.LAVALINK_URL);
 for(const url of ['http://host','https://user:p@host','https://host/path','https://host?token=a']){
  assert.equal(nodeConfig({...env,LAVALINK_ENABLED:'true',LAVALINK_URL:url}),undefined);
 }
});
test('normaliza pedidos e preserva anexos e fontes locais',()=>{
 assert.equal(identifier('Blinding Lights'),'ytmsearch:Blinding Lights');
 assert.equal(identifier('https://youtu.be/abcdefghijk?t=30'),'https://www.youtube.com/watch?v=abcdefghijk');
 assert.equal(identifier('https://open.spotify.com/intl-pt/track/0QglpM23kl9ldvVdoYNZwF?si=x'),'https://open.spotify.com/track/0QglpM23kl9ldvVdoYNZwF');
 for(const query of ['https://example.org/a','israel','funk','file:///secret'])assert.equal(identifier(query),undefined);
 assert.equal(identifier('track',{attachment:{}}),undefined);
});
test('busca limita duração e remove marcações',async()=>{
 const result=await loadRemote({arg:'teste'},new AbortController().signal,config,async(url,o)=>{
  assert.equal(o.redirect,'error');assert.equal(o.headers.Authorization,config.password);
  return {ok:true,json:async()=>({loadType:'search',data:[2000000,150000].map(length=>({encoded:'test',info:{length,title:'@teste'}}))})};
 });
 assert.equal(result.track.duration,150);
 assert.equal(result.track.name,'teste');
});
async function fixture(){
 const calls=[],messages=[];
 let socket;
 class WS extends EventEmitter{
  constructor(url,opts){
   super();socket=this;
   assert.equal(opts.headers['User-Id'],'bot');
   queueMicrotask(()=>this.sendEvent({op:'ready',sessionId:'abc'}));
  }
  sendEvent(data){this.emit('message',JSON.stringify({guildId:'g',...data}))}
  terminate(){this.emit('close')}
 }
 const guild={id:'g',members:{me:{id:'bot'}},voiceAdapterCreator(cb){
  return {destroy(){},sendPayload({d}){
   messages.push(d.channel_id);
   cb.onVoiceServerUpdate({guild_id:'g',endpoint:'endpoint',token:'temp'});
   cb.onVoiceStateUpdate({user_id:'bot',channel_id:d.channel_id,session_id:'session'});
   return true;
  }};
 }};
 const node=await connectNode(guild,'room',new AbortController().signal,config,WS,async(url,o)=>{
  const body=JSON.parse(o.body);calls.push(body);
  if(body.track?.encoded)socket.sendEvent({op:'playerUpdate',state:{connected:true,position:1000}});
  return {ok:true,status:204};
 });
 return {node,calls,socket,messages};
}
test('inicia, pausa, retoma, ignora fim antigo e detecta queda',async()=>{
 const {node,calls,socket,messages}=await fixture();
 const start=()=>node.play({encoded:'track'},new AbortController().signal);
 const a=await start();
 assert.equal(calls[0].voice.channelId,'room');
 assert.equal(a.playbackDuration,1000);
 assert.ok(await node.pause(true));assert.ok(await node.pause(false));
 const end={type:'TrackEndEvent',track:calls[0].track,reason:'finished'};
 socket.sendEvent(end);assert.equal(await a.ended,'finished');
 const b=await start();socket.sendEvent(end);socket.emit('close');
 assert.equal(await b.ended,'failed');
 node.destroy();node.destroy();assert.deepEqual(messages,['room',null]);
});
test('pular cancela sem reiniciar a música',async()=>{
 const {node,calls}=await fixture();
 const ctl=new AbortController(),r=await node.play({encoded:'track'},ctl.signal);
 ctl.abort();assert.equal(await r.ended,'cancelled');
 await node.stop();assert.equal(calls.at(-1).track.encoded,null);node.destroy();
});
