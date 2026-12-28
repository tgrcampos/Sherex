// Frases autorais, sem baixar mídia nem armazenar conversas.
const rows=[
 ['Six seven|sixseven|seis sete','É uma reação absurda de vídeos de basquete que viralizou no TikTok. Costuma vir com as mãos alternando para cima e para baixo, sem significado fixo.','Já vi as duas mãos subindo e descendo daqui.','O placar virou coreografia.'],
 ['POV|point of view','Significa ponto de vista. Na legenda de um vídeo, coloca você dentro da cena imaginada.','A câmera virou pra mim e eu esqueci a fala.','Pode começar a cena.'],
 ['Evento canônico|evento canonico de todo mundo','Na brincadeira, é uma experiência quase inevitável que acaba ensinando alguma coisa.','Essa parte do tutorial não deixa pular.','Só depois a gente entende pra que serviu.'],
 ['Brainrot|brain rot','É o humor repetitivo e absurdo que gruda na cabeça depois de tantos vídeos curtos.','Eu fechei o aplicativo e a piada continuou rodando.','Meu cérebro já sabe o próximo corte.'],
 ['Flopou|flopar|flopado','Diz que algo teve bem menos atenção do que se esperava.','A estreia foi exclusiva pra quem postou.','Pelo menos não teve fila.'],
 ['FYP|for you page','É o feed Para Você do TikTok, com vídeos recomendados para cada pessoa.','O algoritmo achou mais um assunto pra hoje.','Era só um vídeo e já virou uma sequência.'],
 ['Lore|qual a lore','É a história por trás de uma pessoa, piada ou situação.','Essa história pede um episódio piloto.','Começa do começo que eu perdi o primeiro capítulo.'],
 ['Rizz|rizz infinito','É o charme ou a facilidade de conquistar alguém na conversa.','Nem precisou ensaiar.','Essa conversa já veio com trilha de cinema.'],
 ['NPC|virou npc','Em jogos é um personagem controlado pelo jogo. No meme, alguém repete uma ação ou frase como se estivesse programado.','Acho que esse diálogo entrou em repetição.','A missão secundária começou.'],
 ['Edit de respeito|que edit','Elogio a um vídeo que combina cortes, ritmo e efeitos para destacar uma cena.','O corte encaixou no momento certo.','Essa cena merecia replay.'],
 ['Me representou|literalmente eu','É um jeito de dizer que você se reconheceu demais numa cena.','Pegaram a cena direto da sua rotina.','Só faltou colocar seu nome nos créditos.'],
 ['É dentro do canon|faz parte da lore','A situação já virou parte da história do grupo.','Essa já entrou no arquivo da turma.','Vamos guardar essa pro próximo capítulo.'],

 ['Bora Bill|bora bil','Chamado empolgado que virou bordão numa narração de futebol amador no Ceará.','Bora! Só falta o Bill sair do lobby.','O juiz já apitou e o Bill ainda tá atualizando o jogo.'],
 ['Receba|receba pai','Grito de comemoração de uma jogada ou vitória, popularizado pelo Luva de Pedreiro.','Foi de primeira ou cabe replay?','Até o narrador levantou da cadeira.'],
 ['Lá ele|la ele mil vezes','Resposta de zoeira quando uma frase permite duplo sentido.','Essa frase passou perto do VAR.','Vou deixar essa interpretação com o chat.'],
 ['Amostradinho|amostradinha','Provocação leve pra quem resolveu aparecer ou fazer graça.','Câmera ligada, humildade em modo avião.','Foi só abrir a call que começou o espetáculo.'],
 ['Casca de bala|meu casca de bala','Parceiro que fecha contigo nas aventuras e nas furadas.','Até na derrota esse aí dá pronto de novo.','Dupla que divide o loot sem precisar de audiência.'],
 ['Caneta azul|azul caneta','Referência à música de Manoel Gomes sobre uma caneta perdida.','Se achar a minha, devolve. Tô assinando tudo no mouse.','A caneta sumiu e o refrão ficou.'],
 ['Absolute cinema|cinema absoluto|isso e cinema','Reação a uma cena memorável, às vezes usada com ironia quando tudo dá errado.','Sobe os créditos que o roteiro já se pagou.','Quero a versão do diretor com o áudio da call.'],
 ['Fui de base|foi de base|ir de base|deu ruim','No jogo, significa ser eliminado. Também vale quando algo para de funcionar.','Já deixei teu lugar quentinho no lobby.','Fica tranquilo, a câmera de espectador é em HD.'],
 ['Não tankei|nao tanquei|nao tanko|intankavel|tankar','Não aguentar uma situação, de tanto rir ou de indignação. No jogo, tankar também é absorver dano.','O escudo segurou o dano, mas não segurou a risada.','Aí até o tanque pediu substituição.'],
 ['Coringuei|coringar|coringou','Chegar ao limite da paciência e começar a perder a linha.','Pausa pra água antes que o teclado vire instrumento de percussão.','Respira, ainda tem a opção voltar pro menu.'],
 ['É bait|bait|rage bait|cai no bait','Isca pra te fazer reagir. Rage bait tenta provocar raiva de propósito.','Olha o anzol ali no final da frase.','Eu quase mordi e nem tenho dente.'],
 ['Farmar aura|farmou aura|mais aura|perdi aura|perdeu aura|aura negativa','Pontuação imaginária de presença e estilo. Uma jogada bonita rende aura e um mico desconta.','Vou conferir o saldo depois do replay.','Essa movimentação já apareceu no extrato da aura.'],
 ['É sobre isso|e sobre isso e ta tudo bem','Jeito de encerrar um assunto com aceitação ou uma pitada de ironia.','Ata encerrada. Quem traz o café?','Registrado em cartório e no histórico da call.'],
 ['Calma calabreso|calma calabresa','Bordão pra pedir calma em tom de brincadeira.','Já abaixei o fogo, chefia.','Tô no modo banho-maria.'],
 ['Que isso meu filho calma|que isso meu filho','Reação divertida a alguém que exagerou ou se empolgou.','Foi mal, o botão de turbo ficou preso.','Apertei uma vez e saiu um combo.'],
 ['É de lascar|e de lascar mesmo','Expressa espanto ou indignação com algo absurdo.','Essa aí nem o suporte soube explicar.','Vou precisar de um minuto pra processar.'],
 ['Ele gosta|ele gosta demais','Comentário irônico ao notar que alguém está curtindo algo que dizia evitar.','O histórico de partidas entregou.','Só mais uma, pela décima vez.'],
 ['O pai ta on|pai ta on','Anúncio confiante de que a pessoa chegou pronta pra jogar ou resolver algo.','Então já pode dar pronto, campeão.','Vou até tirar o time do modo economia.'],
 ['É o pix|faz o pix|manda o pix','Brincadeira sobre cobrar por um favor ou receber uma recompensa.','Aceita em moeda da lojinha do Sherex?','Meu saldo é duas figurinhas e um sonho.'],
 ['Que pro|muito pro|pro player','Elogio a uma jogada habilidosa ou ironia depois de uma falha.','Cadê o contrato de patrocínio?','Vou classificar como jogada ensaiada.'],
 ['Skill issue|problema de skill','Provocação gamer que põe a culpa na habilidade do jogador.','Meu advogado pediu pra conferir o ping primeiro.','A defesa alega mousepad curto.'],
 ['GG|ggwp|gg wp','Good game. É o cumprimento de fim de partida. WP acrescenta bem jogado.','GG! Revanche ou pausa pro café?','Boa partida. Alguém salvou o replay?'],
 ['Só mais uma|ultima e vou dormir','Promessa gamer de encerrar a jogatina depois da próxima partida.','Vou avisar o sol que a gente já tá chegando.','Essa é a última de qual sequência?'],
 ['F no chat|f no bate papo','Gesto de respeito ou solidariedade que veio de uma ação num jogo.','F. Um minuto de silêncio no push to talk.','F. Essa merecia um checkpoint.'],
 ['Puro suco|puro suco do brasil','Jeito de dizer que algo resume perfeitamente uma situação ou um lugar.','Sem gelo e sem filtro.','Concentrado de resenha.'],
 ['Delulu|to delulu','Brincadeira com expectativas fantasiosas ou improváveis.','O plano ainda tá na fase de acreditar muito.','A confiança já chegou, falta o orçamento.'],
 ['Biscoitar|biscoitando','Buscar elogios ou atenção, geralmente nas redes sociais.','Já saiu a fornada?','Vou separar um pacote pra call.'],
 ['Plot twist|que plot twist','Mudança inesperada nos acontecimentos.','Até o roteirista abriu o chat pra entender.','Eu tava pronto pra tudo menos esse final.'],
 ['Paia|muito paia','Algo sem graça, decepcionante ou injusto.','Essa veio sem tempero mesmo.','A animação foi buscar água e não voltou.'],
 ['Meteu essa|meteu essa mesmo','Surpresa ou descrença com algo que alguém acabou de dizer.','E ainda teve coragem de apertar enviar.','O microfone tava aberto e a prudência no mudo.'],
 ['A build travou|sherex ta comendo 28 gb|quem ta comendo 28 gigas','Piada da turma sobre o Sherex consumir memória e travar a build.','Foram só 28 gigas, o resto eu deixei pro Windows.','Calma que eu já fechei uma aba. Sobrou meio mega.'],
 ['É o brabo|simplesmente o brabo','Elogio a quem mandou muito bem.','Pode colocar essa no currículo.','Essa aí merece moldura no perfil.']
];
const norm=s=>String(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\d]+/gu,' ').trim().replace(/([a-z])\1{2,}\b/g,'$1');
const list=rows.map(([aliases,meaning,...lines])=>({name:aliases.split('|')[0],keys:aliases.split('|').map(norm),meaning,lines}));
const keys=new Map(list.flatMap(x=>x.keys.map(k=>[k,x])));
const risky=/\b(?:morte|morreu|luto|hospital|acidente|suicidio|depressao|socorro|emergencia|falecimento|violencia|assedio|doente|faleceu|estou mal|to mal)\b/;
export const memeCount=list.length;
export function detect(text){
 if(!text||text.length>360||/https?:|@|<|^\s*[./]/i.test(text))return;
 const n=norm(text);
 if(risky.test(n))return;
 const plain=n.replace(/^(?:(?:mano|po|k+|oxe|uai|mds|sherex) )+/,'').replace(/(?: (?:k+|rsrs|mano|vei|sherex))+$/,'');
 const ask=plain.match(/^(?:oq significa|que significa|o que (?:e|significa|quer dizer)|qual (?:e )?o significado (?:de|do|da)|(?:me )?explica|que meme e esse|o que significa dizer) (.+)$/);
 const value=(ask?.[1]||plain).replace(/ (?:no|do) (?:tik tok|tiktok|reels)$/,'').replace(/^(?:o |a )?(?:trend|meme) (?:do |da |de )?(?:tik tok|tiktok) /,'').replace(/^(?:o |a )?trend (?:do |da |de )?/,'').replace(/^(?:a giria|a expressao) /,'').replace(/^(?:(?:o |a |esse |essa )?meme (?:do |da |de )?)/,'');
 const entry=(ask&&/^(6 7|67)$/.test(value)&&/\b(meme|trend|tiktok|tik tok)\b/.test(n)?keys.get('six seven'):keys.get(value))||keys.get(n)||(ask&&keys.get(value.replace(/^(o|a) /,'')));
 if(entry)return {entry,explain:!!ask||/\?$/.test(text.trim()),exact:true};
 const line=' '+plain+' ';
 const hint=list.find(x=>x.keys.some(k=>(k.length>=5||['pov','fyp','rizz','lore','npc','bait'].includes(k))&&line.includes(' '+k+' ')));
 if(hint)return {entry:hint,exact:false};
}
export function memeReply(text,previous='',serious=false,priorText=''){
 if(/^(?:o que isso significa|o que significa isso|qual a referencia|que meme e esse|explica esse meme|nao entendi a referencia|qual e a piada|qual a piada|que trend e essa)$/.test(norm(text))){
  const prior=detect(priorText);
  if(prior?.exact)return prior.entry.meaning;
 }
 const match=detect(text);
 if(!match?.exact)return;
 const {entry,explain}=match;
 if(explain||serious)return entry.meaning;
 const lines=entry.lines.filter(x=>!previous.includes(x));
 const pool=lines.length?lines:entry.lines;
 return pool[Math.floor(Math.random()*pool.length)];
}
export function memeHint(text){
 const m=detect(text);
 return m?'Referência possível a '+m.entry.name+'. '+m.entry.meaning+' Use apenas se encaixar. Priorize a pergunta concreta, sem explicar a gíria se não pedirem.':'';
}
export function memeGuide(term){
 if(!term)return '**Memes do Sherex • '+list.length+'**\n'+list.map(x=>x.name).join(' · ')+'\nUse .memes bora bill para entender ou .meme para tocar um som.';
 const entry=keys.get(norm(term))||detect('explica o meme '+term)?.entry;
 if(entry)return '**'+entry.name+'**\n'+entry.meaning+'\nExemplo • '+entry.lines[0];
 const options=list.filter(x=>x.keys.some(k=>k.includes(norm(term)))).slice(0,5);
 return options.length?'Tente .memes com um destes nomes • '+options.map(x=>x.name).join(', '):'Ainda não reconheci. Use .web meme seguido do nome para pesquisar.';
}
