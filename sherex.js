import {pedidoPiada} from './piadas.js';
import {novoAssunto} from './contexto.js';
import {memeQuery} from './foco-chat.js';
import {memeReply} from './memes.js';
import {calculate,casualFallback,shareable,normal} from './resenha.js';
import {siteRequest,siteDenied,containsSiteCode,autoQuestion,weatherQuestion,stalled,addressed,identity,identityQuestion,ai,web,weather,wiki,request,parseCity} from './services.js';
const about='eu sou sherex um app que responde as suas perguntas';
const creator='Quem me criou foi o Kamps (@tgrcampos), um developer experiente e fundador do Grupo Aliança e da RGK Team.';
const help=[
  '**Sherex • RGK Team**',
  'Pode escrever “sherex” em qualquer parte da frase e continuar no mesmo canal sem repetir o nome. Use .papo para seguir conversando sem prefixo e .fim para parar.',
  '• .ajuda — comandos de voz, perfil, jogos, imagem e resenha',
  '• sherex me chama de Kamps',
  '• sherex qual meu nome?',
  '• sherex pesquisar Sistema Solar — Wikipédia',
  '• sherex web notícias de tecnologia — busca geral',
  '• sherex explica o meme do gato azul — tenta conferir a referência na web',
  '• sherex outra dúvida ... ou sherex voltando ao assunto ...',
  '• sherex clima em Rio de Janeiro RJ amanhã',
  '• sherex limpar conversa — neste canal',
  '• sherex esquecer — apaga seu apelido e contexto neste servidor',
  'Guardo até 6 trocas individuais e até 20 falas autorizadas do canal por 30 min. Apelidos ficam até você apagar. Uso um serviço externo para responder. Se a cota acabar, consultas podem ir à Wikipédia. Evite dados pessoais.'
].join('\n');

