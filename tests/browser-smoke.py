from playwright.sync_api import sync_playwright
from pathlib import Path
from math import log
import os

root=Path(__file__).resolve().parents[1]
html=(root/'index.html').read_text().replace('<link href="style.css" rel="stylesheet"/>','<style>'+ (root/'style.css').read_text()+'</style>')
for name in ['engine.js','format.js','adaptive-engine.js','adaptive-ui.js','app.js']:
    html=html.replace(f'<script src="{name}"></script>', '<script>'+ (root/name).read_text()+'</script>')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox','--allow-file-access-from-files'])
    page=browser.new_page(viewport={'width':1000,'height':850})
    errors=[]
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('dialog',lambda dialog:dialog.accept())
    def start(mode='adaptive',base='0.300',game='valorant'):
        page.goto('about:blank')
        page.set_content(html)
        page.select_option('#game',game)
        page.fill('#base',base)
        page.select_option('#mode',mode)
        page.click('#setupForm button')
    def click_choice(choice):
        page.click(f'[data-preference="{choice}"]')
    def pair():
        return tuple(page.locator('#adaptive'+k).inner_text() for k in ['A','B'])
    def preference(target):
        a,b=map(lambda v: float(v.rstrip('%')),pair())
        return 'strong-a' if abs(log(a/target))<abs(log(b/target)) else 'strong-b'
    # Verify the initial description and both mode-change descriptions.
    page.set_content(html)
    classic_description = 'The original version of the modified PSA method created by ChaSam, using a 180° baseline instead of the traditional 360° baseline.'
    adaptive_description = 'An experimental evolution of ChaSam’s modified PSA method, designed to improve consistency and reduce extreme results.'
    assert page.locator('#modeInfo').inner_text() == classic_description
    page.select_option('#mode', 'adaptive')
    assert page.locator('#modeInfo').inner_text() == adaptive_description
    page.select_option('#mode', 'classic')
    assert page.locator('#modeInfo').inner_text() == classic_description
    start('classic','0.28')
    assert page.locator('#test').is_visible()
    for i in range(7):page.click('#high')
    assert page.locator('#result').is_visible()
    page.click('#resultUndo'); assert page.locator('#test').is_visible()
    page.click('#restart');assert page.locator('#setup').is_visible()
    # Adaptive starts in a separate panel and confirms with reversed order.
    start()
    assert page.locator('#adaptiveComparison').is_visible()
    initial=pair(); click_choice('strong-a'); assert pair()==initial[::-1]
    assert page.locator('#game').is_disabled()
    click_choice('strong-b'); assert page.locator('#game').is_enabled()
    assert page.locator('#adaptiveHistory tr').count()==2
    page.click('#adaptiveUndo');assert pair()==initial[::-1]
    page.click('#adaptiveUndo');assert pair()==initial
    # Conflicting feedback leaves the first interval intact; three unsure attempts finish.
    click_choice('strong-a');click_choice('strong-a')
    assert 'Conflicting feedback' in page.locator('#adaptiveHistory').text_content()
    click_choice('unsure');click_choice('unsure');assert page.locator('#adaptiveResult').is_visible()
    assert 'uncertain' in page.locator('#adaptiveReason').inner_text()
    page.click('#adaptiveKeep');assert not page.locator('#adaptiveValidate').is_visible()
    page.click('#adaptiveRestart');assert page.locator('#setup').is_visible()
    # Full search and validation, with boundary expansion approval and rejection.
    for target,approve in [(0.33,False),(0.85,True),(0.85,False),(0.08,True)]:
        start()
        for i in range(10):
            if not page.locator('#adaptiveComparison').is_visible():break
            click_choice(preference(target))
        assert page.locator('#adaptiveResult').is_visible()
        page.click('#adaptiveValidate')
        expanded=False
        for i in range(6):
            if page.locator('#adaptiveExpansion').is_visible():
                expanded=True
                page.click('#adaptiveApprove' if approve else '#adaptiveDecline')
            elif page.locator('#adaptiveComparison').is_visible():click_choice(preference(target))
            else:break
        assert page.locator('#adaptiveResult').is_visible()
        if target in (0.85,0.08):assert expanded, target
        assert not page.locator('#adaptiveValidate').is_visible()
        reason=page.locator('#adaptiveReason').inner_text()
        assert reason.count('Comparison budget reached.') <= 1, reason
        counts=page.locator('#adaptiveCount').inner_text()
        assert int(counts.split(' search')[0])<=10 and int(counts.split(' · ')[1].split()[0])<=4
    # Precision collision and recovery via Custom, plus percentage formatting.
    start(base='1',game='siege')
    assert page.locator('#adaptivePrecision').is_visible()
    assert page.locator('[data-preference="strong-a"]').is_disabled()
    page.select_option('#game','custom');assert page.locator('[data-preference="strong-a"]').is_enabled()
    page.click('#adaptiveStop');assert page.locator('#adaptiveResult').is_visible()
    start(base='0.01',game='siege');page.click('#adaptiveStop')
    assert page.locator('#adaptiveCopy').is_disabled()
    assert 'precision' in page.locator('#adaptiveReason').inner_text()
    start(base='3.05',game='overwatch');assert all(v.endswith('%') for v in pair())
    click_choice('equal');click_choice('equal');assert page.locator('#adaptiveResult').is_visible()
    # Mobile layout.
    page.set_viewport_size({'width':375,'height':812});start()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors,errors
    browser.close()
print('Browser integration checks passed (inlined page, Chromium): Classic, confirmation, conflict, undo, validation, expansion, precision, formatting, mobile.')
