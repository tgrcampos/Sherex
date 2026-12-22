import {spawn} from 'node:child_process';
import {ffmpeg} from './music.js';
import {createCanvas,GlobalFonts,loadImage} from '@napi-rs/canvas';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const asset=name=>fileURLToPath(new URL('./'+name,import.meta.url));
GlobalFonts.registerFromPath(asset('Inter.woff'),'InterGame');
const [banner,logo]=await Promise.all(['banner','logo'].map(n=>loadImage(readFileSync(asset('game-'+n+'.jpg')))));
const signature=createCanvas(550,220),ink=signature.getContext('2d');
ink.drawImage(banner,110,48,550,220,0,0,550,220);
const pixels=ink.getImageData(0,0,550,220);
for(let i=0;i<pixels.data.length;i+=4){
 const p=pixels.data;
 p[i+3]=Math.max(0,(p[i+1]-44)*1.25);
 p[i]=p[i+1]=p[i+2]=255;
}
ink.putImageData(pixels,0,0);
const mint='#57F287',purple='#5865F2',white='#FFFFFF',dim='#bfc6ec';
const titles={quiz:'Quiz',resposta:'Quiz',forca:'Forca',letra:'Forca',stop:'Stop',batalha:'Batalha',expor:'Fofoca inventada',imitar:'Imitação',desafio:'Desafio',verdade:'Verdade',conselho:'Conselho',desculpa:'Desculpa',frase:'Frase do dia',missao:'Missão diária',diario:'Recompensa diária',coins:'Sua carteira',retrospectiva:'Retrospectiva',loja:'Loja de títulos',comprar:'Loja de títulos',equipar:'Seu título',times:'Times',SHIP:'Ship',QI:'QI de resenha',PERFIL:'Perfil'};
function board(kind,theme={},bg=banner){
 const img=createCanvas(1120,468),c=img.getContext('2d');
 const fill=(color,x,y,w,h,r=0)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill()};
 const text=(s,x,y,size,color=white,w=550,align='left')=>{
  c.font='800 '+size+'px InterGame';c.fillStyle=color;c.textAlign=align;c.fillText(String(s),x,y,w);
 };
 function avatar(image,x,y,r){
  fill(({menta:mint,roxa:"#ac77ff",solar:"#ffd166"})[theme.moldura]||purple,x-r-4,y-r-4,2*r+8,2*r+8,r+4);
  c.save();c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.clip();c.drawImage(image||logo,x-r,y-r,r*2,r*2);c.restore();
 }
 c.imageSmoothingQuality='high';
 fill('#1E1F22',0,0,1120,468);
 if(['som','festa'].includes(theme.banner)){c.save();c.translate(1120,0);c.scale(-1,1);c.drawImage(bg,0,0,1120,468);c.restore()}
 else c.drawImage(bg,30,0,1090,468);
 const fade=c.createLinearGradient(0,0,706,0);
 fade.addColorStop(0,'#151728');fade.addColorStop(.77,'#202342');fade.addColorStop(1,'#20234200');
 fill(fade,0,0,710,468);
 const glow=c.createRadialGradient(0,460,1,0,460,480);
 glow.addColorStop(0,'#5865F24a');glow.addColorStop(1,'#5865F200');fill(glow,0,0,620,468);
 avatar(logo,66,60,27);
 c.drawImage(signature,101,24,177,71);
 const heading=(titles[kind]||kind).toUpperCase();
 c.font='800 21px InterGame';
 const width=Math.min(270,c.measureText(heading).width+40);
 fill('#57f2871d',565-width,38,width,42,21);text(heading,565-width/2,67,21,mint,width-20,'center');
 fill('#ffffff21',36,111,531,2);
 function body(value,top=136,h=210,limit=49){
  let lines=[],size=limit;
  for(;size>=23;size--){
   c.font='800 '+size+'px InterGame';lines=[];
   for(const para of value.split('\n')){
    let line='';
    for(const word of para.split(/\s+/)){
     if(line&&c.measureText(line+' '+word).width>520){lines.push(line);line=''}
     line+=(line?' ':'')+word;
    }
    if(line)lines.push(line);
   }
   if(lines.length*size*1.21<=h)break;
  }
  if(size<23)throw Error('Texto longo');
  lines.forEach((line,i)=>text(line,39,top+(h-lines.length*size*1.21)/2+size*(i*1.21+.95),size,white,519));
 }
 function footer(value){
  fill('#101222b0',37,372,528,62,16);
  fill(mint,52,389,5,28,2.5);
  text(value,73,412,23,dim,471);
 }
 const done=async()=>({attachment:await img.encode('jpeg',93),name:'sherex-'+kind.toLowerCase()+'.jpg'});
 return {c,fill,text,avatar,footer,body,done};
}
const clean=s=>s.replace(/[\p{Extended_Pictographic}\uFE0F*\x60]/gu,'').replace(/[ \t]+/g,' ').trim();
export async function gameArt(kind,reply,user){
 const {text,body,footer,fill,done}=board(kind);
 const line=clean(reply);
 let hint='@'+user.username;
 if(kind==='quiz'){
  body(line.split('\n')[0]);hint='Responda direto no chat • 90 s';
 }else if(kind==='stop'){
  const letter=line.match(/Letra (\w)/)?.[1];
  fill(purple,40,147,171,172,30);text(letter,125,278,118,white,130,'center');
  text('Nome, cidade,',239,199,36,white,315);text('fruta, jogo',239,247,36);text('e animal',239,295,36,mint);
  hint='Envie .stop e os cinco números em ordem';
 }else if((kind==='forca'||kind==='letra')&&line.includes('erros restantes')){
  const glyphs=line.split(' • ')[0].split(' '),left=Number(line.match(/(\d+) erros/)[1]);
  const step=Math.min(64,526/glyphs.length);
  glyphs.forEach((letter,i)=>{
   const x=39+i*step;
   fill(letter==='_'?'#ffffff13':purple,x,161,step-5,75,9);
   text(letter.toUpperCase(),x+(step-5)/2,211,34,white,step-10,'center');
  });
  for(let i=0;i<6;i++)fill(i<left?mint:'#ffffff23',40+i*43,278,36,10,5);
  text(left+' erros restantes',314,294,24,dim,235);
  hint='Digite uma letra ou use .letra palavra';
 }else if(kind==='loja'){
  line.split('\n').slice(1,5).forEach((row,i)=>{
   const [name,cost]=row.split(' — ');text(name,40,164+i*56,28,white,320);text(cost,556,164+i*56,24,mint,170,'right');
  });hint='.comprar 1     /     .equipar 1';
 }else{
  body(line.replace(/^Fofoca inventada • /,''),133,215,42);
  if(kind==='resposta'||kind==='letra')hint=line.startsWith('Acertou')?'Mandou bem, '+user.username+'!':'Bora tentar de novo?';
 }
 footer(hint);return done();
}
async function portrait(u){
 try{
  const url=u.displayAvatarURL({extension:'png',size:256});
  if(!/^https:\/\/cdn\.discordapp\.com\//.test(url))return;
  const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(2400)});
  if(r.ok)return await loadImage(Buffer.from(await r.arrayBuffer()));
 }catch{}
}
export async function art(kind,users,value,sub='',theme={}){
 const bg=['lua','som','festa'].includes(theme.banner)?await loadImage(asset(theme.banner+'.png')):banner;
 const pics=await Promise.all(users.map(portrait));
 const {c,fill,text,avatar,footer,done}=board(kind,theme,bg);
 const ship=kind==='SHIP';
 users.forEach((u,i)=>{
  const x=i?457:143;
  avatar(pics[i],x,213,66);text(u.globalName||u.username,x,326,26,white,199,'center');
 });
 if(ship){
  c.fillStyle=mint;c.beginPath();c.moveTo(300,227);c.bezierCurveTo(218,176,278,139,300,175);c.bezierCurveTo(322,139,382,176,300,227);c.fill();
  text(value+'%',300,283,44,white,124,'center');
  fill('#ffffff2a',42,348,518,7,3);if(value)fill(mint,42,348,5.18*value,7,3);
  footer(sub);
 }else{
  text(kind==='PERFIL'?'NÍVEL':'PONTOS',391,191,23,mint,270,'center');
  text(value,391,288,88,white,270,'center');footer(sub);
 }
 return done();
}

