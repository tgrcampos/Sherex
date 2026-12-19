import test from 'node:test';
import assert from 'node:assert/strict';
import {opening,overtake} from './social.js';
test('sem empate, sem privados, sem primeira mensagem, ganhos agrupados',()=>{
 const others=[{id:'2',xp:30,msg:3},{id:'3',xp:50,msg:9,hidden:true}];
 assert.equal(overtake('1',{xp:20},{xp:30},others,{}),undefined);
 assert.equal(overtake('1',{xp:0},{xp:40},others,{}),undefined);
 assert.match(overtake('1',{xp:30,msg:3},{xp:40,msg:4},others,{}),/passou <@2>.*#1.*mensagens/);
 assert.match(overtake('1',{ms:5000},{ms:7000},[{id:'2',ms:6000}],{},true),/voz/);
});
test('resenha pede duas pessoas e deixa recente sem tema sensível',()=>{
 const list=['bora?','joga aí','agora','kkkk'].map((text,i)=>({id:i%2,text,time:5000+i}));
 assert.equal(opening(list,6000).length,4);
 assert.equal(opening(list,130000),undefined);
 assert.equal(opening(list.map(x=>({...x,id:1})),6000),undefined);
 list[2].text='hospital';assert.equal(opening(list,6000),undefined);
});
import {draw} from './shuffle.js';
test('sorteio com MP3 extra e remoção',()=>{
 const pool=['a','b','c.mp3'];
 let last;
 for(let i=0;i<25;i++){
  const out=pool.map(()=>draw('pool',pool));assert.equal(new Set(out).size,3);
  assert.notEqual(out[0],last);last=out.at(-1);
 }
 for(let i=0;i<10;i++)assert.notEqual(draw('pool',['a','b']),'c.mp3');
});
