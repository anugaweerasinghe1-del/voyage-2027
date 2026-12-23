import base64,json,os,shutil
from pathlib import Path
web=Path('web')
out=Path('dist/server')
out.mkdir(exist_ok=True,parents=True)
Path('dist/.openai').mkdir(exist_ok=True)
shutil.copy('.openai/hosting.json','dist/.openai/hosting.json')
files={f.name:base64.b64encode(f.read_bytes()).decode() for f in web.iterdir() if f.is_file() and f.name not in {'explorer.png','twilight.webp','summit.webp'}}
js=(web/'submissions.js').read_text()
fields=js.split('const fields=')[1].split(';')[0]
json.loads(fields)
(out/'index.js').write_text('const fields='+fields+';\nconst files='+json.dumps(files)+';\n'+Path('worker/index.js').read_text())
