export function duration(ms=0){
 const seconds=Math.floor(ms/1000);
 return [Math.floor(seconds/3600)+'h',Math.floor(seconds/60)%60+'min',seconds%60+'s'].join(' ');
}
export function trophies(v,founder=false){
 return [
 ['Primeiro papo','1 mensagem',v.msg,1],
 ['Tagarela','100 mensagens',v.msg,100],
 ['Voz da galera','1 hora em call',v.ms,3600000],
 ['Veterano','500 XP',v.xp,500],
 ['Enturmado','3 amigos',v.socialBadge?3:v.friends?.length,3],
 ['Colecionador','5 favoritos',v.collector?5:v.favorites?.length,5],
 ['Lenda da call','24 horas em call',v.ms,86400000],
 ['Ícone do Sherex','2.000 XP',v.xp,2000]
 ].map(([title,goal,value,target],i)=>({title,goal,earned:founder||(value||0)>=target,id:i+1}));
}
export function favorite(item){
 const {cmd,arg,track,effect}=item;
 if(track)return {cmd:'play',arg,track,label:track.name.split('\n')[0]};
 if(cmd==='funk'||cmd==='israel')return {cmd,arg:'',label:cmd==='funk'?'Sherex Funk':'Hava Nagila'};
 if(effect?.slug)return {cmd:'mi',arg:'https://www.myinstants.com/pt/instant/'+effect.slug+'/',label:effect.slug.replace(/[-_]+/g,' ')};
 if(effect?.soundId)return {cmd:'mi',arg:'',soundId:effect.soundId,label:'Mesa de som • '+effect.soundId.slice(-6)};
 if(effect?.custom)return {cmd:'custom',arg:effect.custom,label:'Som do servidor • '+effect.custom.slice(-6)};
 const pad=cmd==='pad'?arg:effect?.file?.match(/^meme(\d+)\.ogg$/)?.[1];
 if(pad)return {cmd:'pad',arg:pad,label:'Efeito '+pad};
}
export function favorites(u,arg,last,save){
 const list=u.favorites||[];
 const hint='Use .favoritar depois de tocar um som, .favoritos 1 pra repetir ou .favoritos remover 1.';
 if(!arg)return '**⭐ Meus favoritos**\n'+list.map((x,i)=>(i+1)+'. '+x.label.replace(/[@<>*_~|]/g,'').slice(0,55)).join('\n')+'\n'+hint;
 if(/^(salvar|adicionar)$/i.test(arg)){
  if(!last)return 'Toque uma música ou meme primeiro.';
  const key=x=>x.track?.url||x.track?.file||x.soundId||x.cmd+':'+x.arg;
  if(list.some(x=>key(x)===key(last)))return 'Esse som já está nos favoritos.';
  if(list.length>=20)return 'Lista cheia. Use .favoritos remover 1.';
  u.favorites=[...list,last];save();
  return '⭐ Salvei! Toque com .favoritos '+u.favorites.length;
 }
 const match=arg.match(/^(?:(remover|tocar) )?(\d+)$/i);
 const i=Number(match?.[2])-1;
 if(!list[i])return hint;
 if(match[1]?.toLowerCase()==='remover'){
  list.splice(i,1);save();return 'Removi dos favoritos.';
 }
 return list[i];
}
