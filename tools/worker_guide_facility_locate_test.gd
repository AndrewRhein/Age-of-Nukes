extends SceneTree
# Both native entry points use the real Game and Guide input routing. The
# minimal visual fixture is deliberate; tech_preview_test.gd separately
# checks the actual model/mesh loader after the complete desktop art bake.
class Art:
 var textures={}
 var mapn=448
 var meshes=[BoxMesh.new(),BoxMesh.new()]
 var db={"types":{},"catalog":{"worker":{"frames":[[[0,0.,0.,0.],[1,0.,.8,0.]]]},"farm":{"studyMesh":1}}}
 func _init():
  for k in ["armor","defense","fighters","flags","fleet","icons","people","planes","poses-aviation","poses-layers","ships","tanks","town","warships"]:
   textures[k]=load("res://art/"+k+".webp")
 func native_model(k,_civ):return db.catalog.get(k)
 func model_for(k,civ,_seat=-1):return native_model(k,civ)
 func armor(_seat,_model):return null

class Game extends "res://main.gd":
 var sent=[]
 var centered=0
 func _ready():pass
 func _process(_dt):pass
 func send(packet):sent.append(packet.duplicate(true))
 func refresh():pass
 func center_on(u):centered=int(u[0])

var failures=0
func check(ok,why):
 if not ok:
  printerr(why)
  failures+=1
func settle():
 await process_frame
 await process_frame
 await process_frame
func key(code,ctrl=false):
 var e=InputEventKey.new()
 e.keycode=code
 e.ctrl_pressed=ctrl
 e.pressed=true
 root.push_input(e,true)
 e.pressed=false
 root.push_input(e,true)
func hover(pt):
 var e=InputEventMouseMotion.new()
 e.position=pt
 e.global_position=pt
 root.push_input(e,true)
func click(pt,button=MOUSE_BUTTON_LEFT):
 hover(pt)
 for down in [true,false]:
  var e=InputEventMouseButton.new()
  e.position=pt
  e.global_position=pt
  e.button_index=button
  e.pressed=down
  root.push_input(e,true)
func wheel(pt):
 var e=InputEventMouseButton.new()
 e.position=pt
 e.global_position=pt
 e.button_index=MOUSE_BUTTON_WHEEL_DOWN
 e.pressed=true
 e.factor=1.
 root.push_input(e,true)
func search_for(guide,query):
 guide.search.text=query
 guide.search.text_changed.emit(query)
func row(id,k,seat=0,q=[]):
 var u=[id,k,seat,30.,32.,0.,0.,100,100,0,0.,0,false,false,0,"idle",-1,[],q]
 u.resize(37)
 u[36]=0
 return u
func make_game():
 var g=Game.new()
 for child in [g.world,g.camera,g.hud,g.lens,g.ui,g.dash,g.chart]:
  g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.vis=Art.new()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.session={"stress":false,"watch":false,"seat":0,"online":false,"players":[{"civ":0},{"civ":1}]}
 g.state={"stock":[1000,1000,1000,1000,1000],"used":1,"pending":0,"cap":10,"tick":7,"flow":0,"breaks":[],"finances":{"gain":{},"rate":0,"housing":0},"pause":true,"speed":1,"tech":{},"locks":{},"era":2,"dead":false,"win":-1}
 g.units={2:row(2,"hq"),10:row(10,"farm",0,[["agricultureIII",130]]),11:row(11,"farm",1)}
 g.selected=[2]
 g.deck=preload("res://command.gd").new(g)
 return g
func bounds(guide,view):
 for control in [guide.picker,guide.search,guide.filter_picker,guide.era_picker,guide.scroll,guide.sidebar,guide.detail_scroll,guide.detail_footer]:
  check(view.encloses(control.get_global_rect()),"Out-of-view control: "+str(control.get_global_rect())+" / "+str(view))
 check(guide.sidebar.get_global_rect().encloses(guide.detail_scroll.get_global_rect()),"Inspector outside sidebar")
 check(not guide.detail_scroll.get_global_rect().intersects(guide.stage.get_global_rect()),"Details overlap the fixed 3D model")
 check(not guide.detail_scroll.get_global_rect().intersects(guide.detail_footer.get_global_rect()),"Details overlap footer")
 check(not guide.detail_scroll.get_global_rect().intersects(guide.locate.get_global_rect()),"Details overlap locate button")
 for key in guide.detail_fields:
  var field=guide.detail_fields[key]
  if field.visible:check(field.size.x<=guide.detail_scroll.size.x+1.,"Wrapped details exceeded viewport: "+key)
