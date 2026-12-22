export const styles={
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
 const m=raw.trim().match(/^(\S+)(?:\s+(.+))?$/s),name=m?.[1].toLowerCase();
 return Object.hasOwn(styles,name)?{mode:name,question:m[2]||''}:{question:raw.trim()};
}
export function context(s,id){
 return s.history.filter(row=>s.users.get(row.id)?.allowed()).slice(-6).map(row=>({
  autor:row.id===id?'atual':'voz '+row.slot,fala:row.q,resposta:row.a
 }));
}
export async function turn(s,id,text,reply){
 const p=s.users.get(id);
 if(!p?.allowed())return;
 const prior=context(s,id),revision=s.revision;
 const summary=/^(?:resuma|resume|resumo)(?: a| da)? (?:call|conversa)[.!?]*$/i.test(text);
 if(summary&&!prior.length)return 'Ainda não tenho papo suficiente pra resumir.';
 const q=summary?'Resuma em até três frases o que o grupo perguntou e as decisões tomadas nesta sessão, sem atribuir nomes.':text;
 p.shared=prior;
 let result;
 try{result=await reply(q,p)}finally{delete p.shared}
 if(!result||s.users.get(id)!==p||!p.allowed()||s.revision!==revision)return;
 if(!summary)s.history=[...s.history,{id,slot:p.slot,q:text.slice(0,420),a:result.slice(0,420)}].slice(-8);
 return result;
}
// Preserve the first packets during a sustained interruption. Ignore short clicks.
export function barge(receiver,s,valid,cut){
 if(!receiver?.speaking||s.mode==='silencioso')return ()=>{};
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
