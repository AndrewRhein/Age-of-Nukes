extends SceneTree
# Real native LineEdit input, command-panel and modal CanvasItem draw, and
# normal client placement events. A captured send is the actual bridge request.
class Art:
 # This test exercises input/placement and the catalogue, not the mesh
 # turntable (tech_preview_test covers the fully baked national models).
 # Supply actual checked-in sprite sheets for the guide fallback art.
 var textures={}
 var mapn=448
 func _init():
  for k in ["armor","defense","fighters","flags","fleet","icons","people","planes","poses-aviation","poses-layers","ships","tanks","town","warships"]:
   textures[k]=load("res://art/"+k+".webp")
 func model_for(_k,_civ,_seat=-1):return null

class Game extends "res://main.gd":
 var sent=[]
 func _ready():pass
 func _process(_dt):pass
 func send(data):sent.append(data.duplicate(true))
 func refresh():pass
 func move_camera():pass

var failures=0
func check(ok,why):
 if not ok:
  printerr(why)
  failures+=1

func row(id,k,seat,hp=100):
 var u=[id,k,seat,100.,100.,0.,0.,hp,100,0,0.,0,false,false,0,"idle",-1,[],[]]
 u.resize(37)
 u[36]=0
 return u

func key(code,ctrl=false,unicode=0):
 var e=InputEventKey.new()
 e.keycode=code
 e.ctrl_pressed=ctrl
 e.unicode=unicode
 e.pressed=true
 root.push_input(e,true)
 e.pressed=false
 root.push_input(e,true)

func type_text(s):
 for c in s:key(c.to_upper().unicode_at(0),false,c.unicode_at(0))

func click(pt,button=MOUSE_BUTTON_LEFT,alt=false,release=true):
 var motion=InputEventMouseMotion.new()
 motion.position=pt
 motion.global_position=pt
 root.push_input(motion,true)
 var e=InputEventMouseButton.new()
 e.position=pt
 e.global_position=pt
 e.button_index=button
 e.alt_pressed=alt
 e.pressed=true
 root.push_input(e,true)
 if release:
  e.pressed=false
  root.push_input(e,true)

func release(pt):
 var e=InputEventMouseButton.new()
 e.position=pt
 e.global_position=pt
 e.button_index=MOUSE_BUTTON_LEFT
 root.push_input(e,true)

func draw(g):
 g.hud.queue_redraw()
 await process_frame
 await process_frame

func region(g,action):
 var rows=g.desk.regions.filter(func(item):return item[1]==action)
 check(not rows.is_empty(),"No finder hit region for "+str(action))
 return rows[0][0].get_center() if rows else Vector2.ZERO

func set_query(g,s):
 g.desk.finder_entry.text=s
 g.desk.finder_entry.text_changed.emit(s)

func kinds(g):return g.desk.finder_matches().map(func(item):return item.kind)

