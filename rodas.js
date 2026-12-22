import {randomInt} from 'node:crypto';
const themes=['praia','pizzaria','estádio','cinema','aeroporto','parque','padaria','museu','academia','escola','shopping','fliperama'];
const songs=[
 ['Brilha, brilha estrelinha',[60,60,67,67,69,69,67,0,65,65,64,64,62,62,60]],
 ['Ode à alegria',[64,64,65,67,67,65,64,62,60,60,62,64,64,62,62]],
 ['Frère Jacques',[60,62,64,60,60,62,64,60,64,65,67,0,64,65,67]],
 ['Jingle Bells',[64,64,64,0,64,64,64,0,64,67,60,62,64]],
 ['Marcha nupcial',[60,65,65,65,60,67,64,65,60,65,69,72,69,65]],
 ['Noite feliz',[67,69,67,64,0,67,69,67,64,0,74,74,71,72,72,67]]
];
// Síntese local em PCM mono, sem consulta a catálogos.
export function melody(idx){
 const notes=songs[idx][1],n=4200,b=Buffer.alloc(44+notes.length*n*2);
 b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);
 b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(16000,24);b.writeUInt32LE(32000,28);
 b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(b.length-44,40);
 notes.forEach((note,j)=>{
  if(!note)return;
  const w=Math.PI*2*440*2**((note-69)/12)/16000;
  for(let i=0;i<n;i++)b.writeInt16LE(Math.round(8500*Math.min(i/120,1,(n-i)/450)*Math.exp(-i/3500)*(Math.sin(w*i)+.23*Math.sin(2*w*i))),44+2*(n*j+i));
 });
 return b;
}
const titles={impostor:'Quem é o impostor?',karaoke:'Karaokê da turma',adivinhemusica:'Que música é essa?'};
const button=(label,id,style=2)=>({type:2,label,custom_id:'roda:'+id,style});
const row=(...components)=>({type:1,components});
const pick=list=>list[randomInt(list.length)];
const shuffled=arr=>{const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
export function rodas(){
 const games=new Map();
 const remove=g=>{clearTimeout(g.timer);games.delete(g.channel)};
 const render=(g,end)=>{
  const list=g.players.map((p,i)=>(i+1)+'. <@'+p+'>').join('\n');
  const buttons=[];
  let line=end;
  if(!end&&g.quiz){
   line='Ouça o trecho e escolha uma opção. Uma tentativa por pessoa.';
   for(let i=0;i<4;i+=2)buttons.push(row(...g.choices.slice(i,i+2).map((n,j)=>button(songs[n][0],String(i+j),1))));
  }else if(!end&&!g.started){
   line='Entre na rodada. Quem abriu pode iniciar com '+g.min+' a 8 pessoas.';
   buttons.push(row(button('Participar','join',3),button('Sair','leave'),button('Iniciar','start',1)));
  }else if(!end){
   line=g.kara?'Cantem em ordem na call. O público vota pelo número do favorito.':'Veja sua palavra em segredo, dê uma pista e vote no suspeito pelo número.';
   if(!g.kara)buttons.push(row(button('Meu papel','role',1)));
   const opts=g.players.map((_,i)=>button(String(i+1),String(i)));
   buttons.push(row(...opts.slice(0,4)));if(opts.length>4)buttons.push(row(...opts.slice(4)));
  }
  if(!end)buttons.push(row(button('Encerrar','close',4)));
  return {allowedMentions:{parse:[]},embeds:[{title:titles[g.kind],color:end?0x57f287:0x5865f2,description:[line,list].filter(Boolean).join('\n\n'),footer:{text:'SHEREX  /  ARCADE  •  '+(end?'Fim da rodada':g.quiz?'45 segundos':'10 minutos')}}],components:buttons};
 };
 const result=g=>{
  if(g.quiz)return 'Era **'+songs[g.answer][0]+'**.';
  if(!g.started)return 'Rodada cancelada.';
  const totals=g.players.map(()=>0);
  for(const vote of g.votes.values())totals[vote]++;
  const high=Math.max(...totals),winner=totals.indexOf(high);
  const tied=totals.lastIndexOf(high)!==winner;
  return (!high?'Sem votos.':tied?'Empate!':g.kara?'Venceu <@'+g.players[winner]+'>!':winner===g.spy?'Impostor descoberto!':'O impostor escapou!')+
   (g.kara?'':' Palavra **'+g.word+'**. Impostor <@'+g.players[g.spy]+'>.')+'\nPlacar • '+totals.join(' × ');
 };
 async function open(m,kind){
  if(games.has(m.channelId))return 'Já tem uma rodada neste canal.';
  if(games.size>=100)return 'Muitas partidas agora. Tenta já já.';
  const kara=kind==='karaoke',quiz=kind==='adivinhemusica';
  const g={channel:m.channelId,owner:m.author.id,kind,kara,quiz,min:kara?2:3,players:quiz?[]:[m.author.id],votes:new Map()};
  games.set(g.channel,g);
  const files=[];
  if(quiz){
   g.choices=shuffled(songs.map((_,i)=>i)).slice(0,4);g.answer=pick(g.choices);
   files.push({attachment:melody(g.answer),name:'trecho.wav'});
  }
  try{
   g.msg=await m.reply({...render(g),files});
   g.timer=setTimeout(()=>{remove(g);g.msg.edit(render(g,result(g))).catch(()=>{})},quiz?45000:600000);
   g.timer.unref();return true;
  }catch{remove(g);return 'Confira as permissões de enviar embeds e anexos.'}
 }
 async function click(i){
  const g=games.get(i.channelId),id=i.user.id,key=i.customId.slice(5);
  const tell=content=>i.reply({content,flags:64});
  if(!g||!g.msg||g.msg.id!==i.message.id)return tell('Essa rodada acabou.');
  const at=g.players.indexOf(id);
  if(key==='close'){
   if(g.owner!==id&&!i.member?.permissions?.has('ManageMessages'))return tell('Só quem abriu ou a moderação pode encerrar.');
   remove(g);return i.update(render(g,result(g)));
  }
  if(g.quiz){
   if(g.votes.has(id))return tell('Você já tentou.');
   if(!/^[0-3]$/.test(key))return tell('Opção inválida.');
   if(g.choices[Number(key)]!==g.answer){g.votes.set(id,0);return tell('Passou perto! Agora é com a galera.')}
   remove(g);return i.update(render(g,'<@'+id+'> acertou! '+result(g)));
  }
  if(!g.started){
   if(key==='join'&&at<0&&g.players.length<8)g.players.push(id);
   else if(key==='leave'&&at>0)g.players.splice(at,1);
   else if(key==='start'&&id===g.owner&&g.players.length>=g.min){
    g.started=true;g.spy=randomInt(g.players.length);g.word=pick(themes);
   }else return tell('Confira a lista e o mínimo de jogadores. Só quem abriu pode iniciar.');
   return i.update(render(g));
  }
  if(!g.kara&&at<0)return tell('Só quem entrou na rodada pode participar.');
  if(!g.kara&&key==='role')return tell(at===g.spy?'Você é o impostor. Disfarça!':'Palavra secreta • '+g.word);
  if(!/^[0-7]$/.test(key)||!g.players[+key]||+key===at)return tell('Escolha outra pessoa pelo número.');
  if(g.votes.has(id))return tell('Você já votou.');
  g.votes.set(id,+key);
  if(!g.kara&&g.votes.size===g.players.length){remove(g);return i.update(render(g,result(g)))}
  return tell('Voto registrado.');
 }
 return {open,click};
}