let trophyBG;
export async function trophyCard(user,badge,count,total,founder=false){
 trophyBG??=await loadImage(readFileSync(asset('conquista.png')));
 const pic=await portrait(user);
 const canvas=createCanvas(1344,756),c=canvas.getContext('2d');
 c.drawImage(trophyBG,0,0,1344,756);
 c.save();c.beginPath();c.arc(250,380,87,0,2*Math.PI);c.clip();
 c.drawImage(pic||logo,163,293,174,174);c.restore();
 function line(s,y,size,color,width=345){
  c.font='800 '+size+'px InterGame';c.fillStyle=color;c.fillText(s,394,y,width);
 }
 line(founder?'SHEREX    /    FUNDADOR':'SHEREX    /    CONQUISTAS',261,18,'#f6d590');
 line(founder?'@tgrcampos':user.globalName||user.username,322,34,'#ffffff');
 line(badge.title,386,39,'#ffe1a3',326);
 line(badge.goal,424,23,'#e1e6fc',323);
 for(let i=0;i<total;i++){
  c.fillStyle=i<count?'#f7d692':'#42506a';
  c.beginPath();c.roundRect(394+39*i,464,32,6,3);c.fill();
 }
 line(count+' de '+total+' desbloqueadas',506,19,'#c5cee3');
 return {attachment:await canvas.encode('jpeg',94),name:'sherex-conquista.jpg'};
}

let rendering=false;
export async function glitter(title){
 if(rendering)return;
 rendering=true;
 try{
  const canvas=createCanvas(420,64),c=canvas.getContext('2d');
  const frames=[];
  for(let i=0;i<14;i++){
   c.fillStyle='#151728';c.fillRect(0,0,420,64);
   const x=-90+i*46,light=c.createLinearGradient(x-90,0,x+90,0);
   light.addColorStop(0,'#57F287');light.addColorStop(.5,'#ffffff');light.addColorStop(1,'#94a4ff');
   c.fillStyle=light;c.font='800 26px InterGame';c.textAlign='center';
   c.fillText(title,210,41,338);
   for(const a of [22,398]){c.beginPath();c.arc(a,32,4+2*Math.cos(i*Math.PI/7),0,2*Math.PI);c.fill()}
   frames.push(Buffer.from(c.getImageData(0,0,420,64).data));
  }
  return await new Promise((resolve,reject)=>{
   const p=spawn(ffmpeg,['-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s','420x64','-r','8','-i','pipe:0','-threads','1','-loop','0','-f','gif','pipe:1'],{stdio:['pipe','pipe','ignore'],timeout:6000,windowsHide:true});
   const chunks=[];p.stdout.on('data',x=>chunks.push(x));p.on('error',reject);p.stdin.on('error',()=>{});
   p.on('close',code=>code===0&&chunks.length?resolve({attachment:Buffer.concat(chunks),name:'titulo-sherex.gif'}):reject(Error('GIF')));
   p.stdin.end(Buffer.concat(frames));
  });
 }finally{rendering=false}
}
