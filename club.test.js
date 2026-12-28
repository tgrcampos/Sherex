import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
registerHooks({resolve(name,ctx,next){
 if(name==='./voice.js')return {url:'data:text/javascript,export async function call(m,cmd,arg,notify,env,options){if(cmd==="play")return options.attachment?.name;if(cmd==="ouvir"){if(!options.continuous||!options.canListen())throw Error();await notify("Pode falar")}}',shortCircuit:true};
 return next(name,ctx);
}});
const {club}=await import('./club.js');
const events={};const client={application:{owner:{id:'1'}},on(k,fn){if(k==="voiceStateUpdate"&&events[k])return;events[k]=fn},once(){},guilds:{cache:new Map()}};
const bot=club(client,{DATA_DIR:mkdtempSync(join(tmpdir(),'sherex-'))});
const user=id=>({id,username:'nome'+id});
let now=Date.now();Date.now=()=>now+=3000;
const cmd=(content,id='1',users=[])=>bot.handle({content,guildId:'33',channelId:'44',author:user(id),mentions:{users:new Map(users.map(x=>[x,user(x)]))},channel:{permissionsFor:()=>null},guild:{members:{}}});
test('painel e acesso',async()=>{
 assert.match(await cmd('.painel','2'),/exclusivo/);
 const shown=await cmd('.painel');
 assert.equal(shown.components[0].components.length,5);
 assert.doesNotMatch(shown.content,/kamps/i);
 const click=async(id,action)=>{
  let response;
  await events.interactionCreate({isButton:()=>true,customId:'sx:'+action,guildId:'33',channelId:'44',user:user(id),reply:async x=>response=x,update:async x=>response=x});
  return response;
 };
 assert.equal((await click('2','talk')).flags,64);
 assert.match((await click('1','refresh')).components[1].components[0].label,/ON/);
 assert.match((await click('1','talk')).components[1].components[0].label,/OFF/);
 await click('1','talk');
 assert.equal((await click('1','lives')).flags,64);
});
test('ranking e privacidade',async()=>{
 await cmd('oi');assert.match(await cmd('.ranking'),/10/);
 await cmd('.privado');assert.doesNotMatch(await cmd('.ranking','2'),/<@1>/);
 await cmd('.publico');
});
test('times e ship',async()=>{
 assert.match(await cmd('.times 2','1',['1','2','3']),/Time 2/);
 assert.match((await cmd('.ship','1',['1','2'])).content,/%/);
});
test('aniversário e modos',async()=>{
 assert.match(await cmd('.aniversário 31/02'),/DD/);
 assert.match(await cmd('.aniversário 20/04'),/Salvei/);
 assert.match(await cmd('.modo gamer'),/ativado/);
 assert.match(await cmd('.participar'),/Cloudflare/);
 assert.match(await cmd('.sairresenha'),/Removi/);
});

