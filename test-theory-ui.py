from playwright.sync_api import sync_playwright
from browser_test_helpers import launch_browser, read_test_page
from pathlib import Path
import sys
import json
with sync_playwright() as p:
    b = launch_browser(p)
    page = b.new_page(viewport={'width': 1280, 'height': 900}, accept_downloads=True)
    page.set_default_timeout(30000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    html = read_test_page(sys.argv[1])
    page.set_content(html, wait_until='domcontentloaded', timeout=30000)
    assert not page.locator('#theoryEnabled').is_checked()
    assert not page.locator('#theoryPanel').is_visible()
    page.click('#optimize')
    page.wait_for_function('!window.ArmorBalancedUI?.isActive()', timeout=60000)
    default = page.evaluate('selected.slice()')
    def pick(selector, value):
        page.evaluate('([s,v])=>{const e=document.querySelector(s);e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}));}', [selector, value])
    page.fill('#maxLoad', '101')
    page.fill('#otherWeight', '18')
    pick('#frameTarget', '100')
    pick('#goal', 'physical')
    page.check('#multiEnabled')
    page.evaluate('multi.weights=[{key:"effect:deflect",weight:100},{key:"heavy",weight:100}];renderMultiRows();multiChanged()')
    page.check('#theoryEnabled')
    page.evaluate('ArmorTheory.load({...ArmorTheory.get(),thresholds:{strike:20,"max:weight":80},mode:"explore"})')
    before = page.evaluate('selected.slice()')
    page.click('#theoryRun')
    page.wait_for_function('document.querySelectorAll("[data-theory-apply]").length>=2', timeout=50000)
    assert page.evaluate('selected.slice()') == before
    assert 'sampled efficient' in page.locator('#theoryStatus').inner_text()
    page.locator('[data-theory-apply]').first.click()
    assert page.evaluate('E.totals(items()).negation.strike>=20&&E.totals(items()).weight<=80&&E.frame((otherWeight()+E.totals(items()).weight)/101*100)==="Solid"')
    page.locator('.theory-library > details > summary').click()
    page.fill('#libraryName', 'Deflect build')
    page.click('#librarySave')
    assert 'Deflect build' in page.locator('#libraryRows').inner_text()
    page.locator('[data-book=duplicate]').first.click()
    assert page.locator('[data-book=load]').count() == 2
    page.locator('[data-compare]').nth(0).check()
    page.locator('[data-compare]').nth(1).check()
    page.click('#libraryCompareButton')
    assert 'Strike' in page.locator('#libraryCompare').inner_text()
    assert 'Deflect build copy' in page.locator('#libraryCompare').inner_text()
    with page.expect_download() as dl:
        page.click('#libraryExport')
    data = json.loads(Path(dl.value.path()).read_text(encoding='utf-8'))
    assert data['schema'] == 'err.armor-library' and len(data['builds']) == 2
    with page.expect_download() as dl:
        page.click('#buildMakerExport')
    data = json.loads(Path(dl.value.path()).read_text(encoding='utf-8'))
    assert data['schema'] == 'err.armor-build' and data['frame'] == 'Solid' and len(data['equipment']) == 4
    page.evaluate('ArmorTheory.load({...ArmorTheory.get(),thresholds:{strike:99.99}})')
    before = page.evaluate('selected.slice()')
    page.click('#optimize')
    page.wait_for_function('!window.ArmorBalancedUI?.isActive()', timeout=60000)
    assert 'No feasible' in page.locator('#optstatus').inner_text()
    assert page.evaluate('selected.slice()') == before
    page.evaluate('ArmorTheory.load({...ArmorTheory.get(),thresholds:{},ownedOnly:true,ownedIds:[50000,50100,50200,50300]})')
    assert page.evaluate('candidates("head").every(a=>a.id===50000)')
    page.evaluate('ArmorTheory.load({...ArmorTheory.get(),ownedOnly:false,excludeIds:[50000],includeSets:["iron"]})')
    assert page.evaluate('candidates("head").every(a=>[40000,41000].includes(a.id))')
    page.evaluate('ArmorTheory.load({...ArmorTheory.get(),includeSets:[],excludeIds:[],ownedOnly:false,thresholds:{},mode:"precise"})')
    page.click('#theoryRun')
    page.click('#theoryCancel')
    assert 'cancelled' in page.locator('#theoryStatus').inner_text()
    page.evaluate('(()=>{const x=buildData();delete x.theory;loadBuild(x)})()')
    assert not page.locator('#theoryEnabled').is_checked()
    page.uncheck('#multiEnabled')
    page.fill('#maxLoad', '100')
    page.fill('#otherWeight', '15')
    pick('#frameTarget', '66.6')
    pick('#goal', 'balanced')
    page.click('#optimize')
    page.wait_for_function('!window.ArmorBalancedUI?.isActive()', timeout=60000)
    assert page.evaluate('selected.slice()') == default
    for width in [390, 320]:
        page.set_viewport_size({'width': width, 'height': 800})
        page.check('#theoryEnabled')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), width
        page.uncheck('#theoryEnabled')
    assert not errors, errors
    print('Theory UI: optional baseline, actual Blob worker, alternative constraints, explicit apply, cancellation, named library and comparison, JSON export, collection filters, old builds, mobile widths.')
    b.close()
