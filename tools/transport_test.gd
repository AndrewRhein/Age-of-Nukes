extends SceneTree
# Transports: loaded ones light a row of cabin windows that fills with the
# load, empty ones show none. A transport aircraft on open ground sits on
# the ground at full size with its gear down; on the runway it keeps the
# hangar taxi scale. Under a display with IT_CAPTURE set it saves a frame.
var vis
var camera
var out=OS.get_environment("IT_CAPTURE")
var failures=0

func _initialize():
 call_deferred("run")

func unit(id,k,x,y,angle,load=0,landed=false,pose=0.):
 var u=[id,k,0,x,y,angle,angle,100,100,0,0.,0,false,landed,pose,"",-100,[],[],[],0,0,-1,0,[],0,-1,10,"aggressive",load,[],"",-1,0,null]
 return u

func fail(msg):
 printerr("TRANSPORT: "+msg)
 failures+=1

func run():
 var world=Node3D.new()
 root.add_child(world)
 camera=Camera3D.new()
 camera.projection=Camera3D.PROJECTION_ORTHOGONAL
 camera.far=700
 root.add_child(camera)
 vis=preload("res://visuals.gd").new(world)
 var raw=PackedByteArray()
 raw.resize(208*208)
 raw.fill(200)
 vis.battlefield({"stress":false,"players":[{"civ":0}],"terrain":Marshalls.raw_to_base64(raw),"nodes":[]})
 root.size=Vector2i(1600,900)
 var rows=[unit(1,"truck",96.,98.,.3,0),unit(2,"truck",98.,97.,.3,4),unit(3,"truck",100.,96.,.3,8),
  unit(4,"apc",95.,101.,.3,8),unit(5,"bradley",97.,100.5,.3,3),
  unit(6,"lift",101.,100.,.3,8,true),unit(7,"lift",104.,97.,.3,2,false),
  unit(8,"airlift",101.,105.,.3,18,true,3.),unit(9,"airlift",108.,101.,.3,0,true,0.),
  unit(11,"landing",93.,96.,.3,9)]
 for j in 6:
  for u in rows:vis.update(u,.1,j*.1)
 var lights=func(id):
  var rig=vis.objs[id]
  if not rig.has("lights"):return [0,0]
  var lit=rig.lights.filter(func(v):return v.visible and v.material_override==vis.light_on).size()
  return [lit,rig.lights.size()]
 if vis.objs[1].has("lights"):fail("an empty truck shows cabin lights")
 if lights.call(2)!=[2,4]:fail("half-full truck should light 2 of 4, got %s"%[lights.call(2)])
 if lights.call(3)!=[4,4]:fail("full truck should light 4 of 4, got %s"%[lights.call(3)])
 if lights.call(8)[0]!=5 or lights.call(8)[1]!=8:fail("airlift at 18/32 should light 5 of 8, got %s"%[lights.call(8)])
 # Emptying a transport turns its windows off again.
 rows[2][29]=0
 vis.update(rows[2],.1,.7)
 if lights.call(3)[0]!=0:fail("unloaded truck keeps its lights")
 rows[2][29]=8
 vis.update(rows[2],.1,.8)
 # The windows sit on the hull, not floating above a tail or a mast.
 for id in [3,4,6,8,11]:
  var rig=vis.objs[id]
  var top=-INF
  var bottom=INF
  for j in rig.parts.size():
   if rig.model.keys[j] in ["rotor","rotor2","tail","gear","turret","barrel"]:continue
   var box=rig.parts[j].get_aabb()
   top=maxf(top,rig.parts[j].position.y+box.end.y)
   bottom=minf(bottom,rig.parts[j].position.y+box.position.y)
  for v in rig.lights:
   if v.position.y>top+.06/rig.model.s or v.position.y<bottom:fail("light off the hull on %s"%rig.model.name)
 var field=vis.objs[8]
 var runway=vis.objs[9]
 if absf(field.body.position.y)>.02:fail("airlift on open ground should sit on the ground, y=%.3f"%field.body.position.y)
 if absf(field.body.scale.x-field.model.s)>.001:fail("airlift on open ground should keep full size")
 if runway.body.scale.x>=runway.model.s-.001:fail("airlift on the runway keeps the hangar taxi scale")
 if not field.get("lower_gear",false):fail("airlift on open ground lowers its gear")
 # On final to open ground the aircraft descends without shrinking.
 var final=unit(10,"airlift",112.,106.,.3,0,false,4.9)
 for j in 30:vis.update(final,.1,1.+j*.1)
 var approach=vis.objs[10]
 if approach.body.position.y>.6:fail("airlift on final should be low, y=%.2f"%approach.body.position.y)
 if absf(approach.body.scale.x-approach.model.s)>.001:fail("airlift on final to open ground keeps full size")
 vis.remove(10)
 look_at_field(101.,101.,1.25)
 await snap("transports")
 look_at_field(99.,98.,3.)
 await snap("transports-close")
 look_at_field(96.,100.7,7.)
 await snap("transports-armor")
 if failures:
  quit(1)
  return
 print("Pass: cabin lights scale with the load, airlift field landing pose and size")
 quit(0)

func look_at_field(x,y,zoom=1.632):
 var center=Vector3(x,0.,y)
 camera.size=900./(28.28427*zoom)
 camera.position=center+Vector3(1.,.81649658,1.)*190
 camera.look_at(center)

func snap(name):
 if out=="" or DisplayServer.get_name()=="headless":return
 await process_frame
 await process_frame
 root.get_texture().get_image().save_png(out+"/"+name+".png")
