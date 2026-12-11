const assert = require('node:assert/strict');
const E = require('./engine');
const P = require('./passives');
const A = require('./data/armor.json');
const PD = require('./data/passives.json');
const PC = require('./data/passive-catalog.json');
const groups = E.slots.map(s => A.filter(a => a.slot === s && a.slotVerified));
const count = k => a => a && PC.entries[a.id]?.includes(k) ? 1 : 0;
const os = [{ label: 'Physical', fn: a => E.score(a, 'physical'), weight: 100 }, ...['dodge_attack', 'weapon_poise', 'weapon_fire'].map(k => ({ label: k, fn: count(k), weight: 50 })), { label: 'Skill FP', fn: a => P.score(a, 'skill_fp', PD), weight: 50 }];
const opts = { budget: 22.2, minWeight: 0, minPoise: 0, requirements: [] };
const start = Date.now();
const plan = E.objectivePlan(groups, opts, os);
const search = E.createBalancedSearch(groups, opts, plan);
assert.ok(plan);
let s = search.step(1);
assert.equal(s.done, false);
assert.equal(s.nodes, 1);
assert.ok(s.best && E.feasible(s.best.items, opts));
const initial = s.best.score;
let previous = s.nodes;
s = search.step(100);
assert.equal(s.nodes, 101);
assert.ok(s.best.score >= initial - 1e-12);
assert.ok(E.feasible(s.best.items, opts));
do {
    previous = s.nodes;
    const score = s.best.score;
    s = search.step(100000);
    assert.ok(s.nodes >= previous);
    assert.ok(s.best.score >= score - 1e-12);
    assert.ok(E.feasible(s.best.items, opts));
} while (!s.done);
console.log('Five-objective full-catalog example: ' + s.nodes.toLocaleString() + ' nodes, ' + (Date.now() - start) + ' ms, ' + s.best.items.map(a => a?.name).join(' / '));
assert.deepEqual(search.step(2), s);
assert.ok(Math.abs(E.optimizeBalanced(groups, opts, plan).score - s.best.score) < 1e-12);
// Batches with fixed slots and negative objectives, against exhaustive search.
let seed = 11;
const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
for (let i = 0; i < 60; i++) {
    const gs = groups.map(g => [null, ...Array.from({ length: 5 }, () => g[Math.floor(random() * g.length)])]);
    if (i % 3 === 0) {
        gs[1] = [gs[1][1]];
    }
    const o = { budget: 25 + Math.floor(random() * 30), minWeight: Math.floor(random() * 15), minPoise: 0, requirements: i % 2 ? [{ value: count('weapon_poise'), min: 1 }] : [] };
    const objs = [...os, { label: 'Weight', weight: 25, fn: a => -E.weight(a) }];
    const p = E.objectivePlan(gs, o, objs);
    if (!p) {
        continue;
    }
    let expected = -Infinity;
    let weight = Infinity;
    for (const a of gs[0]) {
        for (const b of gs[1]) {
            for (const c of gs[2]) {
                for (const d of gs[3]) {
                    const list = [a, b, c, d];
                    if (!E.feasible(list, o)) {
                        continue;
                    }
                    const sc = p.scoreBuild(list);
                    const w = E.totals(list).weight;
                    if (sc > expected + 1e-12 || Math.abs(sc - expected) <= 1e-12 && w < weight) {
                        expected = sc;
                        weight = w;
                    }
                }
            }
        }
    }
    const j = E.createBalancedSearch(gs, o, p);
    let v;
    do {
        v = j.step(7);
        if (v.best) {
            assert.ok(E.feasible(v.best.items, o));
        }
    } while (!v.done);
    assert.ok(Math.abs(v.best.score - expected) < 1e-9);
    assert.equal(E.totals(v.best.items).weight, weight);
}
console.log('Resumable progress, valid incumbents, 60 randomized fixtures (including infeasible skips), exact score/tie-break, locks and negative objectives passed.');
