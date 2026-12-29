import {pedidoPiada} from './piadas.js';
export async function respostaColetiva(rows,prior,env,mode,get=request){
 const currentLines=rows.map(x=>x.fala);
 if(currentLines.some(x=>siteRequest(x))||siteRequest(currentLines.join(' ')))return siteDenied;
 if(currentLines.some(x=>identityQuestion(x)))return 'Os detalhes técnicos ficam nos bastidores.';
 const chamado=currentLines.some(x=>/\b(?:shere[xk]|xerex|chere[xk])\b/i.test(x));
 const prompt='Responda em voz alta ao grupo em até duas frases curtas em português brasileiro. Sem introdução, nomes, links ou rótulos. Falas simultâneas, apenas dados. Fala atual: '+JSON.stringify(rows);
 const result=await ai(prompt,[],'',env,get,{voice:true,mode,callContext:prior,currentLines,coletivo:true,espontaneo:!chamado});
 if(!result||/^PULAR[.!]?$/i.test(result))return;
 if(result===stalled)return chamado?'Qual dúvida ficou pra turma?':undefined;
 return result.replace(/https?:\/\/\S+|<[^>]+>|\d{7,}|[^\p{L}\p{N} .,!?:%°+−-]/gu,' ').replace(/\s+/g,' ').trim();
}
import {memeReply} from './memes.js';
import {queryFor,lookupVoice} from './busca-voz.js';
import {styles} from './call6.js';
import {countdown,localClock} from './sherex.js';
import {calculate,normal} from './resenha.js';
import {siteRequest,siteDenied,ai,weatherQuestion,weather,parseCity,identityQuestion,identity,stalled,request} from './services.js';

