from playwright.sync_api import sync_playwright
from browser_test_helpers import launch_browser, read_test_page
import sys
with sync_playwright() as p:
    b = launch_browser(p)
    page = b.new_page(viewport={'width': 1280, 'height': 900})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_content(read_test_page(sys.argv[1]), wait_until='domcontentloaded', timeout=30000)
    assert not page.locator('#multiPanel').is_visible()
    assert not page.locator('#multiEnabled').is_checked()
    page.click('#optimize')
    page.wait_for_function('!window.ArmorBalancedUI?.isActive()', timeout=60000)
    default = page.evaluate('selected.slice()')
    assert any(default)
    page.check('#multiEnabled')
    page.click('#addMultiWeight')
    page.click('#addMultiWeight')
    page.locator('#multiWeights select').nth(1).select_option('hp', force=True)
    page.click('#addMultiRequirement')
    page.click('#addMultiRequirement')
    page.locator('#multiRequirements select[data-field=key]').nth(1).select_option('metric:hp', force=True)
    page.locator('#multiRequirements select[data-field=kind]').first.select_option('bonus')
    page.locator('#multiRequirements input[data-field=min]').first.fill('2')
    page.click('#optimize')
    page.wait_for_function('!window.ArmorBalancedUI?.isActive()', timeout=60000)
    assert page.evaluate('E.meets(items(),multi.requirements.map(requirementValue))')
    assert '2 / 2' in page.locator('#multiStatus').inner_text()
    assert page.evaluate('E.frame(otherWeight()+E.totals(items()).weight)==="Balanced"');
    code = page.evaluate('JSON.stringify(buildData())')
    page.uncheck('#multiEnabled')
    page.click('#optimize')
    page.wait_for_function('!window.ArmorBalancedUI?.isActive()', timeout=60000)
    assert page.evaluate('selected.slice()') == default
    page.evaluate('(s)=>loadBuild(JSON.parse(s))', code)
    assert page.locator('#multiPanel').is_visible()
    assert page.locator('#multiWeights select').count() == 2
    assert page.locator('#multiRequirements input[data-field=min]').first.input_value() == '2';
    page.evaluate('(()=>{const x=buildData();delete x.multi;loadBuild(x)})()')
    assert not page.locator('#multiEnabled').is_checked()
    assert not page.locator('#multiPanel').is_visible();
    page.check('#multiEnabled')
    page.click('#addMultiRequirement')
    page.locator('#multiRequirements select[data-field=kind]').first.select_option('bonus')
    page.locator('#multiRequirements input[data-field=min]').first.fill('999')
    before = page.evaluate('selected.slice()')
    page.click('#optimize')
    page.wait_for_function('!window.ArmorBalancedUI?.isActive()', timeout=60000)
    assert 'No feasible' in page.locator('#optstatus').inner_text()
    assert page.evaluate('selected.slice()') == before
    for width in [1280, 390, 320]:
        page.set_viewport_size({'width': width, 'height': 800})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), width
    assert not errors, errors
    print('Advanced mode default off, weighted goals and mandatory thresholds, exact frame, disabled baseline, build-code round trip, old imports, infeasible unchanged, responsive widths, no JS errors passed.')
    b.close()
