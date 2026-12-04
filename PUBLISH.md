# Publishing updates

- Repository: [ChaSam1/elden-ring-reforged-armor-calculator](https://github.com/ChaSam1/elden-ring-reforged-armor-calculator)
- Branch: `main`
- Website: <https://chasam1.github.io/elden-ring-reforged-armor-calculator/>

## Updating an existing clone

Open Git Bash in the local repository folder. On the maintainer's Windows PC the checkout is currently `D:/GITHUB/elden-ring-reforged-armor-calculator`.

```bash
cd /d/GITHUB/elden-ring-reforged-armor-calculator
git rev-parse --show-toplevel
git remote -v
git status --short
```

Confirm the root is the calculator directory (not the Windows user directory) and the origin is the repository above. If the working tree is clean, pull before extracting the new update files:

```bash
git pull --ff-only origin main
```

Extract the update into the repository root and review `git status --short`. Run the tests described in [UPDATE_GUIDE.md](UPDATE_GUIDE.md), then stage only the reviewed public files and commit. For v0.6.5:

```bash
git add .
git diff --cached --stat
git commit -m "v0.6.5 - Armor names in passive selectors"
git push origin main
```

Do not run `git init` again in an existing clone, delete an unrelated lock file, or force push. If there is no Git repository in the dedicated directory, clone into a new empty folder first rather than initializing a parent directory.

## Deployment and releases

GitHub Pages uses Settings → Pages → Deploy from a branch → `main` → `/(root)`. Check the [Actions tab](https://github.com/ChaSam1/elden-ring-reforged-armor-calculator/actions) after pushing. Verify the website displays the correct version and test search, optimization, alternative worker search and cancellation, saved library persistence and sharing before tagging a release.

Create a release from `main` on GitHub with the appropriate version tag and the corresponding changelog entry. For v0.6.5, see [RELEASE_NOTES.md](RELEASE_NOTES.md). Keep the beta designation while the calculator's remaining mechanics are being verified.

Publish only reviewed public files. Approved icons may be included; raw game archives, private scripts, original descriptions, and private development packages should not be uploaded.
