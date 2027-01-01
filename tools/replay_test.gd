extends SceneTree

# Exercise the regular packet receiver without a window, art bake or relay.
class Field:
 var mapn=208
 var visibility=Image.create_empty(16,16,false,Image.FORMAT_L8)
 var forest
 var pads=[]
 var detailed_nature=true
 var plant_calls=0
 var fog_uploads=[]
 func resource_height(_id,_origin,_direction):return -INF
 func update_wells(deposits,_god):pads=deposits
 var objs={}
 var removed=[]
 func remove(id):
  removed.append(id)
  objs.erase(id)
 func plant(node):
  plant_calls+=1
  objs[int(node[0])]=true
 func set_fog(fog,shade):fog_uploads.append([fog,shade])

class Deck:
 var launches={1:[],11:[]}
 func flash(_s):pass
 func update_data():pass
 func track_launches(_strikes,_units,_tick):pass

func unit(id):
 return [id,"tank",0,5.,5.,0.,0.,100,100,0,0.,0,false,false,0,"idle",-100,[],[]]

func check_rows(game):
 # JSON numbers, two owners, a nonzero reference, and a private queue.
 var rows=JSON.parse_string('[[7,"tank",0,8,5,100,[],[]],[9,"tank",1,3,4,80,[],[]],[10,"tank",1,6,1],[13,"tank",0,1,2,75,0],[18,"tank",0,4,5,100,[],[["ammo",3]]]]')
 game.expand_units(rows,8)
 if rows[2]!=[10.,"tank",1.,6.,4.,80.,[],[]] or rows[3]!=[13.,"tank",0.,1.,2.,75.,[],[]]:return false
 rows[3][6].append("guard")
 return rows[0][6].is_empty() and rows[4][7]==[["ammo",3.]]

func check(game):
 game.page="game"
 game.vis=Field.new()
 game.deck=Deck.new()
 game.session={"seat":0,"online":true,"nodes":[[4,6.5,5.5,10,1.,0],[5,7.5,5.5,10,1.,0]]}
 game.index_resources(game.session.nodes)
 game.nodes.clear()
 game.vis.forest=preload("res://visuals.gd").Forest.new(Image.create_empty(16,16,false,Image.FORMAT_RGB8),game.session.nodes,false)
 game.state={"tick":120}
 game.focus=Vector2(79,84)
 game.zoom=2.5
 game.groups={KEY_1:[1,11]}
 game.units={1:unit(1),11:unit(11)}
 game.selected=[1,11]
 game.hover=11
 game.formation="box"
 game.motion.reset(true)
 game.motion.push(120,game.units)
 game.chatting=true
 game.match_msg="Defend the dock"
 game.ui_tag="chat"
 var packet={"tick":120,"win":-1,"dead":false,"speed":1,"pause":false,"era":0,"god":false,
  "units":[unit(1),unit(11)],"fx":[],"lost":[],"fog":"initial fog","shade":"initial shade","correction":{"restored":[]}}
 game.receive(packet)
 if game.selected!=[1,11] or game.groups[KEY_1]!=[1,11]:return false
 if game.vis.removed or not game.chatting or game.match_msg!="Defend the dock":return false
 # The corrected timeline reuses ID 11. The old rig, selection and
 # control group must not transfer even if the ID is visible again.
 game.last_seen={12:unit(12)}
 packet=packet.merged({"fog":"","shade":"","correction":{"restored":[4.0],"stable":10.0}},true)
 packet.units[1][2]=1
 game.receive(packet)
 if game.selected!=[1] or game.groups[KEY_1]!=[1] or game.hover!=-1:return false
 if game.vis.removed!=[11,12] or game.last_seen or game.deck.launches.keys()!=[1]:return false
 if game.nodes.keys()!=[4] or game.nodes[4]!=game.session.nodes[0]:return false
 if game.vis.fog_uploads!=[["initial fog","initial shade"]]:return false
 if game.state.fog!="initial fog" or game.state.shade!="initial shade":return false
 if game.motion.frames.size()!=1 or game.motion.cursor!=120:return false
 return game.focus==Vector2(79,84) and game.zoom==2.5 and game.formation=="box" and game.chatting

func rifle(id,squad,seat=0):
 var u=unit(id)
 u[1]="rifle"
 u[2]=seat
 u.resize(37)
 u[36]=squad
 return u

func check_squad_packets(game):
 if not check(game):return false
 game.db={"types":{"tank":{},"rifle":{}}}
 var packet={"tick":121,"win":-1,"dead":false,"speed":1,"pause":false,"era":0,"god":false,
  "units":[rifle(20,7),rifle(21,8)],"fx":[],"lost":[],"fog":"","shade":""}
 game.receive(packet)
 game.selected=[20]
 game.control_group(KEY_2,true,false)
 # The last selected soldier leaves on the tick another one disembarks.
 game.receive(packet.merged({"tick":122,"full":false,"gone":[20],"units":[rifle(22,7),rifle(23,7,1)]},true))
 if game.selected!=[22]:return false
 # Hover and group summaries share the current packet's roster. Keep
 # identical squad numbers on different sides separate.
 var ours=Vector2i(0,7)
 var theirs=Vector2i(1,7)
 game.focus=Vector2(5,5)
 game.hover=23
 if game.squad_rings().size()!=2:return false
 var roster=game.displayed_squads()
 if roster.get(ours)!=[22] or roster.get(theirs)!=[23]:return false
 if game.group_strip_members(KEY_2)!=[22] or not is_same(roster,game.displayed_squads()):return false
 # At the same tick, both visibility and the composition can change
 # without changing the total number of rows.
 game.receive(packet.merged({"tick":122,"full":false,"gone":[23],"units":[rifle(27,7)]},true))
 if game.squad_rings().size()!=1 or game.selected!=[22,27]:return false
 var revised=game.displayed_squads()
 if revised.has(theirs) or revised.get(ours)!=[22,27]:return false
 if game.group_strip_members(KEY_2)!=[22] or game.group_members(KEY_2)!=[22,27]:return false
 # Even a gap with nobody deployed must not erase a numbered group.
 game.receive(packet.merged({"tick":123,"units":[rifle(21,8)]},true))
 if game.selected or game.group_strip_members(KEY_2) or game.displayed_squads().has(ours):return false
 # A correction after the first soldier spawned preserves squad identity.
 game.receive(packet.merged({"tick":124,"units":[rifle(21,8),rifle(24,7),rifle(25,7,1)],
  "correction":{"restored":[],"stable":20}},true))
 game.control_group(KEY_2,false,false)
 if game.selected!=[24] or game.group_strip_members(KEY_2)!=[24]:return false
 # Rewind before the squad was created. Neither ID nor squad number
 # identifies the original unit on the new timeline.
 game.receive(packet.merged({"tick":125,"units":[rifle(20,7),rifle(26,7)],
  "correction":{"restored":[],"stable":19}},true))
 game.control_group(KEY_2,false,false)
 return game.selected.is_empty()

