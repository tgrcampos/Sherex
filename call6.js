import {falasRelevantes} from './contexto.js';
import {resumo} from './reuniao.js';
export const styles={
 reuniao:'Facilite a reunião. Separe as decisões do que está em aberto. Não invente consenso.',
 resenha:'Use humor brasileiro curto e espontâneo. Se houver gancho, brinque com um detalhe anterior, sem piada forçada.',
 inteligente:'Dê a resposta exata primeiro. Explique a razão com um exemplo curto. Se não souber, diga o que falta.',
 gamer:'Fale como alguém do time. Sugira uma jogada concreta. Não alegue ver a partida.',
 debate:'Apresente o ponto mais forte de cada lado, depois uma pergunta que faça o grupo pensar.',
 narrador:'Narre só os fatos relatados, com ritmo de transmissão esportiva e uma pausa dramática.',
 fofoca:'Crie uma cena claramente fictícia e absurda, sem acusar pessoas reais ou revelar dados pessoais.',
 silencioso:'Responda em uma frase discreta e direta.',
 podcast:'Conduza uma entrevista informal, retomando um detalhe da resposta anterior e fazendo só uma pergunta nova.'
};
export function modeArg(raw=''){
 const m=raw.trim().match(/^(\S+)(?:\s+(.+))?$/s),name=m?.[1].toLowerCase().replace('reunião','reuniao');
 return Object.hasOwn(styles,name)?{mode:name,question:m[2]||''}:{question:raw.trim()};
}
export function context(s,id){
 return s.history.filter(row=>s.users.get(row.id)?.allowed()&&(!row.sources||row.sources.every(uid=>s.users.get(uid)?.allowed()))).slice(s.mode==='reuniao'?-20:-6).map(row=>({
  autor:row.id===id?'atual':'voz '+row.slot,fala:row.q,resposta:row.a
 }));
}
export async function together(s,rows,reply){
 const revision=s.revision;
 const live=()=>s.revision===revision&&rows.every(x=>s.users.get(x.id)===x.profile&&x.profile.allowed());
 if(!live())return;
 const current=rows.map(x=>({autor:'voz '+x.profile.slot,fala:x.text}));
 const result=await reply(current,context(s,null));
 if(!live())return;
 const sources=rows.map(x=>x.id);
 const records=rows.map((x,i)=>({id:x.id,slot:x.profile.slot,q:x.text.slice(0,420),a:i===rows.length-1?(result||'').slice(0,420):'',sources}));
 s.history=[...s.history,...records].slice(-8);
 return result;
}
export function relevant(prior,text){
 const n=text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[?!.,:]/g,' ').trim().replace(/^(?:sherex|xerex|sherek)\s+/,'');
 const foco=falasRelevantes(prior,n);
 if(foco)return foco;
 const own=prior.filter(x=>x.autor==='atual');
 if(/^(?:repete|repita|fala de novo|pode repetir|repete pra mim)\b/.test(n))return own.length?own.slice(-1):prior.slice(-1);
 if(/^(?:e ai|o que (?:ele|ela|a galera)|resume|resuma|resumo|o que voces|e voces|o que foi dito)\b/.test(n))return prior.slice(-3);
 if(/^(?:pesquisa|pesquise|busca|busque|procura|procure|web|confirma|verifica|checa)\b/.test(n))return own.slice(-1);
 if(/^(?:e |mas |nao |na verdade|corrigindo|por que|porque|como assim|mais |menos |vezes |dividido |amanha|hoje|o segundo|a segunda|me explica melhor|explica melhor|continua|da um exemplo|simplifica|tem certeza|e se|quanto da o dobro|quanto e a metade|qual dos dois|qual das duas|me da um exemplo|nao entendi|sim$|nao$|de manha|de tarde|de noite|o que eu|qual foi a minha|qual era a minha)/.test(n)||/\b(?:ele|ela|isso|disso|desse|dele|dela|dessa|anterior|outro|outra|mesmo|tambem|aquela|aquele)\b/.test(n))
  return own.length?own.slice(-3):prior.slice(-1);
 if(/^(?:quem|quanto|quantos|qual|quais|quando|onde|como|o que|clima|previsao|me fala sobre|muda de assunto)\b/.test(n))return [];
 return own.slice(-2);
}
export async function turn(s,id,text,reply,tipo){
 const p=s.users.get(id);
 if(!p?.allowed())return;
 const prior=context(s,id),revision=s.revision;
 const summary=/^(?:resuma|resume|resumo)(?: a| da)? (?:call|conversa)[.!?]*$/i.test(text);
 if(summary&&!prior.length)return 'Ainda não tenho papo suficiente pra resumir.';
 const q=summary?'Resuma em até três frases sem atribuir nomes. '+resumo(tipo):text;
 p.shared=summary||s.mode==='reuniao'?prior:relevant(prior,text);
 if(!summary&&!p.shared.some(row=>row.autor==='atual'))delete p.city;
 if(!p.shared.length&&!summary&&!/^(?:(?:o |a )?(?:dobro|metade|triplo|quadrado|terca parte)|a?manha|tarde|noite|hoje|amanhã|\d|[+*/-])/i.test(text)){delete p.number;delete p.target}
 let result;
 try{result=await reply(q,p)}finally{delete p.shared}
 if(!result||s.users.get(id)!==p||!p.allowed()||s.revision!==revision)return;
 if(!summary)s.history=[...s.history,{id,slot:p.slot,q:text.slice(0,420),a:result.slice(0,420)}].slice(s.mode==='reuniao'?-20:-8);
 return result;
}
// Preserve the first packets during a sustained interruption. Ignore short clicks.
export function barge(receiver,s,valid,cut){
 if(!receiver?.speaking||s.mode==='silencioso'||s.mode==='reuniao')return ()=>{};
 let candidate;
 const drop=()=>{
  if(!candidate)return;
  clearTimeout(candidate.timer);
  candidate.input.destroy();candidate=null;
 };
 const end=id=>{if(candidate?.id===id)drop()};
 const start=id=>{
  const profile=s.users.get(id);
  if(candidate||s.next||s.cut||!valid()||!profile?.allowed()||Date.now()>=s.until)return;
  let input;
  try{input=receiver.subscribe(id)}catch{return}
  const timer=setTimeout(()=>{
   if(!candidate||candidate.input!==input)return;
   if(!valid()||s.cut||input.destroyed||s.users.get(id)!==profile||!profile.allowed()||Date.now()>=s.until)return drop();
   candidate=null;
   const turn=s.next={id,input,profile};
   turn.expire=setTimeout(()=>{if(s.next===turn){s.next=null;input.destroy()}},5000);
   turn.expire.unref?.();
   cut();
  },360);
  candidate={id,input,timer};
  input.once('error',()=>end(id));
 };
 receiver.speaking.on('start',start);
 receiver.speaking.on('end',end);
 return ()=>{drop();receiver.speaking.off('start',start);receiver.speaking.off('end',end)};
}
