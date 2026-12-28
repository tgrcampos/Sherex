import test from 'node:test';
import assert from 'node:assert/strict';
import {createBot} from './sherex.js';
import {autoQuestion,weatherQuestion,publicAnswer,identity} from './services.js';
import {calculate,shareable} from './resenha.js';
import {channelTalk} from './channel.js';
const env={CF_ACCOUNT_ID:'fake',CF_API_TOKEN:'fake'};
function setup(custom={}){
 const payloads=[];
 const bot=createBot({names:new Map(),env,cooldown:0,get:async (url,params,{body})=>{
  assert.match(url,/cloudflare/);
  payloads.push(JSON.parse(body).messages);
  return {result:{response:'resposta '+payloads.length}};
 },...custom});
 const input=(text,more={})=>({text,user:'55',id:'99',guild:'7',channel:'3',display:'Teste',...more});
 return {bot,payloads,input,ask:(text,more)=>bot.handle(input(text,more))};
}

test('perguntas curtas, coloquiais, sem pontuação e pedidos diretos',()=>{
 for(const text of ['pq','oq','qm','kd','q','que','quem','qnt','qual','como','por quê','😅 e depois','mano, pq','como assim','tem como','alguém sabe','me explica isso','vcs sabem jogar','tu gosta de pizza','como vai','vc ta bem','sério','é mesmo','de onde vem o leite','em que ano foi','hoje é que dia','a água é molhada','o céu é azul?','por que a água é molhada','e se eu perder','e ele','e amanhã','e em Curitiba','isso funciona❓','??','qual melhor celular','po mano da pra jogar','me conta uma piada','pode me ajudar','que cor é o céu','2+3','10% de 90','quanto é 2 vezes 3','quantas horas faltam pra 18h'])assert.equal(autoQuestion(text),true,text);
 for(const text of ['ok','top','oi','blz','massa','valeu','manda salve','tô jogando agora','boa noite','kkkkk','fui','hoje eu vou jogar','.meme?','/quiz?','!ajuda?','> qual é?','https://example.org/?id=3','@everyone quem vem?','<@4> qual foi?', 'qual é minha senha?', 'meu CPF é 111.222.333-44?', 'que telefone é esse?', 'token 123?','endereço de casa?'])assert.equal(autoQuestion(text),false,text);
});
test('contas, datas de Brasília e continuação sem usar IA',async()=>{
 const {ask,payloads}=setup({clock:()=>Date.parse('2026-12-20T02:00:00Z')});
 assert.equal(await ask('15% de 90'),'13,5');
 assert.equal(await ask('e vezes 2?'),'27');
 assert.equal(await ask('e mais 3'),'30');
 assert.equal(await ask('e dividido por 2'),'15');
 assert.match(await ask('hoje é que dia'),/19 de dezembro/);
 assert.match(await ask('que horas são?'),/23:00/);
 assert.match(await ask('que dia é amanhã'),/20 de dezembro/);
 assert.equal(await ask('quanto dá 2,5 + 1,25'),'3,75');
 assert.match(await ask('1 / 0'),/zero/);
 assert.equal(payloads.length,0);
 assert.equal(calculate('7*3+2'),undefined);
 assert.equal(calculate('e vezes 3'),undefined);
});
test('pergunta de ciência não vira previsão e cidade completa a pergunta anterior',async()=>{
 const cities=[];
 for(const q of ['o que é clima','qual a temperatura do sol?', 'como se forma a chuva','por que chove','o que é temperatura','como funciona a previsão do tempo'])assert.equal(weatherQuestion(q),false,q);
 const {ask}=setup({get:async (url,params)=>{
  if(url.includes('geocoding')){cities.push(params.name);return {results:[{name:params.name,admin1:'Ceará'}]}}
  if(url.includes('forecast'))return {daily:{time:['2026-12-18','2026-12-19'],temperature_2m_min:[22,25],temperature_2m_max:[29,30],precipitation_probability_max:[40,90]}};
  return {result:{response:'ciência'}}; }});
 assert.match(await ask('vai chover amanhã?'),/cidade/);
 assert.match(await ask('Fortaleza CE'),/19\/12\/2026.*\n.*90%/);
 assert.match(await ask('e hoje?'),/18\/12\/2026/);
 assert.match(await ask('e em Sobral?'),/sobral/i);
 assert.equal(await ask('por que chove?'),'ciência');
 assert.deepEqual(cities,['fortaleza','fortaleza','sobral']);
});
test('usa pergunta anterior, acompanha correção, respeita resposta citada e troca de assunto',async()=>{
 const {ask,payloads}=setup();
 await ask('como faço pão?');
 await ask('na verdade é bolo');
 await ask('pq');
 assert.match(JSON.stringify(payloads.at(-1)),/na verdade é bolo/);
 await ask('como assim',{replyToBot:true,replyText:'resposta 1'});
 assert.match(payloads.at(-1).at(-1).content,/refere.*resposta 1/);
 await ask('e depois?',{channel:'6',replyToBot:true,replyText:'resposta 1'});
 assert.doesNotMatch(JSON.stringify(payloads.at(-1)),/resposta 1|na verdade é bolo/);
 await ask('.fim');
 await ask('como assim');
 assert.equal(payloads.at(-1).length,2);
});
test('gírias variam sem caricatura e preservam modos personalizados',async()=>{
 const {ask,payloads}=setup();
 for(const mode of ['resenha','gamer','sério'])await ask('sherex beleza aí?',{person:{mode}});
 assert.match(payloads[0][0].content,/gíria brasileira é opcional/);
 assert.doesNotMatch(JSON.stringify(payloads[0]),/Inspiração de hoje|expressão informal de verdade/);
 assert.match(payloads[0][0].content,/sem piadas/);
 assert.match(payloads[1][0].content,/gírias gamer/);
 assert.doesNotMatch(payloads[2][0].content,/Inspiração de hoje/);
 assert.equal(publicAnswer('Eu uso Mistral AI.'),identity);
});
test('reserva sem cota usa apenas tema limpo e não envia contexto à Wikipédia',async()=>{
 const sent=[];
 const {ask}=setup({env:{},get:async (url,params)=>{sent.push(params.gsrsearch);return {query:{pages:[{title:'Marte',pageid:42,extract:'Planeta'}]}};}});
 assert.match(await ask('oq é Marte?'),/curid=42/);
 assert.match(await ask('e tu?'),/call/);
 await ask('oq é isso?');
 await ask('oq é meu amigo?');
 assert.deepEqual(sent,['Marte']);
});
test('privacidade durante conversa automática continua valendo', async()=>{
 const {ask,payloads}=setup();
 await ask('qual foi?');
 for(const text of ['senha 123456?', 'cpf 123.456.789-00', 'meu telefone é 12 3456-7890','<@456> quando?', 'quer o link https://example.com?']){
  assert.equal(shareable(text),false);
  assert.equal(await ask(text),undefined);
 }
 for(const flag of ['disabled','restricted','privateProfile','attachment','otherReply'])assert.equal(await ask('pq',{[flag]:true}),undefined);
 assert.equal(payloads.length,1);
});
test('junta perguntas e atribui as falas do histórico à mesma pessoa sem IDs, apelidos ou preferências',async()=>{
 const {bot,payloads,input}=setup();
 const delivered=[];
 const social={disabled:()=>false,privateProfile:()=>false,participant:()=>true,recordReply(){},
  groupFor(m,r,omit,labels){
   assert.deepEqual(omit,['a','b']);labels.set('55','pessoa 1');labels.set('66','pessoa 2');
   return [{autor:'pessoa 2',fala:'escolhi o time azul'},{autor:'atual',fala:'escolhi o time verde'}]
  }};
 const chat=channelTalk({bot,social,wait:5});
 const say=(id,user,text)=>chat.enqueue({id,guildId:'7',channelId:'3',author:{id:user},channel:{send:x=>delivered.push(x.content)}},input(text,{user,person:{pref:'privada',friends:['oculto']}}),()=>assert.fail());
 say('a','66','quem vai primeiro?');say('b','55','e eu?');
 await new Promise(r=>setTimeout(r,65));
 assert.deepEqual(delivered,['resposta 1']);
 const last=payloads[0].at(-1).content;
 assert.match(last,/pessoa 2","fala":"escolhi o time azul/);
 assert.match(last,/pessoa 2","fala":"quem vai primeiro/);
 assert.match(last,/atual","fala":"e eu/);
 assert.doesNotMatch(last,/oculto|privada|55|66/);
});

