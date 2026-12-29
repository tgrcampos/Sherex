const moderation={expulsar:'Expulse um membro com motivo',mute:'Aplique timeout de texto e voz por 10 minutos ou duração escolhida',unmute:'Remova o timeout de um membro'};
const catalog={...moderation,sorteio:'Crie um sorteio com botões. Exemplo: 30m Nitro',protecao:'Ative ou desligue a proteção contra spam e ataques coordenados',autocall:'Configure a call de entrada para salas temporárias',dupla:'Veja a afinidade ou presenteie com flor, chocolate ou estrela',memoria:'Consulte, apague ou desative o estilo aprendido',pausar:'Pause a música por até dois minutos',continuar:'Retome a música pausada',removerfila:'Retire o seu pedido pelo número da fila',aovivo:'Veja as lives detectadas neste canal',enquete:'Crie uma votação de 24 horas com até dez opções',fila:'Veja o que toca agora, consulte ou misture a fila',pular:'Pule a música na sua call',buscarplay:'Busque músicas sem entrar na call',twitch:'Cadastre, liste ou remova alertas de live da Twitch neste canal',kick:'Cadastre, liste ou remova alertas de live da Kick neste canal',limpar:'Apague mensagens anteriores neste canal após confirmar. Preserva as fixadas',jogos:'Desafie alguém na Arena, veja o placar ou conheça os jogos',dica:'Receba uma pista no quiz ou na forca',piada:'Sorteie uma piada. Escolha um tema ou escreva temas para ver a lista',
 ajuda:'Veja os comandos do Sherex',sherex:'Faça uma pergunta',clima:'Confira a previsão para uma cidade brasileira',web:'Pesquise na internet',traduzir:'Traduza um texto',papo:'Ative a conversa contínua',fim:'Encerre a conversa',participar:'Autorize o contexto coletivo neste canal ou servidor',sairresenha:'Saia das conversas coletivas',resumo:'Resuma a conversa ou filtre por decisões e pendências',imagem:'Pergunte sobre uma imagem enviada ao serviço de IA',status:'Veja o estado do bot',
 fala:'Fale com a voz do Sherex na call',voz:'Consulte a voz ou revogue a autorização com off',velocidade:'Ajuste a fala de 75 a 125% (padrão 75%)',volume:'Ajuste o volume da fala',ouvir:'Entre na conversa da call ou faça uma pergunta. Use sair para desligar seu microfone',call:'Entre na call com o áudio original do Sherex',sair:'Desconecte o bot da sua call',parar:'Interrompa o áudio',funk:'Toque Sherex Funk',israel:'Toque Hava Nagila',play:'Escolha uma música por nome, link ou anexo. Sem opções, abre a busca',meme:'Toque um meme aleatório',mi:'Procure um meme por tema ou link',susto:'Toque um efeito de susto',soundboard:'Abra os botões de som',efeitos:'Veja as opções de efeitos',favoritar:'Salve seu último som',favoritos:'Liste, toque ou remova favoritos',
 quiz:'Jogue um quiz de geografia, ciência, contas ou temas variados',resposta:'Envie seu palpite no quiz',forca:'Jogue forca e escolha um tema',letra:'Tente uma letra ou a palavra inteira',stop:'Comece o Stop ou envie a ordem dos cinco números',batalha:'Dispute uma melhor de três ou de cinco contra o Sherex',expor:'Invente uma fofoca de brincadeira',imitar:'Imite uma frase',diario:'Resgate as moedas de hoje',missao:'Veja a missão diária',coins:'Consulte seu saldo',loja:'Veja os títulos',comprar:'Compre um título pelo número',equipar:'Equipe um título ou use zero para tirar',retrospectiva:'Confira seu histórico',ship:'Combine duas pessoas',qi:'Sorteie um QI de brincadeira',times:'Divida sua call em equipes',verdade:'Sorteie uma pergunta',desafio:'Sorteie um desafio',frase:'Receba uma frase',conselho:'Receba um conselho',desculpa:'Invente uma desculpa',
 perfil:'Veja um perfil',bio:'Edite sua bio',medalhas:'Veja as medalhas',conquistas:'Mostre um card de conquista',ranking:'Veja a classificação do servidor',rankcall:'Veja o ranking de tempo em call',modo:'Escolha seu estilo de conversa',personalidade:'Consulte ou altere o estilo do servidor',privado:'Apague seus dados sociais e pause o perfil',publico:'Reative o perfil',aniversario:'Cadastre DD/MM para parabéns públicos ou use apagar',preferencia:'Salve uma preferência',amigo:'Adicione um amigo',amigos:'Veja seus amigos',casar:'Convide alguém para uma dupla',divorciar:'Desfaça a dupla',painel:'Abra o painel do fundador',gestao:'Abra os controles do servidor',ticket:'Abra um atendimento',denunciar:'Abra um atendimento privado',sala:'Crie uma sala temporária',configurar:'Configure os módulos do servidor',addmeme:'Adicione um áudio autorizado',meusmemes:'Liste os efeitos enviados',removermeme:'Retire um efeito pelo código'
};
const texts={sorteio:"duracao_e_premio",enquete:'pergunta_e_opcoes',sherex:'pergunta',clima:'cidade',web:'busca',traduzir:'idioma_e_texto',fala:'texto',buscarplay:'titulo_ou_link',mi:'tema',resposta:'palpite',letra:'letra',imitar:'texto',bio:'texto',modo:'estilo',aniversario:'data',preferencia:'texto',removermeme:'codigo'};
const optional={piada:'tema',ajuda:'comando_ou_categoria',ouvir:"pergunta_ou_sair",protecao:"on_ou_off",autocall:"on_ou_off",dupla:"presente",memoria:"on_off_ou_apagar",play:'titulo_ou_link',twitch:'link_ou_acao',kick:'link_ou_acao',limpar:'quantidade_ou_tudo',batalha:'jogada',stop:'ordem',imagem:'pergunta',voz:'opcao',papo:'opcao',participar:'escopo',favoritos:'numero_ou_acao',ranking:'categoria',personalidade:'estilo',configurar:'opcoes',ticket:'assunto',denunciar:'motivo'};
const numbers={fila:[1,5],removerfila:[1,50],velocidade:[75,125],volume:[10,100],comprar:[1,4],equipar:[0,4],times:[2,8],conquistas:[1,8]};
export const definitions=Object.entries(catalog).map(([name,description])=>{
 const options=[];
 const add=(type,key,required=false,extra={})=>options.push({type,name:key,description:key.replaceAll('_',' '),required,...extra});
 if(Object.hasOwn(moderation,name)){
  add(6,'pessoa',true);
  if(name==='mute')add(3,'duracao',false,{description:'Exemplo: 10m, 2h ou 1d',maxLength:6});
  add(3,'motivo',name==='expulsar',{maxLength:320});
  return {name,description,options,type:1,contexts:[0],defaultMemberPermissions:name==='expulsar'?'2':'1099511627776'};
 }
 if(name==='imagem'||name==='addmeme')add(11,'arquivo',true);
 if(name==='resumo')add(3,'foco',false,{choices:[{name:'Decisões',value:'decisoes'},{name:'Pendências',value:'pendencias'}]});
 else if(texts[name]||optional[name])add(3,texts[name]||optional[name],!!texts[name],{maxLength:1900});
 if(name==='quiz'||name==='forca')add(3,'tema',false,{choices:(name==='quiz'?['geral','geo','ciencia','contas']:['geral','gamer','comida','bichos']).map(value=>({name:value,value}))});
 if(name==='batalha')options[0].choices=['pedra','papel','tesoura','md5'].map(value=>({name:value,value}));
 if(numbers[name]){
  const [minValue,maxValue]=numbers[name];add(4,'numero',!['times','conquistas','fila'].includes(name),{minValue,maxValue});
 }
 if(name==='enquete')options[0].description='Exemplo: Qual jogo? | Valorant | Minecraft';
 if(name==='jogos'){
  add(3,'modo',false,{choices:['velha','conecta','placar','impostor','karaoke','adivinhemusica'].map(value=>({name:value,value}))});
  add(6,'adversario');
 }
 if(name==='fila')add(3,'acao',false,{choices:['agora','misturar'].map(value=>({name:value,value}))});
 if(name==='play'){options[0].description='Digite o nome da música ou cole um link. Sem título, abre a busca.';options[0].maxLength=350;add(11,'audio')}
 if(name==='ship'){add(6,'primeiro',true);add(6,'segundo',true)}
 if('amigo casar sala perfil qi medalhas conquistas'.split(' ').includes(name))add(6,'pessoa',['amigo','casar'].includes(name));
 return {name,description,options,type:1,contexts:[0],...(['protecao','autocall','sorteio'].includes(name)?{defaultMemberPermissions:'32'}:name==='limpar'?{defaultMemberPermissions:'8192'}:['kick','twitch'].includes(name)?{defaultMemberPermissions:'16'}:{})};
});
export async function register(client,guild){
 const manager=guild?client.guilds.cache.get(guild)?.commands:client.application.commands;
 if(!manager)throw Error('Servidor indisponível');
 const commands=definitions.map(d=>guild?{...d,contexts:undefined}:d);
 const shape=(options=[])=>JSON.stringify(options.map(o=>[o.type,o.name,!!o.required,o.minValue??o.min_value,o.maxValue??o.max_value,o.maxLength??o.max_length,o.choices?.map(x=>x.value)??[]]));
 const before=await manager.fetch();
 if(before.size===0)await manager.set(commands);
 else for(const d of commands){
  const old=before.find(c=>c.type===1&&c.name===d.name);
  if(!old)await manager.create(d);
  else if(manager.edit&&(old.description!==d.description||shape(old.options)!==shape(d.options)))await manager.edit(old.id,{description:d.description,options:d.options});
 }
 const live=await manager.fetch();
 console.log('Descrição de /fala atualizada '+live.some(c=>c.name==='fala'&&c.description===catalog.fala));
 const count=commands.filter(d=>live.some(c=>c.type===1&&c.name===d.name)).length;
 console.log('Comandos de barra registrados '+count+'/'+commands.length);
}
export function asMessage(i,Collection,command=i.commandName,options=i.options.data){
 const users=new Collection(),attachments=new Collection(),args=[];
 for(const o of options){
  if(o.user){users.set(o.user.id,o.user);args.push('<@'+o.user.id+'>')}
  else if(o.attachment)attachments.set(o.attachment.id,o.attachment);
  else if(i.commandName==='mute'&&o.name==='motivo'&&!i.options.data.some(x=>x.name==='duracao'))args.push('10m',String(o.value));
  else if(o.name==='duracao'&&!/^\d{1,5}[mhd]?$/i.test(o.value))args.push('0m');
  else args.push(String(o.value));
 }
 const action=i.commandName==='fila'&&i.options.data.find(x=>x.name==='acao');
 if(action)args.splice(0,args.length,action.value);
 const prefix=({sherex:'sherex',clima:'sherex clima em'})[command]||'.'+command;
 let sent=false;
 const reply=async data=>{
  const payload={...(typeof data==='string'?{content:data}:data),allowedMentions:{parse:[]}};
  if(sent)return i.followUp(payload);
  sent=true;
  return i.editReply(payload);
 };
 return {author:i.user,member:i.member,guild:i.guild,guildId:i.guildId,channel:i.channel,channelId:i.channelId,client:i.client,id:i.id,
  content:[prefix,...args].join(' '),attachments,mentions:{users},inGuild:()=>true,slash:true,reply,hasReply:()=>sent};
}
export function install(client,env,dispatch,Collection){
 client.on('interactionCreate',async i=>{
  const modal=i.isModalSubmit?.()&&i.customId==='dj-search';
  if(!modal&&!i.isChatInputCommand())return;
  const command=modal?'play':i.commandName;
  if(!i.inCachedGuild()||!Object.hasOwn(catalog,command)||env.GUILD_ID&&i.guildId!==env.GUILD_ID)return;
  const options=modal?[{name:'titulo_ou_link',value:i.fields.getTextInputValue('song').trim()}]:i.options.data;
  let timer;
  try{
   if(command==='play'&&!modal&&!options.some(o=>o.attachment||String(o.value??'').trim())){
    await i.showModal({custom_id:'dj-search',title:'Sherex DJ',components:[{type:1,components:[{type:4,style:1,custom_id:'song',label:'Música ou link do YouTube ou Spotify',placeholder:'Poker Face | Lady Gaga',required:true,max_length:350}]}]});
    return;
   }
   const privateReply=Object.hasOwn(moderation,i.commandName)||['protecao','autocall','memoria','enquete','painel','gestao','privado','publico','denunciar','ticket','configurar','voz','velocidade','volume'].includes(i.commandName);
   await i.deferReply(privateReply?{flags:64}:{});
   const m=asMessage(i,Collection,command,options);
   if(['fala','play','call','mi','meme','israel','susto','funk','favoritos'].includes(command)){
    timer=setTimeout(()=>{if(!m.hasReply())m.reply('🎧 Pedido enviado à call.').catch(()=>{})},1100);
   }
   await dispatch(m);
   if(!m.hasReply())await m.reply('✅ Pedido recebido.');
  }catch(e){
   console.warn('Interação Discord '+(e.code||e.name));
   if(i.deferred&&!i.replied)await i.editReply('Não consegui concluir o comando.').catch(()=>{});
  }finally{clearTimeout(timer)}
 });
}
