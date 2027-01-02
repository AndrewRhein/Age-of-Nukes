extends RefCounted
const LeaderProfiles=preload("res://leader_profiles.gd")
const InvokerPaint=preload("res://invoker_paint.gd")
const MagicIcons=preload("res://magic_icons.gd")
const CommandCard=preload("res://command_card.gd")
const ProphetPaint=preload("res://prophet_paint.gd")
const FantasyVFX=preload("res://fantasy_vfx.gd")
const EconomyNeeds=preload("res://economy_needs.gd")
# Shared draw and hit-test layout for the desktop command panel.
const TITLE=preload("res://ui/LiberationSerif-Bold.ttf")
const BOLD=preload("res://ui/OpenSans-Semibold.ttf")
const TEXT=preload("res://ui/OpenSans-Regular.ttf")
const INK=Color("30271d")
const FAINT=Color("64543e")
const GOLD=Color("efcf91")
const BRASS=Color("a28a5c")
const BLACK=Color("0e1517")
const IVORY=Color("f4ecda")
const Hotkeys=preload("res://hotkeys.gd")
const HealthDisplay=preload("res://health_display.gd")
const WildlifeInfo=preload("res://wildlife_info.gd")
const GREEN=Color("6dbf52")
const RED=Color("a33023")
const OUT=Color("ffc080")
const CATEGORIES=["Economy","Military","Defense","Infrastructure"]
const STANCES=["aggressive","defensive","stand","passive"]
const SHAPES=["line","box","staggered","flank"]
const CIVIC_POWERS=["civicRelief","civicSettlers","civicRenewal"]
const CIVILIAN_PRODUCTION=["worker","trade","cargo","fishing"]
const CIVILIAN_PRODUCER_MISSING="Select a completed own producer that offers this order."
const BULK_RECRUITMENT_ORDERS=25
const RECRUIT_TARGETS=[0,10,25,50,100]
const DISTRICT_CHOICES=["districtHousing","districtExchange"]
const DISTRICT_ORDERS=["districtHousing","districtExchange","districtCancel"]
const ANNEX_CHOICES=["annexFood","annexTimber","annexSteel"]
const ANNEX_ORDERS=["annexFood","annexTimber","annexSteel","annexCancel"]
const ANNEX_NAMES={"annexFood":"Food depot annex","annexTimber":"Timber depot annex","annexSteel":"Steel depot annex","annexCancel":"Cancel depot annex"}
const ORDER_NAMES={"buildPriority":"Construction priority","repeatWorkers":"Repeat worker recruitment","communityWorkday":"Community Workday","districtHousing":"Residential wing","districtExchange":"Exchange wing","districtCancel":"Cancel wing","civicRelief":"Civilian relief","civicSettlers":"Invite workers","civicRenewal":"Municipal renewal","airstrike":"Bomber strike","designate":"Target missile","confirmStrike":"Launch missile","disarm":"Clear target","reloadSilo":"Rearm silo","dive":"Dive","surface":"Surface","bombard":"Attack ground","layMine":"Lay sea mine","aggressive":"Aggressive","defensive":"Defensive","stand":"Stand ground","passive":"No attack","guardUnit":"Guard","follow":"Follow","patrol":"Patrol","unload":"Unload","line":"Line","box":"Box","staggered":"Staggered","flank":"Flank","engineering":"Field construction","orders":"Return to orders","vision":"Sight and range","demolition":"Demolish","lock":"Lock gate","unlock":"Unlock gate","standDown":"Stand down"}
const ORDER_INFO={"buildPriority":"Prefer this nearby site after building. Queues and harvesting come first. No reassignment or speed boost.","repeatWorkers":"Off / 10 / 25 / 50 / 100 workers across your economy. Paid, idle site, open exit. Shift-click off.","communityWorkday":"Own workers within 7 tiles: +50% civilian construction for 20s. Pauses if hero is not resting. 150s cooldown.","districtHousing":"+16 population, +60 Money/min; supports offices like two homes.","districtExchange":"Every 10 genuine worker resources delivered here earns 1 Money.","districtCancel":"Cancel this service and return its paid supplies before opening.","civicRelief":"2 civic credits • 140 Food and 100 Timber • 90s cooldown.","civicSettlers":"1–3 credits • up to 3 workers via normal exits • 120s cooldown.","civicRenewal":"3 credits • restore up to 25% health to the 4 most damaged completed civilian sites (housing, markets, resource camps, universities) • 150s cooldown.","airstrike":"Choose a point; hero moves into personal sight if needed. Recharges in 45 seconds.","standDown":"Stop sending planes out. Planes in the hangar stay there; planes already flying finish, come home and stay. Launch again with Send.","lock":"Keep the door shut. Nobody gets in or out, your own units and allies included.","unlock":"Let your units and allies through again.","sortie":"Right-click a destination or target. Every plane based here attack-moves there; planes in the hangar take off in turn.","sortieFighters":"Right-click a destination or target for this field's fighters and strike fighters.","sortieBombers":"Right-click a destination or target for this field's bombers and ground attack aircraft.","designate":"Click a strike point. A separate confirmation is required.","confirmStrike":"First use gives you eight minutes to win or be eliminated, even if intercepted. Friendly fire applies.","disarm":"Clear the designated strike point.","reloadSilo":"1800 steel, 1300 oil, 4000 Money. Takes 60 seconds.","dive":"Submerge for up to 30 seconds. Attacking reveals your position.","surface":"Surface to recharge. Firing is unavailable until ready.","bombard":"Choose a point to shell until ordered to stop. Moving targets can dodge.","layMine":"35 steel, 15 Money. Click the water where the ship should leave a mine; hold Shift for more. It explodes against enemy hulls, and ships that come close can shoot it.","aggressive":"Close with enemies inside sight range and engage.","defensive":"Intercept nearby enemies, then return to your post.","stand":"Hold a choke point. Stationary units block gates and bridges and fire within range.","passive":"Only fire on an explicit attack order.","guardUnit":"Choose a friendly unit to protect.","follow":"Trail a friendly unit without initiating combat.","patrol":"Choose an endpoint to patrol from the current position.","unload":"Release passengers onto nearby open ground.","line":"Re-form the selection in broad ranks where it stands. Units keep their formation for later moves; Line is the default.","box":"Re-form the selection in compact ranks where it stands and keep Box for later moves.","staggered":"Re-form with wider spacing between ranks to reduce area damage, and keep it for later moves.","flank":"Re-form in left and right wings where they stand, and keep it for later moves.","engineering":"Build defenses and field infrastructure.","orders":"Return to combat commands.","vision":"Show selected unit sight in white and attack range in gold. Toggle with O.","demolition":"Destroy this structure. An unstarted plan is refunded. Delete removes one selected unit or building; hold it to keep deleting."}
const BADGES={"airstrike":"2×","operator":"FPV","designate":"AIM","confirmStrike":"FIRE","disarm":"OFF","reloadSilo":"ARM","lightTank":"LT","tank":"MB","heavyTank":"HT","destroyer":"TD","garage":"VEH","works":"ART","mill":"TNK","lift":"LFT","carrier":"CV","frigate":"FF","drone":"ISR","layMine":"MINE","superTank":"SHT","superArty":"SHA","heavyBomber":"HB","shahed":"HD","kamikaze":"KMZ","strikeDrone":"ATK","aa":"AA","sam":"SAM","samSite":"SAM","mg":"MG","mlrs":"MRL","special":"SF","scout":"REC","apc":"APC","bradley":"IFV","lav":"LAV","humvee":"REC","sub":"SS","missileSub":"MS","bomber":"B","airlift":"TR","awacs":"AEW","manpad":"AA","rocket":"AT","cas":"CAS","fighter":"F","jet":"ST","sniper":"SN","mortar":"MO","engineer":"EN","guard":"G","repair":"R","watch":"W","bunker":"MG","atGun":"AT","flak":"AA","coastal":"SEA","fort":"HQ","gate":"GT","reinforced":"R","bridge":"BR","road":"RD","runway":"RW","fishing":"F","cargo":"C","truck":"TR","trade":"$","lookout":"OBS","outpost":"OP","farm":"B","lumber":"L","mine":"M","market":"$","heliport":"H","academy":"AC","research":"RC","droneBase":"UAV","shipyard":"ADV","hospital":"+","tender":"+","recovery":"+","medic":"+","fieldRepair":"+","radar":"RAD","power":"P","refinery":"RF","townCenter":"TC","flamer":"FL","flameTank":"FT","guardUnit":"G","follow":"F","patrol":"P","unload":"OUT"}
# The illustrated atlas is ordered by stable command and roster IDs.
# Keep placement ghosts on the actual model art, even for buildings with icons.
const ILLUSTRATED=preload("res://art/illustrated.webp")
const INVOKER_FACE=preload("res://art/invoker_portrait.webp")
const HERO_FACES=preload("res://art/hero_portraits.webp")
const FACE_SIZE=96
const FACE_COLUMNS=8
const CELL=96
const ICON_ROWS=[
 # "depot" keeps the slot of the warehouse, which is now part of the market.
 "hq home flats office farm field lumber mine oil refinery depot market dock university power",
 "hospital camp academy garage mill works airport heliport droneBase port shipyard armory research repair lookout",
 "guard bunker atGun flak samSite coastal lab wall reinforced gate fort silo pipe road bridge",
 "runway outpost fieldRepair construction demolition worker trade fishing cargo truck rifle mg rocket manpad sniper",
 "mortar medic engineer scout operator special humvee lav apc bradley lightTank tank heavyTank destroyer arty",
 "mlrs aa sam radar recovery drone fpv strikeDrone apache lift fighter jet cas bomber airlift",
 "awacs boat landing corvette frigate ship cruiser battleship sub missileSub carrier tender food timber steel",
 "petroleum money population clock fish guns armorTech tools sensors ind avi agricultureII agricultureIII forestryII forestryIII",
 "miningII miningIII extractionII extractionIII tradeRoute attack stop rally patrol follow guardUnit unload bombard vision engineering",
 "aggressive defensive stand passive orders designate confirmStrike disarm reloadSilo dive surface workers idle army center",
 "map homebase production next inspect clear townCenter flamer flameTank move gather build fix board garrison",
 "heal refuel return cancel queue pause play speed settings chat line box staggered flank waypoint",
 "warning victory defeat peace war supply powerGrid sightRange damageRate hitpoints armor speedStat range attackRate cargoLoad",
 "blocked noPower lowFuel researchDone upgrade save load exit sound mute conquest skirmish multiplayer solo frontline",
 "host join ready random nation foodDepot oilReserve cashIncome incomingMissile radiation rank1 rank2 rank3 veteran elite",
 "dog lock unlock"
]
# Existing numbered HUD symbols. Empty slots keep their original artwork.
const SYMBOLS=[
 "food","timber","steel","petroleum","population","foodDepot","","","","damageRate",
 "workers","speedStat","stop","rally","vision","homebase","production","airport","guns","cargoLoad",
 "clock","heal","range","army","elite","money"
]
var illustrations={}
var engineering=false
const KEYS="QWERTASDYJZCVKNMU"
const MARK={"airstrike":9,"standDown":12,"fish":0,"lock":21,"unlock":13,"designate":9,"confirmStrike":3,"disarm":12,"reloadSilo":14,"dive":3,"surface":14,"bombard":9,"layMine":3,"aggressive":9,"defensive":21,"stand":22,"passive":12,"guardUnit":23,"follow":4,"patrol":11,"unload":13,"engineering":10,"orders":9,"vision":14,"armorTech":21,"sensors":14,"hq":15,"army":23,"workers":10,"idle":14,"attack":9,"stop":12,"rally":13,"center":11,"map":11,"guns":18,"tools":19,"ind":16,"avi":17,"homebase":15,"production":16,"trade":5,"next":24,"inspect":14,"clear":12}
const NAMES={"fish":"Fish here","army":"Select army","workers":"Select workers","idle":"Next idle worker","attack":"Attack-move","stop":"Stop","rally":"Set rally point","center":"Center selection","homebase":"Town Center / Capital","map":"Map filter","production":"Next producer","clear":"Clear selection"}
const HINTS={"fish":"Gather 2 Food per second here. Move or stop to end fishing.","army":"Select every military unit on your side.","workers":"Select every worker.","idle":"Jump to the next available worker.","attack":"Click a destination to advance and engage enemies.","stop":"Halt the selected units.","rally":"Click a destination for newly trained units. Right-clicking terrain also sets a rally point.","center":"Move the camera to this selection.","homebase":"Find your capital or a completed town center.","map":"Cycle between all, military and economy views.","production":"F8 cycles projects. Shift-click or Shift+F8 locates waiting queues. Ctrl+F8 locates idle facilities.","clear":"Deselect the current group."}
var g
var h
var db
var tex
var plate
var paper
var x0=0.
var x1=0.
var top=0.
var buttons=[]
var hover=[]
var shortcuts={}
var own=[]
var hero_snapshot=null
var hero_seat=-1
var prophet_ids=[]
var prophet_strip_page=0
var production=[]
var construction=[]
var installations=[]
var idle=[]
var stalled=[]
var troops=[]
var staff=[]
var faction=1
var mode=0
const SCORE_HEADER=24.
const SCORE_ROW=18.
var scores_open=true
var tree_open=false
var research_browser:Control
var branch=2
var last_branch=2
var first_row=0
var max_row=0
var page=0
var prophet_page=0
var last_group=""
var roster_page=0
var last_idle=0
var last_stalled=0
var last_gap=-1
var last_prod=0
var last_waiting_prod=0
var last_idle_prod=0
var unit
var group=[]
var squad_totals={}
var shape="line"
var owner=0
var map_center
var scale_x:float
var scale_y:float
var map_shape=PackedVector2Array()
# Consecutive markers of equal width can share a draw call. Keep the
# original order when armies overlap, including each HQ's gold outline.
class MarkerBatch:
 var width:float
 var lines:=PackedVector2Array()
 var colors:=PackedColorArray()
 var outline:=Rect2()
 var half_line:Vector2
 func _init(w):
  width=w
  half_line=Vector2(width*.5,0.)
 func add(p:Vector2,tint:Color):
  lines.append(p-half_line)
  lines.append(p+half_line)
  colors.append(tint)

var marker_batches=[]
var marker_center=null
var marker_mode=-1
var marker_edge=0
# Exact accepted source of the cached ordered dots, never simulation state.
var marker_source:Dictionary={}
var marker_seat=-1
var marker_palette=[]
var marker_reusable=false
var supply_center=null
var supply_edge=0
var supply_revision=-1
var supply_sight_id=0
var supply_tiles:=PackedInt32Array()
var supply_known:=PackedByteArray()
var supply_lines=PackedVector2Array()
var supply_colors=PackedColorArray()
var round_trip=0
var viewed=""
var tip=[]
var active_actions=[]
var selection_tag=""
var producers=[]
var market_queue_site=0
var market_cancels={}
var structures=[]
var chosen=[]
var icon_cache={}
var launches={}
var last_tick=-1
var local_notice=""
var until=0
var generation=-1
var totals=[0,0,0,0]
var hauling=[0,0,0]
var held=[[],[],[]]

func _init(game):
 g=game
 h=g.hud
 db=g.db
 tex=g.vis.textures
 for y in ICON_ROWS.size():
  var row=ICON_ROWS[y].split(" ")
  for x in row.size():
   illustrations[row[x]]=[ILLUSTRATED,Rect2(x*CELL,y*CELL,CELL,CELL)]
 var rng=RandomNumberGenerator.new()
 rng.seed=387
 var noise=FastNoiseLite.new()
 noise.seed=556
 noise.frequency=.032
 var p=Image.create_empty(768,176,false,Image.FORMAT_RGB8)
 var m=Image.create_empty(320,176,false,Image.FORMAT_RGB8)
 for y in 176:
  for x in 768:
   var v=noise.get_noise_2d(x,y)
   var edge=exp(-minf(minf(x,767-x)*.48,minf(y,175-y))*.119)
   var fiber=rng.randf_range(-.023,.023)
   var shade=v*.065+fiber-.23*edge
   var c=Color(.924+shade,.849+shade,.686+shade)
   if absf(fposmod(v*5.,1.)-.5)<.038:c=c.darkened(.024)
   p.set_pixel(x,y,c)
   if x<320:
    var metal=.025*cos(y*.036)+v*.037+fiber*.58+(.011 if (x+y)%4==0 else 0.)-.08*edge
    m.set_pixel(x,y,Color(.124+metal,.169+metal,.171+metal))
 paper=ImageTexture.create_from_image(p)
 plate=ImageTexture.create_from_image(m)
 reset()

func reset():
 launches.clear()
 map_shape.clear()
 marker_batches.clear()
 marker_center=null
 invalidate_marker_source()
 supply_center=null
 supply_revision=-1
 supply_sight_id=0
 supply_tiles.clear()
 supply_known.clear()
 supply_lines.clear()
 supply_colors.clear()
 close_research_browser()
 tree_open=false
 branch=2
 last_branch=2
 page=0
 engineering=false
 buttons=[]
 shortcuts={}
 roster_page=0
 prophet_strip_page=0
 hero_snapshot=null
 prophet_ids=[]
 mode=0
 last_tick=-1
 last_idle=0
 last_stalled=0
 last_gap=-1
 last_prod=0
 last_waiting_prod=0
 last_idle_prod=0
 market_queue_site=0
 market_cancels.clear()
 selection_tag=""
 until=0

func box(r,c):
 h.draw_rect(r,c)
func rect(x,y,w,t,c):
 box(Rect2(x,y,w,t),c)
func border(r,c):
 h.draw_rect(r,c,false,1.)
func line(x,y,x2,y2,c):
 h.draw_line(Vector2(x,y),Vector2(x2,y2),c,1.)
func txt(s,x,y,fs=14,c=INK,w=-1,font=BOLD,align=HORIZONTAL_ALIGNMENT_LEFT):
 s=str(s)
 if w>0 and font.get_string_size(s,HORIZONTAL_ALIGNMENT_LEFT,-1,fs).x>w:
  while fs>11 and font.get_string_size(s,HORIZONTAL_ALIGNMENT_LEFT,-1,fs).x>w:fs-=1
  if font.get_string_size(s,HORIZONTAL_ALIGNMENT_LEFT,-1,fs).x>w:
   while s.length()>1 and font.get_string_size(s+"…",HORIZONTAL_ALIGNMENT_LEFT,-1,fs).x>w:s=s.left(-1)
   s+="…"
 h.draw_string(font,Vector2(round(x),round(y)),s,align,w,fs,c)
func right(s,x,y,w,fs=13,c=INK):
 txt(s,x,y,fs,c,w,BOLD,HORIZONTAL_ALIGNMENT_RIGHT)
func center(s,x,y,w,fs=13,c=INK):
 txt(s,x,y,fs,c,w,BOLD,HORIZONTAL_ALIGNMENT_CENTER)
func bar(r,v,base=Color("602d21"),fill=GREEN):
 box(r,BLACK)
 var inner=r.grow(-1)
 box(inner,base)
 inner.size.x=floor(inner.size.x*clampf(v,0.,1.))
 if inner.size.x>0:
  box(inner,fill)
  rect(inner.position.x,inner.position.y,inner.size.x,1,fill.lightened(.25))
func health_bar(r,v,base=Color("602d21"),fill=GREEN):
 if g.get("high_contrast_health")==true:
  bar(r,v,HealthDisplay.EMPTY,HealthDisplay.FILL)
 else:bar(r,v,base,fill)
func pressable(r,cmd,info,enabled=true):
 buttons.append([r,cmd,info,enabled])
 if r.has_point(g.mouse):
  hover=buttons.back()
  return true
 return false
func frame(r,highlight=false,active=false):
 box(r,Color("10181a"))
 border(r,Color("070e12"))
 border(r.grow(-1),GOLD if highlight or active else Color("99825a"))
 box(r.grow(-3),Color("655536") if active else Color("3b524e") if highlight else Color("26363a"))
 rect(r.position.x+3,r.position.y+3,r.size.x-6,1,Color("ffffff29"))
 rect(r.position.x+3,r.end.y-4,r.size.x-6,1,Color("00000056"))
func symbol(idx,r,alpha=1.):
 var key=idx if idx is String else SYMBOLS[idx]
 if illustrations.has(key):
  h.draw_texture_rect_region(ILLUSTRATED,r,illustrations[key][1],Color(1,1,1,alpha))
  return
 if idx is String:idx=MARK.get(idx,24)
 if idx==25:
  center("$",r.position.x,r.get_center().y+7,r.size.x,21,Color(GOLD,alpha))
  return
 h.draw_texture_rect_region(tex.icons,r,Rect2(idx%5*96,int(idx/5)*96,96,96),Color(1,1,1,alpha))
func shared_tile(tile,sheet="shared"):
 return [tex[sheet],Rect2(tile%16*256,floori(tile/16.)*256,256,256)]
const GOODS=["food","timber","steel","petroleum"]
# A viewed unit can belong to a different seat from the local recruiter.
func profile_art(k,seat):
 if k=="invoker":return [INVOKER_FACE,Rect2(Vector2.ZERO,INVOKER_FACE.get_size())]
 var number=226
 if k=="president":
  if not db.get("catalog",{}).has("president"):return []
  if g.vis.has_method("seat_hero"):number=int(g.vis.seat_hero(seat).get("heroModel",-1))
 elif k!="prophet":return []
 if LeaderProfiles.has_id(number):return [LeaderProfiles.SHEET,LeaderProfiles.region(number)]
 if LeaderProfiles.Invented.has_id(number):return [LeaderProfiles.Invented.portrait(number),Rect2(0,0,LeaderProfiles.Invented.SIZE,LeaderProfiles.Invented.SIZE)]
 var region=hero_face_region(number)
 return [HERO_FACES,region] if region.has_area() else []

func art(k,civ):
 if k in ["president","prophet","invoker"]:
  var face=profile_art(k,owner)
  if face:return face
 if k=="layMine":return model_art("seaMine",civ)
 if k.begins_with("buy") or k.begins_with("sell"):return illustrations[GOODS[int(k[-1])]]
 var key=db.types.get(k,{}).get("line",k)
 if illustrations.has(key):return illustrations[key]
 return model_art(k,civ)

func model_art(k,civ):
 if db.types.get(k,{}).get("municipal",false) or db.types.get(k,{}).get("freightResearch",false):return model_art("tools",civ)
 if db.types.get(k,{}).has("program"):
  return [tex.icons,Rect2(db.types[k].resource*96,0,96,96)]
 if db.types.get(k,{}).has("line"):k=db.types[k].line
 var model=g.vis.model_for(k,faction if civ<0 else civ,owner)
 if model and model.get("kit",false):return shared_tile(int(model.portrait),model.get("shared","shared"))
 k=db.types.get(k,{}).get("art",k)
 civ=1
 var key=k+str(civ)
 if icon_cache.has(key):return icon_cache[key]
 var d=db.types.get(k,{})
 var a=[]
 if d.get("b",false):
  a=["town",int(d.img),4,4]
 elif k in ["worker","medic","rifle","rocket"]:
  a=["people",0 if k=="worker" else 17 if k=="rocket" else 15 if k=="rifle" else 12,6,4]
 elif k in MARK:
  a=["icons",MARK[k],5,5]
 else:
  a={"tank":["tanks",civ*5+1,5,4],"aa":["defense",civ*5+1,5,4],"arty":["armor",11,5,3],"ship":["warships",civ*5+1,5,4],"jet":["fighters",maxi(0,civ-1)*5+1,5,3],"boat":["ships",1,5,3],"cruiser":["fleet",1,5,3],"bomber":["planes",11,5,3],"humvee":["armor",6,5,3],"bradley":["armor",1,5,3],"apache":["poses-layers",0,16,40]}.get(k,["icons",24,5,5])
  if k=="jet" and civ==1:a=["planes",1,5,3]
 var texture=tex[a[0]]
 var dims=texture.get_size()/Vector2(a[2],a[3])
 var region=Rect2(Vector2(a[1]%a[2],int(a[1]/a[2]))*dims,dims)
 if k in ["worker","medic","rifle","rocket"]:
  region.position+=Vector2(52,14)
  region.size=Vector2(162,162)
 elif k=="apache":
  texture=tex["poses-aviation"]
  region=Rect2(0,6*120,160,120)
 elif not d.get("b",false) and a[0]!="icons":
  region=region.grow(-dims.x*.058)
 icon_cache[key]=[texture,region]
 return icon_cache[key]

# Airfield launch buttons draw the aircraft they send, tagged with the group.
# They reuse the aircraft illustrations, so they carry their own names.
const LAYERS=["boat","corvette","frigate","tender"]
const SORTIES={"sortie":["jet","ALL","Send all aircraft"],"sortieFighters":["fighter","FTR","Send fighters"],"sortieBombers":["bomber","BMB","Send bombers"]}
# Objective markers show only the location and seat from the public clock.
static func wonder_star(canvas,point,radius,tint):
 var points=PackedVector2Array()
 for j in 10:
  points.append(point+Vector2.UP.rotated(j*TAU/10.)*radius*(1. if j%2==0 else .46))
 canvas.draw_circle(point,radius+2,BLACK)
 canvas.draw_circle(point,radius,tint)
 canvas.draw_colored_polygon(points,GOLD)