func check_forest(game):
 var tree=[6,8.5,7.5,11,1.,1]
 var terrain=Image.create_empty(16,16,false,Image.FORMAT_RGB8)
 var sand=Color("b4a562")
 terrain.fill(sand)
 game.session.nodes=[tree]
 game.units={}
 game.index_resources(game.session.nodes)
 game.vis.plant(tree)
 var point=game.screen(Vector2(8.5,7.5),.78)
 game.vis.visibility.set_pixel(8,7,Color8(108,108,108))
 if game.pick(point)!=-1:return false
 game.vis.visibility.set_pixel(8,7,Color.WHITE)
 if game.pick(point)!=6:return false
 var crown=game.screen(Vector2(8.5,7.5),1.66)
 if game.pick(crown)!=6:return false
 var packet={"tick":121,"win":-1,"dead":false,"speed":1,"pause":false,"era":0,"god":false,
  "units":[],"fx":[],"lost":[],"fog":"","shade":"","drain":[[6.,1.]]}
 # Scouting ends without a loss packet. Release the resource commands,
 # while preserving the remembered tree until it is seen again.
 game.survey=6
 game.vis.visibility.set_pixel(8,7,Color8(108,108,108))
 game.receive(packet.merged({"drain":[]},true))
 if game.survey or not game.nodes.has(6):
  printerr("A resource in fog kept the command panel locked")
  return false
 game.vis.visibility.set_pixel(8,7,Color.WHITE)
 for desert in [false,true]:
  var forest=preload("res://visuals.gd").Forest.new(terrain.duplicate(),[tree],desert)
  game.vis.forest=forest
  var leaves=Color("4d6b2c") if desert else Color("203e2a")
  if forest.image.get_pixel(8,7)!=leaves:return false
  var removals=game.vis.removed.count(6)
  var calls=game.vis.plant_calls
  game.receive(packet)
  if game.vis.removed.count(6)!=removals or game.vis.plant_calls!=calls+1:
   printerr("A harvest update must change the visible tree in place")
   return false
  if forest.image.get_pixel(8,7)!=sand or game.nodes[6][6]!=1:return false
  if game.pick(crown)!=-1:return false
  if game.pick(game.screen(Vector2(8.5,7.5),.1))!=6 or tree.size()!=6:return false
  game.survey=6
  var loss=packet.duplicate()
  loss.drain=[]
  loss.lost=[6.]
  game.receive(loss)
  if game.survey or game.nodes.has(6) or game.pick(point)!=-1:return false
  var restore=packet.duplicate()
  restore.correction={"restored":[6.]}
  restore.drain=[]
  game.receive(restore)
  if forest.image.get_pixel(8,7)!=leaves or game.nodes[6]!=tree:return false
  game.vis.plant(tree)
  restore.drain=[[6.,1.]]
  game.receive(restore)
  if forest.image.get_pixel(8,7)!=sand:return false
 return true

func check_intel(game):
 game.session.online=false
 game.db={"types":{"home":{"b":true},"tank":{}}}
 game.vis.visibility.fill(Color.WHITE)
 var old=unit(31)
 old[1]="home"
 old[2]=1
 var recent=old.duplicate()
 recent[0]=32
 recent[3]=9.
 var extra=old.duplicate()
 extra[0]=33
 extra[3]=12.
 var tank=unit(34)
 tank[2]=1
 var packet={"tick":123,"win":-1,"dead":false,"speed":1,"pause":false,"era":0,"god":false,
  "units":[old,recent,tank],"fx":[],"lost":[],"fog":"","shade":""}
 game.receive(packet.duplicate())
 game.vis.visibility.set_pixel(5,5,Color.BLACK)
 packet.units=[recent,tank]
 game.receive(packet.duplicate())
 if not game.last_seen.has(31):return false
 game.vis.visibility.fill(Color.WHITE)
 packet.god=true
 var damaged=recent.duplicate()
 damaged[7]=19
 packet.units=[damaged,extra]
 game.receive(packet.duplicate())
 game.receive(packet.duplicate())
 if game.last_seen:return false
 game.vis.visibility.fill(Color.BLACK)
 packet.god=false
 packet.units=[]
 game.receive(packet.duplicate())
 if game.last_seen!={31:old,32:recent}:
  printerr("Temporary full vision changed remembered enemy buildings")
  return false
 game.vis.visibility.fill(Color.WHITE)
 game.receive(packet.duplicate())
 return game.last_seen.is_empty()

func check_oil(game):
 var center=Vector2(4.5,11.5)
 game.db={"types":{"oil":{"size":3}}}
 var packet={"tick":122,"win":-1,"dead":false,"speed":1,"pause":false,"era":0,"god":false,
  "units":[],"fx":[],"lost":[],"fog":"","shade":"","deposits":[[4.5,11.5,0.,4800.]]}
 game.receive(packet)
 if game.vis.pads!=packet.deposits:return false
 game.choose(game.screen(center+Vector2(1.4,0.)))
 if game.survey!=-4-208*11:return false
 game.choose(game.screen(center+Vector2(1.6,0.)))
 if game.survey:return false
 game.place="oil"
 var edge=center+Vector2(1.,0.)
 # A spent field still seeps, so a pump may stand on it.
 if game.snap_pos(edge)!=center:return false
 game.place=""
 game.choose(game.screen(center))
 packet.deposits=[]
 game.receive(packet)
 if game.survey or game.vis.pads:return false
 game.place="oil"
 if game.snap_pos(edge)==center:return false
 game.place=""
 packet.deposits=[[4.5,11.5,1.,4800.]]
 game.receive(packet)
 game.place="oil"
 return game.snap_pos(edge)==center

