export function group(member,options,initial){
 let slot=0;
 const users=new Map(),until=Date.now()+300000;
 function join(who,opts){
  if(users.has(who.id))return false;
  users.set(who.id,{slot:++slot,history:[],interests:opts.interests,style:opts.style,mode:opts.mode,allowed:opts.canListen||(()=>true)});
  return true;
 }
 join(member,options);
 const session={waiting:new Map(),revision:0,mode:options.callMode,until,users,join,initial,notice:options.notice,host:member.id,history:[],style:options.style,
  clear(){
   session.revision++;
   clearTimeout(session.next?.expire);session.next?.input.destroy();session.next=null;
   for(const item of session.waiting.values())item.cancel();
   users.clear();session.history=[];
  },
  leave(id){
   if(!users.delete(id))return;
   session.waiting.get(id)?.cancel();
   session.revision++;session.history=[];delete session.lastLine;delete session.lastAt;
   for(const p of users.values()){
    p.history=[];delete p.fallback;delete p.shared;delete p.number;delete p.target;delete p.city;
   }
   if(session.next?.id===id){clearTimeout(session.next.expire);session.next.input.destroy();session.next=null}
   if(session.current===id)session.interrupt?.();
  }
 };
 return session;
}

// Subscribe inside the speaking event so the first Opus packet is not lost.
// One short, in-memory turn per overlapping speaker. Never subscribe during playback.
export function overlaps(receiver,session,signal,valid,first,capture){
 const queue=session.waiting;
 if(!queue)return ()=>{};
 const start=id=>{
  const profile=session.users.get(id);
  if(id===first||queue.has(id)||queue.size>=2||signal.aborted||!valid()||!profile?.allowed()||Date.now()>=session.until)return;
  let input;
  try{input=receiver.subscribe(id)}catch{return}
  const ctrl=new AbortController();
  const live=()=>!ctrl.signal.aborted&&valid()&&Date.now()<session.until&&session.users.get(id)===profile&&profile.allowed();
  const cancel=()=>{
   clearTimeout(item.expire);
   signal.removeEventListener('abort',cancel);
   if(queue.get(id)===item)queue.delete(id);
   ctrl.abort();
   item.pcm=null;
  };
  const item={id,profile,cancel};
  queue.set(id,item);
  item.expire=setTimeout(cancel,Math.min(25000,session.until-Date.now()));
  item.expire.unref?.();
  signal.addEventListener('abort',cancel,{once:true});
  item.pcm=capture(input,ctrl.signal,live,{until:session.until}).catch(()=>null);
 };
 receiver.speaking.on('start',start);
 return ()=>receiver.speaking.off('start',start);
}
export function nextSpeaker(receiver,session,signal,valid,onFirst){
 for(const item of session.waiting?.values()||[]){
  if(!signal.aborted&&valid()&&Date.now()<session.until&&session.users.get(item.id)===item.profile&&item.profile.allowed()){
   session.waiting.delete(item.id);
   return Promise.resolve(item);
  }
  item.cancel();
 }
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
   try{
    const input=receiver.subscribe(id);
    resolve({id,input,profile:session.users.get(id),detach:onFirst?.(id)});
   }catch(e){reject(e)}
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
  // Never capture a sentence already in progress when playback ends.
 });
}
