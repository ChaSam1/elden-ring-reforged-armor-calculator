from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
html=Path(sys.argv[1]) if len(sys.argv)>1 else Path(__file__).parent.parent/'reforged_armor_calculator_v0.4.0.html'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']);page=b.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html.read_text(),wait_until='domcontentloaded')
 assert page.locator('#frameTarget option').all_text_contents()==['Nimble','Balanced','Solid','Massive']
 for key,name,other,budget in [('33.3','Nimble','15','0.0–18.2'),('66.6','Balanced','15','18.3–51.5'),('100','Solid','35','31.6–64.9'),('massive','Massive','65','35.0 or more')]:
  page.fill('#otherWeight',other);page.select_option('#frameTarget',key);assert page.locator('#budget').inner_text()==budget
  page.select_option('#goal','lightest');page.click('#optimize');assert name+' Frame · Matches target' in page.locator('#loadcaption').inner_text();assert 'found' in page.locator('#optstatus').inner_text()
 page.click('#reset');page.fill('#otherWeight','70');page.select_option('#frameTarget','66.6');page.click('#optimize');assert 'Other equipment alone exceeds' in page.locator('#optstatus').inner_text();assert 'Above target' in page.locator('#loadcaption').inner_text()
 page.fill('#otherWeight','0');page.fill('#maxLoad','1000');page.select_option('#frameTarget','massive');page.click('#optimize');assert 'No feasible Massive' in page.locator('#optstatus').inner_text();assert 'Below target' in page.locator('#loadcaption').inner_text()
 page.fill('#maxLoad','100');page.fill('#otherWeight','25');page.select_option('#frameTarget','66.6');page.select_option('#optMode','suggest');page.click('#optimize');assert page.locator('[data-suggestion]').count()>0;page.locator('[data-suggestion]').first.click();assert 'Balanced Frame · Matches target' in page.locator('#loadcaption').inner_text()
 # Load previous custom cap and named preset build codes through the actual importer.
 for key,target,expected in [('custom','50','66.6'),('100','66.5','100')]:
  code=page.evaluate('([key,target])=>btoa(JSON.stringify({v:1,selected:[null,null,null,null],locked:[false,false,false,false],settings:{frameTarget:key,target}}))',[key,target]);page.fill('#buildCode',code);page.click('#importBuild');assert page.locator('#frameTarget').input_value()==expected;assert 'Build loaded' in page.locator('#optstatus').inner_text()
 assert not errors,errors;print('Exact frame UI passed: four choices, ranges, lightest goal, impossible cases, suggestion application, legacy imports.');b.close()
