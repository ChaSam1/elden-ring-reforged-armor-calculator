const assert = require('node:assert/strict');
const fs = require('node:fs');
const E = require('./engine');
const P = require('./passives');
const A = JSON.parse(fs.readFileSync(__dirname + '/data/armor.json'));
const D = JSON.parse(fs.readFileSync(__dirname + '/data/passives.json'));
const a = n => A.find(x => x.name === n);
const groups = E.slots.map(s => A.filter(x => x.slot === s && x.slotVerified));
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} != ${b}`);
near(P.factor([a('Kaiden Helm'), a('Kaiden Armor'), a('Kaiden Gauntlets'), a('Kaiden Trousers')], 'stamina', D), 1.015 ** 4);
near(P.factor([a('Prisoner Iron Mask')], 'hp', D), .975);
near(P.factor([a('Champion Headband')], 'hp', D), 1.0125);
near(P.factor([a('Iron Helmet'), a('Scale Armor'), a('Iron Gauntlets'), a('Leather Trousers')], 'evasion', D), .97 ** 4);
near(P.factor([null], 'fp', D), 1);
near(P.factor([a('Chain Coif'), a('Chain Armor'), a('Gauntlets'), a('Chain Leggings')], 'attack_move', D), 1.025 ** 4);
near(P.factor([a("Dane's Hat"), a('Dryleaf Robe'), a('Dryleaf Arm Wraps'), a('Dryleaf Cuissardes')], 'dryleaf_speed', D), 1.02 ** 4);
near(P.factor([a('Battlemage Robe'), a('Battlemage Manchettes'), a('Battlemage Legwraps')], 'fp_regen', D), 1.025 ** 3);
near(P.factor([a('Drake Knight Helm'), a('Drake Knight Armor'), a('Drake Knight Gauntlets'), a('Drake Knight Greaves')], 'dragon_communion', D), 1.02 ** 4);
near(P.factor([a('Ash-of-War Scarab')], 'skill_fp', D), .85);
near(P.factor([a('Ash-of-War Scarab')], 'taken_fire', D), 1.15);
near(P.factor([a('Silver Tear Mask')], 'physical_penalty', D), .95);
near(P.factor([a("Preceptor's Big Hat")], 'elemental_flat_def', D), 1.1);
near(P.factor([a("Preceptor's Big Hat"), a("Preceptor's Long Gown")], 'elemental_flat_def', D), 1.21);
let seed = 71;
function rnd() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
}
for (let i = 0; i < 265; i++) {
    const k = Object.keys(D.metrics).filter(k => D.metrics[k].objective !== false)[i % Object.keys(D.metrics).filter(k => D.metrics[k].objective !== false).length];
    const g = groups.map(list => [null, ...Array.from({ length: 4 }, () => list[Math.floor(rnd() * list.length)]), ...list.filter(x => P.records(x, D).some(y => y.metric === k)).slice(0, 2)]);
    const goal = x => P.score(x, k, D);
    const minWeight = Math.floor(rnd() * 40);
    const budget = minWeight + 15;
    const minPoise = Math.floor(rnd() * 25);
    let best = -Infinity;
    let w = Infinity;
    for (const a of g[0]) {
        for (const b of g[1]) {
            for (const c of g[2]) {
                for (const d of g[3]) {
                    const arr = [a, b, c, d];
                    const t = E.totals(arr);
                    const s = D.metrics[k].direction * Math.log(P.factor(arr, k, D));
                    if (t.weight >= minWeight && t.weight <= budget && t.poise >= minPoise && (s > best + 1e-12 || Math.abs(s - best) <= 1e-12 && t.weight < w)) {
                        best = s;
                        w = t.weight;
                    }
                }
            }
        }
    }
    const r = E.optimize(g, { budget, minWeight, minPoise, goal });
    if (best === -Infinity) {
        assert.equal(r, null);
    }
    else {
        near(r.score, best);
        assert.equal(E.totals(r.items).weight, w);
    }
}
for (const k of Object.keys(D.metrics).filter(k => D.metrics[k].objective !== false)) {
    const result = E.optimize(groups, { ...E.frameRange(100, 15, '66.6'), goal: a => P.score(a, k, D) });
    assert.ok(result);
    assert.equal(E.frame(E.totals(result.items).weight + 15), 'Balanced');
    console.log(k, result.items.map(x => x.name), P.factor(result.items, k, D));
}
console.log('265 passive-objective exhaustive comparisons and known-value checks passed.');
