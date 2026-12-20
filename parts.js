export function messages(text,limit=2000){
 const out=[];
 while(text.length>limit){
  const head=text.slice(0,limit);
  let cut=Math.max(head.lastIndexOf(' '),head.lastIndexOf('\n'))+1;
  if(cut<limit/2)cut=limit-(/[\uD800-\uDBFF]$/.test(head)?1:0);
  out.push(text.slice(0,cut));text=text.slice(cut);
 }
 if(text)out.push(text);
 return out;
}
export function speechParts(text,limit=62,clauses=false){
 const out=[];
 let line='';
 for(const word of text.trim().split(/\s+/)){
  if(line&&(line.length+word.length>=limit||/[.!?]$/.test(line)||clauses&&line.length>=40&&/[,;:]$/.test(line))){
   out.push(line);line='';
  }
  const parts=messages(word,limit);
  line+=(line?' ':'')+(parts.shift()||'');
  for(const part of parts){out.push(line);line=part}
 }
 if(line)out.push(line);
 return out.filter(x=>/[\p{L}\p{N}]/u.test(x));
}
export function staysInVoice(cmd){return cmd==='play'||cmd==='meme'||cmd==='funk'}
export async function waitForNext(s){
 await new Promise(resolve=>{
  let timer;
  s.wake=()=>{clearTimeout(timer);resolve()};
  if(!s.stay)timer=setTimeout(s.wake,s.lastCommand==='fala'?20000:15000);
 });
 s.wake=null;
 return !s.stop&&s.queue.length>0;
}
