extends SceneTree
const Draft=preload("res://scenario_draft.gd")
class NewCanvas extends "res://scenario_canvas.gd":
 var micros=0
 var rendered_count=0
 func _draw():
  var start=Time.get_ticks_usec()
  super._draw()
  micros=Time.get_ticks_usec()-start
  rendered_count+=1
class View extends RefCounted:
 var edge=448
 var valid=true
 var scale=.3
 var clipped_detail=false
 var tex:ImageTexture
 var calls=[]
 var projected=[]
 var hide_every=0
 func texture():return tex
 func visible_bounds():return Rect2(0,0,edge,edge)
 func has_object(kind,seat,point):
  calls.append([kind,seat,point])
  return hide_every==0 or int(point.x/4.)%hide_every!=0
 func project(point):
  projected.append(point)
  return Vector2(point)*3.
class Editor extends RefCounted:
 var model=Draft.new()
 var g={"vis":null,"db":{"types":{"worker":{"size":1},"home":{"size":2}}}}
 var brush="erase"
 var tab=0
 var paint_mode=0
 var preview_geometry=[]
 var calls=0
 func geometry():
  calls+=1
  var t=model.config.template.duplicate(true);t.erase("fairStarts")
  return [t,model.config.seats.map(func(s):return [int(s.team),s.get("start")])]
 func is_valid():return true
 func region_active():return false
 func seat_color(_i):return Color.WHITE
 func can_click_map():return false
 func can_paint():return false
 func relocation_active():return false
 func _init():
  var d=Draft.blank(7)
  for i in range(2,12):d.seats.append(Draft.default_seat(i,7))
  for i in range(1024):
   var x=2+(i%32)*4
   var y=2+(i/32)*4
   d.sites.append([i%12,"home",x,y,0])
  for i in range(3072):
   var x=135+(i%64)*4
   var y=8+(i/64)*4
   d.units.append([i%12,"worker",x,y,null,0])
  model.load_canonical(d,448)
  preview_geometry=geometry()
func _initialize():call_deferred("run")
func create(impl):
 var ed=Editor.new()
 var c=impl.new(ed)
 c.size=Vector2(1350,1350)
 var img=Image.create_empty(2,2,false,Image.FORMAT_RGBA8);img.fill(Color.WHITE)
 var tex=ImageTexture.create_from_image(img)
 c.base_texture=tex
 var v=View.new();v.tex=tex
 c.world_view=v
 c.world_values={"sites":ed.model.sites.duplicate(true),"units":ed.model.units.duplicate(true)}
 for tile in ed.model.sites:
  var row=ed.model.sites[tile]
  c.actual_sites[tile]=[row[0],row[1],tile.x,tile.y,tile.x+.25,tile.y+.75,0]
 for tile in ed.model.units:
  var row=ed.model.units[tile]
  c.actual_units[tile]=[row[0],row[1],tile.x,tile.y,tile.x+.25,tile.y+.75]
 root.add_child(c)
 c.refresh_markers()
 return c
func frame(c):
 c.editor.calls=0;c.world_view.calls.clear();c.world_view.projected.clear()
 c.queue_redraw()
 await process_frame
 await process_frame
func expected(c,geometry_current):
 var result=[]
 var markers=0
 var v=c.world_view
 for row in c.visible_markers(v.visible_bounds()):
  if markers>=600:break
  var layer=row[0];var key=row[1]
  var authored=c.model.sites if layer=="site" else c.model.units
  if not authored.has(key):continue
  var value=authored[key]
  # Synthetic validated centers deliberately differ from the draft anchor.
  var center=Vector2(key)+(Vector2(.25,.75) if geometry_current else Vector2.ONE*.5)
  result.append([value[1],value[0],center])
  if v.hide_every!=0 and int(center.x/4.)%v.hide_every==0:
   if Rect2(Vector2.ZERO,c.size).grow(12).has_point(center*3.):markers+=1
 return result
func run():
 root.size=Vector2i(1350,1350)
 var c=create(NewCanvas)
 await process_frame
 for mode in [0,4]:
  c.world_view.hide_every=mode
  for stale in [false,true,false]:
   c.editor.preview_geometry=c.editor.geometry()
   if stale:c.editor.model.config.seats[0].team=int(c.editor.model.config.seats[0].team)+1
   var trace=expected(c,not stale)
   var before=c.rendered_count
   await frame(c)
   if c.world_view.calls!=trace or trace.is_empty() or c.editor.calls!=1 or c.rendered_count<=before:
    printerr("Native marker draw mismatch mode=",mode," stale=",stale," geometry calls=",c.editor.calls," trace ",c.world_view.calls.size(),"/",trace.size())
    quit(1);return
   print("Marker redraw mode=",mode," stale=",stale," markers=",trace.size()," geometry calls=",c.editor.calls," us=",c.micros)
 # Overview intentionally hides all detailed marker rows and should not
 # resolve geometry just to discover that no marker will be drawn.
 c.world_view.scale=.15
 await frame(c)
 if not c.world_view.calls.is_empty() or c.editor.calls!=0:
  printerr("Overview unexpectedly resolved marker geometry");quit(1);return
 print("Pass: actual native marker redraw resolves geometry once, exact validated and stale centers, restored geometry, partial marker cap and cheap overview")
 c.queue_free()
 await process_frame
 quit()

