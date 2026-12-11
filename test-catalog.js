const assert = require('node:assert/strict');
const E = require('./engine');
const P = require('./passives');
const A = require('./data/armor.json');
const D = require('./data/passives.json');
const C = require('./data/passive-catalog.json');
const groups = E.slots.map(s => A.filter(a => a.slot === s && a.slotVerified));
const byName = n => A.find(a => a.name === n);
const match = (a, k) => a && C.entries[a.id]?.includes(k) ? 1 : 0;
for (const [name, k] of [['Gelmir Knight Helm', 'kill_hp'], ['All-Knowing Helm', 'combat_fp'], ['Aristocrat Headband', 'discovery'], ["Hoslow's Helm", 'bleed_taken'], ['Mausoleum Knight Armor', 'status_taken'], ['Fire Prelate Helm', 'giant_def'], ['Black Knight Helm', 'jump_guard_stamina']]) {
    assert.equal(match(byName(name), k), 1, name);
}
for (const [name, k, rate] of [['Operatic Headdress', 'operatic', 1.04], ['Pelt of Ralva', 'bear_communion', 1.03], ["Wise Man's Mask", 'blood_oath', 1.025], ['Crucible Axe Helm', 'crucible', 1.02]]) {
    assert.ok(Math.abs(P.factor([byName(name)], k, D) - rate) < 1e-10);
    assert.equal(D.metrics[k].verification, 'experimental');
}
for (const [k, m] of Object.entries(C.metrics)) {
    assert.equal(A.filter(a => match(a, k)).length, m.pieces, k);
}
assert.equal(Object.keys(C.metrics).length, 106);
assert.equal(Object.keys(C.entries).length, 429);
assert.equal(new Set([...Object.keys(D.entries), ...Object.keys(C.entries)]).size, 687);
const opts = { ...E.frameRange(100, 15, '66.6'), goal: 'balanced', requirements: [{ value: a => match(a, 'kill_hp'), min: 2 }, { value: a => match(a, 'discovery'), min: 1 }] };
const result = E.optimize(groups, opts);
assert.ok(result);
assert.ok(E.meets(result.items, opts.requirements));
assert.equal(E.frame(E.totals(result.items).weight + 15), 'Balanced');
assert.equal(E.optimize(groups, { ...opts, requirements: [{ value: a => match(a, 'near_rot_hp'), min: 4 }] }), null);
console.log('Catalog references, eight new objective metadata, selected numerical rates, count-only constraints and impossible requirement passed.');
for (const [name, k] of [["Deathbed Dress", "ally_hp_regen"], ["Crimson Tear Scarab", "crimson_flask"], ["Incantation Scarab", "incantation_fp"], ["Glintstone Scarab", "sorcery_fp"], ["Prisoner Iron Mask", "spell_fp"], ["Prisoner Clothing", "spell_stamina"], ["Karolos Glintstone Crown", "pebble_fp"], ["Divine Bird Helm", "attribute_strength"], ["Horned Warrior Helm", "attribute_strength"], ["Curseblade Mask", "attribute_dexterity"]]) {
    assert.equal(match(byName(name), k), 1, name);
}
for (const [name, k, v] of [["Jar", "pot_damage", 1.06], ["Greatjar", "hefty_pot_damage", 1.06], ["Bull-Goat Helm", "physical_flat_def", 1.1], ["Blue Cloth Cowl", "guard_feint_damage", 1.025], ["Winged Serpent Helm", "fire_knight_damage", 1.04], ["Blackguard's Iron Mask", "unarmed_damage", 1.1], ["Divine Bird Helm", "divine_bird_damage", 1.04], ["Circlet of Light", "miquella_damage", 1.04], ["Envoy Crown", "envoy_damage", 1.06], ["Divine Bird Warrior Greaves", "kick", 1.04], ["Divine Beast Helm", "storm", 1.04]]) {
    assert.ok(Math.abs(P.factor([byName(name)], k, D) - v) < 1e-9, name);
}
console.log("Additional passive audit: count mappings and numerical fixtures passed.");
for (const [key, condition, count] of [['bloodhound_speed', 'After nearby blood loss', 5], ['marionette_speed', 'After taking damage', 3]]) {
    const rows = A.filter(a => match(a, key));
    assert.equal(rows.length, count);
    for (const a of A) {
        assert.equal(Boolean(match(a, key)), P.records(a, D).some(r => r.metric === 'conditional_speed' && r.condition === condition), a.name);
    }
}
const bloodOpts = { ...E.frameRange(100, 15, '66.6'), goal: a => match(a, 'bloodhound_speed') };
const bloodResult = E.optimize(groups, bloodOpts);
assert.ok(bloodResult);
assert.equal(bloodResult.items.reduce((n, a) => n + match(a, 'bloodhound_speed'), 0), 4);
assert.equal(E.frame(E.totals(bloodResult.items).weight + 15), 'Balanced');
assert.ok(Math.abs(P.factor(bloodResult.items, 'conditional_speed', D) - 1.02 * 1.015 * 1.01 * 1.01) < 1e-9);
const constrained = E.optimize(groups, { ...bloodOpts, goal: 'physical', requirements: [{ value: a => match(a, 'bloodhound_speed'), min: 2 }] });
assert.ok(constrained && E.meets(constrained.items, [{ value: a => match(a, 'bloodhound_speed'), min: 2 }]));
console.log('Bloodhound and Marionette trigger-specific count objectives, source record coverage, 4-piece optimum, and 2-piece required protection passed.');
