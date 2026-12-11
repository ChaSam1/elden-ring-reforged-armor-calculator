"""Reconcile missing passives against private 2.3.10.1 armor descriptions and decoded rows.
Usage: python audit_passives.py /path/to/reforged_armor_refined.zip
Accepts either root or data/ JSON paths. Does not export original descriptions.
Review rules, IDs and rates before reuse on another mod version.
"""
import json
import re
import sys
from pathlib import Path
from zipfile import ZipFile
root = Path(__file__).resolve().parent
with ZipFile(sys.argv[1]) as z:
    def read(name):
        return json.loads(z.read(name if name in z.namelist() else 'data/'+name))
    A = read('armor.json')
    F = {x['id']: x.get('decodedFields') or {} for x in read('armor_effect_index.json')}
C = json.loads((root/'data/passive-catalog.json').read_text(encoding='utf-8'))
P = json.loads((root/'data/passives.json').read_text(encoding='utf-8'))
# Positive effects only. Penalties are not mislabeled as benefits.
rules = [
    ('roll_damage', 'Damage from dodge rolls', r'Adds damage to dodge rolls'),
    ('crimson_flask', 'Increased Crimson Tears flask recovery', r'(?:Raises the HP recovery effects|Increases the recovery effects) of the Flask of Crimson Tears'),
    ('cerulean_flask', 'Increased Cerulean Tears flask recovery', r'Increases the recovery effects of the Flask of Cerulean Tears'),
    ('incantation_fp', 'Reduced FP cost of incantations', r'Reduces the FP costs? of incantations'),
    ('sorcery_fp', 'Reduced FP cost of sorceries', r'Reduces the FP costs? of sorceries'),
    ('spell_fp', 'Reduced FP cost of spells (Prisoner)', r'reduces FP and stamina consumption of spells'),
    ('spell_stamina', 'Reduced stamina cost of spells (Prisoner)', r'reduces FP and stamina consumption of spells'),
    ('ally_hp_regen', 'HP regeneration for nearby allies only', r'replenishes the HP of nearby allies, but not that of the wearer'),
    ('unarmed', 'Unarmed attack damage', r'Greatly strengthens unarmed attacks'),
    ('throwing_pot', 'Throwing pot damage', r'boosts the power of throwing pot items'),
    ('divine_bird', 'Divine Bird Feathers damage', r'heightens the power of divine bird feathers'),
    ('miquella', 'Miquella’s light damage', r'boosting the power of Miquella.s light'),
    ('azur_well', 'Comet Azur stamina-cost reduction in magic well', r'Comet Azur creates a well of magic.*reduces stamina consumption'),
    ('lusat_explosion', 'Stars of Ruin projectile explosion', r'Stars of Ruin projectiles create a small explosion'),
    ('crystal_burst', 'Crystal Burst additional projectile', r'Crystal Burst gains an additional projectile'),
    ('shard_spiral', 'Shard Spiral improved tracking', r'Shard Spiral gains increased tracking'),
    ('glintstone_stars', 'Glintstone Stars projectile lifespan', r'Glintstone Stars gains increased projectile lifespan'),
    ('carian_cast', 'Carian sword sorcery cast speed', r'Carian Greatsword, Slicer, and Piercer gain maximized cast speed'),
    ('pebble_fp', 'Glintstone Pebble FP generation', r'Glintstone Pebble gains increased FP generation'),
    ('rain_stars', 'Founding Rain of Stars radius and duration', r'Founding Rain of Stars gains an increased radius and duration'),
    ('ambush_shard', 'Ambush Shard targeting', r'Ambush Shard gains an improved method of targeting'),
    ('haima_radius', 'Haima Gavel and Cannon explosion radius', r'The Gavel and Cannon of Haima gain an increased explosion radius'),
]
def presence(key, label, pat):
    ids = [str(a['id']) for a in A if re.search(pat, a['description'], re.I|re.S)]
    assert ids, (key, pat)
    C['metrics'][key] = {'label': label, 'pieces': len(ids), 'source': '2.3.10.1 item description; presence only'}
    for i in ids:
        e = C['entries'].setdefault(i, [])
        if key not in e:
            e.append(key)
    print('presence', key, len(ids))
for rule in rules:
    presence(*rule)
