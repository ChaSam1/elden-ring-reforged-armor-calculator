'use strict';

// The standard interface wraps the independent adaptive engine.
// The classic calculator continues to use app.js and engine.js.
const AdaptiveUI = (() => {
    const A = PSAAdaptive;
    const el = id => document.getElementById(id);
    const buttons = [...document.querySelectorAll('[data-preference]')];
    const formatInputs = ['game', 'decimals', 'unit'];
    let session = null;
    let snapshots = [];
    let records = [];
    let measuredDistance = null;

    const responses = {
        'strong-a': 'Strong A',
        'slight-a': 'Slight A',
        'strong-b': 'Strong B',
        'slight-b': 'Slight B',
        equal: 'Equal',
        unsure: 'Unsure'
    };

    const outcomes = {
        'confirmation-required': 'Confirmation requested',
        confirmed: 'Preference confirmed',
        'conflicting-confirmation': 'Conflicting feedback',
        'unconfirmed-budget': 'Not confirmed within budget',
        equal: 'Equal preference',
        unsure: 'Uncertain',
        'strong-a': 'Preference accepted',
        'strong-b': 'Preference accepted'
    };

    const reasons = {
        converged: 'Search interval reached the experimental convergence threshold.',
        'comparison-limit': 'Comparison budget reached.',
        indistinguishable: 'Repeated equal preferences; no clear difference was established.',
        'uncertain-or-conflicting': 'Repeated uncertain or conflicting feedback.',
        'player-ended': 'Testing ended by your choice.',
        'precision-limit': 'Displayed sensitivity precision prevented further meaningful comparison.',
        'challengers-complete': 'Nearby challenger tests completed.',
        'expansion-tested': 'Expanded candidate testing completed.'
    };

    function cm(value) {
        if (!measuredDistance) return '';
        // Use the sensitivity the player can actually enter, not hidden digits.
        const shown = Number(PSAFormat.numeric(value, display));
        if (shown <= 0) return '';
        return `${PSA.physical(shown, session.initial, measuredDistance).toFixed(2)} cm/360`;
    }

    function precisionIssue(pair) {
        return PSAFormat.precisionIssue([pair.a, pair.b], display);
    }

    function renderHistory() {
        el('adaptiveHistoryPanel').hidden = records.length === 0;
        const rows = records.map((record, index) => {
            const tr = document.createElement('tr');
            for (const value of [index + 1, record.phase, record.a, record.b, record.response, record.outcome]) {
                const td = document.createElement('td');
                td.textContent = value;
                tr.append(td);
            }
            return tr;
        });
        el('adaptiveHistory').replaceChildren(...rows);
    }

    function render() {
        if (!session) return;
        const phase = session.phase;
        const pair = A.pair(session);
        const result = A.result(session);
        const searching = phase === 'search';
        const comparing = searching || phase === 'validation';
        const resultVisible = phase === 'preliminary' || phase === 'done';
        const used = searching ? session.searchAttempts : session.validationAttempts;
        const limit = searching ? A.CONFIG.searchLimit : A.CONFIG.validationLimit;
        el('adaptivePanel').hidden = false;
        el('setup').hidden = true;
        el('adaptiveComparison').hidden = !comparing;
        el('adaptiveExpansion').hidden = phase !== 'expansion-offer';
        el('adaptiveResult').hidden = !resultVisible;
        el('adaptiveTitle').textContent = searching ? 'Adaptive PSA' : phase === 'done' ? 'Adaptive PSA result' : phase === 'preliminary' ? 'Preliminary result' : 'Optional validation';
        el('adaptiveCount').textContent = comparing
            ? `${searching ? 'Search' : 'Validation'} comparison ${used + 1} of up to ${limit}`
            : `${session.searchAttempts} search attempts · ${session.validationAttempts} validation attempts`;
        el('adaptiveProgress').hidden = !comparing;
        el('adaptiveProgress').setAttribute('aria-valuemax', limit);
        el('adaptiveProgress').setAttribute('aria-valuenow', used);
        el('adaptiveBar').style.width = `${100 * used / limit}%`;
        el('adaptiveUndo').disabled = snapshots.length === 0;
        for (const id of formatInputs) el(id).disabled = Boolean(pair?.confirmation);
        el('adaptiveFormatLock').hidden = !pair?.confirmation;

        if (comparing && pair) {
            el('adaptiveInstructions').textContent = pair.confirmation
                ? 'Confirmation: test the same two sensitivities again, in the reversed order (A, then B).'
                : 'Test A, then B, using the same tasks and equal time. Give yourself time to adjust before judging performance, control and comfort.';
            el('adaptiveA').textContent = fmt(pair.a);
            el('adaptiveB').textContent = fmt(pair.b);
            el('adaptiveACm').textContent = cm(pair.a);
            el('adaptiveBCm').textContent = cm(pair.b);
            const issue = precisionIssue(pair);
            el('adaptivePrecision').hidden = !issue;
            el('adaptivePrecision').textContent = issue;
            for (const button of buttons) button.disabled = Boolean(issue);
            el('adaptiveStop').textContent = issue ? 'Finish at precision limit' : 'Finish early';
        }

        if (phase === 'expansion-offer') {
            const offer = A.expansionOffer(session);
            el('adaptiveExpansionText').textContent = `You confirmed a preference near the original boundary (${fmt(offer.boundary)}). You can test ${fmt(offer.candidate)} instead, or keep the original boundaries. Expansion is optional.`;
        }

        if (resultVisible) {
            const shown = Number(PSAFormat.numeric(result.recommendation, display));
            const usable = shown > 0;
            el('adaptiveResultTitle').textContent = phase === 'preliminary' ? 'Preliminary recommended sensitivity' : 'Recommended sensitivity';
            el('adaptiveResultValue').textContent = usable ? fmt(result.recommendation) : 'No positive displayed value';
            el('adaptiveResultCm').textContent = cm(result.recommendation);
            // Search and validation can end for the same reason. Show each reason only once.
            const resultReasons = [reasons[result.searchReason], reasons[result.validationReason]].filter(Boolean);
            el('adaptiveReason').textContent = [...new Set(resultReasons)].join(' ');
            el('adaptiveEvidence').textContent = result.evidence === 'confirmed-challenger'
                ? 'A challenger won two comparisons. This is comparison evidence, not proof of long-term superiority.'
                : 'This is a geometric midpoint estimate, not necessarily a sensitivity you have directly tested. Validate it in-game before settling on it.';
            const warning = !usable ? 'The estimate rounds to zero. Choose a higher supported precision before copying.'
                : result.searchReason === 'converged' ? '' : 'The search ended before the interval converged. Treat the recommendation as provisional.';
            el('adaptiveResultWarning').hidden = !warning;
            el('adaptiveResultWarning').textContent = warning;
            el('adaptiveCopy').disabled = !usable;
            el('adaptiveValidate').hidden = phase !== 'preliminary';
            el('adaptiveKeep').hidden = phase !== 'preliminary';
        }
        renderHistory();
    }

    function transition(next, status = '', record = null) {
        snapshots.push({ session, records: records.slice(), format: formatInputs.map(id => el(id).value) });
        session = next;
        if (record) records.push(record);
        el('adaptiveStatus').textContent = status;
        render();
    }

    function choose(response) {
        const pair = A.pair(session);
        if (!pair || precisionIssue(pair)) return;
        const next = A.choose(session, response);
        const event = next.history[next.history.length - 1];
        transition(next, '', {
            phase: pair.kind + (pair.confirmation ? ' (confirmation)' : ''),
            a: fmt(pair.a),
            b: fmt(pair.b),
            response: responses[response],
            outcome: outcomes[event.outcome] || event.outcome
        });
    }

    function start(initial, distance) {
        const next = A.create(initial);
        session = next;
        measuredDistance = distance;
        snapshots = [];
        records = [];
        el('adaptiveStatus').textContent = '';
        el('adaptiveHistoryPanel').open = false;
        render();
    }

    function undo() {
        const previous = snapshots.pop();
        if (!previous) return;
        session = previous.session;
        records = previous.records;
        // Restore the formatting used when the undone decision was made.
        formatInputs.forEach((id, index) => { el(id).value = previous.format[index]; });
        el('adaptiveStatus').textContent = 'Last action undone.';
        updateFormat();
    }

    function restart() {
        if (snapshots.length && !confirm('Start over and clear the current comparison history?')) return;
        session = null;
        records = [];
        snapshots = [];
        el('adaptivePanel').hidden = true;
        for (const id of formatInputs) el(id).disabled = false;
        el('setup').hidden = false;
    }

    function expansion(approved) {
        const offer = A.expansionOffer(session);
        transition(A.respondExpansion(session, approved), '', {
            phase: 'Expansion decision',
            a: fmt(offer.boundary),
            b: fmt(offer.candidate),
            response: approved ? 'Approved' : 'Declined',
            outcome: approved ? 'Test expanded candidate' : 'Keep original boundaries'
        });
    }

    for (const button of buttons) button.onclick = () => choose(button.dataset.preference);
    el('adaptiveUndo').onclick = undo;
    el('adaptiveRestart').onclick = restart;
    el('adaptiveValidate').onclick = () => transition(A.startValidation(session));
    el('adaptiveKeep').onclick = () => transition(A.finish(session), 'Estimate kept.');
    el('adaptiveApprove').onclick = () => expansion(true);
    el('adaptiveDecline').onclick = () => expansion(false);
    el('adaptiveStop').onclick = () => {
        const issue = precisionIssue(A.pair(session));
        transition(A.finish(session, issue ? 'precision-limit' : 'player-ended'));
    };
    el('adaptiveCopy').onclick = async () => {
        const value = PSAFormat.numeric(A.result(session).recommendation, display);
        if (Number(value) <= 0) return;
        try {
            await navigator.clipboard.writeText(value);
            el('adaptiveStatus').textContent = 'Copied.';
        } catch {
            el('adaptiveStatus').textContent = 'Clipboard unavailable. Select and copy the displayed result manually.';
        }
    };

    return { active: () => session !== null, start, render };
})();
