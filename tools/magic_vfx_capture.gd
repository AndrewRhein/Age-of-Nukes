extends SceneTree
# QA-only native Canvas draw recorder. Executes the actual production VFX
# wrappers using confirmed-shaped local fixtures and their original game
# clocks. It does not render a gameplay screenshot, run simulation or
# issue orders. Existing source asset pixels are used by the compositor.
const Power=preload("res://powerbook_ui.gd")
const Invoker=preload("res://invoker_paint.gd")
const Workday=preload("res://workday_paint.gd")
const Ground=preload("res://terrain.gd")
const FPS=30
const VIEW=Vector2(640,420)
const ZOOM=1.632 # main.gd FIELD_ZOOM
const TICKS=10
const MAX_DRAWS=400
class Recorder:
 var rows:Array=[]
 var recording=true
 var count=0
 var by_type={}
 var offset=Vector2.ZERO
 var angle=0.
 var scale=Vector2.ONE
 var textures={}
 var invalid=[]
 func clear(keep=true):
  rows=[];count=0;by_type={};offset=Vector2.ZERO;angle=0.;scale=Vector2.ONE;recording=keep
 func vec(v):return [v.x,v.y]
 func col(v):return [v.r,v.g,v.b,v.a]
 func rect(v):return [v.position.x,v.position.y,v.size.x,v.size.y]
 func points(v):
  var p=[]
  for a in v:p.append(vec(a))
  return p
 func row(kind,args):
  count+=1;by_type[kind]=int(by_type.get(kind,0))+1
  if recording:rows.append({"type":kind,"transform":[offset.x,offset.y,angle,scale.x,scale.y],"args":args})
 func draw_set_transform(p,a=0.,s=Vector2.ONE):offset=p;angle=a;scale=s
 func draw_set_transform_matrix(m):
  offset=m.origin;angle=m.get_rotation();scale=m.get_scale()
 func draw_arc(p,r,a,b,n,c,w=1.,aa=false):row("arc",[vec(p),r,a,b,n,col(c),w,aa])
 func draw_circle(p,r,c,filled=true,w=-1.,aa=false):row("circle",[vec(p),r,col(c),filled,w,aa])
 func draw_line(a,b,c,w=1.,aa=false):row("polyline",[[vec(a),vec(b)],col(c),w,aa])
 func draw_polyline(p,c,w=1.,aa=false):row("polyline",[points(p),col(c),w,aa])
 func draw_multiline(p,c,w=1.,aa=false):row("multiline",[points(p),col(c),w,aa])
 func draw_colored_polygon(p,c,uvs=PackedVector2Array(),tex=null):
  if tex!=null:invalid.append("unexpected textured polygon")
  row("polygon",[points(p),col(c)])
 func draw_rect(r,c,filled=true,w=-1.,aa=false):row("rect",[rect(r),col(c),filled,w,aa])
 func texture_info(tex):
  if tex==null:invalid.append("null native texture");return {"path":"","size":[0,0]}
  var path=tex.resource_path
  if not path.begins_with("res://") or not FileAccess.file_exists(path):invalid.append("texture has no readable source asset: "+path)
  var out={"path":path,"size":[tex.get_width(),tex.get_height()]}
  textures[path]=out
  return out
 func draw_texture_rect_region(tex,dst,src,c=Color.WHITE,transpose=false,clip_uv=true):
  if recording:
   var info=texture_info(tex)
   if src.size.x<=0 or src.size.y<=0 or src.position.x<0 or src.position.y<0 or src.end.x>info.size[0]+.001 or src.end.y>info.size[1]+.001:invalid.append("invalid texture source region")
   if info.path in ["res://art/magic-vfx.webp","res://art/magic-warm-vfx.webp"] and (info.size!=[1024,1024] or src.size!=Vector2(256,256) or fposmod(src.position.x,256.)!=0. or fposmod(src.position.y,256.)!=0.):invalid.append("misaligned magic atlas cell")
   row("texture",[info,rect(dst),rect(src),col(c),transpose,clip_uv])
  else:row("texture",[])
 func draw_texture_rect(tex,dst,tile=false,c=Color.WHITE,transpose=false):
  if recording:
   if tile:invalid.append("unexpected tiled texture")
   draw_texture_rect_region(tex,dst,Rect2(Vector2.ZERO,tex.get_size()),c,transpose)
  else:row("texture",[])
 func draw_texture(tex,at,c=Color.WHITE):
  if recording:draw_texture_rect_region(tex,Rect2(at,tex.get_size()),Rect2(Vector2.ZERO,tex.get_size()),c)
  else:row("texture",[])
class Watch:
 var watching=false
 var cinematic=false
 func on():return watching
 func clean():return cinematic
class Art:
 var mapn=0
 var throttle=false
 var visibility:Image
 var objs={}
