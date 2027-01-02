extends SceneTree
# Actual validated civilian World masks and independently preserved prior
# Canvas path. Exact pending/overhead bytes; native input handler CPU only.
# CIVS=none node tools/scenario_overlay_fixture.mjs /tmp/aon-overlay.json
# AON_SCENARIO_OVERLAY_FIXTURE=/tmp/aon-overlay.json godot --headless --audio-driver Dummy --script tools/scenario_pending_overlay_test.gd
# Optional AON_SCENARIO_OVERLAY_BENCH=1 repeats large batch/interactive timings.
var bench=OS.get_environment("AON_SCENARIO_OVERLAY_BENCH")=="1"
const Draft=preload("res://scenario_draft.gd")
const Canvas=preload("res://scenario_canvas.gd")
class BeforeCanvas extends Canvas:
 func update_world_pending(p,_previous=null,_current_layers=null,_style_cache=null):
  if not pending_image or pending_image.get_width()!=model.n:return
  var c=Color.TRANSPARENT
  for key in ["terrain","surfaces","resources","removals","sites","units"]:
   var old=world_values.get(key,{}).get(p);var current=model.get(key).get(p)
   if current==old:continue
   if key=="terrain" and current!=null:c=Color(color_for(current),.65)
   elif key=="surfaces":
    if model.effective(p,raw)=="land":c=Color(SurfaceTerrain.appearance_color(model.SURFACES.find(current)+1),.65) if current!=null else Color(SurfaceTerrain.style(latest_world_packet,editor.g.terrain_surface)[1],.65)
   elif key=="resources" and current!=null:c=Color(RESOURCE_COLORS.get(current[0],GOLD),.7)
   elif key in ["sites","units"] and current!=null:c=Color(GOLD,.45)
   else:c=Color("ed746e99")
  pending_image.set_pixelv(p,c)

 func update_overlay():
  if model.n<=0:return
  if is_instance_valid(world_view):refresh_markers()
  if not dirty_overlay and tex_revision==model.revision:return
  var reset=not overlay_image or overlay_image.get_width()!=model.n
  if reset:
   overlay_image=Image.create_empty(model.n,model.n,false,Image.FORMAT_RGBA8)
   overlay_image.fill(Color.TRANSPARENT)
   for p in model.terrain:model.dirty_points[p]=true
   for p in model.surfaces:model.dirty_points[p]=true
   for p in model.resources:model.dirty_points[p]=true
   for p in model.removals:model.dirty_points[p]=true
  for p in model.dirty_points:
   if not model.in_bounds(p):continue
   var c=Color.TRANSPARENT
   if model.terrain.has(p):c=Color(color_for(model.terrain[p]),.8)
   var index=p.x+p.y*model.n
   var current=model.SURFACES.find(model.surfaces.get(p))+1
   var before=int(accepted_surface[index]) if accepted_surface.size()==model.n*model.n else 0
   if model.v6() and model.effective(p,raw)=="land" and (current>0 or before>0):
    c=Color(SurfaceTerrain.appearance_color(current),.85) if current>0 else Color(LAND,.85)
   if model.removals.has(p):c=Color("ed746e")
   if model.resources.has(p):c=RESOURCE_COLORS.get(model.resources[p][0],GOLD)
   overlay_image.set_pixelv(p,c)
   update_world_pending(p)
  if pending_texture and pending_image:pending_texture.update(pending_image)
  model.dirty_points.clear()
  if reset or not edit_texture:edit_texture=ImageTexture.create_from_image(overlay_image)
  else:edit_texture.update(overlay_image)
  tex_revision=model.revision;dirty_overlay=false
class Editor:
 var model
 var g={"vis":null,"terrain_surface":"map"}
func model_for(f):
 var m=Draft.new()
 m.load_canonical(f.scenario,int(f.preview.n))
 m.set_masks(Marshalls.base64_to_raw(f.preview.editMask),Marshalls.base64_to_raw(f.preview.resourceMask),Marshalls.base64_to_raw(f.preview.removalMask))
 return m
