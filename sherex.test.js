import test from 'node:test';
import assert from 'node:assert/strict';
import { createBot } from './sherex.js';
import { openNames } from './names.js';
import { parseCity,weather } from './services.js';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const env={CF_ACCOUNT_ID:'test',CF_API_TOKEN:'fake'};
const setup=(overrides={})=>{
  const bot=createBot({names:new Map(),env,cooldown:0,get:async()=>{throw Error('offline')},...overrides});
  return (text,other={})=>bot.handle({text,channel:'1',user:'2',id:'3',guild:'4',display:'Teste',...other});
};
test('identidade, criador e respostas ao bot',async()=>{
 const run=setup();
 assert.equal(await run('fala galera'),undefined);
 assert.equal(await run('sherexinho oi'),undefined);
 assert.equal(await run('quem é Sherex?'),'eu sou sherex um app que responde as suas perguntas');
 assert.equal(await run('Sherex, quem te criou?'),'Quem me criou foi o Kamps (@tgrcampos), um developer experiente e fundador do Grupo Aliança e da RGK Team.');
 assert.match(await run('quem criou o Sherex?'),/Kamps/);
 assert.match(await run('<@3> oi'),/Teste/);
 assert.match(await run('ajuda',{replyToBot:true}),/RGK/);
});
test('apelidos consentidos, isolados, persistentes e removíveis',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'sherex-test-'));
 let db=openNames(dir);
 try{
   await setup({names:db})('sherex me chama de Kamps');
   db.close();db=openNames(dir);
   const run=setup({names:db});
   assert.match(await run('sherex qual meu nome?'),/Kamps/);
   for(const other of [{guild:'5'},{user:'9'}])assert.doesNotMatch(await run('sherex oi',other),/Kamps/);
   assert.match(await run('sherex me chama de @everyone'),/Escolhe/);
   await run('sherex esquecer');
   assert.doesNotMatch(await run('sherex oi'),/Kamps/);
 }finally{db.close();rmSync(dir,{recursive:true,force:true})}
});
test('contexto isolado, máximo 6 trocas e expiração',async()=>{
 let now=0,received;
 const run=setup({clock:()=>now,get:async(url,p,o)=>{received=JSON.parse(o.body).messages;return {result:{response:'ok'}}}});
 for(let i=0;i<8;i++) await run('sherex papo '+i);
 assert.equal(received.length,14);
 assert.doesNotMatch(JSON.stringify(received),/papo 0/);
 assert.match(received[1].content,/papo 1/);
 await run('sherex teste',{channel:'7'});assert.equal(received.length,2);
 await run('sherex teste',{user:'5'});assert.equal(received.length,2);
 now+=1800001;await run('sherex teste');assert.equal(received.length,2);
 await run('sherex esquecer');await run('sherex passei');assert.equal(received.length,2);
});
test('cota 429 usa Wikipédia sem enviar contexto e volta à IA',async()=>{
 let attempts=0;
 const run=setup({get:async(url,p)=>{
  if(url.includes('cloudflare')){if(++attempts===1)throw Object.assign(Error(),{status:429});return {result:{choices:[{message:{content:'voltei'}}]}}}
  assert.equal(p.gsrsearch,'Júpiter');return {query:{pages:[{title:'Júpiter',pageid:123,extract:'Planeta'}]}};
 }});
 assert.match(await run('sherex o que é Júpiter?'),/curid=123/);
 assert.equal(await run('sherex voltou?'),'voltei');
});
test('busca direta, web opcional e falha controlada',async()=>{
 const run=setup({env:{...env,BRAVE_SEARCH_KEY:'dummy'},get:async(url,p)=>{
   if(url.includes('wikipedia'))return {};
   assert.equal(p.safesearch,'strict');return {web:{results:[{title:'Teste',url:'https://example.com'}]}};
 }});
 assert.match(await run('sherex web futebol'),/example.com/);
 assert.match(await run('sherex pesquisar zzz'),/Não achei/);
 assert.match(await setup()('sherex pergunta'),/build travou/);
});
test('previsão do print, amanhã, virada do ano e datas inválidas',async()=>{
 let q='qual o clima para o dia 18/12 no rio de janeiro rj';
 assert.deepEqual(parseCity(q),{city:'rio de janeiro',uf:'RJ'});
 const get=async url=>url.includes('geocoding')?{results:[{name:'Rio de Janeiro',admin1:'Rio de Janeiro',latitude:-22,longitude:-43}]}:{daily:{time:['2026-12-17','2026-12-18','2027-01-01'],temperature_2m_min:[21,22,23],temperature_2m_max:[25,27,29],precipitation_probability_max:[33,34,35]}};
 for(const s of [q,'clima em Rio de Janeiro amanhã']) assert.match(await weather(s,get),/18\/12\/2026.*\n.*34%/);
 assert.match(await weather('clima no Rio de Janeiro 1/1',get),/01\/01\/2027/);
 assert.match(await weather('clima no Rio de Janeiro 31/02',get),/intervalo/);
});
test('limite individual de mensagens',async()=>{
 const run=setup({clock:()=>1,cooldown:3500});
 assert.ok(await run('sherex oi'));assert.equal(await run('sherex oi'),undefined);
 assert.ok(await run('sherex oi',{user:'9'}));
});
import {parseCity as cidade} from './services.js';
import {deepStrictEqual} from 'node:assert';
test('cidade e UF com amanhã acentuado no fim',()=>{
  for(const dia of ['amanhã','depois de amanhã','amanha'])
    deepStrictEqual(cidade('clima no Rio de Janeiro RJ '+dia),{city:'Rio de Janeiro',uf:'RJ'});
});
test('papo por servidor, sem capturar terceiros ou comandos',async()=>{
 let now=1,calls=0;
 const run=setup({clock:()=>now,get:async()=>{calls++;return {result:{response:'boa'}}}});
 assert.match(await run('.papo'),/até .fim/);
 for(const other of [{guild:'8'},{user:'8'},{restricted:true},{otherReply:true},{attachment:true}])assert.equal(await run('oi',other),undefined);
 for(const q of ['.outro','/outro','<@7> oi','https://example.com','@everyone','meu número 12345678'])assert.equal(await run(q),undefined);
 assert.equal(calls,0);now+=299999;
 assert.equal(await run('e amanhã?'),'boa');
 now+=299999;assert.equal(await run('e depois?'),'boa');
 now+=86400000;assert.equal(await run('e depois disso?',{channel:'8'}),'boa');
 assert.match(await run('sherek papo'),/ligado/);
 assert.match(await run('2+3'),/5/);
 assert.match(await run('.fim'),/encerrado/);
 assert.equal(await run('oi'),undefined);
 assert.match(await run('.papo',{disabled:true}),/pausado/);
});
test('fim durante pedido descarta resposta e contexto',async()=>{
 let release;
 const run=setup({get:()=>new Promise(done=>release=done)});
 await run('.papo');const p=run('teste agora');await Promise.resolve();
 await run('.fim');release({result:{response:'teste'}});assert.equal(await p,undefined);
});
test('cota confirmada, pausa e recuperação sem repassar conversa pessoal',async()=>{
 let now=100,calls=0;
 const run=setup({clock:()=>now,get:async url=>{
 assert.ok(url.includes('cloudflare'));calls++;
 if(calls===1)return {errors:[{code:3036}]};
 return {result:{response:'voltei'}};
 }});
 await run('.papo');
 assert.match(await run('como você tá?'),/build travou/);
 assert.match(await run('tô feliz demais'),/build travou/);assert.equal(calls,1);
 now+=300001;assert.equal(await run('sherex voltou?'),'voltei');
});
test('papo sobrevive reinício e .fim cancela em todo servidor',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'papo-'));
 let names=openNames(dir);
 try{
  await setup({names})('.papo');
  names.close();names=openNames(dir);
  const run=setup({names});
  assert.match(await run('oi',{channel:'991'}),/Salve/);
  assert.equal(await run('oi',{guild:'999'}),undefined);
  await run('.fim',{channel:'991'});
  assert.equal(await run('oi'),undefined);
 }finally{names.close();rmSync(dir,{recursive:true,force:true})}
});
test('mesa online, busca, cache e rodada mista',async()=>{
 const {onlineSounds,pickSound,searchLink}=await import('./effects.js');
 let calls=0;
 const guild={soundboardSounds:{fetch:async()=>{calls++;return [{soundId:'22',name:'Olha'},{soundId:'23',name:'Rísada'},{soundId:'24',name:'off',available:false}]}}};
 const pool=await onlineSounds(guild);
 assert.deepEqual(pool,['22','23']);
 assert.deepEqual(await onlineSounds(guild,'risada'),['23']);
 assert.equal(calls,1);
 const bag=new Set();
 for(let i=0;i<14;i++){const s=await pickSound({},'999888',pool);bag.add(s.file||s.soundId)}
 assert.equal(bag.size,14);
 assert.match(searchLink('som & oi'),/name=som%20%26%20oi>/);
 assert.deepEqual(await onlineSounds({}),[]);
 assert.equal(await pickSound({},'2',[],true),null);
});
test('print: manhã logo depois sem nome, com canal e autor isolados',async()=>{
 let now=Date.parse('2026-12-17T20:45:00Z');
 const run=setup({clock:()=>now,cooldown:3500});
 assert.match(await run('sherex quantas horas falta para 10:30'),/16 h e 45 min.*10:30 de amanhã/);
 for(const other of [{user:'5'},{channel:'9'},{guild:'6'},{restricted:true},{otherReply:true},{attachment:true},{privateProfile:true}])assert.equal(await run('manhã',other),undefined);
 assert.match(await run('manhã'),/16 h e 45 min/);
 assert.match(await run('e de noite?'),/4 h e 45 min.*22:30/);
 await run('.fim');assert.equal(await run('manhã'),undefined);
 await run('sherex oi');now+=180001;assert.equal(await run('oi'),undefined);
});
test('continuação com contexto e busca sem chave com termo limpo',async()=>{
 let received;
 const run=setup({get:async(url,p,o)=>{
 if(url.includes('cloudflare')){received=JSON.parse(o.body).messages;return {result:{response:'boa'}}}
 assert.equal(url,'https://api.mwmbl.org/api/v2/search/');
 assert.deepEqual(p,{q:'Discord'});
 return {results:[{title:'Discord',url:'https://discord.com/',content:'Aplicativo'},{url:'javascript:123',title:'ruim'}]};
 }});
 await run('sherex me recomenda um jogo');
 assert.equal(await run('e outro?'),'boa');
 assert.equal(received.length,4);
 assert.equal(await run('.web Discord <@123>'), '**Discord**\nAplicativo\n<https://discord.com/>');
});
test('ranking aceita apenas arquivos e botões válidos e únicos',async()=>{
 const {parseBrazil}=await import('./instants.js');
 const row=(file,name)=>"play('/media/sounds/"+file+".mp3', 'loader-1', '"+name+"')";
 const chart=parseBrazil(row('teste','teste-22')+row('teste','outro')+row('../ruim','host')+row('nsfw','ruim'));
 assert.deepEqual([...chart],[['teste-22','teste.mp3']]);
});
test('vocativo em qualquer posição, reação curta, identidade e despedida',async()=>{
 let calls=0;
 const run=setup({get:async()=>{calls++;return {result:{response:'Sou uma assistente treinada pela Mistral AI.'}}}});
 assert.equal(await run('minhasherex oi'),undefined);
 assert.match(await run('2+3 sherex?'),/^5$/);
 assert.match(await run('quanto é, sherex, 3+4?'),/^7$/);
 assert.equal(await run('massa'),undefined);
 assert.match(await run('Ele é uma IA própria e responde'),/Sherex/);
 assert.match(await run('qual seu modelo?'),/Kamps/);
 assert.equal(calls,0);
 assert.match(await run('conta mais'),/bastidores/);
 assert.match(await run('xau sherex'),/próxima/);
 assert.equal(await run('oi'),undefined);
});
test('grupo autorizado usa várias falas e descarta assunto individual antigo',async()=>{
 let payload;
 const run=setup({get:async(url,p,o)=>{payload=JSON.parse(o.body);return {result:{response:'bora'}}}});
 await run('sherex explica Ottawa');
 await run('.fim');
 const person={participant:true,group:[{autor:'pessoa 1',fala:'vamos jogar'},{autor:'Sherex',fala:'qual jogo?'},{autor:'pessoa 2',fala:'xadrez'}]};
 assert.equal(await run('e quem começa?',{person}),'bora');
 assert.match(payload.messages.at(-1).content,/xadrez/);
 assert.match(payload.messages.at(-1).content,/vamos jogar/);
 assert.doesNotMatch(JSON.stringify(payload),/Ottawa/);
 assert.equal(await run('e quem começa?',{person,restricted:true}),undefined);
});

test('perguntas públicas sem prefixo e clima sem URL',async()=>{
 assert.match(await setup()('que horas são'),/Brasília/);
 assert.ok(await setup()('isso funciona?'));
 for(const x of ['otherReply','privateProfile','restricted','disabled','attachment'])assert.equal(await setup()('que horas são?',{[x]:true}),undefined);
 const get=async(url,p)=>url.includes('geocoding')&&p.name==='fortaleza'?{results:[{name:'Fortaleza',admin1:'Ceará'}]}:{daily:{time:['2026-12-17'],temperature_2m_min:[25],temperature_2m_max:[31],precipitation_probability_max:[80]}};
 const result=await setup({get})('clima fortaleza ceara');
 assert.match(result,/Fortaleza · Ceará/);assert.doesNotMatch(result,/https|www/);
 assert.deepEqual(parseCity('clima natal rio grande do norte'),{city:'natal',uf:'RN'});
});