func rect_data(rect):
 return [rect.position.x,rect.position.y,rect.size.x,rect.size.y]
func capture(guide,res):
 if OS.get_environment("AON_GUIDE_LAYOUT_PROOF")!="1":return
 var entries=[]
 for k in guide.detail_fields:
  var body=guide.detail_fields[k]
  if not body.visible:continue
  var heading=guide.detail_headings[k]
  entries.append({"key":k,"title":heading.text,"text":body.text,"heading":rect_data(heading.get_global_rect()),"body":rect_data(body.get_global_rect()),"font_size":body.get_theme_font_size("font_size")})
 var bar=guide.detail_scroll.get_v_scroll_bar()
 print("GUIDE_LAYOUT "+JSON.stringify({"screen":[res.x,res.y],"nation":guide.db.nations[guide.selected_nation][0],"entry":guide.title(guide.selected_key),"sidebar":rect_data(guide.sidebar.get_global_rect()),"model":rect_data(guide.stage.get_global_rect()),"detail":rect_data(guide.detail_scroll.get_global_rect()),"tree":rect_data(guide.scroll.get_global_rect()),"footer":rect_data(guide.detail_footer.get_global_rect()),"vertical":{"page":bar.page,"max":bar.max_value,"value":bar.value},"pinned":guide.pinned,"fields":entries}))
func first_result(guide,query):
 search_for(guide,query)
 await settle()
 guide.search.grab_focus()
 key(KEY_ENTER)
 await settle()
func _init():run.call_deferred()
func setup_actual(g,f,s,site):
 g.session=f.init.duplicate(true);g.state=s.duplicate(true);g.units={}
 var rows=s.units.duplicate(true)
 if s.has("unitWidth"):check(g.expand_units(rows,int(s.unitWidth)),"Actual bridge unit reconstruction")
 for u in rows:g.units[int(u[0])]=u
 g.selected=[int(f.hq if site=="hq" else f.town)]
 g.centered=0;g.sent.clear();g.deck.layout()
func inspect_worker(guide,site,res):
 guide.release_pin();search_for(guide,"Worker");await settle()
 var cols=guide.groups.filter(func(c):return c.site==site and c.cells.has("worker"))
 check(cols.size()==1,"Actual worker producer card absent "+site)
 if cols.is_empty():return
 var col=cols[0]
 guide.scroll.scroll_horizontal=int(col.node.position.x)
 guide.scroll.scroll_vertical=0
 await settle()
 var pt=col.node.global_position+col.cells.worker.get_center()
 check(guide.scroll.get_global_rect().has_point(pt),"Actual worker producer hover outside viewport "+site)
 hover(pt);await settle()
 check(guide.selected_key=="worker" and guide.selected_site==site,"Actual hover selected wrong producer card")
 click(pt);await settle()
 check(guide.pinned and guide.selected_key=="worker" and guide.selected_site==site,"Actual card pin did not preserve selected producer")
 check("Town Center (Capital) or Town Center" in guide.detail_fields.requires.text,"Existing worker alternate producer reference missing")
 check(guide.detail_fields.cost.text=="48 Food","Actual Worker paid quote changed")
 bounds(guide,Rect2(Vector2.ZERO,Vector2(res)))
func open_match(g):
 g.page="game";g.deck.layout();g._unhandled_input(pressed_f2());await settle()
 return g.guide
func check_locate(g,f,mode,site,res,queued_target):
 setup_actual(g,f,f[mode],site)
 var guide=await open_match(g)
 check(is_instance_valid(guide) and guide.match_tree and guide.live(),"Actual F2 guide absent")
 if not is_instance_valid(guide):return
 await inspect_worker(guide,site,res)
 var context=guide.detail_fields.context.text
 var displayed="Town Center (Capital)" if site=="hq" else "Town Center"
 check((displayed+" · Available") in context,"Selected actual facility context incorrect")
 check(guide.active_id==queued_target and guide.locate.visible,"Selected facility queue or complete building not preferred")
 print("Actual native ",res," ",mode," hover ",site," context '",context,"' target ",guide.active_id," selected before ",g.selected)
 click(guide.locate.get_global_rect().get_center());await settle()
 check(g.centered==queued_target and g.selected==[queued_target] and not is_instance_valid(g.guide) and not g.deck.tree_open,"Actual Locate click did not use observed target")
 check(g.sent.is_empty(),"Locate sent unexpected game action")
 print("Actual native ",res," ",mode," clicked Locate from ",site," selected ",g.selected," centered ",g.centered)
