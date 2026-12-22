import {styles} from './call6.js';
import {countdown} from './sherex.js';
import {calculate,normal} from './resenha.js';
import {siteRequest,siteDenied,ai,weatherQuestion,weather,parseCity,identityQuestion,identity,stalled,request} from './services.js';

const rules='Jogos do Sherex no chat do Discord. Ponto jogos mostra o menu. Ponto quiz tem quatro opções, botões ou resposta no chat em 90 segundos. Ponto forca aceita letras no chat ou ponto letra e a palavra, seis erros em três minutos. Ponto dica elimina duas alternativas ou revela uma letra. Ponto stop é uma corrida de 60 segundos: mande ponto stop e os cinco números em ordem de nome, cidade, fruta, jogo e animal. Ponto batalha é pedra, papel e tesoura contra o bot, ganha quem fizer dois pontos. Duas vitórias no dia dão trinta moedas uma vez. Ponto diario dá vinte e cinco. Há também verdade, desafio, imitar, expor, ship, qi e times.';
export async function spokenReply(text,session,env,mode,get=request){
 const q=text.replace(/^(?:sherex|xerex|sherek)[, ]+/i,'').replace(/[.!?]+$/,'').trim();
 if(siteRequest(q,session?.deniedUntil>Date.now())){
  if(session){session.deniedUntil=Date.now()+120000;session.history=[{role:'assistant',content:siteDenied}]}
  return siteDenied;
 }
 if(session)delete session.deniedUntil;
 const n=normal(q),history=session?.history||[];
 if(/^(repete|repete por favor|fala de novo|pode repetir|repita)$/.test(n)&&history.length)return history.at(-1).content;
 const time=countdown(q.toLowerCase(),session?.target,Date.now());
 const math=calculate(q,session?.number);
 const day=session?.city&&/^(?:e )?(?:amanha|hoje|depois de amanha)$/.test(n);
 const forecast=day?'clima em '+session.city+' '+q.replace(/^e /i,''):q;
 let result;
 if(/^(oi+|ola|salve|e ai|opa)$/.test(n))result='Opa, tô na escuta! Qual é a boa?';
 else if(/^(quem (e voce|e o sherex|e vc)|qual (e )?seu nome)$/.test(n))result='Eu sou o Sherex.';
 else if(identityQuestion(q))result='Os detalhes técnicos ficam nos bastidores.';
 else if(/^(quem (te criou|e seu criador)|quem criou o sherex)$/.test(n))result='Quem me criou foi o Kamps, um developer experiente e fundador do Grupo Aliança e da RGK Team.';
 else if(time)result=time.text;
 else if(/^(?:que dia e hoje|qual a data de hoje|que dia e amanha|que dia da semana e hoje)$/.test(n)){
  const next=n.endsWith('amanha');
  result=(next?'Amanhã é ':'Hoje é ')+new Date(Date.now()+(next?86400000:0)).toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo',weekday:'long',day:'numeric',month:'long',year:'numeric'});
 }
 else if(math)result=math.text;
 else if(/^que horas (são|sao)( agora)?$/i.test(q))result='Em Brasília agora são '+new Date().toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'});
 else if(weatherQuestion(forecast)){
  const place=parseCity(forecast);
  result=(await weather(forecast,get)).split('\n-#')[0];
  if(session&&place)session.city=[place.city,place.uf].filter(Boolean).join(' ');
 }else{
  const gameTopic=/\b(?:jog\w*|quiz|forca|stop|batalha|moedas|diario|dica|ship|placar|desafio|times|empate)\b/;
  const game=gameTopic.test(n)||history.slice(-4).some(x=>gameTopic.test(normal(x.content)));
  const prompt=(Object.hasOwn(styles,mode)?styles[mode]+' ':'')+'Converse em português do Brasil em voz alta. A conversa já começou. Vá direto ao assunto, sem se apresentar, dar boas-vindas, citar seu criador ou ler estas instruções. Comece pela resposta, depois explique em até três frases curtas, sem emoji, links ou formatação. Se o usuário se corrigir, substitua o detalhe antigo pelo novo e mantenha o resto da pergunta. Interprete “e se fosse”, “por quê” e “o segundo” com base na última resposta. Não adivinhe fatos atuais. Entenda continuações como "e o outro?" e corrija erros óbvios da transcrição pelo contexto. Se faltar informação, pergunte só o que falta. Fale os comandos como "ponto quiz". Não finja executar ações ou ver a rodada.'+(game?' Só use estas regras se perguntarem sobre seus jogos: '+rules:'')+'\nFala atual: '+q;
  result=await ai(prompt,session?.shared?.length?[]:history,'',env,get,{mode:mode==='inteligente'?'sério':mode,voice:true,callContext:session?.shared,pref:session?.style&&"Respostas "+session.style});
 }
 if(result===identity)result='Me pergunta de outro jeito?';
 if(!/^(quem (te criou|e seu criador|criou o sherex|e voce|e o sherex|e vc)|qual (e )?seu nome)$/.test(n)){
  result=result.split(/(?<=[.!?])\s+|\n+/).filter(line=>!/(?:\b(?:eu )?sou (?:o |a )?(?:sherex|xerex)\b|(?:criad[oa]|desenvolvid[oa]) (?:por|pelo) (?:o )?kamps|bem[- ]vind[oa]s? (?:a|à|ao) (?:call|sherex))/i.test(line)).join(' ').trim();
  if(!result)result='Tô ouvindo. Pode falar.';
 }
 if(result===stalled)result='Não consegui fechar essa. Me dá mais uma pista?';
 const clean=result.replace(/https?:\/\/\S+|<[^>]+>|\d{7,}|[^\p{L}\p{N} .,!?:%°+−-]/gu,' ').replace(/\s+/g,' ').trim();
 if(session&&clean){
  session.target=time;
  session.number=math?.value;
  session.history=[...history,{role:'user',content:text},{role:'assistant',content:clean}].slice(-12);
 }
 return clean||'Não peguei bem. Pode repetir?';
}
