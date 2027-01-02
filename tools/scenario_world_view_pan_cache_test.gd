extends SceneTree
# Frozen PC279 cull/sort implementation, using the same real native view
# constructor, camera projection and accepted packet path.
class Reference extends "res://scenario_world_view.gd":
 func closer(a,b):
  if a.size()!=b.size():return a.size()>b.size()
  var da=row_point(a).distance_squared_to(focus);var db=row_point(b).distance_squared_to(focus)
  return da<db or da==db and a[0]<b[0]
 func sync_visible():
  if not valid:return
  var t=Time.get_ticks_usec();var want={}
  clipped_detail=scale<.20
  if not clipped_detail:
   var box=visible_bounds().grow(8.).intersection(Rect2(0,0,edge,edge))
   var low=Vector2i(floori(box.position.x/CELL),floori(box.position.y/CELL))
   var high=Vector2i(floori(box.end.x/CELL),floori(box.end.y/CELL))
   var available=[]
   for y in range(low.y,high.y+1):
    for x in range(low.x,high.x+1):
     for r in buckets.get(Vector2i(x,y),[]):
      if Rect2(Vector2.ZERO,extent).grow(150.).has_point(project(row_point(r))):available.append(r)
   if available.size()>MAX_VISIBLE:
    clipped_detail=true;available.sort_custom(closer);available.resize(MAX_VISIBLE)
   for r in available:want[int(r[0])]=r
  wanted=want
  for id in drawn.keys():
   if not wanted.has(id) or wanted[id]!=drawn[id]:
    var old=drawn[id];vis.remove(id);drawn.erase(id)
    if old.size()==9:shown.erase(object_key(old[1],old[2],row_point(old)))
  pending_ids=[]
  for id in wanted:
   if not drawn.has(id):pending_ids.append(id)
  pending_ids.sort_custom(func(a,b):return closer(wanted[a],wanted[b]))
  pending_ids.reverse()
  last_visible_usec=Time.get_ticks_usec()-t

const New=preload("res://scenario_world_view.gd")
class Host extends Control:
 var want_rendered=true
func _initialize():call_deferred("run")
func fixture():
 var objects=[];var nodes=[]
 var id=1
 for y in range(145,304,2):
  for x in range(145,304,2):
   if (x+y)%4==0:objects.append([id,"home",0,x+.5,y+.5,0.,250.,0.,0.])
   else:nodes.append([id,x+.5,y+.5,1,1.,1])
   id+=1
 # Explicit same-position tie IDs and object-vs-resource priority.
 nodes.append([id,224.5,224.5,1,1.,1]);id+=1
 nodes.append([id,224.5,224.5,1,1.,1]);id+=1
 objects.append([id,"home",0,224.5,224.5,0.,250.,0.,0.])
 return [nodes,objects]
func source():
 var image=Image.create_empty(2,2,false,Image.FORMAT_RGBA8)
 image.fill(Color.WHITE)
 var tex=ImageTexture.create_from_image(image)
 return {"surface_edges":"smooth","db":{"types":{},"nations":[{}],"catalog":{}},"textures":{"grass":tex,"ground_atlas":tex},"meshes":[],"nation_art":{},"nature_mask":BitMap.new(),"nature_frame":Vector2i.ONE,"nature":{},"base_palette":[Color.WHITE],"base_mats":[StandardMaterial3D.new()],"shades":[],"burnt":null,"assignments":null,"unit_models":{},"detailed_nature":false}
func create(impl,s):
 var h=Host.new();h.size=Vector2(1920,1080);root.add_child(h)
 var v=impl.new(s);h.add_child(v);v.set_extent(h.size)
 var raw=PackedByteArray();raw.resize(448*448);raw.fill(200)
 var f=fixture()
 var packet={"n":448,"map":0,"hash":"dense-scene","editorVisual":{"players":[{"civ":0,"color":0}],"nodes":f[0],"objects":f[1],"oilFields":[],"cliffs":[]}}
 if not v.load_validated(packet,raw):printerr("Fixture rejected");quit(1);return null
 v.set_process(false)
 return v
func update(v,center,scale):
 v.focus=center;v.scale=scale;v.update_camera_pose()
 var start=Time.get_ticks_usec();v.sync_visible()
 return Time.get_ticks_usec()-start
func same(a,b):
 return a.wanted==b.wanted and a.wanted.keys()==b.wanted.keys() and a.pending_ids==b.pending_ids and a.clipped_detail==b.clipped_detail and a.drawn==b.drawn and a.shown==b.shown
func run():
 var s=source()
 var a=create(Reference,s);var b=create(New,s)
 if not a or not b:return
 var rng=RandomNumberGenerator.new();rng.seed=99
 for scale in [.15,.21,.35,.8,1.6,3.2]:
  var old=[];var new=[]
  var count=0
  for rep in 9:
   var focus=Vector2(224+rng.randf_range(-35,35),224+rng.randf_range(-35,35))
   for which in ([0,1] if rep%2==0 else [1,0]):
    if which==0:old.append(update(a,focus,scale))
    else:new.append(update(b,focus,scale))
   if not same(a,b):
    printerr("Mismatch scale ",scale," focus ",focus," wanted ",a.wanted.size(),"/",b.wanted.size()," pending ",a.pending_ids.size(),"/",b.pending_ids.size())
    quit(1);return
   count=maxi(count,a.wanted.size())
  old.sort();new.sort()
  print("PAN scale=",scale," rows/visible max=",count," old_us=",old[4]," new_us=",new[4]," clipped=",a.clipped_detail)
 # Verify partly drawn pending queue and departed rows.
 update(a,Vector2(224,224),.35);update(b,Vector2(224,224),.35)
 var drawn={}
 for i in range(mini(750,a.pending_ids.size())):
  var id=a.pending_ids[i];drawn[id]=a.wanted[id]
 a.drawn=drawn.duplicate();b.drawn=drawn.duplicate()
 for scale in [.35,.8,.21,.15]:
  update(a,Vector2(245,212),scale);update(b,Vector2(245,212),scale)
  if not same(a,b):printerr("Drawn transition mismatch");quit(1);return
 # Exercise the actual public panning/anchored zoom/fit entry points.
 for action in range(6):
  for v in [a,b]:
   match action:
    0:v.center_on(Vector2i(224,224))
    1:v.pan_by(Vector2(106,-44))
    2:v.zoom_by(.5,Vector2(640,420))
    3:v.zoom_by(2.5,Vector2(950,630))
    4:v.set_extent(Vector2(1280,720))
    5:v.fit()
   v.set_process(false)
  if not same(a,b) or a.focus!=b.focus or a.scale!=b.scale:
   printerr("Public camera input mismatch ",action);quit(1);return
 print("Pass: actual native orthographic cull/order, pending and drawn transitions, pan/zoom/resize/fit equivalence")
 a.get_parent().queue_free();b.get_parent().queue_free()
 await process_frame
 quit()

