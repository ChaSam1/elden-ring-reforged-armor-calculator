# v0.5.4 — Balanced multi-objective optimization

Advanced optimization now offers three strategies: Balanced objectives, Maximum combined score, and Require every selected passive. Balanced objectives is the default for new advanced builds and favors improving weaker goals instead of sacrificing an entire passive for another goal. Existing saved advanced builds keep the original combined strategy unless changed manually.

- Objective performance is measured against the best individually achievable scores under the current constraints.
- Passive effects are included in baseline comparisons, including matching-piece counts for effects without confirmed numerical values.
- Exact frame limits, locks, mandatory requirements and the existing normal optimizer are retained.
- Advanced optimization remains disabled by default.

Experimental effects are still estimates. The balanced search reports a work limit rather than returning an unproven optimal build if the search becomes too large.

**Supported Reforged version:** 2.3.10.1
