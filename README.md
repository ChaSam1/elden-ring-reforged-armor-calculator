# Elden Ring Reforged Armor Calculator

[**Open the Armor Calculator**](https://chasam1.github.io/elden-ring-reforged-armor-calculator/)

I originally made this calculator for my own theorycrafting. I couldn't find an armor calculator that did what I wanted for Reforged, and since I was already working on my own fork of the Elden Ring weapon calculator, I figured I might as well make one for armor too.

The idea is to make it easier to experiment with different armor combinations without having to constantly swap equipment around in-game.

**Supported Reforged version:** 2.3.10.1  
**Calculator version:** v0.6.5 (Beta)

## Features

- Mix and match individual armor pieces or equip entire armor sets.
- Compare damage negation, poise, resistances, weight, and passive effects.
- Optimize armor for a specific frame: Nimble, Balanced, Solid, or Massive.
- Set your own optimization priorities.
- Optionally combine multiple optimization goals or require specific passive effects. For example, maximize damage negation while keeping bonuses to jump attacks or stamina.
- Choose between balanced objectives, the original combined score, or requiring every weighted passive. See how well each objective was met and compare passive effects between builds.
- Passives with both numerical and matching-piece data appear once. Choose whether to optimize their mapped numerical strength or the number of identified armor pieces.
- Passive choices show the armor set or individual item first. Shared effects stay together, and you can search by any contributing armor name or effect. For example, search for Land of Reeds or deflecting to find Guard stability on deflect.
- Lock individual armor pieces you want to keep in your build.
- Optimize an entire set, a specific armor slot, or look for individual upgrades.
- Save, compare, and share builds.
- Enable the optional theorycrafting workspace for minimum/maximum stat limits, owned-armor and set filters, mapped-penalty exclusions, and alternative builds.
- Explore sampled efficient trade-offs, or use Quick (approximate) and Precise (single result) background searches with cancellation.
- Name, duplicate, favorite, compare and export saved builds; export individual build JSON for future Build Maker integration.

There are also simple and advanced tutorials built into the calculator if you're unsure how something works. Advanced multi-objective optimization and theorycrafting mode are off by default.

## Accuracy and Known Issues

Most of the data comes directly from the Reforged game files. Some passive effects and stacking interactions have been tested in-game, while others are still experimental.

Bloodhound Knight and Marionette Soldier action-speed bonuses can be selected separately when optimizing. These use matching-piece counts, while the conditional speed preview accounts for the shared diminishing returns.

Not every passive effect has been fully mapped yet, and some calculations, such as Faith-based poise scaling, still need further testing. I've tried to make it clear within the calculator which values have been verified and which are estimates.

You can still search for and require many effects whose exact values aren't known, including flask recovery, spell costs and individual spell modifiers. For those effects, the calculator counts matching armor pieces rather than guessing a percentage. Missing numerical data doesn't mean an armor piece has no effect. The new Preceptor magic, fire and lightning flat-defense rate is extracted from the regulation but combined stacking and final in-game defense remain experimental; it is not damage negation. Explore returns a representative sampled non-dominated set, not a complete Pareto frontier. Quick is approximate; Precise reports a work limit rather than claiming an unproven result.

The calculator includes in-game armor icons, although a few are currently missing. Original item descriptions are replaced with effect summaries, and DLC filtering is still limited at the moment.

If you notice anything that doesn't match what you're seeing in-game, please let me know.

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
- [Changelog](CHANGELOG.md)
- [Updating the Calculator](UPDATE_GUIDE.md)
- [Publishing Guide](PUBLISH.md)

## Credits

Thanks to the Elden Ring Reforged team for their work on the mod and to FromSoftware and Bandai Namco for Elden Ring.

This is an unofficial community project and is not affiliated with the Reforged development team, FromSoftware, or Bandai Namco. All game and mod assets belong to their respective owners.

A software license for the calculator code has not yet been selected.
