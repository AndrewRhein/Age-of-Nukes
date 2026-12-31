extends SceneTree
const Deck=preload("res://command.gd")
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
func key(g,shift=false):
 var e=InputEventKey.new()
 e.keycode=KEY_I;e.pressed=true;e.ctrl_pressed=true;e.shift_pressed=shift
 g._unhandled_input(e)
func _initialize():call_deferred("run")
func run():
 var v=JSON.parse_string(FileAccess.get_file_as_string("res://field-wait-status.json"))
 var g=Game.new()
 g.page="game";g.sound=false;g.size=Vector2(1024,600);g.vis=Art.new()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.session=v.init;g.state=v.packet;g.deck=Deck.new(g)
 var a=int(v.farmer[0]);var b=int(v.route[0])
 g.units={a:v.farmer,b:v.route}
 g.deck.update_data()
 check(g.deck.stalled.size()==2 and g.deck.stalled.any(func(u):return int(u[0])==a),"current stalled warning did not include actual field wait")
 key(g);check(g.selected==[a],"Ctrl-I blocked routes incorrectly selects actual field supplies wait")
 g.selected=[];key(g,true);check(g.selected==[a,b],"Ctrl-Shift-I includes actual field supply and genuine disconnected worker")
 # Genuine ordinary Stop row from fixture supersedes wait while deck
 # has not yet refreshed, reproducing same cached shortcut vulnerability.
 g.units[a]=v.afterStop;g.deck_due=true;g.selected=[]
 key(g,true);check(g.selected==[a,b],"Ctrl-Shift-I selects actual stopped worker from old blocked cache")
 check(g.writes.is_empty(),"selection emitted gameplay packet")
 print("Pass: actual field supply wait counted as blocked-route Ctrl-I and stale after actual Stop; genuine disconnected control also present; no packets")
 for node in [g.camera,g.world,g.chart,g.dash,g.lens,g.ui,g.hud]:node.free()
 g.free();quit(1 if failures else 0)
