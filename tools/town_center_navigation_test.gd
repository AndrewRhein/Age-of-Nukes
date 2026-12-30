extends SceneTree
# Native client-only checks: existing row keys, catalogue quotes and
# camera navigation stay independent of construction packets.
const Deck=preload("res://command.gd")
const Keys=preload("res://hotkeys.gd")
class Art:
 var textures={}
 var objs={}
 var mapn=448
 func _init():
  for k in ["armor","defense","fighters","flags","fleet","icons","people","planes","poses-aviation","poses-layers","ships","tanks","town","warships"]:
   textures[k]=load("res://art/"+k+".webp")
 func model_for(_k,_civ,_seat=-1):return null
class Game extends "res://main.gd":
 var sent=[]
 func _ready():pass
 func _process(_dt):pass
 func send(packet):sent.append(packet.duplicate(true))
 func refresh():pass
 func move_camera():pass
 func center_at(pt):focus=pt
 func camera_target(u):return Vector2(u[3],u[4])
var failures=0
func check(ok,message):
 if not ok:printerr(message);failures+=1
func row(id,k,seat=0,hp=100,left=0):
 var u=[id,k,seat,10.+id,20.+id,0.,0.,hp,100,left,0.,0,false,false,0,"idle",-1,[],[]]
 u.resize(38);u[21]=0;u[23]=0;u[24]=[];u[26]=-1;u[27]=13;u[28]="";u[29]=0;u[30]=[];u[31]="";u[36]=0;u[37]=false
 return u
func key(g,code,ctrl=false):
 var e=InputEventKey.new()
 e.keycode=code;e.pressed=true;e.ctrl_pressed=ctrl
 g._unhandled_input(e)
func set_query(g,text):
 g.desk.finder_entry.text=text
 g.desk.finder_entry.text_changed.emit(text)
 g.hud.queue_redraw()
 await process_frame;await process_frame
func matches(g):
 return g.desk.finder_matches().map(func(x):return x.kind)
