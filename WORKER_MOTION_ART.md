# Shared worker source-art motion

The regular default worker keeps the exact original construction-worker model,
including hard hat, vest, boots, clothing geometry and authored hand tools.
Only the offline shared sheet bake has changed. National alternative model
bakes and the three custom civilization packs use their previous source paths.

- Unladen workers lower the hammer/axe/pick/pitchfork to a portable position
  during idle and walking. Their free arm swings with the legs rather than
  staying raised as if it supported an absent shoulder load.
- Builders leave the free hand relaxed during their one-handed hammer stroke.
  The other three work clips retain the original tool trajectories and now
  solve the secondary arm to keep both hands on the handle during every frame.
- Timber retains the original plank stack and shoulder brace. Food/steel
  retain the same worker body and shoulder pose, with a visibly tied burlap
  sack anchored to the actual timber attachment. The empty right hand lowers
  and swings rather than holding an invisible tool while carrying.

No task IDs, stride timing, work/carry frame numbering, runtime renderer,
resource delivery semantics, unit sizes, player settings or nation rules
changed. Source baking still writes the same four 16-direction, 44-row sheets.
The default shared outfit is still selected for every regular civilization.

## Regression

After `npm ci --prefix vehicle-models/tools --ignore-scripts --no-audit --no-fund`:

- `node tools/worker_motion_source_test.mjs` builds the same actual source rigs
  consumed by the sheet baker and checks all 176 poses: the original clothing
  meshes are identical, no empty hand braces an invisible load, tools are
  attached and carried at sensible heights, timber and sacks are distinct,
  work swings remain distinct and all 24 two-handed strike poses maintain the
  original secondary grip.
- `node tools/worker_sheets_test.mjs` after the complete art bake verifies the
  generated directional sprite atlases have no missing/clipped frames, distinct
  work clips, and identical non-timber loads across their shared outfit.
- Existing `tools/unit_models_test.gd` exercises shared appearance assignment
  and individual/batched worker tool selection in the actual native client.

Generated atlas textures are ignored build outputs, as before; they are baked
from source by the normal desktop packaging pipeline. The real PC launcher and
GPU are required for a final in-game visual playtest. Source-backed comparison
images are not screenshots and do not attest to launcher performance.

## Dec 30 source audit results

- Fresh shared baseline and updated source bakes each produced all 2,816
  frames. Their complete worker catalog records are identical, including
  sprite names, span, anchor, dimensions and all native clip IDs.
- The shared-sheet pixel test passed every updated frame, distinct swing and
  consistent non-timber loading check. Source inspection at the actual locked
  camera scale (46.2 pixels per tile) verified lowered tools and readable
  burlap loads; the source rig grip check passed all 24 two-handed work poses.
- Independently re-baked only the custom-civ worker sheets and compared their
  SHA-256 hashes to the three complete baseline pack bakes: all twelve worker
  sheet files are byte-for-byte identical. No custom pack was published.
- A native headless fixture using the real imported worker sheets exercised
  individual and batched worker presentation across 2/4/12 seats and 3,000
  worker slots, preserving exactly four texture batches. This is a material
  and batch-count check, not an FPS or GPU benchmark.
