from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,re
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']); page=b.new_page(viewport={'width':1280,'height':900}); page.set_default_timeout(10000); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 html=re.sub(r'window\.EMBEDDED_ICONS=\{.*?\};','window.EMBEDDED_ICONS={};',Path(sys.argv[1]).read_text(),count=1)
 page.set_content(html,wait_until='domcontentloaded',timeout=30000)
 assert not page.locator('#multiEnabled').is_checked();page.click('#optimize');default=page.evaluate('selected.slice()')
 def pick(selector,value):
  page.evaluate('([s,v])=>{const e=document.querySelector(s);e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}));}',[selector,value])
 page.fill('#maxLoad','101');page.fill('#otherWeight','18');pick('#frameTarget','100');pick('#goal','physical');page.check('#multiEnabled');assert page.locator('#multiStrategy').input_value()=='balanced'
 page.evaluate('multi.weights=[{key:"effect:deflect",weight:100},{key:Object.keys(PD.metrics).find(k=>PD.metrics[k].label==="Heavy attack damage"),weight:100}];renderMultiRows();multiChanged()');page.click('#optimize');assert 'Best feasible' in page.locator('#optstatus').inner_text();assert page.evaluate('items().some(a=>presenceMatch(a,"deflect"))');assert page.evaluate('E.frame(100*(otherWeight()+E.totals(items()).weight)/101)==="Solid"');assert 'Objective performance' in page.locator('#objectivePerformance').inner_text();assert page.locator('#objectivePerformance .objective-row').count()==3;assert 'Passive effects' in page.locator('#comparison').inner_text();assert 'Guard stability on deflect' in page.locator('#comparison').inner_text()
 page.select_option('#multiStrategy','required');page.click('#optimize');assert page.evaluate('E.meets(items(),advancedOptions(goalValue()).requirements)');assert '2 / 2' in page.locator('#multiStatus').inner_text()
 code=page.evaluate('JSON.stringify(buildData())');page.select_option('#multiStrategy','combined');page.click('#optimize');assert 'Best feasible' in page.locator('#optstatus').inner_text();page.evaluate('(s)=>loadBuild(JSON.parse(s))',code);assert page.locator('#multiStrategy').input_value()=='required'
 page.evaluate('(()=>{const x=buildData();delete x.multi.strategy;loadBuild(x)})()');assert page.locator('#multiStrategy').input_value()=='combined'
 page.select_option('#multiStrategy','required');page.evaluate('multi.requirements=[{key:"effect:deflect",kind:"count",min:4}];renderMultiRows();multiChanged()');before=page.evaluate('selected.slice()');page.click('#optimize');assert 'No feasible' in page.locator('#optstatus').inner_text();assert page.evaluate('selected.slice()')==before
 page.uncheck('#multiEnabled');assert not page.locator('#multiPanel').is_visible();page.fill('#maxLoad','100');page.fill('#otherWeight','15');pick('#frameTarget','66.6');pick('#goal','balanced');page.click('#optimize');assert page.evaluate('selected.slice()')==default
 for width in [390,320]:
  page.set_viewport_size({'width':width,'height':800});page.check('#multiEnabled');assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),width;page.uncheck('#multiEnabled')
 assert not errors,errors;print('Balanced screenshot reproduction, required/combined strategies, performance, passive comparison, persisted strategy and old imports, infeasible unchanged, disabled baseline and mobile widths passed (embedded icons omitted).');b.close()