test('modelo de celular, API, ? solto e agradecimento com pergunta não caem em atalhos',async()=>{
 const {ask,payloads}=setup();
 for(const q of ['qual modelo de celular é bom?', 'como criar uma API?', 'vlw, mas pq?', '??'])assert.match(await ask(q),/resposta/);
 assert.equal(payloads.length,4);
 assert.equal(await ask('qual seu modelo?'),identity);
});
test('cancelar participação de quem está no contexto interrompe o lote em andamento',async()=>{
 let finish,started;
 const pending=new Promise(resolve=>{started=resolve});
 const bot={active:()=>false,handle:()=>new Promise(r=>{finish=r;started()})};
 const social={disabled:()=>false,privateProfile:()=>false,participant:()=>true,groupFor(m,r,o,l,owners){owners.add('23');return []},recordReply(){assert.fail()}};
 const chat=channelTalk({bot,social,wait:2});
 const m={id:'1',author:{id:'10'},guildId:'3',channelId:'9'};
 let count=0;
 chat.enqueue(m,{text:'e depois?',guild:'3',user:'10',channel:'9',id:'00'},()=>count++);
 await pending;
 chat.cancel({...m,author:{id:'23'}});
 finish('resposta descartada');
 await new Promise(r=>setImmediate(r));
 assert.equal(count,0);
});

test('não expõe a numeração dos participantes na resposta',async()=>{
 const {ask}=setup({get:async()=>({result:{response:'A pessoa 2 mudou o horário.\n**Pessoa 1:** E foi por causa do lanche!'}})});
 const text=await ask('pq?',{person:{group:[{autor:'pessoa 2',fala:'mudei o horário'}]}});
 assert.doesNotMatch(text,/pessoa \d/i);
 assert.match(text,/lanche/);
});
