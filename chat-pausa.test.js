import test from 'node:test';
import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
import {channelTalk} from './channel.js';
import {createBot} from './sherex.js';

function sala(group=[]){
 const sent=[],calls=[];
 const start=Promise.withResolvers(),go=Promise.withResolvers(),done=Promise.withResolvers();
 const bot=createBot({names:new Map(),env:{CF_ACCOUNT_ID:'test',CF_API_TOKEN:'fake'},cooldown:0,get:async(_,__,req)=>{
  calls.push(JSON.parse(req.body).messages);
  if(calls.length===1){start.resolve();await go.promise}
  return {result:{response:'Texto '+calls.length}};
 }});
 const social={privateProfile:()=>false,participant:()=>true,disabled:()=>false,groupFor:()=>group,recordReply(){}};
 const chat=channelTalk({bot,social,wait:10});
 let id=0;
 const send=(user,text)=>chat.enqueue({guildId:'g',channelId:'c',author:{id:user},id:++id,channel:{send:x=>{sent.push(x.content);done.resolve()}}},{user,text,guild:'g',channel:'c',id:'bot'},()=>sent.push('individual'));
 return {sent,calls,send,start:start.promise,go:go.resolve,done:done.promise};
}
test('correção durante geração substitui a resposta sem poluir o histórico', {timeout:2000},async()=>{
 const s=sala();
 s.send('a','Sherex, qual monitor comprar?');
 await s.start;
 s.send('a','na verdade, até 800 reais');
 s.go();
 await s.done;
 assert.deepEqual(s.sent,['Texto 2']);
 assert.match(s.calls[1].at(-1).content,/800 reais/);
 assert.doesNotMatch(JSON.stringify(s.calls[1]),/Texto 1/);
});
test('desistência não cancela a dúvida de outro autor', {timeout:2000},async()=>{
 const s=sala();
 s.send('a','Sherex, como faço bolo?');
 s.send('b','Como faço pão?');
 await s.start;
 s.send('a','Já resolvi');
 s.go();
 await s.done;
 assert.deepEqual(s.sent,['Texto 2']);
 assert.doesNotMatch(s.calls[1].at(-1).content,/bolo/);
 assert.match(s.calls[1].at(-1).content,/pão/);
});
test('resumo respeita a troca de assunto e ignora reações', {timeout:2000},async()=>{
 const s=sala([{autor:'pessoa 2',fala:'pizza de ontem'},{autor:'atual',fala:'mudando de assunto, bora jogar'}]);
 s.send('a','resume a conversa');
 await s.start;s.go();await s.done;
 assert.match(s.calls[0][0].content,/o que ficou decidido/);
 assert.doesNotMatch(s.calls[0].at(-1).content,/pizza de ontem/);
 assert.match(s.calls[0].at(-1).content,/bora jogar/);
 for(const frase of ['kkkk 😂','👍','valeu, tmj','ah tá','deu certo'])s.send('b',frase);
 await wait(60);
 assert.equal(s.calls.length,1);
 assert.deepEqual(s.sent,['Texto 1']);
});
test('cancelamento durante a escrita deixa o canal em silêncio',{timeout:2000},async()=>{
 const s=sala();
 s.send('a','Sherex, qual monitor comprar?');
 await s.start;s.send('a','Deixa pra lá');s.go();
 await wait(60);
 assert.deepEqual(s.sent,[]);
});
