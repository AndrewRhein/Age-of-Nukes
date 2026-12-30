extends SceneTree
const Deck=preload("res://command.gd")
class Art:
 var textures={}
 var mapn=208
 func _init():
  for k in ["flags","planes","tanks","armor","ships","icons"]:textures[k]=load("res://art/"+k+".webp")
 func model_for(_k,_civ,_seat=-1):return null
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
 if not ok:printerr(why);failures+=1
func row(id,k,seat=0,build=0,q=[]):
 return [id,k,seat,30,32,0,0,100,100,build,0,0,false,false,0,"idle",0,[],q]
func key(g,k):
 var e=InputEventKey.new();e.keycode=k;e.pressed=true;g._unhandled_input(e)
func click(pt):
 for down in [true,false]:
  var e=InputEventMouseButton.new();e.position=pt;e.global_position=pt;e.pressed=down;e.button_index=MOUSE_BUTTON_LEFT
  root.push_input(e,true)
  await process_frame
func open_browser(g):
 if not g.deck.tree_open:key(g,KEY_F2)
 g.hud.queue_redraw();await process_frame;await process_frame
 var region=g.deck.buttons.filter(func(b):return b[1]==["research"])
 check(region.size()==1,"Research guide has no visible graph entry")
 if region.is_empty():return null
 var e=InputEventMouseButton.new();e.position=region[0][0].get_center();e.button_index=MOUSE_BUTTON_LEFT;e.pressed=true;g.deck.press(e)
 await process_frame;await process_frame
 return g.deck.research_browser
func bounds(g,b):
 var view=Rect2(Vector2.ZERO,g.size)
 check(view.encloses(b.panel.get_global_rect()),"Panel exceeds viewport")
 var controls=[b.title,b.context,b.back,b.close_button,b.categories,b.statuses,b.rows,b.count_label,b.detail,b.locate]
 for i in controls.size():
  var a=controls[i]
  check(view.encloses(a.get_global_rect()),"Control outside viewport "+str(a))
  for j in range(i+1,controls.size()):check(not a.get_global_rect().intersects(controls[j].get_global_rect()),"Native controls overlap: "+str(a)+" / "+str(controls[j]))
  if a is Button or a is OptionButton:
   var s=a.text
   check(a.get_theme_font("font").get_string_size(s,HORIZONTAL_ALIGNMENT_LEFT,-1,a.get_theme_font_size("font_size")).x+22<=a.size.x,"Native label clipped: "+s)
func select_row(b,k):
 var i=b.row_keys.find(k)
 check(i>=0,"Missing row "+k)
 if i<0:return
 b.rows.select(i);b.rows.ensure_current_is_visible();b.rows.deselect(i);await process_frame
 var rect=b.rows.get_item_rect(i)
 await click(b.rows.global_position+rect.get_center())
 check(b.selected==k,"Actual native row click did not inspect "+k+" selected="+b.selected+" rect="+str(rect)+" panel="+str(b.rows.get_global_rect())+" root="+str(root.size)+" visible="+str(root.get_visible_rect()))
func make_game():
 var g=Game.new()
 for child in [g.world,g.camera,g.hud,g.lens,g.ui,g.dash,g.chart]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.page="game";g.size=Vector2(1024,600);g.vis=Art.new()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 # Full gate uses baked metadata. Sparse local testing may supply the exact
 # source-derived tech definitions and University producer list, not edit atlas.
 if not g.db.types.has("sitePlanning"):
  var path=OS.get_environment("AON_MUNICIPAL_ROSTER")
  if path!="" and FileAccess.file_exists(path):
   var source=JSON.parse_string(FileAccess.get_file_as_string(path))
   for k in source.types:g.db.types[k]=source.types[k]
   g.db.types.university.train=source.train
 if not g.db.types.has("roadFreight"):
  var freight_path=OS.get_environment("AON_FREIGHT_ROSTER")
  if freight_path!="" and FileAccess.file_exists(freight_path):
   var freight_source=JSON.parse_string(FileAccess.get_file_as_string(freight_path))
   for k in freight_source.types:g.db.types[k]=freight_source.types[k]
   for site in freight_source.train:g.db.types[site].train=freight_source.train[site]
 g.session={"stress":false,"watch":false,"seat":0,"online":false,"players":[{"civ":0},{"civ":1}]}
 g.state={"stock":[1000,1000,1000,1000,1000],"used":1,"pending":0,"cap":10,"tick":1,"flow":0,"breaks":[],"finances":{"gain":{},"rate":0,"housing":0},"pause":false,"speed":1,"tech":{},"locks":{},"era":1,"dead":false,"win":-1}
 g.units={2:row(2,"hq"),10:row(10,"farm"),11:row(11,"mine",1),12:row(12,"university",0,100),13:row(13,"lumber",0),14:row(14,"refinery",0)}
 g.selected=[2];g.deck=Deck.new(g)
 g.hud.draw.connect(func():g.deck.layout();g.deck.draw_tree())
 return g
