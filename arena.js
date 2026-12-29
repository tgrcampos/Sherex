import {tabuleiro} from './tabuleiro.js';

const names={velha:'Jogo da velha',conecta:'Conecta 4'};
const points=u=>(u.w||0)*3+(u.d||0);
export function arena(get,put,stats){
 const matches=new Map();
 const locked=(g,users)=>get(g).fun||get(g).pause||users.some(id=>get(g+':'+id).hidden);
 const cleanup=()=>{for(const [key,m] of matches)if(m.until<=Date.now())matches.delete(key)};
 setInterval(cleanup,30000).unref();
 function render(m){
  const {game:b,players:p,phase}=m;
  const button=(label,code,style=2,disabled=false)=>({type:2,label,style,disabled,custom_id:['arena',m.id,m.rev,code].join(':')});
  const row=components=>({type:1,components});
  const tag=i=>'<@'+p[i]+'>';
  const rules=b.n===3?'Marque três em linha.':'Escolha uma coluna. As peças caem até a base. Alinhe quatro.';
  const deadline='<t:'+Math.floor(m.until/1000)+':R>';
  let description,components=[],color=0x5865f2;
  if(phase==='invite'){
   description=tag(0)+' desafiou '+tag(1)+'!\n'+rules+'\n\nConvite expira '+deadline;
   components=[row([button('Aceitar','aceitar',3),button('Recusar','recusar'),button('Cancelar','cancelar',4)])];
  }else if(phase==='closed')description='Desafio encerrado.';
  else{
   const grid=Array.from({length:b.n},(_,r)=>b.cells.slice(r*b.n,(r+1)*b.n).map((p,c)=>b.win.includes(r*b.n+c)?'🟨':['⬛','🟦','🟩'][p]).join('')).join('\n');
   description='🟦 '+tag(0)+'   **'+m.series[p[0]]+' × '+m.series[p[1]]+'**   🟩 '+tag(1)+'\n\n';
   if(b.end){
    color=0x57f287;
    description+=grid+'\n\n'+(b.win.length?'🏆 '+tag(b.turn-1)+' venceu! +3 pontos.':'Empate! +1 ponto pra cada um.')+'\nRevanche disponível até '+deadline;
    components=[row([button('Pedir revanche','revanche',1)])];
   }else{
    if(b.last>=0)description+='Última jogada • linha '+(Math.floor(b.last/b.n)+1)+' · coluna '+(b.last%b.n+1)+'\n';
    description+='Vez de '+tag(b.turn-1)+' • até '+deadline+'\n'+rules;
    if(b.n===5){
     description+='\n\n'+grid;
     components=[row(Array.from({length:5},(_,i)=>button(String(i+1),i,1,b.target(i)<0)))];
    }else{
     for(let r=0;r<3;r++)components.push(row(Array.from({length:3},(_,j)=>{
      const i=r*3+j,piece=b.cells[i];
      return button(['·','X','O'][piece],i,[2,1,3][piece],!!piece);
     })));
    }
    components.push(row([button('Encerrar sem pontos','encerrar',4)]));
   }
  }
  return {embeds:[{title:names[m.kind],thumbnail:{url:'https://sherex-rgk.apps.bot-hosting.cloud/sherex-arcade.png'},description,color,author:{name:'SHEREX   /   ARENA  1 × 1'},footer:{text:'Sherex 6.1   •   .placar para ver o ranking'}}],components,allowedMentions:{parse:[]}};
 }
 function open(m,kind){
  const g=m.guildId,me=m.author.id;
  if(locked(g,[me]))return 'Confira seu perfil e se jogos e ranking estão ativos.';
  if(kind==='placar'){
   const rows=stats(g).filter(u=>u.arena).sort((a,b)=>points(b.arena)-points(a.arena)||b.arena.w-a.arena.w).slice(0,10);
   return {embeds:[{color:0x57f287,title:'🏆 Arena • Top 10',description:rows.map(({id,arena:a},i)=>'**'+(i+1)+'.** <@'+id+'>  ·  **'+points(a)+' pts**  ·  '+a.w+'V '+a.d+'E '+a.l+'D').join('\n')||'A primeira vitória pode ser sua. Use .velha @amigo ou .conecta @amigo.',footer:{text:'Vitória +3  •  Empate +1  •  Derrota +0'}}],allowedMentions:{parse:[]}};
  }
  const target=[...m.mentions.users.values()].find(x=>x.id!==me&&!x.bot);
  if(!target||locked(g,[target.id]))return 'Use .'+kind+' @amigo com dois perfis públicos.';
  cleanup();
  if([...matches.values()].filter(x=>x.g===g&&x.players[0]===me&&x.phase==='invite').length>=3)return 'Você tem três convites pendentes. Espere ou cancele um deles.';
  const match={g,c:m.channelId,id:m.id,kind,game:tabuleiro(kind),series:{[me]:0,[target.id]:0},players:[me,target.id],phase:'invite',rev:0,until:Date.now()+90000};
  matches.set(match.id,match);
  return render(match);
 }
 async function click(i){
  const [,id,rev,action]=i.customId.split(':'),m=matches.get(id),who=i.user.id;
  const warn=content=>i.reply({content,flags:64});
  if(!m||m.g!==i.guildId||m.c!==i.channelId||m.until<=Date.now()||locked(m.g,m.players))return warn('Partida encerrada ou indisponível. Use .jogos.');
  if(!m.players.includes(who))return warn('Essa partida é de outra dupla.');
  if(String(m.rev)!==rev)return warn('O tabuleiro mudou. Veja a jogada atual.');
  const index=m.players.indexOf(who);
  if(m.phase==='invite'){
   if(action==='cancelar'&&index===0||action==='recusar'&&index===1)m.phase='closed';
   else if(action==='aceitar'&&index===1)m.phase='play';
   else return warn('Apenas o convidado aceita ou recusa. Quem convidou pode cancelar.');
  }else if(m.game.end&&action==='revanche'){
   m.players=[who,m.players[1-index]];m.phase='invite';m.game=tabuleiro(m.kind);
  }else if(m.phase==='play'&&!m.game.end){
   if(action==='encerrar')m.phase='closed';
   else{
    if(index!==m.game.turn-1)return warn('É a vez do adversário.');
    if(!/^\d$/.test(action)||!m.game.play(Number(action)))return warn('Escolha uma posição livre.');
    if(m.game.end){
     if(m.game.win.length)m.series[who]++;
     for(const [ix,uid] of m.players.entries()){
      const key=m.g+':'+uid,u=get(key);
      u.arena??={w:0,d:0,l:0};
      u.arena[m.game.win.length?(ix===index?'w':'l'):'d']++;
      put(key,u);
     }
    }
   }
  }else return warn('Partida encerrada.');
  m.rev++;m.until=Date.now()+90000;
  if(m.phase==='closed')matches.delete(id);
  return i.update(render(m));
 }
 return {open,click};
}
