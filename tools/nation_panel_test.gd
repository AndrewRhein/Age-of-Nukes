extends SceneTree

# Exercise the desktop panel using the game's atlas and fallback portraits.
# No model bake, local match process or remote lobby required.
class Art:
 var outlines
 var textures={}
 func _init():
  for k in ["flags","planes","tanks","armor","ships","icons"]:
   textures[k]=load("res://art/"+k+".webp")
 func model_for(_k,_civ,_seat=-1):return null

class PanelGame extends "res://main.gd":
 var sent=[]
 func send(packet):sent.append(packet)

var game=PanelGame.new()
var deck
var draws=0

func key(code):
 var event=InputEventKey.new()
 event.keycode=code
 event.pressed=true
 game._unhandled_input(event)

func draw():
 if deck.tree_open:deck.draw_panel()
 else:
  deck.buttons.clear()
  deck.layout()
  deck.top_strip()
 draws+=1

func frame():
 var before=draws
 game.hud.size=game.size
 game.hud.queue_redraw()
 await process_frame
 await process_frame
 return draws>before

# Optics can be part of the armory or have a dedicated research building.
# Exercise a site outside the preferred list without changing the real atlas.
func check_facilities():
 var sample=preload("res://command.gd").new(game)
 sample.db={"types":game.db.types.duplicate(true)}
 var types=sample.db.types
 # Exercise the secondary producer even with a pre-bake atlas.
 sample.faction=0
 types.fort.national={"0":{"train":["lav"]}}
 var last={"fort":7}
 if sample.tree_producer("lav",last)!="fort" or sample.tree_state("lav",last)[0]!="Available":return false
 if sample.tree_producer("lav",{"garage":1,"fort":7})!="garage":return false
 if sample.tree_producer("lavTier3",last)!="garage":return false
 sample.faction=1
 if sample.tree_producer("lav",last)!="garage":return false
 var source=types.sensors.facility
 types[source].train.erase("sensors")
 types.annex=types[source].duplicate(true)
 types.annex.train=["sensors"]
 types.sensors.facility="annex"
 var producers=[]
 for tab in sample.TREE_COLUMNS.size()-1:
  for cell in sample.tree_grid(tab).cells:
   if cell.k in ["sensors","worker"]:producers.append(cell.k+"@"+cell.col.site)
 # Workers also train at the town center, which has its own column now that
 # scout dogs train there. Optics must still appear once, at its new site.
 return producers.count("sensors@annex")==1 and producers.count("worker@hq")==1 and producers.filter(func(x):return x.begins_with("sensors@")).size()==1

# A custom nation can get a different discount from China's. Exercise
# both the price under the icon and the final check before ordering.
func check_prices():
 var saved=game.state
 game.sent.clear()
 game.state=saved.duplicate(true)
 game.sound=false
 var d=deck.db.types.guns
 var full=d.prices[deck.faction].duplicate()
 var site=[42,"armory",0,12.,14.,0,0,100,100,0,0,0,false,false,0,"idle",0,["guns"],[]]
 deck.producers=[site]
 game.state.researchPrices={"guns":[0,0,143,53]}
 game.state.stock=[0,0,142,53,0]
 if deck.prices(d)!=[0,0,143,53] or deck.blocked("guns")!="Need 1 steel":return false
 deck.train("guns",1)
 if game.sent:return false
 game.state.stock[2]+=1
 if deck.blocked("guns"):return false
 deck.train("guns",1)
 if game.sent.size()!=1 or game.sent[0].data.what!="guns":return false
 # Following another player and rewinding can replace prices at the same tick.
 game.state.researchPrices={"guns":[0,0,95,35]}
 if deck.prices(d)!=[0,0,95,35]:return false
 game.state.researchPrices={}
 if deck.prices(d)!=full or d.prices[deck.faction]!=full:return false
 deck.producers=[]
 game.state=saved
 return true

