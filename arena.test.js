import test from 'node:test';
import assert from 'node:assert/strict';
import {arena} from './arena.js';
import {tabuleiro} from './tabuleiro.js';
import {asMessage,definitions} from './slash.js';

test('Arena • gravidade, bloqueio e empate',()=>{
 const b=tabuleiro('conecta');
 for(const i of [0,4,1,4,2])assert.ok(b.play(i));
 assert.equal(b.suggest(),23);
 b.play(4); b.play(3);
 assert.equal(b.win.length,4);
 assert.equal(b.play(1),false);
 const a=tabuleiro('velha');
 for(const i of [0,1,2,4,3,5,7,6,8])assert.ok(a.play(i));
 assert.ok(a.end);assert.deepEqual(a.win,[]);
});
test('Arena • convite, turnos, duplicidade, placar e revanche',async()=>{
 const rows={},game=arena(k=>rows[k]||{},(k,v)=>rows[k]=v,()=>Object.entries(rows).map(([k,v])=>({...v,id:k.slice(2)})));
 const m={guildId:'g',channelId:'c',author:{id:'a'},id:'42',mentions:{users:new Map([['b',{id:'b'}]])}};
 let view=game.open(m,'velha'),rev=0;
 const click=(id,action,r=rev)=>game.click({...m,user:{id},customId:['arena',42,r,action].join(':'),reply:x=>x.content,update:x=>{view=x;rev++}});
 assert.match(await click('z','aceitar'),/outra dupla/);
 assert.match(await click('a','aceitar'),/convidado/);
 await click('b','aceitar');
 assert.match(await click('b',1),/vez/);
 for(const i of [0,3,1,4,2])await click(rev%2?'a':'b',i);
 assert.match(view.embeds[0].description,/venceu/);
 assert.match(await click('a',2,rev-1),/mudou/);
 assert.equal(rows['g:a'].arena.w,1);
 assert.equal(rows['g:b'].arena.l,1);
 assert.match(game.open(m,'placar').embeds[0].description,/<@a>.*3 pts/);
 await click('b','revanche');
 assert.match(view.embeds[0].description,/desafiou/);
 rows['g:a'].hidden=true;
 assert.match(await click('a','aceitar'),/indisponível/);
});
test('Arena • comandos de barra',()=>{
 assert.equal(definitions.find(x=>x.name==='jogos').options.length,2);
 assert.equal(asMessage({commandName:'jogos',options:{data:[{value:'velha'},{user:{id:'2'}}]}},Map).content,'.jogos velha <@2>');
 assert.equal(asMessage({commandName:'fila',options:{data:[{value:1},{name:'acao',value:'agora'}]}},Map).content,'.fila agora');
});