func icon(k,r,civ=-1,dim=false):
 if k in ["prophetPage","prophetSurge"] or FantasyVFX.id_from_order(k)!="":
  ProphetPaint.icon(h,k,r,dim)
  return
 if k in InvokerPaint.ORDERS:
  MagicIcons.command(h,k,r,dim)
  return
 if k=="buildPriority":
  icon("construction",r,civ,dim)
  var active=bool(unit[37]) if unit and unit.size()>37 else false
  rect(r.end.x-43,r.position.y+1,43,13,Color("183a3eea"))
  center("PRIO "+("ON" if active else "OFF"),r.end.x-43,r.position.y+11,43,9,GOLD if active else FAINT)
  return
 if k=="repeatWorkers":
  icon("worker",r,civ,dim)
  var target=int(site_recruitment(unit).get("target",0))
  rect(r.end.x-43,r.position.y+1,43,13,Color("183a3eea"))
  center("AUTO "+(str(target) if target else "OFF"),r.end.x-43,r.position.y+11,43,9,GOLD if target else FAINT)
  return
 if k in ANNEX_ORDERS:
  if k=="annexCancel":icon("cancel",r,civ,dim)
  else:symbol(ANNEX_CHOICES.find(k),r.grow(-3),.4 if dim else 1.)
  rect(r.end.x-42,r.position.y+1,42,12,Color("183a3eea"))
  center("ANNEX",r.end.x-42,r.position.y+10,42,9,GOLD if not dim else FAINT)
  return
 if k in DISTRICT_ORDERS:
  icon({"districtHousing":"home","districtExchange":"market","districtCancel":"cancel"}[k],r,civ,dim)
  rect(r.end.x-25,r.position.y+1,25,12,Color("183a3eea"))
  center("SITE",r.end.x-25,r.position.y+10,25,9,GOLD)
  return
 if k=="communityWorkday":
  MagicIcons.command(h,k,r,dim,true)
  rect(r.end.x-20,r.position.y+1,20,12,Color("183a3eea"))
  center("+50",r.end.x-20,r.position.y+10,20,9,GOLD)
  return
 if k in CIVIC_POWERS:
  MagicIcons.command(h,k,r,dim,true)
  var tag={"civicRelief":"2 ◇","civicSettlers":"1–3 ◇","civicRenewal":"3 ◇"}[k]
  var wide=tag.length()*6+4
  rect(r.end.x-wide,r.position.y+1,wide,13,Color("183a3eea"))
  center(tag,r.end.x-wide,r.position.y+11,wide,9,GOLD)
  return
 if k=="president" and not db.get("catalog",{}).has("president"):
  var at=r.get_center()
  var s=minf(r.size.x,r.size.y)*.44
  h.draw_circle(at,s,Color("17294a"))
  h.draw_colored_polygon(PackedVector2Array([at+Vector2(-.44,-.48)*s,at+Vector2(.44,-.48)*s,at+Vector2(0,.68)*s]),IVORY)
  h.draw_colored_polygon(PackedVector2Array([at+Vector2(-.16,-.43)*s,at+Vector2(.16,-.43)*s,at+Vector2(.14,.53)*s,at+Vector2(0,.73)*s,at+Vector2(-.14,.53)*s]),Color("de3630"))
  wonder_star(h,at+Vector2(.55,-.1)*s,s*.22,GOLD)
  return
 if k=="airstrike":
  icon("heavyBomber",r,civ,dim)
  return
 if k=="wonder":
  wonder_star(h,r.get_center(),15.,FAINT if dim else Color("175477"))
  return
 if k in SORTIES:
  icon(SORTIES[k][0],r.grow(-3),civ,dim)
  var tag=SORTIES[k][1]
  var width=tag.length()*6+5
  rect(r.end.x-width,r.position.y,width,12,Color("0c171bef"))
  center(tag,r.end.x-width,r.position.y+10,width,9,GOLD)
  return
 if k.begins_with("buy") or k.begins_with("sell"):
  var ri=int(k[-1])
  var buying=k.begins_with("buy")
  h.draw_texture_rect_region(ILLUSTRATED,r.grow(-4),art(k,civ)[1],Color(.64,.64,.64,.58) if dim else Color.WHITE)
  var tag="BUY" if buying else "SELL"
  var width=tag.length()*6+5
  rect(r.end.x-width,r.position.y,width,12,Color("1d3a1ef0") if buying else Color("4a2116f0"))
  center(tag,r.end.x-width,r.position.y+10,width,9,IVORY)
  var m=g.state.get("market",{})
  if m:
   var cost=str(int(m.buy[ri] if buying else m.sell[ri]))
   var cw=cost.length()*6+6
   rect(r.end.x-cw,r.end.y-13,cw,13,Color("0a141ae6"))
   center(cost,r.end.x-cw,r.end.y-3,cw,10,GOLD)
  return
 if k in SHAPES and not illustrations.has(k):
  var data={"line":[[0,1,2,3],[0,1,2,3]],"box":[[0,1,2],[0,2],[0,1,2]],"staggered":[[0,2],[1,3],[0,2]],"flank":[[0,3],[0,3],[1,2]]}[k]
  for row in data.size():
   for col in data[row]:
    var p=r.get_center()+Vector2((col-(1 if k=="box" else 1.5))*10,(row-(data.size()-1.)*.5)*10)
    h.draw_texture_rect_region(tex.people,Rect2(p-Vector2(6,8),Vector2(13,16)),Rect2(52,526,162,189))
  return
 if civ==-1:civ=faction
 var a=art(k,civ)
 var side=minf(r.size.x,r.size.y)
 var sz=Vector2(side,side)
 if a[0]!=ILLUSTRATED and k in ["ship","cruiser","boat","tank","aa","arty","bradley","humvee","apache","jet","bomber"]:
  sz=Vector2(r.size.x,side)
 var dest=Rect2((r.get_center()-sz*.5).round(),sz)
 h.draw_texture_rect_region(a[0],dest,a[1],Color(.64,.64,.64,.58) if dim else Color.WHITE)
 var entry=db.get("types",{}).get(k,{})
 if entry.has("line") or entry.has("program") or entry.get("municipal",false) or entry.get("freightResearch",false):
  rect(r.end.x-21,r.position.y,21,15,Color("654717"))
  center("II" if db.types[k].get("tier",db.types[k].get("age",1))==1 else "III",r.end.x-21,r.position.y+12,21,11,IVORY)
 elif k in BADGES and r.size.x>=28:
  var tag=BADGES[k]
  var width=tag.length()*6+5
  rect(r.end.x-width,r.position.y,width,12,Color("0c171bef"))
  center(tag,r.end.x-width,r.position.y+10,width,9,IVORY)
 if k=="medic" and a[0]!=ILLUSTRATED:
  rect(r.end.x-13,r.position.y+6,11,4,Color("eb6651"))
  rect(r.end.x-10,r.position.y+3,4,11,Color("eb6651"))

# Common player-facing name; authoritative IDs and rules remain separate.
static func civic_center_label(k,fallback:String)->String:
 return "Town Center (Capital)" if k=="hq" else "Town Center" if k=="townCenter" else fallback

func name_for(k,civ=-1):
 if k=="prophetPage":return "Next spellbook page"
 if k=="prophetSurge":return "Dome Surge"
 var visual_id=FantasyVFX.id_from_order(k)
 if visual_id!="":return FantasyVFX.name_for(visual_id)
 if k=="president":return g.vis.seat_hero(owner).name
 if k=="wonder":return "Start Wonder"
 if k.begins_with("buy") or k.begins_with("sell"):
  var ri=int(k[-1])
  var m=g.state.get("market",{})
  var label=["food","timber","steel","oil"][ri]
  if not m:return ("Buy " if k.begins_with("buy") else "Sell ")+label
  if k.begins_with("buy"):return "Buy %d %s for %d Money"%[int(m.lot),label,int(m.buy[ri])]
  return "Sell %d %s for %d Money"%[int(m.lot),label,int(m.sell[ri])]
 if k in ANNEX_NAMES:return ANNEX_NAMES[k]
 if k in InvokerPaint.NAMES:return InvokerPaint.NAMES[k]
 if k in ORDER_NAMES:return ORDER_NAMES[k]
 if k in SORTIES:return SORTIES[k][2]
 return civic_center_label(k,db.types[k].names[faction if civ<0 else civ]) if db.types.has(k) else NAMES.get(k,k)
# Manual locate-idle intentionally includes a stopped worker holding cargo.
# Explicit Assign Idle has its own stricter no-cargo/task/route eligibility.
static func locator_alive(u)->bool:
 return u is Array and u.size()>=32 and (u[7] is int or u[7] is float) and is_finite(float(u[7])) and u[7]>0

static func locator_idle(u)->bool:
 return u is Array and u.size()>=32 and u[1]=="worker" and u[15]=="idle" and not u[31] and not u[30] and locator_alive(u)

# Field supplies have their own Workforce/Needs warning, not a route.
static func locator_stalled(u)->bool:
 if not u is Array or u.size()<32:return false
 var job=u[15]
 if job=="blocked":return u[31]!="Waiting for field supplies" and locator_alive(u)
 return (job=="build" or job=="trade") and u[31]=="Route blocked" and locator_alive(u)

# Re-read the actual current rows at action time. The rendered deck cache
# can be a packet behind while Main coalesces summary rebuilds.
func live_worker_locators(k)->Array:
 var subset=g.locator_owned_rows() if g.has_method("locator_owned_rows") else null
 var result=[]
 for u in subset if subset!=null else g.units.values():
  if (locator_idle(u) if k=="idle" else locator_stalled(u)) and g.own(u):result.append(u)
 return result

# Only the accepted snapshot path can opt into reuse. Direct/legacy callers
# still invalidate the original cache, even if their dictionary is unchanged.
func update_snapshot_data(owned_rows=null):
 var reuse=marker_reusable and marker_source_matches()
 marker_reusable=false
 update_data(owned_rows,reuse,true)

func update_data(owned_rows=null,reuse_markers=false,snapshot=false):
 # Resource geometry has its own source revision.
 if not reuse_markers:
  marker_center=null
  invalidate_marker_source()
 if not g.has_method("minimap_supply_revision"):supply_center=null
 own=[]
 staff=[]
 troops=[]
 idle=[]
 stalled=[]
 production=[]
 construction=[]
 installations=[]
 totals=[0,0,0,0]
 hauling=[0,0,0]
 held=[[],[],[]]
 var needs_collect=g.has_method("economy_needs_collecting") and g.economy_needs_collecting()
 var needs_summary=EconomyNeeds.summary() if needs_collect else {}
 # Main.own compares row[2] to this seat. On a full or dense snapshot
 # read it once for this synchronous scan. Direct callers keep their
 # own predicate, and the next refresh always reads the current seat.
 var seat=g.session.seat if needs_collect or (snapshot and owned_rows==null) else null
 var needs_owner=int(seat) if needs_collect else -1
 # The packet receiver may provide precisely ordered live owned rows.
 # Direct callers and invalid/unknown sources retain the original scan.
 for u in owned_rows if owned_rows!=null else g.units.values():
  if owned_rows==null:
   if snapshot:
    if u[2]!=seat:continue
   elif not g.own(u):continue
  own.append(u)
  if needs_collect:EconomyNeeds.add(needs_summary,u,needs_owner)
  var kind=u[1]
  var job=u[15]
  if u[9]>0:construction.append(u)
  if u[18]:production.append(u)
  if (kind=="townCenter" or kind=="farm" or kind=="lumber" or kind=="mine") and site_installation(u).get("left",0)>0:installations.append(u)
  if locator_stalled(u):stalled.append(u)
  if kind=="worker":
   staff.append(u)
   if job=="idle" and locator_idle(u):idle.append(u)
   if job!="blocked" and job!="gather" and job!="return":continue
   var r=crew_resource(u)
   if r>=0:
    if job=="blocked":held[r].append(u)
    else:
     totals[r]+=1
     if job=="return":hauling[r]+=u[21]
  elif kind!="fpv" and db.types[kind].category!="Civil" and not db.types[kind].get("b",false):troops.append(u)
 if needs_collect:g.desk.observe_needs(needs_summary)
func crew_resource(u):
 # A reassigned worker finishes hauling the previous resource first.
 if (u[15]=="return" or u[15]=="blocked") and u[21]:return int(u[22])
 return int(u[26])

# Orders that are not roster entries but can still be unavailable, with the
# reason shown in the tooltip. A submarine reports why it cannot dive.
func wonder_price():
 var plan=g.state.wonder
 return "%d Timber, %d Steel, %d Money   ·   %d min"%[plan.cost[1],plan.cost[2],plan.cost[4],int(plan.duration/600)]

func site_district(u):
 return u[34].get("district",{}) if u and u[1]=="townCenter" and u.size()>34 and u[34] is Dictionary else {}

func civic_review():
 var session=g.get("session")
 return session is Dictionary and session.get("civicReview",false)

func site_annex(u):
 if not civic_review():return {}
 var data=u[34].get("annex",{}) if u and u[1] in ["farm","lumber","mine"] and u.size()>34 and u[34] is Dictionary else {}
 return data if data is Dictionary else {}
func site_installation(u):
 # Both service types require a report. Skip the district and annex
 # lookups together on ordinary units and older snapshots.
 if not u or u.size()<=34 or not u[34] is Dictionary:return {}
 var wing=site_district(u)
 return wing if wing else site_annex(u)
func annex_available(u):
 return u and site_annex(u) and not u[9] and u[7]>0 and g.own(u) and g.session.get("depotAnnex",false) and not g.session.get("online",false) and not g.watch.on() and not g.over()
func annex_caption(u):
 var a=site_annex(u)
 if not a:return ""
 if not a.kind:return "Annex: choose one extra resource"
 var resource=db.res[int(a.resource)]
 if a.left>0:return "%s annex · %ds"%[resource,ceili(a.left*.1)]
 return "Accepts %s + %s"%[db.res[int(a.base)],resource]

func site_recruitment(u):
 if not civic_review():return {}
 return u[34].get("repeat",{}) if u and u[1] in ["hq","townCenter"] and u.size()>34 and u[34] is Dictionary else {}

func priority_available(u):
 return u and u.size()>37 and u[37] is bool and u[9]>0 and u[7]>0 and g.own(u) and not g.watch.on() and not g.state.get("dead",false) and g.state.get("win",-1)==-1

func strike_reason(u):
 if g.state.get("god",false):return str(g.state.get("hero",{}).get("strikeBlocked",""))
 return "Ready in %d seconds"%ceili(u[23]*.1) if u and u.size()>23 and u[23]>0 else ""

func order_blocked(k):
 if not civic_review() and (k in CIVIC_POWERS or k in DISTRICT_ORDERS or k in ANNEX_ORDERS or k=="repeatWorkers"):return "This civic option is disabled pending review."
 if k=="airstrike":return strike_reason(unit)
 if k=="prophetSurge":return ProphetPaint.surge_reason(g)
 if k=="prophetPage" or FantasyVFX.id_from_order(k)!="":
  if not ProphetPaint.selected(g) or group.size()!=1:return "Select your own living Prophet in Standard Solo."
  return "" if k=="prophetPage" else ProphetPaint.surge_reason(g)
 if k in InvokerPaint.ORDERS:
  var charter=k in ["sanctuaryCharter","sanctuaryCancel","sanctuaryArchive","sanctuaryArchiveCancel"]
  var current=InvokerPaint.selected(g,"university" if charter else "invoker")
  if not current or group.size()!=1 or not unit or int(unit[0])!=int(current[0]):return "Select one eligible local civilian site or Invoker."
  if charter:
   var s=InvokerPaint.sanctuary(current)
   if k in ["sanctuaryArchive","sanctuaryArchiveCancel"]:return str(s.get("archive",{}).get("cancel" if k=="sanctuaryArchiveCancel" else "blocked","Unavailable"))
   return str(s.get("cancel" if k=="sanctuaryCancel" else "blocked","Unavailable"))
  var f=InvokerPaint.faith(current)
  return str(f.get("cancel","Unavailable") if k=="invokerCancel" else f.get("options",{}).get(k,{}).get("blocked","Unavailable"))
 if k=="buildPriority":
  if group.size()!=1 or g.selected.size()!=1 or not priority_available(unit) or not g.selected.has(int(unit[0])) or not priority_available(g.units.get(int(unit[0]))):return "Select one unfinished civilian project."
 if k=="communityWorkday":
  if group.size()!=1 or not hero_card_available() or not hero_rank_for(unit):return "Select your own field hero."
  return str(g.state.hero.get("workday",{}).get("blocked","Unavailable"))
 if k=="repeatWorkers":
  if g.watch.on() or group.size()!=1 or not unit or unit[1] not in ["hq","townCenter"] or unit[9] or not g.own(unit):return "Select your completed headquarters or town center."
  if not site_recruitment(unit):return "Recruitment control unavailable."
 if k in ANNEX_ORDERS:
  if group.size()!=1 or g.selected.size()!=1 or not annex_available(unit) or not g.selected.has(int(unit[0])) or not annex_available(g.units.get(int(unit[0]))):return "Select one completed civilian resource camp."
  return str(site_annex(g.units[int(unit[0])]).get("options",{}).get(k,{}).get("blocked","Unavailable"))
 if k in DISTRICT_ORDERS:
  if g.watch.on() or group.size()!=1 or not unit or unit[1]!="townCenter" or unit[9] or not g.own(unit):return "Select your completed town center."
  return str(site_district(unit).get("options",{}).get(k,{}).get("blocked","Unavailable"))
 if k in CIVIC_POWERS:
  if g.watch.on() or group.size()!=1 or not unit or unit[1] not in ["hq","townCenter"] or unit[9] or not g.own(unit):return "Select your completed headquarters or town center."
  return str(g.state.get("civic",{}).get("powers",{}).get(k,{}).get("blocked","Unavailable"))
 if k=="demolition" and g.carries_command_tank(unit):return "Move the command tank out first."
 if k=="wonder":
  if g.watch.on() or g.selected.size()!=1 or not g.state.has("wonder") or not unit or unit[1]!="university" or unit[9] or not g.own(unit):return "Select your completed University."
  var plan=g.state.wonder
  if plan.sites.any(func(site):return site.i==g.session.seat):return "Your Wonder is already underway."
  for i in plan.cost.size():
   if g.state.stock[i]<plan.cost[i]:return "Need %d more %s"%[plan.cost[i]-g.state.stock[i],db.res[i].to_lower()]
 if k=="dive" and unit and unit.size()>34 and unit[34] is Dictionary:return str(unit[34].get("dive",""))
 return ""
func flash(s):
 local_notice=s
 until=Time.get_ticks_msec()+1550
func prices(d):
 if d.k=="road" and g.has_method("unified_roads") and g.unified_roads():return d.cost
 # The bridge quotes the followed player's exact price, including rounding.
 return g.state.get("researchPrices",{}).get(d.k,d.prices[faction])
# A kind with this nation's own numbers (engine/doctrine.mjs).
var specs={}
func spec(k,civ=-1):
 var c=faction if civ<0 else civ
 var d=db.types[k]
 if not d.has("national") or not d.national.has(str(c)):return d
 var key=k+str(c)
 if not specs.has(key):specs[key]=d.merged(d.national[str(c)],true)
 return specs[key]
func offered(k):
 if k=="fieldRepair":return false
 if db.types[k].get("municipal",false) and not g.session.get("municipalWorks",false):return false
 if db.types[k].get("freightResearch",false) and not g.session.get("freightResearch",false):return false
 var d=db.types[db.types[k].line] if db.types[k].has("line") else db.types[k]
 return not d.has("only_for") or d.only_for.any(func(c):return int(c)==faction)
# Seconds of work still to do, as a share of the whole job.
func done_share(left,k):
 return clampf(1.-left/maxf(1.,spec(k).time*10.),0.,1.)
func queue_share(slot):
 return clampf(1.-float(slot[1])/maxf(1.,float(slot[3])),0.,1.) if slot.size()>3 else done_share(slot[1],slot[0])
func squad_title(k):
 return "Rifle squad" if k=="rifle" else name_for(k)+" squad"
func queue_title(slot):
 var count=int(slot[4]) if slot.size()>4 else int(db.types[slot[0]].get("squad",1))
 return squad_title(slot[0]) if count>1 else name_for(slot[0])
# The painted card can survive a selection or snapshot update until the
# next native draw. Civilian and bulk training must use only current selected
# live own completed rows that also offered this action in that card.
func live_recruitment_producers(k):
 var eligible=[]
 if g.watch.on() or g.state.get("dead",false) or g.state.get("win",-1)!=-1:return eligible
 for old in producers:
  var id=int(old[0])
  if not id in g.selected or not old[17].has(k):continue
  var u=g.units.get(id)
  if not u or u.size()<19 or not g.own(u) or u[7]==null or u[7]<=0 or u[9] or not u[17].has(k):continue
  eligible.append(u)
 return eligible
func civilian_producers(k):
 return live_recruitment_producers(k)
# The same current eligible civilian rows drive both card and detail status.
# Freight studies are ordinary civilian economy only; leave other research unchanged.
func civilian_card_eligibility(k):
 var d=db.types.get(k,{})
 return k in CIVILIAN_PRODUCTION or d.get("tech",false) and d.get("freightResearch",false)
# Only ordinary repeatable recruitment can use the larger mouse batch.
func bulk_recruitment(k):
 if not db.types.has(k):return false
 var d=db.types[k]
 return not d.get("b",false) and not d.get("tech",false) and not d.get("magicLocal",false) and not d.get("limit",0) and k not in ["president","prophet","invoker"]

# Alternative local recruitment is still a live authority-provided card.
# Revalidate the selected completed civic rows at click/confirmation time.
func common_civic_recruitment(k):
 return k=="prophet" or k=="president" and g.has_method("hero_choice_active") and g.hero_choice_active()
func civic_recruitment_producers(k):
 if k=="prophet" and (not ProphetPaint.local(g) or g.session.has("scenarioHash") or int(g.session.get("seat",-1))!=0):return []
 return civilian_producers(k).filter(func(u):return u[1] in ["hq","townCenter"])
# Mobile game producers can change ownership, position or berth count
# between a rendered action and its click. Only a current selected
# authoritative carrier row can submit the new fighter queue request.
func carrier_producer_row(u):
 return u and u.size()>34 and u[1]=="carrier" and g.own(u) and u[7]!=null and u[7]>0 and not u[9] and u[17] is Array and u[17].has("fighter") and u[34] is Dictionary and u[34].get("planes") is Array and u[34].has("limit") and u[34].has("reserved")
func fighter_producers():
 var eligible=[]
 for old in producers:
  if old[1]!="carrier":
   eligible.append(old)
   continue
  var id=int(old[0])
  if g.watch.on() or g.state.get("dead",false) or g.state.get("win",-1)!=-1 or not id in g.selected:continue
  var u=g.units.get(id)
  if carrier_producer_row(u):eligible.append(u)
 return eligible
# Bulk uses current rows, including the carrier's authoritative berth
# report. Ordinary click keeps the existing carrier-aware selection route.
func selected_recruitment_producers(k,live_bulk):
 if not live_bulk:return fighter_producers() if k=="fighter" else producers
 var current=live_recruitment_producers(k)
 if db.types[k].get("facility","")=="airport":
  current=current.filter(func(u):return (u[1]=="airport" or k=="fighter" and carrier_producer_row(u)) and u.size()>34 and u[34] is Dictionary and u[34].get("planes") is Array and u[34].has("limit") and u[34].has("reserved"))
 return current
func blocked(k,live_bulk=false):
 if k=="fieldRepair":return "Field repair stations are no longer available for construction."
 var d=db.types[k]
 if d.get("municipal",false) and not g.session.get("municipalWorks",false) or d.get("freightResearch",false) and not g.session.get("freightResearch",false):return "Local Standard Solo/Watch only."
 if g.state.locks.has(k):return g.state.locks[k]
 if d.get("age",0)>g.state.era:return "Advance to "+db.ages[int(d.age)]+" at headquarters"
 if d.get("tech",false):
  for u in production:
   for q in u[18]:
    if q[0]==k:return "Already researching"
 var selected_producers=selected_recruitment_producers(k,live_bulk)
 if live_bulk and selected_producers.is_empty():return "Select a completed owned carrier or airfield offering fighters." if k=="fighter" else CIVILIAN_PRODUCER_MISSING
 if d.get("facility","")=="airport" and not d.get("tech",false) and producers:
  var current=selected_producers
  if k=="fighter" and current.is_empty():return "Select a completed owned carrier or airfield offering fighters."
  var bases=current.filter(func(a):return (a[1]=="airport" or k=="fighter" and a[1]=="carrier") and a.size()>34 and a[34])
  if bases and bases.all(func(a):return a[34].planes.size()+a[34].reserved>=a[34].limit):
   if bases.any(func(a):return a[1]=="carrier"):return "Carrier berths full. Choose an airfield or carrier with space."
   return "Airfield full (%d/%d). Build another airfield."%[bases[0][34].limit,bases[0][34].limit]
 if not d.get("b",false):
  var eligible=civic_recruitment_producers(k) if common_civic_recruitment(k) else civilian_producers(k) if civilian_card_eligibility(k) else selected_producers
  if common_civic_recruitment(k) and eligible.is_empty():return "Select a completed owned Headquarters or Town center offering this recruit."
  if civilian_card_eligibility(k) and eligible.is_empty():return CIVILIAN_PRODUCER_MISSING
  if not d.get("tech",false) and g.state.used+g.state.pending+d.get("pop",1)>g.state.cap:return "Match population cap reached." if g.state.cap>=g.session.get("popLimit",2000) else "Housing full. Build houses or apartments."
  if not eligible.is_empty() and eligible.all(func(u):return u[18].size()>=db.queueLimit):return "Queue full. Click a queued order to refund it."
 var cost=prices(d)
 var missing=[]
 for i in cost.size():
  if cost[i]>g.state.stock[i]:missing.append("%d %s"%[cost[i]-g.state.stock[i],db.res[i].to_lower()])
 if missing:return "Need "+", ".join(missing)
 return ""
# Formation shown as active: the most common one among the selected units
# (Line for units never told otherwise; ties go to the earlier button).
func common_shape(list):
 var votes:Array[int]=[]
 votes.resize(SHAPES.size())
 var voted_squads={}
 for u in list:
  if g.own(u):add_shape_vote(u,g.squad_of(u),votes,voted_squads)
 return leading_shape(votes)

func add_shape_vote(u:Array,sq:int,votes:Array[int],squads:Dictionary):
 if db.types[u[1]].get("b",false):return
 if sq:
  if squads.has(sq):return
  squads[sq]=true
 # Older rows and unknown shapes use the first button (Line).
 var index=SHAPES.find(u[35]) if u.size()>35 else 0
 votes[maxi(index,0)]+=1

func leading_shape(votes:Array[int]):
 return SHAPES[votes.find(votes.max())]

# The panel has three layers (see the canvases in main.gd): the plates and the
# map with every dot, redrawn a few times a second; the readouts and buttons,
# redrawn when something on them can have changed; and what moves with the
# camera, every frame.
func layout():
 top=g.size.y-g.panel_y
 x0=298.
 x1=g.size.x-338.
 owner=int(g.session.seat)
 faction=int(g.session.players[owner].civ)
 if g.state.dead or g.state.win!=-1:
  tree_open=false
  close_research_browser()
func draw_chart():
 layout()
 if tree_open:return
 chrome()
 tactical_map()
func draw_lens():
 layout()
 if tree_open:return
 map_layout()
 for warning in g.state.get("strikes",[]):draw_launch(warning)
 draw_camera_view()
# Only collapse the displayed roster. Orders and formation votes still use
# the actual soldiers. Never change a network row to show aggregate health.
func selection_rows():
 if market_queue_site and not selected_market_queue(market_queue_site):market_queue_site=0
 prune_market_cancels()
 unit=g.one()
 group=[]
 producers=[]
 squad_totals={}
 # Tally formation votes while reading live rows. Never retain a second
 # list of soldiers or reuse votes across selection and packet changes.
 var votes:Array[int]=[]
 votes.resize(SHAPES.size())
 var voted_squads={}
 for id in g.selected:
  var u=g.units.get(id)
  if u==null:continue
  var sq=g.squad_of(u)
  var owned=g.own(u)
  if owned:
   add_shape_vote(u,sq,votes,voted_squads)
   if u[17]:producers.append(u)
  if sq and owned:
   if not squad_totals.has(sq):
    squad_totals[sq]={"count":0,"hp":0.,"max":0.}
    group.append(u)
   var total=squad_totals[sq]
   total.count+=1
   total.hp+=u[7]
   total.max+=u[8]
  else:group.append(u)
 shape=leading_shape(votes)

func draw_panel():
 layout()
 selection_rows()
 var picked=g.display_command_prefix(g.selected) if g.has_method("display_command_prefix") else g.command_ids(g.selected)
 var neutral=g.neutral_selection_row() if g.has_method("neutral_selection_row") else {}
 var marker=str([group.size(),picked.front() if picked else (g.selected.front() if g.selected else 0),neutral.get("id",0),neutral.get("k","")])
 if selection_tag!=marker:roster_page=0;selection_tag=marker;engineering=false;page=0
 buttons.clear()
 shortcuts.clear()
 hover=[]
 if tree_open:
  draw_tree()
  return
 map_layout()
 # Both readouts use one live tally for this draw only.
 var counts=production_counts()
 top_strip(counts)
 actions()
 if not group and not neutral.is_empty():neutral_info(neutral)
 elif not group and g.survey and g.state.inspection and g.state.inspection[0]==g.survey:resource_info(g.state.inspection)
 elif not group:overview(counts.y)
 elif g.place:blueprint()
 elif group.size()>1:formation()
 else:single(unit)
 map_controls()
 if g.watch.on():g.watch.draw()
 draw_group_strip()
 if g.has_method("city_view_strip_rects"):draw_city_view_strip()
 draw_hero_strip()
 if hover and not g.dragging and not g.showing_menu:tooltip(hover[2])
 if until>Time.get_ticks_msec():
  var notice_y=top-117 if hero_strip_rects() else top-43
  rect(x0+14,notice_y,356,33,Color("101a1bed"))
  txt(local_notice,x0+25,notice_y+22,14,OUT,332)

func group_summary(members):
 var seen={}
 var kinds={}
 var count=0
 # Count first; resolve the potentially national label just once per type
 # rather than asking for it on every row of a large control group.
 for id in members:
  var u=g.units.get(id)
  if not u:continue
  var squad=g.squad_of(u)
  if squad:
   if seen.has(squad):continue
   seen[squad]=true
  var kind=str(u[1])+(" squad" if squad else "")
  kinds[kind]=int(kinds.get(kind,0))+1
  count+=1
 var pieces=[]
 for kind in kinds:
  var is_squad=kind.ends_with(" squad")
  var key=kind.trim_suffix(" squad") if is_squad else kind
  var label="Hero" if key=="president" else squad_title(key) if is_squad else name_for(key)
  pieces.append("%d× %s"%[kinds[kind],label])
 return {"count":count,"composition":", ".join(PackedStringArray(pieces))}