func filter_buttons():
 return deck.buttons.filter(func(b):return b[1][0]=="nation_filter")

func research_hits():
 return deck.buttons.filter(func(b):return b[1][0] in ["site","info"])

func click_filter(state):
 var matches=filter_buttons().filter(func(b):return b[1][1]==state)
 if matches.size()!=1:return false
 var event=InputEventMouseButton.new()
 event.position=matches[0][0].get_center()
 event.button_index=MOUSE_BUTTON_LEFT
 event.pressed=true
 game._unhandled_input(event)
 return true

func expected_hits(summary,state):
 return deck.Nation.special_units(deck).size()+summary.counts[state]

# Exercise the actual F5 controls, not just the state classifier. The
# fixture uses existing civilian research and actual producer rows.
func check_filters(resolution):
 var saved=game.state
 var saved_units=game.units
 var saved_own=deck.own
 var saved_civ=game.session.players[0].civ
 game.size=resolution
 game.session.players[0].civ=0
 game.state=saved.duplicate(true)
 game.state.tech={"ind":true}
 game.state.locks={"avi":"Example requirement","miningIII":"Unavailable to this nation"}
 game.state.stock=[0,0,0,0,0]
 var university=[71,"university",0,10.,10.,0,0,100,100,0,0,0,false,false,0,"idle",0,[],[]]
 var lumber=[72,"lumber",0,12.,10.,0,0,100,100,0,0,0,false,false,0,"idle",0,[],[["forestryII",8,1]]]
 var sites={"university":71,"lumber":72}
 var queued={"forestryII":72}
 deck.own=[university,lumber]
 game.units={71:university,72:lumber}
 game.sent.clear()
 game.selected=[]
 deck.open_branch(deck.NATION)
 if not await frame():return false
 var summary=deck.Nation.research(deck,sites,queued)
 if summary.counts.Researched!=1 or summary.counts.Queued!=1 or summary.counts.Unavailable!=1 or summary.counts.Available<=0 or summary.counts.Locked<=0 or summary.counts["Needs building"]<=0:return false
 if summary.counts.All!=summary.total+summary.excluded or summary.counts.Available+summary.counts.Locked+summary.counts["Needs building"]+summary.done+summary.pending!=summary.total:return false
 # Available is not a claim of affordability: stockpiles are all zero.
 if deck.tree_state("tools",sites,queued)[0]!="Available":return false
 var snapshot=game.state.duplicate(true)
 var chips=filter_buttons()
 if chips.size()!=7:return false
 for i in chips.size():
  var r=chips[i][0]
  if r.size.x<64 or r.size.y<35 or not Rect2(Vector2.ZERO,resolution).encloses(r):return false
  if deck.BOLD.get_string_size(deck.Nation.FILTER_LABELS[i],HORIZONTAL_ALIGNMENT_LEFT,-1,11).x>r.size.x-4:return false
  for j in i:
   if r.intersects(chips[j][0]):return false
  for hit in research_hits():
   if r.intersects(hit[0]):return false
 var all_hits=research_hits().map(func(b):return b[0])
 for state in deck.Nation.FILTER_STATES.slice(1):
  if not click_filter(state) or deck.nation_filter!=state or not deck.buttons.is_empty():return false
  if not await frame() or research_hits().size()!=expected_hits(summary,state):return false
  for hit in research_hits():
   if hit[0] not in all_hits:return false
  if not click_filter(state) or deck.nation_filter!="All" or not await frame():return false
  if research_hits().size()!=expected_hits(summary,"All"):return false
 if game.state!=snapshot or game.selected or game.sent:return false
 key(KEY_4)
 if not await frame() or deck.nation_filter!="Available":return false
 var old_tick=game.state.tick
 game.state.tech.tools=true
 var revised=deck.Nation.research(deck,sites,queued)
 if not await frame() or game.state.tick!=old_tick or revised.counts.Available>=summary.counts.Available or research_hits().size()!=expected_hits(revised,"Available"):return false
 # Latest unit snapshot wins even if the coalesced deck still holds the
 # previous facility and the game clock has not advanced.
 game.state.tech.erase("tools")
 game.units.erase(71)
 var lost_site=deck.Nation.research(deck,{"lumber":72},queued)
 if not await frame() or game.state.tick!=old_tick or research_hits().size()!=expected_hits(lost_site,"Available"):return false
 key(KEY_F5)
 if deck.tree_open:return false
 key(KEY_F5)
 if not await frame() or deck.nation_filter!="All":return false
 # Scope the observer panel to a verified matching bridge report. A
 # follow changes the UI seat immediately; old or absent tags fail closed.
 game.session.watch=true
 game.state.researchSeat=0
 key(KEY_2)
 if not await frame() or deck.nation_filter!="Researched":return false
 var stale=filter_buttons()[1][0].get_center()
 var stale_branch=deck.buttons.filter(func(b):return b[1]==["branch",0])[0][0].get_center()
 game.watch.follow(1)
 var event=InputEventMouseButton.new()
 event.position=stale;event.button_index=MOUSE_BUTTON_LEFT;event.pressed=true
 game._unhandled_input(event)
 event.position=stale_branch
 game._unhandled_input(event)
 if deck.branch!=deck.NATION:return false
 if not await frame() or deck.Nation.ready(deck) or filter_buttons() or research_hits() or deck.nation_filter!="All":return false
 if deck.buttons.size()!=1 or deck.buttons[0][1]!=["close"]:return false
 key(KEY_3)
 if deck.nation_filter!="All":return false
 game.state.erase("researchSeat")
 if not await frame() or deck.Nation.ready(deck) or research_hits():return false
 game.state.researchSeat=1
 game.state.tech={"avi":true}
 game.state.locks={}
 # Old own rows must never be counted under the new followed seat.
 if not await frame() or not deck.Nation.ready(deck) or filter_buttons().size()!=7:return false
 var scoped=deck.Nation.research(deck,{},{})
 key(KEY_2)
 if not await frame() or research_hits().size()!=expected_hits(scoped,"Researched"):return false
 key(KEY_3)
 if not await frame() or research_hits().size()!=deck.Nation.special_units(deck).size():return false
 if game.sent!=[{"op":"follow","seat":1}] or game.selected:return false
 game.session.watch=false
 game.session.seat=0
 game.session.players[0].civ=saved_civ
 game.state=saved
 game.units=saved_units
 deck.own=saved_own
 game.sent.clear()
 deck.open_branch(deck.NATION)
 return true

