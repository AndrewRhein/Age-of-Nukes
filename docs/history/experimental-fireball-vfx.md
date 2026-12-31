# Retired experimental fireball presentation

This note is retained as historical context. The fireball experiment is no
longer part of the current artillery presentation and should not be used as a
design or testing requirement. See the current projectile rules in the play
guide and the open artillery cleanup work before restoring any of this effect.

**Options → Artillery visuals → Fireball test / Normal projectiles.** The
experimental appearance defaults on for this test; the choice is saved as a
local display preference. Normal projectiles uses the original standard
artillery mesh, trail and impact painter. Only the standard artillery visual
ID (`arty`) is substituted, not the other artillery models or powers.

This is an original magical **rendering experiment**, not a new ability or a
change to the match simulation. The existing presentation position and timing
are used unchanged, and the separate visible impact event starts the ground
effect. No rules, damage, game data, networking, launcher art, or audio are
modified. Ground flames are decorative and expire after 5.5 presentation
seconds; they do not affect units or terrain.

The 3D quad batch renders a dense, noise-shaped flame core and one continuous
tapered wake strip, a soft contracting cloud, a one-way expanding impact and
low overlapping flame fronts on the ground. Surface turbulence moves inside
stable envelopes rather than bouncing entire sprites. The contact patch and
smoke remain bounded, purely decorative effects. It uses the existing batched smoke and glow
renderers. The new spatial shader works with the project's GL Compatibility
renderer, without requiring HDR, new textures, per-particle nodes, or a
screen-wide post-processing pass. A fixed maximum of 192 flame sprites and 12
simultaneous lingering patches bounds work; dense scenes simplify the trail
and ground flames. Impact visuals have priority over flight particles. The
normal appearance retains the original renderer.

## Verification

After the standard game art bake and import:

```sh
godot --headless --script tools/fireball_vfx_test.gd
godot --headless --script tools/impact_paint_test.gd
```

The fireball regression exercises the native presentation path, confirmed
impact/expiry, cap, original appearance, other-unit isolation, serialized
local preference and actual Options control at small and large sizes. It does
not claim live multiplayer or GPU frame-rate measurements.

For a short actual native renderer capture, on a graphical display:

```sh
godot --audio-driver Dummy --rendering-method gl_compatibility \
  --resolution 960x540 --fixed-fps 30 \
  --write-movie fireball-preview.avi --script tools/fireball_vfx_preview.gd
```

The demo uses the shared baked game model, generated game field and actual
effects renderer at a fixed presentation clock. This is a staged visual
preview, not a recorded network match or a performance benchmark.
