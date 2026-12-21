# Sherex 5.2 • Música com Lavalink opcional

O Bot-Hosting continua executando o bot, o site e a fila. Sem configuração, o player atual toca tudo e nenhuma busca é enviada ao Lavalink.

## Antes de ativar

1. Use um servidor privado com [Lavalink v4](https://lavalink.dev/), compatível com a voz DAVE do Discord, HTTPS e WebSocket seguro no mesmo domínio. Configure playerUpdateInterval em 1 segundo. Proteja o acesso com senha exclusiva.
2. Configure [youtube-source](https://github.com/lavalink-devs/youtube-source) com busca no YouTube Music e [LavaSrc](https://github.com/topi314/LavaSrc) para links do Spotify. O Spotify identifica a faixa. A reprodução depende de uma fonte correspondente disponível e pode ser outra versão.
3. Instale as dependências do package.json. No ambiente privado do bot defina LAVALINK_URL (origem HTTPS sem caminho), LAVALINK_PASSWORD e LAVALINK_ENABLED=true. Reinicie. Nunca publique os valores. O nó recebe buscas e credenciais temporárias da conexão de voz. Não use nós públicos.
4. Em uma sala de teste com o bot desconectado, use .play com título, link de vídeo e link de faixa do Spotify. Confira a versão, a fila, .pausar, .continuar, .pular e .sair. Teste a perda do nó e a passagem para .fala. Confira o áudio na call antes de liberar o uso geral.

## Comportamento

Uma nova sessão iniciada por .play tenta o nó primeiro para músicas de até 20 minutos. A consulta tem prazo de 2 segundos e falhas de rede suspendem novas buscas externas por 30 segundos. O início da reprodução tem prazos adicionais. Uma queda durante a música pode gerar uma pausa e nova tentativa do início pelo player local.

Ao usar o player local, inclusive para voz, anexos e efeitos, a sessão segue local até a próxima desconexão. A troca pode exigir sair e voltar à sala. Para desativar, remova LAVALINK_ENABLED e reinicie fora de uma reprodução.

Testes simulados com `node --test lavalink.test.js voice.test.js`. Eles não medem latência real nem garantem disponibilidade de músicas.