# Invocation-local civilian/ordinary group contribution memo; anchored
# squads and all command behavior retain the original path.
func group_summary_live(members,memo):
 var seen={};var kinds={};var count=0
 for id in members:
  if not memo.has(id):
   if not g.live_group_member(id):memo[id]=null
   else:
    var u=g.units[id]
    var squad=g.squad_of(u)
    memo[id]=[squad,str(u[1])+(" squad" if squad else "")]
  var value=memo[id]
  if value==null:continue
  var squad=value[0]
  if squad:
   if seen.has(squad):continue
   seen[squad]=true
  var kind=value[1]
  kinds[kind]=int(kinds.get(kind,0))+1
  count+=1
 var pieces=[]
 for kind in kinds:
  var is_squad=kind.ends_with(" squad")
  var key=kind.trim_suffix(" squad") if is_squad else kind
  var label="Hero" if key=="president" else squad_title(key) if is_squad else name_for(key)
  pieces.append("%d× %s"%[kinds[kind],label])
 return {"count":count,"composition":", ".join(PackedStringArray(pieces))}

# Ordinary group lists can overlap heavily. Keep the exact old path
# unless a large live overlap is evidenced; stale/disjoint lists and
# collapsed strips never need the memo.
func group_memo_allowed(rows:Array)->bool:
 if rows.size()<3 or g.groups.size()<2 or g.units.size()<64:return false
 var lists=[]
 var total=0
 var master_index=-1
 var master_size=0
 for item in rows:
  var key=item[1]
  if key<0 or not g.group_squads.get(key,{}).is_empty():continue
  var ids=g.groups.get(key,[])
  total+=ids.size()
  if ids.size()<32:continue
  if ids.size()>master_size:
   master_index=lists.size()
   master_size=ids.size()
  lists.append(ids)
 if total<256 or total<=g.units.size() or lists.size()<2:return false
 var master=lists[master_index]
 var evidence=0
 var checks=0
 for i in lists.size():
  if i==master_index:continue
  var ids=lists[i]
  var first=ids.front()
  if not g.live_group_member(first) or not g.live_group_member(ids[ids.size()/2]):continue
  var at=master.find(first)
  if at<0 or at+ids.size()>master.size():continue
  if master[at+1]!=ids[1] or master[at+ids.size()-1]!=ids.back():continue
  checks+=1
  if checks>4:return false
  # Prove that the entire ordered subgroup occurs in the largest group.
  # Bounded comparisons leave unrelated or stale group lists on the
  # exact original path, even if a few IDs happen to coincide.
  if ids.size()==master.size():
   if master!=ids:continue
  elif master.slice(at,at+ids.size())!=ids:continue
  evidence+=ids.size()
  if evidence>=128:return true
 return false

func draw_group_strip():
 var rows=g.group_strip_rects()
 var use_memo=group_memo_allowed(rows)
 var memo={} if use_memo else null
 for item in rows:
  var r=item[0]
  var key=item[1]
  if key==-1:
   var hint=["group_toggle","Show control groups" if not g.group_strip_open else "Collapse control groups"]
   var hot=pressable(r,["group_toggle"],hint)
   frame(r,hot)
   center("‹" if g.group_strip_open else "Groups ›",r.position.x,r.position.y+21,r.size.x,13,GOLD)
   continue
  var summary=group_summary_live(g.groups.get(key,[]),memo) if use_memo and g.group_squads.get(key,{}).is_empty() else group_summary(g.group_strip_members(key))
  var count=summary.count
  var saved=g.groups.has(key) or g.group_squads.has(key)
  var title="Group %d · %d deployed"%[key-KEY_0,count]
  var description=summary.composition if count>0 else "No deployed members. Group may contain boarded or lost units." if saved else "Empty. Ctrl-click to save your selection."
  var hot=pressable(r,["control_group",key],["group_slot",title,description])
  frame(r,hot,count>0)
  center(str(key-KEY_0),r.position.x,r.position.y+13,r.size.x,11,GOLD if saved else Color("b0b1aa"))
  center(str(count) if count>0 else "·" if saved else "–",r.position.x+1,r.position.y+25,r.size.x-2,9 if count>=1000 and r.size.x<26 else 10,IVORY if count>0 else Color("a7aaa3"))

func draw_city_view_strip():
 for item in g.city_view_strip_rects():
  var r=item[0]
  var action=item[1]
  var slot=int(item[2])
  if action=="toggle":
   var title="Return to control groups" if g.city_views_open else "City camera views"
   var hot=pressable(r,["city_view","toggle",-1],["city_view",title,"Switch the visible strip; all group and camera keys still work."])
   frame(r,hot)
   center("Groups" if g.city_views_open else "Views",r.position.x,r.position.y+21,r.size.x,10 if r.size.x<40 else 13,GOLD)
   continue
  var filled=g.city_views.positions.has(slot)
  var title=("Save" if action=="save" else "City view")+" %d"%(slot+1)
  var description="Remember this location; replaces the previous view." if action=="save" else "Empty. Use + to remember a location."
  if action=="recall" and filled:
   var point=g.city_views.positions[slot]
   description="Saved position %.1f, %.1f · Click to recall."%[point.x,point.y]
  var hot=pressable(r,["city_view",action,slot],["city_view",title,description])
  frame(r,hot,filled and action=="recall")
  center("+" if action=="save" else str(slot+1),r.position.x,r.position.y+(21 if action=="save" else 15),r.size.x,13,GOLD if filled or hot else IVORY)
  if action=="recall":center("●" if filled else "·",r.position.x,r.position.y+26,r.size.x,10,GOLD if filled else Color("a7aaa3"))
 g.city_view_strip_drawn()

func chrome():
 var w=g.size.x
 var y=top
 var hh=g.panel_y
 h.draw_texture_rect(plate,Rect2(0,y,x0,hh),false)
 h.draw_texture_rect(paper,Rect2(x0,y,x1-x0,hh),false)
 h.draw_texture_rect(plate,Rect2(x1,y,w-x1,hh),false)
 for x in [x0,x1]:
  for j in 9:rect(x-4+j,y,1,hh,[BLACK,BRASS,GOLD,FAINT,BLACK,FAINT,BRASS,FAINT,BLACK][j])
 for j in 7:
  var c=[BLACK,BRASS,GOLD,Color("806a44"),Color("493a28"),BLACK,Color("ffffff29")][j]
  rect(0,y+j,w,1,c)
  rect(0,g.size.y-1-j,w,1,c.darkened(.13))
 for x in [9,x0-11,x1+10,w-9]:
  for yy in [y+16,g.size.y-16]:
   h.draw_circle(Vector2(x,yy),3.5,BLACK)
   h.draw_circle(Vector2(x,yy-1),2.6,BRASS)
   line(x-2,yy-1,x+2,yy-1,FAINT)
 # Faint compass rose printed on the field chart.
 var pt=Vector2(x1-95,y+91)
 var tint=Color("79623b23")
 for radius in [49.,52.,61.]:h.draw_arc(pt,radius,0,TAU,72,tint,1.,true)
 for i in 32:
  var v=Vector2.RIGHT.rotated(i*TAU/32.)
  h.draw_line(pt+v*53.,pt+v*60.,tint,1.)
  if i%4==0:
   var dist=66 if i%8==0 else 41
   h.draw_colored_polygon([pt,pt+v*dist,pt+v.orthogonal()*8.+v*8.],tint)
   h.draw_line(pt+v*dist,pt-v.orthogonal()*8.+v*8.,tint,1.)

# Shared ordering for the worker tabs and the quick finder. Keep replacement
# headquarters at the end of the Military tab so existing hotkeys do not shift.
func construction_slots(category,rebuild_hq):
 var slots=[]
 for k in db.types:
  var d=db.types[k]
  if d.get("b",false) and k not in ["hq","fieldRepair"] and d.category==CATEGORIES[category] and not (k=="bridge" and g.has_method("unified_roads") and g.unified_roads()):slots.append(k)
 if category==1 and rebuild_hq:slots.append("hq")
 return slots

# Compress only direct one-successor research chains at the same producer.
# The full research atlas remains discoverable, and the authoritative order
# list still decides what a building may actually enqueue. Anchor a chain
# at its original roster slot rather than moving its next step to the end.
func production_slots(u):
 var available=u[17].filter(func(k):return not db.types.get(k,{}).get("freightResearch",false) or g.session.get("freightResearch",false))
 var train_order=spec(u[1]).get("train",[])
 var successors={}
 for k in train_order:
  var d=db.types.get(k,{})
  var prior=d.get("study","")
  if not d.get("tech",false) or not prior in train_order:continue
  var p=db.types.get(prior,{})
  if not p.get("tech",false) or p.get("facility","")!=d.get("facility",""):continue
  if not successors.has(prior):successors[prior]=[]
  successors[prior].append(k)
 var child_of={}
 for prior in successors:
  if successors[prior].size()==1:child_of[successors[prior][0]]=prior
 var slots=[]
 var completed=g.state.get("tech",{})
 for k in train_order:
  if child_of.has(k):continue
  var chain=[k]
  var last=k
  while successors.get(last,[]).size()==1:
   var next=successors[last][0]
   if next in chain:break
   chain.append(next)
   last=next
  if chain.size()==1:
   if k in available:slots.append(k)
   continue
  for step in chain:
   if completed.get(step,false):continue
   if step in available:slots.append(step)
   break
 # Site-specific dynamic commands (e.g. age advancement or Prophet) remain
 # in their original received order; never fabricate a backend action.
 for k in available:
  if not k in train_order:slots.append(k)
 return slots

func actions():
 var title="Command"
 # Global shortcuts only with nothing selected. Anything else shows
 # only the commands for that selection; the minimap corners keep the rest.
 var slots=["homebase","idle","workers","army","production"]
 var suffix=""
 var building=false
 var neutral=g.neutral_selection_row() if g.has_method("neutral_selection_row") else {}
 if not group and not neutral.is_empty():
  slots=["clear"]
  title="Gaia"
 elif g.watch.on():
  title="Watching"
  if unit or g.survey:slots[1]="clear"
 elif unit and not g.own(unit):
  slots=["clear"]
  title="Enemy" if int(unit[2])>=0 else "Resource"
 elif not group and g.survey:
  slots=["clear"]
  title="Resource"
 if unit and g.own(unit) and not g.watch.on():
  if group.any(func(u):return u[1]=="worker") or engineering:
   building=true
   slots=[]
   if engineering and page<2:page=2
   var finder=g.desk.finder_available()
   var tab_width=55 if finder else 64
   for i in 4:
    var r=Rect2(17+(tab_width+2)*i,top+9,tab_width,24)
    var allow=not engineering or i>=2
    var over=pressable(r,["tab",i],["info",CATEGORIES[i],"Switch building group · Tab to cycle." if allow else "Field engineers can choose Defense or Roads; this group is unavailable."],allow)
    frame(r,over and allow,page==i)
    center(["Economy","Military","Defense","Roads"][i],r.position.x,top+26,tab_width,11,GOLD if page==i else IVORY if allow else FAINT)
   if finder:
    var r=Rect2(245,top+9,33,24)
    frame(r,pressable(r,["buildFinder"],["info","Find construction"+("   ·   "+Hotkeys.label(g,"finder") if Hotkeys.bound(g,"finder") else ""),"Search building names, prices and availability. Select a result to place it."]))
    center("Find",r.position.x,top+26,r.size.x,11,IVORY)
   slots=construction_slots(page,not own.any(func(u):return u[1]=="hq"))
   if engineering:slots.append("orders")
  elif group.size()==1 and priority_available(unit):
   slots=["clear","demolition","buildPriority"]
   title="Construction"
  elif group.size()==1 and annex_available(unit):
   slots=production_slots(unit) if unit[17] else ["clear"]
   slots.append("demolition")
   var a=site_annex(unit)
   if a.kind:
    slots.append(a.kind)
    if a.left>0:slots.append("annexCancel")
   else:
    for k in ANNEX_CHOICES:
     if a.options.has(k):slots.append(k)
   title="Depot services"
   suffix="Installing" if a.left>0 else "Annex open" if a.kind else "Choose one"
  elif group.size()==1 and InvokerPaint.local(g) and InvokerPaint.sanctuary(unit) and not unit[9] and not g.over():
   slots=production_slots(unit) if unit[17] else ["clear"]
   if "invoker" in slots:slots.append("rally")
   slots.append("demolition")
   slots.append("sanctuaryCharter")
   var s=InvokerPaint.sanctuary(unit)
   if s.left>0:slots.append("sanctuaryCancel")
   if s.active and s.has("archive"):
    slots.append("sanctuaryArchive")
    if s.archive.left>0:slots.append("sanctuaryArchiveCancel")
   title="Sanctuary"
   suffix="Open" if s.active else "Installing" if s.left>0 else "Charter"
  elif unit[1]=="prophet" and group.size()==1 and ProphetPaint.selected(g):
   slots=FantasyVFX.orders().slice(prophet_page*8,(prophet_page+1)*8)
   slots.append_array(["prophetSurge","prophetPage","stop","vision"])
   title="Prophet"
   suffix="Test spells %d/2"%(prophet_page+1)
  elif group.size()==1 and InvokerPaint.local(g) and InvokerPaint.faith(unit) and not g.over():
   slots=InvokerPaint.SPELLS.filter(func(k):return InvokerPaint.faith(unit).options.has(k))+["invokerCancel","stop","vision"]
   title="Invoker"
   suffix="Faith"
  elif unit[1]=="university" and not unit[9] and g.state.has("wonder") and group.size()==1:
   # Keep the command available after the last technology is researched.
   slots=production_slots(unit)
   slots.append("wonder")
   slots.append("demolition")
   title="University"
   suffix="Wonder"
  elif unit[1]=="silo" and not unit[9] and unit.size()>34 and unit[34]:
   title="Missile silo"
   slots=[]
   if not unit[23]:
    if unit[34].has("aim"):slots=["disarm","confirmStrike"]
    elif unit[34].spent:slots=["reloadSilo"]
    else:slots=["designate"]
  elif unit[1]=="president" and g.own(unit):
   title="Hero abilities"
   slots=["airstrike","stop","vision"]
   if group.size()==1 and hero_card_available() and hero_rank_for(unit) and g.state.hero.has("workday"):slots.append("communityWorkday")
   slots.append("attack")
   suffix="Support busy" if g.state.get("hero",{}).get("strikeBlocked","") else "Strike ready" if unit[23]==0 else "Strike %ds"%ceili(unit[23]*.1)
  elif unit[1] in ["fishing","trade","cargo"]:
   slots=["fish","stop","vision"] if unit[1]=="fishing" else ["stop","vision"]
   title="Civilian orders"
  elif unit[1]=="market" and not unit[9] and g.own(unit):
   # Buy row, sell row, then the truck. Right-click a market for its rally.
   slots=["buy0","buy1","buy2","buy3","trade","sell0","sell1","sell2","sell3","clear","demolition"]
   if g.session.get("freightResearch",false) and unit[17].has("roadFreight"):slots.append("roadFreight")
   title="Market"
   suffix="Shift  ×5"
  elif producers:
   slots=production_slots(producers[0])
   if producers[0][1]!="carrier" and slots.any(func(k):return not db.types[k].get("tech",false)):slots.append("rally")
   if producers[0][1]=="fort":slots.append("unload")
   if producers[0][1]=="carrier":slots.append_array(["stop","patrol","vision"])
   if producers[0][1] in ["airport","carrier"]:
    slots.append_array(SORTIES.keys())
    slots.append("standDown")
   if slots.size()<15 and group.size()==1:slots.append("demolition")
   var research_only=not producers[0][17].is_empty() and producers[0][17].all(func(k):return db.types.get(k,{}).get("tech",false))
   title="Research" if research_only else "Production"
   suffix="" if research_only else "Shift  ×5"
   if civic_review() and group.size()==1 and unit[1] in ["hq","townCenter"] and g.state.has("civic"):
    slots.append_array(CIVIC_POWERS)
    var civics=g.state.civic
    suffix="Civic ◇ %d/%d"%[civics.credits,civics.cap]
   if group.size()==1 and unit[1] in ["hq","townCenter"] and site_recruitment(unit):slots.append("repeatWorkers")
   if civic_review() and group.size()==1 and unit[1]=="townCenter":
    var district=site_district(unit)
    if district:
     if district.kind=="":slots.append_array(DISTRICT_CHOICES)
     else:
      slots.append(district.kind)
      if district.left>0:slots.append("districtCancel")
  elif not db.types[unit[1]].get("b",false):
   slots=["attack","stop","patrol","guardUnit","follow","aggressive","defensive","stand","passive","vision","line","box","staggered","flank"]
   if db.types[unit[1]].get("carry",0):slots.append("unload")
   if unit[1]=="engineer":slots.append("engineering")
   if db.types[unit[1]].get("sub",false) and unit.size()>34 and unit[34]:slots.append("surface" if unit[34].submerged else "dive")
   if unit[1] in ["arty","mlrs","mortar","bomber","superArty","heavyBomber"]:slots.append("bombard")
   if offered("seaMine") and unit[1] in LAYERS:slots.append("layMine")
   title="Orders"
   suffix="Shift  ·  Queue"
  else:
   slots=["clear"]
   if unit[1]=="gate" and not unit[9] and unit.size()>34 and unit[34]:slots.append("unlock" if unit[34].locked else "lock")
   if db.types[unit[1]].get("carry",0):slots.append("unload")
   slots.append("demolition")
   title="Structure"
 # Every building and unit of yours can be demolished, even when its own
 # orders fill the panel: a small Demolish button sits beside the title.
 var corner=not building and not "demolition" in slots and not g.watch.on() and g.selected.any(func(id):return g.units.has(id) and g.own(g.units[id]) and not g.units[id][0] in g.state.get("commandTanks",[]))
 if not building:
  txt(title,21,top+29,19,GOLD,166 if not corner else 140,TITLE)
  right(suffix,172 if not corner else 146,top+28,104,11,IVORY)
  if suffix.begins_with("Civic"):
   var civics=g.state.civic
   if civics.credits<civics.cap:bar(Rect2(174,top+31,100,4),float(civics.get("progress",0.)),BLACK,GOLD)
   pressable(Rect2(172,top+8,104,28),["civicInfo"],["info","Civic credits","Earn %d/min from completed housing and occupied offices. Credits cap at %d."%[civics.rate,civics.cap]],true)
 if corner:
  var dr=Rect2(254,top+9,24,24)
  frame(dr,pressable(dr,["do","demolition"],["demolition","","Del"],true),false)
  icon("demolition",dr.grow(-2),faction,false)
 for j in slots.size():
  var k=slots[j]
  var r=Rect2(18+53*(j%5),top+36+int(j/5)*44,50,41)
  var disabled=blocked(k) if db.types.has(k) else order_blocked(k)
  if not disabled:disabled=market_card_blocker(k)
  var hot={"attack":"X","demolition":"Del","rally":"R","workers":"B","army":"G","homebase":Hotkeys.label(g,"hq"),"idle":Hotkeys.label(g,"idle"),"clear":"Esc"}.get(k,KEYS[j] if j<KEYS.length() else "")
  if k in ["center","production","rally"]:hot="L" if k=="rally" else "F"
  if k in ["confirmStrike","wonder","communityWorkday","repeatWorkers","buildPriority"] or k in CIVIC_POWERS or k in DISTRICT_ORDERS or k in ANNEX_ORDERS or k in InvokerPaint.ORDERS or k in ["invoker","prophet","prophetPage","prophetSurge"] or FantasyVFX.id_from_order(k)!="" or db.types.get(k,{}).get("freightResearch",false):hot=""
  # Launch buttons come last; skip any key the rally point or a slot took.
  if k in SORTIES and (shortcuts.has(hot) or hot=="L"):
   for c in KEYS:
    if c!="L" and not shortcuts.has(c):
     hot=c
     break
  if hot.length()==1:shortcuts[hot]=k
  var over=pressable(r,["do",k],[k,disabled,hot],true)
  var active=g.place==k or g.attack and k=="attack" or g.choosing_rally and k=="rally" or k in SHAPES and k==shape or g.intent==k or g.intent=="guard" and k=="guardUnit" or g.intent=="mine" and k=="layMine" or unit and unit[28]==k or k=="vision" and g.show_vision
  if k=="repeatWorkers" and site_recruitment(unit).get("target",0)>0:active=true
  if k=="buildPriority":active=bool(unit[37])
  var wing=site_district(unit) if k in DISTRICT_CHOICES else site_annex(unit) if k in ANNEX_CHOICES else {}
  var installed=not wing.is_empty() and wing.kind==k
  if k=="communityWorkday":active=bool(g.state.hero.workday.get("active",false))
  if installed:active=true
  if k=="sanctuaryCharter" and InvokerPaint.sanctuary(unit).get("installed",false):active=true;installed=true
  if k=="sanctuaryArchive" and InvokerPaint.sanctuary(unit).get("archive",{}).get("installed",false):active=true;installed=true
  if k in InvokerPaint.SPELLS:
   var f=InvokerPaint.faith(unit)
   if f and f.cast and f.cast.kind==k:active=true;installed=true
  frame(r,over and (not disabled or installed),active)
  icon(k,r.grow(-2),faction,disabled!="" and not installed)
  var caption=CommandCard.caption(k,BOLD,r.size.x-4.)
  if caption:
   rect(r.position.x+1,r.end.y-14,r.size.x-2,13,Color("081319f4"))
   center(caption,r.position.x+2,r.end.y-3,r.size.x-4,10,OUT if disabled and not installed else GOLD if active else IVORY)
  var shown_key=card_key(k,hot)
  if shown_key:
   var ww=minf(48.,BOLD.get_string_size(shown_key,HORIZONTAL_ALIGNMENT_LEFT,-1,10).x+5.)
   var by=r.position.y+1 if caption else r.end.y-14
   # A long rebound chord is fully explained in the hover card instead of
   # overlapping the art/availability badge. Never present a false key.
   if not caption or ww<=27.:
    rect(r.position.x+1,by,ww,13,Color("0a141ae6"))
    center(shown_key,r.position.x+1,by+11,ww,10,GOLD if active else IVORY)
  if caption and active:
   rect(r.position.x+1,r.position.y+1,2,25,GOLD)
  if installed and wing and wing.left>0:bar(Rect2(r.position.x+2,r.end.y-(19 if caption else 6),r.size.x-4,4),1.-float(wing.left)/maxf(1.,wing.total),BLACK,GOLD)
  if k in ["sanctuaryCharter","sanctuaryArchive"]:
   var s=InvokerPaint.sanctuary(unit)
   if k=="sanctuaryArchive":s=s.get("archive",{})
   if s.get("left",0)>0:bar(Rect2(r.position.x+2,r.end.y-(19 if caption else 6),r.size.x-4,4),1.-float(s.left)/s.total,BLACK,GOLD)
  if k in InvokerPaint.SPELLS:
   var f=InvokerPaint.faith(unit)
   if f and f.cast and f.cast.kind==k:bar(Rect2(r.position.x+2,r.end.y-(19 if caption else 6),r.size.x-4,4),clampf(float(g.state.tick-f.cast.start)/maxf(1.,f.channel),0.,1.),BLACK,GOLD)
  if k=="communityWorkday" and g.state.hero.workday.remaining>0:
   bar(Rect2(r.position.x+2,r.end.y-(19 if caption else 6),r.size.x-4,4),float(g.state.hero.workday.remaining)/200.,BLACK,GOLD)
  if disabled and not installed:
   var needs=db.types[k].get("age",0) if db.types.has(k) else 0
   var market_tile=k.begins_with("buy") or k.begins_with("sell")
   var badge="NO" if needs<=g.state.era and (caption or market_tile) else "!" if needs<=g.state.era else ["I","II","III"][int(needs)]
   var bx=r.position.x+1 if market_tile else r.end.x-21
   rect(bx,r.position.y+1,20,15,Color("4d2419ed"))
   center(badge,bx,r.position.y+13,20,11,OUT)
 if slots.size()<=5 and not building:
  var s="Right-click to issue orders."
  if not neutral.is_empty():
   line(21,top+99,277,top+99,Color("91866983"))
   txt("Read-only neutral inspection.",20,top+121,13,IVORY,258,TEXT)
   txt("Esc or Clear to close.",20,top+145,12,Color("c0cdc8"),262,TEXT)
   return
  if g.watch.on():
   line(21,top+99,277,top+99,Color("91866983"))
   txt("Click a player, unit or building.",20,top+121,13,IVORY,258,TEXT)
   txt("Drag to move   ·   Wheel to zoom   ·   N next",20,top+145,12,Color("c0cdc8"),262,TEXT)
   return
  if title=="Invoker":
   var f=InvokerPaint.faith(unit)
   txt("Faith: Unlimited (God mode)" if f.get("unlimited",false) else "Faith %d / %d"%[int(f.faith),int(f.cap)],20,top+111,16,GOLD,260,TEXT)
   bar(Rect2(20,top+118,258,7),clampf(float(f.faith)/maxf(1.,f.cap),0.,1.),BLACK,InvokerPaint.INDIGO)
   if f.cast:txt("Concentrating · %.1fs left"%maxf(0.,float(f.cast.end-g.state.tick)*.1),20,top+147,13,IVORY,260,TEXT)
   else:txt("Instant recharge · select an invocation" if f.get("unlimited",false) else "Faith recharge +%d/s · select an invocation"%int(f.get("recharge",1)),20,top+147,13,IVORY,260,TEXT)
   return
  if title=="Sanctuary":
   var sanctum=InvokerPaint.sanctuary(unit)
   txt("Sanctuary open · %d-tile protection"%int(sanctum.radius) if sanctum.active else "Installing · %ds remaining"%ceili(sanctum.left*.1) if sanctum.left>0 else "Sanctuary Charter · 20s",20,top+111,14,GOLD,260,TEXT)
   txt("Trains one unarmed Invoker." if sanctum.active else "Cancel before opening for refund." if sanctum.left>0 else "%d Timber · %d Steel · %d Money"%[sanctum.cost[1],sanctum.cost[2],sanctum.cost[4]],20,top+133,13,IVORY,260,TEXT)
   var archive=sanctum.get("archive",{})
   txt("Archive · %ds remaining"%ceili(archive.left*.1) if archive.get("left",0)>0 else "Archive: +2 Faith/s nearby" if archive.get("active",false) else "Exempts nearby civilian targets.",20,top+153,12,IVORY,260,TEXT)
   return
  if "wonder" in slots:
   txt(wonder_price(),20,top+117,13,GOLD,266,TEXT)
   txt("Keep it standing for five more minutes." if g.state.wonder.hold else "First to finish wins. The site is public.",20,top+143,13,IVORY,266,TEXT)
   return
  if unit and unit[1]=="silo" and g.own(unit) and not unit[9] and unit.size()>34 and unit[34]:
   var armed=unit[34].has("aim")
   txt("Clear target      Launch" if armed else "Please wait" if unit[23] else "Rearm silo" if unit[34].spent else "Designate target",20,top+111,14,GOLD,262)
   txt("First use starts an 8 min win timer." if armed else "Two nearby SAM sites can intercept.",20,top+139,13,IVORY,266)
   return
  if title=="Depot services":
   var a=site_annex(unit)
   txt(annex_caption(unit),20,top+111,14,GOLD,260,TEXT)
   if a.kind:
    txt("Cancel before opening for refund." if a.left>0 else "Permanent choice at this camp.",20,top+133,13,IVORY,260,TEXT)
    txt("Normal deliveries only; no extra income.",20,top+153,12,IVORY,260,TEXT)
   else:
    var offer=a.options[ANNEX_CHOICES.filter(func(k):return a.options.has(k))[0]]
    var cost=offer.cost
    txt("%d Timber · %d Steel · %d Money · %ds"%[cost[1],cost[2],cost[4],ceili(offer.time*.1)],20,top+133,13,IVORY,260,TEXT)
    txt("One permanent extra delivery resource.",20,top+153,12,IVORY,260,TEXT)
   return
  if "buildPriority" in slots:
   txt("Priority: %s   ·   %d%% built"%["On" if unit[37] else "Off",int(done_share(unit[9],unit[1])*100)],20,top+111,14,GOLD,260,TEXT)
   txt("Local builders choose it after their work.",20,top+133,13,IVORY,260,TEXT)
   txt("Queued jobs and harvesting come first.",20,top+153,12,IVORY,260,TEXT)
   return
  if "communityWorkday" in slots:
   var day=g.state.hero.workday
   txt("Community Workday",20,top+113,14,GOLD,260,TEXT)
   txt(workday_caption(day),20,top+137,13,IVORY,260,TEXT)
   return
  if not unit:s="Jump to a facility or select a group."
  elif g.own(unit) and unit[1] in ["fishing","trade","cargo"]:
   txt({"fishing":"Fish here   ·   2 Food per second","trade":"Right-click another market.","cargo":"Right-click a dock or naval yard."}[unit[1]],20,top+120,13,IVORY,260,TEXT)
   txt("Move or stop to cancel.",20,top+145,12,Color("c0cdc8"),258,TEXT)
   return
  elif producers and title=="Research":
   txt("Choose an upgrade for your nation.",20,top+120,13,IVORY,260,TEXT)
   txt("F2   ·   View the technology tree",20,top+145,12,Color("c0cdc8"),258,TEXT)
   return
  elif civic_review() and producers and unit[1] in ["hq","townCenter"] and g.state.has("civic"):
   var civics=g.state.civic
   txt("Civic credits: +%d per game minute"%civics.rate,20,top+120,13,GOLD,260,TEXT)
   txt("Grow housing and offices to earn more.",20,top+145,12,IVORY,260,TEXT)
   return
  elif producers:s="Click a queue slot to cancel."
  elif not g.own(unit):s="Viewing an allied position." if g.friendly(unit[2]) else "Viewing an enemy position."
  elif unit[9]>0:s="Assign workers to finish construction."
  elif db.types[unit[1]].get("b",false):s="Select workers to build or repair."
  elif group.size()>1:s="Ctrl + number saves a control group."
  line(21,top+99,277,top+99,Color("91866983"))
  txt(s,20,top+121,13,IVORY,258,TEXT)
  txt("Right-click moves the carrier." if producers and unit[1]=="carrier" else "Right-click sets the rally point." if producers else "Double-click selects matching units.",20,top+145,12,Color("c0cdc8"),258,TEXT)

