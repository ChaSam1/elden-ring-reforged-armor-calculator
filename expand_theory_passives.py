"""Add reviewed 2.3.10.1 mappings from the current presence catalog and decoded regulation rows.
Does not assume that shared resident effect IDs stack. Re-review on each mod update.
"""
import json
from pathlib import Path
root = Path(__file__).resolve().parent
p = json.loads((root/'data/passives.json').read_text(encoding='utf-8'))
cat = json.loads((root/'data/passive-catalog.json').read_text(encoding='utf-8'))
armor = json.loads((root/'data/armor.json').read_text(encoding='utf-8'))
effects = {a['id']: a.get('decodedFields') or {} for a in json.loads((root/'data/armor_effect_index.json').read_text(encoding='utf-8'))}
key = 'elemental_flat_def'
fields = ['magicDiffenceRate', 'fireDiffenceRate', 'thunderDiffenceRate']
rows = []
for a in armor:
    if 'elemental_def' not in cat['entries'].get(str(a['id']), []):
        continue
    matches = []
    for i in set(a['residentSpEffectIds']):
        f = effects.get(i, {})
        if not all(k in f for k in fields):
            continue
        rates = [f[k] for k in fields]
        if min(rates)>1.000001 and max(rates)-min(rates)<1e-6:
            matches.append((i, round(rates[0], 6)))
    if len(matches) == 1:
        rows.append((a, *matches[0]))
assert len(rows) == 7, 'Recheck elemental defense description/parameter mappings'
assert all(abs(rate-1.1)<1e-6 for a, i, rate in rows), 'Recheck rate before changing scope or fixtures'
assert all(len({a['slot'] for a, i, _ in rows if i == id}) == 1 for id in {i for a, i, _ in rows}), 'Shared IDs across slots need review'
p['metrics'][key] = {'label': 'Magic, fire and lightning flat defense rate', 'direction': 1, 'objective': True, 'verification': 'experimental', 'stacking': 'multiplicative', 'scope': 'Extracted Preceptor/Mask of Confidence magic, fire and lightning defense-rate fields (not damage negation; no Holy field decoded). Armor-only estimated product; final defense, activation and stacking unverified.'}
for a, i, rate in rows:
    entries = p['entries'].setdefault(str(a['id']), [])
    entries[:] = [x for x in entries if x['metric'] != key]
    entries.append({'metric': key, 'rate': rate, 'id': i, 'source': 'regulation + description', 'field': 'magicDiffenceRate/fireDiffenceRate/thunderDiffenceRate', 'verification': 'experimental'})
p['coverage']['pieces'] = len(p['entries'])
p['coverage']['objectives'] = sum(m.get('objective') is not False for m in p['metrics'].values())
p['coverage']['counts'] = {k: sum(any(r['metric'] == k for r in recs) for recs in p['entries'].values()) for k in p['metrics']}
(root/'data/passives.json').write_text(json.dumps(p, indent=2)+'\n', encoding='utf-8')
(root/'passives-data.js').write_text('window.ARMOR_PASSIVES='+json.dumps(p, separators=(',', ':'))+';\n', encoding='utf-8')
print('Reviewed defense mapping:', len(rows), 'pieces; coverage:', p['coverage']['pieces'], 'objectives:', p['coverage']['objectives'])
