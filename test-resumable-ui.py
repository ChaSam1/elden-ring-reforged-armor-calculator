from playwright.sync_api import sync_playwright
from browser_test_helpers import launch_browser, read_test_page
import sys
with sync_playwright() as p:
    b = launch_browser(p)
    page = b.new_page(viewport={'width': 1280, 'height': 900})
    page.set_default_timeout(30000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_content(read_test_page(sys.argv[1]), wait_until='domcontentloaded', timeout=30000)
    page.check('#multiEnabled')
    page.select_option('#goal', 'physical', force=True)
    page.evaluate('multi.weights=[{key:"effect:dodge_attack",weight:50},{key:"effect:weapon_poise",weight:50},{key:"effect:weapon_fire",weight:50},{key:"skill_fp",weight:50}];renderMultiRows();multiChanged()')
    page.fill('#otherWeight', '11')
    page.select_option('#frameTarget', '33.3')
    before = page.evaluate('selected.slice()')
    page.evaluate('''()=>{const el=document.querySelector('#balancedSearchBudget');el.add(new Option('Test: one node','1'));el.value='1';}''')
    page.click('#optimize')
    page.wait_for_function('!document.querySelector("#balancedSearchResume").disabled')
    assert '1 search nodes' in page.locator('#balancedSearchStatus').inner_text()
    assert page.evaluate('selected.slice()') == before
    assert not page.locator('#balancedSearchUse').is_disabled()
    page.click('#balancedSearchResume')
    page.wait_for_function('!document.querySelector("#balancedSearchResume").disabled && document.querySelector("#balancedSearchStatus").textContent.includes("2 search nodes")')
    assert page.evaluate('selected.slice()') == before
    page.click('#balancedSearchUse')
    assert 'optimality not proven' in page.locator('#optstatus').inner_text()
    assert page.evaluate('E.frame(otherWeight()+E.totals(items()).weight)==="Nimble"')
    assert not page.evaluate('ArmorBalancedUI.isActive()')
    assert page.locator('#objectivePerformance .objective-row').count() == 5
    before = page.evaluate('selected.slice()')
    page.click('#optimize')
    page.wait_for_function('!document.querySelector("#balancedSearchResume").disabled')
    page.click('#balancedSearchCancel')
    assert page.evaluate('selected.slice()') == before
    assert 'cancelled' in page.locator('#optstatus').inner_text()
    page.click('#optimize')
    page.wait_for_function('!document.querySelector("#balancedSearchResume").disabled')
    page.fill('#otherWeight', '12')
    page.wait_for_function('!ArmorBalancedUI.isActive()')
    assert page.evaluate('selected.slice()') == before
    assert 'discarded' in page.locator('#balancedSearchStatus').inner_text()
    page.evaluate('document.querySelector("#balancedSearchBudget").value="5000000"')
    page.click('#optimize')
    page.wait_for_function('!ArmorBalancedUI.isActive()')
    assert 'optimal for selected model' in page.locator('#optstatus').inner_text()
    assert 'Optimal result proven' in page.locator('#balancedSearchStatus').inner_text()
    # Precise theorycrafting shares the same resumable engine and never applies automatically.
    page.check('#theoryEnabled')
    page.select_option('#theoryMode', 'precise')
    before = page.evaluate('selected.slice()')
    page.evaluate('''()=>{const e=document.querySelector('#theoryBalancedSearchBudget');e.add(new Option('Test','1'));e.value='1';}''')
    page.click('#theoryRun')
    page.wait_for_function('!document.querySelector("#theoryBalancedSearchResume").disabled')
    page.click('#theoryBalancedSearchUse')
    assert 'optimality not proven' in page.locator('#theoryStatus').inner_text()
    assert page.evaluate('selected.slice()') == before
    assert page.locator('[data-theory-apply]').count() == 1
    for w in [390, 320]:
        page.set_viewport_size({'width': w, 'height': 800})
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), w
    assert not errors, errors
    print('Actual Blob worker: pause, resume without restart, partial acceptance, cancellation, stale-result rejection, exact completion, theorycrafting explicit application, mobile widths passed.')
    b.close()
