export function group(member,options,initial){
 const users=new Map(),until=Date.now()+300000;
 function join(who,opts){
  if(users.has(who.id))return false;
  users.set(who.id,{history:[],style:opts.style,mode:opts.mode,allowed:opts.canListen||(()=>true)});
  return true;
 }
 join(member,options);
 const session={until,users,join,initial,notice:options.notice,host:member.id,history:[],style:options.style,
  leave(id){
   if(!users.delete(id))return;
   if(session.current===id)session.interrupt?.();
  }
 };
 return session;
}

// Subscribe inside the speaking event so the first Opus packet is not lost.
export function nextSpeaker(receiver,session,signal,valid){
 return new Promise((resolve,reject)=>{
  let done=false;
  const timer=setTimeout(()=>finish(),Math.max(0,session.until-Date.now()));
  const check=setInterval(()=>{if(!valid())finish()},1000);
  const finish=(id,error)=>{
   if(done)return;
   done=true;clearTimeout(timer);clearInterval(check);
   receiver.speaking.off('start',start);
   signal.removeEventListener('abort',abort);
   if(error)return reject(error);
   if(!id)return resolve();
   try{resolve({id,input:receiver.subscribe(id),profile:session.users.get(id)})}catch(e){reject(e)}
  };
  const abort=()=>finish();
  function start(id){
   if(!valid()||signal.aborted||Date.now()>=session.until)return finish();
   if(session.users.get(id)?.allowed())finish(id);
  }
  receiver.speaking.on('start',start);
  signal.addEventListener('abort',abort,{once:true});
  if(signal.aborted||!valid())return finish();
  for(const id of session.users.keys())if(receiver.speaking.users?.has(id)&&session.users.get(id).allowed()){start(id);break}
 });
}
