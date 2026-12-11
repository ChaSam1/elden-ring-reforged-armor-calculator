/* Serializable search adapter: functions are evaluated on the UI thread once. */
(function (root) {
    const E = typeof module !== 'undefined' ? require('./engine') : root.ArmorEngine;
    const sum = (items, i) => items.reduce((s, a) => s + a.v[i], 0);
    function explore(payload, progress = () => {
    }) {
        const { groups, limits, objectives, thresholds, mode, strategy } = payload;
        const opts = { ...limits, requirements: thresholds.map((min, i) => ({ min, value: a => a.r[i] })) };
        const os = objectives.map((o, i) => ({ ...o, fn: a => a.v[i] }));
        const weighted = a => a.s;
        let g = groups;
        if (mode === 'quick') {
            g = groups.map(list => {
                if (list.length <= 24) {
                    return list;
                }
                const keep = new Set();
                const pick = (fn, n = 8) => list.slice().sort((a, b) => fn(b) - fn(a)).slice(0, n).forEach(a => keep.add(a));
                pick(weighted, 16);
                for (const o of os) {
                    pick(o.fn);
                }
                for (const r of opts.requirements) {
                    pick(r.value);
                }
                pick(a => -E.weight(a));
                pick(E.weight);
                pick(E.poise);
                return [...keep];
            });
        }
        const plan = E.objectivePlan(g, opts, os);
        if (!plan) {
            return { candidates: [], refs: [], approximate: mode === 'quick' };
        }
        const candidates = new Map();
        function add(result, reason) {
            if (!result || !E.feasible(result.items, opts)) {
                return;
            }
            const ids = result.items.map(a => a.id);
            const key = JSON.stringify(ids);
            const values = os.map((_, i) => sum(result.items, i));
            const old = candidates.get(key);
            if (old) {
                old.reasons.push(reason);
                return;
            }
            candidates.set(key, { ids, values, weight: result.items.reduce((s, a) => s + E.weight(a), 0) / 10, reasons: [reason], utility: plan.scoreBuild(result.items) });
        }
        const max = E.optimize(g, { ...opts, goal: weighted });
        add(max, 'Combined score');
        if (strategy === 'balanced' || mode === 'explore') {
            if (mode === 'precise') {
                add(E.optimizeBalanced(g, opts, plan), 'Balanced objectives');
            }
            else {
                const search = E.createBalancedSearch(g, opts, plan);
                const partial = search.step(1000000);
                add(partial.best, 'Balanced objectives');
            }
        }
        progress(1, mode === 'explore' ? os.length + 2 : 1);
        if (mode === 'explore') {
            for (let i = 0; i < os.length; i++) {
                add(E.optimize(g, { ...opts, goal: os[i].fn }), 'Focus: ' + os[i].label);
                progress(i + 2, os.length + 2);
            }
            // Positive weight sweeps; representative supported solutions, not a complete frontier.
            const scales = plan.refs.map(r => Math.max(1e-12, r.hi - r.lo));
            for (let i = 0; i < os.length; i++) {
                for (const boost of [2, 5]) {
                    add(E.optimize(g, { ...opts, goal: a => os.reduce((s, o, j) => s + (o.weight || 1) * (j === i ? boost : 1) * a.v[j] / scales[j], 0) }), 'Trade-off: ' + os[i].label);
                }
            }
            add(E.optimize(g, { ...opts, goal: a => -E.weight(a) }), 'Weight efficient');
            progress(os.length + 2, os.length + 2);
        }
        let out = [...candidates.values()];
        if (mode === 'precise' || mode === 'quick') {
            const wanted = strategy === 'balanced' ? 'Balanced objectives' : 'Combined score';
            out = out.filter(c => c.reasons.includes(wanted));
        }
        else {
            out = out.filter(a => !out.some(b => a !== b && b.values.every((v, i) => v >= a.values[i] - 1e-10) && b.weight <= a.weight + 1e-10 && (b.values.some((v, i) => v > a.values[i] + 1e-10) || b.weight < a.weight - 1e-10)));
        }
        return { candidates: out.sort((a, b) => b.utility - a.utility || a.weight - b.weight), refs: plan.refs.map(({ label, lo, hi }) => ({ label, lo, hi })), approximate: mode === 'quick', sampled: mode === 'explore' };
    }
    const api = { explore };
    if (typeof module !== 'undefined') {
        module.exports = api;
    }
    else {
        root.ArmorTheoryEngine = api;
    }
})(typeof self !== 'undefined' ? self : globalThis);
