## v0.6.5 — Armor names in passive selectors

- Prefix numerical and matching-piece passive choices with their associated armor set(s) or individual item(s). Use a set label only for effects identified across multiple slots; shared sources stay in one option with an expanded source list if needed.
- Apply source labels in primary, weighted and required selectors, armory effect filter and objective/requirement feedback. All passive keys, evaluation methods, scoring and old build codes remain unchanged.

## v0.6.4 — Armor theorycrafting overhaul

- Expose Bloodhound Knight action speed after nearby blood loss and Marionette Soldier action speed after damage as separate searchable matching-piece objectives, requirements and armory filters. Five Bloodhound records (four slots plus altered chest) and three Marionette records (two slots plus alternate helmet). Preserve the shared script-order speed preview; numerical speed optimization remains unsupported. Add trigger-specific search aliases and regression tests.

- Expanded passive audit: 22 additional description-based categories, nine new experimental numerical objectives, and additional storm/kick mappings. Total: 315 numerical records, 62 numerical objectives, 106 matching-piece source categories, and 687 records with at least one identified effect. Preserve unified selectors and legacy aliases.

- Unify reviewed duplicate passive selectors (Messmer flame/Fire Knight damage and Preceptor flat elemental defense). Numerical scoring uses mapped rates; matching-piece scoring uses all identified beneficial pieces without guessing rates. The Messmer effect retains five mapped and ten identified pieces. Reject duplicate positive weights for one passive, migrate legacy count-only IDs, and include mapped/identified counts in comparisons.

- Add optional theorycrafting mode with minimum and maximum armor-only negation and resistance constraints, maximum armor weight and base poise, plus existing exact frame and minimum poise requirements.
- Add owned-only, individual exclusion, set inclusion/exclusion and mapped negative-passive filters. Mark ownership by piece or set; appearance is handled by Reforged transmog rather than a fashion objective.
- Explore representative weighted trade-offs and remove dominated candidates within the sample (including weight); display individual objective scores and a selectable two-axis plot. Apply alternatives explicitly. Quick uses reduced candidate lists; Precise uses the chosen existing strategy on full candidate lists. All search modes respect constraints and locked slots, with no complete Pareto guarantee.
- Run the theorycrafting searches in a cancellable Web Worker with progress and a 45-second timeout; normal optimization is unchanged when disabled. Normal Optimize retains single-piece suggestions and respects enabled stat/collection constraints.
- Add named local build library with duplication, favorites, renaming, side-by-side comparison of up to four builds, collection JSON import/export and individual share links/build codes. Add versioned armor build JSON export as groundwork for the future Build Maker, not a connected integration.
- Add Preceptor/Mask of Confidence experimental magic/fire/lightning flat-defense rate (+10% extracted per-piece field, not damage negation or Holy defense). Initial numerical coverage was 297 records and 53 objectives. Improve passive evidence display with source IDs, known conditions, and raw duration fields where available; shared-effect stacking and unresolved effects remain uncertain.
- Retain all base armor formulas, icon assets, previous build-code compatibility and the standard default. Add exhaustive search comparisons and theorycrafting browser tests; live HTTP checks remain pending.

## v0.5.4 — Balanced multi-objective optimization

- Add three opt-in advanced strategies: balanced objectives, original maximum combined score, and require every positively weighted passive. New advanced builds default to balanced; old enabled build codes retain combined scoring.
- Compute individually achievable objective maxima under the current frame, weight, poise, locks, filters, mode and required passives. Balanced utility favors improvements to weaker objectives using a weighted logarithm with a 5% floor; negative score ranges are shifted from the feasible minimum.
- Add objective performance indicators and mapped passive/count comparisons between baseline and current builds.
- Preserve exact frame limits, existing normal optimization, searchable selectors and the underlying armor data. Balanced search has a 5 million node work limit; if exceeded, it reports the limit and leaves the build unchanged.
- Add 180 exhaustive balanced comparisons and browser regression coverage for the Land of Reeds / Messmer example, strategy selection, performance, persistence, and mobile layouts.

