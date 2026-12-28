// Regras locais para o português falado no chat. Nenhum dado sai deste módulo.
export function normal(text){
 return text.normalize('NFKD').replace(/[\p{M}\p{Cf}]/gu,'').toLowerCase().replace(/\s+/g,' ').trim();
}
export function shareable(text){
 const s=normal(text);
 return !!s&&!/^(?:[.!/;#$>]|-(?!\d))|https?:|www\.|@|<#|<:|`{3}|\d{7}|(?:\d[\s().-]*){9}|\b(?:senha|cpf|cnpj|telefone|endereco|token|chave pix|chave de api|cep|rg|cartao de credito|meu nome|me chama de)\b/.test(s);
}
function stripIntro(text){
 return normal(text).replace(/^[^\p{L}\d?+-]+/u,'').replace(/^(?:(?:e ai|e(?= (?:qual|quanto|q|quem|como|onde|por|pq|mais|menos|vezes|dividido|multiplicado|[+*/-]))|mas|entao|ai|po|mano|vei|velho|cara|galera|gente|rapaziada|tropa|uai|oxe|oxente|bah|ue|mds|kk+|me diz|me fala|alguem me diz|na moral|papo reto|fala ai)[,!:.\s]+){1,4}/,'').replace(/[?!.,: ]+$/,'');
}
// Expressões curtas, perguntas informais e pedidos sem "?".
const short=/^(?:pq+|prq|qq|q|q q|que+|oq+|o q|qnd|qdo|qnt|qm|kd|cade|e (?:mesmo|msm|serio|agora|depois|dai|amanha|hoje|ele|ela|eles|elas|isso|se|se nao|tu|voce|vc|vcs)|serio|como assim|sera|tem certeza|verdade|e verdade|procede|qual foi|qual e a boa|tudo (?:bem|bom|certo)|ta (?:bem|certo|on|ai|vivo|de pe)|pode (?:isso|ser)|mais um|mais uma|explica melhor|conta mais|que foi|que isso(?: ai)?|chove|vai chover|hoje e (?:que dia|dia quanto)|q horas sao)$/;
const hints=[
 /^(?:qual|quais|quem|onde|aonde|quando|quant[oa]s?|como|por que|o ?que|oq|o q|q q|pq|prq|qdo?|qnd|qnt[oa]?s?|qm|kd|cade|q horas|que (?:dia|horas?|tempo|ano|mes|cor|jogo|time|nome|bicho|filme|musica|cidade|lugar|tipo|significa|que|foi|isso))\b/,
 /^(?:pra|para|ate|a|de|em|com|por|desde|no|na|do|da|sobre) (?:que|q|quem|qual|quais|onde|quando|quanto|quantos|qnd)\b/,
 /^(?:da pra|tem como|tem alguma?|existe|sera que|e verdade que|e possivel|e normal|e se|vale a pena|faz sentido|precisa de|alguma ideia|to em duvida|me tira uma duvida|capital d[aeo])\b/,
 /^(?:alguem (?:sabe|conhece|tem|consegue|viu|entendeu|pode|me ajuda|vai|topa)|(?:voce|vcs?|tu|ce|ces|voces) (?:sabem?|acham?|curtem?|gostam?|tem|podem?|preferem?|conseguem?|conhecem?|entendeu|ja|vai|ta|e|faz))\b/,
 /^(?:me (?:explica|ajuda|indica|recomenda|ensina|conta|mostra|responde)|explica|explique|define|calcula|calcule|sabe (?:se|onde|como|quando|quem|qual|o que)|pode (?:me |nos )?(?:ajudar|dizer|explicar|mostrar|falar|ensinar|contar)|pesquis[ae]|busca|procura)\b/,
 /^(?:clima|temperatura|previsao do tempo|tempo (?:em|no|na)|vai (?:chover|fazer frio|fazer calor)|chove)\b/,
 /\b(?:por que|pq|quem|qual|quanto|aonde|onde|que horas|pra que|pra q|quando|como assim|o que|oq|sim ou nao|ou nao)$/,
];
export function autoQuestion(text){
 if(!shareable(text))return false;
 if(/[\p{L}\d][\s\S]*[?❓❔]/u.test(text)||/^[?❓❔]+$/.test(text.trim()))return true;
 const s=stripIntro(text);
 if(!s)return false;
 if(short.test(s)||hints.some(rx=>rx.test(s)))return true;
 if(/^(?:a|o|as|os) [a-z]+ (?:e|sao) (?:mesmo |realmente )?[a-z]+(?: mesmo| msm| ou [a-z]+)?$/.test(s))return true;
 if(/^(?:e (?:no|na|em|a|o|pro|pra)|me diz|me fala|duvida)\s+\S/.test(normal(text)))return true;
 return !!calculate(text);
}

// Uma única operação, sem avaliar código. Respostas locais continuam funcionando sem cota.
const number=String.raw`(-?\d{1,10}(?:[.,]\d{1,8})?)`;
const op=String.raw`(\+|-|x|\*|×|÷|/|mais|menos|vezes|dividido por|multiplicado por|% de|% do|por cento de)`;
const full=new RegExp('^'+number+'\\s*'+op+'\\s*'+number+'$');
const follow=new RegExp('^'+op+'\\s*'+number+'$');
const units='zero um dois tres quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove'.split(' ');
const tens='vinte trinta quarenta cinquenta sessenta setenta oitenta noventa'.split(' ');
const spoken=new Map(units.map((word,i)=>[word,i]));
spoken.set('uma',1);spoken.set('duas',2);spoken.set('catorze',14);spoken.set('cem',100);
for(const [i,word] of tens.entries()){
 const value=20+10*i;
 spoken.set(word,value);
 for(const [unit,n] of spoken)if(n>0&&n<10)spoken.set(word+' e '+unit,value+n);
}
const spokenNumber=/\b(?:vinte|trinta|quarenta|cinquenta|sessenta|setenta|oitenta|noventa)(?: e (?:uma?|dois|duas|tres|quatro|cinco|seis|sete|oito|nove))?\b|\b[a-z]+\b/g;
export function calculate(text,prior){
 let s=stripIntro(text).replace(/^(?:quanto (?:e|da|fica|vale|sao)|calcula|calcule|faz a conta|qnt (?:e|da))\s+/,'').replace(/(\d)%\s*(de|do) /,'$1 % $2 ');
 if(Number.isFinite(prior)){
  const scale=s.match(/^(?:e |agora )?(?:quanto (?:e|da|fica) )?(?:o |a )?(dobro|triplo|metade|terca parte|quadrado)(?: (?:disso|desse valor|do resultado|de tudo isso))?$/);
  if(scale){
   const value=({dobro:prior*2,triplo:prior*3,metade:prior/2,'terca parte':prior/3,quadrado:prior**2})[scale[1]];
   if(!Number.isFinite(value)||Math.abs(value)>Number.MAX_SAFE_INTEGER)return;
   return {value,text:value.toLocaleString('pt-BR',{maximumFractionDigits:10})};
  }
 }
 if(/\b(?:mais|menos|vezes|dividido|multiplicado|por cento)\b|[+*×÷]/.test(s)){
  s=s.replace(spokenNumber,word=>spoken.get(word)??word);
 }
 const convert=s.replace(spokenNumber,w=>spoken.get(w)??w).match(/^(\d{1,6}(?:[.,]\d{1,4})?)\s*(dias?|horas?|h|minutos?|min|segundos?|s|km|quilometros?|m|metros?|cm|centimetros?|kg|quilos?|gramas?|g)\s+(?:em|pra|para|sao quant[oa]s?)\s+([a-z]+)$/);
 if(convert){
  const units=[['s segundo segundos',1,0],['min minuto minutos',60,0],['h hora horas',3600,0],['dia dias',86400,0],['cm centimetro centimetros',1,1],['m metro metros',100,1],['km quilometro quilometros',100000,1],['g grama gramas',1,2],['kg quilo quilos',1000,2]];
  const unit=w=>units.find(([names])=>names.split(' ').includes(w));
  const a=unit(convert[2]),b=unit(convert[3]);
  if(a&&b&&a[2]===b[2]){
   const value=Number(convert[1].replace(',','.'))*a[1]/b[1];
   const names=b[0].split(' ');
   return {value,text:value.toLocaleString('pt-BR',{maximumFractionDigits:10})+' '+names[value===1?names.length-2:names.length-1].replace('centimetro','centímetro').replace('quilometro','quilômetro')};
  }
 }
 const match=s.match(full),extra=Number.isFinite(prior)&&s.match(follow);
 if(!match&&!extra)return;
 const a=match?Number(match[1].replace(',','.')):prior;
 const sign=match?match[2]:extra[1],b=Number((match?match[3]:extra[2]).replace(',','.'));
 let value;
 switch(sign){
  case '+':case 'mais':value=a+b;break;
  case '-':case 'menos':value=a-b;break;
  case '÷':case '/':case 'dividido por':
   if(!b)return {text:'Não dá pra dividir por zero. Essa conta até o Discord mutou 😅'};
   value=a/b;break;
  case '% de':case '% do':case 'por cento de':value=a*b/100;break;
  default:value=a*b;
 }
 if(Number.isInteger(value)&&!Number.isSafeInteger(value))return;
 return {value,text:value.toLocaleString('pt-BR',{maximumFractionDigits:10})};
}

const regional=[
 ['uai','trem','sô'],['papo reto','qual foi','maneiro'],['daora','mano','suave'],
 ['oxe','bora','arretado'],['massa','meu rei','barril'],['bah','tri','capaz'],
 ['égua','pai d’égua','bora'],['vixe','bora','da hora'],['bão','trem','brabo'],
 ['visse','eita','aperreio'],['piá','de boa','guri'],['top','véi','de rocha']
];
export function regionalHint(question,history,person){
 const past=[...history.filter(x=>x.role==='assistant').map(x=>x.content),...(person?.group||[]).filter(x=>x.autor==='Sherex').map(x=>x.fala)].slice(-3).join(' ');
 const fresh=regional.filter(list=>!list.some(word=>normal(past).includes(normal(word))));
 const pool=fresh.length?fresh:regional;
 const match=pool.find(list=>list.some(word=>(' '+normal(question).replace(/[?!,.]/g,' ')+' ').includes(' '+normal(word)+' ')));
 return (match||pool[Math.floor(Math.random()*pool.length)]).join(', ');
}
export function casualFallback(q,serious){
 const s=stripIntro(q);
 if(/^(?:tudo (?:bom|bem|certo)|ta (?:bem|ai|on|vivo)|e tu|e vc|e voce)$/.test(s))return serious?'Tô por aqui. E você?':'Tô na área, firme igual o amigo que nunca sai da call kkk. E tu?';
 if(/^(?:qual (?:a )?boa|bora|partiu|bora jogar)$/.test(s))return serious?'Qual é o plano?':'Bora! Hoje eu fico de técnico, minha mira tá de folga kkk';
 if(/^(?:ovo ou galinha|o que veio primeiro (?:o )?ovo ou (?:a )?galinha)$/.test(s))return 'O ovo. Já tinha bicho botando ovo bem antes de existir galinha.'+(serious?'':' A galinha chegou atrasada na call 😅');
 if(/^(?:pq|por que|cade|quem|kd|oq|o que|q|como|quando|qual|qual deles|onde|e agora|como assim|serio|e mesmo)$/.test(s)||/^[?❓❔]+$/.test(q))return serious?'A qual parte você se refere?':'Pera, qual parte do papo? Me dá só uma pista aí 👀';
}

// Os rótulos anônimos servem apenas para a IA relacionar as falas.
export function chatAnswer(text,group){
 if(!group)return text;
 return text
  .replace(/^(?:[-•]\s*)?\*{0,2}(?:para )?(?:a )?(?:pessoa\s*#?\d+|autor atual|atual|sherex)\*{0,2}\s*[:,—-]\*{0,2}\s*/gim,'')
  .replace(/\b(?:[Aa] )?[Pp]essoa\s*#?\d+\b/g,(label,i)=>!i||/^[AP]/.test(label)?'Alguém do chat':'alguém do chat')
  .replace(/\b(?:o autor atual|a pessoa atual|o usuário atual)\b/gi,'você')
  .trim();
}
