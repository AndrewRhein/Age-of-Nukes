extends SceneTree
class Game extends "res://main.gd":
 func _ready():pass
 func _process(_dt):pass
var failures=0
func check(value,message):
 if not value:printerr(message);failures+=1
func row(id,k="worker",seat=0,extended=false,priority=false):
 var r=[];r.resize(37);r.fill(0)
 r[0]=id;r[1]=k;r[2]=seat;r[17]=[];r[18]=[];r[30]=[]
 if extended:r.append(priority)
 return r
func _init():
 var game=Game.new()
 for first_long in [false,true]:
  var a=row(1);var extension=row(2,"home",0,true,true)
  var b=row(3,"worker",1);var c=row(4,"home",1,true,false)
  var rows=[extension,a,b,[5,"worker",0,1],c,[6,"worker",1,2]] if first_long else [a,extension,b,[5,"worker",0,0],c,[6,"worker",1,2]]
  var old=rows.duplicate(true)
  check(game.expand_units(rows,37),"Valid mixed rows rejected")
  check(rows[3].size()==37 and rows[5].size()==37 and rows[3][0]==5 and rows[5][0]==6,"Compact rows not restored")
  check(rows[0 if first_long else 1]==old[0 if first_long else 1] and rows[4]==c,"Full private extension lost/changed")
  rows[3][17].append("private")
  check(a[17].is_empty(),"Expanded nested command array aliased template")
 # Invalid references are rejected before ANY mutation. Reference may
 # never use later/negative/noninteger indices, other owners or extended
 # rows as a common-width template.
 for bad in [[6,"worker",0,-1],[6,"worker",0,3],[6,"worker",0,1.5],[6,"worker",0,true],[6,"worker",1,0],[6,"home",0,0],[6,"home",0,1]]:
  var rows=[row(1),row(2,"home",0,true,true),[3,"worker",0,0],bad]
  var before=rows.duplicate(true)
  check(not game.expand_units(rows,37) and rows==before,"Malformed reference accepted or partially expanded: "+str(bad))
 for n in [game.world,game.camera,game.ui,game.hud,game.chart,game.dash,game.lens]:n.free()
 game.free()
 if failures:quit(1)
 else:print("Pass: actual desktop mixed short/long row reconstruction, both first-row orders, private extension and independent arrays, malformed compact inputs atomic rejection");quit()
