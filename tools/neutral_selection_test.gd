extends SceneTree
# Native UI-only inspection of actual local bridge rows. Existing animal
# renderer is used, with unrelated map meshes and canvases deliberately absent.
const Info=preload("res://wildlife_info.gd")
const Intake=preload("res://intake.gd")
class ForestFixture:
 func update(_p):pass
class Field extends "res://visuals.gd":
 func _init(stage,info,news,source):
  scene=stage
  db=source
  mapn=int(info.n)
  roster=info.players
  for value in db.colors:palette.append(Color(value))
  base_palette=palette.duplicate()
  for key in ["icons","people","town","flags","armor","defense","planes","fighters","ships","fleet","warships","tanks"]:
   textures[key]=load("res://art/"+key+".webp")
  visibility=Image.create_from_data(mapn,mapn,false,Image.FORMAT_L8,Marshalls.base64_to_raw(news.fog))
  var light=visibility.duplicate()
  light.generate_mipmaps()
  fog=ImageTexture.create_from_image(light)
  shadow_plane.size=Vector2.ONE
  shades=[null,null]
  forest=ForestFixture.new()
 func update_wells(_deposits,_god=false):pass
 func resource_height(_id,_origin,_ray):return -INF

class NeutralDeck extends "res://command.gd":
 var record={}
 var labels=[]
 var capture=false
 func top_strip(_counts=null):pass
 func map_controls():pass
 func draw_group_strip():pass
 func draw_city_view_strip():pass
 func draw_hero_strip():pass
 func overview(_blocked=-1):pass
 func neutral_info(row):
  capture=true;labels.clear()
  super.neutral_info(row)
  capture=false
  record={"row":row.duplicate(true),"layout":Info.panel_layout(x0,x1,top),"labels":labels.duplicate(true)}
 func txt(s,x,y,fs=14,c=INK,w=-1,font=BOLD,align=HORIZONTAL_ALIGNMENT_LEFT):
  if capture:labels.append({"text":str(s),"point":Vector2(x,y),"width":w,"fs":fs,"fontWidth":font.get_string_size(str(s),HORIZONTAL_ALIGNMENT_LEFT,-1,fs).x})
  super.txt(s,x,y,fs,c,w,font,align)

class Game extends "res://main.gd":
 var sent=[]
 func _ready():pass
 func _process(_dt):pass
 func send(p):sent.append(p.duplicate(true))
 func refresh_deck_data():pass
 func move_camera():pass
 func draw_probe():
  # Actual native panel branch and marker; only unrelated panel furniture
  # has been overridden. Don't draw the normal selected unit's art fixture.
  if not neutral_selection_row().is_empty() and not watch.clean():
   deck.draw_panel()
   draw_neutral_selection()

var failures=0
func check(ok,why):
 if not ok:failures+=1;printerr("GAIA: "+why)
func settle(g):
 g.hud.queue_redraw()
 for i in 4:await process_frame
func click(pt,button=MOUSE_BUTTON_LEFT):
 var m=InputEventMouseMotion.new();m.position=pt;m.global_position=pt;root.push_input(m,true)
 for down in [true,false]:
  var e=InputEventMouseButton.new();e.position=pt;e.global_position=pt;e.button_index=button;e.pressed=down;root.push_input(e,true)
func escape():
 for down in [true,false]:
  var e=InputEventKey.new();e.keycode=KEY_ESCAPE;e.physical_keycode=KEY_ESCAPE;e.pressed=down;root.push_input(e,true)
func point(g,row):
 return g.screen(g.neutral_position(row),.58 if row.k=="cave" else .36)
func select(g,row):
 g.focus=Vector2(row.x,row.y)
 click(point(g,row))
 await settle(g)
 check(g.neutral_selection_row().get("id",0)==row.id,"Native click did not select "+str(row.k)+" ID "+str(row.id))
 check(g.selected.is_empty() and g.survey==0 and g.command_ids(g.selected).is_empty(),"Wildlife ID entered ordinary selection/survey/command list")
 check(g.sent.is_empty(),"Neutral selection sent a packet")
func fixture_packet(g,news,rows,sight=null):
 var packet=news.duplicate(true)
 packet.wild=rows.duplicate(true)
 if sight!=null:
  var bytes=sight.get_data()
  var overlay=PackedByteArray();overlay.resize(bytes.size()*2)
  for i in bytes.size():overlay[i*2+1]=0 if bytes[i]==255 else 112 if bytes[i]>0 else 222
  packet.fog=Marshalls.raw_to_base64(bytes)
  packet.shade=Marshalls.raw_to_base64(overlay)
 g.receive(packet)