func check_survey():
 const Panel=preload("res://command.gd")
 var state={"gathering":{"oil":4},"surveyPatch":{"radius":5,"stock":150,"ids":[6]}}
 if Panel.resource_summary([6,1,150],state)!="1 visible tree within 5 tiles   ·   150 timber":return false
 state.surveyPatch.stock=132.5
 if Panel.resource_summary([6,1,132.5],state)!="1 visible tree within 5 tiles   ·   132.5 timber":return false
 state.surveyPatch.ids.append(7)
 if not Panel.resource_summary([6,0,12],state).contains("2 visible bushes"):return false
 state.surveyPatch.ids.resize(81)
 state.surveyPatch.stock=81*4400
 var line=Panel.resource_summary([6,2,4400],state)
 if not line.contains("81 visible deposits") or not line.contains("356400 steel"):return false
 if Panel.BOLD.get_string_size(line,HORIZONTAL_ALIGNMENT_LEFT,-1,14).x>410:return false
 if Panel.resource_summary([-5,3,4800],state)!="20 min 00 sec of pumping at 4 Oil/s":return false
 state.gathering.oil=6
 if Panel.resource_summary([-5,3,361],state)!="1 min 01 sec of pumping at 6 Oil/s":return false
 return Panel.resource_summary([-5,3,0],state)=="Spent. A pump here still gives 2 Oil/s, for good"

func check_preview(game):
 # The preceding replay fixture intentionally preserved an open chat.
 # This separate quote test is a deliberate return to the battlefield.
 game.chatting=false
 if game.line_price({})!="No clear route":return false
 var price={"route":[310],"cost":[0,3,4],"uncertain":false}
 if game.line_price(price)!="1 section   /   3 timber   /   4 steel":return false
 price.route.resize(60)
 price.cost=[0,180,240]
 price.uncertain=true
 var estimate=game.line_price(price)
 if not estimate.contains("Estimate in fog") or not estimate.contains("60 sections"):return false
 if ThemeDB.fallback_font.get_string_size(estimate,HORIZONTAL_ALIGNMENT_LEFT,-1,15).x>450:return false
 if game.pipeline_caption({})!="":return false
 var quote={"valid":true,"pipeline":{"gain":0,"pumps":0,"linked":false}}
 if game.pipeline_caption(quote)!="No refinery link":return false
 quote.pipeline.linked=true
 if not game.pipeline_caption(quote).contains("No extra oil"):return false
 quote.pipeline.pumps=1
 if not game.pipeline_caption(quote).contains("depleted"):return false
 quote.pipeline.gain=4
 if not game.pipeline_caption(quote).contains("1 new pump linked"):return false
 quote.valid=false
 quote.pipeline.pumps=2
 quote.pipeline.gain=10
 var summary=game.pipeline_caption(quote)
 if not summary.contains("Need supplies") or not summary.contains("2 new pumps linked") or not summary.contains("+10 Oil/s"):return false
 if ThemeDB.fallback_font.get_string_size(summary,HORIZONTAL_ALIGNMENT_LEFT,-1,14).x>450:return false
 game.place="road"
 game.pipe_start=310
 var site=Vector2(8.5,7.5)
 game.preview_site(site)
 var tick=game.checked_tick
 var reply={"request":game.preview_pending,"check":"road","start":310,"x":8.5,"y":7.5,"valid":true,"uncertain":true}
 # Each matching serial is one terminal response, even if its geometry
 # became obsolete. A later duplicate must never resurrect that quote.
 for changed in [{"x":9.5},{"start":311},{"check":"pipe"}]:
  var old_request=game.preview_pending
  game.receive(reply.merged(changed,true))
  if game.check or game.preview_pending or game.checked_tick!=-1:return false
  game.receive(reply)
  if game.check or game.preview_pending or game.checked_tick!=-1:return false
  game.preview_site(site)
  var fresh_request=game.preview_pending
  if not fresh_request or fresh_request==old_request or game.checked_tick!=tick:return false
  game.receive(reply)
  if game.check or game.preview_pending!=fresh_request or game.checked_tick!=tick:return false
  reply=reply.merged({"request":fresh_request},true)
 game.receive(reply)
 if game.check!=reply:return false
 game.state.tick=tick+3
 game.preview_site(site)
 if game.checked_tick!=tick:return false
 game.state.tick=tick+4
 game.preview_site(site)
 if game.checked_tick!=tick+4:return false
 game.receive(reply.merged({"request":game.preview_pending,"uncertain":false},true))
 if game.check.uncertain:return false
 game.preview_site(site+Vector2.RIGHT)
 return game.check.is_empty()

func check_overlap(game):
 var back=[41,6.5,6.5,0,1.,1]
 var front=[42,7.5,7.5,0,1.,1]
 game.vis=Field.new()
 game.vis.visibility.fill(Color.WHITE)
 game.units={}
 game.focus=Vector2(7,7)
 game.index_resources([back,front])
 game.vis.plant(back)
 game.vis.plant(front)
 # Both stems project onto this column. The nearer crown covers the
 # rear stem regardless of which side of the forest the camera entered.
 var pixel=game.screen(Vector2(7.5,7.5),1.25)
 if game.pick(pixel)!=42:
  printerr("A rear tree intercepted the visible crown")
  return false
 game.vis.visibility.set_pixel(7,7,Color.BLACK)
 return game.pick(pixel)==41

