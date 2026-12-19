<p align="center">
  <img src="./site-sherex-banner.jpg" alt="Sherex de headset acenando para a galera" width="880">
</p>

<h1 align="center">Sherex</h1>
<p align="center">A conversa começa no chat. A resenha continua na call.</p>
<p align="center">
  <a href="https://sherex-rgk.apps.bot-hosting.cloud/">Site</a> ·
  <a href="https://sherex-rgk.apps.bot-hosting.cloud/#guia">Guia interativo</a> ·
  <a href="https://sherex-rgk.apps.bot-hosting.cloud/#painel">Painel</a> ·
  <a href="./Comandos.md">Todos os comandos</a>
</p>

## Uma noite com o Sherex

Entre na call e mande `.play Blinding Lights`. Enquanto a música toca, abra um `.quiz` no chat. Se a turma travar, use `.dica`. Quando o streamer que vocês acompanham entrar ao vivo, o Sherex avisa no canal escolhido.

| Quero | Experimente |
| --- | --- |
| Conversar sem repetir o nome do bot | `.papo` e depois `.fim` |
| Fazer uma pergunta por voz | `.ouvir` e depois `.parar` |
| Escolher a trilha da call | `.play` com o título, `.fila 2`, `.removerfila 3`, `.pausar`, `.continuar` e `.pular` |
| Votar por 24 horas | `.enquete Qual jogo? \| Valorant \| Minecraft` |
| Consultar lives do canal | `.aovivo` mostra a última consulta da Twitch e da Kick |
| Disputar uma rodada rápida | `.batalha`, `.stop` ou `.forca` |
| Ver quem mais participa | `.ranking`, `.rankcall` e `.conquistas` |
| Acompanhar uma live | `.twitch nome` ou `.kick nome` |

<details>
<summary><strong>Como funcionam a música e a voz?</strong></summary>

A busca por nome procura uma versão disponível para reprodução. Links do Spotify e do YouTube ajudam a identificar a faixa. O áudio encontrado pode ser um remix ou cover. Para escolher uma gravação específica, anexe um MP3 autorizado ao comando `.play`.

Em `.ouvir`, apenas o microfone de quem iniciou a sessão é processado, por até cinco minutos, em trechos de até 12 segundos. A resposta é audível na call. A voz e o texto podem ser processados por serviços externos. Evite informações pessoais.

</details>

<details>
<summary><strong>Como configurar os avisos de live?</strong></summary>

Use `.painel` como fundador ou `.gestao` como dono autorizado no canal que receberá os avisos. Acesse o painel pelo código privado e abra **Alertas de live**. Cadastre o nome ou o link da Twitch ou Kick. Cada streamer tem controles de pausa e menção. O monitor consulta as fontes a cada 90 segundos e guarda o identificador da última transmissão no SQLite.

Para gerenciar no Discord, use `.twitch pausar nome`, `.twitch ativar nome`, `.kick silencioso nome` ou `.kick everyone nome`. As duas plataformas aceitam as mesmas ações. A menção depende das permissões do canal.

</details>

## Desenvolvimento

Use Node.js 24, npm e FFmpeg disponível no ambiente. O bot usa o conteúdo das mensagens e os eventos de voz. Ative **Message Content Intent** na aplicação de teste do Discord.

1. Instale as dependências com `npm install`.
2. Copie [o exemplo de configuração](.env.example) para `.env` e preencha `DISCORD_TOKEN`. Para testes, informe o ID de um servidor de desenvolvimento em `GUILD_ID`.
3. Execute `npm test`. Os testes usam canais simulados e dados temporários.
4. Inicie com `node --env-file=.env index.js`. Em hospedagem com variáveis configuradas, use `npm start`.

O painel usa a porta de `SERVER_PORT`. Antes de implantar em outro domínio, ajuste a origem de confiança em `dashboard.js` e os links do Sherex. Mantenha os bancos de dados e os segredos fora do Git.

## Onde mexer

| Arquivos | Responsabilidade |
| --- | --- |
| [index.js](index.js) · [slash.js](slash.js) | Eventos e catálogo de comandos |
| [sherex.js](sherex.js) · [services.js](services.js) | Contexto, pesquisa e respostas |
| [voice.js](voice.js) · [music.js](music.js) | Fila, reprodução e status da call |
| [games.js](games.js) · [cards.js](cards.js) | Partidas, recompensas e artes |
| [lives.js](lives.js) · [dashboard.js](dashboard.js) | Alertas, sessões privadas e servidor web |
| [painel.html](painel.html) · [sky.css](sky.css) · [web.js](web.js) | Interface do site |

---

Desenvolvido por [Kamps](https://github.com/tgrcampos) · Grupo Aliança e RGK Team
