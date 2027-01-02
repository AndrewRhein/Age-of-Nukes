# 12 Multiplayer, replays and social

Shared facts, checked in the code:

- Online, `engine/timeline.mjs` already holds every order with the tick it takes effect. Solo orders go straight into `w.command(seat, data)` in `engine/bridge.mjs` and are not kept. `World(room)` plus the order log rebuilds a match exactly.
- The relay is an outside service. The client uses `list`, `create`, `peek`, `join`, `poll`, `chat`, `ready`, `start`, `sync` and `leave`. No idea below needs a new server call unless it says so.
- A room takes at most 12 members. The room title code has space for about one more yes or no option (20.1 billion of 56.8 billion values used). New options should travel with the first `pick` or `setup` order instead.
- Ten ticks are one game second. 24,000 ticks are 40 game minutes.

## War Tapes: replays you can scrub, share and rewatch

*Rank 83 of 153. Fun 8 of 10. Size L, about a week. Needs: watch mode, timeline. Short name: `war-tapes`.*

**What the player gets.** Every finished match leaves a tape. Open it from a new Tapes page on the main menu. Jump to any minute, run at 1x to 8x, see the whole map or only what one commander could see. Send the file to a friend, who sees the same battle.

**Why it's fun.** You finally learn where that bomber wing came from. Friends settle arguments with evidence. The fog view is the best part: you watch your rival walk past your hidden submarines.

**How it works, first numbers.**
- A tape is UTF-8 JSON, gzipped, ending in `.aontape`. It holds: format version, protocol, custom civ mark, final room, orders as `[tick, seat, command]`, last tick, winner, and an end fingerprint.
- A solo order is logged at the current `w.tick`. An online tape is written from `tl.orders` after the match ends, without `lag`, `setup` and `pick`, because the final room already holds those results.
- Keep the newest 30 tapes. A star protects up to 20 more. Cap a file at 8 MB unpacked and 200,000 orders.
- While playing forward, keep a `clone()` every 600 ticks, at most 24. When full, drop every second one. A jump returns to the nearest copy and runs forward with a progress bar.
- Automatic chapters: first battle, each epoch, each lost HQ, each nuclear launch, each elimination.

**Files.** `engine/tape.mjs` (new): write, validate, play. `engine/bridge.mjs`: log solo orders, add `tape_list`, `tape_open`, `tape_seek`. `engine/clone.mjs`: no change. `watch.gd`: scrub bar, chapters, fog choice. `tapes.gd` (new): the list page. `main.gd`: menu entry. `results.gd`: Save tape button.

**Art and sound.** Reuse the watch table and results timeline style. One new tape icon and a soft click when a jump lands.

**AI.** None. Computer players replay themselves because they think inside the simulation.

**Test.** `tools/tape_test.mjs` (new): play 3,000 ticks with a human script and two bots, write, read, replay, and compare the full battlefield. Reject a changed seat, an oversized file and a wrong protocol. On screen, jump back and forth ten times and check units never smear.

**First slice.** Save the last solo match and watch it from the start at up to 8x. No jumping yet.

**Risks.** A tape only plays on the build that made it. Say so plainly and still show its results page on newer builds. Never share `match.bin`: it is a raw memory format, so a tape from a stranger must be checked JSON only. Large late games take time to run forward.

## Take the Chair: rewrite any battle from a tape

