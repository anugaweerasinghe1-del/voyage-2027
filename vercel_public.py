"""Build the public-only Vercel distribution. Never copy the Worker or the backup script."""
from pathlib import Path
import json,zipfile
site='https://mpnfqgauafztjcsjwbwk.supabase.co'
dest=Path('dist/vercel')
dest.mkdir(exist_ok=True,parents=True)
files={}
for p in Path('web').iterdir():
 if p.name=='admin.backup.txt' or p.name in ('twilight.webp','summit.webp','explorer.png'):continue
 if p.suffix not in {'.woff','.webp','.css','.js','.html','.txt'}:raise ValueError(p)
 data=p.read_bytes()
 if p.name=='index.html':
  data=data.replace(b'https://voyage2027.messi-5170.chatgpt.site',site.encode())
 if p.name=='ascent.js':
  data=data.replace(b'https://voyage2027.messi-5170.chatgpt.site',(site+'/functions/v1/voyage').encode())
 if p.name=='admin.html':
  data=data.replace(b'<body>',b'<body class="locked">').replace(b"default-src 'self';",("default-src 'self'; connect-src 'self' "+site+";").encode())
 if p.name=='submissions.html':
  data=data.replace(b"connect-src 'self'",("connect-src 'self' "+site).encode())
 if p.name=='submissions.js':
  code=p.read_text().split('// Owner discovery')[0]
  code+=p.read_text()[p.read_text().index('previewMode(false);tick()'):]
  data=code.encode()
 files[p.name]=data
files['vercel.json']=json.dumps(dict(framework=None,headers=[{'source':'/(.*)','headers':[
 {'key':'X-Content-Type-Options','value':'nosniff'},{'key':'Referrer-Policy','value':'no-referrer'},
 {'key':'Content-Security-Policy','value':"frame-ancestors 'none'; base-uri 'none'"}]}],rewrites=[{'source':'/admin/chatgpt','destination':'/admin.html'},{'source':'/admin/ChatGPT','destination':'/admin.html'},{'source':'/admin','destination':'/admin.html'}])).encode()
with zipfile.ZipFile('dist/public-vercel.zip','w',zipfile.ZIP_DEFLATED) as z:
 for name,data in files.items():
  (dest/name).write_bytes(data)
  z.writestr(name,data)
assert set(x.name for x in dest.iterdir())==set(files)
print(len(files),'public files')