class Motion:
 var cursor=0.
class Desk:
 var page=""
class Game:
 var hud=Recorder.new()
 var session={"seat":0,"watch":false,"online":false,"invoker":true}
 var state={}
 var units={}
 var selected=[]
 var zoom=ZOOM
 var watch=Watch.new()
 var size=VIEW
 var focus=Vector2.ZERO
 var page="game"
 var showing_menu=false
 var panel_y=0
 var vis=Art.new()
 var motion=Motion.new()
 var visual_clock=0.
 var chatting=false
 var results_tab=-1
 var intent=""
 var desk=Desk.new()
 func over():return state.get("dead",false) or int(state.get("win",-1))!=-1
 func own(u):return int(u[2])==int(session.seat)
 # Exact native main.gd screen/on_screen projection. Workday's displayed
 # band center in this test is the visible fixture's ground anchor.
 func screen(pt,h=0.):
  var d=pt-focus
  return size*.5+Vector2((d.x-d.y)*20,(d.x+d.y)*10-h*24.4949)*zoom
 func on_screen(p,pad):
  var v=screen(p)
  return v.x>=-pad and v.x<size.x+pad and v.y>=-pad and v.y<size.y+pad
 func band(u):return [screen(Vector2(u[3],u[4])),1.12*24.49*zoom]

var g=Game.new()
var fixture={}
var fails=0
func check(ok,why):
 if not ok:fails+=1;printerr("MAGIC VFX QA: "+why)
func _initialize():call_deferred("run")
func point(key)->Vector2:
 var p=fixture[key]
 return Vector2(float(p[0]),float(p[1]))
func event_row(key,p,r,t=100.,duration=44.):
 return {"kind":key,"x":p.x,"y":p.y,"radius":r,"t":t,"end":t+duration}
func expect_textures()->bool:return OS.get_environment("AON_VFX_EXPECT_TEXTURES")=="1" or FileAccess.file_exists("res://magic_vfx.gd")
func setup_game():
 g=Game.new()
 g.vis.mapn=int(fixture.n)
 g.vis.visibility=Image.create_empty(g.vis.mapn,g.vis.mapn,false,Image.FORMAT_L8)
 g.vis.visibility.fill(Color.WHITE)
func hero_at(p):
 g.units[1]=[1,"president",0,p.x,p.y,0,0,100,100,0]
 g.vis.objs[1]=true
func set_time(t:float):
 g.state.tick=int(floor(t))
 g.motion.cursor=t
 g.visual_clock=t/10.
func draw_case(kind,key,p,age,duration,radius=0.,low=false):
 g.hud.clear()
 g.focus=p
 g.vis.throttle=low
 g.state={"tick":100,"win":-1,"dead":false}
 set_time(100.+age)
 match kind:
  "invoker":
   g.state.invocationEvents=[event_row(key,p,radius,100.,duration)]
   Invoker.draw(g,false)
  "channel":
   var caster=p-Vector2(2.,0.)
   var row=[]
   row.resize(35)
   row[0]=2;row[1]="invoker";row[2]=0;row[3]=caster.x;row[4]=caster.y;row[7]=100;row[9]=0
   row[34]={"invocation":{"cast":{"kind":key,"x":p.x,"y":p.y,"start":100.,"end":100.+duration} if age<duration else null,"options":{key:{"radius":radius}}}}
   g.units[2]=row;g.vis.objs[2]=true
   g.state.invocationMarkers=[2]
   Invoker.draw(g,false)
  "power":
   g.state.powerbook={"event":{"key":key,"tick":100,"markers":[[p.x,p.y]]},"seat":0,"readOnly":false}
   Power.effect(g)
  "workday":
   hero_at(p)
   g.state.hero={"status":"field","focus":1,"workday":{"active":true,"remaining":200}}
   Workday.draw(g)
 return g.hud.rows
func capture(kind,key,title,p,duration,radius=0.):
 var frames=[]
 var max_draws=0
 var histogram={}
 # Native Invoker presentation clock is fractional; Powerbook uses the
 # actual integer snapshot tick. Sample both at 30fps, not an invented
 # animation tween or extended duration.
 for i in range(ceili(duration*FPS/TICKS)+1):
  var age=float(i)*TICKS/FPS
  var rows=draw_case(kind,key,p,age,duration,radius)
  max_draws=maxi(max_draws,g.hud.count)
  for name in g.hud.by_type:histogram[name]=int(histogram.get(name,0))+int(g.hud.by_type[name])
  frames.append({"ageTicks":age,"calls":rows})
  check(g.hud.offset==Vector2.ZERO and g.hud.angle==0. and g.hud.scale==Vector2.ONE,"draw transform leaked: "+key)
 var sample=frames[mini(frames.size()-1,9)]
 var repeated=draw_case(kind,key,p,float(sample.ageTicks),duration,radius)
 check(repeated==sample.calls,"same native clock/fixture generated different render: "+key)
 if expect_textures():check(int(histogram.get("texture",0))>0,"updated native visual emitted no source texture: "+key)
 if kind not in ["workday","channel"]:check(frames.back().calls.is_empty(),"expired effect still draws: "+key)
 check(max_draws>0 and max_draws<=MAX_DRAWS,"unbounded or absent effect: "+key)
 return {"kind":kind,"key":key,"name":title,"focus":[p.x,p.y],"durationTicks":duration,"radius":radius,"maxDraws":max_draws,"histogram":histogram,"frames":frames}
