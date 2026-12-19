import {messages,speechParts,waitForNext,staysInVoice} from './parts.js';
import test from 'node:test';
import assert from 'node:assert/strict';
test('mensagens completas',()=>{
 const text='a'.repeat(1999)+'💚 teste. '.repeat(500);
 const parts=messages(text);
 assert.ok(parts.every(x=>x.length<=2000&&x.isWellFormed()));
 assert.equal(parts.join(''),text);
});
test('fala inteira',()=>{
 const text='Hoje vamos conversar sobre a previsão do tempo para amanhã. '.repeat(55).trim();
 assert.equal(speechParts(text).join(' '),text);
 assert.equal(speechParts('a'.repeat(501)).join(''),'a'.repeat(501));
});
test('15 segundos, fila, funk e sair',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const s={queue:[]};
 let waiting=waitForNext(s);
 t.mock.timers.tick(14999);await Promise.resolve();assert.ok(s.wake);
 s.queue.push('fala');s.wake();assert.equal(await waiting,true);
 s.queue.shift();waiting=waitForNext(s);
 t.mock.timers.tick(14999);await Promise.resolve();assert.ok(s.wake);
 t.mock.timers.tick(1);assert.equal(await waiting,false);
 assert.equal(staysInVoice('fala'),false);assert.equal(staysInVoice('funk'),true);
 s.stay=staysInVoice('meme');waiting=waitForNext(s);t.mock.timers.tick(60000);await Promise.resolve();assert.ok(s.wake);
 s.stop=true;s.wake();assert.equal(await waiting,false);
});
test('corta silêncio inicial em quadros inteiros e mantém o ataque',async()=>{
 const {trimIntro}=await import('./instants.js');
 const bytes=Buffer.alloc(3840*10);
 bytes.writeInt16LE(7000,3840*6);
 const out=trimIntro(bytes);
 assert.equal(out.length,3840*5);assert.equal(out.readInt16LE(3840),7000);
});
