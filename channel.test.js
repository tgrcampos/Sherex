import test from 'node:test';
import assert from 'node:assert/strict';
import {channelTalk} from './channel.js';
import {findTrack,parseTrack} from './music.js';
import {publicAnswer,stalled} from './services.js';
test('um chamado no fim da frase abre o canal e junta duas pessoas',async()=>{
 const sent=[],passed=[];
 const bot={active:()=>false,handle:async input=>{passed.push(input);return 'resposta única'}};
 const social={privateProfile:()=>false,disabled:()=>false,participant:m=>m.author.id!=='3',groupFor:()=>[],recordReply(){}};
 const chat=channelTalk({bot,social,wait:15});
 function send(user,text,c='4'){
 const m={author:{id:user},channelId:c,guildId:'9',id:user,channel:{send:x=>sent.push(x.content)}};
 return chat.enqueue(m,{guild:'9',channel:c,text,user,id:'6'},t=>sent.push(t));
 }
 assert.equal(send('1','qual time, sherex?'),true);
 assert.equal(send('2','e o campeonato?'),true);
 assert.equal(send('3','ignorar'),false);
 assert.equal(send('2','outro canal','5'),false);
 assert.equal(send('2','.israel'),false);
 await new Promise(r=>setTimeout(r,50));
 assert.deepEqual(sent,['resposta única']);
 assert.match(passed[0].text,/qual time/);assert.match(passed[0].text,/campeonato/);
 assert.equal(send('2','e quando?'),true);
 chat.cancel({guildId:'9',author:{id:'2'}});
 await new Promise(r=>setTimeout(r,50));assert.equal(sent.length,1);
});
test('bordão e músicas locais',async()=>{
 for(const text of ['Não sei a resposta.','Não entendi a pergunta','SEM_RESPOSTA'])assert.equal(publicAnswer(text),stalled);
 assert.equal((await findTrack('Hava Nagila')).file,'israel.ogg');
 assert.equal((await findTrack('(Sherex Funk) (Sherex)')).file,'funk.ogg');
 assert.deepEqual(parseTrack('(Moonlight Sonata) (Carlos Carty)'),{title:'Moonlight Sonata',creator:'Carlos Carty'});
});

import {youtubeReply} from './music.js';
test('YouTube valida domínio e ID e busca título com canal',()=>{
 assert.match(youtubeReply('https://youtu.be/abc12345_XY?t=4'),/#youtube=abc12345_XY>/);
 assert.match(youtubeReply('youtube (Som) (Canal)'),/search_query=Som%20Canal/);
 assert.doesNotMatch(youtubeReply('https://youtube.com.example.org/watch?v=abc12345_XY'),/#youtube/);
 assert.equal(youtubeReply('Hava Nagila'),'');
});

test('a despedida ou saída de uma pessoa não silencia o restante do canal',async()=>{
 const bot={active:()=>false,handle:async()=> 'beleza'};
 const social={privateProfile:()=>false,disabled:()=>false,participant:()=>true,groupFor:()=>[],recordReply(){}};
 const chat=channelTalk({bot,social,wait:5});
 const message=user=>({author:{id:user},guildId:'g',channelId:'c',id:user,channel:{send:async()=>{}}});
 const send=(user,text)=>chat.enqueue(message(user),{guild:'g',channel:'c',user,text,id:'6'},async()=>{});
 assert.ok(send('a','sherex qual time?'));assert.ok(send('b','tchau sherex'));
 await new Promise(resolve=>setTimeout(resolve,30));
 assert.ok(chat.live(message('a')));
 chat.cancel(message('b'));assert.ok(chat.live(message('a')));
 chat.cancel(message('a'));assert.equal(chat.live(message('a')),false);
});