test('ouvir inicia direto, só pelo autor e na própria sala',async()=>{
 assert.equal(await cmd('.funk'),true);
 assert.match(await cmd('.ouvir'),/Entra/);
 const log=[];
 const m={content:'.ouvir',id:'700',guildId:'33',channelId:'44',member:{id:'1',voice:{channelId:'55'}},author:user('1'),reply:async msg=>{log.push(msg);return {edit:async x=>log.push(x)}}};
 assert.equal(await bot.handle(m),true);
 assert.equal(log[0].components,undefined);
 assert.match(log[0].content,/12 s por pergunta/);
 assert.match(log[1].content,/Pode falar/);
 assert.match(await bot.handle({...m,author:user('2')}),/Entra/);
 assert.match(await bot.handle({...m,content:'.ouvir @pessoa'}),/sem marcar/);
 assert.equal(log.length,2);
 assert.equal(await bot.handle({...m,content:'.ouvir olá eu não marquei ninguém'}),true);
 assert.match(log.at(-1).content,/Pode falar/);
});
test('jogos, moedas e preferências',async()=>{
 assert.match(await cmd('.diario','55'),/25/);
 assert.match(await cmd('.diario','55'),/Já/);
 assert.match(await cmd('.comprar 1','55'),/Broto/);
 assert.match(await cmd('.coins','55'),/^🪙 0/);
 assert.match(await cmd('.quiz','55'),/resposta/);
 assert.match(await cmd('.forca','55'),/erros/);
 assert.match(await cmd('.velocidade 99','55'),/Salvei/);
 assert.match(await cmd('.volume 101','55'),/Escolha/);
 assert.match(await cmd('.voz suave','55'),/Voz do Sherex/);
 assert.equal((await cmd('.soundboard')).components.length,3);
 assert.match(await cmd('.configurar salas on','55'),/autorização/);
});
test('botão antigo não ativa papo permanente',async()=>{
 let enabled=false;
 const handlers={};
 club({...client,on(k,v){handlers[k]=v}},{DATA_DIR:mkdtempSync(join(tmpdir(),'test-'))},{start(){enabled=true;return 'ligado'}});
 const press=id=>handlers.interactionCreate({isButton:()=>true,customId:'talk:55',guildId:'33',channelId:'44',user:user(id),reply:async data=>assert.equal(data.flags,64)});
 await press('99');assert.equal(enabled,false);await press('55');assert.equal(enabled,false);
});
test('aviso real no canal pelo clube, sem ping, antes de pausar',async()=>{
 const handlers={},notices=[];
 const local=club({...client,on(k,v){handlers[k]=v}},{DATA_DIR:mkdtempSync(join(tmpdir(),'rank-'))});
 const send=id=>local.handle({content:'oi',guildId:'87',author:user(id),channelId:'6',channel:{send:async d=>notices.push(d)},mentions:{users:new Map()},guild:{}});
 await send('1');await send('2');assert.equal(notices.length,0);
 await send('1');await send('1');assert.equal(notices.length,1);assert.match(notices[0].content,/passou <@2>/);assert.deepEqual(notices[0].allowedMentions.parse,[]);
});
test('artes de jogo e restrição da biblioteca de MP3',async()=>{
 const m={guildId:'331',channelId:'5',author:user('65'),mentions:{users:new Map()},channel:{permissionsFor:()=>({has:()=>true})},guild:{members:{}}};
 for(const command of ['quiz','forca','letra a','stop','batalha','verdade','loja','qi']){
  const r=await bot.handle({...m,content:'.'+command});
  assert.ok(r.files?.[0]?.attachment?.length>10000,command);
 }
 assert.match(await bot.handle({...m,content:'.addmeme'}),/fundador/);
});
test('escolha de voz vale só para o autor na sala e só uma vez',async()=>{
 const m={content:'.fala Oi',id:'701',guildId:'33',channelId:'44',member:{voice:{channelId:'55'}},author:user('301')};
 const prompt=await bot.handle(m);
 assert.match(prompt.content,/Microsoft/);
 const customId=prompt.components[0].components[0].custom_id;
 async function press(id,room){
  let msg;
  const write=async d=>{msg=d.content};
  await events.interactionCreate({isButton:()=>true,customId,user:user(id),guildId:'33',member:{voice:{channelId:room}},reply:write,update:write});
  return msg;
 }
 assert.match(await press('302','55'),/própria/);
 assert.match(await press('301','56'),/própria/);
 assert.match(await press('301','55'),/Sherex/);
 assert.match(await press('301','55'),/própria/);
 assert.equal(await bot.handle(m),true);
 assert.equal(prompt.components[0].components.length,1);assert.match(await cmd('.voz local','301'),/desativada/);assert.match((await bot.handle(m)).content,/Microsoft/);
});
test('Myinstants limita os links, resolve botões e busca por nome',async()=>{
 const {instantChoices}=await import('./instants.js');
 assert.equal(new Set(instantChoices('')).size,13);
 assert.deepEqual(instantChoices('risada'),['a-risada-do-kiko-65965']);
 assert.deepEqual(instantChoices('https://www.myinstants.com/pt/instant/teste-1234/'),['teste-1234']);
 for(const url of ['https://example.org/pt/instant/teste/','https://www.myinstants.com.evil.test/pt/instant/x/','https://www.myinstants.com/pt/instant/../'])assert.deepEqual(instantChoices(url),[]);
});
test('falas compartilhadas preservam canal, autores, consentimento e revogação',async()=>{
 const make=(id,content,c='44')=>({id:id+content,content,guildId:'300',channelId:c,author:user(id),mentions:{users:new Map()},channel:{},guild:{members:{}}});
 for(const id of ['71','72'])await bot.handle(make(id,'.participar'));
 await bot.handle(make('71','vamos jogar xadrez'));
 await bot.handle(make('73','sem consentimento'));
 const question=make('72','quem joga, Sherex?');
 await bot.handle(question);bot.recordReply(question,false,'eu jogo');
 const next=make('71','e quem começa?');
 const hist=bot.groupFor(next,false);
 assert.deepEqual(hist.map(x=>x.autor),['atual','pessoa 2','Sherex']);
 assert.deepEqual(bot.groupFor(next,true),[]);
 assert.deepEqual(bot.groupFor(make('71','oi','7'),false),[]);
 await bot.handle(make('72','.sairresenha'));
 assert.deepEqual(bot.groupFor(next,false),[]);
});
test('pódio agrega uso real, exclui chat solto e perfis privados',async()=>{
 const inst=club({...client,guilds:{cache:new Map([['107',{}],['108',{}]])}},{DATA_DIR:mkdtempSync(join(tmpdir(),'usage-'))});
 const send=(id,content,guildId='107')=>inst.handle({guildId,content,author:user(id),channelId:'8',channel:{},guild:{},mentions:{users:new Map()}});
 await send('17','oi');
 assert.equal(inst.ranking(null,'semana').length,0);
 await send('18','oi sherex');
 await send('17','sherex ola');await send('17','sherex ola','108');
 assert.equal(inst.ranking(null,'semana')[0].name,'@nome17');
 assert.equal(inst.ranking(null,'semana')[0].xp,'20 XP');
 await send('17','.privado');await send('17','.privado','108');
 assert.deepEqual(inst.ranking(null,'semana').map(x=>x.name),['@nome18']);
 assert.equal(await send('18','.israel'),true);
 assert.equal(await send('18','.usherex'),true);
 assert.notEqual(await send('18','.sherex'),true);
});

