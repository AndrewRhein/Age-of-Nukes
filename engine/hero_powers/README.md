# Invented heroes

Each invented hero (ids 2001 up) is five files with one owner:

- `engine/hero_powers/h<id>.mjs`: the power. `cast(w,p,e,hero)` returns true or a short reason. Use `kit.mjs`; push delayed shells with `shell()`, set `e.until` for a lasting zone and give it `pulse(w,e)`. Options: `reach` (times the hero's sight), `global` (any point), `aim(w,p,hero)` for computer players, `offensive`.
- `tools/hero_powers/h<id>.mjs`: its test, run by `node tools/hero_powers_test.mjs [id]`.
- `vehicle-models/special/vehicles/<id-1983>-hero-<slug>.js`: the field model, with `K.root.userData.cast` as its own power gesture. Preview: `node tools/figure_preview.mjs special <id-1983> out.png`.
- `art/invented/<id>.webp`: the portrait.
- its row in `invented_heroes.gd`.

They are original characters. None portrays a real person by name or likeness.
