extends SceneTree
const Deck=preload("res://command.gd")
const Card=preload("res://command_card.gd")
const Civic=preload("res://tools/initiatives_panel_test.gd")
const Keys=preload("res://hotkeys.gd")
class Game extends "res://main.gd":
 var sent=[]
 func _ready():pass
 func _process(_dt):pass
 func send(packet):sent.append(packet.duplicate(true))
 func refresh():pass
 func move_camera():pass
class MeasureDeck extends "res://command.gd":
 var lines=[]
 var panels=[]
 var icons=[]
 func _init(game):super(game)
 func icon(k,r,civ=-1,dim=false):
  icons.append([k,r,dim])
  super(k,r,civ,dim)
 func txt(s,x,y,fs=14,c=INK,w=-1,font=BOLD,align=HORIZONTAL_ALIGNMENT_LEFT):
  lines.append({"text":str(s),"x":x,"y":y,"width":w,"font":font,"size":fs})
  super(s,x,y,fs,c,w,font,align)
 func box(r,c):
  if c==Color("101c1df9"):panels.append(r)
  super(r,c)
var failures=0
func check(ok,why):
 if not ok:failures+=1;printerr(why)
func row(k,id=1,seat=0):
 var u=[];u.resize(38)
 u[0]=id;u[1]=k;u[2]=seat;u[3]=94.;u[4]=100.;u[7]=100;u[8]=100;u[9]=0;u[14]=0;u[15]="idle";u[17]=[];u[18]=[];u[19]=[];u[21]=0;u[23]=0;u[24]=[];u[27]=13;u[28]="defensive";u[29]=0;u[30]=[];u[31]="";u[32]=-1;u[33]=0;u[36]=0;u[37]=false
 return u
func make_game():
 var g=Game.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.page="game";g.size=Vector2(1024,600);g.sound=false;g.vis=Civic.Art.new();g.panel_y=174
 for name in ["town","people","armor","planes","tanks","defense","warships","fighters","ships","fleet","poses-layers","poses-aviation"]:g.vis.textures[name]=g.vis.textures.shared
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 var players=[]
 for i in 12:players.append({"name":"Nation %d"%i,"civ":i%4})
 g.session={"seat":0,"online":false,"watch":false,"civicReview":true,"players":players,"stress":false,"popLimit":500}
 g.state={"win":-1,"dead":false,"tick":20,"stock":[1000,1000,1000,1000,1000],"era":1,"tech":{},"locks":{},"pending":0,"used":8,"cap":30,"gathering":{"load":17.5,"ticks":[480,480,480]},"finances":{"gain":{}}}
 g.key_bindings=Keys.defaults()
 g.deck=MeasureDeck.new(g)
 return g
func select_(g,u):
 g.units={int(u[0]):u}
 g.selected=[int(u[0])]
 g.deck.unit=u;g.deck.group=[u]
 g.deck.producers=[u] if u[17] and g.own(u) and not u[9] else []
func action(g,k):
 for b in g.deck.buttons:
  if b[1]==["do",k]:return b
 return []
func text_(g):
 return " ".join(g.deck.lines.map(func(r):return r.text))
func draw_(g):
 g.deck.lines.clear();g.deck.panels.clear();g.deck.icons.clear()
 g.hud.queue_redraw()
 await process_frame;await process_frame
func click(g,b,shift=false):
 var e=InputEventMouseButton.new()
 e.pressed=true;e.button_index=MOUSE_BUTTON_LEFT;e.position=b[0].get_center();e.shift_pressed=shift
 g.deck.press(e)
func tooltip_check(g,k):
 var b=action(g,k)
 check(not b.is_empty(),"Missing action "+k)
 if b.is_empty():return
 g.mouse=b[0].get_center()
 await draw_(g)
 check(not g.deck.panels.is_empty(),"No hover panel drawn "+k)
 if g.deck.panels.is_empty():return
 var panel=g.deck.panels.back()
 check(Rect2(Vector2.ZERO,g.size).encloses(panel),"Tooltip outside viewport for "+k)
 for l in g.deck.lines:
  if l.x<panel.position.x+15. or l.y<panel.position.y or l.y>panel.end.y:continue
  if l.x>panel.end.x:continue
  check(l.width<=0 or l.font.get_string_size(l.text,HORIZONTAL_ALIGNMENT_LEFT,-1,l.size).x<=l.width+.1,"Clipped tooltip text: "+l.text)
