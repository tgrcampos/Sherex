const permissions={expulsar:'KickMembers',mute:'ModerateMembers',unmute:'ModerateMembers',desmutar:'ModerateMembers'};
export async function moderate(m,cmd,arg){
 if(!Object.hasOwn(permissions,cmd))return;
 const perm=permissions[cmd],guild=m.guild,me=guild.members.me;
 if(!m.member?.permissions.has(perm))return 'Você precisa da permissão de '+(cmd==='expulsar'?'expulsar membros.':'moderar membros.');
 const match=arg.trim().match(/^<@!?(\d{16,20})>(?:\s+(.+))?$/u);
 const usage=cmd==='expulsar'?'.expulsar @pessoa motivo':cmd==='mute'?'.mute @pessoa 10m motivo':'.unmute @pessoa';
 if(!match||/<@|@everyone|@here/.test(match[2]||''))return 'Use '+usage+'. Marque só uma pessoa.';
 const id=match[1];
 let reason=match[2]?.trim()||'',minutes=10;
 if(cmd==='expulsar'&&!reason)return 'Informe o motivo com '+usage+'.';
 if(cmd==='mute'&&/^[+-]?\d/.test(reason)){
  const d=reason.match(/^(\d{1,5})(m|h|d)?(?:\s+(.*))?$/i);
  minutes=d?Number(d[1])*({m:1,h:60,d:1440}[(d[2]||'m').toLowerCase()]):0;
  if(minutes<1||minutes>40320)return 'Use de 1m a 28d. Exemplo: .mute @pessoa 15m spam';
  reason=d[3]||'';
 }
 if(!me?.permissions.has(perm))return 'Falta a permissão de '+(cmd==='expulsar'?'expulsar membros':'moderar membros')+' no cargo do Sherex.';
 if([guild.ownerId,m.author.id,me.id].includes(id))return 'Essa conta está protegida.';
 const target=await guild.members.fetch(id).catch(()=>null);
 if(!target)return 'Não encontrei esse membro no servidor.';
 if(m.author.id!==guild.ownerId&&m.member.roles.highest.comparePositionTo(target.roles.highest)<=0)return 'O cargo da pessoa precisa estar abaixo do seu.';
 if(cmd==='expulsar'?!target.kickable:!target.moderatable)return 'Confira a hierarquia e as permissões do Sherex. Não posso moderar essa conta.';
 const audit=('Moderador '+m.author.id+' • '+(reason||'Sem motivo informado')).slice(0,400);
 try{
  if(cmd==='expulsar'){await target.kick(audit);return 'Membro expulso • '+target.user.username}
  if(cmd==='mute'){
   if(target.isCommunicationDisabled())return 'Essa pessoa já está em timeout.';
   await target.timeout(minutes*60000,audit);
   return 'Timeout de '+minutes+' min aplicado a '+target.user.username+'.';
  }
  if(!target.isCommunicationDisabled())return 'Essa pessoa não está em timeout.';
  await target.timeout(null,audit);return 'Timeout removido de '+target.user.username+'.';
 }catch{return 'O Discord recusou a ação. Confira os cargos e as permissões.'}
}
