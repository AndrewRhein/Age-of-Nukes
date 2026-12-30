# Squad command entities

Rifle squads are selected and ordered as stable game entities. Members still
exist separately for their displayed poses, individual health, movement,
collision, and casualties. There is no special leader whose death cancels
a selected squad or an in-flight network order.

- A click on a member or the small ground gap between adjacent members
  selects the whole owned squad. Control groups and roster cards keep their
  existing squad membership/deployed counts.
- The native client sends one signed squad token per selected squad, rather
  than one ID per soldier. The engine expands it against the live owned,
  deployed members on the scheduled tick. Positive actor IDs still work
  for saved/legacy commands; Delete remains explicitly individual.
- Each squad counts once in the formation vote. Even its last survivor
  occupies its own formation block. Move previews draw a single outlined
  destination footprint per squad plus the ordinary individual-unit dots.
- Shift-queued legs share a saved barrier per squad. Early arrivals wait
  for the remaining participants before proceeding, can defend in place,
  and do not independently chase while waiting. The leg starts for all
  survivors on the same tick; casualties and removed orders cannot keep
  it waiting. A full squad queue rejects the whole squad's added leg.
- When several squads converge on a stationary game structure, members
  that are substantially separated from their squad can leave obsolete
  outer formation slots once at least half the block is close to the
  contact. They retain the same attack order and use the existing approach.
  The crowded four-squad forest fixture shrank its peak radius from 5.38
  to 4.43 game tiles, with all 60 actors still engaging. Across the six
  tested seed/gap/offset variants, all 60 engaged in each; worst case
  improved from 6.16 to 5.87 tiles, although one offset case spread a bit
  more (5.50 to 5.87). This is not a universal tight-formation guarantee.
- Idle squads now retain their fixed formation slots. A file disrupted by
  traffic returns to its own slot without shifting the other ranks.
  Temporarily blocked files wait for the recorded external obstruction
  or terrain to clear, then make a bounded correction and one final
  settling pass. In the parked-hull regression, maximum halt-slot error
  dropped from 1.16 to 0.011 tiles after the hull moved, with no jitter;
  save/reload preserves the entire clearance sequence.
- Dome Surge invalidates obsolete pre-displacement formation hints, so
  surviving squads close ranks around their displaced center after they
  recover rather than snapping back to their old position.
- The existing shared trail, pathfinding, rank correction, combat focus,
  patrol, individual damage and recovery remain active. Mixed squads can
  still temporarily stretch in congested map terrain; normal passage and
  arrival tests must continue to pass.

## Verification

`node tools/squad_commands_test.mjs` covers stable identity through a
delayed order/casualties, ownership, mixed selection, atomic queue limits,
early arrivals, shared release, save/reload and real destination slots.
`node tools/netplay_test.mjs squad` uses three real bridge processes and a
simulated 120 ms RTT/1% loss relay, including a squad member deletion,
compact move and queued move and identical state digests.
`godot --headless --script tools/squad_selection_test.gd` covers native
selection, outlines, command tokens, control groups, casualties, late
members and destination footprint geometry. Existing squad, navigation,
orders, formation, timeline, transport and Dome Surge regressions also run.

This changes the match command protocol and deterministic movement rules;
all players in a room must use the same updated client. Full Windows
launcher playtesting remains separate from these targeted checks.

## Combined release

The combined release uses a new ordinary-room token AoN2026123001 and scenario-room tokens AoN2026123002–AoN2026123006. Canonical scenario file formats are preserved; clients with different deterministic rules must update together. The building-approach and shared waypoint implementations are both included.
