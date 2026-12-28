'use strict';
let lang='pt';
try{const saved=localStorage.getItem('sherex_language');if(['pt','en','es'].includes(saved))lang=saved}catch{}
const choose=(pt,en,es)=>lang==='en'?en:lang==='es'?es:pt;
const lexicon=new Map(`Termos e privacidade|Terms & privacy (PT-BR)|Términos y privacidad (PT-BR)
Início|Home|Inicio
Recursos|Features|Funciones
Comandos|Commands|Comandos
Ranking|Leaderboard|Clasificación
Status|Status|Estado
Painel|Dashboard|Panel
Idioma|Language|Idioma
Navegação principal|Main navigation|Navegación principal
Papo com IA|AI chat|Chat con IA
Jogos|Games|Juegos
Sons e memes|Sounds & memes|Sonidos y memes
Moderação|Moderation|Moderación
Recompensas|Rewards|Recompensas
Voz do Sherex|Sherex’s voice|Voz de Sherex
Ver todos|All features|Ver todo
Consultando servidores…|Checking servers…|Consultando servidores…
Seu Discord,|Your Discord,|Tu Discord,
mais divertido.|more fun.|más divertido.
O Sherex entra na resenha com a sua galera. Papo com IA, jogos, memes na call e moderação em um só bot.|Bring Sherex into your group chat. AI chat, games, voice memes and moderation in one Discord bot.|Invita a Sherex a tu grupo. Chat con IA, juegos, memes en llamada y moderación en un solo bot.
Adicionar ao Discord|Add to Discord|Añadir a Discord
Ver comandos|View commands|Ver comandos
Conheça o Sherex|Meet Sherex|Conoce a Sherex
Anterior|Previous|Anterior
Próximo|Next|Siguiente
Pergunte, pesquise ou só jogue conversa fora.|Ask a question, search the web or just chat.|Pregunta, busca en la web o charla un rato.
Explorar conversa|Explore chat|Explorar chat
Dispute um quiz, jogue forca ou desafie a galera.|Try a quiz or challenge friends to hangman.|Juega al ahorcado o reta a tus amigos con un quiz.
Ver jogos|Play games|Ver juegos
Ganhe XP e descubra quem lidera a semana.|Earn XP and see who’s on top this week.|Gana XP y descubre quién lidera la semana.
Ver ranking|See rankings|Ver clasificación
Escolha a trilha da call ou solte um meme surpresa.|Play a track or drop a surprise meme in voice chat.|Pon música o suelta un meme sorpresa en la llamada.
Ouvir sons|Play sounds|Oír sonidos
Cuide do chat e abra canais privados de suporte.|Moderate chat and open private support threads.|Modera el chat y abre hilos privados de soporte.
Complete missões e personalize seu perfil.|Complete quests and customize your profile.|Completa misiones y personaliza tu perfil.
Ver missões|See quests|Ver misiones
Chama no chat|Say hi in chat|Saluda en el chat
Escreva “Sherex” em qualquer parte da frase. Quer continuar a conversa? Use|Type “Sherex” anywhere in your message. Want to keep chatting? Use|Escribe “Sherex” en cualquier parte del mensaje. ¿Quieres seguir charlando? Usa
e mande|and send|y envía
quando terminar.|when you’re done.|cuando termines.
Copiar .papo|Copy .papo|Copiar .papo
Sherex, qual é a boa de hoje?|Sherex, what are we playing today?|Sherex, ¿a qué jugamos hoy?
Bora de|How about a|¿Un
? Quem errar solta um|? Get it wrong and you have to play a|? Quien falle pone un
na call 😎|in voice chat 😎|en la llamada 😎
Perguntas frequentes|Frequently asked questions|Preguntas frecuentes
Como adiciono o Sherex?|How do I add Sherex?|¿Cómo añado a Sherex?
Clique em “Adicionar ao Discord”, escolha um servidor que você gerencia e revise o pedido de Administrador. Essa permissão dá acesso a todos os canais e ignora restrições de canal.|Click “Add to Discord”, choose a server you manage and review the Administrator request. It gives access to all channels and bypasses channel restrictions.|Pulsa “Añadir a Discord”, elige un servidor que administras y revisa la solicitud de Administrador. Permite acceder a todos los canales e ignora sus restricciones.
Por onde começo?|How do I get started?|¿Por dónde empiezo?
Envie|Send|Envía
ou|or|o
no chat. Na|in chat. In the|en el chat. En la
lista de comandos|command list|lista de comandos
, clique em um exemplo para copiar.|, click an example to copy it.|, pulsa un ejemplo para copiarlo.
O Sherex escuta a call inteira?|Does Sherex listen to the entire call?|¿Sherex escucha toda la llamada?
Não. Com|No. With|No. Con
, você inicia uma sessão de até 5 minutos com quem usar o comando ou clicar em Participar. Uma pessoa por vez, 12 segundos por pergunta. Use .ouvir sair para sair. Use .parar para encerrar. Quem estiver na call ouve a resposta.|, you start a session of up to 5 minutes for everyone who opts in, one at a time, 12 seconds per question. Use .parar to stop. Everyone on the call can hear the reply.|, inicias una sesión de hasta 5 minutos con quienes se unan, por turnos, 12 segundos por pregunta. Usa .parar para detenerla. Todos en la llamada oyen la respuesta.
Como saio do ranking?|How do I leave the leaderboard?|¿Cómo salgo de la clasificación?
para apagar seu perfil e pausar a contagem. Use|to delete your profile and pause tracking. Use|para borrar tu perfil y pausar el registro. Usa
Use|Use|Usa
para voltar.|to return.|para volver.
Bora pra call?|Ready to join?|¿Nos llamamos?
Buscar comandos|Search commands|Buscar comandos
Guia de comandos|Command guide|Guía de comandos
Escolha um exemplo para copiar e colar no Discord.|Click an example to copy and paste into Discord.|Elige un ejemplo para copiar y pegar en Discord.
Buscar um comando…|Search commands…|Buscar un comando…
Conversa|Chat|Chat
Pesquisa|Search|Búsqueda
Voz|Voice|Voz
Perfil|Profile|Perfil
Servidor|Server|Servidor
Jogos do Sherex|Sherex games|Juegos de Sherex
Veja a carta e copie o comando para o Discord.|Preview a card and copy its command for Discord.|Mira la carta y copia el comando para Discord.
Forca|Hangman|Ahorcado
Loja|Shop|Tienda
Quantos segundos tem um minuto?|How many seconds are in a minute?|¿Cuántos segundos tiene un minuto?
Sua resposta|Your answer|Tu respuesta
Responder|Answer|Responder
Copiar .quiz|Copy .quiz|Copiar .quiz
Copiar .meme ↗|Copy .meme ↗|Copiar .meme ↗
Copiar .aniversario ↗|Copy .aniversario ↗|Copiar .aniversario ↗
Copiar .rankcall ↗|Copy .rankcall ↗|Copiar .rankcall ↗
Solte um meme na call|Play a voice meme|Pon un meme en llamada
Quem virou a noite?|Who stayed up all night?|¿Quién se desveló?
Seu dia de festa|Your birthday|Tu cumpleaños
Ranking geral do Sherex|Sherex leaderboard|Clasificación de Sherex
Quem mais usa o Sherex · 10 XP no primeiro uso a cada minuto.|Top users · 10 XP for your first interaction each minute.|Usuarios destacados · 10 XP por la primera interacción de cada minuto.
🌐 Geral (Todos os servidores)|🌐 Global (All servers)|🌐 Global (Todos los servidores)
Meu servidor|My server|Mi servidor
Semana|Week|Semana
Mês|Month|Mes
Respeita quem usa|Opt out with|Sal con
no Discord|on Discord|en Discord
Controle do servidor|Server dashboard|Panel del servidor
Gerencie módulos e canais ativos|Manage features and active channels|Gestiona funciones y canales activos
Sair|Log out|Salir
Seu servidor, do seu jeito.|Your server, your way.|Tu servidor, a tu manera.
Entre com o código do Discord ou explore a demonstração.|Sign in with your Discord code or explore the demo.|Entra con el código de Discord o explora la demo.
Módulos, canais e alertas de live|Modules, channels and live alerts|Módulos, canales y alertas de directos
ou, se autorizado,|or, if authorized,|o, si tienes permiso,
Clique em|Click|Pulsa
Painel web|Web dashboard|Panel web
e copie o código.|and copy the code.|y copia el código.
Código privado de acesso|Private access code|Código de acceso privado
Cole o código de uso único|Paste your one-time code|Pega tu código de un solo uso
Mostrar código|Show code|Mostrar código
Mostrar ou ocultar código|Show or hide code|Mostrar u ocultar código
Entrar no painel →|Open dashboard →|Entrar al panel →
Válido por 3 minutos. Nunca use o token do bot.|Valid for 3 minutes. Never enter the bot token.|Válido durante 3 minutos. Nunca uses el token del bot.
Visualizar modo demo|Try the demo|Ver demostración
Bombando no Brasil|Trending in Brazil|Tendencias en Brasil
Myinstants · Prévia de até 12 segundos|Myinstants · Previews up to 12 seconds|Myinstants · Clips de hasta 12 segundos
■ Parar|■ Stop|■ Parar
⇄ Aleatório|⇄ Shuffle|⇄ Aleatorio
Carregando sons…|Loading sounds…|Cargando sonidos…
na call|in voice chat|en llamada
Todos|All|Todos
★ Favoritos|★ Favorites|★ Favoritos
Sortear no Bombando Brasil ↗|Random Brazilian trend ↗|Tendencia de Brasil al azar ↗
Status do Sherex|Sherex status|Estado de Sherex
Servidores ao vivo · demais dados a cada 30 segundos|Live server count · other stats refresh every 30 seconds|Servidores en vivo · otros datos cada 30 segundos
Servidores no Discord|Discord servers|Servidores de Discord
Ouça a voz do Sherex|Listen to Sherex|Escucha a Sherex
Prévia em português brasileiro · 75%|Brazilian Portuguese preview · 75%|Muestra en portugués de Brasil · 75%
Esta é uma gravação de demonstração. O texto da call é enviado ao serviço de voz configurado. Use|This is a sample recording. In calls, text is sent to the configured voice service. Use|Esta es una grabación de muestra. El texto de la llamada se envía al servicio de voz configurado. Usa
para revogar a autorização. A fala começa em 75%. Ajuste com|to revoke consent. The default speed is 75%. Change it with|para revocar el permiso. La velocidad inicial es del 75 %. Ajústala con
no Discord.|on Discord.|en Discord.
🎯 Sério|🎯 Serious|🎯 Serio
😂 Resenha|😂 Banter|😂 Bromas
Copiar .modo gamer|Copy .modo gamer|Copiar .modo gamer
Sobre os efeitos|About the sounds|Sobre los efectos
Na call,|In voice chat,|En llamada,
sorteia sons do Bombando no Brasil do Myinstants. A lista é atualizada a cada 30 minutos. Cole um link de botão depois de|plays a trending Brazilian sound from Myinstants. Updated every 30 minutes. Paste a button link after|reproduce un sonido popular de Myinstants Brasil. La lista se actualiza cada 30 minutos. Pega el enlace de un botón después de
para tocar outro som de até 12 segundos e 550 KB. Se o site cair,|for a clip up to 12 seconds and 550 KB. If the site is down,|para reproducir hasta 12 segundos y 550 KB. Si el sitio falla,
usa a coleção do servidor e do Sherex.|uses the server and Sherex collections.|usa las colecciones del servidor y de Sherex.
Sons|Sounds|Sonidos
⚡ Modo leve|⚡ Lite mode|⚡ Modo ligero
Digite um comando (ex: voz, quiz, ranking)…|Type a command (voice, quiz, ranking)…|Escribe un comando (voz, quiz, ranking)…
Fechar player ×|Close player ×|Cerrar reproductor ×
Copiado! Cole no Discord.|Copied! Paste it into Discord.|¡Copiado! Pégalo en Discord.
Copie o texto do comando manualmente.|Copy the command manually.|Copia el comando manualmente.
Não achei esse comando. Tente “voz” ou “papo”.|No results. Try “voice” or “chat”.|Sin resultados. Prueba “voz” o “chat”.
Configuração pelo dono do servidor|Owner settings|Configuración del dueño
Papo sem prefixo|Prefix-free chat|Chat sin prefijo
Avisos de ultrapassagem|Leaderboard alerts|Avisos de clasificación
Voz na call|Voice chat|Voz en llamada
Jogos e resenha manual|Games and manual chat|Juegos y chat manual
Ranking e XP|Leaderboard and XP|Clasificación y XP
Resenha automática|Automatic chat|Chat automático
Aniversários|Birthdays|Cumpleaños
Libera .gestao e .configurar só para o dono deste servidor.|Allows .gestao and .configurar for the server owner only.|Permite .gestao y .configurar solo al dueño.
Todos os canais com adesão|All opted-in channels|Todos los canales autorizados
Ligado|On|Activo
Desligado|Off|Inactivo
Alteração salva (modo demo).|Change saved in demo mode.|Cambio guardado en la demo.
Sessão encerrada.|Signed out.|Sesión cerrada.
Código inválido ou expirado. Gere outro em .painel ou .gestao.|Invalid or expired code. Get another with .painel or .gestao.|Código incorrecto o caducado. Pide otro con .painel o .gestao.
Sessão de 30 minutos iniciada.|30-minute session started.|Sesión de 30 minutos iniciada.
Alteração salva no Sherex.|Changes saved.|Cambios guardados.
Use somente o código privado de 20 caracteres do painel.|Enter the private 20-character dashboard code.|Usa el código privado de 20 caracteres del panel.
Modo demo encerrado.|Demo closed.|Demo cerrada.
Modo demonstração ativo — clique nos interruptores para testar.|Demo active. Try the switches.|Demo activa. Prueba los interruptores.
Modo demo ativado!|Demo enabled!|¡Demo activa!
Ranking indisponível · sons locais|Chart unavailable · local sounds|Lista no disponible · sonidos locales
Esse som está indisponível. Tente outro.|Sound unavailable. Try another.|Sonido no disponible. Prueba otro.
Reconectando|Reconnecting|Reconectando
Menu|Menu|Menú
Busca rápida de comandos|Quick command search|Búsqueda rápida de comandos
Busca geral|Web search|Búsqueda web
Desligada|Offline|Desactivada
Tempo em execução|Uptime|Tiempo en línea
XP de uso · 10 XP por minuto com interação|10 XP per active minute|10 XP por minuto de interacción
Sem pontuações neste período.|No scores for this period.|No hay puntuaciones en este período.
Ranking indisponível agora.|Leaderboard currently unavailable.|Clasificación no disponible ahora.
Qual é a capital do Brasil?|What is the capital of Brazil?|¿Cuál es la capital de Brasil?
Quantos lados tem um hexágono?|How many sides does a hexagon have?|¿Cuántos lados tiene un hexágono?
Qual é o planeta vermelho?|What is the red planet?|¿Cuál es el planeta rojo?
Qual é a raiz quadrada de 81?|What is the square root of 81?|¿Cuál es la raíz cuadrada de 81?
Treine aqui sem valer pontos. No Discord, mande .quiz e responda direto no chat em até 90 segundos.|Practice here without scoring. On Discord send .quiz and answer in chat within 90 seconds.|Practica aquí sin puntos. En Discord envía .quiz y responde en el chat en 90 segundos.
Descubra a palavra antes dos seis erros. Use .letra a para tentar a primeira letra.|Guess the word before six mistakes. Use .letra a to try the letter A.|Adivina la palabra antes de seis errores. Usa .letra a para probar la A.
Use a letra sorteada para escrever um nome, uma cidade, uma fruta, um jogo e um animal.|Use the chosen letter to name a person, city, fruit, game and animal.|Usa la letra para escribir un nombre, una ciudad, una fruta, un juego y un animal.
Junte moedas com .diario e .missao. Escolha um título e use .comprar seguido do número.|Earn coins with .diario and .missao. Use .comprar and the title number.|Gana monedas con .diario y .missao. Usa .comprar y el número del título.
“Bora puxar uma ranked! Já deixa a call pronta que hoje o Sherex carrega.”|“Ranked game? Get in voice chat, Sherex is carrying today!”|“¡Vamos a jugar ranked! Entra a la llamada, hoy Sherex nos lleva a la victoria.”
“Entendido. Posso ajudar com o resumo do canal, pesquisa ou configuração do servidor.”|“I can help summarize the channel, search the web or set up your server.”|“Puedo resumir el canal, buscar información o configurar el servidor.”
“Eita que o papo rendeu hoje! Chama a galera que a zoeira ainda nem começou.”|“That was quite a chat! Call your friends, we’re just getting started.”|“¡Vaya charla! Llama a tus amigos, apenas empezamos.”
Converse nos canais públicos até .fim|Chat in public channels until .fim|Charla en canales públicos hasta .fim
Encerre e apague seu papo no servidor|End and clear your chat on this server|Finaliza y borra tu chat en el servidor
Escolha gamer, sério ou resenha|Choose gamer, sério or resenha|Elige gamer, sério o resenha
Defina seu apelido no servidor|Set your server nickname|Define tu apodo en el servidor
Apague seu apelido e contexto|Clear nickname and context|Borra tu apodo y el contexto
Traduza um texto curto|Translate a short message|Traduce un mensaje corto
Pesquise na web e veja até três fontes|Search the web with up to three sources|Busca en la web con hasta tres fuentes
Pesquise na Wikipédia|Search Wikipedia|Busca en Wikipedia
Confira a previsão do tempo|Get the weather forecast|Mira el pronóstico del tiempo
Anexe uma imagem de até 2 MB|Attach an image up to 2 MB|Adjunta una imagen de hasta 2 MB
Autorize a resenha neste canal|Opt into chat in this channel|Autoriza la conversación en este canal
Autorize resenhas e resumos nos canais públicos|Allow conversation and summaries in public channels|Autoriza conversaciones y resúmenes en canales públicos
Resuma o papo autorizado do canal|Summarize authorized messages in this channel|Resume mensajes autorizados del canal
Revogue a participação|Leave group chat participation|Revoca tu participación
Inicie uma conversa de voz de até 5 minutos|Start a voice conversation for up to 5 minutes|Inicia una conversación de voz de hasta 5 minutos
Leia um texto na call|Read text aloud in a voice channel|Lee texto en voz alta en llamada
Voz do Sherex • .voz off revoga a autorização|Manage voice consent with .voz off|Revoca el permiso de voz con .voz off
Ajuste sua voz neural de 10 a 100%|Set voice volume from 10 to 100%|Ajusta el volumen del 10 al 100 %
Padrão de 75% • ajuste até 125% com /velocidade|Default 75% · adjust up to 125% with /velocidade|75 % por defecto · hasta 125 % con /velocidade
Escolha um dos 12 efeitos|Choose one of 12 effects|Elige uno de los 12 efectos
Entre em silêncio na call|Join the call silently|Entra en silencio a la llamada
Busque no Spotify e YouTube por nome ou link. Abra a faixa no app ou navegador.|Search Spotify and YouTube by name or link. Open the track in the app or browser.|Busca en Spotify y YouTube por nombre o enlace. Abre la pista en la app o el navegador.
Procure a faixa no Spotify|Find the track on Spotify|Busca la pista en Spotify
Busque no YouTube ou use .play com o link para abrir o player no site|Search YouTube or open the web player with .play and a link|Busca en YouTube o abre el reproductor con .play y un enlace
Toque Hava Nagila na call|Play Hava Nagila|Reproduce Hava Nagila
Na call, toque uma versão disponível por nome, link ou MP3 anexado.|In voice, play an available version by name, link or MP3 attachment.|En voz, reproduce una versión disponible por nombre, enlace o MP3 adjunto.
Veja as próximas músicas|View the queue|Ver la cola
Avance para a próxima música|Skip to the next track|Pasa a la siguiente pista
Apague mensagens com confirmação, preservando as fixadas|Delete messages after confirmation, keeping pins|Borra mensajes con confirmación y conserva los fijados
Avise neste canal quando a live começar na Twitch|Send Twitch live alerts here|Envía avisos de Twitch aquí
Avise neste canal quando a live começar na Kick|Send Kick live alerts here|Envía avisos de Kick aquí
Busque músicas e vídeos no Internet Archive por título e autor|Search Internet Archive by title and creator|Busca en Internet Archive por título y autor
Toque a música e fique na call|Play the song and stay in voice chat|Pon la canción y quédate en llamada
Toque um som em alta e fique na call até .sair|Play a trending sound and stay until .sair|Pon un sonido en tendencia y quédate hasta .sair
Sorteie ou cole um link de botão do Myinstants|Shuffle or paste a Myinstants button link|Sortea o pega un enlace de Myinstants
Procure na coleção online ou na mesa do Discord|Search online or on Discord’s soundboard|Busca en línea o en el panel de Discord
Abra o Myinstants Brasil|Open Myinstants Brazil|Abre Myinstants Brasil
Fundador • anexe um MP3 autorizado de até 12 s|Fundador · attach an authorized MP3 up to 12 s|Fundador · adjunta un MP3 autorizado de hasta 12 s
Fundador • veja os códigos dos sons|Fundador · see sound codes|Fundador · consulta códigos de sonidos
Fundador • informe o código do som|Fundador · enter sound code|Fundador · indica el código del sonido
Toque um efeito surpresa|Play a surprise effect|Reproduce un efecto sorpresa
Interrompa o áudio atual|Stop current audio|Detén el audio
Saia da call e limpe a fila|Leave voice chat and clear the queue|Sal de la llamada y vacía la cola
Responda direto no chat em até 90 segundos|Answer in chat within 90 seconds|Responde en el chat en 90 segundos
Adivinhe com .letra a|Guess a letter with .letra a|Adivina con .letra a
Sorteie a letra da rodada|Draw a letter for this round|Sortea la letra de la ronda
Faça um convite fictício com aceite|Send a pretend proposal requiring acceptance|Envía una propuesta ficticia que requiere aceptación
Desfaça a dupla|End the pairing|Deshaz la pareja
Combine dois amigos|Match two friends|Combina dos amigos
Confira um resultado fictício|Get a fictional score|Recibe un resultado ficticio
Divida sua call em equipes|Split the call into teams|Divide la llamada en equipos
Duelo de zoeira|Friendly duel|Duelo de bromas
Receba uma fofoca fictícia|Make up a rumor for fun|Recibe un chisme ficticio
Mude o estilo da frase|Change the style of a phrase|Cambia el estilo de la frase
Sorteie uma opção de resenha|Get a random icebreaker|Obtén una propuesta al azar
Veja seu cartão|See your profile card|Consulta tu tarjeta
Resgate 25 moedas por dia|Collect 25 coins per day|Recoge 25 monedas al día
Ganhe 30 moedas com duas vitórias|Win twice to earn 30 coins|Gana dos veces para obtener 30 monedas
Veja os títulos disponíveis|Browse available titles|Consulta los títulos
Compre um título com moedas do jogo|Buy a title with game coins|Compra un título con monedas
Exiba o título no perfil|Show a title on your profile|Muestra el título en tu perfil
Veja o saldo|Check your balance|Consulta tu saldo
Veja o top semanal ou use mes|Weekly leaderboard or use mes for monthly|Clasificación semanal o usa mes para la mensual
Confira sua atividade|See your activity|Consulta tu actividad
Veja seus cards e escolha um pelo número|Select an achievement card by number|Elige una tarjeta por número
Top 10 de tempo em call no servidor|Top 10 by time in voice channels|Top 10 por tiempo en llamada
Salve o último som que você pediu na call|Save the last sound you requested|Guarda el último sonido que pediste
Use .favoritos 1 para tocar ou .favoritos remover 1|Use .favoritos 1 to play or .favoritos remover 1 to remove|Usa .favoritos 1 para reproducir o .favoritos remover 1
Gestores podem escolher resenha, sério ou gamer para o servidor|Admins can pick resenha, sério or gamer for the server|Los administradores eligen resenha, sério o gamer
Veja conquistas|Check achievements|Consulta tus logros
Edite a descrição pública|Edit your public bio|Edita tu descripción pública
Apague o perfil e pause a contagem|Erase your profile and pause tracking|Borra tu perfil y pausa el registro
Reative o perfil|Re-enable your profile|Reactiva tu perfil
Personalize as respostas|Personalize replies|Personaliza las respuestas
Adicione ou remova alguém|Add or remove someone|Añade o elimina a alguien
Confira sua lista|See your friends list|Consulta tu lista de amigos
Agende parabéns públicos|Schedule a public birthday greeting|Programa una felicitación pública
Expulse um membro do servidor|Kick a server member|Expulsa a un miembro
Suspenda chat e voz por 10 minutos ou escolha outra duração|Time out text and voice for 10 minutes or a custom period|Silencia chat y voz por 10 minutos o el tiempo elegido
Remova o timeout|Remove a timeout|Quita el silencio
Painel do dono do servidor autorizado|Authorized server owner dashboard|Panel del dueño autorizado
Veja as opções do dono do servidor|See server owner settings|Consulta las opciones del dueño
Abra um tópico privado de suporte|Open a private support thread|Abre un hilo privado de ayuda
Abra o tópico antes de dar detalhes|Open a thread before sharing details|Abre el hilo antes de dar detalles
Arquive o atendimento|Archive the ticket|Archiva el ticket
Abra uma sala temporária|Open a temporary room|Abre una sala temporal
Consulte o menu no Discord|Open the Discord menu|Abre el menú en Discord
Controle exclusivo do fundador|Founder access only|Solo para el fundador
Pergunte ao Sherex no Discord|Ask Sherex a question on Discord|Haz una pregunta a Sherex en Discord
Encerre o papo como em .fim|End the chat like .fim|Termina la charla como .fim
Zere o contexto deste canal|Clear channel context|Borra el contexto de este canal
Informe uma cidade e consulte a previsão|Get the forecast for a city|Consulta el pronóstico de una ciudad
Atalho para .web|Shortcut for .web|Atajo de .web
Abra o menu de jogos|Open the games menu|Abre el menú de juegos
Peça uma pista no quiz ou na forca|Get a quiz or hangman hint|Pide una pista en el quiz o el ahorcado
Envie seu palpite no quiz|Send a quiz answer|Envía tu respuesta al quiz
Tente uma letra ou a palavra inteira|Try a letter or the whole word|Prueba una letra o la palabra completa
Mostre uma conquista|Show an achievement|Muestra un logro
Ative ou pause com a opção pausar|Enable or pause with pausar|Activa o pausa con pausar
Use everyone ou silencioso nas duas plataformas|Use everyone or silencioso on either platform|Usa everyone o silencioso en ambas plataformas
Remova um alerta da Twitch ou use .kick remover nome|Remove a Twitch alert or use .kick remover name|Elimina un aviso de Twitch o usa .kick remover nombre
Fundador • confira como restaurar a configuração anterior|Fundador • restore previous settings|Fundador • restaurar la configuración anterior
Interrompa uma limpeza em andamento|Stop a cleanup in progress|Detén una limpieza en curso
Pedra, papel ou tesoura. Vence quem fizer dois pontos|Rock, paper, scissors. First to two wins|Piedra, papel o tijera. Gana quien llegue a dos puntos
Ordene os cinco números com .stop 35124 em até 60 segundos|Sort five numbers using .stop 35124 in 60 seconds|Ordena cinco números con .stop 35124 en 60 segundos
Ordene os números por nome, cidade, fruta, jogo e animal. Envie .stop e os cinco números.|Sort by name, city, fruit, game and animal. Send .stop and the five numbers.|Ordena por nombre, ciudad, fruta, juego y animal. Envía .stop y los cinco números.
Consulte a segunda página da fila|Show page two of the queue|Muestra la segunda página de la cola
Retire seu pedido pela posição na fila|Remove your request by queue position|Quita tu pedido por su posición en la cola
Pause sua música por até dois minutos|Pause your song for up to two minutes|Pausa tu canción hasta dos minutos
Retome a faixa pausada|Resume the paused track|Reanuda la pista pausada
Veja as lives detectadas neste canal|See streams detected in this channel|Consulta los directos detectados en este canal
Abra uma votação de 24 horas com 2 a 10 opções|Start a 24-hour poll with 2 to 10 options|Crea una encuesta de 24 horas con 2 a 10 opciones
Sorteie um prêmio com botões de participação|Run a giveaway with entry buttons|Crea un sorteo con botones de participación
Ative a proteção contra spam e ataques coordenados|Enable anti-spam and coordinated attack protection|Activa la protección contra spam y ataques coordinados
Use sua call atual como entrada de salas temporárias|Use your voice channel as the lobby for temporary rooms|Usa tu canal de voz como entrada para salas temporales
Descubra quem não recebeu a palavra secreta|Find who did not receive the secret word|Descubre quién no recibió la palabra secreta
Cante na call e vote pelo número do participante|Sing in voice chat and vote by number|Canta en la llamada y vota por número
Ouça a melodia e escolha o título em 45 segundos|Listen and pick the title in 45 seconds|Escucha y elige el título en 45 segundos
Receba uma zoeira sobre você|Get a playful roast|Recibe una broma sobre ti
Vote em um dilema com três veredictos|Vote on a dilemma with three verdicts|Vota en un dilema con tres veredictos
Veja a pontuação da sua dupla|Check your duo score|Consulta la puntuación de tu pareja
Defina o volume das próximas músicas online de 10 a 100|Set the volume for upcoming online songs from 10 to 100|Elige el volumen de las próximas canciones en línea de 10 a 100
Vote com 👍 ou 👎 ou escolha curta, detalhada ou exemplo|Vote 👍 or 👎 or choose curta, detalhada or exemplo|Vota 👍 o 👎 o elige curta, detalhada o exemplo
Liste os memes ou use .memes bora bill para entender|List memes or try .memes bora bill for an explanation|Lista los memes o usa .memes bora bill para entender
Veja exemplos e opções de barra para um comando|See examples and slash command options|Consulta ejemplos y opciones de barra
Veja a afinidade e envie presentes com .dupla flor|See affinity and send gifts with .dupla flor|Consulta la afinidad y envía regalos con .dupla flor
Consulte ou redefina seu estilo de resposta|Check or reset your reply style|Consulta o restablece el estilo de respuesta
Desafie alguém no jogo da velha|Challenge someone to tic-tac-toe|Desafía a alguien al tres en raya
Alinhe quatro peças para vencer|Connect four pieces to win|Alinea cuatro fichas para ganar
Veja os dez melhores da Arena|See the Arena top ten|Consulta los diez mejores de la Arena
Veja a faixa atual e a próxima|See current and next tracks|Consulta la pista actual y la siguiente
Embaralhe as músicas da fila|Shuffle queued tracks|Mezcla las canciones en cola
Responda à sua mensagem para tocar o segundo áudio ou vídeo. Com um arquivo, basta .play|Reply to your own message to play the second audio or video. For a single file, use .play|Responde a tu mensaje para reproducir el segundo audio o video. Para un archivo, usa .play
Busque por nome ou anexe áudio e vídeo de até 45 MB|Search by name or attach audio or video up to 45 MB|Busca por nombre o adjunta audio o video de hasta 45 MB
Combine o título com o nome do artista|Enter the title and artist|Combina el título y el artista
Tente o áudio de um vídeo na call ou cole o link|Try a video's audio in the call or paste a link|Prueba el audio de un video o pega el enlace
Identifique uma música do Spotify e busque uma versão disponível|Identify a Spotify song and find an available version|Identifica una canción de Spotify y busca una versión disponible
Escolha geo, ciencia ou contas|Choose geo, ciencia or contas|Elige geo, ciencia o contas
Escolha gamer, comida ou bichos|Choose gamer, comida or bichos|Elige gamer, comida o bichos
Vença três rodadas para ganhar a série|Win three rounds to take the series|Gana tres rondas para llevarte la serie
Envie os cinco números no chat em até 60 segundos|Send the five digits in chat within 60 seconds|Envía los cinco números en el chat en 60 segundos
Verifique os serviços do bot|Check bot services|Comprueba los servicios del bot`.split('\n').map(line=>{const row=line.split('|');return [row[0],row]}));
function t(text){return lexicon.has(text)?choose(...lexicon.get(text)):text}
const labels=[];
const walker=document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
while(walker.nextNode()){
 const node=walker.currentNode, raw=node.data, key=raw.trim();
 if(!node.parentElement.closest("#legal")&&lexicon.has(key))labels.push(()=>node.data=raw.replace(key,t(key)));
}
for(const el of document.querySelectorAll('[placeholder],[aria-label],[title]')){
 for(const attr of ['placeholder','aria-label','title']){
  const raw=el.getAttribute(attr);
  if(lexicon.has(raw))labels.push(()=>el.setAttribute(attr,t(raw)));
 }
}
function setLabels(){
 document.documentElement.lang=choose('pt-BR','en','es');
 document.title=choose('Sherex · Bot para Discord','Sherex · Discord bot','Sherex · Bot de Discord');
 labels.forEach(fn=>fn());
 document.querySelector('#language span').textContent=choose('PT-BR','EN','ES');
 document.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',String(lang===b.dataset.lang)));
}
setLabels();
