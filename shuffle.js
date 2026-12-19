import {randomInt} from 'node:crypto';
const decks=new Map();
const defaults=Array.from({length:12},(_,i)=>i+1);
export function draw(id,pool=defaults){
 const deck=decks.get(id)||{bag:[]};
 const signature=pool.join('|');
 if(!deck.bag.length||deck.signature!==signature){
  deck.signature=signature;
  deck.bag=[...pool];
  for(let i=deck.bag.length-1;i>0;i--){
   const j=randomInt(i+1);[deck.bag[i],deck.bag[j]]=[deck.bag[j],deck.bag[i]];
  }
  if(deck.bag.length>1&&deck.bag.at(-1)===deck.last){
   const j=randomInt(deck.bag.length-1);[deck.bag[j],deck.bag[deck.bag.length-1]]=[deck.last,deck.bag[j]];
  }
 }
 deck.last=deck.bag.pop();decks.set(id,deck);return deck.last;
}
