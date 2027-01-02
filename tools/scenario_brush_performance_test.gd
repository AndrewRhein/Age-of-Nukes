extends SceneTree
# Actual local World-generated civilian template masks; native Canvas
# pointer handler/overhead and pending pixels, deterministic draft order and
# atomic undo/redo. No rendered mesh/GPU or FPS claim.
# CIVS=none node tools/scenario_brush_fixture.mjs /tmp/aon-brush.json
# AON_SCENARIO_BRUSH_FIXTURE=/tmp/aon-brush.json godot --headless --audio-driver Dummy --script tools/scenario_brush_performance_test.gd
# Optional AON_SCENARIO_BRUSH_BENCH=1 repeats all timing cases.
var benchmark=OS.get_environment("AON_SCENARIO_BRUSH_BENCH")=="1"
const Draft=preload("res://scenario_draft.gd")
const Canvas=preload("res://scenario_canvas.gd")
class BeforeDraft extends Draft:
 func stamp(p,brush,diameter=1,stock=1000,_previous=null):
  if not painting or not error.is_empty():return
  var radius=clampi(int(diameter)/2,0,5)
  for y in range(p.y-radius,p.y+radius+1):
   for x in range(p.x-radius,p.x+radius+1):
    var at=Vector2i(x,y)
    if not in_bounds(at):continue
    if not paint_allowed(at,brush):blocked_points[at]=true;continue
    if surface_brush(brush):
     var appearance=brush.trim_prefix("surface-")
     if brush=="erase-surface":
      if surfaces.has(at):mark_point(at);surfaces.erase(at)
     elif surfaces.get(at)!=appearance:mark_point(at);surfaces[at]=appearance
    elif brush=="erase" or str(brush).begins_with("erase-"):
     var layers=[terrain,resources,removals,sites,units,berths,surfaces]
     var which=["erase-terrain","erase-resource","erase-removal","erase-site","erase-unit","erase-berth","erase-surface"].find(brush)
     if which==3 and berths.has(at):blocked_points[at]=true;continue
     for i in layers.size():
      if (which<0 or i==which) and layers[i].has(at):mark_point(at);layers[i].erase(at)
    elif brush in TERRAIN:
     if terrain.get(at)==brush:continue
     if not terrain.has(at) and terrain.size()>=terrain_limit():error="Terrain edit limit: %d cells. Stroke canceled."%terrain_limit();return
     mark_point(at);terrain[at]=brush
    elif brush in (V2_RESOURCES if v2() else RESOURCES):
     var value=[brush,clampi(int(stock),1,20000)]
     if resources.get(at)==value:continue
     if not resources.has(at) and resources.size()>=MAX_RESOURCES:error="Resource limit: 2,048 additions. Stroke canceled.";return
     mark_point(at);resources[at]=value
    elif brush=="remove" and v2():
     if removals.has(at):continue
     if removals.size()>=MAX_REMOVALS:error="Generated-resource removal limit: 4,096. Stroke canceled.";return
     var index=int(removal_mask[at.x+at.y*n])-1
     if index<0 or index>=V2_RESOURCES.size():continue
     mark_point(at);removals[at]=V2_RESOURCES[index]
 func line(a,b,brush,diameter=1,stock=1000):
  var p=a
  var dx=absi(b.x-a.x);var dy=-absi(b.y-a.y)
  var sx=1 if a.x<b.x else -1;var sy=1 if a.y<b.y else -1
  var e=dx+dy
  while true:
   stamp(p,brush,diameter,stock)
   if p==b or not error.is_empty():break
   var f=2*e
   if f>=dy:e+=dy;p.x+=sx
   if f<=dx:e+=dx;p.y+=sy
class Editor:
 var model
 var g={"vis":null,"terrain_surface":"map"}
func setup(f,candidate):
 var m=Draft.new() if candidate else BeforeDraft.new()
 m.load_canonical(f.scenario,int(f.preview.n))
 m.set_masks(Marshalls.base64_to_raw(f.preview.editMask),Marshalls.base64_to_raw(f.preview.resourceMask),Marshalls.base64_to_raw(f.preview.removalMask))
 var e=Editor.new();e.model=m
 var c=Canvas.new(e);c.raw=Marshalls.base64_to_raw(f.preview.preview)
 c.accepted_surface=Marshalls.base64_to_raw(f.preview.get("surfaceMask",""))
 c.latest_world_packet=f.preview
 c.remember_world()
 c.dirty_overlay=true;c.update_overlay()
 return [m,c]
func state(m):
 return [m.terrain.keys(),m.terrain,m.surfaces.keys(),m.surfaces,m.resources.keys(),m.resources,m.removals.keys(),m.removals,m.sites.keys(),m.sites,m.units.keys(),m.units,m.berths.keys(),m.berths,m.stroke.keys(),m.stroke,m.dirty_points.keys(),m.dirty_points,m.blocked_points.keys(),m.blocked_points,m.error,m.painting,m.revision,m.past,m.future,m.config,m.n,m.edit_mask,m.resource_mask,m.removal_mask]
