const assert = require('node:assert/strict');
const E = require('./engine');
const P = require('./passives');
const A = require('./data/armor.json');
const PD = require('./data/passives.json');
const groups = E.slots.map(s => A.filter(a => a.slot === s && a.slotVerified));
const count = k => a => P.score(a, k, PD) > 1e-12 ? 1 : 0;
const hp = { value: count('hp'), min: 1 };
const st = { value: count('stamina'), min: 1 };
const stBonus = { value: a => P.score(a, 'stamina', PD), min: Math.log1p(.02) };
const mixed = a => E.score(a, 'balanced') * .6 + P.score(a, 'hp', PD) * .2 + P.score(a, 'stamina', PD) * .2;
let seed = 999;
const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
function brute(g, o) {
    let best = null;
    let score = -Infinity;
    let w = Infinity;
    for (const a of g[0]) {
        for (const b of g[1]) {
            for (const c of g[2]) {
                for (const d of g[3]) {
                    const items = [a, b, c, d];
                    const t = E.totals(items);
                    const s = items.reduce((v, x) => v + E.score(x, o.goal), 0);
                    if (t.weight >= o.minWeight - 1e-8 && t.weight <= o.budget + 1e-8 && t.poise >= o.minPoise && E.meets(items, o.requirements) && (s > score + 1e-12 || Math.abs(s - score) <= 1e-12 && t.weight < w)) {
                        best = items;
                        score = s;
                        w = t.weight;
                    }
                }
            }
        }
    }
    return best ? { score, w } : null;
}
for (let i = 0; i < 200; i++) {
    const g = groups.map(list => [null, ...Array.from({ length: 4 }, () => list[Math.floor(rand() * list.length)]), ...list.filter(x => count('hp')(x)).slice(0, 1), ...list.filter(x => count('stamina')(x)).slice(0, 1)]);
    if (i % 5 === 0) {
        g[0] = [g[0][1]];
    }
    const minWeight = Math.floor(rand() * 40);
    const o = { minWeight, budget: minWeight + 10 + Math.floor(rand() * 30), minPoise: Math.floor(rand() * 35), goal: i % 2 ? mixed : 'balanced', requirements: [[], [hp], [st], [hp, st], [stBonus], [hp, stBonus]][i % 6] };
    const expected = brute(g, o);
    const r = E.optimize(g, o);
    if (!expected) {
        assert.equal(r, null);
    }
    else {
        assert.ok(r);
        assert.ok(Math.abs(r.score - expected.score) < 1e-10);
        assert.equal(E.totals(r.items).weight, expected.w);
        assert.ok(E.meets(r.items, o.requirements));
    }
}
for (const requirements of [[hp, st], [stBonus], [{ value: () => 0, min: 1 }]]) {
    const opts = { ...E.frameRange(100, 15, '66.6'), minPoise: 0, goal: 'balanced', requirements };
    const r = E.optimize(groups, opts);
    if (requirements[0].value(null) === 0 && requirements.length === 1 && requirements[0].min === 1) {
        assert.equal(r, null);
    }
    else {
        assert.ok(r);
        assert.ok(E.meets(r.items, requirements));
        assert.equal(E.frame(E.totals(r.items).weight + 15), 'Balanced');
    }
}
const h = groups[0].find(a => count('hp')(a));
const c = groups[1].find(a => count('stamina')(a));
const start = [h, null, null, null];
const suggestions = E.suggest(start, groups, [true, false, false, false], { budget: 80, minWeight: 0, goal: 'balanced', requirements: [hp, st] });
assert.ok(suggestions.length);
for (const s of suggestions) {
    assert.equal(s.items[0], h);
    assert.ok(E.meets(s.items, [hp, st]));
    assert.equal(s.items.filter(Boolean).length, 2);
}
const single = E.optimize([[h], groups[1], [null], [null]], { budget: 80, goal: 'balanced', requirements: [hp, st] });
assert.ok(single && E.meets(single.items, [hp, st]));
assert.equal(single.items[0], h);
assert.equal(single.items[2], null);
console.log('200 exhaustive constrained/weighted comparisons; full catalog, impossible constraint, locks, slot and suggestions passed.');
