const assert = require('node:assert/strict');
const E = require('./engine');
const T = require('./theory-engine');
const P = require('./passives');
const A = require('./data/armor.json');
const PD = require('./data/passives.json');
const PC = require('./data/passive-catalog.json');
const heavy = Object.keys(PD.metrics).find(k => PD.metrics[k].label === 'Heavy attack damage');
const defs = a => a && PC.entries[a.id]?.includes('deflect') ? 1 : 0;
const make = a => ({ id: a?.id ?? null, weight: E.weight(a) / 10, poiseBase: E.poise(a), v: [E.score(a, 'physical'), defs(a), P.score(a, heavy, PD)], r: [E.score(a, 'strike'), defs(a)], s: E.score(a, 'physical') + 0.1 * defs(a) + P.score(a, heavy, PD) });
const g = E.slots.map(s => A.filter(a => a.slot === s && a.slotVerified).map(make));
const base = { groups: g, limits: { ...E.frameRange(101, 18, '100'), minPoise: 20 }, objectives: [{ label: 'Protection', weight: 100 }, { label: 'Deflect', weight: 100 }, { label: 'Heavy attacks', weight: 100 }], thresholds: [-Math.log(.8), 1], strategy: 'balanced', mode: 'explore' };
const r = T.explore(base);
assert.ok(r.candidates.length >= 2);
for (const c of r.candidates) {
    const items = c.ids.map((id, i) => g[i].find(x => x.id === id));
    assert.ok(E.feasible(items, { ...base.limits, requirements: base.thresholds.map((min, i) => ({ min, value: a => a.r[i] })) }));
    assert.ok(!r.candidates.some(b => b !== c && b.values.every((x, i) => x >= c.values[i] - 1e-10) && b.weight <= c.weight + 1e-10 && (b.values.some((x, i) => x > c.values[i] + 1e-10) || b.weight < c.weight - 1e-10)));
}
console.log('Full catalog sampled alternatives', r.candidates.length);
for (const mode of ['quick', 'precise']) {
    const a = T.explore({ ...base, mode });
    assert.ok(a.candidates.length);
    assert.equal(a.approximate, mode === 'quick');
}
assert.equal(T.explore({ ...base, thresholds: [100, 4] }).candidates.length, 0);
let seed = 346;
function rand() {
    return ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}
;
for (let n = 0; n < 40; n++) {
    const groups = g.map(list => Array.from({ length: 5 }, () => list[Math.floor(rand() * list.length)]));
    if (n % 3 === 0) {
        groups[0] = groups[0].slice(0, 1);
    }
    const p = { ...base, groups, mode: 'precise', strategy: n % 2 ? 'balanced' : 'combined', thresholds: [0, 0], limits: { budget: 60, minWeight: 10, minPoise: 5 } };
    const o = { ...p.limits, requirements: p.thresholds.map((min, i) => ({ min, value: a => a.r[i] })) };
    const os = p.objectives.map((x, i) => ({ ...x, fn: a => a.v[i] }));
    const plan = E.objectivePlan(groups, o, os);
    const got = T.explore(p);
    if (!plan) {
        assert.equal(got.candidates.length, 0);
        continue;
    }
    const scores = [];
    for (const a of groups[0]) {
        for (const b of groups[1]) {
            for (const c of groups[2]) {
                for (const d of groups[3]) {
                    const arr = [a, b, c, d];
                    if (E.feasible(arr, o)) {
                        scores.push(p.strategy === 'balanced' ? plan.scoreBuild(arr) : arr.reduce((s, x) => s + x.s, 0));
                    }
                }
            }
        }
    }
    const arr = got.candidates[0].ids.map((id, i) => groups[i].find(x => x.id === id));
    const s = p.strategy === 'balanced' ? plan.scoreBuild(arr) : arr.reduce((s, x) => s + x.s, 0);
    assert.ok(Math.abs(s - Math.max(...scores)) < 1e-9);
}
console.log('40 exhaustive precise search comparisons, sampled dominance, constraints and quick checks passed.');
