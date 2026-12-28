import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {EventEmitter} from 'node:events';
const mock={
 './sounds.js':'export async function speak(text){global.synthesized.push(text);if(global.failOnce){global.failOnce=false;throw Error("HTTP 503")}return 99}',
 'discord.js':'export const ChannelType={GuildVoice:2},PermissionFlagsBits={};',
 '@discordjs/voice':`export const VoiceConnectionStatus={Ready:1,Destroyed:2,Disconnected:3},AudioPlayerStatus={Playing:4,Idle:5},StreamType={};
 export const joinVoiceChannel=()=>global.conn,createAudioPlayer=()=>global.player,createAudioResource=x=>x;
 export async function entersState(obj,status){if(status===1)await global.ready;if(status===5&&global.idleGate)await global.idleGate}`,
 './instants.js':'export const scare=async()=>({stream:123});export const instantChoices=()=>["mock"];export async function instant(){global.calls++;return {stream:global.calls}}',
 './listen.js':'export function answer(...args){return global.voiceAnswer(...args)}'
};
registerHooks({resolve(name,ctx,next){
 if(Object.hasOwn(mock,name))return {url:'data:text/javascript,'+encodeURIComponent(mock[name]),shortCircuit:true};
 return next(name,ctx);
}});
const {call,warmUp}=await import('./voice.js');
test('meme prepara antes de conectar, antecipa o próximo e sai só por comando ou sala vazia',async()=>{
 for(const empty of [false,true]){
 const client=new EventEmitter(),guild={id:empty?'3':'1',members:{me:{voice:{channelId:'2'}}}};
 const room={id:'2',type:2,permissionsFor:()=>({has:()=>true}),members:[{user:{bot:false}}]};
 const m={guildId:guild.id,guild,client,member:{voice:{channelId:'2',channel:room}}};
 let release;global.ready=new Promise(done=>release=done);global.calls=0;
 global.conn=Object.assign(new EventEmitter(),{state:{status:1},subscribe(){},destroy(){this.state.status=2}});
 const played=[];
 global.player=Object.assign(new EventEmitter(),{play(data){played.push(data)},stop(){}});
 if(empty){warmUp(guild.id);await new Promise(setImmediate);assert.equal(global.calls,1)}
 let memory;const done=call(m,'meme','',undefined,{}, {remember:item=>memory=item});assert.equal(global.calls,1);assert.deepEqual(played,[]);
 release();await new Promise(setImmediate);
 assert.equal(memory.effect.stream,1);assert.deepEqual(played,[1]);assert.equal(global.calls,2);
 await call(m,'meme');await new Promise(setImmediate);assert.deepEqual(played,[1,2]);
 if(empty){room.members=[];client.emit('voiceStateUpdate',{channelId:'2'},{guild,id:'user',channelId:null})}
 else await call(m,'sair');
 await done;assert.equal(global.conn.state.status,2);
 }
});

test('fala inicia a síntese durante a conexão sem tocar antes de Ready',async()=>{
 const client=new EventEmitter(),guild={id:'6',members:{me:{voice:{channelId:'2'}}}};
 const room={id:'2',type:2,permissionsFor:()=>({has:()=>true}),members:[{user:{bot:false}}]};
 const m={guildId:guild.id,guild,client,member:{voice:{channelId:'2',channel:room}}};
 let release;global.ready=new Promise(done=>release=done);global.calls=0;
 global.conn=Object.assign(new EventEmitter(),{state:{status:1},subscribe(){},destroy(){this.state.status=2}});
 const played=[];
 global.player=Object.assign(new EventEmitter(),{play(data){played.push(data)},stop(){}});
 global.synthesized=[];
 const done=call(m,'fala','Oi galera!');
 assert.deepEqual(global.synthesized,['Oi galera!']);assert.deepEqual(played,[]);
 release();await new Promise(setImmediate);assert.deepEqual(played,[99]);
 await call(m,'sair');await done;
});