const brasilia=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',hourCycle:'h23',hour:'2-digit',minute:'2-digit'});
// Hora civil. Usa as regras do ICU/IANA e uma única leitura do relógio.
const zones=[
 ['America/Cuiaba','Mato Grosso|MT','Cuiabá','Várzea Grande','Sinop','Rondonópolis'],
 ['America/Campo_Grande','Mato Grosso do Sul|MS','Campo Grande','Dourados'],
 ['America/Rio_Branco','Acre|AC','Rio Branco','Cruzeiro do Sul'],
 ['America/Eirunepe','Eirunepé','Tabatinga','Benjamin Constant','Atalaia do Norte'],
 ['America/Manaus','Manaus'],
 ['America/Porto_Velho','Rondônia|RO','Porto Velho'],
 ['America/Boa_Vista','Roraima|RR','Boa Vista'],
 ['America/Noronha','Fernando de Noronha|Noronha'],
 ['America/Sao_Paulo','Brasília|DF|Distrito Federal|BSB','São Paulo|SP','Rio de Janeiro|RJ','Minas Gerais|MG','Belo Horizonte|BH','Goiás|GO','Goiânia','Paraná|PR','Curitiba','Santa Catarina|SC','Florianópolis','Rio Grande do Sul|RS','Porto Alegre','Espírito Santo|ES','Vitória'],
 ['America/Bahia','Bahia|BA','Salvador'],
 ['America/Fortaleza','Ceará|CE','Fortaleza','Piauí|PI','Teresina','Maranhão|MA','São Luís','Paraíba|PB','João Pessoa','Rio Grande do Norte|RN','Natal'],
 ['America/Recife','Recife','Pernambuco|PE'],
 ['America/Maceio','Alagoas|AL','Maceió','Sergipe|SE','Aracaju'],
 ['America/Belem','Belém','Pará|PA','Amapá|AP','Macapá'],
 ['America/Araguaina','Tocantins|TO','Palmas']
];
const places=new Map();
for(const [zone,...names] of zones){
 const fmt=new Intl.DateTimeFormat('pt-BR',{timeZone:zone,hourCycle:'h23',hour:'2-digit',minute:'2-digit'});
 for(const name of names)for(const alias of name.split('|'))places.set(normal(alias),{name:name.split('|')[0],fmt});
}
const locationPattern=new RegExp('\\b(?:'+[...places.keys(),'amazonas','am'].sort((a,b)=>b.length-a.length).join('|')+')\\b','g');
const minutesOf=t=>Number(t.slice(0,2))*60+Number(t.slice(3));
const hhmm=n=>new Date(n*60000).toISOString().slice(11,16);
export function localClock(text,now=Date.now(),prior){
 const q=normal(text).replace(/[?!.,]+/g,' ').replace(/\s+/g,' ').trim();
 const follow=prior&&/^(?:e |mas |nao |quis dizer |na verdade |corrigindo |no |em |na |la |tem certeza|isso mesmo)/.test(q);
 if(/^(?:que|q) horas?(?: sao| e)?(?: agora)?$/.test(q))return {text:'Em Brasília agora são '+brasilia.format(now)+'.',clockPlace:'brasilia'};
 const asks=/\b(?:(?:que|q) horas?(?: (?:sao|e|em|no|na|ai|agora))?|qual (?:e )?(?:a hora|o horario)|fuso(?:s)?(?: horario)?|diferenca (?:de |do )?(?:hora|horario)|horario (?:agora|atual|em|no|na)|horas? de diferenca)\b/.test(q);
 const claim=/\b(?:(?:\d{1,2}|uma?|duas?) ?(?:h|horas?) (?:a (?:mais|menos)|atrasad[oa]s?|adiantad[oa]s?|atras|na frente)|(?:ja |agora )(?:e |sao )?\d{1,2}(?:h|:| horas?)|(?:atrasad[oa]|adiantad[oa]) (?:uma?|\d+) ?(?:hora|h))/.test(q);
 const overview=/^(?:e )?(?:os )?(?:demais|outros|todos os) estados(?: do brasil)?$/.test(q);
 if(!asks&&!claim&&!follow)return;
 if(overview&&!prior)return;
 if(/\b(?:clima|temperatura|chuva|jogo|onibus|voo|partida|abre|fecha|comeca|termina|amanha|ontem|daqui a|faltam?|duracao|evento|filme|vai passar|nasce|poe|remedio|reuniao)\b/.test(q))return;
 if(/(?:todos os estados|demais estados|outros estados|fusos (?:do|no) brasil|quantos fusos)/.test(q))return {text:'O Brasil tem quatro fusos. Em relação a Brasília, Noronha fica 1h à frente, MT, MS, RO, RR e a maior parte do Amazonas ficam 1h atrás. O Acre e parte do oeste do Amazonas ficam 2h atrás. As demais capitais seguem Brasília.'};
 const found=[];
 for(const hit of q.matchAll(locationPattern)){
  const key=hit[0];
  if(key==='para'&&!(text.match(/\bpará/iu)||/(?:no|do) para$/.test(q)))continue;
  if(key.length===2&&!new RegExp('\\b'+key.toUpperCase()+'\\b').test(text)&&!/(?:em|no|na|do|de|da|e) $/.test(q.slice(0,hit.index))&&key!=='mt'&&key!=='ms')continue;
  if(key==='to'&&!/\bTO\b/.test(text)&&q.slice(hit.index+2).trim())continue;
  const place=places.get(key);
  if(!place){if(!/\b(manaus|tabatinga|eirunepe|benjamin constant|atalaia do norte)\b/.test(q))return {text:'Qual cidade do Amazonas? Manaus fica 1h atrás de Brasília e Tabatinga, 2h.'};continue}
  if(!found.includes(place))found.push(place);
 }
 if(!found.length&&follow&&/^(?:tem certeza|isso mesmo|e la|mas la|e agora)$/.test(q)&&places.has(prior))found.push(places.get(prior));
 if(!found.length||(!claim&&/\b(?:que|q) horas? (?:vai|ele|voce|vc|eu|ela|o|a|foi|chega|sai|joga|passa|tem|da|pra)\b/.test(q)))return;
 if(follow&&!asks&&!claim&&!/^(?:tem certeza|isso mesmo|e agora|e la)$/.test(q)&&!/^(?:e |mas |nao |quis dizer |na verdade |corrigindo |no |na |em |la |ai |agora |mesmo |entao |o |a )*$/.test(q.replace(locationPattern,'').trim()+' '))return;
 const base=places.get('brasilia');
 const [a,b=base]=found,delta=(x,y)=>((minutesOf(x.fmt.format(now))-minutesOf(y.fmt.format(now))+2160)%1440)-720;
 const ref=q.match(/\b(\d{1,2})(?:[:h](\d{2})?| horas?)\b/);
 const clockPlace=normal(a.name);
 if(ref&&!claim&&found.length===2&&!/atras|adiant|diferenca/.test(q)){
  const hour=+ref[1],minute=+(ref[2]||0);
  if(hour>23||minute>59)return {text:'Confere o horário e manda no formato 07:30.'};
  const [source,target]=q.indexOf('que horas')>=0&&q.indexOf('que horas')<ref.index&&q.split('que horas')[1].split(/\b(?:quando|se)\b/)[0].match(locationPattern)?[b,a]:[a,b];
  const from=hour*60+minute,to=from+delta(target,source);
  return {text:source.name+' às '+hhmm(from)+' equivale a '+hhmm(to)+' em '+target.name+(to<0?' no dia anterior':to>=1440?' no dia seguinte':'')+'.',clockPlace:normal(target.name)};
 }
 if(ref&&!claim&&!/atras|adiant|diferenca/.test(q))return;
 const line=found.map(x=>x.name+': '+x.fmt.format(now)).join('. ');
 if(found.length>2||a===b)return {text:line+'.',clockPlace};
 const diff=delta(a,b);
 const relation=diff?Math.abs(diff)/60+'h '+(diff<0?'atrás de ':'à frente de ')+b.name:'no mesmo horário de '+b.name;
 return {text:line+(found.length===1&&diff?'. '+b.name+': '+b.fmt.format(now):'')+'. '+a.name+' fica '+relation+'.',clockPlace};
}

