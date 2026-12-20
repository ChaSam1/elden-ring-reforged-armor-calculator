/* Shared resumable worker UI, used for normal balanced and precise theorycrafting searches. */
(function () {
    let active = null;
    function controls(prefix) {
        const $ = suffix => document.getElementById(prefix + suffix);
        return { panel: $('SearchPanel'), status: $('SearchStatus'), best: $('SearchBest'), budget: $('SearchBudget'), resume: $('SearchResume'), use: $('SearchUse'), cancel: $('SearchCancel') };
    }
    function dispose() {
        if (!active) {
            return;
        }
        const a = active;
        active = null;
        a.worker.terminate();
        if (a.url) {
            URL.revokeObjectURL(a.url);
        }
        a.c.resume.disabled = a.c.use.disabled = a.c.cancel.disabled = true;
        a.onStop?.();
    }
    function cancel(reason = 'Search cancelled. No build changed.') {
        if (!active) {
            return;
        }
        const a = active;
        dispose();
        a.c.status.textContent = reason;
        a.onCancel?.(reason);
    }
    function stale() {
        return active && active.snapshot !== active.key();
    }
    function check() {
        if (stale()) {
            cancel('Build or settings changed. Search discarded; start again.');
        }
    }
    function start({ prefix, payload, key, onAccept, onStop, onCancel }) {
        cancel();
        const c = controls(prefix);
        c.panel.hidden = false;
        c.status.textContent = 'Starting balanced search…';
        c.best.textContent = 'No feasible build reported yet.';
        c.resume.disabled = c.use.disabled = true;
        c.cancel.disabled = false;
        let url = null;
        let worker;
        try {
            if (!window.Worker) {
                throw Error('Background workers are unavailable in this browser.');
            }
            if (window.ARMOR_WORKER_SOURCE) {
                url = URL.createObjectURL(new Blob([window.ARMOR_WORKER_SOURCE], { type: 'text/javascript' }));
                worker = new Worker(url);
            }
            else {
                worker = new Worker('theory-worker.js?v=1.0.1');
            }
        }
        catch (e) {
            if (url) {
                URL.revokeObjectURL(url);
            }
            c.cancel.disabled = true;
            c.status.textContent = e.message;
            onStop?.();
            onCancel?.(e.message);
            return;
        }
        const a = { c, worker, url, snapshot: key(), key, onStop, onCancel, best: null, refs: [], nodes: 0 };
        active = a;
        const limit = () => Number(c.budget.value);
        function accept(proven) {
            if (active !== a) {
                return;
            }
            if (stale()) {
                check();
                return;
            }
            const best = a.best;
            const refs = a.refs;
            dispose();
            if (!best) {
                c.status.textContent = 'No feasible build meets all selected constraints.';
                onAccept(null, refs, proven);
                return;
            }
            c.status.textContent = proven ? 'Search complete. Optimal result proven for the selected model.' : 'Best result accepted. Feasible, but optimality is not proven.';
            onAccept(best, refs, proven);
        }
        c.resume.onclick = () => {
            if (active !== a || stale()) {
                check();
                return;
            }
            c.resume.disabled = true;
            c.status.textContent = 'Continuing from ' + a.nodes.toLocaleString() + ' search nodes…';
            worker.postMessage({ type: 'balancedContinue', limit: limit() });
        };
        c.use.onclick = () => accept(false);
        c.cancel.onclick = () => {
            if (active === a) {
                cancel();
            }
        };
        worker.onmessage = e => {
            if (active !== a) {
                return;
            }
            if (stale()) {
                check();
                return;
            }
            const m = e.data;
            if (m.type === 'error') {
                cancel(m.message);
                return;
            }
            if (m.type === 'balancedPhase') {
                c.status.textContent = m.message;
                return;
            }
            if (!['balancedProgress', 'balancedPaused', 'balancedDone'].includes(m.type)) {
                return;
            }
            a.best = m.best;
            a.refs = m.refs;
            a.nodes = m.nodes;
            c.use.disabled = !m.best;
            c.resume.disabled = m.type !== 'balancedPaused';
            c.best.textContent = m.best ? 'Best feasible: ' + m.best.ids.map(id => byId.get(id)?.name || 'Empty').join(' / ') : 'No feasible build reported yet.';
            c.status.textContent = `${m.nodes.toLocaleString()} search nodes · ${m.type === 'balancedPaused' ? 'Paused; continue or use the best result.' : 'Searching…'} Optimality not yet proven.`;
            if (m.type === 'balancedDone') {
                accept(true);
            }
        };
        worker.onerror = e => {
            if (active === a) {
                cancel('Background search failed: ' + (e.message || 'worker unavailable'));
            }
        };
        worker.postMessage({ type: 'balancedStart', payload, limit: limit() });
    }
    window.ArmorBalancedUI = { start, cancel, check, isActive: () => !!active };
    // Check snapshots when edits happen, including programmatic loads through render().
    document.addEventListener('input', () => queueMicrotask(check));
    document.addEventListener('change', () => queueMicrotask(check));
    document.addEventListener('click', () => queueMicrotask(check));
})();
