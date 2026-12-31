# Bridge fog transport byte merge (isolated civilian proof)

This is a generic transport-only optimization, not a change to vision,
ownership, fog decisions, resource discovery, gameplay, simulation, AI,
rendering or models. The bridge still computes the original current raw
visibility, resource observations, explored memory, shade, base64 and
unchanged ordered local omission in the same sequence.

Actual current baseline `c0706d83aa10740b5d8bf12770419c937783e893` [read-only paused civilian profile
52782217478](https://github.com/AndrewRhein/Age-of-Nukes/actions/runs/52782217478/job/163373727002):
Node22.17.0 on AMD EPYC 7763. All 160 repeated actual snapshot requests
per 184/2-seat or 448/12-seat peaceful fixture held tick 0 and omitted
unchanged fog. No proposed product code ran in that profile.

| Exact original fogFrame on actual civilian mask | Baseline p50/p95 CPU ms |
| --- | ---: |
| Small normal, local reuse | .0437 / .0683 |
| Small normal, legacy/full shade | .1004 / .2022 |
| Colossal normal, local reuse | .2601 / .3313 |
| Colossal normal, legacy/full shade | .6662 / 1.3235 |
| Colossal Watch, local reuse | .3855 / .9451 |
| Colossal Watch, legacy/full shade | .7951 / 1.3209 |

Actual CPU profiler samples estimate fogFrame inclusive ~.569ms/request
of ~4.036ms sampled snapshot normal; Watch ~.713ms of ~5.569ms. These
are descriptive isolated CPU and sampled data, not whole-frame/FPS.

The sole changed bridge operation is the original explored/light byte
merge. For independent aligned equally sized Uint8Array views, canonical
four-byte raw words use per-byte 0/255 masks and exactly replace currently
seen old memory with 108. God leaves explored memory untouched. The raw
word OR with resulting memory yields the old exact light bytes. A raw
word with any noncanonical byte runs the original scalar four-byte loop;
unaligned, aliased, non-ArrayBuffer, unmatched or other input views use
the original sequential byte loop. No assumption about previous memory
byte values is needed; no cached data, new persisted state, new protocol,
shade implementation, or visibility eligibility changes.

Require pinned Node22.17.0 and exact unchanged checkout:

    CIVS=none node tools/fog_transport_test.mjs /path/to/exact-c070-checkout
    CIVS=none node tools/scenario_v5_peer_gate.mjs

The test compares the old literal scalar loop and full original fogFrame
source with exact candidate output, every raw/old byte pair in each word
slot, canonical/noncanonical words, both God states, scalar unaligned,
overlap and mismatch fallbacks, complete explored/light/shade/base64/
lastFog state sequences, unchanged omission and reset. Actual paused
civilian TCP scenario/normal/Watch/owner/legacy/reuse and ordinary God
entry/exit packets compare exact ordered JSON byte for byte, including
private queue/rally fields. The actual local V5 peer gate covers its
civilian saved/rejoined replay and digest. These complement—not replace—
the normal private native and release gates. No pre-measured speed claim
for this draft.
