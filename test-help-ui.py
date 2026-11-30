from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']); page=b.new_page(viewport={'width':1280,'height':900}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(Path(sys.argv[1]).read_text(),wait_until='domcontentloaded',timeout=30000)
 page.select_option('#set','kaiden');page.click('#equipSet');before=page.locator('#sel0').input_value()
 for width in [1280,390,320]:
  page.set_viewport_size({'width':width,'height':800});page.click('#simpleTutorial');assert page.locator('#simpleGuide').is_visible();assert page.locator('#tutorialDialog').evaluate('(d)=>d.open');assert not page.locator('#advancedGuide').is_visible();page.click('#switchTutorial');assert page.locator('#advancedGuide').is_visible();assert page.locator('#tutorialDialog').evaluate('(d)=>d.scrollWidth<=d.clientWidth+1');page.keyboard.press('Escape');assert not page.locator('#tutorialDialog').is_visible();assert page.locator('#simpleTutorial').evaluate('(e)=>document.activeElement===e');page.click('#advancedTutorial');assert page.locator('#advancedGuide').is_visible();page.get_by_role('button',name='Close tutorial').click();assert page.locator('#sel0').input_value()==before;assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'),width
 assert page.locator('a[href^="mailto:"]').count()==1; assert not errors,errors
 print('Tutorial opening, switching, closing, focus, preserved build, no horizontal overflow at 1280/390/320px, no JS errors.');b.close()