func privacy_checks():
 var p=point("land")
 g.focus=p
 g.state={"win":-1,"dead":false,"tick":106,"invocationEvents":[event_row("invokerHush",p,4.)]}
 g.motion.cursor=106.
 for mode in ["watch","online"]:
  g.hud.clear();g.watch.watching=mode=="watch";g.session.online=mode=="online"
  Invoker.draw(g,false);check(g.hud.count==0,"private Invoker rendered in "+mode)
 g.watch.watching=false;g.session.online=false
 g.state={"win":-1,"dead":false,"tick":106,"powerbook":{"readOnly":true,"seat":1,"event":{"key":"workshop","tick":100,"markers":[[p.x,p.y]]}}}
 g.watch.watching=true;g.hud.clear();Power.effect(g);check(g.hud.count==0,"wrong followed seat power rendered")
 g.state.powerbook.seat=0;g.hud.clear();Power.effect(g);check(g.hud.count>0,"matched read-only watched power disappeared")
 g.watch.cinematic=true;g.hud.clear();Power.effect(g);check(g.hud.count==0,"clean Watch power rendered")
 g.watch.watching=false;g.watch.cinematic=false
 hero_at(p)
 g.state={"win":-1,"dead":false,"tick":106,"hero":{"status":"field","focus":1,"workday":{"active":true,"remaining":20}}}
 g.hud.clear();g.vis.visibility.set_pixel(int(p.x),int(p.y),Color.BLACK);Workday.draw(g);check(g.hud.count==0,"hidden Workday rendered")
 g.vis.visibility.set_pixel(int(p.x),int(p.y),Color.WHITE)
 g.units[1][2]=1;g.hud.clear();Workday.draw(g);check(g.hud.count==0,"foreign Workday rendered")
 g.units[1][2]=0;g.state.hero.workday.remaining=0;g.hud.clear();Workday.draw(g);check(g.hud.count==0,"expired Workday rendered")
func oversized_input_checks():
 # The updated wrappers explicitly cap malformed/dense report lists.
 # This is a presentation-only input bound; no actual oversized game
 # command/event is simulated, and the frozen old renderer is unchanged.
 if not expect_textures():return
 var p=point("land")
 g.focus=p;g.vis.throttle=false
 g.state={"tick":106,"win":-1,"dead":false,"powerbook":{"seat":0,"readOnly":false,"event":{"key":"workshop","tick":100,"markers":[]}}}
 for i in 6:g.state.powerbook.event.markers.append([p.x,p.y])
 g.hud.clear();Power.effect(g);var six_markers=g.hud.count
 for i in 994:g.state.powerbook.event.markers.append([p.x,p.y])
 g.hud.clear();Power.effect(g);check(six_markers>0 and g.hud.count==six_markers,"oversized power markers exceeded native cap")
 g.state={"tick":106,"win":-1,"dead":false,"invocationEvents":[]}
 g.motion.cursor=106.
 for i in 6:g.state.invocationEvents.append(event_row("invokerHush",p,4.))
 g.hud.clear();Invoker.draw(g,false);var six_events=g.hud.count
 for i in 994:g.state.invocationEvents.append(event_row("invokerHush",p,4.))
 g.hud.clear();Invoker.draw(g,false);check(six_events>0 and g.hud.count==six_events and six_events<=MAX_DRAWS,"oversized invocation events exceeded native cap")