func setup(f,variant,old,new,dirty):
 var m=model_for(f)
 for k in old:m.set(k,old[k].duplicate(true))
 var e=Editor.new();e.model=m
 var c=Canvas.new(e) if variant else BeforeCanvas.new(e)
 c.raw=Marshalls.base64_to_raw(f.preview.preview)
 c.accepted_surface=Marshalls.base64_to_raw(f.preview.get("surfaceMask",""));c.latest_world_packet=f.preview
 c.remember_world()
 for k in new:m.set(k,new[k].duplicate(true))
 c.dirty_overlay=true;c.update_overlay()
 # Seed actual pending and overhead images from prior exact accepted state,
 # then replay the same ordered dirty-cell batch.
 for k in old:m.set(k,old[k].duplicate(true))
 c.dirty_overlay=true
 for p in dirty:m.dirty_points[p]=true
 c.update_overlay()
 for k in new:m.set(k,new[k].duplicate(true))
 for p in dirty:m.dirty_points[p]=true
 c.dirty_overlay=true
 return [m,c]
func layers(m):
 var out={}
 for k in ["terrain","surfaces","resources","removals","sites","units"]:out[k]=m.get(k).duplicate(true)
 return out
func pct(v):
 v.sort()
 return [v[v.size()/2],v[ceili(v.size()*.95)-1],v.reduce(func(a,b):return a+b,0)]
func _initialize():call_deferred("run")
func overlay_batches(f):
 for label in ["small7","colossal7"]:
  var source=model_for(f[label]);var raw=Marshalls.base64_to_raw(f[label].preview.preview)
  var old=layers(source)
  if not source.fill(Vector2i(1,1),"surface-snow",raw):printerr("Actual fill failed");quit(1);return false
  var full=layers(source);var dirty=source.dirty_points.keys()
  for mode in ["paint","erase","brush"]:
   var before=old if mode!="erase" else full
   var after=full if mode!="erase" else old
   var points=dirty
   if mode=="brush":
    var m=model_for(f[label]);m.begin_stroke();m.line(Vector2i(20,20),Vector2i(38,32),"land",7);m.finish_stroke()
    after=layers(m);points=m.dirty_points.keys()
   var base=f[label+"painted"] if mode=="erase" else f[label]
   var arms=[setup(base,false,before,after,points),setup(base,true,before,after,points)]
   var times=[[],[]]
   for r in (5 if bench else 2):
    for k in ([0,1] if r%2==0 else [1,0]):
     var m=arms[k][0];var c=arms[k][1]
     for p in points:m.dirty_points[p]=true
     c.dirty_overlay=true
     var t=Time.get_ticks_usec();c.update_overlay();var dt=Time.get_ticks_usec()-t
     if r>0:times[k].append(dt)
    if arms[0][1].overlay_image.get_data()!=arms[1][1].overlay_image.get_data() or arms[0][1].pending_image.get_data()!=arms[1][1].pending_image.get_data():
     printerr("pixel mismatch ",label,mode);quit(1);return false
   print(JSON.stringify({"map":label,"mode":mode,"dirty":points.size(),"prior":pct(times[0]),"candidate":pct(times[1]),"sorted_samples":times}))
   for a in arms:a[1].free()
 return true

class PointerEditor extends Editor:
 var trigger_panel=null
 var brush="surface-snow"
 var brush_size=7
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
func pointer_setup(f,variant,brush,fill_mode,pending):
 var m=model_for(f)
 var e=PointerEditor.new();e.model=m;e.brush=brush;e.fill_mode=fill_mode
 var c=Canvas.new(e) if variant else BeforeCanvas.new(e)
 c.size=Vector2(900,800);c.raw=Marshalls.base64_to_raw(f.preview.preview)
 c.accepted_surface=Marshalls.base64_to_raw(f.preview.get("surfaceMask",""));c.latest_world_packet=f.preview
 root.add_child(c)
 if pending:c.remember_world()
 c.dirty_overlay=true;c.update_overlay()
 return [m,c]
func event(c,tile,type):
 var pt=c.point_at(tile)
 if type=="move":
  var e=InputEventMouseMotion.new();e.position=pt;e.global_position=pt;e.button_mask=MOUSE_BUTTON_MASK_LEFT;c._gui_input(e)
 else:
  var e=InputEventMouseButton.new();e.position=pt;e.global_position=pt;e.pressed=type=="press";e.button_index=MOUSE_BUTTON_LEFT;c._gui_input(e)
