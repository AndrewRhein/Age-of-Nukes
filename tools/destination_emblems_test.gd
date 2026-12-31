extends SceneTree
# Actual native command atlas, helper draw callback and legacy mark renderer.
const Emblems=preload("res://destination_emblems.gd")
const Deck=preload("res://command.gd")
const Fixture=preload("res://tools/guide_inspector_test.gd")
var failures=0
var g
var painted=0
var painted_many=0
func check(ok,why):
 if not ok:failures+=1;printerr("Destination emblems QA: "+why)
func item(token,kind,x,y,count=1):
 return {"token":token,"kind":kind,"point":[x,y],"count":count}
func settle():
 await process_frame;await process_frame;await process_frame
func _init():run.call_deferred()
func run():
 g=Fixture.Game.new()
 for child in [g.world,g.camera,g.hud,g.lens,g.dash,g.chart,g.ui]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.vis=Fixture.Art.new()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.session={"stress":false,"watch":false,"seat":0,"online":false,"players":[{"civ":0},{"civ":1}]}
 g.state={"stock":[1000,1000,1000,1000,1000],"used":1,"pending":0,"cap":10,"tick":7,"flow":0,"breaks":[],"finances":{"gain":{},"rate":0,"housing":0},"pause":true,"speed":1,"tech":{},"locks":{},"era":2,"dead":false,"win":-1}
 g.deck=Deck.new(g);g.page="game";g.size=Vector2(1024,600);g.focus=Vector2(100,100)
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var raw=[item(-1,"rifle",80,80,15),item(2,"tank",110,80),item(3,"worker",140,80),item(4,"custom:alpha-one",170,80),item(5,"custom:alpha-two",200,80),item(6,"custom:alpha-two",230,80),item(6,"worker",231,81),item(0,"rifle",1,1),{"token":{},"kind":"rifle","point":[1,2]},item(11,"rifle","bad",3),{}]
 var p=Emblems.prepare(raw,g.deck.illustrations)
 check(p.size()==6,"One emblem per distinct actual token, malformed/duplicate entries rejected")
 if p.size()!=6:quit(1);return
 check(p[0].token==-1 and p[0].count==15,"Squad kept a single typed count badge")
 for i in 3:
  check(p[i].texture==Deck.ILLUSTRATED and p[i].region==g.deck.illustrations[p[i].kind][1],"Did not reuse actual class illustration "+p[i].kind)
 check(p[0].region!=p[1].region and p[1].region!=p[2].region,"Known distinct art collided")
 check(p[3].texture==null and p[4].texture==null and p[3].tag!=p[4].tag and p[4].tag==p[5].tag,"Unknown catalogue class badges not distinct/stable")
 var rev=raw.duplicate();rev.reverse()
 var rp=Emblems.prepare(rev,g.deck.illustrations)
 var tags={}
 for e in rp:
  if e.texture==null:tags[e.kind]=e.tag
 check(tags.get(p[3].kind)==p[3].tag and tags.get(p[4].kind)==p[4].tag,"Fallback aliases changed when slot order changed")
 check(p[3].tag.begins_with("AL") and p[4].tag.begins_with("AL"),"Fallback label lost recognizable catalogue leaf")
 var style=Emblems.square(Color("a4ffaf"),.8)
 check(style.corner_radius_top_left==3 and style.corner_radius_bottom_right==3 and style.border_width_left==1,"Native emblem frame is not rounded square")
 var rect=Rect2(0,0,400,240)
 var close=Emblems.prepare([item(7,"rifle",70,140),item(8,"tank",80,140),item(9,"worker",200,180),item(10,"worker",-10,30)],g.deck.illustrations)
 var placed=Emblems.layout(close,func(v):return v,rect,1.6)
 check(placed.size()==3,"Viewport cull or dense centers lost typed entry")
 if placed.size()==3:
  check(placed[0].side<=9. and placed[1].side<=9. and placed[2].side>placed[0].side,"Dense local overlap did not shrink badges independently")
  check(placed[0].center==Vector2(70,140) and placed[1].center==Vector2(80,140),"Marker centers moved away from actual slots")
 var many=[]
 for j in 500:many.append(item(100+j,"rifle" if j%2==0 else "tank",40+j%25*26,40+floori(j/25.)*25))
 var many_prepared=Emblems.prepare(many,g.deck.illustrations)
 var many_placed=Emblems.layout(many_prepared,func(v):return v,Rect2(0,0,800,600),1.6)
 check(many_prepared.size()==500 and many_placed.size()==500,"Large visible plan lost a destination")
 var stress=[]
 for j in 3000:stress.append(item(1000+j,"rifle" if j%2==0 else "tank",20+j%60*20,20+floori(j/60.)*20))
 var started=Time.get_ticks_usec()
 var stress_prepared=Emblems.prepare(stress,g.deck.illustrations)
 var stress_placed=Emblems.layout(stress_prepared,func(v):return v,Rect2(0,0,1250,1050),1.6)
 check(stress_prepared.size()==3000 and stress_placed.size()==3000,"3000-slot layout lost actual typed destinations")
 print("Destination layout 3000 slots, preparation+layout microseconds: ",Time.get_ticks_usec()-started)
 var world=Emblems.prepare([item(-11,"rifle",99,99,15),item(12,"tank",101,100),item(13,"custom:alpha-one",100,101)],g.deck.illustrations)
 var mark={"age":.27,"red":false,"point":Vector2(100,100),"points":PackedVector2Array([Vector2(101,100),Vector2(100,101)]),"squads":[g.squad_destination_hull([[99,99],[99.5,99.5]])],"target":0,"emblems":world}
 var old={"age":.27,"red":false,"point":Vector2(100,100),"points":PackedVector2Array([Vector2(100,99)]),"squads":[],"target":0}
 var callback=func():
  painted=Emblems.draw(g.hud,p,func(v):return v,rect,1.6,Color("a4ffaf"),.8)
  painted_many=Emblems.draw(g.hud,many_prepared,func(v):return v,Rect2(0,0,800,600),1.6,Color("a4ffaf"),.8)
  g.draw_order_mark(mark)
  g.draw_order_mark(old)
 g.hud.draw.connect(callback)
 g.hud.queue_redraw();await settle()
 check(painted==6,"Actual native rounded-square draw did not paint each visible emblem")
 check(painted_many==500,"Actual native batched draw did not retain 500 visible destination emblems")
 g.hud.draw.disconnect(callback)
 g.queue_free();await settle()
 if not failures:print("Pass: existing native class atlas, unique catalogue fallback labels, adaptive square layout, viewport culling, one squad badge, 500 actual draws, 3000-slot layout and typed/legacy actual mark draw")
 quit(int(failures>0))
