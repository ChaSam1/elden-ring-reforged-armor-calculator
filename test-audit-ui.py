from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,re
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']); page=b.new_page(viewport={'width':1280,'height':900}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(re.sub(r'window\.EMBEDDED_ICONS=\{.*?\};','window.EMBEDDED_ICONS={};',Path(sys.argv[1]).read_text(),count=1),wait_until='domcontentloaded',timeout=30000)
 def choose(sel,q,label):
  wrap=page.locator(sel).locator('..'); box=wrap.locator('input[type=search]');box.click();box.fill(q);matches=wrap.locator('.select-search-option').filter(has_text=label);assert matches.count()==1,(q,matches.all_text_contents());matches.click()
 for q,label,value in [('Blackguard','Unarmed attack damage','passive:unarmed_damage'),('Bull-Goat','Physical defense (flat defense)','passive:physical_flat_def'),('Blue Cloth','Guard counter and feint damage','passive:guard_feint_damage'),('Deathbed Dress','HP regeneration for nearby allies only','effect:ally_hp_regen'),('Glintstone Scarab','Reduced FP cost of sorceries','effect:sorcery_fp'),('Karolos','Glintstone Pebble FP generation','effect:pebble_fp')]:
  choose('#goal',q,label);assert page.locator('#goal').input_value()==value
 choose('#goal','balanced','Balanced negation');page.check('#multiEnabled');page.click('#addMultiRequirement');choose('#multiRequirements select[data-field=key]','Prisoner','Reduced FP cost of spells (Prisoner)');page.click('#optimize');assert page.evaluate('E.meets(items(),multi.requirements.map(requirementValue))');assert 'Balanced Frame · Matches target' in page.locator('#loadcaption').inner_text()
 choose('#numericFilter','Winged Serpent','Fire Knight skill damage');assert '1 / 782' in page.locator('#results').inner_text();assert 'Winged Serpent Helm' in page.locator('#rows').inner_text();assert not errors,errors;print('Passive audit browser: new numerical and count-only searches, mandatory Prisoner requirement, Winged Serpent filter; no JS errors.');b.close()