# Only owner-provided finite field rows have this optional report. Legacy
# fields, other seats and old scenarios retain their exact existing text.
static func field_maintenance_text(u):
 if u.size()<32:return ""
 if u[1]=="worker" and u[31]=="Waiting for field supplies":return "Waiting for supplies to pay for field replanting."
 if u[1]!="field" or u.size()<35 or not u[34] is Dictionary or not u[34].has("field"):return ""
 var harvest=u[34].field
 if u[9]>0:return "Planting. Food becomes available when construction finishes."
 if harvest.remaining<=0:
  if bool(harvest.get("waiting",false)):return "Depleted. Assigned worker is waiting for replanting supplies."
  if bool(harvest.get("assigned",false)):return "Depleted. The assigned worker will return and pay to replant."
  return "Depleted. Assign a worker to pay and replant."
 return "%s / %s food remaining · paid replanting"%[resource_amount(harvest.remaining),resource_amount(harvest.capacity)]

static func resource_amount(value):
 return String.num(value,1).trim_suffix(".0")

static func resource_summary(info,state):
 if info[1]==3:
  var rate=int(state.gathering.oil)
  if info[2]<=0:return "Spent. A pump here still gives %d Oil/s, for good"%ceili(rate*.25)
  var seconds=ceili(float(info[2])/rate)
  return "%d min %02d sec of pumping at %d Oil/s"%[floori(seconds/60.),seconds%60,rate]
 if not state.has("surveyPatch"):return ""
 var patch=state.surveyPatch
 var count=patch.ids.size()
 var kind=["bush","tree","deposit"][int(info[1])]
 if count!=1:kind+="es" if kind=="bush" else "s"
 return "%d visible %s within %d tiles   ·   %s %s"%[count,kind,patch.radius,resource_amount(patch.stock),["food","timber","steel"][int(info[1])]]

func neutral_info(row):
 var info=WildlifeInfo.describe(str(row.k))
 var bounds=WildlifeInfo.panel_layout(x0,x1,top)
 if info.is_empty() or bounds.is_empty():return
 var w=bounds.bounds.size.x
 txt(info.title,bounds.title.x,bounds.title.y,23,INK,w,TITLE)
 txt("GAIA · Neutral wildlife",bounds.owner.x,bounds.owner.y,15,Color("476447"),w,TITLE)
 var hp=WildlifeInfo.health(row)
 if not hp.is_empty():
  txt(WildlifeInfo.health_label(hp),bounds.health.x,bounds.health.y,16,INK,w)
  health_bar(bounds.bar,hp.share,Color("76603e"),Color("609151"))
 else:txt("Health not supplied in this report",bounds.health.x,bounds.health.y,14,FAINT,w)
 txt("Neutral wildlife habitat" if row.k=="cave" else "Moving" if row.get("move",false) else "Still",bounds.line1.x,bounds.line1.y,14,INK,w,TEXT)
 txt("Read-only · current sight only",bounds.line2.x,bounds.line2.y,13,FAINT,w,TEXT)

func resource_info(info):
 var x=x0+24
 var y=top
 var r=int(info[1])
 var w=minf(x1-x-140,410.)
 var portrait=Rect2(x,y+37,88,88)
 frame(portrait)
 symbol(r,portrait.grow(-6))
 x+=108
 txt(["Food source","Timber","Steel deposit","Oil field"][r],x,y+43,23,INK,w,TITLE)
 txt("%s / %d remaining"%[resource_amount(info[2]),info[3]],x,y+74,17,INK,w)
 bar(Rect2(x,y+86,w,9),float(info[2])/info[3],Color("76603e"),Color("609151"))
 var tip=["Collect with workers. Build a barn nearby.","Assign workers and build a lumberyard nearby.","Assign workers and build a mining camp nearby.","Connect a pump to a refinery with a pipeline."][r]
 if r==3 and info[2]<=0:tip="Spent. It still seeps a quarter of the usual flow, for good."
 var summary=resource_summary(info,g.state)
 if summary:txt(summary,x,y+120,15,INK,w)
 txt(tip,x,y+146 if summary else y+124,14,FAINT,w,TEXT)

# A wing installs independently of its center's training queue. Count it
# once as a project, while the navigator still visits each site only once.
# x counts individual orders and projects, y counts sites waiting at the exit.
func production_counts()->Vector2i:
 var total:=construction.size()+installations.size()
 var waiting:=0
 for u:Array in production:
  var queue:Array=u[18]
  total+=queue.size()
  if queue and queue[0][1]<=0:waiting+=1
 return Vector2i(total,waiting)

func production_total():
 return production_counts().x

# The header has already counted all blocked queues. Stop as soon as we
# have their visible prefix, then fill any spare slots in snapshot order.
func production_cards(limit:int,waiting:int):
 if limit<=0:return []
 var cards=[]
 if not waiting:
  cards=production.slice(0,limit)
 else:
  var needed=mini(waiting,limit)
  for u:Array in production:
   if u[18][0][1]<=0:
    cards.append(u)
    if cards.size()==needed:break
  if cards.size()==limit:return cards
  for u:Array in production:
   if u[18][0][1]>0:cards.append(u)
   if cards.size()==limit:return cards
 for projects in [construction,installations]:
  for u in projects:
   if cards.size()>=limit:break
   cards.append(u)
 return cards

func overview(blocked=-1):
 var x=x0+21
 var y=top
 var room=minf(x1-x-19,770.)
 var nation=db.nations[faction][0]
 txt(nation,x,y+37,25,INK,room*.51,TITLE)
 right(db.ages[int(g.state.era)]+"   /   "+g.session.players[owner].name,x+room*.51,y+35,room*.49,14,FAINT)
 line(x,y+46,x+room,y+46,Color("80673e96"))
 var gap=floor(room/4.)
 var values=[staff.size(),idle.size(),troops.size(),production.size()+construction.size()+installations.size()]
 for i in 4:
  var k=["workers","idle","army","production"][i]
  var r=Rect2(x+i*gap,y+52,gap-4,36)
  if pressable(r,["do",k],["info",NAMES[k],navigation_hint(k)]):box(r,Color("f7eac08a"))
  icon(k,Rect2(r.position+Vector2(1,4),Vector2(28,28)))
  txt(str(values[i]),r.position.x+36,y+77,19,INK,48)
  right(["Workers","Idle","Army","Active"][i],r.position.x+65,y+76,gap-78,13,FAINT)
 if production or construction or installations:
  if blocked<0:blocked=production_counts().y
  var cards=production_cards(maxi(0,int((room-112)/51.)),blocked)
  var ordinary_count=production.size()+construction.size()
  txt("%d waiting"%blocked if blocked else "In progress",x,y+115,17,RED if blocked else INK,101,TITLE)
  txt(Hotkeys.label(g,"production")+" to locate",x,y+138,12,FAINT,100)
  for j in cards.size():
   var u=cards[j]
   var wing=site_installation(u) if j>=ordinary_count else {}
   var k=wing.kind if wing else u[18][0][0] if u[18] else u[1]
   var r=Rect2(x+111+j*51,y+101,48,49)
   var progress=clampf(1.-wing.left/maxf(1.,wing.total),0.,1.) if wing else queue_share(u[18][0]) if u[18] else done_share(u[9],k)
   var waiting=j<blocked
   var status=job(u) if waiting else "%d%%"%int(progress*100)
   var hot=pressable(r,["jump",int(u[0])],["info",g.unit_name(u),name_for(k)+"   ·   "+status+"   ·   Click to locate"])
   frame(r,hot)
   icon(k,r.grow(-4))
   bar(Rect2(r.position.x+2,r.end.y-6,44,5),progress,BLACK,RED if waiting else GOLD)
   if waiting:border(r,RED)
 else:
  txt("Workers gathering",x,y+116,17,INK,165,TITLE)
  txt("Nothing being built or trained." if g.watch.on() else "Select a worker to build.",x,y+142,13,FAINT,192,TEXT)
  for i in 4:
   var xx=x+203+(room-205)*i/4.
   symbol(i,Rect2(xx,y+106,30,30))
   txt(totals[i],xx+36,y+128,17)
func job(u):
 if u[9]>0:return "Under construction"
 if u.size()>34 and u[34] is Dictionary and u[34].has("abilityOrder"):return "Moving into ability range"
 if u[31]:return u[31]
 if u[15]=="blocked":return "Route blocked"
 if u[15]=="fish":return "Fishing"
 if u[15]=="trade":
  if u.size()>34 and u[34]:return {"home":"To base","out":"Outbound","back":"Returning","recall":"Recalled"}.get(u[34].phase,"Trading")
  return "Trading"
 if u[15]=="gather" and u[26]>=0:return ["Gathering food","Logging","Mining"][int(u[26])]
 if u[18] and u[18][0][1]<=0:return "Runway busy" if u[1]=="airport" else "Exit blocked"
 if u[18]:return "Researching" if db.types[u[18][0][0]].get("tech",false) else "Producing"
 if site_installation(u).get("left",0)>0:return "Installing service"
 if u.size()>34 and u[34] and u[34].has("phase") and u[34].phase!="airborne":return u[34].phase.capitalize()
 if u[23]>0 and db.types[u[1]].get("damage",0)>0:return "Engaging"
 return {"idle":"Idle","build":"Building","gather":"Gathering","advance":"Advancing","return":"Delivering","move":"Moving","attack":"Attacking","fuel":"Refueling"}.get(u[15],"Ready")
func single(u):
 var x=x0+19
 var y=top
 var room=minf(x1-x-18,680.)
 var d=db.types[u[1]]
 var b=d.get("b",false)
 var player=g.session.players[int(u[2])]
 var civ=int(player.civ)
 var friendly=g.own(u)
 var detail=x+minf(246.,room*.385)
 var width=x+room-detail
 if market_queue_site==int(u[0]):
  var live=selected_market_queue(market_queue_site)
  if live:
   queue_panel(live,x,y,room,true)
   return
  market_queue_site=0
 # At small resolutions the ordinary portrait/details split leaves too
 # little space for both standing policy columns. Use one compact card.
 if friendly and u[1]=="market" and not u[9] and not g.watch.on() and g.state.get("market",{}).has("restock") and width-9<310.:
  market_panel(u,x,y,room,true)
  return
 var r=Rect2(x,y+50,86,82)
 var command_cargo=g.carries_command_tank(u)
 var hint="Click to center the camera."
 if command_cargo:hint="Your command tank is inside. "+hint
 var squad=squad_totals.get(g.squad_of(u))
 var title=squad_title(u[1]) if squad else g.unit_name(u)
 var focused=pressable(r,["jump",int(u[0])],["info",title,hint])
 frame(r,focused)
 var model=g.vis.model_for(u[1],civ,int(u[2]))
 var face=profile_art(u[1],int(u[2]))
 if face:
  h.draw_texture_rect_region(face[0],r.grow(-4),face[1])
 elif model and (u[1]=="president" or model.has("skins")):
  var tile=g.vis.lot(model,u[3],u[4])
  var image=shared_tile(int(tile.portrait),tile.get("shared","shared"))
  h.draw_texture_rect_region(image[0],r.grow(-4),image[1])
 else:icon(u[1],r.grow(-4),civ)
 var hp=squad.hp if squad else u[7]
 var capacity=squad.max if squad else u[8]
 health_bar(Rect2(x,y+135,86,7),float(hp)/capacity,Color("943424"),GREEN)
 center("%d / %d"%[hp,capacity],x-4,y+158,94,12)
 txt(title,x,y+36,23,INK,detail-x-5,TITLE)
 var col=x+98
 var cw=detail-col-10
 var flag=Rect2(col,y+53,32,32)
 h.draw_texture_rect_region(tex.flags,flag,Rect2(0,civ*160,160,160))
 txt(db.nations[civ][0],col+36,y+75,13,INK,cw-35)
 rect(col,y+91,5,15,g.vis.palette[int(u[2])].darkened(.12))
 txt(player.name,col+10,y+103,13,FAINT,cw-12)
 txt(job(u),col,y+126,14,INK,cw)
 var role="Structure" if b else "Civilian" if d.category=="Civil" else "Aircraft" if d.get("air",false) else "Warship" if d.get("sea",false) else "Armor" if d.get("armor",false) else "Infantry"
 if u[1]=="president":role="Civilian leader"
 if u.size()>32 and u[32]>=0:role=db.ages[int(u[32])]
 if not friendly and not g.watch.on():
  role=("Ally" if g.friendly(int(u[2])) else "Enemy")+("  ·  T%d"%player.team if player.get("team",0) else "")
 if squad:role="%d deployed"%squad.count
 if command_cargo:role="Tank inside" if b else "Tank aboard"
 txt(role,col,y+147,13,FAINT,cw)
 line(detail-6,y+20,detail-6,y+155,Color("94764787"))
 detail+=9
 width-=9
 if u[9]>0:
  txt("Construction",detail,y+39,21,INK,width,TITLE)
  var v=clampf(1.-u[9]/(10.*spec(u[1],int(g.session.players[int(u[2])].civ)).time),0.,1.)
  bar(Rect2(detail,y+54,width,12),v,Color("76603e"),Color("609151"))
  txt("%d%% complete"%int(v*100),detail,y+90,15)
  var count=staff.filter(func(a):return a[25]==u[0]).size()
  if count:txt("%d workers assigned   ·   ~%ds left"%[count,ceili(u[9]/(10.*count))],detail,y+120,14,FAINT,width)
  else:txt("Nobody is building right now." if g.watch.on() else "Assign a worker to resume building.",detail,y+120,14,RED,width)
 elif u[1]=="market" and friendly and g.state.has("market"):
  market_panel(u,detail,y,width)
 elif (b or u[1]=="carrier") and friendly and (u[18] or (not u[1] in ["farm","lumber","mine","refinery"] and (u[17] or d.get("train",[])))):
  queue_panel(u,detail,y,width)
 elif hero_rank_for(u):
  hero_leadership(hero_rank_for(u),detail,y,width,spec(u[1],civ).speed,u[27])
 else:
  stats(u,detail,y,width,civ,friendly)

# Live prices for one lot, shared by every player in the match.
func market_panel(u,x,y,w,compact=false):
 var m=g.state.market
 var auto=g.own(u) and not g.watch.on() and not u[9] and not g.state.get("dead",false) and g.state.get("win",-1)==-1
 var buying=auto and m.has("restock")
 var title="Market · %d"%int(m.lot) if buying else "Market prices"
 if compact:
  var jump=Rect2(x,y+7,w*.55,28)
  pressable(jump,["jump",int(u[0])],["info","Market","%d / %d HP. Click to center the camera."%[int(u[7]),int(u[8])]])
  health_bar(Rect2(x,y+31,w*.50,4),float(u[7])/maxf(1.,u[8]))
 txt(title,x,y+27,20,INK,w*.55,TITLE)
 if buying:
  var cash=int(m.get("cashFloor",1000))
  var bounds=Rect2(x+w-122,y+9,122,24)
  var over=pressable(bounds,["marketFloor",int(u[0])],["info","Auto-buy Money floor","Click: 0 / 500 / 1k / 2k / 5k / 10k / 15k / 20k. Automatic purchases leave this much Money. Manual trades are unchanged."])
  frame(bounds,over)
  center("Keep %d Money"%cash,bounds.position.x,y+25,bounds.size.x,11,GOLD)
 else:right("per %d   ·   Money"%int(m.lot),x+w*.5,y+26,w*.5,12,FAINT)
 var cols=[x+22,x+w*.26,x+w*.40,x+w*.54] if buying else [x+22,x+w*.36,x+w*.53,x+w*.70] if auto else [x+30,x+w*.42,x+w*.64,x+w*.86]
 if buying:
  txt("Auto sell",x+w*.65,y+46,11,FAINT,w*.17)
  txt("Auto buy",x+w*.83,y+46,11,FAINT,w*.17)
 elif auto:txt("Reserve",x+w*.82,y+46,11,FAINT,w*.18)
 txt("Buy",cols[1],y+46,11,FAINT,w*.13 if buying else w*.2)
 txt("Sell",cols[2],y+46,11,FAINT,w*.13 if buying else w*.2)
 txt("Trend",cols[3]-8,y+46,11,FAINT,w*.15 if buying else w*.2)
 for r in 4:
  var yy=y+52+r*21
  symbol(r,Rect2(x,yy,19,19))
  txt(["Food","Timber","Steel","Oil"][r],cols[0],yy+15,13,INK,cols[1]-cols[0]-4)
  txt(str(int(m.buy[r])),cols[1],yy+15,14,INK,w*.13 if buying else w*.2)
  txt(str(int(m.sell[r])),cols[2],yy+15,14,INK,w*.13 if buying else w*.2)
  var t=int(m.trend[r])
  var col=RED if t>=106 else Color("3f7a32") if t<=94 else FAINT
  txt(("+%d%%" if t>=100 else "%d%%")%(t-100),cols[3]-8,yy+15,13,col,w*.12+6 if buying else w*.18 if auto else x+w-cols[3]+8)
  if auto:
   var reserve=int(m.get("reserve",[0,0,0,0])[r])
   var bounds=Rect2(x+w*.65,yy,w*.17-2,19) if buying else Rect2(x+w*.82,yy,w*.18,19)
   var hint="Click: Off / 500 / 1k / 2k / 5k / 10k / 15k / 20k. Sell one full %d-unit lot every 5s, only if the reserve remains intact. Replaces auto buy."%int(m.lot) if buying else "Click to cycle Off / 500 / 1k / 2k / 5k / 10k / 15k / 20k. Sell one lot every five seconds above this reserve."
   var caption="Automatic surplus sale"
   if buying and reserve>0:
    if g.state.get("god",false):caption+=" · Paused in God mode"
    elif g.state.get("stock",[0,0,0,0,0])[r]<reserve+int(m.lot):caption+=" · Waiting for full lot"
    else:caption+=" · Full lot available"
   var over=pressable(bounds,["reserve",int(u[0]),r],["info",caption,hint])
   frame(bounds,over,reserve>0)
   center(str(reserve) if reserve else "Off",bounds.position.x,yy+14,bounds.size.x,11,GOLD if reserve else IVORY)
  if buying:
   var target=int(m.restock[r])
   var bounds=Rect2(x+w*.83,yy,w*.17,19)
   var caption="Automatic restock"
   if target>0:
    if g.state.get("god",false):caption+=" · Paused in God mode"
    elif g.state.get("stock",[0,0,0,0,0])[r]>=target:caption+=" · Target met"
    elif g.state.get("stock",[0,0,0,0,0])[4]-m.buy[r]<m.cashFloor:caption+=" · Money floor"
   var over=pressable(bounds,["restock",int(u[0]),r],["info",caption,"Click: Off / 500 / 1k / 2k / 5k / 10k / 15k / 20k. Buy 100 every 5s below target, keeping Money floor. Replaces auto sell."])
   frame(bounds,over,target>0)
   center(str(target) if target else "Off",bounds.position.x,yy+14,bounds.size.x,11,GOLD if target else IVORY)
 line(x,y+139,x+w,y+139,Color("93764288"))
 var q=u[18]
 if q:
  var v=done_share(q[0][1],q[0][0])
  var text_width=w
  if auto and selected_market_queue(int(u[0])):
   var bounds=Rect2(x+w-81,y+141,81,23)
   var over=pressable(bounds,["marketQueue",int(u[0])],["info","Paid production queue","Open the exact queued orders; click an entry to cancel and refund it."])
   frame(bounds,over)
   center("Queue %d"%q.size(),bounds.position.x,y+157,bounds.size.x,11,GOLD if over else IVORY)
   text_width-=87
  txt("%s   %d%%   ·   %d queued"%[queue_title(q[0]),int(v*100),q.size()] if q[0][1]>0 else "Clear a finished road beside the market.",x,y+157,12,RED if q[0][1]<=0 else INK,text_width,TEXT)
 else:txt("Sell keeps reserve · Buy fills target (100 / lot)" if buying else "Click Reserve to sell surplus automatically." if auto else "Trend compares with the base price.",x,y+157,12,FAINT,w,TEXT)

func queue_panel(u,x,y,w,market_mode=false):
 var q=u[18]
 var rate=10.
 if q:
  var k=q[0][0]
  var d=db.types[k]
  var v=queue_share(q[0])
  var waiting=q[0][1]<=0
  txt(("Ready   ·   " if waiting else "Researching " if d.get("tech",false) else "Creating ")+queue_title(q[0]),x,y+27,19,INK,w-64,TITLE)
  right("%d%%"%int(v*100),x+w-63,y+27,62,17)
  bar(Rect2(x,y+34,w,8),v,Color("67563f"),RED if waiting else Color("528040"))
  txt(job(u) if waiting else "%ds remaining"%ceili(q[0][1]/rate),x,y+60,13,RED if waiting else FAINT,w*.55)
 else:
  txt("Production queue",x,y+27,20,INK,w,TITLE)
  bar(Rect2(x,y+34,w,8),0.,Color("796744"))
  txt("Nothing in production" if g.watch.on() else "Ready for orders",x,y+60,13,FAINT,w*.6)
 var limit=int(db.queueLimit)
 right("%d / %d slots"%[q.size(),limit],x+w*.6,y+60,w*.4,13)
 var cols=limit if w>=limit*40 else ceili(limit*.5)
 var pitch=minf(floor(w/cols),54. if cols==limit else 38.)
 for j in limit:
  var r=Rect2(x+pitch*(j%cols),y+66+pitch*floori(float(j)/cols),pitch-3,pitch-3)
  if j>=q.size():
   box(r,Color("76634032"))
   border(r,Color("826a427f"))
   center(str(j+1),r.position.x,r.get_center().y+4,r.size.x,12,Color("736244a6"))
   continue
  var slot=q[j]
  var k=slot[0]
  var enabled=true
  var note="Click to locate this facility (read-only Watch)." if g.watch.on() else "Click or right-click: cancel this queued order and refund its paid cost."
  if not g.watch.on() and k=="worker" and site_recruitment(u).get("target",0)>0:note="Click or right-click: cancel, refund paid cost, and turn repeat off here."
  var eta=job(u) if slot[1]<=0 else "%ds"%ceili(slot[1]/rate)
  var action=["jump",int(u[0])]
  var cancelable=not g.watch.on()
  if market_mode:
   var serial=market_queue_serial(slot)
   cancelable=serial>0 and market_serial_count(u,serial)==1 and not market_cancels.get(int(u[0]),{}).has(serial)
   if cancelable:action=["marketCancel",int(u[0]),serial]
   elif market_cancels.get(int(u[0]),{}).has(serial):note="Cancellation requested; waiting for the queue update."
   else:note="This queue entry has no unique receipt to cancel."
  elif not g.watch.on():action=["cancel",int(u[0]),int(slot[2])]
  var over=pressable(r,action,["info",queue_title(slot)+"   ·   "+eta,note],enabled)
  frame(r,over,j==0)
  icon(k,r.grow(-3))
  if over and enabled and cancelable:
   box(r.grow(-2),Color("9527179e"))
   center("×",r.position.x,r.get_center().y+8,r.size.x,27,IVORY)
  elif j==0:bar(Rect2(r.position.x,r.end.y-6,r.size.x,6),queue_share(slot),BLACK,GOLD)
 var info="Rally point set" if u[19] else "No rally point"
 if u[1] in ["airport","carrier"] and u.size()>34 and u[34]:
  var t=u[34]
  var ready=t.planes.filter(func(a):return a[1]=="ready")
  var step=minf(29.,(w-150.)/maxf(1.,ready.size()))
  var label_w=w-step*ready.size()
  var r=Rect2(x,y+141,label_w,23)
  var traffic=g.has_method("group_storage_allowed") and g.own(u) and g.desk.traffic_available()
  var traffic_over=pressable(r,["airTraffic",int(u[0])] if traffic else ["jump",int(u[0])],["flight",t.planes])
  if traffic:
   box(r,Color("f7eac08a") if traffic_over else Color("e7d8b18a"))
   border(r,Color("937642"))
   info="%d/%d +%d · Traffic"%[t.planes.size(),t.limit,t.reserved]
   if label_w>=245:info+=" · "+str(t.strip).capitalize()
  elif traffic_over:box(r,Color("957c5035"))
  if not traffic and ready:info="%d/%d +%d   ·   %s"%[t.planes.size(),t.limit,t.reserved,t.strip.capitalize()]+("" if g.watch.on() else "   ·   Launch")
  elif not traffic:info="Aircraft %d/%d   ·   %d reserved   ·   Runway %s"%[t.planes.size(),t.limit,t.reserved,t.strip]
  txt(info,x+(4 if traffic else 0),y+157,12,INK,label_w-(8 if traffic else 0),TEXT)
  for j in ready.size():
   var plane=ready[j]
   var slot=Rect2(x+label_w+j*step,y+141,step-2,23)
   var hint="Fly to the rally point." if u[19] else "Circle the airfield."
   if plane.size()>=7:hint="%d/%d HP. "%[plane[5],plane[6]]+hint
   var over=pressable(slot,["jump",int(u[0])] if g.watch.on() else ["dispatch",int(u[0]),int(plane[4])],["info",name_for(plane[0]),"Ready in the hangar."] if g.watch.on() else ["info","Launch "+name_for(plane[0]),hint+" Arrivals have priority."])
   frame(slot,over)
   icon(plane[0],slot.grow(-1))
  return
 elif q and q[0][1]<=0 and u[1]=="market":info="Clear a finished road beside the market."
 elif q and q[0][1]<=0:info="Clear a connected exit. Deployment resumes automatically."
 elif u[1] in ["armory","university","farm","lumber","mine","refinery"]:info="Research applies across your nation."
 elif not g.session.stress:
  var rally="Rally set" if u[19] else "No rally"
  var reserved=int(g.state.pending)
  var available=w-117. if market_mode else w
  info="%s · %d pop reserved nationwide"%[rally,reserved]
  if TEXT.get_string_size(info,HORIZONTAL_ALIGNMENT_LEFT,-1,12).x>available:
   info="%s · %d reserved nationwide"%[rally,reserved]
 var wing=site_district(u)
 if wing and wing.kind:
  info=name_for(wing.kind)+" · "+("%ds to open"%ceili(wing.left*.1) if wing.left>0 else "+%d pop · 60 Money/min"%wing.capacity if wing.capacity else "%d Money earned from local deliveries"%wing.earned)
 if site_annex(u):info=annex_caption(u)
 var info_width=w
 if market_mode:
  var back=Rect2(x+w-111,y+141,111,23)
  var over=pressable(back,["marketQueue",int(u[0])],["info","Market prices","Return to the existing prices and standing policies without an order."])
  frame(back,over)
  center("Market prices",back.position.x,y+157,back.size.x,11,GOLD if over else IVORY)
  info_width-=117
 txt(info,x,y+156,12,FAINT,info_width,TEXT)