for key, pat in [('attribute_dexterity', r'heightens the dexterity of the wearer|divine bird feathers alongside strength and dexterity'), ('attribute_strength', r'divine bird feathers alongside strength and dexterity|(?:heightens|bolsters) the strength of the wearer')]:
    for a in A:
        if re.search(pat, a['description'], re.I):
            e = C['entries'].setdefault(str(a['id']), [])
            if key not in e:
                e.append(key)
# A reviewed description plus one uniform attack-rate row. No wiki values copied.
attack = ['physicsAttackRate', 'magicAttackRate', 'fireAttackRate', 'thunderAttackRate']
num = [('unarmed_damage', 'Unarmed attack damage', 'unarmed', attack, 1.10), ('pot_damage', 'Throwing pot damage', 'throwing_pot', attack, 1.06), ('divine_bird_damage', 'Divine Bird Feathers damage', 'divine_bird', attack, 1.04), ('miquella_damage', 'Miquella’s light damage', 'miquella', attack, 1.04), ('envoy_damage', 'Envoy Horn skill potency', 'envoy', attack, 1.06), ('hefty_pot_damage', 'Hefty throwing pot damage', 'hefty_pot', attack, 1.06), ('fire_knight_damage', 'Fire Knight skill damage', 'fire_knight_skill', attack, 1.04), ('guard_feint_damage', 'Guard counter and feint damage', 'guard_feint', attack, 1.025), ('physical_flat_def', 'Physical defense (flat defense)', 'physical_def', ['physicsDiffenceRate'], 1.10)]
for key, label, cat, fields, expected in num:
    rows = []
    for a in A:
        if cat not in C['entries'].get(str(a['id']), []):
            continue
        hits = []
        for i in set(a['residentSpEffectIds']):
            f = F.get(i, {})
            if all(k in f and abs(f[k]-expected)<1e-6 for k in fields):
                hits.append(i)
        if len(hits) == 1:
            rows.append((a, hits[0]))
    assert rows, key
    P['metrics'][key] = {'label': label, 'direction': 1, 'objective': True, 'verification': 'experimental', 'stacking': 'multiplicative', 'scope': 'Description-linked regulation rate; armor-only estimated product. Actual activation, stacking and final stat/damage not independently verified.'}
    for a, i in rows:
        rr = P['entries'].setdefault(str(a['id']), [])
        rr[:] = [r for r in rr if r['metric'] != key]
        rr.append({'metric': key, 'rate': expected, 'id': i, 'source': 'regulation + description', 'field': '/'.join(fields), 'verification': 'experimental'})
    print('numeric', key, len(rows), expected)
# Extend existing kick and storm numerical objectives; no duplicate selector.
for name, key, expected in [('Divine Bird Warrior Greaves', 'kick', 1.04), ('Divine Beast Helm', 'storm', 1.04), ('Divine Beast Head', 'storm', 1.04)]:
    a = next(x for x in A if x['name'] == name)
    hits = [i for i in set(a['residentSpEffectIds']) if all(abs(F.get(i, {}).get(k, 0)-expected)<1e-6 for k in attack)]
    if len(hits) != 1:
        print('unresolved', name)
        continue
    rr = P['entries'].setdefault(str(a['id']), [])
    rr[:] = [r for r in rr if r['metric'] != key]
    rr.append({'metric': key, 'rate': expected, 'id': hits[0], 'source': 'regulation + description', 'field': '/'.join(attack), 'verification': 'experimental'})
    print('extended', name, key)
for k, m in C['metrics'].items():
    m['pieces'] = sum(k in v for v in C['entries'].values())
P['coverage']['pieces'] = len(P['entries'])
P['coverage']['objectives'] = sum(m.get('objective') is not False for m in P['metrics'].values())
P['coverage']['counts'] = {k: sum(any(r['metric'] == k for r in recs) for recs in P['entries'].values()) for k in P['metrics']}
for file, data, var in [('passive-catalog', C, 'ARMOR_PASSIVE_CATALOG'), ('passives', P, 'ARMOR_PASSIVES')]:
    (root/f'data/{file}.json').write_text(json.dumps(data, indent=2)+'\n', encoding='utf-8')
    (root/('passives-data.js' if file == 'passives' else 'passive-catalog.js')).write_text('window.'+var+'='+json.dumps(data, separators=(',', ':'))+';\n', encoding='utf-8')
print('TOTAL', len(C['metrics']), len(C['entries']), P['coverage']['pieces'], P['coverage']['objectives'], len(set(C['entries'])|set(P['entries'])))
