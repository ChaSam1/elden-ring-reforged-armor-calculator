from pathlib import Path
import base64,json,re,sys
r=Path(__file__).resolve().parent
s=(r/'index.html').read_text();s=s.replace('<link rel="stylesheet" href="style.css">','<style>'+(r/'style.css').read_text()+'</style>')
icons={p.stem:'data:image/webp;base64,'+base64.b64encode(p.read_bytes()).decode() for p in (r/'icons').glob('*.webp')}
s=s.replace('<script src="data.js"></script>','<script>window.EMBEDDED_ICONS='+json.dumps(icons,separators=(',',':'))+';</script><script src="data.js"></script>')
s=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+re.sub(r'</script',r'<\\/script',(r/m[1]).read_text(),flags=re.I)+'</script>',s)
Path(sys.argv[1]).write_text(s)