func check_grid(game):
 game.vis=Field.new()
 game.vis.visibility=Image.create_empty(208,208,false,Image.FORMAT_L8)
 game.vis.visibility.fill(Color.WHITE)
 var source=[]
 for y in range(0,208,4):
  for x in range(0,208,4):
   source.append([source.size()+1,x+.5,y+.5,6,1.22,1])
 game.index_resources(source)
 var grid=game.resource_grid
 # Cross negative bucket coordinates, jump across the map, resize,
 # and traverse the detail thresholds in both directions.
 var center=Vector2(40.5,116.5)
 for view in [[center,1.632,true],[center+Vector2(2,-3),1.25,true],
  [Vector2(176,23),.45,false],[Vector2(176,23),1.2,false],
  [center,1.4,true],[center,3.,true]]:
  game.focus=view[0]
  game.zoom=view[1]
  game.size=Vector2(1920,1080) if game.zoom<1. else Vector2(1280,720)
  grid.sync(game.vis,game.nodes,game.screen(Vector2.ZERO),game.size,game.zoom)
  if game.vis.detailed_nature!=view[2]:return false
  for n in source:
   var expected=game.on_screen(Vector2(n[1],n[2]),100*game.zoom)
   if game.vis.objs.has(n[0])!=expected:
    printerr("Wrong resource visibility at ",view," for ",n)
    return false
  var calls=game.vis.plant_calls
  grid.sync(game.vis,game.nodes,game.screen(Vector2.ZERO),game.size,game.zoom)
  if game.vis.plant_calls!=calls:return false
 # A tiny pan with no boundary crossings leaves existing rigs alone.
 var before=game.vis.plant_calls
 game.focus+=Vector2(.01,0)
 grid.sync(game.vis,game.nodes,game.screen(Vector2.ZERO),game.size,game.zoom)
 if game.vis.plant_calls!=before:return false
 # Only the tall pine is visible. Its crown reaches the previous bucket.
 game.vis.visibility.fill(Color.BLACK)
 game.vis.visibility.set_pixel(int(center.x),int(center.y),Color.WHITE)
 var top=game.screen(center,1.94*1.22)+Vector2.UP*20*game.zoom
 var id=game.pick(top)
 if id<0 or Vector2(game.nodes[id][1],game.nodes[id][2])!=center:return false
 game.nodes.erase(id)
 game.vis.remove(id)
 for pos in [Vector2(180,15),center]:
  game.focus=pos
  grid.sync(game.vis,game.nodes,game.screen(Vector2.ZERO),game.size,game.zoom)
 if game.vis.objs.has(id):return false
 game.reconcile_replay({"restored":[id]})
 grid.sync(game.vis,game.nodes,game.screen(Vector2.ZERO),game.size,game.zoom)
 return game.vis.objs.has(id)

# Exercise setup and input without starting the engine or writing a profile.
class ModeGame extends "res://main.gd":
 var packet={}
 var sent=[]
 var centered
 func center_at(pt):centered=pt;watch.manual()
 func move_camera():pass
 func save_profile():pass
 func send(data):packet=data;sent.append(data)
 func refresh():pass

class RingCanvas:
 var arcs=[]
 var scale=Vector2.ONE
 func draw_set_transform(_pt,_angle=0.,stretch=Vector2.ONE):scale=stretch
 func draw_arc(_center,radius,start,end,_points,tint,_width,_smooth):
  arcs.append([radius,scale.y,end-start,tint])

class ModeDeck:
 var tree_open=false
 var found=0
 var warning=""
 func flash(s):warning=s
 func focus_id(id):found=id
 func press_hero_strip(_event):return false

func check_placement_input(game):
 game.page="game"
 game.deck=ModeDeck.new()
 game.vis=Field.new()
 game.state={"tick":10,"dead":false,"win":-1}
 game.db={"types":{"home":{"size":2},"road":{"size":2,"grid":2}}}
 game.focus=Vector2(50,50)
 game.selected=[8]
 var site=game.focus
 game.set_place("airport")
 game.preview_site(site)
 var old={"request":game.packet.request,"check":"airport","x":50,"y":50,"valid":true}
 for i in 200:game.preview_site(site+Vector2.RIGHT*(i+1))
 if game.sent.size()!=1:return false
 game.receive(old)
 if game.check:return false
 game.preview_site(site+Vector2.RIGHT*200)
 if game.sent.size()!=2 or game.packet.x!=250:return false
 var prior=game.packet.request
 game.turn_place()
 game.preview_site(site+Vector2.RIGHT*200)
 if game.packet.turn!=1 or game.packet.request==prior:return false
 game.receive(old.merged({"request":prior,"x":250},true))
 if game.check or not game.preview_pending:return false
 game.preview_deadline=0
 game.preview_site(site+Vector2.RIGHT*200)
 if game.sent.size()!=4:return false
 game.set_place("home")
 game.preview_site(site)
 var late={"request":game.packet.request,"check":"home","x":50,"y":50,"valid":false}
 game.sent.clear()
 # Synthetic Shift events deliberately disagree with the global keyboard.
 var click=InputEventMouseButton.new()
 click.button_index=MOUSE_BUTTON_LEFT
 click.pressed=true
 click.shift_pressed=true
 click.position=game.screen(site)
 game._unhandled_input(click)
 game._unhandled_input(click)
 if game.sent.size()!=1 or not game.packet.data.queue or game.place!="home":return false
 click.position=game.screen(site+Vector2(3,0))
 game._unhandled_input(click)
 if game.sent.size()!=2 or game.packet.data.x!=5300 or not game.packet.data.queue:return false
 game.set_place("")
 game.set_place("home")
 game.preview_site(site)
 game.receive(late)
 if game.check or not game.preview_pending:return false
 game.set_place("road")
 click.position=game.screen(site)
 game._unhandled_input(click)
 click.position=game.screen(site+Vector2(6,0))
 click.pressed=false
 game._unhandled_input(click)
 if game.packet.op!="command" or not game.packet.data.queue or game.packet.data.target!=50+50*208:return false
 # Cancel a second drag before release. No delayed build may be sent.
 var count=game.sent.size()
 click.pressed=true
 game._unhandled_input(click)
 click.button_index=MOUSE_BUTTON_RIGHT
 game._unhandled_input(click)
 click.button_index=MOUSE_BUTTON_LEFT
 click.pressed=false
 game._unhandled_input(click)
 if game.place or game.pipe_start or game.sent.size()!=count:return false
 game.set_place("home")
 click.pressed=true
 click.shift_pressed=false
 game._unhandled_input(click)
 return not game.place and game.sent.size()==count+1 and not game.packet.data.queue

