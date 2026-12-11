/* Scoped passive rates. Only separable objectives enter the optimizer. */
(function (root) {
    const labels = { in_game: 'In-game verified', source: 'Source verified', experimental: 'Experimental', unverified: 'Unverified' };
    function records(a, data) {
        return a ? data.entries[a.id] || [] : [];
    }
    function matching(items, key, data) {
        return items.flatMap(a => records(a, data)).filter(x => x.metric === key);
    }
    function verification(rows) {
        return rows.length === 0 ? 'unverified' : rows.every(r => r.verification === 'in_game') ? 'in_game' : rows.every(r => r.verification === 'source') ? 'source' : 'experimental';
    }
    function factor(items, key, data) {
        const rs = matching(items, key, data);
        if (data.metrics[key].stacking === 'diminishing_speed') {
            const ordered = [...new Map(rs.map(r => [r.activeId, r])).values()].sort((a, b) => a.order - b.order);
            return ordered.reduce((p, r, i) => p * (1 + (r.rate - 1) * ([1, .75, .5, .5][i] ?? .25)), 1);
        }
        return rs.reduce((p, r) => p * r.rate, 1);
    }
    function score(a, key, data) {
        if (data.metrics[key].objective === false) {
            throw new Error('Display-only passive is not an independent objective');
        }
        return data.metrics[key].direction * Math.log(factor([a], key, data));
    }
    function summary(items, data) {
        return Object.entries(data.metrics).map(([key, m]) => ({ key, ...m, verification: verification(matching(items, key, data)), rate: factor(items, key, data), pieces: items.filter(a => records(a, data).some(x => x.metric === key)).length }));
    }
    const api = { records, factor, score, summary, labels };
    if (typeof module !== 'undefined') {
        module.exports = api;
    }
    else {
        root.ArmorPassives = api;
    }
})(typeof self !== 'undefined' ? self : globalThis);
