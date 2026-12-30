# Shared scout dog appearance (source draft)

The common dog uses the existing authored Belgian Malinois source
`vehicle-models/france/vehicles/73-fr-dog.js` (stable inventory ID `FR-073`).
The old box-built model remains archived at `P-024`. No new source model was
created. The French source has a plain harness with team-coloured panel and
collar, without national insignia. Four authored national sources and custom
pack appearance overrides remain unchanged. The existing gameplay role,
texture `infantry_dog`, sixteen directions, nineteen poses, idle/run/sniff
clips, footprint, size, anchor and rules remain as before.

A focused source bake before the cloud interruption produced all five
actual dog sprite sheets (1,520 frames) and the authored Study mesh. The
shared sheet was byte-identical to the France sheet; the national sheets
were unchanged. Focused native import/preview exercised 2/4/12 seats,
four pre-existing appearance keys, native idle/run/sniff, and the real
source-baked Study geometry. Old-format passive 2/4/12 saves were decoded
and re-encoded without advancing time, retaining each dog identity and
position exactly. The full stock bake was interrupted at the final mesh
packing stage by loss of the cloud workspace. The exact stock-generated
atlas, model inventory, roster and final native gate are **required before
merge**. They have deliberately not been edited by hand. Run the standard
bake, `node tools/scout_dog_art_test.mjs`, the model index gate, then normal
Godot import and `godot --headless --audio-driver Dummy --script
 tools/scout_dog_native_test.gd`. The reconstructed native test passes
Godot 4.8 syntax checking; its full stock assets and runtime result are
pending. The test loads only the actual dog mesh record at its generated
study index, and exercises real sprite/material and turntable methods.
This reconstructed source draft has not been fully revalidated after the reset.
