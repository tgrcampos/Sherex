import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {Readable} from 'node:stream';
import {registerHooks} from 'node:module';
let native=true;
try{import.meta.resolve('opusscript')}catch{
 native=false;
 const stub='export default class Opus{static Application={};delete(){} decode(){throw Error()}}';
 registerHooks({resolve(name,ctx,next){return name==='opusscript'?{url:'data:text/javascript,'+encodeURIComponent(stub),shortCircuit:true}:next(name,ctx)}});
}
const {answer,capture,audible}=await import('./listen.js');
import {group} from './voice-group.js';
test('ouvir fica pronto antes da edição do cartão e ignora quem não participou',async()=>{
 const c=new AbortController(),session=group({id:'a'},{},'');
 const speaking=new EventEmitter(),heard=[];
 const receiver={speaking,subscribe(id){heard.push(id);return new Readable({read(){}})}};
 const work=answer(receiver,'a',c.signal,()=>new Promise(()=>{}),()=>!c.signal.aborted,{},'',session);
 speaking.emit('start','b');speaking.emit('start','a');
 assert.deepEqual(heard,['a']);
 await new Promise(setImmediate);
 c.abort();await work;
 assert.equal(speaking.listenerCount('start'),0);
});
test('ouvir ignora um pacote com falha sem perder o restante da fala',{skip:!native},async()=>{
 const input=Readable.from([Buffer.from([255]),...Array(12).fill(Buffer.from([248,255,254]))]);
 const pcm=await capture(input,new AbortController().signal,()=>true,{until:Date.now()+10000});
 assert.ok(pcm.length>=7680);
});

test('não manda silêncio digital à transcrição e aceita fala baixa',()=>{
 const pcm=Buffer.alloc(16000);
 assert.equal(audible(pcm),false);
 pcm.writeInt16LE(6400,80);assert.equal(audible(pcm),false);
 for(let i=0;i<200;i+=2)pcm.writeInt16LE(75,i);
 assert.equal(audible(pcm),true);
});

test('reúne segmentos quando falta o campo de texto da transcrição',async()=>{
 const {transcribe}=await import('./listen.js');
 assert.equal(await transcribe(Buffer.alloc(1600),{},async()=>({result:{segments:[{text:' Quanto'},{text:' é dois mais dois?'}]}})),'Quanto é dois mais dois?');
});

test('ganho limitado em voz baixa sem alterar áudio forte nem silêncio',async()=>{
 const {level,prepareInput}=await import('./listen.js');
 const b=Buffer.alloc(640);assert.equal(level(prepareInput(b)),0);
 for(let j=0;j<640;j+=2)b.writeInt16LE(-120,j);
 assert.equal(level(prepareInput(b)),720);
 b.writeInt16LE(-32768,0);assert.equal(prepareInput(b),b);
});
