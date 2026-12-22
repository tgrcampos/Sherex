export function closeSeason(g,stamp,stats,get,put){
 const marker='season/'+g;
 const prev=get(marker).stamp;
 if(prev===stamp)return;
 const rows=stats(g).filter(x=>x.mes?.stamp&&x.mes.stamp<stamp&&x.mes.xp>0);
 const last=rows.map(x=>x.mes.stamp).sort().at(-1);
 if(last&&(!prev||last>=prev)){
  const top=rows.filter(x=>x.mes.stamp===last).sort((a,b)=>b.mes.xp-a.mes.xp||a.id.localeCompare(b.id)).slice(0,3);
  for(const [i,row] of top.entries()){
   const k=g+':'+row.id,u=get(k);
   if(u.hidden||u.crown?.stamp===last)continue;
   const bonus=[100,60,30][i];
   u.coins=(u.coins||0)+bonus;
   u.crown={stamp:last,place:i+1,bonus};
   put(k,u);
  }
 }
 put(marker,{stamp});
}
const interests={música:/\b(?:rock|funk|pagode|sertanejo|musica|rap)\b/,futebol:/\b(?:futebol|brasileirao|flamengo|palmeiras|corinthians)\b/,jogos:/\b(?:valorant|minecraft|fortnite|roblox|jogos)\b/,tecnologia:/\b(?:computador|teclado|hardware|programacao|processador)\b/,cinema:/\b(?:filme|filmes|cinema|series)\b/};
export function learn(u,text){
 if(!u.learn||u.hidden||u.memoryOff||!text)return;
 const words=text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
 for(const [topic,re] of Object.entries(interests))if(re.test(words)){
  u.topics??={};u.topics[topic]=Math.min(99,(u.topics[topic]||0)+1);
 }
}
export function topics(u){
 return !u.learn||u.hidden||u.memoryOff?'':Object.entries(u.topics||{}).filter(([,n])=>n>=2).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([topic])=>topic).join(', ');
}
