from pathlib import Path
import base64,json,sys
home=Path(__file__).resolve().parent
src=home/'src';res=home.parent/'inputs'
text=lambda x:x.read_text(encoding='utf8')
data=json.loads(text(res/'economy.json'))
assets={key.stem:'data:image/svg+xml;base64,'+base64.b64encode(key.read_bytes()).decode() for key in sorted(res.glob('*.svg'))}
import re
assets['still']='data:image/svg+xml;base64,'+base64.b64encode(re.sub(b'<animateTransform[^>]+/>',b'',(res/'cinema.svg').read_bytes())).decode()
h=text(src/'layout.html').replace('/*STYLE*/',text(src/'print.css')).replace('/*DATA*/','const DATA='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\nconst ART='+json.dumps(assets,separators=(',',':'))+';').replace('/*SIM*/',text(src/'rules.js')).replace('/*CONTROLS*/',text(src/'booth.js'))
p=home/'index.html'
if '--check' in sys.argv:
 assert p.read_bytes()==h.encode('utf8'), 'Build mismatch'
 print('PASS exact HTML rebuild',len(h.encode('utf8')),'bytes')
else:
 p.write_bytes(h.encode('utf8'))
 print('Built index.html')
