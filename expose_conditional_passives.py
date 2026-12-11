"""Expose trigger-specific count objectives without altering the shared speed formula.
Run after audit_passives.py. Uses the reviewed current-version numerical records,
which were mapped from the private HKS and resident effects. No raw game text exported.
"""
import json
from pathlib import Path
root = Path(__file__).resolve().parent
p = json.loads((root/'data/passives.json').read_text(encoding='utf-8'))
c = json.loads((root/'data/passive-catalog.json').read_text(encoding='utf-8'))
for key, label, condition, rate, search, expected in [
    ('bloodhound_speed', 'Bloodhound Knight: Action speed after nearby blood loss', 'After nearby blood loss', 1.02, 'bloodhound knight bleed bleeding blood loss attack animation action speed', 5),
    ('marionette_speed', 'Marionette Soldier: Action speed after taking damage', 'After taking damage', 1.08, 'marionette soldier avionette damage hit attack animation action speed', 3)]:
    ids = [i for i, rows in p['entries'].items() if any(r['metric'] == 'conditional_speed' and r.get('condition') == condition and abs(r['rate']-rate)<1e-8 for r in rows)]
    assert len(ids) == expected, (key, ids)
    c['metrics'][key]={'label': label, 'pieces': len(ids), 'source': '2.3.10.1 script + resident effect + description; count objective only', 'verification': 'source', 'search': search, 'scope':f'Counts armor pieces with this trigger. The script uses a {rate:.2f} individual multiplier before shared diminishing returns; actual activation and other speed buffs affect the result. See the conditional action speed preview for the combined contribution.'}
    for i in ids:
        e = c['entries'].setdefault(i, [])
        if key not in e:
            e.append(key)
for file, data, var in [('passive-catalog', c, 'ARMOR_PASSIVE_CATALOG')]:
    (root/f'data/{file}.json').write_text(json.dumps(data, indent=2)+'\n', encoding='utf-8')
    (root/f'{file}.js').write_text('window.'+var+'='+json.dumps(data, separators=(',', ':'))+';\n', encoding='utf-8')
print('categories', len(c['metrics']), 'presence records', len(c['entries']), 'identified records', len(set(c['entries'])|set(p['entries'])))
