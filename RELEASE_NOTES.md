# v0.6.4 — Armor Theorycrafting Overhaul

This update adds an optional theorycrafting workspace while keeping the normal optimizer as the default. Reforged already supports transmog, so filtering focuses on armor ownership, availability and gameplay properties rather than fashion.

- Set minimum and maximum negation/resistance requirements, maximum base poise and armor weight, and use existing minimum poise and exact frame requirements.
- Mark armor or sets owned, include or exclude sets, exclude individual pieces, and optionally avoid mapped negative passives.
- Explore representative efficient trade-offs and compare alternatives without replacing your current build. Switch between Quick (approximate), Precise (single result) and Explore (sampled alternatives). Search runs in a cancellable background worker.
- Save named builds, duplicate, rename, favorite and compare up to four; import/export a JSON collection or share individual builds. Export versioned armor-build JSON for future Build Maker development.
- Review passive-effect evidence and the new experimental Preceptor magic/fire/lightning flat-defense objective. Expanded the passive catalog to 62 numerical objectives across 315 armor records, with 106 matching-piece source categories (including 12 linked to numerical entries). Added flask recovery, spell costs, sorcery-specific modifiers, physical defense, unarmed attacks, pots and other missing effects. Unresolved values remain count-only.
- Bloodhound Knight and Marionette Soldier action-speed bonuses are now separate searchable count objectives and requirements. Their conditional speed preview retains the shared diminishing returns.
- Removed duplicate passive choices. Pick numerical effectiveness or matching armor pieces for overlapping effects; old count-only build codes migrate to the matching-piece method.

Explore is a sampled set of non-dominated alternatives, not an exhaustive Pareto frontier. Quick is approximate; complex searches can reach a work/time limit. Existing build codes remain compatible. Unverified mechanics are still labeled as estimates, and the Build Maker export is groundwork only.

**Supported Reforged version:** 2.3.10.1
