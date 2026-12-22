import {randomInt} from 'node:crypto';
import {play} from './games.js';

export const partyCommands=['pulso','pixel','torneio'];
const games=new Map();
const colors=['🟪','🟩','🟨','🟦'];
const digits='12345';
const card=n=>colors[Math.floor(n/5)]+digits[n%5];
const clean=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').trim();
const user=id=>'<@'+id+'>';
function draw(s){
 const out=[];
 for(let y=0;y<8;y++)out.push(s.grid.slice(y*8,y*8+8).join(''));
 return '**Pixel • '+user(s.host)+' desenha**\n'+out.join('\n')+'\nColunas A–H, linhas 1–8. Use .pixel verde A1 B2 C3 ou .pixel apagar A1. Cores branco, verde, roxo, azul, amarelo, vermelho e laranja. Quem acertou? .pixel ponto @pessoa';
}
function question(s,now){
 const text=play('quiz','',s.quiz,'partida',s.channel,now);
 return '**Torneio • '+s.round+'/5**\n'+text.split('\n').slice(0,2).join('\n')+'\nResponda com .torneio A • um palpite por pessoa. Após 90 s use .torneio para avançar.';
}
function podium(s){
 return [...s.points].sort((a,b)=>b[1]-a[1]).map(([id,n])=>user(id)+' × '+n).join('  ·  ')||'Sem acertos';
}
function table(s){
 const player=s.order[s.turn];
 return '**Pulso • centro '+card(s.center)+'**\n'+s.order.map(id=>(id===player?'▸ ':'')+user(id)+' '+s.hands.get(id).map(card).join(' ')).join('\n')+
 '\nVez de '+user(player)+' • .pulso 1 joga a primeira carta. Combine cor ou número. Some 5 para ganhar um turno extra! Sem opção? .pulso comprar. Primeiro a zerar vence.';
}
export function party(m,cmd,arg,now=Date.now()){
 const k=[m.guildId,m.channelId,cmd].join(':'),id=m.author.id;
 for(const [key,game] of games)if(game.until<=now)games.delete(key);
 let s=games.get(k);
 const a=clean(arg);
 if(!s){
  if(a)return 'Sem partida ativa. Comece com .'+cmd;
  if(games.size>=150)return 'Muitas partidas simultâneas. Tente em alguns minutos.';
  s={host:id,channel:m.channelId,until:now+600000,points:new Map(),tries:new Set(),round:1,quiz:{},order:[id]};
  games.set(k,s);
  if(cmd==='pixel'){s.grid=Array(64).fill('⬛');return draw(s)}
  if(cmd==='torneio'){s.text=question(s,now);return s.text}
 }
 if(a==='fim'){
  if(id!==s.host&&!m.channel.permissionsFor?.(m.member)?.has('ManageChannels'))return 'Só quem abriu ou gerencia o canal pode encerrar.';
  games.delete(k);return 'Partida encerrada.';
 }
 if(cmd==='torneio'){
  const q=s.quiz.quiz;
  if(now<q.until){
   if(!a)return s.text;
   if(!/^[a-d]$/.test(a))return 'Escolha .torneio A, B, C ou D.';
   if(s.tries.has(id))return 'Você já respondeu nesta rodada.';
   if(s.tries.size>=200)return 'Rodada cheia.';
   s.tries.add(id);
   if(q.choices['abcd'.indexOf(a)]!==q.answer)return 'Não foi dessa vez! A rodada continua.';
   s.points.set(id,(s.points.get(id)||0)+1);
  }
  const result=(now<q.until?'Acertou! ':'Tempo esgotado. ')+'Resposta • '+q.answer+'\n'+podium(s);
  if(s.round===5){games.delete(k);return '🏆 **Fim do torneio**\n'+result}
  s.round++;s.tries.clear();s.text=question(s,now);return result+'\n'+s.text;
 }
 if(cmd==='pixel'){
  if(!a)return draw(s);
  if(id!==s.host)return 'Adivinhe no chat. Só o artista pode pintar.';
  const [op,...cells]=a.split(/\s+/);
  if(op==='ponto'){
   const winner=m.mentions?.users?.first?.();
   if(!winner||winner.bot||winner.id===id)return 'Marque outra pessoa que acertou.';
   games.delete(k);return '🎨 '+user(winner.id)+' acertou o desenho de '+user(id)+'!';
  }
  const color={apagar:'⬛',branco:'⬜',verde:'🟩',roxo:'🟪',azul:'🟦',amarelo:'🟨',vermelho:'🟥',laranja:'🟧'};
  if(!Object.hasOwn(color,op)||!cells.length||cells.some(c=>!(/^[a-h][1-8]$/).test(c)))return 'Exemplo • .pixel roxo A1 A2 B3';
  for(const c of cells)s.grid[(+c[1]-1)*8+c.charCodeAt(0)-97]=color[op];
  return draw(s);
 }
 if(!s.hands){
  if(a==='entrar'&&!s.order.includes(id)&&s.order.length<6)s.order.push(id);
  if(a!=='iniciar'||s.host!==id||s.order.length<2)return '**Pulso • '+s.order.length+'/6 jogadores**\n'+s.order.map(user).join(' ')+'\n.pulso entrar • quem abriu usa .pulso iniciar com 2 a 6 pessoas.';
  s.hands=new Map(s.order.map(p=>[p,Array.from({length:5},()=>randomInt(20))]));
  s.turn=0;s.center=randomInt(20);
  return table(s);
 }
 if(!a)return table(s);
 if(s.order[s.turn]!==id)return 'Vez de '+user(s.order[s.turn]);
 const hand=s.hands.get(id);
 const match=n=>Math.floor(n/5)===Math.floor(s.center/5)||n%5===s.center%5;
 let bonus=false;
 if(a==='comprar'){
  if(hand.some(match))return 'Você tem uma carta válida.';
  if(hand.length>=12)hand.shift();
  hand.push(randomInt(20));
 }else{
  const i=Number(a)-1;
  if(!Number.isInteger(i)||hand[i]===undefined||!match(hand[i]))return 'Escolha uma carta da mesma cor ou número do centro.';
  const next=hand.splice(i,1)[0];
  bonus=next%5+s.center%5===3;s.center=next;
  if(!hand.length){games.delete(k);return '🏆 '+user(id)+' venceu o Pulso com '+card(next)+'!'}
 }
 if(!bonus)s.turn=(s.turn+1)%s.order.length;
 return table(s);
}
