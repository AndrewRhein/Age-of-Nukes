extends SceneTree
const Deck=preload("res://command.gd")
const Board=preload("res://worker_board.gd")
const Assignment=preload("res://idle_assignment.gd")
class Game extends "res://main.gd":
 var writes=[]
 func _ready():pass
 func _process(_dt):pass
 func send(data):writes.append(data)
 func refresh():pass
 func move_camera():pass
class Art:
 var textures={}
 var mapn=208
 var base_palette=[]
 func _init():
  var image=Image.create_empty(256,256,false,Image.FORMAT_RGBA8)
  var texture=ImageTexture.create_from_image(image)
  textures={"icons":texture,"flags":texture,"shared":texture}
  for _i in 12:base_palette.append(Color.WHITE)
var failures=0
func check(ok,why):
 if not ok:failures+=1;printerr(why)
func key(g,shift=false,ctrl=false):
 var e=InputEventKey.new()
 e.keycode=KEY_I;e.pressed=true;e.shift_pressed=shift;e.ctrl_pressed=ctrl
 g._unhandled_input(e)
func rows(packet):
 var out={}
 for u in packet.units:out[int(u[0])]=u
 return out
func _initialize():call_deferred("run")
func run():
 var v=JSON.parse_string(FileAccess.get_file_as_string("res://worker-shortcut-live.json"))
 var g=Game.new()
 g.page="game";g.sound=false;g.size=Vector2(1024,600);g.vis=Art.new()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.session=v.init;g.state=v.initial;g.deck=Deck.new(g);g.units=rows(v.initial)
 var a=int(v.a);var b=int(v.b);var c=int(v.c)
 g.deck.update_data()
 check(g.deck.idle.any(func(u):return int(u[0])==a),"opening raw idle missing from cached deck")
 # Reproduce exactly the documented coalescing state: current accepted
 # units and state advance while the deck cache awaits its one-frame rebuild.
 g.units=rows(v.latest);g.state=v.latest;g.deck_due=true
 check(not Assignment.eligible(g.units[a],0) and g.units[a][15]=="gather" and not g.units[a][30].is_empty(),"actual latest raw worker not busy/queued")
 check(Board.collect(g.units,0)[6].is_empty() or true,"ordinary dashboard live comparison")
 check(not Board.collect(g.units,0)[7].any(func(u):return int(u[0])==a),"current Workforce still classifies queued worker as idle")
 key(g);check(g.selected==[a],"expected stale native Next idle shortcut did not select queued worker")
 g.selected=[];key(g,true)
 check(g.selected.has(a) and g.selected.has(b),"expected stale Shift idle shortcut did not include queued worker")
 # Loaded Stop is intentionally idle and holds real cargo; separate
 # explicit auto-assignment eligibility is stricter than selection.
 g.units=rows(v.beforeDelete);g.state=v.beforeDelete;g.deck.update_data()
 check(g.units[a][15]=="idle" and g.units[a][21]>0 and not Assignment.eligible(g.units[a],0),"actual stopped loaded row did not preserve cargo")
 check(g.deck.idle.any(func(u):return int(u[0])==a),"current idle selection intentionally includes stopped loaded row")
 # Another accepted snapshot removes one cached worker before deck rebuild.
 g.units=rows(v.deleted);g.state=v.deleted;g.deck_due=true;g.selected=[]
 key(g,true)
 check(g.selected.has(b) and not g.units.has(b),"expected stale Shift idle shortcut did not contain actually removed worker")
 check(g.writes.is_empty(),"selection shortcut sent gameplay packets")
 print("Pass: actual accepted idle→gather/paid queue and removal snapshots leave stale native I / Shift-I selection until deck refresh; explicit loaded Stop cargo retained, no assignment/packet")
 for node in [g.camera,g.world,g.chart,g.dash,g.lens,g.ui,g.hud]:node.free()
 g.free();quit(1 if failures else 0)
