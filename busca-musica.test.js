import test from 'node:test';
import assert from 'node:assert/strict';
import {musicSearch,useCatalog} from './busca-musica.js';
const id='0QglpM23kl9ldvVdoYNZwF';
const video='dQw4w9WgXcQ';
const read=async url=>url.startsWith('https://api.deezer.com/')?JSON.stringify({data:[{id:12,title:'Mds',artist:{name:'Kawe'}}]}):'<title>Mds by Kawe</title> https://open.spotify.com/track/'+id+' https://youtu.be/'+video;
test('busca título e links por ID sem parâmetros de rastreamento',async()=>{
 for(const q of ['Mds Kawe','spotify (Mds) (Kawe)','https://open.spotify.com/intl-pt/track/'+id+'?si=123','https://youtu.be/'+video]){
 assert(useCatalog(q));
 const msg=await musicSearch(q,read,{});
 assert.match(msg.content,/Mds/);
 assert.deepEqual(msg.components[0].components.map(x=>x.label),['Spotify','YouTube','Player do Sherex']);
 assert.equal(msg.components[0].components[0].url,'https://open.spotify.com/track/'+id);
 }
});
test('busca alternativa, áudio local e domínio inválido',async()=>{
 for(const q of ['Sherex Funk','Hava Nagila','(faixa) (artista)','arquivo teste','música | artista'])assert(!useCatalog(q));
 let count=0;
 const miss=async()=>{count++;throw Error()};
 assert.equal(typeof await musicSearch('https://open.spotify.com.evil.net/track/'+id,miss,{}),'string');
 assert.equal(count,0);
 const msg=await musicSearch('youtube (Música) (Autor)',miss,{});
 assert.match(msg.components[0].components[0].url,/search_query=M%C3%BAsica%20Autor/);
 assert.equal(msg.components[0].components[1].label,'Buscar no Spotify');
});