func _init():run.call_deferred()
func run():
 var input=OS.get_environment("AON_NEUTRAL_FIXTURE")
 check(input!="" and FileAccess.file_exists(input),"Missing actual local bridge fixture")
 if input=="" or not FileAccess.file_exists(input):quit(1);return
 var data=JSON.parse_string(FileAccess.get_file_as_string(input))
 var info=data.full.init
 var news=data.full.news
 var g=Game.new()
 for node in [g.world,g.camera,g.hud,g.lens,g.dash,g.chart,g.ui]:
  g.add_child(node)
  if node is Control:node.mouse_filter=Control.MOUSE_FILTER_IGNORE
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.vis=Field.new(g.world,info,news,g.db)
 g.page="game";g.session=info;g.state=news.duplicate(true)
 g.units=Intake.new_rows(news)
 g.deck=NeutralDeck.new(g)
 g.sound=false
 g.hud.draw.connect(g.draw_probe)
 var all_rows=news.wild.duplicate(true)
 g.vis.wildlife(all_rows,.033,1.)
 var kinds={}
 for row in all_rows:
  if not kinds.has(row.k):kinds[row.k]=row
 check(kinds.size()==5 and g.vis.animals.size()==all_rows.size(),"Five genuine visible neutral kinds and renderer nodes required")
 check(all_rows.any(func(row):return g.units.has(int(row.id))),"Actual independent numerical ID collision missing")
 var records=[]
 for viewport in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  root.size=Vector2i(viewport);root.content_scale_size=Vector2i(viewport);g.size=viewport
  for kind in ["cave","wolf","horse","cow","sheep"]:
   var row=kinds[kind]
   await select(g,row)
   var actual=g.deck.record
   check(actual.get("row",{}).get("id",0)==row.id,"Native panel did not read selected current report")
   var expected_title=Info.describe(kind).title
   var labels=actual.get("labels",[])
   check(labels.any(func(label):return label.text==expected_title),"Native title missing")
   check(labels.any(func(label):return label.text=="GAIA · Neutral wildlife"),"Truthful neutral ownership missing")
   var hp=Info.health(row)
   check(labels.any(func(label):return label.text==Info.health_label(hp)),"Native health differs from exact actual report")
   if kind=="cave":
    for note in Info.describe(kind).lines:check(labels.any(func(label):return label.text==note),"Neutral habitat detail missing")
   var panel=actual.get("layout",{})
   check(not panel.is_empty() and Rect2(Vector2(298,viewport.y-g.panel_y),Vector2(viewport.x-636,g.panel_y)).encloses(panel.bounds),"Native panel clipped into other controls")
   for label in labels:check(label.fontWidth<=label.width,"Native neutral detail text clipped")
   var action=g.deck.buttons.filter(func(b):return b[1][0]=="do")
   check(action.size()==1 and action[0][1]==["do","clear"],"Neutral selection exposed ordinary order controls")
   var marker=g.neutral_marker_points(row)
   check(marker.size()==33 and marker[0].distance_to(marker[-1])<.01,"Native neutral ground marker not a closed ellipse")
   g.mouse=point(g,row)
   # Existing normal right-click on an empty command selection remains inert.
   click(point(g,row),MOUSE_BUTTON_RIGHT)
   await settle(g)
   check(g.sent.is_empty(),"Right-click with neutral-only inspection emitted a command")
   g.give("stop")
   check(g.sent.is_empty(),"Generic order shortcut with neutral-only inspection emitted a command")
   if kind=="cave" and not action.is_empty():
    click(action[0][0].get_center());await settle(g)
   else:escape();await settle(g)
   check(g.neutral_selection.is_empty() and g.sent.is_empty(),"Clear/Escape did not close read-only inspection")
   records.append({"view":[viewport.x,viewport.y],"kind":kind,"id":row.id,"hp":hp,"panel":[panel.bounds.position.x,panel.bounds.position.y,panel.bounds.size.x,panel.bounds.size.y],"markerPoints":Array(marker).map(func(v):return [v.x,v.y]),"labels":labels.map(func(l):return {"text":l.text,"point":[l.point.x,l.point.y],"width":l.width,"fs":l.fs})})
  # Ordinary resource/units retain precedence; the real overlapping numeric ID
  # has already remained outside the ordinary selection. Move one existing
  # worker's presentation row onto a neutral fixture to test the actual pick.
  var horse=kinds.horse
  var original=g.units.values().filter(func(u):return u[1]=="worker" and g.own(u))[0]
  var worker=original.duplicate(true);worker[3]=horse.x;worker[4]=horse.y
  var id=int(worker[0]);g.units[id]=worker
  var rig=Node3D.new();g.world.add_child(rig);rig.position=Vector3(horse.x,0,horse.y)
  var body=Node3D.new();rig.add_child(body)
  g.vis.objs[id]={"root":rig,"body":body}
  g.focus=Vector2(horse.x,horse.y)
  click(point(g,horse));await settle(g)
  check(g.selected==[id] and g.neutral_selection.is_empty(),"Ordinary unit lost click precedence")
  check(g.sent.is_empty(),"Ordinary local selection emitted a packet")
  var destination=point(g,horse)+Vector2(120,-20)
  check(g.pick(destination)==-1 and g.wildlife_at(destination).is_empty(),"Ordinary command ground fixture intercepted a row")
  click(destination,MOUSE_BUTTON_RIGHT);await settle(g)
  check(g.sent.size()==1 and g.sent[0].op=="command" and g.sent[0].data.kind=="go" and g.sent[0].data.ids==[id],"Ordinary owned-worker command changed")
  g.sent.clear()
  g.selected=[];g.vis.objs.erase(id);rig.free();g.units[id]=original
  var source=info.nodes.filter(func(n):return int(n[5])==0)[0].duplicate(true)
  source[1]=horse.x;source[2]=horse.y
  var source_id=int(source[0])
  check(not g.units.has(source_id),"Actual resource ID should be separate from unit list")
  g.index_resources([source])
  var resource_node=Node3D.new();g.world.add_child(resource_node);resource_node.position=Vector3(horse.x,0,horse.y)
  g.vis.objs[source_id]={"root":resource_node}
  click(point(g,horse));await settle(g)
  check(g.neutral_selection.is_empty() and g.survey==source_id and g.sent.size()==1 and g.sent[0].op=="inspect" and g.sent[0].id==source_id,"Ordinary resource pick lost precedence to Gaia")
  g.survey=0;g.sent.clear();g.vis.objs.erase(source_id);resource_node.free();g.nodes.clear();g.resource_grid=null
  var old_deposits=g.state.deposits
  g.state.deposits=[[horse.x,horse.y,100,100]]
  click(point(g,horse));await settle(g)
  check(g.neutral_selection.is_empty() and g.survey!=0 and g.sent.size()==1 and g.sent[0].op=="inspect","Bare oil resource precedence changed")
  g.survey=0;g.sent.clear();g.state.deposits=old_deposits
  await select(g,horse)
  # Move actual rendered horse slightly within current sight; marker tracks
  # the interpolated native node, not a static copied tile.
  var rendered=g.vis.animals[int(horse.id)].node
  var previous=rendered.position
  rendered.position+=Vector3(.3,0.,.2)
  check(g.neutral_position(horse).distance_to(Vector2(rendered.position.x,rendered.position.z))<.001,"Marker did not follow visible rendered animal")
  rendered.position=previous
  # Same-tick report-only health change, no injury/combat simulation.
  var updated=all_rows.duplicate(true)
  for v in updated:
   if v.id==horse.id:v.hp-=1
  fixture_packet(g,news,updated)
  await settle(g)
  check(g.neutral_selection_row().get("hp",0)==horse.hp-1 and g.deck.record.row.hp==horse.hp-1,"Same-tick actual current health did not update")
  for v in updated:
   if v.id==horse.id:v.erase("max")
  fixture_packet(g,news,updated);await settle(g)
  check(g.deck.record.labels.any(func(label):return label.text=="Health not supplied in this report"),"Missing maximum displayed invented health")
  fixture_packet(g,news,all_rows)
  # Real native receive, same tick, stale row deliberately remains in the
  # packet while exact current sight falls to remembered.
  var sight=g.vis.visibility.duplicate()
  if sight.has_mipmaps():sight.clear_mipmaps()
  sight.set_pixel(int(horse.x),int(horse.y),Color8(108,108,108))
  fixture_packet(g,news,all_rows,sight)
  check(g.neutral_selection.is_empty() and g.neutral_selection_row().is_empty(),"Same-tick current fog leaked stale selection")
  fixture_packet(g,news,all_rows)
  check(g.neutral_selection.is_empty(),"Reappearing wildlife silently restored selection")
  await select(g,horse)
  var missing=all_rows.filter(func(v):return v.id!=horse.id)
  fixture_packet(g,news,missing)
  check(g.neutral_selection.is_empty(),"Missing current wildlife row retained selection")
  fixture_packet(g,news,all_rows);await select(g,horse)
  var dead=all_rows.duplicate(true)
  for v in dead:
   if v.id==horse.id:v.hp=0;v.food=100;v.move=false
  fixture_packet(g,news,dead);await settle(g)
  check(g.neutral_selection.is_empty(),"Dead carcass retained live neutral inspection")
  var corpse=g.screen(Vector2(horse.x,horse.y),.13)
  check(g.wildlife_at(corpse).get("food",0)==100,"Existing carcass food hit-test changed")
  click(corpse);await settle(g)
  check(g.neutral_selection.is_empty() and g.sent.is_empty(),"Carcass became live neutral selection or sent packet")
  # Existing ordinary worker right-click harvest order is unchanged: only
  # the previously selected worker ID, never a neutral ordinary selection.
  g.selected=[id];g.refresh();g.sent.clear()
  click(corpse,MOUSE_BUTTON_RIGHT);await settle(g)
  check(g.sent.size()==1 and g.sent[0].op=="command" and g.sent[0].data.what=="harvestWild" and g.sent[0].data.ids==[id] and g.sent[0].data.target==int(horse.id),"Existing carcass harvest order changed")
  g.selected=[];g.sent.clear();fixture_packet(g,news,all_rows);await select(g,horse)
  var replaced=all_rows.duplicate(true)
  for v in replaced:
   if v.id==horse.id:v.k="cow"
  fixture_packet(g,news,replaced)
  check(g.neutral_selection.is_empty(),"Same numeric ID reused for other kind retained inspection")
  fixture_packet(g,news,all_rows);await select(g,horse)
  var reconnect=news.duplicate(true);reconnect.reconnecting=true
  fixture_packet(g,reconnect,all_rows)
  check(g.neutral_selection.is_empty(),"Reconnect retained stale neutral report")
  fixture_packet(g,news,all_rows);await select(g,horse)
  g.reconcile_replay({"restored":[],"stable":999999})
  check(g.neutral_selection.is_empty(),"Ordinary stable replay marker retained independent wildlife ID")
  await select(g,horse)
  g.reconcile_replay({"restored":[]})
  check(g.neutral_selection.is_empty(),"Replay without ordinary stable marker retained independent wildlife ID")
  await select(g,horse)
  g.select_box(Rect2(Vector2.ZERO,Vector2(8,8)),false)
  check(g.neutral_selection.is_empty(),"Box selection retained neutral inspection")
  await select(g,horse)
  click(Vector2(viewport.x*.82,90));await settle(g)
  check(g.neutral_selection.is_empty(),"Empty click retained neutral inspection")
  await select(g,horse)
  g.page="home";g.clear();check(g.neutral_selection.is_empty(),"Map/menu transition retained neutral inspection")
  g.page="game";g.sent.clear()
  g.session.watch=true;g.session.seat=0
  await select(g,horse)
  check(g.sent.is_empty(),"Neutral Watch pick followed an ordinary seat")
  var watch_actions=g.deck.buttons.filter(func(b):return b[1][0]=="do")
  check(watch_actions.size()==1 and watch_actions[0][1]==["do","clear"],"Watch neutral inspection exposed other order controls")
  g.watch.follow(1)
  check(g.neutral_selection.is_empty() and g.sent.size()==1 and g.sent[0].op=="follow","Follow retained stale neutral or sent extra input")
  g.session.seat=0;g.sent.clear()
  await select(g,horse)
  g.watch.toggle_cinematic()
  check(g.neutral_selection.is_empty() and g.neutral_selection_row().is_empty(),"Cinematic view retained neutral selection")
  g.watch.toggle_cinematic();g.session.watch=false
  g.sent.clear()
 check(Info.health({"hp":20}).is_empty() and Info.health({"hp":10,"max":0}).is_empty(),"Missing/untruthful health invented")
 if OS.get_environment("AON_NEUTRAL_LAYOUT")!="":
  var output=FileAccess.open(OS.get_environment("AON_NEUTRAL_LAYOUT"),FileAccess.WRITE);output.store_string(JSON.stringify(records))
 g.free()
 if not failures:print("Pass: actual native Gaia wildlife/cave selection, all four bridge kinds, original pick and independent ID isolation, current health, no packets, current fog/loss/replay/seat/map and three viewports")
 quit(1 if failures else 0)

