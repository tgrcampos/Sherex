import {randomInt} from 'node:crypto';

const samples=new Map();
export function measure(g,type,start,ok){
 if(!g)return;
 if(!samples.has(g)&&samples.size>=300)samples.delete(samples.keys().next().value);
 const rows=samples.get(g)||[];
 rows.push({type,ms:Math.max(0,Date.now()-start),ok});
 samples.set(g,rows.slice(-64));
}
export const failures=g=>(samples.get(g)||[]).map(x=>x.ok?0:1);
export function performanceReport(g){
 return ['play','fala','ouvir'].map(type=>{
  const rows=(samples.get(g)||[]).filter(x=>x.type===type);
  const times=rows.filter(x=>x.ok).map(x=>x.ms).sort((a,b)=>a-b);
  return {type,count:rows.length,failed:rows.length-times.length,median:times.length?(times[Math.floor((times.length-1)/2)]+times[Math.floor(times.length/2)])/2:null};
 });
}
export function level(u){return 1+Math.floor(((u.petXP||0)+(u.victories||0)*2)/10)}
const fish=['Lambari','Tilápia','Pacu','Tucunaré','Pirarucu','Peixe-lua','Dragão de menta'];
export const newGames=['pescaria','aquario','pet','21','fofoca'];
export function island(cmd,arg,u,day,now=Date.now(),rng=randomInt){
 u.coins??=0;
 const pet=()=>['Pinguim','Capivara','Dino','Dragão'][Math.min(3,Math.floor((level(u)-1)/3))];
 if(cmd==='pet'){
  if(arg==='alimentar'){
   if(u.coins<5)return 'Precisa de 5 moedas. Tenta .diario ou .pescaria';
   u.coins-=5;u.petXP=(u.petXP||0)+4;
  }
  return '**'+pet()+' • nível '+level(u)+'**\n'+(((u.petXP||0)+(u.victories||0)*2)%10)+'/10 para subir • '+u.coins+' moedas\n.pet alimentar custa 5 moedas e vale 4 pontos. Cada vitória vale 2.'.replace('.pet','.pet');
 }
 if(cmd==='aquario')return '**Aquário • '+fish.filter((_,i)=>u.fish?.[i]).length+'/7**\n'+fish.map((x,i)=>u.fish?.[i]?x+' × '+u.fish[i]:'???').join(' · ')+'\n.pescaria para lançar a linha';
 if(cmd==='pescaria'){
  if(u.pondDay!==day){u.pondDay=day;u.casts=0}
  if(u.casts>=8)return 'As oito iscas de hoje acabaram. Volta amanhã! Veja .aquario';
  const roll=rng(100),id=[28,50,68,82,92,98,100].findIndex(x=>roll<x);
  u.fish??={};u.fish[id]=(u.fish[id]||0)+1;u.casts++;
  const reward=id+2;u.coins+=reward;u.petXP=(u.petXP||0)+1;
  return '**'+fish[id]+'**'+(u.fish[id]===1?' • espécie nova!':'')+'\n+'+reward+' moedas · '+(8-u.casts)+' iscas · '+pet()+' +1 ponto\n.aquario • .pet';
 }
 if(cmd==='21'){
  const draw=()=>Math.min(10,1+rng(13)),total=a=>a.reduce((x,y)=>x+y,0);
  if(!u.hand||u.hand.until<now)u.hand={a:[draw(),draw()],b:[draw()],until:now+180000};
  const {a,b}=u.hand;
  if(arg==='pedir'&&total(a)<21)a.push(draw());
  if(total(a)<21&&arg!=='parar')return 'Você • '+a.join(' + ')+' = **'+total(a)+'**   |   Mesa • '+b[0]+' + ?\n.21 pedir ou .21 parar • Ás vale 1';
  while(total(b)<17)b.push(draw());
  delete u.hand;
  const x=total(a),y=total(b),won=x<=21&&(y>21||x>y);
  if(u.day!==day){u.day=day;u.wins=0;u.claimed=false;u.daily=false}
  if(won){u.wins=(u.wins||0)+1;u.victories=(u.victories||0)+1;u.arcadeWins??={};u.arcadeWins.cartas=(u.arcadeWins.cartas||0)+1}
  const bonus=won&&u.wins>=2&&!u.claimed;
  if(bonus){u.claimed=true;u.coins+=30}
  return 'Você **'+x+'** × **'+y+'** Mesa • '+(won?'Ganhou! +2 pontos pro pet':x===y&&x<=21?'Empate!':'A mesa levou!')+(bonus?' • Missão concluída! +30 moedas':'')+' • .21 pra jogar de novo';
 }
 if(cmd==='fofoca')return 'Plantão da ficção • '+['A capivara do servidor virou DJ e só aceita pedido de música em troca de milho.','O microfone do admin pediu férias depois do último karaokê.','Um peixe-lua foi visto vendendo isca na porta do aquário.'][rng(3)];
}
export function emojis(client){
 const icons=new Map();
 let pending,until=0;
 async function catalog(){
  if(Date.now()<until)return [...icons.values()];
  if(!pending)pending=(async()=>{
   try{
    if(!client.isReady()||!client.application?.emojis?.fetch)return [];
    const list=await client.application.emojis.fetch();
    icons.clear();
    for(const e of list.values())if(/^sherex_[a-z0-9_]+$/i.test(e.name)&&/^\d+$/.test(e.id))icons.set(e.name.slice(7),{name:e.name.slice(7),id:e.id,animated:!!e.animated});
    until=Date.now()+3600000;
   }catch{until=Date.now()+60000}
   return [...icons.values()];
  })().finally(()=>{pending=null});
  return pending;
 }
 client.on?.('clientReady',()=>void catalog());
 return {catalog,face:(name,fallback)=>{const e=icons.get(name);return e?'<'+(e.animated?'a':'')+':sherex_'+name+':'+e.id+'>':fallback}};
}
