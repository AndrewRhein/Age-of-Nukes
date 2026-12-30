extends SceneTree
# Real local bridge rows, native field rectangles and Crowd mark slots.
# Damage fixtures are copies for presentation-only endpoint checks; no
# simulation is stepped and no gameplay orders are sent.
const Game=preload("res://main.gd")
const Crowd=preload("res://crowd.gd")
const Intake=preload("res://intake.gd")
const Display=preload("res://health_display.gd")
class Field extends Game:
 var draws=[]
 var packets=[]
 var bars=[]
 func _ready():set_process(false)
 func show_fx():pass
 func draw_strategic(_has_note=false):pass
 func building_damage(_u,_rig,_tiles:float):pass
 func field_health_bar(p:Vector2,w:float,elevation:float,share:float,owner_color=null):
  bars.append([p,w,elevation,share,owner_color])
  super.field_health_bar(p,w,elevation,share,owner_color)
 func box(x,y,w,h,c):draws.append([Rect2(x,y,w,h),c])
 func send(p):packets.append(p)
class Art extends "res://visuals.gd":
 func _init():pass
 # The fixture uses built-in shared civilian models, no asset loading.
 func model_for(k,_civ,_seat=-1):return db.catalog[k]
func check(ok,why):
 if not ok:
  printerr("FIELD HEALTH: "+why)
  quit(1)
  assert(ok,why)
func width_of(g,u):
 var d=g.db.types[u[1]]
 return clampf((d.size*14 if d.get("b",false) else 23.)*g.zoom,19.,97.)
func record(g,row,hp,on,baseline):
 var u=row.duplicate(true);u[7]=hp
 var pp=g.band(u)
 var w=width_of(g,u)
 var share=clampf(float(hp)/maxf(1.,u[8]),0.,1.)
 var tint=null if g.own(u) else g.vis.palette[int(u[2])]
 g.draws.clear();g.high_contrast_health=on
 g.field_health_bar(pp[0],w,pp[1],share,tint)
 var raw_width=w*share
 var expected=raw_width
 if not baseline and share>0. and share<1.:expected=clampf(raw_width,1.,w-1.)
 check(g.draws.size()==(3 if tint==null else 4),"owner tab")
 check(is_equal_approx(g.draws[2][0].size.x,expected),"fill width at "+str([u[1],hp,u[8],w,expected,g.draws[2]]))
 check(g.draws[1][0].size==Vector2(w,Display.field_height(on)),"track width/height changed")
 check(g.draws[1][1]==Display.field_empty(on) and g.draws[2][1]==Display.field_fill(on),"palette changed")
 if tint!=null:check(g.draws[3][1]==tint,"enemy identity tab changed")
 check(g.draws[1][0].end.y==roundf(pp[0].y-pp[1]-2.),"field placement changed")
 return [row[1],hp,row[8],w,raw_width,g.draws[2][0].size.x,on,g.draws.map(func(op):return [op[0].size.x,op[0].size.y,op[1].to_html()])]
