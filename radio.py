"""Leitor isolado de áudio público. stdout é reservado para a mídia."""
import sys
from urllib.parse import quote_plus
import json
import re
import unicodedata
from pathlib import Path

import hashlib
package = Path(__file__).with_name('video-sherex.pyz')
folder = package.parent / ('.radio-' + hashlib.sha256(package.read_bytes()).hexdigest()[:16])
sys.path.insert(0, str(package))
if (folder / 'ready').is_file():
    sys.path.insert(0, str(folder))
from yt_dlp import YoutubeDL

def event(**fields):
    print('SHEREX ' + json.dumps(fields, ensure_ascii=True), file=sys.stderr, flush=True)

def words(text):
    t = unicodedata.normalize('NFKD', text or '').casefold()
    return re.findall(r'[a-z0-9]+', ''.join(c for c in t if not unicodedata.combining(c)))

def rank(entry, query, artist):
    title = words(entry.get('title'))
    user = words(entry.get('uploader') or entry.get('channel') or entry.get('artist') or ' '.join(entry.get('artists') or []))
    all_words = set(title + user)
    terms = words(query)
    owner = words(artist)
    if not terms or not set(terms).intersection(title) or not set(terms + owner) <= all_words:
        return -1
    if len(terms)==1 and not owner and title != terms:
        return -1
    if entry.get('is_live') or (entry.get('duration') or 0)>1200:
        return -1
    variant = set('remix speed sped slowed cover mashup edit karaoke instrumental nightcore reverb grave'.split())
    if (set(title)-set(terms+owner)) & variant:
        return -1
    return 100 + 35*(title==terms) + 25*(user==owner and bool(owner)) - len(title)

class Log:
    def debug(self, msg): pass
    def warning(self, msg): pass
    def error(self, msg):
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
        self.started = True
        event(title=info.get('title','')[:150], artist=(info.get('uploader') or '')[:70],
              duration=info.get('duration'), link=info.get('webpage_url',''))
        return super().process_info(info)

def main():
    site, query, artist = sys.argv[1:4]
    opts = dict(quiet=True, no_warnings=True, logger=Log(), cachedir=False, noplaylist=True,
                outtmpl='-', format='bestaudio/best', socket_timeout=6, retries=1, fragment_retries=4,
                extractor_retries=0, hls_prefer_native=True, skip_unavailable_fragments=False,
                js_runtimes={'node':{}}, fixup='never', noprogress=True, extract_flat='in_playlist')
    with Radio(opts) as app:
        if site in ('video','music') and re.fullmatch(r'[\w-]{11}', query):
            urls=[('https://music.youtube.com/watch?v=' if site=='music' else 'https://www.youtube.com/watch?v=')+query]
        elif site=='sound' and re.fullmatch(r'https://soundcloud\.com/[\w-]+/[\w-]+', query):
            urls=[query]
        elif site in ('sc','yt','ym'):
            search=('scsearch8:' if site=='sc' else 'ytsearch5:')+(query+' '+artist).strip()
            if site=='ym':
                search='https://music.youtube.com/search?q='+quote_plus((query+' '+artist).strip())+'&sp=EgWKAQIIAWoKEAoQAxAEEAkQBQ%3D%3D'
                app.params['playlistend']=6
            results=app.extract_info(search, download=False)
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
                app.extract_info(url,download=True)
            except Exception:
                if app.started: raise
            if app.started: break

try:
    main()
except Exception:
    event(reason='unavailable')
    sys.exit(1)