func _init():run.call_deferred()
func run():
 root.size=Vector2i(1024,600)
 var g=Game.new()
 root.add_child(g)
 for node in [g.world,g.camera,g.chart,g.dash]:g.add_child(node)
 if is_instance_valid(g.civ_files):g.add_child(g.civ_files)
 for c in [g.hud,g.lens,g.ui]:
  g.add_child(c)
  c.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
  c.mouse_filter=Control.MOUSE_FILTER_IGNORE
 g.size=Vector2(1024,600)
 g.sound=false
 g.page="game"
 g.focus=Vector2(100,100)
 g.vis=Art.new()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.state={"win":-1,"dead":false,"tick":30,"era":2,"stock":[10000,10000,10000,10000,10000],"locks":{},"tech":{},"used":500,"cap":1000,"pending":0}
 var players=[]
 for seat in 12:players.append({"civ":seat%g.db.nations.size(),"name":"Commander "+str(seat)})
 g.session={"seat":0,"players":players,"online":true,"watch":false}
 g.deck=preload("res://command.gd").new(g)
 g.deck.layout()
 g.units[1]=row(1,"hq",0)
 g.units[2]=row(2,"worker",0)
 g.units[3]=row(3,"worker",1)
 g.units[4]=row(4,"worker",0,0)
 g.units[5]=row(5,"engineer",0)
 g.units[6]=row(6,"fieldRepair",0) # existing authored/save-compatible row
 for id in range(10,2010):g.units[id]=row(id,"worker",(id-10)%12)
 g.selected=[2]
 g.hud.draw.connect(func():
  if g.desk.page=="build":g.desk.draw()
  elif g.desk.finder_available() or g.selected==[6] or g.selected==[5] and g.deck.engineering:
   g.deck.buttons.clear();g.deck.shortcuts.clear();g.deck.hover=[]
   g.deck.selection_rows()
   g.deck.actions())
 g.deck.page=3
 await draw(g)
 check(g.deck.buttons.any(func(item):return item[1]==["do","road"]) and not g.deck.buttons.any(func(item):return item[1]==["do","fieldRepair"]),"Retired station appeared in the actual infrastructure command deck")
 check(not g.deck.construction_slots(3,false).has("fieldRepair") and not g.deck.offered("fieldRepair") and g.deck.blocked("fieldRepair").contains("no longer"),"Retired construction remained offered")
 g.deck.activate("fieldRepair",false)
 check(g.place=="" and g.sent.is_empty(),"Stale retired construction activation entered placement or issued an order")
 var find=g.deck.buttons.filter(func(item):return item[1]==["buildFinder"])
 check(find.size()==1,"No Find button in the real worker command strip")
 # True worker and engineer menus at all supported layouts. The retired
 # site is still a valid existing row, not a new normal construction choice.
 for size_ in [Vector2(1024,600),Vector2(1366,768),Vector2(1920,1080)]:
  root.size=Vector2i(size_);g.size=size_
  for id in [2,5]:
   g.selected=[id];g.deck.engineering=id==5;g.deck.page=3
   await draw(g)
   var choices=g.deck.buttons.filter(func(b):return b[1][0]=="do").map(func(b):return b[1][1])
   check(choices.has("road") and choices.has("runway") and not choices.has("fieldRepair") and not g.deck.shortcuts.values().has("fieldRepair"),"Retired structure or lost ordinary infrastructure in real command grid: "+str([size_,id]))
  g.selected=[6];g.deck.engineering=false;await draw(g)
  check(g.deck.unit==g.units[6] and g.unit_name(g.units[6])==g.deck.name_for("fieldRepair") and g.deck.buttons.any(func(b):return b[1]==["do","demolition"]),"Existing Field Repair Station selection/identity/removal unavailable")
  check(g.selected==[6] and g.sent.is_empty(),"Viewing a retired existing site changed orders or selection")
 root.size=Vector2i(1024,600);g.size=Vector2(1024,600)
 g.selected=[2];g.deck.page=0;g.deck.engineering=false
 await draw(g)
 find=g.deck.buttons.filter(func(item):return item[1]==["buildFinder"])
 for category in 4:check(not g.deck.construction_slots(category,true).has("fieldRepair"),"Retired type in construction catalogue")
 check(not g.deck.tree_grid(g.deck.TREE_COLUMNS.size()-1).cells.any(func(c):return c.k=="fieldRepair"),"Retired type in normal Buildings tree")
 check(g.deck.tree_state("fieldRepair",{} )[0]=="Unavailable" and g.deck.tree_state("fieldRepair",{"fieldRepair":1})[0]=="Built","Retired tree status is false for old site")
 check(g.db.types.fieldRepair.b and g.db.catalog.has("fieldRepair"),"Legacy source model/type was removed")
 # Explicit stale routes: activate, public placement setter and a retained
 # active ghost must never send a construction packet for the retired ID.
 g.deck.activate("fieldRepair",false)
 check(g.place=="" and g.sent.is_empty(),"Stale command card entered retired placement")
 g.set_place("fieldRepair")
 check(g.place=="" and g.sent.is_empty(),"Direct placement setter entered retired mode")
 g.place="fieldRepair"
 g.place_build(Vector2(100,100),true)
 check(g.place=="" and g.sent.is_empty(),"Stale retained ghost sent a retired construction order")
 if find:click(find[0][0].get_center())
 await draw(g)
 check(g.desk.page=="build" and g.desk.finder_entry.has_focus(),"Find did not focus native search")
 var all=kinds(g)
 check(not all.has("fieldRepair") and all.has("repair"),"Finder did not hide only the retired field station")
 set_query(g,"field repair station")
 await draw(g)
 check(kinds(g).is_empty(),"Retired station remained searchable")
 g.desk.pick_finder("fieldRepair")
 check(g.desk.page=="build" and g.place=="" and g.sent.is_empty(),"Stale finder activation selected retired station")
 set_query(g,"")
 await draw(g)
 check(all.has("mine") and all.has("road") and all.has("townCenter") and not all.has("hq") and not all.has("fieldRepair"),"Wrong catalog, retired Field Repair Station, or live HQ shown as rebuild")
 set_query(g,"fieldRepair")
 await draw(g)
 check(kinds(g).is_empty(),"Retired building ID located through finder")
 g.desk.pick_finder("fieldRepair")
 check(g.desk.page=="build" and g.place=="" and g.sent.is_empty(),"Stale raw-ID finder selected retired construction")
 set_query(g,"")
 await draw(g)
 var rect=g.desk.finder_rect()
 check(Rect2(Vector2(0,32),Vector2(g.size.x,g.size.y-g.panel_y-32)).encloses(rect),"Finder overlaps compact HUD")
 check(rect.encloses(Rect2(g.desk.finder_entry.position,g.desk.finder_entry.size)),"Search box is outside the finder")
 for item in g.desk.regions:check(rect.encloses(item[0]),"A finder hit region overlaps outside its panel")
 var stock=g.state.stock.duplicate()
 click(region(g,["build_scroll",g.desk.finder_page_size()]))
 await draw(g)
 check(g.desk.finder_scroll>0,"More did not scroll the catalog")
 type_text("mining camp")
 await draw(g)
 check(g.desk.finder_entry.text=="mining camp" and kinds(g)==["mine"] and g.desk.finder_scroll==0,"Real text input didn't filter by name")
 var match_row=g.desk.finder_matches()[0]
 check(match_row.price.contains(str(int(g.db.types.mine.prices[0][1]))+" "+g.db.res[1]),"The actual national price isn't displayed")
 check(g.sent.is_empty() and g.selected==[2] and g.groups.is_empty(),"Typing issued an order or changed a group")
 # Digits, deletion and Enter remain local to the search; not game shortcuts.
 key(KEY_1,false,49);key(KEY_BACKSPACE);key(KEY_DELETE);key(KEY_ENTER);key(KEY_F1)
 check(g.desk.page=="build" and not g.chatting and g.sent.is_empty() and g.groups.is_empty(),"Search hotkey leaked to match")
 click(Vector2(14,300),MOUSE_BUTTON_RIGHT,true)
 check(g.sent.is_empty() and g.desk.page=="build","Modal click leaked a ping or order")
 # A visible enabled result may become locked before its hit-test runs.
 await draw(g)
 var stale=region(g,["build_pick","mine"])
 g.state.locks.mine="Requires a completed University"
 click(stale)
 check(g.desk.page=="build" and g.place=="" and g.desk.finder_notice==g.state.locks.mine,"Stale locked result entered placement")
 g.state.locks.clear()
 await draw(g)
 click(region(g,["build_pick","mine"]))
 check(g.desk.page=="" and g.place=="mine" and g.selected==[2] and g.sent.is_empty() and g.state.stock==stock,"Finder click was not just normal placement")
 # Only the subsequent ordinary field click may submit the construction.
 var pt=Vector2(520,210)
 var snapped=g.snap_pos(g.at(pt))
 click(pt)
 check(g.sent.size()==1 and g.sent[0].data.kind=="build" and g.sent[0].data.what=="mine" and g.sent[0].data.ids==[2] and g.sent[0].data.x==roundi(snapped.x*100) and g.sent[0].data.y==roundi(snapped.y*100),"Normal placement request did not use selected worker and snapped site")
 g.sent.clear()
 key(KEY_F,true)
 await draw(g)
 click(region(g,["build_category",3]))
 await draw(g)
 check(kinds(g).has("road") and not kinds(g).has("mine"),"Roads category isn't filtered")
 set_query(g,"road")
 await draw(g)
 check(kinds(g)==["road"],"Road name search included unrelated infrastructure")
 click(region(g,["build_pick","road"]))
 check(g.place=="road" and g.sent.is_empty(),"Road finder submitted a line prematurely")
 click(Vector2(510,210),MOUSE_BUTTON_LEFT,false,false)
 check(g.pipe_start>0 and g.sent.is_empty(),"Road drag started an immediate purchase")
 release(Vector2(580,238))
 check(g.sent.size()==1 and g.sent[0].data.what=="road" and g.sent[0].data.target>0,"Road finder bypassed normal drag placement")
 g.sent.clear()
 key(KEY_F,true)
 set_query(g,"house")
 await draw(g)
 g.state.stock=[0,0,0,0,0]
 check(g.desk.finder_matches()[0].reason.begins_with("Need "),"Insufficient supplies reason missing")
 key(KEY_ESCAPE)
 check(g.desk.page=="" and g.desk.finder_entry==null and g.place=="","Escape did not close cleanly")
 g.state.stock=stock
 # Restriction and nation-specific names from the same roster data.
 key(KEY_F,true)
 g.db.types.mine.only_for=[1]
 set_query(g,"mining camp")
 check(kinds(g).is_empty(),"Construction not offered by the nation was exposed")
 g.db.types.mine.erase("only_for")
 g.db.types.mine.names[0]="Regional quarry"
 set_query(g,"regional quarry")
 check(kinds(g)==["mine"],"National label search failed")
 g.db.types.mine.names[0]="Mining camp"
 set_query(g,"headquarters")
 check(kinds(g).is_empty(),"Duplicate HQ offered")
 g.units.erase(1)
 check(kinds(g)==["hq"],"Legal replacement HQ unavailable")
 g.units[1]=row(1,"hq",0)
 set_query(g,"mining camp")
 await draw(g)
 stale=region(g,["build_pick","mine"])
 g.units[2][7]=0
 click(stale)
 check(g.desk.page=="" and g.place=="" and g.sent.is_empty(),"Stale dead worker activated placement")
 g.units[2][7]=100
 for ids in [[3],[4],[5],[],[2,3],[2,4],[2,99999]]:
  g.selected=ids
  key(KEY_F,true)
  check(g.desk.page=="","Finder accepted a foreign/dead/unsupported/empty selection")
 g.selected=[2];g.session.watch=true
 key(KEY_F,true)
 check(g.desk.page=="","Spectator opened private catalogue")
 g.session.watch=false;g.state.dead=true
 key(KEY_F,true)
 check(g.desk.page=="","Eliminated player opened catalogue")
 g.state.dead=false;g.state.win=0
 key(KEY_F,true)
 check(g.desk.page=="","Finished match opened catalogue")
 g.state.win=-1;g.showing_menu=true
 key(KEY_F,true)
 check(g.desk.page=="","Command menu opened catalogue")
 g.showing_menu=false;g.chatting=true
 key(KEY_F,true)
 check(g.desk.page=="","Chat opened catalogue")
 g.chatting=false
 key(KEY_B,true)
 key(KEY_F,true)
 check(g.desk.page=="workers","Workforce modal was overwritten")
 key(KEY_ESCAPE)
 g.open_guide(0)
 await process_frame
 key(KEY_F,true)
 check(g.guide.search.has_focus() and g.desk.page=="","Guide Ctrl+F conflicted with finder")
 key(KEY_ESCAPE)
 await process_frame
 key(KEY_F,true)
 check(g.desk.page=="build","Finder did not reopen after guide closed")
 g.session.watch=true
 await draw(g)
 check(g.desk.page=="" and g.desk.finder_entry==null,"Modal did not close after becoming spectator")
 check(g.sent.is_empty(),"Unintended final bridge requests")
 if not failures:print("Pass: construction finder native input, compact 12-seat UI, retired station absent at three sizes, existing selection intact, stale construction blocked, ordinary placement and road drag")
 g.queue_free()
 await process_frame
 quit(1 if failures else 0)
