# Elden Ring Reforged Armor Calculator

[**Open the Armor Calculator**](https://chasam1.github.io/elden-ring-reforged-armor-calculator/)

I originally made this calculator for my own theorycrafting. I couldn't find an armor calculator that did what I wanted for Reforged, and since I was already working on my own fork of the Elden Ring weapon calculator, I figured I might as well make one for armor too.

The idea is to make it easier to experiment with different armor combinations without having to constantly swap equipment around in-game.

**Supported Reforged version:** 2.3.10.1  
**Calculator version:** v1.0.1

## What it does

- Mix and match armor and compare weight, poise, damage negation, resistances and passives.
- Find armor for a specific frame or custom equip-load percentage range. Optionally cap actual equipped weight (armor plus other gear) and lock pieces you want to keep.
- Search for passives by effect or armor name. Advanced optimization lets you combine goals or require specific bonuses.
- Use the optional theorycrafting tools to set stat limits, filter owned armor and explore alternative builds.
- Save, compare and share builds.

For a simple build, pick a frame and an optimization goal, then hit Optimize. The tutorials in the calculator explain the other options.

## Accuracy and known issues

Most of the data comes from the Reforged game files. Some passive values have been checked in-game, but not all of the stacking rules are known. The calculator marks estimates and counts matching pieces when the actual bonus is unknown.

Faith-based poise scaling still needs testing. Bloodhound Knight and Marionette Soldier speed bonuses are conditional; the optimizer counts matching pieces rather than optimizing their combined action speed directly. Some armor icons are missing and DLC filtering is incomplete. Item descriptions are replaced with effect summaries.

Quick search gives an approximate result. Explore shows a sample of useful alternatives, not every possible trade-off. Balanced searches can be paused and resumed; if you accept a result before the search finishes, it may not be the best possible build.

If something doesn't match the game, please let me know.

## Feedback and Contributions

I'm still fairly inexperienced when it comes to development, so any feedback, suggestions, corrections, or contributions are appreciated.

Whether you've found a bug, have an idea for a new feature, want to help verify values in-game, or know a better way of implementing something, feel free to reach out.

I'm also completely open to someone with more development experience helping maintain the calculator or eventually taking over the project if they're interested. Ultimately, I'd just like the Reforged community to have a useful and reliable tool for armor theorycrafting.

## Contact

If you encounter any bugs, incorrect values, calculation errors, or have suggestions, you can contact me through:

- [GitHub Issues](https://github.com/ChaSam1/elden-ring-reforged-armor-calculator/issues)
- **Discord:** feint1c
- **Email:** feinticesportscoaching@gmail.com

When reporting an issue, please include as much relevant information as possible so that it can be reproduced.

## Other Links

- [My Reforged Weapon Calculator Fork](https://github.com/ChaSam1/elden-ring-weapon-calculator)
- [Elden Ring Reforged Armor Wiki](https://err.fandom.com/wiki/Armor)

## Running locally and testing

The calculator is a static site. You can serve it locally from the repository folder with Python:

```sh
python -m http.server 8000
```

Open `http://localhost:8000` in your browser. No JavaScript packages are needed to run the site.

The calculation tests require Node.js 20 or newer. Run them with `python run_tests.py`.

For the browser tests, install Playwright and its Chromium browser first:

```sh
python -m pip install -r requirements-dev.txt
python -m playwright install chromium
python run_tests.py --browser
```

The browser tests use a temporary standalone HTML build. On Linux, if you use a system Chromium instead, set the `CHROMIUM_PATH` environment variable to its executable path. To build a standalone copy yourself, run `python build_offline.py local.html`.

## Credits

Thanks to the Elden Ring Reforged team for their work on the mod and to FromSoftware and Bandai Namco for Elden Ring.

This is an unofficial community project and is not affiliated with the Reforged development team, FromSoftware, or Bandai Namco. All game and mod assets belong to their respective owners.

## License

The calculator code is licensed under the [MIT License](LICENSE). Game and mod assets and extracted game data are not covered by this license.
