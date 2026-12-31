extends SceneTree
const Needs=preload("res://economy_needs.gd")
const Board=preload("res://worker_board.gd")
const Deck=preload("res://command.gd")
class Game extends "res://main.gd":
 var writes=[]
 func _ready():pass
 func _process(_dt):pass
 func send(data):writes.append(data)
 func refresh():pass
 func move_camera():pass
class Ink:
 var labels=[]
 func draw_rect(_r,_c,_fill=true,_width=1.):pass
 func draw_line(_a,_b,_c,_w=1.):pass
 func draw_texture_rect(_texture,_r,_tile=false,_color=Color.WHITE):pass
 func draw_texture_rect_region(_texture,_r,_src,_color=Color.WHITE):pass
 func draw_string(_font,_pt,value,_align,_width,_fs,_c):labels.append(str(value))
 func draw_multiline_string(_font,_pt,value,_align,_width,_fs,_lines,_c):labels.append(str(value))
 func queue_redraw():pass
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
func _initialize():call_deferred("run")
func run():
 var evidence=JSON.parse_string(FileAccess.get_file_as_string("res://field-wait-status.json"))
 check(evidence is Dictionary,"actual direct World fixture evidence missing")
 if not evidence is Dictionary:quit(1);return
 var farmer=evidence.farmer
 check(farmer[15]=="blocked" and farmer[31]=="Waiting for field supplies","actual fixture row not waiting")
 var g=Game.new()
 g.hud.free();g.hud=Ink.new()
 g.page="game";g.sound=false;g.size=Vector2(1024,600);g.vis=Art.new()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.session=evidence.init;g.session.players=evidence.init.players
 g.state=evidence.packet;g.deck=Deck.new(g)
 g.units={int(farmer[0]):farmer,int(evidence.rival[0]):evidence.rival}
 var board=Board.collect(g.units,0);var needs=Needs.collect(g.units,0)
 check(Board.category(farmer)==6 and board[6].size()==1 and needs.blocked==1,"expected baseline wrong category missing")
 check(Needs.collect(g.units,1).blocked==0,"rival leaked waiting field")
 g.desk.page="workers";g.desk.draw()
 check(g.hud.labels.any(func(x):return "Blocked route" in x),"native Workforce missing incorrect route label")
 g.hud.labels.clear();g.desk.page="needs";g.desk.refresh_needs();g.desk.draw()
 check(g.hud.labels.any(func(x):return "1 worker needs a route" in x),"native Needs missing inaccurate instruction")
 check(g.writes.is_empty(),"read-only dashboard wrote commands")
 print("Pass: actual direct World fixture field-supplies wait mislabeled as Blocked route in native Workforce and '1 worker needs a route' in Economy Needs; no packets")
 g.hud=null
 for node in [g.camera,g.world,g.chart,g.dash,g.lens,g.ui]:node.free()
 g.free()
 quit(1 if failures else 0)
