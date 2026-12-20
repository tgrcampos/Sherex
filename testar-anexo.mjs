// Gera um vídeo de teste de dois segundos sem usar arquivos ou dados do Discord.
import {execFileSync} from 'node:child_process';
import {demuxProbe,StreamType} from '@discordjs/voice';
import {ffmpeg,trackStream} from './music.js';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const dir=await mkdtemp(join(tmpdir(),'teste-sherex-'));
const native=global.fetch;
try{
 for(const ext of ['mp4','webm']){
  const path=join(dir,'amostra.'+ext);
  execFileSync(ffmpeg,['-loglevel','error','-f','lavfi','-i','color=size=64x64:rate=5','-f','lavfi','-i','sine=frequency=440','-threads','1','-t','2','-c:v',ext==='mp4'?'mpeg4':'libvpx','-c:a',ext==='mp4'?'aac':'libopus',path],{timeout:15000});
  global.fetch=async()=>new Response(await readFile(path));
  const source=await trackStream({name:'amostra.'+ext,attachment:'https://cdn.discordapp.com/attachments/1/2/amostra.'+ext},AbortSignal.timeout(12000));
  const {stream,type}=await demuxProbe(source);
  let bytes=0;
  for await(const chunk of stream)bytes+=chunk.length;
  assert.equal(type,StreamType.OggOpus);assert.ok(bytes>12000);
  console.log('Anexo '+ext+' Opus OK '+bytes);
 }
}finally{global.fetch=native;await rm(dir,{recursive:true,force:true})}
