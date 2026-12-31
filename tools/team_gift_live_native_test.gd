extends SceneTree
const Snapshot=preload("res://tools/snapshot_reconcile_performance.gd")
class Game extends Snapshot.SnapshotGame:
 var writes=[]
 func send(data):writes.append(data)
class Ink:
 var labels=[]
 var clipped=[]
 func draw_rect(_r,_c,_fill=true,_w=1.):pass
 func draw_string(font,pt,value,align,width,fs,_c):
  labels.append(str(value))
  if width>0 and font.get_string_size(str(value),align,-1,fs).x>width+.1:clipped.append([value,width,pt])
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
 var path=OS.get_environment("AON_TEAM_GIFT_FIXTURE")
 var v=JSON.parse_string(FileAccess.get_file_as_string(path if path else "res://team-gift-live.json"))
 var g=Game.new();root.add_child(g);g.setup_fixture(v.init,v.initial);g.writes.clear()
 g.hud=Ink.new();g.size=Vector2(1024,600)
 key(g);check(g.desk.page=="teams","real F3 did not open Commanders")
 g.desk.draw()
 var pt=region(g,1,1)
 check(pt!=Vector2.ZERO and region(g,2,1)==Vector2.ZERO and region(g,0,1)==Vector2.ZERO,"actual ally/opponent/self controls wrong")
 click(g,pt);check(g.writes.back().data.what=="/give 1 1 100","real native ordinary gift click wrong")
 click(g,pt,true);check(g.writes.back().data.what=="/give 1 1 500","real native Shift gift click wrong")
 # Actual donor stock is 120: normal 100 remains eligible, Shift 500
 # is rejected locally with the exact current own shortfall.
 g.receive(v.beforeShort.duplicate(true));g.state.note=""
 var short=Vector2.ZERO
 for sz in [Vector2(1024,600),Vector2(1366,768),Vector2(1920,1080)]:
  g.size=sz;g.hud.labels.clear();g.hud.clipped.clear();g.desk.draw()
  short=region(g,1,int(v.shortResource));check(short!=Vector2.ZERO,"actual current 120 must allow ordinary gift")
  g.mouse=short;g.hud.labels.clear();g.hud.clipped.clear();g.desk.draw()
  check(g.hud.labels.any(func(x):return "120 Timber available" in x and "Need 380 more Timber" in x),"own stock/Shift threshold missing")
  check(g.hud.clipped.is_empty(),"gift labels clipped "+str(g.hud.clipped))
  for item in g.desk.regions:check(Rect2(Vector2.ZERO,g.size).encloses(item[0]),"gift hit outside viewport")
 var before=g.writes.size()
 click(g,short,true)
 check(g.writes.size()==before and g.desk.gift_notice=="Not sent: Need 380 more Timber","insufficient current Shift gift emitted command or hid reason")
 click(g,short)
 check(g.writes.size()==before+1 and g.writes.back().data.what=="/give 1 %d 100"%int(v.shortResource),"actual current 120 ordinary gift changed")
 # The ordinary lower gift actually paid on the real bridge; accepted
 # current donor stock is 20 but the old affordable hit remains until draw.
 g.receive(v.low.duplicate(true))
 before=g.writes.size();click(g,short)
 check(g.writes.size()==before and g.desk.gift_notice=="Not sent: Need 80 more Timber","stale depleted donor sent invalid gift")
 g.state.note="";g.desk.gift_notice_until=0;g.hud.labels.clear();g.desk.draw()
 check(region(g,1,int(v.shortResource))==Vector2.ZERO,"grey <100 still owns send hit")
 check(g.hud.labels.any(func(x):return "20 Timber available" in x and "Need 80 more Timber" in x),"grey button own shortfall hover unclear")
 # Other resources remain eligible. Recheck exact current recipient
 # after a genuine authorized resignation but before redraw.
 g.receive(v.active.duplicate(true));g.desk.draw()
 pt=region(g,1,0);check(pt!=Vector2.ZERO,"actual live ally gift missing before resignation")
 before=g.writes.size();g.receive(v.dead.duplicate(true))
 check(g.state.statusRows[1][0] and g.state.win==-1,"main accepted actual ally resignation")
 click(g,pt)
 check(g.writes.size()==before and g.desk.gift_notice=="Not sent: Choose a living ally.","stale resigned ally action emitted invalid packet")
 g.desk.draw();check(region(g,1,0)==Vector2.ZERO,"dead ally still visible as gift action")
 # Live redraw and explicit UI control cases use the accepted real
 # active peer snapshot; only own UI state is changed in these tests.
 g.receive(v.active.duplicate(true));g.desk.draw();pt=region(g,1,0)
 check(pt!=Vector2.ZERO and region(g,2,0)==Vector2.ZERO and region(g,0,0)==Vector2.ZERO,"enemy/self/current allied privacy changed")
 before=g.writes.size();g.session.seat=1;click(g,pt)
 check(g.writes.size()==before,"seat changed stale gift sent")
 g.session.seat=0;g.desk.draw();pt=region(g,1,0);g.session=g.session.duplicate(true);click(g,pt)
 check(g.writes.size()==before,"replaced session stale gift sent")
 g.desk.draw();pt=region(g,1,0);g.size=Vector2(1366,768);click(g,pt)
 check(g.writes.size()==before,"resized old hit sent")
 g.desk.draw();pt=region(g,1,0);g.state.god=true;click(g,pt)
 check(g.writes.size()==before and "God mode" in g.desk.gift_notice,"God donor gift not locally blocked")
 g.desk.draw();check(region(g,1,0)==Vector2.ZERO,"God donor shown active gift")
 g.state.god=false;g.desk.draw();pt=region(g,1,0);g.session.watch=true;click(g,pt)
 check(g.writes.size()==before,"Watch stale gift sent")
 g.desk.draw();check(region(g,1,0)==Vector2.ZERO,"Watch showed gift action")
 g.session.watch=false;g.desk.draw();pt=region(g,1,0)
 var corrected=v.active.duplicate(true);corrected["correction"]={"restored":[]}
 g.receive(corrected);click(g,pt)
 check(g.writes.size()==before,"replay correction stale gift sent")
 g.desk.draw();pt=region(g,1,0)
 click(g,pt);check(g.writes.size()==before+1 and g.writes.back().data.what=="/give 1 0 100","fresh valid action after correction changed")
 print("Pass: actual peer paid100/500 and lower100, native 120 can100 not500, grey20/hover exact own shortfall, actual depleted/resigned stale suppression, three sizes, seat/session/resize/God/Watch/replay/current ally only, valid envelopes unchanged")
 g.dispose();await process_frame;quit(1 if failures else 0)