*Rank 48 of 153. Fun 9 of 10. Size M, 1 to 3 days. Needs: [War Tapes: replays you can scrub, share and rewatch](12-multiplayer.md#war-tapes-replays-you-can-scrub-share-and-rewatch). Short name: `take-the-chair`.*

**What the player gets.** Pause a tape and press Take the Chair. Pick any living commander. The replay becomes a live match from that second, with computer players in the other seats. Prove you could have saved it, or try the winner's push with your own hands.

**Why it's fun.** Every loss becomes a second chance. Every good match becomes a puzzle for friends: "You are me at 22:40. Hold the harbor for ten minutes." The challenge is honest because both of you start from the same battlefield.

**How it works, first numbers.**
- The fork runs the tape to tick T, stops reading orders, sets every other human seat to `bot:true`, and hands input to the chosen seat.
- A three second count, then play. Units keep their last orders. Queues and stock stay as they were.
- Optional goal card made by the sender: survive 5, 10 or 15 minutes; destroy the named rival; or win the match. Add a message of up to 120 characters.
- The fork gets its own tape with its parent's fingerprint and fork tick, so a finished rescue can be sent back and checked.
- Medals for survival goals: Bronze reaches the time. Silver also keeps the original HQ. Gold also keeps 50% of the population held at T.

**Files.** `engine/tape.mjs` (new in War Tapes): `fork(tape, tick, seat, goal)`. `engine/commander.mjs`: a safe first turn for a seat that was human and has no planner memory. `engine/bridge.mjs`: `tape_fork`. `watch.gd`: the button and seat picker. `results.gd`: goal, medal and Send back. `engine/save.mjs`: keep the goal state.

**Art and sound.** A command chair icon, three medal icons, and the existing alarm sound at low volume for the count.

**AI.** A bot that inherits a human army must not scrap the plan. For its first 200 ticks it only defends, fills idle workers and reads the map. Then normal thinking starts.

**Test.** `tools/tape_fork_test.mjs` (new): fork one tape twice with the same later orders and compare worlds. Check that the bot issues its first attack no earlier than T plus 200, and that forks at tick 0 and at the last living tick behave. On screen, fork during an air raid and check that planes carry on.

**First slice.** Fork any solo tape into your own seat, with no goals or medals.

**Risks.** The player has seen the future. That is fine for puzzles, so keep forks out of ladder records. Dead seats cannot be chosen. God mode tapes show a cheat mark and earn no medal.

## Joint Command: two friends run one nation

*Rank 38 of 153. Fun 9 of 10. Size L, about a week. Needs: lobby, timeline. Short name: `joint-command`.*

**What the player gets.** A guest can join another player's nation instead of taking their own. Both see the same map, stock and units, with two mouse pointers and two selections. Choose Full trust, where either can order anything, or split the work into Governor and General.

**Why it's fun.** A new player can run farms while a veteran drives tanks. Good players get a real comedy engine: "Who spent the steel?" A joint nation has twice the hands, but one stock and one population limit, so talking matters more than clicking. Rivals answer by raiding in two places and making the partners argue.

**How it works, first numbers.**
- The guest keeps a room seat for the relay but the seat is marked `staff: n` and spawns no base. Its orders are given as seat n. At most two people per nation in version one.
- Governor: workers, construction, research, markets, trade and production at HQ. General: armed units, military production, powers and heroes. Either may ping, chat and set rally points.
- Pocket money: the owner can set each role a spending floor from 0 to 2,000 per resource. The floor is a warning, not a second bank.
- Strategic launches and resigning need both people within 15 seconds.
- The owner can press Take over at once if the partner disconnects.

**Files.** `engine/bridge.mjs`: map a staff seat to its nation just before `w.command`, and send that nation's fog. `engine/joint.mjs` (new): role table and two person confirmation. `engine/lobby.mjs`: carry staff in the opening `pick`. `engine/maps.mjs` and `engine/sim.mjs`: leave staff seats out of starts and victory. `engine/save.mjs`: keep assignments for rejoin. `main.gd`, `command.gd`: lobby choice, partner pointer, role locks. `tools/netplay.mjs`: a `joint` profile.

**Art and sound.** A second outline tint and a small name by the partner's pointer. Reuse ping sounds.

**AI.** None in version one. A later solo option can seat a computer Governor.

**Test.** `tools/joint_test.mjs` (new): a Governor cannot order a tank, a General cannot queue workers, both can spend from one stock in relay order, and a lone launch request expires after 150 ticks. Add a four person peer run with two joint nations and one rejoin.

**First slice.** Full trust only, two people, one nation, against computer players.

**Risks.** Needs a new protocol number. Seat counts are used in many places, so a missing base must not count as eliminated. Pointers are display data, sent at most twice a second through chat sized orders, or left out at first.

## Shift Change War: a match played a few minutes at a time

*Rank 125 of 153. Fun 8 of 10. Size L, about a week. Needs: [War Tapes: replays you can scrub, share and rewatch](12-multiplayer.md#war-tapes-replays-you-can-scrub-share-and-rewatch). Short name: `hotseat-by-mail`.*

**What the player gets.** Two friends fight one war without being online together. You command for six minutes against a computer deputy who follows your rival's written orders. Then you pass the file. Now they command, and your deputy holds your side.

**Why it's fun.** You win by leaving good instructions. Opening the file at lunch and finding your bridge gone is a story in itself. The counterplay is reading the deputy: if it was told to hold the coast, go around through the hills.

**How it works, first numbers.**
- A shift is 6 game minutes, or 3,600 ticks. A war lasts up to 12 shifts, then the time limit score decides it.
- Before passing, set a standing order card: stance (Hold, Balanced, Raid), one defended point, one target point, a reserve from 0 to 5,000 for each resource, and up to three production wishes.
- The deputy may not launch nuclear weapons, demolish buildings, spend below the reserve or leave fewer than 30% of ground troops within 25 tiles of the defended point.
- Each shift adds its orders to one growing tape. The receiver's PC replays all earlier shifts and checks the fingerprint before play.
- On opening, the receiver sees a 60 second news reel of losses and sightings that their side really saw, not the enemy's whole turn.
- Limits: three players at most in version one, one shift open at a time.

**Files.** `engine/shifts.mjs` (new): turn owner, order cards, chain checks. `engine/commander.mjs` and `engine/warfare.mjs`: read a deputy card. `engine/tape.mjs` (new in War Tapes): append a shift. `engine/bridge.mjs`: open and close a shift. `shifts.gd` (new): card, inbox and news reel. `engine/save.mjs`: keep cards in the world.

**Art and sound.** A clipboard panel, a wax seal graphic and a stamp sound. Reuse the timeline graph.

**AI.** This is the heart of it. The deputy is the normal commander with limits from the card. It should explain each refusal in one line of the next news reel.

**Test.** `tools/shifts_test.mjs` (new): play four scripted shifts, move the file each time, and compare both PCs. Check reserve, launch ban and the 30% guard over 3,600 ticks. Changing any old order must fail the chain check.

**First slice.** Two players, two shifts each, with only stance and one defended point.

**Risks.** A player could replay a shift until it goes well. Show how often a shift was opened, but call it a friendly mode because a local file cannot prove honesty. Both must have the same build, so an update can freeze a war. Finish open wars first or settle them on points.

## Relief Commander: nobody's army freezes when they drop

*Rank 117 of 153. Fun 6 of 10. Size M, 1 to 3 days. Needs: timeline, commander. Short name: `relief-commander`.*

**What the player gets.** Today a dropped player's units stand and wait for orders. With a relief commander, their workers keep working and their troops defend home until they return. They rejoin, see a short handover note and press Relieve to take command back.

**Why it's fun.** A bad connection no longer ruins an evening for everyone. Teammates get a real choice: trust the deputy or run a second front themselves. Opponents can still attack the weaker defender, so a dropped player is a chance, not a free win.

**How it works, first numbers.**
- Each online PC already sends a `lag` report at least every 20 seconds. Add a `beat` order every 15 seconds that takes effect on the shared timeline. Sixty real seconds without a beat or other order starts relief on the same tick everywhere.
- The deputy keeps food, housing, repairs and worker jobs going. It defends within 30 tiles of any owned producer. It may train up to 20 population of replacements each minute.
- It may not attack, advance an epoch, trade away more than 10% of a resource, fire strategic weapons, spend power points or demolish anything.
- After 20 seconds of relief, living teammates vote with one click: Deputy, or Lend to me. A lent nation returns the moment its owner presses Relieve.
- Three relief periods of up to five minutes are allowed per player. After that the deputy only defends and gathers.

**Files.** `engine/relief.mjs` (new): beats, state, permissions and votes. `engine/bridge.mjs`: send beats and the return order. `engine/sim.mjs`: run the deputy on the normal bot turn. `engine/commander.mjs`, `engine/city.mjs`, `engine/warfare.mjs`: a defensive profile. `engine/save.mjs`: keep relief state. `engine/dispatch.mjs`: the handover report. `main.gd`: banner and Relieve button.

**Art and sound.** A relief badge beside the name. Reuse the danger chime once when relief begins.

**AI.** It uses normal housing, worker and defense code with a hard permission list. Computer rivals treat the seat exactly as before.

**Test.** `tools/relief_test.mjs` (new): relief starts on the exact tick, never issues a banned order, and ends on Relieve. Add a `relief` profile to `tools/netplay.mjs` that closes one PC for 90 seconds and compares everyone's battlefield. On screen, rejoin during a raid.

**First slice.** The deputy keeps workers busy and defends. No voting or lending.

**Risks.** Needs a new protocol number. A player could drop on purpose for free help, so the deputy must be clearly worse than a person. Two owners must never command one seat at the same time.

## The Press Box: live spectators with a delay and friendly predictions

*Rank 111 of 153. Fun 7 of 10. Size L, about a week. Needs: watch mode, timeline. Short name: `press-box`.*

**What the player gets.** Up to four friends can join a room as press. They see the whole map with the watch table and camera director, two minutes behind the players. They have their own chat and a prediction board. Players see a small sign: "3 in the press box."

**Why it's fun.** People without a seat still have something to do. Predictions turn a quiet build-up into a shared joke: "First silo by 18:00? Put me down for no." Knowing that friends will see the plan makes players show off.

**How it works, first numbers.**
- Press members use relay places, so players plus press cannot exceed 12. Mark them `press:true` in the opening `pick`. They have no base, vision for players, victory share or game orders.
- Their PC reads all orders but draws the tick from `delay` seconds ago. Delay choices are 60, 120 or 300 seconds. Default is 120.
- Press chat is hidden from players until the match ends. Player chat follows the same delay.
- War Bonds are play points only. Each press member starts a match with 100. Cards appear every three minutes with 45 seconds to answer: who loses the next producer, who reaches the next epoch first, who wins.
- Spend 5 to 25 on a card. Right answers share the whole pot, rounded down. Nobody drops below 10. Points cannot be bought, sold, gifted or exchanged, and reset after every match.

**Files.** `engine/press.mjs` (new): cards and settlement from the delayed world. `engine/bridge.mjs`: press seats, delayed goal, filtered chat. `engine/lobby.mjs`, `engine/maps.mjs`, `engine/sim.mjs`: leave press out of starts and victory. `watch.gd`: live label, chat and cards. `main.gd`: Join as press. `engine/results.mjs`: no press row.

**Art and sound.** Paper cards, a microphone icon and a stamp sound. Reuse the watch table.

**AI.** None. Cards use real match events, not a computer guess.

**Test.** `tools/press_test.mjs` (new): two player PCs and one press PC reach the same end fingerprint; a press order changes nothing; the press view never shows a tick newer than its delay; every pot pays out exactly.

**First slice.** One press seat, a fixed 120 second delay, no chat and no cards.

**Risks.** A modified client could read the newest orders, so the delay is good manners and not security. Keep press off for serious cups unless the organizer trusts the person. Version one joins before the start because the relay's late join behavior must be tested first.

## The Evening Bulletin: an automatic 90 second highlight reel

*Rank 102 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: [War Tapes: replays you can scrub, share and rewatch](12-multiplayer.md#war-tapes-replays-you-can-scrub-share-and-rewatch). Short name: `evening-bulletin`.*

**What the player gets.** Press Bulletin on the results screen. The game replays the six best moments with a moving camera, captions and an invented newsreader's dry headlines. It ends on the final score. You can change a clip, lock a favorite and share the edit as a tiny file with the tape.

**Why it's fun.** Nobody watches a 50 minute replay tonight. Everybody watches 90 seconds of their friend losing a carrier to a fishing war. The game tells the story that players would tell anyway.

**How it works, first numbers.**
- Six clips of 12 seconds, a 6 second opening, and a 12 second ending make 90 seconds.
- Record light markers during play. Starting scores: nuclear impact 100, HQ lost 80, hero lost 60, Wonder lost 60, airfield lost 45, ship lost 25, then 1 point for each 100 resources destroyed within 12 tiles in 20 seconds.
- Add 20 if the side behind in military score wins the exchange. Take away 30 if a better clip is closer than 90 seconds or is within 25 tiles and shows the same event type.
- Each clip starts 7 seconds before the main hit and ends 5 seconds after it. Big impacts may play at half speed for 2 seconds.
- Ship 60 original headline lines, such as "Harbor reports excellent visibility after loss of harbor." Never use a line twice in one reel.
- An edit is six start ticks, camera points and line numbers, under 2 KB.

**Files.** `engine/highlights.mjs` (new): markers, scores and choice. `engine/dispatch.mjs`: pass significant losses to it. `engine/tape.mjs` (new in War Tapes): store markers. `watch.gd`: camera path and clean view. `bulletin.gd` (new): titles, playback and clip swap. `results.gd`: button. `field_sound.gd`: short news sting.

**Art and sound.** One title card, one lower caption bar and an original four second sting. Text lines come first, recorded voice later.

**AI.** None.

**Test.** `tools/highlights_test.mjs` (new): a fixed set of events returns the same six clips, clips do not overlap, and a peaceful match still returns six city or epoch moments. On screen, check that each camera path contains its explosion and that no interface covers the caption.

**First slice.** Three clips, text captions, played inside the game without editing.

**Risks.** Preparing clips means running the match forward, so show progress and play early clips while later ones load. Video file export needs its own test in the Windows package. Until then, use full screen clean view with any recorder.

## Friday Orders: one shared challenge every week

*Rank 98 of 153. Fun 8 of 10. Size M, 1 to 3 days. Needs: setup codes, [War Tapes: replays you can scrub, share and rewatch](12-multiplayer.md#war-tapes-replays-you-can-scrub-share-and-rewatch). Short name: `friday-orders`.*

**What the player gets.** A new card appears on the main menu each Friday. Everyone with that build gets the same map, seed, nation, rivals and odd rule. Finish it alone when you like, then paste a short result card to friends. Last week's three cards stay open.

**Why it's fun.** You talk about the same fight without finding the same free evening. Different answers to one problem are more interesting than a bare score. "I won without aircraft" starts a better argument than "I won."

**How it works, first numbers.**
- The ISO week number picks one of 24 authored templates and a seed. The PC clock only chooses the card. The simulation gets the fixed seed.
- Starting templates: Empty Tank (start with 25% of normal stock, win in 30 minutes); Borrowed Fleet (enough Steel for three ships, hold an island for 20); Last Exit (lose no more than 40 population in 15); Two Front Lunch (beat two computer rivals in 35).
- Gold, Silver and Bronze times are par, par plus 25%, and par plus 60%. A builder must complete each card three times before setting par at their middle time.
- Three star tasks make more styles count, for example: win with no losses at sea, build no silo, or end with 20,000 Money.
- Result text is under 160 characters: week, build, medal, stars, finish time and eight character proof from the tape.

**Files.** `engine/weekly.mjs` (new): week choice, templates, goals and medals. `engine/bridge.mjs`: start and report the card. `engine/handicaps.mjs`: use its stock and seat controls. `match_presets.gd`, `setup_share.gd`: show exact setup without allowing edits. `weekly.gd` (new): cards and history. `results.gd`: medal and Copy result.

**Art and sound.** One envelope, three medals and 24 small map thumbnails from the existing preview. Reuse launch and success sounds.

**AI.** Fixed nation, difficulty and personality per template. Use normal computer players with no secret resources. Show every handicap on the card.

**Test.** `tools/weekly_test.mjs` (new): the same week gives the same setup, all 24 cards start, goals settle on exact ticks, and year changes do not repeat the same card. Run each card with two bots for 6,000 ticks. On screen, paste a result into chat and check it fits.

**First slice.** Four offline cards that rotate, with one medal goal each.

**Risks.** A short text result can be faked. Mark it checked only after the matching tape replays correctly. Balance updates change par, so scores are compared inside one build only.

## Rivalry Book and Regiments: a friends ladder without a server

*Rank 109 of 153. Fun 7 of 10. Size L, about a week. Needs: results, timeline. Short name: `rivalry-book`.*

**What the player gets.** After an online match, both PCs agree on the result and add it to your Rivalry Book. See your record against each friend, favorite nations, longest grudge and a private rating. Make a Regiment with a name, motto and banner that flies over your HQ.

**Why it's fun.** One match ends. A rivalry does not. The loading screen can say, "Third meeting. Red has never kept an airfield." Regiments give a team a shared past without asking strangers to join a service.

**How it works, first numbers.**
- Create a signing key with Node's built in Ed25519 support. Share only its public half. Never share the existing relay identity in `net.json`.
- A match slip holds build, room code, start, map, nations, teams, duration, winner and end fingerprint. Every human signs the same text. The PC keeps syncing for 10 seconds after victory to collect signatures.
- A fully signed duel changes the rating. Start at 1,000 and use the normal Elo formula with K 32. Team games use average rating and K 20. Unranked nations, bots, cheats and matches under 8 minutes change nothing.
- Exchange a book as `.aonbook`, at most 2,000 slips. Merge by match ID, sort by start and count again from the first slip.
- Regiments have 2 to 30 members, a three or four letter tag, 24 original symbols and three colors. At least two members on one team make a regiment match.

**Files.** `engine/rivalry.mjs` (new): slips, signatures, merge and ratings. `engine/bridge.mjs`: after match exchange and local save. `engine/results.mjs`: short factual summary. `rivalry.gd` (new): people, ladder and banner editor. `results.gd`: signed mark. `visuals.gd`: banner on HQ. `main.gd`: menu and loading line.

**Art and sound.** A symbol sheet with 24 original marks. Reuse nation colors. No sound needed at first.

**AI.** A computer player may keep a harmless win record in local matches, but it never enters the ladder.

**Test.** `tools/rivalry_test.mjs` (new): changed or repeated slips fail, books merged in either order give the same rating, missing signatures stay unranked, and team math adds up. Extend `tools/netplay.mjs` to collect slips after a clean match and after a lost connection.

**First slice.** Private win and loss records against one friend, with both signatures. No rating or banner.

**Risks.** Two friends can still trade fake wins. Call it a friends ladder, never a world rank. A loser can refuse to sign, so show that result as unconfirmed without public shaming. Filter regiment text and let anyone hide banners.

## Cup Night: brackets, bans and a proper final

*Rank 145 of 153. Fun 8 of 10. Size L, about a week. Needs: [Rivalry Book and Regiments: a friends ladder without a server](12-multiplayer.md#rivalry-book-and-regiments-a-friends-ladder-without-a-server), [The Press Box: live spectators with a delay and friendly predictions](12-multiplayer.md#the-press-box-live-spectators-with-a-delay-and-friendly-predictions). Short name: `cup-night`.*

**What the player gets.** One person creates a cup for 4, 8 or 16 players. The game draws the bracket, opens each room with the right rules and reads the winner from the match slip. Before a match, both players ban maps and nations in a tense little draft. Empty places can go to computer commanders with names and styles.

**Why it's fun.** The match starts before the first worker moves. Do you ban your rival's best nation, or save your own? A losing player can join the press box, so the night gets louder as the bracket gets smaller.

**How it works, first numbers.**
- Early rounds are one match. The final can be best of three. Default limit is 45 minutes, decided by the existing time limit rule.
- Seven maps enter the draft. A bans one, B bans two, A bans two, then B picks from the last two. Random map is the timeout choice.
- Each player then bans one nation and makes a secret pick. Reveal both together. Mirror picks are allowed. Custom packs need to be installed by everyone.
- Each choice has 25 seconds. Secret picks are sent as a hash first, then revealed, so nobody can react to the other pick.
- The organizer gets one pause of 3 minutes per match and one repair action for a wrong or missing result. Every repair appears in the cup log.
- A cup file stays under 256 KB and can be resumed the next day. Prizes are badges and a banner border only.

**Files.** `engine/cup.mjs` (new): bracket, draft, hash check and log. `engine/lobby.mjs`: apply the finished draft to normal setup. `engine/bridge.mjs`: open a cup room, pause by agreement and accept match slips. `cup.gd` (new): bracket and draft screen. `results.gd`: return to cup. `engine/commander.mjs`: named styles for computer entrants.

**Art and sound.** One bracket background, a trophy, twelve invented computer commander portraits and short ban and reveal sounds. Use current map previews and flags.

**AI.** Bots ban at random from their worst three maps and pick from two nations that suit their style. Two bots can play their round in Watch a Match at 8x. They use no hidden bonus.

**Test.** `tools/cup_test.mjs` (new): complete every bracket size, resume between all rounds, time out every draft step, reject a changed secret pick and test a drawn final. Add two real PCs that draft, play and return one signed result.

**First slice.** A four player cup in one sitting, one match per round, maps only and no nation draft.

**Risks.** A dropped organizer can stall the night, so every player gets a fresh cup copy after each round. A network pause must begin on one shared tick for everyone. Draws need one rematch, then higher military score wins. Keep the draft in room messages short because the relay limits text.