func exact(arms):
 if state(arms[0][0])!=state(arms[1][0]):printerr("draft mismatch");quit(1);return false
 if not arms[0][0].painting and JSON.stringify(arms[0][0].serialized())!=JSON.stringify(arms[1][0].serialized()):printerr("serialized document mismatch");quit(1);return false
 if arms[0][1].overlay_image.get_data()!=arms[1][1].overlay_image.get_data() or arms[0][1].pending_image.get_data()!=arms[1][1].pending_image.get_data():printerr("image mismatch");quit(1);return false
 return true
func pct(v):
 v.sort()
 return [v[v.size()/2],v[ceili(v.size()*.95)-1],v.reduce(func(a,b):return a+b,0)]
func _initialize():call_deferred("run")
func direct_benchmark(f):
 for label in ["small2","colossal7"]:
  for test_case in [["land",11,"long"],["water",7,"long"],["surface-snow",11,"long"],["land",11,"short"],["land",3,"short"],["land",1,"short"],["food",11,"long"],["remove",11,"long"],["erase",11,"long"]] if benchmark else [["land",11,"long"],["land",11,"short"],["land",3,"short"],["land",1,"short"]]:
   if label=="small2" and test_case[0]=="surface-snow":continue
   var times=[[],[]];var total=[[],[]];var edits=0
   for r in (4 if benchmark else 2):
    var arms=[setup(f[label],false),setup(f[label],true)]
    var n=arms[0][0].n;var brush=test_case[0];var width=test_case[1]
    var points=[]
    if test_case[2]=="long":
     points=[Vector2i(0,0),Vector2i(n-1,n-1),Vector2i(n-1,0),Vector2i(0,n-1),Vector2i(0,0),Vector2i(n/2,n/2),Vector2i(n/2,n/2)]
    else:
     for i in 30:points.append(Vector2i(n/3+i*3,n/3+roundi(sin(i*.4)*7.)))
    # Prepaint a few strokes before erasing.
    if brush=="erase":
     for a in arms:
      a[0].begin_stroke();a[0].line(Vector2i(0,0),Vector2i(n-1,n-1),"land",11);a[0].finish_stroke();a[1].dirty_overlay=true;a[1].update_overlay()
    for a in arms:a[0].begin_stroke()
    for i in range(1,points.size()):
     for k in ([0,1] if (i+r)%2==0 else [1,0]):
      var m=arms[k][0];var c=arms[k][1]
      var t=Time.get_ticks_usec()
      m.line(points[i-1],points[i],brush,width)
      var direct=Time.get_ticks_usec()-t
      c.dirty_overlay=true;c.update_overlay()
      if r>0:times[k].append(direct);total[k].append(Time.get_ticks_usec()-t)
     if not exact(arms):return false
    for a in arms:a[0].finish_stroke();a[1].dirty_overlay=true;a[1].update_overlay()
    if not exact(arms):return false
    edits+=arms[0][0].terrain.size()+arms[0][0].surfaces.size()+arms[0][0].resources.size()+arms[0][0].removals.size()
    for a in arms:a[0].undo();a[1].dirty_overlay=true;a[1].update_overlay()
    if not exact(arms):return false
    for a in arms:a[0].redo();a[1].dirty_overlay=true;a[1].update_overlay()
    if not exact(arms):return false
    for a in arms:a[1].free()
   print(JSON.stringify({"map":label,"case":test_case,"edits":edits,"direct_old":pct(times[0]),"direct_candidate":pct(times[1]),"workflow_old":pct(total[0]),"workflow_candidate":pct(total[1])}))
 return true

class PointerEditor extends Editor:
 var trigger_panel=null
 var brush="land"
 var brush_size=11
 var stock=1000
 var fill_mode=false
 var events=[]
 func model_preview_open():return false
 func region_can_pick():return false
 func can_shape():return false
 func can_click_map():return false
 func can_paint():return true
 func active_brush():return brush
 func stroke_started():events.append("start")
 func stroke_complete(changed):events.append(["finish",changed])
 func cursor_feedback(p):events.append(p)
func pointer_setup(f,candidate,brush,width):
 var m=Draft.new() if candidate else BeforeDraft.new()
 m.load_canonical(f.scenario,int(f.preview.n))
 m.set_masks(Marshalls.base64_to_raw(f.preview.editMask),Marshalls.base64_to_raw(f.preview.resourceMask),Marshalls.base64_to_raw(f.preview.removalMask))
 var e=PointerEditor.new();e.model=m;e.brush=brush;e.brush_size=width
 var c=Canvas.new(e);c.size=Vector2(900,800);c.raw=Marshalls.base64_to_raw(f.preview.preview)
 c.accepted_surface=Marshalls.base64_to_raw(f.preview.get("surfaceMask",""));c.latest_world_packet=f.preview
 root.add_child(c)
 c.remember_world();c.dirty_overlay=true;c.update_overlay()
 return [m,c]
