'use strict';
const E = ArmorEngine;
const D = ARMOR_DATA;
const $ = id => document.getElementById(id);
const byId = new Map(D.armor.map(a => [a.id, a]));
const effects = new Map(D.effects.map(a => [a.id, a]));
const slots = E.slots;
const cap = s => s[0].toUpperCase() + s.slice(1);
const label = k => k === 'standard' ? 'True Damage' : cap(k);
const fmt = (x, n = 1) => Number(x).toFixed(n);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const options = (arr) => arr.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('');
const bySlot = Object.fromEntries(slots.map(s => [s, D.armor.filter(a => a.slot === s).sort((a, b) => a.name.localeCompare(b.name))]));
// Each index corresponds to head, chest, arms or legs.
let selected = [null, null, null, null];
let locked = [false, false, false, false];
let active = 0;
let baseline = null;
let page = 0;
const pageSize = 20;
const P = ArmorPassives;
const PD = ARMOR_PASSIVES;
const PC = ARMOR_PASSIVE_CATALOG;
const presenceEntries = Object.entries(PC.metrics).sort((a, b) => a[1].label.localeCompare(b[1].label));
const presenceMatch = (a, key) => a && PC.entries[a.id]?.includes(key) ? 1 : 0;
const presenceLabels = a => (PC.entries[a?.id] || []).filter(k => !passiveAliases[k] || !P.records(a, PD).some(r => r.metric === passiveAliases[k])).map(k => PC.metrics[k].label);
// Reviewed aliases: same gameplay effect, different coverage. Keep both source tables intact.
const passiveAliases = Object.freeze({ messmer_flame_presence: 'messmer_flame', elemental_def: 'elemental_flat_def', unarmed: 'unarmed_damage', throwing_pot: 'pot_damage', divine_bird: 'divine_bird_damage', miquella: 'miquella_damage', envoy: 'envoy_damage', hefty_pot: 'hefty_pot_damage', fire_knight_skill: 'fire_knight_damage', guard_feint: 'guard_feint_damage', physical_def: 'physical_flat_def', divine_beast_storm: 'storm' });
const linkedPresence = key => Object.keys(passiveAliases).filter(k => passiveAliases[k] === key);
const hasMethods = key => linkedPresence(key).length > 0;
const aliasKey = key => key?.startsWith('effect:') ? passiveAliases[key.slice(7)] || null : null;
const numericMatch = (a, key) => {
    const rows = P.records(a, PD).filter(r => r.metric === key);
    return rows.length ? Number(PD.metrics[key].direction * Math.log(P.factor([a], key, PD)) > 1e-12) : Number(linkedPresence(key).some(k => presenceMatch(a, k)));
};
const identifiedMatch = (a, key) => P.records(a, PD).some(r => r.metric === key) || linkedPresence(key).some(k => presenceMatch(a, k));
const coverageText = key => hasMethods(key) ? `${D.armor.filter(a => P.records(a, PD).some(r => r.metric === key)).length} mapped / ${D.armor.filter(a => identifiedMatch(a, key)).length} identified` : '';
// Display-only source names derived from the same item IDs as the passive selector.
// Use a set name only when the passive is identified on at least two distinct slots.
const sourceSetGroups = D.sets.map(set => ({ name: set.name, ids: new Set(Object.values(set.slots).flat()) }));
// Display-only fallback for DLC families without curated set IDs.
const namedFamilies = new Map();
for (const a of D.armor) {
    const name = a.name.replace(/ \(Altered\)$/, '');
    const match = name.match(/^(.+) (?:Helm|Helmet|Hood|Armor|Gauntlets|Greaves|Gloves|Trousers|Boots|Robes?|Bracers|Leggings|Hat|Mask)$/);
    if (!match) {
        continue;
    }
    const group = match[1] + ' Set';
    if (!namedFamilies.has(group)) {
        namedFamilies.set(group, []);
    }
    namedFamilies.get(group).push(a);
}
for (const [name, list] of namedFamilies) {
    if (!sourceSetGroups.some(g => g.name === name) && new Set(list.map(a => a.slot)).size >= 2) {
        sourceSetGroups.push({ name, ids: new Set(list.map(a => a.id)) });
    }
}
const passiveSourceCache = new Map();
function passiveSources(value, allMapped = false) {
    const key = value.replace(/^(passive:|metric:)/, '');
    const cacheKey = key + '|' + allMapped;
    if (passiveSourceCache.has(cacheKey)) {
        return passiveSourceCache.get(cacheKey);
    }
    const presence = key.startsWith('effect:');
    const metric = presence ? null : PD.metrics[key];
    const matches = presence ? D.armor.filter(a => presenceMatch(a, key.slice(7))) : metric ? D.armor.filter(a => identifiedMatch(a, key)) : [];
    // Optimizer labels emphasize beneficial sources. Filter labels include penalties too.
    const beneficial = metric && !allMapped ? matches.filter(a => numericMatch(a, key)) : matches;
    const items = beneficial.length ? beneficial : matches;
    const remaining = new Map(items.map(a => [a.id, a]));
    const sources = [];
    const groups = sourceSetGroups.map(g => ({ ...g, items: items.filter(a => g.ids.has(a.id)) })).filter(g => new Set(g.items.map(a => a.slot)).size >= 2).sort((a, b) => b.items.length - a.items.length || a.name.localeCompare(b.name));
    for (const g of groups) {
        const covered = g.items.filter(a => remaining.has(a.id));
        if (new Set(covered.map(a => a.slot)).size < 2) {
            continue;
        }
        sources.push({ name: g.name, count: covered.length });
        for (const a of covered) {
            remaining.delete(a.id);
        }
    }
    const singles = new Map();
    for (const a of remaining.values()) {
        const name = a.name.replace(/ \(Altered\)$/, '');
        singles.set(name, (singles.get(name) || 0) + 1);
    }
    for (const [name, count] of singles) {
        sources.push({ name, count });
    }
    sources.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    const result = { names: sources.map(x => x.name), items: items.map(a => a.name), allItems: matches.map(a => a.name) };
    passiveSourceCache.set(cacheKey, result);
    return result;
}
function passiveName(value, allMapped = false) {
    const key = value.replace(/^(passive:|metric:)/, '');
    const m = key.startsWith('effect:') ? PC.metrics[key.slice(7)] : PD.metrics[key];
    if (!m) {
        return value;
    }
    // Keep the existing trigger-specific labels (already source-prefixed).
    if (key === 'effect:bloodhound_speed' || key === 'effect:marionette_speed') {
        return m.label;
    }
    const { names } = passiveSources(key, allMapped);
    if (!names.length) {
        return m.label;
    }
    const prefix = names.slice(0, 2).join(' / ') + (names.length > 2 ? ' +' + (names.length - 2) + ' more' : '');
    return prefix + ': ' + m.label;
}
function passiveSourceDetails(value) {
    const data = passiveSources(value, true);
    return data.names.length ? { title: 'Identified sources: ' + data.names.join(' / ') } : null;
}
const presenceOptions = presenceEntries.filter(([k]) => !passiveAliases[k]).map(([k]) => ['effect:' + k, passiveName('effect:' + k)]).sort((a, b) => a[1].localeCompare(b[1]));
const searchNames = new Map();
function passiveSearchText(value) {
    if (searchNames.has(value)) {
        return searchNames.get(value);
    }
    let key = value.replace(/^(passive:|metric:)/, '');
    const isPresence = key.startsWith('effect:');
    let names = [];
    if (isPresence) {
        names = D.armor.filter(a => presenceMatch(a, key.slice(7))).map(a => a.name);
    }
    else if (PD.metrics[key]) {
        names = D.armor.filter(a => identifiedMatch(a, key)).map(a => a.name);
    }
    else if (key.startsWith('tag:')) {
        names = D.armor.filter(a => a.descriptionSearchTags.includes(key.slice(4))).map(a => a.name);
    }
    else if (D.armor.some(a => a.descriptionSearchTags.includes(key))) {
        names = D.armor.filter(a => a.descriptionSearchTags.includes(key)).map(a => a.name);
    }
    const v = names.join(' ') + ' ' + passiveSources(value, true).names.join(' ') + ' ' + (isPresence ? (PC.metrics[key.slice(7)]?.search || '') : '');
    searchNames.set(value, v);
    return v;
}
function enhanceMultiSelectors() {
    for (const el of $('multiPanel').querySelectorAll('select[data-field="key"]')) {
        enhancePassiveSelect(el, passiveSearchText, passiveSourceDetails);
    }
}
const goals = [['custom', 'Custom weighted priorities'], ['balanced', 'Balanced negation'], ['physical', 'Physical negation (strike / slash / pierce)'], ['elemental', 'Elemental negation'], ...E.damage.filter(k => k !== 'standard').map(k => [k, label(k) + ' negation']), ['poise', 'Maximum base poise'], ...E.resist.map(k => [k, cap(k) + ' resistance']), ['lightest', 'Lowest weight'], ...Object.entries(PD.metrics).filter(([k, m]) => m.objective !== false).map(([k, m]) => ['passive:' + k, passiveName(k) + (m.direction < 0 ? ' (minimize)' : '')])];
$('goal').innerHTML = options(goals.filter(([k]) => !k.startsWith('passive:'))) + '<optgroup label="Numerical passive effects (partial coverage)">' + options(goals.filter(([k]) => k.startsWith('passive:')).sort((a, b) => a[1].localeCompare(b[1]))) + '</optgroup><optgroup label="Matching pieces only (conditional or unverified strength)">' + options(presenceOptions) + '</optgroup>';
$('numericFilter').innerHTML += options(Object.entries(PD.metrics).sort((a, b) => a[1].label.localeCompare(b[1].label)).map(([k]) => [k, passiveName(k, true)]).sort((a, b) => a[1].localeCompare(b[1]))) + '<optgroup label="Matching pieces only">' + options(presenceOptions) + '</optgroup>';
$('set').innerHTML += options(D.sets.slice().sort((a, b) => a.name.localeCompare(b.name)).map(s => [s.id, s.name]));
$('filterSlot').innerHTML += options(slots.map(s => [s, cap(s)]));
$('tag').innerHTML += options([...new Set(D.armor.flatMap(a => a.descriptionSearchTags))].sort().map(x => [x, x]));
$('goal').value = 'balanced';
$('goal').addEventListener('input', () => {
    $('goalMethod').value = 'numeric';
});
function refreshGoalMethod() {
    const key = $('goal').value.replace(/^passive:/, '');
    $('goalMethodWrap').hidden = !hasMethods(key);
    if (!hasMethods(key)) {
        $('goalMethod').value = 'numeric';
    }
    $('goalMethodCoverage').textContent = hasMethods(key) ? coverageText(key) + '. Numerical mode uses mapped values only; count mode uses all identified pieces.' : '';
}
const priorityNames = ['Damage negation', 'Poise', 'Status resistance', 'Effect tag match', 'Weight efficiency'];
$('priorities').innerHTML = priorityNames.map((n, i) => `<label class="priority">${n}<input id="priority${i}" type="range" min="0" max="100" step="5" value="${[40, 30, 20, 0, 10][i]}"><output id="pct${i}"></output></label>`).join('');
$('damageFocus').innerHTML = options(goals.filter(([k]) => ['balanced', 'physical', 'elemental', ...E.damage.filter(k => k !== 'standard')].includes(k)));
$('resistFocus').innerHTML = options([['all', 'All statuses'], ...E.resist.map(k => [k, cap(k)])]);
$('effectFocus').innerHTML = $('tag').innerHTML.replace('All tags', 'None');
const referenceGroups = slots.map(k => bySlot[k].filter(a => a.slotVerified));
// Opt-in advanced priorities. Existing goals are unchanged when disabled.
const numericGoals = Object.entries(PD.metrics).filter(([k, m]) => m.objective !== false).map(([k]) => [k, passiveName(k)]).sort((a, b) => a[1].localeCompare(b[1]));
const weightedGoals = [...numericGoals, ...presenceOptions].sort((a, b) => a[1].localeCompare(b[1]));
const weightedScore = (a, key, method = 'numeric') => key.startsWith('effect:') ? presenceMatch(a, key.slice(7)) : method === 'count' ? numericMatch(a, key) : P.score(a, key, PD);
const weightedLabel = (key, method = 'numeric') => passiveName(key) + (key.startsWith('effect:') || method === 'count' ? ' (count)' : '');
const reqOptions = [...presenceOptions, ...Object.entries(PD.metrics).map(([k, m]) => ['metric:' + k, passiveName(k) + (m.objective === false ? ' (count only)' : '')]).sort((a, b) => a[1].localeCompare(b[1])), ...Array.from(new Set(D.armor.flatMap(a => a.descriptionSearchTags))).sort().map(t => ['tag:' + t, 'Tag: ' + t])];
let multi = { enabled: false, base: 100, weights: [], requirements: [], strategy: "balanced" };
let performancePlan = null;
let performanceKey = null;
const maxRows = 8;
function migrateMulti(v) {
    if (v == null) {
        return v;
    }
    const out = JSON.parse(JSON.stringify(v));
    if (Array.isArray(out.weights)) {
        for (const w of out.weights) {
            const alias = aliasKey(w.key);
            if (alias) {
                w.key = alias;
                w.method = 'count';
            }
            else if (w.method === undefined) {
                w.method = w.key?.startsWith('effect:') ? 'count' : 'numeric';
            }
        }
    }
    if (Array.isArray(out.requirements)) {
        for (const r of out.requirements) {
            const alias = aliasKey(r.key);
            if (alias) {
                r.key = 'metric:' + alias;
                r.kind = 'count';
            }
        }
    }
    return out;
}
function validateMulti(v) {
    v = migrateMulti(v);
    if (v == null) {
        return { enabled: false, base: 100, weights: [], requirements: [], strategy: "balanced" };
    }
    if (typeof v.enabled !== 'boolean' || !Number.isFinite(v.base) || v.base < 0 || v.base > 1000 || !Array.isArray(v.weights) || !Array.isArray(v.requirements) || v.weights.length > maxRows || v.requirements.length > maxRows) {
        throw Error('Invalid advanced optimization settings.');
    }
    for (const w of v.weights) {
        if (!weightedGoals.some(([k]) => k === w.key) || !['numeric', 'count'].includes(w.method) || w.method === 'count' && !hasMethods(w.key) && !w.key.startsWith('effect:') || w.method === 'numeric' && w.key.startsWith('effect:') || !Number.isFinite(w.weight) || w.weight < 0 || w.weight > 1000) {
            throw Error('Invalid weighted passive.');
        }
    }
    for (const r of v.requirements) {
        if (!reqOptions.some(([k]) => k === r.key) || !['count', 'bonus'].includes(r.kind) || !Number.isFinite(r.min) || r.min <= 0 || r.kind === 'count' && (!Number.isInteger(r.min) || r.min > 4) || r.kind === 'bonus' && (!numericGoals.some(([k]) => 'metric:' + k === r.key) || r.min > 1000 || PD.metrics[r.key.slice(7)].direction < 0 && r.min >= 100)) {
            throw Error('Invalid required passive threshold.');
        }
    }
    const strategy = v.strategy ?? (v.enabled ? 'combined' : 'balanced');
    if (!['balanced', 'combined', 'required'].includes(strategy)) {
        throw Error('Invalid optimization strategy.');
    }
    return { ...JSON.parse(JSON.stringify(v)), strategy };
}
function renderMultiRows() {
    $('multiEnabled').checked = multi.enabled;
    $('multiPanel').hidden = !multi.enabled;
    $('multiBase').value = multi.base;
    $('multiStrategy').value = multi.strategy;
    $('multiWeights').innerHTML = multi.weights.map((w, i) => `<div class="multi-row weight-row"><label>Passive<select data-list="weights" data-index="${i}" data-field="key">${options(weightedGoals)}</select></label><label>Relative weight<input data-list="weights" data-index="${i}" data-field="weight" type="number" min="0" max="1000" step="1" value="${w.weight}"></label><button class="secondary" data-remove="weights" data-index="${i}" aria-label="Remove weighted passive ${i + 1}">Remove</button>${hasMethods(w.key) ? `<label class="passive-method">Evaluation method<select data-list="weights" data-index="${i}" data-field="method"><option value="numeric">Numerical effectiveness (mapped only)</option><option value="count">Matching armor pieces (all identified)</option></select><span class="small">${esc(coverageText(w.key))}. Unmapped values are not assumed.</span></label>` : ''}</div>`).join('');
    $('multiRequirements').innerHTML = multi.requirements.map((r, i) => {
        const canBonus = numericGoals.some(([k]) => 'metric:' + k === r.key);
        return `<div class="multi-row"><label>Required effect<select data-list="requirements" data-index="${i}" data-field="key">${options(reqOptions)}</select></label><label>Requirement<select data-list="requirements" data-index="${i}" data-field="kind"><option value="count">Matching pieces</option>${canBonus ? '<option value="bonus">Minimum benefit (%)</option>' : ''}</select></label><label>Minimum<input data-list="requirements" data-index="${i}" data-field="min" type="number" min="${r.kind === 'count' ? 1 : .01}" max="${r.kind === 'count' ? 4 : PD.metrics[r.key.slice(7)]?.direction < 0 ? 99.99 : 1000}" step="${r.kind === 'count' ? 1 : .01}" value="${r.min}"></label><button class="secondary" data-remove="requirements" data-index="${i}" aria-label="Remove requirement ${i + 1}">Remove</button></div>`;
    }).join('');
    for (const el of $('multiPanel').querySelectorAll('select[data-list]')) {
        el.value = multi[el.dataset.list][Number(el.dataset.index)][el.dataset.field] ?? 'numeric';
    }
    $('addMultiWeight').disabled = multi.weights.length >= maxRows;
    $('addMultiRequirement').disabled = multi.requirements.length >= maxRows;
    enhanceMultiSelectors();
}
function multiChanged() {
    performancePlan = null;
    $('suggestions').innerHTML = '';
    $('optstatus').textContent = 'Advanced settings changed. Optimize again to update the result.';
    refreshMulti(items());
}
$('multiEnabled').onchange = e => {
    multi.enabled = e.target.checked;
    $('multiPanel').hidden = !multi.enabled;
    multiChanged();
};
$('multiStrategy').onchange = e => {
    multi.strategy = e.target.value;
    multiChanged();
};
$('multiBase').oninput = e => {
    multi.base = e.target.value === '' ? NaN : Number(e.target.value);
    multiChanged();
};
$('addMultiWeight').onclick = () => {
    if (multi.weights.length < maxRows) {
        multi.weights.push({ key: 'stamina', weight: 25, method: 'numeric' });
        renderMultiRows();
        multiChanged();
    }
};
$('addMultiRequirement').onclick = () => {
    if (multi.requirements.length < maxRows) {
        multi.requirements.push({ key: 'metric:stamina', kind: 'count', min: 1 });
        renderMultiRows();
        multiChanged();
    }
};
$('multiPanel').addEventListener('input', e => {
    const el = e.target;
    const { list, index, field } = el.dataset;
    if (!list || !field) {
        return;
    }
    const row = multi[list][Number(index)];
    row[field] = el.type === 'number' ? (el.value === '' ? NaN : Number(el.value)) : el.value;
    if (list === 'weights' && field === 'key') {
        row.method = row.key.startsWith('effect:') ? 'count' : 'numeric';
        renderMultiRows();
    }
    if (list === 'requirements' && (field === 'key' || field === 'kind')) {
        if (!numericGoals.some(([k]) => 'metric:' + k === row.key)) {
            row.kind = 'count';
        }
        if (field === 'kind' || row.kind === 'count' && (!Number.isInteger(row.min) || row.min > 4)) {
            row.min = 1;
        }
        renderMultiRows();
    }
    multiChanged();
});
$('multiPanel').addEventListener('click', e => {
    const el = e.target.closest('[data-remove]');
    if (!el) {
        return;
    }
    multi[el.dataset.remove].splice(Number(el.dataset.index), 1);
    renderMultiRows();
    multiChanged();
});
function requirementValue(r) {
    if (r.key.startsWith('effect:')) {
        return { value: a => presenceMatch(a, r.key.slice(7)), min: r.min, name: passiveName(r.key) };
    }
    if (r.key.startsWith('tag:')) {
        return { value: a => a?.descriptionSearchTags.includes(r.key.slice(4)) ? 1 : 0, min: r.min, name: r.key };
    }
    const key = r.key.slice(7);
    const m = PD.metrics[key];
    if (r.kind === 'count') {
        return { value: a => numericMatch(a, key), min: r.min, name: passiveName(key) };
    }
    return { value: a => P.score(a, key, PD), min: m.direction > 0 ? Math.log1p(r.min / 100) : -Math.log1p(-r.min / 100), name: passiveName(key) };
}
function normalizedGoals(baseGoal) {
    const raw = [];
    if (multi.base > 0) {
        raw.push({ weight: multi.base, fn: a => E.score(a, baseGoal) });
    }
    for (const w of multi.weights) {
        if (w.weight > 0) {
            raw.push({ weight: w.weight, fn: a => weightedScore(a, w.key, w.method) });
        }
    }
    if (!raw.length) {
        throw Error('Set at least one positive objective weight.');
    }
    const total = raw.reduce((s, r) => s + r.weight, 0);
    const normalized = raw.map(r => {
        const range = referenceGroups.reduce((s, g) => {
            const values = [0, ...g.map(r.fn)];
            return s + Math.max(...values) - Math.min(...values);
        }, 0) || 1;
        return { ...r, range };
    });
    const cache = new Map(D.armor.map(a => [a.id, normalized.reduce((s, r) => s + r.weight / total * r.fn(a) / r.range, 0)]));
    return a => a ? cache.get(a.id) : 0;
}
function advancedOptions(baseGoal) {
    if (!multi.enabled) {
        return { goal: baseGoal, requirements: [], objectives: [] };
    }
    validateMulti(multi);
    const objectives = [];
    const requirements = multi.requirements.map(requirementValue);
    const primary = $('goal').value;
    const keys = multi.weights.filter(w => w.weight > 0).map(w => w.key);
    if (multi.base > 0 && (primary.startsWith('passive:') || primary.startsWith('effect:'))) {
        keys.push(primary.replace(/^passive:/, ''));
    }
    if (new Set(keys).size !== keys.length) {
        throw Error('A passive is weighted more than once. Keep one evaluation method per passive (or set a duplicate weight to zero).');
    }
    if (multi.base > 0) {
        objectives.push({ weight: multi.base, fn: a => E.score(a, baseGoal), label: $('goal').selectedOptions[0].textContent + ($('goalMethod').value === 'count' && primary.startsWith('passive:') ? ' (count)' : ''), key: primary.startsWith('passive:') ? 'metric:' + primary.slice(8) : primary.startsWith('effect:') ? primary : null });
    }
    for (const w of multi.weights) {
        if (w.weight > 0) {
            objectives.push({ weight: w.weight, fn: a => weightedScore(a, w.key, w.method), label: weightedLabel(w.key, w.method), key: w.key.startsWith('effect:') ? w.key : 'metric:' + w.key });
        }
    }
    if (!objectives.length) {
        throw Error('Set at least one positive objective weight.');
    }
    if (multi.strategy === 'required') {
        for (const key of new Set(objectives.map(x => x.key).filter(Boolean))) {
            requirements.push(requirementValue({ key, kind: 'count', min: 1 }));
        }
    }
    return { goal: multi.weights.some(w => w.weight > 0) || multi.base === 0 ? normalizedGoals(baseGoal) : baseGoal, requirements, objectives };
}
function perfKey() {
    return JSON.stringify({ multi, theory: window.ArmorTheory?.get(), settings: settings.filter(k => k !== 'iconSex').map(k => $(k).value), checks: checks.map(k => $(k).checked), locked, fixed: items().map((a, i) => locked[i] || $('optMode').value === 'slot' && i !== Number($('optSlot').value) ? a?.id ?? null : null) });
}
function renderPerformance(a) {
    const el = $('objectivePerformance');
    if (!multi.enabled) {
        el.innerHTML = '';
        return;
    }
    if (!performancePlan || performanceKey !== perfKey()) {
        el.textContent = 'Optimize to calculate objective performance under the current constraints.';
        return;
    }
    const plan = performancePlan;
    el.innerHTML = '<h4>Objective performance</h4><p class="small">Relative to the individually achievable maximum for the last search; negative objectives use a shifted range. These are goal scores, not in-game percentages.</p>' + plan.refs.map(r => {
        const v = a.reduce((s, x) => s + r.fn(x), 0);
        const f = plan.fraction(v, r);
        const unavailable = r.hi <= 1e-12 && r.lo === 0;
        return `<div class="objective-row"><span>${esc(r.label)}</span><strong>${unavailable ? 'No achievable benefit' : fmt(100 * f, 1) + '%'}</strong><div class="track"><div class="fill" style="width:${100 * f}%"></div></div></div>`;
    }).join('');
}
function refreshMulti(a) {
    if (!multi.enabled) {
        $('objectivePerformance').innerHTML = '';
        return;
    }
    try {
        validateMulti(multi);
        const { requirements: req } = advancedOptions(multi.base === 0 ? 'balanced' : goalValue());
        const total = multi.base + multi.weights.reduce((s, w) => s + w.weight, 0);
        $('multiStatus').textContent = (total ? 'Relative weights: primary ' + fmt(100 * multi.base / total, 1) + '%' + multi.weights.map(w => ' · ' + weightedLabel(w.key, w.method) + ' ' + fmt(100 * w.weight / total, 1) + '%').join('') : 'Set at least one positive objective weight.') + (req.length ? ' | Current build meets ' + req.filter(q => E.meets(a, [q])).length + ' / ' + req.length + ' requirements.' : '');
        renderPerformance(a);
    }
    catch (e) {
        $('multiStatus').textContent = e.message;
        $('objectivePerformance').textContent = '';
    }
}
renderMultiRows();
for (const id of ['goal', 'numericFilter', 'tag', 'effectFocus']) {
    enhancePassiveSelect($(id), passiveSearchText, passiveSourceDetails);
}
function priorities() {
    return priorityNames.map((_, i) => Number($('priority' + i).value));
}
function profile() {
    return E.makeProfile(referenceGroups, priorities(), $('damageFocus').value, $('resistFocus').value, $('effectFocus').value);
}
function refreshProfile(a) {
    const goal = $('goal').value;
    const help = $('passiveGoalHelp');
    help.hidden = !goal.startsWith('passive:') && !goal.startsWith('effect:');
    const m = PD.metrics[goal.slice(8)];
    help.textContent = m && hasMethods(goal.slice(8)) && $('goalMethod').value === 'count' ? 'Counts all identified pieces providing this effect; numerical strength is not assumed.' : m ? `${P.labels[m.verification]}. ${m.scope || 'Armor-only contribution; other gear and buffs excluded.'} Optimizes only this mapped effect, not other bonuses or penalties. Unmapped values are not scored.` : '';
    if (goal.startsWith('effect:')) {
        help.textContent = PC.metrics[goal.slice(7)]?.scope || 'Maximizes matching armor pieces only. Effect strength and stacking are not numerically verified; activation conditions still apply.';
    }
    $('customPanel').hidden = $('goal').value !== 'custom';
    let w = priorities();
    let sum = w.reduce((x, y) => x + y, 0);
    w.forEach((v, i) => $('pct' + i).textContent = (sum ? 100 * v / sum : 0).toFixed(0) + '%');
    try {
        const p = profile();
        $('profileScore').textContent = 'Catalog-relative score components: ' + p.components(a).map((x, i) => priorityNames[i] + ' ' + fmt(x, 1) + '%').join(' · ');
    }
    catch (e) {
        $('profileScore').textContent = e.message;
    }
}
const availableIcons = new Set(ARMOR_META.icons);
const iconSource = id => window.EMBEDDED_ICONS?.[id] || `icons/${id}.webp`;
const isPack = a => a && [a.iconIdM, a.iconIdF].some(id => id >= 15700 && id <= 15718);
const allowed = a => !$('excludePack').checked || !isPack(a);
function icon(a, cls = '') {
    const id = a?.['iconId' + $('iconSex').value];
    return a && availableIcons.has(id) ? `<img class="armor-icon ${cls}" src="${iconSource(id)}" alt="" loading="lazy">` : `<span class="armor-icon placeholder ${cls}" aria-hidden="true" title="${a ? 'Icon unavailable' : 'Empty slot'}">${a ? '◇' : '-'}</span>`;
}
const weaponIds = ['right1', 'right2', 'right3', 'left1', 'left2', 'left3', 'extraGear'];
$('weaponInputs').innerHTML = weaponIds.map((id, i) => `<label>${i < 3 ? 'Right ' + (i + 1) : i < 6 ? 'Left ' + (i - 2) : 'Extra gear'}<input id="${id}" type="number" min="0" step="0.1" value="0"></label>`).join('');
$('optSlot').innerHTML = options(slots.map((s, i) => [i, cap(s)]));
$('filterDamage').innerHTML = options(E.damage.filter(x => x !== 'standard').map(x => [x, label(x)]));
function otherWeight() {
    return $('weaponMode').checked ? E.weaponWeight(weaponIds.map(id => Number($(id).value))) : Number($('otherWeight').value);
}
function faithBonus() {
    return $('faithMode').value === 'curve' ? ARMOR_META.faith[Number($('faithStat').value) - 1] : Number($('faithBonus').value);
}
function candidates(s) {
    return bySlot[s].filter(x => allowed(x) && (!window.ArmorTheory || ArmorTheory.allows(x)) && ($('review').checked || x.slotVerified) && (!$('evidence').checked || x.acquisitionEvidence.length));
}
function updateSelects() {
    const setValue = $('set').value;
    slots.forEach((s, i) => {
        $('sel' + i).innerHTML = options([['', 'None'], ...bySlot[s].filter(x => allowed(x) || x.id === selected[i]).map(a => [a.id, a.name + (!a.slotVerified ? ' ⚠' : '') + (!allowed(a) ? ' (excluded)' : '')])]);
        $('sel' + i).value = selected[i] ?? '';
    });
    $('set').innerHTML = options([['', 'Choose a set…'], ...D.sets.filter(s => Object.values(s.slots).flat().some(id => allowed(byId.get(id)))).slice().sort((a, b) => a.name.localeCompare(b.name)).map(s => [s.id, s.name])]);
    if ([...$('set').options].some(o => o.value === setValue)) {
        $('set').value = setValue;
    }
}
$('slots').innerHTML = slots.map((s, i) => `<div class="slot" id="slot${i}"><div class="slot-head"><div class="slot-title"><span id="pic${i}" class="slot-picture">${icon(null)}</span>${cap(s)}</div><label class="lock"><input type="checkbox" id="lock${i}"> Lock</label></div><span class="target-marker" id="targetMarker${i}" hidden></span><label for="sel${i}">Armor piece</label><select id="sel${i}">${options([['', 'None'], ...bySlot[s].map(a => [a.id, a.name + (!a.slotVerified ? ' ⚠' : '')])])}</select><div class="slot-meta"><span id="meta${i}">Empty slot</span><button class="mini" id="browse${i}">Browse</button><button class="mini" id="inspect${i}">Details</button></div></div>`).join('');
function items() {
    return selected.map(id => byId.get(id) || null);
}
function limits() {
    const max = Number($('maxLoad').value);
    const other = otherWeight();
    const minPoise = Number($('minPoise').value);
    const bonus = faithBonus();
    const adjusted = Number($('minAdjusted').value);
    const frameTarget = $('frameTarget').value;
    const custom = frameTarget === 'custom';
    const f = custom ? { name: 'Custom range' } : E.frameTargets[frameTarget];
    const customMin = Number($('customPercentMin').value);
    const customMax = Number($('customPercentMax').value);
    const capInput = $('totalWeightCap').value.trim();
    const totalCap = capInput ? Number(capInput) : Infinity;
    const required = ['maxLoad', ...($('weaponMode').checked ? weaponIds : ['otherWeight']), 'minPoise', ...($('faithMode').value === 'curve' ? ['faithStat'] : ['faithBonus']), 'minAdjusted', ...(custom ? ['customPercentMin', 'customPercentMax'] : []), ...(capInput ? ['totalWeightCap'] : [])];
    const valid = !!f && required.every(id => $(id).value.trim() !== '' && $(id).validity.valid) && [max, other, minPoise, bonus, adjusted].every(Number.isFinite) && max > 0 && (!custom || Number.isFinite(customMin) && Number.isFinite(customMax) && customMin <= customMax) && (!capInput || Number.isFinite(totalCap) && totalCap >= 0);
    return { max, other, frame: f?.name, minPoise: Math.max(minPoise, adjusted / (1 + bonus / 100) - 1e-9), bonus, ...E.frameRange(max, other, frameTarget, customMin, customMax, totalCap), valid };
}
function weightStatus(weight, l) {
    return weight < l.minWeight - 1e-8 ? 'Below target' : weight > l.budget + 1e-8 ? 'Above target' : 'Matches target';
}
function rangeText(l) {
    return l.budget < l.minWeight ? 'Impossible with current gear' : Number.isFinite(l.budget) ? fmt(l.minWeight) + '–' + fmt(l.budget) : fmt(l.minWeight) + ' or more';
}
function detail() {
    const a = items()[active];
    const d = $('detail');
    if (!a) {
        d.innerHTML = '<h4>Piece details</h4><p>Select an armor piece to see its effect categories and effect references.</p>';
        return;
    }
    const ids = a.residentSpEffectIds.filter(x => x > 0);
    const mapped = P.records(a, PD).map(v => `${PD.metrics[v.metric].label}: ${fmt((v.rate - 1) * 100, 2)}% (${P.labels[v.verification] || P.labels.unverified}; ${v.source}, ID ${v.id}${v.condition ? '; ' + v.condition : ''})`).join(' · ');
    const fields = ids.map(id => {
        const e = effects.get(id);
        if (!e?.decodedFields) {
            return `Effect ${id}: missing or undecoded`;
        }
        const f = e.decodedFields;
        return `Effect ${id}\n${JSON.stringify(f, null, 2)}`;
    }).join('\n\n');
    d.innerHTML = `<div class="piece-heading">${icon(a, 'large')}<h4>${esc(a.name)}</h4></div><div class="small">ID ${a.id} · ${E.weight(a) / 10} weight · ${E.poise(a)} base poise · ${a.acquisitionEvidence.length ? 'Loot/shop reference' : 'No direct loot/shop reference'}</div>${a.slotVerified ? '' : '<p class="warning">Slot flags conflict with category; assigned by category provisionally.</p>'}<p>${esc(a.description || a.shortDescription || 'No description')}</p><div class="small">${esc(mapped || 'Unverified: no mapped numerical passive yet')}</div>${presenceLabels(a).length ? '<p class="small">Other effects (matching pieces only; strength unverified): ' + esc(presenceLabels(a).join(' · ')) + '</p>' : ''}<div class="small">Effect IDs: ${esc(ids.join(', ') || 'None')} · Search tags: ${esc(a.descriptionSearchTags.join(', ') || 'None')}</div><details><summary>Raw effect fields (not combined or verified)</summary><pre class="raw">${esc(fields || 'No positive effect IDs')}</pre></details>`;
}
function passiveComparison(before, after) {
    const b = P.summary(before, PD);
    const a = P.summary(after, PD);
    const numerical = a.map((x, i) => [x, b[i]]).filter(([x, y]) => x.pieces || y.pieces || hasMethods(x.key) && [...before, ...after].some(a => identifiedMatch(a, x.key))).map(([x, y]) => {
        const val = (z, items) => {
            const n = items.filter(a => identifiedMatch(a, z.key)).length;
            const mapped = z.pieces ? ((z.rate >= 1 ? '+' : '') + fmt((z.rate - 1) * 100, 2) + '% (' + P.labels[z.verification] + ')') : 'Not mapped';
            return mapped + (hasMethods(z.key) ? ' · ' + n + ' matching / ' + z.pieces + ' mapped' : '');
        };
        return [x.label, val(y, before), val(x, after)];
    });
    const counts = presenceEntries.filter(([key]) => !passiveAliases[key]).map(([key, m]) => [m.label, before.reduce((n, x) => n + presenceMatch(x, key), 0), after.reduce((n, x) => n + presenceMatch(x, key), 0)]).filter(([, b, a]) => b || a).map(([name, b, a]) => [name, b + ' matching', a + ' matching']);
    const rows = [...numerical, ...counts];
    return rows.length ? '<h4>Passive effects</h4><p class="small">Mapped armor-only effects and matching-piece counts; unmapped is not zero. Conditional bonuses assume triggers active.</p><table><thead><tr><th>Effect</th><th>Baseline</th><th>Current</th></tr></thead><tbody>' + rows.map(r => '<tr>' + r.map(x => '<td>' + esc(x) + '</td>').join('') + '</tr>').join('') + '</tbody></table>' : '';
}
function compare(t) {
    if (!baseline) {
        $('comparison').textContent = 'Save a build to compare it with your next configuration.';
        return;
    }
    const b = E.totals(baseline.map(id => byId.get(id) || null));
    const rows = [['Weight', t.weight, b.weight, '', true], ['Base poise', t.poise, b.poise, '', false], ['Adjusted poise', E.adjustedPoise(t.poise, limits().bonus), E.adjustedPoise(b.poise, limits().bonus), '', false], ...E.damage.map(k => [label(k), t.negation[k], b.negation[k], '%', false]), ...E.resist.map(k => [cap(k), t.resistance[k], b.resistance[k], '', false])];
    $('comparison').innerHTML = `<div class="compare-icons"><div><span>Baseline</span>${baseline.map(id => icon(byId.get(id))).join('')}</div><div><span>Current</span>${items().map(x => icon(x)).join('')}</div></div><table><thead><tr><th>Stat</th><th>Baseline</th><th>Current</th><th>Change</th><th>Relative</th></tr></thead><tbody>${rows.map(([k, v, o, u, lower]) => {
        const d = v - o;
        const cl = Math.abs(d) < 0.05 ? '' : ((d > 0) !== lower ? 'positive' : 'negative');
        return `<tr><td>${k}</td><td>${fmt(o)}${u}</td><td>${fmt(v)}${u}</td><td class="${cl}">${d > 0 ? '+' : ''}${fmt(d)}${u === '%' ? ' pp' : ''}</td><td>${o === 0 ? '-' : (d > 0 ? '+' : '') + fmt(100 * d / Math.abs(o)) + '%'}</td></tr>`;
    }).join('')}</tbody></table>` + passiveComparison(baseline.map(id => byId.get(id) || null), items());
}
function refreshOptimizationControls() {
    const mode = $('optMode').value;
    const target = $('optSlot');
    const slot = Number(target.value);
    const single = mode === 'slot';
    const isLocked = single && locked[slot];
    const button = $('optimize');
    const unlocked = locked.filter(x => !x).length;
    Array.from(target.options).forEach((opt, i) => {
        opt.textContent = cap(slots[i]) + (locked[i] ? ' (Locked)' : '');
    });
    target.disabled = !single;
    $('modeHelp').textContent = mode === 'all' ? 'Find the best combination across all unlocked armor slots.' : single ? 'Replace only the chosen slot. All three other slots stay unchanged.' : 'Find the best individual replacement in each unlocked slot. If the current build misses the target, suggestions may trade score to reach it. Review before applying.';
    const help = $('slotHelp');
    help.textContent = !single ? (mode === 'all' ? 'Not needed: entire-set mode considers every unlocked slot.' : 'Not needed: suggestions consider every unlocked slot. Select “Selected slot only” to target one.') :
        isLocked ? (unlocked === 0 ? 'All four slots are locked. Unlock ' + cap(slots[slot]) + ' in Armor set before optimizing.' : cap(slots[slot]) + ' is locked. Unlock it in Armor set or select another target.') :
            cap(slots[slot]) + ' is the only slot that can change.';
    help.classList.toggle('warning', !!isLocked);
    $('targetSlotControl').classList.toggle('inactive', !single);
    button.disabled = !!isLocked;
    button.textContent = mode === 'all' ? 'Optimize entire set' : mode === 'suggest' ? 'Find replacement suggestions' : isLocked ? 'Target slot locked' : 'Optimize ' + slots[slot] + ' slot';
    slots.forEach((s, i) => {
        $('slot' + i).classList.toggle('optimization-target', single && slot === i);
        const marker = $('targetMarker' + i);
        marker.hidden = !(single && slot === i);
        marker.textContent = locked[i] ? 'Target · locked' : 'Optimization target';
    });
}
function render() {
    window.ArmorBalancedUI?.check();
    refreshGoalMethod();
    refreshPassiveSelects();
    const a = items();
    const t = E.totals(a);
    const l = limits();
    slots.forEach((s, i) => {
        $('pic' + i).innerHTML = icon(a[i]);
        $('sel' + i).value = selected[i] ?? '';
        $('lock' + i).checked = locked[i];
        $('slot' + i).classList.toggle('active', active === i);
        $('meta' + i).textContent = a[i] ? `${fmt(E.weight(a[i]) / 10)} wt · ${E.poise(a[i])} poise` : 'Empty slot';
    });
    $('count').textContent = `${a.filter(Boolean).length} / 4 equipped`;
    $('weight').textContent = fmt(t.weight);
    $('poise').textContent = t.poise;
    $('budget').textContent = l.valid ? rangeText(l) : '-';
    const ft = E.frameTargets[$('frameTarget').value];
    const customRange = $('frameTarget').value === 'custom';
    $('customFrameRange').hidden = !customRange;
    const percentText = p => Math.abs(p - 100 / 3) < 1e-8 ? '33.333...' : Math.abs(p - 200 / 3) < 1e-8 ? '66.666...' : String(p);
    $('frameHelp').textContent = customRange ? 'Use your own minimum and maximum percentage. Both limits are included.' : ft ? (Number.isFinite(ft.upper) ? `${percentText(ft.lower)}% to below ${percentText(ft.upper)}%` : `${percentText(ft.lower)}% and above`) : '';
    $('adjusted').textContent = l.valid ? 'Estimated adjusted poise: ' + fmt(E.adjustedPoise(t.poise, l.bonus), 2) + ($('faithMode').value === 'curve' ? ' (curve estimate)' : ' (manual bonus)') : 'Enter valid poise inputs';
    $('faithBonus').disabled = $('faithMode').value === 'curve';
    $('faithStat').disabled = $('faithMode').value !== 'curve';
    $('otherWeight').disabled = $('weaponMode').checked;
    refreshOptimizationControls();
    refreshProfile(a);
    refreshMulti(a);
    renderPassives(a);
    const load = l.valid ? 100 * (l.other + t.weight) / l.max : NaN;
    $('load').textContent = Number.isFinite(load) ? fmt(load, 2) + '%' : '-';
    $('loadfill').style.width = `${Number.isFinite(load) ? Math.max(0, Math.min(load, 100)) : 0}%`;
    $('loadfill').style.background = weightStatus(t.weight, l) !== 'Matches target' ? '#c97f65' : '';
    $('loadcaption').textContent = l.valid ? `${fmt(l.other + t.weight)} / ${fmt(l.max)} total weight · ${E.frame(load)} Frame · ${weightStatus(t.weight, l)}` : 'Enter valid load values.';
    $('damage').innerHTML = E.damage.map(k => `<div class="stat"><span>${label(k)}</span><div class="track"><div class="fill" style="width:${Math.max(0, Math.min(t.negation[k], 100))}%"></div></div><span class="number">${fmt(t.negation[k], 2)}%</span></div>`).join('');
    $('resist').innerHTML = E.resist.map(k => `<div class="resrow"><span>${cap(k)}</span><strong>${t.resistance[k]}</strong></div>`).join('');
    detail();
    compare(t);
}
function renderPassives(a) {
    const rs = E.effectSummary(a, effects);
    const lines = a.filter(Boolean).map(x => `<details><summary>${icon(x)} ${esc(x.name)}</summary><p style="white-space:pre-wrap">${esc(x.description || x.shortDescription || 'No description')}</p></details>`);
    const values = rs.filter(x => !x.missing).map(x => `<div>${esc(x.piece)} · ${esc(x.name)}: ${fmt((x.rate - 1) * 100, 2)}% <span class="muted">(ID ${x.id})</span></div>`);
    const missing = rs.filter(x => x.missing);
    const numeric = P.summary(a, PD).filter(m => m.pieces > 0).map(m => `<div class="resrow"><span>${esc(m.label)} <small title="${esc(m.scope || 'Armor-only')}">(${esc(P.labels[m.verification])})${hasMethods(m.key) ? ' · ' + m.pieces + ' mapped / ' + a.filter(x => identifiedMatch(x, m.key)).length + ' identified' : ''}</small></span><strong>${(m.rate >= 1 ? '+' : '') + fmt((m.rate - 1) * 100, 2)}%</strong></div>${m.key === 'conditional_speed' ? `<p class="small">${esc(m.scope)}</p>` : ''}`).join('');
    const breakdown = a.filter(Boolean).flatMap(x => P.records(x, PD).map(v => `<div>${esc(x.name)} · ${esc(PD.metrics[v.metric].label)}: ${fmt((v.rate - 1) * 100, 2)}% <span class="muted">(${P.labels[v.verification] || P.labels.unverified}; ${v.source}, ID ${v.id}${v.condition ? '; ' + v.condition : ''})</span></div>`)).join('');
    $('passives').innerHTML = '<h4>Armor-only numerical preview</h4><details><summary>What the verification labels mean</summary><p><b>In-game verified:</b> matches recorded tests for the mapped set. <b>Source verified:</b> explicit scoped rule in supplied scripts, not final in-game totals. <b>Experimental:</b> known rate but stacking or activation unresolved. <b>Unverified:</b> no reliable numerical mapping.</p></details>' + (numeric || '<p>No mapped numerical effects for the equipped pieces.</p>') + `<p class="small">${PD.coverage.pieces} of ${PD.coverage.total} pieces have at least one mapped value. Unlisted bonuses may still exist. Effects apply only to their stated scope; estimated products do not modify base totals. Penalties shown separately.</p>` + (breakdown ? '<details><summary>Numerical source breakdown</summary>' + breakdown + '</details>' : '') + (a.some(x => presenceLabels(x).length) ? '<h4>Other identified effects (count only)</h4>' + a.filter(Boolean).flatMap(x => presenceLabels(x).map(t => '<div>' + esc(x.name) + ' · ' + esc(t) + '</div>')).join('') : '') + lines.join('') + (values.length ? '<h4>Selected decoded modifiers (per reference)</h4>' + values.join('') : '') + (missing.length ? `<p class="warning">${missing.length} missing or undecoded effect references.</p>` : '') + (a.some(Boolean) ? '<p>Not a complete effect list. Unmapped effects are unverified; experimental products may differ in game.</p>' : 'No armor equipped.');
}
function select(i, id) {
    $('suggestions').innerHTML = '';
    selected[i] = id || null;
    updateSelects();
    active = i;
    $('optstatus').textContent = 'Build changed. Optimize again to update the result.';
    render();
}
slots.forEach((s, i) => {
    $('sel' + i).onchange = e => select(i, Number(e.target.value));
    $('lock' + i).onchange = e => {
        locked[i] = e.target.checked;
        $('suggestions').innerHTML = '';
        $('optstatus').textContent = 'Lock updated.';
        render();
    };
    $('inspect' + i).onclick = () => {
        active = i;
        render();
    };
    $('browse' + i).onclick = () => {
        $('filterSlot').value = s;
        page = 0;
        library();
        $('search').focus();
        $('search').scrollIntoView({ block: 'center' });
    };
});
$('equipSet').onclick = () => {
    $('suggestions').innerHTML = '';
    const s = D.sets.find(s => s.id === $('set').value);
    if (!s) {
        return;
    }
    slots.forEach((k, i) => {
        if (!locked[i]) {
            selected[i] = (s.slots[k] || []).find(id => byId.get(id)?.slot === k && allowed(byId.get(id))) ?? null;
        }
    });
    updateSelects();
    $('optstatus').textContent = 'Set equipped; missing slots cleared unless locked.';
    render();
};
$('reset').onclick = () => {
    $('suggestions').innerHTML = '';
    selected = [null, null, null, null];
    locked = [false, false, false, false];
    active = 0;
    updateSelects();
    $('set').value = '';
    $('optstatus').textContent = 'Build reset.';
    render();
};
for (const id of ['maxLoad', 'otherWeight', 'minPoise', 'goal', 'goalMethod', 'allowEmpty', 'review', 'evidence', 'frameTarget', 'customPercentMin', 'customPercentMax', 'totalWeightCap', 'faithBonus', 'minAdjusted', 'damageFocus', 'resistFocus', 'effectFocus', 'faithMode', 'faithStat', 'optMode', 'optSlot', ...weaponIds, ...priorityNames.map((_, i) => 'priority' + i)]) {
    $(id).addEventListener('input', () => {
        $('suggestions').innerHTML = '';
        $('optstatus').textContent = 'Settings changed. Optimize again to update the result.';
        render();
    });
}
$('iconSex').onchange = () => {
    render();
    library();
    $('suggestions').innerHTML = '';
};
$('excludePack').onchange = () => {
    updateSelects();
    render();
    library();
    $('suggestions').innerHTML = '';
    $('optstatus').textContent = 'Content filter updated. Equipped excluded pieces remain visible; replace them or unlock them before optimizing.';
};
$('weaponMode').onchange = () => {
    render();
    $('suggestions').innerHTML = '';
};
function goalValue() {
    const goal = $('goal').value;
    const method = $('goalMethod').value;
    return goal === 'custom' ? profile().fn : goal.startsWith('passive:') ? a => weightedScore(a, goal.slice(8), method) : goal.startsWith('effect:') ? a => presenceMatch(a, goal.slice(7)) : goal;
}
function applyResult(result, message) {
    baseline = selected.slice();
    $('restore').disabled = false;
    selected = result.items.map(a => a?.id ?? null);
    $('set').value = '';
    $('suggestions').innerHTML = '';
    updateSelects();
    render();
    $('optstatus').textContent = message + ' Previous build saved as baseline.';
}
$('optimize').onclick = () => {
    window.ArmorBalancedUI?.cancel();
    performancePlan = null;
    $('objectivePerformance').textContent = '';
    try {
        runOptimization();
    }
    catch (e) {
        $('optstatus').textContent = e.message;
        refreshMulti(items());
    }
};
function runOptimization() {
    const l = limits();
    $('suggestions').innerHTML = '';
    if (!l.valid) {
        $('optstatus').textContent = 'Invalid input. Check equipment load settings.';
        return;
    }
    if (l.budget < l.minWeight) {
        $('optstatus').textContent = 'No build fits these weight limits. Check the selected frame or range, other gear and maximum equipped weight.';
        return;
    }
    const a = items();
    const mode = $('optMode').value;
    const slot = Number($('optSlot').value);
    if (a.some((x, i) => locked[i] && !allowed(x))) {
        $('optstatus').textContent = 'A locked piece is excluded by the content filter. Unlock it or change the filter.';
        return;
    }
    if (mode === 'slot' && locked[slot]) {
        $('optstatus').textContent = 'Target slot is locked.';
        return;
    }
    let goal;
    let requirements;
    let objectives;
    try {
        ({ goal, requirements, objectives } = advancedOptions(multi.enabled && multi.base === 0 ? 'balanced' : goalValue()));
    }
    catch (e) {
        $('optstatus').textContent = e.message;
        return;
    }
    requirements = [...requirements, ...(window.ArmorTheory?.requirements() || [])];
    const permits = x => allowed(x) && (!window.ArmorTheory || ArmorTheory.allows(x));
    if (a.some((x, i) => (locked[i] || mode === 'slot' && i !== slot) && !permits(x))) {
        $('optstatus').textContent = 'Fixed armor is excluded by a collection or content filter.';
        return;
    }
    const opts = { budget: l.budget, minWeight: l.minWeight, minPoise: l.minPoise, goal, requirements };
    const groups = slots.map((s, i) => locked[i] || mode === 'slot' && i !== slot ? [a[i]] : [...($('allowEmpty').checked ? [null] : []), ...candidates(s)]);
    if (mode === 'slot' && a.some((x, i) => i !== slot && !allowed(x))) {
        $('optstatus').textContent = 'Other equipped armor is excluded; replace it before optimizing this slot.';
        return;
    }
    if (multi.enabled && multi.strategy === 'balanced' && mode !== 'suggest') {
        const data = { groups: groups.map(g => g.map(x => ({ id: x?.id ?? null, weight: E.weight(x) / 10, poiseBase: E.poise(x), v: objectives.map(o => o.fn(x)), r: requirements.map(q => q.value(x)) }))), limits: { budget: l.budget, minWeight: l.minWeight, minPoise: l.minPoise }, objectives: objectives.map(({ label, weight }) => ({ label, weight })), thresholds: requirements.map(q => q.min) };
        const key = () => JSON.stringify(buildData());
        $('optstatus').textContent = 'Balanced search running in background. Current build unchanged.';
        ArmorBalancedUI.start({ prefix: 'balanced', payload: data, key, onCancel: message => {
                $('optstatus').textContent = message;
            }, onAccept: (best, refs, proven) => {
                if (!best) {
                    $('optstatus').textContent = 'No feasible build meeting the selected requirements.';
                    return;
                }
                const next = best.ids.map(id => byId.get(id) || null);
                if (!E.feasible(next, opts) || next.some((x, i) => !groups[i].includes(x))) {
                    $('optstatus').textContent = 'Search result failed validation; build unchanged.';
                    return;
                }
                performancePlan = { refs: refs.map((r, i) => ({ ...r, fn: objectives[i].fn })), fraction: (v, r) => r.hi - r.lo < 1e-12 ? (r.hi > 0 ? 1 : 0) : Math.max(0, Math.min(1, (v - r.lo) / (r.hi - r.lo))) };
                performanceKey = perfKey();
                applyResult({ items: next }, proven ? 'Best feasible build found (optimal for selected model).' : 'Best feasible result so far applied (optimality not proven).');
            } });
        return;
    }
    const suggestionGroups = slots.map(s => [...($('allowEmpty').checked ? [null] : []), ...candidates(s)]);
    if (multi.enabled) {
        let alternatives = null;
        if (mode === 'suggest') {
            alternatives = [];
            if (a.every(permits) && E.feasible(a, opts)) {
                alternatives.push(a);
            }
            for (let i = 0; i < 4; i++) {
                if (!locked[i]) {
                    for (const x of suggestionGroups[i]) {
                        const next = a.slice();
                        next[i] = x;
                        if (next.every(permits) && E.feasible(next, opts)) {
                            alternatives.push(next);
                        }
                    }
                }
            }
        }
        performancePlan = E.objectivePlan(groups, opts, objectives, alternatives);
        if (!performancePlan) {
            $('optstatus').textContent = 'No feasible build meeting the exact frame, poise, passive and any additional stat/collection requirements.';
            refreshMulti(a);
            return;
        }
        performanceKey = perfKey();
        if (multi.strategy === 'balanced') {
            opts.scoreBuild = performancePlan.scoreBuild;
        }
    }
    if (mode === 'suggest') {
        const changes = E.suggest(a, suggestionGroups, locked, opts).filter(x => x.items.every(permits));
        refreshMulti(a);
        $('suggestions').innerHTML = changes.map((x, i) => `<div class="suggestion">${icon(x.items[x.slot])}<div><strong>${esc(x.items[x.slot]?.name || 'Empty slot')}</strong><div class="small">${cap(slots[x.slot])} · ${fmt(x.weightDelta)} weight · ${x.poiseDelta >= 0 ? '+' : ''}${x.poiseDelta} poise</div></div><button class="mini" data-suggestion="${i}">Apply</button></div>`).join('');
        $('suggestions').onclick = e => {
            const b = e.target.closest('[data-suggestion]');
            if (b) {
                applyResult(changes[Number(b.dataset.suggestion)], 'Replacement applied.');
            }
        };
        $('optstatus').textContent = changes.length ? 'Best feasible replacement per unlocked slot for ' + l.frame + ' frame.' : 'No single-piece improvement meeting ' + l.frame + ' frame, poise and any enabled passive requirements; try entire-set optimization.';
        return;
    }
    if (mode === 'slot' && a.some((x, i) => i !== slot && !allowed(x))) {
        $('optstatus').textContent = 'Other equipped armor is excluded; replace it before optimizing this slot.';
        return;
    }
    const result = multi.enabled && multi.strategy === 'balanced' ? E.optimizeBalanced(groups, opts, performancePlan) : E.optimize(groups, opts);
    if (!result) {
        $('optstatus').textContent = 'No feasible ' + l.frame + ' frame build. Adjust other equipment weight, minimum poise, locks, stat limits or enabled passive requirements, or choose another frame.';
        return;
    }
    applyResult(result, mode === 'slot' ? 'Best feasible replacement found. ' + l.frame + ' frame.' : 'Best feasible set for the selected objective found. ' + l.frame + ' frame. All locks preserved.');
}
$('save').onclick = () => {
    baseline = selected.slice();
    $('restore').disabled = false;
    render();
};
$('restore').onclick = () => {
    if (!baseline) {
        return;
    }
    $('suggestions').innerHTML = '';
    selected = baseline.slice();
    updateSelects();
    $('optstatus').textContent = 'Baseline restored (explicit restore overrides slot locks).';
    render();
};
function library() {
    const q = $('search').value.toLowerCase().trim();
    const s = $('filterSlot').value;
    const t = $('tag').value;
    const sort = $('sort').value;
    let a = D.armor.filter(x => allowed(x) && ($('filterWeight').value === '' || E.weight(x) / 10 <= Number($('filterWeight').value)) && ($('filterPoise').value === '' || E.poise(x) >= Number($('filterPoise').value)) && ($('filterNegation').value === '' || x.baseNegationPercent[$('filterDamage').value] >= Number($('filterNegation').value) - 1e-6) && (!s || x.slot === s) && (!$('numericFilter').value || ($('numericFilter').value.startsWith('effect:') ? presenceMatch(x, $('numericFilter').value.slice(7)) : identifiedMatch(x, $('numericFilter').value))) && (!t || x.descriptionSearchTags.includes(t)) && (!q || [x.name, x.description, x.shortDescription, ...presenceLabels(x), String(x.id)].join(' ').toLowerCase().includes(q)));
    a.sort((a, b) => (sort === 'weight' ? E.weight(a) - E.weight(b) : sort === 'poise' ? E.poise(b) - E.poise(a) : sort === 'balanced' ? E.score(b, 'balanced') - E.score(a, 'balanced') : 0) || a.name.localeCompare(b.name));
    const pages = Math.max(1, Math.ceil(a.length / pageSize));
    page = Math.min(page, pages - 1);
    $('results').textContent = `${a.length} / ${D.armor.length} pieces`;
    $('rows').innerHTML = a.slice(page * pageSize, (page + 1) * pageSize).map(x => `<tr><td><div class="piece-heading">${icon(x)}<span>${esc(x.name)}${x.slotVerified ? '' : ' <span class="warning" title="Slot conflict">⚠</span>'}</span></div></td><td>${cap(x.slot)}</td><td>${fmt(E.weight(x) / 10)}</td><td>${E.poise(x)}</td><td>${esc(x.descriptionSearchTags.join(', ') || '-')}${P.records(x, PD).length ? '<div class="small">' + esc(P.records(x, PD).map(v => PD.metrics[v.metric].label + ' ' + (v.rate >= 1 ? '+' : '') + fmt((v.rate - 1) * 100, 2) + '% (' + (P.labels[v.verification] || P.labels.unverified) + ')').join(' · ')) + '</div>' : ''}${presenceLabels(x).length ? '<div class="small">' + esc(presenceLabels(x).join(' · ')) + ' (count only)</div>' : ''}</td><td><button class="mini" data-equip="${x.id}">Equip</button></td></tr>`).join('') || '<tr><td colspan="6">No matching armor pieces.</td></tr>';
    $('page').textContent = `Page ${page + 1} of ${pages}`;
    $('prev').disabled = page === 0;
    $('next').disabled = page >= pages - 1;
}
for (const id of ['search', 'filterSlot', 'tag', 'numericFilter', 'sort', 'filterWeight', 'filterPoise', 'filterDamage', 'filterNegation']) {
    $(id).addEventListener('input', () => {
        page = 0;
        library();
    });
}
$('prev').onclick = () => {
    page--;
    library();
};
$('next').onclick = () => {
    page++;
    library();
};
$('rows').onclick = e => {
    const b = e.target.closest('[data-equip]');
    if (!b) {
        return;
    }
    const a = byId.get(Number(b.dataset.equip));
    if (a) {
        const i = slots.indexOf(a.slot);
        if (locked[i]) {
            $('optstatus').textContent = 'Unlock this slot before equipping from the armory.';
            return;
        }
        select(i, a.id);
        $('slots').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
};
$('equal').onclick = () => {
    $('suggestions').innerHTML = '';
    [25, 25, 25, 0, 25].forEach((v, i) => $('priority' + i).value = v);
    render();
};
const settings = ['iconSex', 'maxLoad', 'otherWeight', 'minPoise', 'frameTarget', 'customPercentMin', 'customPercentMax', 'totalWeightCap', 'faithBonus', 'minAdjusted', 'goal', 'goalMethod', 'damageFocus', 'resistFocus', 'effectFocus', 'faithMode', 'faithStat', 'optMode', 'optSlot', ...weaponIds, ...priorityNames.map((_, i) => 'priority' + i)];
const checks = ['allowEmpty', 'review', 'evidence', 'excludePack', 'weaponMode'];
function buildData() {
    return { v: 1, selected, locked, theory: window.ArmorTheory?.get(), multi: JSON.parse(JSON.stringify(multi)), settings: Object.fromEntries(settings.map(k => [k, $(k).value])), checks: Object.fromEntries(checks.map(k => [k, $(k).checked])) };
}
function loadBuild(b) {
    if (!b || b.v !== 1 || !Array.isArray(b.selected) || b.selected.length !== 4 || !Array.isArray(b.locked) || b.locked.length !== 4 || b.selected.some((id, i) => id !== null && byId.get(id)?.slot !== slots[i]) || b.locked.some(x => typeof x !== 'boolean')) {
        throw Error('Invalid or incompatible build code.');
    }
    const before = buildData();
    const nextMulti = validateMulti(b.multi);
    const nextTheory = window.ArmorTheory?.validate(b.theory);
    function apply(x) {
        $('goalMethod').value = 'numeric';
        // Older build codes have no custom range or absolute cap.
        $('customPercentMin').value = '0';
        $('customPercentMax').value = '100';
        $('totalWeightCap').value = '';
        for (const k of settings) {
            if (typeof x.settings?.[k] === 'string') {
                $(k).value = k === 'goal' && aliasKey(x.settings[k]) ? 'passive:' + aliasKey(x.settings[k]) : x.settings[k];
            }
        }
        if (aliasKey(x.settings?.goal)) {
            $('goalMethod').value = 'count';
        }
        for (const k of checks) {
            if (typeof x.checks?.[k] === 'boolean') {
                $(k).checked = x.checks[k];
            }
        }
        selected = x.selected.slice();
        locked = x.locked.slice();
    }
    ;
    apply(b);
    if (!limits().valid || settings.some(k => $(k).tagName === 'SELECT' && $(k).selectedIndex < 0)) {
        apply(before);
        throw Error('Invalid settings in build code.');
    }
    multi = nextMulti;
    if (window.ArmorTheory) {
        ArmorTheory.load(nextTheory);
    }
    renderMultiRows();
    updateSelects();
    $('set').value = '';
    $('suggestions').innerHTML = '';
    $('optstatus').textContent = b.settings?.frameTarget === 'custom' ? 'Build loaded. Legacy custom cap converted to its corresponding exact frame.' : 'Build loaded. Load targets now require the exact frame.';
    render();
    library();
}
function persist(fn) {
    try {
        fn();
    }
    catch (e) {
        $('persistStatus').textContent = e.message;
    }
}
$('saveLocal').onclick = () => persist(() => {
    localStorage.setItem('err-armor-v1', JSON.stringify(buildData()));
    $('persistStatus').textContent = 'Build saved on this browser.';
});
$('loadLocal').onclick = () => persist(() => {
    const s = localStorage.getItem('err-armor-v1');
    if (!s) {
        throw Error('No saved build on this browser.');
    }
    loadBuild(JSON.parse(s));
    $('persistStatus').textContent = 'Saved build loaded.';
});
$('exportBuild').onclick = () => {
    const code = btoa(unescape(encodeURIComponent(JSON.stringify(buildData()))));
    $('buildCode').value = code;
    $('buildCode').select();
    if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(code).then(() => {
            $('persistStatus').textContent = 'Build code copied.';
        }).catch(() => {
            $('persistStatus').textContent = 'Copy the selected build code manually.';
        });
    }
    else {
        $('persistStatus').textContent = 'Copy the selected build code manually.';
    }
};
$('importBuild').onclick = () => persist(() => {
    loadBuild(JSON.parse(decodeURIComponent(escape(atob($('buildCode').value.trim())))));
    $('persistStatus').textContent = 'Build code imported.';
});
$('shareBuild').onclick = () => {
    if (!/^https?:$/.test(location.protocol)) {
        $('persistStatus').textContent = 'Share links require a hosted website. Use build code for offline sharing.';
        return;
    }
    const u = new URL(location.href);
    u.hash = 'build=' + encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(buildData())))));
    $('buildCode').value = u.href;
    $('buildCode').select();
    if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(u.href).then(() => $('persistStatus').textContent = 'Share link copied.').catch(() => $('persistStatus').textContent = 'Copy the selected link manually.');
    }
    else {
        $('persistStatus').textContent = 'Copy the selected link manually.';
    }
};
updateSelects();
render();
library();
function loadInitialShare() {
    if (location.hash.startsWith('#build=')) {
        persist(() => {
            loadBuild(JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(location.hash.slice(7)))))));
            $('persistStatus').textContent = 'Shared build loaded.';
        });
    }
}