func run():
 var g=make_game()
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 root.size=Vector2i(1024,600)
 var prior=g.selected.duplicate()
 var b=await open_browser(g)
 check(b!=null,"Native guide not created")
 if b==null:quit(1);return
 check(b.entries.size()==11,"Civilian research list incomplete")
 check(b.entries.agricultureII.status=="Available" and b.entries.agricultureIII.status=="Locked","Era gating inaccurate")
 check(b.entries.miningII.status=="Needs building" and b.entries.tools.status=="Needs building","Rival and unfinished sites must not count")
 check("Crop rotation" in b.entries.agricultureIII.requirements and b.deck.tree_name("farm") in b.entries.agricultureIII.requirements,"Dependency not visible: "+b.entries.agricultureIII.requirements)
 check("25%" in b.entries.agricultureII.effect and "38.4 s" in b.entries.agricultureII.effect,"Missing actual economic effect")
 bounds(g,b)
 await select_row(b,"agricultureII")
 check(b.fields.name.text==b.entries.agricultureII.name and "14" in b.fields.duration.text,"Persistent selected details or time missing")
 check(g.selected==prior and g.sent.is_empty(),"Inspect changed selection or sent order")
 # The same tick may have a new actual quoted price, prior study or stock.
 g.state.researchPrices={"agricultureII":[95,80,0,0,37]};g.state.stock[4]=36;b.sync()
 check(b.entries.agricultureII.status=="Need supplies" and "1 Money" in b.entries.agricultureII.reason and "37 Money" in b.entries.agricultureII.price,"Actual quote/shortage not reflected")
 g.state.stock[4]=1000;g.state.era=2;g.state.locks={"agricultureIII":"Research Crop rotation at Farm"};b.sync()
 check(b.entries.agricultureIII.status=="Locked" and "Crop rotation" in b.entries.agricultureIII.reason,"Live prerequisite not shown")
 g.units[10][18]=[["agricultureII",73]];b.sync()
 check(b.entries.agricultureII.status=="Queued" and "8 s" in b.entries.agricultureII.progress and b.locate.text=="Locate queued research","Actual queue progress not shown")
 g.units[10][18]=[];g.state.tech={"agricultureII":true};g.state.locks={};b.sync()
 check(b.entries.agricultureII.status=="Researched" and b.entries.agricultureIII.status=="Available","Completed state/dependency not refreshed")
 # Real native filter signals and tooltips. Use native selection controls
 # rather than directly changing the guide's selected category/status.
 b.categories.select(3);b.categories.item_selected.emit(3)
 check(b.row_keys==["agricultureII","agricultureIII"],"Food filter incorrect")
 b.statuses.select(1);b.statuses.item_selected.emit(1)
 check(b.row_keys==["agricultureIII"] and b.selected=="agricultureIII","Available filter incorrect")
 check("19" in b.rows.get_item_tooltip(0) and "No research order" in b.locate.tooltip_text,"Meaningful native tooltips missing")
 # Long existing metadata descriptions remain readable, not clipped.
 var original=g.db.types.agricultureIII.desc
 g.db.types.agricultureIII.desc="Long civilian effect description. ".repeat(40);b.sync();await process_frame;await process_frame
 check(b.detail.get_v_scroll_bar().max_value>b.detail.get_v_scroll_bar().page,"Long detail not scrollable")
 g.db.types.agricultureIII.desc=original;b.sync()
 for display in [Vector2(1024,600),Vector2(1920,1080)]:
  root.size=Vector2i(display);g.size=display;b.arrange();await process_frame;await process_frame
  bounds(g,b)
 # Actual native locate button only selects/centers the completed producer.
 await click(b.locate.get_global_rect().get_center())
 check(not g.deck.tree_open and not is_instance_valid(g.deck.research_browser) and g.selected==[10] and g.centered==10 and g.sent.is_empty(),"Locate sent order or failed correct selection; tree="+str(g.deck.tree_open)+" selected="+str(g.selected)+" centered="+str(g.centered)+" sent="+str(g.sent)+" button="+str(b.locate.disabled if is_instance_valid(b) else null)+" global="+str(b.locate.get_global_rect() if is_instance_valid(b) else Rect2())+" root="+str(root.size)+" visible="+str(root.get_visible_rect()))
 b=await open_browser(g);check(b!=null,"Reopening guide failed")
 if b:
  await click(b.back.get_global_rect().get_center())
  check(g.deck.tree_open and not is_instance_valid(g.deck.research_browser),"Back must return to graph")
 b=await open_browser(g)
 if b:
  key(g,KEY_ESCAPE);await process_frame
  check(not g.deck.tree_open and not is_instance_valid(g.deck.research_browser),"Escape must close guide")
 g.session.watch=true;g.session.seat=1;g.state.researchSeat=1;g.state.tech={};g.state.locks={};g.state.researchPrices={};g.state.stock=[1000,1000,1000,1000,1000]
 b=await open_browser(g)
 if b:
  check(b.entries.miningII.status=="Available" and b.entries.agricultureII.status=="Needs building" and b.locate.disabled,"Followed observer seat uses wrong data / permits locate")
  b.locate_site();check(g.selected==[10] and g.sent.is_empty(),"Observer sent locate/order")
  key(g,KEY_F5);await process_frame
  check(g.deck.tree_open and g.deck.branch==g.deck.NATION and not is_instance_valid(g.deck.research_browser),"Nation transition left guide mounted")
 g.deck.toggle_tree();g.session.watch=false;g.session.seat=0
 b=await open_browser(g)
 if b:
  g.state.dead=true;await process_frame;await process_frame
  check(not is_instance_valid(g.deck.research_browser),"Guide survived lost-seat state")
 # Actual expanded graph and F2 at narrow size. Legacy modal checks above
 # still require exactly the original eleven rows when mode is unsupported.
 g.state.dead=false;g.session.watch=false;g.session.seat=0;g.session.municipalWorks=true
 var seats=[]
 for i in 12:seats.append({"civ":i%4})
 g.session.players=seats;g.state.era=1;g.state.tech={};g.state.locks={"prefabrication":"Advance to Modern Day at headquarters","buildingCare":"Advance to Modern Day at headquarters"};g.units[12][9]=0
 g.size=Vector2(1024,600);root.size=Vector2i(1024,600)
 check(g.db.types.has("sitePlanning"),"Missing generated Municipal data; run ordinary bake or exact source fixture")
 if g.db.types.has("sitePlanning"):
  var chains=g.deck.tree_chains("university")
  check(["sitePlanning","prefabrication"] in chains and ["buildingCare"] in chains,"Municipal progression branch not shown")
  b=await open_browser(g)
  if b:
   check(b.entries.size()==14 and b.categories.item_count==8,"Three municipal entries or group missing")
   b.categories.select(7);b.categories.item_selected.emit(7)
   check(b.row_keys.size()==3 and b.entries.sitePlanning.status=="Available" and b.entries.prefabrication.status=="Locked","Municipal epoch gating or filtering wrong")
   await select_row(b,"sitePlanning")
   check("15%" in b.fields.effect.text and "160 Food" in b.fields.price.text and "18" in b.fields.duration.text,"Actual Site Planning quote/time/effect missing")
   g.state.era=2;g.state.locks={"prefabrication":"Research Site Planning at University","buildingCare":"Research Site Planning at University"};b.sync()
   check(b.entries.prefabrication.status=="Locked" and "Site Planning" in b.entries.prefabrication.requirements and "Site Planning" in b.entries.buildingCare.requirements,"Branch prerequisite missing")
   g.units[12][18]=[["sitePlanning",91]];b.sync();check(b.entries.sitePlanning.status=="Queued" and "10 s" in b.entries.sitePlanning.progress,"Paid research progress missing")
   g.units[12][18]=[];g.state.tech.sitePlanning=true;g.state.locks={};b.sync();check(b.entries.sitePlanning.status=="Researched" and b.entries.prefabrication.status=="Available" and b.entries.buildingCare.status=="Available","Municipal prerequisite did not unlock both branches")
   await select_row(b,"buildingCare");check("5 HP" in b.fields.effect.text and "4" in b.fields.effect.text and "120 Food" in b.fields.price.text,"Repair effect or price wrong")
   for display in [Vector2(1024,600),Vector2(1920,1080)]:
    root.size=Vector2i(display);g.size=display;b.arrange();await process_frame;await process_frame;bounds(g,b)
   check(g.sent.is_empty(),"Read-only Municipal guide issued game order")
   key(g,KEY_ESCAPE);await process_frame
  g.session.watch=true;g.session.seat=11;g.state.researchSeat=11;g.units[12][2]=11
  b=await open_browser(g)
  if b:
   check(b.entries.size()==14 and b.locate.disabled,"Watch Municipal guide wrong scope")
   key(g,KEY_ESCAPE);await process_frame
  g.session.municipalWorks=false;g.session.watch=false;g.session.seat=0
  check(not ["sitePlanning","prefabrication"] in g.deck.tree_chains("university"),"Unsupported mode exposed Municipal chain")
  b=await open_browser(g)
  if b:check(b.entries.size()==11 and b.categories.item_count==7,"Unsupported guide exposed local-only research")
 # Freight Logistics uses a distinct filter, actual facilities and era locks.
 if is_instance_valid(g.deck.research_browser):key(g,KEY_ESCAPE);await process_frame
 g.session.municipalWorks=true;g.session.freightResearch=true;g.session.watch=false;g.session.seat=0;g.state.dead=false;g.state.era=1;g.state.locks={"oceanManifests":"Advance to Modern Day at headquarters"};g.state.tech={};g.units[20]=row(20,"market");g.units[21]=row(21,"port")
 check(g.db.types.has("roadFreight") and g.db.types.has("oceanManifests"),"Missing generated Freight Logistics data")
 if g.db.types.has("roadFreight"):
  check(["roadFreight"] in g.deck.tree_chains("market") and ["oceanManifests"] in g.deck.tree_chains("port"),"Freight studies not in actual producer graph")
  g.size=Vector2(1024,600);root.size=Vector2i(1024,600);b=await open_browser(g)
  if b:
   check(b.entries.size()==16 and b.categories.item_count==9,"Two Freight Logistics rows or filter missing")
   b.categories.select(8);b.categories.item_selected.emit(8);check(b.row_keys==["roadFreight","oceanManifests"],"Freight Logistics filter wrong")
   await select_row(b,"roadFreight");check("15%" in b.fields.effect.text and "new successful pickups" in b.fields.effect.text.to_lower() and "120 Food" in b.fields.price.text and "18" in b.fields.duration.text,"Road freight effect/quote/time missing")
   check(b.entries.roadFreight.status=="Available" and b.entries.oceanManifests.status=="Locked","Ocean era gate wrong")
   g.state.era=2;g.state.locks={};b.sync();check(b.entries.oceanManifests.status=="Available","Ocean branch did not unlock")
   await select_row(b,"oceanManifests");check("already loaded cargo" in b.fields.effect.text.to_lower() and "150 Food" in b.fields.price.text and "22" in b.fields.duration.text,"Ocean pickup rule/quote missing")
   g.units[21][18]=[["oceanManifests",141]];b.sync();check(b.entries.oceanManifests.status=="Queued" and "15 s" in b.entries.oceanManifests.progress,"Ocean ordinary paid queue progress wrong")
   for display in [Vector2(1024,600),Vector2(1920,1080)]:
    root.size=Vector2i(display);g.size=display;b.arrange();await process_frame;await process_frame;bounds(g,b)
   check(g.sent.is_empty(),"Read-only Freight guide issued command")
   key(g,KEY_ESCAPE);await process_frame
  g.session.freightResearch=false;g.session.municipalWorks=false
  check(not ["roadFreight"] in g.deck.tree_chains("market"),"Out-of-scope road research graph leaked")
 g.free()
 if failures:quit(1)
 else:print("Pass: native civilian research guide, actual categories/prerequisites/quotes/time/effects, compact and wide fit, long detail scroll, safe locate, observer and modal isolation");quit()
func _init():run.call_deferred()
