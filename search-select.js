/* Search directly in a passive selector. The native select retains the saved value. */
(function () {
    let opened = null;
    let serial = 0;
    const widgets = new Set();
    const normalize = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    const synonyms = [[/\bbleed\b/g, 'blood loss'], [/\bhealth\b/g, 'hp'], [/\bmana\b/g, 'fp'], [/\bregen\b/g, 'regeneration'], [/\bdodge\b/g, 'evasion'], [/\bcrit\b/g, 'critical'], [/\bash of war\b/g, 'skill'], [/\bstance damage\b/g, 'poise damage'], [/\bguarding\b/g, 'guard'], [/\bdeflecting\b/g, 'deflect'], [/\bdeflections?\b/g, 'deflect'], [/\bboost(?:s|ing|ed)?\b/g, 'increase']];
    function expanded(s) {
        let x = normalize(s);
        for (const [a, b] of synonyms) {
            x = x.replace(a, b);
        }
        return x;
    }
    const stop = new Set(['a', 'an', 'the', 'of', 'on', 'when', 'while', 'by', 'to', 'for', 'increase', 'increases', 'increased', 'increasing', 'boost', 'boosting', 'improve', 'improves', 'improved', 'improving']);
    function tokens(s) {
        return expanded(s).split(' ').filter(t => t && !stop.has(t));
    }
    function close(restoreFocus = false) {
        if (!opened) {
            return;
        }
        const w = opened;
        opened = null;
        w.panel.hidden = true;
        w.input.setAttribute('aria-expanded', 'false');
        w.input.removeAttribute('aria-activedescendant');
        w.sync();
        if (restoreFocus && w.input.isConnected) {
            w.input.focus();
        }
    }
    document.addEventListener('pointerdown', e => {
        if (opened && !opened.wrap.contains(e.target)) {
            close();
        }
    });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && opened) {
            e.preventDefault();
            e.stopPropagation();
            close(true);
        }
    }, true);
    document.addEventListener('focusin', e => {
        if (opened && !opened.wrap.contains(e.target)) {
            close();
        }
    });
    function enhance(sel, searchText, sourceDetails) {
        if (!sel || sel.dataset.searchEnhanced) {
            return;
        }
        sel.dataset.searchEnhanced = 'true';
        const label = sel.closest('label');
        const name = label?.firstChild?.textContent?.trim() || 'Passive effect';
        const wrap = document.createElement('span');
        wrap.className = 'searchable-select';
        sel.before(wrap);
        wrap.append(sel);
        sel.hidden = true;
        sel.tabIndex = -1;
        sel.setAttribute('aria-hidden', 'true');
        const input = document.createElement('input');
        input.type = 'search';
        input.className = 'select-search-input';
        input.id = 'passive-search-' + (++serial);
        input.autocomplete = 'off';
        input.spellcheck = false;
        input.setAttribute('role', 'combobox');
        input.setAttribute('aria-label', name + ': search effects or armor names');
        input.setAttribute('aria-autocomplete', 'list');
        input.setAttribute('aria-expanded', 'false');
        wrap.append(input);
        if (label) {
            label.htmlFor = input.id;
        }
        const arrow = document.createElement('button');
        arrow.type = 'button';
        arrow.className = 'select-search-trigger secondary';
        arrow.textContent = '⌄';
        arrow.title = 'Show or search options';
        arrow.setAttribute('aria-label', 'Show options for ' + name);
        arrow.tabIndex = -1;
        wrap.append(arrow);
        const panel = document.createElement('span');
        panel.className = 'select-search-panel';
        panel.hidden = true;
        wrap.append(panel);
        const results = document.createElement('span');
        results.className = 'select-search-results';
        results.id = input.id + '-results';
        results.setAttribute('role', 'listbox');
        results.setAttribute('aria-label', name + ' options');
        input.setAttribute('aria-controls', results.id);
        panel.append(results);
        const w = { wrap, input, panel, sync() {
                input.value = sel.selectedOptions[0]?.textContent || '';
                input.placeholder = 'Search effects or armor names…';
                input.title = sourceDetails?.(sel.value)?.title || input.value;
            } };
        widgets.add(w);
        w.sync();
        let active = -1;
        function buttons() {
            return [...results.querySelectorAll('button')];
        }
        function highlight(i) {
            const bs = buttons();
            active = Math.max(0, Math.min(i, bs.length - 1));
            bs.forEach((b, j) => b.classList.toggle('search-active', j === active));
            if (bs[active]) {
                input.setAttribute('aria-activedescendant', bs[active].id);
                bs[active].scrollIntoView({ block: 'nearest' });
            }
            else {
                input.removeAttribute('aria-activedescendant');
            }
        }
        function render() {
            const ts = tokens(input.value);
            results.replaceChildren();
            active = -1;
            input.removeAttribute('aria-activedescendant');
            let n = 0;
            for (const opt of sel.options) {
                if (opt.disabled) {
                    continue;
                }
                const hay = expanded(opt.textContent + ' ' + (searchText?.(opt.value) || ''));
                if (!ts.every(t => hay.includes(t))) {
                    continue;
                }
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'select-search-option';
                b.id = results.id + '-' + (++n);
                b.textContent = opt.textContent;
                const info = sourceDetails?.(opt.value);
                if (info) {
                    b.title = info.title;
                    if (info.extra) {
                        const extra = document.createElement('span');
                        extra.className = 'passive-source-details';
                        extra.textContent = info.extra;
                        b.append(extra);
                    }
                }
                b.setAttribute('role', 'option');
                b.setAttribute('aria-selected', String(opt.selected));
                b.tabIndex = -1;
                b.addEventListener('pointerdown', e => e.preventDefault());
                b.addEventListener('click', e => {
                    e.preventDefault();
                    e.stopPropagation();
                    sel.value = opt.value;
                    close();
                    sel.dispatchEvent(new Event('input', { bubbles: true }));
                    sel.dispatchEvent(new Event('change', { bubbles: true }));
                    if (input.isConnected) {
                        input.focus();
                    }
                    else {
                        document.querySelector(`select[data-list="${sel.dataset.list}"][data-index="${sel.dataset.index}"][data-field="key"]`)?.parentElement?.querySelector('input[type=search]')?.focus();
                    }
                });
                results.append(b);
            }
            if (!n) {
                const msg = document.createElement('span');
                msg.className = 'small';
                msg.textContent = 'No matching options.';
                results.append(msg);
            }
        }
        function open(clear = true) {
            if (opened === w) {
                return;
            }
            close();
            opened = w;
            panel.hidden = false;
            input.setAttribute('aria-expanded', 'true');
            if (clear) {
                input.value = '';
            }
            render();
        }
        input.addEventListener('click', () => open());
        input.addEventListener('input', e => {
            e.stopPropagation();
            open(false);
            render();
        });
        input.addEventListener('keydown', e => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                open();
                highlight(active + (e.key === 'ArrowDown' ? 1 : -1));
            }
            else if (e.key === 'Enter') {
                e.preventDefault();
                if (opened === w) {
                    (buttons()[Math.max(0, active)])?.click();
                }
                else {
                    open();
                }
            }
            else if (e.key === 'Tab' && opened === w) {
                close();
            }
            else if (opened !== w && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
                open();
            }
        });
        arrow.addEventListener('click', e => {
            e.preventDefault();
            e.stopPropagation();
            if (opened === w) {
                close(true);
            }
            else {
                input.focus();
                open();
            }
        });
        input.addEventListener('focus', () => {
            if (opened !== w) {
                input.select();
            }
        });
        sel.addEventListener('change', () => {
            if (opened !== w) {
                w.sync();
            }
        });
    }
    window.enhancePassiveSelect = enhance;
    window.refreshPassiveSelects = () => {
        for (const w of widgets) {
            if (!w.wrap.isConnected) {
                if (opened === w) {
                    close();
                }
                widgets.delete(w);
            }
            else if (opened !== w) {
                w.sync();
            }
        }
    };
})();