func waypoint_count(u):
 # A squad portrait represents everyone, including when the first
 # soldier has an extra order to rejoin the formation.
 if g.selected.size()>1 and g.squad_of(u):
  var route=g.squad_route(u)
  return route.turns.size() if route else 0
 return u[30].size() if u[30] else 0

# Show the restricted rifle role honestly rather than promising all aircraft.
func target_caption(d,short=false):
 if d.get("only","")=="air":return "Air only"
 if d.get("only","")=="sea":return "Sea only" if short else "Ships only"
 if d.get("anti",false) and d.get("category","")=="Infantry" and d.get("k","")!="manpad":return "Low air" if short else "Surface + helicopters/drones"
 if d.get("anti",false):return "Air + land" if short else "Air + surface"
 return "Surface" if short else "Surface targets"

func stats(u,x,y,w,civ,friendly):
 var k=u[1]
 var d=spec(k,civ)
 var list=[]
 if d.get("damage",0)>0:
  var dmg=(u[33] if u.size()>33 and u[33]>0 else d.damage)*(1.25 if friendly and k!="president" and g.state.tech.get("guns",false) else 1.)
  list.append([9,"Attack",str(snappedf(dmg,.01))])
  list.append([22,"Range","Contact" if k=="president" else str(snappedf(d.range,.01))])
  list.append(["attackRate","Reload","%.1fs"%(d.delay*.1)])
 if not d.get("b",false):
  list.append([11,"Speed","%.2f"%(d.speed)])
  if k=="worker":
   list.append([19,"Capacity",resource_amount(g.state.gathering.load) if friendly else "—"])
   list.append([maxi(int(u[22]),0) if u[21]>0 else 10,"Carrying",resource_amount(u[21])])
  if d.get("air",false) and d.facility=="airport":list.append([3,"Fuel","%ds"%ceili(u[20]*.1)])
  if list.size()<5 and not d.get("carry",0):list.append([4,"Population",int(d.get("pop",1))])
 else:
  if friendly and k in ["farm","lumber","mine","field"]:
   var ri=["farm","lumber","mine"].find(k) if k!="field" else 0
   list.append([ri,"Load",resource_amount(g.state.gathering.load)])
   list.append([20,"Labor","%.1fs"%(g.state.gathering.ticks[ri]*.1)])
  if friendly and k in ["oil","refinery"]:list.append([3,"Per pump","%s/s"%String.num(g.state.gathering.oil,1)])
  if k=="field":list.append([5,"Growth","%d%%"%mini(100,int(u[14]))])
  if d.get("capacity",0):list.append([4,"Housing","+"+str(int(d.capacity))])
  if friendly and k in ["home","flats","office"]:
   list.append([25,"City tax","%d/min"%g.state.finances.rate])
  if friendly and k in ["pipe","oil","refinery"]:
   list.append([3,"Network","+%s/s"%String.num(g.state.flow,1)])
   if k=="oil" and u.size()>34 and u[34]:list.append([3,"Reserve",int(u[34].remaining)])
  if k=="hospital":list.append([21,"Healing","5 HP/s"])
 if friendly and k in ["trade","cargo"] and u[15]=="trade" and u.size()>34 and u[34]:
  list.append([2,"On board",int(u[34].load)])
  list.append([2,"Per trip",int(u[34].value)])
 list.append([14,"Sight",int(u[27])])
 if d.get("carry",0):list.append([4,"Aboard","%d/%d"%[u[29],d.carry]])
 if list.size()<6 and d.get("damage",0)>0:list.append([23,"Targets",target_caption(d,true)])
 var spacing=floor(w*.5)
 for j in list.size():
  var v=list[j]
  var xx=x+(j%2)*spacing
  var yy=y+18+34*int(j/2)
  symbol(v[0],Rect2(xx,yy,25,25))
  txt(v[1],xx+30,yy+18,13,FAINT,spacing-100)
  right(v[2],xx+spacing-73,yy+18,63,14)
 line(x,y+121,x+w,y+121,Color("93764288"))
 var tail=d.desc
 if friendly and k in ["trade","cargo"] and u[31]=="Route blocked":tail="Route blocked. Reconnect the road or clear traffic." if k=="trade" else "Route blocked. Check the waterway between ports."
 if friendly and k=="field" and not g.watch.on():
  tail="One worker per field. Ctrl-right-click to staff nearby plots."
  var maintenance=field_maintenance_text(u)
  if maintenance:tail=maintenance
 if friendly and k=="worker":
  if u[31]=="Waiting for field supplies":tail=field_maintenance_text(u)
  elif u[15]=="blocked" or u[31]=="Route blocked":tail="Waiting for access. Clear the route or give a new order."
  elif u[15]=="idle":tail="Waiting for work." if g.watch.on() else "Right-click to work. Ctrl-right-click a field to spread out."
  elif u[15] in ["gather","return"] and u[26]>=0:
   tail="%s   ·   %.1fs base labor per load   ·   %d queued"%[db.res[int(u[26])],g.state.gathering.ticks[int(u[26])]*.1,u[30].size()]
  elif u[15]=="build":tail="%d more sites   ·   %d queued orders"%[u[24].size(),u[30].size()]
 if friendly and k=="worker" and u.size()>34 and u[34] is Dictionary and u[34].get("hush",0)>0:
  tail="Lantern Hush: %ds · half labor; hauling normal"%ceili(u[34].hush*.1)
 if friendly and k in ["fishing","cargo"] and u.size()>34 and u[34] is Dictionary and u[34].get("tide",0)>0:
  tail="Tidemirror: %ds · %s"%[ceili(u[34].tide*.1),"half fishing labor" if k=="fishing" else "dock handling paused"]
 if friendly and u.size()>34 and u[34] and k in ["pipe","oil"]:
  tail="Refinery connected" if u[34].linked else "Disconnected   ·   Drag a pipeline to a refinery under Roads."
  if k=="oil" and not u[34].remaining:tail="Spent   ·   Still gives a quarter of the flow"
 if k=="president" and d.get("melee",false):
  tail="Basic melee · Right-click hostile ground personnel"
 elif not d.get("b",false) and d.get("damage",0):
  tail=ORDER_NAMES[u[28]]+"   ·   "+target_caption(d)
 if d.get("sub",false) and friendly and u.size()>34 and u[34]:
  var sub=u[34]
  tail=("Recharge   %ds"%ceili(sub.charge*.1) if sub.charge else ("Submerged   ·   Nuclear, no need to surface" if sub.get("nuclear",false) else "Submerged   %ds"%ceili(sub.air*.1)) if sub.submerged else "Surfaced   ·   Dive ready")
  if sub.exposed:tail+="    ·    Contact   %ds"%ceili(sub.exposed*.1)
 if friendly and u.size()>34 and u[34]:
  if k=="operator":
   var sq=g.squad_of(u)
   if sq:
    var total=0
    var active=0
    var ready=0
    for id in g.selected:
     var member=g.units.get(id)
     if not member or not g.own(member) or g.squad_of(member)!=sq:continue
     total+=1
     if member.size()>34 and member[34] and member[34].get("active",false):active+=1
     elif not member[23]:ready+=1
    tail="%d/%d airborne · %d ready · %d reloading"%[active,total,ready,total-active-ready]
   else:tail="1 / 1 airborne" if u[34].active else "Reloading   %ds"%ceili(u[23]*.1) if u[23] else "Ready   ·   Right-click a surface target"
  if k=="silo" and not u[9]:
   tail="Launch in progress" if u[23] and u[34].spent else "Rearming   %ds"%ceili(u[23]*.1) if u[23] else "Empty   ·   Rearm for %d steel, %d oil, %d Money"%[g.state.rearm[2],g.state.rearm[3],g.state.rearm[4]] if u[34].spent else "Missile ready"
   if u[34].has("aim"):tail="Confirm strike   ·   Friendly fire" if db.nations[faction][0]=="Iran" else "Confirm strike   ·   Friendly fire   ·   First user must win in 8 min or lose"
 if k in ["bomber","heavyBomber"] and friendly and u.size()>34 and u[34]:tail="Bomb runs   %d / %d    ·    Shift-click to queue targets"%[u[34].bombs,3 if k=="bomber" else 2]
 if d.get("oneWay",false) and friendly:tail="One flight   ·   Right-click a target, or attack-move into the enemy"
 if k in ["runway","carrier"] and friendly and u.size()>34 and u[34]:tail="Aircraft   %d / %d    ·    Runway %s"%[u[34].planes.size(),u[34].limit,u[34].strip]
 if d.get("carry",0):tail=("Cargo   %d / %d slots   ·   Tank 6   ·   Soldier 1   ·   Lands on open ground" if d.get("vehicles",false) else "Passengers   %d / %d   ·   Right-click this unit to board")%[u[29],d.carry]
 if friendly and k not in ["worker","engineer"]:
  var pending=waypoint_count(u)
  if pending:tail="1 queued waypoint" if pending==1 else "%d queued waypoints"%pending
 if k in ["worker","engineer"] and (u[30] or u[24]):
  tail="%s   ·   %d sites left   ·   %d queued orders"%[job(u),u[24].size()+int(u[15]=="build"),u[30].size()]
 if friendly and site_annex(u):tail=annex_caption(u)
 if not friendly:tail="Allied unit   ·   Base statistics" if g.friendly(u[2]) else "Enemy unit   ·   Base statistics"
 txt(tail,x,y+146,13,INK,w,TEXT)

func formation_title():
 if producers:return "Production sites"
 if squad_totals and squad_totals.size()!=group.size():return "Task force"
 var kind=group[0][1]
 for u:Array in group:
  if u[1]!=kind:return "Task force"
 return squad_title(kind) if squad_totals else name_for(kind)

func formation():
 var x=x0+18
 var y=top
 var room=minf(x1-x-16,830.)
 var n=group.size()
 var title=formation_title()
 txt("%s   ×%d"%[title,n],x,y+35,22,INK,room-145,TITLE)
 var cols=maxi(1,floori(room/40.))
 var per=cols*3
 var pages=ceili(n/float(per))
 roster_page=clampi(roster_page,0,pages-1)
 if pages>1:
  for j in 2:
   var r=Rect2(x+room-121+j*91,y+13,28,27)
   var over=pressable(r,["page",j*2-1],["info","Selection pages","Use the wheel here to scroll through your selection."])
   frame(r,over)
   center("‹" if j==0 else "›",r.position.x,y+33,28,20,GOLD)
  center("%d / %d"%[roster_page+1,pages],x+room-94,y+32,64,13)
 elif producers:right("Shortest queue first",x+room-176,y+33,176,13,FAINT)
 else:right("Click to select   ·   Shift to remove",x+room-226,y+33,226,12,FAINT)
 for j in mini(n-roster_page*per,per):
  var u=group[j+per*roster_page]
  var r=Rect2(x+40*(j%cols),y+43+int(j/cols)*40,38,38)
  var squad=squad_totals.get(g.squad_of(u))
  var hp=squad.hp if squad else u[7]
  var capacity=squad.max if squad else u[8]
  var info="%d / %d HP   ·   %s   ·   Ctrl-click to select this type"%[hp,capacity,job(u)]
  var over=pressable(r,["select",int(u[0])],["info",squad_title(u[1]) if squad else g.unit_name(u),info])
  frame(r,over)
  var face=profile_art(u[1],int(u[2]))
  if face:h.draw_texture_rect_region(face[0],r.grow(-2),face[1])
  else:icon(u[1],r.grow(-2))
  health_bar(Rect2(r.position.x+1,r.end.y-5,36,5),float(hp)/capacity)
  if squad:
   rect(r.end.x-18,r.position.y,18,15,BLACK)
   center(str(squad.count),r.end.x-18,r.position.y+12,18,11,GOLD)
  elif u[18]:
   rect(r.end.x-14,r.position.y,14,15,BLACK)
   center(str(u[18].size()),r.end.x-14,r.position.y+12,14,11,GOLD)
func blueprint():
 var x=x0+22
 var y=top
 var k=g.place
 var d=db.types[k]
 var w=minf(x1-x-20,720.)
 var r=Rect2(x,y+26,116,115)
 frame(r,true)
 icon(k,r.grow(-5))
 x+=134
 w-=134
 txt(d.name,x,y+40,24,INK,w-87,TITLE)
 right("6 × 1" if k=="gate" else "%d × %d"%[d.get("span",d.size),d.size],x+w-80,y+39,80,16,FAINT)
 cost_row(k,x,y+54,INK)
 var mixed=k=="road" and g.has_method("unified_roads") and g.unified_roads()
 var desc="Water automatically needs a bridge." if mixed else d.desc
 if g.state.finances.gain.has(k):desc=tax_preview(k)
 txt(desc,x,y+108,14,INK,w,TEXT)
 if mixed:
  txt("Bridges cost more and build slower.",x,y+129,14,FAINT,w)
  txt("Drag · Shift to queue · Right-click: cancel",x,y+149,12,FAINT,w)
 elif g.housing_planner(k):
  txt("Ctrl-drag: block (max 16)",x,y+129,14,FAINT,w)
  txt("Shift: queue · Right-click: cancel",x,y+149,12,FAINT,w)
 else:txt("Drag to place    ·    Shift to queue    ·    Right-click to cancel" if k in ["wall","reinforced","gate","pipe","road"] else "Click to place    ·    R to turn    ·    Shift to queue    ·    Right-click to cancel" if g.can_turn(k) else "Click to place    ·    Shift to queue    ·    Right-click to cancel",x,y+145,14,FAINT,w)
func ghost(s,ok,estimate=false):
 var k=g.place
 var d=db.types[k]
 var width=d.size*43*g.zoom
 var pt=g.screen(s)
 var a=model_art(k,faction)
 var r=Rect2(pt-Vector2(.5,.72)*width,Vector2.ONE*width)
 if k=="field":r=Rect2(pt-Vector2(.5,.5)*width,Vector2.ONE*width)
 var kind=g.vis.model_for(k,faction,owner)
 if kind and kind.get("kit",false):
  var model=g.vis.lot(kind,s.x,s.y)
  var sheet=model.get("shared","shared")
  if model.has("preview"):
   model=model.preview
   a=shared_tile(int(model.slot),sheet)
  elif model.has("portrait"):a=shared_tile(int(model.portrait),sheet)
  width=model.get("portraitSpan",model.span)*28.28427*g.zoom
  r=Rect2(pt-Vector2(.5,model.get("portraitAnchor",model.anchor))*width,Vector2.ONE*width)
 if g.can_turn(k) and g.place_turn:
  var face=kind.turns[g.place_turn].face
  var art=g.vis.picture(face.texture)
  var side=art.get_width()/float(face.cols)
  a=[art,Rect2(Vector2(int(face.slot)%int(face.cols),int(face.slot)/int(face.cols))*side,Vector2.ONE*side)]
  width=face.span*28.28427*g.zoom
  r=Rect2(pt-Vector2(.5,face.anchor)*width,Vector2.ONE*width)
 # Match the visual body's growth without expanding the placement quote
 # or the snapped ground footprint.
 var growth=preload("res://visuals.gd").site_growth(k)
 if growth!=1.:r=Rect2(pt+(r.position-pt)*growth,r.size*growth)
 var tint=Color(1,.78,.32,.7) if estimate else (Color(1,1,1,.7) if ok else Color(1,.32,.25,.64))
 if ok==null:tint=Color(.78,.84,.9,.62)
 h.draw_texture_rect_region(a[0],r,a[1],tint)
func tax_preview(k):
 var f=g.state.finances
 if f.gain[k]==0:return "Add housing to support more businesses."
 return "+%d Money/min    ·    City total %d/min"%[f.gain[k],f.gain[k]+f.rate]
func cost_row(k,x,y,col):
 var d=db.types[k]
 var costs=prices(d)
 for i in costs.size():
  if costs[i]>0:
   symbol(25 if i==4 else i,Rect2(x,y,23,23))
   txt(int(costs[i]),x+27,y+17,14,col if g.state.stock[i]>=costs[i] else Color("e35f36"))
   x+=67
 symbol(20,Rect2(x,y,23,23))
 txt("%ds"%roundi(spec(k).time),x+27,y+17,14,col)
 if not d.get("b",false) and not d.get("tech",false):
  symbol(4,Rect2(x+69,y,23,23))
  txt(int(d.get("pop",1)),x+95,y+17,14,col)
func tooltip(fields):
 if fields[0]=="hero_info":
  var card=CommandCard.layout(g.size,top-80.,g.mouse,fields[1],[{"text":fields[2],"tone":"body"}],TITLE,TEXT,BOLD)
  var r=card.rect
  box(r,Color("101c1df9"))
  border(r,GOLD)
  for row in card.rows:txt(row.text,r.position.x+16,r.position.y+row.baseline,row.size,GOLD if row.tone=="title" else IVORY,card.width,row.font)
  return
 if fields[0]=="city_view":
  var width=420.
  var x=8.
  var y=top-(190. if hero_strip_rects() else 150.)
  var r=Rect2(x,y,width,106.)
  box(r,Color("101c1df9"))
  border(r,GOLD)
  txt(fields[1],x+12,y+22,16,GOLD,width-24,TITLE)
  txt(fields[2],x+12,y+43,13,IVORY,width-24,TEXT)
  txt("Alt+1–4: recall · Ctrl+Alt+1–4: save",x+12,y+65,12,IVORY,width-24)
  txt("Ctrl-click: save · Right-click a number: clear",x+12,y+85,12,OUT,width-24)
  return
 if fields[0] in ["group_slot","group_toggle"]:
  var width=420.
  var x=8.
  var height=106. if fields[0]=="group_slot" else 58.
  var y=top-height-(84. if hero_strip_rects() else 44.)
  var r=Rect2(x,y,width,height)
  box(r,Color("101c1df9"))
  border(r,GOLD)
  txt(fields[1],x+12,y+22,16,GOLD,width-24,TITLE)
  if fields[0]=="group_slot":
   txt(fields[2],x+12,y+43,13,IVORY,width-24,TEXT)
   txt("Click: select · Shift: add · Double-click: center",x+12,y+65,12,IVORY,width-24)
   txt("Ctrl: save · Ctrl+Shift: add to group · Right-click: clear",x+12,y+85,12,OUT,width-24)
  else:txt("Group keys still work; Views opens camera bookmarks.",x+12,y+42,13,IVORY,width-24)
  return
 if fields[0]=="crew":
  var r=fields[1]
  var s=g.state
  var x=clampf(g.mouse.x-85,8,g.size.x-416)
  var y=37
  var panel=Rect2(x,y,408,126)
  box(panel,Color("101c1df9"))
  border(panel,GOLD)
  border(panel.grow(-3),Color("5b5545"))
  symbol(r,Rect2(x+14,y+9,24,24))
  txt(db.res[r],x+44,y+27,18,GOLD,152,TITLE)
  right("+%s delivered   /   last 60s"%resource_amount(s.delivered[r]),x+180,y+26,212,14,Color("a3edae"))
  rect(x+15,y+39,378,1,BRASS)
  txt("%d working     ·     %s in transit     ·     %d blocked"%[totals[r],resource_amount(hauling[r]),held[r].size()],x+16,y+61,14,OUT if held[r] else IVORY,376)
  txt("%.1fs current labor · %s/load · F2 Tech tree"%[s.gathering.ticks[r]*.1,resource_amount(s.gathering.load)],x+16,y+84,14,IVORY,376)
  txt("Click to select crew     ·     Shift-click to find blockages",x+16,y+108,13,GOLD,376)
  return
 if fields[0]=="flight":
  var planes=fields[1]
  var row=37 if planes.size()<=6 else 30
  var high=53+maxi(1,planes.size())*row
  var x=clampf(g.mouse.x-129,10,g.size.x-395)
  var y=top-high-9
  box(Rect2(x,y,380,high),Color("101c1df9"))
  border(Rect2(x,y,380,high),GOLD)
  txt("Flight roster",x+17,y+30,20,GOLD,200,TITLE)
  right("FUEL  /  SERVICE",x+199,y+28,163,11,IVORY)
  if not planes:txt("No assigned aircraft",x+17,y+65,14,IVORY)
  for j in planes.size():
   var a=planes[j]
   var yy=y+42+row*j
   icon(a[0],Rect2(x+12,yy,row-3,row-3))
   txt(name_for(a[0]),x+52,yy+22,13,IVORY,149)
   if a.size()>=7:health_bar(Rect2(x+52,yy+25,140,3),float(a[5])/maxf(1.,a[6]),BLACK,GOLD)
   txt(a[1].capitalize(),x+203,yy+22,12,GOLD,93)
   right("%ds"%ceili((a[2] if a[1]=="servicing" else a[3])*.1),x+298,yy+22,64,13,IVORY)
  return
 var k=fields[0]
 var detailed=db.types.has(k)
 var message=fields[2] if k=="info" else db.types[k].desc if detailed else ORDER_INFO.get(k,navigation_hint(k))
 if k=="field":
  var flag=g.session.get("finiteFarmRules",0)
  var finite=(flag is int or flag is float) and float(flag)==1. and ((g.has_method("local_rule_active") and g.local_rule_active("finiteFarms")) or (g.has_method("shared_rule_active") and g.shared_rule_active(1)))
  message="One farmer per plot. The assigned worker automatically replants at the current Field cost, or waits if you lack supplies." if finite else "One farmer per plot. Begins farming automatically; no paid replanting."
 if k=="road" and g.has_method("unified_roads") and g.unified_roads():message="Drag a road. Water needs expensive, slower bridge sections. Turn on dry land."
 if FantasyVFX.id_from_order(k)!="":message=ProphetPaint.effect_info(FantasyVFX.id_from_order(k))+" Moves into range before casting if needed. Shared 15-second recharge; God mode bypasses recharge."
 if k=="prophetPage":message="Switch between the two pages of eight visual effects."
 if k=="prophetSurge":message="Charge and burst a huge circular fantasy wave around the Prophet. Enemy ground units take game damage and are knocked back; riflemen fall and recover."
 if k in CIVIC_POWERS and g.state.has("civic"):
  var civics=g.state.civic
  message+="  ·  +%d/min"%civics.rate
 if k in ANNEX_ORDERS:
  var offer=site_annex(unit).get("options",{}).get(k,{})
  var cost=offer.get("cost",[])
  message="Cancel installation and refund paid supplies." if k=="annexCancel" else "Permanently accept %s deliveries here. No extra cargo or income."%db.res[ANNEX_CHOICES.find(k)]
  if cost.size()==5 and k!="annexCancel":message+="  ·  %d Timber, %d Steel, %d Money  ·  %ds"%[cost[1],cost[2],cost[4],ceili(offer.time*.1)]
 if k in InvokerPaint.ORDERS:
  if k=="sanctuaryCharter":message="120 Timber · 60 Steel · 150 Money · 20s. Opens Invoker training and 6-tile protection."
  elif k=="sanctuaryCancel":message="Cancel Charter installation and refund exactly what was paid."
  elif k=="sanctuaryArchive":message="90 Timber · 60 Steel · 180 Money · 25s. Radius 8; +2 Faith/s nearby (nonstacking)."
  elif k=="sanctuaryArchiveCancel":message="Cancel Archive research and refund exactly what was paid."
  elif k=="invokerCancel":message="Cancel approach or concentration and retain all Faith."
  elif k=="invokerHush":message="45 Faith · 3s channel · range 8 · radius 4. Half worker labor for 12s, both sides. Sanctuary exempts."
  elif k=="invokerStone":message="65 Faith · 3s channel · range 8 · radius 4. Civilian completed sites lose 10% max HP, nonlethal. Both sides."
  elif k=="invokerTide":message="55 Faith · 3s · range 8 · water radius 4. Both sides: 18s half fishing, dock pause; cargo safe."
  elif k=="invokerMend":message="50 Faith · 3s · range 8 · radius 3. Mend own completed civilian sites by 10% max HP. Sanctuary exempts."
 if k in DISTRICT_ORDERS:
  if k=="districtExchange":message="%s Money per 10 worker resources delivered here."%String.num(float(site_district(unit).get("commissionRate",1.)),3)
  var offer=site_district(unit).get("options",{}).get(k,{})
  var cost=offer.get("cost",[])
  if cost.size()==5 and k!="districtCancel":message+="  ·  %d Timber, %d Steel, %d Money  ·  %ds"%[cost[1],cost[2],cost[4],ceili(offer.time*.1)]
 if k=="wonder":message=wonder_price()+"   ·   Public site"
 if g.state.has("commandFocus"):
  if k=="army":message="Select all except the crowned tank or its transport."
  if k=="homebase":message="%s finds your capital or town center. %s finds your command tank."%[Hotkeys.label(g,"hq"),Hotkeys.label(g,"hq",Hotkeys.CTRL)]
 var title=fields[1] if k=="info" else name_for(k)
 var note=fields[1] if detailed else ""
 if detailed and civilian_card_eligibility(k):note=blocked(k)
 if detailed and g.state.get("researchPrices",{}).has(k) and note!="Already researching":title+="   ·   Copy discount"
 if k.begins_with("buy") or k.begins_with("sell"):message="Shared market prices move after each lot. A five-lot trade uses the changing quote and stops if supplies run out."
 # An unavailable order gives its reason under the description.
 var reason=str(fields[1]) if not detailed and k!="info" else ""
 if k=="repeatWorkers" and not reason:
  var repeat=site_recruitment(unit)
  if repeat:
   var target=int(repeat.target)
   reason="%d workers + %d queued · %s"%[repeat.workers,repeat.queued,"Target %d: %s"%[target,repeat.status] if target else "Off"]
 if not detailed and not reason:reason=market_card_blocker(k)
 # Attach exact quote and current selection context, not example costs.
 # Keep the existing authoritative blocker string and existing action routing.
 var sections=[]
 var queued_research=detailed and db.types[k].get("tech",false) and note=="Already researching"
 if queued_research:
  sections.append({"text":"Research queued. No further payment required.","tone":"quote","bold":true})
  sections.append({"text":"Cancel from the production queue to refund the original payment.","tone":"body"})
 elif detailed:
  var d=db.types[k]
  var amounts=[]
  var short=[]
  var quoted=prices(d)
  for i in quoted.size():
   if quoted[i]<=0:continue
   amounts.append("%d %s"%[int(quoted[i]),db.res[i]])
   if quoted[i]>g.state.stock[i]:short.append("%d %s"%[ceili(quoted[i]-g.state.stock[i]),db.res[i]])
  sections.append({"text":"Cost: "+(" · ".join(amounts) if amounts else "None"),"tone":"quote","bold":true})
  var timing="Base work: %ds"%roundi(spec(k).time)
  if not d.get("b",false) and not d.get("tech",false):timing+=" · Population: %d"%int(d.get("pop",1))
  sections.append({"text":timing,"tone":"body"})
  if short:sections.append({"text":"Short: "+", ".join(short),"tone":"blocked"})
  var eligible=[]
  if not d.get("b",false):
   eligible=civilian_producers(k) if civilian_card_eligibility(k) else producers.filter(func(u):return u[17].has(k))
   if eligible:
    var used=0
    for u in eligible:used+=u[18].size()
    var limit=int(db.queueLimit)*eligible.size()
    sections.append({"text":"Selected eligible queues: %d / %d slots used (%d %s)"%[used,limit,eligible.size(),"facility" if eligible.size()==1 else "facilities"],"tone":"body"})
    if used>=limit and not note:note="All eligible queues are full."
  if note=="" and g.state.get("finances",{}).get("gain",{}).has(k):
   sections.append({"text":tax_preview(k),"tone":"body"})
  if note:sections.append({"text":note,"tone":"blocked","bold":true})
  elif short.is_empty() and (d.get("b",false) or not eligible.is_empty()):sections.append({"text":"Ready to choose placement." if d.get("b",false) else "Ready to request queue order.","tone":"gesture","bold":true})
 elif reason:sections.append({"text":reason,"tone":"blocked" if fields[1] or market_card_blocker(k) else "body","bold":true})
 if k=="buildPriority":
  sections.append({"text":"Prefer this nearby site after building.","tone":"body"})
  sections.append({"text":"Queues and harvesting come first. No reassignment or speed boost.","tone":"body"})
 elif k=="repeatWorkers":
  sections.append({"text":"Off / 10 / 25 / 50 / 100 workers across your economy.","tone":"body"})
  sections.append({"text":"Paid, idle site, open exit. Shift-click off.","tone":"body"})
 elif message:sections.append({"text":message,"tone":"body"})
 if k!="info" and not queued_research:
  var gesture=card_gesture(k,str(fields[2]))
  if gesture:sections.append({"text":gesture,"tone":"gesture","size":13,"bold":true})
 var card=CommandCard.layout(g.size,top,g.mouse,title,sections,TITLE,TEXT,BOLD)
 var r=card.rect
 box(r,Color("101c1df9"))
 border(r,GOLD)
 border(r.grow(-3),Color("5b5545"))
 var colors={"title":GOLD,"quote":GOLD,"blocked":OUT,"gesture":Color("a6d8d2"),"body":IVORY}
 for row in card.rows:txt(row.text,r.position.x+16,r.position.y+row.baseline,row.size,colors[row.tone],card.width,row.font)

