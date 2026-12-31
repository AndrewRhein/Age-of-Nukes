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
func run():
 var g=make_game()
 for res in [Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]:
  root.content_scale_size=res
  root.size=res
  g.size=Vector2(res)
  g.page="lobby"
  g.deck.layout()
  g.open_guide(0)
  await settle()
  var guide=g.guide
  check(is_instance_valid(guide) and not guide.match_tree and guide.visible_keys.size()>50,"Lobby native tree did not open")
  var original_seat=g.session.players[0].civ
  guide.picker.select(1)
  guide.picker.item_selected.emit(1)
  await settle()
  check(guide.selected_nation==1 and g.session.players[0].civ==original_seat and g.sent.is_empty(),"Nation catalogue changed room or player")
  guide.reset_filters()
  await settle()
  var col=guide.groups.filter(func(c):return c.site=="hq")[0]
  var pt=col.node.global_position+col.cells.worker.get_center()
  check(guide.scroll.get_global_rect().has_point(pt),"Worker card is not initially reachable")
  hover(pt)
  await settle()
  check(guide.selected_key=="worker" and guide.stage.active and guide.stage.turn.get_child_count()==2,"Native hover did not load the model")
  var old_angle=guide.stage.angle
  guide.stage._process(.1)
  check(guide.stage.angle!=old_angle,"Turntable failed to rotate")
  click(pt)
  await settle()
  check(guide.pinned and guide.detail_fields.desc.text==str(g.db.types.worker.desc),"Pinned entry lost complete description")
  check(guide.detail_fields.stats.text.contains("Sight") and guide.detail_fields.stats.text.contains("Speed"),"Last game statistic was omitted")
  bounds(guide,Rect2(Vector2.ZERO,Vector2(res)))
  capture(guide,res)
  var horizontal=guide.scroll.scroll_horizontal
  var vbar=guide.detail_scroll.get_v_scroll_bar()
  if res.x==1024:
   check(vbar.max_value>vbar.page,"Compact details should overflow into a scrollable area")
   for i in 12:wheel(guide.detail_scroll.get_global_rect().get_center())
   await settle()
   check(vbar.value>0 and guide.scroll.scroll_horizontal==horizontal and guide.selected_key=="worker" and guide.pinned,"Inspector scroll altered the tree or pin")
   check(vbar.value>=vbar.max_value-vbar.page-1.,"Could not reach the complete description at bottom")
   capture(guide,res)
  # A squad's paid quote and population are per order, while its actor
  # statistics and average price are per member (not separately purchasable).
  await first_result(guide,"rifleman")
  var rifle=guide.spec("rifle")
  var count=int(rifle.squad)
  var quote=rifle.get("prices",[])[guide.selected_nation] if guide.selected_nation<rifle.get("prices",[]).size() else rifle.cost
  check(guide.selected_key=="rifle" and count>1,"Squad guide did not select rifle")
  var cost_text=guide.detail_fields.cost.text
  check(cost_text.contains("Squad order · "+str(count)+" members") and cost_text.contains("Average per member (reference)"),"Squad order and per-member prices not distinguished")
  for i in mini(g.db.res.size(),quote.size()):
   if quote[i]>0:
    check(cost_text.contains("%d %s"%[quote[i],g.db.res[i]]) and cost_text.contains("%.2f %s"%[float(quote[i])/count,g.db.res[i]]),"Squad order price or per-member average incorrect")
  var squad_stats=guide.detail_fields.stats.text
  check(squad_stats.contains("Population (order)  ·  "+str(int(rifle.pop))) and squad_stats.contains("Time (order)") and squad_stats.contains("Health (per member)"),"Squad statistics denominators unclear")
  bounds(guide,Rect2(Vector2.ZERO,Vector2(res)))
  key(KEY_F,true)
  check(guide.search.has_focus(),"Ctrl+F did not focus native tree search")
  await first_result(guide,"precision farming")
  check(guide.selected_key=="agricultureIII" and guide.pinned and not guide.search.has_focus(),"Enter must pin first matching entry, never send an order")
  check(guide.detail_fields.requires.text.contains(guide.title("agricultureII")) and guide.detail_fields.desc.text.contains(str(g.db.types.agricultureIII.desc)),"Prerequisite or exact study description missing")
  bounds(guide,Rect2(Vector2.ZERO,Vector2(res)))
  guide.reset_filters()
  await settle()
  guide.next.pressed.emit()
  await settle()
  check(guide.scroll.scroll_horizontal>0,"Horizontal page navigation stopped")
  key(KEY_ESCAPE)
  await settle()
  check(not is_instance_valid(g.guide) and g.sent.is_empty(),"Lobby tree did not close cleanly")
  g.page="game"
  g.deck.layout()
  g.session.watch=false
  g.session.seat=0
  g.deck.layout()
  g.state.researchPrices={"agricultureIII":[1,2,3,0,0]}
  g._unhandled_input(pressed_f2())
  await settle()
  guide=g.guide
  check(is_instance_valid(guide) and guide.match_tree and g.deck.tree_open,"Actual F2 match entry did not open shared atlas")
  await first_result(guide,"precision farming")
  check(guide.detail_fields.context.text.contains("Queued") and guide.detail_fields.cost.text.contains("1 "+g.db.res[0]) and guide.active_id==10 and guide.locate.visible,"Live quote, queue or locate did not reflect current own site")
  bounds(guide,Rect2(Vector2.ZERO,Vector2(res)))
  # A correction can remove a site without advancing the simulation tick.
  g.units.erase(10)
  guide._process(.3)
  await settle()
  check(guide.selected_key=="agricultureIII" and guide.detail_fields.context.text.contains("Needs building") and guide.active_id==0 and not guide.locate.visible,"Same-tick correction left stale status or foreign locate")
  guide.locate_site()
  check(g.selected==[2] and g.sent.is_empty() and is_instance_valid(g.guide),"Stale locate selected a foreign/deleted site")
  g.units[10]=row(10,"farm")
  guide._process(.3)
  check(guide.active_id==10 and guide.locate.visible,"Restored site did not refresh at same tick")
  g.session.seat=1
  g.deck.layout()
  guide._process(0.)
  check(guide.tags.is_empty() and guide.active_id==0 and guide.detail_fields.context.text.contains("Catalogue reference"),"Followed seat change leaked old live status")
  guide.show_nation(1)
  await first_result(guide,"precision farming")
  g.session.watch=true
  guide._process(0.)
  check(guide.active_id==11 and not guide.locate.visible,"Watch should inspect but never locate")
  key(KEY_ESCAPE)
  await settle()
  check(not g.deck.tree_open and not is_instance_valid(g.guide) and g.sent.is_empty(),"Match close leaked orders or opened chat")
  g.session.watch=false
  g.session.seat=0
  g.deck.layout()
  g.units[10]=row(10,"farm",0,[["agricultureIII",130]])
  g.state.erase("researchPrices")
 print("Pass: lobby and F2 shared technology atlas, native hover/pin/rotate, compact full scrollable details, nation/filter/scroll navigation, same-tick correction and read-only Watch across 1024/1600/1920") if not failures else printerr(failures," guide inspector failures")
 g.queue_free()
 await process_frame
 quit(1 if failures else 0)
func pressed_f2():
 var e=InputEventKey.new()
 e.keycode=KEY_F2
 e.pressed=true
 return e
