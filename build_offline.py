"""Build a standalone HTML copy of the calculator for local testing."""
import base64
import json
from pathlib import Path
import re
import sys

root = Path(__file__).resolve().parent


def read(name):
    return (root / name.split('?')[0]).read_text(encoding='utf-8')


def inline_script(source):
    return '<script>' + re.sub(r'</script', r'<\\/script', source, flags=re.I) + '</script>'


page = read('index.html')
page = re.sub(r'<link rel="stylesheet" href="(style\.css(?:\?[^\"]*)?)">',
              lambda match: '<style>' + read(match[1]) + '</style>', page)
icons = {
    path.stem: 'data:image/webp;base64,' + base64.b64encode(path.read_bytes()).decode()
    for path in sorted((root / 'icons').glob('*.webp'))
}
worker = '\n'.join(read(name) for name in ('engine.js', 'theory-engine.js', 'theory-worker.js'))


def embed(match):
    name = match[1].split('?')[0]
    prefix = ''
    if name == 'data.js':
        prefix = inline_script('window.EMBEDDED_ICONS=' + json.dumps(icons, separators=(',', ':')) + ';')
    elif name == 'theory.js':
        prefix = inline_script('window.ARMOR_WORKER_SOURCE=' + json.dumps(worker).replace('</', '<\\/') + ';')
    return prefix + inline_script(read(name))


page = re.sub(r'<script src="([^"]+)">\s*</script>', embed, page)
Path(sys.argv[1]).write_text(page, encoding='utf-8')