# Display actual configured primary navigation keys while preserving all
# existing positional aliases in the command map (including F for Projects).
# Presentation-only current one-lot affordability. The server still
# quotes each lot at execution, and existing click/Shift behavior is unchanged.
func market_card_blocker(k):
 if not (k.begins_with("buy") or k.begins_with("sell")) or not g.state.has("market") or g.state.get("god",false):return ""
 var idx=int(k[-1])
 var m=g.state.market
 var selling=k.begins_with("sell")
 var need=int(m.lot)-g.state.stock[idx] if selling else int(m.buy[idx])-g.state.stock[4]
 return "Need %d more %s for one lot."%[ceili(need),db.res[idx] if selling else db.res[4]] if need>0 else ""

func card_key(k,slot):
 if k=="production":return Hotkeys.label(g,"production")
 if k=="idle":return Hotkeys.label(g,"idle")
 if k=="homebase":return Hotkeys.label(g,"hq")
 return str(slot)

func card_gesture(k,slot):
 var pieces=[]
 if db.types.has(k):
  var d=db.types[k]
  if d.get("b",false):pieces.append("Click: choose placement · Right-click or Esc: cancel · Hold Shift to place several.")
  elif d.get("tech",false):pieces.append("Click: queue one research order.")
  elif k=="invoker":pieces.append("Click: queue one Invoker.")
  elif d.get("squad",0)>1:pieces.append("Click: train a squad of %d · Shift-click: queue up to five squads."%int(d.squad))
  else:pieces.append("Click: train one · Shift-click: queue up to five.")
  if bulk_recruitment(k):pieces.append("Ctrl+Shift-click: up to 25 orders total across selected producers.")
 elif k=="production":pieces.append("Click: next active project · Shift-click: waiting queues.")
 elif k=="idle":pieces.append("Click: next idle worker · Shift-click: all idle workers.")
 elif k=="repeatWorkers":pieces.append("Click: cycle worker target · Shift-click off.")
 elif k=="buildPriority":pieces.append("Click: toggle construction priority.")
 elif k.begins_with("buy") or k.begins_with("sell"):pieces.append("Click: one lot · Shift-click: five lots. Each trade follows current market prices.")
 elif k=="rally":pieces.append("Click this button, then click destination. Right-click terrain also sets rally.")
 elif k=="demolition":pieces.append("Click: remove one selected unit or structure. Delete key also works.")
 elif k=="clear":pieces.append("Click: clear selection. Esc clears selection if no placement is active.")
 elif k=="vision":pieces.append("Click or O: toggle selected sight overlay.")
 elif k in SHAPES:pieces.append("Select one squad or multiple mobile units. Hold right-click on empty ground and drag to face; on a selected unit to turn in place. With several units or squads, farther = wider; inward = more rows. Shift at press queues; Esc cancels.")
 elif k=="map":pieces.append("Click: cycle map filter.")
 elif k=="communityWorkday" or k in CIVIC_POWERS or k in DISTRICT_ORDERS or k in ANNEX_ORDERS:pieces.append("Click to use with the current eligible own selection.")
 elif k in InvokerPaint.SPELLS:pieces.append("Click: choose an eligible area. Right-click or Esc cancels selection.")
 elif k in InvokerPaint.ORDERS:pieces.append("Click to use with the current eligible own selection.")
 elif k in ["homebase","workers","army","center","stop","fish","engineering","orders","lock","unlock","unload"]:pieces.append("Click to use.")
 # Only show the rendered dynamic shortcut if it still maps to the
 # actual card, or is a fixed global action. Never claim an overwritten key.
 var fixed=k in ["production","idle","homebase","workers","army","clear","demolition"]
 var primary=card_key(k,slot)
 if primary and (fixed or shortcuts.get(slot,"")==k):
  pieces.append("Key: "+primary+(" · Grid alias: "+slot if slot and slot!=primary and shortcuts.get(slot,"")==k else ""))
 return "  ".join(pieces)

func map_layout():
 map_center=Vector2(x1+169,top+89)
 var across=float(g.vis.mapn)
 scale_x=131./across
 scale_y=69./across
 map_shape=PackedVector2Array([map_point(Vector2.ZERO),map_point(Vector2(across,0)),
  map_point(Vector2.ONE*across),map_point(Vector2(0,across)),map_point(Vector2.ZERO)])

func map_point(p):
 return project_tile(p,g.vis.mapn)

func project_tile(p:Vector2,edge:float)->Vector2:
 return map_center+Vector2((p.x-p.y)*scale_x,(p.x+p.y-edge)*scale_y)

# Start a gesture only on the painted diamond. Once dragging, mini_click
# still clamps to the nearest legal tile when the pointer leaves the map.
func on_map(p):
 return not map_shape.is_empty() and Geometry2D.is_point_in_polygon(p,map_shape)

func mini_click(p):
 var d=p-map_center
 var sx=d.x/(2.*scale_x)
 var sy=d.y/(2.*scale_y)
 return (Vector2.ONE*g.vis.mapn*.5+Vector2(sy+sx,sy-sx)).clamp(Vector2.ZERO,Vector2.ONE*g.vis.mapn)
# Public warnings contain a destination, not permission to locate the silo.
# Remember only launch sites observed in a visibility-filtered snapshot.
func track_launches(strikes,visible,tick):
 if not strikes:
  launches.clear()
  return
 var active={}
 for warning in strikes:
  var id=int(warning.from)
  var silo=visible.get(id)
  if tick<=warning.lift and silo and silo[1]=="silo":
   active[id]=[warning.end,Vector2(silo[3],silo[4])]
  elif launches.has(id) and launches[id][0]==warning.end:
   active[id]=launches[id]
 launches=active

func route_progress(warning,tick):
 # The rising model clears its door at launch phase 68. The incoming
 # model takes over for the last 24 ticks. Use the interpolated clock.
 return clampf((tick-warning.lift-17.)/(warning.end-24.-warning.lift-17.),0.,1.)

func impact_outline(warning):
 # Project a circle in tile space through the same transform as units.
 # Its width and height both depend on the actual battlefield size.
 var center_tile=Vector2(warning.x,warning.y)
 var radius=float(warning.get("radius",16))
 var points=PackedVector2Array()
 for i in 32:
  points.append(map_point(center_tile+Vector2.from_angle(TAU*i/32.)*radius))
 points.append(points[0])
 return points

func draw_launch(warning):
 var danger=map_point(Vector2(warning.x,warning.y))
 var source=launches.get(int(warning.from))
 var tick=g.motion.cursor
 if source and tick>=warning.lift:
  var origin=map_point(source[1])
  var t=route_progress(warning,tick)
  var pt=origin.lerp(danger,t)
  if origin.distance_squared_to(danger)>1.:
   h.draw_dashed_line(origin,danger,Color("ffbc78b0"),1.5,4.)
   if t>0.:h.draw_line(origin,pt,Color("ff7448"),2.,true)
  h.draw_circle(pt,4.,BLACK)
  h.draw_circle(pt,2.6,GOLD)
 # All players retain the impact warning, even when the source is hidden.
 h.draw_polyline(impact_outline(warning),Color("ff5238"),2.,true)

# Keep the smallest troop marks just over one pixel on Huge maps.
func marker_scale():
 return clampf(184./float(g.vis.mapn),.59,1.)

# The grid supplies immutable, non-tree anchors in draw order. Retain
# one L8 offset and one explored flag per anchor, never the fog image.
func index_supply_tiles(candidates:Array,edge:int)->bool:
 supply_tiles.resize(candidates.size())
 supply_known.resize(candidates.size())
 for i in candidates.size():
  var n=candidates[i]
  var x=int(n[1])
  var y=int(n[2])
  if x<0 or x>=edge or y<0 or y>=edge:return false
  supply_tiles[i]=x+y*edge
 return true

# Supply marks depend on exploration (nonzero), not current sight.
# Read only the base L8 image, even when raw fog includes mip levels.
# Large changes use the linear rebuild instead of repeated array shifts.
const SUPPLY_EDIT_LIMIT=8
const SUPPLY_FOOD=Color("f6a557")
const SUPPLY_STEEL=Color("c6d2e0")
func update_supply_exploration(pixels:PackedByteArray,rebuild:bool,width:float)->bool:
 var edits:=PackedInt32Array()
 for i in supply_tiles.size():
  var known=int(pixels[supply_tiles[i]]!=0)
  if supply_known[i]!=known:
   supply_known[i]=known
   if not rebuild:
    if edits.size()==SUPPLY_EDIT_LIMIT:rebuild=true
    else:edits.append(i)
 if rebuild:return true
 if edits.is_empty():return false
 # Apply in source order. Earlier edits already match the new flags, so
 # the explored prefix gives the exact insertion or removal position.
 var rows
 var half_line=Vector2(width*.5,0.)
 for i in edits:
  var slot=supply_known.slice(0,i).count(1)
  if supply_known[i]:
   if rows==null:rows=g.minimap_resources()
   var node=rows[i]
   var pt=map_point(Vector2(node[1],node[2]))
   supply_lines.insert(slot*2,pt-half_line)
   supply_lines.insert(slot*2+1,pt+half_line)
   supply_colors.insert(slot,SUPPLY_FOOD if node[5]==0 else SUPPLY_STEEL)
  else:
   supply_lines.remove_at(slot*2+1)
   supply_lines.remove_at(slot*2)
   supply_colors.remove_at(slot)
 return false

func draw_supplies():
 var width=1.8*marker_scale()
 var sight=g.vis.visibility
 var sight_id=sight.get_instance_id() if sight else 0
 var revision=g.minimap_supply_revision() if g.has_method("minimap_supply_revision") else -1
 var layout_changed=supply_center!=map_center or supply_edge!=g.vis.mapn
 if layout_changed or supply_revision!=revision or supply_sight_id!=sight_id:
  var rebuild=true
  var candidates
  var source=g.minimap_supply_source_revision() if g.has_method("minimap_supply_source_revision") else -1
  var indexed=source>=0 and sight and sight.get_format()==Image.FORMAT_L8 and sight.get_size()==Vector2i(g.vis.mapn,g.vis.mapn)
  var refresh=supply_tiles.is_empty() or supply_edge!=g.vis.mapn or source>supply_revision
  if indexed and refresh:
   candidates=g.minimap_resources()
   indexed=index_supply_tiles(candidates,g.vis.mapn)
  if indexed:
   # Always update flags before drawing, including source and layout changes.
   rebuild=update_supply_exploration(sight.get_data(),refresh or layout_changed,width)
  else:
   supply_tiles.clear()
   supply_known.clear()
  supply_edge=g.vis.mapn
  supply_revision=revision
  supply_sight_id=sight_id
  supply_center=map_center
  if rebuild:
   var half_line=Vector2(width*.5,0.)
   supply_lines.clear()
   supply_colors.clear()
   if candidates==null:candidates=g.minimap_resources() if g.has_method("minimap_resources") else g.nodes.values()
   for i in candidates.size():
    var n=candidates[i]
    if indexed:
     if not supply_known[i]:continue
    elif n[5]==1 or sight and sight.get_pixel(int(n[1]),int(n[2])).r==0:continue
    var pt=map_point(Vector2(n[1],n[2]))
    supply_lines.append(pt-half_line)
    supply_lines.append(pt+half_line)
    supply_colors.append(SUPPLY_FOOD if n[5]==0 else SUPPLY_STEEL)
 if not supply_lines.is_empty():h.draw_multiline_colors(supply_lines,supply_colors,width)

# Retain the ordered batches only across exact accepted source transitions.
# A small set of existing civilian workers may change their non-marker
# attributes or move within the same displayed pixel. Everything else uses
# the original rebuild, including any unknown, new, or dense changed row.
# A direct/legacy command deck can draw markers without a match session.
# Only a known numeric seat may authorize accepted-snapshot reuse.
func marker_session_seat():
 var session=g.get("session")
 var seat=session.get("seat",null) if session is Dictionary else null
 return int(seat) if (seat is int or seat is float) and is_finite(float(seat)) else null

func marker_basis_matches()->bool:
 var seat=marker_session_seat()
 return seat!=null and marker_center!=null and marker_center==map_center and marker_mode==mode and marker_edge==g.vis.mapn and marker_seat==seat and marker_palette==g.vis.palette

func marker_source_matches()->bool:
 return is_same(marker_source,g.units) and marker_basis_matches()

func invalidate_marker_source():
 marker_source={}
 marker_palette=[]
 marker_reusable=false

func advance_marker_source(previous:Dictionary,fresh:Dictionary,changed:Dictionary,gone,reset:bool):
 if reset or not is_same(marker_source,previous) or not marker_basis_matches() or not gone.is_empty() or changed.size()>16 or fresh.size()!=previous.size():
  invalidate_marker_source()
  return
 for id in changed:
  var old=previous.get(id)
  var row=changed[id]
  if old==null or not is_same(fresh.get(id),row) or int(row[0])!=int(id) or old[1]!="worker" or row[1]!="worker" or old[2]!=row[2] or map_point(Vector2(old[3],old[4])).round()!=map_point(Vector2(row[3],row[4])).round():
   invalidate_marker_source()
   return
 marker_source=fresh
 marker_reusable=true

func rebuild_unit_markers():
 marker_center=map_center
 marker_mode=mode
 marker_edge=g.vis.mapn
 marker_source=g.units
 marker_reusable=false
 var seat=marker_session_seat()
 marker_seat=seat if seat!=null else -1
 marker_palette=g.vis.palette.duplicate()
 var scale:float=marker_scale()
 marker_batches.clear()
 var batch:MarkerBatch
 var palette:=PackedColorArray()
 for tint in g.vis.palette:palette.append(tint.lightened(.11))
 # Consecutive rows often share a type. Reuse only type-level decisions
 # for this rebuild. Ownership and submarine tracking are per row.
 var previous=null
 var hidden:=false
 var hq:=false
 var own_only:=false
 var sub:=false
 var width:=0.
 for u:Array in g.units.values():
  var kind=u[1]
  if kind!=previous:
   previous=kind
   var d:Dictionary=db.types[kind]
   hq=kind=="hq"
   own_only=kind=="fpv"
   var building:bool=d.get("b",false)
   var economic:bool=kind=="worker" or building
   hidden=not hq and (mode==1 and economic or mode==2 and not economic)
   sub=d.get("sub",false)
   width=scale*(5. if hq else 2.9 if building else 1.8)
  if hidden:continue
  if own_only and not g.own(u):continue
  if sub and u.size()>34 and u[34] and not u[34].track:continue
  var p:=project_tile(Vector2(u[3],u[4]),marker_edge).round()
  if not batch or batch.width!=width:
   batch=MarkerBatch.new(width)
   marker_batches.append(batch)
  batch.add(p,palette[int(u[2])])
  if hq:
   batch.outline=Rect2(p-Vector2.ONE*(width*.5+1.),Vector2.ONE*(width+2.))
   batch=null

func draw_unit_markers():
 # Only the snapshot owns these positions. Camera, strike and ping
 # overlays are drawn separately so they stay live between updates.
 if marker_center!=map_center or marker_mode!=mode or marker_edge!=g.vis.mapn:
  rebuild_unit_markers()
 for batch in marker_batches:
  h.draw_multiline_colors(batch.lines,batch.colors,batch.width)
  if batch.outline.has_area():border(batch.outline,GOLD)

func draw_camera_view():
 var a=map_point(g.at(Vector2(0,32)))
 var b=map_point(g.at(Vector2(g.size.x,top)))
 var view=Rect2(a,b-a)
 # If the farthest corner fits, the whole view is inside the diamond.
 var far_corner=(view.get_center()-map_center).abs()+view.size*.5
 if on_map(map_center+far_corner):
  # Keep the locator readable on bright snow and pale player marks, without
  # changing the exact one-pixel white frame or touching the chart texture.
  h.draw_rect(view,Color("101820"),false,3.)
  border(view,Color.WHITE)
  return
 var box_points=PackedVector2Array([a,Vector2(b.x,a.y),b,Vector2(a.x,b.y)])
 for outline in Geometry2D.intersect_polygons(box_points,map_shape):
  outline.append(outline[0])
  h.draw_polyline(outline,Color("101820"),3.,true)
  h.draw_polyline(outline,Color.WHITE,1.,true)

func tactical_map():
 var y=top
 map_layout()
 h.draw_polyline(map_shape,BLACK,7.,true)
 h.draw_polyline(map_shape,BRASS,3.5,true)
 h.draw_set_transform_matrix(Transform2D(Vector2(scale_x,scale_y),Vector2(-scale_x,scale_y),map_shape[0]))
 h.draw_texture(g.vis.mini,Vector2.ZERO)
 if g.vis.shade:h.draw_texture(g.vis.shade,Vector2.ZERO)
 h.draw_set_transform(Vector2.ZERO)
 if g.state.has("hill"):
  var radius=g.state.hill.radius*sqrt(2.)
  g.draw_hill(h,map_center,radius*scale_x,radius*scale_y,true)
 var scale=marker_scale()
 if mode==2:
  var oil=4.5*scale
  for a in g.state.deposits:
   if a[2]<=0:continue
   var v=map_point(Vector2(a[0],a[1]))
   box(Rect2(v-Vector2.ONE*oil*.5,Vector2.ONE*oil),GOLD)
   box(Rect2(v-Vector2.ONE*oil*.25,Vector2.ONE*oil*.5),BLACK)
  draw_supplies()
 for ping in g.state.get("echoes",[]):
  var pp=map_point(Vector2(ping[0],ping[1]))
  border(Rect2(pp.x-3,pp.y-3,7,7),Color(g.vis.palette[int(ping[2])],.85))
 var remembered=maxf(2.4,3.6*scale)
 for u in g.last_seen.values():
  if mode==1 and u[1]!="hq":continue
  var last=map_point(Vector2(u[3],u[4])).round()
  border(Rect2(last-Vector2.ONE*remembered*.5,Vector2.ONE*remembered),Color(g.vis.palette[int(u[2])],.68))
 draw_unit_markers()
 # Draw spotted commanders last so ordinary dots cannot cover them.
 for number in g.state.get("commandTanks",[]):
  var tank=g.units.get(int(number))
  if tank==null:continue
  var at=map_point(Vector2(tank[3],tank[4])).round()
  rect(at.x-2,at.y-2,4,4,g.vis.palette[int(tank[2])])
  border(Rect2(at-Vector2.ONE*4,Vector2.ONE*8),GOLD)
 if g.state.has("wonder"):
  for site in g.state.wonder.sites:
   wonder_star(h,map_point(Vector2(site.x,site.y)),6.,g.vis.palette[int(site.i)])
# Only existing public totals can create an input or layout region.
func score_rows():
 return preload("res://score_display.gd").received(g.state.get("playerScores",[]),g.session.get("players",[]),g.vis.get("palette"))

func toggle_scores():
 if score_rows().is_empty():return
 scores_open=not scores_open
 g.dash_age=1.
 g.set_player_scores_visible(scores_open)

# Reserve the four dispatch buttons above the panel, even before the first
# alert arrives. This keeps the F6 target fixed during a busy fight.
func score_row_height(count):
 var room=g.size.y-g.panel_y-1.-SCORE_HEADER-204.
 return clampf(floorf(room/maxi(1,count)),16.,SCORE_ROW)

func score_area(rows=null):
 if rows==null:rows=score_rows()
 if rows.is_empty():return Rect2()
 var height=SCORE_HEADER+(rows.size()*score_row_height(rows.size()) if scores_open else 0.)
 var w=328. if scores_open else 114.
 var r=Rect2(g.size.x-5.-w,g.size.y-g.panel_y-height-1.,w,height)
 # Leave the observer's follow controls accessible on shorter displays.
 if g.watch.on() and r.intersects(g.watch.area()):r.position.x-=338.
 return r

func draw_scores():
 var rows=score_rows()
 if rows.is_empty():return
 var r=score_area(rows)
 var x=r.position.x
 var y=r.position.y
 box(r,Color("10181ae8"))
 rect(x,y,r.size.x,SCORE_HEADER,Color("283839"))
 border(r,BRASS)
 txt("F6   Hide scores" if scores_open else "F6   Show scores",x+8,y+17,12,GOLD,r.size.x-16)
 if not scores_open:return
 right("Economy",x+159,y+17,78,12,GOLD)
 right("Military",x+241,y+17,78,12,GOLD)
 y+=SCORE_HEADER
 var row_height=score_row_height(rows.size())
 var statuses=g.state.get("statusRows",[])
 for row_index in rows.size():
  var row=rows[row_index]
  var i=int(row[0])
  var tint=g.vis.palette[i]
  var mine=i==int(g.session.get("seat",-1))
  var dead=statuses is Array and i<statuses.size() and statuses[i] is Array and not statuses[i].is_empty() and statuses[i][0]==true
  if mine:rect(x+1,y,r.size.x-2,row_height,Color(tint,.20))
  elif row_index%2:rect(x+1,y,r.size.x-2,row_height,Color(1,1,1,.045))
  var ink=Color("99a6a6") if dead else GOLD if mine else IVORY
  rect(x+9,y+(row_height-10.)*.5,10,10,tint)
  var baseline=y+floorf(row_height*.5)+5.
  txt(g.session.players[i].name,x+26,baseline,13,ink,132)
  right(str(int(row[1])),x+159,baseline,78,13,ink)
  right(str(int(row[2])),x+241,baseline,78,13,ink)
  y+=row_height

# The leader locator in the private snapshot also describes the outer
# transport or HQ for a boarded, lost or training hero.
# Keep the keyboard shortcut available independently of the visible strip.
func hero_card_available():
 return g.state.has("hero") and not g.watch.on() and not g.session.get("stress",false) and not g.state.get("dead",false) and g.state.get("win",-1)==-1

# Only the selected local hero gets the support radius. Never draw it for a
# rival, spectator or passenger, even if a rewind reused an old unit ID.
func hero_rank_for(u):
 if not u or u[1]!="president" or not g.own(u) or g.watch.on():return {}
 var info=g.state.get("hero",{})
 if info.get("status","")!="field" or int(info.get("focus",0))!=int(u[0]):return {}
 return info.get("leadership",{})

# The field canvas has already set the same isometric transform as sight.
func hero_support_ring(u,zoom):
 var rank=hero_rank_for(u)
 if rank:h.draw_arc(Vector2.ZERO,28.284*zoom*rank.radius,0,TAU,96,Color("a2ed9ea6") if rank.active else Color("a0b5a269"),1.25,true)

static func workday_caption(day):
 if day.get("remaining",0)>0:
  return "%s • %ds left"%["Active" if day.get("active",false) else "Paused",ceili(day.remaining*.1)]
 if day.get("cooldown",0)>0:return "Recharging • %ds left"%ceili(day.cooldown*.1)
 var reason=str(day.get("blocked","Unavailable"))
 return reason if reason else "Ready • +50% labor for 20s"

static func hero_stewardship(rank):
 var bonus=int(rank.get("stewardship",0))
 return "+%d%% nearby Food & Timber deliveries"%bonus if bonus else "Level 2 unlocks +5% Food & Timber deliveries."

static func hero_progress(rank):
 return 1. if not rank.next else clampf((rank.xp-rank.from)/maxf(1.,rank.next-rank.from),0.,1.)

# Own hero's detail area. The left command grid still shows its usual
# abilities; this panel explains the separate civilian leadership progression.
func hero_leadership(rank,x,y,w,speed,sight):
 txt("Leadership  ·  Level %d"%int(rank.level),x,y+31,19,INK,w-90,TITLE)
 right("Max level" if not rank.next else "%s / %d XP"%[String.num(rank.xp,1),int(rank.next)],x+w-88,y+30,88,13,INK)
 bar(Rect2(x,y+39,w,9),hero_progress(rank),Color("67563f"),GREEN)
 txt("Active: resting" if rank.active else "Paused: stop and stay safe for five seconds",x,y+70,15,Color("3f7a32") if rank.active else RED,w)
 txt("%s HP/s each  ·  %d workers  ·  %d tiles"%[String.num(rank.rate,1),int(rank.maxWorkers),int(rank.radius)],x,y+92,14,INK,w)
 txt(hero_stewardship(rank),x,y+116,13,INK,w,TEXT)
 txt("Nearby deliveries earn XP; rank survives replacement.",x,y+137,13,FAINT,w,TEXT)
 txt("Speed %.2f   ·   Sight %d"%[speed,int(sight)],x,y+155,12,FAINT,w,TEXT)

# Known hero IDs are stable across civilizations, selected skins, and saves.
# An unfamiliar custom hero can still use the pre-existing model portrait.
static func hero_portrait_crop(tile):
 return Rect2(tile.position+Vector2(64,0),Vector2(128,128))

static func hero_face_region(number:int)->Rect2:
 var index=number-189
 if index<0 or index>37:return Rect2()
 return Rect2((index%FACE_COLUMNS)*FACE_SIZE,floori(float(index)/FACE_COLUMNS)*FACE_SIZE,FACE_SIZE,FACE_SIZE)

# Match the current immutable snapshot only once, rather than searching the
# unit table during every hover/paint. Recheck the row at the instant of use.
func deployed_prophets():
 if not g.session.get("invoker",false) or g.session.get("online",false):return []
 var seat=int(g.session.get("seat",-1))
 if not is_same(hero_snapshot,g.units) or hero_seat!=seat:
  hero_snapshot=g.units
  hero_seat=seat
  prophet_ids=[]
  for u in g.units.values():
   if u[1]=="prophet" and g.own(u) and u[7]>0 and not u[9]:
    prophet_ids.append(int(u[0]))
  prophet_ids.sort()
 return prophet_ids.filter(func(id):return eligible_prophet(id)!=null)

func eligible_prophet(id):
 if not g.session.get("invoker",false) or g.session.get("online",false):return null
 var u=g.units.get(id)
 return u if u and u[1]=="prophet" and g.own(u) and u[7]>0 and not u[9] else null

# Align portraits with the hotkeys. Large numbers use a bounded pager so
# every Prophet can be selected without covering the battlefield/minimap.
func hero_strip_rects():
 if not g.has_method("group_controls_allowed") or g.page!="game" or not g.group_controls_allowed() or g.session.get("stress",false):return []
 var y=g.size.y-g.panel_y-80.
 var cards=[]
 if hero_card_available():cards.append([Rect2(300,y,62,74),0])
 var prophets=deployed_prophets()
 var available=maxi(2,mini(4,floori((g.size.x-300.-220.)/66.)-cards.size()))
 var overflow=prophets.size()>available
 var per_page=available-1 if overflow else available
 var pages=maxi(1,ceili(float(prophets.size())/per_page))
 prophet_strip_page=posmod(prophet_strip_page,pages)
 for id in prophets.slice(prophet_strip_page*per_page,(prophet_strip_page+1)*per_page):
  cards.append([Rect2(300+cards.size()*66,y,62,74),id])
 if overflow:cards.append([Rect2(300+cards.size()*66,y,62,74),-1,prophet_strip_page+1,pages])
 return cards

func hero_strip_contains(at):
 for item in hero_strip_rects():
  if item[0].has_point(at):return true
 return false

func press_hero_strip(e):
 for item in hero_strip_rects():
  if not item[0].has_point(e.position):continue
  if e.button_index==MOUSE_BUTTON_LEFT and not e.alt_pressed:
   if item[1]==0:focus_hero(e.double_click)
   elif item[1]==-1:prophet_strip_page+=1;g.refresh()
   else:focus_prophet(int(item[1]),e.double_click)
  return true # all mouse buttons here are HUD, never ground orders/pings
 return false

