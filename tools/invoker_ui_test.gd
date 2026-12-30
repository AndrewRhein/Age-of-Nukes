extends SceneTree
const Deck=preload("res://command.gd")
const Paint=preload("res://invoker_paint.gd")
const Civic=preload("res://tools/initiatives_panel_test.gd")
const Manual=preload("res://field_manual.gd")
class Art extends Civic.Art:
 var mapn=208
 var terrain=Image.create_empty(208,208,false,Image.FORMAT_L8)
 var objs={}
 func _init():
  super()
  terrain.fill(Color.WHITE)
class Game extends "res://main.gd":
 var sent=[]
 func _ready():pass
 func _process(_dt):pass
 func send(packet):sent.append(packet.duplicate(true))
 func refresh():pass
 func move_camera():pass
 func pick(_p):return 0
class MeasureDeck extends "res://command.gd":
 var tracked=[]
 func _init(game):super(game)
 func txt(s,x,y,fs=14,c=INK,w=-1,font=BOLD,align=HORIZONTAL_ALIGNMENT_LEFT):
  if str(s).begins_with("Faith ") or "Faith" in str(s) and "Hush" in str(s) or "Sanctuary" in str(s) or "20s" in str(s) or "Concentrating" in str(s) or "Protects all" in str(s):
   tracked.append([s,w,font.get_string_size(str(s),HORIZONTAL_ALIGNMENT_LEFT,-1,fs).x,Vector2(x,y)])
  super(s,x,y,fs,c,w,font,align)
class DrawSpy:
 var rings=0
 var circles=0
 var lines=0
 var textures=[]
 func draw_texture_rect_region(texture,rect,src,tint,_transpose=false,_clip=true):textures.append([texture.resource_path,rect,src,tint])
 func draw_set_transform(_p,_a=0.,_s=Vector2.ONE):pass
 func draw_arc(_p,_r,_a,_b,_n,_c,_w=1.,_aa=false):rings+=1
 func draw_circle(_p,_r,_c):circles+=1
 func draw_polyline(_p,_c,_w=1.,_aa=false):lines+=1
class PaintGame:
 var hud=DrawSpy.new()
 var vis={"throttle":false}
 var zoom=1.
 func screen(v,_h=0.):return v*20.
 func on_screen(_v,_pad):return true
var failures=0
func check(ok,why):
 if not ok:printerr(why);failures+=1
func row(id,k,seat=0):
 var u=[];u.resize(37)
 u[0]=id;u[1]=k;u[2]=seat;u[3]=94.;u[4]=100.;u[7]=90 if k=="invoker" else 4950;u[8]=u[7];u[9]=0;u[14]=0;u[15]="idle";u[17]=[];u[18]=[];u[19]=[];u[21]=0;u[23]=0;u[24]=[];u[27]=13;u[28]="";u[29]=0;u[30]=[];u[31]="";u[36]=0
 return u
func campus(installed=false,left=0,seat=0):
 var u=row(1,"university",seat);u[17]=["tools","invoker"] if installed and not left else ["tools"]
 u[34]={"sanctuary":{"installed":installed,"active":installed and not left,"left":left,"total":200,"radius":6,"cost":[0,120,60,0,150],"blocked":"" if not installed else "Installing" if left else "Permanent", "cancel":"" if left else "No installation to cancel."}}
 return u
func magician(faith=100.,casting=false,seat=0):
 var u=row(2,"invoker",seat)
 u[34]={"invocation":{"faith":faith,"cap":100,"range":8,"channel":30,"cast":{"kind":"invokerHush","x":100,"y":100,"start":20,"end":50} if casting else null,"cancel":"" if casting else "No concentration to cancel.","options":{"invokerHush":{"cost":45,"radius":4,"duration":120,"blocked":"Concentrating" if casting else "Not enough Faith." if faith<45 else ""},"invokerStone":{"cost":65,"radius":4,"duration":0,"blocked":"Concentrating" if casting else "Not enough Faith." if faith<65 else ""}}}}
 return u
