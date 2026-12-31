# Hard Conquest national civilian refinery recovery reserve (#581)

Exact source base 8b57c7949fbb1437370fc11f9b49a1867c637d7e, tree a4a908762ef392bffd7815315f3030bb1be6ac4a. A normal Conquest game starts with a completed civilian refinery; its initial economy is unchanged. If the existing refinery is lost, the ordinary national price may differ from the shared default. Russia's paid quote is 105 Timber, 105 Steel, 3,500 Money; the old savings vector incorrectly held 150, 150 and 5,000. The new ordinary Hard Conquest reserve equals the existing normal paid quote. No costs, traits, building placement, ownership, resource creation, market or construction rules, easier/scripted modes, assets or shared protocol definitions are changed. Other national quotes with the default cost retain the same vector.

## Actual controlled comparisons

Two ordinary seeded Hard Conquest games used existing normal opening/workers/stock. At tick1800, the existing owned civilian refinery was removed in the controlled recovery setup, with no added resources or orders. Both then ran to tick2200. All actual accepted refinery plans were checked against normal price() and the exact stock debit.

| Case | Actual paid Russian refinery | Old → corrected reserve mismatch pulses | Worker orders | Food <50 ticks | Timber <50 ticks | Steel <50 ticks |
|---|---|---:|---:|---:|---:|---:|
| Coast seed41 | 105/105/3500 at tick1847, both | 3 → 0 | 37 → 39 | 74 → 0 | 71 → 40 | 0 → 0 |
| Heartland seed151 | 105/105/3500 at tick1847, both | 3 → 0 | 31 → 31 | 0 → 0 | 14 → 14 | 0 → 0 |

Coast Russian stock F/T/S at tick2200 41.5/131.5/82 → 222.5/141.5/52.5; no extra steel-low ticks. Worker count remained42, ordinary market cash spent2123→2101, ordinary end cash285→256 (less idle reserve, not a free resource or a claim of universal net growth). France comparator seat's actual receipts, worker, stock, and low-stock results were identical. Heartland cash already exceeded the shared quote; complete game digest was identical with the new reserve. UK comparator also identical. Ordinary Normal and Peaceful Conquest seed41 recovery (2200 ticks) were exact complete reports/digests against unchanged mode; Standard Hard ordinary opening (900 ticks) exact. Coast Hard candidate report independently repeated exactly. This is a small conditional recovery correction, not a broad economic or competitive win-rate claim.

The bounded regression runs the real World through the Coast controlled loss, verifies the actual national reserve and ordinary paid single construction, then checks save/clone continuation. Run CIVS=none node tools/conquest_refinery_reserve_test.mjs. No new product data or protocol token. A future coordinated simulation release requires normal compatibility/release review.
