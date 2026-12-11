import argparse
from pathlib import Path
import subprocess
import sys
import tempfile


ROOT = Path(__file__).resolve().parent


def run(*args):
    print('Running ' + ' '.join(str(arg) for arg in args), flush=True)
    subprocess.run(args, cwd=ROOT, check=True)


def main():
    parser = argparse.ArgumentParser(description='Run the calculator tests.')
    parser.add_argument('--browser', action='store_true', help='Also run browser tests.')
    args = parser.parse_args()

    for test in sorted(ROOT.glob('test-*.js')):
        run('node', test.name)

    if args.browser:
        with tempfile.TemporaryDirectory() as directory:
            html = Path(directory) / 'calculator.html'
            run(sys.executable, 'build_offline.py', str(html))
            for test in sorted(ROOT.glob('test-*-ui.py')):
                run(sys.executable, test.name, str(html))

    print('All requested tests passed.')


if __name__ == '__main__':
    main()