func event(c,tile,type):
 var pt=c.point_at(tile)
 if type=="move":
  var e=InputEventMouseMotion.new();e.position=pt;e.global_position=pt;e.button_mask=MOUSE_BUTTON_MASK_LEFT
  c._gui_input(e)
 else:
  var e=InputEventMouseButton.new();e.position=pt;e.global_position=pt;e.pressed=type=="press";e.button_index=MOUSE_BUTTON_LEFT
  c._gui_input(e)
func native_pointer(f):
 for width in [11,7,3,1]:
  var times=[[],[]];var release=[[],[]]
  for r in (4 if benchmark else 2):
   var arms=[pointer_setup(f,false,"surface-snow",width),pointer_setup(f,true,"surface-snow",width)]
   var points=[]
   for i in (100 if benchmark else 40):points.append(Vector2i(80+i*2,190+roundi(12.*sin(i*.17))))
   for a in arms:event(a[1],points[0],"press")
   for i in range(1,points.size()):
    for k in ([0,1] if (i+r)%2==0 else [1,0]):
     var t=Time.get_ticks_usec()
     event(arms[k][1],points[i],"move")
     if r>0:times[k].append(Time.get_ticks_usec()-t)
    if not exact(arms):return false
   for k in [0,1]:
    var t=Time.get_ticks_usec();event(arms[k][1],points[-1],"release")
    if r>0:release[k].append(Time.get_ticks_usec()-t)
   if not exact(arms):return false
   if arms[0][1].editor.events!=arms[1][1].editor.events:printerr("pointer callback mismatch");quit(1);return false
   for a in arms:a[0].undo();a[1].dirty_overlay=true;a[1].update_overlay()
   if not exact(arms):return false
   for a in arms:a[0].redo();a[1].dirty_overlay=true;a[1].update_overlay()
   if not exact(arms):return false
   for a in arms:a[1].free()
  print(JSON.stringify({"native_pointer_width":width,"events":times[0].size(),"before":pct(times[0]),"after":pct(times[1]),"release_before":pct(release[0]),"release_after":pct(release[1])}))
 return true

func make_model(v):
 var models=[BeforeDraft.new(),Draft.new()]
 for m in models:
  m.load_canonical(Draft.blank(v),448)
  var mask=PackedByteArray();mask.resize(m.n*m.n);mask.fill(1)
  m.set_masks(mask,mask,mask)
 return models
func model_equal(ms,why):
 if state(ms[0])!=state(ms[1]) or JSON.stringify(ms[0].serialized())!=JSON.stringify(ms[1].serialized()):
  printerr("Mismatch "+why);quit(1);return false
 return true
func cap(kind,version,amount,brush,error_text):
 var ms=make_model(version)
 for m in ms:
  for i in amount:
   var p=Vector2i(i%448,i/448)
   if kind=="terrain":m.terrain[p]="land"
   elif kind=="resources":m.resources[p]=["food",1000]
   else:m.removals[p]="food"
  m.begin_stroke();m.line(Vector2i(230,300),Vector2i(250,300),brush,11)
 if not model_equal(ms,kind+" staged abort"):return false
 if not (error_text in ms[0].error) or ms[0].stroke.size()<=121:
  printerr("Cap witness failed ",kind,ms[0].error," stroke ",ms[0].stroke.size());quit(1);return false
 for m in ms:
  if m.finish_stroke():printerr("Over-limit stroke committed ",kind);quit(1);return false
 if not model_equal(ms,kind+" rolled back"):return false
 if ms[0].get(kind).size()!=amount or not ms[0].past.is_empty() or ms[0].painting:
  printerr("Cap rollback wrong "+kind);quit(1);return false
 print("PASS exact exposed-overlap cap and rollback ",kind," ",amount)
 return true
func run_cap(layer,version,brush,diagnostic):
 var ms=make_model(version)
 var amount=Draft.MAX_RUNS-4
 for m in ms:
  for i in amount:m.get(layer)[Vector2i((i%224)*2,i/224)]="land" if layer=="terrain" else "snow"
  m.begin_stroke();m.line(Vector2i(230,300),Vector2i(250,300),brush,11)
 if not model_equal(ms,layer+" staged run limit"):return false
 if not ms[0].error.is_empty():printerr("Unexpected early run-limit failure");quit(1);return false
 for m in ms:
  if m.finish_stroke() or diagnostic not in m.error:printerr("Expected run-limit rejection ",layer,m.error);quit(1);return false
 if not model_equal(ms,layer+" run limit rollback"):return false
 if ms[0].get(layer).size()!=amount or not ms[0].past.is_empty():printerr("Run limit did not roll back");quit(1);return false
 print("PASS exact ",layer," run-count rollback")
 return true