func sample(path,worker_count,baseline):
 var fixture=JSON.parse_string(FileAccess.get_file_as_string(path))
 var g=Field.new();g.page="game";g.session=fixture.init;g.session.seat=0;g.session.watch=false
 g.state=fixture.news
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.vis=Art.new();g.vis.db=g.db;g.vis.unit_defs=g.db.types;g.vis.roster=g.session.players
 g.vis.mapn=int(g.session.n)
 for p in g.session.players:g.vis.palette.append(Color(g.db.colors[int(p.color)]))
 g.units=Intake.new_rows(g.state)
 var unchanged=g.units.duplicate(true)
 var workers=g.units.values().filter(func(u):return u[1]=="worker")
 var homes=g.units.values().filter(func(u):return u[1]=="home")
 var hqs=g.units.values().filter(func(u):return u[1]=="hq")
 check(workers.size()==worker_count and hqs.size()==g.session.players.size(),"fixture actual rows")
 var own_workers=workers.filter(func(u):return g.own(u)).map(func(u):return int(u[0]))
 var enemy=workers.filter(func(u):return not g.friendly(u[2]))[0]
 var crowd=Crowd.new(g.vis);g.vis.crowd=crowd;root.add_child(crowd)
 # Real mark batch uses real row positions and seats, without needing to
 # load all 2,000 model rigs for this presentation-only logic.
 for u in workers:
  var p=Crowd.Place.new()
  p.kind=Crowd.SOLDIER;p.b=u
  p.frame=Transform3D(Vector3(u[3],u[4],u[5]),Vector3(u[3],u[4],u[5]),Vector3(0.,1.,0.),Vector3.ZERO)
  g.vis.objs[int(u[0])]={"place":p,"look":int(u[0])}
 crowd.choose(own_workers,0)
 check(crowd.marks.used==own_workers.size(),"native group mark count")
 for u in workers:
  var p=g.vis.objs[int(u[0])].place
  check((p.mark>=0)==g.own(u),"unselected worker mark")
 crowd.choose([int(enemy[0])],0)
 check(crowd.marks.used==1,"only selected enemy bar")
 var p=g.vis.objs[int(enemy[0])].place
 var old=p.b
 for hp in [0.,1.,enemy[8]*.5,enemy[8]-1.,enemy[8]]:
  var u=enemy.duplicate();u[7]=hp
  crowd.mark(g.vis.objs[int(enemy[0])],u)
  var ink=crowd.marks.customs[crowd.marks.slot(p.mark)]
  check(is_equal_approx(ink.r,hp/enemy[8]) and ink.g>=4. and int(ink.b)==int(enemy[2]),"native GPU payload changed exact raw hp or enemy tab")
 check(p.b==old,"mark mutated snapshot")
 # Leaving visibility/viewport releases the real mark slot; selecting a
 # stale id cannot create a new marker without a received live rig.
 var id=int(enemy[0])
 var removed_root=Node3D.new();root.add_child(removed_root)
 g.vis.objs[id].root=removed_root
 var fresh=g.units.duplicate();fresh.erase(id)
 var visibility=Image.create_empty(g.session.n,g.session.n,false,Image.FORMAT_L8)
 visibility.fill(Color.WHITE);visibility.set_pixel(int(enemy[3]),int(enemy[4]),Color.BLACK)
 # Actual client visibility removal path, with an isolated filtered-row
 # transition; independent existing bridge gate validates wire fog parity.
 g.update_intel(fresh,visibility)
 check(not g.vis.objs.has(id),"client visibility removal retained enemy rig")
 check(crowd.marks.used==0,"removed enemy left mark")
 crowd.choose([],0);crowd.choose([id],0)
 check(crowd.marks.used==0,"hidden enemy acquired mark")
 crowd.choose([],0)
 # Visible selection on the real civic model range, across all viewport
 # sizes. Test field geometry directly without a fake changed simulation.
 g.vis.objs.clear();g.vis.crowd=null
 var records=[]
 var cases=[workers[0],enemy,hqs[0],hqs[-1]]
 if homes:cases.insert(2,homes[0])
 for size in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  g.size=size
  check(is_equal_approx(g.zoom,Game.FIELD_ZOOM),"normal field zoom")
  for u in cases:
   g.focus=Vector2(u[3],u[4])
   # Largest structure bar may lie above the top of a 600p field if
   # centered on its base. Focus at its actual screen height instead.
   var h=g.band(u)[1]
   g.focus-=Vector2.ONE*(h*.5)/(20.*g.zoom)
   for on in [false,true]:
    for hp in [-1.,0.,1.,u[8]*.25,u[8]*.5,u[8]*.75,u[8]-1.,u[8],u[8]+1.]:
     var report=record(g,u,hp,on,baseline)
     if size==Vector2(1600,900):records.append(report)
 # Actual native CanvasItem draw callback, using a few of the fixture's
 # per-node building rows to ensure health never leaks to hover/remembered
 # or other unselected rows. The test isolates unrelated visual overlays.
 g.deck=preload("res://command.gd").new(g)
 g.add_child(g.hud);root.add_child(g)
 g.hud.draw.connect(g.paint)
 g.mouse=Vector2(-5,-5);g.session.watch=false
 var state_copy=g.state.duplicate(true);state_copy.deposits=[];state_copy.breaks=[];g.state=state_copy
 var visible_hq=hqs[-1].duplicate();visible_hq[7]=1.
 var own_hq=hqs[0]
 for u in [visible_hq,own_hq]:
  var node=Node3D.new();g.add_child(node);node.position=Vector3(u[3],0.,u[4])
  var body=Node3D.new();node.add_child(body)
  g.vis.objs[int(u[0])]={"root":node,"body":body}
 g.units[int(visible_hq[0])]=visible_hq
 g.focus=Vector2(visible_hq[3],visible_hq[4])
 for size in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  g.size=size
  for selected_case in [[],[int(visible_hq[0])],[int(own_hq[0])],[int(visible_hq[0]),int(own_hq[0])]]:
   g.selected=selected_case;g.hover=int(visible_hq[0]);g.bars.clear();g.hud.queue_redraw()
   await process_frame
   await process_frame
   check(g.bars.size()==selected_case.size(),"actual paint: hover or unselected bar / missing selected bar")
   if selected_case==[int(visible_hq[0])]:check(g.bars[0][4]==g.vis.palette[int(visible_hq[2])],"actual paint: enemy seat tab")
 # An old building remains as an art rig but not a current received row.
 g.units.erase(int(visible_hq[0]));g.selected=[int(visible_hq[0])];g.bars.clear();g.hud.queue_redraw()
 await process_frame
 await process_frame
 check(g.bars.is_empty(),"actual paint: remembered/hidden building acquired bar")
 g.units[int(visible_hq[0])]=unchanged[int(visible_hq[0])]
 check(g.units==unchanged and g.packets.is_empty(),"field display mutated match or sent packet")
 print(JSON.stringify({"tiles":g.session.n,"seats":g.session.players.size(),"workers":workers.size(),"rows":g.units.size(),"groupMarks":own_workers.size(),"normalZoom":g.zoom,"testedWidths":cases.map(func(u):return [u[1],u[8],width_of(g,u)]),"records":records.filter(func(r):return r[1]==1. and not r[6])}))
 var dir=OS.get_environment("AON_HEALTH_PREVIEW_DIR")
 if not dir.is_empty():
  var out=FileAccess.open(dir.path_join(str(g.session.n)+"-health-record.json"),FileAccess.WRITE)
  out.store_string(JSON.stringify(records))
 crowd.free()
 for node in [g.camera,g.world,g.chart,g.dash,g.lens,g.ui]:node.free()
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.free()
func _initialize():call_deferred("run")
func run():
 var path=OS.get_environment("AON_MINIMAP_FIXTURE_DIR")
 var baseline=OS.get_environment("AON_HEALTH_BASELINE")=="1"
 check(not path.is_empty(),"real fixture directory")
 await sample(path.path_join("small.json"),30,baseline)
 await sample(path.path_join("colossal.json"),2000,baseline)
 print("Pass: native field health endpoints, unchanged exact mark payloads, group and visibility selection")
 quit()
