from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']); page=b.new_page(); errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(Path(sys.argv[1]).read_text(),wait_until='domcontentloaded')
 assert page.locator('#goal optgroup option').count()==44
 page.select_option('#numericFilter','dragon_communion'); assert '6 / 782' in page.locator('#results').inner_text(); assert 'Dragon Communion incantation damage +2.00%' in page.locator('#rows').inner_text()
 page.select_option('#numericFilter',''); page.select_option('#frameTarget','66.6')
 for k,expected in [('dragon_communion','+8.24%'),('attack_move','+10.38%'),('dryleaf_speed','+8.24%'),('fp_regen','+7.69%'),('skill_fp','-17.87%')]:
  page.select_option('#goal','passive:'+k); page.click('#optimize'); assert expected in page.locator('#passives').inner_text(),(k,page.locator('#passives').inner_text()); assert 'Balanced Frame · Matches target' in page.locator('#loadcaption').inner_text()
 assert 'Fire damage taken modifier' in page.locator('#passives').inner_text(); assert '+15.00%' in page.locator('#passives').inner_text(); assert not errors,errors
 print('Expanded passive UI: 44 objectives, filter, five new optimization goals, scarab penalty, exact frame, no JS errors.'); b.close()
