# Faster ordinary World initialization

The three fixed geographic map templates already keep immutable source height rasters. On a nonblank geographic opening, copy that height raster into the new World's **own** Float32Array and derive its dry-land bytes directly, instead of recomputing coordinates and dispatching the generic terrain function once per tile. The authored blank-map path remains unchanged. The World never owns a reference to the shared raster.

Every opening boat still considers exactly the same legal deep-water cells in row-major order, and uses the same score, strict tie rule and spacing predicate. An already non-improving tile cannot win, so it does not need a distance-to-existing-opening check. This avoids most of the repeated geometric checks on 12-seat geographic maps. Nothing changes in movement, unit stats, resource stock, maps, terrain art or worker carry loads.

## Reproduce

With Node **22.17.0**, from the candidate checkout and a frozen exact PC279 checkout `e23d05b4bb7e0d395237f03f5ac9d5c3ad604ba4`:

```sh
CIVS=none node tools/world_opening_performance.mjs /path/to/pc279/engine --verify-only
CIVS=none node tools/world_opening_performance.mjs /path/to/pc279/engine
```

Verify-only constructs **81** paired actual Worlds: every ordinary map at 2, 4 and 12 seats and all three fixed geographic maps at 2, 8 and 12 seats under Conquest, Death Match and Hill. Compare each complete decoded graph and the exact encoded bytes, with separate buffers. Check every geographic height/land tile and mutation isolation. The timing mode alternates engine order, uses two warmups and six samples per arm, and checks exact bytes before accepting the measurements.

Observed on a quiet shared-cloud Node22.17 host (Jan 1, CST). CPU milliseconds per actual World constructor, p50/p95; no package startup, renderer, GPU or frame-rate measurements:

| Opening | PC279 | Candidate |
| --- | ---: | ---: |
| Florida & Caribbean, 12 | 454.52 / 582.44 | 133.56 / 207.21 |
| West Asia & Middle East, 12 | 220.07 / 276.69 | 58.06 / 105.70 |
| Ancient Gaul & Armorica, 12 | 161.22 / 190.64 | 88.58 / 116.83 |
| Florida & Caribbean, 2 | 39.56 / 67.49 | 26.18 / 42.52 |
| West Asia & Middle East, 2 | 35.67 / 41.61 | 24.59 / 56.05 |
| Ancient Gaul & Armorica, 2 | 30.34 / 63.06 | 16.49 / 55.65 |
| Small ordinary 2-seat control | 25.34 / 91.42 | 41.88 / 45.98 |
| Colossal ordinary 12-seat control | 384.16 / 604.46 | 360.84 / 589.42 |
| Colossal island 12-seat control | 452.46 / 527.43 | 436.55 / 499.07 |

An independent exact 12-seat opening read counter recorded total Math.hypot calls: Caribbean **7,973,101 → 124,920**, West Asia **2,840,500 → 45,180**, Gaul **2,256,989 → 35,355**. The verification gate asserts the candidate performs less than half the original work and retains exact World bytes.

The improvement is strongest on 12-seat geographic openings. Small controls and tails are noisy; no broad claim about procedural terrain, gameplay FPS or every map. All measured samples had identical serialized World bytes. Any production integration still requires current full Windows release and actual mixed-client compatibility gates.