test('fala prepara o próximo pedido em paralelo e sai só 20 s após a última fala',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const client=new EventEmitter(),guild={id:'7',members:{me:{voice:{channelId:'2'}}}};
 const room={id:'2',type:2,permissionsFor:()=>({has:()=>true}),members:[{user:{bot:false}}]};
 const m={guildId:guild.id,guild,client,member:{voice:{channelId:'2',channel:room}}};
 global.conn=Object.assign(new EventEmitter(),{state:{status:1},subscribe(){},destroy(){this.state.status=2}});
 const played=[];
 global.player=Object.assign(new EventEmitter(),{play(data){played.push(data)},stop(){}});
 global.ready=Promise.resolve();global.synthesized=[];
 let finish;global.idleGate=new Promise(done=>finish=done);
 const done=call(m,'fala','Primeira');
 await new Promise(setImmediate);
 await call(m,'fala','Segunda');
 assert.deepEqual(global.synthesized,['Primeira','Segunda']);
 assert.deepEqual(played,[99]);
 finish();await new Promise(setImmediate);
 assert.deepEqual(played,[99,99]);
 t.mock.timers.tick(19000);await new Promise(setImmediate);
 await call(m,'fala','Terceira');await new Promise(setImmediate);
 t.mock.timers.tick(19999);await new Promise(setImmediate);
 assert.equal(global.conn.state.status,1);
 t.mock.timers.tick(1);await done;
 assert.equal(global.conn.state.status,2);
 assert.deepEqual(global.synthesized,['Primeira','Segunda','Terceira']);
 global.idleGate=null;
});

test('ouvir retoma só depois de tocar e encerra no silêncio',async()=>{
 const client=new EventEmitter(),guild={id:'80',members:{me:{voice:{channelId:'2'}}}};
 const room={id:'2',type:2,permissionsFor:()=>({has:()=>true}),members:[{user:{bot:false}}]};
 const member={id:'08',voice:{channelId:'2',channel:room}};
 const m={guildId:guild.id,guild,client,member};
 global.conn=Object.assign(new EventEmitter(),{state:{status:1},joinConfig:{selfDeaf:false},rejoin(x){this.joinConfig=x},subscribe(){},destroy(){this.state.status=2}});
 const event=[];
 global.player=Object.assign(new EventEmitter(),{play(){event.push('fala')},stop(){}});
 global.ready=Promise.resolve();global.synthesized=[];
 global.voiceAnswer=async(receiver,id,signal,notify,valid,env,mode,session)=>{
   event.push('ouve '+id);
   if(!valid()||session.history.length>=2)return;
   session.history.push('x');session.resume=true;return 'beleza';
 };
 const job=call(m,'ouvir','',async()=>{},{CF_ACCOUNT_ID:'x',CF_API_TOKEN:'x'},{continuous:true});
 await new Promise(setImmediate);
 await call(m,'sair');await job;
 assert.deepEqual(event,['ouve 08','fala','ouve 08','fala','ouve 08']);
 assert.equal(global.conn.joinConfig.selfDeaf,true);
});
test('não corta a primeira sílaba e antecede o som com 180 ms de silêncio',async()=>{
 const {speechStart}=await import('./voice.js');
 const {Readable}=await import('node:stream');
 const raw=Buffer.alloc(48000,27),bytes=[];
 for await(const b of speechStart(Readable.from([raw])))bytes.push(b);
 const out=Buffer.concat(bytes);
 assert.ok(out.subarray(0,34560).every(b=>!b));assert.deepEqual(out.subarray(34560),raw);
});

