import {randomInt} from 'node:crypto';
const quiz=[
 ['Qual é a capital do Canadá?','ottawa'],['Quantos bits formam um byte?','8'],['Qual é o maior planeta do Sistema Solar?','jupiter'],['Qual é a raiz quadrada de 144?','12'],['Qual é o símbolo químico do ouro?','au'],['Qual é a capital do Japão?','toquio'],['Qual é o único mamífero com voo ativo?','morcego'],['Quantos segundos há em uma hora?','3600']];
quiz.push(
 ['Qual é o planeta vermelho?','marte'],['Qual é a capital da Bahia?','salvador'],['Quantas pernas tem uma aranha?','8'],['Qual metal é líquido a 25 °C?','mercúrio'],['Em qual país fica Roma?','itália'],['Quantos lados tem um hexágono?','6'],['Qual é o maior oceano da Terra?','pacífico'],['Quanto é 15% de 200?','30'],['Em qual país ficam as pirâmides de Gizé?','egito'],['Qual é o maior animal vivo?','baleia azul'],['Qual o símbolo químico do ferro?','fe'],['Qual o satélite natural da Terra?','lua'],['Quantos minutos tem um dia de 24 horas?','1440'],['Quanto é 2 elevado a 8?','256'],['Qual a capital da Argentina?','buenos aires'],['Qual é a capital de Pernambuco?','recife'],['Quantos jogadores por time começam em campo no futebol?','11'],['Quantas casas tem um tabuleiro de xadrez?','64'],['Qual gás as plantas absorvem na fotossíntese?','gás carbônico'],['Qual o primeiro mês do ano?','janeiro'],['Quanto é 7 vezes 9?','63'],['De que estado é a capital Belém?','pará'],['Qual instrumento mede a temperatura?','termômetro'],['Qual é o menor número primo?','2']
);
const distractors=[
 'toronto|vancouver|montreal','4|16|32','saturno|urano|netuno','14|11|16','ag|al|cu','quioto|osaka|seul','esquilo voador|lêmure|coala','600|1800|7200',
 'vênus|mercúrio|júpiter','recife|ilhéus|fortaleza','6|10|12','prata|estanho|chumbo','espanha|grécia|frança','5|7|8','atlântico|índico|ártico','15|20|45',
 'méxico|sudão|peru','elefante africano|orca|tubarão baleia','f|fi|fr','titã|europa|fobos','1200|2400|720','128|64|512','córdoba|rosário|montevidéu','olinda|maceió|natal',
 '10|12|9','81|100|49','oxigênio|nitrogênio|hélio','fevereiro|março|dezembro','56|72|54','amazonas|amapá|acre','barômetro|higrômetro|anemômetro','1|0|3'
].map(x=>x.split('|'));
const words=['controle','headset','pinguim','diamante','teclado','dinossauro','constelação','lagarto','floresta','abacaxi','saturno','bicicleta','pipoca','mochila','microfone','astronauta','castelo','tubarão','esmeralda','cachoeira','planeta','estrela','canguru','golfinho','dragão','relâmpago','tartaruga','vitória','foguete','trovão','chocolate','violão','coração','jacaré','capivara','panda','girassol','melancia'];
const topics={geo:[0,5,9,12,14,16,22,23,29],ciencia:[2,4,6,8,10,11,17,18,19,26,30],contas:[1,3,7,13,15,20,21,25,28,31]};
const wordThemes={
 bichos:'pinguim lagarto tubarão canguru golfinho tartaruga jacaré capivara panda raposa arara lobo lontra girafa tucano zebra tigre morcego coelho',
 gamer:'controle headset teclado microfone mochila vitória servidor partida mouse escudo poção inventário aventura labirinto magia dragão console joystick',
 comida:'abacaxi pipoca chocolate melancia pastel coxinha brigadeiro pudim tapioca morango abacate sanduíche feijão lasanha pizza feijoada'
};
for(const [key,value] of Object.entries(wordThemes)){
 wordThemes[key]=value.split(' ');
 for(const word of wordThemes[key])if(!words.includes(word))words.push(word);
}
export function stopGuess(c,text){
 return races.get(c)?.until>Date.now()&&/^[1-5]{5}$/.test(text)&&new Set(text).size===5;
}
const shop=['🌱 Broto','🎧 DJ da call','🦖 Dino lendário','🌌 Mestre cósmico'];
const price=[25,50,100,150];
const norm=x=>x.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').trim();
const races=new Map();
const sets=['Ana|Aracaju|Ameixa|Among Us|Anta','Bruno|Belém|Banana|Bingo|Baleia','Clara|Curitiba|Caju|Canastra|Cavalo','Fabio|Fortaleza|Figo|Futebol|Foca','Marina|Manaus|Manga|Minecraft|Macaco','Pedro|Palmas|Pera|Peteca|Panda','Lara|Londrina|Limão|Ludo|Leão','Gabriel|Goiânia|Goiaba|Golfe|Gato'];
function pick(pool,u,key){
 const bag=u[key]?.filter(i=>pool[i]!==undefined)||[];
 if(!bag.length){
  for(let i=0;i<pool.length;i++)bag.push(i);
  if(pool.length>1&&u[key+'Last']!==undefined)bag.splice(u[key+'Last'],1);
 }
 const index=bag.splice(randomInt(bag.length),1)[0];
 u[key]=bag;u[key+'Last']=index;return pool[index];
}
function mix(a){
 for(let i=a.length-1;i>0;i--){const j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}
 return a;
}
const token=()=>randomInt(2**40).toString(36);
const choose=a=>a[randomInt(a.length)];
export const commands=['jogos','dica','quiz','resposta','forca','letra','diario','coins','loja','comprar','equipar','missao','retrospectiva','imitar','batalha','stop','expor'];
export function play(cmd,arg,u,day,channel,now=Date.now()){
 if(u.day!==day){u.day=day;u.wins=0;u.claimed=false;u.daily=false}
 u.coins??=0;u.items??=[];
 const balance=()=>u.coins+' Sherex Coins';
 if(cmd==='jogos')return '**🎮 Arcade do Sherex**\n.pulso • cartas por cor e número\n.pixel • desenhe no chat\n.torneio • cinco rodadas de quiz\n.pescaria · .aquario · .pet · .21 · .duelo @amigo\n.velha @amigo • três em linha\n.conecta @amigo • quatro em linha\n.placar • Top 10 da Arena\n.quiz • geral, geo, ciencia ou contas\n.forca • geral, gamer, comida ou bichos\n.dica • uma pista por rodada\n.stop • corrida de cinco categorias, responda só com os números\n.batalha • melhor de três ou .batalha md5\n.verdade · .desafio · .imitar · .expor · .ship · .qi · .times\n.missao · .retrospectiva · .loja';
 if(cmd==='retrospectiva')return '📊 Seu histórico aqui • '+(u.msg||0)+' mensagens · '+Math.floor((u.ms||0)/60000)+' min de voz · '+(u.xp||0)+' XP · '+(u.victories||0)+' vitórias · recorde de '+(u.best||0)+' seguidas'+(u.arcadeWins?'\n'+Object.entries(u.arcadeWins).map(([k,v])=>k+' '+v).join(' · '):'');
 if(cmd==='coins')return '🪙 '+balance();
 if(cmd==='diario'){
  if(u.daily)return 'Já resgatou hoje! Volta amanhã. 🪙 '+balance();
  u.daily=true;u.coins+=25;return '+25 🪙 • '+balance();
 }
 if(cmd==='loja')return '**Loja de títulos**\n'+shop.map((s,i)=>(i+1)+' · '+s+' — '+(u.items.includes(i)?'seu':price[i]+' moedas')).join('\n')+'\n.comprar 1 · .equipar 1 · .equipar 0 para tirar';
 if(cmd==='equipar'||cmd==='comprar'){
  if(cmd==='equipar'&&arg==='0'){delete u.title;return 'Título removido.'}
  const i=Number(arg)-1;
  if(!Number.isInteger(i)||!shop[i])return 'Confira os números em .loja';
  if(!u.items.includes(i)){
   if(cmd==='equipar')return 'Compre esse título primeiro.';
   if(u.coins<price[i])return 'Faltam '+(price[i]-u.coins)+' moedas. Tente .diario ou .missao';
   u.coins-=price[i];u.items.push(i);
  }
  u.title=shop[i];return 'Título equipado • '+u.title+' · '+balance();
 }
 if(cmd==='missao')return 'Vença 2 partidas de quiz, forca, Stop ou batalha hoje • '+Math.min(u.wins,2)+'/2 · '+(u.claimed?'30 moedas recebidas!':'Vale 30 moedas.');
 if(cmd==='expor')return '🔍 Fofoca inventada • '+pick(['Você já deu boa noite no chat e ficou online até amanhecer.','Você treina discussão no banho e perde no argumento.','Você pediu silêncio pra ouvir o mapa com o fone ao contrário.','Você abriu o mapa pra disfarçar que tava perdido.','Você mandou “tô chegando” sem levantar da cama.','Você disse que o mic tava ruim e era o liquidificador.','Você mutou o amigo e ficou esperando a resposta.','Você culpou o lag no modo offline.','Você pediu para repetirem a call porque estava escolhendo um emoji.','Você saiu para tomar água e voltou com o campeonato decidido.'],u,'fofocas');
 if(cmd==='imitar'){
  if(!arg)return 'Manda .imitar seguido da frase. Pode começar com narrador, robô, npc, novela, eco, gps ou rádio.';
  const styles=['narrador','robo','npc','novela','eco','gps','radio'];
  const preset=styles.indexOf(norm(arg.split(/\s/)[0])),line=(preset<0?arg:arg.replace(/^\S+\s*/,''))||'Sherex';
  return (['⚽ Aos 48 do segundo tempo… '+line.toUpperCase()+'!!!','🤖 '+line.split(/\s+/).join(' · ')+' • fim da transmissão','💬 '+line+'… Volte quando chegar ao nível 30.','🎬 “'+line+'”\nE foi nesse instante que a internet caiu.','🔊 '+line+'… '+line.split(/\s+/).slice(-2).join(' ')+'… '+line.split(/\s+/).at(-1)+'…','📍 Recalculando rota… '+line+'. Destino à direita, depois do lobby.','📻 Plantão da call! '+line+' Agora é com vocês no estúdio.'][preset<0?randomInt(styles.length):preset]).slice(0,1750);
 }
 const win=()=>{
  u.victories=(u.victories||0)+1;u.wins++;u.streak=(u.streak||0)+1;u.best=Math.max(u.best||0,u.streak);
  const mode=({resposta:'quiz',letra:'forca',dica:'forca',stop:'stop',batalha:'batalha'})[cmd];
  if(mode){u.arcadeWins??={};u.arcadeWins[mode]=(u.arcadeWins[mode]||0)+1}
  let msg='Acertou! 🏆 '+u.victories+' vitórias · 🔥 '+u.streak+' seguidas';
  if(u.wins>=2&&!u.claimed){u.claimed=true;u.coins+=30;msg+=' • Missão concluída! +30 moedas 🪙'}
  return msg;
 };
 const lose=msg=>{u.streak=0;return msg};
 const live=x=>x?.channel===channel&&x.until>now;
 if(cmd==='stop'){
  let race=races.get(channel);
  if(!race||race.until<=now){
   if(arg)return 'Rodada encerrada. Comece com .stop';
   for(const [id,r] of races)if(r.until<=now)races.delete(id);
   const row=pick(sets,u,'stopBag').split('|'),order=mix([0,1,2,3,4]);
   if(order.join('')==='01234')order.reverse();
   race={start:now,until:now+60000,words:order.map(i=>row[i]),code:row.map((_,i)=>order.indexOf(i)+1).join('')};
   races.set(channel,race);
  }
  if(!arg)return 'Stop! Letra **'+race.words[0][0]+'** • '+Math.ceil((race.until-now)/1000)+' s\n'+race.words.map((w,i)=>(i+1)+' '+w).join(' · ')+'\nOrdene por nome, cidade, fruta, jogo e animal. Envie só os cinco números no chat. Primeiro acerto vence!';
  const code=arg.replace(/[\s,;-]/g,'');
  if(!/^[1-5]{5}$/.test(code)||new Set(code).size!==5)return 'Use os números 1 a 5 uma vez cada. Exemplo: .stop 35124';
  if(code!==race.code)return 'Ainda não! Confira a ordem das categorias e tente de novo.';
  races.delete(channel);
  const time=now-race.start,record=!u.stopBest||time<u.stopBest;
  if(record)u.stopBest=time;
  return win()+' • Stop! '+code+' em '+(time/1000).toFixed(1)+' s'+(record?' ⚡ Recorde pessoal!':'')+'\n'+[...code].map(x=>race.words[Number(x)-1]).join(' → ');
 }
 if(cmd==='batalha'){
  if(!live(u.duel)||norm(arg)==='md5'){
   
   u.duel={a:0,b:0,history:[],target:norm(arg)==='md5'?3:2,channel,until:now+120000};
  }
  const d=u.duel,moves=['pedra','papel','tesoura'],i=moves.indexOf(norm(arg));
  d.id=token();
  d.target??=2;d.history??=[];
  if(i<0)return '⚔️ Melhor de '+(d.target===3?'cinco':'três')+' • Você '+d.a+' × '+d.b+' Sherex\nEscolha .batalha pedra, papel ou tesoura. Você tem 2 min.';
  const j=randomInt(3);
  if(i!==j){if((i-j+3)%3===1)d.a++;else d.b++}
  d.history.push(i===j?'⚪':(i-j+3)%3===1?'🟢':'🔴');
  d.history=d.history.slice(-9);d.until=now+120000;
  const score=d.history.join('')+'\nVocê '+moves[i]+' × '+moves[j]+' Sherex • '+d.a+' a '+d.b;
  if(Math.max(d.a,d.b)===d.target){delete u.duel;return score+'\n'+(d.a===d.target?win():lose('Sherex levou essa! Revanche com .batalha'))}
  return score+'\n'+(i===j?'Empate! ':'')+'Próxima jogada com .batalha pedra, papel ou tesoura.';
 }
 if(cmd==='quiz'){
  const topic=norm(arg)||'geral';
  if(topic!=='geral'&&!Object.hasOwn(topics,topic))return 'Use .quiz, .quiz geo, .quiz ciencia ou .quiz contas.';
  delete u.hang;
  const index=topic==='geral'?pick(quiz.map((_,i)=>i),u,'questions'):pick(topics[topic],u,'q_'+topic);
  const [question,answer]=quiz[index],others=distractors[index];
  u.quiz={id:token(),start:now,topic,answer,choices:mix([answer,...others]),channel,until:now+90000};
  return question+'\n'+u.quiz.choices.map((x,i)=>'ABCD'[i]+') '+x).join(' · ')+'\nMande sua resposta no chat em até 90 s.';
 }
 if(cmd==='resposta'){
  if(!live(u.quiz))return 'Comece com .quiz';
  if(!arg?.trim())return 'Mande A, B, C ou D, ou escreva a resposta no chat.';
  const {answer,choices,start}=u.quiz;
  const guessed=norm(arg).replace(/^(?:letra|alternativa)\s+([a-d])(?=[!. ]*$)/,'$1').replace(/[!?.]+$/,'').replace(/^(\d)\.(\d{3})$/,'$1$2');
  const value=/^[a-d]$/.test(guessed)&&choices?norm(choices[guessed.charCodeAt(0)-97]):guessed;
  delete u.quiz;
  const correct=[norm(answer),...({toquio:['tokyo'],'gas carbonico':['co2','dioxido de carbono'],pacifico:['oceano pacifico']}[norm(answer)]||[])].includes(value);
  if(!correct)return lose('Era '+answer+'. Bora de .quiz de novo?');
  const ms=now-start;
  const best=ms>0&&(!u.quizBest||ms<u.quizBest);
  if(best)u.quizBest=ms;
  return win()+' • '+answer+(ms>0?' em '+(ms/1000).toFixed(1)+' s'+(best?' ⚡ Recorde pessoal!':''):'');
 }
 if(cmd==='dica'&&live(u.quiz)){
  const q=u.quiz;
  if(!q.choices)return 'Inicie outro quiz para receber uma pista.';
  q.hint??=mix([q.answer,choose(q.choices.filter(x=>x!==q.answer))]);
  return '💡 Fica entre '+q.hint.join(' e ')+'.';
 }
 if(cmd==='forca'){
  const topic=norm(arg)||'geral';
  if(topic!=='geral'&&!Object.hasOwn(wordThemes,topic))return 'Use .forca, .forca gamer, .forca comida ou .forca bichos.';
  delete u.quiz;
  u.hang={topic,wrongWords:[],word:topic==='geral'?pick(words,u,'wordBag'):pick(wordThemes[topic],u,'h_'+topic),letters:'',miss:0,channel,until:now+180000};
  
 }
 const h=u.hang;
 if(h)h.miss??=0;
 if(!live(h))return cmd==='dica'?'Comece com .quiz ou .forca':'Comece com .forca';
 const word=norm(h.word);
 if(cmd==='dica'){
  if(h.hint)return 'Essa pista já foi usada. Tente .letra e a palavra inteira.';
  h.hint=true;h.letters+=choose([...word].filter(x=>!h.letters.includes(x)));
 }
 if(cmd==='letra'){
  const guess=norm(arg);
  if(!/^[a-z]{1,24}$/.test(guess))return 'Use .letra a ou .letra palavra';
  if(guess.length>1){
   if(guess===word)h.letters=word;
   else if(!(h.wrongWords??=[]).includes(guess)){h.miss++;h.wrongWords.push(guess)}
  }else if(!h.letters.includes(guess))h.letters+=guess;
 }
 const left=6-h.miss-[...new Set(h.letters)].filter(x=>!word.includes(x)).length;
 const view=[...h.word].map(x=>h.letters.includes(norm(x))?x:'_').join(' ');
 if(!view.includes('_')||left<=0){delete u.hang;return left>0?win()+' • '+h.word:lose('Era '+h.word+'. Tenta outra com .forca');}
 h.id=token();
 return '🧩 '+String.fromCharCode(96)+view+String.fromCharCode(96)+' • '+left+' erros restantes · Letras: '+(h.letters.toUpperCase()||'—')+'\n'+('💚'.repeat(left)+'🖤'.repeat(6-left))+' · '+(h.topic||'geral')+' · '+Math.ceil((h.until-now)/1000)+' s • .letra ou palavra';
}
export function quizGuess(u,channel,text){
 if(u.quiz?.channel!==channel||!(u.quiz.until>Date.now()))return;
 if(/[?]$/.test(text.trim())||/^(pq|porque|como|onde|quando|quem|qual|ajuda|dica)$/i.test(norm(text)))return;
 const guess=text.trim().replace(/[!?.]+$/,'').trim().replace(/^(?:letra|alternativa)\s+([a-d])$/i,'$1').replace(/^(\d)\.(\d{3})$/,'$1$2');
 if(u.quiz.choices){
  if(/^[a-d]$/i.test(guess)||u.quiz.choices.some(x=>norm(x)===norm(guess)))return guess;
  const aliases={toquio:['tokyo'],'gas carbonico':['co2','dioxido de carbono'],pacifico:['oceano pacifico']};
  if(aliases[norm(u.quiz.answer||'')]?.includes(norm(guess)))return guess;
  return;
 }
 if(!/^(?:[\p{L}]{1,24}|\d{1,5}|\d\.\d{3})$/u.test(guess)||/^(?:sherex|sherek|oi|ola|ok|kk+|sim|nao|blz|valeu|tchau|massa|bom|boa|salve|top|legal|obrigado)$/i.test(norm(guess)))return;
 return guess.replace(/^(\d)\.(\d{3})$/,'$1$2');
}