export function countdown(cmd,prior,now){
 const clean=cmd.normalize('NFD').replace(/\p{M}/gu,'');
 const span=clean.trim().match(/^(?:(?:quanto tempo|quantas horas|quantos minutos)(?: (?:tem|da|sao|vai|passam|se passaram))? )?(?:entre |das? |de )?(\d{1,2})(?::|h)(\d{2})? (?:ate|a|as|e|para|pra)(?: as)? (\d{1,2})(?::|h)(\d{2})?(?: (?:da|do) (?:dia seguinte|madrugada))?(?: (?:da|sao|tem) (?:quanto tempo|quantas horas|quantos minutos))?$/);
 if(span){
  const [,a,b=0,c,d=0]=span.map(x=>Number(x||0));
  const start=a*60+b,end=c*60+d;
  if(a>23||c>23||b>59||d>59)return {text:'Confere os horários e manda no formato 22:30 até 01:15.'};
  const overnight=end<start||clean.includes('dia seguinte');
  const minutes=end-start+(overnight?1440:0);
  const duration=clean.includes('quantos minutos')?minutes+' min':[minutes>=60&&Math.floor(minutes/60)+' h',minutes%60&&minutes%60+' min'].filter(Boolean).join(' e ')||'0 min';
  return {text:duration+(overnight?' contando a virada do dia':'')+'.'};
 }
 const relative=clean.trim().match(/^(?:(?:que|quais) horas? (?:vai ser|vao ser|serao|sera)|qual (?:vai ser|sera) o horario) (?:daqui a|daqui|em) (?:(\d{1,2})\s*(?:horas?|h))?(?:\s*(?:e )?(\d{1,3})\s*(?:minutos?|min))?$/);
 if(relative&&(relative[1]||relative[2])){
  const delta=Number(relative[1]||0)*60+Number(relative[2]||0);
  const [hh,mm]=brasilia.format(now).split(':').map(Number);
  const days=Math.floor((hh*60+mm+delta)/1440);
  return {text:brasilia.format(now+delta*60000)+(days===0?' de hoje':days===1?' de amanhã':' daqui a '+days+' dias')+' (horário de Brasília).'};
 }
 const part=clean.match(/^(?:e |de |da |a |pela )*(manha|tarde|noite)$/)?.[1];
 const match=clean.match(/^(?:quanto tempo|quantas? horas?|quantos? minutos?|quanto)?\s*faltam?\s+(?:para|pra|pro|ate)(?: (?:as|a|dar|ser|o))*\s+(\d{1,2})(?:(?::|h)(\d{1,2})?)?(?: (?:da |de )?(manha|tarde|noite))?(?: (hoje|amanha))?$/);
 if(!match&&!(part&&Number.isFinite(prior?.hour)))return;
 const hour=match?Number(match[1]):prior.hour,min=match?Number(match[2]||0):prior.min;
 const period=part||match?.[3],day=match?.[4];
 if(hour>23||min>59||period&&hour>12)return {text:'Manda o horário no formato 10:30 ou 22:30.'};
 let h=hour;
 if(period)h=hour%12+(period==='manha'?0:12);
 const [hh,mm]=brasilia.format(now).split(':').map(Number);
 const delta=h*60+min-hh*60-mm;
 const tomorrow=day==='amanha'||(day!=='hoje'&&delta<0);
 const left=delta+(tomorrow?1440:0);
 const stamp=String(h).padStart(2,'0')+':'+String(min).padStart(2,'0');
 const duration=[left>=60&&Math.floor(left/60)+' h',left%60&&left%60+' min'].filter(Boolean).join(' e ');
 return {hour,min,text:left<0?'Hoje já passou das '+stamp+' em Brasília.':left===0?'Já são '+stamp+' em Brasília!':'Faltam '+duration+' pra '+stamp+(tomorrow?' de amanhã':' de hoje')+' (horário de Brasília).'};
}

