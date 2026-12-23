exec(open('tests/climb.py').read().split('with sync_playwright()')[0])
with sync_playwright() as test:
 b=test.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,h in [(1165,747),(390,844),(320,640),(1280,800),(768,1024)]:
  p=b.new_page(viewport={'width':w,'height':h},is_mobile=w<500,has_touch=w<500)
  p.route('**/*',assets)
  p.goto(base)
  p.evaluate('document.fonts.ready')
  p.evaluate("jump('#about',true)")
  ys=p.evaluate("chapters.map((_,i)=>{flip(i);return Math.round(document.getElementById('openPrompt').getBoundingClientRect().top)})")
  print(w,ys,flush=True)
  assert len(set(ys))==1
  el=p.locator('#openPrompt')
  if w<500:el.tap(timeout=2500)
  else:el.click(timeout=2500)
  print(p.url,flush=True)
  assert p.url.endswith("#chapter-06")
  p.close()
 b.close()