# Changelog

## v0.5.3 — Direct passive dropdown search

- Type directly in passive selectors instead of using a separate Search button.
- Search recognizes guarding/guard, deflecting/deflect, and descriptive wording such as “boosting guarding stability when deflecting.”
- Verified the existing Guard stability on deflect category is searchable by Land of Reeds and White Reed armor names in primary, weighted, required and armory selectors. Its numerical strength remains unverified.
- Retain keyboard navigation, selected values, build import compatibility, mobile layout and all optimizer constraints.
- Refresh the search assets on deployment and update the tutorials. No gameplay data or formulas changed.

## v0.5.2 — Searchable passives and expanded effect coverage

- Search passive dropdowns by effect name, armor name, and common terms such as bleed and regen. Search is available in the main goal, advanced priorities and requirements, custom effect tags, and armory filters.
- Added 8 numerical passive objectives, bringing the total to 52. Numerical coverage increased from 252 to 290 armor pieces. New rates are derived from the current regulation data; activation and stacking remain experimental.
- Added 82 description-based effect categories covering 400 armor pieces. These can be used as matching-piece goals, weighted priorities, and requirements without guessing their numerical strength. Together, the two catalogs identify effects for 675 distinct armor records.
- Display count-only effects in the armor database, piece details, and equipped summary. Percentage thresholds remain unavailable for count-only effects.
- Advanced optimization remains optional and disabled by default. Exact frame requirements, locks, base armor formulas, and older build codes are preserved.
- Updated the tutorials, documentation, and catalog regression tests. The passive catalog can be regenerated with `expand_catalog.py` using the private source data described in the update guide.

## v0.5.1 — Optional advanced optimization

- Add an opt-in multi-objective mode (off by default). The selected normal objective can be combined with up to eight additional independently normalized numerical passive objectives.
- Add up to eight mandatory passive requirements: beneficial mapped-piece counts, effect-tag counts, or minimum numerical armor-only benefit for independent metrics. Estimated mechanics remain estimates; conditional speed supports counts only.
- Enforce all requirements across full-set optimization, selected-slot optimization and individual replacement suggestions while preserving exact frames and locks.
- Persist the new settings in build codes and local storage; older codes load with advanced mode disabled.
- Preserve the GitHub header icon, armor data, existing game formulas and normal optimization mode. Update tutorials and add constrained search regression tests.

## v0.5.0 — First public beta

- Retains v0.4.3 gameplay formulas, exact frame constraints, passive mappings and tutorials.
- Adds release documentation, mod update workflow and link to the weapon calculator project.
- Public package includes 754 armor icons after permission confirmation; 19 missing icon IDs use placeholders. Verbatim item descriptions remain excluded.
- Known limitations remain: partial passive coverage, experimental Faith/FP and damage stacking, provisional set and availability data.

## v0.4.3 — Tutorials and release polish

- Add simple and advanced tutorial dialogs, keyboard dismissal and focus restoration.
- Add support contacts, version-specific header, credits and mobile layout improvements.
- Keep all gameplay data, formulas, optimizer and build-code schema unchanged.
- Public asset permissions and hosted release still pending.

## v0.4.2 — Verification and conditional speed

- Recorded Champion, Kaiden and mixed HP in-game fixtures; per-effect verification labels with conservative mixed-build status.
- Added script-ordered shared diminishing returns for conditional Bloodhound and Marionette action speed (eight additional mapped pieces, 252 total). Display only; no new optimization objective.
- Kept all 44 existing numerical objectives, base armor calculations and exact frame constraints unchanged.
- Clarified manual Faith input and unresolved effects; retained experimental automatic Faith curve.
- Added reproducible verification mapping and regression tests.

## v0.4.1 — Expanded scoped passive effects

