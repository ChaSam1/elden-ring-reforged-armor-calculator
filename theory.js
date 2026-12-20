/* Optional theorycrafting workspace. Standard optimizer remains unchanged when disabled. */
(function () {
    const T = id => document.getElementById(id);
    const baseStats = [...E.damage.filter(k => k !== 'standard'), ...E.resist];
    const statKeys = [...baseStats, ...baseStats.map(k => 'max:' + k), 'max:poise', 'max:weight'];
    const state = { enabled: false, mode: 'explore', thresholds: {}, ownedOnly: false, excludePenalty: false, excludeIds: [], ownedIds: [], includeSets: [], excludeSets: [] };
    let worker = null;
    let workerURL = null;
    let timer = null;
    let results = [];
    let resultKey = null;
    let plotRefs = [];
    let books = [];
    let bookStorage = true;
    const bookKey = 'err-armor-library-v1';
    const isId = id => Number.isInteger(id) && byId.has(id);
    const setIds = new Set(D.sets.map(s => s.id));
    const copy = x => JSON.parse(JSON.stringify(x));
    function validate(raw) {
        const x = raw ?? {};
        const defaults = { enabled: false, mode: 'explore', thresholds: {}, ownedOnly: false, excludePenalty: false, excludeIds: [], ownedIds: [], includeSets: [], excludeSets: [] };
        const out = Object.fromEntries(Object.entries(defaults).map(([k, v]) => [k, x[k] ?? v]));
        if (typeof out.enabled !== 'boolean' || !['explore', 'quick', 'precise'].includes(out.mode) || typeof out.ownedOnly !== 'boolean' || typeof out.excludePenalty !== 'boolean' || !out.thresholds || typeof out.thresholds !== 'object' || Array.isArray(out.thresholds)) {
            throw Error('Invalid theorycrafting settings.');
        }
        for (const [k, v] of Object.entries(out.thresholds)) {
            if (!statKeys.includes(k) || !Number.isFinite(v) || v < 0 || (E.damage.includes(k.replace(/^max:/, '')) ? v >= 100 : v > 100000)) {
                throw Error('Invalid stat requirement.');
            }
        }
        for (const key of ['excludeIds', 'ownedIds', 'includeSets', 'excludeSets']) {
            if (!Array.isArray(out[key]) || out[key].some(id => !(key.endsWith('Sets') ? setIds.has(id) : isId(id)))) {
                throw Error('Invalid armor collection filter.');
            }
            out[key] = [...new Set(out[key])];
        }
        return out;
    }
    function key() {
        return JSON.stringify(buildData());
    }
    function invalidate() {
        window.ArmorBalancedUI?.check();
        stop();
        results = [];
        resultKey = null;
        performancePlan = null;
        renderPerformance(items());
        T('theoryResults').innerHTML = '';
        T('theoryPlot').hidden = true;
        T('theoryStatus').textContent = 'Settings changed. Run a new search.';
    }
    function stop() {
        if (worker) {
            worker.terminate();
        }
        worker = null;
        if (workerURL) {
            URL.revokeObjectURL(workerURL);
        }
        workerURL = null;
        clearTimeout(timer);
        T('theoryRun').disabled = false;
        T('theoryCancel').disabled = true;
    }
    function sync() {
        T('theoryEnabled').checked = state.enabled;
        T('theoryPanel').hidden = !state.enabled;
        T('theoryMode').value = state.mode;
        T('theoryOwnedOnly').checked = state.ownedOnly;
        T('theoryPenalty').checked = state.excludePenalty;
        for (const k of statKeys) {
            T('theory_' + k).value = state.thresholds[k] ?? '';
        }
        renderCollections();
    }
    function setMembers(ids) {
        return new Set(D.sets.filter(s => ids.includes(s.id)).flatMap(s => Object.values(s.slots).flat()));
    }
    function penalty(a) {
        return P.records(a, PD).some(r => PD.metrics[r.metric].direction * Math.log(r.rate) < -1e-12);
    }
    function allows(a) {
        if (!state.enabled || !a) {
            return true;
        }
        return !state.excludeIds.includes(a.id) && (!state.ownedOnly || state.ownedIds.includes(a.id)) && (!state.excludePenalty || !penalty(a)) && (!state.includeSets.length || setMembers(state.includeSets).has(a.id)) && !setMembers(state.excludeSets).has(a.id);
    }
    function requirements() {
        if (!state.enabled) {
            return [];
        }
        return Object.entries(state.thresholds).map(([key, v]) => {
            const max = key.startsWith('max:');
            const k = key.replace(/^max:/, '');
            const direction = max ? -1 : 1;
            return { name: key, min: direction * (E.damage.includes(k) ? -Math.log1p(-v / 100) : v), value: a => direction * (k === 'weight' ? E.weight(a) / 10 : E.score(a, k)) };
        });
    }
    function renderCollections() {
        const names = ids => ids.map(id => byId.get(id)?.name).filter(Boolean);
        T('theoryCollections').textContent = `Owned: ${state.ownedIds.length} · Excluded: ${state.excludeIds.length} · Included sets: ${state.includeSets.length} · Excluded sets: ${state.excludeSets.length}`;
        T('theoryCollectionList').innerHTML = [['Owned', names(state.ownedIds)], ['Excluded', names(state.excludeIds)], ['Included sets', D.sets.filter(s => state.includeSets.includes(s.id)).map(s => s.name)], ['Excluded sets', D.sets.filter(s => state.excludeSets.includes(s.id)).map(s => s.name)]].map(([n, x]) => `<div><b>${n}:</b> ${esc(x.join(', ') || 'None')}</div>`).join('');
    }
    function mutateList(k, id, add) {
        if (id === '' || id == null) {
            return;
        }
        state[k] = add ? [...new Set([...state[k], id])] : state[k].filter(x => x !== id);
        invalidate();
        renderCollections();
    }
    function payload() {
        const l = limits();
        const a = items();
        const mode = T('optMode').value;
        const slot = Number(T('optSlot').value);
        if (!l.valid || l.budget < l.minWeight) {
            throw Error('Invalid or impossible equipment load.');
        }
        if (mode === 'suggest') {
            throw Error('Explore alternatives supports entire-set or selected-slot optimization. Use the regular Optimize button for replacement suggestions.');
        }
        if (mode === 'slot' && locked[slot]) {
            throw Error('Target slot is locked.');
        }
        const fixed = slots.map((_, i) => locked[i] || mode === 'slot' && i !== slot);
        if (a.some((x, i) => fixed[i] && (!allowed(x) || !allows(x)))) {
            throw Error('Fixed armor is excluded by a content or collection filter.');
        }
        const adv = advancedOptions(multi.enabled && multi.base === 0 ? 'balanced' : goalValue());
        const req = [...adv.requirements, ...requirements()];
        const os = adv.objectives.length ? adv.objectives : [{ label: T('goal').selectedOptions[0].textContent, weight: 100, fn: x => E.score(x, adv.goal) }];
        if (os.length === 1 && state.mode === 'explore') {
            os.push({ label: 'Weight efficiency', weight: 25, fn: x => -E.weight(x) });
        }
        const gs = slots.map((s, i) => fixed[i] ? [a[i]] : [...(T('allowEmpty').checked ? [null] : []), ...candidates(s).filter(allows)]);
        if (gs.some(g => !g.length)) {
            throw Error('No candidates in at least one slot. Review collection filters.');
        }
        return { groups: gs.map(g => g.map(x => ({ id: x?.id ?? null, weight: E.weight(x) / 10, poiseBase: E.poise(x), v: os.map(o => o.fn(x)), r: req.map(q => q.value(x)), s: E.score(x, adv.goal) }))), limits: { budget: l.budget, minWeight: l.minWeight, minPoise: l.minPoise }, objectives: os.map(({ label, weight }) => ({ label, weight })), thresholds: req.map(q => q.min), mode: state.mode, strategy: multi.enabled ? multi.strategy : 'combined' };
    }
    function show(result) {
        results = result.candidates;
        resultKey = key();
        plotRefs = result.refs;
        T('theoryPlot').hidden = !(results.length > 1 && plotRefs.length > 1);
        T('theoryX').innerHTML = T('theoryY').innerHTML = options(plotRefs.map((r, i) => [i, r.label]));
        T('theoryY').value = '1';
        renderPlot();
        T('theoryStatus').textContent = results.length ? `${results.length} ${result.sampled ? 'sampled efficient alternative(s), not a complete Pareto frontier' : result.approximate ? 'approximate result(s); optimality not proven' : 'precise result(s)'}; current build unchanged.` : result.approximate ? 'No result in reduced search. Try Precise.' : 'No feasible build found.';
        T('theoryResults').innerHTML = results.map((c, i) => {
            const a = c.ids.map(id => byId.get(id) || null);
            const t = E.totals(a);
            return `<article id="theoryResult${i}" class="theory-card"><h4>${esc(c.reasons.join(' · '))}</h4><div class="compare-icons">${a.map(x => icon(x)).join('')}</div><p>${esc(a.map(x => x?.name || 'Empty').join(' / '))}</p><p class="small">${fmt(t.weight)} weight · ${t.poise} base poise</p>${result.refs.map((r, j) => {
                const f = r.hi - r.lo > 1e-12 ? Math.max(0, Math.min(1, (c.values[j] - r.lo) / (r.hi - r.lo))) : r.hi > 0 ? 1 : 0;
                return `<div class="objective-row"><span>${esc(r.label)}</span><strong>${r.hi === 0 && r.lo === 0 ? 'No benefit' : fmt(f * 100, 1) + '%'}</strong><div class="track"><div class="fill" style="width:${f * 100}%"></div></div></div>`;
            }).join('')}<details><summary>Passive effects and verification</summary>${passiveDetails(a)}</details><button class="secondary" data-theory-apply="${i}">Apply build</button> <button class="secondary" data-theory-save="${i}">Save to library</button></article>`;
        }).join('');
    }
    function renderPlot() {
        if (T('theoryPlot').hidden) {
            return;
        }
        const x = Number(T('theoryX').value);
        const y = Number(T('theoryY').value);
        const fraction = (c, i) => {
            const r = plotRefs[i];
            return r.hi - r.lo > 1e-12 ? Math.max(0, Math.min(1, (c.values[i] - r.lo) / (r.hi - r.lo))) : r.hi > 0 ? 1 : 0;
        };
        const ticks = [0, .25, .5, .75, 1];
        T('theoryScatter').innerHTML = `<svg viewBox="0 0 340 240" role="img" aria-label="Sampled objective trade-offs; individual alternatives listed below"><g fill="none" stroke="currentColor" opacity=".2">${ticks.map(t => `<path d="M42 ${204 - t * 180}H324 M${42 + t * 282} 24V204"/>`).join('')}</g><g fill="currentColor" font-size="10">${ticks.map(t => `<text x="33" y="${208 - t * 180}" text-anchor="end">${100 * t}%</text><text x="${42 + t * 282}" y="220" text-anchor="middle">${100 * t}%</text>`).join('')}</g>${results.map((c, i) => `<g><circle cx="${42 + fraction(c, x) * 282}" cy="${204 - fraction(c, y) * 180}" r="7" fill="#c9ac76" stroke="#151815" stroke-width="1.5"><title>${esc('Alternative ' + (i + 1) + ': ' + c.reasons.join(' / '))}</title></circle><text x="${42 + fraction(c, x) * 282}" y="${207 - fraction(c, y) * 180}" text-anchor="middle" fill="#151815" font-size="8">${i + 1}</text></g>`).join('')}</svg>`;
    }
    function passiveDetails(a) {
        const rows = P.summary(a, PD).filter(m => m.pieces).map(m => `<div>${esc(m.label)}: ${fmt((m.rate - 1) * 100, 2)}% · ${esc(P.labels[m.verification])}${m.direction * Math.log(m.rate) < 0 ? ' · penalty' : ''}${m.scope ? ' · ' + esc(m.scope) : ''}</div>`);
        for (const [k, m] of presenceEntries) {
            const n = a.reduce((s, x) => s + presenceMatch(x, k), 0);
            if (n) {
                rows.push(`<div>${esc(m.label)}: ${n} matching · strength unverified</div>`);
            }
        }
        const details = a.filter(Boolean).flatMap(x => P.records(x, PD).map(r => {
            const m = PD.metrics[r.metric];
            const f = effects.get(r.id)?.decodedFields;
            const duration = Number.isFinite(f?.effectEndurance) && f.effectEndurance > 0 ? ' · raw duration field ' + fmt(f.effectEndurance, 2) + ' (interpretation unverified)' : '';
            return `<div>${esc(x.name)} · ${esc(m.label)} · ${fmt((r.rate - 1) * 100, 2)}% · ID ${r.id} · ${esc(r.condition ? 'Trigger: ' + r.condition : 'Activation not independently verified')}${duration}</div>`;
        }));
        return (rows.join('') || '<p>No mapped effects.</p>') + (details.length ? '<details><summary>Individual rates, conditions and source IDs</summary>' + details.join('') + '</details>' : '');
    }
    function run() {
        window.ArmorBalancedUI?.cancel();
        stop();
        results = [];
        T('theoryPlot').hidden = true;
        T('theoryResults').innerHTML = '';
        try {
            const data = payload();
            const snapshot = key();
            if (data.mode === 'precise' && data.strategy === 'balanced') {
                T('theoryRun').disabled = true;
                T('theoryCancel').disabled = false;
                T('theoryStatus').textContent = 'Precise balanced search running; current build unchanged.';
                ArmorBalancedUI.start({ prefix: 'theoryBalanced', payload: data, key, onStop: () => {
                        T('theoryRun').disabled = false;
                        T('theoryCancel').disabled = true;
                    }, onCancel: message => {
                        T('theoryStatus').textContent = message;
                    }, onAccept: (best, refs, proven) => {
                        const candidates = best ? [{ ids: best.ids, values: data.objectives.map((_, i) => best.ids.reduce((sum, id, slot) => sum + data.groups[slot].find(x => x.id === id).v[i], 0)), reasons: [proven ? 'Balanced objectives (optimal)' : 'Best feasible so far (not proven optimal)'], utility: best.score }] : [];
                        show({ candidates, refs, approximate: !proven, sampled: false });
                        if (!proven) {
                            T('theoryStatus').textContent = 'Best feasible result so far; optimality not proven. Current build unchanged.';
                        }
                    } });
                return;
            }
            if (!window.Worker) {
                throw Error('This browser does not support background workers. Use the standard optimizer.');
            }
            if (window.ARMOR_WORKER_SOURCE) {
                workerURL = URL.createObjectURL(new Blob([window.ARMOR_WORKER_SOURCE], { type: 'text/javascript' }));
                worker = new Worker(workerURL);
            }
            else {
                worker = new Worker('theory-worker.js?v=1.0.1');
            }
            T('theoryRun').disabled = true;
            T('theoryCancel').disabled = false;
            T('theoryStatus').textContent = 'Searching feasible builds…';
            worker.onmessage = e => {
                const m = e.data;
                if (m.type === 'progress') {
                    T('theoryStatus').textContent = `Search phase ${m.done} of ${m.total} complete…`;
                    return;
                }
                stop();
                if (snapshot !== key()) {
                    T('theoryStatus').textContent = 'Settings changed during search; result discarded.';
                    return;
                }
                if (m.type === 'error') {
                    T('theoryStatus').textContent = m.message;
                    return;
                }
                show(m.result);
            };
            worker.onerror = e => {
                stop();
                T('theoryStatus').textContent = 'Worker failed: ' + (e.message || 'try hosted site or regular optimizer.');
            };
            worker.postMessage(data);
        }
        catch (e) {
            stop();
            T('theoryStatus').textContent = e.message;
        }
    }
    function checkResult(i) {
        if (resultKey !== key() || !results[i]) {
            throw Error('Build or settings changed. Run the search again.');
        }
        return results[i].ids.map(id => byId.get(id) || null);
    }
    function persistBooks() {
        try {
            localStorage.setItem(bookKey, JSON.stringify(books));
            bookStorage = true;
        }
        catch {
            bookStorage = false;
        }
        renderBooks();
    }
    function renderBooks() {
        T('libraryStatus').textContent = bookStorage ? `${books.length} saved build(s) in this browser.` : 'Browser storage unavailable; export your collection to keep it.';
        T('libraryRows').innerHTML = books.map((b, i) => {
            const a = b.build.selected.map(id => byId.get(id) || null);
            const t = E.totals(a);
            return `<div class="theory-card"><label><input type="checkbox" data-compare="${i}"> Compare</label><strong>${b.favorite ? '★ ' : ''}${esc(b.name)}</strong><div class="small">${fmt(t.weight)} weight · ${t.poise} poise</div><div class="actions"><button class="mini" data-book="load" data-i="${i}">Load</button><button class="mini" data-book="duplicate" data-i="${i}">Duplicate</button><button class="mini" data-book="rename" data-i="${i}">Rename</button><button class="mini" data-book="share" data-i="${i}">Copy share link/code</button><button class="mini" data-book="favorite" data-i="${i}">Favorite</button><button class="mini" data-book="delete" data-i="${i}">Delete</button></div></div>`;
        }).join('');
        T('libraryCompare').innerHTML = '';
    }
    function saveBook(build, name) {
        if (books.length >= 100) {
            throw Error('Library limit: 100 builds. Export and remove some first.');
        }
        books.push({ name: String(name || 'Build ' + (books.length + 1)).slice(0, 100), favorite: false, build: copy(build) });
        persistBooks();
    }
    function validBook(b) {
        if (!b || typeof b.name !== 'string' || !b.build || b.build.v !== 1 || !Array.isArray(b.build.selected) || b.build.selected.length !== 4 || b.build.selected.some((id, i) => id !== null && byId.get(id)?.slot !== slots[i]) || !Array.isArray(b.build.locked) || b.build.locked.length !== 4 || b.build.locked.some(v => typeof v !== 'boolean')) {
            throw Error('Invalid saved build.');
        }
        validateMulti(b.build.multi);
        validate(b.build.theory);
        return { name: b.name.slice(0, 100), favorite: !!b.favorite, build: copy(b.build) };
    }
    function compareBooks() {
        const chosen = [...T('libraryRows').querySelectorAll('[data-compare]:checked')].map(e => books[Number(e.dataset.compare)]);
        if (chosen.length < 2 || chosen.length > 4) {
            T('libraryCompare').textContent = 'Select two to four builds.';
            return;
        }
        const arrays = chosen.map(b => b.build.selected.map(id => byId.get(id) || null));
        const tot = arrays.map(E.totals);
        const rows = [['Weight', ...tot.map(x => fmt(x.weight))], ['Base poise', ...tot.map(x => x.poise)], ...E.damage.filter(k => k !== 'standard').map(k => [label(k), ...tot.map(x => fmt(x.negation[k], 2) + '%')]), ...E.resist.map(k => [cap(k), ...tot.map(x => x.resistance[k])])];
        for (const [k, m] of Object.entries(PD.metrics)) {
            const ss = arrays.map(a => P.summary(a, PD).find(x => x.key === k));
            if (ss.some(x => x.pieces)) {
                rows.push([m.label, ...ss.map(x => x.pieces ? fmt((x.rate - 1) * 100, 2) + '% · ' + P.labels[x.verification] : 'Not mapped')]);
            }
        }
        for (const [k, m] of presenceEntries) {
            const c = arrays.map(a => a.reduce((s, x) => s + presenceMatch(x, k), 0));
            if (c.some(Boolean)) {
                rows.push([m.label, ...c.map(x => x + ' matching')]);
            }
        }
        T('libraryCompare').innerHTML = '<div class="table-wrap"><table><thead><tr><th>Stat</th>' + chosen.map(b => `<th>${esc(b.name)}</th>`).join('') + '</tr></thead><tbody>' + rows.map(row => '<tr>' + row.map(x => `<td>${esc(x)}</td>`).join('') + '</tr>').join('') + '</tbody></table></div>';
    }
    function downloadJSON(obj, name) {
        const u = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }));
        const a = document.createElement('a');
        a.href = u;
        a.download = name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(u), 1000);
    }
    function exportBuildMaker() {
        const l = limits();
        if (!l.valid) {
            throw Error('Enter valid equipment settings first.');
        }
        const a = items();
        const t = E.totals(a);
        downloadJSON({ schema: 'err.armor-build', schemaVersion: 1, modVersion: '2.3.10.1', calculatorVersion: '1.0.1', equipment: a.map((x, i) => ({ slot: slots[i], id: x?.id ?? null, name: x?.name ?? null })), effectiveMaxLoad: l.max, otherEquipmentWeight: l.other, frame: E.frame((l.other + t.weight) / l.max * 100), targetFrame: l.frame, armorTotals: t, passives: P.summary(a, PD).filter(m => m.pieces), countOnlyEffects: presenceEntries.map(([k, m]) => ({ id: k, label: m.label, pieces: a.reduce((s, x) => s + presenceMatch(x, k), 0) })).filter(m => m.pieces), build: buildData() }, 'reforged-armor-build.json');
    }
    function guard(fn) {
        try {
            fn();
        }
        catch (e) {
            T('libraryStatus').textContent = e.message;
        }
    }
    const statField = key => {
        const max = key.startsWith('max:');
        const k = key.replace(/^max:/, '');
        const damage = E.damage.includes(k);
        return `<label>${max ? 'Max' : 'Min'} ${esc(k === 'poise' ? 'base poise' : k === 'weight' ? 'armor weight' : label(k) + ' ' + (damage ? 'negation (%)' : 'resistance'))}<input id="theory_${key}" type="number" min="0" max="${damage ? 99.99 : 100000}" step="${damage ? .01 : k === 'weight' ? .1 : 1}" placeholder="Any"></label>`;
    };
    T('theoryStats').innerHTML = baseStats.map(statField).join('');
    T('theoryMaxStats').innerHTML = statKeys.filter(k => k.startsWith('max:')).map(statField).join('');
    for (const k of statKeys) {
        T('theory_' + k).onchange = e => {
            const v = e.target.value;
            if (v === '') {
                delete state.thresholds[k];
            }
            else if (e.target.validity.valid) {
                state.thresholds[k] = Number(v);
            }
            else {
                e.target.value = state.thresholds[k] ?? '';
                return;
            }
            invalidate();
        };
    }
    T('theoryPiece').innerHTML = options([['', 'Choose armor…'], ...D.armor.slice().sort((a, b) => a.name.localeCompare(b.name)).map(a => [a.id, a.name])]);
    enhancePassiveSelect(T('theoryPiece'), () => '');
    T('theorySet').innerHTML = options([['', 'Choose set…'], ...D.sets.slice().sort((a, b) => a.name.localeCompare(b.name)).map(s => [s.id, s.name])]);
    enhancePassiveSelect(T('theorySet'), () => '');
    T('theoryEnabled').onchange = e => {
        state.enabled = e.target.checked;
        sync();
        invalidate();
    };
    T('theoryMode').onchange = e => {
        state.mode = e.target.value;
        invalidate();
    };
    T('theoryOwnedOnly').onchange = e => {
        state.ownedOnly = e.target.checked;
        invalidate();
    };
    T('theoryPenalty').onchange = e => {
        state.excludePenalty = e.target.checked;
        invalidate();
    };
    T('theoryPanel').addEventListener('click', e => {
        const b = e.target.closest('[data-collection]');
        if (b) {
            const k = b.dataset.collection;
            if (k === 'ownedSet') {
                const ids = setMembers([T('theorySet').value]);
                if (!ids.size) {
                    return;
                }
                state.ownedIds = b.dataset.action === 'add' ? [...new Set([...state.ownedIds, ...ids])] : state.ownedIds.filter(id => !ids.has(id));
                invalidate();
                renderCollections();
                return;
            }
            const id = k.endsWith('Sets') ? T('theorySet').value : Number(T('theoryPiece').value);
            if (k.endsWith('Sets') ? !setIds.has(id) : !isId(id)) {
                return;
            }
            mutateList(k, id, b.dataset.action === 'add');
        }
    });
    T('theoryX').onchange = renderPlot;
    T('theoryY').onchange = renderPlot;
    T('theoryRun').onclick = run;
    T('theoryCancel').onclick = () => {
        window.ArmorBalancedUI?.cancel();
        stop();
        T('theoryStatus').textContent = 'Search cancelled. No build changed.';
    };
    T('theoryResults').onclick = e => {
        const b = e.target.closest('[data-theory-apply],[data-theory-save]');
        if (!b) {
            return;
        }
        try {
            const a = checkResult(Number(b.dataset.theoryApply ?? b.dataset.theorySave));
            if (b.dataset.theoryApply !== undefined) {
                applyResult({ items: a }, 'Theorycrafting alternative applied.');
                invalidate();
            }
            else {
                saveBook({ ...buildData(), selected: a.map(x => x?.id ?? null) }, T('libraryName').value || 'Theorycrafting alternative');
            }
        }
        catch (err) {
            T('theoryStatus').textContent = err.message;
        }
    };
    try {
        const x = JSON.parse(localStorage.getItem(bookKey) || '[]');
        if (Array.isArray(x)) {
            books = x.slice(0, 100).map(validBook);
        }
    }
    catch {
        bookStorage = false;
    }
    T('librarySave').onclick = () => guard(() => saveBook(buildData(), T('libraryName').value));
    T('libraryRows').onclick = e => {
        const b = e.target.closest('[data-book]');
        if (!b) {
            return;
        }
        guard(() => {
            const i = Number(b.dataset.i);
            const x = books[i];
            if (b.dataset.book === 'load') {
                loadBuild(copy(x.build));
                return;
            }
            if (b.dataset.book === 'duplicate') {
                saveBook(x.build, x.name + ' copy');
                return;
            }
            if (b.dataset.book === 'rename') {
                const n = prompt('Build name', x.name);
                if (n === null) {
                    return;
                }
                x.name = n.trim().slice(0, 100) || x.name;
            }
            if (b.dataset.book === 'share') {
                const code = btoa(unescape(encodeURIComponent(JSON.stringify(x.build))));
                let value = code;
                if (/^https?:$/.test(location.protocol)) {
                    const u = new URL(location.href);
                    u.hash = 'build=' + encodeURIComponent(code);
                    value = u.href;
                }
                const field = T('libraryShare');
                field.hidden = false;
                field.value = value;
                field.select();
                if (navigator.clipboard?.writeText) {
                    navigator.clipboard.writeText(value).then(() => T('libraryStatus').textContent = 'Share link/code copied.').catch(() => T('libraryStatus').textContent = 'Copy the selected share link/code.');
                }
                return;
            }
            if (b.dataset.book === 'favorite') {
                x.favorite = !x.favorite;
            }
            if (b.dataset.book === 'delete' && !confirm('Delete ' + x.name + '?')) {
                return;
            }
            else if (b.dataset.book === 'delete') {
                books.splice(i, 1);
            }
            persistBooks();
        });
    };
    T('libraryCompareButton').onclick = compareBooks;
    T('libraryExport').onclick = () => downloadJSON({ schema: 'err.armor-library', version: 1, builds: books }, 'reforged-armor-library.json');
    T('libraryImport').onchange = async (e) => {
        try {
            const f = e.target.files[0];
            if (!f) {
                return;
            }
            if (f.size > 5e6) {
                throw Error('Library file too large.');
            }
            const x = JSON.parse(await f.text());
            if (x.schema !== 'err.armor-library' || x.version !== 1 || !Array.isArray(x.builds) || books.length + x.builds.length > 100) {
                throw Error('Invalid or oversized library.');
            }
            const next = x.builds.map(validBook);
            books.push(...next);
            persistBooks();
        }
        catch (err) {
            T('libraryStatus').textContent = err.message;
        }
        finally {
            e.target.value = '';
        }
    };
    T('buildMakerExport').onclick = () => guard(exportBuildMaker);
    window.ArmorTheory = { allows, requirements, get: () => copy(state), validate, load: x => {
            Object.assign(state, validate(x));
            sync();
            invalidate();
        }, invalidate };
    sync();
    renderBooks();
    loadInitialShare();
})();
