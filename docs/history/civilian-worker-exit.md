# Adaptive civilian worker recruitment: blocked government halls
The existing bot worker target counts ordinary paid pending workers.
With seventeen live workers and a target of eighteen, the first
government hall could receive a paid worker even when every normal exit
was blocked. A reachable existing second hall stayed idle because the
unspawnable paid worker already counted toward the target.

Only explicit version-1 Standard Solo Adaptive civilian economy non-God
bots use the new check, and only for new ordinary worker purchases. After
the existing worker target, queue depth, research prerequisites, price,
held reserve, pop and bot growth ceiling checks, reuse the existing pure
normal worker spawn probe (also used by manual repeat recruitment).
A blocked hall is skipped, allowing the ordinary existing loop to try an
open government hall. Both blocked means no new payment, not a refund or
a changed spawn rule. Existing paid queues remain authoritative, with
normal completion when their original exits reopen. Every other training
and ordinary manual order is unchanged.

Actual peaceful generated 2-, 4- and 12-seat tests at tick 7 bought one
ordinary worker for 48 Food from the open hall, kept its exact pending
receipt at tick 27 and completed the ordinary worker by tick 66. Pure
probe full graphs/RNG/stock/IDs/pop, prior paid blocked worker eventual
spawn, both blocked/reopened, veteran depth, manual order, actual cost,
live cap, held budget, and copy/save replay are covered. Exact prior
legacy/default/raw/Watch/network/fixed/God/canonical authored V2 and valid
open-hall graphs preserve existing behavior.
