export function group(member,options,initial){
 let slot=0;
 const users=new Map(),until=Date.now()+300000;
 function join(who,opts){
  if(users.has(who.id))return false;
  users.set(who.id,{slot:++slot,history:[],interests:opts.interests,style:opts.style,mode:opts.mode,allowed:opts.canListen||(()=>true)});
  return true;
 }
 join(member,options);
 const session={revision:0,mode:options.callMode,until,users,join,initial,notice:options.notice,host:member.id,history:[],style:options.style,
  clear(){
   session.revision++;
   clearTimeout(session.next?.expire);session.next?.input.destroy();session.next=null;
   users.clear();session.history=[];
  },
  leave(id){
   if(!users.delete(id))return;
   session.revision++;session.history=[];delete session.lastLine;delete session.lastAt;
   for(const p of users.values()){
    p.history=[];delete p.shared;delete p.number;delete p.target;delete p.city;
   }
   if(session.next?.id===id){clearTimeout(session.next.expire);session.next.input.destroy();session.next=null}
   if(session.current===id)session.interrupt?.();
  }
 };
 return session;
}

// Subscribe inside the speaking event so the first Opus packet is not lost.
export function nextSpeaker(receiver,session,signal,valid){
 if(session.next){
  const item=session.next;session.next=null;clearTimeout(item.expire);
  if(!signal.aborted&&valid()&&session.users.get(item.id)===item.profile&&item.profile.allowed()&&!item.input.destroyed)return Promise.resolve(item);
  item.input.destroy();
 }
 return new Promise((resolve,reject)=>{
  let done=false;
  const timer=setTimeout(()=>finish(),Math.max(0,session.until-Date.now()));
  const check=setInterval(()=>{if(!valid())finish()},1000);
  const finish=(id,error,summary)=>{
   if(done)return;
   done=true;session.requestSummary=null;clearTimeout(timer);clearInterval(check);
   receiver.speaking.off('start',start);
   signal.removeEventListener('abort',abort);
   if(error)return reject(error);
   if(!id)return resolve();
   if(summary)return resolve({id,summary:true,profile:session.users.get(id)});
   try{resolve({id,input:receiver.subscribe(id),profile:session.users.get(id)})}catch(e){reject(e)}
  };
  const abort=()=>finish();
  function start(id){
   if(!valid()||signal.aborted||Date.now()>=session.until)return finish();
   if(session.users.get(id)?.allowed())finish(id);
  }
  session.requestSummary=id=>{
   if(done||signal.aborted||!valid()||Date.now()>=session.until||!session.users.get(id)?.allowed())return false;
   finish(id,null,true);return true;
  };
  receiver.speaking.on('start',start);
  signal.addEventListener('abort',abort,{once:true});
  if(signal.aborted||!valid())return finish();
  for(const id of session.users.keys())if(receiver.speaking.users?.has(id)&&session.users.get(id).allowed()){start(id);break}
 });
}