func run():
 var f=JSON.parse_string(FileAccess.get_file_as_string(OS.get_environment("AON_WORKER_LOCATE_FIXTURE")))
 if not f is Dictionary:
  printerr("Actual paid worker locator fixture unavailable");quit(1);return
 var g=make_game();var hq=int(f.hq);var town=int(f.town)
 var sizes=[Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]
 var size_index=int(OS.get_environment("AON_WORKER_LOCATE_SIZE"))
 for res in [sizes[size_index]]:
  root.content_scale_size=res;root.size=res;g.size=Vector2(res)
  g.page="lobby";setup_actual(g,f,f.hqQueued,"townCenter");g.open_guide(int(g.session.players[0].civ));await settle()
  var guide=g.guide
  if not is_instance_valid(guide):check(false,"Actual lobby guide missing");break
  for site in ["hq","townCenter"]:
   await inspect_worker(guide,site,res)
   check("Catalogue reference" in guide.detail_fields.context.text and not guide.locate.visible and guide.active_id==0,"Lobby worker guide leaks live locate")
  key(KEY_ESCAPE);await settle()
  check(not is_instance_valid(g.guide) and g.sent.is_empty(),"Lobby guide close emitted packet")
  # Both real paid queue states, opposite producer cards, actual clicks.
  await check_locate(g,f,"hqQueued","townCenter",res,town)
  await check_locate(g,f,"townQueued","hq",res,hq)
  await check_locate(g,f,"bothQueued","hq",res,hq)
  await check_locate(g,f,"bothQueued","townCenter",res,town)
  await check_locate(g,f,"highQueued","townCenter",res,int(f.town2))
  # Selected card persists across real same-tick queue cancellation.
  setup_actual(g,f,f.hqQueued,"townCenter")
  guide=await open_match(g)
  if not is_instance_valid(guide):check(false,"Actual F2 correction guide missing");break
  await inspect_worker(guide,"townCenter",res)
  check(guide.active_id==town and "Town Center" in guide.detail_fields.context.text,"Unrelated queue changed selected facility")
  var tick=g.state.tick
  setup_actual(g,f,f.empty,"townCenter");guide.sync_live();await settle()
  check(g.state.tick==tick and guide.selected_key=="worker" and guide.selected_site=="townCenter" and guide.active_id==town and "Town Center" in guide.detail_fields.context.text,"Actual same-tick cancellation did not restore selected facility")
  print("Actual native ",res," same-tick exact cancel keeps Town card target ",town)
  setup_actual(g,f,f.highQueued,"townCenter");guide.sync_live();await settle()
  check(guide.active_id==int(f.town2),"Same-tick new queue failed")
  g.units[int(f.town2)][2]=1;guide.sync_live();await settle()
  check(guide.active_id==town,"Foreign queued producer retained")
  g.units.erase(town);guide.sync_live();await settle()
  check(guide.active_id==hq,"Missing facility did not fall back to completed alternate")
  setup_actual(g,f,f.empty,"townCenter");guide.sync_live();await settle()
  check(guide.active_id==town,"Restored own facility not located")
  click(guide.locate.get_global_rect().get_center());await settle()
  check(g.centered==town and g.selected==[town] and g.sent.is_empty(),"Actual restored facility Locate failed or emitted game packet")
 print("Pass: actual paid facility-scoped Worker Locate including simultaneous queues, lowest IDs, higher queued facility, ownership/removal, native size, exact cancellation correction and no packets") if not failures else printerr(failures," worker facility locate failures")
 g.queue_free();await process_frame
 quit(1 if failures else 0)
func pressed_f2():
 var e=InputEventKey.new()
 e.keycode=KEY_F2;e.pressed=true
 return e
