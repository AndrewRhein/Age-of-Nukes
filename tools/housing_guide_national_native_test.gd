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
func inspect_house(guide,obs,name,view_name,res):
 guide.release_pin()
 search_for(guide,guide.title(obs.k))
 await settle()
 guide.scroll.scroll_horizontal=0;guide.scroll.scroll_vertical=0
 await settle()
 var cols=guide.groups.filter(func(c):return c.cells.has(obs.k))
 check(not cols.is_empty(),"Housing card search missed "+name+" "+obs.k)
 if cols.is_empty():return
 var col=cols[0]
 var pt=col.node.global_position+col.cells[obs.k].get_center()
 check(guide.scroll.get_global_rect().has_point(pt),"Housing hover target out of actual viewport: "+name)
 hover(pt);await settle()
 check(guide.selected_key==obs.k,"Actual housing hover did not select "+obs.k)
 var d=guide.spec(obs.k)
 check(int(d.capacity)==int(obs.capacity),"Native national catalogue lost actual capacity")
 check(absf(float(d.time)-float(obs.time))<.0001,"Native national catalogue work time differs from actual paid site")
 var costs=[]
 for i in obs.quote.size():
  if obs.quote[i]>0:costs.append("%d %s"%[obs.quote[i],guide.db.res[i]])
 check(guide.detail_fields.cost.text=="  ·  ".join(costs),"Native national housing quote differs from actual paid cost")
 var stats=guide.detail_fields.stats.text
 var desc=guide.detail_fields.desc.text
 check(("Time  ·  "+str(d.time)+" game s") in stats,"Native actual national build time omitted")
 check(("Housing capacity  ·  %d"%int(obs.capacity)) in stats,"Actual nation housing capacity absent")
 var base_cap=8 if obs.k=="home" else 24
 var base_cash=30 if obs.k=="home" else 90
 check(("Base Money/min before bonuses · %d"%base_cash) in desc and "national modifiers and commercial support" in desc,"Actual base income not clearly qualified")
 check(("Adds %d population"%base_cap) not in desc,"Static base capacity remained in description")
 if name=="China":check(int(obs.capacity)!=base_cap,"Expected national capacity contrast absent")
 if name in ["United States","Israel","Romans","Italy"]:check(int(obs.rateAfter-obs.rateBefore)!=base_cash,"Expected effective tax difference absent")
 if view_name=="F2":check(guide.live() and "Built" in guide.detail_fields.context.text,"Actual completed housing status lost in F2")
 else:check(not guide.live() and "Catalogue reference" in guide.detail_fields.context.text,"Lobby should remain catalogue read-only")
 bounds(guide,Rect2(Vector2.ZERO,Vector2(res)))
 print("Actual native ",res," ",view_name," ",name," ",obs.k,": desc '",desc,"'; quote ",guide.detail_fields.cost.text,"; stats ",stats.replace("\n"," / "),"; actual paid capacity +",obs.capAfter-obs.capBefore," base income +",obs.baseDelta," effective income +",obs.rateAfter-obs.rateBefore," actual timed total ",obs.moneyReceipt)
func run():
 var f=JSON.parse_string(FileAccess.get_file_as_string(OS.get_environment("AON_CIV_HOUSING_FIXTURE")))
 if not f is Dictionary:
  printerr("Actual paid housing fixture unavailable");quit(1);return
 var g=make_game()
 var Civs=preload("res://civs.gd")
 if int(f.customCount)>0:Civs.join(g.db)
 check(g.db.nations.size()==int(f.builtIn)+int(f.customCount),"Native guide installed pack catalogue count mismatch")
 # Built-in fixture texture sheet only. Actual installed pack data comes
 # from verified launcher JSON; no pack art/model tests are claimed.
 if int(f.customCount)>0:g.vis.textures.flags=Civs.flags(g.db,g.vis.textures.flags)
 for res in [Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]:
  root.content_scale_size=res;root.size=res;g.size=Vector2(res)
  g.page="lobby";g.session.players[0].civ=3;g.deck.layout();g.open_guide(3);await settle()
  var guide=g.guide
  check(is_instance_valid(guide) and not guide.match_tree,"Actual lobby native guide unavailable")
  for profile in f.result:
   guide.picker.select(int(profile.civ));guide.picker.item_selected.emit(int(profile.civ));await settle()
   check(guide.selected_nation==int(profile.civ) and g.session.players[0].civ==3,"Read-only national catalogue changed seat")
   for obs in profile.observations:await inspect_house(guide,obs,profile.name,"lobby",res)
  key(KEY_ESCAPE);await settle()
  check(not is_instance_valid(g.guide) and g.sent.is_empty(),"Lobby guide emitted order")
  for profile in f.result:
   g.page="game";g.session.players[0].civ=int(profile.civ);g.session.watch=false;g.session.seat=0
   g.state=profile.state;g.units={}
   for u in profile.rows:g.units[int(u[0])]=u
   g.selected=[int(profile.hq)];g.deck.layout()
   g._unhandled_input(pressed_f2());await settle()
   guide=g.guide
   check(is_instance_valid(guide) and guide.match_tree and guide.selected_nation==int(profile.civ),"Actual F2 followed nation mismatch")
   for obs in profile.observations:await inspect_house(guide,obs,profile.name,"F2",res)
   key(KEY_ESCAPE);await settle()
   check(not g.deck.tree_open and not is_instance_valid(g.guide) and g.sent.is_empty(),"F2 housing guide emitted order")
 print("Pass: actual paid housing quote/time/capacity and qualified base income match native lobby/F2 at 1024/1600/1920; built-in and installed custom data when present") if not failures else printerr(failures," housing guide failures")
 g.queue_free();await process_frame
 quit(1 if failures else 0)
func pressed_f2():
 var e=InputEventKey.new()
 e.keycode=KEY_F2;e.pressed=true
 return e
