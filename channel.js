import {localClock} from './sherex.js';
import {autoQuestion,weatherQuestion,addressed,stalled} from './services.js';
import {shareable,calculate,normal} from './resenha.js';
import {messages} from './parts.js';

const ttl=180000;
export function channelTalk({bot,social,clock=Date.now,wait=1500}){
 const channels=new Map();
 const key=m=>m.guildId+':'+m.channelId;
 const live=m=>channels.get(key(m))?.until>clock();
 const allowed=x=>!x.cancelled&&!social.privateProfile(x.m)&&!social.disabled(x.m.guildId)&&
   (x.direct||social.participant(x.m)||bot.active(x.m.guildId,x.m.author.id,x.m.channelId));
 function cancel(m){
  for(const s of channels.values())if(s.guild===m.guildId){
   for(const x of s.queue)if(x.m.author.id===m.author.id)x.cancelled=true;
   for(const x of s.processing)if(x.m.author.id===m.author.id||s.owners?.has(m.author.id))x.cancelled=true;
   s.speakers.delete(m.author.id);
   s.until=Math.max(0,...s.speakers.values());
  }
 }
 function schedule(s){
  if(s.running||!s.queue.length)return;
  clearTimeout(s.timer);
  const now=clock();
  // Aguarde uma pausa, sem deixar um canal movimentado adiar a resposta para sempre.
  const due=Math.min(s.queue.at(-1).at+wait,s.queue[0].at+5000);
  s.timer=setTimeout(()=>flush(s),Math.max(0,due-now));
 }
 async function flush(s){
  s.timer=null;
  if(s.running)return;
  const items=s.queue.splice(0,12).filter(allowed);
  if(!items.length){schedule(s);return}
  s.running=true;s.processing=items;s.owners=new Set();
  try{
   const latest=items.at(-1),{m,input}=latest;
   // Mesmo mapa de autores para o histórico e o lote. IDs do Discord ficam no bot.
   const labels=new Map();
   const group=social.groupFor(m,false,items.map(x=>x.m.id),labels,s.owners);
   const batch=items.map(({input:x})=>{
    if(!labels.has(x.user))labels.set(x.user,'pessoa '+(labels.size+1));
    return {autor:x.user===input.user?'atual':labels.get(x.user),fala:addressed(x.text,x.id)??x.text};
   });
   const joint=batch.length>1, many=batch.some(x=>x.autor!=='atual');
   const coletivo=many||group.some(x=>!['Sherex','atual'].includes(x.autor));
   const chamado=items.some(x=>x.chamado);
   const pedido=items.some(x=>x.pergunta);
   const complemento=batch.some(x=>/^(?:e |mas |nao |corrigindo|na verdade|continua|outra|mais uma|explica|compara|resume|analisa|manda|de manha|de tarde|de noite|a segunda|o segundo|me da |entao )/.test(normal(x.fala)));
   const pendente=group.at(-1)?.autor==='Sherex'&&/\?\s*$/.test(group.at(-1).fala);
   if(coletivo&&!chamado&&!pedido&&!complemento&&!pendente)return;
   const base=coletivo?{mode:input.person?.serverMode}:input.person;
   const args={...input,replyToBot:true,person:{...base,group,coletivo,espontaneo:coletivo&&!chamado}};
   if(joint){
    args.batch=batch;
    args.multi=many;
    args.text='Falas novas em ordem, para uma resposta em conjunto: '+JSON.stringify(batch);
   }
   const text=await bot.handle(args);
   if(!text||(args.person.espontaneo&&text===stalled)||/^\s*PULAR[.!]?\s*$/i.test(text)||items.some(x=>!allowed(x)))return;
   // Only the speaker who said goodbye leaves the conversation.
   for(const [i,x] of items.entries()){
    if(/^(?:xau|tchau|flw|falou|fui)\b/i.test(batch[i].fala))s.speakers.delete(x.input.user);
    else s.speakers.set(x.input.user,clock()+ttl);
   }
   s.until=Math.max(0,...s.speakers.values());
   if(joint||coletivo){
    for(const content of messages(text)){
     if(items.some(x=>!allowed(x)))return;
     await m.channel.send({content,allowedMentions:{parse:[]}});
    }
   }else await latest.deliver(text);
   if(items.every(allowed))social.recordReply(m,false,text,s.owners,items.map(x=>x.m));
  }catch{console.warn('Resposta de canal indisponível')}
  finally{
   s.running=false;s.processing=[];s.owners=null;schedule(s);
  }
 }
 function enqueue(m,input,deliver){
  const raw=input.text.trim(),spoken=addressed(raw,input.id);
  const direct=spoken!==undefined||input.replyToBot||autoQuestion(raw);
  const q=spoken??raw;
  if(input.restricted||input.disabled||input.privateProfile||!raw||input.attachment||input.otherReply||!shareable(q))return false;
  if(/^(?:fim|papo|conversar|parar conversa|encerrar papo|esquecer|esquece|me chama de|meu nome|limpar conversa|meu apelido|qual (?:é )?meu nome|web|buscar|pesquis\w*|wiki)\b/i.test(q))return false;
  if(localClock(q,clock(),'brasilia')||weatherQuestion(q)||calculate(q)||/^(?:quem (?:te criou|criou (?:o )?sherex|[eé] (?:o )?sherex)|que horas s[aã]o)[!?. ]*$/i.test(q))return false;
  const k=key(m);
  let s=channels.get(k);
  const current=bot.active(input.guild,input.user,input.channel)||s?.speakers.get(input.user)>clock();
  if(!direct&&!current&&(!live(m)||!social.participant(m)))return false;
  if(!direct&&/^(?:massa|top|legal|show|ok|kk+|rsrs+|blz|boa|entendi|daora|brabo|vlw|valeu|tmj|fechou|beleza|concordo)[.! ]*$/i.test(raw))return true;
  if(!s){
   s={guild:input.guild,until:0,queue:[],processing:[],speakers:new Map()};channels.set(k,s);
  }
  if(s.queue.length>=48)return true;
  if(direct)s.until=clock()+ttl;
  if(direct||current)s.speakers.set(input.user,clock()+ttl);
  const last=s.queue.at(-1);
  if(last&&last.input.user===input.user&&last.input.text===input.text)return true;
  s.queue.push({m,input,deliver,direct:direct||current,chamado:spoken!==undefined||input.replyToBot,pergunta:autoQuestion(raw),at:clock()});
  schedule(s);
  return true;
 }
 setInterval(()=>{
  for(const [k,s] of channels){
   for(const [id,t] of s.speakers)if(t<=clock())s.speakers.delete(id);
   if(!s.running&&!s.queue.length&&s.until<=clock())channels.delete(k);
  }
 },60000).unref();
 return {enqueue,cancel,live};
}
