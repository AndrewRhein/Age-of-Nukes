# Scenario builder: version 4 authored airports, berths and ordinary naval placements

Version 4 extends the [V3 existing roster format](SCENARIO_FORMAT_V3.md) with an ordinary rotated airfield footprint, owned ready airport berths and transport helipads, and ordinary existing naval placement using the same generic terrain/hull-clearance rules as the game. Earlier scenario versions keep their meaning and compatibility. This is opening layout, not aircraft orders, weapon customization or flight simulation changes.

## Explicit version 4 changes

All V3 scenario fields remain required. Change version to 4 and add the root berths array. Authored site rows are now [seat,kind,x,y,turn]. Turn is an integer quarter-turn (0–3) for the existing airport footprint only; other sites require turn 0. Unit rows keep V3 [seat,kind,x,y,group]. The allowed generic unit roster expands to the listed ordinary naval roles; these use actual deep-water hull clearance and no squad group.

Example opening excerpt (in a V4 blank or generated map with legal start positions and the appropriate starting era):

    "version":4,
    "terrain":[[75,75,20,"deep-water"],[75,76,20,"deep-water"]],
    "sites":[
      [0,"airport",60,46,1],
      [0,"heliport",60,60,0],
      [0,"home",32,35,0]
    ],
    "units":[],
    "berths":[
      [0,"airlift",60,46],
      [0,"lift",60,60]
    ]

This requests a rotated authored airport, owned helicopter pad and home, one transport aircraft at the airport and one transport helicopter at the helipad. The shallow two-row painted area is illustrative terrain only; it is not wide enough to place a naval hull. A valid naval unit needs the actual surrounding deep-water clearance from the engine. The airfield footprint uses ordinary snap/site/ownership checks; in the example the quarter turn rotates the actual 11×3 footprint.

An explicit V3→V4 conversion appends 0 to each existing site row and adds an empty berths array, then validates. Earlier files remain playable without conversion. V4 uses stricter existing hull clearance for ordinary naval placements; an old shallow-water civilian boat layout may need adjustments only if explicitly converted into V4.

## Authored facility berths

Each berth is [seat,kind,siteAnchorX,siteAnchorY]. The anchor is the input coordinates of a completed authored owner facility, not an arbitrary airborne coordinate or runtime object ID. The exact compatible existing facility is required. Airport roles are the listed ordinary fixed-aircraft roster entries, and the helipad role is the existing transport helicopter. Strategic aircraft, attack drones, transient/special states and unsupported complex vehicles are excluded.

The ordinary airport's actual capacity is twelve berths; repeated rows may fill it, but never exceed it. A transport helipad supports one authored initial helicopter, preventing overlapping starting transport objects. Normal civilization/era/prerequisite and overall authored population constraints still apply. The editor can add suitable housing or reduce the authored assets if the opening is over capacity.

Airport assets use the existing commission path: completed owned facility, actual inside/ready berth, standard game unit and initial state, correct owner and normal berth accounting. A generic ready-only opening option prevents automatic bot departure queueing for authored initial objects without changing normal commissioning or flight rules. Transport helicopters use the existing owner helipad spawn and ordinary idle/home state, with no arbitrary in-air placement. No starting orders, payload/loadout, targets, arbitrary flight state, weapon stats or custom object properties can appear in a berth row.

The authoritative preview adds:
- authoredSites [seat,kind,inputX,inputY,actualX,actualY,turn];
- authoredBerths [seat,kind,siteAnchorX,siteAnchorY,facilityId,actualX,actualY,state], where state is inside-ready for an airport or at-helipad for a transport helicopter.
The facility ID is display/inspection metadata, not part of the portable document. Count authored berth rows per owner/anchor to display current authored occupancy, separate from the actual maximum capacity.

## Ordinary naval placement and palette

V4 adds existing ordinary naval roles to the explicit roster palette. Placement requires the same generic deep-water depth, surrounding water and hull clearance as normal game spawning, plus legal movement/ownership, non-overlap and population constraints. Paint a sufficiently broad deep-water region; a single water tile, shoreline or overlapping hull is rejected. This does not alter the existing navigation, payloads, damage or orders. Submerged/special berth/strategic/transient naval states remain excluded, as do attack-drone and unsupported aircraft types.

The actual desktop palette request is:

    { "op":"scenario_palette", "version":4, "civ":"builtin:france", "era":2, "requestId":1 }

It retains the V3 generic metadata and returns additional V4 fields: turnAllowed on sites, deep-water terrain and suggested spacing on ordinary naval entries, and a berths list with existing role id/name/category/pop/era/eligibility/prerequisite labels, compatible facility, actual placement capacity and initial state. No weapon stats or arbitrary state is exposed. The palette lists only types the scenario can actually author and distinguishes unavailable nation/era choices from supported ones. Current facility occupancy is not a static catalog field; it belongs to the working validated document/preview.

## Compatibility and evidence

V4 scenario rooms use a separate build token AoN2027010194 and full announcement !scenario-v4 <sha256>. V3 uses AoN2027010193, V2 AoN2027010192, V1 AoN2027010191. The whole canonical document includes orientation and berth rows, and identical-file preimport/full-digest confirmation still gates multiplayer; no automatic upload or transfer. Earlier canonical files and ordinary room formats remain supported by matching-current-build peers.

Permanent tests use actual engine Worlds and bridge: rotated airport footprint, ready owner capacity and normal existing commission default, ordinary transport pad, generic depth/clearance, ownership/prerequisite/capacity failures, deterministic saved and peer-shaped opening states. They include all six sizes at twelve seats, and a real Colossal authored opening of 144 ready airport berths, 12 transport pads and 96 ordinary naval transports with legal population. The local bridge checks an actual ready transport airport report, never launches aircraft or tests attack behavior.
