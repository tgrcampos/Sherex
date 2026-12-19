// Only the founder sees these links. Never create an invite or enumerate private invitations.
export function entry(guild,get){
 if(!guild?.id||guild.available===false)return null;
 const saved=get('entry/'+guild.id);
 const code=saved.owner===guild.ownerId&&saved.until>Date.now()?saved.code:
  guild.features?.includes('DISCOVERABLE')?guild.vanityURLCode:null;
 return typeof code==='string'&&/^[a-z0-9_-]{2,64}$/i.test(code)?'https://discord.gg/'+code:null;
}

export async function shareInvite(m,arg,get,put){
 const guild=m.guild;
 if(!m.slash||m.author.id!==guild.ownerId)return 'Só o dono do servidor pode compartilhar um convite pelo comando privado /configurar.';
 const key='entry/'+guild.id;
 const value=arg.trim().replace(/^convite\s*/i,'');
 if(value.toLowerCase()==='off'){
  put(key,{revision:m.id});return 'Removi o convite compartilhado com o fundador. Para invalidar o próprio link, revogue no Discord.';
 }
 const code=value.match(/^(?:https:\/\/)?(?:discord\.gg\/|discord\.com\/invite\/)([a-z0-9_-]{2,64})\/?$/i)?.[1];
 if(!code)return 'Para compartilhar um convite existente com o fundador por até 7 dias, use /configurar com convite https://discord.gg/SEU-CODIGO. Para retirar, use convite off.';
 const prior=get(key).revision;
 const invite=await m.client.fetchInvite(code).catch(()=>null);
 if(!invite||invite.guild?.id!==guild.id||invite.code!==code||invite.targetType||invite.guildScheduledEvent)return 'Esse convite não é válido para este servidor.';
 if(get(key).revision!==prior||guild.ownerId!==m.author.id)return 'A configuração mudou. Tente novamente.';
 const until=Math.min(Date.now()+604800000,invite.expiresTimestamp??Infinity);
 if(until<=Date.now())return 'Esse convite expirou.';
 put(key,{code,owner:m.author.id,until,revision:m.id});
 return 'Convite compartilhado só com o fundador do Sherex até <t:'+Math.floor(until/1000)+':f>. Remova com /configurar usando convite off.';
}
