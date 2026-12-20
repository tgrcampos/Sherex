import {speak} from './sounds.js';
// Teste de síntese sem entrar em canais e sem salvar gravações.
for (let pass=1;pass<=2;pass++){
 const start=performance.now();
 const stream=await speak('Oi, gente! Bora jogar às 18:30?',false,{cacheScope:'probe',velocidade:75});
 let length=0,peak=0;
 for await(const chunk of stream){
  length+=chunk.length;
  for(let i=0;i<chunk.length;i+=4)peak=Math.max(peak,Math.abs(chunk.readInt16LE(i)));
 }
 if(length<192000||!peak||length%3840)throw Error('PCM inválido');
 console.log('Voz Sherex',pass,'pronta em',Math.round(performance.now()-start),'ms, duração',Math.round(length/192),'ms');
}
