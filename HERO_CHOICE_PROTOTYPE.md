# Starting and replacement hero identity prototype

**Explicitly available in the Standard Solo local playtest setup; not enabled
by default and not a completed multiplayer feature.** Open **Playtest rules**
and turn on **Choose hero identities**, then Apply. No environment variable,
developer switch, scenario format, saved setup/preset format or online
protocol change is required. The capability is attached to the new local
match, not stored as a user preference.

## Local Standard Solo

* The setup screen exposes **Choose hero** only in the opted-in ordinary
  Standard Solo setup. The native modal searches the existing 37 hero names
  and shows their existing portrait crops. Random is the initial selection.
  No selection writes a preference or sends an order; cancel leaves the
  previous setup choice intact. The choice lasts only for the current
  setup visit and is not saved into presets, shared setup codes or profiles.
* The bridge accepts an optional exact integer `startingHero` only in this
  local opt-in context. The stable roster IDs are the existing baker and
  simulation IDs, 189–225. The unchanged seeded draw always happens first.
  A chosen identity already held by an AI swaps with that AI's existing draw,
  retaining unique identities and all other draws. If the chosen portrait was
  not dealt, only the human's identity changes. A missing, malformed or
  unrecognized choice retains the normal seed deal.
* Existing hero identity is already public in the initialization roster.
  The prototype adds only an explicitly scoped local capability and own
  identity report. The ordinary live portrait is updated when the bridge
  confirms it, never on selecting a row in the chooser.

## Replacement

The same modal opens from the existing HQ hero recruitment action when
permitted in an opted-in match. Keep the current identity or select another
existing portrait that is not assigned to another player. The confirmation
uses the existing ordinary queue/cost/population/availability path and
revalidates the currently selected owned HQ. The chosen ID is metadata on
the successful paid receipt, not a separate order. It is committed only after
the corresponding existing recruitment succeeds. A cancelled, rejected,
or blocked order never changes the current picture; ordinary refunds remain
unchanged. The receipt and identity are normal plain saved world data.

No hero mechanics, effects, prices, combat behaviors, powers, level, stats,
or role definitions are changed. Older saves and ordinary rooms without the
opt-in still use their original identity behavior. Watch, multiplayer, all
authored scenario versions, Conquest, City, Frontline, special modes and
benchmarks cannot opt in.

## Multiplayer and eventual production

An authoritative multiplayer choice cannot be a client-local preference:
all clients must agree on the selected stable identities and receive confirmed
replacement identity changes through the shared timeline. A future coordinated
change needs agreed room/replay/save compatibility, validation against
simultaneous duplicate choices, pre-start readiness semantics, and the
appropriate new version/token only after the active protocol reservation is
resolved. This playtest claims none of those shared-session changes. The local Standard
Solo capability does not activate in online rooms.

## Verification

- `tools/hero_choice_identity_test.mjs`: real local TCP source path with versioned opt-in
  on/off plus all five accepted authored scenario schema openings, untouched
  seeded deal, all 37 stable IDs and unique swap behavior,
  malformed/occupied choices, existing receipt payment/refund, blocked
  completion, successful recruitment, old receipt compatibility and save roundtrip. The HQ lifecycle
  uses a passive fixture with its starting hero row removed directly; no
  combat, death event, or autonomous battle stepping is involved.
- `tools/hero_choice_ui_test.gd`: actual shared native modal and exact existing
  portrait sheet, 1024×600 / 1600×900 / 1920×1080, search/selection/cancel,
  exact start/recruit commands, stale selection and confirmed identity,
  default-off and Watch/online/scenario isolation.

Full baked Windows integration and real multiplayer are not certified here.
