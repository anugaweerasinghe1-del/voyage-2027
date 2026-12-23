"""Isolated production asset regression suite. Run after python vercel_public.py.
Requires Python Playwright and Chromium. No production data or external services."""
from playwright.sync_api import sync_playwright
import json,pathlib
base='https://voyage2027.vercel.app'
out=pathlib.Path('dist/vercel')
quote='A long excerpt from an isolated test record. '*3
def assets(r):
    path=r.request.url.split('?')[0].split('/')[-1] or 'index.html'
    if path=='glimpses':return r.fulfill(json={str(n):quote for n in range(2,7)},headers={'access-control-allow-origin':base})
    if path=='admin':path='admin.html'
    if path=='favicon.ico':return r.fulfill(status=204)
    return r.fulfill(path=out/path)
with sync_playwright() as test:
    browser=test.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for w,h,reduce in [(320,640,False),(390,844,False),(768,1024,False),(1280,800,False),(390,844,True),(1280,800,True),(360,600,False)]:
        p=browser.new_page(viewport={'width':w,'height':h},device_scale_factor=2 if w<=390 else 1,is_mobile=w<=390,reduced_motion='reduce' if reduce else 'no-preference')
        errors=[]
        p.on('pageerror',lambda err:errors.append(str(err)))
        p.on('console',lambda msg:errors.append(msg.text[:150]) if msg.type=='error' else None)
        p.route('**/*',assets)
        p.goto(base)
        p.wait_for_function('!!window.climbTo')
        p.evaluate('document.fonts.ready')
        p.wait_for_timeout(200)
        ev=p.evaluate
        assert ev('document.documentElement.scrollWidth<=innerWidth')
        assert ev("getComputedStyle(stage).position") == ('relative' if reduce or h<640 else 'sticky')
        if reduce:assert ev('!enabled && !loop && !document.querySelector(".orbital")')
        ev('jump("#about",true);stopCycle()')
        ev('document.querySelector("#nextCover").click()')
        assert ev('activeCover')==1
        ev('document.querySelector("#openPrompt").click()')
        assert ev('selected')==1
        ev('jump("#chapter-01",true)')
        for j in range(6):
            assert ev('selected')==j
            for q in range(ev('topics[selected].length')):
                bad=ev("""() => {
                const r=s=>document.querySelector(s).getBoundingClientRect()
                return [innerWidth-document.documentElement.scrollWidth, r('.question').left, stage.getBoundingClientRect().bottom-r('#shuffle').bottom, r('.dial').top-r(stage.classList.contains('event')?'.archive':'.artwork').bottom]
                }""")
                if min(bad)<-1:print('CHECK',w,h,j,q,bad,flush=True)
                ev('document.querySelector("#shuffle").click()')
            ev('turn(1)')
        if not reduce and h>=640:
            def sample(x):
                ev('scrollTo({top:gallery.offsetTop+(gallery.offsetHeight-stage.offsetHeight)*'+str(x)+'/5,behavior:"instant"})')
                ev('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))')
                return ev("""[selected,document.querySelector('.above').style.clipPath,document.querySelector('.question>div').style.transform,stage.getBoundingClientRect().top]""")
            sequence=[sample(1+.105+.79*i/9) for i in [2,4,5,7,9]]
            for data,val in zip(sequence,[5,25,42,76,100]):
                assert abs(100-2*float(data[1].split('(')[1].split('%')[0])-val)<1,(data,val)
                assert abs(data[3])<1
            p.wait_for_timeout(200)
            assert sequence==[sample(1+.105+.79*i/9) for i in [9,7,5,4,2]][::-1]
        if errors:print(errors[:3])
        assert not errors
        print('PASS',w,h,'reduced',reduce,flush=True)
        p.close()
    browser.close()