func benchmark(low:bool)->Dictionary:
 var p=point("land")
 g.focus=p;g.vis.throttle=low
 var markers=[]
 for i in 6:
  var a=TAU*float(i)/6.
  markers.append([p.x+cos(a)*2.,p.y+sin(a)*2.])
 # Actual legal report maxima: six workshop/renewal markers, up to two
 # recent invocation visuals from one invoker, one Workday. The 2,000
 # extra civilian rows test that these wrappers do not scan field units.
 g.units={}
 for i in 2000:g.units[i+2]=[i+2,"worker",0,p.x,p.y,0,0,100,100,0]
 hero_at(p)
 g.state={"win":-1,"dead":false,"hero":{"status":"field","focus":1,"workday":{"active":true,"remaining":180}},"powerbook":{"seat":0,"readOnly":false,"event":{"key":"workshop","tick":100,"markers":markers}},"invocationEvents":[event_row("invokerHush",p+Vector2(1.,-1.),4.,100.),event_row("invokerStone",p-Vector2(1.,-1.),4.,70.)]}
 var times=[]
 var draws=[]
 for i in 360:
  var age=float(i%36)/3.
  set_time(100.+age)
  g.hud.clear(false)
  var began=Time.get_ticks_usec()
  Power.effect(g);Invoker.draw(g,false);Workday.draw(g)
  times.append(Time.get_ticks_usec()-began);draws.append(g.hud.count)
 times.sort()
 var maximum=draws.max()
 check(maximum>0 and maximum<=MAX_DRAWS,"combined visual draw budget exceeded")
 return {"low":low,"frames":times.size(),"visibleFixtureRows":g.units.size(),"maxDrawCalls":maximum,"medianCpuMicros":times[times.size()/2],"p95CpuMicros":times[floori(times.size()*.95)],"scope":"native wrapper + recorder CPU only, not GPU or FPS"}
func run():
 var path=OS.get_environment("AON_VFX_FIXTURE_JSON")
 var output=OS.get_environment("AON_VFX_RECORDS_JSON")
 var terrain_path=OS.get_environment("AON_VFX_TERRAIN_PNG")
 if path.is_empty():
  # Native desktop gate runs after normal art import. Generate the exact
  # local terrain fixture in memory through the pinned ordinary Node
  # executable; no asset, replay, profile or scenario file is written.
  var node=OS.get_environment("AON_QA_NODE");if node.is_empty():node="node"
  var lines=[]
  var code=OS.execute(node,[ProjectSettings.globalize_path("res://tools/magic_vfx_terrain.mjs")],lines,true)
  if code!=0:printerr("Actual terrain source fixture failed: "+str(lines));quit(1);return
  fixture=JSON.parse_string("".join(lines))
 else:fixture=JSON.parse_string(FileAccess.get_file_as_string(path))
 if not fixture is Dictionary or fixture.get("format")!="aon-vfx-terrain-fixture":
  printerr("Invalid actual terrain fixture.");quit(1);return
 var bytes=Marshalls.base64_to_raw(fixture.terrain)
 var hash=HashingContext.new();hash.start(HashingContext.HASH_SHA256);hash.update(bytes)
 if hash.finish().hex_encode()!=fixture.terrainSha256 or bytes.size()!=int(fixture.n)*int(fixture.n):printerr("Terrain hash mismatch");quit(1);return
 if not terrain_path.is_empty():
  var terrain=Ground.preview(bytes,int(fixture.n),Ground.style({"map":int(fixture.map),"biome":fixture.biome}))
  check(terrain.save_png(terrain_path)==OK,"native actual terrain palette PNG failed")
 setup_game()
 var records=[]
 for spec in fixture.invoker:
  var p=point("water" if spec.water else "land")
  records.append(capture("invoker",spec.key,spec.name,p,float(spec.durationTicks),float(spec.radius)))
 for key in Power.EXPANDED_KEYS:
  records.append(capture("power",key,Power.NAMES[key],point("land"),24.))
 records.append(capture("workday","workday","Community Workday",point("land"),30.))
 var channel=capture("channel","invokerStone","Stonewake · confirmed concentration",point("land"),float(fixture.channelTicks),4.)
 channel.key="channelStone";records.append(channel)
 privacy_checks()
 oversized_input_checks()
 var full=benchmark(false)
 var low=benchmark(true)
 check(low.maxDrawCalls<=full.maxDrawCalls,"low-detail native draw budget higher than full")
 check(g.hud.invalid.is_empty(),"invalid native draw commands: "+str(g.hud.invalid))
 var data={"format":"aon-native-vfx-draw-records","version":1,"source":"Actual production renderer calls from confirmed-shaped owner fixtures; CPU reconstruction is not a gameplay screenshot","revision":OS.get_environment("AON_VFX_REVISION"),"terrainSha256":fixture.terrainSha256,"scenarioHash":fixture.scenarioHash,"viewport":[VIEW.x,VIEW.y],"zoom":ZOOM,"fps":FPS,"gameTicksPerSecond":TICKS,"effects":records,"textures":g.hud.textures,"performance":[full,low]}
 if not output.is_empty():
  var f=FileAccess.open(output,FileAccess.WRITE)
  if f:f.store_string(JSON.stringify(data));f.close()
  else:check(false,"record output unavailable")
 if not fails:print("Pass: exact native fantasy VFX wrappers, bounded draw counts, actual terrain hash, transforms, expiry and owner/Watch/visibility guards; ",full,"; ",low)
 quit(int(fails>0))
