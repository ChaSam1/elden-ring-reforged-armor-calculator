/* Hosted worker; offline build embeds the same engine scripts into a Blob. */
if (typeof ArmorTheoryEngine === 'undefined') {
    importScripts('engine.js?v=1.0.1', 'theory-engine.js?v=1.0.1');
}
let job = null;
function sendState(type, s) {
    self.postMessage({ type, nodes: s.nodes, visited: s.visited, best: s.best ? { ids: s.best.items.map(x => x.id), score: s.best.score } : null, refs: job.refs });
}
function batch(limit) {
    if (!job || job.running || !Number.isSafeInteger(limit) || limit < 1) {
        return;
    }
    job.running = true;
    let left = limit;
    function tick() {
        try {
            const step = Math.min(left, 50000);
            const s = job.search.step(step);
            left -= step;
            const type = s.done ? 'balancedDone' : left <= 0 ? 'balancedPaused' : 'balancedProgress';
            sendState(type, s);
            if (s.done || left <= 0) {
                job.running = false;
                return;
            }
            setTimeout(tick, 0);
        }
        catch (error) {
            self.postMessage({ type: 'error', message: error.message });
            job = null;
        }
    }
    tick();
}
self.onmessage = e => {
    try {
        const p = e.data;
        if (p.type === 'balancedContinue') {
            batch(p.limit);
            return;
        }
        if (p.type === 'balancedStart') {
            const { groups, limits, objectives, thresholds } = p.payload;
            const opts = { ...limits, requirements: thresholds.map((min, i) => ({ min, value: a => a.r[i] })) };
            const os = objectives.map((o, i) => ({ ...o, fn: a => a.v[i] }));
            self.postMessage({ type: 'balancedPhase', message: 'Calculating exact feasible objective ranges…' });
            const plan = ArmorEngine.objectivePlan(groups, opts, os);
            if (!plan) {
                self.postMessage({ type: 'balancedDone', nodes: 0, visited: 0, best: null, refs: [] });
                return;
            }
            self.postMessage({ type: 'balancedPhase', message: 'Preparing candidate bounds and initial feasible builds…' });
            job = { search: ArmorEngine.createBalancedSearch(groups, opts, plan), refs: plan.refs.map(({ label, weight, lo, hi }) => ({ label, weight, lo, hi })), running: false };
            batch(p.limit);
            return;
        }
        const result = ArmorTheoryEngine.explore(p, (done, total) => self.postMessage({ type: 'progress', done, total }));
        self.postMessage({ type: 'result', result });
    }
    catch (error) {
        self.postMessage({ type: 'error', message: error.message });
    }
};
