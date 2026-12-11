from playwright.sync_api import sync_playwright
from browser_test_helpers import launch_browser, read_test_page
import sys
with sync_playwright() as p:
    b = launch_browser(p)
    page = b.new_page(viewport={'width': 1280, 'height': 900})
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    html = read_test_page(sys.argv[1])
    page.set_content(html, wait_until='domcontentloaded', timeout=30000)
    def choose(selector, query, label):
        root = page.locator(selector).locator('..')
        box = root.locator('input[type=search]')
        box.click()
        box.fill(query)
        root.locator('.select-search-option').filter(has_text=label).first.click()
        return root
    for q in ['land of reeds', 'guarding stability when deflecting', 'boosting guarding stability when deflecting', 'deflect', 'white reed']:
        choose('#goal', q, 'Guard stability on deflect')
        assert page.locator('#goal').input_value() == 'effect:deflect', q
    choose('#goal', 'balanced', 'Balanced negation')
    page.check('#multiEnabled')
    page.click('#addMultiRequirement')
    choose('#multiRequirements select[data-field=key]', 'land of reeds', 'Guard stability on deflect')
    assert page.locator('#multiRequirements select[data-field=key]').input_value() == 'effect:deflect'
    assert page.locator('#multiRequirements select[data-field=kind] option').count() == 1
    page.click('#optimize')
    page.wait_for_function('!window.ArmorBalancedUI?.isActive()', timeout=60000)
    assert page.evaluate('E.meets(items(),multi.requirements.map(requirementValue))')
    assert page.evaluate('E.frame(otherWeight()+E.totals(items()).weight)==="Balanced"')
    page.click('#addMultiWeight')
    choose('#multiWeights select[data-field=key]', 'deflecting', 'Guard stability on deflect')
    assert page.locator('#multiWeights select[data-field=key]').input_value() == 'effect:deflect'
    code = page.evaluate('JSON.stringify(buildData())')
    page.evaluate('(s)=>loadBuild(JSON.parse(s))', code)
    assert page.locator('#multiWeights select[data-field=key]').input_value() == 'effect:deflect'
    assert 'Guard stability' in page.locator('#multiWeights .select-search-input').input_value()
    choose('#numericFilter', 'land of reeds', 'Guard stability on deflect')
    assert page.locator('#numericFilter').input_value() == 'effect:deflect'
    assert 'Land of Reeds' in page.locator('#rows').inner_text()
    assert '8 / 782' in page.locator('#results').inner_text()
    choose('#goal', 'bleed', 'Reduced damage from blood loss')
    assert page.locator('#goal').input_value() == 'effect:bleed_taken'
    root = page.locator('#goal').locator('..')
    box = root.locator('input[type=search]')
    box.click()
    box.fill('nonsensezz')
    assert 'No matching options' in root.locator('.select-search-results').inner_text()
    box.press('Escape')
    assert not root.locator('.select-search-panel').is_visible()
    assert page.locator('#goal').input_value() == 'effect:bleed_taken'
    box.click()
    box.fill('land of reeds')
    box.press('ArrowDown')
    box.press('Enter')
    assert page.locator('#goal').input_value() == 'effect:deflect'
    for width in [390, 320]:
        page.set_viewport_size({'width': width, 'height': 800})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), width
        box.click()
        box.fill('deflect')
        assert root.locator('.select-search-option').filter(has_text='Guard stability on deflect').is_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), width
        box.press('Escape')
    assert not errors, errors
    print('Direct typing: Land of Reeds, White Reed, full deflect wording, primary/required/weighted/filter controls, feasible build, imported settings, keyboard selection, no-match, and mobile layouts passed (embedded icons omitted).')
    b.close()
