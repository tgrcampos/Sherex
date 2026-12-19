import {shareInvite} from './directory.js';
// Optional modules. No extra gateway intents or server-wide administrator permission.
export function tools(client,get,put,env){
 const bursts=new Map(),locks=new Set(),pending=new Map();
 const disabled=g=>env.GUILD_ID&&g!==env.GUILD_ID;
 const tick=setInterval(()=>{
  for(const [k,b] of bursts)if(b.until<Date.now())bursts.delete(k);
  for(const [k,t] of pending)if(t<Date.now())pending.delete(k);
 },30000);tick.unref();
 const audit=(g,event)=>{
  const f=get(g);
  f.log=[{time:Date.now(),event},...(f.log||[])].slice(0,25);put(g,f);
 };
 async function cleanup(guild,id){
  if(!id||disabled(guild.id))return;
  const key='sala/'+guild.id+'/'+id,record=get(key);
  if(!record.owner||record.after>Date.now())return;
  const channel=guild.channels.cache.get(id);
  if(channel&&channel.type===2&&channel.members.size===0&&channel.name==='sherex-'+record.owner){
   await channel.delete('Sala temporária vazia');
   put(key,{});put('dono/'+guild.id+'/'+record.owner,{});audit(guild.id,'Sala temporária encerrada');
  }
 }
 client.on('voiceStateUpdate',(before,after)=>{
  if(before.channelId&&before.channelId!==after.channelId)cleanup(before.guild,before.channelId).catch(()=>{});
 });
 client.once('clientReady',()=>{
  for(const guild of client.guilds.cache.values())for(const ch of guild.channels.cache.values())if(ch.type===2&&ch.name.startsWith('sherex-'))cleanup(guild,ch.id).catch(()=>{});
 });
 return async function manage(m,cmd,arg){
  const g=m.guildId,c=m.channelId,id=m.author.id,f=get(g),key=g+'/'+id;
  if(disabled(g))return true;
  if(get('ticket/'+g+'/'+c).user){
   if(cmd==='fechar'&&m.channel.isThread()&&(get('ticket/'+g+'/'+c).user===id||m.member.permissions.has('ManageThreads'))){
    await m.channel.setArchived(true);audit(g,'Atendimento arquivado');
   }
   return true;
  }
  if(cmd==='configurar'){
   if(/^convite(?:\s|$)/i.test(arg))return shareInvite(m,arg,get,put);
   if(!f.management||id!==m.guild.ownerId)return 'Configuração disponível ao dono do servidor após autorização no painel do fundador.';
   const [feature,action]=arg.toLowerCase().split(/\s+/);
   if(!['tickets','antispam','boasvindas','salas'].includes(feature)||!['on','off'].includes(action))return 'Use .configurar tickets on neste canal. Opções • tickets, antispam, boasvindas, salas. Use off para desligar.';
   if(action==='on'&&m.channel.type!==0)return 'Escolha um canal de texto comum.';
   f[feature]=action==='on'?c:null;put(g,f);audit(g,feature+' '+action);
   return feature+' '+action+' · <#'+c+'>';
  }
  if(!f.management)return;
  if(f.antispam===c&&m.guild.ownerId!==id){
   const b=bursts.get(key);
   if(!b||b.until<Date.now())bursts.set(key,{n:1,until:Date.now()+8000});
   else if(++b.n>6)return true;
  }
  if(!cmd&&f.boasvindas===c&&!get(g+':'+id).hidden&&!get(g+':'+id).msg){
   await m.channel.send({content:'Boas-vindas, <@'+id+'>! 💚 Manda .ajuda pra conhecer o Sherex.',allowedMentions:{parse:[]}}).catch(()=>{});
  }
  if(!['ticket','denunciar','sala'].includes(cmd))return;
  const room=cmd==='sala',where=room?f.salas:f.tickets;
  if(!where||where!==c)return where?'Use em <#'+where+'>. Não coloque detalhes no chat público.':'Recurso desligado neste servidor.';
  if(locks.has(key)||pending.get(key)>Date.now())return 'Aguarde um minuto entre pedidos.';
  locks.add(key);
  try{
   const me=m.guild.members.me;
   if(room){
    const record=get('dono/'+key);
    if(record.id&&m.guild.channels.cache.has(record.id))return 'Sua sala • <#'+record.id+'>';
    if(!me.permissions.has(['ManageChannels','ManageRoles','ViewChannel','Connect']))return 'Preciso de permissões para criar a sala e configurar acesso.';
    const invited=[...m.mentions.users.values()].filter(x=>!x.bot&&x.id!==id).slice(0,8);
    const channel=await m.guild.channels.create({name:'sherex-'+id,type:2,permissionOverwrites:[
     {id:g,deny:['ViewChannel','Connect']},
     {id:me.id,type:1,allow:['ViewChannel','Connect','ManageChannels']},
     ...[m.author,...invited].map(x=>({type:1,id:x.id,allow:['ViewChannel','Connect','Speak']}))
    ]});
    put('sala/'+g+'/'+channel.id,{owner:id,after:Date.now()+60000});put('dono/'+key,{id:channel.id});
    setTimeout(()=>cleanup(m.guild,channel.id).catch(()=>{}),65000).unref();
    audit(g,'Sala temporária aberta');
    return 'Entre em <#'+channel.id+'> em até um minuto. Administradores também têm acesso. A sala vazia será excluída.';
   }
   if(!m.channel.permissionsFor(me).has(['CreatePrivateThreads','SendMessagesInThreads','ManageThreads']))return 'O bot precisa criar e gerenciar tópicos privados e falar neles.';
   const active=get('suporte/'+key);
   const old=m.guild.channels.cache.get(active.id);
   if(old&&!old.archived)return 'Seu tópico • <#'+old.id+'>';
   const thread=await m.channel.threads.create({name:'atendimento-'+m.id.slice(-6),type:12,invitable:false,autoArchiveDuration:60});
   put('ticket/'+g+'/'+thread.id,{user:id});put('suporte/'+key,{id:thread.id});
   await thread.members.add(id);
   await thread.send('Conte aqui o que aconteceu, sem senhas ou dados sensíveis. A equipe com permissão de gerenciar tópicos pode ler. Use .fechar para arquivar.');
   audit(g,'Atendimento aberto');return 'Atendimento em <#'+thread.id+'>. Escreva apenas lá.';
  }catch{return 'Não consegui concluir. Confira minhas permissões no canal.'}
  finally{locks.delete(key);pending.set(key,Date.now()+60000)}
 };
}
