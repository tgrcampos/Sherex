"""Leitor isolado de áudio público. stdout é reservado para a mídia."""
import sys
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlparse, urljoin
from urllib.parse import quote_plus
import json
import re
import unicodedata
from pathlib import Path

import hashlib
package = Path(__file__).with_name('video-sherex.pyz')
digest = hashlib.sha256()
with package.open('rb') as archive:
    for block in iter(lambda: archive.read(65536), b''):
        digest.update(block)
folder = package.parent / ('.radio-' + digest.hexdigest()[:16])
sys.path.insert(0, str(package))
if (folder / 'ready').is_file():
    sys.path.insert(0, str(folder))
from yt_dlp import YoutubeDL

def event(**fields):
    print('SHEREX ' + json.dumps(fields, ensure_ascii=True), file=sys.stderr, flush=True)

def words(text):
    t = unicodedata.normalize('NFKD', text or '').casefold()
    return re.findall(r'[a-z0-9]+', ''.join(c for c in t if not unicodedata.combining(c)))

def typo(a, b):
    if a == b or min(len(a), len(b)) < 5 or abs(len(a)-len(b)) > 1:
        return False
    if not a.isalpha() or not b.isalpha():
        return False
    if len(a) < len(b):
        a, b = b, a
    i = next((j for j in range(len(b)) if a[j] != b[j]), len(b))
    if len(a) != len(b):
        return a[i+1:] == b[i:]
    return a[i+1:] == b[i+1:] or a[i:i+2][::-1]+a[i+2:] == b[i:]

def rank(entry, query, artist):
    title = words(entry.get('title'))
    user = words(entry.get('uploader') or entry.get('channel') or entry.get('artist') or ' '.join(entry.get('artists') or []))
    all_words = set(title + user)
    terms = words(query)
    owner = words(artist)
    if not terms or not set(owner) <= all_words:
        return -1
    penalty = 0
    if not set(terms) <= all_words:
        # Only correct a single typo in an otherwise ordered, corroborated title.
        if len(title) != len(terms) or (not owner and len(terms) < 2):
            return -1
        diff = [(a, b) for a, b in zip(terms, title) if a != b]
        if len(diff) != 1 or not typo(*diff[0]):
            return -1
        penalty = 50
    elif not set(terms).intersection(title):
        return -1
    if len(terms)==1 and not owner and title != terms:
        return -1
    if entry.get('is_live') or (entry.get('duration') or 0)>1200:
        return -1
    variant = set('remix speed sped slowed cover mashup edit karaoke instrumental nightcore reverb grave'.split())
    if (set(title)-set(terms+owner)) & variant:
        return -1
    return 100 + 35*(title==terms) + 25*(user==owner and bool(owner)) - len(title) - penalty

class Log:
    def debug(self, msg): pass
    def warning(self, msg):
        if 'fragment' in msg.lower() or 'HTTP' in msg:
            event(error=re.sub(r'https?://\S+', '[url]',msg)[:128])
    def error(self, msg):
        if 'soundcloud' in msg.lower() or 'fragment' in msg.lower():
            event(error=re.sub(r'https?://\S+', '[url]',msg)[:128])
        if 'confirm you' in msg.lower() or 'sign in' in msg.lower():
            event(reason='login')
        elif 'drm' in msg.lower():
            event(reason='protected')

class Radio(YoutubeDL):
    started = False
    def process_info(self, info):
        if self.started or info.get('is_live') or info.get('has_drm') or not 0 < (info.get('duration') or 0) <= 1200:
            return
        if info.get('availability') in ('premium_only','subscriber_only','needs_auth','private') or (info.get('age_limit') or 0)>=18:
            return
        if sys.argv[1]=='ym' and rank(info,sys.argv[2],sys.argv[3])<0:
            return
        pieces=[]
        if info.get('protocol','').startswith('m3u8') and 'soundcloud' in info.get('extractor',''):
            try:
                manifest=self.urlopen(info['url']).read(512000).decode()
                spans=re.findall(r'#EXTINF:([\d.]+)',manifest)
                length=sum(map(float,spans))
                event(segments=len(spans),keys='#EXT-X-KEY' in manifest,length=length,format=info.get('format_id'),expected=info.get('duration'))
                if '#EXT-X-KEY' not in manifest and '#EXT-X-ENDLIST' in manifest:
                    init=re.search(r'#EXT-X-MAP:URI="([^"]+)"',manifest)
                    parts=([init[1]] if init else [])+[x.strip() for x in manifest.splitlines() if x.strip() and not x.startswith('#')]
                    pieces=[urljoin(info['url'],x) for x in parts]
                    if len(pieces)>300 or not all(urlparse(x).scheme=='https' and (urlparse(x).hostname or '').endswith(('.sndcdn.com','.soundcloud.cloud')) for x in pieces):
                        pieces=[]
                if length and '#EXT-X-ENDLIST' in manifest and length+4<info['duration']:
                    return
            except Exception as ex:
                event(error=type(ex).__name__)
        if pieces:
            def fetch_part(link):
                for attempt in range(3):
                    try:
                        return read_part(link)
                    except Exception as err:
                        if attempt==2 or getattr(err,'status',None) in (401,403,404,429):
                            raise
            def read_part(link):
                with self.urlopen(link) as res:
                    block=res.read(2000001)
                    expected=int(res.headers.get('Content-Length') or 0)
                    if not block or len(block)>2000000 or (expected and not res.headers.get('Content-Encoding') and len(block)!=expected):
                        raise ValueError('media')
                    return block
            pool=ThreadPoolExecutor(max_workers=5)
            jobs={}
            def schedule(i):
                if i<len(pieces) and i not in jobs:
                    jobs[i]=pool.submit(fetch_part,pieces[i])
            for i in range(min(6,len(pieces))):schedule(i)
            try:
                # Start with the first playable segment. Later segments load in parallel.
                jobs[0].result()
                if init and len(pieces)>1:
                    jobs[1].result()
            except Exception as e:
                pool.shutdown(wait=False,cancel_futures=True)
                event(error=type(e).__name__,status=getattr(e,'status',None))
                return
        self.started = True
        event(title=info.get('title','')[:150], artist=(info.get('artist') or info.get('uploader') or '')[:70],
              duration=info.get('duration'), link=info.get('webpage_url',''))
        if not pieces:
            return super().process_info(info)
        try:
            for i,link in enumerate(pieces):
                schedule(i+5)
                block=jobs.pop(i).result()
                sys.stdout.buffer.write(block)
                sys.stdout.buffer.flush()
        finally:
            pool.shutdown(wait=False,cancel_futures=True)

