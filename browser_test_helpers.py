import os
from pathlib import Path
import re


def launch_browser(playwright):
    executable = os.environ.get('CHROMIUM_PATH')
    if executable:
        return playwright.chromium.launch(executable_path=executable)
    return playwright.chromium.launch()


def read_test_page(path):
    html = Path(path).read_text(encoding='utf-8')
    # These tests exercise controls and calculations, not the icon files.
    return re.sub(
        r'window\.EMBEDDED_ICONS=\{.*?\};',
        'window.EMBEDDED_ICONS={};',
        html,
        count=1,
    )
