import {setTimeout as sleep} from 'node:timers/promises';

export const thanks = [
 '💚 Obrigado por me adicionar ao seu servidor!',
 'Eu sou o Sherex! Bora de resenha? 😎',
 '',
 'Manda `.ajuda` ou `/ajuda` pra ver meus comandos.',
 '🌐 Conheça o site do Sherex e ouça a prévia da minha voz:',
 'https://sherex-rgk.apps.bot-hosting.cloud/'
].join('\n');

export function welcomeHandler(botAdd, pause=sleep, now=Date.now){
 const recent=new Map();
 return async guild=>{
  const joined=guild.joinedTimestamp;
  const time=now();
  if(!Number.isFinite(joined)||time-joined>120000||joined>time+10000||!guild.available)return;
  for(const [key,stamp] of recent)if(time-stamp>180000)recent.delete(key);
  const key=guild.id+':'+joined;
  if(recent.has(key))return;
  recent.set(key,time);
  const me=guild.members.me??await guild.members.fetchMe();
  if(!me.permissions.has('ViewAuditLog'))return 'sem permissão de auditoria';
  for(const delay of [800,1500,3000]){
   if(delay)await pause(delay);
   if(!guild.available||guild.joinedTimestamp!==joined||guild.client.guilds.cache.get(guild.id)!==guild)return;
   const {entries}=await guild.fetchAuditLogs({type:botAdd,limit:10});
   const event=entries.find(e=>e.targetId===me.id&&e.createdTimestamp>=joined-1000&&e.createdTimestamp<=joined+15000);
   if(!event)continue;
   if(!event.executorId||event.executorId===me.id)return;
   const user=event.executor??await guild.client.users.fetch(event.executorId);
   if(!user||user.bot||user.id!==event.executorId)return;
   await user.send({content:thanks,allowedMentions:{parse:[]},nonce:event.id,enforceNonce:true});
   return 'agradecimento enviado';
  }
  return 'convite sem autoria confirmada';
 };
}
