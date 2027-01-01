extends SceneTree
# Live shared Guide entry, not the fallback canvas. Existing row identities
# and exact costs survive; only the offered catalogue and labels are tested.
const Inspector=preload("res://tools/guide_inspector_test.gd")
const Deck=preload("res://command.gd")
var failures=0
func check(ok,why):
 if not ok:printerr("SHARED GUIDE: "+why);failures+=1
func settle():
 for i in 3:await process_frame
func unit(id,k,seat=0):
 var u=[id,k,seat,30.,32.,0.,0.,100,100,0,0.,0,false,false,0,"idle",-1,[],[]]
 u.resize(38);u[36]=0;u[37]=false
 return u
func query(a,text):
 a.search.text=text;a.search.text_changed.emit(text)
 await settle()
func group_for(a,key):
 for col in a.groups:
  if col.site==key and key in col.keys:return col
 return null
func pin(a,key,col):
 var e=InputEventMouseButton.new()
 e.position=col.cells[key].get_center();e.button_index=MOUSE_BUTTON_LEFT;e.pressed=true
 a.point(e,col)
func _init():run.call_deferred()
func run():
 var g=Inspector.Game.new()
 for child in [g.world,g.camera,g.hud,g.lens,g.ui,g.dash,g.chart]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.vis=Inspector.Art.new()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.session={"stress":false,"watch":false,"seat":0,"online":false,"players":[{"civ":0},{"civ":1}]}
 g.state={"stock":[1000,1000,1000,1000,1000],"used":1,"pending":0,"cap":10,"tick":7,"flow":0,"breaks":[],"finances":{"gain":{},"rate":0,"housing":0},"pause":true,"speed":1,"tech":{},"locks":{},"era":2,"dead":false,"win":-1}
 g.units={2:unit(2,"hq"),3:unit(3,"townCenter"),4:unit(4,"fieldRepair"),5:unit(5,"townCenter",1)}
 g.selected=[2];g.deck=Deck.new(g)
 var old=[g.db.types.hq.duplicate(true),g.db.types.townCenter.duplicate(true),g.db.types.fieldRepair.duplicate(true)]
 for res in [Vector2i(1024,600),Vector2i(1366,768),Vector2i(1920,1080)]:
  root.content_scale_size=res;root.size=res;g.size=Vector2(res);g.deck.layout()
  for scope in ["lobby","game"]:
   g.page=scope
   if scope=="game":g.deck.show_tree()
   else:g.open_guide(0)
   await settle()
   var a=g.guide
   check(is_instance_valid(a) and a.match_tree==(scope=="game"),"Shared "+scope+" atlas did not open")
   if not is_instance_valid(a):continue
   check(not a.visible_keys.has("fieldRepair") and not a.offered(g.db.types.fieldRepair,0) and a.groups.all(func(col):return not col.keys.has("fieldRepair")),"Retired station visible in actual shared atlas/catalogue")
   check(a.visible_keys.has("hq") and a.visible_keys.has("townCenter"),"Capital or expansion missing")
   check(a.title("hq")=="Town Center (Capital)" and a.title("townCenter")=="Town Center","Shared guide disagrees with command/selection names")
   a.filter_picker.select(4);a.filter_picker.item_selected.emit(4);await settle()
   for term in ["field repair station","fieldRepair"]:
    await query(a,term)
    check(a.visible_keys.is_empty() and a.empty.visible,"Retired station searchable in Buildings")
   for term in ["town center","town centre","civic center"]:
    await query(a,term)
    check(a.visible_keys.size()==2 and a.visible_keys.has("hq") and a.visible_keys.has("townCenter"),"Shared civic center aliases failed: "+term)
   # The Guide searches descriptions as well as names: the expansion's
   # truthful existing description says it counts as headquarters for victory.
   # Keep both reference hits while exact "capital" identifies only HQ.
   await query(a,"headquarters")
   check(a.visible_keys.size()==2 and a.visible_keys.has("hq") and a.visible_keys.has("townCenter"),"Headquarters reference search lost a truthful match")
   await query(a,"capital")
   check(a.visible_keys==["hq"],"Exact capital search exposed wrong building")
   var card=group_for(a,"hq")
   check(card!=null,"Capital card lost from actual shared Guide")
   if card!=null:
    pin(a,"hq",card);await settle()
    check(a.selected_key=="hq" and a.detail_fields.cost.text.contains(str(int(old[0].prices[0][1]))+" "+g.db.res[1]),"Original capital cost not visible in pinned details")
    if scope=="game":check(a.active_id==2 and a.tags.hq[0]=="Built","Existing capital didn't retain truthful live identity")
    else:check("Catalogue reference" in a.detail_fields.context.text,"Lobby showed false live status")
   await query(a,"town center")
   card=group_for(a,"townCenter")
   check(card!=null,"Expansion card lost from actual shared Guide")
   if card!=null:
    pin(a,"townCenter",card);await settle()
    check(a.selected_key=="townCenter" and a.detail_fields.cost.text.contains(str(int(old[1].prices[0][1]))+" "+g.db.res[1]),"Original expansion price not visible")
    if scope=="game":check(a.active_id==3 and a.tags.townCenter[0]=="Built","Existing expansion didn't retain truthful live identity")
   check(Rect2(Vector2.ZERO,Vector2(res)).encloses(a.scroll.get_global_rect()) and Rect2(Vector2.ZERO,Vector2(res)).encloses(a.sidebar.get_global_rect()),"Shared guide outside supported viewport")
   check(a.sidebar.get_global_rect().encloses(a.detail_scroll.get_global_rect()),"Shared Guide detail panel overflow")
   check(g.units[4][1]=="fieldRepair" and g.sent.is_empty(),"Read-only guide changed old site identity or sent an order")
   check([g.db.types.hq,g.db.types.townCenter,g.db.types.fieldRepair]==old,"Catalogue types altered during presentation")
   a.dismiss();await settle()
   check(not is_instance_valid(g.guide) and not g.deck.tree_open,"Shared guide did not close cleanly")
 if not failures:print("Pass: lobby and actual F2 shared Guide at three sizes, retired building absent, civic center aliases and pinned original quotes, live old identities, no packets")
 g.queue_free();await process_frame;quit(1 if failures else 0)
