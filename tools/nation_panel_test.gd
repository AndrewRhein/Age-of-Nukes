extends SceneTree

# Exercise the desktop panel using the game's atlas and fallback portraits.
# No model bake, local match process or remote lobby required.
class Art:
 var outlines
 var textures={}
 func _init():
  for k in ["flags","planes","tanks","armor","ships","icons"]:
   textures[k]=load("res://art/"+k+".webp")
 func model_for(_k,_civ):return null

var game=preload("res://main.gd").new()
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

func check():
 game.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 game.page="game"
 game.vis=Art.new()
 game.session={"stress":false,"seat":0,"online":true,"players":[{"civ":0},{"civ":1}]}
 game.state={"stock":[10,10,10,10,10],"used":1,"pending":0,"cap":10,"tick":1,"flow":0,"breaks":[],"finances":{"rate":10,"housing":5},"pause":false,"speed":1,"tech":{},"locks":{},"era":1,"dead":false,"win":-1}
 deck=preload("res://command.gd").new(game)
 game.deck=deck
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
 var all=game.db.types.keys().filter(func(k):return game.db.types[k].get("tech",false))
 var rosters={}
 for size in [Vector2(1280,720),Vector2(1920,1080)]:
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
   var summary=deck.Nation.research(deck,{},{"guns":23})
   var seen={}
   for group in summary.groups:
    for item in group.items:
     if seen.has(item[0]):return false
     seen[item[0]]=item[1]
   if seen.size()!=all.size() or summary.done!=1 or summary.total!=all.size():return false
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
    if r.size.y<26 or r.end.y>size.y-102 or not Rect2(Vector2.ZERO,size).encloses(r):return false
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
 print("Pass: nation profiles, research states, every branch, spectator and key controls")
 quit()

func _init():
 run.call_deferred()
