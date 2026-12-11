from playwright.sync_api import sync_playwright
from browser_test_helpers import launch_browser, read_test_page
import sys
with sync_playwright() as p:
    b = launch_browser(p)
    page = b.new_page(viewport={'width': 1280, 'height': 900})
    page.set_default_timeout(15000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_content(read_test_page(sys.argv[1]), wait_until='domcontentloaded', timeout=30000)
    def choose(sel, q, label):
        wrap = page.locator(sel).locator('..')
        box = wrap.locator('input[type=search]')
        box.click()
        box.fill(q)
        matches = wrap.locator('.select-search-option').filter(has_text=label)
        assert matches.count() == 1, (q, matches.all_text_contents())
        matches.click()
    for query in ['Bloodhound Knight', 'action speed', 'bleed', 'blood loss', 'nearby blood loss']:
        choose('#goal', query, 'Bloodhound Knight: Action speed')
        assert page.locator('#goal').input_value() == 'effect:bloodhound_speed'
    page.click('#optimize')
    page.wait_for_function('!window.ArmorBalancedUI?.isActive()', timeout=60000)
    assert page.evaluate('items().filter(a=>presenceMatch(a,"bloodhound_speed")).length') == 4
    assert '+5.61%' in page.locator('#passives').inner_text()
    assert 'Balanced Frame · Matches target' in page.locator('#loadcaption').inner_text()
    choose('#numericFilter', 'Bloodhound Knight', 'Bloodhound Knight: Action speed')
    assert '5 / 782' in page.locator('#results').inner_text()
    choose('#goal', 'physical', 'Physical negation')
    page.check('#multiEnabled')
    page.click('#addMultiWeight')
    choose('#multiWeights select[data-field=key]', 'Bloodhound', 'Bloodhound Knight: Action speed')
    assert page.evaluate('multi.weights[0].method') == 'count'
    page.click('#addMultiRequirement')
    choose('#multiRequirements select[data-field=key]', 'Bloodhound', 'Bloodhound Knight: Action speed')
    assert page.locator('#multiRequirements select[data-field=kind] option').count() == 1
    page.locator('#multiRequirements input[data-field=min]').fill('2')
    page.click('#optimize')
    page.wait_for_function('!window.ArmorBalancedUI?.isActive()', timeout=60000)
    assert page.evaluate('items().filter(a=>presenceMatch(a,"bloodhound_speed")).length') >= 2
    assert 'Balanced Frame · Matches target' in page.locator('#loadcaption').inner_text()
    page.evaluate('loadBuild(buildData())')
    assert page.evaluate('multi.weights[0].key') == 'effect:bloodhound_speed'
    assert page.evaluate('multi.requirements[0].min') == 2
    choose('#goal', 'Marionette Soldier', 'Marionette Soldier: Action speed')
    assert page.locator('#goal').input_value() == 'effect:marionette_speed'
    choose('#numericFilter', 'Marionette', 'Marionette Soldier: Action speed')
    assert '3 / 782' in page.locator('#results').inner_text()
    assert not errors, errors
    print('Conditional passive UI: all four selectors, five search phrases, full Bloodhound set and +5.61% preview, weighted/count-required builds, frame enforcement, saved-code round trip, Marionette filter; no JavaScript errors.')
    b.close()
