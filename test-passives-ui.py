from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
html=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).parent.parent/'reforged_armor_calculator_v0.4.0.html'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page(); errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html.read_text(),wait_until='domcontentloaded')
 for k,value in [('hp','+5.09%'),('fp','+8.51%'),('stamina','+6.14%'),('evasion','-11.47%')]:
  page.select_option('#goal','passive:'+k);assert page.locator('#passiveGoalHelp').is_visible();page.select_option('#frameTarget','66.6');page.click('#optimize');assert value in page.locator('#passives').inner_text(),(k,page.locator('#passives').inner_text());assert 'Balanced Frame · Matches target' in page.locator('#loadcaption').inner_text()
 page.select_option('#goal','balanced');assert not page.locator('#passiveGoalHelp').is_visible();assert not errors,errors;print('Passive UI passed: four numeric objectives, summary, exact frame, help, no JS errors.');b.close()