func exact(arms):
 var a=arms[0];var b=arms[1]
 if a[0].surfaces.keys()!=b[0].surfaces.keys() or a[0].terrain.keys()!=b[0].terrain.keys() or a[0].surfaces!=b[0].surfaces or a[0].terrain!=b[0].terrain or a[0].revision!=b[0].revision or a[0].past!=b[0].past or a[0].future!=b[0].future or a[0].error!=b[0].error or a[0].blocked_points!=b[0].blocked_points or a[1].editor.events!=b[1].editor.events:
  printerr("workflow state/callback mismatch");quit(1);return false
 if a[0].dirty_points!=b[0].dirty_points or a[1].tex_revision!=b[1].tex_revision or a[1].dirty_overlay!=b[1].dirty_overlay:
  printerr("workflow dirty/revision mismatch");quit(1);return false
 if not a[0].painting and JSON.stringify(a[0].serialized())!=JSON.stringify(b[0].serialized()):
  printerr("workflow serialized document mismatch");quit(1);return false
 if a[1].overlay_image.get_data()!=b[1].overlay_image.get_data() or ((a[1].pending_image!=null) != (b[1].pending_image!=null)):
  printerr("workflow overhead mismatch");quit(1);return false
 if a[1].pending_image and a[1].pending_image.get_data()!=b[1].pending_image.get_data():
  printerr("workflow pending mismatch");quit(1);return false
 return true
func native_workflow(f,modes=["fill","erase","brush","one"]):
 for label in ["small7","colossal7"]:
  for pending in [true,false]:
   for mode in modes:
    if not pending and mode in ["fill","erase"]:continue
    var times=[[],[]];var counts=0
    for r in ((3 if mode in ["fill","erase"] else 4) if bench else (1 if label=="colossal7" and mode in ["fill","erase"] else 2)):
     var base=f[label+"painted"] if mode=="erase" else f[label]
     var brush="erase-surface" if mode=="erase" else "surface-snow" if mode in ["fill","brush"] else "land"
     var arms=[pointer_setup(base,false,brush,mode in ["fill","erase"],pending),pointer_setup(base,true,brush,mode in ["fill","erase"],pending)]
     if mode in ["fill","erase"]:
      for k in ([0,1] if r%2==0 else [1,0]):
       var t=Time.get_ticks_usec();event(arms[k][1],Vector2i(1,1),"press");times[k].append(Time.get_ticks_usec()-t)
      if not exact(arms):return false
     else:
      if mode=="one":
       for a in arms:a[1].editor.brush_size=1
      var p=Vector2i(35,35)
      for a in arms:event(a[1],p,"press")
      for i in range(1,70 if bench else 25):
       p=Vector2i(35+i,35+roundi(6.*sin(i*.2))) if mode=="brush" else Vector2i(35+i,35)
       for k in ([0,1] if (i+r)%2==0 else [1,0]):
        var t=Time.get_ticks_usec();event(arms[k][1],p,"move")
        if r>0:times[k].append(Time.get_ticks_usec()-t)
       if not exact(arms):return false
      for a in arms:event(a[1],p,"release")
      if not exact(arms):return false
     if r==0 and label=="small7" and pending and mode in ["fill","erase","brush"]:
      for a in arms:
       if not a[0].undo():printerr("Expected actual edit for undo");quit(1);return false
       a[1].dirty_overlay=true;a[1].update_overlay()
      if not exact(arms):return false
      for a in arms:
       if not a[0].redo():printerr("Expected actual edit for redo");quit(1);return false
       a[1].dirty_overlay=true;a[1].update_overlay()
      if not exact(arms):return false
     for a in arms:a[1].free()
    print(JSON.stringify({"map":label,"mode":mode,"pending":pending,"events":times[0].size(),"before":pct(times[0]),"candidate":pct(times[1]),"sorted_samples":times if mode in ["fill","erase"] else []}))
 return true

func compare(arms,label):
 var a=arms[0][1];var b=arms[1][1]
 if a.overlay_image.get_data()!=b.overlay_image.get_data():
  printerr("overhead mismatch "+label);quit(1);return false
 if (a.pending_image!=null)!=(b.pending_image!=null) or (a.pending_image!=null and a.pending_image.get_data()!=b.pending_image.get_data()):
  printerr("pending mismatch "+label);quit(1);return false
 return true
