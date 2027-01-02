# Scenario builder: portable format version 7

V7 extends the V6 map and appearance format with bounded named event flow, integer counters, optional tutorial cues, and an optional initial heading for individual authored civilian workers. A file remains an exact canonical JSON document. V1–V6 formats are still accepted without adding dormant V7 data or changing their canonical hashes.

## Named event flow

In the editor, choose **Upgrade current draft to V7** or **New V7 scenario**. The Objectives & triggers workbench can explicitly upgrade its nested trigger document to version 4. Existing version 2 and 3 trigger documents remain supported. Version 4 uses stable named trigger IDs, initial activation, a maximum firing count, and a cooldown. Conditions are evaluated against the preceding state before ordered effects run; activation and dependent changes take effect on the next tick.

The existing document bounds still apply (32 triggers, four conditions and four effects per trigger, and 64 authored effect rows). V7 limits each repeated trigger to eight firings, with at least 100 ticks between repeat firings, and caps the total possible executed effects at 256. Repeated effects are restricted to neutral presentation, objective completion, named activation and counter operations.

## Counters

Version 4 trigger documents may optionally declare one to 16 named signed integer counters, each with a stable ID, display name and initial value. The range is −1,000,000 through +1,000,000. An omitted declaration field stays omitted. Conditions compare a declared counter with an integer via equals, at least or at most; effects can set or add a value, with addition saturated at the numeric bounds. All readiness is determined before any effects are applied. Counter-related triggers cannot grant supplies or declare a scenario victory.

The shared saved progress is validated against the canonical trigger document and event occurrences before resuming. Counters are not automatically exposed in player objective reports.

## Tutorial cues

A named-flow effect can show a short tutorial title and message to all players or a designated audience, with a duration of 10–300 ticks (10 ticks per second) and an optional named region. The effect is presentation only. The tutorial history and banner contain the same seat-scoped authored occurrence. An optional **View area** control is offered only when the region's center is currently visible; the camera never moves without an explicit click. No gameplay order, automatic camera movement, or pause is generated. Banner and camera-link preferences are local and persisted. A resumed or corrected match does not resurrect expired banners.

## Initial worker facing

Select an individual authored civilian worker in the Objects workspace, then choose Default, East, South, West or North. This changes only the validated opening pose. A V7 individual worker placement can include a sixth integer, 0–3, after its null group field. Default omits the sixth field. The editor treats a facing change as one exact authority-validated, undoable replacement at the same anchor. Region transforms carry explicit headings, and normal movement determines subsequent direction. Other authored items do not receive this worker-only facing control.

## Teams and multiplayer

The Teams workspace edits the existing fixed player team values, not dynamic diplomacy. Team Islands retains its fixed alternating effective teams while preserving stored assignments for other maps.

Host an exact validated scenario with at least two designated human seats. Each peer must import the identical canonical scenario before joining; the full SHA-256 digest, immutable room title, fixed setup and peer confirmations gate the match. No canonical scenario file is uploaded to the relay. V7 uses production room identity AoN2027010267; V1–V6 use AoN2027010261 through AoN2027010266, and ordinary rooms use AoN2027010260. All clients must update together and use the same installed civilization set. Earlier portable scenario documents remain supported, while older room identities are intentionally incompatible.

QA uses the actual production room identity on a local fake relay. A requested `AON_SCENARIO_V6_QA=1` or `AON_SCENARIO_V7_QA=1` requires one explicit valid loopback relay with redirects disabled; dual or malformed requests fail closed and do not fall back to the public relay. The opt-in changes transport only, never room identity.

Tests include the actual V7 flow, counter, cue and worker-facing Node/native gates, local TCP authority, and same-file 2/4/12-seat isolated peers with valid/corrupt checkpoint rejoin and exact prior-client rejection. See [SCENARIO_MULTIPLAYER_QA.md](SCENARIO_MULTIPLAYER_QA.md) and [SCENARIO_TRANSACTIONS.md](SCENARIO_TRANSACTIONS.md).