test('susto sorteia som específico no lugar do efeito fixo',async()=>{
 const client=new EventEmitter(),guild={id:'82',members:{me:{voice:{channelId:'2'}}}};
 const room={id:'2',type:2,permissionsFor:()=>({has:()=>true}),members:[{user:{bot:false}}]};
 const m={guildId:guild.id,guild,client,member:{voice:{channelId:'2',channel:room}}};
 global.conn=Object.assign(new EventEmitter(),{state:{status:1},subscribe(){},destroy(){this.state.status=2}});
 const events=[];
 global.player=Object.assign(new EventEmitter(),{play(raw){events.push(raw)},stop(){}});
 const job=call(m,'susto');await new Promise(setImmediate);await call(m,'sair');await job;
 assert.deepEqual(events,[123]);
});
test('músicas entram em ordem, nota muda e é limpa, pular avança',async()=>{
 const client=new EventEmitter(),guild={id:'903',members:{me:{voice:{channelId:'2'}}}};
 const notes=[];client.rest={put:async(url,{body})=>{assert.equal(url,'/channels/2/voice-status');notes.push(body.status)}};
 const room={id:'2',type:2,permissionsFor:()=>({has:p=>p!=="ManageChannels"}),members:[{id:"a",user:{bot:false}}]};
 const m={guildId:guild.id,guild,client,member:{id:"a",voice:{channelId:'2',channel:room}}};
 global.ready=Promise.resolve();
 global.conn=Object.assign(new EventEmitter(),{state:{status:1},subscribe(){},destroy(){this.state.status=2}});
 let release;
 const played=[];
 global.player=Object.assign(new EventEmitter(),{play(data){played.push(data);global.idleGate=new Promise(res=>release=res)},pause(){return true},unpause(){return true},stop(){release()}});
 m.id='321';
 const done=call(m,'play','Hava Nagila',async()=>{});
 await new Promise(setImmediate);
 assert.match(await call(m,'play','Sherex Funk',async()=>{}),/posição 1/);
 assert.match(await call(m,'fila'),/Hava Nagila[\s\S]+Sherex Funk/);
 const other={...m,member:{...m.member,id:'b'}};
 assert.match(await call(m,'fila','',null,{}, {trackKey:'999'}),/passou/);
 assert.match(await call(other,'pular','',null,{}, {trackKey:'321'}),/Só quem/);
 assert.match(await call(m,'fila','',null,{}, {trackKey:'321'}),/Hava Nagila/);
 assert.match(await call(other,'pausar'),/Só quem/);
 assert.match(await call(m,'pausar'),/2 minutos/);
 assert.match(await call(m,'fila'),/⏸/);
 assert.match(await call(m,'continuar'),/Tocando/);
 for(let i=1;i<=12;i++)await call(m,'play','faixa '+i,async()=>{});
 assert.match(await call(m,'fila','2'),/13\. faixa 12/);
 assert.match(await call(m,'fila','agora'),/A seguir/);
 assert.match(await call(other,'fila','misturar'),/Só quem/);
 assert.match(await call(other,'removerfila','2'),/Só quem/);
 for(let i=1;i<=12;i++)assert.match(await call(m,'removerfila','2'),/Removi/);
 assert.match(await call(m,'fila','2'),/Escolha/);
 await call(m,'play','extra',async()=>{});
 assert.match(await call(m,'fila','misturar'),/A seguir • extra/);
 assert.match(await call(m,'removerfila','1'),/extra/);
 await call(m,'pular');await new Promise(setImmediate);
 assert.equal(played.length,2);
 release();await new Promise(setImmediate);
 assert.deepEqual(notes,['Hava Nagila',null,'Sherex Funk',null]);
 await call(m,'sair');await done;global.idleGate=null;
});

test('call silencio entra em silêncio e pular a resposta retorna à escuta',async()=>{
 const client=new EventEmitter(),guild={id:'805',members:{me:{voice:{channelId:'2'}}}};
 const room={id:'2',type:2,permissionsFor:()=>({has:()=>true}),members:[{user:{bot:false}}]};
 const m={guildId:guild.id,guild,client,member:{id:'08',voice:{channelId:'2',channel:room}}};
 global.conn=Object.assign(new EventEmitter(),{state:{status:1},joinConfig:{selfDeaf:true},rejoin(x){this.joinConfig=x},subscribe(){},destroy(){this.state.status=2}});
 let plays=0,asked=0,done;
 global.ready=Promise.resolve();global.synthesized=[];
 global.idleGate=new Promise(r=>done=r);
 global.player=Object.assign(new EventEmitter(),{play(){plays++},stop(){done()}});
 const job=call(m,'call','silencio');
 await new Promise(setImmediate);
 assert.equal(plays,0);assert.equal(global.conn.joinConfig.selfDeaf,true);
 global.voiceAnswer=async(receiver,id,signal,notify,valid,env,mode,session)=>{
  if(++asked>1)return;
  session.current=id;session.resume=true;return 'Uma resposta. Outra frase.';
 };
 const env={CF_ACCOUNT_ID:'x',CF_API_TOKEN:'x'},notify=async()=>{};
 await call(m,'ouvir','',notify,env,{continuous:true,notice:'n'});
 await new Promise(setImmediate);
 assert.equal(plays,1);
 const skip=who=>call(who,'ouvir','',notify,env,{joinOnly:'n',skipAnswer:true});
 assert.match(await skip({...m,member:{...m.member,id:'09'}}),/Só quem/);
 assert.match(await skip(m),/interrompida/);
 await new Promise(setImmediate);
 assert.equal(asked,2);assert.equal(plays,1);
 await call(m,'sair');await job;global.idleGate=null;
});

