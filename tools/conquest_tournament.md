# Whole-match Conquest AI tournament (development-only)

This is a companion to `tools/conquest_ai_benchmark.mjs` (#596), which remains the detailed civilian spending/receipt/worker-delivery profiler. The tournament uses the actual fictional RTS World and existing rule/command path to compare **complete AI policies** in the same game, not a new simulator, opponent intelligence feed, tactical advisor, or balance change. It is opt-in and deliberately not in the package publisher.

## Exact inputs and isolation

- Use pinned **Node v22.17.0** and `CIVS=none` (built-in roster). Custom-civ/online release compatibility remains a separate gate.
- Both engine folders must be complete flat snapshots of their exact Git engine subtree (including `.gdignore` and original file modes). To obtain the expected tree of a checked-out commit, `git rev-parse COMMIT:engine`. The runner independently reconstructs the Git tree and rejects a mismatch. Every child revalidates both trees; freeze the folders before starting a tournament.
- The product baseline for this initial harness is commit `6e2022a224a86acb091a7748ea407bb5891fd83a`, engine subtree `a3b656a22af24c2e9fc5152cef9566632b75f9f0`; this equals merged main `97b930fdb41fe13ed4511faa8ca43dcb493fef2c` when the harness was developed.
- The default policy-file allowlist is `commander.mjs,city.mjs,forces.mjs,warfare.mjs,civilian_macro.mjs`. The adapter refuses any other source difference, removed file, or changed shared rule/mechanics file. A reviewed additional policy-only file may be specified using `--policy-files comma,separated,names.mjs` (include the default changed files too). This is a deterministic comparison tool, not a security sandbox: review new policy source for proper public/own game-state access, no extra information, stock, commands or rules.
- For mixed trials, the normal baseline World and unchanged dependencies remain shared. Only the selected seat's commander policy executes from its exact source snapshot. The adapter uses a test-only module loading hook and exact unchanged style and save-restoration closure definitions (otherwise it refuses the mix). No extra state is written to the real Room: labels, masks, metrics, and policy selection are external. Each match starts in a **new independent Node process**.
- Before interpreting mixed results, run `controls` on the candidate. This compares all-candidate adapter execution against a true direct candidate engine and checks direct Normal, Standard, and Peace against frozen source. If a candidate intentionally changes a shared save closure/style definition, or the unhooked all-candidate control diverges, this adapter is not valid for that candidate: do not interpret its mixed result.
- The `fairness` suite compares the *same* exact source twice with complementary labels against direct, untouched execution. Every full ordered decoded snapshot, final seat metric, and save continuation must match: source-equivalent labels cannot bias the game. Its case seeds are separate from scored holdouts. The medium/large no-observer controls compare pristine final and restored state to observed final state.

## Running

Run from a checkout containing these two test files. Example (substitute real frozen engine folders and candidate subtree hash):

```sh
CIVS=none node tools/conquest_tournament.mjs \
  --base /frozen/engine --base-tree a3b656a22af24c2e9fc5152cef9566632b75f9f0 \
  --suite fairness > fairness.json
CIVS=none node tools/conquest_tournament.mjs \
  --base /frozen/engine --base-tree a3b656a22af24c2e9fc5152cef9566632b75f9f0 \
  --candidate /candidate/engine --candidate-tree CANDIDATE_ENGINE_TREE \
  --suite controls > controls.json
CIVS=none node tools/conquest_tournament.mjs \
  --base /frozen/engine --base-tree BASE_ENGINE_TREE \
  --candidate /candidate/engine --candidate-tree CANDIDATE_ENGINE_TREE \
  --suite screen > screen.json
```

Only run `--suite heldout` after the candidate passes the predeclared screen and its hash is frozen. No tuning using held-out results. The default command runs four fresh Worlds per score case: mirrored mixed A/B (same opening and civ layout, exactly complementary policy labels), direct all-frozen and direct all-candidate. Fairness has three fresh Worlds (two same-source mixed and direct frozen); the four- and eight-seat fairness cases additionally run an independent no-observer control. `--only id,id` selects cases; use `--ticks N` only for a smoke or explicitly equal-budget across versions, not a claimed full match. `--max-ms N` (default 600000) is a per-child wall timeout; the runner is serial to avoid uncontrolled host contention. Progress per finished game goes to stderr; JSON report goes to stdout. Use `--repeat-mixed` for an exact independent rerun of each mixed label assignment (recommended for finalists), and `--mixed-only` only for an explicitly scoped cohort study that is not claiming all-candidate growth. `--detail` includes all per-seat time samples and checkpoints in the score-suite output.

### Manifests fixed before scoring

| Screening ID | Map/slots | Seed | Tick budget |
|--|--|--:|--:|
| screen-coast | Sapphire Coast 2 | 41 | 7200 |
| screen-islands | Islands 2 | 654 | 7200 |
| screen-caribbean | Florida & Caribbean 8 | 731 | 3600 |
| screen-gaul | Ancient Gaul & Armorica 12 | 321 | 3600 |

| Held-out ID | Map/slots | Seed | Tick budget |
|--|--|--:|--:|
| heldout-river | River Valley 2 | 82493 | 7200 |
| heldout-desert | Dune Sea 2 | 92741 | 7200 |
| heldout-team | Team Islands 8 | 49201 | 3600 |
| heldout-west-asia | West Asia & Middle East 8 | 95247 | 3600 |
| heldout-heartland | Heartland 12 | 61983 | 3600 |
| heldout-timed-pine | Pine Inlet 2 (ordinary lobby 15-minute time victory, reported separately) | 37613 | 9000 |

Fairness seeds 29341 (River 2),38101 (Team Islands 4),51947 (West Asia 8),19983 (Heartland 12) are not scored holdouts. The early 100-tick dispatch development smoke used River seed82491; it was deliberately excluded from held-out seed selection. Fixed arrays for civs, alliance layout and map sizes are in the source and repeated in each JSON report. Time victory is an existing UI rule, not an invented score-based win; conquest horizon results remain censored even if one seat has a higher score.

For a separate predeclared cohort study, use `--suite custom --case-file cases.json`. Each case supplies id/map/size/seats/seed/ticks plus optional teams/civs and participants (public eligible seat indices), candidateSeatsA (strict nonempty subset of participants), teamHomogeneous, victory/minutes, resources/era/pop. In both mirrors nonparticipants remain frozen and are excluded from paired group totals. Odd eligible cohorts use score per participating seat, not unadjusted group totals. Team cases must contain complete alliance sides. Determine the mask from public setup before observing candidate outcomes, never select it from results.

## Metrics and claims

- Score is the actual existing `investment.scores` leaderboard points; defeated seats use the Results snapshot just before elimination. Raw live investment `World.worth` is a separate sample, not added to exit-scale score. A score lead is **not** a terminal victory. A true conquest winner/draw and the existing time rule winner remain distinct from a still-running horizon. Report censored counts and terminal outcomes separately.
- Each mirrored map/seed pair is **one independent block**, not two independent samples. The paired geometric score ratio is the mean of the two log per-seat candidate/frozen score ratios, exponentiated (null when either score is zero); same-seat crossover ratios, actual terminal wins/losses, and all-candidate versus all-frozen aggregate are separate. Never claim a percentage win-rate from four censored screening samples.
- Samples every 600 actual ticks and the reached final state: worker count, pop/pending/cap, studies/age milestones, actual credited income, ordinary existing spending record, stock, productive civilian sites. Live-seat ticks with stock <50 / cash <600 / housing-only or configured ceiling-only are descriptive pressures, not universal targets. Carry capacity is asserted to stay at existing 17.5/25. No extra game commands or resource awards. Use #596 or an isolated receipt observer for per-purchase diagnosis.
- Aggregate game-only commitment flag starts/ends, stage transitions/time, mission object starts/ends/count/active ticks and existing scheduled clocks due while no active flag are lifecycle descriptions. A changed finite own sea-schedule start marker counts a sea start; count coincident new primary/sea starts and new sea schedules while an existing primary remains active separately. These are observed game planner state transitions, not inferred physical movement, paid orders or targets. Extra game activity alone is not a quality improvement. No individual unit, location, target, or tactical detail enters telemetry.
- At opening, every 1200 reached ticks, final state, and save continuation, hash the entire serialized World and the **ordered decoded graph**: primitive values including NaN/-0, ordered own keys/Map/Set, typed bytes, shared-reference identity, and object count. The V8 raw representation can differ by context even for the same graph; report both first/repeat hashes and raw equality, but require exact decoded graph equality for fairness/controls. Existing save/rejoin and peer gates remain mandatory before a semantic production release.
- If the match has not ended, independently restore from a real save and advance original and restored 60 ticks using the same policy selection. If ended, existing terminal step must be inert. Do not compare a candidate's changed match graph to a baseline graph except when it is expected to be unchanged (same source/frozen modes/adapter equivalence).
- Wall timings are informational on the shared host (not game FPS). No release publishing or protocol/carry/civ/AI behavior is changed by these files.