func make_game():
 var g=Game.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.page="game";g.size=Vector2(1024,600);g.sound=false;g.vis=Art.new();g.panel_y=174;g.focus=Vector2(96,100);g.zoom=.65
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 if not g.db.types.has("sitePlanning"):
  var municipal_path=OS.get_environment("AON_MUNICIPAL_ROSTER")
  if municipal_path!="" and FileAccess.file_exists(municipal_path):
   var source=JSON.parse_string(FileAccess.get_file_as_string(municipal_path))
   for k in source.types:g.db.types[k]=source.types[k]
   g.db.types.university.train=source.train
 if not g.db.types.has("roadFreight"):
  var freight_path=OS.get_environment("AON_FREIGHT_ROSTER")
  if freight_path!="" and FileAccess.file_exists(freight_path):
   var freight_source=JSON.parse_string(FileAccess.get_file_as_string(freight_path))
   for k in freight_source.types:g.db.types[k]=freight_source.types[k]
   for site in freight_source.train:g.db.types[site].train=freight_source.train[site]
 if not g.db.types.has("invoker"):
  # The full package gate bakes authoritative metadata. Sparse local tests
  # may supply the exact source-derived roster object, not edit the atlas.
  var path=OS.get_environment("AON_INVOKER_ROSTER")
  if path!="" and FileAccess.file_exists(path):g.db.types.invoker=JSON.parse_string(FileAccess.get_file_as_string(path))
 if not g.db.types.has("invoker"):
  printerr("Missing generated Invoker metadata; run the ordinary bake.");failures+=1;return g
 var players=[]
 for i in 12:players.append({"name":"Nation %d"%i,"civ":i%4})
 g.session={"seat":0,"online":false,"watch":false,"invoker":true,"players":players,"stress":false}
 g.state={"win":-1,"dead":false,"tick":30,"stock":[1000,1000,1000,0,1000],"era":1,"tech":{},"locks":{},"pending":0,"used":8,"cap":100,"invocationMarkers":[],"pause":true,"breaks":[]}
 g.deck=MeasureDeck.new(g);g.deck.layout()
 return g
func draw(g,u,amount=1):
 g.units={int(u[0]):u};g.selected=[int(u[0])] if amount==1 else [int(u[0]),8]
 g.vis.objs={int(u[0]):true};g.state.invocationMarkers=[int(u[0])]
 g.deck.unit=u;g.deck.group=[u] if amount==1 else [u,u];g.deck.producers=[u] if u[17] and not u[9] and u[2]==0 else []
 g.deck.tracked.clear();g.hud.queue_redraw();await process_frame;await process_frame
 return g.deck.buttons.filter(func(b):return b[1][0]=="do" and (b[1][1] in Paint.ORDERS or b[1][1]=="invoker"))
func click(g,b):
 var e=InputEventMouseButton.new();e.pressed=true;e.button_index=MOUSE_BUTTON_LEFT;e.position=b[0].get_center();g.deck.press(e)
func field(g,point,button=MOUSE_BUTTON_LEFT):
 var e=InputEventMouseButton.new();e.pressed=true;e.button_index=button;e.position=g.screen(point);g._unhandled_input(e)
 e.pressed=false;g._unhandled_input(e)
func expected(k,id,kind="up",x=0,y=0):
 return {"kind":kind,"what":k,"ids":[id],"x":x,"y":y,"target":0,"queue":false,"attack":false}