func focus_prophet(id,center=true):
 var u=eligible_prophet(id)
 if u:
  focus_id(id,center)
  return true
 return false

func draw_hero_strip():
 for item in hero_strip_rects():
  if item[1]==0:hero_card(item[0])
  elif item[1]==-1:
   var r=item[0]
   var hot=pressable(r,["prophet_next"],["hero_info","Prophets","Next portrait page · %d/%d"%[item[2],item[3]]])
   frame(r,hot,false)
   center("Next",r.position.x+3,r.position.y+31,r.size.x-6,14,IVORY)
   center("%d/%d"%[item[2],item[3]],r.position.x+3,r.end.y-12,r.size.x-6,10,IVORY)
  else:
   var u=g.units.get(item[1])
   if u:prophet_card(item[0],u)

func card_face(portrait:Rect2,look:Dictionary,health:bool):
 var number=int(look.get("heroModel",-1))
 var extended=LeaderProfiles.has_id(number)
 var crop=LeaderProfiles.region(number) if extended else hero_face_region(number)
 var tint=Color.WHITE if health else Color(.6,.6,.6,.65)
 if LeaderProfiles.Invented.has_id(number):
  h.draw_texture_rect(LeaderProfiles.Invented.portrait(number),portrait,false,tint)
 elif crop.has_area():
  var trim=(crop.size.y-crop.size.x*portrait.size.y/portrait.size.x)*.5
  var source=Rect2(crop.position+Vector2(0,trim),crop.size-Vector2(0,trim*2.))
  h.draw_texture_rect_region(LeaderProfiles.SHEET if extended else HERO_FACES,portrait,source,tint)
 elif look.has("portrait") and tex.get(look.get("shared","shared")):
  var tile=shared_tile(int(look.portrait),look.get("shared","shared"))
  h.draw_texture_rect_region(tile[0],portrait,hero_portrait_crop(tile[1]),tint)
 else:symbol("elite",portrait,.9 if health else .45)

func prophet_card(r,u):
 var id=int(u[0])
 var rstatus=ProphetPaint.surge_report(u)
 var status=" · Spellbook ready" if rstatus.get("ready",false) else " · "+str(rstatus.get("reason","Awaiting spellbook status"))
 var hint="%d / %d HP%s · Click to select; double-click to center."%[int(u[7]),int(u[8]),status]
 var hot=pressable(r,["prophet_portrait",id],["hero_info","Prophet",hint])
 frame(r,hot,id in g.selected)
 var portrait=Rect2(r.position+Vector2(4,3),Vector2(54,54))
 card_face(portrait,{"heroModel":226},true)
 health_bar(Rect2(r.position+Vector2(4,57),Vector2(54,4)),float(u[7])/maxf(1.,u[8]))
 center("Prophet",r.position.x+3,r.end.y-4,r.size.x-6,10,IVORY)

func hero_card(rectangle):
 if not hero_card_available():return
 var info=g.state.hero
 var look=g.vis.seat_hero(int(g.session.seat))
 var name=look.get("name","Hero") if look else "Hero"
 var rank=info.get("leadership",{})
 var status=str(info.status)
 var caption="Lost"
 var color=OUT
 var local_choice=g.has_method("hero_choice_active") and g.hero_choice_active()
 var hint="Train a replacement at your Headquarters or Town center." if local_choice else "Train a replacement at your headquarters."
 var health=status in ["field","aboard"]
 if health:
  var hp="%d / %d HP"%[int(info.hp),int(info.max)]
  if status=="aboard":
   caption="Aboard"
   color=IVORY
   hint=hp+"   ·   Click to select the transport; double-click to center."
  else:
   caption="Busy" if info.get("strikeBlocked","") else "Ready" if int(info.cd)==0 else "%ds"%ceili(info.cd*.1)
   color=GREEN if int(info.cd)==0 and not info.get("strikeBlocked","") else GOLD
   hint=hp+"   ·   Click to select; double-click to center on your hero."
   if info.get("strikeBlocked",""):hint+="   ·   "+str(info.strikeBlocked)
 elif status=="training":
  caption="Exit" if int(info.remaining)==0 else "T %ds"%ceili(info.remaining*.1)
  color=GOLD
  hint=("Waiting for a clear exit at the civic center." if local_choice else "Waiting for a clear exit at headquarters.") if int(info.remaining)==0 else "Replacement in training. Click to view the queue."
 elif not info.focus:
  hint="Rebuild a civic center to train a replacement." if local_choice else "Rebuild your headquarters to train a replacement."
 if status=="field" and rank:
  hint+="  ·  "+hero_stewardship(rank)+(" (paused)" if not rank.get("active",false) else "")
 var heading=name+("   ·   Lv %d"%int(rank.level) if rank else "")+"   ·   "+Hotkeys.label(g,"hero")
 var hot=pressable(rectangle,["do","hero"],["hero_info",heading,hint])
 frame(rectangle,hot,status=="field" and int(info.focus) in g.selected)
 var portrait=Rect2(rectangle.position+Vector2(4,3),Vector2(54,54))
 card_face(portrait,look if look else {},health)
 if rank:
  rect(portrait.position.x,portrait.position.y+42,19,12,Color("10181aed"))
  center("L%d"%int(rank.level),portrait.position.x,portrait.position.y+52,19,10,GOLD)
 # The key remains visible on top of the portrait; status and health below.
 var key=Hotkeys.label(g,"hero")
 if key:
  var key_width=minf(portrait.size.x,BOLD.get_string_size(key,HORIZONTAL_ALIGNMENT_LEFT,-1,10).x+6)
  rect(portrait.end.x-key_width,portrait.position.y,key_width,13,Color("10181aed"))
  center(key,portrait.end.x-key_width,portrait.position.y+10,key_width,10,IVORY)
 if health:health_bar(Rect2(rectangle.position+Vector2(4,57),Vector2(54,4)),float(info.hp)/maxf(1.,info.max))
 center(caption,rectangle.position.x+3,rectangle.end.y-4,rectangle.size.x-6,10,color)

func focus_hero(center=true):
 if not hero_card_available():return false
 var info=g.state.hero
 var id=int(info.focus)
 var target=g.units.get(id)
 # Rewinds and seat changes may invalidate the locator. Never select a
 # different seat's unit or issue an order as a side effect of this key.
 var local_choice=g.has_method("hero_choice_active") and g.hero_choice_active()
 var alternate=local_choice and target and target[1]=="townCenter" and target.size()>9 and not target[9] and info.status in ["training","lost"]
 if target and g.own(target) and target[7]>0 and (info.status=="aboard" or target[1]==("president" if info.status=="field" else "hq") or alternate):
  focus_id(id,center)
  match info.status:
   "aboard":flash("Your hero is aboard this unit. Unload to select them.")
   "training":flash("Your hero replacement is in this queue.")
   "lost":flash("Train your replacement hero here.")
 else:
  flash(("Rebuild a civic center to train a replacement hero." if local_choice else "Rebuild HQ to train a replacement hero.") if info.status=="lost" and not id else "Hero location unavailable. Try again shortly.")
 return true

func navigation_hint(k):
 if k=="production":
  return "%s cycles projects. Shift-click or %s locates waiting queues. %s locates idle facilities."%[Hotkeys.label(g,"production"),Hotkeys.label(g,"production",Hotkeys.SHIFT),Hotkeys.label(g,"production",Hotkeys.CTRL)]
 if k=="idle":
  return "%s: next idle worker. %s: select all idle workers. %s: blocked routes."%[Hotkeys.label(g,"idle"),Hotkeys.label(g,"idle",Hotkeys.SHIFT),Hotkeys.label(g,"idle",Hotkeys.CTRL)]
 if k=="homebase":
  return "Find your capital or town center and center the camera: "+Hotkeys.label(g,"hq")+"."
 return HINTS.get(k,"")

func map_controls():
 var y=top
 draw_scores()
 # Reserve each corner outside the diamond for navigation.
 var nav=[["idle",14,13,idle.size()],["homebase",287,13,-1],["production",248,13,-1],
  ["workers",14,128,staff.size()],["army",287,128,troops.size()],["map",248,128,-1]]
 for entry in nav:
  var k=entry[0]
  var r=Rect2(x1+entry[1],y+entry[2],35,35)
  var tiptext="Map   ·   "+["All","Military","Economy"][mode] if k=="map" else "Production   ·   "+Hotkeys.label(g,"production") if k=="production" else NAMES[k]
  var help=navigation_hint(k)
  if k=="homebase":
   tiptext="Capital / Town Center   ·   %s   ·   %d producers"%[Hotkeys.label(g,"hq"),g.state.producers]
   help=g.desk.victory_help()+"  "+Hotkeys.label(g,"hq",Hotkeys.CTRL)+": visit objective."
  var hot=pressable(r,["do",k],["info",tiptext,help])
  frame(r,hot,k=="map" and mode!=0)
  icon(k,r.grow(-4))
  if entry[3]>=0:
   rect(r.end.x-17,r.end.y-9,25,14,BLACK)
   center(str(entry[3]),r.end.x-17,r.end.y+2,25,10,GOLD)

func focus_id(id,center=true):
 if not g.units.has(id):return
 g.set_place("")
 g.selected=[id]
 if g.units[id].size()>36 and g.units[id][36]:g.whole_squads()
 if center:g.center_on(g.units[id])
 g.refresh()
func choose_next(list,prev):
 # Snapshot order can change as units enter or leave sight. Use ID order
 # so cycling never skips a low-ID item or gets stuck on one facility.
 var first=0
 var next=0
 for u in list:
  var id=int(u[0])
  if not first or id<first:first=id
  if id>prev and (not next or id<next):next=id
 return next if next else first

func production_sites(mode):
 # Hotkeys can run before the deck refresh. Only use an owned subset
 # belonging to the current snapshot and seat, never the rendered list.
 var subset=g.locator_owned_rows() if g.has_method("locator_owned_rows") else null
 var sites=[]
 for u:Array in subset if subset!=null else g.units.values():
  if not g.own(u):continue
  match mode:
   "waiting":
    if u[18] and u[18][0][1]<=0:sites.append(u)
   "idle":
    if not u[9] and u[17] and not u[18]:sites.append(u)
   _:
    if u[9] or u[18] or (u[1] in ["townCenter","farm","lumber","mine"] and site_installation(u).get("left",0)>0):sites.append(u)
 return sites

func locate_production(mode):
 var sites=production_sites(mode)
 if mode=="waiting":
  last_waiting_prod=choose_next(sites,last_waiting_prod)
  if last_waiting_prod:focus_id(last_waiting_prod)
  else:flash("No queues waiting for an exit")
 elif mode=="idle":
  last_idle_prod=choose_next(sites,last_idle_prod)
  if last_idle_prod:focus_id(last_idle_prod)
  else:flash("No idle production facilities")
 else:
  last_prod=choose_next(sites,last_prod)
  if last_prod:focus_id(last_prod)
  else:flash("No production in progress")

func hotkey(e):
 if Hotkeys.matches(g,"hero",e):return focus_hero()
 if Hotkeys.matches(g,"production",e):
  locate_production("idle" if e.ctrl_pressed else "waiting" if e.shift_pressed else "active")
  return true
 if e.keycode==KEY_TAB and unit and (unit[1]=="worker" or engineering):
  page=(page+1)%4
  if engineering and page<2:page=2
  g.set_place("")
  return true
 if Hotkeys.matches(g,"idle",e):
  if e.ctrl_pressed:
   activate("stalled",e.shift_pressed)
   return true
  if not e.alt_pressed or not Hotkeys.is_default(g,"idle"):
   activate("idle",e.shift_pressed)
   return true
 if e.ctrl_pressed or e.alt_pressed or e.keycode<KEY_A or e.keycode>KEY_Z:return false
 var key=String.chr(e.keycode)
 if not shortcuts.has(key):return false
 activate(shortcuts[key],e.shift_pressed)
 return true
func press(e):
 var p=e.position
 if tree_open:
  if e.button_index==MOUSE_BUTTON_RIGHT:toggle_tree()
  elif e.button_index==MOUSE_BUTTON_WHEEL_DOWN:first_row=mini(first_row+1,max_row)
  elif e.button_index==MOUSE_BUTTON_WHEEL_UP:first_row=maxi(first_row-1,0)
  elif e.button_index==MOUSE_BUTTON_LEFT:
   for button in buttons:
    if not button[0].has_point(p):continue
    var op=button[1]
    match op[0]:
     "browse":g.open_guide(faction)
     "research":open_research_browser()
     "close":toggle_tree()
     "branch":open_branch(op[1])
     "scroll":first_row=clampi(first_row+op[1],0,max_row)
     "site":
      if op[1]:
       toggle_tree()
       focus_id(op[1])
      else:
       var worker=choose_next(staff,0)
       if worker:
        toggle_tree()
        focus_id(worker)
        page=1 if op[2]=="hq" else CATEGORIES.find(db.types[op[2]].category)
        selection_tag=str([1,worker])
    return
  return
 if e.button_index in [MOUSE_BUTTON_WHEEL_DOWN,MOUSE_BUTTON_WHEEL_UP]:
  if group.size()>1:roster_page+=1 if e.button_index==MOUSE_BUTTON_WHEEL_DOWN else -1
  return
 for item in buttons:
  if not item[0].has_point(p):continue
  if not item[3]:flash("Combat engineers build defenses and infrastructure.");return
  var cmd=item[1]
  if e.button_index==MOUSE_BUTTON_RIGHT and cmd[0] not in ["cancel","marketCancel"]:
   g.set_place("")
   return
  if e.button_index not in [MOUSE_BUTTON_LEFT,MOUSE_BUTTON_RIGHT]:return
  match cmd[0]:
   "watch":g.watch.press(cmd)
   "tab":page=cmd[1];g.set_place("")
   "buildFinder":g.desk.open_finder()
   "airTraffic":g.desk.open_traffic(int(cmd[1]))
   "resource":
    g.set_place("")
    if cmd[1]==5:
     if e.ctrl_pressed and not g.watch.on():g.desk.toggle("workers")
     elif e.shift_pressed and g.has_method("economy_needs_allowed") and g.economy_needs_allowed():g.desk.toggle("needs")
     else:g.select_all("workers")
    elif cmd[1]==3:
     if e.shift_pressed:
      if not g.state.breaks:
       flash("No damaged pipeline sections.")
       return
      var next=0
      for i in g.state.breaks.size():
       if int(g.state.breaks[i][0])==last_gap:next=(i+1)%g.state.breaks.size()
      last_gap=int(g.state.breaks[next][0])
      g.center_at(g.pipe_point(last_gap))
      return
     var pumps=own.filter(func(u):return u[1]=="oil")
     if pumps:focus_id(choose_next(pumps,g.selected.front() if g.selected else 0))
     else:flash("Build a pump on a marked oil field.")
    elif cmd[1]==4:
     var sites=own.filter(func(u):return u[1] in ["home","flats","office"] and not u[9])
     if sites:g.selected=sites.map(func(u):return int(u[0]));g.refresh()
     else:flash("Build houses to collect taxes.")
    else:
     if e.shift_pressed:
      var stuck=held[cmd[1]]
      if stuck:focus_id(choose_next(stuck,g.selected.front() if g.selected else 0))
      else:flash("No blocked "+db.res[cmd[1]]+" routes.")
      return
     var workers=staff.filter(func(a):return a[15] in ["gather","return"] and crew_resource(a)==cmd[1])
     if workers:g.selected=workers.map(func(a):return int(a[0]));g.refresh()
     else:flash("No workers gathering this resource.")
   "do":
    if cmd[1]=="hero":focus_hero(e.double_click)
    else:activate(cmd[1],e.shift_pressed,e.button_index==MOUSE_BUTTON_LEFT and e.ctrl_pressed and e.shift_pressed)
   "prophet_portrait":focus_prophet(int(cmd[1]),e.double_click)
   "prophet_next":prophet_strip_page+=1;g.refresh()
   "jump":focus_id(cmd[1])
   "page":roster_page+=cmd[1]
   "select":
    if not g.units.has(cmd[1]):return
    var k=g.units[cmd[1]][1]
    if e.ctrl_pressed:g.selected=g.selected.filter(func(id):return g.units.has(id) and g.units[id][1]==k)
    elif e.shift_pressed:g.deselect(cmd[1])
    else:
     g.selected=[cmd[1]]
     g.whole_squads()
    g.set_place("")
    g.refresh()
   "reserve":market_policy_order(cmd[1],"reserve"+str(cmd[2]))
   "restock":market_policy_order(cmd[1],"restock"+str(cmd[2]))
   "marketFloor":market_policy_order(cmd[1],"marketFloor")
   "marketQueue":toggle_market_queue(int(cmd[1]))
   "marketCancel":market_cancel_order(int(cmd[1]),int(cmd[2]))
   "dispatch":order_for(cmd[1],"up","dispatch",cmd[2])
   "cancel":order_for(cmd[1],"cancel","",cmd[2])
  return
 if on_map(p):
  # The minimap may move the camera while choosing a magical area, but
  # cannot buy a cast without the battlefield radius preview.
  if g.intent in InvokerPaint.SPELLS or FantasyVFX.id_from_order(g.intent)!="":
   if e.button_index==MOUSE_BUTTON_RIGHT:g.set_place("")
   elif e.button_index==MOUSE_BUTTON_LEFT:g.center_at(mini_click(p))
   return
  if e.button_index==MOUSE_BUTTON_LEFT:
   if not g.over() and (g.attack or g.choosing_rally or g.intent):g.order(mini_click(p),0)
   else:g.minimoving=true;g.center_at(mini_click(p))
  elif e.button_index==MOUSE_BUTTON_RIGHT:g.order(mini_click(p),0)
 elif e.button_index==MOUSE_BUTTON_RIGHT:g.set_place("")

func activate(k,batch,bulk=false):
 if k=="bridge" and g.has_method("unified_roads") and g.unified_roads():k="road"
 if k=="prophetSurge":
  var why=ProphetPaint.surge_reason(g)
  if why:flash(why);return
  g.set_place("")
  g.give("up",k)
  flash("Dome Surge · gathering energy")
  return
 if k=="prophetPage" or FantasyVFX.id_from_order(k)!="":
  var why=order_blocked(k)
  if why:flash(why);return
  g.set_place("")
  if k=="prophetPage":
   prophet_page=1-prophet_page
   g.dash_age=1.
  else:
   g.intent=k
   flash("Choose a point. Prophet moves into range if needed. Right-click or Esc cancels.")
  return
 if k in ANNEX_ORDERS:
  var why=order_blocked(k)
  if why:flash(why);return
  order_for(int(unit[0]),"up",k,0)
  return
 if k in InvokerPaint.ORDERS:
  var why=order_blocked(k)
  if why:flash(why);return
  if k in InvokerPaint.SPELLS:
   g.set_place("")
   g.intent=k
   flash("Choose water; Invoker approaches if needed. Right-click or Esc cancels." if k=="invokerTide" else "Choose dry ground; Invoker approaches if needed. Right-click or Esc cancels.")
  else:order_for(int(unit[0]),"up",k,0)
  return
 if k=="invoker":
  var current=InvokerPaint.selected(g,"university")
  if not current or not InvokerPaint.sanctuary(current).get("active",false) or not k in current[17]:flash("Select a completed Sanctuary.");return
  var why=blocked(k)
  if why:flash(why);return
  order_for(int(current[0]),"train",k,0)
  return
 if k=="buildPriority":
  var why=order_blocked(k)
  if why:flash(why);return
  var current=g.units[int(unit[0])]
  order_for(int(unit[0]),"up",k,0 if current[37] else 1)
  return
 if k=="repeatWorkers":
  var why=order_blocked(k)
  if why:flash(why);return
  var current=int(site_recruitment(unit).get("target",0))
  var next_target=0 if batch else RECRUIT_TARGETS[(RECRUIT_TARGETS.find(current)+1)%RECRUIT_TARGETS.size()]
  order_for(int(unit[0]),"up","repeatWorkers",next_target)
  flash("Repeat workers off" if not next_target else "Repeat workers until %d"%next_target)
  return
 if k=="hero":
  focus_hero()
  return
 if k=="communityWorkday" or k in CIVIC_POWERS or k in DISTRICT_ORDERS:
  var why=order_blocked(k)
  if why:flash(why);return
  g.give("up",k)
  return
 if k=="airstrike":
  var a=g.one()
  if not a or a[1]!="president":return
  var why=strike_reason(a)
  if why:
   flash(why)
   return
  g.set_place("")
  g.intent="airstrike"
  flash("Left-click a point; hero approaches if needed. Right-click cancels.")
  return
 if k in SHAPES:
  # Each unit keeps its formation; choosing one re-forms them on the spot.
  g.give("up",k)
  flash(ORDER_NAMES[k]+" formation")
  return
 if k in STANCES or k in ["wonder","unload","surface","dive","fish","lock","unlock","standDown"]:
  var why=order_blocked(k)
  if why:
   flash(why)
   return
  g.give("up",k)
  return
 if k.begins_with("buy") or k.begins_with("sell"):
  # Shift is sent with the order and trades five lots.
  g.give("up",k)
  return
 if k=="confirmStrike":
  if unit and unit[1]=="silo" and unit[34] and unit[34].has("aim"):
   var aim=unit[34].aim
   g.give("up",k,Vector2(aim.x,aim.y))
  return
 if k in ["disarm","reloadSilo"]:
  g.give("up",k)
  return
 if k=="vision":g.show_vision=not g.show_vision;return
 if k in ["engineering","orders"]:
  g.set_place("")
  engineering=k=="engineering"
  page=2
  return
 if k in SORTIES:
  g.set_place("")
  g.intent=k
  return
 if k in ["patrol","follow","guardUnit","bombard","designate","layMine"]:
  g.set_place("")
  g.intent={"guardUnit":"guard","layMine":"mine"}.get(k,k)
  return
 if db.types.has(k):
  var live_bulk=bulk and bulk_recruitment(k)
  var reason=blocked(k,live_bulk)
  if reason!="":flash(reason);return
  if db.types[k].get("b",false):
   g.set_place("" if g.place==k else k)
  else:
   var count=BULK_RECRUITMENT_ORDERS if live_bulk else 5 if batch and not bulk and not db.types[k].get("tech",false) else 1
   train(k,count,-2,live_bulk)
  return
 g.set_place("")
 match k:
  "pause":g.flip()
  "fast" when g.watch.on():g.watch.next_speed()
  "fast":g.speed(1 if g.state.speed==2 else 2,g.state.pause)
  "tree":show_tree()
  "nation":toggle_nation()
  "menu":g.menu()
  "idle","stalled":
   var matches=live_worker_locators(k)
   if not matches:
    flash("No idle workers" if k=="idle" else "No blocked routes")
    return
   if batch:
    g.set_place("")
    g.selected=matches.map(func(a):return int(a[0]))
    g.refresh()
    return
   if k=="idle":
    last_idle=choose_next(matches,last_idle)
    focus_id(last_idle)
   else:
    last_stalled=choose_next(matches,last_stalled)
    focus_id(last_stalled)
  "production":locate_production("waiting" if batch else "active")
  "homebase":g.headquarters()
  "workers","army":g.select_all(k)
  "center":
   if g.one():g.center_on(g.one())
  "rally":g.choosing_rally=true
  "attack":g.attack=true
  "stop":g.give("stop")
  "demolition":g.delete_one()
  "clear":
   g.selected=[];g.survey=0
   if g.has_method("clear_neutral_selection"):g.clear_neutral_selection()
   g.refresh()
  "map":mode=(mode+1)%3

# The queue view is only for the currently inspected, live own Market.
# Cancellation uses the actual positive receipt serial, never target 0
# (which the ordinary engine interprets as cancel the last pending entry).
func live_market_queue(id):
 if g.watch.on() or g.state.get("dead",false) or g.state.get("win",-1)!=-1:return []
 var u=g.units.get(id)
 if not u or u.size()<19 or not g.own(u) or u[1]!="market" or u[7]==null or u[7]<=0 or u[9] or u[18].is_empty():return []
 return u
func selected_market_queue(id):
 if g.selected.size()!=1 or int(g.selected[0])!=id:return []
 return live_market_queue(id)
func market_queue_serial(slot):
 if slot.size()<3:return 0
 var serial=slot[2]
 if not (serial is int or serial is float) or not is_finite(float(serial)) or int(serial)<=0 or float(serial)!=float(int(serial)):return 0
 return int(serial)
func market_serial_count(u,serial):
 var count=0
 if serial>0:
  for slot in u[18]:
   if market_queue_serial(slot)==serial:count+=1
 return count
func prune_market_cancels():
 for id in market_cancels.keys():
  var live=live_market_queue(id)
  if not live:market_cancels.erase(id);continue
  for serial in market_cancels[id].keys():
   if market_serial_count(live,serial)!=1:market_cancels[id].erase(serial)
  if market_cancels[id].is_empty():market_cancels.erase(id)
func toggle_market_queue(id):
 market_queue_site=0 if market_queue_site==id or not selected_market_queue(id) else id
 g.dash_age=1.
func market_cancel_order(id,serial):
 var live=selected_market_queue(id)
 if market_queue_site!=id or not live or market_serial_count(live,serial)!=1:
  flash("This Market queue entry is no longer available.")
  return
 if market_cancels.get(id,{}).has(serial):
  flash("Cancellation requested; waiting for the queue update.")
  return
 if not market_cancels.has(id):market_cancels[id]={}
 market_cancels[id][serial]=true
 order_for(id,"cancel","",serial)
 g.dash_age=1.

func market_policy_order(id,k):
 # A painted standing-policy button can survive the next selection,
 # snapshot or queue-view switch. Never enable automatic spending or
 # sales from a Market the player is no longer inspecting.
 if g.watch.on() or g.state.get("dead",false) or g.state.get("win",-1)!=-1:return
 if g.selected.size()!=1 or int(g.selected[0])!=id or market_queue_site==id:return
 var site=g.units.get(id)
 if not site or not g.own(site) or site[1]!="market" or site[7]<=0 or site[9]:return
 order_for(id,"up",k,0)

func order_for(id,kind,k,target,hero_identity=-2):
 g.desk.cue.play(g,"order")
 var data={"kind":kind,"what":k,"ids":[id],"x":0,"y":0,"target":target,"queue":false,"attack":false}
 if hero_identity>=0:data.heroModel=hero_identity
 g.send({"op":"command","data":data})
func train(k,count,hero_identity=-2,live_bulk=false):
 var choosing=k=="president" and g.has_method("hero_choice_active") and g.hero_choice_active()
 var common=common_civic_recruitment(k)
 var eligible=civic_recruitment_producers(k) if common else civilian_producers(k) if k in CIVILIAN_PRODUCTION else selected_recruitment_producers(k,live_bulk)
 if common and eligible.is_empty():flash("Select a completed owned Headquarters or Town center offering this recruit.");return
 if choosing:
  var reason=blocked(k)
  if reason!="":flash(reason);return
  if hero_identity==-2:
   g.open_hero_choice(true)
   return
 if hero_identity>=0 and (not choosing or not g.hero_choice_available(hero_identity)):return

 var d=db.types[k]
 var times={}
 var slots={}
 var space={}
 if k=="fighter" and eligible.is_empty():flash("Select a completed owned carrier or airfield offering fighters.");return
 if (k in CIVILIAN_PRODUCTION or live_bulk) and eligible.is_empty():flash(CIVILIAN_PRODUCER_MISSING);return
 for old_unit in eligible:
  var u=old_unit
  if not u[17].has(k):continue
  var id=int(u[0])
  times[id]=0
  slots[id]=u[18].size()
  space[id]=db.queueLimit
  if not d.get("tech",false) and u[1] in ["airport","carrier"] and u.size()>34 and u[34]:
   space[id]=u[34].limit-u[34].planes.size()-u[34].reserved
  for task in u[18]:times[id]+=task[1]
 var accepted=0
 var why="Queue full. Cancel a slot or select another producer."
 var cost=prices(d)
 for j in count:
  var id=-1
  for key in times:
   if space[key]>0 and slots[key]<db.queueLimit and (id==-1 or times[key]<times[id]):id=key
  if id==-1:
   if space and space.values().all(func(left):return left<=0):why="No aircraft berths. Choose an airfield or carrier with space." if k=="fighter" and eligible.any(func(a):return a[1]=="carrier") else "No aircraft slots. Build an airfield."
   break
  if not d.get("tech",false) and g.state.used+g.state.pending+(j+1)*d.get("pop",1)>g.state.cap:
   why="Match population cap reached." if g.state.cap>=g.session.get("popLimit",2000) else "Build more housing."
   break
  var missing=[]
  for i in cost.size():
   var need=cost[i]*(j+1)-g.state.stock[i]
   if need>0:missing.append("%d %s"%[need,db.res[i]])
  if missing:
   why="Next unit needs "+", ".join(missing)
   break
  order_for(id,"train",k,0,hero_identity)
  times[id]+=spec(k).time*10
  slots[id]+=1
  space[id]-=1
  accepted+=1
 if accepted<count:flash("%d of %d queued   ·   "%[accepted,count]+why)