func check_modes(game):
 game.db={"maps":["Test"],"nations":[["A"],["B"]],"types":{"tank":{"category":"Military"}}}
 game.size=Vector2(1280,720)
 game.ensure_seats()
 game.profile.victory=2
 for mode in game.SPECIAL_MODES:
  game.profile.mode=mode
  for kind in ["room","solo","watch"]:
   game.page="lobby" if kind=="room" else "setup"
   game.watching=kind=="watch"
   # A room edits its own table, whatever the saved profile says.
   game.lobby={"seat":0,"room":{"players":[{"name":"A","civ":0,"ready":true}],"options":{"map":0,"size":2,"mode":mode,"level":1,"resources":1,"era":0,"pop":2000,"victory":"time","minutes":30,"reveal":0,"speed":1,"cheats":false,"seats":game.profile.seats}}} if kind=="room" else {}
   if kind=="room":game.read_table()
   game.clear()
   game.settings_panel()
   var opts=game.ui.get_children().filter(func(n):return n is OptionButton)
   if opts[0].text!=game.MODES[mode]:return false
   if mode!=game.DEATH_MATCH:
    if opts[7].text!=game.MODES[mode] or not opts[7].disabled or not opts[8].disabled:return false
   else:
    if opts[4].text!="50,000 each" or not opts[4].disabled:return false
    if opts[5].text!=game.ERAS[3] or not opts[5].disabled or opts[8].disabled:return false
   if kind=="room":
    if game.room_options(game.table).mode!=mode:return false
   else:
    game.start_setup()
    if game.packet.mode!=mode or game.packet.get("watch",false)!=game.watching:return false
 game.deck=ModeDeck.new()
 game.page="game"
 game.session={"seat":0}
 game.state={"commandTanks":[1.0],"commandFocus":1.0,"win":-1,"dead":false}
 game.units={1:unit(1.0),2:unit(2.0)}
 game.select_all("army")
 if game.selected!=[2] or game.unit_name(game.units[1])!="Command tank":return false
 game.selected=[1]
 if game.delete_one():return false
 var e=InputEventKey.new()
 e.pressed=true
 e.ctrl_pressed=true
 e.keycode=KEY_H
 game._unhandled_input(e)
 if game.deck.found!=1:return false
 # Only the current container carries the local crown. Other transports
 # remain available and unloading returns the marker to the tank.
 var plane=unit(12.)
 plane[1]="airlift"
 var hangar=unit(13.)
 hangar[1]="airport"
 game.db.types.airlift={"category":"Military"}
 game.db.types.airport={"b":true}
 game.units[12]=plane
 game.units[13]=hangar
 var tank=game.units[1]
 game.units.erase(1)
 for id in [12,13]:
  if id==13:game.units.erase(12)
  game.state.commandTanks=[float(id)]
  game.state.commandFocus=float(id)
  game.select_all("army")
  if game.selected!=[2]:return false
  game._unhandled_input(e)
  if game.deck.found!=id:return false
  game.selected=[id]
  game.packet={}
  game.deck.warning=""
  if game.delete_one() or game.packet or not game.deck.warning or not game.carries_command_tank(game.one()):return false
 var mode_deck=game.deck
 game.vis={"textures":{}}
 game.deck=preload("res://command.gd").new(game)
 game.deck.unit=hangar
 if not game.deck.order_blocked("demolition"):return false
 game.state.commandFocus=1.
 if game.deck.order_blocked("demolition"):return false
 game.deck=mode_deck
 game.units[1]=tank
 game.units[12]=plane
 game.state.commandTanks=[1.]
 game.state.commandFocus=1.
 game.select_all("army")
 if game.selected!=[2,12] or game.carries_command_tank(plane):return false
 game.state={"win":-1,"dead":false,"hill":{"x":72,"y":72,"side":102,"held":1201,"goal":1800,"contested":true}}
 game._unhandled_input(e)
 if game.centered!=Vector2(72,72):return false
 if game.hill_status(game.state.hill)!="Hill   ·   Team 2   ·   Contested   ·   1:00   ·   Ctrl+H":return false
 var saved_size=game.size
 for size in [Vector2(1024,600),Vector2(1280,720),Vector2(1920,1080)]:
  game.size=size
  for hint in [true,false]:
   var strip=game.objective_rect(hint)
   if hint and strip.position.x<2.*(game.WONDER_HALF.x+4.):return false
   if strip.end.x>size.x-299 or strip.end.y>size.y-game.panel_y:return false
   if hint and strip.intersects(Rect2(12,42,470,56)):return false
 game.size=saved_size
 var canvas=RingCanvas.new()
 game.draw_hill(canvas,Vector2.ZERO,36.,18.,false)
 if canvas.scale!=Vector2.ONE or canvas.arcs.size()!=3 or canvas.arcs[0][1]!=.5:return false
 if not is_equal_approx(canvas.arcs[2][2],TAU*1201/1800):return false
 game.session.allies=[101.,102.]
 game.vis={"palette":[Color.RED,Color.BLUE]}
 game.state.hill.side=102.
 game.state.hill.contested=false
 game.draw_hill(canvas,Vector2.ZERO,12.,6.,true)
 if canvas.arcs[4][3]!=Color.BLUE.lightened(.25) or canvas.scale!=Vector2.ONE:return false
 game.state.hill.held=1800
 game.state.win=1
 if not game.result_note().contains("King of the Hill"):return false
 return check_wonders(game,e) and check_guidance(game)

class ObjectiveCanvas:
 var labels=[]
 var stars=0
 var plates=[]
 var links=[]
 func draw_rect(rect,_color,_fill=true,_width=1.):plates.append(rect)
 func draw_line(_start,finish,_color,_width=1.,_smooth=false):links.append(finish)
 func draw_circle(_pt,_r,_tint):pass
 func draw_colored_polygon(points,_tint):
  if points.size()==10:stars+=1
 func draw_string(font,_point,label,align,width,fs,_color):
  if width==510 and font.get_string_size(label,align,-1,fs).x>width:label="clipped"
  labels.append(label)
 func draw_multiline_string(font,_point,label,align,width,fs,limit,_color):
  # The HQ tooltip reserves two lines. A clipped rule must fail the check.
  var size=font.get_multiline_string_size(label,align,width,fs)
  labels.append(label if size.y<=font.get_height(fs)*limit else "clipped")