test('DJ • só reutiliza áudio completo no mesmo servidor e detecta cortes',async()=>{
 const {prepareTrack,interrupted}=await import('./voice.js');
 const {Readable}=await import('node:stream');
 const track={duration:30,publicLink:'https://soundcloud.com/a/b'};
 assert.ok(interrupted(track,20));assert.ok(!interrupted(track,29));
 let count=0;
 const play=async(scope,seconds,arg='Mds')=>{
  const item={scope,arg,options:{}};
  const job=prepareTrack(item,async()=>{
   count++;
   const data=Buffer.alloc(40);
   data.write('OggS');data[5]=4;data.writeBigInt64LE(BigInt(48000*seconds),6);
   return {track,source:Readable.from([data])};
  });
  const result=await job.promise;
  for await(const buf of result.source)assert.equal(buf.length,40);
  job.ctrl.abort();
 };
 await play('s1',10);await play('s1',30);await play('s1',30);assert.equal(count,2);
 await play('s2',30);assert.equal(count,3);
 await play('s2',30,'  MDS  ');assert.equal(count,3);
 await play('s2',30,'https://youtu.be/abcdef12345');
 await play('s2',30,'https://youtu.be/ABCDEF12345');assert.equal(count,5);
 delete track.publicLink;track.audius='ABC';
 await play('s3',30,'Poker  Face');await play('s3',30,'poker face');assert.equal(count,6);
});

test('DJ detecta cortes de Audius e mantém atualizações de cada call em ordem',async()=>{
 const {interrupted,updateNote}=await import('./voice.js');
 assert.equal(interrupted({audius:'abc',duration:150},30),true);
 assert.equal(interrupted({audius:'abc',duration:150},149),false);
 const events=[];
 let release;
 const wait=new Promise(resolve=>release=resolve);
 const first=updateNote('one',async()=>{await wait;events.push('first')});
 const clear=updateNote('one',()=>events.push('clear'));
 const next=updateNote('one',()=>events.push('next'));
 await updateNote('two',()=>events.push('other'));
 assert.deepEqual(events,['other']);
 release();
 await Promise.all([first,clear,next]);
 assert.deepEqual(events,['other','first','clear','next']);
});

test('DJ conserva a música após falha no carregamento antecipado',async()=>{
 const {ahead}=await import('./voice.js');
 const next={cmd:'play'},s={queue:[next],song:{}};
 const ctrl=new AbortController();
 ahead(s,()=>({ctrl,promise:Promise.resolve(null)}));
 await new Promise(setImmediate);
 assert.equal(next.load,undefined);
 assert.equal(s.queue[0],next);
 assert.ok(ctrl.signal.aborted);
});
test('sair encerra escuta com resposta de rede pendente',async()=>{
 const client=new EventEmitter(),guild={id:'806',members:{me:{voice:{channelId:'2'}}}};
 const room={id:'2',type:2,permissionsFor:()=>({has:()=>true}),members:[{user:{bot:false}}]};
 const m={guildId:guild.id,guild,client,member:{id:'08',voice:{channelId:'2',channel:room}}};
 global.conn=Object.assign(new EventEmitter(),{state:{status:1},joinConfig:{selfDeaf:false},rejoin(x){this.joinConfig=x},subscribe(){},destroy(){this.state.status=2}});
 global.player=Object.assign(new EventEmitter(),{play(){assert.fail()},stop(){}});
 global.ready=Promise.resolve();
 let started=false;
 global.voiceAnswer=()=>{started=true;return new Promise(()=>{})};
 const job=call(m,'ouvir','',async()=>{},{CF_ACCOUNT_ID:'x',CF_API_TOKEN:'x'},{continuous:true});
 await new Promise(setImmediate);assert.ok(started);
 await call(m,'sair');await job;
 assert.equal(client.listenerCount('voiceStateUpdate'),0);
});

test('usherex toca o clipe curto e call mantém o original',async()=>{
 for(const cmd of ['usherex','call']){
  const client=new EventEmitter(),guild={id:'clip-'+cmd,members:{me:{voice:{channelId:'2'}}}};
  const room={id:'2',type:2,permissionsFor:()=>({has:()=>true}),members:[{user:{bot:false}}]};
  const m={guildId:guild.id,guild,client,member:{voice:{channelId:'2',channel:room}}};
  global.ready=Promise.resolve();global.idleGate=null;
  global.conn=Object.assign(new EventEmitter(),{state:{status:1},subscribe(){},destroy(){this.state.status=2}});
  const events=[];
  global.player=Object.assign(new EventEmitter(),{play(raw){events.push(raw)},stop(){}});
  const job=call(m,cmd);await new Promise(setImmediate);await call(m,'sair');await job;
  assert.equal(events.length,1);
  assert.ok(events[0].endsWith(cmd==='usherex'?'elgato.ogg':'sherex.ogg'));
 }
});