test('tempo ao vivo do servidor ignora bots e privado',async()=>{
 const state={id:'871',guild:{id:'33'},channelId:'4',member:{user:{bot:false}}};
 events.voiceStateUpdate({},state);now+=64000;
 events.voiceStateUpdate({},{...state,id:'872',member:{user:{bot:true}}});
 const rank=await cmd('.rankcall','871');
 assert.match(rank,/<@871> · 0h 1min/);assert.doesNotMatch(rank,/872/);
 await cmd('.privado','871');assert.doesNotMatch(await cmd('.rankcall'),/871/);
});
test('personalidade do servidor e permissão',async()=>{
 assert.match(await cmd('.personalidade gamer','95'),/gerencia/);
 const m={guildId:'533',author:user('95'),guild:{ownerId:'95'},mentions:{users:[]},content:'.personalidade gamer'};
 await bot.handle(m);
 assert.equal(bot.person(m).mode,'gamer');
 assert.equal(bot.person({...m,guildId:'534'}).mode,'resenha');
 await bot.handle({...m,content:'.modo serio'});
 assert.equal(bot.person(m).mode,'sério');
 await bot.handle({...m,content:'.modo padrão'});
 assert.equal(bot.person(m).mode,'gamer');
});
test('conquistas com card e favoritos vazios',async()=>{
 await cmd('oi','888');
 const result=await cmd('.conquistas 1','888');
 assert.match(result.content,/Primeiro papo/);assert.ok(result.files[0].attachment.length>10000);
 assert.match(await cmd('.favoritar','888'),/primeiro/);
});
import {favorite,favorites,trophies} from './extras.js';
test('favoritos repetem o meme exato e o arquivo musical e removem sem duplicar',()=>{
 const u={},save=()=>{},clip=favorite({cmd:'meme',effect:{slug:'brasil-123'}});
 favorites(u,'salvar',clip,save);favorites(u,'salvar',clip,save);
 assert.equal(favorites(u,'1').arg,'https://www.myinstants.com/pt/instant/brasil-123/');
 const track={url:'https://archive.org/download/id/som.mp3',name:'Música'};
 favorites(u,'salvar',favorite({cmd:'play',arg:'Música',track}),save);
 favorites(u,'remover 1',null,save);
 assert.equal(favorites(u,'1').track.url,track.url);
 assert.equal(u.favorites.length,1);
 assert.equal(trophies({ms:3600000}).filter(x=>x.earned).length,1);
});

test('fundador precisa ser dono e ter a conta correta',async()=>{
 const run=(id,username)=>bot.handle({content:'.conquistas 8',guildId:'900',channelId:'90',author:{id,username},mentions:{users:new Map()},guild:{members:{}}});
 const result=await run('1','tgrcampos');
 assert.match(result.content,/Fundador/);assert.equal(result.content.match(/🏅/g).length,8);assert.ok(result.files.length);
 assert.doesNotMatch(await run('6','tgrcampos'),/Fundador/);
 assert.doesNotMatch(await run('1','outro'),/Fundador/);
});