func check_elimination(game,click):
 # A transfer under the mouse must expire before the next draw.
 game.desk.regions.append([Rect2(0,0,1024,600),["give",1,0]])
 game.state.dead=true
 game.desk.receive({"dead":true,"tick":1},{"dead":false})
 if game.desk.regions:return false
 game.centered=null
 game.hud.labels.clear()
 game.desk.draw()
 if game.hill_status(game.state.hill) not in game.hud.labels or game.desk.regions.size()!=2:return false
 var banner=game.result_rect()
 for item in game.desk.regions:
  if item[1][0]=="objective":
   if not banner.encloses(item[0]) or item[0].end.x>banner.end.x-184:return false
   click.position=item[0].get_center()
  elif item[0].intersects(banner):return false
 game._unhandled_input(click)
 if game.centered!=Vector2(77,79):return false
 var key=InputEventKey.new()
 key.keycode=KEY_H
 key.pressed=true
 key.ctrl_pressed=true
 game.session.victory="defend"
 game.state={"win":-1,"dead":true,"tick":1800,"wonder":{"sites":[{"i":0,"x":41,"y":57,"ready":1800,"end":4800}],"hold":3000}}
 game._unhandled_input(key)
 if game.centered!=Vector2(41,57):return false
 game.state.tick+=10
 game.desk.draw()
 if game.wonder_status() not in game.hud.labels:return false
 # Destroy the last site between draw and click. Never select a University.
 game.state.wonder.sites.clear()
 game._unhandled_input(click)
 game._unhandled_input(key)
 game.desk.draw()
 if game.deck.warning or game.desk.regions.size()!=1 or "No active Wonder" not in game.hud.labels:return false
 game.state.erase("wonder")
 game.session.victory="time"
 game.session.limit=2410
 game.desk.draw()
 if "Investment  ·  01:00 left" not in game.hud.labels:return false
 game.session.victory="regicide"
 game.state.commandFocus=88
 game._unhandled_input(key)
 key.keycode=KEY_X
 key.ctrl_pressed=false
 game._unhandled_input(key)
 return game.over() and not game.attack and not game.packet and game.deck.found==12

func check_objective_clicks(game):
 game.page="game"
 game.size=Vector2(1024,600)
 game.session={"seat":0,"victory":"regicide","players":[{"name":"W".repeat(18)},{"name":"East"}]}
 game.state={"win":-1,"dead":false,"commandFocus":1}
 game.deck=ModeDeck.new()
 game.desk.draw()
 var click=InputEventMouseButton.new()
 click.button_index=MOUSE_BUTTON_LEFT
 click.pressed=true
 click.position=Vector2(game.size.x-200,55)
 # A tank embarked after draw. Pick the current transport on click.
 game.state.commandFocus=12
 game._unhandled_input(click)
 if game.deck.found!=12 or game.dragging:return false
 game.session.victory="hill"
 game.state={"win":-1,"dead":false,"hill":{"x":77,"y":79,"goal":1800,"held":0,"side":0,"contested":true}}
 var title=game.hill_status(game.state.hill)
 if not title.contains("…") or not title.ends_with("Ctrl+H"):return false
 if ThemeDB.fallback_font.get_string_size(title,HORIZONTAL_ALIGNMENT_LEFT,-1,15).x>434:return false
 game.draw_strategic(true)
 game.desk.draw()
 click.position=game.objective_rect(true).get_center()
 game.place="camp"
 if game.desk.mouse(click):return false
 game.place=""
 game._unhandled_input(click)
 if game.centered!=Vector2(77,79) or game.dragging:return false
 if not check_elimination(game,click):return false
 game.session.watch=true
 game.session.victory="defend"
 var a={"i":0,"x":40,"y":42,"ready":1800,"end":4800}
 var b={"i":1,"x":77,"y":86,"ready":2000,"end":5000}
 game.state={"win":-1,"dead":false,"tick":0,"wonder":{"sites":[a,b],"hold":3000}}
 game.state.tick=1800
 title=game.wonder_status()
 if not title.contains("Defending   5:00"):return false
 if ThemeDB.fallback_font.get_string_size(title,HORIZONTAL_ALIGNMENT_LEFT,-1,15).x>434:return false
 game.draw_strategic()
 game.desk.draw()
 click.position=game.objective_rect(false).get_center()
 for site in [a,b,a]:
  game._unhandled_input(click)
  if game.centered!=Vector2(site.x,site.y) or game.pan or game.watch.action:return false
 # The leader falls between clicks. The next two finish together.
 var c={"i":2,"x":52,"y":39,"ready":2000,"end":5000}
 game.state.wonder.sites=[b,c]
 game._unhandled_input(click)
 if game.centered!=Vector2(b.x,b.y):return false
 # Losing b and starting over must not jump ahead of c.
 var replacement={"i":1,"x":25,"y":34,"ready":2200,"end":5200}
 game.state.wonder.sites=[c,replacement]
 for site in [c,replacement,c]:
  game._unhandled_input(click)
  if game.centered!=Vector2(site.x,site.y):return false
 game.state.win=1
 game._unhandled_input(click)
 return game.centered==Vector2(c.x,c.y) and not game.packet

