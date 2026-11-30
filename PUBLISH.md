# GitHub publication

Repository: `ChaSam1/elden-ring-reforged-armor-calculator`, branch `main`. The expected Pages URL is `https://chasam1.github.io/elden-ring-reforged-armor-calculator/` once configured. Review rights before making the repository public. Create an empty repository on GitHub (no initial README/license/gitignore), extract the **public** ZIP, and open Git Bash in that folder. If the repository already exists with content, clone it instead and merge the reviewed files; do not force push.

```sh
git init -b main
git add .
git commit -m "Release armor calculator v0.5.0"
git remote add origin https://github.com/ChaSam1/elden-ring-reforged-armor-calculator.git
git push -u origin main
```

Under Settings → Pages, select Deploy from a branch, `main`, `/(root)`, Save. Once the site is deployed, open it, check tutorials, exact frames, build sharing and local persistence. Then `git tag -a v0.5.0 -m "First public beta"` and `git push origin v0.5.0`. Create the GitHub Release using that tag and the changelog. Do not attach the private local ZIP. Link back to the armor site from the weapon calculator only after verifying the live URL.
