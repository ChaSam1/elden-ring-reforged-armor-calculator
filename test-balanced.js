const assert = require('node:assert/strict');
const E = require('./engine');
const P = require('./passives');
const A = require('./data/armor.json');
const PD = require('./data/passives.json');
const PC = require('./data/passive-catalog.json');
const groups = E.slots.map(s => A.filter(a => a.slot === s && a.slotVerified));
const deflect = a => a && PC.entries[a.id]?.includes('deflect') ? 1 : 0;
const heavyKey = Object.keys(PD.metrics).find(k => PD.metrics[k].label === 'Heavy attack damage');
assert.ok(heavyKey);
const heavy = a => P.score(a, heavyKey, PD);
const phys = a => E.score(a, 'physical');
const objectives = [{ fn: phys, weight: 100 }, { fn: deflect, weight: 100 }, { fn: heavy, weight: 100 }];
const opts = { ...E.frameRange(101, 18, '100'), minPoise: 0, requirements: [] };
const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
let start = Date.now();
const plan = E.objectivePlan(groups, opts, objectives);
const balanced = E.optimizeBalanced(groups, opts, plan);
assert.ok(balanced);
assert.ok(E.feasible(balanced.items, opts));
assert.ok(sum(balanced.items, deflect) > 0 && sum(balanced.items, heavy) > 0);
console.log('Screenshot settings:', balanced.items.map(a => a?.name), 'weight', E.totals(balanced.items).weight, 'deflect count', sum(balanced.items, deflect), 'heavy bonus', 100 * (Math.exp(sum(balanced.items, heavy)) - 1), 'objective attainment', plan.refs.map(r => plan.fraction(sum(balanced.items, r.fn), r)), Date.now() - start + ' ms');
let seed = 402;
const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
for (let i = 0; i < 180; i++) {
    const g = groups.map(list => [null, ...Array.from({ length: 4 }, () => list[Math.floor(rand() * list.length)]), ...list.filter(deflect).slice(0, 1), ...list.filter(x => heavy(x) > 0).slice(0, 1)]);
    if (i % 5 === 0) {
        g[0] = [g[0][1]];
    }
    const minWeight = Math.floor(rand() * 45);
    const o = { minWeight, budget: minWeight + 10 + Math.floor(rand() * 40), minPoise: Math.floor(rand() * 25), requirements: i % 3 === 0 ? [{ value: deflect, min: 1 }] : [] };
    const os = i % 4 === 0 ? [...objectives, { fn: a => -E.weight(a), weight: 50 }] : objectives;
    const candidates = [];
    for (const a of g[0]) {
        for (const b of g[1]) {
            for (const c of g[2]) {
                for (const d of g[3]) {
                    const v = [a, b, c, d];
                    if (E.feasible(v, o)) {
                        candidates.push(v);
                    }
                }
            }
        }
    }
    const p = E.objectivePlan(g, o, os);
    if (!candidates.length) {
        assert.equal(p, null);
        continue;
    }
    assert.ok(p);
    for (const r of p.refs) {
        const scores = candidates.map(a => sum(a, r.fn));
        assert.ok(Math.abs(r.hi - Math.max(...scores)) < 1e-9);
        assert.ok(Math.abs(r.lo - Math.min(0, ...scores)) < 1e-9);
    }
    // Independent utility implementation, not the optimizer's scoring helper.
    const util = a => p.refs.reduce((s, r) => {
        const v = sum(a, r.fn);
        const f = r.hi - r.lo < 1e-12 ? (r.hi > 0 ? 1 : 0) : Math.max(0, Math.min(1, (v - r.lo) / (r.hi - r.lo)));
        return s + r.weight / os.reduce((v, x) => v + x.weight, 0) * Math.log(.05 + .95 * f);
    }, 0);
    let best = -Infinity;
    let w = Infinity;
    for (const a of candidates) {
        const v = util(a);
        const wt = E.totals(a).weight;
        if (v > best + 1e-12 || Math.abs(v - best) <= 1e-12 && wt < w) {
            best = v;
            w = wt;
        }
    }
    const got = E.optimizeBalanced(g, o, p);
    assert.ok(got);
    assert.ok(Math.abs(got.score - best) < 1e-9);
    assert.equal(E.totals(got.items).weight, w);
    assert.ok(E.feasible(got.items, o));
}
const required = { ...opts, requirements: [{ value: deflect, min: 1 }, { value: a => heavy(a) > 0 ? 1 : 0, min: 1 }] };
const req = E.optimize(groups, { ...required, goal: phys });
assert.ok(req && E.meets(req.items, required.requirements));
const current = balanced.items;
const locks = [true, false, false, false];
const alternatives = [current];
for (let i = 1; i < 4; i++) {
    for (const x of groups[i]) {
        const a = current.slice();
        a[i] = x;
        if (E.feasible(a, opts)) {
            alternatives.push(a);
        }
    }
}
const sp = E.objectivePlan(groups, opts, objectives, alternatives);
for (const a of E.suggest(current, groups, locks, { ...opts, scoreBuild: sp.scoreBuild })) {
    assert.ok(a.score > sp.scoreBuild(current));
    assert.equal(a.items[0], current[0]);
    assert.ok(E.feasible(a.items, opts));
}
console.log('180 exhaustive balanced comparisons (including feasible bounds, locks, impossible requirements, negative goals); mandatory and suggestion checks passed.');
