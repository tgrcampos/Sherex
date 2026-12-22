// Reconstruct public track URLs. Never forward arbitrary input to the extractor.
const routes=[
 ['sound','SoundCloud',/^(?:m\.|www\.)?soundcloud\.com\/(?!discover\/|search\/|you\/)([\w-]+\/[\w-]+)$/i,m=>'soundcloud.com/'+m[1]],
 ['band','Bandcamp',/^([a-z0-9-]+\.bandcamp\.com\/track\/[\w-]+)$/i,m=>m[1]],
 ['mix','Mixcloud',/^(?:www\.)?mixcloud\.com\/([\w-]+\/[\w-]+)$/i,m=>'www.mixcloud.com/'+m[1]+'/'],
 ['vimeo','Vimeo',/^(?:www\.|player\.)?vimeo\.com\/(?:video\/)?(\d{5,13})$/,m=>'vimeo.com/'+m[1]],
 ['daily','Dailymotion',/^(?:(?:www\.)?dailymotion\.com\/video\/|dai\.ly\/)([a-zA-Z0-9]+)(?:_[\w-]+)?$/,m=>'www.dailymotion.com/video/'+m[1]]
];
export function source(arg){
 let raw=arg.trim().replace(/^<(.+)>$/,'$1');
 if(!/^https?:\/\/[a-z0-9.-]+\//i.test(raw)||/[\\\s]/.test(raw))return;
 let url;try{url=new URL(raw)}catch{return}
 const path=url.hostname+url.pathname.replace(/\/$/,'');
 for(const [site,label,re,build] of routes){
  const hit=path.match(re);
  if(hit)return {site,label,url:'https://'+build(hit)};
 }
 const apple=path.match(/^music\.apple\.com\/([a-z]{2})\/(song|album)\/[^/]+\/(\d+)$/);
 const id=apple&&(apple[2]==='song'?apple[3]:url.searchParams.get('i'));
 if(id&&/^\d{5,15}$/.test(id))return {site:'apple',label:'Apple Music',id,country:apple[1]};
 const dz=path.match(/^(?:www\.)?deezer\.com\/(?:[a-z]{2}\/)?track\/(\d{1,15})$/);
 if(dz)return {site:'deezer',label:'Deezer',id:dz[1]};
}
async function json(url,signal){
 const r=await fetch(url,{redirect:'error',signal:AbortSignal.any([signal,AbortSignal.timeout(3500)])});
 if(!r.ok)throw Error('catálogo');
 return r.json();
}
export async function identifyExternal(src,signal){
 const apple=src.site==='apple';
 const obj=await json(apple?'https://itunes.apple.com/lookup?id='+src.id+'&country='+src.country:'https://api.deezer.com/track/'+src.id,signal);
 const row=apple?obj.results?.find(x=>String(x.trackId)===src.id):obj;
 const title=apple?row?.trackName:row?.title,artist=apple?row?.artistName:row?.artist?.name;
 if(title&&artist)return {name:title+' · '+artist};
}
export async function recommend(track,signal){
 if(!track.artist||!track.title||track.attachment)return;
 const data=await json('https://itunes.apple.com/search?country=br&entity=song&attribute=artistTerm&limit=12&term='+encodeURIComponent(track.artist),signal);
 const norm=x=>String(x).toLowerCase().split(/[(\[]/)[0].trim();
 const other=data.results?.find(x=>x.trackName&&norm(x.artistName)===norm(track.artist)&&norm(x.trackName)!==norm(track.title)&&x.trackExplicitness!=='explicit');
 if(other)return (other.trackName+' | '+other.artistName).replace(/[<>@\x60\r\n|]/g,x=>x==='|'?'|':' ').slice(0,150);
}

export const shortLink=arg=>/^https:\/\/(?:spotify\.link|spotify\.app\.link|on\.soundcloud\.com|link\.deezer\.com|deezer\.page\.link)\/[\w/-]{2,100}(?:\?[^\s<>]*)?$/i.test(arg);
export async function expandLink(arg,signal){
 if(!shortLink(arg))return;
 const response=await fetch(arg,{redirect:'manual',signal:AbortSignal.any([signal,AbortSignal.timeout(2400)])});
 await response.body?.cancel();
 const next=response.headers.get('location');
 if(!next||!/^https:\/\//i.test(next))return;
 if(source(next)||/^https:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?track\/[a-z0-9]{22}(?:[?#].*)?$/i.test(next))return next;
}

export function musicCredit({title,author_name:author=''}){
 if(!title||!author)return;
 const topic=/\s*-\s*Topic$/i.test(author);
 const official=/\b(?:official (?:music )?(?:video|audio|visualizer|lyric video)|videoclipe oficial|clipe oficial|audio oficial|vídeo oficial)\b/i;
 if(!topic&&!official.test(title)&&!/vevo$/i.test(author))return;
 const parts=title.split(/\s+[-–—]\s+/);
 const artist=(parts.length>1?parts.shift():author.replace(/\s*-\s*Topic$|VEVO$/i,'')).trim();
 const song=parts.join(' - ').replace(/[\[(][^\])]*(?:official|oficial|lyrics|visualizer)[^\])]*[\])]/ig,'').replace(official,'').trim();
 const norm=x=>x.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'');
 const by=norm(author).replace(/vevo$|topic$/,'');
 if(!song||!norm(artist)||!by||!(by===norm(artist)||norm(artist).startsWith(by+'ft')||norm(artist).startsWith(by+'feat')))return;
 return {song:true,name:song.slice(0,110)+' · '+artist.slice(0,90)};
}
export async function videoCredit(id,signal){
 const url=encodeURIComponent('https://www.youtube.com/watch?v='+id);
 try{
  return await Promise.any(['https://www.youtube.com/oembed?format=json&url=','https://noembed.com/embed?url='].map(async prefix=>{
   const data=await json(prefix+url,signal);
   const song=musicCredit(data);
   if(!song)throw Error('sem créditos');
   return song;
  }));
 }catch{return}
}