test('status da call mostra título sem ícone, plataforma ou URL',async()=>{
 const {voiceTitle}=await import('./voice.js');
 assert.equal(voiceTitle('🎵 Lady Gaga - Judas (HARDSTYLE) · SoundCloud\n<https://soundcloud.com/test/judas>'),'Lady Gaga - Judas (HARDSTYLE)');
 assert.equal(voiceTitle('Mds · Kawe (Audius)\n<link>'),'Mds · Kawe');
 assert.equal(voiceTitle('Song 2 · YouTube Music'),'Song 2');
 assert.equal(voiceTitle('AC/DC - Thunderstruck'),'AC/DC - Thunderstruck');
});

test('DJ usa reserva na falha e não inicia reserva se pular durante a busca',async()=>{
 const {prepareDJ}=await import('./voice.js');
 const item={arg:'teste',options:{saved:{track:{lava:true}}}};
 let count=0;
 const local=i=>{count++;assert.equal(i.options.saved,undefined);return {ctrl:new AbortController(),promise:Promise.resolve('local')}};
 const fail=async()=>{throw Error()};
 assert.equal(await prepareDJ(item,false,local,fail).promise,'local');
 assert.equal(await prepareDJ(item,true,local,fail).promise,'local');
 const job=prepareDJ(item,true,local,fail);job.ctrl.abort();
 assert.equal(await job.promise,null);
 assert.equal(await prepareDJ(item,true,local,async()=>'remote').promise,'remote');
 assert.equal(count,2);
});

test('queda remota tenta o mesmo pedido local antes da segunda faixa',async()=>{
 const events=[];
 global.djEvents=events;
 mock['./lavalink.js']=`export const nodeConfig=()=>true,identifier=()=>true;
 export const loadRemote=async item=>({encoded:item.arg,track:{lava:true,name:item.arg,duration:60}});
 export const connectNode=async()=>({destroy(){},play:async r=>{global.djEvents.push('remote '+r.encoded);return {ended:Promise.resolve('failed')}}})`;
 mock['./radio.js']=`export const warmRadio=()=>{},unavailable=()=>'',playback=async arg=>({source:arg,track:{name:arg,duration:60}})`;
 try{
  const {call:dj}=await import('./voice.js?fallback');
  const client=new EventEmitter(),guild={id:'fallback',members:{me:{id:'bot',voice:{channelId:null}}}};
  const room={id:'r',type:2,permissionsFor:()=>({has:()=>true}),members:[{user:{bot:false}}]};
  const m={guildId:guild.id,guild,client,member:{id:'user',voice:{channelId:'r',channel:room}}};
  global.ready=Promise.resolve();global.idleGate=null;
  global.conn=Object.assign(new EventEmitter(),{state:{status:1},subscribe(){guild.members.me.voice.channelId='r'},destroy(){}});
  global.player=Object.assign(new EventEmitter(),{play(arg){events.push('local '+arg);if(arg==='segunda')room.members=[]},stop(){}});
  await dj(m,'play','primeira',async()=>{}, {},{batch:[{arg:'segunda',label:'segunda'}]});
  assert.deepEqual(events,['remote primeira','local primeira','local segunda']);
 }finally{delete mock['./lavalink.js'];delete mock['./radio.js'];delete global.djEvents}
});

test('DJ recupera áudio parado mas respeita pause, reconexão, progresso e pular',async t=>{
 const {waitForAudio}=await import('./voice.js');
 t.mock.timers.enable({apis:['setInterval','Date'],now:1000});
 const resource={playbackDuration:0};
 let stops=0,finish;
 const s={paused:true,player:{stop(){stops++;finish()}}};
 const wait=(_,status,signal)=>new Promise((resolve,reject)=>{
  finish=resolve;signal.addEventListener('abort',()=>reject(Error('abort')),{once:true});
 });
 const ctrl=new AbortController();
 const first=waitForAudio(s,resource,ctrl.signal,wait,()=>Date.now());
 t.mock.timers.tick(15000);
 s.paused=false;s.recovering=true;t.mock.timers.tick(15000);
 s.recovering=false;t.mock.timers.tick(6000);
 resource.playbackDuration=6000;t.mock.timers.tick(1000);
 t.mock.timers.tick(7000);assert.equal(stops,0);
 t.mock.timers.tick(1000);await first;assert.equal(stops,1);
 const second=waitForAudio(s,resource,ctrl.signal,wait,()=>Date.now());
 ctrl.abort();await second;t.mock.timers.tick(12000);assert.equal(stops,1);
});

