# Sound, music, voice and spectacle

What exists today: one mono effects bank (`data/sfx_*.bin`, about 0.5 MB in total), one mixer (`field_sound.gd`) and a single Sound On/Off switch. There is no music, no speech, no camera shake and no end-of-match scene. The Watch mode director (`watch.gd`) already finds the biggest fight, which several ideas below reuse.

Shared rules for all ten ideas:
- All audio is original: composed, recorded by us or synthesized. No real anthem recordings, no sampled speeches, no cloned voices of real people.
- Presentation reads packets the player is already allowed to see. It never uses the simulation's random stream and never leaks fog.
- Ideas marked "presentation only" need no protocol number. Ideas marked "rule change" need one, plus save, clone and rejoin tests.

## The Silence Before the Blast

*Rank 46 of 153. Fun 9 of 10. Size L, about a week. Needs: field_sound, VFX batch in progress. Short name: `silence-before-the-blast`.*

**What the player gets.** A nuclear strike gets a 25 second performance for everyone in the match. Sirens start in the target city, the battle sounds thin out, and the last second is silent. The flash comes first. The boom arrives later, depending on how far away your camera is. All large explosions also gain real weight: delay, rumble and a short camera kick.

**Why it's fun.** This is the moment the game is named after, and today it plays one clip. Everyone at the table should stop talking when the siren starts. The siren also helps the defender: its position tells you which city to empty, so a skilled player can save workers by ear.

**How it works, first numbers.** Presentation only. The strike already has `lift` at 5 s and `end` at 15 s in `engine/strategic.mjs`.

| Time | What happens |
|---|---|
| 0 s | Launch roar at the silo if in view. The public warning plays everywhere. |
| 2 to 13 s | One siren loop placed at the target, loudest within 30 tiles, faint across the map |
| 10 to 14 s | All other sound drops 3 dB a second |
| 14 to 15 s | Silence |
| 15 s | White flash, 0.25 s to full, 1.2 s fade, peak 85% white |
| 15 s + distance / 40 | Boom reaches the camera at 40 tiles a second, 3 s at most |
| next 10 s | Low rumble, ears-ringing filter, slow return of the battle mix |

- Camera kick, in tiles: nuke 0.60, super heavy artillery 0.12, ammo or refinery explosion 0.18, tank death 0.04. Decays in 0.5 s. Falls to zero at 25 tiles from the camera centre, except for the nuke.
- Kicks never add up past 0.60. Nothing below 0.03 is played.
- Ordinary blasts more than 12 tiles from the camera are delayed by the same 40 tiles a second and lose their high notes.
- An interception gets its own ending: the siren cuts, one sharp high crack, then the city exhales with an all clear tone.
- Options: Camera shake 0, 50 or 100%. Bright flashes On or Soft. Soft caps white at 25%.

**Files.** `field_sound.gd`: delayed queue, low pass bus, siren loop, duck envelope. `field_desk.gd`: start the siren when `strikes` grows. `main.gd`: apply a kick offset when placing the camera, save two options, call from the existing nuclear branch. `blast_feel.gd` (new): kick and flash, read from `data/blast_feel.json` (new). `blast.gd`: no change beyond agreed timing with the VFX team. `data/sfx_siren.bin`, `data/sfx_rumble.bin`, `data/sfx_allclear.bin` (new).

**Art and sound.** Siren, rumble and ring can be synthesized the way `hammer_clip` already is. The current `data/sfx_nuclear.bin` is the first boom.

**AI.** None. Computer players already react to the public target through the sim.

**Test.** `tools/blast_feel_test.mjs` (new) checks the numbers in `data/blast_feel.json` against `engine/strategic.mjs`: silence starts at tick 140, boom delay is 0 at the target and 3 s at 120 tiles and beyond, kicks are capped at 0.60. `tools/sound_test.gd` gains siren start, stop on interception, and mute. On screen: launch in a solo match, watch from the target and from the far corner, then pause in the silent second.

**First slice.** Siren, silence, flash and delayed boom for nukes only, plus the shake option.

**Risks.** Photosensitivity, so default new profiles to Soft when the system asks for reduced motion. At 2x speed or after a rejoin, drive every stage from match ticks and skip stages that have passed. The mouse pick position must ignore the kick or clicks will miss.

