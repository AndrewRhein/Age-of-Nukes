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
func inspect_precision(guide,res,label,expect_live,expect_locked):
 guide.release_pin();search_for(guide,"Precision farming");await settle()
 guide.scroll.scroll_horizontal=0;guide.scroll.scroll_vertical=0;await settle()
 var cols=guide.groups.filter(func(c):return c.cells.has("agricultureIII"))
 check(not cols.is_empty(),"Precision farming catalogue card absent")
 if cols.is_empty():return
 var col=cols[0];var pt=col.node.global_position+col.cells.agricultureIII.get_center()
 check(guide.scroll.get_global_rect().has_point(pt),"Actual precision farming hover outside viewport")
 hover(pt);await settle()
 check(guide.selected_key=="agricultureIII","Actual hover didn't select precision farming")
 var context=guide.detail_fields.context.text
 var req=guide.detail_fields.requires.text
 check("Epoch · Modern Day" in req and "Crop rotation" in req,"Actual epoch or preceding-study reference lost: "+req)
 check(guide.detail_fields.cost.text=="150 Food  ·  110 Timber  ·  60 Steel  ·  90 Money","Actual visible successor quote differs")
 if not expect_live:check("Catalogue reference" in context and not guide.live(),"Lobby not static read-only")
 elif expect_locked:check("Locked" in context and "Research Crop rotation" in context and guide.live(),"Actual prerequisite state incorrect: "+context)
 else:check("Unlocked" in context and "Need supplies · 150 Food, 110 Timber, 60 Steel, 90 Money" in context and "Available" not in context and guide.live(),"Unlocked/current shortage not explicit: "+context)
 bounds(guide,Rect2(Vector2.ZERO,Vector2(res)))
 print("Actual native ",res," ",label,": ",context.replace("\n"," / ")," ; ",req.replace("\n"," / ")," ; quote ",guide.detail_fields.cost.text)
func hover_card(guide,k):
 guide.release_pin();search_for(guide,guide.title(k));await settle()
 guide.scroll.scroll_horizontal=0;guide.scroll.scroll_vertical=0;await settle()
 var cols=guide.groups.filter(func(c):return c.cells.has(k))
 check(not cols.is_empty(),"Actual card missing "+k)
 if cols.is_empty():return
 var col=cols[0];var pt=col.node.global_position+col.cells[k].get_center()
 check(guide.scroll.get_global_rect().has_point(pt),"Actual card out of viewport "+k)
 hover(pt);await settle()
 check(guide.selected_key==k,"Actual hover missed "+k)
func inspect_rotation(guide,res,phase):
 await hover_card(guide,"agricultureII")
 var context=guide.detail_fields.context.text
 check(guide.detail_fields.cost.text=="95 Food  ·  80 Timber  ·  40 Money","Actual paid prior research quote changed")
 if phase=="before":check("Unlocked" in context and "Current quote affordable" in context,"Actual available affordable prior research mislabeled")
 elif phase=="queued":check("Queued" in context and "Unlocked" not in context and "Current quote affordable" not in context and "Need supplies" not in context,"Already-paid queued tech shows new funding")
 else:check("Researched" in context and "Unlocked" not in context and "Current quote affordable" not in context and "Need supplies" not in context,"Completed tech shows new funding")
 bounds(guide,Rect2(Vector2.ZERO,Vector2(res)))
 print("Actual native ",res," Crop rotation ",phase,": ",context.replace("\n"," / "))
func display_controls(g,guide,f,res):
 await hover_card(guide,"agricultureIII")
 # Test current quote and stock corrections without advancing the real
 # observed tick; the following changes are presentation fixtures only.
 var actual=g.state.duplicate(true)
 g.state.stock=f.nextCost.duplicate(true);guide.sync_live();await settle()
 check("Unlocked" in guide.detail_fields.context.text and "Current quote affordable" in guide.detail_fields.context.text and "Need supplies" not in guide.detail_fields.context.text,"Same-tick sufficient stock not reflected")
 g.state.researchPrices={"agricultureIII":[1,2,3,0,4]};g.state.stock=[1,1,3,0,4];guide.sync_live();await settle()
 check("Need supplies · 1 Timber" in guide.detail_fields.context.text and guide.detail_fields.cost.text=="1 Food  ·  2 Timber  ·  3 Steel  ·  4 Money","Same-tick actual quote path did not update exact shortage")
 g.state.god=true;guide.sync_live();await settle()
 check("God active · No new payment required" in guide.detail_fields.context.text and "Need supplies" not in guide.detail_fields.context.text,"Verified God report not reflected")
 g.state.god=1;guide.sync_live();await settle()
 check("Need supplies · 1 Timber" in guide.detail_fields.context.text and "God active" not in guide.detail_fields.context.text,"Malformed God flag incorrectly bypassed payment")
 g.state=actual;guide.sync_live();await settle()
 check("Need supplies · 150 Food, 110 Timber, 60 Steel, 90 Money" in guide.detail_fields.context.text,"Actual authoritative stock restoration not reflected")
 bounds(guide,Rect2(Vector2.ZERO,Vector2(res)))
 await hover_card(guide,"farm")
 check("Built" in guide.detail_fields.context.text and "Unlocked" not in guide.detail_fields.context.text and "Need supplies" not in guide.detail_fields.context.text,"Non-tech building context changed")
 var own=int(g.session.players[g.session.seat].civ)
 guide.picker.select(0);guide.picker.item_selected.emit(0);await settle()
 await hover_card(guide,"agricultureIII")
 check("Catalogue reference" in guide.detail_fields.context.text and "Live status is shown only for the followed nation." in guide.detail_fields.context.text and "Unlocked" not in guide.detail_fields.context.text and "Need supplies" not in guide.detail_fields.context.text,"Other nation catalogue leaked current funding")
 guide.picker.select(own);guide.picker.item_selected.emit(own);await settle()
 await hover_card(guide,"agricultureIII")
 check("Need supplies · 150 Food, 110 Timber, 60 Steel, 90 Money" in guide.detail_fields.context.text,"Restoring followed nation didn't restore actual funding")
 check(g.sent.is_empty(),"Same-tick guide controls emitted packet")
 print("Actual native ",res," same-tick stock/quote, verified/malformed God flag, own/foreign and building controls retained")