func run():
 var g=make_game()
 if failures:quit(1);return
 check(g.db.types.invoker.art=="worker" and g.db.types.invoker.look=="worker" and not g.db.types.university.train.has("invoker"),"Generated actual roster lacks borrowed original art or local-only producer isolation")
 var painter=func():
  g.deck.buttons.clear();g.deck.shortcuts.clear();g.deck.layout();g.deck.actions();Paint.draw(g,true)
 g.hud.draw.connect(painter)
 for size_ in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  g.size=size_
  var u=campus();var buttons=await draw(g,u)
  check(buttons.size()==1 and buttons[0][1][1]=="sanctuaryCharter","Charter control missing without unit unlocked")
  if buttons.size()!=1:continue
  check(not g.deck.shortcuts.values().has("sanctuaryCharter") and buttons[0][2][1]=="","Charter has unintended hotkey/blocked")
  check(g.deck.tracked.any(func(v):return "20s" in v[0]),"Charter duration not visible")
  for item in g.deck.tracked:check(item[1]<0 or item[2]<=item[1]+.1,"Clipped label: "+str(item))
  g.sent.clear();click(g,buttons[0]);check(g.sent.size()==1 and g.sent[0].data==expected("sanctuaryCharter",1),"Charter sent wrong command")
  var installing=campus(true,100);buttons=await draw(g,installing)
  check(buttons.size()==2 and buttons[1][1][1]=="sanctuaryCancel","Installation cancel missing")
  if buttons.size()==2:
   click(g,buttons[0]);check(g.sent.size()==1,"Duplicate Charter accepted")
   click(g,buttons[1]);check(g.sent.size()==2 and g.sent.back().data==expected("sanctuaryCancel",1),"Cancel command wrong")
  var completed=campus(true,0);buttons=await draw(g,completed)
  var train=buttons.filter(func(b):return b[1][1]=="invoker")
  check(train.size()==1 and not buttons.any(func(b):return b[1][1]=="sanctuaryCancel"),"Completed sanctuary escape/train control wrong")
  if train:click(g,train[0]);check(g.sent.size()==3 and g.sent.back().data==expected("invoker",1,"train"),"Ordinary single Invoker training order wrong")
  # Actual battlefield preview and mouse release from a visible selected unit.
  g.sent.clear();var inv=magician();buttons=await draw(g,inv)
  check(buttons.size()==3 and g.deck.tracked.any(func(v):return "Faith 100 / 100" in v[0]),"Individual Faith meter or two spells missing")
  for item in g.deck.tracked:check(item[1]<0 or item[2]<=item[1]+.1,"Clipped Faith label: "+str(item))
  if buttons.size()!=3:continue
  var hush=buttons[0];click(g,hush);check(g.intent=="invokerHush" and g.sent.is_empty(),"Premature spell charge or missing target mode")
  field(g,Vector2(105,100));check(g.sent.size()==1 and g.sent[0].data==expected("invokerHush",2,"up",10500,10000) and not g.intent,"Out-of-range approach command missing")
  inv[34].abilityOrder={"kind":"invokerHush","x":105.,"y":100.,"range":8.,"name":"Lantern Hush"};check(g.deck.job(inv)=="Moving into ability range","Confirmed pending status missing");inv[34].erase("abilityOrder")
  g.sent.clear();click(g,hush)
  g.vis.terrain.set_pixel(99,100,Color.BLACK);field(g,Vector2(99,100));check(g.sent.is_empty(),"Dry-ground check ignored")
  g.vis.terrain.set_pixel(99,100,Color.WHITE);field(g,Vector2(100,100));check(g.sent.size()==1 and g.sent[0].data==expected("invokerHush",2,"up",10000,10000) and not g.intent,"Actual ground target packet wrong")
  g.sent.clear();click(g,hush);field(g,Vector2(100,100),MOUSE_BUTTON_RIGHT);check(g.sent.is_empty() and not g.intent,"Right-click failed to cancel preview")
  click(g,hush);g.deck.map_layout();var mini=InputEventMouseButton.new();mini.pressed=true;mini.button_index=MOUSE_BUTTON_RIGHT;mini.position=g.deck.map_center;g.deck.press(mini)
  check(g.sent.is_empty() and not g.intent,"Minimap right-click bought a cast instead of canceling")
  var cast=magician(100.,true);buttons=await draw(g,cast)
  check(g.deck.tracked.any(func(v):return "Concentrating" in v[0]),"Concentration progress not visible")
  click(g,buttons[0]);check(g.sent.is_empty(),"Duplicate channel attempted")
  click(g,buttons[2]);check(g.sent.size()==1 and g.sent[0].data==expected("invokerCancel",2),"Explicit cancel packet wrong")
  var low=magician(40.);buttons=await draw(g,low);g.sent.clear();click(g,buttons[0]);check(g.sent.is_empty() and not g.intent,"Insufficient Faith began targeting")
  # Expanded source-native controls and water targeting (legacy fixture above
  # remains unchanged). The full four spells fit all three viewport sizes.
  var expanded=magician();var f=expanded[34].invocation;f.recharge=2
  f.options.invokerTide={"cost":55,"radius":4,"duration":180,"water":true,"blocked":""}
  f.options.invokerMend={"cost":50,"radius":3,"duration":0,"water":false,"blocked":""}
  buttons=await draw(g,expanded);check(buttons.size()==5,"Four-spell card or cancel missing")
  g.sent.clear();var tide=buttons.filter(func(b):return b[1][1]=="invokerTide");var mend=buttons.filter(func(b):return b[1][1]=="invokerMend")
  if tide.size()==1 and mend.size()==1:
   click(g,tide[0]);field(g,Vector2(99,100));check(g.sent.is_empty() and g.intent=="invokerTide","Tidemirror accepted land")
   g.vis.terrain.set_pixel(99,100,Color.BLACK);field(g,Vector2(99,100));check(g.sent.size()==1 and g.sent[0].data==expected("invokerTide",2,"up",9900,10000),"Water cast packet wrong")
   click(g,mend[0]);field(g,Vector2(99,100));check(g.sent.size()==1,"Mending accepted water")
   g.vis.terrain.set_pixel(99,100,Color.WHITE);field(g,Vector2(99,100));check(g.sent.size()==2 and g.sent.back().data==expected("invokerMend",2,"up",9900,10000),"Mending target packet wrong")
  else:check(false,"New spell buttons absent")
  var archive=campus(true,0);archive[34].sanctuary.archive={"installed":false,"active":false,"left":0,"total":250,"cost":[0,90,60,0,180],"blocked":"","cancel":"Unavailable"}
  buttons=await draw(g,archive);var buy=buttons.filter(func(b):return b[1][1]=="sanctuaryArchive");g.sent.clear()
  check(buy.size()==1,"Archive missing at completed Sanctuary")
  if buy:click(g,buy[0]);check(g.sent.size()==1 and g.sent.back().data==expected("sanctuaryArchive",1),"Archive packet wrong")
  archive[34].sanctuary.archive.left=120;archive[34].sanctuary.archive.installed=true;archive[34].sanctuary.archive.blocked="Researching";archive[34].sanctuary.archive.cancel=""
  buttons=await draw(g,archive);var cancel=buttons.filter(func(b):return b[1][1]=="sanctuaryArchiveCancel")
  if cancel:click(g,cancel[0]);check(g.sent.size()==2 and g.sent.back().data==expected("sanctuaryArchiveCancel",1),"Archive cancel packet wrong")
  else:check(false,"Archive cancel missing")
  # Actual local University card: normal paid research controls coexist with
  # its magical service, with prerequisite locks and no implicit queue.
  if g.db.types.has("sitePlanning"):
   g.session.municipalWorks=true;g.state.locks={"prefabrication":"Research Site Planning at University","buildingCare":"Research Site Planning at University"};g.state.tech={}
   var study=campus(true,0);study[17]=["tools","sitePlanning","prefabrication","buildingCare","invoker"]
   await draw(g,study);var first=g.deck.buttons.filter(func(b):return b[1]==["do","sitePlanning"]);var second=g.deck.buttons.filter(func(b):return b[1]==["do","prefabrication"]);var care=g.deck.buttons.filter(func(b):return b[1]==["do","buildingCare"])
   check(first.size()==1 and second.size()==1 and care.size()==1,"Actual University omitted Municipal research control")
   g.sent.clear()
   if first and second and care:
    click(g,second[0]);click(g,care[0]);check(g.sent.is_empty(),"Locked research sent")
    click(g,first[0]);check(g.sent.size()==1 and g.sent.back().data==expected("sitePlanning",1,"train"),"Ordinary paid Municipal research packet wrong")
   g.session.municipalWorks=false;g.state.locks={};g.state.tech={}
  # Real native Market special card and generic Naval Yard paid research.
  if g.db.types.has("roadFreight") and g.db.types.has("oceanManifests"):
   g.session.freightResearch=true;g.state.era=1;g.state.locks={"oceanManifests":"Advance to Modern Day at headquarters"};g.state.tech={};g.state.market={"lot":100,"buy":[100,200,300,400],"sell":[90,180,270,360],"trend":[100,200,300,400],"reserve":[0,0,0,0],"restock":[0,0,0,0],"cashFloor":0}
   var market=row(20,"market");market[17]=["trade","roadFreight"];await draw(g,market);var road=g.deck.buttons.filter(func(b):return b[1]==["do","roadFreight"]);g.sent.clear()
   check(road.size()==1 and g.deck.buttons.any(func(b):return b[1]==["do","buy0"]) and g.deck.buttons.any(func(b):return b[1]==["do","trade"]),"Road study displaced Market controls")
   if road:click(g,road[0]);check(g.sent.size()==1 and g.sent.back().data==expected("roadFreight",20,"train"),"Market paid freight research packet wrong")
   var port=row(21,"port");port[17]=["fishing","cargo","oceanManifests"];await draw(g,port);var ocean=g.deck.buttons.filter(func(b):return b[1]==["do","oceanManifests"]);check(ocean.size()==1,"Port freight research missing")
   if ocean:
    click(g,ocean[0]);check(g.sent.size()==1,"Locked ocean research sent")
    g.state.era=2;g.state.locks={};await draw(g,port);ocean=g.deck.buttons.filter(func(b):return b[1]==["do","oceanManifests"]);click(g,ocean[0]);check(g.sent.size()==2 and g.sent.back().data==expected("oceanManifests",21,"train"),"Port paid freight research packet wrong")
    g.session.freightResearch=false;click(g,ocean[0]);check(g.sent.size()==2,"Stale out-of-scope freight click sent")
   await draw(g,port);check(not g.deck.buttons.any(func(b):return b[1]==["do","oceanManifests"]),"Unsupported stale Port row displayed freight tech")
   g.state.locks={};g.state.tech={}
  # Actual CanvasItem confirmed event ring, distinct visible marker and
  # render-time stamp; no network mutation or speculative event needed.
  g.state.invocationEvents=[{"kind":"invokerStone","x":100,"y":100,"radius":4,"t":20,"end":64}]
  g.hud.queue_redraw();await process_frame;await process_frame
  g.state.erase("invocationEvents")
 # The actual confirmed event now paints detailed original textured
 # particles. One subtle ring remains an area cue, not the main artwork.
 var spy=PaintGame.new();var e={"kind":"invokerHush","x":100,"y":100,"radius":4,"t":20,"end":64}
 Paint.event(spy,e,30);check(spy.hud.rings==1 and spy.hud.textures.size()>=10,"Confirmed spell lacks detailed textured VFX")
 var prior=spy.hud.textures.duplicate()
 for kind in ["invokerStone","invokerTide","invokerMend"]:
  spy.hud=DrawSpy.new();e.kind=kind;Paint.event(spy,e,30)
  check(spy.hud.rings==1 and spy.hud.textures.size()>=10 and spy.hud.textures!=prior,"Confirmed invocation lacks distinct real stamped art")
  prior=spy.hud.textures.duplicate()
 check(Paint.spell_color("invokerTide")!=Paint.spell_color("invokerMend"),"New effect palettes indistinguishable")
 var old=spy.hud.textures.size();Paint.event(spy,e,64);check(spy.hud.textures.size()==old,"Expired spell effect still drawn")
 spy.hud=DrawSpy.new();spy.vis.throttle=true;Paint.event(spy,e,30)
 check(spy.hud.textures.size()>0 and spy.hud.textures.size()<old,"Low graphics lost core effect or failed to cap texture layers")
 # Stale/legacy/nonlocal controls and charter protection preview.
 g.size=Vector2(1024,600);var inv=magician();var buttons=await draw(g,inv);g.sent.clear();g.selected=[1];click(g,buttons[0]);check(g.sent.is_empty(),"Stale selection began targeting")
 buttons=await draw(g,inv);g.session.online=true;click(g,buttons[0]);check(not g.intent and g.sent.is_empty(),"Online target mode leaked")
 check((await draw(g,inv)).is_empty(),"Online displayed invocation controls")
 g.session.online=false;g.session.watch=true;check((await draw(g,inv)).is_empty(),"Watcher displayed invocation controls")
 g.session.watch=false;g.session.invoker=false;check((await draw(g,inv)).is_empty(),"Legacy session displayed invocation controls")
 g.session.invoker=true;check((await draw(g,magician(100.,false,1))).is_empty(),"Enemy displayed invocation controls")
 check((await draw(g,inv,2)).is_empty(),"Multi-selection displayed private invocation controls")
 await draw(g,inv);var sanctum=campus(true);sanctum[3]=105.;sanctum[4]=100.;g.units[1]=sanctum;g.state.invocationMarkers.append(1)
 check(Paint.target_reason(g,inv,"invokerHush",Vector2(100,100)).contains("Sanctuary"),"Protected circle preview missing")
 # Actual tooltip uses at most two wrapped font lines at narrow size.
 for message in ["45 Faith · 3s channel · range 8 · radius 4. Half worker labor for 12s, both sides. Sanctuary exempts.","65 Faith · 3s channel · range 8 · radius 4. Civilian completed sites lose 10% max HP, nonlethal. Both sides.","90 Timber · 60 Steel · 180 Money · 25s. Radius 8; +2 Faith/s nearby (nonstacking).","55 Faith · 3s · range 8 · water radius 4. Both sides: 18s half fishing, dock pause; cargo safe.","50 Faith · 3s · range 8 · radius 3. Mend own completed civilian sites by 10% max HP. Sanctuary exempts."]:
  check(Manual.wrap_words(message,426,g.deck.TEXT,14).size()<=2,"Spell details clip in tooltip")
 g.hud.draw.disconnect(painter);g.queue_free();await process_frame
 if failures:quit(1)
 else:print("Pass: actual 1024x600, 1600x900 and 1920x1080 Invoker/unit/charter UI, source roster, Faith and concentration, exact target/cancel/training clicks, visible confirmed VFX and sanctuary/legacy/Watch scope");quit()
func _init():run.call_deferred()
