let lastCount,lastState;
const $ = s => document.querySelector(s);
    const form = $('#loginForm');
    const msg = $('#msg');
    const controls = $('#controls');
    const codeInput = $('#code');
    const charCount = $('#charCount');
    const toggleCode = $('#toggleCode');
    const exitBtn = $('#exit');
    const audioMsg = $('#audioMsg');
    const stopAllBtn = $('#stopAll');
    const volSlider = $('#volume');
    const volVal = $('#volVal');
    const toastEl = $('#toast');
    const demoArts = {
      quiz:  '/site-demo-quiz.jpg',
      forca: '/demo-forca.jpg',
      stop:  '/demo-stop.jpg',
      loja:  '/demo-loja.jpg'
    };

    let token = '',sessionTimer,sessionVersion=0;
    let demoMode = false;
    let playing = -1;
    let bag = [];
    let last = -1;
    let toastTimer = null;

    const demoData = {
      guild: 'Sherex • Demo',canPing:true,lives:[{site:'twitch',name:'canal_demo',enabled:true,ping:true},{site:'kick',name:'sherex_demo',enabled:false,ping:false}],
      members: 248,
      memory: 142,
      latency: 38,
      online: true,
      master: true,
      channel: 'resenha-geral',
      auto: 'resenha-geral',
      bday: 'aniversarios',
      state: { management: true, talk: true, notices: true, voice: true, fun: true, pause: false, auto: true, bday: true },
      log: [
        { time: Date.now() - 3600000, event: 'Voz na call ativada' },
        { time: Date.now() - 7200000, event: 'Ranking semanal atualizado' }
      ]
    };

    const soundList = [
      { name: 'Buzina DJ', tag: 'SOM 01', emoji: '📣' },
      { name: 'Mola maluca', tag: 'SOM 02', emoji: '🌀' },
      { name: 'Disco riscado', tag: 'SOM 03', emoji: '💿' },
      { name: 'Censurado', tag: 'SOM 04', emoji: '🤐' },
      { name: 'Caixa cheia', tag: 'SOM 05', emoji: '🪙' },
      { name: 'Buzina de palhaço', tag: 'SOM 06', emoji: '🤡' },
      { name: 'Impacto grave', tag: 'SOM 07', emoji: '💥' },
      { name: 'Subiu de nível', tag: 'SOM 08', emoji: '🎮' },
      { name: 'Alerta', tag: 'SOM 09', emoji: '🚨' },
      { name: 'Deu ruim', tag: 'SOM 10', emoji: '🫠' },
      { name: 'Laser retrô', tag: 'SOM 11', emoji: '👾' },
      { name: 'Ba dum tss', tag: 'SOM 12', emoji: '🥁' }
    ];

    const external = [
      'https://www.myinstants.com/pt/instant/efeito-pi-censura-82327/',
      'https://www.myinstants.com/pt/instant/disco-arranhado-efeito-sonoro/',
      'https://www.myinstants.com/pt/instant/buzina-dj-67503/',
      'https://www.myinstants.com/pt/instant/mola-boina-boing-24631/',
      'https://www.myinstants.com/pt/instant/buzina-de-palhaco-efeito-sonoro-completo-94247/',
      'https://www.myinstants.com/pt/instant/zoeira-efeito-caixa-registradora-60469/',
      'https://www.myinstants.com/pt/instant/efeito-sonoro-alerta-76179/'
    ];

    let picks = [], buttons = [], signature = '', currentSounds = [];
    const audio = new Audio();
    audio.volume = 0.65;

    function showToast(text) {
      toastEl.textContent = t(text);
      toastEl.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { toastEl.classList.remove('show'); toastEl.textContent = ''; }, 2600);
    }

    function setMsg(text, isError = false) {
      msg.textContent = t(text);
      msg.classList.toggle('is-error', isError);
    }

    let favs = new Set();
    let soundFilter = 'all';
    try { favs = new Set(JSON.parse(localStorage.getItem('sherex_favs') || '[]')); } catch {}
    function saveFavs() { try { localStorage.setItem('sherex_favs', JSON.stringify([...favs])); } catch {} }

    function renderSounds(list, live) {
      currentSounds = list;
      bag = [];
      last = -1;
      $('#sounds').replaceChildren();
      const shown = soundFilter === 'fav' ? list.filter(item => favs.has(item.slug || item.name)) : list;
      $('#chartCount').textContent = soundFilter === 'fav'
        ? shown.length + choose(' favorito(s)',' favorite(s)',' favorito(s)')
        : (live ? list.length + choose(' sons em alta',' trending sounds',' sonidos populares') : t('Ranking indisponível · sons locais'));
      $('#random').disabled = !shown.length;
      buttons = list.map((item, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'sound-pad';
        b.setAttribute('aria-label', 'Tocar ' + item.name);
        b.innerHTML =
          '<i class="pad-icon" aria-hidden="true">▶</i>' +
          '<span class="pad-info"><span class="pad-name"></span><span class="pad-tag"></span></span>' +
          '<span class="eq" aria-hidden="true"><span></span><span></span><span></span></span>';
        b.querySelector('.pad-name').textContent = (item.emoji ? item.emoji + ' ' : '') + item.name;
        b.querySelector('.pad-tag').textContent = item.tag;
        b.title = item.name;
        b.addEventListener('click', () => play(i));

        const wrap = document.createElement('div');
        wrap.className = 'sound-pad-wrap';
        if (soundFilter === 'fav' && !favs.has(item.slug || item.name)) wrap.hidden = true;
        const fb = document.createElement('button');
        fb.type = 'button';
        fb.className = 'fav-btn' + (favs.has(item.slug || item.name) ? ' is-fav' : '');
        fb.textContent = favs.has(item.slug || item.name) ? '★' : '☆';
        fb.setAttribute('aria-label', 'Favoritar ' + item.name);
        fb.addEventListener('click', e => {
          e.stopPropagation();
          const fk = item.slug || item.name; if (favs.has(fk)) favs.delete(fk); else favs.add(fk);
          saveFavs();
          renderSounds(currentSounds, Boolean(signature));
        });
        if(playing===i){b.classList.add('playing');b.querySelector('.pad-icon').textContent='■'}
        wrap.append(b, fb);
        $('#sounds').append(wrap);
        return b;
      });
      if(!shown.length)$('#sounds').textContent='Marque um som com a estrela para vê-lo aqui.';
    }

    $('#filterAll').addEventListener('click', () => {
      soundFilter = 'all';
      $('#filterAll').setAttribute('aria-pressed', 'true');
      $('#filterFav').setAttribute('aria-pressed', 'false');
      renderSounds(currentSounds, Boolean(signature));
    });
    $('#filterFav').addEventListener('click', () => {
      soundFilter = 'fav';
      $('#filterAll').setAttribute('aria-pressed', 'false');
      $('#filterFav').setAttribute('aria-pressed', 'true');
      renderSounds(currentSounds, Boolean(signature));
    });

    async function updateBrazil() {
      try {
        const r = await fetch('/ranking-sons');
        if (!r.ok) throw new Error('offline');
        const list = await r.json();
        const valid = list.filter(x => typeof x.name === 'string' && /^[a-z0-9_-]{1,180}$/i.test(x.slug));
        if (!valid.length) throw new Error('sem ranking');
        if (signature === JSON.stringify(valid)) return;
        if (playing !== -1) {
          audio.addEventListener('pause', () => setTimeout(updateBrazil, 0), { once: true });
          return;
        }
        signature = JSON.stringify(valid);
        external.splice(0, external.length, ...valid.map(x => 'https://www.myinstants.com/pt/instant/' + x.slug + '/'));
        picks = [];
        renderSounds(valid.map((x, i) => ({
          name: x.name,
          src: '/previa/' + x.slug + '.mp3',
          slug: x.slug,
          tag: 'BRASIL / ' + String(i + 1).padStart(2, '0')
        })), true);
      } catch {
        if (!buttons.length) renderSounds(soundList, false);
      }
    }

    updateBrazil();
    setInterval(updateBrazil, 300000);

    $('#instant').addEventListener('click', () => {
      if (!picks.length) picks = external.filter(s => s !== $('#instant').href);
      const [url] = picks.splice(Math.floor(Math.random() * picks.length), 1);
      $('#instant').href = url;
    });

    function stop() {
      if (playing >= 0 && buttons[playing]) {
        buttons[playing].classList.remove('playing');
        buttons[playing].querySelector('.pad-icon').textContent = '▶';
      }
      playing = -1;
      stopAllBtn.hidden = true;
      $('#soundProgress').hidden = true;
      $('#soundBarFill').style.width = '0%';
      audio.pause();
      audioMsg.textContent = '';
    }

    audio.addEventListener('ended', stop);
    audio.addEventListener('timeupdate', () => {
      const t = Math.min(12, audio.currentTime || 0);
      $('#soundBarFill').style.width = ((t / 12) * 100) + '%';
      $('#soundTime').textContent = '0:' + String(Math.floor(t)).padStart(2, '0') + ' / 0:12';
      if (audio.currentTime >= 12 && playing >= 0) stop();
    });

    function play(i) {
      const same = playing === i;
      stop();
      if (same) return;
      last = playing = i;
      audio.src = currentSounds[i].src || '/som/' + (i + 1);
      audioMsg.textContent = 'Tocando • ' + currentSounds[i].name;
      buttons[i].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      buttons[i].classList.add('playing');
      buttons[i].querySelector('.pad-icon').textContent = '■';
      stopAllBtn.hidden = false;
      $('#soundProgress').hidden = false;
      $('#soundTime').textContent = '0:00 / 0:12';
      audio.play().catch(() => {
        if (playing === i) {
          stop();
          audioMsg.textContent = t('Esse som está indisponível. Tente outro.');
        }
      });
    }

    stopAllBtn.addEventListener('click', stop);

    $('#random').addEventListener('click', () => {
      if (!currentSounds.length) return;
      if (!bag.length) bag = currentSounds.map((_, i) => i).filter(i=>!buttons[i].parentElement.hidden);
      if(!bag.length)return;
      let pool = bag.filter(i => i !== last);
      if (!pool.length) pool = bag;
      const i = pool[Math.floor(Math.random() * pool.length)];
      bag.splice(bag.indexOf(i), 1);
      if (i === playing) stop();
      play(i);
    });

    volSlider.addEventListener('input', () => {
      const v = Number(volSlider.value);
      audio.volume = v / 100;
      volVal.textContent = v + '%';
    });

    codeInput.addEventListener('input', () => {
      const t = codeInput.value.trim();
      charCount.textContent = t.length + '/20';
      charCount.classList.toggle('ready', /^[0-9a-f]{20}$/i.test(t));
    });

    toggleCode.addEventListener('click', () => {
      const h = codeInput.type === 'password';
      codeInput.type = h ? 'text' : 'password';
      toggleCode.textContent = h ? '🙈' : '👁';
      toggleCode.setAttribute('aria-label', h ? 'Ocultar código' : 'Mostrar código');
    });

    let sectionName='modules';
    function clearSession() {
      clearTimeout(sessionTimer);
      sessionVersion++;
      sectionName='modules';
      lastState=null;
      myRanks=null;$('#rankGuild').value='all';$('#rankGuild option[value=mine]').hidden=true;loadRanking();
      token = '';
      demoMode = false;
      form.hidden = false;
      exitBtn.hidden = true;
      controls.replaceChildren();
    }

    const metaControls = {
      management: { title: 'Configuração pelo dono do servidor', icon: '🛠️' },
      talk:       { title: 'Papo sem prefixo', icon: '💬' },
      notices:    { title: 'Avisos de ultrapassagem', icon: '🏁' },
      voice:      { title: 'Voz na call', icon: '🎙️' },
      fun:        { title: 'Jogos e resenha manual', icon: '🎮' },
      pause:      { title: 'Ranking e XP', icon: '🏆' },
      auto:       { title: 'Resenha automática', icon: '💬' },
      bday:       { title: 'Aniversários', icon: '🎂' }
    };

    let metric='msg';
    async function renderDirectory(){
      const box=document.createElement('section');
      box.className='liveDesk';
      box.style.cssText='grid-column:1/-1;max-width:100%;min-width:0';
      controls.append(box);
      const title=document.createElement('h3');
      title.textContent=choose('Carregando…','Loading…','Cargando…');box.append(title);
      const session=token;
      try{
        const res=await fetch('/directory',{method:'POST',headers:{Authorization:'Bearer '+session},signal:AbortSignal.timeout(9000)});
        if(!box.isConnected||session!==token)return;
        if(res.status===401||res.status===403){clearSession();return}
        if(!res.ok)throw Error();
        const {servers,remaining}=await res.json();
        if(!box.isConnected||session!==token)return;
        const expire=setTimeout(()=>{if(box.isConnected&&session===token)clearSession()},Math.max(0,remaining));
        const hide=()=>{clearTimeout(expire);box.replaceChildren()};
        const watcher=new MutationObserver(()=>{if(!box.isConnected){hide();watcher.disconnect()}});
        watcher.observe(controls,{childList:true});
        title.textContent=choose('Somente você','Only you','Solo tú')+'  ·  '+servers.length+' '+choose('servidores','servers','servidores');
        const help=document.createElement('p');
        help.textContent=choose('Abra seu servidor ou entre com um convite disponível. Sem convite, peça acesso à equipe do servidor.','Open a server or join with an available invite. Otherwise ask its staff.','Abre un servidor o entra con una invitación disponible.');
        const search=document.createElement('input');
        search.type='search';search.placeholder=choose('Buscar servidor','Find a server','Buscar servidor');
        search.setAttribute('aria-label',search.placeholder);
        search.style.cssText='width:100%;margin:14px 0;border:1px solid #464e78;background:#111426;color:white;padding:12px;border-radius:12px';
        const list=document.createElement('div');
        list.style.cssText='max-height:410px;overflow:auto;display:grid;gap:8px';
        const filter=document.createElement('button');
        filter.type='button';filter.setAttribute('aria-pressed','false');
        const count=servers.filter(x=>x.invite).length;
        filter.textContent=choose('Com convite','With invite','Con invitación')+' · '+count;
        filter.style.cssText='margin:12px 0 0;cursor:pointer;border-radius:20px;background:#252c47;color:#cdd7ff;padding:8px 14px;border:1px solid #3e4972';
        filter.onclick=()=>{const selected=filter.getAttribute('aria-pressed')!=='true';filter.setAttribute('aria-pressed',String(selected));filter.style.background=selected?'#4856ce':'#252c47';draw()};
        box.append(help,filter,search,list);
        const draw=()=>{
          list.replaceChildren();
          const term=search.value.trim().toLowerCase();
          for(const row of servers.filter(x=>(filter.getAttribute('aria-pressed')==='false'||x.invite)&&(x.name.toLowerCase().includes(term)||x.id.includes(term)))){
            const a=document.createElement('a');
            a.href='https://discord.com/channels/'+row.id;a.target='_blank';a.rel='noopener noreferrer';
            a.style.cssText='display:flex;align-items:center;gap:12px;padding:15px;background:#191e36;border:1px solid #343c64;border-radius:13px;color:white;overflow-wrap:anywhere';
            const name=document.createElement('strong');name.textContent=row.name;
            const total=document.createElement('span');
            total.style.cssText='margin-left:auto;font-size:13px;color:#a6b5ff;flex-shrink:0';
            total.textContent=(row.available?row.members.toLocaleString()+choose(' membros',' members',' miembros'):choose('Indisponível','Unavailable','No disponible'))+'  ↗';
            const item=document.createElement('div');
            item.style.cssText='display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:12px;background:linear-gradient(110deg,#1d2341,#121625);border-radius:14px;border:1px solid #343c64';
            const badge=document.createElement('span');
            badge.textContent=Array.from(row.name.trim())[0]?.toUpperCase()||'#';
            badge.style.cssText='width:40px;line-height:40px;text-align:center;background:#36417d;border-radius:13px;font-weight:800;color:white';
            a.style.cssText='display:grid;min-width:100px;flex:1;gap:3px;overflow-wrap:anywhere;color:#fff';
            total.style.marginLeft='0';total.textContent=total.textContent.replace('  ↗','')+' · '+choose('Abrir','Open','Abrir')+' ↗';
            a.append(name,total);
            const action=document.createElement(row.invite?'a':'span');
            action.style.cssText='font-size:13px;border-radius:10px;padding:9px 12px;font-weight:700;'+(row.invite?'background:#57f287;color:#102818':'color:#b0b9d5;background:#252b40');
            action.textContent=row.invite?choose('Entrar ↗','Join ↗','Entrar ↗'):choose('Sem convite','No invite','Sin invitación');
            if(row.invite){action.href=row.invite;action.target='_blank';action.rel='noopener noreferrer'}
            item.append(badge,a,action);list.append(item);
          }
          if(!list.childElementCount)list.textContent=choose('Nenhum servidor encontrado.','No servers found.','No hay resultados.');
        };
        search.oninput=draw;draw();
      }catch{title.textContent=choose('Falha ao carregar. Clique em Atualizar.','Could not load. Click Refresh.','No se pudo cargar. Pulsa Actualizar.')}
    }
    function renderStats(d){
      const days=demoMode?[48,80,64,112,95,143,96].map((msg,i)=>({msg,cmd:[15,24,20,30,28,33,25][i],min:msg*4,blocked:i%3,d:new Date(Date.now()-(6-i)*86400000).toISOString().slice(0,10)})):d.activity||[];
      const box=document.createElement('section');
      box.className='sxWeek';
      const node=(parent,tag,text,css='')=>{
        const el=document.createElement(tag);el.textContent=text;el.style.cssText=css;parent.append(el);return el;
      };
      box.style.cssText='grid-column:1/-1;min-width:0;background:linear-gradient(130deg,#191d38,#101321 65%);padding:clamp(12px,3vw,24px);border:1px solid #353b60;border-radius:20px;color:white';
      controls.append(box);
      node(box,'strong',choose('Últimos 7 dias','Last 7 days','Últimos 7 días')+'  ·  UTC−3','font-size:17px');
      const tiles=node(box,'div','','display:grid;grid-template-columns:repeat(auto-fit,minmax(min(124px,44%),1fr));gap:8px;margin:16px 0 22px');
      const labels={msg:choose('Mensagens','Messages','Mensajes'),cmd:choose('Comandos','Commands','Comandos'),min:choose('Min em call','Voice min','Min en voz'),blocked:choose('Filtradas','Filtered','Filtradas')};
      for(const [key,title] of Object.entries(labels)){
        const on=key===metric;
        const button=node(tiles,'button','','text-align:left;display:block;height:auto;cursor:pointer;border-radius:13px;padding:12px;background:'+(on?'#292f63':'#111426')+';color:#fff;border:1px solid '+(on?'#8590ff':'#303451'));
        button.type='button';button.setAttribute('aria-pressed',String(on));
        node(button,'span',title,'font-size:12px;color:#c8cfef');
        node(button,'strong',days.reduce((n,x)=>n+x[key],0).toLocaleString(),'display:block;font-size:23px;margin-top:4px');
        button.onclick=()=>{metric=key;render(d);controls.querySelector('.sxWeek [aria-pressed=true]')?.focus({preventScroll:true})};
      }
      const graph=node(box,'div','','display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px;background:repeating-linear-gradient(to top,transparent 0 39px,#ffffff0e 39px 40px);border-bottom:1px solid #454b72');
      graph.setAttribute('role','group');graph.setAttribute('aria-label',labels[metric]);
      const max=Math.max(1,...days.map(x=>x[metric]));
      for(const row of days){
        const col=node(graph,'div','','display:flex;flex-direction:column;align-items:center;justify-content:flex-end;min-height:162px;gap:5px');
        const value=row[metric],today=row===days.at(-1);
        col.title=row.d+' · '+value+' '+labels[metric];
        node(col,'span',value>=10000?(value/1000).toFixed(1)+'k':String(value),'font:600 clamp(9px,1.8vw,12px) monospace;color:'+(today?'#57F287':'#dde2ff'));
        node(col,'div','','width:65%;max-width:44px;height:'+(value?Math.max(4,125*value/max):1)+'px;border-radius:6px 6px 0 0;background:'+(today?'linear-gradient(#57F287,#318975)':'linear-gradient(#959dff,#5865F2)'));
      }
      const axis=node(box,'div','','display:grid;grid-template-columns:repeat(7,1fr);text-align:center;color:#b5bddb;font-size:11px;margin:9px 0 18px');
      for(const row of days)node(axis,'span',row.d.slice(5).split('-').reverse().join('/'));
      node(box,'p',choose('Chat público e minutos por participante desde a ativação. Hoje em verde.','Public chat and participant minutes since activation. Today in green.','Chat público y minutos por participante desde la activación. Hoy en verde.'),'color:#bac2de;font-size:12px;line-height:1.5');
      const flag=on=>on?' ● ON':' ○ OFF';
      node(box,'div',choose('Proteção','Protection','Protección')+flag(d.guard)+'     ·     Autocall'+flag(d.autocall),'color:#b6c2ff;margin-top:10px;font-size:13px');
    }
    function renderLives(d){
      const make=(tag,cls,text)=>{
        const el=document.createElement(tag);
        el.className=cls;
        if(text)el.textContent=text;
        return el;
      };
      const section=make('section','liveDesk');
      const channels=d.lives||[];
      const active=channels.filter(x=>x.enabled).length;
      const title=make('div','liveHead');
      title.append(make('h3','',choose('Alertas de live','Live alerts','Alertas en vivo')),make('span','liveCount',active+' / '+channels.length));
      section.append(title,make('p','liveHint',choose('Avisos em #','Alerts in #','Avisos en #')+d.channel+choose(' · Verificação a cada 90 s',' · Checked every 90s',' · Cada 90 s')));
      const add=make('form','liveAdd'),platform=make('select',''),field=make('input','');
      platform.setAttribute('aria-label',choose('Plataforma','Platform','Plataforma'));
      for(const name of ['Twitch','Kick'])platform.add(new Option(name,name.toLowerCase()));
      field.placeholder=choose('Link ou nome do canal','Channel name or URL','Enlace o nombre del canal');
      field.setAttribute('aria-label',field.placeholder);field.maxLength=200;field.required=true;
      const send=make('button','liveSubmit',choose('+ Cadastrar','+ Add','+ Añadir'));
      const label=make('label','livePing'),ping=make('input','');
      ping.type='checkbox';ping.checked=!!d.canPing;ping.disabled=!d.canPing;
      label.append(ping,document.createTextNode(choose('Avisar ','Notify ','Avisar a ')+'@everyone'));
      add.append(platform,field,send,label);
      if(!d.canPing)add.append(make('small','liveHint',choose('É preciso poder mencionar todos neste canal.','Mention Everyone permission required.','Se requiere permiso para mencionar a todos.')));
      const err=make('span','liveError');err.role='alert';
      section.append(add,err);
      const act=(site,name,action)=>{
        if(!demoMode)return api('/lives/'+site+'/'+name+'/'+action);
        const old=channels.find(x=>x.site===site&&x.name===name);
        if(action==='remover')channels.splice(channels.indexOf(old),1);
        else if(old){
          if(['ativar','pausar'].includes(action))old.enabled=action==='ativar';
          else old.ping=action==='everyone';
        }else channels.push({name,site,enabled:true,ping:action==='addping'});
        render(d);
      };
      add.onsubmit=e=>{
        e.preventDefault();
        const text=field.value.trim().toLowerCase();
        const m=text.match(/^(?:(?:https?:\/\/)?(?:www\.|m\.)?(twitch\.tv|kick\.com)\/)?@?([a-z0-9_-]{1,25})\/?(?:[?#].*)?$/);
        if(!m){err.textContent=choose('Confira o nome ou link.','Check the name or link.','Comprueba el nombre o enlace.');return}
        const site=m[1]?m[1].split('.')[0]:platform.value;
        if(channels.some(x=>x.site===site&&x.name===m[2])){err.textContent=choose('Já cadastrado.','Already added.','Ya registrado.');return}
        act(site,m[2],ping.checked?'addping':'add');
      };
      for(const x of channels){
        const row=make('div','liveEntry');
        const user=make('div','liveIdentity');
        user.append(make('span','liveBrand '+x.site,x.site==='kick'?'KICK':'Twitch'),make('b','',x.name));
        const state=make('small',x.enabled?'liveOn':'',!x.enabled?choose('Pausado','Paused','En pausa'):x.live?choose('Ao vivo','Live','En vivo'):choose('Ativo','Active','Activo'));
        row.append(user,state);
        function control(text,action,pressed){
          const b=make('button','',text);b.type='button';
          b.setAttribute('aria-label',text+' · '+x.name);
          if(pressed!==undefined)b.setAttribute('aria-pressed',String(pressed));
          if(action==='everyone'&&!d.canPing)b.hidden=true;
          b.onclick=()=>{
            if(action==='remover'&&!confirm(choose('Remover o alerta de ','Remove alert for ','¿Eliminar alerta de ')+x.name+'?'))return;
            act(x.site,x.name,action)
          };
          row.append(b);
        }
        control('@everyone',x.ping?'silencioso':'everyone',x.ping);
        control(x.enabled?choose('Pausar','Pause','Pausar'):choose('Ativar','Enable','Activar'),x.enabled?'pausar':'ativar');
        control(choose('Remover','Remove','Eliminar'),'remover');
        section.append(row);
      }
      if(!channels.length)section.append(make('p','liveHint',choose('Nenhum streamer cadastrado neste canal.','No streamers in this channel yet.','Sin streamers en este canal.')));
      controls.append(section);
    }

    function render(d) {
      lastState=d;
      if(d.ranks){myRanks=d.ranks;const opt=$('#rankGuild option[value=mine]');opt.textContent=d.guild;opt.hidden=false;loadRanking()}
      controls.replaceChildren();
      form.hidden = true;
      exitBtn.hidden = false;
      const entries = Object.entries(metaControls).filter(([key]) => key !== 'management' || d.master);
      const activeCount = entries.filter(([k]) => Boolean(d.state[k])).length;

      const banner = document.createElement('div');
      banner.className = 'server-banner';
      const info = document.createElement('p');
      info.id = 'status';
      info.textContent = d.guild + ' · ' + d.members + choose(' membros · ',' members · ',' miembros · ') + d.memory + ' MB' + (d.latency >= 0 ? ' · ' + d.latency + ' ms' : '');

      const badges = document.createElement('div');
      badges.className = 'status-badges';
      const sb = document.createElement('span');
      sb.className = 'badge-online' + (d.online ? '' : ' reconn');
      sb.textContent = d.online ? '● Online' : '◌ Reconectando';
      const cb = document.createElement('span');
      cb.className = 'badge-count';
      cb.textContent = activeCount + '/' + entries.length + choose(' ativos',' active',' activos');
      badges.append(sb, cb);
      if (demoMode) {
        const db = document.createElement('span');
        db.className = 'badge-demo';
        db.textContent = 'DEMO';
        badges.append(db);
      }
      banner.append(info, badges);
      controls.append(banner);
      const nav=document.createElement('div');
      nav.className='panelNav';
      const sections=[['modules',choose('Módulos','Modules','Módulos')],['live',choose('Lives','Streams','Directos')+' · '+(d.lives||[]).length],['stats',choose('Estatísticas','Stats','Estadísticas')],['log',choose('Atividade','Activity','Actividad')]];
      sections.splice(1,0,['dj','Sherex DJ'],['probes',choose('Desempenho','Performance','Rendimiento')]);
      if(d.master&&!demoMode)sections.push(['directory',choose('Servidores','Servers','Servidores')]);
      for(const [value,text] of sections){
        const b=document.createElement('button');b.type='button';b.textContent=text;
        b.setAttribute('aria-pressed',String(value===sectionName));
        b.onclick=()=>{sectionName=value;render(d)};
        nav.append(b);
      }
      const reload=document.createElement('button');reload.type='button';reload.textContent=choose('↻ Atualizar','↻ Refresh','↻ Actualizar');
      reload.onclick=()=>demoMode?render(d):api('/state');
      nav.append(reload);
      controls.append(nav);
      if(sectionName==='directory'&&d.master&&!demoMode){void renderDirectory();return}
      if(sectionName==='dj'){openDeck();return}
      if(sectionName==='probes'){renderMetrics(d);return}
      if(sectionName==='stats'){renderStats(d);return}
      if(sectionName==='live'){renderLives(d);return}
      if(sectionName==='log'){
        const box=document.createElement('div');box.className='panelHistory';
        for(const note of d.log||[]){
          const row=document.createElement('div'),at=document.createElement('time'),label=document.createElement('span');
          const [k,state]=note.event.split(' ');
          const info=metaControls[k];
          label.textContent=info?t(info.title)+' · '+t(state==='on'?'Ligado':'Desligado'):note.event;
          at.textContent=new Date(note.time).toLocaleString(document.documentElement.lang,{dateStyle:'short',timeStyle:'short'});
          row.append(label,at);box.append(row);
        }
        if(!box.childElementCount)box.textContent=choose('Nenhuma alteração recente.','No recent changes.','Sin cambios recientes.');
        controls.append(box);return;
      }

      const list = document.createElement('div');
      list.className = 'controls-list';
      for (const [key, cfg] of entries) {
        const on = Boolean(d.state[key]);
        const row = document.createElement('div');
        row.className = 'item' + (on ? ' is-on' : '');
        const left = document.createElement('div');
        left.className = 'item-left';
        const ico = document.createElement('span');
        ico.className = 'item-ico';
        ico.setAttribute('aria-hidden', 'true');
        ico.textContent = cfg.icon;
        const tw = document.createElement('div');
        const nm = document.createElement('div');
        nm.className = 'item-name';
        nm.textContent = t(cfg.title);
        tw.append(nm);
        if (key === 'management') {
          const note = document.createElement('div');
          note.className = 'item-sub';
          note.textContent = t('Libera .gestao e .configurar só para o dono deste servidor.');
          tw.append(note);
        }
        if (key === 'auto' || key === 'bday') {
          const sub = document.createElement('div');
          sub.className = 'item-sub';
          sub.textContent = on ? (d[key] === 'canais com participantes' ? t('Todos os canais com adesão') : '#' + d[key]) : 'Ativar em #' + d.channel;
          tw.append(sub);
        }
        left.append(ico, tw);

        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'switch-btn' + (on ? ' on' : '');
        b.setAttribute('aria-label', t(cfg.title));
        b.setAttribute('aria-pressed', String(on));
        b.innerHTML = '<span>' + (on ? t('Ligado') : t('Desligado')) + '</span><span class="knob" aria-hidden="true"></span>';
        b.addEventListener('click', () => {
          if (demoMode) {
            demoData.state[key] = !on;
            render(demoData);
            setMsg('Alteração salva (modo demo).');
            showToast(t(cfg.title) + ': ' + (demoData.state[key] ? t('Ligado') : t('Desligado')));
          } else {
            api('/set/' + key + '/' + Number(!on));
          }
        });
        row.append(left, b);
        list.append(row);
      }
      controls.append(list);

    }

    async function api(url, auth = token) {
      const version=sessionVersion;
      const bs = document.querySelectorAll('#loginForm button, #controls button, #exit');
      bs.forEach(b => { b.disabled = true; });
      setMsg('Conectando…');
      try {
        const r = await fetch(url, {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + auth },
          signal: AbortSignal.timeout(9000)
        });
        if(version!==sessionVersion)return;
        if (url === '/logout') {
          clearSession();
          setMsg('Sessão encerrada.');
          showToast('Sessão encerrada.');
          return;
        }
        if (r.status === 401) {
          clearSession();
          setMsg('Código inválido ou expirado. Gere outro em .painel ou .gestao.', true);
          return;
        }
        if(!r.ok&&url.startsWith('/lives/')){setMsg(choose('Confira o canal, a permissão e o nome do streamer.','Check the channel, permissions and streamer name.','Comprueba el canal, los permisos y el nombre.'),true);return}
        if (!r.ok) throw new Error();
        const d = await r.json();
        if(version!==sessionVersion)return;
        if (d.token){
          token=d.token;
          clearTimeout(sessionTimer);
          sessionTimer=setTimeout(()=>{
            if(version!==sessionVersion)return;
            clearSession();
            setMsg(choose('Sessão expirada. Entre de novo.','Session expired. Sign in again.','Sesión caducada. Vuelve a entrar.'),true);
          },d.remaining??1800000);
        }
        render(d);
        if(url==='/state'){setMsg(choose('Painel atualizado.','Dashboard refreshed.','Panel actualizado.'));return}
        setMsg(url === '/login' ? 'Sessão de 30 minutos iniciada.' : 'Alteração salva no Sherex.');
        if (url !== '/login') showToast('Alteração salva no Sherex.');
      } catch {
        if(version!==sessionVersion)return;
        if(url==='/logout')clearSession();
        setMsg('Sem confirmação do servidor. Confira o painel no Discord.', true);
      } finally {
        bs.forEach(b => { b.disabled = false; });
      }
    }

    form.addEventListener('submit', e => {
      e.preventDefault();
      const c = codeInput.value.trim().toLowerCase();
      codeInput.value = '';
      charCount.textContent = '0/20';
      charCount.classList.remove('ready');
      if (/^[0-9a-f]{20}$/.test(c)) {
        demoMode = false;
        api('/login', c);
      } else {
        setMsg('Use somente o código privado de 20 caracteres do painel.', true);
      }
    });

    exitBtn.addEventListener('click', () => {
      if (demoMode) {
        clearSession();
        setMsg('Modo demo encerrado.');
      } else {
        api('/logout');
      }
    });

    $('#demoBtn').addEventListener('click', () => {
      demoMode = true;
      render(demoData);
      setMsg('Modo demonstração ativo — clique nos interruptores para testar.');
      showToast('Modo demo ativado!');
    });

    const guide = {
      'Conversa': [
        ['/sherex', 'Pergunte ao Sherex no Discord'],
        ['.pararconversa', 'Encerre o papo como em .fim'],
        ['sherex limpar conversa','Zere o contexto deste canal'],
        ['.papo', 'Converse nos canais públicos até .fim'],
        ['.fim', 'Encerre e apague seu papo no servidor'],
        ['.modo gamer', 'Escolha gamer, sério ou resenha'],
        ['sherex me chama de Leo', 'Defina seu apelido no servidor'],
        ['sherex esquecer', 'Apague seu apelido e contexto'],
        ['.traduzir inglês boa noite', 'Traduza um texto curto']
      ],
      'Pesquisa': [
        ['/clima','Informe uma cidade e consulte a previsão'],
        ['.web jogos de hoje','Pesquise na web e veja até três fontes'],
        ['.buscar notícias','Atalho para .web'],
        ['sherex web Discord', 'Pesquise na web e veja até três fontes'],
        ['sherex pesquisar Júpiter', 'Pesquise na Wikipédia'],
        ['sherex clima em Recife amanhã', 'Confira a previsão do tempo'],
        ['.imagem descreva a cena', 'Anexe uma imagem de até 2 MB'],
        ['.participar', 'Autorize a resenha neste canal'],
        ['.participar servidor', 'Autorize resenhas e resumos nos canais públicos'],
        ['.resumo', 'Resuma o papo autorizado do canal'],
        ['.sairresenha', 'Revogue a participação']
      ],
      'Voz': [
        ['.ouvir', 'Conversa por até 5 minutos. Experimente .ouvir gamer ou .ouvir debate'],
        ['.podcast', 'Comece uma entrevista na call com .podcast tema'],
        ['.resumocall', 'Ouça um resumo das perguntas e respostas da sessão'],
        ['.fala Salve, galera!', 'Leia um texto na call'],
        ['.voz', 'Voz do Sherex • .voz off revoga a autorização'],
        ['.volume 80', 'Ajuste sua voz neural de 10 a 100%'],
        ['.velocidade 75', 'Padrão de 75% • ajuste até 125% com /velocidade'],
        ['.soundboard', 'Escolha um dos 12 efeitos'],
        ['.call', 'Toque a gravação original do Sherex. Use .call silencio para entrar sem som'],
        ['.usherex', 'Toque o áudio curto “O app que tira print e grava tela” na call'],
        ['.volumedj','Defina o volume das próximas músicas online de 10 a 100'],
        ['.playlist','Liste músicas favoritas'],
        ['.playlist tocar','Toque as favoritas em sequência na sua call'],
        ['.fontes','Veja as plataformas de música e vídeo compatíveis'],
        ['.play Blinding Lights', 'Busque por nome ou anexe áudio e vídeo de até 45 MB'],
        ['.play Mds | Kawe','Combine o título com o nome do artista'],
        ['.play youtube (título) (canal)','Tente o áudio de um vídeo na call ou cole o link'],
        ['.play https://open.spotify.com/track/0QglpM23kl9ldvVdoYNZwF','Identifique uma música do Spotify e busque uma versão disponível'],
        ['.agora','Veja a faixa atual e a próxima'],
        ['.misturar','Embaralhe as músicas da fila'],
        ['.fila','Veja as próximas músicas'],
        ['.fila 2','Consulte a segunda página da fila'],
        ['.removerfila 2','Retire seu pedido pela posição na fila'],
        ['.pausar','Pause sua música por até dois minutos'],
        ['.continuar','Retome a faixa pausada'],
        ['.pular','Avance para a próxima música'],
        ['.buscarplay música','Busque no Spotify e YouTube por nome ou link. Abra a faixa no app ou navegador.'],
        ['.buscarplay spotify Mds Kawe', 'Procure a faixa no Spotify'],
        ['.buscarplay youtube (título) (canal)', 'Busque no YouTube ou use .play com o link para abrir o player no site'],
        ['.israel', 'Toque Hava Nagila na call'],
        ['.play arquivo (Moonlight Sonata) (Carlos Carty)', 'Busque músicas e vídeos no Internet Archive por título e autor'],
        ['.funk', 'Toque a música e fique na call'],
        ['.meme', 'Toque um som em alta e fique na call até .sair'],
        ['.mi', 'Sorteie ou cole um link de botão do Myinstants'],
        ['.mi risada', 'Procure na coleção online ou na mesa do Discord'],
        ['.efeitos', 'Abra o Myinstants Brasil'],
        ['.addmeme', 'Fundador • anexe um MP3 autorizado de até 12 s'],
        ['.meusmemes', 'Fundador • veja os códigos dos sons'],
        ['.removermeme', 'Fundador • informe o código do som'],
        ['.susto', 'Toque um efeito surpresa'],
        ['.parar', 'Interrompa o áudio atual'],
        ['.sair', 'Saia da call e limpe a fila']
      ],
      'Jogos': [
        ['.velha @amigo','Desafie alguém no jogo da velha'],
        ['.conecta @amigo','Alinhe quatro peças para vencer'],
        ['.placar','Veja os dez melhores da Arena'],
        ['.pescaria','Pesque até oito vezes ao dia e ganhe moedas'],
        ['.aquario','Veja sua coleção de sete espécies'],
        ['.pet','Confira a evolução do seu companheiro'],
        ['.pet alimentar','Troque cinco moedas por quatro pontos de evolução'],
        ['.21','Chegue perto de 21 sem passar. Use .21 pedir ou .21 parar'],
        ['.fofoca','Solte uma notícia fictícia da resenha'],
        ['.duelo @amigo','Desafie um amigo para o jogo da velha'],
        ['.pulso','Combine cores e números. Use .pulso entrar ou .pulso iniciar'],
        ['.pixel','Pinte com .pixel verde A1 B2 e marque o vencedor com .pixel ponto @pessoa'],
        ['.torneio','Quiz em grupo de cinco rodadas. Use .torneio A para responder'],
        ['.temporada','Pódio mensal com moedas e moldura solar'],
        ['.visual','Personalize banner, moldura e brilho do título do perfil'],
        ['.jogos','Abra o menu de jogos'],
        ['.dica','Peça uma pista no quiz ou na forca'],
        ['.resposta A','Envie seu palpite no quiz'],
        ['.letra a','Tente uma letra ou a palavra inteira'],
        ['.quiz geo','Escolha geo, ciencia ou contas'],
        ['.forca gamer','Escolha gamer, comida ou bichos'],
        ['.batalha md5','Vença três rodadas para ganhar a série'],
        ['.quiz', 'Responda direto no chat em até 90 segundos'],
        ['.forca', 'Adivinhe com .letra a'],
        ['.stop', 'Envie os cinco números no chat em até 60 segundos'],
        ['.casar @amigo', 'Faça um convite fictício com aceite'],
        ['.divorciar', 'Desfaça a dupla'],
        ['.ship @A @B', 'Combine dois amigos'],
        ['.qi @A', 'Confira um resultado fictício'],
        ['.impostor','Descubra quem não recebeu a palavra secreta'],
        ['.karaoke','Cante na call e vote pelo número do participante'],
        ['.adivinhemusica','Ouça a melodia e escolha o título em 45 segundos'],
        ['.roast','Receba uma zoeira sobre você'],
        ['.tribunal','Vote em um dilema com três veredictos'],
        ['.times 2', 'Divida sua call em equipes'],
        ['.batalha', 'Pedra, papel ou tesoura. Vence quem fizer dois pontos'],
        ['.expor', 'Receba uma fofoca fictícia'],
        ['.imitar bom dia', 'Mude o estilo da frase'],
        ...['piada', 'verdade', 'desafio', 'frase', 'conselho', 'desculpa'].map(x => ['.' + x, 'Sorteie uma opção de resenha'])
      ],
      'Perfil': [
        ['.conquista 1','Mostre uma conquista'],
        ['.perfil', 'Veja seu cartão'],
        ['.diario', 'Resgate 25 moedas por dia'],
        ['.missao', 'Ganhe 30 moedas com duas vitórias'],
        ['.loja', 'Veja os títulos disponíveis'],
        ['.comprar 1', 'Compre um título com moedas do jogo'],
        ['.equipar 1', 'Exiba o título no perfil'],
        ['.coins', 'Veja o saldo'],
        ['.ranking semana', 'Veja o top semanal ou use mes'],
        ['.retrospectiva', 'Confira sua atividade'],
        ['.conquistas', 'Veja seus cards e escolha um pelo número'],
        ['.rankcall', 'Top 10 de tempo em call no servidor'],
        ['.favoritar', 'Salve o último som que você pediu na call'],
        ['.favoritos', 'Use .favoritos 1 para tocar ou .favoritos remover 1'],
        ['.personalidade gamer', 'Gestores podem escolher resenha, sério ou gamer para o servidor'],
        ['.medalhas', 'Veja conquistas'],
        ['.bio Curto jogar', 'Edite a descrição pública'],
        ['.privado', 'Apague o perfil e pause a contagem'],
        ['.publico', 'Reative o perfil'],
        ['.preferencia Gosto de RPG', 'Personalize as respostas'],
        ['.amigo @A', 'Adicione ou remova alguém'],
        ['.amigos', 'Confira sua lista'],
        ['.aniversario 20/10', 'Agende parabéns públicos']
      ],
      'Servidor': [
        ['.sorteio 30m Nitro','Sorteie um prêmio com botões de participação'],
        ['.protecao on','Ative a proteção contra spam e ataques coordenados'],
        ['.autocall on','Use sua call atual como entrada de salas temporárias'],
        ['.afinidade','Veja a pontuação da sua dupla'],
        ['.dupla','Veja a afinidade e envie presentes com .dupla flor'],
        ['.avaliar','Vote com 👍 ou 👎 ou escolha curta, detalhada ou exemplo'],
        ['.memoria','Estilo e temas recorrentes. Use .memoria on, off ou apagar'],
        ['.aovivo','Veja as lives detectadas neste canal'],
        ['.enquete Qual jogo? | Valorant | Minecraft','Abra uma votação de 24 horas com 2 a 10 opções'],
        ['.comandos','Consulte o menu no Discord'],
        ['.help','Consulte o menu no Discord'],
        ['.restaurar','Fundador • confira como restaurar a configuração anterior'],
        ['.desmutar @pessoa','Remova o timeout'],
        ['.limpar cancelar','Interrompa uma limpeza em andamento'],
        ['.twitch ativar nome','Ative ou pause com a opção pausar'],
        ['.kick everyone nome','Use everyone ou silencioso nas duas plataformas'],
        ['.twitch remover nome','Remova um alerta da Twitch ou use .kick remover nome'],
        ['.limpar 50','Apague mensagens com confirmação, preservando as fixadas'],
        ['.twitch link','Avise neste canal quando a live começar na Twitch'],
        ['.kick link','Avise neste canal quando a live começar na Kick'],
        ['.expulsar @pessoa motivo', 'Expulse um membro do servidor'],
        ['.mute @pessoa 10m motivo', 'Suspenda chat e voz por 10 minutos ou escolha outra duração'],
        ['.unmute @pessoa', 'Remova o timeout'],
        ['.gestao', 'Painel do dono do servidor autorizado'],
        ['.configurar', 'Veja as opções do dono do servidor'],
        ['.ticket', 'Abra um tópico privado de suporte'],
        ['.denunciar', 'Abra o tópico antes de dar detalhes'],
        ['.fechar', 'Arquive o atendimento'],
        ['.sala @amigo', 'Abra uma sala temporária'],
        ['.ajuda', 'Consulte o menu no Discord'],
        ['.painel', 'Controle exclusivo do fundador'],
        ['.diagnostico','Veja os tempos de voz e música como responsável do servidor'],
        ['.status', 'Verifique os serviços do bot']
      ]
    };

    const slashTab='/ Discord';
    const slashRows=typeof slashIndex==='undefined'?[]:slashIndex;
    if(slashRows.length){
      const helpByName=new Map(Object.values(guide).flat().filter(([name])=>/^[./]/.test(name)).reverse().map(([name,description])=>[name.split(' ')[0].slice(1),description]));
      guide[slashTab]=slashRows.map(([name,desc,args])=>[name,lang==='pt'?desc:helpByName.get(name.slice(1))||desc,args]);
    }
    const notes = {
      Conversa: 'Chame o Sherex em qualquer parte da frase e continue por 3 min a cada resposta. Com .papo, a conversa fica ligada até .fim, com histórico separado em cada canal público. A Cloudflare pode receber suas mensagens e até seis trocas anteriores por 30 minutos. Evite dados pessoais.',
      Voz: 'Use .call silencio para entrar em silêncio e .ouvir para conversar. Pular resposta mantém a sessão. Use .parar para encerrar. Quem estiver na call pode clicar em Participar. Uma pessoa fala por vez. Use .ouvir sair para sair. A pergunta vai para a Cloudflare. O texto vai para o serviço de voz configurado. A resposta é audível para todos na call.',
      Perfil: 'As moedas são virtuais e só compram títulos no bot. O dia vira à meia-noite de Brasília.',
      Pesquisa: 'Mwmbl recebe o tema de “sherex web”. A Wikipédia atende pesquisas e serve de reserva. Imagens e resumos autorizados são processados na Cloudflare.'
    };

    const copyCommand = async value => {
      try {
        await navigator.clipboard.writeText(value);
        showToast('Copiado! Cole no Discord.');
      } catch {
        const ta = document.createElement('textarea');
        ta.value = value;
        document.body.append(ta);
        ta.select();
        try { document.execCommand('copy'); showToast('Copiado! Cole no Discord.'); }
        catch { showToast('Copie o texto do comando manualmente.'); }
        ta.remove();
      }
    };

    $('#startTalk').addEventListener('click', () => copyCommand('.papo'));

    const translatedNotes={
 Conversa:['Mention Sherex anywhere. Keep chatting for three minutes after each reply or use .papo until .fim. History is separate per public channel. Cloudflare may receive messages and up to six previous exchanges for 30 minutes. Avoid personal details.','Menciona a Sherex y sigue hablando tres minutos tras cada respuesta, o usa .papo hasta .fim. Separa el historial por canal público. Cloudflare puede recibir mensajes y hasta seis intercambios anteriores durante 30 minutos. Evita datos personales.'],
 Pesquisa:['Mwmbl receives your web query. Wikipedia is the backup. Cloudflare processes images and authorized summaries.','Mwmbl recibe tu búsqueda. Wikipedia sirve de respaldo. Cloudflare procesa imágenes y resúmenes autorizados.'],
 Voz:['Use .ouvir to start or join and .parar to stop. Speak one at a time. The question goes to Cloudflare. The configured voice service receives the text. Everyone on the call hears the answer.','Usa .ouvir para iniciar o unirte y .parar para detener. Hablad por turnos. La pregunta va a Cloudflare y el servicio de voz recibe el texto. Todos en la llamada oyen la respuesta.'],
 Perfil:['Virtual coins only buy titles in the bot. Daily reset at midnight in Brasília.','Las monedas virtuales solo compran títulos en el bot. El día se reinicia a medianoche en Brasilia.']
    };
    let current = 'Conversa';
    const drawArena=(()=>{
      let kind='velha',board=tabuleiro(kind),timer,hard=false;
      const scores={velha:[0,0],conecta:[0,0]};
      function reset(k){
        clearTimeout(timer);
        kind=k;
        board=tabuleiro(k);
        draw();
      }
      function move(i){
        if(!board.play(i))return;
        if(board.win.length)scores[kind][board.turn-1]++;
        draw();
        if(!board.end&&board.turn===2)timer=setTimeout(()=>move(board.suggest(hard)),300);
      }
      function draw(){
        const three=kind==='velha',b=board,[me,cpu]=scores[kind];
        $('#aLevel').textContent=hard?choose('Difícil','Hard','Difícil'):choose('Normal','Normal','Normal');
        $('#aLevel').setAttribute('aria-pressed',hard);
        $('#aThree').textContent=choose('Jogo da velha','Tic-tac-toe','Tres en raya');
        $('#aFour').textContent=choose('Conecta 4','Connect 4','Conecta 4');
        $('#aThree').setAttribute('aria-pressed',three);
        $('#aFour').setAttribute('aria-pressed',!three);
        $('#aRule').textContent=(three?choose('Alinhe três peças.','Line up three pieces.','Alinea tres fichas.'):choose('Escolha uma coluna e alinhe quatro peças.','Pick a column and line up four pieces.','Elige una columna y alinea cuatro fichas.'))+' '+choose('Treine aqui ou copie o comando e marque um amigo no Discord. Só os duelos no Discord valem pontos.','Practice here or copy the command and tag a friend on Discord. Only Discord duels earn points.','Practica aquí o copia el comando y menciona a un amigo en Discord. Solo los duelos de Discord dan puntos.');
        $('#aScore').innerHTML=choose('Você','You','Tú')+'  '+me+'   ×   <b>'+cpu+'  Sherex</b>';
        $('#aAgain').textContent=choose('Nova partida','New game','Nueva partida');
        $('#aCopy').textContent=choose('Copiar .','Copy .','Copiar .')+kind;
        $('#aState').textContent=b.end?(!b.win.length?choose('Empate!','Draw!','¡Empate!'):b.turn===1?choose('Você ganhou!','You won!','¡Ganaste!'):choose('Sherex venceu!','Sherex wins!','¡Ganó Sherex!')):b.turn===1?choose('Sua vez • azul','Your turn • blue','Tu turno • azul'):choose('Vez do Sherex','Sherex’s turn','Turno de Sherex');
        const grid=$('#aGrid');
        grid.style.setProperty('--n',b.n);
        if(grid.childElementCount!==b.cells.length)grid.replaceChildren(...b.cells.map((_,i)=>{
          const btn=document.createElement('button');
          btn.onclick=()=>{if(board.turn===1)move(i)};
          return btn;
        }));
        b.cells.forEach((p,i)=>{
          const btn=grid.children[i];
          btn.dataset.p=p;
          btn.classList.toggle('won',b.win.includes(i));
          btn.disabled=b.turn!==1||b.target(i)<0;
          btn.setAttribute('aria-label',choose('Coluna ','Column ','Columna ')+(1+i%b.n)+choose(', linha ',', row ',', fila ')+(1+Math.floor(i/b.n))+' • '+[choose('livre','empty','libre'),choose('você','you','tú'),'Sherex'][p]);
        });
      }
      $('#aLevel').onclick=()=>{hard=!hard;reset(kind)};
      $('#aAgain').onclick=()=>reset(kind);
      $('#aThree').onclick=()=>{if(kind!=='velha')reset('velha')};
      $('#aFour').onclick=()=>{if(kind!=='conecta')reset('conecta')};
      $('#aCopy').onclick=()=>copyCommand('.'+kind);
      draw();
      return draw;
    })();
    const demoHints = {
      quiz: 'Treine aqui sem valer pontos. No Discord, mande .quiz e responda direto no chat em até 90 segundos.',
      forca: 'Descubra a palavra antes dos seis erros. Use .letra a para tentar a primeira letra.',
      stop: 'Ordene os números por nome, cidade, fruta, jogo e animal. Envie .stop e os cinco números.',
      loja: 'Junte moedas com .diario e .missao. Escolha um título e use .comprar seguido do número.'
    };
    let demo = 'quiz';

    for (const btn of $('#demoTabs').children) {
      btn.addEventListener('click', () => {
        demo = btn.dataset.demo;
        $('#practice').hidden=demo!=='quiz';
        for (const tab of $('#demoTabs').children) tab.setAttribute('aria-pressed', String(tab === btn));
        const img = $('#previewGame');
        img.classList.add('switching');
        setTimeout(() => {
          img.src = demoArts[demo] || '/demo-' + demo + '.jpg';
          img.alt = 'Arte do jogo • ' + btn.textContent;
          img.classList.remove('switching');
        }, 110);
        $('#gameBadge').textContent = 'ARCADE • ' + btn.textContent.toUpperCase();
        $('#gameName').textContent = btn.textContent;
        $('#gameHint').textContent = t(demoHints[demo]);
        $('#copyGame').textContent = choose('Copiar .','Copy .','Copiar .') + demo;
      });
    }

    $('#copyGame').addEventListener('click', () => copyCommand('.' + demo));

    const normalize = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

    function renderGuide() {
      const rawTerm=normalize($('#query').value.trim());
      const term=rawTerm.replace(/^[.]/,'');
      const pool=rawTerm.startsWith('/')?guide[slashTab]||[]:Object.entries(guide).filter(([k])=>k!==slashTab).flatMap(([,v])=>v);
      const list=term?pool.filter(pair=>normalize(pair.join(' ')+' '+t(pair[1])).includes(term)):guide[current];
      for (const tab of $('#tabs').children) tab.setAttribute('aria-pressed', String(!term && tab.dataset.category === current));
      const examples = $('#examples');
      examples.replaceChildren();
      for (const [name, desc, args] of list) {
        const el = document.createElement('button');
        el.type = 'button';
        const strong = document.createElement('strong');
        strong.textContent = name;
        el.append(strong, t(desc));
        if(args){const small=document.createElement('small');small.textContent=args;small.style.cssText='display:block;margin-top:7px;color:#adb7df;overflow-wrap:anywhere';el.append(small)}
        el.title = choose('Copiar ','Copy ','Copiar ') + name;
        el.addEventListener('click', () => copyCommand(name));
        examples.append(el);
      }
      $('#details').textContent = term
        ? (list.length ? list.length + choose(' resultado(s)',' result(s)',' resultado(s)') : t('Não achei esse comando. Tente “voz” ou “papo”.'))
        : (lang==='pt'?notes[current]||'':translatedNotes[current]?.[lang==='en'?0:1]||'');
    }

    for (const name of Object.keys(guide)) {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.category = name;
      b.textContent = name===slashTab?'/ Discord · '+slashRows.length:t(name);
      b.addEventListener('click', () => {
        current = name;
        $('#query').value = '';
        renderGuide();
      });
      $('#tabs').append(b);
    }

    $('#query').addEventListener('input', renderGuide);
    renderGuide();

    let feed, live=false;
    function showServers(n){
      lastCount=n;
      const ok=Number.isSafeInteger(n)&&n>=0;
      const total=ok?n.toLocaleString(document.documentElement.lang):'—';
      $('#serverTotal').textContent=total;
      $('#liveServers').textContent=ok?choose('Presente em '+total+(n===1?' servidor':' servidores'),'In '+total+(n===1?' server':' servers'),'En '+total+(n===1?' servidor':' servidores')):choose('Contagem indisponível','Count unavailable','Sin datos');
    }
    function connectServers(){
      if(document.hidden||feed||!window.EventSource)return;
      feed=new EventSource('/servidores');
      feed.onmessage=e=>{live=true;showServers(JSON.parse(e.data))};
      feed.onerror=()=>{live=false};
    }
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){feed?.close();feed=null;live=false}
      else {connectServers();health()}
    });
    connectServers();
    async function health() {
      const box = $('#health');
      try {
        const res = await fetch('/status', { signal: AbortSignal.timeout(7000) });
        if (!res.ok) throw new Error();
        const d = await res.json();
        box.replaceChildren();
        if(!live)showServers(d.servers);
        $('.tag-online').textContent = d.online ? 'ONLINE' : t('Reconectando').toUpperCase();
        for (const [k, v] of [
          ['Discord', d.online ? 'Online' : 'Reconectando'],
          ['Conversa', d.ai],
          ['Busca geral', d.web ? choose('Ativa · ','Active · ','Activa · ') + (d.provider || 'Web') : 'Desligada'],
          ['Tempo em execução', Math.floor(d.minutes / 60) + ' h ' + (d.minutes % 60) + ' min']
        ]) {
          const row = document.createElement('div');
          row.className = 'health-row';
          const val = document.createElement('b');
          val.textContent = t(v);
          row.append(t(k), val);
          box.append(row);
        }
      } catch {
        box.replaceChildren();
        if(!live)showServers(null);
        $('.tag-online').textContent = choose('SEM SINAL','NO SIGNAL','SIN SEÑAL');
        const fallback = document.createElement('div');
        fallback.className = 'health-row';
        const msg = document.createElement('b');
        msg.textContent = choose('Não foi possível consultar','Unavailable','No disponible');
        fallback.append(choose('Status em tempo real','Live status','Estado en vivo'), msg);
        box.append(fallback);
      }
    }

    health();
    setInterval(() => { if (!document.hidden) health(); }, 30000);

    // Mouse spotlight on command cards
    $('#examples').addEventListener('pointermove', e => {
      const btn = e.target.closest('button');
      if (!btn || document.body.classList.contains('lite')) return;
      const r = btn.getBoundingClientRect();
      btn.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      btn.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });

    // Global & Per-Server Ranking Podium with bespoke medal artwork
    const medalArts = {
      1: '/medal-1.jpg',
      2: '/medal-2.jpg',
      3: '/medal-3.jpg'
    };
    let rankPeriod = 'semana', myRanks=null, rankSeq=0;

    function drawPodium(rows, live, guild) {
      const box = $('#podium');
      const listBox = $('#rankList');
      box.replaceChildren();
      listBox.replaceChildren();
      const top3 = rows.slice(0, 3);
      const rest = rows.slice(3, 6);
      const ordered = top3.length === 3 ? [top3[1], top3[0], top3[2]] : top3;
      const posMap = top3.length === 3 ? [2, 1, 3] : top3.map((_, i) => i + 1);
      ordered.forEach((p, idx) => {
        const pos = posMap[idx];
        const card = document.createElement('div');
        card.className = 'podium-card pos-' + pos;
        const medal = document.createElement('img');
        medal.className = 'podium-medal-img';
        medal.src = medalArts[pos];
        medal.alt = pos + 'º lugar';
        const av = document.createElement('div');
        av.className = 'podium-avatar';
        av.textContent = (p.name || '?').replace(/^@/,'').slice(0, 1).toUpperCase();
        const nm = document.createElement('div');
        nm.className = 'podium-name';
        nm.textContent = p.name;
        const hd = document.createElement('div');
        hd.className = 'podium-handle';
        hd.textContent = p.handle || '';
        const gd = document.createElement('span');
        gd.className = 'podium-guild';
        gd.textContent = p.guild || '';
        const st = document.createElement('div');
        st.className = 'podium-stats';
        st.textContent = p.xp + ' · ' + p.coins + choose(' moedas',' coins',' monedas');
        card.append(medal, av, nm, ...(p.handle ? [hd] : []), ...(p.guild ? [gd] : []), st);
        box.append(card);
      });
      rest.forEach((p, idx) => {
        const row = document.createElement('div');
        row.className = 'rank-row';
        const left = document.createElement('div');
        left.className = 'rank-row-left';
        const pos = document.createElement('span');
        pos.className = 'rank-pos';
        pos.textContent = '#' + (idx + 4);
        const info = document.createElement('div');
        const nm = document.createElement('div');
        nm.className = 'rank-row-name';
        nm.textContent = p.name;
        const sub = document.createElement('div');
        sub.className = 'rank-row-sub';
        sub.textContent = (p.handle ? p.handle + ' · ' : '') + (p.guild || '');
        info.append(nm, sub);
        left.append(pos, info);
        const xp = document.createElement('span');
        xp.className = 'rank-row-xp';
        xp.textContent = p.xp;
        row.append(left, xp);
        listBox.append(row);
      });
      $('#rankSource').textContent = rows.length ? t('XP de uso · 10 XP por minuto com interação') : t('Sem pontuações neste período.');
    }
    async function loadRanking(){
      const seq=++rankSeq,guild=$('#rankGuild').value;
      try{
        const rows=guild==='mine'?myRanks?.[rankPeriod]:await (await fetch('/ranking-geral?periodo='+rankPeriod,{signal:AbortSignal.timeout(7000)})).json();
        if(seq!==rankSeq)return;
        if(!Array.isArray(rows))throw Error();
        drawPodium(rows.slice(0,6),true,guild);
      }catch{
        if(seq!==rankSeq)return;
        drawPodium([],false,guild);
        $('#rankSource').textContent=t('Ranking indisponível agora.');
      }
    }
    $('#rankGuild').addEventListener('change', loadRanking);
    document.querySelectorAll('.period-tabs button').forEach(btn => {
      btn.addEventListener('click', () => {
        rankPeriod = btn.dataset.period;
        document.querySelectorAll('.period-tabs button').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        loadRanking();
      });
    });
    loadRanking();
    setInterval(()=>{if(!document.hidden&&$('#rankGuild').value==='all')loadRanking()},60000);

    // Personality Mode Simulator
    const modeSamples = {
      gamer: '“Bora puxar uma ranked! Já deixa a call pronta que hoje o Sherex carrega.”',
      serio: '“Entendido. Posso ajudar com o resumo do canal, pesquisa ou configuração do servidor.”',
      resenha: '“Eita que o papo rendeu hoje! Chama a galera que a zoeira ainda nem começou.”'
    };
    let activeMode = 'gamer';
    function djPanel(){
      const field=$('#dj51 input');
      $('#dj51 h3').textContent=choose('Qual vai tocar na call?','What’s playing next?','¿Qué sonará en la llamada?');
      $('#dj51 p').textContent=choose('Cole o link de uma faixa do Spotify ou de um vídeo do YouTube. Copie o comando para o Discord. Se o original estiver indisponível, confira a fonte da versão encontrada. Para tocar seu arquivo, anexe áudio ou vídeo ao .play.','Paste a Spotify track or YouTube video link. Copy the command to Discord. If the original is unavailable, check the source of the match. You can attach audio or video to .play.','Pega un enlace de Spotify o YouTube. Copia el comando en Discord. Si el original no está disponible, revisa la fuente de la versión encontrada. Puedes adjuntar audio o video a .play.');
      field.placeholder=choose('Título, artista ou link','Song, artist or link','Canción, artista o enlace');
      field.setAttribute('aria-label',field.placeholder);
      $('#dj51 button').textContent=choose('Copiar .play','Copy .play','Copiar .play');
      $('#dj51 output').textContent='.play '+(field.value.trim().replace(/^\.play\s+/i,'')||'Mds | Kawe');
    }
    $('#dj51 input').oninput=djPanel;
    $('#dj51').onsubmit=e=>{e.preventDefault();copyCommand($('#dj51 output').textContent)};
    djPanel();
    const deckButtons=[...document.querySelectorAll('#voiceDeck .deckTabs button')];
    function selectVoice(index){
      const [title,description,example]=[
       [choose('Entrada silenciosa','Silent entry','Entrada silenciosa'),choose('O Sherex entra na call sem falar nem escutar. Use .sair para desconectar.','Join without speaking or listening. Use .sair to disconnect.','Entra sin hablar ni escuchar. Usa .sair para desconectar.'),'.call silencio'],
       [choose('Conversa em grupo','Group conversation','Conversación en grupo'),choose('Cada pessoa entra com Participar. Falem por vez. Pular resposta corta a fala e mantém a conversa.','Click Join and take turns. Skip a reply without ending the session.','Pulsa Participar y hablad por turnos. Puedes saltar una respuesta sin cerrar la sesión.'),'.ouvir'],
       [choose('Leia em voz alta','Read aloud','Leer en voz alta'),choose('Escreva a frase depois do comando. O Sherex lê o texto na call sem ligar a escuta.','Type a sentence after the command to read it aloud without listening.','Escribe una frase para leerla en la llamada sin activar la escucha.'),'.fala Bora jogar mais uma?']
      ][index];
      deckButtons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
      $('#deckTitle').textContent=title;$('#deckInfo').textContent=description;$('#deckText').textContent=example;
      $('#deckCopy').textContent=choose('Copiar','Copy','Copiar');
    }
    if(deckButtons.length){
      deckButtons.forEach((button,i)=>button.onclick=()=>selectVoice(i));
      $('#deckCopy').onclick=()=>copyCommand($('#deckText').textContent);
      selectVoice(1);
    }
    document.querySelectorAll('#modeTabs button').forEach(btn => {
      btn.addEventListener('click', () => {
        activeMode = btn.dataset.mode;
        document.querySelectorAll('#modeTabs button').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        $('#modeReply').textContent = t(modeSamples[activeMode]);
        $('#copyMode').textContent = choose('Copiar .modo ','Copy .modo ','Copiar .modo ') + activeMode;
      });
    });
    $('#copyMode').addEventListener('click', () => copyCommand('.modo ' + activeMode));

    // Ctrl+K Quick Command Palette
    const allCommands = Object.entries(guide).flatMap(([cat, items]) => items.map(([cmd, desc]) => ({ cat, cmd, desc })));
    const cmdk = $('#cmdk'), cmdkInput = $('#cmdkInput'), cmdkList = $('#cmdkList');
    let cmdkIdx = 0, cmdkItems = [];

    function renderCmdk() {
      const q = normalize(cmdkInput.value.trim());
      cmdkItems = q ? allCommands.filter(x => normalize(x.cmd + ' ' + t(x.desc) + ' ' + t(x.cat)).includes(q)) : allCommands.slice(0, 14);
      cmdkIdx = 0;
      cmdkList.replaceChildren();
      if (!cmdkItems.length) {
        const empty = document.createElement('p');
        empty.textContent = choose('Nenhum comando encontrado.','No matching commands.','No se encontraron comandos.');
        empty.setAttribute('role', 'status');
        cmdkList.append(empty);
      }
      cmdkItems.forEach((item, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'cmdk-item' + (i === 0 ? ' active' : '');
        const left = document.createElement('span');
        const st = document.createElement('strong');
        st.textContent = item.cmd;
        left.append(st, t(item.desc));
        const cat = document.createElement('span');
        cat.className = 'cmdk-cat';
        cat.textContent = t(item.cat);
        b.append(left, cat);
        b.addEventListener('click', () => { copyCommand(item.cmd); closeCmdk(); });
        cmdkList.append(b);
      });
    }
    function openCmdk() { cmdk.hidden = false; cmdkInput.value = ''; renderCmdk(); setTimeout(() => cmdkInput.focus(), 20); }
    function closeCmdk() { cmdk.hidden = true; }
    $('#openCmdk').addEventListener('click', openCmdk);
    $('#cmdkClose').addEventListener('click', closeCmdk);
    cmdk.addEventListener('click', e => { if (e.target === cmdk) closeCmdk(); });
    cmdkInput.addEventListener('input', renderCmdk);
    cmdkInput.addEventListener('keydown', e => {
      if (e.key === 'Escape') { closeCmdk(); return; }
      if (e.key === 'ArrowDown' && cmdkItems.length) { e.preventDefault(); cmdkIdx = (cmdkIdx + 1) % cmdkItems.length; }
      else if (e.key === 'ArrowUp' && cmdkItems.length) { e.preventDefault(); cmdkIdx = (cmdkIdx - 1 + cmdkItems.length) % cmdkItems.length; }
      else if (e.key === 'Enter' && cmdkItems[cmdkIdx]) { e.preventDefault(); copyCommand(cmdkItems[cmdkIdx].cmd); closeCmdk(); return; }
      else return;
      [...cmdkList.children].forEach((el, i) => el.classList.toggle('active', i === cmdkIdx));
      cmdkList.children[cmdkIdx]?.scrollIntoView({ block: 'nearest' });
    });
    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); cmdk.hidden ? openCmdk() : closeCmdk(); }
      else if (e.key === 'Escape' && !cmdk.hidden) closeCmdk();
    });

    // Lite Mode toggle (persisted)
    const liteToggle = $('#liteToggle');
    function applyLite(on) {
      document.body.classList.toggle('lite', on);
      liteToggle.setAttribute('aria-pressed', String(on));
      liteToggle.textContent = t('⚡ Modo leve')+(on?' · ON':'');
      try { localStorage.setItem('sherex_lite', on ? '1' : '0'); } catch {}
    }
    try { if (localStorage.getItem('sherex_lite') === '1') applyLite(true); } catch {}
    liteToggle.addEventListener('click', () => applyLite(!document.body.classList.contains('lite')));
