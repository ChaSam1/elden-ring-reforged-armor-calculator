from playwright.sync_api import sync_playwright
from browser_test_helpers import launch_browser, read_test_page
import sys
with sync_playwright() as p:
    b = launch_browser(p)
    page = b.new_page(viewport={'width': 1280, 'height': 900})
    page.set_default_timeout(10000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_content(read_test_page(sys.argv[1]), wait_until='domcontentloaded')
    assert page.evaluate('Object.keys(PD.metrics).every(k=>passiveSources(k).names.length && passiveName(k).includes(": "))')
    assert page.evaluate('Object.keys(PC.metrics).every(k=>passiveSources("effect:"+k).names.length && passiveName("effect:"+k).includes(": "))')
    for k, prefix in [('heavy', 'Messmer Soldier Set'), ('stamina', 'Kaiden Set'), ('hp', 'Champion Set'), ('effect:attack_stamina', 'Night Set'), ('effect:ally_hp_regen', 'Deathbed Dress'), ('unarmed_damage', "Blackguard's Iron Mask"), ('effect:deflect', 'Land of Reeds Set / White Reed Set')]:
        assert page.evaluate('([k,p])=>passiveName(k).startsWith(p+": ")', [k, prefix]), (k, page.evaluate('(k)=>passiveName(k)', k))
    assert page.evaluate('passiveName("messmer_flame").includes("Fire Knight Set") && passiveName("messmer_flame").includes("Messmer\'s Set")')
    def choose(sel, q, label):
        wrap = page.locator(sel).locator('..')
        box = wrap.locator('input[type=search]')
        box.click()
        box.fill(q)
        matches = wrap.locator('.select-search-option').filter(has_text=label)
        assert matches.count() == 1, (q, matches.all_text_contents())
        matches.click()
    choose('#goal', 'night set', 'Night Set: Reduced stamina cost of attacks')
    assert page.locator('#goal').input_value() == 'effect:attack_stamina'
    choose('#goal', 'physical', 'Physical negation')
    page.check('#multiEnabled')
    page.click('#addMultiWeight')
    choose('#multiWeights select[data-field=key]', 'messmer soldier', 'Messmer Soldier Set: Heavy attack damage')
    assert page.evaluate('multi.weights[0].key') == 'heavy'
    page.click('#addMultiRequirement')
    choose('#multiRequirements select[data-field=key]', 'white reed', 'Land of Reeds Set / White Reed Set: Guard stability on deflect')
    assert page.evaluate('multi.requirements[0].key') == 'effect:deflect'
    choose('#numericFilter', 'fire knight set', 'Messmer flame incantation and Fire Knight skill damage')
    assert '10 / 782' in page.locator('#results').inner_text()
    page.evaluate('loadBuild(buildData())')
    assert page.evaluate('multi.weights[0].key==="heavy" && multi.requirements[0].key==="effect:deflect"')
    for width in (390, 320):
        page.set_viewport_size({'width': width, 'height': 800})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    assert not errors, errors
    print('Source labels: all 70 numerical metrics and 106 presence categories, single/shared sources, four selectors, stable IDs, mobile widths; no JS errors.')
    b.close()
