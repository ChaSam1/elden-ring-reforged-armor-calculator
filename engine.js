/* Armor-only calculations. No passive effects or player defenses are applied. */
(function (root) {
    const slots = ['head', 'chest', 'arms', 'legs'];
    const damage = ['standard', 'strike', 'slash', 'pierce', 'magic', 'fire', 'lightning', 'holy'];
    const physical = ['strike', 'slash', 'pierce'];
    const elemental = ['magic', 'fire', 'lightning', 'holy'];
    const resist = ['poison', 'rot', 'bleed', 'frost', 'sleep', 'madness', 'death'];
    // Store weights as tenths so frame boundaries do not drift with floating-point sums.
    function weight(armor) {
        return armor ? Math.round(armor.weight * 10) : 0;
    }
    function poise(armor) {
        return armor ? Math.round(armor.poiseBase) : 0;
    }
    // Multiply damage-taken factors; resistance and base poise are armor-only sums.
    function totals(items) {
        const out = { weight: 0, poise: 0, negation: {}, resistance: {} };
        for (const a of items) {
            out.weight += weight(a);
            out.poise += poise(a);
        }
        out.weight /= 10;
        for (const k of damage) {
            out.negation[k] = 100 * (1 - items.reduce((p, a) => p * (a?.damageTakenMultiplier[k] ?? 1), 1));
        }
        for (const k of resist) {
            out.resistance[k] = items.reduce((p, a) => p + (a?.resistancesRaw[k] ?? 0), 0);
        }
        return out;
    }
    function score(a, goal) {
        if (typeof goal === 'function') {
            return goal(a);
        }
        if (!a) {
            return 0;
        }
        if (goal === 'poise') {
            return poise(a);
        }
        if (goal === 'lightest') {
            return -weight(a);
        }
        if (resist.includes(goal)) {
            return a.resistancesRaw[goal];
        }
        const keys = goal === 'balanced' ? [...physical, ...elemental] : goal === 'physical' ? physical : goal === 'elemental' ? elemental : [goal];
        return keys.reduce((sum, k) => sum - Math.log(a.damageTakenMultiplier[k]), 0) / keys.length;
    }
    // Standard optimizer: one candidate list per slot, with frame and passive requirements.
    function optimize(groups, { budget, minWeight = 0, minPoise = 0, goal = 'balanced', requirements = [] }) {
        const cap = Math.floor(budget * 10 + 1e-7);
        const floor = Math.max(0, Math.ceil(minWeight * 10 - 1e-7));
        const need = Math.ceil(minPoise);
        if (cap < floor) {
            return null;
        }
        let g = groups.map(list => {
            const rows = list.map(a => ({ a, w: weight(a), p: poise(a), s: score(a, goal), r: requirements.map(q => q.value(a)) }));
            return rows.filter((x, i) => !rows.some((y, j) => i !== j && (floor > 0 ? y.w === x.w : y.w <= x.w) && (need === 0 || y.p >= x.p) && y.s >= x.s && y.r.every((v, k) => v >= x.r[k]) && (y.w < x.w || need > 0 && y.p > x.p || y.s > x.s || y.r.some((v, k) => v > x.r[k]) || j < i))).sort((a, b) => b.s - a.s || a.w - b.w || b.p - a.p);
        });
        if (g.some(x => !x.length)) {
            return null;
        }
        const sw = [0, 0, 0, 0, 0];
        const mw = [0, 0, 0, 0, 0];
        const sp = [0, 0, 0, 0, 0];
        const ss = [0, 0, 0, 0, 0];
        for (let i = 3; i >= 0; i--) {
            sw[i] = sw[i + 1] + Math.min(...g[i].map(x => x.w));
            mw[i] = mw[i + 1] + Math.max(...g[i].map(x => x.w));
            sp[i] = sp[i + 1] + Math.max(...g[i].map(x => x.p));
            ss[i] = ss[i + 1] + Math.max(...g[i].map(x => x.s));
        }
        const tail = Array.from({ length: 5 }, () => requirements.map(() => 0));
        for (let i = 3; i >= 0; i--) {
            for (let k = 0; k < requirements.length; k++) {
                tail[i][k] = tail[i + 1][k] + Math.max(...g[i].map(x => x.r[k]));
            }
        }
        let best = null;
        let bs = -Infinity;
        let bw = Infinity;
        let visited = 0;
        const path = [];
        const current = requirements.map(() => 0);
        function walk(i, w, p, s) {
            if (requirements.some((q, k) => current[k] + tail[i][k] < q.min - 1e-10)) {
                return;
            }
            if (w + sw[i] > cap || w + mw[i] < floor || p + sp[i] < need || s + ss[i] < bs - 1e-12) {
                return;
            }
            if (i === 4) {
                visited++;
                if (s > bs + 1e-12 || Math.abs(s - bs) <= 1e-12 && w < bw) {
                    bs = s;
                    bw = w;
                    best = path.slice();
                }
                return;
            }
            for (const x of g[i]) {
                if (w + x.w + sw[i + 1] > cap || w + x.w + mw[i + 1] < floor || p + x.p + sp[i + 1] < need || s + x.s + ss[i + 1] < bs - 1e-12) {
                    continue;
                }
                path.push(x.a);
                for (let k = 0; k < current.length; k++) {
                    current[k] += x.r[k];
                }
                walk(i + 1, w + x.w, p + x.p, s + x.s);
                for (let k = 0; k < current.length; k++) {
                    current[k] -= x.r[k];
                }
                path.pop();
            }
        }
        walk(0, 0, 0, 0);
        return best ? { items: best, score: bs, visited } : null;
    }
    // Exact feasible references and monotone, concave utility over whole builds.
    const sumScore = (items, fn) => items.reduce((v, a) => v + fn(a), 0);
    function feasible(items, o) {
        const w = items.reduce((v, a) => v + weight(a), 0) / 10;
        const p = items.reduce((v, a) => v + poise(a), 0);
        return w >= (o.minWeight ?? 0) - 1e-8 && w <= o.budget + 1e-8 && p >= (o.minPoise ?? 0) - 1e-8 && meets(items, o.requirements);
    }
    function objectivePlan(groups, o, objectives, alternatives = null) {
        const refs = [];
        for (const obj of objectives) {
            let hi;
            let lo = 0;
            if (alternatives) {
                if (!alternatives.length) {
                    return null;
                }
                const vals = alternatives.map(a => sumScore(a, obj.fn));
                hi = Math.max(...vals);
                lo = Math.min(0, ...vals);
            }
            else {
                const best = optimize(groups, { ...o, goal: obj.fn });
                if (!best) {
                    return null;
                }
                hi = best.score;
                const theoreticalMin = groups.reduce((v, g) => v + Math.min(...g.map(obj.fn)), 0);
                if (theoreticalMin < 0) {
                    const worst = optimize(groups, { ...o, goal: a => -obj.fn(a) });
                    lo = Math.min(0, -worst.score);
                }
            }
            refs.push({ ...obj, lo, hi });
        }
        const total = refs.reduce((v, r) => v + r.weight, 0);
        const fraction = (v, r) => r.hi - r.lo < 1e-12 ? (r.hi > 0 ? 1 : 0) : Math.max(0, Math.min(1, (v - r.lo) / (r.hi - r.lo)));
        const utility = values => refs.reduce((v, r, i) => v + r.weight / total * Math.log(.05 + .95 * fraction(values[i], r)), 0);
        return { refs, fraction, utility, scoreBuild: items => utility(refs.map(r => sumScore(items, r.fn))) };
    }
    // Resumable exact branch-and-bound. A batch is a pause, not a search failure.
    // A resumable search keeps the best valid result and pending branches between batches.
    function createBalancedSearch(groups, o, plan) {
        const cap = Math.floor(o.budget * 10 + 1e-7);
        const floor = Math.max(0, Math.ceil((o.minWeight ?? 0) * 10 - 1e-7));
        const need = Math.ceil(o.minPoise ?? 0);
        const req = o.requirements || [];
        let best = null;
        let bs = -Infinity;
        let bw = Infinity;
        let visited = 0;
        let nodes = 0;
        let done = false;
        const snapshot = () => ({ done, nodes, visited, best: best ? { items: best.slice(), score: bs, visited } : null });
        if (cap < floor || groups.some(g => !g.length)) {
            done = true;
            return { step: () => snapshot() };
        }
        const raw = groups.map((list, slot) => ({ slot, rows: list.map(a => ({ a, w: weight(a), p: poise(a), v: plan.refs.map(r => r.fn(a)), r: req.map(q => q.value(a)) })) }));
        for (const g of raw) {
            g.rows = g.rows.filter((x, i, rows) => !rows.some((y, j) => i !== j && (floor > 0 ? y.w === x.w : y.w <= x.w) && (need === 0 || y.p >= x.p) && y.v.every((v, k) => v >= x.v[k]) && y.r.every((v, k) => v >= x.r[k]) && (y.w < x.w || need > 0 && y.p > x.p || y.v.some((v, k) => v > x.v[k]) || y.r.some((v, k) => v > x.r[k]) || j < i)));
        }
        // Smaller candidate pools first; output still uses the original slot order.
        raw.sort((a, b) => a.rows.length - b.rows.length);
        const g = raw.map(x => x.rows.sort((a, b) => plan.utility(b.v) - plan.utility(a.v) || a.w - b.w));
        const sw = [0, 0, 0, 0, 0];
        const mw = sw.slice();
        const sp = sw.slice();
        const sv = Array.from({ length: 5 }, () => plan.refs.map(() => 0));
        const sr = Array.from({ length: 5 }, () => req.map(() => 0));
        for (let i = 3; i >= 0; i--) {
            sw[i] = sw[i + 1] + Math.min(...g[i].map(x => x.w));
            mw[i] = mw[i + 1] + Math.max(...g[i].map(x => x.w));
            sp[i] = sp[i + 1] + Math.max(...g[i].map(x => x.p));
            sv[i] = sv[i + 1].map((v, k) => v + Math.max(...g[i].map(x => x.v[k])));
            sr[i] = sr[i + 1].map((v, k) => v + Math.max(...g[i].map(x => x.r[k])));
        }
        // Weight-aware admissible upper bounds on each remaining objective. Ignoring other
        // constraints can only overestimate the remaining attainable score. Bound table is capped.
        let bounds = null;
        const W = Math.min(cap, mw[0]);
        if (Number.isFinite(W) && W >= 0 && W <= 5000) {
            bounds = Array.from({ length: 5 }, () => []);
            for (let k = 0; k < plan.refs.length; k++) {
                bounds[4][k] = new Float64Array(W + 1);
            }
            for (let i = 3; i >= 0; i--) {
                for (let k = 0; k < plan.refs.length; k++) {
                    const b = new Float64Array(W + 1);
                    b.fill(-Infinity);
                    const next = bounds[i + 1][k];
                    for (let w = sw[i]; w <= W; w++) {
                        let z = -Infinity;
                        for (const x of g[i]) {
                            if (x.w <= w) {
                                z = Math.max(z, x.v[k] + next[w - x.w]);
                            }
                        }
                        b[w] = z;
                    }
                    bounds[i][k] = b;
                }
            }
        }
        const path = Array(4);
        const v = plan.refs.map(() => 0);
        const r = req.map(() => 0);
        function consider(items) {
            if (!items || !feasible(items, o)) {
                return;
            }
            const s = plan.scoreBuild(items);
            const w = items.reduce((a, x) => a + weight(x), 0);
            if (s > bs + 1e-12 || Math.abs(s - bs) <= 1e-12 && w < bw) {
                bs = s;
                bw = w;
                best = items.slice();
            }
        }
        // Obtain valid incumbents before the combinatorial search, including extreme objectives.
        for (const ref of plan.refs) {
            const seed = optimize(groups, { ...o, goal: ref.fn });
            if (seed) {
                consider(seed.items);
            }
        }
        const total = plan.refs.reduce((s, x) => s + x.weight, 0);
        const seed = optimize(groups, { ...o, goal: a => plan.refs.reduce((s, x) => s + x.weight / total * x.fn(a) / Math.max(1e-12, x.hi - x.lo), 0) });
        if (seed) {
            consider(seed.items);
        }
        let quota = 0;
        function* walk(i, w, p) {
            nodes++;
            if (--quota <= 0) {
                yield null;
            }
            if (w + sw[i] > cap || w + mw[i] < floor || p + sp[i] < need || req.some((q, k) => r[k] + sr[i][k] < q.min - 1e-10)) {
                return;
            }
            const rem = bounds ? Math.min(W, cap - w) : 0;
            const upper = v.map((x, k) => x + (bounds ? bounds[i][k][rem] : sv[i][k]));
            if (plan.utility(upper) < bs - 1e-10) {
                return;
            }
            if (i === 4) {
                visited++;
                const s = plan.utility(v);
                if (s > bs + 1e-12 || Math.abs(s - bs) <= 1e-12 && w < bw) {
                    bs = s;
                    bw = w;
                    best = path.slice();
                }
                return;
            }
            for (const x of g[i]) {
                if (w + x.w + sw[i + 1] > cap || w + x.w + mw[i + 1] < floor || p + x.p + sp[i + 1] < need) {
                    continue;
                }
                path[raw[i].slot] = x.a;
                const oldV = v.slice();
                const oldR = r.slice();
                for (let k = 0; k < v.length; k++) {
                    v[k] += x.v[k];
                }
                for (let k = 0; k < r.length; k++) {
                    r[k] += x.r[k];
                }
                yield* walk(i + 1, w + x.w, p + x.p);
                for (let k = 0; k < v.length; k++) {
                    v[k] = oldV[k];
                }
                for (let k = 0; k < r.length; k++) {
                    r[k] = oldR[k];
                }
            }
        }
        const iterator = walk(0, 0, 0);
        return { step(limit = 100000) {
                if (done) {
                    return snapshot();
                }
                if (!Number.isSafeInteger(limit) || limit < 1) {
                    throw Error('Invalid search batch size.');
                }
                quota = limit;
                done = iterator.next().done;
                return snapshot();
            } };
    }
    function optimizeBalanced(groups, o, plan) {
        const search = createBalancedSearch(groups, o, plan);
        let state;
        do {
            state = search.step(1000000);
        } while (!state.done);
        return state.best;
    }
    // Stable reference values across the full catalog (not the current candidate filter).
    function makeProfile(groups, weights, damageGoal = 'balanced', resistGoal = 'all', tag = '') {
        const sumMax = fn => groups.reduce((sum, g) => sum + Math.max(0, ...g.map(fn)), 0) || 1;
        const d = a => score(a, damageGoal);
        const p = a => poise(a);
        const w = a => weight(a);
        const keys = resistGoal === 'all' ? resist : [resistGoal];
        const refs = Object.fromEntries(keys.map(k => [k, sumMax(a => a?.resistancesRaw[k] ?? 0)]));
        const rr = a => keys.reduce((v, k) => v + (a?.resistancesRaw[k] ?? 0) / refs[k], 0) / keys.length;
        const dm = sumMax(d);
        const pm = sumMax(p);
        const wm = sumMax(w);
        const raw = [d, p, rr, a => a && tag && a.descriptionSearchTags.includes(tag) ? 1 : 0, w];
        const factors = [dm, pm, 1, 4, wm];
        const total = weights.reduce((v, x) => v + x, 0);
        if (!total || weights.some(x => !Number.isFinite(x) || x < 0) || weights[3] > 0 && !tag) {
            throw Error('Choose positive priorities and a tag if tag priority is used.');
        }
        const fn = a => raw.reduce((sum, f, i) => sum + (i === 4 ? -1 : 1) * weights[i] / total * f(a) / factors[i], 0);
        return { fn, weights: weights.map(x => x / total * 100), components: items => raw.map((f, i) => 100 * items.reduce((v, a) => v + f(a), 0) / factors[i]) };
    }
    // The game uses thirds for the first two frame boundaries.
    const nimbleLimit = 100 / 3;
    const balancedLimit = 200 / 3;
    function frame(load) {
        return load < nimbleLimit - 1e-9 ? 'Nimble' : load < balancedLimit - 1e-9 ? 'Balanced' : load < 100 - 1e-9 ? 'Solid' : 'Massive';
    }
    function frameBudget(max, other, upper, inclusive = false) {
        const raw = max * upper / 100 - other;
        // Armor weights are represented in tenths. Frame upper bounds are
        // exclusive; a user-defined maximum is inclusive.
        return inclusive ? Math.floor(raw * 10 + 1e-8) / 10 : (Math.ceil(raw * 10 - 1e-8) - 1) / 10;
    }
    // Preserve the old keys so saved builds continue to import correctly.
    const frameTargets = { '33.3': { name: 'Nimble', lower: 0, upper: nimbleLimit }, '66.6': { name: 'Balanced', lower: nimbleLimit, upper: balancedLimit }, '100': { name: 'Solid', lower: balancedLimit, upper: 100 }, massive: { name: 'Massive', lower: 100, upper: Infinity } };
    function frameRange(max, other, key, customMin = 0, customMax = 100, totalWeightCap = Infinity) {
        const custom = key === 'custom';
        const f = custom ? { name: 'Custom range', lower: customMin, upper: customMax } : frameTargets[key];
        if (!f || !Number.isFinite(max) || max <= 0 || !Number.isFinite(other) || other < 0 || !Number.isFinite(f.lower) || f.lower < 0 || (custom && (!Number.isFinite(f.upper) || f.upper < f.lower)) || (!custom && Number.isNaN(f.upper)) || totalWeightCap < 0 || Number.isNaN(totalWeightCap)) {
            return { minWeight: NaN, budget: NaN };
        }
        const minWeight = Math.max(0, Math.ceil((max * f.lower / 100 - other) * 10 - 1e-8) / 10);
        let budget = Number.isFinite(f.upper) ? frameBudget(max, other, f.upper, custom) : Infinity;
        // The optional cap is total equipped weight, including weapons/other gear.
        if (Number.isFinite(totalWeightCap)) {
            budget = Math.min(budget, Math.floor((totalWeightCap - other) * 10 + 1e-8) / 10);
        }
        return { minWeight, budget };
    }
    function adjustedPoise(base, percent) {
        return base * (1 + percent / 100);
    }
    function effectSummary(items, effects) {
        const fields = { maxHpRate: 'Max HP', maxMpRate: 'Max FP', maxStaminaRate: 'Max stamina', equipWeightChangeRate: 'Equip load field', allItemWeightChangeRate: 'Item weight field', soulRate: 'Rune rate' };
        const out = [];
        for (const a of items.filter(Boolean)) {
            for (const id of new Set(a.residentSpEffectIds.filter(x => x > 0))) {
                const e = effects.get(id);
                if (!e?.decodedFields) {
                    out.push({ piece: a.name, id, missing: true });
                    continue;
                }
                for (const [key, name] of Object.entries(fields)) {
                    const v = e.decodedFields[key];
                    if (Number.isFinite(v) && Math.abs(v - 1) > 1e-6) {
                        out.push({ piece: a.name, id, key, name, rate: v });
                    }
                }
            }
        }
        return out;
    }
    function weaponWeight(w) {
        return Math.max(...w.slice(0, 3)) + Math.max(...w.slice(3, 6)) + w[6];
    }
    function meets(items, requirements = []) {
        return requirements.every(q => items.reduce((s, a) => s + q.value(a), 0) >= q.min - 1e-10);
    }
    function suggest(items, groups, locks, { budget, minWeight = 0, minPoise = 0, goal = 'balanced', requirements = [], scoreBuild = null }) {
        const evaluate = scoreBuild || (a => a.reduce((s, x) => s + score(x, goal), 0));
        const initial = evaluate(items);
        const t = totals(items);
        const out = [];
        for (let i = 0; i < 4; i++) {
            if (locks[i]) {
                continue;
            }
            const results = groups[i].map(a => {
                const next = items.slice();
                next[i] = a;
                const nt = totals(next);
                return { slot: i, items: next, score: evaluate(next), weightDelta: nt.weight - t.weight, poiseDelta: nt.poise - t.poise, weight: nt.weight, poise: nt.poise };
            }).filter(r => r.weight <= budget + 1e-8 && r.weight >= minWeight - 1e-8 && r.poise >= minPoise - 1e-8 && meets(r.items, requirements) && (!meets(items, requirements) || t.weight < minWeight - 1e-8 || t.weight > budget + 1e-8 || t.poise < minPoise - 1e-8 || r.score > initial + 1e-12)).sort((a, b) => b.score - a.score || a.weight - b.weight);
            if (results.length) {
                out.push(results[0]);
            }
        }
        return out.sort((a, b) => b.score - a.score || a.weight - b.weight);
    }
    const api = { frameTargets, frameRange, weaponWeight, suggest, meets, feasible, objectivePlan, optimizeBalanced, createBalancedSearch, slots, damage, physical, elemental, resist, weight, poise, totals, score, optimize, makeProfile, frame, frameBudget, adjustedPoise, effectSummary };
    if (typeof module !== 'undefined') {
        module.exports = api;
    }
    else {
        root.ArmorEngine = api;
    }
})(typeof self !== 'undefined' ? self : globalThis);
