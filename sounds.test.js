import {test} from 'node:test';
import assert from 'node:assert/strict';
import {formatVoice,natural} from './sounds.js';

const raw=Buffer.alloc(48000);
for(let i=0;i<24000;i++)raw.writeInt16LE(Math.round(Math.sin(i*440*Math.PI/12000)*9000),2*i);
test('voz mono 24k vira estéreo 48k, 75%, sem estalo final',async()=>{
 const pcm=await formatVoice(raw);
 assert.equal(pcm.length%3840,0);
 assert.ok(pcm.length>240000&&pcm.length<310000);
 assert.ok(pcm.subarray(-19200).every(b=>!b));
 assert.ok(pcm.subarray(24000,48000).some(b=>b));
 for(let i=0;i<pcm.length;i+=4)assert.equal(pcm.readInt16LE(i),pcm.readInt16LE(i+2));
});
test('decodifica WAV com metadados e rejeita PCM incompleto',async()=>{
 // WAVE mono com um bloco JUNK para testar o deslocamento dos dados.
 const header=Buffer.alloc(56);
 header.write('RIFF');header.writeUInt32LE(raw.length+48,4);
 header.write('WAVEfmt ',8);header.writeUInt32LE(16,16);
 header.writeUInt16LE(1,20);header.writeUInt16LE(1,22);
 header.writeUInt32LE(24000,24);header.writeUInt32LE(48000,28);
 header.writeUInt16LE(2,32);header.writeUInt16LE(16,34);
 header.write('JUNK',36);header.writeUInt32LE(4,40);
 header.write('data',48);header.writeUInt32LE(raw.length,52);
 const source=Buffer.concat([header,raw]);
 const out=await formatVoice(source);
 assert.ok(out.length>48000);
 assert.ok(out.subarray(-19200).every(b=>!b));
 await assert.rejects(async()=>formatVoice(Buffer.alloc(501)));
});
test('síntese simulada usa Despina e não expõe chave na URL',async t=>{
 process.env.GEMINI_API_KEY='mock-only';
 t.mock.method(globalThis,'fetch',async (url,opts)=>{
 assert.ok(!url.includes('mock-only'));
 assert.equal(JSON.parse(opts.body).contents[0].parts[0].text,'Oi Xeréx!');
 assert.equal(opts.headers['x-goog-api-key'],'mock-only');
 assert.equal(JSON.parse(opts.body).generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,'Despina');
 return Response.json({candidates:[{content:{parts:[{inlineData:{mimeType:'audio/L16;rate=24000',data:raw.toString('base64')}}]}}]});
 });
 const pcm=await natural('Oi Sherex!',{speaker:'sherex-br2',preview:true});
 assert.ok(pcm.subarray(-19200).every(b=>!b));
});

test('pronúncia no contexto, horários, siglas e soletração',async()=>{
 const {cleanText}=await import('./sounds.js');
 assert.equal(cleanText('eu ia falar de IA às 18:30'),'eu ia falar de i á às 18 horas e 30 minutos');
 assert.equal(cleanText('soletra RGK'),'érre, gê, cá');
 assert.equal(cleanText('vc tem 28 GB'),'você tem 28 gigabytes');
});

test('voz lê gírias, latência e porcentagens sem anunciar IDs',async()=>{
 const {cleanText}=await import('./sounds.js');
 assert.equal(cleanText('pprt gnt, 20ms e 75% <@123456789>'),'papo reto gente, 20 milissegundos e 75 por cento');
});
