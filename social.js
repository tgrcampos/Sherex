const categories={xp:'XP',msg:'mensagens',semana:'XP semanal',mes:'XP mensal',ms:'voz'};
export function overtake(id,before,after,others,period,voiceOnly=false){
 const gains=[];
 for(const field of voiceOnly?['ms']:['xp','msg','semana','mes']){
  const score=x=>field in period?(x[field]?.stamp===period[field]?x[field].xp:0):(x[field]||0);
  const prev=score(before),next=score(after);
  if(next<=prev||prev<=0)continue;
  let above=0,passed=0,who;
  for(const x of others.values()){
   if(x.hidden||x.id===id)continue;
   const n=score(x);
   if(n>=next)above++;
   else if(n>=prev){passed++;who=x.id}
  }
  if(passed)gains.push({name:categories[field],rank:above+1,passed,who});
 }
 if(!gains.length)return;
 const best=gains[0];
 const target=best.passed===1?'<@'+best.who+'>':best.passed+' pessoas';
 return '🏁 <@'+id+'> passou '+target+' e chegou a **#'+best.rank+'** em **'+best.name+'**!'+
  (gains.length>1?' Também subiu em '+gains.slice(1).map(x=>x.name+' (#'+x.rank+')').join(', ')+'.':'');
}
export function opening(list,now){
 const fresh=list.filter(x=>x.time>now-120000).slice(-6);
 if(fresh.length<4||new Set(fresh.map(x=>x.id)).size<2)return;
 if(fresh.some(x=>/luto|morreu|falec|depress|suic[ií]|ass[eé]dio|doente|hospital|abus[oó]|viol[eê]ncia|senha|endere[cç]o|desabafo|ansiedade|briga/i.test(x.text)))return;
 const last=fresh.at(-1).text;
 if(!/k{3,}|haha|rsrs|😂|🤣|jogar|bora|partida|ranked|rankeada|clutch|lag|squad|meme|resenha|zoeira|algu[eé]m topa|quem vai|duvido|amassou|carregou|partiu|deu bom|deu ruim|clipa|tiltei|joga muito/i.test(last))return;
 return fresh;
}
