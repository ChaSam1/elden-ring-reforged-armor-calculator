const assert = require('node:assert/strict');
const fs = require('node:fs');
const P = require('./passives');
const A = JSON.parse(fs.readFileSync(__dirname + '/data/armor.json'));
const D = JSON.parse(fs.readFileSync(__dirname + '/data/passives.json'));
const byId = id => A.find(a => a.id === id);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-10, `${a} != ${b}`);
const group = ids => ids.map(byId);
const get = (items, key) => P.summary(items, D).find(x => x.key === key);
for (const [key, ids, fixture] of [['hp', [730000, 730100, 730200, 730300], D.validation.champion], ['stamina', [50000, 50100, 50200, 50300], D.validation.kaiden]]) {
    for (let n = 0; n <= 4; n++) {
        const arr = group(ids.slice(0, n));
        assert.equal(Math.floor(fixture.base * P.factor(arr, key, D)), fixture.values[n]);
        assert.equal(get(arr, key).verification, n ? 'in_game' : 'unverified');
    }
}
const m = D.validation.mixedHP;
assert.equal(Math.floor(m.base * m.inferredTalismanRate), m.talismanOnly);
assert.equal(Math.floor(m.base * P.factor(group([730000, 730100, 730200, 730300]), 'hp', D) * m.inferredTalismanRate), m.both);
const prisoner = A.find(a => a.name === 'Prisoner Iron Mask');
assert.equal(get([prisoner, byId(730100)], 'hp').verification, 'experimental');
assert.equal(get([prisoner], 'hp').verification, 'experimental');
assert.equal(get([A.find(a => a.name === 'St. Trina\'s Blossom')], 'fp').verification, 'experimental');
const blood = group([790000, 790100, 790200, 790300]);
for (let n = 0; n <= 4; n++) {
    const expected = [1, 1.02, 1.02 * 1.015, 1.02 * 1.015 * 1.01, 1.02 * 1.015 * 1.01 * 1.01][n];
    near(P.factor(blood.slice(0, n), 'conditional_speed', D), expected);
}
const marionette = group([840000, 840100]);
near(P.factor(marionette, 'conditional_speed', D), 1.08 * 1.06);
near(P.factor([...blood.slice(2), ...marionette], 'conditional_speed', D), 1.08 * 1.06 * 1.01 * 1.01);
near(P.factor([...marionette, ...blood.slice(2)].reverse(), 'conditional_speed', D), 1.08 * 1.06 * 1.01 * 1.01);
near(P.factor(group([840000, 850000]), 'conditional_speed', D), 1.08);
assert.throws(() => P.score(blood[0], 'conditional_speed', D));
assert.equal(get(blood, 'conditional_speed').verification, 'source');
assert.equal(D.coverage.pieces, 315);
assert.equal(D.coverage.objectives, 62);
console.log('Verification fixtures passed: 10 armor HP/stamina readings, 2 mixed HP predictions, unverified/mixed labels, conditional speed order, deduplication, display-only guard.');