test('ouvir reproduz todos os trechos mesmo com microfone aberto',async()=>{
 const guild={id:'8811',members:{me:{voice:{channelId:'2'}}}};
 const room={id:'2',type:2,permissionsFor:()=>({has:()=>true}),members:[{user:{bot:false}}]};
 const m={guildId:guild.id,guild,client:new EventEmitter(),member:{id:'a',voice:{channelId:'2',channel:room}}};
 const speaking=new EventEmitter();
 global.conn=Object.assign(new EventEmitter(),{receiver:{speaking,subscribe(){throw Error('captura durante resposta')}},state:{status:1},joinConfig:{selfDeaf:false},rejoin(x){this.joinConfig=x},subscribe(){},destroy(){this.state.status=2}});
 const attached=[];
 global.player=Object.assign(new EventEmitter(),{play(){attached.push(speaking.listenerCount('start'));speaking.emit('start','a')},stop(){}});
 global.ready=Promise.resolve();global.idleGate=null;global.synthesized=[];
 const text='Primeiro uma explicação curta para o pessoal da call. Agora vou completar o raciocínio com outro exemplo. E aqui está a última parte da resposta.';
 let turns=0;
 global.voiceAnswer=async(receiver,id,signal,notify,valid,env,mode,session)=>{
  if(turns++)return;
  session.resume=true;return text;
 };
 const job=call(m,'ouvir','',async()=>{},{CF_ACCOUNT_ID:'x',CF_API_TOKEN:'x'},{continuous:true});
 await new Promise(setImmediate);await call(m,'sair');await job;
 assert.ok(attached.length>=2);assert.ok(attached.every(n=>n===0));
 assert.equal(global.synthesized.join(' '),text);assert.equal(turns,2);
});

test('texto de reserva fica restrito ao autor e ao cartão da sessão',async()=>{
 const guild={id:'7711',members:{me:{voice:{channelId:'2'}}}};
 const room={id:'2',type:2,permissionsFor:()=>({has:()=>true}),members:[{user:{bot:false}}]};
 const m={guildId:guild.id,guild,client:new EventEmitter(),member:{id:'a',voice:{channelId:'2',channel:room}}};
 const other={...m,member:{...m.member,id:'b'}};
 global.conn=Object.assign(new EventEmitter(),{state:{status:1},joinConfig:{selfDeaf:false},rejoin(x){this.joinConfig=x},subscribe(){},destroy(){this.state.status=2}});
 global.player=Object.assign(new EventEmitter(),{stop(){}});
 global.ready=Promise.resolve();global.idleGate=null;
 global.voiceAnswer=async(receiver,id,signal,notify,valid,env,mode,session)=>{
  session.users.get(id).fallback='resposta pessoal';
  session.join(other.member,{});
  return new Promise(resolve=>signal.addEventListener('abort',()=>resolve()));
 };
 const env={CF_ACCOUNT_ID:'x',CF_API_TOKEN:'x'},notify=async()=>{};
 const job=call(m,'ouvir','',notify,env,{continuous:true,notice:'ok'});
 await new Promise(setImmediate);
 const read=(who,card)=>call(who,'ouvir','',notify,env,{joinOnly:card,readAnswer:true});
 assert.equal(await read(m,'ok'),'resposta pessoal');
 assert.notEqual(await read(other,'ok'),'resposta pessoal');
 assert.notEqual(await read(m,'antigo'),'resposta pessoal');
 await call(m,'sair');await job;
});

test('fala recupera erro temporário sem tocar o trecho duas vezes',async()=>{
 const client=new EventEmitter(),guild={id:'retry',members:{me:{voice:{channelId:'2'}}}};
 const room={id:'2',type:2,permissionsFor:()=>({has:()=>true}),members:[{user:{bot:false}}]};
 const m={guildId:guild.id,guild,client,member:{voice:{channelId:'2',channel:room}}};
 global.ready=Promise.resolve();
 global.conn=Object.assign(new EventEmitter(),{state:{status:1},subscribe(){},destroy(){this.state.status=2}});
 const played=[];
 global.player=Object.assign(new EventEmitter(),{play(data){played.push(data)},stop(){}});
 global.synthesized=[];global.failOnce=true;
 const done=call(m,'fala','Oi!');
 await new Promise(setImmediate);
 assert.deepEqual(global.synthesized,['Oi!','Oi!']);
 assert.deepEqual(played,[99]);
 await call(m,'sair');await done;
});
