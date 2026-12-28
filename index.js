import {addressed} from './services.js';
import {welcomeHandler} from './welcome.js';
import {register,install} from './slash.js';
import {channelTalk} from './channel.js';
import {initializeMemes} from './voice.js';
import {messages} from './parts.js';
import {club} from './club.js';
import {check} from './check.js';
import { AuditLogEvent, Collection, Client, Options, Events, GatewayIntentBits as I, ActivityType } from 'discord.js';
import { createBot } from './sherex.js';
import { openNames } from './names.js';

const env = process.env;
if (!env.DISCORD_TOKEN?.trim()) {
  console.error('Defina DISCORD_TOKEN no painel da hospedagem.');
  process.exit(1);
}
const client = new Client({
  makeCache: Options.cacheWithLimits({...Options.DefaultMakeCacheSettings,MessageManager:30}),
  sweepers: {...Options.DefaultSweeperSettings,messages:{interval:300,lifetime:900}},
  intents: [I.Guilds, I.GuildVoiceStates, I.GuildMessages, I.MessageContent],
  allowedMentions: {parse: [], repliedUser: false},
});
const bot = createBot({ names: openNames(), env });
const social=club(client,env,bot);
const roomChat=channelTalk({bot,social});
client.once(Events.ClientReady, async ready => {
  ready.user.setActivity('chama o sherex • sherex salva', { type: ActivityType.Playing });
  initializeMemes(ready);
  const welcome=welcomeHandler(AuditLogEvent.BotAdd);
  ready.on(Events.GuildCreate,guild=>{
    if(env.GUILD_ID&&env.GUILD_ID!==guild.id)return;
    void welcome(guild).then(result=>{if(result)console.log('Boas-vindas: '+result)})
      .catch(e=>console.warn('Boas-vindas: '+(e.code===50007?'DM fechada':'envio indisponível')));
  });
  console.log('Agradecimento privado ativo');
  console.log('Resenha BR • perguntas curtas e contexto por canal ativos');
  void register(ready,env.GUILD_ID).catch(e=>console.warn('Erro de registro de barras '+(e.code||e.name)));
  await ready.application.fetch().catch(()=>{});
  const appOwner=ready.application.owner;
  const founder=appOwner?.ownerId?await ready.users.fetch(appOwner.ownerId).catch(()=>null):appOwner;
  console.log('Fundador Sherex '+(founder?.username==='tgrcampos'?'confirmado':'verificar conta'));
  void check(env,appOwner);
  console.log('Sherex online. IA: ' + (bot.hasAI ? 'configurada' : 'sem chave') + '. Busca web: ' + (env.BRAVE_SEARCH_KEY ? 'Brave' : 'Mwmbl'));
});
client.on(Events.Error, () => console.error('Falha de conexão com o Discord.'));
async function dispatch(m){
  if (!m.inGuild() || m.author.bot || m.webhookId || m.system) return;
  if (env.GUILD_ID && env.GUILD_ID !== m.guildId) return;
  try {
    if(social.guard(m))return;
    let replyToBot=false,replyText,ownMedia;
    if(m.reference?.messageId && m.reference.channelId===m.channelId && m.type===19) {
      const ref=m.channel.messages.cache.get(m.reference.messageId) || await m.fetchReference().catch(()=>null);
      replyToBot=ref?.author?.id===client.user.id;
      if(ref?.author?.id===m.author.id&&ref.channelId===m.channelId&&/^\.play(?:\s+\d+)?$/i.test(m.content.trim()))ownMedia=ref.attachments;
      if(replyToBot&&Date.now()-ref.createdTimestamp<1800000)replyText=ref.content;
    }
    const raw=m.content.trim(),action=addressed(raw,client.user.id)??raw;
    if(/^\.(?:privado|sairresenha)$/i.test(raw))bot.forget(m.guildId+':'+m.author.id);
    const restricted=m.channel.isThread?.()||!m.channel.permissionsFor(m.guild.roles.everyone)?.has('ViewChannel')||/ticket|privad|suporte|den[uú]ncia/i.test(m.channel.name);
    if(/^(?:\.(?:fim|privado|sairresenha|pararconversa|papo off)|fim|parar conversa|encerrar papo|esquecer|esquece meu nome|limpar conversa)[.!?]*$/i.test(action))roomChat.cancel(m);
    const extra=await social.handle(m,replyToBot,restricted,roomChat.live(m),ownMedia).catch(e=>{
      console.warn('Clube: '+e.name+' '+(e.status||''));
      return m.content.startsWith('.')?'Não rolou agora, tenta de novo daqui a pouco.':undefined;
    });
    if(extra){
      if(typeof extra==='string'){for(const content of messages(extra))if(content.trim())await m.reply({content});}
      else if(extra!==true)await m.reply(extra);
      return;
    }
    const input={
      restricted,privateProfile:social.privateProfile(m),disabled:social.disabled(m.guildId),otherReply:!!m.reference&&!replyToBot,attachment:m.attachments.size>0,
      person:{...social.person(m),participant:social.participant(m)},
      replyToBot,replyText,
      guild:m.guildId, user:m.author.id, channel:m.channelId, text:m.content,
      display:m.member?.displayName || m.author.globalName || m.author.username,
      id:client.user.id, typing:()=>m.channel.sendTyping()
    };
    const deliver=async text=>{
      const chunks=messages(text).filter(x=>x.trim());
      for(const content of chunks){
        await m.reply({content,allowedMentions:{parse:[],repliedUser:false}});
      }
    };
    if(!m.slash&&roomChat.enqueue(m,input,deliver))return;
    const authors=new Set();
    input.person.group=social.groupFor(m,restricted,[],new Map(),authors);
    const text=await bot.handle(input);
    if(text){await deliver(text);social.recordReply(m,restricted,text,authors)}
  } catch(e) { if(m.slash)throw e;console.error('Não consegui responder. Confira o canal e as permissões do bot.'); }
}
client.on(Events.MessageCreate,dispatch);
install(client,env,dispatch,Collection);
client.login(env.DISCORD_TOKEN.trim()).catch(()=>{
  console.error('Falha ao iniciar. Confira o token e a intenção de conteúdo de mensagens.');
  client.destroy();
  process.exitCode=1;
});



