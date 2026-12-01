from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']); page=b.new_page(viewport={'width':1280,'height':900}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(Path(sys.argv[1]).read_text(),wait_until='domcontentloaded',timeout=30000)
 assert not page.locator('#multiPanel').is_visible();assert not page.locator('#multiEnabled').is_checked()
 page.click('#optimize'); default=page.evaluate('selected.slice()');assert any(default)
 page.check('#multiEnabled');page.click('#addMultiWeight');page.click('#addMultiWeight');page.locator('#multiWeights select').nth(1).select_option('hp');page.click('#addMultiRequirement');page.click('#addMultiRequirement');page.locator('#multiRequirements select[data-field=key]').nth(1).select_option('metric:hp');page.locator('#multiRequirements select[data-field=kind]').first.select_option('bonus');page.locator('#multiRequirements input[data-field=min]').first.fill('2');page.click('#optimize');assert page.evaluate('E.meets(items(),multi.requirements.map(requirementValue))');assert '2 / 2' in page.locator('#multiStatus').inner_text();assert page.evaluate('E.frame(otherWeight()+E.totals(items()).weight)==="Balanced"');
 code=page.evaluate('JSON.stringify(buildData())');page.uncheck('#multiEnabled');page.click('#optimize');assert page.evaluate('selected.slice()')==default
 page.evaluate('(s)=>loadBuild(JSON.parse(s))',code);assert page.locator('#multiPanel').is_visible();assert page.locator('#multiWeights select').count()==2;assert page.locator('#multiRequirements input[data-field=min]').first.input_value()=='2';
 page.evaluate('(()=>{const x=buildData();delete x.multi;loadBuild(x)})()');assert not page.locator('#multiEnabled').is_checked();assert not page.locator('#multiPanel').is_visible();
 page.check('#multiEnabled');page.click('#addMultiRequirement');page.locator('#multiRequirements select[data-field=kind]').first.select_option('bonus');page.locator('#multiRequirements input[data-field=min]').first.fill('999');before=page.evaluate('selected.slice()');page.click('#optimize');assert 'No feasible' in page.locator('#optstatus').inner_text();assert page.evaluate('selected.slice()')==before
 for width in [1280,390,320]:
  page.set_viewport_size({'width':width,'height':800});assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'),width
 assert not errors,errors
 print('Advanced mode default off, weighted goals and mandatory thresholds, exact frame, disabled baseline, build-code round trip, old imports, infeasible unchanged, responsive widths, no JS errors passed.');b.close()