func controls(f):
 var old={"terrain":{},"surfaces":{},"resources":{},"removals":{},"sites":{},"units":{}}
 var pts=[]
 for i in 9:pts.append(Vector2i(10+i,10))
 old.terrain[pts[0]]="land";old.terrain[pts[1]]="land";old.terrain[pts[4]]="land";old.terrain[pts[8]]="land"
 old.surfaces[pts[0]]="snow";old.surfaces[pts[1]]="snow";old.surfaces[pts[4]]="snow";old.surfaces[pts[8]]="snow"
 old.resources[pts[2]]=["timber",25];old.removals[pts[3]]="timber"
 old.sites[pts[5]]=[0,"home",0];old.units[pts[5]]=[0,"worker",null,0]
 var changed=old.duplicate(true)
 changed.terrain[pts[0]]="water";changed.surfaces[pts[0]]="grass";changed.surfaces.erase(pts[1])
 changed.resources[pts[2]]=["food",55];changed.removals[pts[2]]="timber";changed.sites[pts[2]]=[0,"home",0];changed.units[pts[2]]=[0,"worker",null,0]
 changed.removals.erase(pts[3]);changed.surfaces[pts[4]]="unexpected-local-appearance"
 changed.sites.erase(pts[5]);changed.units.erase(pts[5]);changed.resources[pts[6]]=["food",7]
 changed.terrain[pts[7]]="unexpected-local-terrain";changed.surfaces.erase(pts[8])
 var arms=[setup(f,false,old,changed,pts),setup(f,true,old,changed,pts)]
 for a in arms:
  a[1].world_values.erase("resources");a[1].world_values.erase("removals");a[1].world_values.erase("sites")
 var palette=[]
 for style in ["snow","desert","grass","dead_grass","auto"]:
  for a in arms:
   a[1].editor.g.terrain_surface=style
   for p in pts:a[0].dirty_points[p]=true
   a[1].dirty_overlay=true;a[1].update_overlay()
  if not compare(arms,"missing layers and style "+style):return false
  palette.append(arms[1][1].pending_image.get_pixelv(pts[1]))
 var distinct={}
 for c in palette:distinct[c]=true
 if distinct.size()<4:printerr("lazy palette did not genuinely vary");quit(1);return false
 # Empty/invalid raw raster does not erase pending terrain/other-layer
 # colors; hidden surface changes remain invisible, previous priority retained.
 for a in arms:
  a[0].terrain.erase(pts[8]);a[1].raw=PackedByteArray()
  for p in pts:a[0].dirty_points[p]=true
  a[1].dirty_overlay=true;a[1].update_overlay()
 if not compare(arms,"empty raw"):return false
 # No pending image, then wrong width (no texture upload): unchanged exact overhead.
 for a in arms:
  a[1].pending_image=null;a[1].pending_texture=null
  for p in pts:a[0].dirty_points[p]=true
  a[1].dirty_overlay=true;a[1].update_overlay()
 if not compare(arms,"no pending image"):return false
 for a in arms:
  a[1].pending_image=Image.create_empty(8,8,false,Image.FORMAT_RGBA8);a[1].pending_image.fill(Color.GREEN)
  for p in pts:a[0].dirty_points[p]=true
  a[1].dirty_overlay=true;a[1].update_overlay()
 if not compare(arms,"wrong pending dimensions"):return false
 for a in arms:a[1].free()
 print("PASS exact mixed precedence, missing layer defaults, unusual local surface/terrain, 4 lazy palette choices, mismatched raw and absent/wrong-size pending image")
 return true

func run():
 var path=OS.get_environment("AON_SCENARIO_OVERLAY_FIXTURE")
 if path.is_empty() or not FileAccess.file_exists(path):printerr("Actual scenario overlay fixture missing");quit(1);return
 var f=JSON.parse_string(FileAccess.get_file_as_string(path))
 if not f or int(f.colossal7.preview.n)!=448:printerr("Current 448 World raster missing");quit(1);return
 if not controls(f.small7):return
 if not native_workflow(f):return
 if bench and not overlay_batches(f):return
 print("Pass: native pending overlay call-local layers, exact pixels, paint/erase/undo and lazy preference parity")
 quit(0)
