extends SceneTree
const CardFixture=preload("res://tools/command_card_test.gd")
const GuideFixture=preload("res://tools/guide_inspector_test.gd")
const Keys=preload("res://hotkeys.gd")
var g
var failures=0
func check(ok,why):
 if not ok:failures+=1;printerr("Carrier UI QA: "+why)
func settle():
 await process_frame;await process_frame;await process_frame
func row(id,k,seat=0):
 var u=[id,k,seat,30.,32.,0.,0.,100,100,0,0.,0,false,false,0,"idle",-1,[],[],[],0,0,0,0,[],0,0,13,"defensive",0,[],"",-1,0,null,"line",0,false]
 if k=="carrier":
  u[17]=["fighter"];u[34]={"planes":[],"limit":3,"reserved":0,"strip":"clear"}
 return u
func action(k):
 for b in g.deck.buttons:
  if b[1]==["do",k]:return b
 return []
func click(b,shift=false,ctrl=false):
 if b.is_empty():check(false,"Missing native fighter card");return
 var e=InputEventMouseButton.new();e.pressed=true;e.button_index=MOUSE_BUTTON_LEFT;e.position=b[0].get_center();e.shift_pressed=shift;e.ctrl_pressed=ctrl
 g.deck.press(e)
func open_card():
 g.hud.queue_redraw()
 await settle()
 return action("fighter")
func pick_fighter():
 var guide=g.guide
 var col=guide.groups.filter(func(x):return x.site=="airport")[0]
 var motion=InputEventMouseMotion.new();motion.position=col.cells.fighter.get_center()
 guide.point(motion,col)
 return guide