func _init():run.call_deferred()
func run():
 var g=Game.new()
 root.add_child(g)
 for node in [g.world,g.camera,g.chart,g.dash,g.hud,g.lens,g.ui]:g.add_child(node)
 if is_instance_valid(g.civ_files):g.add_child(g.civ_files)
 for c in [g.hud,g.lens,g.ui]:
  c.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
  c.mouse_filter=Control.MOUSE_FILTER_IGNORE
 g.page="game";g.sound=false;g.focus=Vector2(100,100);g.vis=Art.new()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.state={"win":-1,"dead":false,"tick":30,"era":2,"stock":[10000,10000,10000,10000,10000],"locks":{},"tech":{},"used":10,"cap":1000,"pending":0}
 var players=[]
 for seat in 12:players.append({"civ":seat%g.db.nations.size(),"name":"Commander "+str(seat)})
 g.session={"seat":0,"players":players,"online":true,"watch":false}
 g.deck=Deck.new(g);g.key_bindings=Keys.defaults()
 var before=[g.db.types.hq.duplicate(true),g.db.types.townCenter.duplicate(true),g.db.catalog.hq.duplicate(true),g.db.catalog.townCenter.duplicate(true)]
 g.hud.draw.connect(func():
  if g.desk.page=="build":g.desk.draw())
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 for viewport in [Vector2(1024,600),Vector2(1366,768),Vector2(1920,1080)]:
  root.size=Vector2i(viewport);g.size=viewport;g.deck.layout()
  # Old saved/scenario row IDs remain distinct. Insertion order is
  # deliberately not numeric to exercise stable H cycling.
  g.units={41:row(41,"townCenter"),1:row(1,"hq"),21:row(21,"townCenter"),4:row(4,"worker"),9:row(9,"camp"),2:row(2,"hq",1),3:row(3,"townCenter",1),10:row(10,"townCenter",0,0),11:row(11,"townCenter",0,100,40)}
  g.selected=[4];g.deck.local_notice=""
  check(g.unit_name(g.units[1])=="Town Center (Capital)" and g.unit_name(g.units[21])=="Town Center","Old site identity label changed incorrectly")
  check(g.deck.name_for("hq")=="Town Center (Capital)" and g.deck.tree_name("hq")=="Town Center (Capital)" and g.deck.name_for("townCenter")=="Town Center" and g.deck.tree_name("townCenter")=="Town Center","Command and technology labels disagree")
  check(g.units[1][1]=="hq" and g.units[21][1]=="townCenter","Legacy rows lost authoritative type IDs")
  check(g.db.catalog.hq.source==g.db.catalog.townCenter.source,"Existing shared art identity lost")
  key(g,KEY_H)
  check(g.selected==[1] and g.focus==Vector2(11,21),"H did not center own capital")
  g.state.hill={"x":55.,"y":65.}
  key(g,KEY_H,true)
  check(g.focus==Vector2(55,65) and g.selected==[1],"Ctrl-H objective camera changed")
  g.state.erase("hill")
  g.selected=[4]
  check(g.desk.open_finder(),"Finder did not open for ordinary worker")
  await set_query(g,"town center")
  check(matches(g)==["townCenter"],"Duplicated capital availability while existing capital stands")
  await set_query(g,"capital")
  check(matches(g).is_empty(),"Existing capital incorrectly offered for rebuilding")
  key(g,KEY_ESCAPE)
  g.units.erase(1);g.selected=[4]
  check(g.desk.open_finder(),"Finder did not reopen after capital loss")
  for query in ["town center","town centre","civic center"]:
   await set_query(g,query)
   var found=matches(g)
   check(found.size()==2 and found.has("hq") and found.has("townCenter"),"Common civic center search failed for "+query)
  for query in ["capital","headquarters"]:
   await set_query(g,query)
   check(matches(g)==["hq"],"Exact replacement search lost separate capital role")
  var current=g.desk.finder_matches()
  check(current.size()==1,"Missing replacement quote")
  if current:
   check(current[0].name=="Town Center (Capital)" and str(current[0].price).contains(str(int(before[0].prices[0][1]))+" "+g.db.res[1]),"Capital replacement name or original quote changed")
  await set_query(g,"town center")
  var expansion=g.desk.finder_matches().filter(func(x):return x.kind=="townCenter")
  check(expansion.size()==1,"Missing expansion quote")
  if expansion:
   check(expansion[0].name=="Town Center" and str(expansion[0].price).contains(str(int(before[1].prices[0][1]))+" "+g.db.res[1]),"Town Center expansion name or original quote changed")
  key(g,KEY_ESCAPE)
  g.selected=[4]
  key(g,KEY_H);check(g.selected==[21] and g.focus==Vector2(31,41),"H missed first surviving town center")
  key(g,KEY_H);check(g.selected==[41],"H failed stable city center cycle")
  key(g,KEY_H);check(g.selected==[21],"H failed stable wrap")
  check(g.deck.local_notice.is_empty(),"Existing town center wrongly asks to rebuild capital")
  g.units[1]=row(1,"hq",0,100,50);g.selected=[4]
  key(g,KEY_H);check(g.selected==[21],"Unfinished capital hid completed town center")
  g.units.erase(21);g.units.erase(41)
  key(g,KEY_H);check(g.selected==[1],"Existing paid unfinished capital was lost")
  g.units[1][7]=0;g.selected=[4]
  key(g,KEY_H);check(g.selected==[9] and "Capital" in g.deck.local_notice,"Generic surviving producer fallback changed")
  g.units.erase(9);g.selected=[4]
  key(g,KEY_H);check(g.selected==[4],"H focused dead, foreign or unfinished non-capital row")
  g.state.dead=true;g.selected=[4]
  key(g,KEY_H);check(g.selected==[4] and not g.desk.open_finder(),"Eliminated seat opened finder or jumped to foreign/dead row")
  g.units[21]=row(21,"townCenter")
  key(g,KEY_H);check(g.selected==[21],"Eliminated read-only navigation lost surviving own center")
  g.state.dead=false
  check(g.sent.is_empty(),"Name, search or camera navigation emitted a bridge packet")
  check([g.db.types.hq,g.db.types.townCenter,g.db.catalog.hq,g.db.catalog.townCenter]==before,"Authoritative price, type, role or shared art mutated")
 if not failures:print("Pass: native common civic center identity, original quotes and finder aliases, stable H fallback and Ctrl-H framing at 1024/1366/1920, stale/foreign/eliminated rows and zero packets")
 g.queue_free();await process_frame
 quit(1 if failures else 0)