func check():
 game.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 game.page="game"
 game.vis=Art.new()
 # Exercise local custom nations when present, without reading player data.
 var civs=preload("res://civs.gd")
 var custom=civs.baked()
 if custom:
  civs.join(game.db)
  game.vis.textures.flags=civs.flags(game.db,game.vis.textures.flags)
 game.session={"stress":false,"seat":0,"online":true,"players":[{"civ":0},{"civ":1}]}
 game.state={"stock":[10,10,10,10,10],"used":1,"pending":0,"cap":10,"tick":1,"flow":0,"breaks":[],"finances":{"rate":10,"housing":5},"pause":false,"speed":1,"tech":{},"locks":{},"era":1,"dead":false,"win":-1}
 deck=preload("res://command.gd").new(game)
 game.deck=deck
 if not check_facilities() or not check_prices():return false
 root.add_child(game.hud)
 root.add_child(game.camera)
 game.hud.draw.connect(draw)
 # The field desk owns F3, even when opening it from the tree.
 if "desk" in game:
  key(KEY_F5)
  if not deck.tree_open:return false
  key(KEY_F3)
  if game.get("desk").page!="teams" or deck.tree_open:return false
  key(KEY_ESCAPE)
  if game.get("desk").page:return false
 game.dragging=true
 key(KEY_F5)
 if not deck.tree_open or deck.branch!=deck.NATION or game.dragging:return false
 var expected={"United States":["heavyBomber"],"Israel":["heavyBomber"],"Germany":["superTank","superArty"],"Iran":["shahed","kamikaze","seaMine"]}
 for nation in custom:
  expected[nation.name]=game.db.types.keys().filter(func(k):return game.db.types[k].has("only_for") and k in nation.offered)
 # Online rooms deliberately omit local Standard Solo/Watch studies.
 var local_only=game.db.types.keys().filter(func(k):return game.db.types[k].get("tech",false) and (game.db.types[k].get("municipal",false) or game.db.types[k].get("freightResearch",false)))
 var all=game.db.types.keys().filter(func(k):return game.db.types[k].get("tech",false) and k not in local_only)
 var rosters={}
 for size in [Vector2(1024,600),Vector2(1280,720),Vector2(1920,1080)]:
  game.size=size
  for civ in game.db.nations.size():
   var name=game.db.nations[civ][0]
   game.session.players[0].civ=civ
   game.state.tech={"ind":true}
   game.state.locks={"avi":"Example requirement"}
   game.mouse=Vector2.ZERO
   if not await frame():return false
   var roster=deck.Nation.roster(deck)
   if rosters.has(civ) and not is_same(rosters[civ],roster):return false
   rosters[civ]=roster
   var special=deck.Nation.special_units(deck)
   if special!=expected.get(name,[]):return false
   if name=="Silverback Empire" and not check_prices():return false
   var summary=deck.Nation.research(deck,{},{"guns":23})
   var seen={}
   for group in summary.groups:
    for item in group.items:
     if seen.has(item[0]):return false
     seen[item[0]]=item[1]
   if seen.size()!=all.size() or not all.all(func(k):return seen.has(k)) or local_only.any(func(k):return seen.has(k)) or summary.done!=1 or summary.total!=all.size():return false
   if summary.pending!=1 or summary.excluded or not deck.Nation.progress(summary).contains("1 queued"):return false
   if seen.ind!="Researched" or seen.guns!="Queued" or seen.avi!="Locked" or seen.tools!="Needs building":return false
   # A site finishes and a queue clears without changing the tick.
   var refreshed=deck.Nation.research(deck,{"university":10},{})
   if refreshed.pending or refreshed.excluded:return false
   var live={}
   for group in refreshed.groups:
    for item in group.items:live[item[0]]=item[1]
   if live.tools!="Available" or live.guns=="Queued" or seen.tools!="Needs building":return false
   var hits=deck.buttons.filter(func(b):return b[1][0] in ["site","info"])
   if hits.size()!=special.size()+all.size():return false
   for i in hits.size():
    var r=hits[i][0]
    if r.size.y<(40 if i<special.size() else 26) or r.end.y>size.y-102 or not Rect2(Vector2.ZERO,size).encloses(r):
     printerr("Nation card clipped or too small ",name," ",size," ",r)
     return false
    for j in i:
     if r.intersects(hits[j][0]):return false
   if special:
    game.mouse=hits[special.size()-1][0].get_center()
    if not await frame() or not deck.hover:return false
   if name=="Israel" and deck.prices(deck.spec("heavyBomber"))[4]!=4000:return false
   if name=="Iran" and deck.hover[1]!=["info"]:return false
   if name=="Germany":
    # Post Modern Day grants tier flags even for some banned lines.
    for k in all:game.state.tech[k]=true
    for k in ["mortarTier2","mortarTier3","lightTankTier2","lightTankTier3","lavTier3","bomberTier3"]:
     game.state.locks[k]="Unavailable to this nation"
    summary=deck.Nation.research(deck,{},{})
    if summary.total!=all.size()-6 or summary.done!=summary.total:return false
    if summary.excluded!=6 or summary.pending:return false
    var status=deck.Nation.progress(summary)
    if not status.contains("6 unavailable") or deck.BOLD.get_string_size(status,HORIZONTAL_ALIGNMENT_LEFT,-1,14).x>350:return false
    if deck.tree_state("mortarTier2",{})[0]!="Unavailable":return false
    if not await frame():return false
   # The longest vehicle row must fit with every national roster. Check
   # actual hit boxes, including the larger producer icons.
   if size.x==1024:
    for tab in deck.NATION:
     deck.open_branch(tab)
     if not await frame():return false
     var tiles=deck.buttons.filter(func(b):return b[1][0] in ["site","info"])
     var bounds=Rect2(14,100,size.x-28,size.y-202)
     for j in tiles.size():
      var tile=tiles[j][0]
      if tile.size.x<26 or not bounds.encloses(tile):
       printerr("Clipped tree tile ",name," ",deck.BRANCHES[tab]," ",tile)
       return false
      for prev in j:
       if tile.intersects(tiles[prev][0]):return false
    deck.open_branch(deck.NATION)
 for resolution in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  if not await check_filters(resolution):
   printerr("Nation filter input/layout/scope failed at ",resolution)
   return false
 # Every original branch remains accessible, including Buildings.
 game.size=Vector2(1280,720)
 for i in deck.NATION:
  deck.open_branch(i)
  if not await frame() or not deck.buttons.any(func(b):return b[1][0]=="site"):return false
 var nation_button=deck.buttons.filter(func(b):return b[1]==["branch",deck.NATION])[0]
 var event=InputEventMouseButton.new()
 event.position=nation_button[0].get_center()
 event.button_index=MOUSE_BUTTON_LEFT
 deck.press(event)
 if deck.branch!=deck.NATION:return false
 key(KEY_ESCAPE)
 if deck.tree_open:return false
 key(KEY_F2)
 if not deck.tree_open or deck.branch!=deck.NATION-1:return false
 key(KEY_F5)
 # Clicking the flag opens the panel without changing the active seat.
 key(KEY_ESCAPE)
 if not await frame():return false
 var flag=deck.buttons.filter(func(b):return b[1]==["do","nation"])[0]
 var era=deck.buttons.filter(func(b):return b[1]==["do","tree"])[0]
 if flag[0].intersects(era[0]):return false
 event.position=flag[0].get_center()
 deck.press(event)
 if not deck.tree_open or deck.branch!=deck.NATION:return false
 # Two armories. Jump to the one researching Fire control.
 var site=[42,"armory",0,12.,14.,0,0,100,100,0,0,0,false,false,0,"idle",0,[],[["guns",12,1]]]
 var empty=site.duplicate(true)
 empty[0]=43
 empty[18]=[]
 deck.own=[site,empty]
 game.units={42:site,43:empty}
 if not await frame():return false
 var research=deck.buttons.filter(func(b):return b[1]==["site",42,"armory"])
 if research.size()!=1:return false
 event.position=research[0][0].get_center()
 deck.press(event)
 if deck.tree_open or game.selected!=[42]:return false
 game.selected=[]
 game.units={}
 deck.own=[]
 key(KEY_F5)
 game.session.watch=true
 game.session.seat=1
 if not await frame() or deck.Nation.special_units(deck)!=["heavyBomber"]:return false
 key(KEY_F5)
 game.state.dead=true
 key(KEY_F5)
 return not deck.tree_open

func run():
 var passed=await check()
 game.hud.free()
 for node in [game.camera,game.world,game.ui,game.chart,game.dash,game.lens]:node.free()
 game.free()
 if not passed:
  printerr("Unexpected nation profile, research key, tree layout or input")
  quit(1)
  return
 print("Pass: nation profiles, research prices and states, every branch, 7 live filters, actual click/keyboard, same-tick update, scoped Watch and old report handling")
 quit()

func _init():
 run.call_deferred()
