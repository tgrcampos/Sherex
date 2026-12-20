// Instalação manual opcional no servidor Linux. O bot não baixa executáveis ao iniciar.
import {createHash} from 'node:crypto';
import {writeFile,rename} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const base='https://github.com/yt-dlp/yt-dlp/releases/latest/download/';
async function get(file){
 const r=await fetch(base+file,{signal:AbortSignal.timeout(26000)});
 if(!r.ok)throw Error(file+' HTTP '+r.status);
 return Buffer.from(await r.arrayBuffer());
}
const [sums,app]=await Promise.all([get('SHA2-256SUMS'),get('yt-dlp')]);
const hash=createHash('sha256').update(app).digest('hex');
if(!sums.toString().split(/\r?\n/).some(x=>x.split(/\s+/)[0]===hash&&/\s\*?yt-dlp$/.test(x)))throw Error('Falhou a verificação SHA256');
await writeFile('video-sherex.pyz.tmp',app,{mode:0o600});
const env={PATH:process.env.PATH,LANG:'C.UTF-8'};
const version=execFileSync('python3',['video-sherex.pyz.tmp','--version'],{env,timeout:10000});
await rename('video-sherex.pyz.tmp','video-sherex.pyz');
console.log('Leitor pronto',version.toString().trim());
execFileSync('python3',['-I','otimizar-radio.py'],{env,timeout:100000});
