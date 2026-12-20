import {definitions} from './slash.js';
import {writeFileSync} from 'node:fs';
const tick=String.fromCharCode(96);
const rows=definitions.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(d=>{
 const args=d.options.map(o=>o.required?'<'+o.name+'>':'['+o.name+']').join(' ');
 return '| '+tick+('/'+d.name+' '+args).trim()+tick+' | '+d.description+' |';
});
writeFileSync('Comandos.md',['# Sherex · '+rows.length+' comandos de barra','','Argumentos obrigatórios usam '+tick+'< >'+tick+' e opcionais usam '+tick+'[ ]'+tick+'. Veja os exemplos com ponto no [guia do site](https://sherex-rgk.apps.bot-hosting.cloud/#guia).','','| Comando | Função |','| --- | --- |',...rows,'','## Novidades com ponto na 5.2','','.playlist lista as músicas favoritas e .playlist tocar coloca a seleção na fila. .diagnostico mostra desempenho aos responsáveis. Use .pescaria, .aquario, .pet, .pet alimentar, .21, .21 pedir, .21 parar, .fofoca e .duelo @amigo.','','## Atalhos de chat','','Use .velha @amigo e .conecta @amigo para desafiar alguém e .placar para consultar a Arena. Na call, use .agora e .misturar. Use .help ou .comandos para abrir a ajuda, .buscar para pesquisar e .pararconversa para encerrar o papo. .desmutar equivale a .unmute e .conquista aceita o número do card. O fundador pode consultar .restaurar.',''].join('\n'));