func setup_actual(g,f,s):
 g.session=f.init.duplicate(true);g.state=s.duplicate(true);g.units={}
 var rows=s.units.duplicate(true)
 if s.has("unitWidth"):check(g.expand_units(rows,int(s.unitWidth)),"Actual bridge unit reconstruction failed")
 for u in rows:g.units[int(u[0])]=u
 g.selected=[int(f.farm)];g.deck.layout()
func open_match(g):
 g.page="game";g.deck.layout();g._unhandled_input(pressed_f2());await settle()
 return g.guide
func inspect_detailed(g,guide,res):
 var point=guide.research.get_global_rect().get_center()
 click(point);await settle()
 var b=g.deck.research_browser
 check(is_instance_valid(b),"Actual Research guide entry not opened")
 if not is_instance_valid(b):return
 var i=b.row_keys.find("agricultureIII")
 check(i>=0,"Detailed Research guide successor row absent")
 if i<0:return
 b.rows.select(i);b.rows.ensure_current_is_visible();b.rows.deselect(i);await settle()
 click(b.rows.global_position+b.rows.get_item_rect(i).get_center());await settle()
 check(b.selected=="agricultureIII","Actual detailed Research guide native row click failed")
 check(b.entries.agricultureIII.status=="Need supplies" and b.entries.agricultureIII.reason.begins_with("Need "),"Detailed native status not current insufficient supplies")
 check("Need supplies" in b.fields.status.text and "Short:" in b.fields.affordability.text,"Visible detailed status/shortage not current")
 print("Actual native ",res," detailed Research guide: ",b.fields.status.text," / ",b.fields.affordability.text," / ",b.fields.price.text.replace("\n"," "))
 check(Rect2(Vector2.ZERO,Vector2(res)).encloses(b.panel.get_global_rect()),"Detailed Research panel outside viewport")
 check(g.sent.is_empty(),"Research guide sent command")
 key(KEY_ESCAPE);await settle()
 check(not g.deck.tree_open and not is_instance_valid(g.deck.research_browser),"Detailed Research guide did not close")
func run():
 var f=JSON.parse_string(FileAccess.get_file_as_string(OS.get_environment("AON_RESEARCH_AVAILABILITY_FIXTURE")))
 if not f is Dictionary:
  printerr("Actual paid research fixture unavailable");quit(1);return
 var g=make_game()
 var reopen=OS.get_environment("AON_RESEARCH_AVAILABILITY_REOPEN")=="1"
 var sizes=[Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]
 var requested=OS.get_environment("AON_RESEARCH_AVAILABILITY_VIEWPORT")
 if requested!="":sizes=sizes.filter(func(s):return s.x==int(requested))
 check(not sizes.is_empty(),"Invalid requested native viewport")
 for res in sizes:
  root.content_scale_size=res;root.size=res;g.size=Vector2(res)
  g.page="lobby";setup_actual(g,f,f.before);g.open_guide(int(g.session.players[0].civ));await settle()
  var guide=g.guide
  check(is_instance_valid(guide) and not guide.match_tree,"Actual lobby guide missing")
  await inspect_precision(guide,res,"lobby static planning",false,false)
  key(KEY_ESCAPE);await settle()
  check(not is_instance_valid(g.guide) and g.sent.is_empty(),"Lobby close sent packet")
  # Keep the real F2 panel open while successive actual World snapshots
  # arrive, as in a live match. All phase/card checks remain identical.
  setup_actual(g,f,f.before)
  guide=await open_match(g)
  check(is_instance_valid(guide) and guide.match_tree,"Actual F2 match guide missing")
  if not is_instance_valid(guide):continue
  for name in ["before","queued","after"]:
   if name!="before":
    if reopen:
     key(KEY_ESCAPE);await settle()
     check(not g.deck.tree_open and not is_instance_valid(g.guide),"Repeated F2 close failed")
     setup_actual(g,f,f[name]);guide=await open_match(g)
     check(is_instance_valid(guide) and guide.match_tree,"Repeated F2 reopen failed")
     if not is_instance_valid(guide):continue
    else:
     setup_actual(g,f,f[name]);guide.sync_live();await settle()
   await inspect_precision(guide,res,"F2 actual "+name,true,name!="after")
   await inspect_rotation(guide,res,name)
   if name=="after":
    await display_controls(g,guide,f,res)
    await inspect_detailed(g,guide,res)
   check(g.sent.is_empty(),"Actual guide generated unexpected packet")
 print("Pass: actual paid prerequisite completes and F2 Unlocked/current affordability matches detailed Research at native viewport(s) "+str(sizes)+(" repeated modal reopening" if reopen else " continuously open")+", static lobby, dynamic quote/stock controls and no orders") if not failures else printerr(failures," guide availability failures")
 g.queue_free();await process_frame
 quit(1 if failures else 0)
func pressed_f2():
 var e=InputEventKey.new()
 e.keycode=KEY_F2;e.pressed=true
 return e