def main():
    opts = dict(quiet=True, no_warnings=False, logger=Log(), cachedir=str(package.parent / '.radio-cache'), noplaylist=True,
                outtmpl='-', format='bestaudio/best', socket_timeout=6, retries=2, concurrent_fragment_downloads=3, fragment_retries=1,
                extractor_retries=0, hls_prefer_native=True, skip_unavailable_fragments=False,
                js_runtimes={'node':{}}, fixup='never', noprogress=True, extract_flat='in_playlist')
    opts['extractor_args']={'soundcloud':{'formats':['hls_aac']}}
    with Radio(opts) as app:
        if sys.argv[1]=='wait':
            # Import the search and track extractors before the first request.
            from yt_dlp.extractor import soundcloud
            event(ready=True)
            line=sys.stdin.readline()
            if not line: return
            sys.argv[1:]=json.loads(line)
        site,query,artist=sys.argv[1:4]
        if site in ('video','music') and re.fullmatch(r'[\w-]{11}', query):
            urls=[('https://music.youtube.com/watch?v=' if site=='music' else 'https://www.youtube.com/watch?v=')+query]
        elif site=='sound' and re.fullmatch(r'https://soundcloud\.com/[\w-]+/[\w-]+', query):
            urls=[query]
        elif site in ('band','mix','daily','vimeo') and re.fullmatch(r'https://(?:[a-z0-9-]+\.bandcamp\.com/track/[\w-]+|www\.mixcloud\.com/[\w-]+/[\w-]+/|www\.dailymotion\.com/video/[a-zA-Z0-9]+|vimeo\.com/\d{5,13})', query):
            urls=[query]
        elif site in ('sc','yt','ym'):
            search=('scsearch8:' if site=='sc' else 'ytsearch5:')+(query+' '+artist).strip()
            if site=='ym':
                search='https://music.youtube.com/search?q='+quote_plus((query+' '+artist).strip())+'&sp=EgWKAQIIAWoKEAoQAxAEEAkQBQ%3D%3D'
                app.params['playlistend']=6
            results=app.extract_info(search, download=False, ie_key='SoundcloudSearch' if site=='sc' else None)
            entries=[x for x in results.get('entries',[]) if x and (rank(x,query,artist)>=0 or site=='ym' and words(x.get('title'))==words(query))]
            urls=[]
            for item in sorted(entries,key=lambda x:rank(x,query,artist),reverse=True):
                if site in ('yt','ym') and re.fullmatch(r'[\w-]{11}', item.get('id','')):
                    urls.append(('https://music.youtube.com/watch?v=' if site=='ym' else 'https://www.youtube.com/watch?v=')+item['id'])
                elif site=='sc' and re.fullmatch(r'https://api\.soundcloud\.com/tracks/(?:soundcloud%3Atracks%3A)?\d+',item.get('url','')):
                    urls.append(item['url'])
        else:
            return
        if site=='ym':
            event(matches=len(urls))
        for url in urls[:2 if site=='sc' else 1]:
            try:
                app.extract_info(url,download=True,ie_key='Soundcloud' if site in ('sc','sound') else None)
            except Exception:
                if app.started: raise
            if app.started: break
        if not app.started and site in ('sc','sound') and urls:
            # Some tracks have no AAC rendition. Try the full format set.
            with Radio(dict(opts, extractor_args={})) as fallback:
                for url in urls[:2]:
                    try:
                        fallback.extract_info(url,download=True,ie_key='Soundcloud')
                    except Exception:
                        if fallback.started: raise
                    if fallback.started: break

if __name__ == '__main__':
    try:
        main()
    except Exception as ex:
        event(reason='unavailable', error=type(ex).__name__,status=getattr(ex,'status',None))
        sys.exit(1)
