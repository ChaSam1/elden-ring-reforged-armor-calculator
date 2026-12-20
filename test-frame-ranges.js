const assert = require('node:assert/strict');
const E = require('./engine');

// The frame cutoffs are exact thirds, not truncated decimal percentages.
assert.equal(E.frame(66.6), 'Balanced');
assert.equal(E.frame(200 / 3), 'Solid');
assert.equal(E.frame(100 * 67.3 / 101), 'Balanced');
assert.equal(E.frame(100 * 67.4 / 101), 'Solid');
assert.equal(E.frame(100 / 3), 'Balanced');
assert.equal(E.frame(100), 'Massive');

// Existing frame keys remain valid for old saved builds.
assert.equal(E.frameRange(101, 0, '66.6').budget, 67.3);
assert.equal(E.frameRange(101, 0, '66.6').minWeight, 33.7);
assert.equal(E.frameRange(100, 15, '66.6').minWeight, 18.4);

// Custom lower and upper boundaries are both inclusive.
const custom = E.frameRange(101, 10, 'custom', 45, 55);
assert.deepEqual(custom, { minWeight: 35.5, budget: 45.5 });
assert.deepEqual(E.frameRange(100, 10, 'custom', 20, 20), { minWeight: 10, budget: 10 });

// Absolute cap uses TOTAL gear weight, not a percentage of maximum capacity.
const capped = E.frameRange(100, 5, 'custom', 0, 50, 18.4);
assert.equal(capped.budget, 13.4);
assert.equal(E.frameRange(100, 0, 'custom', 0, 90, 25).budget, 25);

// Combined restrictions can be infeasible. Never silently relax them.
const impossible = E.frameRange(100, 0, '66.6', 0, 100, 25);
assert.ok(impossible.budget < impossible.minWeight);
assert.ok(Number.isNaN(E.frameRange(100, 0, 'custom', 70, 40).budget));
console.log('v1.0.1 exact thirds, custom range, actual weight cap and compatibility tests passed.');
