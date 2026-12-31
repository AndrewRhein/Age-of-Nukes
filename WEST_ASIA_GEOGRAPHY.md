# West Asia & Middle East — Colossal (#609)

Open **Scenario Builder → Library → West Asia & Middle East**. Choose 2, 4 or 12 seats, Open, then Playtest/Watch or host with the existing exact-file scenario room. Packaged originals are read-only; edit and Save a local copy. All variants use the same geographic terrain and fictional resource layout. Portable files: data/west-asia-2.json, data/west-asia-4.json, data/west-asia-12.json.

## Geographic design

448×448 (200,704 tiles), the largest supported native map edge. The region spans approximately 20–80°E and 4.5–52°N; extra peripheral land preserves the approximate north-up shape at a local equirectangular standard parallel of 28.25°N. The playable core is Anatolia, the Levant, Arabia, Iran, the Caucasus, northeastern Africa and neighboring regions, with the major Mediterranean/Black/Caspian/Red/Arabian waters, desert/plateau and river features. The game only supports land, shallow water and deep water brushes: reference-only dry bands, geographic region names and river lines in the atlas do not claim continuous terrain elevation or new in-engine terrain types. Larger lakes retain their source water shapes. The scenario is original rather than a copy of the user's map image.

Source: [Natural Earth 1:10m physical vectors](https://www.naturalearthdata.com/downloads/10m-physical-vectors/) and [populated places](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-populated-places/), release v5.1.2 [public domain](https://www.naturalearthdata.com/about/terms-of-use/). Six exact SHA-256-pinned inputs shared with the Caribbean generator: land, minor islands, lakes, rivers, populated places, 200m shelf. No data fetched during the game. City names are civilian, presentation-only regions and atlas labels. The starter positions are broad fictional regional choices, and all game resources are synthetic, not real extractive locations or facilities.

## Playability

Twelve nominal starting regions are adapted to roomy dry 18-tile aprons separated by at least 34 tiles; no precise real locations are represented by the starter points. Significant islands are locally enlarged for actual useful base space while respecting distinct water separation. Decorative smaller islands retain geography where possible. The broad shelf is sourced; local abstract deep-water launch basins allow island ports to work. As with the Caribbean map, the native immutable single-tile perimeter is isolated by an inner water gutter and contains no starts/resources. No engine/protocol, new art, or runtime network changes.

Synthetic resource clumps combine broad cool/dry regional bands and low-frequency random weights, with local food/timber/ore on significant island land. Sparse fictional energy nodes are sampled without actual well or infrastructure data. Standard template supplies are intentionally preserved.

## Reproduce and validate

Use Python 3.12, numpy 2.3.5, scipy 1.17.0, pillow 13.0.0:
`python3 tools/build_west_asia.py --cache /tmp/west-asia-source --out /tmp/west-asia-map`.
Copy generated JSON to data/; run `node tools/west_asia_map_test.mjs data /tmp/west-asia-evidence --canonicalize`. The actual World test opens 2/4/12 canonical maps, checks fair starts, shared terrain, independent deterministic worlds, save/reload and continued ticks, named regional water components, legal varied island base placement, actual worker resource access and fishing launch. Native library test operates the existing packaged entry and renders the exact backend preview. These tests cover geometry and simulation identity, not client FPS or a WAN match. Atlas/reference previews are details from the actual authored scenario, not conceptual mockups.
