(() => {
    const get = id => document.getElementById(id);
    const dialog = get('tutorialDialog');
    let advanced = false;
    let opener = null;
    function show(mode) {
        advanced = mode;
        get('tutorialTitle').textContent = mode ? 'Advanced tutorial' : 'Simple tutorial';
        get('simpleGuide').hidden = mode;
        get('advancedGuide').hidden = !mode;
        get('switchTutorial').textContent = mode ? 'Simple tutorial' : 'Advanced tutorial';
        dialog.scrollTop = 0;
    }
    for (const [id, mode] of [['simpleTutorial', false], ['advancedTutorial', true]]) {
        get(id).addEventListener('click', () => {
            opener = get(id);
            show(mode);
            if (!dialog.open) {
                dialog.showModal();
            }
        });
    }
    get('switchTutorial').addEventListener('click', () => {
        show(!advanced);
        dialog.querySelector('.tutorial-head button').focus();
    });
    dialog.addEventListener('close', () => opener?.focus());
    get('copyDiscord').addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText('feint1c');
            get('supportStatus').textContent = 'Discord username copied.';
        }
        catch {
            get('supportStatus').textContent = 'Copy the username manually: feint1c';
        }
    });
    if (window.EMBEDDED_ICONS) {
        get('docsLink').removeAttribute('href');
        get('docsLink').textContent = 'Full documentation included in source ZIP';
    }
})();