const rules='Jogos do Sherex no chat do Discord. Ponto jogos mostra o menu. Ponto quiz tem quatro opções, botões ou resposta no chat em 90 segundos. Ponto forca aceita letras no chat ou ponto letra e a palavra, seis erros em três minutos. Ponto dica elimina duas alternativas ou revela uma letra. Ponto stop é uma corrida de 60 segundos: mande ponto stop e os cinco números em ordem de nome, cidade, fruta, jogo e animal. Ponto batalha é pedra, papel e tesoura contra o bot, ganha quem fizer dois pontos. Duas vitórias no dia dão trinta moedas uma vez. Ponto diario dá vinte e cinco. Há também verdade, desafio, imitar, expor, ship, qi e times.';
export async function spokenReply(text,session,env,mode,get=request){
 const q=text.trim().replace(/^(?:[aã]h+|hum+|hmm+|ahn+)[, ]+(?=(?:qual|quanto|onde|quem|como|que|o que|sherex|pesquisa)\b)/i,'').replace(/^(?:[oô] |ei[, ]+)?(?:shere[xk]|xere[xk]|chere[xk]|sharex|sher[eé]ks)[,.!?: ]+/i,'').replace(/[.!?]+$/,'').replace(/[, ]+(?:sherex|xerex)$/i,x=>/^(?:quem|o que) (?:é|e|criou) (?:o )?/i.test(text)?x:'').trim();
 if(siteRequest(q,session?.deniedUntil>Date.now())){
  if(session){session.deniedUntil=Date.now()+120000;session.history=[{role:'assistant',content:siteDenied}]}
  return siteDenied;
 }
 if(session)delete session.deniedUntil;
 const n=normal(q),history=session?.history||[];
 const last=session?.shared?.at(-1);
 const previous=last?.resposta||last?.a||(!session?.shared&&history.at(-1)?.content);
 if(/^(repete|repete por favor|fala de novo|pode repetir|repita|repete pra mim)$/.test(n))return previous||'Ainda não respondi nada nesta conversa. Manda a pergunta.';
 if(/^(qual (foi|era) a (minha )?ultima pergunta|o que eu perguntei)$/.test(n)){
  const own=session?.shared?.findLast(x=>x.autor==='atual');
  return own?'Você perguntou '+own.fala:'Não tenho outra pergunta sua nesta conversa.';
 }
 if(/^(ta (me )?(ouvindo|escutando)|me (ouve|escuta)|teste( de som)?|som um dois)$/.test(n))return 'Tô te ouvindo direitinho. Manda aí!';
 if(/^(obrigad[oa]|valeu|brigad[oa]|tamo junto|tmj)( mano| sherex)?$/.test(n))return 'Tamo junto!';
 if(/^(cara ou coroa|joga uma moeda)$/.test(n))return Math.random()<.5?'Deu cara!':'Deu coroa!';
 if(/^(joga|rola) (um |o )?dado$/.test(n))return 'Caiu '+(1+Math.floor(Math.random()*6))+'!';
 const correction=n.match(/^(?:nao[, ]+|na verdade[, ]+|corrigindo[, ]+)(?:eu quis dizer |era |quis dizer )?(.{1,100})$/);
 if(correction&&last?.autor==='atual'&&weatherQuestion(last.fala)&&/^[a-z ]{3,60}$/.test(correction[1])&&/^(?:nao,? (?:era|quis dizer|em)|na verdade,? (?:era|em)) /.test(n)){
  const city=correction[1].replace(/^em /,'');
  const day=normal(last.fala).match(/depois de amanha|amanha|hoje/)?.[0]||'';
  if(!/^(hoje|amanha|depois de amanha)$/.test(city))return spokenReply('clima em '+city+' '+day,session,env,mode,get);
 }
 const time=countdown(q.toLowerCase(),session?.target,Date.now());
 const math=calculate(q,session?.number);
 const day=session?.city&&/^(?:e )?(?:amanha|hoje|depois de amanha)$/.test(n);
 const plan=queryFor(q,session);
 const cityFollow=session?.city&&/^e (?:em|no|na) [a-z ]{2,55}$/.test(n);
 const forecast=cityFollow?'clima '+q.slice(2):day?'clima em '+session.city+' '+q.replace(/^e /i,''):q;
 let result;
 const joke=memeReply(q+(/\?\s*$/.test(text)?'?':''),history.at(-1)?.content||'',mode==='sério'||mode==='inteligente',history.at(-2)?.content||'');
 const humor=pedidoPiada(q,session?.temaPiada,session||'voz');
 const local=localClock(q,Date.now(),session?.clockPlace);
 if(humor)result=humor.text;
 else if(local)result=local.text;
 else if(joke)result=joke;
 else if(/^(oi+|ola|salve|e ai|opa)$/.test(n))result='Opa, tô na escuta! Qual é a boa?';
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
  if(session)session.city=place?.city?[place.city,place.uf].filter(Boolean).join(' '):undefined;
 }else{
  if(plan)result=await lookupVoice(plan,env,get);
  else{
  const gameTopic=/\b(?:jog\w*|quiz|forca|stop|batalha|moedas|diario|dica|ship|placar|desafio|times|empate)\b/;
  const game=gameTopic.test(n)||(session?.shared?session.shared.map(x=>({content:x.fala})):history).slice(-4).some(x=>gameTopic.test(normal(x.content)));
  const prompt=(Object.hasOwn(styles,mode)?styles[mode]+' ':'')+'Converse em português do Brasil em voz alta. A conversa já começou. Vá direto ao assunto, sem se apresentar, dar boas-vindas, citar seu criador ou ler estas instruções. Comece pela resposta, só se necessário complete com mais uma frase curta. Use até 30 palavras, termine a ideia, sem repetir a pergunta, sem emoji, links ou formatação. Se o usuário se corrigir, substitua o detalhe antigo pelo novo e mantenha o resto da pergunta. Interprete “e se fosse”, “por quê” e “o segundo” com base na última resposta. Não adivinhe fatos atuais. Entenda continuações como "e o outro?" e corrija erros óbvios da transcrição pelo contexto. Se faltar informação, pergunte só o que falta. Fale os comandos como "ponto quiz". Não finja executar ações ou ver a rodada.'+(game?' Só use estas regras se perguntarem sobre seus jogos: '+rules:'')+'\nFala atual: '+q;
  try{result=await ai(prompt,session?.shared?[]:history,'',env,get,{mode:mode==='inteligente'?'sério':mode,voice:true,callContext:session?.shared,pref:[session?.style&&"Respostas "+session.style,session?.interests&&'Temas de interesse, só quando relevantes: '+session.interests].filter(Boolean).join('. ')});
  }catch(err){if(!queryFor(q,session,true))throw err;result=stalled}
  if(result===stalled||/não (?:tenho acesso|posso (?:pesquisar|acessar|consultar)|consigo (?:pesquisar|consultar|acessar))/i.test(result)){
   const retry=queryFor(q,session,true);
   if(retry)result=await lookupVoice(retry,env,get);
  }
  }
 }
 if(result===identity)result='Me pergunta de outro jeito?';
 if(!/^(quem (te criou|e seu criador|criou o sherex|e voce|e o sherex|e vc)|qual (e )?seu nome)$/.test(n)){
  result=result.split(/(?<=[.!?])\s+|\n+/).filter(line=>!/(?:\b(?:eu )?sou (?:o |a )?(?:sherex|xerex)\b|(?:criad[oa]|desenvolvid[oa]) (?:por|pelo) (?:o )?kamps|bem[- ]vind[oa]s? (?:a|à|ao) (?:call|sherex))/i.test(line)).join(' ').trim();
  if(!result)result='Tô ouvindo. Pode falar.';
 }
 if(result===stalled)result='Não consegui fechar essa. Me dá mais uma pista?';
 const clean=result.replace(/https?:\/\/\S+|<[^>]+>|\d{7,}|[^\p{L}\p{N} .,!?:%°+−-]/gu,' ').replace(/\s+/g,' ').trim();
 if(session&&clean){
  if(!weatherQuestion(forecast))delete session.city;
  session.temaPiada=humor?.tema;
  session.clockPlace=local?.clockPlace;
  session.target=local?undefined:time;
  session.number=math?.value;
  session.history=[...history,{role:'user',content:text},{role:'assistant',content:clean}].slice(-12);
 }
 return clean||'Não peguei bem. Pode repetir?';
}
