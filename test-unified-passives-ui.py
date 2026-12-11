from playwright.sync_api import sync_playwright
from browser_test_helpers import launch_browser, read_test_page
import sys
with sync_playwright() as p:
    b = launch_browser(p)
    page = b.new_page(viewport={'width': 1280, 'height': 900})
    page.set_default_timeout(10000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_content(read_test_page(sys.argv[1]), wait_until='domcontentloaded', timeout=30000)
    def choose(selector, q, label):
        wrap = page.locator(selector).locator('..')
        box = wrap.locator('input[type=search]')
        box.click()
        box.fill(q)
        matches = wrap.locator('.select-search-option').filter(has_text=label)
        assert matches.count() == 1, (selector, q, matches.all_text_contents())
        matches.click()
    def setselect(selector, value):
        page.evaluate('([s,v])=>{const e=document.querySelector(s);e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}));}', [selector, value])
    assert not page.locator('#goalMethodWrap').is_visible()
    choose('#goal', 'messmer', 'Messmer flame incantation and Fire Knight skill damage')
    assert page.locator('#goalMethodWrap').is_visible()
    assert page.locator('#goalMethod').input_value() == 'numeric'
    assert '5 mapped / 10 identified' in page.locator('#goalMethodCoverage').inner_text()
    assert page.evaluate('D.armor.filter(a=>identifiedMatch(a,"messmer_flame")).length') == 10
    assert page.evaluate('D.armor.filter(a=>weightedScore(a,"messmer_flame","numeric")>0).length') == 5
    assert page.evaluate('D.armor.filter(a=>weightedScore(a,"messmer_flame","count")>0).length') == 10
    assert page.evaluate('D.armor.filter(a=>numericMatch(a,"elemental_flat_def")).length') == 7
    page.select_option('#goalMethod', 'count')
    assert page.evaluate('goalValue()(byId.get(5220000))') == 1
    assert page.evaluate('weightedScore(byId.get(5220000),"messmer_flame","numeric")') == 0
    choose('#goal', 'balanced', 'Balanced negation')
    page.check('#multiEnabled')
    page.click('#addMultiWeight')
    choose('#multiWeights select[data-field=key]', 'messmer', 'Messmer flame incantation and Fire Knight skill damage')
    assert page.locator('#multiWeights select[data-field=method]').input_value() == 'numeric'
    page.select_option('#multiWeights select[data-field=method]', 'count')
    assert page.evaluate('multi.weights[0].method') == 'count'
    page.click('#addMultiRequirement')
    choose('#multiRequirements select[data-field=key]', 'messmer', 'Messmer flame incantation and Fire Knight skill damage')
    assert page.evaluate('requirementValue(multi.requirements[0]).value(byId.get(5220000))') == 1
    assert page.locator('#multiRequirements select[data-field=kind] option').count() == 2
    page.click('#optimize')
    page.wait_for_function('!window.ArmorBalancedUI?.isActive()', timeout=60000)
    assert page.evaluate('E.meets(items(),multi.requirements.map(requirementValue))')
    assert 'Balanced Frame · Matches target' in page.locator('#loadcaption').inner_text()
    choose('#numericFilter', 'messmer', 'Messmer flame incantation and Fire Knight skill damage')
    assert '10 / 782' in page.locator('#results').inner_text()
    page.evaluate('(()=>{let b=buildData();b.settings.goal="effect:messmer_flame_presence";delete b.settings.goalMethod;b.multi.weights=[{key:"effect:messmer_flame_presence",weight:25}];b.multi.requirements=[{key:"effect:messmer_flame_presence",kind:"count",min:1}];loadBuild(b)})()')
    assert page.locator('#goal').input_value() == 'passive:messmer_flame'
    assert page.locator('#goalMethod').input_value() == 'count'
    assert page.evaluate('multi.weights[0].key+":"+multi.weights[0].method') == 'messmer_flame:count'
    assert page.evaluate('multi.requirements[0].key') == 'metric:messmer_flame'
    before = page.evaluate('selected.slice()')
    page.click('#optimize')
    page.wait_for_function('!window.ArmorBalancedUI?.isActive()', timeout=60000)
    assert 'weighted more than once' in page.locator('#optstatus').inner_text()
    assert page.evaluate('selected.slice()') == before
    choose('#goal', 'balanced', 'Balanced negation')
    page.evaluate('loadBuild(buildData())')
    assert page.locator('#multiWeights select[data-field=method]').input_value() == 'count'
    for width in [390, 320]:
        page.set_viewport_size({'width': width, 'height': 800})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), width
    assert not errors, errors
    print('Unified passive UI: single result in primary/weighted/required/filter, 5 mapped/10 identified, 7 Preceptor, methods, count requirement, filter union, legacy migration, duplicate-weight guard, build round trip, mobile widths; no JS errors.')
    b.close()