function showVideo(){
 const box=document.getElementById('ytPlayer');
 if(!box)return;
 box.querySelector('iframe')?.remove();
 const match=location.hash.match(/^#youtube=([a-zA-Z0-9_-]{11})$/);
 box.hidden=!match;
 if(!match)return;
 const player=document.createElement('iframe');
 player.title='Player do YouTube';
 player.referrerPolicy='strict-origin-when-cross-origin';
 player.allowFullscreen=true;
 player.allow='encrypted-media; picture-in-picture';
 player.style.cssText='display:block;width:100%;aspect-ratio:16/9;border:0;border-radius:12px;margin-top:16px';
 player.src='https://www.youtube-nocookie.com/embed/'+match[1]+'?playsinline=1';
 box.append(player);
 box.scrollIntoView();
}
window.addEventListener('hashchange',showVideo);
showVideo();

    for(const btn of document.querySelectorAll('[data-shortcut]'))btn.addEventListener('click',()=>copyCommand(btn.dataset.shortcut));
    const practiceRounds=[['Quantos segundos tem um minuto?','60'],['Qual é a capital do Brasil?','Brasília'],['Quantos lados tem um hexágono?','6'],['Qual é o planeta vermelho?','Marte'],['Qual é a raiz quadrada de 81?','9']];
    let round=0,chain=0,personal=0;
    $('#practice').addEventListener('submit',event=>{
      event.preventDefault();
      const field=$('#guess50'),feedback=$('#practiceResult');
      const answer=round===3?choose('Marte','Mars','Marte'):practiceRounds[round][1];
      if(!field.value.trim())return;
      const correct=normalize(field.value.trim().replace(/[.!?]+$/,''))===normalize(answer);
      feedback.textContent=correct?choose('Acertou! Próxima pergunta 👆','Correct! Next question 👆','¡Correcto! Otra pregunta 👆'):choose('Era '+answer+'. Tente a próxima!','It was '+answer+'. Try the next one!','Era '+answer+'. ¡Prueba otra!');
      chain=correct?chain+1:0;personal=Math.max(chain,personal);
      feedback.textContent+=choose(' • Série ',' • Streak ',' • Racha ')+chain+choose(' · Recorde ',' · Best ',' · Récord ')+personal;
      round=(round+1)%practiceRounds.length;
      $('#question50').textContent=t(practiceRounds[round][0]);
      field.value='';field.focus();
    });

// Public navigation and interactive shortcuts
const nav=$('#mainNav'), burger=$('#hamburger');
function closeDrops(except){
 for(const b of document.querySelectorAll('.drop>button')){
  if(b===except)continue;
  b.setAttribute('aria-expanded','false');
  document.getElementById(b.getAttribute('aria-controls')).hidden=true;
 }
}
function mobile(open){
 nav.classList.toggle('open',open);
 burger.setAttribute('aria-expanded',String(open));
}
burger.addEventListener('click',()=>mobile(!nav.classList.contains('open')));
document.addEventListener('click',e=>{
 const trigger=e.target.closest('.drop>button');
 closeDrops(trigger);
 if(trigger){
  const menu=document.getElementById(trigger.getAttribute('aria-controls'));
  menu.hidden=!menu.hidden;
  trigger.setAttribute('aria-expanded',String(!menu.hidden));
 }
 if(!burger.contains(e.target)&&(!nav.contains(e.target)||e.target.closest('a')))mobile(false);
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){closeDrops();mobile(false)}
});
const pages=['guia','jogos','ranking','painel','voz','sons','estado','legal'];
function navigate(scroll=true){
 const [hash,cat]=location.hash.slice(1).split('/');
 const page=pages.includes(hash)?hash:'topo';
 $('#pages').hidden=page==='topo';
 $('#home').hidden=page!=='topo';
 if(page!=='topo')$('#mix52 audio')?.pause();
 for(const key of pages)$('#'+key).hidden=key!==page;
 $('.credits').hidden=page!=='sons';
 $('.highlights').hidden=page!=='jogos';
 if(page!=='topo')$('#pageName').textContent=$('#'+page+' h2').textContent;
 for(const link of document.querySelectorAll('#mainNav>a,.dash,#browse')){
   const active=hash==='studio'?link.hash==='#studio':link.id==='browse'?['recursos','sons','voz','jogos'].includes(hash):link.hash==='#'+page&&hash!=='recursos';
   if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
 }
 if(page==='guia'&&scroll){
  current=Object.keys(guide).find(x=>normalize(x)===cat)||'Conversa';
  $('#query').value='';
  renderGuide();
 }
 if(page!=='sons'&&playing!==-1)stop();
 if(page!=='voz')$('#voz audio').pause();
 if(scroll&&!hash.startsWith('youtube=')){
  if(hash==='recursos'||hash==='studio')$('#'+hash).scrollIntoView();
  else window.scrollTo(0,0);
 }
}
window.addEventListener('hashchange',()=>{
 if(sectionName==='directory'&&lastState){sectionName='modules';render(lastState)}
 navigate();
});
document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
 if(location.hash===a.hash){e.preventDefault();navigate()}
}));
navigate();
const rail=$('#rail');
function slide(dir){
 const step=rail.children[1].offsetLeft-rail.firstElementChild.offsetLeft;
 const max=rail.scrollWidth-rail.clientWidth;
 let left=rail.scrollLeft+dir*step;
 if(dir>0&&rail.scrollLeft>=max-2)left=0;
 if(dir<0&&rail.scrollLeft<=2)left=max;
 rail.scrollTo({left,behavior:document.body.classList.contains('lite')||matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
$('#next').onclick=()=>slide(1);
$('#prev').onclick=()=>slide(-1);

for(const b of document.querySelectorAll('[data-lang]'))b.onclick=()=>{
 lang=b.dataset.lang;
 try{localStorage.setItem('sherex_language',lang)}catch{}
 setLabels();
 drawStudio();
 if(lastCount!==undefined)showServers(lastCount);
 for(const tab of $('#tabs').children)tab.textContent=tab.dataset.category===slashTab?'/ Discord · '+slashRows.length:t(tab.dataset.category);
 renderGuide();
 if(lastState&&form.hidden)render(lastState);
 if(currentSounds.length&&playing===-1)renderSounds(currentSounds,!!signature);
 $('#demoTabs button[aria-pressed="true"]').click();drawArena();djPanel();
 $('#modeTabs button[aria-pressed="true"]').click();
 $('#voiceDeck button[aria-pressed="true"]')?.click();
 $('#question50').textContent=t(practiceRounds[round][0]);
 $('#practiceResult').textContent='';
 $('#msg').textContent='';
 applyLite(document.body.classList.contains('lite'));
 navigate(false);
 health();loadRanking();$('#language').focus();
};
const sky=$('.sky');
let seed=17;
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
for(let i=0;i<140;i++){
 const dot=document.createElement('i'),x=100*rand(),y=rand()*95;
 const size=rand()*2.2+1;
 dot.style.cssText='width:'+size+'px;height:'+size+'px;left:'+x+'%;top:'+y+'%;opacity:'+((x<51&&x>6&&y>10&&y<77)?.12:rand()*.54+.18);
 sky.append(dot);
}
for(const [x,y,size,color] of [[4,26,19,'#8b90ff'],[33,7,13,'#9695fa'],[43,28,29,'#ffdc96'],[51,53,16,'#93ffd0'],[56,10,17,'white'],[90,8,14,'#b398ff'],[96,36,29,'#ffdc96'],[94,68,20,'#9affa9'],[41,79,16,'#ac9dfb'],[3,69,13,'#82f7d2'],[49,16,10,'#fafafa']]){
 const dot=document.createElement('i');
 dot.className=x>15&&x<85?'spark middle':'spark';
 dot.style.cssText='width:'+size+'px;height:'+size*1.18+'px;left:'+x+'%;top:'+y+'%;color:'+color+';animation-delay:-'+rand()*5+'s';
 sky.append(dot);
}

/* Sherex Studio */
const ui52=(tag,cls='',text='')=>{const element=document.createElement(tag);element.className=cls;element.textContent=text;return element};
const btn52=(label,click)=>{const b=ui52('button','btn52',label);b.type='button';b.onclick=click;return b};
const pad52=n=>String(n).padStart(2,'0');
const clock52=s=>Math.floor(s/60)+':'+pad52(Math.floor(s%60));
const emote52=e=>'https://cdn.discordapp.com/emojis/'+e.id+'.webp?size=128&quality=lossless';
let mood52='oi',icons52=[],tab52=3,mode6=0;
function drawStudio(){
 const pane=$('#mix52'),nav=$('#studioNav');
 pane.querySelector('audio')?.pause();
 pane.replaceChildren();nav.replaceChildren();
 $('#studioTitle').textContent=choose('Estúdio do Sherex','Sherex Studio','Estudio de Sherex');
 const tabs=[choose('Reações','Reactions','Reacciones'),'DJ',choose('Jogos','Games','Juegos'),choose('Voz','Voice','Voz')];
 tabs.forEach((label,i)=>{
  const b=btn52(label,()=>{tab52=i;drawStudio();nav.children[i].focus({preventScroll:true})});
  b.setAttribute('aria-pressed',String(tab52===i));nav.append(b);
 });
 pane.dataset.view=tab52;
 const visual=ui52('div','scene52'),right=ui52('div','side52'),art=ui52('img','hero52');
 art.alt='';art.src=['/sherex-hero.png','/sherex-dj.png','/sherex-arcade.png','/som.png'][tab52];
 visual.append(art);pane.append(visual,right);
 const tag=ui52('small','cap52','SHEREX  /  0'+(tab52+1)),heading=ui52('h3'),details=ui52('p');
 right.append(tag,heading,details);
 const cmds=(...names)=>{const group=ui52('div','cmds52');for(const name of names)group.append(btn52(name,()=>copyCommand(name)));right.append(group)};
 if(tab52===3){
  const modes=[
   ['resenha','Piada interna liberada. Qual foi a melhor da noite?','Inside jokes welcome. Best moment tonight?','¿Cuál fue el mejor momento de la noche?'],
   ['inteligente','Uma resposta direta e um exemplo pra entender.','A straight answer with an example.','Una respuesta directa con un ejemplo.'],
   ['gamer','Conta a jogada e pede uma estratégia pro time.','Describe the play for team advice.','Cuenta la jugada y pide una estrategia.'],
   ['debate','Dois lados da questão e uma pergunta pra turma.','Two sides and one question for the group.','Dos posturas y una pregunta para el grupo.'],
   ['narrador','Conta o lance e ouve a narração esportiva.','Describe the play for live commentary.','Cuenta la jugada para oír la narración.'],
   ['fofoca','Invente uma novela absurda com a galera.','Invent a wild fictional story together.','Inventa una historia absurda con tus amigos.'],
   ['podcast','Uma entrevista que segue o fio das respostas.','An interview based on your answers.','Una entrevista basada en tus respuestas.'],
   ['silencioso','Transcreve a fala, mas só responde ao ouvir Sherex.','Transcribes speech, only answers to Sherex.','Transcribe la voz y solo responde al oír Sherex.']
  ];
  tag.textContent='SHEREX  /  6.0';
  heading.textContent=choose('Qual é o clima da call?','What’s the vibe?','¿Qué ambiente quieres?');
  details.textContent=choose('Entre com Participar. Até 5 min de contexto em grupo.','Join via Participar. Up to 5 min of group context.','Entra con Participar. Hasta 5 min de contexto compartido.');
  const grid=ui52('div','modes6'),desc=ui52('p','desc6'),copy=btn52('',()=>copyCommand(mode6===6?'.podcast':'.ouvir '+modes[mode6][0]));
  desc.setAttribute('aria-live','polite');
  function pick(i){
   mode6=i;desc.textContent=choose(...modes[i].slice(1));
   copy.textContent=choose('Copiar ','Copy ','Copiar ')+(i===6?'.podcast':'.ouvir '+modes[i][0]);
   Array.from(grid.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  }
  modes.forEach(([name],i)=>grid.append(btn52(name,()=>pick(i))));
  pick(mode6);right.append(grid,desc);cmds('.resumocall','.ouvir sair');right.lastChild.prepend(copy);
 }else if(tab52===0){
  const face=icons52.find(x=>x.name===mood52)||icons52[0];
  if(!face){
   heading.textContent=choose('Qual é a sua vibe?','What’s your vibe?','¿Cómo estás hoy?');
   details.textContent=choose('Chama a galera pra resenha no Discord.','Bring the crew to Discord.','Reúne a tus amigos en Discord.');
   cmds('.papo','.fofoca');return;
  }
  tag.textContent=icons52.length+choose(' EMOJIS ORIGINAIS',' ORIGINAL EMOJIS',' EMOJIS ORIGINALES');
  heading.textContent=choose('Qual é a vibe de hoje?','What’s your mood today?','¿Cómo estás hoy?');
  details.remove();art.src=emote52(face);
  const caption=ui52('b','caption52'),grid=ui52('div','grid52');
  visual.append(caption);right.append(grid);
  function select(e){
   mood52=e.name;art.src=emote52(e);caption.textContent=':sherex_'+e.name+':';
   for(const b of grid.children)b.setAttribute('aria-pressed',String(b.title===caption.textContent));
  }
  for(const e of icons52){
   const b=btn52('',()=>select(e)),thumb=ui52('img');
   thumb.src=emote52(e);thumb.alt=b.title=':sherex_'+e.name+':';b.append(thumb);grid.append(b);
  }
  select(face);
  right.append(btn52(choose('Sortear uma reação','Pick a reaction','Reacción al azar')+'  ↝',()=>{
   const other=icons52.filter(e=>e.name!==mood52);
   select(other[Math.floor(Math.random()*other.length)]||face);
  }));
 }else if(tab52===1){
  tag.textContent='SHEREX DJ  /  6.0';
  heading.textContent=choose('A fila é da galera.','Your crew, your queue.','La fila es de todos.');
  details.textContent=choose('Peça uma faixa com .play, salve com .favoritar e toque sua seleção inteira com .playlist tocar.','Request a track with .play, save it with .favoritar and play your picks with .playlist tocar.','Pide un tema con .play, guárdalo con .favoritar y toca tu lista con .playlist tocar.');
  const audio=ui52('audio'),player=ui52('div','preview52'),wave=ui52('input'),time=ui52('span','','0:00');
  audio.preload='none';audio.src='/sherex-voz.wav';
  const button=btn52('▶',()=>{if(audio.paused){stop();$('#voz audio').pause();audio.play().catch(()=>showToast(choose('Áudio indisponível','Audio unavailable','Audio no disponible')))}else audio.pause()});
  button.setAttribute('aria-label',choose('Ouvir voz do Sherex','Preview voice','Escuchar la voz'));
  audio.onplay=()=>{button.textContent='Ⅱ';visual.classList.add('spinning')};
  audio.onpause=()=>{button.textContent='▶';visual.classList.remove('spinning')};
  wave.type='range';wave.min=0;wave.max=100;wave.value=0;wave.setAttribute('aria-label','Sherex');
  audio.ontimeupdate=()=>{wave.value=100*audio.currentTime/(audio.duration||1);time.textContent=clock52(audio.currentTime)};
  wave.oninput=()=>{if(audio.duration)audio.currentTime=wave.value*audio.duration/100};
  player.append(audio,button,ui52('b','',choose('Voz do Sherex','Sherex voice','Voz de Sherex')),wave,time);right.append(player);
  cmds('.play ','.playlist tocar');
  const link=ui52('a','',choose('Abrir painel','Open dashboard','Abrir panel')+' ↗');link.href='#painel';right.lastChild.append(link);
 }else{
  tag.textContent='ARCADE  /  6.0';
  heading.textContent=choose('Do lago ao dragão.','From pond to dragon.','Del lago al dragón.');
  details.textContent=choose('Você tem oito iscas por dia. Pesque sete espécies, junte moedas e alimente seu pet. Cada vitória também ajuda ele a evoluir.','Eight casts a day. Collect seven species, earn coins and feed your pet. Wins help it grow too.','Ocho intentos al día. Colecciona siete especies, gana monedas y alimenta a tu mascota. Cada victoria le ayuda a crecer.');
  cmds('.impostor','.karaoke','.adivinhemusica','.pescaria','.aquario','.pet','.21');
  const train=btn52(choose('Jogar 21 aqui','Play 21 here','Jugar 21 aquí')+'  ↗',()=>practice52(right));train.classList.add('link52');right.append(train);
  const link=ui52('a','link52',choose('Treinar na Arena','Try the Arena','Entrenar en la Arena')+' →');link.href='#jogos';right.append(link);
 }
}
drawStudio();
async function loadStudioEmotes(){
 for(const delay of [0,4000,10000,22000,35000]){
  if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
  try{
   const res=await fetch('/emotes',{cache:'no-store',signal:AbortSignal.timeout(7000)});
   if(!res.ok)continue;
   const items=await res.json();
   if(!Array.isArray(items))continue;
   icons52=items.filter(x=>/^\d+$/.test(x?.id)).sort((a,b)=>Number(b.name==='oi')-Number(a.name==='oi'));
  }catch{continue}
  if(!icons52.length)continue;
  if(tab52===0)drawStudio();
  return;
 }
}
void loadStudioEmotes();
function renderMetrics(d){
 const charts=ui52('div','measure52');
 controls.append(charts);
 function chart(label,rows,suffix,color,bars=false){
  const card=ui52('div'),data=rows.filter(Number.isFinite);
  charts.append(card);
  card.append(ui52('b','',label),ui52('strong','',data.length?(bars?data.reduce((a,b)=>a+b,0)+' / '+data.length:data.at(-1)+suffix):'—'));
  const canvas=ui52('canvas');canvas.width=480;canvas.height=136;
  canvas.style.cssText='display:block;width:100%;height:84px;margin:8px 0';
  const ctx=canvas.getContext('2d'),max=Math.max(...data,1);
  ctx.fillStyle='#ffffff18';for(const y of [12,68,124])ctx.fillRect(0,y,480,1);
  const step=468/Math.max(1,rows.length-1);
  ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=4;ctx.lineJoin='round';ctx.beginPath();
  rows.forEach((value,i)=>{
   if(!Number.isFinite(value))return;
   const x=6+i*step,y=124-108*value/max;
   if(bars)ctx.fillRect(x-2,y,5,Math.max(4,128-y));
   else{ctx.lineTo(x,y);ctx.fillRect(x-3,y-3,6,6)}
  });
  ctx.stroke();
  card.append(canvas,ui52('p','',bars?choose('Pedidos de música e fala','Music and speech requests','Peticiones de música y voz'):choose('Amostras a cada 30 s','Sampled every 30s','Muestras cada 30 s')));
 }
 const history=d.trend||[];
 chart(choose('Memória do processo','Process memory','Memoria del proceso'),history.map(r=>r.memory),' MiB','#57f287');
 chart('Discord · ping',history.map(r=>r.ping),' ms','#8795ff');
 chart(choose('Falhas','Failures','Fallos'),d.failures||[],'','#ff947f',true);

 const box=ui52('div','measure52');
 controls.append(box);
 for(const x of d.metrics||[{type:'play'},{type:'fala'}]){
  const card=ui52('div'),title=ui52('b','','.'+x.type);
  card.append(title,ui52('strong','',x.median==null?'—':(x.median/1000).toFixed(2)+' s'),ui52('p','',(x.count||0)+choose(' pedidos • ',' requests • ',' solicitudes • ')+(x.failed||0)+choose(' falhas',' failures',' fallos')));
  box.append(card);
 }
 controls.append(ui52('p','',choose('Tempo mediano até iniciar o áudio ou gerar a primeira fala. Últimos 64 pedidos deste servidor desde o reinício.','Median time to start audio or synthesize the first phrase. Last 64 server requests since restart.','Tiempo mediano para iniciar audio o generar la primera frase. Últimas 64 solicitudes desde el reinicio.')));
}
function openDeck(){
 const deck=ui52('section','deck52'),cover=ui52('img'),side=ui52('div'),head=ui52('h3'),timer=ui52('p'),bar=ui52('progress'),actions=ui52('div','cmds52'),queue=ui52('ol'),info=ui52('p');
 cover.src='/sherex-dj.png';cover.alt='';bar.max=1;bar.value=0;
 side.append(ui52('small','cap52',demoMode?'SHEREX DJ  /  DEMO':'SHEREX DJ'),head,timer,bar,actions,info,queue);
 deck.append(cover,side);controls.append(deck);
 let busy=false,last;
 const demo={connected:true,title:'Sherex Funk',key:'demo',paused:false,elapsed:24,duration:95,queue:['Hava Nagila','Sherex Funk']};
 async function refresh(op='state'){
  if(!deck.isConnected||busy||document.hidden||location.hash!=='#painel')return;
  busy=true;
  try{
   let data=demo;
   if(!demoMode){
    const auth=token;
    const request=async path=>{
     const r=await fetch('/dj/'+path,{method:'POST',headers:{Authorization:'Bearer '+auth},signal:AbortSignal.timeout(5000)});
     if(r.status===401&&token===auth)clearSession();
     if(!r.ok)throw Error();return r.json()
    };
    if(op!=='state'){
     const result=await request(op+'/'+encodeURIComponent(last.key));
     info.textContent=result.message||choose('A fila mudou.','Queue changed.','La fila cambió.');
    }
    data=await request('state');
   }else if(op!=='state'){
    if(op==='pular'){demo.title=demo.queue.shift()||'';demo.elapsed=0;demo.paused=false;demo.key=demo.title?'demo':null}
    if(op==='misturar')demo.queue.reverse();
    if(op==='pausar'||op==='continuar')demo.paused=op==='pausar';
   }
   if(!deck.isConnected)return;
   last=data;
   head.textContent=data.connected?(data.title||choose('Fila vazia','Queue empty','Fila vacía')):choose('Entre na mesma call do Sherex','Join Sherex’s voice channel','Entra en la sala de Sherex');
   bar.max=data.duration||1;bar.value=data.elapsed||0;
   timer.textContent=data.key?clock52(data.elapsed)+' / '+(data.duration?clock52(data.duration):'—'):' .play + '+choose('nome da música','song name','nombre de la canción');
   actions.replaceChildren();queue.replaceChildren();
   if(data.key){
    actions.append(btn52(data.paused?choose('Retomar','Resume','Reanudar'):choose('Pausar','Pause','Pausar'),()=>refresh(data.paused?'continuar':'pausar')),btn52(choose('Pular','Skip','Saltar'),()=>refresh('pular')));
    if(data.queue.length>1)actions.append(btn52(choose('Misturar','Shuffle','Mezclar'),()=>refresh('misturar')));
   }
   for(const x of data.queue||[])queue.append(ui52('li','',x));
  }catch{head.textContent=choose('DJ indisponível','DJ unavailable','DJ no disponible');actions.replaceChildren();queue.replaceChildren()}
  finally{busy=false}
 }
 refresh();
 const poll=setInterval(()=>{if(!deck.isConnected)clearInterval(poll);else if(!demoMode)refresh()},4000);
}

function practice52(right){
 const draw=()=>Math.min(10,1+Math.floor(Math.random()*13)),sum=a=>a.reduce((v,n)=>v+n,0);
 const cards=[draw(),draw()],table=[draw()];
 function show(end=false){
  const x=sum(cards);end=end||x>=21;
  if(end)while(sum(table)<17)table.push(draw());
  const y=sum(table),win=x<=21&&(x>y||y>21);
  const label=win?choose('Você ganhou!','You win!','¡Ganaste!'):x===y&&x<=21?choose('Empate!','Tie!','¡Empate!'):choose('A mesa levou!','Dealer wins!','¡Gana la mesa!');
  right.replaceChildren(ui52('small','cap52',choose('TREINO  /  SEM MOEDAS','PRACTICE  /  NO COINS','PRÁCTICA  /  SIN MONEDAS')),ui52('h3','',end?label:choose('Chegue perto de 21','Get close to 21','Acércate a 21')));
  const line=(txt,values)=>{
   const row=ui52('div','hand52');row.append(ui52('span','',txt));
   for(const v of values)row.append(ui52('b',v==='?'?'back52':'',String(v)));
   right.append(row);
  };
  line(choose('Mesa','Dealer','Mesa')+(end?' · '+y:''),end?table:[table[0],'?']);
  line(choose('Você','You','Tú')+' · '+x,cards);
  const actions=ui52('div','cmds52');
  if(end)actions.append(btn52(choose('Outra rodada','Play again','Otra ronda'),()=>practice52(right)));
  else actions.append(btn52(choose('Pedir','Hit','Pedir'),()=>{cards.push(draw());show()}),btn52(choose('Parar','Stand','Plantarse'),()=>show(true)));
  actions.append(btn52(choose('Voltar','Back','Volver'),drawStudio));
  right.append(actions);
 }
 show();
}

async function discordPanel(){
 const [,mode]=location.hash.split('/');
 if(!location.hash.startsWith('#painel/'))return;
 history.replaceState(null,'','/#painel');
 if(mode!=='discord'){
  setMsg(mode==='cancelado'?'Login cancelado.':'Não consegui conectar. Tente entrar com Discord de novo.',true);return;
 }
 const pick=$('#discordPick'),access=$('#discordAccess'),server=$('#discordServer'),room=$('#discordChannel'),open=$('#discordOpen');
 const reset=()=>{pick.hidden=true;access.hidden=false;server.replaceChildren();room.replaceChildren();$('#discordName').textContent='';open.onclick=server.onchange=null};
 const post=async path=>{
  const res=await fetch('/discord/'+path,{method:'POST',signal:AbortSignal.timeout(9000)});
  if(!res.ok)throw Error();
  return res.status===204?null:res.json();
 };
 const fail=()=>{reset();setMsg('A seleção expirou ou o acesso mudou. Entre de novo com Discord.',true)};
 try{
  const {name,servers}=await post('servers');
  access.hidden=true;pick.hidden=false;
  $('#discordName').textContent='Olá, '+name+'!';
  $('#discordFields').hidden=!servers.length;
  $('#discordCancel').onclick=()=>{reset();setMsg('');post('cancel').catch(()=>{})};
  if(!servers.length){setMsg('Nenhum servidor disponível. Confira se o Sherex está instalado, se a gestão está liberada para o dono e se há um canal onde o bot pode escrever.');return}
  server.replaceChildren(...servers.map(g=>new Option(g.name,g.id)));
  server.onchange=()=>room.replaceChildren(...servers.find(g=>g.id===server.value).rooms.map(c=>new Option('#'+c.name,c.id)));
  server.onchange();
  open.onclick=async()=>{
   open.disabled=true;
   try{
    const {code}=await post('select/'+server.value+'/'+room.value);
    reset();demoMode=false;await api('/login',code);
   }catch{fail()}finally{open.disabled=false}
  };
 }catch{fail()}
}
void discordPanel();