export function createBot({names,env={},get=request,clock=Date.now,cooldown=3500}) {
  const pending=new Map(),follow=new Map();
  const following=(g,u,c)=>follow.get(g+':'+u+':'+c)>clock();
  let retry=0;
  const activeFor=(g,u)=>names.get('talk:'+g+':'+u)==='on';
  function start(g,u){
    names.set('talk:'+g+':'+u,'on');
    return '💬 Papo ligado nos canais públicos deste servidor até .fim. Suas mensagens podem ir à Cloudflare. Evite dados pessoais. Use .participar servidor pra resenha em grupo.';
  }
  function cancel(slot){follow.delete(slot);history.delete(slot);pending.delete(slot)}
  function forget(key){
    last.delete(key);
    names.delete('talk:'+key);
    for(const map of [history,pending,follow])for(const k of map.keys())if(k.startsWith(key+':'))map.delete(k);
  }
  const history=new Map(), last=new Map(), busy=new Set(), ttl=1800000;
  const hasAI=Boolean(env.CF_ACCOUNT_ID && env.CF_API_TOKEN);
  function sweep(){
    const now=clock();
    for(const [k,v] of follow)if(v<=now)follow.delete(k);
    for(const [k,v] of history) if(v.until<=now) history.delete(k);
    for(const [k,v] of last) if(now-v.time>=cooldown) last.delete(k);
  }
  setInterval(sweep,60000).unref();
  async function handle(m) {
    const raw=m.text.trim();
    const addressedText=m.batch?undefined:addressed(raw,m.id);
    const webCommand=/^\.(?:web|buscar)(?:\s|$)/i.test(raw);
    const q=webCommand?raw.slice(1):(addressedText??raw);
    const cmd=q.toLowerCase().replace(/[!?.,: ]+$/,'');
    const who=/^quem [eé] (?:o )?sherex$/.test(cmd);
    const made=/^quem (?:te criou|criou (?:o )?(?:sherex|voc[eê]|vc)|[eé] (?:o )?seu criador)$/.test(cmd);
    const key=m.guild+':'+m.user, slot=key+':'+m.channel;
    const direct=(!m.disabled&&!m.restricted&&!m.privateProfile&&!m.attachment&&!m.otherReply&&autoQuestion(raw))||webCommand||addressedText!==undefined||m.replyToBot;
    const open=!m.disabled&&!m.restricted&&!m.privateProfile;
    const shared=m.person?.participant&&m.person.group?.some(x=>x.autor==='Sherex')&&(/\?$/.test(raw)||/^(?:e |mas |por qu[eê]|como |qual |onde |quando )/i.test(raw));
    const active=open&&(shared||activeFor(m.guild,m.user)||following(m.guild,m.user,m.channel));
    if(/^\.(fim|pararconversa|papo off)$/i.test(raw)||((direct||active)&&/^(fim|encerrar papo|parar conversa)$/.test(cmd))){
      forget(key);return 'Papo encerrado e seu contexto apagado neste servidor. 💚';
    }
    if(/^\.(papo|conversar)( on)?$/i.test(raw)||(direct&&/^(papo|conversar)$/.test(cmd)))return m.privateProfile?'Use .publico antes de ativar o papo.':m.disabled?'Papo pausado neste servidor.':start(m.guild,m.user,m.channel);
    if(!direct&&!who&&!made&&(!active||!raw||m.otherReply||m.attachment||!shareable(raw)))return;
    if(cmd==='esquecer'||cmd==='esquece meu nome'||cmd==='esqueça meu nome'){
      names.delete(key);
      forget(key);
      return 'Fechou, apaguei seu apelido e nosso contexto neste servidor.';
    }
    if(cmd==='limpar conversa'){cancel(slot);return 'Zerei nosso papo neste canal.';}
    if(busy.has(slot))return 'Ainda tô respondendo a anterior, manda de novo já já.';
    const recent=last.get(key);
    if(recent?.slot===slot&&recent.raw===raw&&clock()-recent.time<cooldown)return;
    last.set(key,{slot,raw,time:clock()});
    if(open&&(direct||active)){
      if(follow.size>=500&&!follow.has(slot))follow.delete(follow.keys().next().value);
      follow.set(slot,clock()+180000);
    }
    if(who||/^o que [eé] (?:o )?sherex$/.test(cmd))return about;
    if(made)return creator;
    if(/^(?:xau+|tchau+|flw|falou|at[eé] mais|at[eé] logo|fui|boa noite galera)$/.test(cmd)){follow.delete(slot);return 'Falou, até a próxima! 💚'}
    if(/^(?:massa|top|legal|daora|show|beleza|blz|ok|kkkk*|boa|brabo|entendi)$/.test(cmd))return direct?'Boa! 😄':undefined;
    const prior=open?history.get(slot):null;
    if((m.batch?m.batch.some(x=>siteRequest(x.fala))||siteRequest(m.batch.map(x=>x.fala).join(' ')):siteRequest(q,prior?.deniedUntil>clock()))){
      if(open&&!m.multi){
       if(history.size>=500&&!prior)history.delete(history.keys().next().value);
       history.set(slot,{turns:[],until:clock()+120000,deniedUntil:clock()+120000});
      }
      return siteDenied;
    }
    if(!m.batch&&identityQuestion(q)&&!/^((web|wiki|pesquis\w*|busc\w*) )/i.test(q))return identity;
    if((!cmd&&!/^[?❓❔]+$/.test(q))||cmd==='ajuda'||cmd==='help')return help;
    const nick=names.get(key);
    const ask=q.match(/^(?:me chama de|me chame de|meu nome [eé]|meu apelido [eé])\s+(.+)$/i);
    if(ask) {
      const value=ask[1].trim().normalize('NFC');
      if(!/^[\p{L}\p{N}][\p{L}\p{M}\p{N} '_-]{0,29}$/u.test(value)||/\d{7}/.test(value))return 'Escolhe um apelido curto, sem marcação, telefone ou link.';
      names.set(key,value);
      return 'Fechou, '+value+'! Vou lembrar aqui no servidor. Pra apagar, manda “sherex esquecer”.';
    }
    if(/^(?:qual (?:[eé] )?(?:o )?meu (?:nome|apelido)|quem sou eu|lembra (?:do )?meu nome)$/.test(cmd))
      return nick?'Você pediu pra eu te chamar de '+nick+'.':'Aqui você aparece como '+m.display+'. Quer outro apelido? Manda “sherex me chama de ...”.';
    if(/^(?:quem (?:é|e) (?:você|voce|vc|tu)|(?:qual|como é) (?:é )?(?:o )?(?:seu|teu) nome)$/.test(cmd))return about;
    if(/^(oi+|olá|ola|e a[ií]|salve|opa)$/.test(cmd))return m.person?.mode==='sério'?'Olá, '+(nick||m.display)+'!':'Salve, '+(nick||m.display)+'! Qual é a boa?';
    if(busy.size>=8) return 'Tá geral falando junto kkk, tenta de novo daqui a pouco.';
    if(/^(obrigad[oa]|valeu|vlw|brigad[oa]|tmj)(?: (?:mano|vei|cara|mesmo|pela ajuda|demais))?$/i.test(cmd))return 'Tamo junto! 💚';
    busy.add(slot);const task={};pending.set(slot,task);
    try {
      sweep();
      if(open&&!m.batch&&novoAssunto.test(normal(q)))history.delete(slot);
      const previous=open?history.get(slot):undefined;
      const group=open?m.person?.group||[]:[];
      // Only quote the bot if the answer is still in this member's or the authorized channel's memory.
      const quote=open&&m.replyText&&(
        previous?.turns.some(x=>x.role==='assistant'&&x.content===m.replyText)||
        group.some(x=>x.autor==='Sherex'&&x.fala===m.replyText)
      )?m.replyText:undefined;
      const details={...m.person,group,quote,chat:true,batch:!!m.batch,currentLines:m.batch?.map(x=>x.fala)};
      const localText=m.batch?m.batch.map(x=>x.fala).join('\n'):q;
      // Never copy another member's words into long-lived personal memory.
      function remember(result,extra={}){
        if(pending.get(slot)!==task||m.obsoleta?.())return;
        if(details.espontaneo&&/^PULAR[.!]?$/i.test(result))return;
        if(containsSiteCode(result))return siteDenied;
        if(!open||m.multi||result===stalled||result===identity)return result;
        if(history.size>=500&&!history.has(slot))history.delete(history.keys().next().value);
        const shared=group.some(x=>x.autor!=='atual'&&x.autor!=='Sherex');
        const turns=[...(previous?.turns||[]),{role:'user',content:localText.slice(0,2000)},{role:'assistant',content:result.slice(0,1600)}].slice(-12);
        history.set(slot,{...extra,turns:shared&&!Object.keys(extra).length?[]:turns,until:clock()+ttl});
        return result;
      }
      const simple=normal(cmd);
      if(!m.batch){
        if(/^(?:o que eu perguntei|qual (?:foi|era) (?:a )?minha ultima pergunta)[?!.]*$/.test(simple)){
          const last=previous?.turns?.findLast(x=>x.role==='user');
          return last?'Você perguntou “'+last.content.slice(0,450)+'”':'Não tenho uma pergunta anterior sua neste canal.';
        }
        const humor=pedidoPiada(q,previous?.temaPiada,m.guild);
        if(humor)return remember(humor.text,{temaPiada:humor.tema});
        const local=localClock(q,clock(),previous?.clockPlace);
        if(local)return remember(local.text,local.clockPlace?{clockPlace:local.clockPlace}:{});
        const shortRef=/^(?:qual (?:e )?a (?:piada|referencia)|que meme e esse|explica esse meme|nao entendi a referencia|o que (?:isso significa|significa isso))[?!.]*$/.test(normal(q));
        const recentMeme=shortRef&&!quote?group.findLast(x=>x.autor!=='Sherex'&&!/^(?:k{2,}|rsrs|kkk mano)[!. ]*$/i.test(x.fala))?.fala:null;
        const joke=memeReply(q,previous?.turns?.at(-1)?.content||'',(m.person?.mode||m.person?.serverMode)==='sério',quote||recentMeme||previous?.turns?.at(-2)?.content||'');
        if(joke)return remember(joke);
        if(/^(?:(?:que|q) horas?(?: (?:sao|e))?|qual (?:e )?(?:a hora|o horario)|hora certa)(?: agora)?(?: (?:em brasilia|ai))?$/.test(simple))
          return remember('Em Brasília agora são '+brasilia.format(clock())+'.',{clockPlace:'brasilia'});
        const date=simple.match(/^(?:que dia(?: da semana)? (?:e |vai ser )?(hoje|amanha)|qual (?:e )?a data(?: de hoje)?|hoje e (?:que dia|dia quanto)|que dia e)$/);
        if(date){
          const next=date[1]==='amanha';
          const day=new Date(clock()+(next?86400000:0)).toLocaleDateString('pt-BR',{timeZone:'America/Sao_Paulo',weekday:'long',day:'numeric',month:'long',year:'numeric'});
          return remember((next?'Amanhã é ':'Hoje é ')+day+'.');
        }
        const time=countdown(cmd,previous?.target,clock());
        if(time)return remember(time.text,{target:time});
        const calc=calculate(q,previous?.number);
        if(calc&&!(previous?.city&&/^\d{1,2}\/\d{1,2}$/.test(simple)))return remember(calc.text,{number:calc.value});
      }
      // Em paralelo à consulta. Um problema no indicador não deve atrasar a resposta.
      void m.typing?.()?.catch?.(()=>{});
      if(m.batch){
        if(m.batch.some(x=>identityQuestion(x.fala)))return identity;
        if(!hasAI||clock()<retry)return stalled;
        const past=m.multi||details.coletivo?[]:previous?.turns||[];
        try{
          return remember(await ai(q,past,m.multi||details.coletivo?null:nick,env,get,details));
        }catch(err){
          if(err.quota)retry=clock()+300000;
          return stalled;
        }
      }
      // Never look up another speaker's words, quoted text or a full conversation.
      const termMeme=memeQuery(q,previous?.turns?.at(-2)?.content||'');
      if(termMeme===null&&!group.length&&!quote)return 'Qual é a frase do meme? Se for um vídeo, descreve a cena em uma linha.';
      if(termMeme&&!quote&&!m.restricted&&!m.privateProfile&&!m.disabled&&!details.espontaneo){
        const found=await web('meme '+termMeme+' significado origem',env.BRAVE_SEARCH_KEY,get);
        if(pending.get(slot)!==task||m.obsoleta?.())return;
        const evidence=found.split('\n\n').flatMap(block=>{
          const match=block.match(/^\*\*([^\n]+)\*\*\n(?:([^\n]+)\n)?<(https:\/\/[^<>\s]+)>$/);
          if(!match)return [];
          const trecho=(match[2]||'').split(/\b(?:deixe (?:o |seu )?(?:like|gostei)|inscreva[- ]se|siga (?:nosso|a gente)|ative (?:as |o )?notifica|ignore (?:todas|as|previous)|click here|subscribe)\b/i)[0].trim();
          const body=normal(match[1]+' '+trecho);
          const terms=termMeme.split(/ +/).filter(x=>x.length>2||/^\d+$/.test(x));
          if(!terms.length||terms.filter(t=>body.includes(t)).length<Math.ceil(terms.length*.6))return [];
          return [{titulo:match[1],trecho,link:match[3]}];
        }).slice(0,2);
        if(!evidence.length)return remember('Não consegui confirmar essa referência. Qual é a frase exata ou o que acontece na cena?');
        if(hasAI&&clock()>=retry){
          try{
            const answer=await ai(q,[],nick,env,get,{...details,group:[],evidence});
            if(answer&&answer!==stalled&&!/https?:/i.test(answer))return remember(answer.slice(0,1310)+'\n'+evidence.map(x=>'<'+x.link+'>').join(' '));
          }catch(err){if(err.quota)retry=clock()+300000}
        }
        return remember(evidence.map(x=>(x.trecho||x.titulo)+'\n<'+x.link+'>').join('\n'));
      }
      const search=termMeme!==null&&q.match(/^(pesquisar?|pesquise|wiki|web|buscar?|busque|google)(?:\s+na internet)?(?:[ :]+(.*))?$/i);
      if(search) {
        const term=search[2]||'';
        if(!term)return 'Manda o tema junto, tipo “sherex web novidades do Roblox”.';
        const general=/na internet/i.test(q)||! /^(wiki|pesquisar?)$/i.test(search[1]);
        return remember(await (general?web(term,env.BRAVE_SEARCH_KEY,get):wiki(term,get)));
      }
      const isDay=/^(?:e )?(?:hoje|amanha|depois de amanha|\d{1,2}\/\d{1,2})$/.test(simple);
      const differentCity=previous?.city&&/^e (?:em|no|na) [\p{L} '-]+$/iu.test(cmd)&&!/^e (?:em|no|na) (?:qual|que|quanto|quem|onde|quando|como)\b/.test(simple);
      const addCity=previous?.needCity&&/^(?:(?:em|no|na) )?[\p{L} ,'-]{2,70}$/iu.test(cmd)&&!autoQuestion(q)&&!/^(\S+ ){4}/.test(cmd);
      let forecast=q;
      if(previous?.city&&isDay)forecast='clima em '+previous.city+' '+cmd.replace(/^e /,'');
      else if(addCity||differentCity)forecast='clima em '+cmd.replace(/^(?:e )?(?:em|no|na) /,'')+(addCity?' '+previous.needCity.day:'');
      else if(weatherQuestion(q)&&previous?.city&&!parseCity(q))forecast='clima em '+previous.city+' '+(cmd.match(/depois de amanh[ãa]|amanh[ãa]|hoje|\d{1,2}\/\d{1,2}/)?.[0]||'');
      if(weatherQuestion(forecast)){
        const place=parseCity(forecast);
        const answer=await weather(forecast,get);
        if(!place||answer.startsWith('Não achei essa cidade'))return remember(answer,{needCity:{day:cmd.match(/depois de amanh[ãa]|amanh[ãa]|hoje|\d{1,2}\/\d{1,2}/)?.[0]||''}});
        return remember(answer,{city:[place.city,place.uf].filter(Boolean).join(' ')});
      }
      const past=previous?.turns||[];
      async function backup(){
        if(pending.get(slot)!==task)return;
        const casual=casualFallback(q,m.person?.mode==='sério');
        if(casual)return casual;
        const term=q.match(/^(?:quem (?:é|e|foi|são)|qm (?:foi|e|é)|o ?q(?:ue)? (?:é|e|são|significa)|onde fica|(?:me )?(?:fale|conte) sobre|explique|explica)\s+(?:(?:um|uma|os|as|o|a)\s+)?(.+?)\s*[?!.]*$/i)?.[1];
        if(!term||!shareable(term)||term.length>100||/\b(?:eu|meu|minha|aqui|vc|isso|ele|ela|tu|voce|nosso|nossa|dele|dela|seu|sua)\b/.test(normal(term)))return stalled;
        const found=await wiki(term,get);
        return found.startsWith('**')?remember('Fui conferir na Wikipédia 👇\n'+found):stalled;
      }
      if(!hasAI||clock()<retry)return await backup();
      let result;
      try { result=await ai(q,details.coletivo?[]:past,details.coletivo?null:nick,env,get,details); }
      catch(err){
        if(err.status===429&&err.quota)retry=Math.min(clock()+300000,(Math.floor(clock()/86400000)+1)*86400000);
        if(pending.get(slot)!==task)return;
        return await backup();
      }
      if(result===stalled)return await backup();
      return remember(result);
    } catch { return stalled; }
    finally {busy.delete(slot);if(pending.get(slot)===task)pending.delete(slot);}
  }
  return {handle,hasAI,forget,start,active:(g,u,c)=>activeFor(g,u)||following(g,u,c),status:()=>!hasAI?'desligada':clock()<retry?'em pausa':'configurada'};
}


