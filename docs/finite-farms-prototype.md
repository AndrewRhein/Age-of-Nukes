# Finite fields and paid replanting (prototype; not enabled for normal matches)

This is a separate, opt-in civilian economy implementation of the finite farm
request in [#284](https://github.com/AndrewRhein/Age-of-Nukes/issues/284). It is
**not a production rules change**. The normal match default, ordinary room
protocol, authored scenario formats V1–V5 and existing saves/replay semantics
remain unchanged. Coordinate a new ordinary rule/protocol release before
turning this on; do not reuse an existing protocol. A remote room marker by
itself cannot enable this prototype.

## Rule

- The agricultural field (field), not the food drop-off Barn (farm), has a
  total of 300 food with basic agriculture, 400 after Crop Rotation, and 500
  after Precision Farming. The total is set once at actual planting
  completion, or after the starting technology is applied to an opening
  field. An upgrade cannot add free food to an already planted crop.
- Each load is debited from the existing field stock (17.5 or 25 capacity
  according to actual Logistics research, including a final partial load).
  Exhaustion leaves the same bare, selectable, walkable plot, without food.
- Its assigned worker carries the last load to an ordinary reachable
  food-accepting drop-off. Only after the delivery does the worker return to
  the same field and attempt to pay its normal configured construction cost.
  The stockpile and expenditure use the existing World.pay and price
  path; the standard field is 40 Timber in the current roster, not the
  Barn's 55. God mode retains its existing construction-cost bypass.
- If supplies or access are lacking the worker waits and retries in the
  normal deterministic civilian backoff (20 + worker ID modulo 10 ticks).
  Nothing is bought or harvested from an empty field. The owner's status
  distinguishes supply wait from a blocked route; the field reports its
  remaining food without exposing other players' quantities.
- A paid replant uses the same field ID, footprint, ordinary unstarted plan
  receipt and normal construction labor. The new crop starts only once
  labor completes. Delete before labor refunds exactly the actual receipt;
  stopping does not secretly cancel a purchased foundation. Existing
  explicit Shift construction/repair orders take priority and preserve the
  established original gather-task resumption. Stop/retask releases the
  assigned farmer and an explicit new field order can claim the empty plot.
  Unassigned workers never automatically pay to renew unrelated fields.

## Verification

The explicitly versioned local World room marker finiteFarmRules: 1 is
testable only on a new non-scenario local room. The existing ordinary bridge
default never applies it. An isolated test-only local bridge process can use
AON_QA_FINITE_FARMS=1 (opening report) or wait (nearly depleted test
fixture), without changing any actual saved match or remote protocol.

- node tools/finite_farms_test.mjs: actual civilian orders, paid field
  construction and research, real labor/delivery/return, 2/4/12 seats and
  300/400/500 totals, existing cargo capacities and partial load, repeated
  paid planting, unaffordable wait, stop/reassignment, cancel refund,
  queued build priority, stable footprint/ID, clone/save/replay parity.
- node tools/finite_farms_legacy_test.mjs [prior-engine-directory]: old
  ordinary world and fail-closed online marker, immutable authored V1–V5
  canonical/hash and saved World graphs, actual civilian labor and old save
  decode/resume/clone against the optional prior exact engine.
- node tools/finite_farms_gate.mjs: actual local TCP owner report,
  legacy/remote visibility isolation, staged final food delivery and true
  supply-wait status, plus native UI text using the actual packet rows.

A finite-farm authored scenario option is separate future work: design a new
versioned scenario document/rule commitment and corresponding peer protocol.
Do not reinterpret or rewrite existing scenario files or change their
canonical hashes. Production activation also needs explicit ordinary
protocol coordination and a complete launcher gate.
