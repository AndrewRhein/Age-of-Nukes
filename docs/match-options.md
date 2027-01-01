# Ordinary match magic and wildlife options (December 31)
The existing **Playtest rules** / **Match rules** panel in Single Player and
the **Host a Game** shared-rule panel in Multiplayer expose two opt-outs:

- **Disable non-hero magic powers**: battlefield points, unlocks/casts, computer
  caster use, civilian Influence Powerbook and the local Invoker/Prophet test
  actions are unavailable, including in God mode. The ordinary hero and its
  existing hero abilities/recharge remain available.
- **Disable wild animals**: no wildlife, dens or new carcasses are placed;
  ordinary terrain, cliffs, deposits, map seed and other opening rules retain
  the same behavior.

Both boxes begin unchecked (the existing behavior), and the legacy reset
clears them. New local matches only; local selections are not profile or
portable-preset fields. The ordinary special modes can use these two switches
without turning on any Standard-only civilian or hero-selection capabilities.
Fixed local scenes, Watch and authored scenarios retain their previous rules.
Old saves without the marker retain their previous behavior.

In multiplayer, the host sets both options before opening the room. The
canonical title carries the two disable bits; a host or guest can inspect the
read-only confirmed vector, but chat and setup updates cannot rewrite it.
Every participating human confirms the exact setup before gameplay. Sessions
and rejoin saves bind the exact title/vector and ordinary build.

The six base62 packed option digits and prior A (zero high bits) title codes
are unchanged. B/C/D explicitly represent magic off, wildlife off, or both,
and carry shared-rules version 3. Version 1/2 low-bit saves retain their
original semantics. Ordinary build token is now AoN2027010200; old different
ordinary builds are rejected at join. Authored scenario formats and their
separate room protocol are unchanged by this feature.