## The Living Score

*Rank 80 of 153. Fun 8 of 10. Size L, about a week. Needs: field_sound. Short name: `living-score`.*

**What the player gets.** A full soundtrack where the match conducts the music. Calm city music gains drums as your army grows, tightens when danger is near and opens up when you win a fight. Each nation has its own short melody and lead instrument.

**Why it's fun.** Music tells the story of the match without a panel. Players learn to feel a battle turning. Hearing your nation's melody rise as your tanks break through makes an ordinary win memorable.

**How it works, first numbers.** Presentation only. One set of five loops, same key, same tempo (96 beats a minute), 32 bars (80 s), all playing in step with separate volumes.

| Layer | Fades in when | Level |
|---|---|---|
| Land (pads, soft strings) | always | -22 dB |
| City (plucks, mallets) | 10 or more own buildings in the match | -24 dB |
| March (low drums) | own army above 60 population | -23 dB |
| Tension (pulse) | visible enemy soldiers, or an `army` or `base` report in the last 20 s | -22 dB |
| Battle (brass, full drums) | heat above 12 near the camera, or 15 or more own losses in 20 s | -19 dB |

- Changes happen on the next bar line (2.5 s). Battle stays at least 20 s to stop flicker.
- Epoch changes the sound: 1970s tape and electric piano, 2000s drum machine and synth bass, Modern Day wide hybrid orchestra. First version changes only the City layer.
- Nation melody, 8 bars, plays on: match start, new epoch, 20 or more enemy population killed in 15 s, victory. At most once every 90 s.
- Melody leads: United States open fifths on trumpet. Russia low male hum. China plucked zither style. Japan bamboo flute style and big drum. United Kingdom brass band. Germany precise strings. France accordion and snare. Israel clarinet. Iran bowed lute style. North Pole sleigh bells, badly played. Silverback Empire log drums and chest beats. Wild West whistle and bass guitar.
- Three minutes before a political deadline or Wonder win, a clock tick joins all layers.
- Options: Master, Music, Effects and Voice sliders, 0 to 100. Music starts at 55.

**Files.** `music.gd` (new): layers, rules, bar clock. `field_desk.gd`: owns it and calls it after `cue`. `watch.gd`: reuse `heat` and `record` by moving them to `battle_heat.gd` (new), because today heat is fed only in Watch mode. `main.gd`: replace the On/Off choice with sliders and save them beside `options/sound`. `civs/README.md`, `tools/bake_civ.mjs`, `civs.gd`: optional `melody.ogg` in a civ folder. `data/music_*.bin` (new).

**Art and sound.** Five loops at 96 kbit/s are about 1 MB each, 5 MB in total. Twelve melodies at about 0.2 MB each. Placeholder loops can be rendered by a small synth script, `tools/music_render.mjs` (new), until composed pieces replace them.

**AI.** None.

**Test.** `tools/music_state_test.gd` (new) feeds fake packets and asserts: peace gives Land only, 61 army population adds March on the next bar, battle holds 20 s, mute stops all players, pause freezes the bar clock. A node size check in `tools/music_size_test.mjs` (new) fails above 8 MB in total. Listen through one full solo match.

**First slice.** Three layers (Land, March, Battle), no melodies, plus separate Music and Effects sliders.

**Risks.** Download size in the launcher. Ear fatigue, so add a 40 s gap of silence after every 6 minutes of peace. Tension must use only visible enemies, or the music becomes a scouting cheat.

## Squads That Talk Back

*Rank 77 of 153. Fun 8 of 10. Size L, about a week. Needs: field_sound. Short name: `squad-voices`.*

**What the player gets.** Every unit family answers when selected, ordered, hit or victorious. Lines change with the situation: a tank sent to a bridge sounds different from a tank sent at a fortress. Click the same unit eight times and it loses patience.

**Why it's fun.** Barks are the part of a strategy game people quote years later. They also give information. A worried "We are walking into that?" warns you that your order leads into known enemy guns.

**How it works, first numbers.** Presentation only. Six voice sets in the first release: Rifle, Armor, Air, Navy, Worker, Specialist. Each has 30 lines: 6 select, 6 move, 6 attack, 3 risky attack, 3 under fire, 3 win, 3 annoyed.

Sample lines, all original:

| Who | Moment | Line |
|---|---|---|
| Rifle | select | "Fifteen of us. One of you. Talk." |
| Rifle | move | "Boots are already complaining." |
| Rifle | risky attack | "That is a fortress. Just checking you saw the fortress." |
| Rifle | win | "Count off! ...Good. Good enough." |
| Armor | select | "Engine's warm. So is the coffee." |
| Armor | move | "Road or no road?" |
| Armor | attack | "Turning something expensive into something flat." |
| Artillery | attack | "You point. The horizon pays." |
| Air | select | "Fuel for one good decision." |
| Air | attack | "Keep looking up. You'll miss it." |
| Submarine | select | "(whisper) We were never here." |
| Worker | select | "Please don't say wall." |
| Worker | build wall | "He said wall." |
| Worker | under fire | "I have a hammer! A small one!" |
| Medic | move | "Save me a hallway." |
| Sniper | annoyed | "Every click, a bird leaves." |
| Dog | annoyed | One long, disappointed sigh |

- One voice at a time. Select lines play at most every 2.5 s, order lines every 4 s, under fire every 15 s.
- Only 1 order in 3 speaks when you give more than 20 orders a minute. The soft click always plays.
- Risky attack plays when known enemy defenses lie within their own range of the target.
- Annoyed plays from the eighth click on one unit within 6 s.
- No line repeats until four others have played.
- Each line has a subtitle above the selection panel, which can be on with voices off.
- Options: Voices Full, Short (select and alerts only), Off.

**Files.** `squad_voice.gd` (new): picks lines and enforces gaps. `field_sound.gd`: one voice channel that ducks effects by 3 dB. `main.gd`: call it where `desk.cue.play(self,"select")` and `"order"` are called today. `command.gd`: same for its order cue, plus the subtitle. `data/voice_lines.json` (new): text, family, moment, optional nation. `data/voice_*.bin` (new): one packed bank a family. `civs/README.md`: optional `voices.json` in a civ folder.

**Art and sound.** 180 clips of about 1.2 s at 32 kbit/s mono, close to 1 MB in total. Record friends, or use an offline speech generator whose licence allows game use. Before any recording exists, ship subtitles with a short pitched radio blip.

**AI.** None.

**Test.** `tools/voice_lines_test.mjs` (new): every family has every moment, no line above 60 characters, no duplicate text, every clip listed exists. `tools/squad_voice_test.gd` (new): 200 orders in 10 s play 4 lines or fewer, and a dead unit never speaks.

**First slice.** Rifle, Armor and Worker with subtitles and radio blips. Prove the humor in text before recording.

**Risks.** Repetition is the real danger, so the limits matter more than the line count. Comic lines must not sit on top of the nuclear warning: alerts always win.

## Hear the Guns

*Rank 21 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: recon, field_sound. Short name: `hear-the-guns`.*

**What the player gets.** Distant artillery is no longer silent and invisible. You hear a faint thump from the right direction. If you own a radar, a soft ring appears on the map around the place it came from. Keep listening and the ring tightens.

**Why it's fun.** It turns sound into a duel. The gunner asks how many shots are safe before moving. The defender asks whether to answer now with a vague guess or wait for a better one. Counterplay is simple and active: fire, move, fire again, or waste their shells by leaving one cheap gun behind as bait.

**How it works, first numbers.** Rule change.

| Item | Value |
|---|---|
| Guns that can be heard | arty, superArty, mlrs, battleship, missileSub |
| Who listens | Mobile radar (102 Steel, 72 Oil) and Radar station (3,100 HP) |
| Hearing distance | 45 tiles from the listener, 60 for superArty |
| First shot | ring of radius 9 tiles |
| Third shot within 12 s, gun moved under 3 tiles | radius 5 |
| Sixth shot within 24 s | radius 3 |
| Ring lasts | 8 s after the last shot |
| Gun already visible | no ring |
| Rings shown at once | 6 a side, newest first |

- The true position is always inside the ring but never marked. The offset comes from a fixed hash of gun id and shot group, so every PC draws the same ring.
- A listener hit by an electromagnetic pulse is deaf while disabled.
- Without radar you still hear a thump at the screen edge for shots within 45 tiles of any own building, but get no ring.
- A ring gives no vision. You may fire into it with the existing bombard order.
- Visual captions draw a small pulse at the screen edge, so the feature works with sound off.

