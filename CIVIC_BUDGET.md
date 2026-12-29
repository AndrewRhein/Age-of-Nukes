# Civic Budget

Choose **Civic Budget** from Workforce (Ctrl+B by default) or Economy needs.
This is a local what-if list for future civilian purchases: workers, houses,
apartments, offices, barns, fields, lumberyards, mining camps, markets,
universities and town centers. Adjust each quantity (0–99) using the minus
and plus buttons; Shift adjusts five at once. Use the arrow keys to choose
a row or adjust its quantity, and **Clear plan** to reset all quantities.

The five resource columns show current normal per-item prices for your
nation from the same roster used by the command card. The bottom compares
the full planned cost with the latest own-seat available stock; negative
balances are shortages. Prerequisite blocks are reported separately from
cost; selecting a row shows the current recorded reason, if any. Site
placement, worker route, queue capacity and future income are not checked
or predicted. Planned workers can be compared with current free population
slots, but hypothetical housing is not credited as real capacity. Already
paid construction and production are already deducted from stock and do
not add to the hypothetical list. In God mode the normal prices are shown
for reference; real orders are free and the synthetic limitless stock is
not displayed as a finite balance.

The planner creates no gameplay commands, purchases, queues, reservations,
automatic income or persistent game state. A draft remains while closing
and reopening the modal within the current match; changing seats, a replay
correction, defeat, match end, or leaving the match resets the draft.
Watch and stress modes cannot open it. It does not modify simulation,
save, matchmaking protocol or any unit data.

Native QA uses the actual pinned local TCP match, pauses normal play,
pays for a worker and house, verifies both quotes against the genuine
debits, and exercises actual modal controls, quantities, live balances,
prerequisites, all nine nation price rows, unknown quotes, God mode,
stale seat/resize/correction, Watch/defeat, and 1024×600, 1600×900 and
1920×1080 font and hit-region bounds. The real bridge and captured game
send interface confirm that the panel makes no purchases or other orders.