- Expand numerical mappings from 32 to 244 armor pieces and optimization objectives from 4 to 44.
- Map scoped spell-school and attack-type bonuses from the regulation-derived fields and current English descriptions; clearly mark estimated stacking.
- Add script-backed Chain movement, Dryleaf skill speed and Battlemage FP regeneration factors; add skill FP cost-check estimates.
- Display known scarab, Guardian Garb and Silver Tear Mask penalties separately from base totals.
- Group passive objectives, filter the armory by mapped effects, and display individual numerical values in search results.
- Preserve base formulas, build-code schema, exact frame constraints and optimizer engine.
- Add 220 exhaustive passive-objective comparisons and expanded UI tests. General diminishing returns and unmapped effects are still unresolved.

## v0.4.0 — Numerical passive preview

- Add separate numerical armor-only previews for HP, FP, maximum stamina and evasion stamina cost.
- Add four corresponding optimizer objectives, including negative HP modifiers.
- Extract direct resident rates from the existing regulation-derived JSON and Iron evasion multipliers from the supplied HKS; keep unverified HP/FP/stamina stacking explicitly experimental.
- Add traceable source IDs, numerical breakdown, reusable build scripts and regression tests.
- Retain the exact frame constraints, icons, build-code schema and base armor calculations from v0.3.2.
- Do not apply numerical previews to character defense, equip load, poise or unmodeled passive effects.


## 0.3.2 — Exact equipment-load frames

- Replace lighter-inclusive and custom load targets with four exact frames: Nimble, Balanced, Solid, Massive.
- Enforce inclusive lower and exclusive upper weight limits in full-set, slot and suggestion modes; Massive has no upper limit.
- Show required armor weight range and below/above/matches status, and report infeasible constraints instead of falling back to a lighter frame.
- Preserve older named-frame build codes; migrate legacy custom caps to their corresponding frame with a notice.
- Add 100 exhaustive exact-range comparisons plus full-catalog and UI tests.

## 0.3.1 — Optimization target usability

- Explain all three optimization modes and when a target slot is applicable.
- Mark locked target choices, explain how to unlock them, and prevent optimization of a locked target.
- Highlight the chosen target in the armor builder and use mode-specific action labels.
- Keep the selected target unchanged when switching modes or locks; preserve data, build-code format and optimization calculations.

## 0.3.0 — Development preview (Reforged 2.3.10.1)

- Integrated 754 validated WebP inventory textures, with selectable male/female icons and placeholders for unavailable IDs. 19 requested IDs (15700–15718) were absent from the supplied archive, covering 18 armor records.
- Added visual armor browsing, comparison, piece details and replacement suggestions.
- Added per-slot optimization and best single-piece score-improving suggestions per unlocked slot.
- Added per-piece weight, poise and damage-negation filters; optional exclusion of identified Tarnished Pack pieces (icon ID range 15700–15718). This is not a complete DLC entitlement classifier.
- Added optional calculation of other equipment weight from three right-hand and three left-hand weights, using the maximum in each hand plus extra gear (Reforged changelog 2.1.0.0).
- Added opt-in Faith curve estimate using 99 rows of SpEffectParam (158701–158799), retaining manual mode as default. Reciprocal interpretation of float at byte 436 is not independently verified.
- Added share-link encoding/decoding for a hosted site; portable build codes remain available offline.
- Preserved v0.2.0 data and base optimizer. Passive effects remain descriptive/individual; no new combined passive values or passive-strength optimization.
- Regression tests and embedded browser interaction checks passed. Real file navigation, hosted URL round-trip and persistent local storage could not be tested in this restricted browser environment.

## 0.2.0

Reforged load frames and strict weight budgets, manual Faith adjustment, normalized weighted optimization, automatic baseline comparison, local save and portable build codes, individual decoded modifiers.

## 0.1.0

Initial armor set builder, extracted catalog, base armor calculations, search and weight-constrained optimization.
