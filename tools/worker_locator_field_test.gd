extends SceneTree
const Deck=preload("res://command.gd")
class Game extends "res://main.gd":
 var writes=[]
 var index_hits=0
 func locator_owned_rows():
  var rows=super.locator_owned_rows()
  if rows!=null:index_hits+=1
  return rows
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
 var path=OS.get_environment("AON_FIELD_SUPPLY_FIXTURE")
 var v=JSON.parse_string(FileAccess.get_file_as_string(path if path else "res://field-wait-status.json"))
 var g=Game.new()
 g.page="game";g.sound=false;g.size=Vector2(1024,600);g.vis=Art.new()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.session=v.init;g.state=v.packet;g.deck=Deck.new(g)
 var a=int(v.farmer[0]);var b=int(v.route[0])
 g.units={a:v.farmer,b:v.route}
 g.deck.update_data()
 check(g.deck.stalled.size()==1 and int(g.deck.stalled[0][0])==b,"route warning includes field supply or hides genuine route")
 key(g);check(g.selected==[b],"Ctrl-I did not select only actual route")
 g.selected=[];key(g,true);check(g.selected==[b],"Ctrl-Shift-I incorrectly included actual field supply")
 # Actual ordinary Stop on both workers clears their real task/route.
 g.units[a]=v.afterStop;g.units[b]=v.routeAfterStop;g.deck_due=true;g.selected=[]
 key(g,true);check(g.selected.is_empty(),"Ctrl-Shift-I selected actually stopped stale route")
 g.deck.update_data();check(g.deck.stalled.is_empty(),"fresh stopped route summary not empty")
 # A genuine newly blocked worker and the field wait are current, while
 # the old summary was empty. Live Ctrl-I must still find only true route.
 g.units[a]=v.farmer;g.units[b]=v.route;g.deck_due=true
 g.deck.last_stalled=0;key(g);check(g.selected==[b],"new current route not found from stale empty warning")
 # The existing generic blocked worker and trade/build notices remain.
 var generic=v.route.duplicate(true);generic[31]=""
 var trade=v.route.duplicate(true);trade[1]="trade";trade[15]="trade"
 var build=v.route.duplicate(true);build[15]="build"
 check(Deck.locator_stalled(generic) and Deck.locator_stalled(trade) and Deck.locator_stalled(build),"ordinary existing stalled kinds changed")
 check(not Deck.locator_stalled(v.farmer),"field supply is not route")
 # Reuse ordered authoritative owned index for a crowded visible view.
 var many={}
 many[a]=v.farmer;many[b]=v.route
 for i in 300:
  var foreign=v.route.duplicate(true);foreign[0]=1000000+i;foreign[2]=1;many[int(foreign[0])]=foreign
 g.units=many;g.hud_owned_index.seed(many,0,[v.farmer,v.route])
 check(g.hud_owned_index.valid,"test current owned index not seeded")
 g.selected=[];key(g,true)
 check(g.selected==[b] and g.index_hits>0,"large locator failed to reuse live ordered owned index")
 # A replacement dictionary invalidates the prior index; current foreign
 # route is no longer valid for the original seat even with stale cache.
 var fresh=many.duplicate();var other=v.route.duplicate(true);other[2]=1;fresh[b]=other
 g.units=fresh;g.selected=[]
 key(g,true);check(g.selected.is_empty(),"invalidation fallback selected foreign route")
 check(not g.hud_owned_index.valid,"wrong-source derived index retained")
 # Observer/seat boundaries do not authorize gameplay packets.
 g.session.watch=true;g.session.seat=1;g.selected=[]
 g.deck.activate("stalled",true)
 check(g.selected.all(func(id):return int(g.units[id][2])==1),"observer current seat selected foreign row")
 check(g.writes.is_empty(),"selection emitted gameplay packet")
 print("Pass: actual field supplies vs disconnected Ctrl-I/Ctrl-Shift-I, actual Stop/stale empty, existing stalled kinds, indexed ordered live rows and fallback, no packets")
 for node in [g.camera,g.world,g.chart,g.dash,g.lens,g.ui,g.hud]:node.free()
 g.free();quit(1 if failures else 0)
