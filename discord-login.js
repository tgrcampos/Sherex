import {randomBytes,createHash} from 'node:crypto';
const random=()=>randomBytes(32).toString('base64url');
const client_id='1582932391008149706';
export function discordLogin(client,origin,allowed,issue,request=fetch){
 const tickets=new Map(),redirect_uri=origin+'/discord/callback';
 const api=async(path,opts)=>{
  const r=await request('https://discord.com/api/'+path,{...opts,signal:AbortSignal.timeout(7500)});
  if(!r.ok)throw Error('Discord');
  return r.json();
 };
 function servers(s){
  const rows=[];
  for(const id of s.ids){
   const g=client.guilds.cache.get(id);
   if(!g||!allowed(id,s.user)||g.available===false)continue;
   const rooms=[...g.channels.cache.values()].filter(c=>[0,5].includes(c.type)&&c.permissionsFor(g.members.me)?.has(['ViewChannel','SendMessages']))
    .sort((a,b)=>Number(b.id===g.systemChannelId)-Number(a.id===g.systemChannelId)||a.position-b.position)
    .map(c=>({id:c.id,name:c.name}));
   if(rooms.length)rows.push({id,name:g.name,rooms});
  }
  return rows.sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
 }
 return async(req,res,send)=>{
  const url=new URL(req.url,origin),p=url.pathname.replace(/^\/sherex(?=\/discord\/)/,''),q=url.searchParams;
  const stateParam=q.get('state')||'';
  const pendingName=state=>'__Host-sherex-'+state.slice(0,16);
  const callback=p==='/discord/callback'&&/^[\w-]{43}$/.test(stateParam);
  const cookieName=callback?pendingName(stateParam):'__Host-sherex';
  const key=req.headers.cookie?.split(/;\s*/).find(c=>c.startsWith(cookieName+'='))?.slice(cookieName.length+1);
  for(const [id,x] of tickets)if(x.exp<=Date.now())tickets.delete(id);
  const ticket=tickets.get(key);
  function save(data){
   if(!data?.state)tickets.delete(key);
   const id=data?random():'';
   if(data)tickets.set(id,{...data,exp:Date.now()+300000});
   const name=data?.state?pendingName(data.state):'__Host-sherex';
   res.setHeader('Set-Cookie',name+'='+id+'; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age='+(data?300:0));
  }
  function redirect(location='/#painel'){res.writeHead(303,{Location:location});res.end()}
  if(req.method==='GET'&&p==='/discord/login'){
   if(tickets.size>=3000||!client.isReady())return send(503);
   const state=random(),verifier=random();
   save({state,verifier});
   return redirect('https://discord.com/oauth2/authorize?'+new URLSearchParams({client_id,redirect_uri,response_type:'code',scope:'identify guilds',state,code_challenge_method:'S256',code_challenge:createHash('sha256').update(verifier).digest('base64url')}));
  }
  if(req.method==='GET'&&p==='/discord/callback'){
   if(!callback||!ticket?.state||ticket.state!==stateParam)return redirect('/#painel/expirado');
   tickets.delete(key);
   if(!q.get('code')){return redirect('/#painel/cancelado')}
   try{
    const {access_token}=await api('oauth2/token',{method:'POST',body:new URLSearchParams({client_id,redirect_uri,grant_type:'authorization_code',code:q.get('code'),code_verifier:ticket.verifier})});
    if(!access_token)throw Error();
    const opts={headers:{Authorization:'Bearer '+access_token}};
    const [me,groups]=await Promise.all([api('v10/users/@me',opts),api('v10/users/@me/guilds?limit=200',opts)]);
    if(!me.id||!Array.isArray(groups))throw Error();
    save({user:me.id,name:me.global_name||me.username,ids:groups.map(g=>g.id)});
    return redirect('/#painel/discord');
   }catch{return redirect('/#painel/erro')}
  }
  if(req.method!=='POST'||req.headers.origin!==origin)return send(403);
  if(!ticket?.user)return send(401);
  if(p==='/discord/cancel'){save(null);return send(204)}
  const list=servers(ticket);
  if(p==='/discord/servers')return send(200,JSON.stringify({name:ticket.name,servers:list}));
  const [,g,c]=p.match(/^\/discord\/select\/(\d+)\/(\d+)$/)||[];
  if(!list.find(row=>row.id===g)?.rooms.some(r=>r.id===c))return send(403);
  save(null);
  return send(200,JSON.stringify({code:issue(g,c,ticket.user)}));
 };
}
