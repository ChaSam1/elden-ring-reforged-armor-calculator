from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlsplit
import mimetypes
root=Path(__file__).resolve().parent
# Serve actual source files on a simulated HTTP origin using browser interception.
# Tests URL fragments and storage; does not establish GitHub Pages deployment.
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']); ctx=b.new_context(); page=ctx.new_page(); errors=[]; missing=[]; page.on('pageerror',lambda e:errors.append(str(e)))
 def serve(route):
  path=urlsplit(route.request.url).path.removeprefix('/elden-ring-armor-calculator/'); f=root/(path or 'index.html')
  if f.is_file(): route.fulfill(status=200,body=f.read_bytes(),content_type=mimetypes.guess_type(f)[0] or 'application/octet-stream')
  else: missing.append(path);route.fulfill(status=404,body='not found')
 ctx.route('https://armor-test.example/**',serve); url='https://armor-test.example/elden-ring-armor-calculator/'
 page.goto(url); page.select_option('#set','kaiden');page.click('#equipSet'); selected=[page.locator('#sel'+str(i)).input_value() for i in range(4)]; assert all(selected)
 page.click('#saveLocal');assert 'saved' in page.locator('#persistStatus').inner_text();page.reload();page.click('#loadLocal');assert [page.locator('#sel'+str(i)).input_value() for i in range(4)]==selected
 page.click('#shareBuild');share=page.locator('#buildCode').input_value();assert share.startswith(url+'#build=');page.goto(url);page.goto(share);assert [page.locator('#sel'+str(i)).input_value() for i in range(4)]==selected; assert 'Shared build loaded' in page.locator('#persistStatus').inner_text()
 assert page.locator('img.armor-icon').count()==0;assert page.locator('.armor-icon.placeholder').count()>0;assert not errors,errors;assert not missing,missing
 print('Public source: simulated HTTP origin, local persistence after reload, hosted share round trip, placeholders and no missing asset requests or JS errors passed.');b.close()
