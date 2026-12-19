const pending=new Map(),running=new Map();
const can=(ch,who)=>ch.permissionsFor(who)?.has(['ViewChannel','ReadMessageHistory','ManageMessages']);
export function cleanup(m,arg){
 const ch=m.channel;
 if(!can(ch,m.member)||!can(ch,m.guild.members.me))return 'Você e o Sherex precisam de Gerenciar mensagens e Ler histórico neste canal.';
 const value=arg.trim().toLowerCase();
 if(value==='cancelar'){
  const job=running.get(ch.id);
  if(job)job.cancel=true;
  return job?'Vou parar ao concluir o lote atual.':'Não há limpeza em andamento.';
 }
 if(running.has(ch.id))return 'Limpeza em andamento. Use .limpar cancelar para interromper.';
 if(value&&!/^(?:tudo|[1-9]\d{0,14})$/.test(value))return 'Use .limpar 50, .limpar tudo ou .limpar cancelar.';
 const count=Number(value)||Infinity;
 const key='purge:'+m.id;
 pending.set(key,{channel:ch.id,author:m.author.id,before:m.id,count});
 setTimeout(()=>pending.delete(key),60000).unref();
 return {content:'⚠️ Apagar '+(count===Infinity?'todo o histórico disponível':'até '+count+' mensagens anteriores')+' neste canal? As fixadas e mensagens novas ficam. É irreversível. Confirme em 60 s. Para interromper depois, use .limpar cancelar.',components:[{type:1,components:[{type:2,style:4,custom_id:key,label:'Confirmar exclusão'},{type:2,style:2,custom_id:key+':no',label:'Cancelar'}]}]};
}
export async function purgeClick(i){
 const key=i.customId.replace(/:no$/,''),job=pending.get(key),ch=i.channel;
 const ok=()=>can(ch,i.member)&&can(ch,i.guild.members.me);
 if(!job||job.author!==i.user.id||job.channel!==ch.id||!ok()||running.has(ch.id))return i.reply({content:'Solicitação expirada, sem acesso ou canal ocupado.',flags:64});
 pending.delete(key);
 if(key!==i.customId)return i.update({content:'Limpeza cancelada.',components:[]});
 running.set(ch.id,job);
 let n=0,reason='Limpeza concluída',started=false;
 try{
  await i.update({content:'Limpando o histórico… Use .limpar cancelar para parar.',components:[]});started=true;
  while(!job.cancel&&n<job.count&&ok()){
   const page=[...(await ch.messages.fetch({before:job.before,limit:100,cache:false})).values()];
   if(!page.length||job.cancel||!ok())break;
   const next=page.at(-1).id;
   if(BigInt(next)>=BigInt(job.before))break;
   job.before=next;
   const batch=page.filter(x=>!x.pinned&&x.deletable&&x.id!==i.message.id).slice(0,job.count-n);
   const recent=batch.filter(x=>x.createdTimestamp>Date.now()-14*86400000+60000);
   if(recent.length>1)n+=(await ch.bulkDelete(recent,true)).size;
   for(const x of batch){
    if(recent.length>1&&recent.includes(x))continue;
    if(job.cancel||!ok())break;
    try{await ch.messages.delete(x.id);n++}catch(e){if(e.code!==10008)throw e}
   }
   if(page.length<100)break;
  }
  if(job.cancel||!ok())reason='Limpeza interrompida';
 }catch{reason='Limpeza interrompida pelo Discord'}
 finally{
  running.delete(ch.id);
  if(started)await i.message.edit({content:reason+' • '+n+' mensagens apagadas.',components:[]}).catch(()=>{});
 }
}
