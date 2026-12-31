# December 31 game-only squad and ground-vehicle balance

This change concerns fictional RTS unit classes and abstract game health,
attack values, ticks, movement tiles, and authored presentation. It does
not model real-world weapon engineering or physical effects.

- Existing infantry squad sizes, individual HP, prices, population, training,
  support abilities, and civilian roles remain intact. The new per-member
  attack budget is lower, with a smaller reduction for dedicated counter and
  support classes. Rifleman cadence is also reduced while keeping an individual
  hit distinctly stronger than a worker's.
- All armed ground vehicle classes receive higher abstract game attack values
  and shorter cooldowns. Existing indirect area effects and infantry crowd
  effects grow; conventional surface-target vehicles without an area effect
  have a small crowd reach. No new ground attack is given to air-only or
  noncombat vehicles, and crowd reach cannot hit structures or other vehicles.
  Dedicated infantry counters are exempt from the ordinary infantry-versus-ground
  vehicle class resistance. Aircraft and navy attack values are not changed.
  Computer players retain a small bounded specialist option when actual
  scouting reveals one dominant ground game class, in addition to the existing
  air-defense option. Normal paid production and broad value ratings remain.
- Surviving infantry squad members struck by the game's tank-class attack or
  its existing crowd effect reuse the actual authored fall/hold/recover
  sequence and normal terrain-bounded game displacement. A hit while that
  member is recovering cannot restart the interruption. The squad retains
  identity, paid membership, target and queued commands; stale formation
  hints are cleared so it can dress around its new position. The ordinary
  current-view projection emits only reaction IDs from rows already visible
  to that client. This is independent of magical-event/power availability.

## Targeted evidence

On the original PC204 source, the representative tank lost in each of nine
controlled World encounters against two 15-member rifle squads (all 30
opponents survived). On the candidate, it defeated every squad member in
all nine encounters (three civilizations, three starting spreads), retaining
73–88% of its game health. Exact repeated Worlds matched. Additional
4- and 12-seat World encounters passed; dedicated anti-armor infantry still
defeated the tank in all three tested civilizations. The existing equal-budget
helicopter test still passed for dedicated air-defense and ordinary infantry
counterplay. This is controlled game balance evidence, not a guarantee for
every map, age, or player strategy.

Both actual authored desktop loopback peers received simultaneous per-unit
reaction rows and had the same tick-250 World digest. The new World fixture
also checks nonlethal hits, active reaction non-renewal, collision, actual
formation recovery, current-view projection filtering, identical mid-reaction
save and clone continuations and noncombat exclusions. The native Godot
crowd regression reads the established rifle, machine-gunner and anti-tank
infantry animation clip metadata, applies the real batch pose updates,
restores idle and keeps stable selection handles. No placeholder meshes or
new VFX were introduced.

The derived roster/atlas metadata is refreshed using the exact metadata
portion of tools/bake.mjs with the unchanged committed catalog/rounds and
CIVS=none; all non-roster atlas keys match the previous values. The normal
pinned full Windows build remains the final provenance gate. The game
network protocol families must be advanced once by the combined release
owner because both ordinary and authored deterministic matches can contain
these game actors. The scenario schema itself is unchanged.

Independent pre-floor/current planning comparison: 216 complete equal plans
for unknown, sparse, mixed, and air-only observations (9 built-in
civilizations × 6 commander styles × 4 cases). All 108 dominant observed
infantry/armor cases retained their bounded corresponding legal specialist
option. Normal mixed and unknown game planning therefore remain exactly as
they were under this balance's ordinary value rating. No existing commander
assertion was changed.

The final post-floor local three-client squad replay and four-client WAN
simulation (120 ms RTT, 1% packet loss) both passed. Four-client longest
hold: 2058 ms in this loopback run; not a general network guarantee.