func _init():run.call_deferred()
func run():
 g=GuideFixture.Game.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.page="game";g.sound=false;g.panel_y=174;g.vis=GuideFixture.Art.new()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.session={"seat":0,"online":false,"watch":false,"players":[{"name":"Own","civ":0},{"name":"Other","civ":1}],"stress":false,"popLimit":500}
 g.state={"win":-1,"dead":false,"tick":20,"stock":[9000,9000,9000,9000,9000],"era":2,"tech":{},"locks":{},"pending":0,"used":0,"cap":500,"gathering":{"load":17.5,"ticks":[480,480,480]},"finances":{"gain":{}}}
 g.key_bindings=Keys.defaults();g.deck=CardFixture.MeasureDeck.new(g)
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 root.size=Vector2i(1024,600);g.size=Vector2(1024,600);g.mouse=Vector2(-1,-1)
 g.deck.layout()
 # The actual match guide displays the fighter's canonical Airfield plus alternate carrier.
 var carrier=row(20,"carrier")
 g.units={20:carrier};g.selected=[20]
 g.page="lobby";g.open_guide(0,false);await settle()
 var catalogue=pick_fighter()
 check(catalogue.detail_fields.requires.text.contains(catalogue.title("carrier")) and catalogue.active_id==0,"Lobby catalogue omitted alternate or exposed live carrier")
 catalogue.dismiss();await settle()
 g.page="game";g.deck.show_tree();await settle()
 var guide=pick_fighter()
 check(guide.selected_key=="fighter","Native guide fighter hover failed")
 check(guide.detail_fields.requires.text.contains(guide.title("airport")) and guide.detail_fields.requires.text.contains(guide.title("carrier")),"Missing alternate producer at native hover")
 check(guide.tags.fighter[0]=="Available" and guide.active_id==20 and guide.locate.text=="Locate carrier","Carrier-only live guide cannot locate alternate")
 g.units[30]=row(30,"airport")
 guide.sync_live()
 check(guide.active_id==30 and guide.locate.text=="Locate building","Canonical airfield lost priority")
 g.units[20]=carrier.duplicate(true);g.units[20][18]=[["fighter",100,55]];g.units[20][34].reserved=1
 guide.sync_live()
 check(guide.active_id==20 and guide.locate.text=="Locate carrier","Queued carrier focus mislabeled as building")
 g.units[20]=carrier;g.units.erase(30)
 for edge in ["owner","dead","build","offer","missing"]:
  g.units={20:carrier.duplicate(true)}
  match edge:
   "owner":g.units[20][2]=1
   "dead":g.units[20][7]=0
   "build":g.units[20][9]=1
   "offer":g.units[20][17]=[]
   "missing":g.units.erase(20)
  guide.sync_live()
  check(guide.active_id==0 and guide.tags.fighter[0]=="Needs building","Invalid carrier became available in live guide: "+edge)
 g.units={20:carrier};guide.sync_live()
 guide.locate.pressed.emit();await settle()
 check(g.centered==20 and g.selected==[20],"Actual Locate carrier control did not focus its row")
 check(g.sent.is_empty(),"Read-only guide issued a game command")
 # Command drawing and actual native card click after a same-tick row changes.
 var draw=func():
  g.deck.buttons.clear();g.deck.shortcuts.clear();g.deck.hover=[];g.deck.layout();g.deck.selection_rows();g.deck.actions()
 g.hud.draw.connect(draw)
 for edge in ["owner","dead","build","offer","removed","full","selection","watch","defeat","finished"]:
  g.units={20:carrier.duplicate(true)};g.selected=[20];g.session.watch=false;g.state.dead=false;g.state.win=-1
  var b=await open_card()
  check(not b.is_empty() and str(b[2][1]).is_empty(),"Initial valid native card absent")
  match edge:
   "owner":g.units[20]=g.units[20].duplicate(true);g.units[20][2]=1
   "dead":g.units[20]=g.units[20].duplicate(true);g.units[20][7]=0
   "build":g.units[20]=g.units[20].duplicate(true);g.units[20][9]=1
   "offer":g.units[20]=g.units[20].duplicate(true);g.units[20][17]=[]
   "removed":g.units.erase(20)
   "full":g.units[20]=g.units[20].duplicate(true);g.units[20][34].reserved=3
   "selection":g.selected=[]
   "watch":g.session.watch=true
   "defeat":g.state.dead=true
   "finished":g.state.win=1
  g.sent.clear();click(b,true)
  check(g.sent.is_empty(),"Stale carrier "+edge+" emitted a paid game request")
  check(not g.deck.local_notice.is_empty(),"No stale card explanation")
 g.units={20:carrier.duplicate(true)};g.selected=[20];g.session.watch=false;g.state.dead=false;g.state.win=-1
 var b=await open_card()
 g.units[20]=g.units[20].duplicate(true);g.units[20][34].reserved=2
 g.sent.clear();click(b,true)
 check(g.sent.size()==1,"Current berth count did not cap a stale card's multi-order")
 if g.sent.size()==1:check(g.sent[0].data.ids==[20] and g.sent[0].data.what=="fighter","Native packet wrong")
 # A free carrier berth cannot make a full airfield's bomber card look affordable.
 var airport=row(30,"airport");airport[17]=["fighter","bomber"];airport[34]={"planes":[],"limit":12,"reserved":12,"strip":"clear"}
 g.units={30:airport,20:carrier.duplicate(true)};g.selected=[30,20]
 await open_card()
 var bomber=action("bomber")
 check(not bomber.is_empty() and "full" in str(bomber[2][1]).to_lower(),"Unrelated carrier berth made bomber production appear open")
 g.sent.clear();click(bomber);check(g.sent.is_empty(),"Invalid bomber creation emitted a paid game packet")
 # Compatibility proof for the added bulk gesture; use the same actual
 # native cards and current authoritative berth rows at all three sizes.
 for viewport in [Vector2(1024,600),Vector2(1366,768),Vector2(1920,1080)]:
  g.size=viewport;root.size=Vector2i(viewport)
  g.state.stock=[50000,50000,50000,50000,50000]
  airport[34].reserved=12
  g.units={30:airport.duplicate(true),20:carrier.duplicate(true)};g.selected=[30,20]
  var bulk_card=await open_card()
  g.sent.clear();click(bulk_card,true,true)
  check(g.sent.size()==3 and g.sent.all(func(p):return p.data.ids==[20]),"Bulk used full airfield or exceeded free carrier berths")
  g.sent.clear();click(action("bomber"),true,true)
  check(g.sent.is_empty(),"Full airfield bulk accepted bomber on unrelated carrier")
  airport[34].reserved=10
  g.units={30:airport.duplicate(true),20:carrier.duplicate(true)};g.units[20][34].reserved=2;g.selected=[30,20]
  bulk_card=await open_card();g.sent.clear();click(bulk_card,true,true)
  check(g.sent.size()==3 and g.sent.filter(func(p):return p.data.ids==[20]).size()==1 and g.sent.filter(func(p):return p.data.ids==[30]).size()==2,"Mixed free berths were not enforced")
  g.units[20]=g.units[20].duplicate(true);g.units[20][34]=null;g.selected=[20]
  g.sent.clear();click(bulk_card,true,true);check(g.sent.is_empty(),"Invalid current carrier report emitted bulk packet")
  print("Pass: actual combined carrier/airfield bulk berth checks and mixed bomber exclusion at %s"%viewport)
 g.hud.draw.disconnect(draw)
 g.queue_free();await settle()
 if failures==0:print("Pass: actual native fighter guide alternate and canonical producer, live Locate, invalid owner/build/offer and current berth/selection guards")
 quit(int(failures>0))
