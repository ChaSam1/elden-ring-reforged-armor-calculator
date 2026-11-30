from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']); page=b.new_page(); errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(Path(sys.argv[1]).read_text(),wait_until='domcontentloaded')
 def equip(ids):
  for i,id in enumerate(ids):page.select_option('#sel'+str(i),str(id))
 def text():return page.locator('#passives').inner_text()
 equip([730000,730100,730200,730300]);assert 'Maximum HP (In-game verified)' in text() and '+5.09%' in text()
 equip([50000,50100,50200,50300]);assert 'Maximum stamina (In-game verified)' in text() and '+6.14%' in text()
 equip([790000,790100,790200,790300]);assert 'Conditional action speed (if active) (Source verified)' in text() and '+5.61%' in text() and 'No earlier counted speed buffs' in text()
 equip([840000,840100,790200,790300]);assert '+16.78%' in text(),text()
 assert page.locator('#goal optgroup option').count()==44;assert page.locator('#goal option[value="passive:conditional_speed"]').count()==0
 page.select_option('#numericFilter','conditional_speed');assert '8 / 782' in page.locator('#results').inner_text()
 page.select_option('#goal','passive:hp');assert 'Champion' in page.locator('#passiveGoalHelp').inner_text()
 assert not errors,errors; print('Verification UI: Champion, Kaiden, Bloodhound, mixed conditional speed, filters and objective exclusion; no JS errors.');b.close()
