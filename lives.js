const base={twitch:'https://www.twitch.tv/',kick:'https://kick.com/'};
export function streamer(platform,arg){
 const match=arg.trim().toLowerCase().match(/^(?:https?:\/\/)?(?:www\.|m\.)?(twitch\.tv|kick\.com)\/([a-z0-9_-]{1,30})\/?(?:[?#].*)?$/);
 if(match&&match[1]!== (platform==='kick'?'kick.com':'twitch.tv'))return;
 const name=match?.[2]||arg.trim().toLowerCase().replace(/^@/,'');
 if((platform==='kick'?/^[a-z0-9_-]{1,25}$/:/^[a-z0-9_]{1,25}$/).test(name)&&!['videos','directory','settings','clips','search'].includes(name))return name;
}
export async function liveInfo(site,name){
 const url=site==='kick'?'https://kick.com/api/v2/channels/'+name:'https://api.ivr.fi/v2/twitch/user?login='+name;
 const res=await fetch(url,{signal:AbortSignal.timeout(8000),redirect:'error'});
 if(!res.ok)throw Error('fonte '+res.status);
 const obj=await res.json(),user=site==='kick'?obj:obj?.[0];
 if(!user||(user.slug||user.login)?.toLowerCase()!==name)throw Error('canal');
 const live=site==='kick'?user.livestream:user.stream;
 if(live===undefined)throw Error('formato');
 if(!live)return null;
 return {id:String(live.id||live.startedAt||live.created_at||'live'),title:String(live.title||live.session_title||'').replace(/[<>@*_~\x60\r\n]/g,' ').slice(0,160)};
}
export function alerts(client,db,source=liveInfo){
 db.exec("CREATE TABLE IF NOT EXISTS sx_lives(g TEXT,c TEXT,site TEXT,name TEXT,last TEXT DEFAULT '',PRIMARY KEY(g,c,site,name))");
 const cols=db.prepare("PRAGMA table_info(sx_lives)").all();
 for(const [field,initial] of [['enabled',1],['ping',0]])if(!cols.some(x=>x.name===field))db.exec('ALTER TABLE sx_lives ADD COLUMN '+field+' INTEGER NOT NULL DEFAULT '+initial);
 if(!cols.some(x=>x.name==='notified'))db.exec("ALTER TABLE sx_lives ADD COLUMN notified TEXT NOT NULL DEFAULT ''");
 const list=db.prepare('SELECT * FROM sx_lives'),set=db.prepare('UPDATE sx_lives SET last=?,notified=? WHERE g=? AND c=? AND site=? AND name=?');
 const exists=db.prepare('SELECT last,enabled,ping,notified FROM sx_lives WHERE g=? AND c=? AND site=? AND name=?');
 let busy=false;
 async function run(){
  if(busy)return;
  busy=true;
  try{
   const cache=new Map();
   const pending=list.all().values();
   async function poll(){
    for(const {g,c,site,name,enabled} of pending){
     if(!enabled)continue;
     const channel=client.guilds.cache.get(g)?.channels.cache.get(c);
     if(!channel)continue;
     const k=site+'/'+name;
     try{
      if(!cache.has(k))cache.set(k,source(site,name));
      const status=await cache.get(k),row=exists.get(g,c,site,name);
      if(!row?.enabled||!status&&!row.last||status?.id===row.last)continue;
      // A single offline sample must not cause another ping for the same broadcast.
      if(status&&status.id!=='live'&&status.id===row.notified){
       set.run(status.id,status.id,g,c,site,name);continue;
      }
      const ping=!!row.ping&&channel.permissionsFor(client.guilds.cache.get(g).members.me)?.has('MentionEveryone');
      if(status)await channel.send({content:(ping?'@everyone ':'')+'🔴 **'+name+'** entrou ao vivo na '+(site==='kick'?'Kick':'Twitch')+'!\n'+(status.title?status.title+'\n':'')+base[site]+name,allowedMentions:{parse:ping?['everyone']:[]}});
      set.run(status?.id||'',status?.id||row.last,g,c,site,name);
     }catch(e){console.warn('Alerta '+site+' indisponível '+(e.code||e.name))}
    }
   }
   await Promise.all([poll(),poll(),poll()]);
  }finally{busy=false}
 }
 client.once('clientReady',()=>{void run();setInterval(run,90000).unref()});
 async function command(m,site,arg){
  const g=m.guildId,c=m.channelId;
  if(!m.channel.permissionsFor(m.member)?.has('ManageChannels'))return 'Só quem gerencia o canal pode configurar alertas.';
  const toggle=arg.match(/^(ativar|pausar|everyone|silencioso)\s+(.+)$/i);
  if(toggle){
   const action=toggle[1].toLowerCase(),target=streamer(site,toggle[2]);
   if(!target||!exists.get(g,c,site,target))return 'Cadastre o canal primeiro.';
   if(action==='everyone'&&(!m.channel.permissionsFor(m.member)?.has('MentionEveryone')||!m.channel.permissionsFor(m.guild.members.me)?.has('MentionEveryone')))return 'Você e o bot precisam poder mencionar todos.';
   change(g,c,site,target,action);
   return 'Alerta atualizado • '+target+' · '+action;
  }
  if(!arg||arg==='listar')return list.all().filter(x=>x.g===g&&x.c===c&&x.site===site).map(x=>base[site]+x.name+' · '+(!x.enabled?'pausado':x.ping?'avisa todos':'sem menção')).join('\n').slice(0,1800)||'Use .'+site+' link-do-canal para avisar aqui.';
  const remove=/^(?:remover|off)\s+/i.test(arg),name=streamer(site,arg.replace(/^(?:remover|off)\s+/i,''));
  if(!name)return 'Manda o link do canal da '+site+'.';
  if(remove)return db.prepare('DELETE FROM sx_lives WHERE g=? AND c=? AND site=? AND name=?').run(g,c,site,name).changes?'Alerta removido.':'Esse canal não está cadastrado.';
  if(!m.channel.permissionsFor(m.guild.members.me)?.has(['ViewChannel','SendMessages']))return 'Preciso poder enviar mensagens neste canal.';
  const current=exists.get(g,c,site,name);
  if(current)return current.enabled?'Esse alerta já está ativo aqui.':'Alerta pausado. Use .'+site+' ativar '+name;
  try{await source(site,name)}catch{return 'Não consegui verificar esse canal. Confere o link ou tenta de novo em instantes.'}
  const ping=!!m.member?.id&&m.channel.permissionsFor(m.member).has('MentionEveryone')&&m.channel.permissionsFor(m.guild.members.me).has('MentionEveryone');
  db.prepare('INSERT OR IGNORE INTO sx_lives(g,c,site,name,ping) VALUES(?,?,?,?,?)').run(g,c,site,name,Number(ping));
  void run();
  return '🔔 Vou avisar '+(ping?'todos aqui ':'aqui sem menção ')+'quando '+name+' entrar ao vivo. Para remover, use .'+site+' remover '+name;
 }
 function change(g,c,site,name,action){
  if(!exists.get(g,c,site,name))return false;
  if(action==='remover')return !!db.prepare('DELETE FROM sx_lives WHERE g=? AND c=? AND site=? AND name=?').run(g,c,site,name).changes;
  const field=['ativar','pausar'].includes(action)?'enabled':['everyone','silencioso'].includes(action)?'ping':null;
  if(!field)return false;
  db.prepare('UPDATE sx_lives SET '+field+'=? WHERE g=? AND c=? AND site=? AND name=?').run(Number(['ativar','everyone'].includes(action)),g,c,site,name);
  return true;
 }
 function rows(g,c){return db.prepare('SELECT site,name,enabled,ping,last FROM sx_lives WHERE g=? AND c=? ORDER BY site,name').all(g,c).map(({site,name,enabled,ping,last})=>({site,name,enabled:!!enabled,ping:!!ping,live:!!last&&!!enabled}))}
 async function panel(g,c,site,name,action,ping){
  if(!['kick','twitch'].includes(site)||streamer(site,name)!==name)return false;
  if(action!=='add'&&action!=='addping')return change(g,c,site,name,action);
  if(exists.get(g,c,site,name))return false;
  await source(site,name);
  const added=db.prepare('INSERT OR IGNORE INTO sx_lives(g,c,site,name,ping) VALUES(?,?,?,?,?)').run(g,c,site,name,Number(ping&&action==='addping')).changes;
  if(added)void run();
  return !!added;
 }
 return {run,command,rows,panel};
}