func era_label(age):
 if g.session.get("deathMatch",false):return g.MODES[g.DEATH_MATCH]+" / "+age
 if g.session.get("conquest",false):return ("Frontline  /  " if g.session.get("front",false) else "Conquest  /  ")+age
 return age

func top_strip(counts=null):
 var w=g.size.x
 var s=g.state
 h.draw_texture_rect(plate,Rect2(0,0,w,32),false)
 rect(0,29,w,1,GOLD)
 rect(0,30,w,1,FAINT)
 rect(0,31,w,1,BLACK)
 var labels=db.res+["Population"]
 var needs_count=g.desk.needs_badge() if g.has_method("economy_needs_allowed") and g.economy_needs_allowed() else 0
 var x=5
 for j in 6:
  var width=93 if j<4 else 138 if j==4 else 105
  var r=Rect2(x,2,width-2,25)
  var pop="%d / %d"%[s.used,s.cap] if not g.session.stress else "%d / 500"%s.mine
  var details="%d reserved. Click: workers. Ctrl-click or %s: workforce."%[s.pending,Hotkeys.label(g,"workforce")]
  if j==5 and g.has_method("economy_needs_allowed") and g.economy_needs_allowed():details+=" Shift-click: economy needs"+(" (%d)"%needs_count if needs_count else "")+(" · "+Hotkeys.label(g,"needs") if Hotkeys.bound(g,"needs") else "")+"."
  if j==3:
   details="+%d oil/s   ·   Click to cycle pumps. Connect to a refinery under Roads."%s.flow
   if s.breaks:details="%d pipeline gaps   ·   Shift-click to locate. Right-click a gap with builders to repair."%s.breaks.size()
  if j==4:
   var f=s.finances
   details="Housing +%d/min   ·   Offices +%d/min   ·   Click to select."%[f.housing,f.rate-f.housing]
  var hot=pressable(r,["resource",j],["crew",j] if j<3 else ["info",labels[j],details])
  box(r,Color("32443c") if hot else Color("0c1416"))
  border(r,Color("ff7850") if (j==3 and s.breaks) or (j<3 and held[j]) else Color("f3b45f") if j==5 and needs_count else GOLD if hot else Color("726446"))
  symbol(j if j<4 else 25 if j==4 else 4,Rect2(x+2,3,23,23))
  if j<5:
   txt(int(s.stock[j]),x+26,20,14,IVORY,44)
   rect(x+70,5,1,18,Color("68614f"))
   center(totals[j] if j<3 else "+%d"%s.flow if j==3 else "+%d/min"%s.finances.rate,x+71,19,width-74,11,GOLD)
  else:
   center(pop,x+25,20,76,14,OUT if s.used+s.pending>=s.cap else IVORY)
   if needs_count:
    rect(x+16,2,13,13,Color("573d20"))
    center(str(needs_count),x+16,12,13,10,Color("f3b45f"))
  x+=width
 var era=era_label(db.ages[int(s.era)])
 if g.session.stress:era="%d units   ·   %d FPS"%[int(s.army),Engine.get_frames_per_second()]
 var r=Rect2(maxf(x+4,floor(w*.5)-98),2,196,25)
 var flag=Rect2(r.position,Vector2(33,r.size.y))
 var nation_hot=pressable(flag,["do","nation"],["info","Nation   ·   F5","Bonuses, unique units and research progress."])
 var hot=pressable(Rect2(r.position.x+33,r.position.y,r.size.x-33,r.size.y),["do","tree"],["info","Technology tree   ·   F2","Explore production and upgrades. Open Research guide for civilian research details; click the flag for your nation."])
 box(r,Color("435855") if hot else Color("263337"))
 border(r,GOLD if hot else BRASS)
 if nation_hot:border(flag,GOLD)
 h.draw_texture_rect_region(tex.flags,Rect2(r.position.x+5,2,25,25),Rect2(0,faction*160,160,160))
 txt(era,r.position.x+29,20,15,GOLD,136,TITLE,HORIZONTAL_ALIGNMENT_CENTER)
 right("F2",r.end.x-27,19,21,11,IVORY)
 if counts==null:counts=production_counts()
 var total=counts.x
 var waiting=counts.y
 var clock=int(s.tick/10)
 var list=[["idle",str(idle.size()),54,"idle","%s   ·   Next idle worker    %s   ·   Select all idle workers"%[Hotkeys.label(g,"idle"),Hotkeys.label(g,"idle",Hotkeys.SHIFT)]],["production",str(total),56,"production","Production   ·   "+Hotkeys.label(g,"production")+("   ·   %d waiting"%waiting if waiting else "")],["timer","%02d:%02d"%[int(clock/60),clock%60],86,"clock","Elapsed match time"]]
 if not g.session.online:list.append_array([["pause","▶" if s.pause else "Ⅱ",42,"","Resume   ·   Space" if s.pause else "Pause   ·   Space"],["fast","%d×"%s.speed,45,"","Change speed"]])
 list.append(["menu","Menu",62,"","Game menu   ·   Esc"])
 # Keep the warning beside the idle count only while routes are blocked.
 if stalled:
  var spare=w-5-r.end.x
  for entry in list:spare-=entry[2]+3
  if spare>=56:
   list.push_front(["stalled","! "+str(stalled.size()),52,"","Blocked routes    %s   ·   Locate    Shift-click   ·   Select all"%Hotkeys.label(g,"idle",Hotkeys.CTRL)])
  else:
   list[0][4]+="    ·    %d blocked (%s)"%[stalled.size(),Hotkeys.label(g,"idle",Hotkeys.CTRL)]
 var xx=w-5
 for i in range(list.size()-1,-1,-1):
  var entry=list[i]
  xx-=entry[2]+3
  var rr=Rect2(xx,2,entry[2],25)
  var action=entry[0]
  var over=pressable(rr,["do",action],["info",entry[4],navigation_hint(action)])
  box(rr,Color("44514b") if over else Color("732d21") if action=="stalled" or (action=="production" and waiting) else Color("182527"))
  border(rr,GOLD if over else Color("87734d"))
  var pad=0
  if entry[3]:
   symbol(entry[3],Rect2(xx+3,4,21,21))
   pad=23
  center(entry[1],xx+pad,20,rr.size.x-pad,14,GOLD if action=="menu" or action=="idle" and idle else IVORY)


# Technology tree in the Age of Empires II manner: one column per
# building, ages as horizontal bands, each unit line running down
# through its upgrades, lines from producer to product, locked items dim.
const Nation=preload("res://nation.gd")
const BRANCHES=["Infantry","Vehicles","Air","Navy","Economy","Research","Gathering","Buildings","Nation"]
const NATION=8
const TREE_COLUMNS=[["camp","academy"],["mill","works","garage"],["airport","heliport"],["port","shipyard"],["hq","market"],["armory","university"],["farm","lumber","mine","refinery"],[]]
const BUILD_GROUPS=[["Economy",4],["Military",4],["Defense",4],["Infrastructure",2]]
func open_branch(index):
 close_research_browser()
 branch=index
 if branch!=NATION:last_branch=branch
 first_row=0
 max_row=0
 buttons.clear()

func toggle_nation():
 if tree_open and branch==NATION:
  toggle_tree()
  return
 if not tree_open:toggle_tree()
 open_branch(NATION)

func close_research_browser():
 if is_instance_valid(research_browser):
  research_browser.hide()
  research_browser.queue_free()
  research_browser=null

func open_research_browser():
 if not tree_open or not g.ui.is_inside_tree() or is_instance_valid(research_browser):return
 research_browser=preload("res://research_guide.gd").new(self)
 g.ui.add_sibling(research_browser)
 buttons.clear()

# Shared lobby and match atlas. The stand-alone command canvas still works
# for the nation panel, research navigation and clients without a renderer.
func show_tree():
 if tree_open:
  toggle_tree()
  return
 toggle_tree()
 if g.vis and g.vis.has_method("native_model") and g.ui.is_inside_tree():
  g.open_guide(faction,true)

func toggle_tree():
 close_research_browser()
 tree_open=not tree_open
 if not tree_open and branch==NATION:branch=last_branch
 g.set_place("")
 g.dragging=false
 g.pan=false
 g.minimoving=false
 buttons.clear()

# Products of a building as chains: a base unit or technology followed by
# the upgrades that continue it in later ages.
func tree_chains(site):
 var chains=[]
 var placed={}
 var products=db.types[site].train.duplicate()
 # Era advances are researched at headquarters but listed apart.
 if site=="hq":products.append_array(["ind","avi"])
 for k in products:
  var d=db.types[k]
  if d.has("line") or placed.has(k) or d.get("transient",false) or not offered(k):continue
  if d.has("program") and d.get("study","")!="":continue
  if k=="prefabrication" and d.get("municipal",false):continue
  var chain=[k]
  placed[k]=true
  if d.has("tiers"):
   for n in range(int(d.age)+1,3):
    var key=k+"Tier"+str(n+1)
    if db.types.has(key):chain.append(key)
  elif d.has("program") or d.get("municipal",false) and d.has("steps"):
   for step in d.steps.slice(1):chain.append(step)
  elif k=="ind":
   chain.append("avi")
   placed["avi"]=true
  chains.append(chain)
 return chains
# Keep upgrades at the original facility. A finished Fortress can train
# its national units even after their primary factory has been lost.
func fortress_product(k):
 return db.types.has("fort") and k in spec("fort").train and offered(k)

func worker_town_producer():
 return db.types.has("townCenter") and "worker" in spec("townCenter").get("train",[]) and offered("worker")

func tree_producer(k,sites):
 var d=db.types[k]
 if d.get("b",false):return k
 var site=d.get("facility","")
 if k=="worker" and not sites.has(site) and sites.has("townCenter") and worker_town_producer():return "townCenter"
 if k=="fighter" and not sites.has(site) and sites.has("carrier"):return "carrier"
 if not sites.has(site) and sites.has("fort") and fortress_product(k):return "fort"
 return site

func tree_state(k,sites,queued={}):
 var d=db.types[k]
 var lock=g.state.locks.get(k,"")
 if d.get("municipal",false) and not g.session.get("municipalWorks",false) or d.get("freightResearch",false) and not g.session.get("freightResearch",false):return ["Unavailable","Local Standard Solo/Watch only."]
 # A later starting era can grant tier flags even on a banned unit line.
 if lock.begins_with("Unavailable"):return ["Unavailable",lock]
 if queued.has(k) and d.get("tech",false):return ["Queued",""]
 if lock=="" and int(d.get("age",0))>int(g.state.era):lock="Advance to "+db.ages[int(d.age)]+" at headquarters"
 if d.get("b",false):
  if sites.has(k):return ["Built",""]
  return ["Locked",lock] if lock else ["Available",""]
 if d.get("tech",false) and g.state.tech.has(k):return ["Researched",""]
 if lock:return ["Locked",lock]
 if not sites.has(tree_producer(k,sites)):
  var needed=name_for(d.facility)
  if k=="worker" and worker_town_producer():needed+=" or "+name_for("townCenter")
  if k=="fighter":return ["Needs building","Build an airfield or train an aircraft carrier."]
  return ["Needs building","Build a "+needed]
 return ["Available",""]

# The atlas fixes the roster and age bands for each nation. Keep only
# this structure between draws. Screen geometry and live state can change
# even at the same tick, including on a replay or spectator seat change.
# Keep the preferred order and pick up other facilities from the loaded
# roster. Use each product's primary site so a second place to train
# workers does not repeat the headquarters column.
var production_columns=[]
func tree_sites(tab):
 if not production_columns:
  var assigned={}
  for column in TREE_COLUMNS:
   var sites=[]
   for site in column:
    if db.types.has(site):
     sites.append(site)
     assigned[site]=true
   production_columns.append(sites)
  for k in db.types:
   var d=db.types[k]
   var site=d.get("facility","")
   if not site or assigned.has(site) or not db.types.get(site,{}).get("b",false):continue
   var group="Research" if d.get("tech",false) else d.get("category","")
   var index=BRANCHES.find("Economy" if group=="Civil" else group)
   if index<0 or index>=TREE_COLUMNS.size()-1:continue
   production_columns[index].append(site)
   assigned[site]=true
 return production_columns[tab]

var tree_grids={}
var nation_rosters={}
func tree_grid(tab):
 var key=Vector2i(faction,tab)
 if tree_grids.has(key):return tree_grids[key]
 # Build the grid: columns of sub-columns, ages as bands of rows.
 var cols=[]
 if tab<TREE_COLUMNS.size()-1:
  for site in tree_sites(tab):
   var chains=tree_chains(site)
   if chains:cols.append({"title":tree_name(site),"site":site,"chains":chains,"width":chains.size()})
 else:
  for group in BUILD_GROUPS:
   var list=[]
   for k in db.types:
    var d=db.types[k]
    if d.get("b",false) and d.category==group[0] and offered(k):list.append(k)
   list.sort_custom(func(a,b):return int(db.types[a].age)<int(db.types[b].age))
   cols.append({"title":group[0],"site":"","list":list,"width":group[1]})
 # Rows per band: production tabs keep a building row above the unit row.
 var band_rows=[1,1,1]
 var cells=[]
 var sub=0
 for index in cols.size():
  var col=cols[index]
  col.start=sub
  col.index=index
  if col.has("chains"):
   var age=int(db.types[col.site].age)
   col.age=age
   for c in col.chains.size():
    var chain=col.chains[c]
    var first=maxi(int(db.types[chain[0]].get("age",0)),age)
    for n in chain.size():
     var a=maxi(int(db.types[chain[n]].get("age",0)),first+n) if n else first
     cells.append({"k":chain[n],"sub":sub+c,"band":mini(a,2),"row":1,"prev":cells.size()-1 if n else -1,"col":col})
   sub+=col.width
  else:
   var count=[0,0,0]
   for k in col.list:
    var a=clampi(int(db.types[k].age),0,2)
    cells.append({"k":k,"sub":sub+count[a]%col.width,"band":a,"row":int(count[a]/col.width),"prev":-1,"col":col})
    count[a]+=1
   for a in 3:band_rows[a]=maxi(band_rows[a],ceili(count[a]/float(col.width)))
   sub+=col.width
 if cols and cols[0].has("chains"):
  for a in 3:band_rows[a]=2 if cols.any(func(c):return c.age==a) else 1
  for cell in cells:
   if cell.band!=cell.col.age:cell.row=0 if band_rows[cell.band]==1 else 1
 var grid={"cols":cols,"cells":cells,"band_rows":band_rows,"width":sub}
 tree_grids[key]=grid
 return grid

func draw_tree():
 if is_instance_valid(g.get("guide")):
  buttons.clear()
  return
 # The native guide is a full-screen modal. Do not leave graph hit regions
 # active beneath it or redraw the underlying production graph.
 if is_instance_valid(research_browser):
  buttons.clear()
  rect(0,0,g.size.x,g.size.y,Color("050c11f2"))
  return
 var sites={}
 var queued={}
 for u in own:
  if not u[9] and db.types[u[1]].get("b",false):sites[u[1]]=int(u[0])
  elif carrier_producer_row(u) and (not sites.has("carrier") or int(u[0])<sites.carrier):sites.carrier=int(u[0])
  for task in u[18]:queued[task[0]]=int(u[0])
 var W=g.size.x
 var H=g.size.y
 rect(0,0,W,H,Color("050c11f2"))
 var panel=Rect2(14,10,W-28,H-20)
 h.draw_texture_rect(plate,panel,false)
 border(panel,GOLD)
 border(panel.grow(-4),BRASS)
 txt("Technology Tree",panel.position.x+22,panel.position.y+40,30,GOLD,300,TITLE)
 var browse=Rect2(panel.position.x+285,panel.position.y+12,242,34)
 frame(browse,pressable(browse,["browse"],[]))
 center(db.nations[faction][0]+"   ▾   All civs",browse.position.x,browse.position.y+23,242,14,IVORY)
 var research=Rect2(panel.position.x+535,panel.position.y+12,166,34)
 frame(research,pressable(research,["research"],[]))
 center("Research guide",research.position.x,research.position.y+23,research.size.x,14,GOLD)
 if W>1200:right(db.ages[int(g.state.era)],panel.position.x+712,panel.position.y+38,W-902,16,IVORY)
 var close=Rect2(panel.end.x-136,panel.position.y+12,116,34)
 frame(close,pressable(close,["close"],[]))
 center("Close    Esc",close.position.x,close.position.y+23,116,14,IVORY)
 var span=(panel.size.x-34)/BRANCHES.size()
 for i in BRANCHES.size():
  var r=Rect2(panel.position.x+17+i*span,panel.position.y+58,span-3,32)
  frame(r,pressable(r,["branch",i],[]),branch==i)
  center(BRANCHES[i],r.position.x,r.position.y+22,r.size.x,14,GOLD if branch==i else IVORY)
 if branch==NATION:
  var area=Rect2(panel.position+Vector2(18,102),panel.size-Vector2(36,204))
  var key=Nation.draw(self,area,sites,queued)
  tree_footer(panel,sites,queued,key)
  return
 var grid=tree_grid(branch)
 var cols=grid.cols
 var cells=grid.cells
 var band_rows=grid.band_rows
 var sub=grid.width
 var total_rows=band_rows[0]+band_rows[1]+band_rows[2]
 var gutter=104.
 var gap=14.
 var titled=cols.any(func(c):return not c.has("chains"))
 var area=Rect2(panel.position.x+18,panel.position.y+(122 if titled else 100),panel.size.x-36,panel.size.y-(222 if titled else 200))
 var cw=clampf((area.size.x-gutter-gap*maxf(cols.size()-1,0))/maxf(sub,1),44.,112.)
 var rh=clampf(area.size.y/total_rows,56.,132.)
 var band_top=[area.position.y,area.position.y+band_rows[0]*rh,area.position.y+(band_rows[0]+band_rows[1])*rh]
 var used=cw*sub+gap*maxf(cols.size()-1,0)
 var x0t=area.position.x+gutter+maxf(0.,(area.size.x-gutter-used)*.5)
 # Age bands with labels in the gutter.
 for a in 3:
  var r=Rect2(area.position.x,band_top[a],area.size.x,band_rows[a]*rh-2)
  box(r,[Color("1d2a2d"),Color("1a2629"),Color("172225")][a] if a!=int(g.state.era) else Color("2a3326"))
  rect(r.position.x,r.position.y,3,r.size.y,GOLD if a==int(g.state.era) else BRASS)
  txt(["I","II","III"][a],r.position.x+14,r.position.y+30,20,GOLD if a<=int(g.state.era) else FAINT,40,TITLE)
  txt(db.ages[a],r.position.x+14,r.position.y+52,13,IVORY if a<=int(g.state.era) else Color("8d9a9c"),gutter-18)
 var place=func(cell):
  var col=cell.col
  var x=x0t+cell.sub*cw+col.index*gap
  return Rect2(x,band_top[cell.band]+cell.row*rh,cw,rh)
 # Column titles and producer buildings.
 var heads=[]
 for col in cols:
  var x=x0t+col.start*cw+col.index*gap
  var w=col.width*cw
  if col.has("chains"):
   var r=Rect2(x+w*.5-cw*.5,band_top[col.age],cw,rh)
   heads.append([col,r])
  else:
   center(col.title,x,area.position.y-6,w,13,GOLD)
   rect(x+6,area.position.y-2,w-12,1,BRASS)
 var info=""
 # Lines first so nodes sit on top.
 var line_c=Color("c9a76a")
 for head in heads:
  var col=head[0]
  var hr=head[1]
  var bottom=node_box(hr).end.y+19
  var bus=bottom+6
  var reach=[]
  for cell in cells:
   if cell.col!=col or cell.prev!=-1:continue
   var r=place.call(cell)
   reach.append(r.get_center().x)
   h.draw_line(Vector2(r.get_center().x,bus),Vector2(r.get_center().x,node_box(r).position.y-2),line_c,2.)
  if reach:
   h.draw_line(Vector2(hr.get_center().x,bottom),Vector2(hr.get_center().x,bus),line_c,2.)
   h.draw_line(Vector2(minf(reach.min(),hr.get_center().x),bus),Vector2(maxf(reach.max(),hr.get_center().x),bus),line_c,2.)
 for cell in cells:
  if cell.prev<0:continue
  var a=place.call(cells[cell.prev])
  var b=place.call(cell)
  h.draw_line(Vector2(a.get_center().x,node_box(a).end.y+19),Vector2(b.get_center().x,node_box(b).position.y-2),line_c,2.)
 for head in heads:
  var hr=head[1]
  var k=head[0].site
  if tree_node(k,hr,sites,queued):info=k
 for cell in cells:
  var r=place.call(cell)
  if tree_node(cell.k,r,sites,queued):info=cell.k
 tree_footer(panel,sites,queued,info)

func tree_footer(panel,sites,queued,k):
 var W=g.size.x
 var foot=panel.end.y-92
 line(panel.position.x+20,foot,panel.end.x-20,foot,BRASS)
 var lx=panel.end.x-430
 for item in [["Building",Color("6a4a2b")],["Unit",Color("2c4c63")],["Technology",Color("3a5a2e")]]:
  box(Rect2(lx,foot+16,14,14),item[1])
  border(Rect2(lx,foot+16,14,14),BRASS)
  txt(item[0],lx+20,foot+28,12,IVORY,80,TEXT)
  lx+=104
 tree_mark(Rect2(lx,foot+15,16,16),"Needs building")
 txt("Needs site",lx+20,foot+28,12,IVORY,81,TEXT)
 for i in 4:
  var state=["Researched","Queued","Locked","Unavailable"][i]
  var x=panel.end.x-430+i*104
  tree_mark(Rect2(x,foot+45,15,15),state)
  txt(state,x+20,foot+58,12,IVORY,81,TEXT)
 if k:
  var d=spec(k)
  var st=tree_state(k,sites,queued)
  var costs=[]
  var price=prices(d)
  if st[0]=="Queued":costs.append("Paid")
  elif g.state.get("researchPrices",{}).has(k):costs.append("Copy discount")
  for n in price.size():
   if price[n]:costs.append("%d %s"%[price[n],db.res[n]])
  if d.get("time",0):costs.append("%d s"%int(d.time))
  var where="Built by workers" if d.get("b",false) else tree_name(d.facility)
  if d.get("facility","")!="fort" and fortress_product(k):where+=" / "+tree_name("fort")
  if k=="fighter":where+=" / "+tree_name("carrier")
  if k=="seaMine":
   where="Laid by "+", ".join(PackedStringArray(LAYERS.map(tree_name)))
   st=["Naval order",""]
  var stats=""
  if d.get("tiers",[]) is Array and d.has("tiers"):stats="%d HP   /   %d attack"%[d.tiers[int(d.age)].hp,d.tiers[int(d.age)].damage]
  elif d.has("line"):
   var base=spec(d.line)
   stats="%d HP   /   %d attack"%[base.tiers[int(d.tier)].hp,base.tiers[int(d.tier)].damage]
  elif d.get("hp",0) and not d.get("tech",false) and not d.get("transient",false):stats="%d HP"%d.hp
  txt(tree_name(k)+"     ·     "+(st[1] if st[1] else st[0]),panel.position.x+24,foot+30,16,OUT if st[0] in ["Locked","Unavailable"] else GOLD,W-480)
  txt("     ·     ".join(PackedStringArray(costs+[where]+([stats] if stats else []))),panel.position.x+24,foot+53,13,IVORY,W-480,BOLD)
  txt(d.get("desc",""),panel.position.x+24,foot+75,13,Color("c0cdc8"),W-480,TEXT)
 else:
  if branch==NATION:
   txt("Hover for requirements and costs",panel.position.x+24,foot+33,17,GOLD,W-500)
   txt("Select an upgrade to find its building. National limits are excluded from the totals.",panel.position.x+24,foot+60,14,IVORY,W-480,TEXT)
   return
  var doctrine=db.doctrines[faction]
  txt(db.nations[faction][0]+"   ·   "+doctrine.title,panel.position.x+24,foot+28,16,GOLD,W-500)
  # As many lines as the bonuses need, at most three.
  var row=""
  var rows=[]
  for part in doctrine.text:
   if row and (row+"   ·   "+part).length()*6.3>W-500:
    rows.append(row)
    row=""
   row=part if row=="" else row+"   ·   "+part
  if row:rows.append(row)
  for i in mini(3,rows.size()):txt(rows[i],panel.position.x+24,foot+47+i*17,12,IVORY,W-480,TEXT)
 max_row=0
 first_row=0

# The icon square inside a tree cell, centred with room for its name.
func node_box(r):
 var side=minf(minf(r.size.x-14,r.size.y-30),92.)
 return Rect2(Vector2(r.get_center().x-side*.5,r.position.y+(r.size.y-side-22)*.5).round(),Vector2(side,side).round())
func tree_name(k):
 var d=db.types[k]
 return civic_center_label(k,d.names[faction] if d.has("names") else d.name)
# Use drawn checks and dots so the legend works even without symbol fonts.
func tree_mark(r,state):
 var middle=r.get_center()
 match state:
  "Researched","Built":
   box(r,Color("0c1a10f5"))
   h.draw_polyline(PackedVector2Array([middle+Vector2(-5,0),middle+Vector2(-2,3),middle+Vector2(5,-4)]),GREEN,2.,true)
  "Queued":
   box(r,Color("4d3a17f5"))
   for i in 3:h.draw_circle(middle+Vector2((i-1)*4,0),1.4,GOLD)
  "Needs building":
   symbol("construction",r)
  "Locked":
   symbol("lock",r)
  "Unavailable":
   h.draw_line(r.position,r.end,Color("ff7968"),2.)
   h.draw_line(Vector2(r.end.x,r.position.y),Vector2(r.position.x,r.end.y),Color("ff7968"),2.)

func tree_node(k,r,sites,queued):
 var ib=node_box(r)
 var st=tree_state(k,sites,queued)
 var over=tree_tile(k,ib,sites,queued,st[0])
 var d=db.types[k]
 var label=tree_name(k)
 if k=="hq" and BOLD.get_string_size(label,HORIZONTAL_ALIGNMENT_LEFT,-1,12).x>r.size.x:label="Capital"
 if d.has("line"):label=tree_name(d.line)+"  "+["","II","III"][int(d.tier)]
 center(label,r.position.x,ib.end.y+14,r.size.x,11 if r.size.x<90 else 12,Color("8d9a9c") if st[0] in ["Locked","Unavailable"] else IVORY)
 return over

# The nation summary and detailed production branches share the same marks.
func tree_tile(k,ib,sites,queued,status):
 var d=db.types[k]
 var lit=status not in ["Locked","Unavailable"]
 var site=tree_producer(k,sites)
 var action=["site",queued.get(k,sites.get(site,0)),site]
 var over=pressable(ib.grow(3),["info"] if status=="Unavailable" else action,[])
 var base=Color("6a4a2b") if d.get("b",false) else Color("3a5a2e") if d.get("tech",false) else Color("2c4c63")
 box(ib.grow(2),BLACK)
 box(ib,base if lit else Color("2a2f31"))
 icon(k,ib.grow(-3),faction,not lit)
 if not lit:box(ib,Color(.03,.05,.06,.38))
 border(ib.grow(1),GOLD if over else Color("e9d29a") if status in ["Built","Researched"] else BRASS if lit else Color("4a4f50"))
 tree_mark(Rect2(ib.position.x,ib.end.y-15,15,15),status)
 if queued.has(k) and status!="Queued":tree_mark(Rect2(ib.end.x-15,ib.end.y-15,15,15),"Queued")
 return over