test('palpite sem comando é processado no canal do quiz e uma única vez',async()=>{
 await cmd('.quiz','500');
 assert.equal(await cmd('A','501'),undefined);
 assert.match(await cmd('A','500'),/Acertou|Era /);
 assert.equal(await cmd('A','500'),undefined);
});
test('perfil do fundador tem nível 67 sem conceder XP',async()=>{
 const m={guildId:'501',channelId:'90',author:{id:'1',username:'tgrcampos'},content:'.perfil',mentions:{users:new Map()},channel:{permissionsFor:()=>null},guild:{members:{}}};
 assert.match((await bot.handle(m)).content,/67 0 XP/);
});
import {quizGuess} from './games.js';
test('palpite não rouba comando, outro canal, pergunta ou conversa após expirar',()=>{
 const u={quiz:{channel:'1',until:Date.now()+90000}};
 assert.equal(quizGuess(u,'1','Júpiter!'),'Júpiter');
 assert.equal(quizGuess(u,'1','3.600'),'3600');
 for(const raw of ['.meme','oi','clima fortaleza','sherex','qual o clima?'])assert.equal(quizGuess(u,'1',raw),undefined);
 assert.equal(quizGuess(u,'2','8'),undefined);
 u.quiz.until=1;assert.equal(quizGuess(u,'1','8'),undefined);
});

test('voz única e revogação',async()=>{for(const option of ['natural','mel','francisca','thalita'])assert.match(await cmd('.voz '+option,'909'),/Voz do Sherex/);assert.match(await cmd('.voz off','909'),/removida/)});

test('enquete valida opções e permissões e lives respeitam o canal',async()=>{
 assert.match(await cmd('.aovivo'),/Não há alertas/);
 assert.match(await cmd('.enquete jogo | A | B'),/permissão/);
 const ask=content=>bot.handle({content,guildId:'333',channelId:'444',author:user('777'),member:{},mentions:{users:new Map()},channel:{permissionsFor:()=>({has:p=>p==='SendPolls'})},guild:{members:{me:{}}}});
 assert.match(await ask('.enquete jogo | A | a'),/diferentes/);
 const result=await ask('.enquete Qual jogo? | Valorant | Minecraft');
 assert.equal(result.poll.duration,24);
 assert.deepEqual(result.poll.answers,[{text:'Valorant'},{text:'Minecraft'}]);
});

test('aprende só o estilo solicitado e respeita a desativação',async()=>{
 assert.match(await cmd('Sherex, prefiro respostas curtas','852'),/Combinado/);
 assert.match(await cmd('.memoria','852'),/curtas/);
 assert.match(await cmd('.memoria off','852'),/desligada/);
 await cmd('Sherex, prefiro respostas detalhadas','852');
 assert.match(await cmd('.memoria','852'),/desligado/);
});

test('diretório do Discord exige a conta fundadora e responde em privado',async()=>{
 const out=[];
 const click=id=>events.interactionCreate({isButton:()=>true,customId:'sx:servers-0',user:{id},guildId:'33',reply:async p=>out.push(p)});
 await click('2');
 assert.equal(out[0].flags,64);assert.equal(out[0].embeds,undefined);
 await click('1');assert.equal(out[1].flags,64);assert.match(out[1].embeds[0].title,/6\.0/);assert.ok(out[1].embeds[0].description);
});

test('estilo, votos, volume, zoeira e tribunal respeitam os controles',async()=>{
 assert.match(await cmd('.avaliar exemplo','876'),/com exemplos/);
 assert.match(await cmd('.memoria','876'),/com exemplos/);
 assert.match(await cmd('.avaliar 👍','876'),/Valeu/);
 assert.match(await cmd('.avaliar 👎','876'),/30 segundos/);
 assert.match(await cmd('.volumedj 20','876'),/gerencia/);
 assert.match(await cmd('.roast @outro','876'),/voluntária/);
 assert.match(await cmd('.tribunal','876'),/Use .tribunal/);
 assert.match(await cmd('.memoria off','876'),/desligada/);
 assert.match(await cmd('.avaliar curta','876'),/desligada/);
});

test('ajuda e memes no chat',async()=>{
 assert.match(await cmd('.memes bora bill'),/Ceará/);
 assert.match(await cmd('.ajuda pley'),/ajuda play/);
 assert.match(await cmd('.limpar --help'),/quantidade_ou_tudo/);
});

test('play por resposta usa só mídia própria encaminhada pelo dispatcher',async()=>{
 const files=new Map(['foto.png','um.mp3','dois.mov'].map((name,i)=>[i,{name,size:124,url:'https://cdn.discordapp.com/attachments/44/11/'+name}]));
 const play=(content,media)=>bot.handle({content,type:19,guildId:'53',channelId:'44',reference:{channelId:'44'},member:{voice:{channelId:'55'}},author:user('2'),attachments:new Map(),mentions:{users:new Map()},channel:{},guild:{members:{}}},false,false,false,media);
 assert.match(await play('.play'),/mensagem sua/);
 assert.match(await play('.play',files),/2 arquivos/);
 assert.equal(await play('.play 2',files),'dois.mov');
 assert.equal(await play('.play',new Map([[1,files.get(1)]])),'um.mp3');
 assert.match(await play('.play 3',files),/1 a 2/);
});
