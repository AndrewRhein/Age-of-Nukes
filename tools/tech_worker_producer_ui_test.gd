extends SceneTree
const Deck=preload("res://command.gd")
class Art:
 var textures={}
 var mapn=184
 func _init():
  for k in ["flags","planes","tanks","armor","ships","icons","people"]:textures[k]=load("res://art/"+k+".webp")
 func model_for(_k,_civ,_seat=-1):return null
class Game extends "res://main.gd":
 var sent=[]
 var centered=0
 func _ready():pass
 func _process(_dt):pass
 func send(packet):sent.append(packet.duplicate(true))
 func refresh():pass
 func center_on(u):centered=int(u[0])
func _init():run.call_deferred()
func inspect_worker(guide,site):
 for col in guide.groups:
  if col.site!=site or not "worker" in col.keys:continue
  var e=InputEventMouseMotion.new()
  e.position=col.cells.worker.get_center()
  guide.point(e,col)
  guide.sync_live()
  assert(guide.selected_key=="worker")
  return
 assert(false,"Missing worker card at "+site)
func verify(guide,g,site,status,id,context):
 inspect_worker(guide,site)
 assert(guide.tags.worker[0]==status and guide.active_id==id)
 assert(guide.locate.visible==(id!=0))
 assert(context in guide.detail_fields.context.text and status in guide.detail_fields.context.text)
 assert("Town Center (Capital) or Town Center" in guide.detail_fields.requires.text)
 assert(g.sent.is_empty())
func close(g):
 g.guide.queue_free()
 await process_frame
 g.guide=null
 g.deck.tree_open=false
func run():
 var fixture=OS.get_environment("AON_WORKER_PRODUCER_FIXTURE")
 assert(fixture!="","Actual TCP snapshot fixture is required")
 var packet=JSON.parse_string(FileAccess.get_file_as_string(fixture))
 var g=Game.new()
 for child in [g.world,g.camera,g.hud,g.lens,g.ui,g.dash,g.chart]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.vis=Art.new()
 g.session=packet.init
 g.state=packet.state
 g.units={}
 for u in packet.state.units:g.units[int(u[0])]=u
 var actual=g.units.duplicate(true)
 var hall=int(packet.hall)
 var hq=int(packet.hq[0])
 g.deck=Deck.new(g)
 g.deck.faction=int(g.session.players[int(g.session.seat)].civ)
 for viewport in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  root.size=Vector2i(viewport)
  g.size=viewport
  g.units=actual.duplicate(true)
  g.page="lobby"
  g.open_guide(g.deck.faction,false)
  await process_frame
  await process_frame
  for site in ["hq","townCenter"]:
   inspect_worker(g.guide,site)
   assert("Town Center (Capital) or Town Center" in g.guide.detail_fields.requires.text)
   assert("Catalogue reference" in g.guide.detail_fields.context.text)
   assert(not g.guide.locate.visible)
  await close(g)
  g.page="game"
  g.deck.tree_open=true
  g.open_guide(g.deck.faction,true)
  await process_frame
  await process_frame
  var guide=g.guide
  assert(guide.live() and guide.built.has("townCenter") and not guide.built.has("hq"))
  for site in ["hq","townCenter"]:verify(guide,g,site,"Available",hall,"Town Center")
  # Restore actual opening HQ row; both native producer groups retain their own site.
  g.units[hq]=packet.hq.duplicate(true)
  verify(guide,g,"hq","Available",hq,"Town Center (Capital)")
  verify(guide,g,"townCenter","Available",hall,"Town Center")
  g.units.erase(hall)
  verify(guide,g,"townCenter","Available",hq,"Town Center (Capital)")
  g.units.erase(hq)
  g.units[hall]=actual[hall].duplicate(true)
  g.units[hall][9]=1
  verify(guide,g,"townCenter","Needs building",0,"Build a Town Center (Capital) or Town Center")
  g.units[hall][9]=0
  g.units[hall][2]=1
  verify(guide,g,"hq","Needs building",0,"Build a Town Center (Capital) or Town Center")
  g.units.erase(hall)
  verify(guide,g,"hq","Needs building",0,"Build a Town Center (Capital) or Town Center")
  g.units[hall]=actual[hall].duplicate(true)
  verify(guide,g,"hq","Available",hall,"Town Center")
  guide.locate_site()
  await process_frame
  assert(g.centered==hall and g.selected==[hall] and g.sent.is_empty())
  g.guide=null
  print("Native worker alternate producer, eligibility, hover and actual Locate at ",viewport)
 print("Pass: native worker catalogue and actual owned alternate producer at three viewports; no commands emitted")
 g.queue_free()
 await process_frame
 quit(0)
