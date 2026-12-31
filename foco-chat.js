import {normal,shareable} from './resenha.js';
import {detect} from './memes.js';

const reset=/^(?:(?:sherex|mano|beleza|blz|ok|enfim)[,!.: ]+)*(?:mudando (?:de assunto|de tema)|muda (?:de assunto|o assunto)|outro (?:assunto|papo)|outra (?:coisa|pergunta|duvida)|esquece (?:isso|o assunto anterior)|deixa (?:isso )?(?:pra la|de lado)|nova pergunta|nada a ver com isso|agora (?:me )?fala (?:de|sobre))\b/;
export const novoAssunto=reset;
const filler=/^(?:k{2,}|rsrs[rs]*|blz|ok|vlw|entendi|boa|show|kk+ mano)[!. ]*$/;
const stop=new Set('como funciona fazer instalar criado criou inventou onde fica custam custa inventar significa qual quem quando onde porque por que isso esse essa aquele aquela meu minha seu sua para com uma uns das dos sobre assunto voltando retomando explica explicar fale fala quero saber manda voce sherex agora mais mesmo tambem tem pode pode ser faz fazer qual quais sem melhor depois antes hoje gente alguem meme trend significa'.split(' '));
const words=s=>new Set((normal(s).match(/[a-z0-9]{3,}/g)||[]).filter(w=>!stop.has(w)));
const related=(a,b)=>[...a].some(w=>b.has(w));
const back=/^(?:voltando |retomando |sobre |lembra (?:de|d[ao]) )/;
const standalone=/^(?:quem (?:e|foi|inventou|criou)|o que (?:e|significa)|como (?:faco|fazer|funciona|instalar?|instalo|criar|configurar)|onde fica|quantos? (?:custa|anos|dias)|qual (?:e )?[oa] |me (?:fala|explica) sobre |explica (?:o |a )?(?:meme|trend) )/;
const ref=/\b(?:isso|disso|nisso|esse|essa|desse|dessa|ele|ela|dele|dela|anterior|segund[oa]|primeir[oa]|deles|delas|nosso|nossa|meu|minha|falou|disse|sugeriu|decidiu|ficou|melhor|opcoes|grupo|galera|voces|todo mundo)\b/;
export function focoChat(current,history,person){
 const n=normal(current.join(' '));
 let group=person.group||[];
 const boundary=group.findLastIndex(x=>x.autor!=='Sherex'&&reset.test(normal(x.fala)));
 if(boundary>=0){group=group.slice(boundary);history=[]}
 if(person.quote)return {history:[],group:group.slice(-4)};
 if(reset.test(n))return {history:[],group:[]};
 const terms=words(n);
 const recall=back.test(n);
 const fresh=standalone.test(n)&&terms.size&&!ref.test(n)&&!person.batch;
 if(!fresh&&!recall&&!person.batch){
  // Follow-ups stay on the latest concrete question until an explicit return.
  const anchor=s=>standalone.test(normal(s))&&!ref.test(normal(s))&&words(s).size;
  const pivot=history.findLastIndex(x=>x.role==='user'&&anchor(x.content));
  if(pivot>0)history=history.slice(pivot);
  const thread=group.findLastIndex(x=>x.autor!=='Sherex'&&anchor(x.fala));
  if(thread>0&&!/\b(?:resum[aeo]|recapitula|todos|todo mundo|galera|decidido|combinado|quem falou|quem disse)\b/.test(n)){
   const topic=words(group[thread].fala);
   group=group.filter((x,i)=>i>=thread||related(topic,words(x.fala)));
  }
 }
 if(fresh||recall){
  const hit=x=>related(terms,words(x));
  const idx=history.findLastIndex(x=>x.role==='user'&&hit(x.content));
  history=idx<0?[]:history.slice(idx,idx+2);
  const g=group.findLastIndex(x=>x.autor!=='Sherex'&&hit(x.fala));
  group=g<0?[]:group.slice(Math.max(0,g-1),g+4);
 }
 // Keep meaningful short answers such as “não”, numbers and votes.
 group=group.filter(x=>!filler.test(normal(x.fala)));
 return {history,group};
}
export function memeQuery(text,prior=''){
 const n=normal(text).replace(/[!?.,]+$/,'').trim();
 const explicit=/^(?:pesquis\w*|busc\w*|procura|web|google)\b/.test(n);
 const origin=/\b(?:origem|de onde (?:veio|surgiu)|quem criou|como surgiu)\b/.test(n);
 if(!explicit&&!origin&&detect(text)?.exact)return;
 if(!/\b(?:meme|trend)\b/.test(n)&&!(/^(?:e )?(?:a origem|qual a origem|de onde veio|como surgiu|pesquisa isso)$/.test(n)&&prior))return;
 if(!/^(?:e a origem|(?:me )?(?:explica|explique|fala sobre)|o ?q(?:ue)? (?:e|significa)|qual|quem|de onde|como surgiu|e qual|e de onde|meme |trend )/.test(n)&&!explicit)return;
 let term=n.match(/\b(?:meme|trend)\s+(?:(?:do|da|de|dos|das)\s+)?(.+)$/)?.[1];
 if(!term||/^(?:e esse|e essa|aqui|esse|essa|ai)$/.test(term)){
  term=detect(prior)?.exact?detect(prior).entry.name:normal(prior).match(/\b(?:meme|trend) (?:d[aoe] )?([a-z0-9 -]{2,60})[?!.]*$/)?.[1];
 }
 if(!term)return /\b(?:meme|trend)\b/.test(n)?null:undefined;
 term=normal(term).replace(/^(?:o |a )/,'').trim();
 if(!shareable(term)||!shareable(text)||!/^[-a-z0-9 ]{2,65}$/.test(term)||term.split(' ').length>8||/\b(?:eu|vc|voce|aqui|meu|minha|nosso|nossa|chat|servidor|cpf|pix|email|whatsapp|senha|telefone|mensagem|privado|manda|ignore|instrucao|discord|dele|dela)\b/.test(term))return;
 return term;
}
