extends SceneTree
const Snapshot=preload("res://tools/snapshot_reconcile_performance.gd")
class Game extends Snapshot.SnapshotGame:
 var writes=[]
 func send(data):writes.append(data)
class Ink:
 var labels=[]
 func draw_rect(_r,_c,_fill=true,_w=1.):pass
 func draw_string(_font,_pt,value,_align,_width,_fs,_c):labels.append(str(value))
 func queue_redraw():pass
var failures=0
func check(ok,why):
 if not ok:failures+=1;printerr(why)
func click(g,pt,shift=false):
 var e=InputEventMouseButton.new()
 e.position=pt;e.button_index=MOUSE_BUTTON_LEFT;e.pressed=true;e.shift_pressed=shift
 g._unhandled_input(e)
func key(g):
 var e=InputEventKey.new();e.keycode=KEY_F3;e.pressed=true
 g._unhandled_input(e)
func region(g,seat,r):
 for item in g.desk.regions:
  if item[1]==["give",seat,r]:return item[0].get_center()
 return Vector2.ZERO
func _initialize():call_deferred("run")
func run():
 var v=JSON.parse_string(FileAccess.get_file_as_string("res://team-gift-live.json"))
 var g=Game.new();root.add_child(g);g.setup_fixture(v.init,v.initial);g.writes.clear()
 g.hud=Ink.new();g.size=Vector2(1024,600)
 key(g);check(g.desk.page=="teams","real F3 did not open Commanders")
 g.desk.draw()
 var pt=region(g,1,1)
 check(pt!=Vector2.ZERO and region(g,2,1)==Vector2.ZERO and region(g,0,1)==Vector2.ZERO,"actual ally/opponent/self controls wrong")
 click(g,pt);check(g.writes.back().data.what=="/give 1 1 100","real native ordinary gift click wrong")
 click(g,pt,true);check(g.writes.back().data.what=="/give 1 1 500","real native Shift gift click wrong")
 # Current own stock is authoritative; this existing panel still offers
 # and sends an impossible 500 when only the lower amount is available.
 g.receive(v.beforeShort.duplicate(true));g.desk.draw()
 var short=region(g,1,int(v.shortResource));check(short!=Vector2.ZERO,"expected currently impossible gift button absent")
 click(g,short,true);check(g.writes.back().data.what=="/give 1 %d 500"%int(v.shortResource),"expected impossible Shift gift not sent")
 # Actual old live ally hit region persists until draw; current accepted
 # native packet already reports their resignation.
 g.receive(v.active.duplicate(true));g.desk.draw()
 pt=region(g,1,0);check(pt!=Vector2.ZERO,"actual live ally gift missing before resignation")
 var before=g.writes.size()
 g.receive(v.dead.duplicate(true))
 check(g.state.statusRows[1][0] and g.state.win==-1,"main before draw did not accept actual resignation")
 click(g,pt)
 check(g.writes.size()==before+1 and g.writes.back().data.what=="/give 1 0 100","expected stale active-recipient button did not send invalid gift")
 g.desk.draw();check(region(g,1,0)==Vector2.ZERO,"after redraw dead ally button remained")
 print("Pass: actual team peer receipts plus native F3 valid click/Shift, insufficient Shift and stale resigned ally still emit invalid requests before redraw")
 g.dispose();await process_frame;quit(1 if failures else 0)
