import {randomInt} from 'node:crypto';
import {normal} from './resenha.js';

const temas={
 gamer:['Meu duo disse “confia” e pulou da ponte. Confiei. Agora a gente tá assistindo o resto da partida.','O cara abriu o microfone pra falar “silêncio” e trouxe a feira inteira de domingo pra call.','Meu PC roda tudo, mano. O ventilador, o relógio e, se eu insistir, até o jogo.','Pedi uma call tranquila. Entrou um mano com o microfone dentro da air fryer.','Falei “só mais uma” ontem. Hoje o porteiro já me deu bom dia duas vezes.','Meu squad é muito unido. Um erra o caminho e os outros três vão buscar. Aí se perdem quatro.','Fui jogar no modo história. A história é que eu perdi o tutorial.','Meu amigo disse que ia carregar o time. Tá lá até agora em 99%.'],
 escola:[
 'A professora pediu uma redação sobre coragem. Entreguei só o título. Ela teve coragem de me dar zero.',
 'A prova era em dupla. Eu e a dúvida fizemos tudo juntos.',
 'Meu grupo dividiu o trabalho direitinho. Eu fiz a pesquisa, os slides e a apresentação. Os outros dividiram o salgadinho.',
 'Estudei tanto pra prova de geografia que, quando vi a primeira questão, soube exatamente onde eu tava. Em apuros.',
 'Na aula de português, pediram um exemplo de futuro do pretérito. Eu teria estudado.',
 'O professor disse que a resposta tava na cara. A fiscal me pegou olhando pro colega.'
 ],
 trabalho:[
 'Meu chefe perguntou onde eu me vejo em cinco anos. Falei que depende de quanto tempo falta pra acabar essa reunião.',
 'Pedi aumento. Agora também faço o serviço do Renato.',
 'A reunião de alinhamento foi ótima. Todo mundo concordou que precisa de menos reuniões. Marcamos uma pra resolver isso.',
 'Na entrevista perguntaram se eu trabalho bem sob pressão. Falei que sim, mas prefiro sob pagamento.',
 'Coloquei Excel avançado no currículo. Já tô na coluna ZZ.',
 'Meu horário é flexível. Entro cedo ou muito cedo.'
 ],
 tecnologia:[
 'Meu computador pediu pra fechar os programas que eu não uso. Fechei a planilha da academia.',
 'Troquei minha senha pra incorreta. Agora, quando eu esqueço, o próprio site me lembra.',
 'O técnico perguntou se a internet cai muito. Quando a internet voltou, ele já tinha encerrado o atendimento.',
 'Meu celular reconhece meu rosto de manhã. Minha autoestima não tem essa coragem.',
 'Comprei uma impressora sem fio. Até agora também tá sem imprimir.',
 'Fiz backup das minhas fotos em três lugares. Agora tenho três mil fotos do meu dedo.'
 ],
 cotidiano:[
 'Fui correr atrás dos meus sonhos. O ônibus passou direto.',
 'Tentei economizar fazendo café em casa. Falta só vender uns quatrocentos cafés pra pagar a máquina.',
 'O despertador tocou e eu levantei na hora. Na hora do almoço.',
 'Abri a geladeira pela quinta vez. Dessa vez fui só pedir desculpa pela insistência.',
 'O vendedor disse que o sofá cabia no meu orçamento. Esqueceu de perguntar a largura da porta.',
 'Meu vizinho começou a tocar bateria às seis da manhã. Ainda bem que eu tava acordado ensaiando trompete.'
 ],
 trocadilho:[
 'Por que o elevador nunca conta fofoca? Porque uma hora alguém aperta e ele entrega o andar todo.',
 'Qual é o cúmulo da paciência? Esperar o banco de praça render juros.',
 'Fui comprar um relógio usado. Desisti quando vi que ele já vinha com os dias contados.',
 'O que o zero falou pro oito? Belo cinto!',
 'Por que a vírgula saiu da corrida? Precisava dar uma pausa.',
 'O que a tomada falou pro carregador? Você só me procura quando tá sem energia.'
 ],
 sherex:[
 'Fui organizar a call por ordem de chegada. O eco do Pedro ficou em segundo, terceiro e quarto.',
 'Pediram pra eu tirar um print da call. Mandei uma foto de oito bolinhas verdes e ninguém fazendo a missão.',
 'Abri uma votação pra escolher o próximo jogo. Ganhou tanto faz. Procurei na loja e não achei.',
 'Me pediram pra tocar uma música que todo mundo conhece. Toquei o barulho de entrar na call. Três pessoas falaram quem entrou?',
 'A galera me pediu um resumo de duas horas de call. Ficou assim. Espera aí que eu já volto.',
 'Fui conferir quem tava comendo vinte e oito gigas. Era eu. Mas em minha defesa, o arquivo se chamava biscoito.'
 ]
};
export const todas=Object.values(temas).flat();
const aliases={pc:'tecnologia',informatica:'tecnologia',valorant:'gamer',jogos:'gamer',jogo:'gamer',games:'gamer',trampo:'trabalho',faculdade:'escola',call:'sherex',discord:'sherex',trocadilhos:'trocadilho',aleatoria:'',outra:'',mais:''};
const baralhos=new Map();
const sessoes=new WeakMap();
export function contar(chave,tema=''){
 const t=normal(tema).replace(/[.!?]+$/,'');
 const categoria=Object.hasOwn(aliases,t)?aliases[t]:t;
 if(categoria&&!Object.hasOwn(temas,categoria))return {text:'Temas de piada: '+Object.keys(temas).join(', ')+'. Experimente .piada gamer.'};
 const lista=categoria?temas[categoria]:todas;
 const voz=chave&&typeof chave==='object';
 if(voz&&!sessoes.has(chave))sessoes.set(chave,new Map());
 const cache=voz?sessoes.get(chave):baralhos;
 const key=voz?categoria:chave+':'+categoria;
 let deck=cache.get(key);
 if(!deck){
  if(cache.size>=500)cache.delete(cache.keys().next().value);
  deck={restantes:[]};
  cache.set(key,deck);
 }
 if(!deck.restantes.length)deck.restantes=lista.slice();
 const a=deck.restantes;
 let i=randomInt(a.length);
 if(a.length>1&&a[i]===deck.ultima)i=(i+1)%a.length;
 deck.ultima=a.splice(i,1)[0];
 return {text:deck.ultima,tema:categoria};
}
export function pedidoPiada(texto,anterior,chave){
 const n=normal(texto).replace(/[.!?,]+$/,'');
 if(anterior!=null&&/^(?:(?:me )?(?:manda|conta|diz|fala) )?(?:outra|mais uma|outra dessas|mais uma dessas)$/.test(n))return contar(chave,anterior);
 const pedido=n.match(/^(?:(?:me )?(?:conta|conte|manda|mande|fala|diz|quero ouvir) (?:ai |pra mim )?)?(?:(uma|outra) )?piada(?: (?:sobre |de |do |da )?([a-z]+))?(?: por favor)?$/);
 if(!pedido)return;
 const escolha=contar(chave,pedido[2]||(pedido[1]==='outra'?anterior:''));
 if(escolha.tema!=null)return escolha;
}
