"""Exercise the Vercel callback with isolated browser fixtures. No network."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from hashlib import sha256
import json
out=Path('dist/vercel')
base='https://voyage2027.vercel.app'
token='a'*64
entry={'id':'c'*64,'submitted':'2026-03-01','state':'New','version':0,'size':5,'name':'dummy.txt','labels':{},'answers':{'department':'Artwork','s4q2':'Browser fixture','s4q4':'This is a test excerpt.','fullName':'Fixture','s7q3':'Yes'}}
def serve(r):
    url=r.request.url.split('?')[0]
    path=url.split('/')[-1]
    cors={'Access-Control-Allow-Origin':base,'Access-Control-Allow-Methods':'GET,POST','Access-Control-Allow-Headers':'Content-Type, X-Voyage, X-Desk-Session'}
    if '/desk-connect/' in url:
        global challenge
        challenge=path
        return r.fulfill(content_type='text/html',body='<script>location.replace("'+base+'/admin#grant='+'d'*64+'")</script>')
    if '/desk-api/' in url:
        if r.request.method=='OPTIONS':return r.fulfill(status=204,headers=cors)
        if path=='exchange':
            assert sha256(r.request.post_data_json['verifier'].encode()).hexdigest()==challenge
            return r.fulfill(json={'token':token},headers=cors)
        if path=='editor':
            data=r.request.post_data_json
            assert data['password']=='fixture password only'
            assert ('key' in data)==activate
            return r.fulfill(json={'token':token,'until':4102444800000},headers=cors)
        assert r.request.headers.get('x-desk-session')==token
        if path==entry['id']:return r.fulfill(body=b'hello',headers=cors,content_type='application/octet-stream')
        return r.fulfill(json={'inbox':{'entries':[entry],'owner':True},'featured':{'version':0,'chapters':{}},'settings':{'members':[],'enabled':True}}.get(path,{}),headers=cors)
    if path in ['admin','chatgpt']:path='admin.html'
    if path=='favicon.ico':return r.fulfill(status=204)
    r.fulfill(path=out/path)
with sync_playwright() as test:
    b=test.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for w,h in [(390,844),(1280,800)]:
        p=b.new_page(viewport={'width':w,'height':h})
        p.set_default_timeout(4000)
        p.route("**/*",serve)
        p.on('pageerror',lambda e:print('ERROR',str(e)[:100]))
        p.goto(base+'/admin')
        assert not p.is_visible('main')
        for activate in [True,False]:
            if activate:
                p.click('#mode')
                p.fill('#editorCode','a'*64)
                p.fill('#repeat','fixture password only')
            p.fill('#editorEmail','fixture@example.org')
            p.fill('#pass','fixture password only')
            p.click('#editorLogin .primary')
            p.wait_for_selector('.entry')
            p.reload()
        assert not p.is_visible('#signin')
        p.goto(base+'/admin/chatgpt')
        p.click('#signin')
        p.click('.entry')
        assert p.url==base+'/admin'
        p.wait_for_selector('#excerpt',state='visible')
        assert p.evaluate("!sessionStorage.length && !localStorage.length")
        with p.expect_download() as result:p.click('#download')
        assert result.value.path().read_bytes()==b'hello'
        p.click('#review [data-close]')
        p.click('[data-modal="drive"]')
        p.wait_for_selector('#drive[open]')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        print('PASS admin browser fixture',w,h)
        p.close()
    b.close()
