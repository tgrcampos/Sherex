import {randomInt} from 'node:crypto';

const day=()=>new Date(Date.now()-10800000).toISOString().slice(0,10);
const gifts={flor:[5,4,'🌷'],chocolate:[10,8,'🍫'],estrela:[25,15,'🌟']};
export function duo(db,get,put,g,id,arg){
 const key=g+':'+id,u=get(key),other=g+':'+u.partner,v=get(other);
 if(u.hidden||!u.partner||v.hidden||v.partner!==id)return 'Primeiro forme uma dupla com .casar @pessoa.';
 const gift=arg.toLowerCase().replace(/^presente +/,'').trim();
 const score=u.duoScore||0;
 if(!Object.hasOwn(gifts,gift))return {embeds:[{title:'💚 Dupla do Sherex',color:0x5865f2,
 description:'<@'+id+'>   ×   <@'+u.partner+'>\n\n'+'▰'.repeat(Math.floor(score/10))+'▱'.repeat(10-Math.floor(score/10))+'  **'+score+'/100** de afinidade',
 fields:[{name:'Presentear • uma vez por dia por pessoa',value:'🌷 .dupla flor  ·  5 moedas  ·  +4\n🍫 .dupla chocolate  ·  10 moedas  ·  +8\n🌟 .dupla estrela  ·  25 moedas  ·  +15'}]}],allowedMentions:{parse:[]}};
 if(u.giftDay===day())return 'Você já enviou um presente hoje.';
 if(score>=100)return 'Afinidade máxima! 💚';
 const [cost,points,emoji]=gifts[gift];
 if(!(u.coins>=cost))return 'Faltam moedas. Use .diario para resgatar as suas.';
 u.coins-=cost;u.giftDay=day();u.duoScore=v.duoScore=Math.min(100,score+points);
 db.exec('BEGIN IMMEDIATE');
 try{put(key,u);put(other,v);db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
 return emoji+' <@'+id+'> presenteou <@'+u.partner+'>! Afinidade **'+u.duoScore+'/100** · saldo '+u.coins+' moedas.';
}

export function community(client,db,get,put,env){
 db.exec('CREATE TABLE IF NOT EXISTS activity(g TEXT,d TEXT,msg INTEGER DEFAULT 0,cmd INTEGER DEFAULT 0,ms INTEGER DEFAULT 0,blocked INTEGER DEFAULT 0,PRIMARY KEY(g,d)); CREATE TABLE IF NOT EXISTS draws(id TEXT PRIMARY KEY,g TEXT,c TEXT,prize TEXT,ends INTEGER,winner TEXT); CREATE TABLE IF NOT EXISTS tickets(id TEXT,u TEXT,PRIMARY KEY(id,u)); CREATE TABLE IF NOT EXISTS rooms(id TEXT PRIMARY KEY,g TEXT,u TEXT UNIQUE)');
 const sql=q=>db.prepare(q);
 const counts=sql('INSERT INTO activity VALUES(?,?,?,?,?,?) ON CONFLICT(g,d) DO UPDATE SET msg=msg+excluded.msg,cmd=cmd+excluded.cmd,ms=ms+excluded.ms,blocked=blocked+excluded.blocked');
 const count=(g,msg=0,cmd=0,ms=0,blocked=0)=>counts.run(g,day(),msg,cmd,ms,blocked);
 function report(g){
  const data=sql('SELECT * FROM activity WHERE g=? AND d>=?').all(g,dayOffset(6));
  return Array.from({length:7},(_,i)=>{
   const d=dayOffset(6-i),{msg=0,cmd=0,ms=0,blocked=0}=data.find(x=>x.d===d)||{};
   return {d,msg,cmd,min:Math.round(ms/60000),blocked};
  });
 }
 function dayOffset(n){return new Date(Date.parse(day())-n*86400000).toISOString().slice(0,10)}
 const pending=new Set(),bursts=new Map(),waves=new Map(),muted=new Map();
 function guard(m){
  const g=m.guildId,id=m.author.id,k=g+':'+id,t=Date.now();
  if(!get(g).guard||m.slash||m.author.bot||m.webhookId||m.member?.permissions?.has('ManageGuild')||/^\.privado\b/i.test(m.content))return false;
  const text=m.content.toLowerCase().trim().replace(/\s+/g,' ').slice(0,180);
  const list=(bursts.get(k)||[]).filter(x=>t-x.t<6000).slice(-9);
  list.push({t,text});bursts.set(k,list);
  const raidKey=g+':'+text;
  let raid=false;
  if(text.length>=14&&t-m.member?.joinedTimestamp<600000){
   const wave=waves.get(raidKey)||new Map();
   for(const [uid,time] of wave)if(t-time>12000)wave.delete(uid);
   wave.set(id,t);waves.set(raidKey,wave);raid=wave.size>=4;
  }
  if(!(muted.get(k)>t||raid||list.length>=9||text.length>=5&&list.filter(x=>x.text===text).length>=5))return false;
  count(g,0,0,0,1);
  if(!(muted.get(k)>t)){
   muted.set(k,t+60000);
   if(m.member?.moderatable)void m.member.timeout(60000,raid?'Sherex • repetição coordenada de recém-chegados':'Sherex • excesso de mensagens').catch(()=>{});
  }
  return true;
 }
 const card=(prize,ends,winner)=>({allowedMentions:{parse:[]},embeds:[{title:winner?'🎁 Resultado do sorteio':'🎁 Sorteio do Sherex',color:winner?0x57f287:0x5865f2,
 description:'**'+prize+'**\n\n'+(winner?(winner==='-'?'Sem participantes.':'Ganhou <@'+winner+'>!'):'Termina <t:'+Math.floor(ends/1000)+':R>. Uma inscrição por pessoa.')}],
 components:winner?[]:[{type:1,components:[{type:2,style:3,label:'Participar',custom_id:'sxdraw:join'},{type:2,style:2,label:'Sair',custom_id:'sxdraw:leave'}]}]});
 async function click(i){
  const id=i.message.id,r=sql('SELECT * FROM draws WHERE id=?').get(id);
  let content='Sorteio encerrado ou indisponível.';
  if(r&&r.g===i.guildId&&r.c===i.channelId&&r.ends>Date.now()&&!i.user.bot){
   if(i.customId==='sxdraw:join')content=sql('INSERT OR IGNORE INTO tickets VALUES(?,?)').run(id,i.user.id).changes?'Você entrou no sorteio!':'Você já está participando.';
   else content=sql('DELETE FROM tickets WHERE id=? AND u=?').run(id,i.user.id).changes?'Inscrição removida.':'Você não está participando.';
  }
  await i.reply({content,flags:64});
 }
 async function finish(r){
  if(pending.has(r.id))return;
  pending.add(r.id);
  try{
   if(!r.winner){
    const pool=sql('SELECT u FROM tickets WHERE id=?').all(r.id);
    r.winner=pool.length?pool[randomInt(pool.length)].u:'-';
    sql('UPDATE draws SET winner=? WHERE id=?').run(r.winner,r.id);
   }
   const ch=client.guilds.cache.get(r.g)?.channels.cache.get(r.c);
   if(!ch&&Date.now()-r.ends<86400000)return;
   if(ch)await ch.messages.edit(r.id,card(r.prize,r.ends,r.winner));
  }catch(e){if(![10008,10003].includes(e.code)&&Date.now()-r.ends<86400000)return}
  finally{pending.delete(r.id)}
  sql('DELETE FROM tickets WHERE id=?').run(r.id);sql('DELETE FROM draws WHERE id=?').run(r.id);
 }
 function sweep(){
  if(!client.isReady?.())return;
  for(const r of sql('SELECT * FROM draws WHERE ends<=?').all(Date.now()))void finish(r);
 }
 setInterval(sweep,5000).unref();
 async function clean(guild,id){
  if(!id||pending.has(id)||!sql('SELECT id FROM rooms WHERE id=? AND g=?').get(id,guild.id))return;
  const ch=guild.channels.cache.get(id);
  if(ch?.members.size||!guild.available)return;
  pending.add(id);
  try{
   if(ch)await ch.delete('Sherex • sala temporária vazia');
   sql('DELETE FROM rooms WHERE id=?').run(id);
  }finally{pending.delete(id)}
 }
 async function move(a,b){
  const guild=b.guild,g=guild.id,member=b.member;
  if(a.channelId===b.channelId||env.GUILD_ID&&env.GUILD_ID!==g)return;
  if(a.channelId)setTimeout(()=>clean(guild,a.channelId).catch(()=>{}),5000).unref();
  if(!b.channelId||!member||member.user.bot||get(g).lobby!==b.channelId||get(g).voice)return;
  const k=g+':'+b.id;
  if(pending.has(k))return;
  pending.add(k);
  try{
   const prev=sql('SELECT id FROM rooms WHERE u=?').get(k);
   let room=prev&&guild.channels.cache.get(prev.id);
   if(!room){
    if(sql('SELECT count(*) n FROM rooms WHERE g=?').get(g).n>=15)return;
    const lobby=b.channel;
    room=await guild.channels.create({type:2,name:'🎧・'+member.displayName.slice(0,60),parent:lobby.parentId,
     permissionOverwrites:lobby.permissionOverwrites.cache.map(o=>({id:o.id,type:o.type,allow:o.allow.bitfield,deny:o.deny.bitfield})),reason:'Sherex • autocall'});
    sql('INSERT OR REPLACE INTO rooms VALUES(?,?,?)').run(room.id,g,k);
   }
   if(member.voice.channelId===b.channelId&&get(g).lobby===b.channelId)await member.voice.setChannel(room);
  }finally{pending.delete(k)}
 }
 setInterval(()=>{
  const now=Date.now();
  for(const [k,l] of bursts)if(now-l.at(-1).t>6000)bursts.delete(k);
  for(const [k,v] of waves)if([...v.values()].every(t=>now-t>12000))waves.delete(k);
  for(const [k,t] of muted)if(t<=now)muted.delete(k);
  sql('DELETE FROM activity WHERE d<?').run(dayOffset(29));
  if(client.isReady?.())for(const r of sql('SELECT * FROM rooms').all()){
   const guild=client.guilds.cache.get(r.g);
   if(guild&&!pending.has(r.u))void clean(guild,r.id).catch(()=>{});
  }
 },60000).unref();
 async function command(m,cmd,arg){
  const g=m.guildId,f=get(g),u=m.author.id;
  if(cmd==='dupla')return f.fun?'Jogos pausados.':duo(db,get,put,g,u,arg);
  if(cmd==='sorteio'){
   if(!m.member?.permissions?.has('ManageGuild'))return 'Só a gestão do servidor pode criar sorteios.';
   const match=arg.trim().match(/^([1-9]\d{0,3})(m|h|d)\s+(.{1,140})$/i);
   if(!match||m.channel.isThread?.())return 'Use .sorteio 30m Nitro em um canal de texto. Máximo de 7 dias.';
   const duration=+match[1]*({m:60000,h:3600000,d:86400000})[match[2].toLowerCase()];
   if(duration>604800000||sql('SELECT count(*) n FROM draws WHERE g=?').get(g).n>=10)return 'Limite de 7 dias e 10 sorteios por servidor.';
   const prize=match[3].replace(/[@<>*~_\x60|]/g,'').trim(),ends=Date.now()+duration;
   if(!prize)return 'Informe o prêmio.';
   const msg=await m.reply(card(prize,ends));
   sql('INSERT INTO draws VALUES(?,?,?,?,?,NULL)').run(msg.id,g,m.channelId,prize,ends);
   return true;
  }
  if(!m.member?.permissions?.has('ManageGuild'))return 'Requer Gerenciar servidor.';
  if(cmd==='protecao'){
   if(arg==='on'||arg==='off'){f.guard=arg==='on';put(g,f)}
   return '🛡️ Proteção '+(f.guard?'ativa':'desligada')+'. .protecao on ou off • spam e repetição coordenada de recém-chegados. Ignoro por 60 s e aplico timeout se tiver permissão para moderar.';
  }
  if(arg==='off'){delete f.lobby;put(g,f);return 'Criação automática desligada.'}
  if(arg==='on'){
   const room=m.member.voice?.channel;
   if(!room||room.type!==2||!room.permissionsFor(m.member)?.has("ManageChannels")||!room.permissionsFor(m.guild.members.me)?.has(['ManageChannels','MoveMembers','Connect','ViewChannel']))return 'Entre em uma call que você gerencia. Preciso ver, conectar, mover membros e gerenciar canais.';
   if(sql('SELECT id FROM rooms WHERE id=?').get(room.id))return 'Escolha uma call permanente.';
   f.lobby=room.id;put(g,f);
  }
  return (f.lobby?'Entrada automática em <#'+f.lobby+'>. ':'')+'Use .autocall on dentro da call de entrada, ou .autocall off. As salas copiam as permissões da entrada e somem quando vazias.';
 }
 return {count,report,guard,command,click,move,sweep};
}

