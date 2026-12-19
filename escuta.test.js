import {registerHooks} from 'node:module';
import {EventEmitter} from 'node:events';
import test from 'node:test';
import assert from 'node:assert/strict';
import {group} from './voice-group.js';
registerHooks({resolve(name,ctx,next){
 if(name==='opusscript')return {url:'data:text/javascript,export default class Opus {}',shortCircuit:true};
 return next(name,ctx);
}});
const {answer}=await import('./listen.js');
test('texto inicial vira a primeira pergunta sem assinar áudio; saída cancela espera',async()=>{
 const s=group({id:'1'},{},'olá'),ctrl=new AbortController();
 const receiver={speaking:new EventEmitter(),subscribe:()=>assert.fail('assinatura indevida')};
 const run=()=>answer(receiver,'1',ctrl.signal,async()=>{},()=>!ctrl.signal.aborted,{},'resenha',s);
 assert.match(await run(),/escuta/);assert.equal(s.resume,true);
 assert.equal(s.initial,'');
 const waiting=run();await new Promise(setImmediate);
 receiver.speaking.emit('start','2');ctrl.abort();
 assert.equal(await waiting,undefined);
 assert.equal(receiver.speaking.listenerCount('start'),0);
});
