from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']); page=b.new_page(viewport={'width':1280,'height':900}); page.set_default_timeout(5000); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(Path(sys.argv[1]).read_text(),wait_until='domcontentloaded',timeout=30000)
 def choose(select,query,label):
  root=page.locator(select).locator('..');root.locator('.select-search-trigger').click(); root.locator('input[type=search]').fill(query); root.locator('.select-search-option').filter(has_text=label).first.click()
 choose('#goal','gelmir','HP recovery on enemy defeat');assert page.locator('#goal').input_value()=='effect:kill_hp';assert 'Maximizes matching armor pieces only' in page.locator('#passiveGoalHelp').inner_text()
 page.click('#optimize');assert page.evaluate('items().filter(a=>presenceMatch(a,"kill_hp")).length')==4
 choose('#goal','balanced','Balanced negation');page.check('#multiEnabled');page.click('#addMultiRequirement');choose('#multiRequirements select[data-field=key]','bleed','Reduced damage from blood loss');assert page.locator('#multiRequirements select[data-field=key]').input_value()=='effect:bleed_taken';assert page.locator('#multiRequirements select[data-field=kind] option').count()==1
 page.click('#addMultiWeight');choose('#multiWeights select[data-field=key]','item discovery','Item discovery');page.click('#optimize');assert page.evaluate('E.meets(items(),multi.requirements.map(requirementValue))');assert page.evaluate('E.frame(otherWeight()+E.totals(items()).weight)==="Balanced"')
 code=page.evaluate('JSON.stringify(buildData())');page.evaluate('(s)=>loadBuild(JSON.parse(s))',code);assert page.locator('#multiWeights select[data-field=key]').input_value()=='effect:discovery'
 choose('#numericFilter','operatic','Elemental stone');assert page.locator('#numericFilter').input_value()=='operatic';assert 'Operatic Headdress' in page.locator('#rows').inner_text();assert '4.00%' in page.locator('#rows').inner_text()
 root=page.locator('#goal').locator('..');root.locator('.select-search-trigger').click();root.locator('input[type=search]').fill('nonsensezz');assert 'No matching options' in root.locator('.select-search-results').inner_text();root.locator('input[type=search]').press('Escape');assert not root.locator('.select-search-panel').is_visible();assert page.locator('#goal').input_value()=='balanced'
 for width in [390,320]:
  page.set_viewport_size({'width':width,'height':800});assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),width;root.locator('.select-search-trigger').click();assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),width;root.locator('input[type=search]').press('Escape')
 assert not errors,errors
 print('Search by armor names, synonyms, numeric and count goals, count-only mandatory/weighted settings, build import, library filter, no-match, Escape and responsive layouts passed.');b.close()