func _init():run.call_deferred()
func run():
 var g=make_game()
 # Every removed caption has a real, dedicated illustrated building crop
 # in the shipped atlas; we do not remove labels from a generic fallback.
 var illustrated=["hq","home","flats","office","farm","field","lumber","mine","market","townCenter","university","oil","refinery","port","airport","runway","hospital","road","bridge"]
 var atlas=Image.new()
 check(atlas.load_webp_from_buffer(FileAccess.get_file_as_bytes("res://art/illustrated.webp"))==OK,"Actual illustrated atlas could not decode")
 var seen={}
 if not atlas.is_empty():
  for k in illustrated:
   check(g.db.types.get(k,{}).get("b",false) and Card.caption(k,Deck.BOLD,48.).is_empty(),"Current illustrated building kept a redundant caption: "+k)
   var a=g.deck.art(k,1)
   check(a[0]==Deck.ILLUSTRATED and Rect2(Vector2.ZERO,Vector2(atlas.get_size())).encloses(a[1]),"Missing dedicated building art: "+k)
   var crop=atlas.get_region(Rect2i(a[1]))
   var fingerprint=hash(crop.get_data())
   check(crop.get_size()==Vector2i(96,96) and crop.get_used_rect().has_area() and not seen.has(fingerprint),"Empty or repeated building illustration: "+k)
   seen[fingerprint]=true
 check(seen.size()==illustrated.size(),"Not all existing building illustrations were verified")
 check(Card.caption("homebase",Deck.BOLD,48.)=="HQ" and Card.caption("worker",Deck.BOLD,48.)=="Worker" and Card.caption("rally",Deck.BOLD,48.)=="Rally","Non-building control labels changed")
 # New abstract ability labels must be readable through the same concise
 # card helper that the native field uses; no action or order is issued.
 for pair in [["sanctuaryArchive","Archive"],["sanctuaryArchiveCancel","Cancel"],["invokerTide","Tide"],["invokerMend","Mend"]]:
  check(Card.caption(pair[0],Deck.BOLD,48.)==pair[1],"Missing readable deeper magic caption: "+pair[0])
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var draw=func():
  g.deck.buttons.clear();g.deck.shortcuts.clear();g.deck.hover=[];g.deck.layout();g.deck.actions()
  if g.deck.unit and g.deck.unit[1] in ["rifle","mortar","manpad"]:g.deck.stats(g.deck.unit,20,20,340.,0,true)
  if g.deck.hover:g.deck.tooltip(g.deck.hover[2])
 g.hud.draw.connect(draw)
 for size_ in [Vector2(1024,600),Vector2(1366,768),Vector2(1920,1080)]:
  root.size=Vector2i(size_);g.size=size_;g.mouse=Vector2(-1,-1)
  # The fullest barracks (France: shared troops, its own pioneer and every
  # research chain) keeps all commands on three rows inside the panel.
  var barracks=row("camp")
  var home=g.db.types.legion.only_for[0]
  barracks[17]=g.db.types.camp.train.filter(func(k):return home in g.db.types[k].get("only_for",[home]))
  select_(g,barracks);await draw_(g)
  for k in ["rifle","raider","breacher","legion","rally","demolition"]:check(not action(g,k).is_empty(),"Full barracks lost "+k)
  var tiles=g.deck.buttons.filter(func(b):return b[1][0]=="do" and b[0].position.x<283. and b[0].position.y>=size_.y-140.)
  check(tiles.size()>=16,"Full barracks shows too few commands")
  for i in tiles.size():
   check(tiles[i][0].end.x<=284. and tiles[i][0].end.y<=size_.y,"Full barracks runs off the command panel")
   for j in i:check(not tiles[i][0].intersects(tiles[j][0]),"Full barracks commands overlap")
  # Live production tooltip uses the baked gameplay roster, not a hardcoded
  # promise that riflemen shoot all aircraft. The inspected unit also shows
  # its truthful target class and the mortar's actual reload duration.
  g.state.locks={};g.state.era=1;g.state.stock.fill(1000)
  var camp=row("camp");camp[17]=["rifle","mortar","manpad"]
  select_(g,camp);await draw_(g)
  await tooltip_check(g,"rifle")
  check("not flying planes" in text_(g),"Rifle tooltip still promises all aircraft")
  await tooltip_check(g,"mortar")
  check("Slower reload and a smaller area of effect" in text_(g),"Mortar tooltip has stale balance text")
  g.mouse=Vector2(-1,-1);select_(g,row("rifle"));await draw_(g)
  check("Surface + helicopters/drones" in text_(g),"Selected rifle target class is misleading")
  # The existing formation hover is a discoverable native entry point.
  # It must explain the held gesture without issuing a game command.
  var member=row("rifle");member[36]=17
  g.mouse=Vector2(-1,-1);select_(g,member);await draw_(g)
  var packet_count=g.sent.size()
  for preset in ["line","box","staggered","flank"]:
   await tooltip_check(g,preset)
   var gesture=text_(g)
   for detail in ["one squad or multiple mobile units","Hold right-click on empty ground","selected unit to turn in place","farther = wider","inward = more rows","Shift at press queues","Esc cancels"]:
    check(detail in gesture,"Formation hover missing "+detail)
  check(g.sent.size()==packet_count,"Read-only formation hover issued an order")
  g.mouse=Vector2(-1,-1);select_(g,row("manpad"));await draw_(g)
  check("Air only" in text_(g),"Dedicated anti-air lost its target caption")
  g.mouse=Vector2(-1,-1);select_(g,row("mortar"));await draw_(g)
  check("3.0s" in text_(g),"Selected mortar has stale reload duration")
  g.mouse=Vector2(-1,-1)
  # Real worker construction commands retain grid and place/cancel path.
  select_(g,row("worker"));g.deck.page=0;await draw_(g)
  check(not action(g,"home").is_empty() and not action(g,"field").is_empty(),"Ordinary house/field commands missing")
  check(not g.deck.lines.any(func(l):return l.text in ["House","Field","Barn","Lumber","Mining","Market","Study"]),"Redundant civilian building label still covers art")
  check(g.deck.icons.any(func(a):return a[0]=="home") and g.deck.icons.any(func(a):return a[0]=="field"),"Actual native construction grid didn't draw its building icon")
  await tooltip_check(g,"home")
  check(g.deck.name_for("home") in text_(g) and "Cost:" in text_(g) and "Base work:" in text_(g) and "Hold Shift to place several" in text_(g),"Exact placement name, quote or gesture missing")
  await tooltip_check(g,"field")
  check(g.deck.name_for("field") in text_(g),"Field hover lost exact building name")
  # Airport and both legacy/unified road controls keep their art and names on hover.
  g.deck.page=1;g.mouse=Vector2(-1,-1);await draw_(g)
  check(not action(g,"airport").is_empty() and g.deck.icons.any(func(a):return a[0]=="airport") and not g.deck.lines.any(func(l):return l.text=="Airport"),"Airfield art/caption regression")
  await tooltip_check(g,"airport")
  check(g.deck.name_for("airport") in text_(g) and "Cost:" in text_(g),"Airfield hover lost exact building name or quote")
  g.deck.page=3;g.mouse=Vector2(-1,-1);await draw_(g)
  check(not action(g,"road").is_empty() and not action(g,"bridge").is_empty() and g.deck.icons.any(func(a):return a[0]=="road") and g.deck.icons.any(func(a):return a[0]=="bridge") and not g.deck.lines.any(func(l):return l.text in ["Road","Bridge"]),"Legacy road/bridge illustration or construction card changed")
  await tooltip_check(g,"road")
  check(g.deck.name_for("road") in text_(g),"Road hover lost exact building name")
  await tooltip_check(g,"bridge")
  check(g.deck.name_for("bridge") in text_(g),"Bridge hover lost exact building name")
  var prior_session=g.session.duplicate(true)
  g.session.init=true;g.session.unifiedRoads=true;g.session.localPlaytestRules={"version":1,"unifiedRoads":true}
  g.mouse=Vector2(-1,-1);await draw_(g)
  check(g.unified_roads() and not action(g,"road").is_empty() and action(g,"bridge").is_empty() and g.deck.icons.any(func(a):return a[0]=="road") and not g.deck.lines.any(func(l):return l.text=="Road"),"Unified road construction card or illustration regressed")
  await tooltip_check(g,"road")
  check(g.deck.name_for("road") in text_(g) and "Water needs expensive, slower bridge sections." in text_(g),"Unified road hover lost exact name or bridge guidance")
  g.session=prior_session
  g.deck.page=0;g.mouse=Vector2(-1,-1);await draw_(g)
  # Actual native mouse action still toggles ordinary placement.
  click(g,action(g,"home"));check(g.place=="home","House click routing changed")
  click(g,action(g,"home"));check(g.place=="","House toggle changed")
  # Current authoritative quote may contain all five resources + time + pop.
  var hall=row("hq")
  hall[17]=["worker","ind"];hall[18]=[["worker",30,1]]
  hall[34]={"repeat":{"target":25,"workers":8,"queued":1,"status":"Waiting for resources"}}
  select_(g,hall)
  g.state.researchPrices={"worker":[138,249,351,462,573]}
  g.state.stock=[100,100,100,100,100]
  g.db.types.worker.desc="A deliberately long but plausible civilian command description across several phrases: workers gather the raw materials, carry them back to the correct completed depot, and can construct ordinary buildings when you choose a blueprint. The training order waits in its own queue if an exit is blocked, so the player can review the project without losing their resources."
  g.mouse=Vector2(-1,-1);await draw_(g)
  await tooltip_check(g,"worker")
  var all=text_(g)
  for item in ["138 "+g.db.res[0],"249 "+g.db.res[1],"351 "+g.db.res[2],"462 "+g.db.res[3],"573 "+g.db.res[4],"Base work:","Population:","Selected eligible queues: 1 /","Short:","Need","Shift-click: queue up to five","without losing their resources."]:
   check(item in all,"Missing complete quote/context: "+item)
  var before=g.sent.size()
  click(g,action(g,"worker"));check(g.sent.size()==before,"Unaffordable tile sent order")
  g.state.stock.fill(1000);g.mouse=Vector2(-1,-1);await draw_(g)
  click(g,action(g,"worker"))
  check(g.sent.size()==before+1 and g.sent[-1].data.what=="worker" and g.sent[-1].data.kind=="train","Paid worker command changed")
  await tooltip_check(g,"repeatWorkers")
  check("8 workers + 1 queued" in text_(g) and "Waiting for resources" in text_(g) and "Shift-click off" in text_(g),"Repeat status/gesture not visible")
  click(g,action(g,"repeatWorkers"),true)
  check(g.sent[-1].data.target==0,"Shift repeat off changed")
  # Research button remains exactly one order, and requirement shown.
  g.state.locks.ind="Complete the required civilian facility first."
  g.mouse=Vector2(-1,-1);await draw_(g)
  await tooltip_check(g,"ind")
  check("Complete the required civilian facility first." in text_(g) and "queue one research order" in text_(g),"Research requirement or gesture missing")
  # Direct linear resource research replaces its exact live card slot.
  # Both backend orders are present initially; the full research tree is
  # deliberately unaffected by the production UI collapse.
  var refinery=row("refinery")
  refinery[17]=["extractionII","extractionIII"]
  g.state.locks={};g.state.era=2;g.state.tech={};g.state.stock.fill(1000)
  select_(g,refinery);g.mouse=Vector2(-1,-1);await draw_(g)
  var first=action(g,"extractionII")
  check(not first.is_empty() and action(g,"extractionIII").is_empty(),"Later oil research leaked into the command deck")
  var first_key=""
  for key in g.deck.shortcuts:
   if g.deck.shortcuts[key]=="extractionII":first_key=key
  refinery[18]=[["extractionII",30,1]];await draw_(g)
  check(not action(g,"extractionII").is_empty() and action(g,"extractionIII").is_empty(),"Queued research prematurely revealed its successor")
  refinery[18]=[];refinery[17]=["extractionIII"];g.state.tech.extractionII=true;await draw_(g)
  var second=action(g,"extractionIII")
  check(not second.is_empty() and not first.is_empty() and second[0]==first[0] and g.deck.shortcuts.get(first_key)=="extractionIII" and action(g,"extractionII").is_empty(),"Smart Pumps did not replace Pump Controls in the same card and hotkey")
  if not second.is_empty():
   var count_before=g.sent.size();click(g,second)
   check(g.sent.size()==count_before+1 and g.sent[-1].data.kind=="train" and g.sent[-1].data.what=="extractionIII","Successor card did not queue exact research")
  refinery[17]=[];g.state.tech.extractionIII=true;await draw_(g)
  check(action(g,"extractionII").is_empty() and action(g,"extractionIII").is_empty(),"Completed chain remained as an active slot")
  # A non-adjacent successor keeps its original root's position relative
  # to an unrelated command even when the root drops out of the packet.
  var original_train=g.db.types.refinery.train
  g.db.types.refinery.train=["extractionII","tools","extractionIII"]
  refinery[17]=["extractionII","tools","extractionIII"];g.state.tech={}
  check(g.deck.production_slots(refinery)==["extractionII","tools"],"Linear chain changed an unrelated card")
  refinery[17]=["tools","extractionIII"];g.state.tech.extractionII=true
  check(g.deck.production_slots(refinery)==["extractionIII","tools"],"Non-adjacent successor moved to the end")
  g.db.types.refinery.train=original_train
  # Branching research remains discoverable; neither child is a replacement.
  var university=row("university")
  university[17]=["tools","sitePlanning","prefabrication","buildingCare"]
  select_(g,university);g.session.municipalWorks=true;g.state.tech={};await draw_(g)
  for key in ["tools","sitePlanning","prefabrication","buildingCare"]:check(not action(g,key).is_empty(),"Branching research disappeared: "+key)
  g.state.era=1;g.state.tech={};g.state.locks={}
  # Market quote and affordability are presentation-only, no fake locked action.
  var market=row("market");select_(g,market)
  g.state.stock=[50,100,100,100,100]
  g.state.market={"lot":100,"buy":[123,124,125,126],"sell":[80,81,82,83]}
  g.mouse=Vector2(-1,-1);await draw_(g)
  await tooltip_check(g,"buy0")
  check("Buy 100 food for 123 Money" in text_(g) and "Need 23 more Money for one lot." in text_(g) and "five lots" in text_(g),"Live market quote or first-lot blocker missing")
  await tooltip_check(g,"sell0")
  check("Need 50 more "+g.db.res[0]+" for one lot." in text_(g),"Sell lot stock blocker missing")
  # No-selection navigation includes actual current rebind and existing F alias.
  g.units={};g.selected=[];g.deck.unit=null;g.deck.group=[];g.deck.producers=[]
  g.key_bindings.production=[KEY_J,Keys.ALT]
  g.mouse=Vector2(-1,-1);await draw_(g)
  await tooltip_check(g,"production")
  check("Alt+J" in text_(g) and "Grid alias: F" in text_(g) and "Shift+Alt+J" in text_(g),"Configured navigation or actual alias missing")
  check(g.deck.shortcuts.get("F")=="production","Grid alias remapped")
  # Read-only foreign/Watch retains no command-card mutation.
  select_(g,row("market",1,1));g.mouse=Vector2(-1,-1);await draw_(g)
  check(action(g,"buy0").is_empty(),"Foreign market exposes order")
  g.session.watch=true;g.mouse=Vector2(-1,-1);await draw_(g)
  check(action(g,"buy0").is_empty(),"Watch exposes market order")
  g.session.watch=false
  g.state.locks.clear()
 g.hud.draw.disconnect(draw);g.queue_free();await process_frame
 if failures:quit(1)
 else:print("Pass: 19 distinct illustrated building crops without redundant captions, three-size exact native command grid and legacy/unified road cards, long measured descriptions/quotes/requirements, true queue and market costs, civilian placements and training, repeat modifier, configured navigation, same-slot linear research, branching research, 12-seat ownership/Watch isolation");quit(0)