func check_finish_camera(game):
 var camera=game.watch
 camera.reset()
 var hill={"x":76,"y":80,"side":1,"held":1499,"goal":1800,"contested":false}
 game.state={"hill":hill,"tick":1500,"win":-1,"pause":false,"speed":8}
 var fight=Vector2(14,22)
 camera.record([{"x":14,"y":22,"boom":true}],1500)
 camera.dwell=15.
 camera.decide()
 if camera.goal!=fight:return false
 hill.held=1500
 camera.decide()
 if camera.goal!=Vector2(76,80):return false
 hill.contested=true
 camera.decide()
 if camera.goal!=fight:return false
 hill.contested=false
 hill.held=0
 if camera.finish_target()!=null:return false
 game.state.erase("hill")
 var sites=[{"x":20,"y":30,"ready":1800,"end":4800},{"x":85,"y":94,"ready":1900,"end":4900}]
 game.state.wonder={"sites":sites}
 # The construction clock alone cannot win Defend the Wonder.
 if camera.finish_target()!=null:return false
 game.state.tick=4600
 camera.decide()
 if camera.goal!=Vector2(20,30):return false
 sites.pop_front()
 camera.decide()
 if camera.goal!=Vector2(85,94):return false
 sites.clear()
 camera.decide()
 if camera.goal!=fight:return false
 sites.append({"x":40,"y":60,"ready":4800,"end":4800})
 camera.manual()
 camera.advance(.5)
 if camera.goal!=null:return false
 camera.toggle_action()
 game.state.pause=true
 camera.advance(.5)
 if camera.goal!=null:return false
 game.state.pause=false
 camera.advance(.5)
 return camera.goal==Vector2(40,60) and game.session.seat==0 and not game.packet

func check_guidance(game):
 var canvas=ObjectiveCanvas.new()
 var original=game.hud
 game.hud=canvas
 game.deck.h=canvas
 game.state={"producers":2,"tick":0,"win":-1}
 game.session.limit=9000
 var expected={
  "regicide":["Protect command tank","crowned command tank"],
  "hill":["King of the Hill","armed ground units"],
  "wonder":["Wonder Race","First to finish"],
  "defend":["Defend the Wonder","five minutes"],
  "hq":["Protect HQ","town center"],
  "time":["Investment  ·  15:00","Unspent reserves"],
  "conquest":["Conquest  ·  2 producers","last finished unit producer"],
  "unknown":["Conquest","last finished unit producer"]}
 for key in expected:
  game.session.victory=key
  var strip=game.desk.objective()
  if not strip.begins_with(expected[key][0]) or game.desk.FACE.get_string_size(strip,HORIZONTAL_ALIGNMENT_LEFT,-1,12).x>198:return false
  var rule=game.desk.victory_help()
  if key=="time" and not rule.contains("Lowest active seat"):return false
  if not rule.contains(expected[key][1]):return false
  # The responsive manual may wrap the rule across multiple rendered lines,
  # but every line must fit and the complete rule must be preserved.
  game.desk.manual_select(3)
  var layout=game.desk.manual_layout()
  var row=layout.groups[3].pages[0][0]
  if row.title!="VICTORY" or " ".join(row.lines)!=" ".join(rule.split(" ",false)):return false
  canvas.labels.clear()
  game.desk.manual_panel()
  if "VICTORY" not in canvas.labels:return false
  for line in row.lines:
   if line not in canvas.labels or game.desk.FACE.get_string_size(line,HORIZONTAL_ALIGNMENT_LEFT,-1,15).x>layout.text_width:return false
  canvas.labels.clear()
  game.deck.tooltip(["info","Headquarters",rule])
  # Command cards now wrap body text instead of clipping the full rule.
  # Require every word in order and the title, not a single clipped line.
  if canvas.labels.is_empty() or canvas.labels[0]!="Headquarters":return false
  if " ".join(" ".join(canvas.labels.slice(1)).split(" ",false))!=" ".join(rule.split(" ",false)):return false
 game.session.victory="regicide"
 var row={"reason":"lost the command tank","kills":0,"lost":1,"buildings":0,"damage":0,"peak":5,"income":0,"spent":0,"launches":0,"intercepts":0}
 game.state={"tick":20,"win":1,"report":[row,row],"timeline":[]}
 game.desk.page="results"
 canvas.labels.clear()
 game.desk.panel()
 var ok="00:02   /   Regicide   /   South wins" in canvas.labels and canvas.labels.count("Tank lost")==1 and "Won" in canvas.labels
 game.session.victory="time"
 game.session.deathMatch=true
 game.session.conquest=true
 var era=game.deck.era_label("Modern Day")
 if era!="Death Match / Modern Day" or game.deck.TITLE.get_string_size(era,HORIZONTAL_ALIGNMENT_LEFT,-1,11).x>136:return false
 game.state.win=0
 row.reason="lost the time-limit tiebreak"
 canvas.labels.clear()
 game.desk.panel()
 ok=ok and "00:02   /   Death Match · Time limit   /   North wins" in canvas.labels and canvas.labels.count("Lost tie")==1 and "Won" in canvas.labels
 game.session.victory="hq"
 game.session.players[0].name="W".repeat(18)
 game.session.allies=[101,101]
 game.state.tick=63000
 canvas.labels.clear()
 game.desk.panel()
 game.hud=original
 game.deck.h=original
 return ok and canvas.labels.any(func(t):return t.begins_with("105:00   /   Death Match · Headquarters") and t.ends_with("… and allies win"))