**Files.** `engine/sound_ranging.mjs` (new): plain data on each player, `heard:[{id,x,y,r,shots,until}]`. `engine/sim.mjs`: one call when a listed gun fires. `engine/bridge.mjs`: send only the owner's and allies' rings, strip ids, raise the protocol number. `engine/intel.mjs`: rings as weak sightings. `field_sound.gd`: `thump` cue with a pan that works off screen. `main.gd`: ring on ground and minimap. `engine/save.mjs` and `engine/clone.mjs`: confirm the new field round trips. `README.md`.

**Art and sound.** Reuse `data/sfx_howitzer.bin` with a low pass filter. The ring can reuse the ping drawing.

**AI.** Veteran computers treat a radius 5 ring as an artillery target if they have two or more guns in range. They move their own guns 5 tiles after the third shot when a known enemy radar is within 45 tiles. Standard computers only send a scout.

**Test.** `tools/sound_ranging_test.mjs` (new): a gun at 44 tiles makes a ring and one at 46 does not, the gun always lies inside, moving 4 tiles resets the ring to 9, two fresh worlds give identical rings, clone and save keep them, and a seat without radar receives nothing in its packet.

**First slice.** Rings for `arty` and `mlrs` from the Radar station only, no change to computer players.

**Risks.** It can weaken artillery nations, so watch Russia and Germany in the balance runs. Never send the gun id or exact place to the client. Cap work by grouping shots per gun, not per shell.

## Battle of the Airwaves

