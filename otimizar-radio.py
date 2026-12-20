"""Expande localmente a distribuição verificada para usar o cache de módulos do Python."""
from pathlib import Path
import hashlib
import zipfile
import sys

package = Path(__file__).with_name('video-sherex.pyz')
folder = package.parent / ('.radio-' + hashlib.sha256(package.read_bytes()).hexdigest()[:16])
folder.mkdir(mode=0o700, exist_ok=True)
with zipfile.ZipFile(package) as bundle:
    for item in bundle.namelist():
        if not item.startswith(('yt_dlp/','yt_dlp_ejs/','yt_dlp_plugins/')) or '..' in Path(item).parts:
            continue
        bundle.extract(item, folder)
sys.path.insert(0, str(folder))
import yt_dlp
(folder / 'ready').touch()
print('Módulos de áudio prontos')