func check_wonder_labels(game,viewport):
 # Adjacent projects can project just a few pixels apart at minimum zoom.
 game.size=viewport
 game.zoom=.45
 game.vis.palette=[]
 game.session.watch=true
 game.state.board=[]
 game.state.wonder.sites=[]
 var prior_players=game.session.players
 game.session.players=[]
 game.state.playerScores=[]
 for i in game.MAX_SEATS:
  game.vis.palette.append(Color.from_hsv(i/12.,1.,1.))
  game.state.board.append([])
  game.session.players.append({"name":"Seat %d"%[i+1]})
  game.state.playerScores.append([100+i,200+i])
  var ready=1800+10*i
  game.state.wonder.sites.append({"i":i,"x":70+4*(i%4),"y":70+4*floori(i/4.),"ready":ready,"end":ready+3000})
 game.state.dispatch=[{},{},{},{}]
 var alerts=Rect2(game.size.x-299,79,287,121)
 for observer in [false,true]:
  game.session.watch=observer
  var scores=Rect2(game.size.x-333,game.size.y-game.panel_y-28,328,27)
  if game.deck.has_method("score_area"):scores=game.deck.score_area()
  for hint in [false,true]:
   var strip=game.objective_rect(hint)
   if hint and strip.position.x<2.*(game.WONDER_HALF.x+4.):return false
   if strip.intersects(scores) or strip.intersects(game.watch.area() if observer else alerts):return false
   for focus in [Vector2(76,74),Vector2(53,97),Vector2(99,51),Vector2(100,99),Vector2(63,62),Vector2(47,86),Vector2(50,76),Vector2(64,106)]:
    game.focus=focus
    var canvas=ObjectiveCanvas.new()
    game.hud=canvas
    game.draw_wonders(hint)
    if canvas.stars!=12 or canvas.plates.size()!=12 or canvas.links.is_empty():return false
    for anchor in canvas.links:
     if not game.state.wonder.sites.any(func(site):return game.screen(Vector2(site.x,site.y),3.8)==anchor):return false
    var field=Rect2(0,76,game.size.x,game.size.y-game.panel_y-76)
    for i in 12:
     var r=canvas.plates[i]
     if not field.encloses(r) or r.intersects(scores) or r.intersects(strip):return false
     if r.intersects(game.watch.area() if observer else alerts):return false
     if canvas.labels[i]!=game.wonder_clock(game.state.wonder.sites[i]):return false
     for j in i:
      if r.intersects(canvas.plates[j]):return false
 game.state.erase("dispatch")
 game.state.erase("playerScores")
 game.session.players=prior_players
 # A centered University stays legible even with the roof off the top.
 game.focus=Vector2(70,70)
 game.state.wonder.sites.resize(1)
 game.zoom=8.
 var close=ObjectiveCanvas.new()
 game.hud=close
 game.draw_wonders()
 return close.labels==["Building   3:00"] and close.plates[0].position.y>=76

func check_wonders(game,key):
 game.vis.textures={}
 game.db.res=["Food","Timber","Steel","Oil","Money"]
 game.session.players=[{"name":"North"},{"name":"South"}]
 var plan={"duration":1800,"hold":3000,"cost":[0,800,600,0,1000],"sites":[]}
 game.state={"win":-1,"dead":false,"wonder":plan,"stock":[0,800,599,0,1000],"tick":0}
 var u=unit(7)
 u[1]="university"
 game.units={7:u}
 game.selected=[7]
 game._unhandled_input(key)
 if game.deck.found!=7:return false
 game.deck=preload("res://command.gd").new(game)
 game.deck.unit=u
 if game.deck.order_blocked("wonder")!="Need 1 more steel":return false
 game.state.stock[2]=600
 game.deck.activate("wonder",false)
 if game.packet.data.kind!="up" or game.packet.data.what!="wonder" or game.packet.data.ids!=[7]:return false
 plan.sites=[{"i":1,"x":70,"y":70,"ready":1800,"end":4800},{"i":0,"x":196,"y":196,"ready":1900,"end":4900}]
 if not game.deck.order_blocked("wonder") or not game.wonder_status().contains("South"):return false
 for site in plan.sites:
  game._unhandled_input(key)
  if game.centered!=Vector2(site.x,site.y):return false
 # Only the first marker is on screen. Its coordinates are projected once.
 game.focus=Vector2(70,70)
 game.zoom=1.
 var original=game.hud
 var canvas=ObjectiveCanvas.new()
 game.hud=canvas
 game.draw_wonders()
 game.hud=original
 if canvas.stars!=1 or canvas.labels!=["Building   3:00"]:return false
 if not canvas.plates[0].get_center().is_equal_approx(game.screen(game.focus,3.8)-Vector2(0,15)):return false
 game.state.tick=1800
 if game.wonder_clock(plan.sites[0])!="Defending   5:00":return false
 game.state.tick=4800
 plan.decided=true
 game.state.win=1
 if game.wonder_clock(plan.sites[0])!="Complete" or not game.result_note().contains("survived"):return false
 game.state.win=-1
 game.state.tick=0
 var ok=check_wonder_labels(game,Vector2(1024,600)) and check_wonder_labels(game,Vector2(1152,600))
 game.hud=original
 game.session.watch=false
 game.size=Vector2(1280,720)
 return ok

# These fixtures never enter the scene tree. Own any eagerly created
# nodes so freeing the game also releases them.
func attach_nodes(game):
 for node in [game.camera,game.world,game.hud,game.chart,game.dash,game.lens,game.ui,game.civ_files]:
  if node:game.add_child(node)

func _init():
 var squads=preload("res://main.gd").new()
 attach_nodes(squads)
 var squads_ok=check_squad_packets(squads)
 squads.free()
 if not squads_ok:
  printerr("Squad lost on handoff or restored after a replay reassigned its IDs")
  quit(1)
  return
 var placement=ModeGame.new()
 attach_nodes(placement)
 var placement_ok=check_placement_input(placement)
 placement.free()
 if not placement_ok:
  printerr("Stale placement reply, duplicated click or dropped Shift order")
  quit(1)
  return
 var setup=ModeGame.new()
 attach_nodes(setup)
 var canvas=setup.hud
 setup.hud=ObjectiveCanvas.new()
 var jumps_ok=check_objective_clicks(setup)
 var camera_ok=check_finish_camera(setup)
 setup.hud=canvas
 setup.desk.reset()
 setup.session={}
 setup.watch.reset()
 setup.last_wonder=null
 var modes_ok=check_modes(setup)
 if not jumps_ok or not camera_ok:
  printerr("Objective navigation failed. Clicks ",jumps_ok,", camera ",camera_ok)
  modes_ok=false
 setup.free()
 if not modes_ok:
  printerr("Unexpected special mode setup, controls or victory guidance")
  quit(1)
  return
 var game=preload("res://main.gd").new()
 attach_nodes(game)
 var passed=check_rows(game) and check(game) and check_forest(game) and check_intel(game) and check_oil(game) and check_survey() and check_preview(game) and check_overlap(game) and check_grid(game)
 game.free()
 if not passed:
  printerr("Unexpected replay state, resource visibility, picking or placement preview")
  quit(1)
  return
 print("Pass: special game modes, objective clicks, Wonder cycling and labels, spectator countdowns, replay controls, reassigned IDs, forest memory, temporary vision, resource surveys, oil inspection, pump snapping, placement, pipeline forecasts, resource culling and picking")
 quit()