func byte_cap():
 var source=make_model(7)[0]
 for i in 16000:source.terrain[Vector2i((i%224)*2,i/224)]="land"
 # Find a syntactically valid near-limit raster by counting actual bytes, not
 # guessed JSON sizes or inflated/invalid metadata. Both run counts stay below cap.
 var lo=0;var hi=Draft.MAX_RUNS-100
 while lo<hi:
  var mid=(lo+hi+1)/2
  source.surfaces.clear()
  for i in mid:source.surfaces[Vector2i((i%224)*2,100+i/224)]="dead_grass"
  if JSON.stringify(source.serialized()).to_utf8_buffer().size()<=Draft.MAX_BYTES-64:lo=mid
  else:hi=mid-1
 source.surfaces.clear()
 for i in lo:source.surfaces[Vector2i((i%224)*2,100+i/224)]="dead_grass"
 var bytes=JSON.stringify(source.serialized()).to_utf8_buffer().size()
 if bytes>Draft.MAX_BYTES-64 or bytes<Draft.MAX_BYTES-256:printerr("Near-byte-limit fixture unavailable ",bytes);quit(1);return false
 var ms=make_model(7)
 for m in ms:
  m.terrain=source.terrain.duplicate();m.surfaces=source.surfaces.duplicate()
  m.begin_stroke();m.line(Vector2i(350,350),Vector2i(350,410),"surface-dead_grass",11)
 if not model_equal(ms,"staged byte cap"):return false
 for m in ms:
  if m.finish_stroke() or "Scenario file limit" not in m.error:printerr("Expected byte-limit rejection ",m.error);quit(1);return false
 if not model_equal(ms,"byte cap rollback"):return false
 if ms[0].surfaces.size()!=lo or not ms[0].past.is_empty():printerr("Byte cap did not roll back");quit(1);return false
 print("PASS exact 512 KiB document limit rollback; initial bytes ",bytes)
 return true
func controls():
 if not cap("terrain",1,Draft.MAX_CELLS-126,"water","Terrain edit limit"):return false
 if not cap("resources",7,Draft.MAX_RESOURCES-126,"food","Resource limit"):return false
 if not cap("removals",7,Draft.MAX_REMOVALS-126,"remove","removal limit"):return false
 if not run_cap("terrain",1,"water","Terrain run limit"):return false
 if not run_cap("surfaces",7,"surface-snow","Surface run limit"):return false
 if not byte_cap():return false
 for brush in ["erase","erase-terrain","erase-resource","erase-removal","erase-site","erase-unit","erase-berth","erase-surface","surface-grass","surface-desert","land","food","remove"]:
  var ms=make_model(7)
  for m in ms:
   for i in 10:
    var p=Vector2i(20+i,20+i)
    m.terrain[p]="land";m.surfaces[p]="snow"
    if i%3==0:m.sites[p]=[0,"home",0];m.berths[p]=[[0,"local fixture"]]
    elif i%3==1:m.units[p]=[0,"worker",null,0]
    else:m.resources[p]=["food",500];m.removals[p]="steel"
   m.edit_mask[24+24*m.n]=0;m.resource_mask[26+26*m.n]=0
   m.begin_stroke();m.line(Vector2i(13,13),Vector2i(35,35),brush,11)
   m.line(Vector2i(35,35),Vector2i(27,19),brush,11)
   m.line(Vector2i(27,19),Vector2i(27,19),brush,11)
  if not model_equal(ms,brush+" before finish"):return false
  for m in ms:m.finish_stroke()
  if not model_equal(ms,brush+" committed"):return false
  for m in ms:m.undo()
  if not model_equal(ms,brush+" undo"):return false
  for m in ms:m.redo()
  if not model_equal(ms,brush+" redo"):return false
 print("PASS exact mixed ordinary authored layers and reverse/midpoint/stationary strokes")
 return true

func run():
 var path=OS.get_environment("AON_SCENARIO_BRUSH_FIXTURE")
 if path.is_empty() or not FileAccess.file_exists(path):printerr("Actual scenario brush fixture missing");quit(1);return
 var f=JSON.parse_string(FileAccess.get_file_as_string(path))
 if not f or int(f.colossal7.preview.n)!=448:printerr("Actual 448 scenario mask missing");quit(1);return
 if not controls():return
 if not native_pointer(f.colossal7):return
 if not direct_benchmark(f):return
 print("Pass: exact native brush pointer canvas, ordered edit layers, masks, caps and undo/redo")
 quit(0)