*Rank 88 of 153. Fun 9 of 10. Size L, about a week. Needs: [The Living Score](11-sound-spectacle.md#the-living-score), special forces. Short name: `broadcast-war`.*

**What the player gets.** A Radio station building covers part of the map with your broadcast. You choose the program: work songs, a marching hour or a night show that unsettles enemies. You actually hear it when the camera is inside the signal. Special forces can sneak in and put their own show on your air.

**Why it's fun.** It is a small, loud prize worth raiding. The owner must choose between economy and war. The hijack creates a story and a laugh: your own workers suddenly hear the enemy host reading your losses. Counterplay is to guard the station, knock it out with an electromagnetic pulse, or walk a squad over to throw the raiders out.

**How it works, first numbers.** Rule change. New building `station`, Military category, needs 2000s and a University.

| Item | Value |
|---|---|
| Cost | 160 Timber, 140 Steel, 200 Money |
| HP and size | 3,100, 3 x 3, same as the Radar station |
| Build time | 48 s for one worker |
| Limit | 2 a player |
| Signal radius | 22 tiles |
| Vision | 9 tiles, no bonus, so it is not a watch post |
| Program change | 20 s of dead air, then active |

| Program | Effect inside your signal |
|---|---|
| Work Songs | Own workers gather 6% faster |
| Marching Hour | Own infantry walks 8% faster while not fighting |
| The Night Show | Enemy infantry reloads 6% slower |

- Two stations of one player never stack. Where enemy signals overlap, the closer station wins each tile.
- Hijack: 3 special forces within 2 tiles for 12 s. For 60 s the signal works for the raider, with the raider's choice of program.
- It ends early if the owner has 15 soldiers within 4 tiles for 5 s, or the station dies.
- A station cannot be hijacked again for 120 s.

Sample host lines: "You're listening to Radio Front Line. The front line is listening back." "Traffic is light on the north road. Very light. Please send trucks." "This station is under new management. Your old host is fine. He's making us tea."

**Files.** `engine/roster.mjs`: the building. `engine/airwaves.mjs` (new): signal owner, programs, hijack. `engine/sim.mjs`: gather, speed and reload hooks beside `blitzUntil` and `battleFury`. `engine/bridge.mjs`: program orders, packet row, the state digest, protocol number. `engine/city.mjs`, `engine/warfare.mjs`: AI. `command.gd`: program buttons. `radio.gd` (new): song and host playback. `civs/README.md`: optional station name. `ROSTER.md` and `README.md`.

**Art and sound.** A mast on a low studio, new model under the rules in `vehicle-models/building-standard/README.md`. Use the Radar station model with a red lamp first. Three songs of 60 s, 20 host lines, static for dead air.

**AI.** Builds one after 25 workers in the 2000s. Work Songs in peace, Marching Hour when attacking. Veteran sends 3 special forces at a known station when it holds fewer than 2 defenses.

**Test.** `tools/airwaves_test.mjs` (new): no stacking, closer station wins, hijack at tick 120 and not 119, 60 s expiry, clone and save in mid hijack, two worlds agree after 3,000 ticks. On screen: the song fades as the camera leaves the signal.

**First slice.** One building, Work Songs and Marching Hour, hijack, and a single song.

**Risks.** Small bonuses must stay small because they cover many units. Compute signal per building on a coarse grid every second, not per unit per tick. Songs must duck under alerts.

## The Front Page

*Rank 28 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: results screen. Short name: `front-page`.*

**What the player gets.** When a match ends, a newspaper spins onto the screen. The headline, three short stories and a picture all come from real events in that match. Flip the page to read how the losing side's paper told it. One button saves it as an image to share.

**Why it's fun.** It turns statistics into a story worth sending to friends. Two papers that disagree about the same battle is the joke that keeps working. Players will start chasing headlines.

**How it works, first numbers.** Presentation only. Facts come from the final results packet, never from hidden data in mid-match.

| Trigger | Winner's paper | Loser's paper |
|---|---|---|
| Win in under 12 min | "OVER BY LUNCH" | "ENEMY ARRIVES RUDELY EARLY" |
| Win after 60 min | "AT LAST, SAYS EVERYONE" | "WE NEARLY HAD THEM, AGAIN" |
| Nuke launched | "THE LIGHT WAS SEEN FROM THREE BORDERS" | "WEATHER: UNUSUAL" |
| Nuke intercepted | "NOT TODAY" | "TEST FLIGHT ENDS SLIGHTLY EARLY" |
| Lost 1,000 or more units and won | "VICTORY. PLEASE SEND BOOTS" | "THEY MUST BE TIRED" |
| Zero units lost | "NOT A SCRATCH" | "ENEMY REFUSES TO FIGHT FAIR" |
| Peak 500 population | "STANDING ROOM ONLY" | "HOW MANY OF THEM ARE THERE?" |
| Political removal | "PALACE KEYS CHANGE HANDS" | "LEADER TO SPEND MORE TIME WITH GARDEN" |
| Mostly trade income | "CASH WINS WARS" | "OUTSPENT, NOT OUTFOUGHT" |

- Each event has a weight from 1 to 10. Rarest wins the headline, the next three become stories of 25 to 45 words.
- A short small ads strip fills space: "FOR SALE: one bridge, two halves." "LOST: fleet. Sentimental value."
- The seed is the match seed, so every player sees the same papers.
- Paper names: US "The Morning Engine", Russia "Winter Dispatch", UK "The Damp Herald", France "Le Grand Matin", Germany "Die Punktliche Post", Japan "Harbor Morning News", China "Ten Thousand Mornings", Israel "The Early Siren", Iran "The Plateau Post", North Pole "The Frosty Fact", Silverback "Banana Republic Daily", Wild West "The Dusty Truth".
- 1970s print is two-colour with coarse dots. Modern Day adds a phone edition with silly comments.

**Files.** `engine/press.mjs` (new): pure function from final report to `{headline,stories,ads}`. `engine/results.mjs`: add time of first launch, first building lost and largest 10 s loss, if missing. `engine/bridge.mjs`: attach papers to the final packet only. `front_page.gd` (new): layout, fold, save to PNG. `results.gd`: a Front Page tab. `data/press.json` (new): templates.

**Art and sound.** Paper texture, twelve mastheads made from the two fonts in `ui/`. The photo is a viewport grab of the last major fight, kept in memory and turned to grey dots. A press thump and page rustle, synthesized.

**AI.** None. A computer player can be quoted: "I had a plan," said the loser. "It was a different plan."

**Test.** `tools/press_test.mjs` (new): 20 made-up results each give a headline, no template leaves an empty slot, the same input gives the same paper, no headline exceeds 42 letters. Check long player names and 12 seats on screen.

**First slice.** One page, ten triggers, the winner's and loser's headline side by side on the results screen.

**Risks.** Keep jokes on generals, weather and logistics. No jokes about civilian deaths or real peoples. Grab the photo at low rate so it never causes a frame hitch.

## The Final Blow

*Rank 128 of 153. Fun 8 of 10. Size L, about a week. Needs: match clones, results screen, [The Living Score](11-sound-spectacle.md#the-living-score). Short name: `final-blow`.*

**What the player gets.** The last ten seconds before victory replay from the best angle, slowed down at the decisive hit. Then comes a short parade with the units that truly survived, in your colours, with your melody. Losers get a dignified closing shot of their last building. Any key skips it.

**Why it's fun.** Right now a long war just stops. This gives the winner a trophy and the loser an answer to "what killed me?". The parade makes you care who lived: one battered tank rolling past alone is funnier and better than any score.

**How it works, first numbers.** Presentation only. It never touches the live match.

- The bridge already clones an online match every 100 ticks. Keep the last two clones in solo matches as well.
- On victory, take the newest clone that is at least 80 ticks old, run it forward with the same orders, and send those packets as a marked replay. Full vision is already given once a match is won.
- The target is the last producer, command tank, hill, Wonder or capital that settled the win.

| Shot | Length | Camera |
|---|---|---|
| Approach | 4 s | 18 tiles wide, drifting in |
| Decisive hit | 3 s | 9 tiles wide, 0.25 speed for the last 0.75 s |
| Aftermath | 2 s | slow pull back, smoke, music stops |
| Parade | 9 s | low side view, up to 40 survivors in rows |
| Title card | 3 s | nation, match length, most decorated unit |

- Parade order: heroes, foot, vehicles, guns, aircraft overhead. If more than 40 survive, choose by kills, then lowest health.
- Resignation and political removal have no final blow. Show the palace lights going out one by one, 5 s.
- Multiplayer: everyone sees it locally. Results are ready behind it, so no one waits.
- Options: Full, Final blow only, Off.

**Files.** `engine/bridge.mjs`: clones for solo, the replay run after `w.win` is set, `finale` flag on packets. `engine/results.mjs`: id, place and tick of the deciding loss. `finale.gd` (new): shots, speed, parade, skip. `main.gd`: play back `finale` packets with an adjustable clock. `watch.gd`: share its glide code. `field_desk.gd`: open results after the finale, not before.

**Art and sound.** All models exist. The parade uses the existing road surface in the capital. Needs one drum loop and the nation melody. Use `data/sfx_ready.bin` until then.

**AI.** None.

**Test.** `tools/finale_test.mjs` (new): the replay's world digest at the winning tick equals the live digest, the live world is unchanged by the replay, the focus is the deciding building in Standard, Regicide and Wonder matches, and a resignation returns no focus. On screen: skip during every shot and check results still open.

**First slice.** Approach, hit and aftermath for Standard victory. Parade comes second.

**Risks.** A 12 seat clone costs memory and a short pause, so measure a 6,000 unit match first. If a clone takes over 50 ms, keep only one. Animations may look rough in slow motion, so never go below 0.25 speed.

## Voices in the War Room

*Rank 139 of 153. Fun 7 of 10. Size M, 1 to 3 days. Needs: [Squads That Talk Back](11-sound-spectacle.md#squads-that-talk-back). Short name: `voices-in-the-war-room`.*

**What the player gets.** A chosen announcer speaks the important events: attacks, lost buildings, finished research, launches and final countdowns. Each has a full personality. In Watch mode the sports caster is joined by a retired general, and the two argue over the match.

**Why it's fun.** A spoken "Your eastern oil is burning" beats a beep because you know where to look. Picking a personality is self-expression. Watching computers fight becomes a show you can leave on a second screen.

**How it works, first numbers.** Presentation only. Four announcers, 45 lines each.

| Event | Chief Marlow (calm) | Aide Pip (panics) | Dex Rally (sports) | Ms. Ledger (accounts) |
|---|---|---|---|---|
| Army attacked | "Contact, east." | "East! It's east! I hate east!" | "And they are IN on the east side!" | "Someone is damaging our property. East." |
| Building lost | "We lost the market." | "The market had my lunch in it!" | "The market is OUT of this game!" | "Write off one market." |
| Not enough oil | "Oil is short." | "The tanks are making a sad noise." | "Running on fumes, folks!" | "We are poor in exactly one way." |
| Population full | "No room. Build homes." | "People are sleeping on people." | "Full house!" | "Please stop hiring." |
| Enemy launch | "Launch confirmed. Clear the area." | "(very quietly) Oh no." | "Nobody cheers for this one. Move." | "No column for this. Run." |
| Victory | "It is done. Well commanded." | "We won? We WON? I'm sitting down." | "That is the WHISTLE!" | "We finished under budget. Barely." |

- Directions: north, south, east, west, home. Calculated from your headquarters, home means within 15 tiles.
- One line every 6 s at most. Same event type in the same direction: 30 s gap.
- Priority: launch, final countdown, building lost, base attacked, army attacked, economy. A higher event cuts off a lower one.
- Lines older than 2 s are dropped, never queued.
- Watch booth pairs: an excited call and a dry reply 1 s later. Example: "What a push!" "It is a road, Dex. They are using a road." At most one pair every 12 s, driven by the director's `heat` and board changes.
- Nation packs can add one announcer.

**Files.** `announcer.gd` (new): event to line, gaps, subtitles. `field_desk.gd`: feed it from the `dispatch`, `strikes` and `alerts` checks that play cues today, keeping the beep first. `watch.gd`: booth calls in `decide` and when a board row falls. `main.gd`: choice in Options, saved locally. `data/announcer_lines.json` and `data/voice_announcer_*.bin` (new).

**Art and sound.** 180 clips of about 2 s, 1.5 MB. Four small portraits, which can be initials on a coloured tile at first.

**AI.** None.

**Test.** `tools/announcer_test.gd` (new): 50 mixed events in 10 s give two lines or fewer, launch cuts off economy, direction is right in all four quarters, and Watch mode never speaks private player reports. Text length checks join `tools/voice_lines_test.mjs`.

**First slice.** Chief Marlow and Aide Pip, text only, with a radio click. Add voice after the wording is liked.

**Risks.** Chatter fatigue. Default to Chief Marlow and offer Urgent only. Economy lines repeat easily, so cap them at one a minute.

## The City You Can Hear

*Rank 119 of 153. Fun 6 of 10. Size M, 1 to 3 days. Needs: field_sound. Short name: `city-you-can-hear`.*

**What the player gets.** Every district has a sound. Farms have insects and hens, mills have saws, factories clank in rhythm, markets murmur, harbours creak. Zoom out and it becomes one soft city tone. A factory with an empty queue falls silent, so you can hear waste.

**Why it's fun.** Cities are half the game and today they are mute except for hammers. It rewards looking at what you built. It also gives attentive players a real tool: a quiet industrial quarter means idle machines. Under attack, the market crowd goes silent before the first beep.

**How it works, first numbers.** Presentation only. Six looping beds and eight small one-shots.

| Bed | Made by | Full volume at |
|---|---|---|
| Farmland | field, farm | 8 in view |
| Timber | lumber, workers chopping | 2 in view |
| Industry | garage, mill, works with an active queue | 3 working |
| Homes | home, flats, townCenter | 12 in view |
| Trade | market, trade trucks | 1 market |
| Harbour | port, shipyard, cargo ships | 2 in view |

- At most three beds at once. Each at -27 dB or lower, always under weapons and alerts.
- Closest third of zoom: beds and one-shots. Middle: beds only, -5 dB. Farthest third: one city tone at -32 dB scaled by homes, full at 40.
- All factory clanks share one 96 beat clock, so a big works sounds like a rhythm and sits under the music.
- One-shots every 4 to 11 s: hen, truck horn, shop bell, distant dog, gull, kettle, school bell, welding crackle.
- Battle heat above 12 within 20 tiles fades all crowd sounds in 1.5 s. They return after 15 calm seconds, hammers first.
- Epoch flavour: 1970s ring telephones and typewriters, Modern Day hums with fans and small drones.
- Civ flavour: North Pole adds tiny bells to Industry. Silverback swaps the crowd for content grunting. Wild West adds a piano with one broken key.
- Enemy cities you can see also play, at half volume, but without the working or idle difference, since queues are private.

**Files.** `city_sound.gd` (new): scans `units_in_view` every 0.4 s, sets bed goals. `field_sound.gd`: reuse the rotor fade pattern for beds. `field_desk.gd`: owns it. `main.gd`: Ambience slider. `civs/README.md`: optional bed names. `data/bed_*.bin` (new).

**Art and sound.** Six loops of 20 s and eight one-shots, about 1.3 MB. Own field recordings work well. Machine sounds can be synthesized.

**AI.** None.

**Test.** `tools/city_sound_test.gd` (new): three working factories reach full volume, the same three idle reach zero, never above three beds, an enemy factory gives the same level working or idle, mute and pause stop all. Measure 500 buildings in view and keep the scan under 0.3 ms.

**First slice.** Industry, Homes and Trade, closest zoom only, with the idle factory silence.

**Risks.** Mud when mixed with music. Ship after the separate sliders exist. The idle difference for enemies would leak private information, so the test for it must stay.

## Sound the Charge

*Rank 86 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: squad movement, [Hear the Guns](11-sound-spectacle.md#hear-the-guns). Short name: `sound-the-charge`.*

**What the player gets.** Select infantry and sound one of two calls. Charge makes them roar and run. Fall Back gets them out alive. Everyone nearby hears it, friend and enemy. A lone scout can blow the same horn with no army behind it.

**Why it's fun.** It is a loud promise that might be a lie. The attacker trades surprise for speed. The defender hears a horn from the west and must decide in seconds whether to move the guns. Counterplay: scouts reveal a fake, machine guns punish a real charge, and the cooldown means a bluff costs you the real call.

**How it works, first numbers.** Rule change. One shared cooldown for the whole nation.

| Call | Who can sound it | Effect | Lasts |
|---|---|---|---|
| Charge | 30 or more selected infantry, all within 9 tiles | 25% faster, 10% less damage dealt on the run | 8 s |
| Fall Back | same | 30% faster toward the clicked point, cannot fire | 7 s |
| False Charge | one scout | No effect, same sound | instant |

- Cost: 60 Money for each real call, 20 for a false one. Cooldown 75 s, shared by all three.
- After a real call, those soldiers are winded: 10% slower for 6 s.
- Enemies with any unit or building within 32 tiles get a wide edge marker in the true direction, 60 degrees wide, for 5 s. Real and false look identical.
- Charge does not stack with the Blitzkrieg power, which is for vehicles. It does stack with Battle cry, as a deliberate combination.
- Rifleman speed goes from 2.7 to about 3.4 tiles a second, so 8 s covers 27 tiles instead of 22.
- Horns by nation: US field bugle style, Russia deep brass and boots, China gong and whistles, Japan shell horn, UK bagpipe style drone, Germany two-note signal, France snare roll, Israel curved horn, Iran long trumpet and frame drum, North Pole jingle and a cough, Silverback chest beats, Wild West dinner triangle.

**Files.** `engine/horn.mjs` (new): checks, timers, hearing. `engine/sim.mjs`: speed beside the two `blitzUntil` lines, firing check, damage line. `engine/bridge.mjs`: order, hearing markers by seat, state digest, protocol number. `command.gd`, `command_card.gd`, `hotkeys.gd`: two buttons and keys. `engine/warfare.mjs`, `engine/intel.mjs`: AI. `field_sound.gd`: horn cue with direction, crowd roar. `crowd.gd`: faster run cycle and raised arms if the melee batch supplies the pose. `README.md`.

**Art and sound.** Twelve horns of about 2 s and one layered roar of 4 s. Two button icons. Dust from the VFX batch.

**AI.** Charges when its group has 45 or more infantry and the target is 12 to 24 tiles away. Falls back when its local strength drops below 40% of the enemy's. Veteran uses one False Charge every 4 to 7 minutes on the side away from its real attack. On hearing a horn, Veteran moves its reserve only after 2 s and ignores a side that bluffed twice in 5 minutes.

**Test.** `tools/horn_test.mjs` (new): 29 soldiers refuse and 30 accept, one cooldown covers all calls, movement over 80 ticks rises by 25% on open ground, real and false packets are identical for the enemy, save and clone during a charge, two worlds agree. On screen: markers at all edges, and a charge through a gate.

**First slice.** Charge and False Charge with one horn sound for all nations.

**Risks.** Squads must keep formation at the higher speed, so test bends and gates. The enemy packet must carry no unit count, type or call kind. Watch rush timing in the 1970s: if infantry wins too early, unlock Charge at the Academy.
