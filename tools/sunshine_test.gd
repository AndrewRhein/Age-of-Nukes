extends SceneTree
const Ground=preload("res://terrain.gd")
const Mood=preload("res://atmosphere.gd")
var failures=0

func check(ok,why):
 if not ok:
  failures+=1
  printerr(why)

func _init():
 call_deferred("test")

func actor(id,k):
 return [id,k,0,70.+id%50,70.+floori(id/50.),.7,2.,100,100,0,0.,1,false,false,0,"",-50,[],[],[],0]

func test():
 var field=Node3D.new()
 root.add_child(field)
 var vis=preload("res://visuals.gd").new(field)
 var land=PackedByteArray()
 land.resize(208*208)
 land.fill(220)
 var base={"init":true,"players":[{"civ":1}],"stress":false,"terrain":Marshalls.raw_to_base64(land),"nodes":[]}
 var atlas
 for i in 4:
  base.map=[0,2,3,1][i]
  base.biome="desert" if i==2 else "temperate"
  vis.battlefield(base)
  var mat=vis.surface.material_override
  check(mat.get_shader_parameter("climate")==i,"Wrong terrain on map "+str(base.map))
  if i==0:atlas=mat.get_shader_parameter("materials")
  check(atlas!=null and atlas==mat.get_shader_parameter("materials") and atlas is Texture2DArray and atlas.get_layers()==4 and atlas.get_width()>512 and atlas.has_mipmaps(),"Missing or reloaded isolated terrain climate layers")
  check(vis.mini.get_image().get_pixel(0,0).is_equal_approx(Ground.style(base)[1]),"Minimap palette")
  await process_frame
 # The real battlefield entry point accepts the saved local mood. It must
 # not recolor the navigation map, owner hues, visibility, or terrain bytes.
 var mini_before=vis.mini.get_image().get_data()
 var terrain_before=vis.terrain.get_data()
 var palette_before=vis.palette.duplicate()
 for mode in Mood.MODES:
  vis.battlefield(base,"auto",mode)
  check(vis.mini.get_image().get_data()==mini_before and vis.terrain.get_data()==terrain_before,"Atmosphere changed actual terrain or minimap")
  check(vis.palette==palette_before and vis.surface.material_override.get_shader_parameter("visibility_map")==vis.fog,"Atmosphere changed actual seat palette or visibility map")
  if DisplayServer.get_name()!="headless":
   check(RenderingServer.global_shader_parameter_get("field_atmosphere")==Mood.index(mode),"Actual battlefield did not apply atmosphere")
  await process_frame
 check(Ground.style({"map":0,"surface":"snow"})[0]==3,"Map surface override")
 check(Ground.style({"surface":"unknown"})[0]==0,"Default surface")
 # Local snow on a desert still has the same terrain and native biome,
 # and the preview palette and actual shader both use the chosen surface.
 var previous=base.duplicate(true)
 base.map=3
 base.biome="desert"
 var original=base.duplicate(true)
 vis.battlefield(base,"snow")
 check(vis.desert and vis.surface.material_override.get_shader_parameter("climate")==3,"Local snow did not preserve the desert biome")
 check(vis.mini.get_image().get_pixel(0,0).is_equal_approx(Ground.style(base,"snow")[1]),"Local minimap colors diverged")
 check(base==original,"Local preference changed the match packet")
 check(Ground.style(base,"auto")[0]==2 and Ground.style(base,"bogus")[0]==2,"Default/invalid preference changed map paint")
 check(Ground.preference(13)=="auto" and Ground.preference("snow")=="snow","Saved preference validation")
 for map in vis.db.maps.size():
  var sample={"map":map,"biome":"desert" if map in [3,4,5] else "temperate"}
  var unchanged=sample.duplicate(true)
  for j in range(1,Ground.SURFACES.size()):
   var paint=Ground.style(sample,Ground.SURFACES[j])
   var relief=PackedByteArray([128,128,128,128,128,128,128,128])
   var mini=Ground.minimap(PackedByteArray([220,140,80,220]),2,paint,relief)
   check(paint[0]==j-1 and mini.get_pixel(0,0).is_equal_approx(paint[1]) and mini.get_pixel(1,0).is_equal_approx(paint[2]),"Surface or minimap mismatch")
   check(sample==unchanged,"Local surface mutated a map packet")
 await process_frame
 vis.battlefield(previous,"auto")
 await process_frame
 var garage=actor(2001,"garage")
 garage[9]=vis.db.types.garage.time*10
 vis.update(garage,0.,1.,true)
 var site=vis.objs[2001].shadow
 check(site.material_override==vis.shades[1],"Blueprint casts a finished roof")
 garage[9]=0
 vis.update(garage,0.,1.,true)
 check(site.material_override.get_shader_parameter("turns")==1.,"Missing roof silhouette")
 var crowd=vis.crowd
 for id in range(1,2001):
  var u=actor(id,"tank" if id%2 else "rifle")
  var v=u.duplicate()
  v[3]+=.15
  v[6]=2.3
  if not crowd.plot(v,u,v,5.,6.,.55):
   check(false,"Missing crowd pose")
   break
 var tank=vis.objs[1].place
 var foot=vis.objs[2].place
 check(crowd.casters.size()==1 and tank.caster.used==1000,"Hull shadows must batch by model")
 check(is_equal_approx(tank.frame.origin.x,2.) and is_equal_approx(tank.frame.origin.y,2.3) and tank.caster!=crowd.shadows,"Missing turret headings")
 # The dummy driver always reads back identity and transparent black.
 if DisplayServer.get_name()!="headless":
  check(tank.caster.mesh.get_instance_transform(tank.caster.slot(tank.shade)).is_equal_approx(tank.frame),"Shadow lost the gun turn or step")
 var linked=0
 for child in crowd.get_children():
  if child is MultiMeshInstance3D and child.multimesh==foot.sheet.mesh and child.layers==1:linked+=1
 check(linked==1,"No shared pose buffer for soldier shadows")
 var sheet=tank.caster.node.material_override.get_shader_parameter("cast_sheet")
 var img=sheet.get_image()
 var hull=0
 var gun=0
 for y in 64:
  for x in 64:
   var px=img.get_pixel(x,y)
   if px.r>.5:hull+=1
   if px.g>.5:gun+=1
 check(hull>50 and gun>5 and hull<3500,"Empty or flooded hull/turret shadow")
 for i in range(1,2001):vis.remove(i)
 check(tank.caster.free.size()==1000 and foot.sheet.free.size()==1000 and tank.caster.used==0 and foot.sheet.used==0,"Leaked places")
 var plane=actor(2002,"fighter")
 crowd.present(plane,.1,1.)
 var jet=vis.objs[2002].place
 check(jet.caster!=crowd.shadows and crowd.flight_shadow(jet.body).g>1.,"Missing aircraft height")
 if DisplayServer.get_name()!="headless":
  check(jet.caster.mesh.get_instance_custom_data(jet.caster.slot(jet.shade)).g>1.,"Missing airborne shadow offset")
 vis.plant([3000,100.,100.,1,1.,1])
 check(vis.objs[3000].spots[0][0].paint==vis.grove.canopy(1),"Missing crown shadow")
 vis.remove(3000)
 vis.reset()
 field.queue_free()
 if failures==0:print("Pass: four surfaces, construction, aircraft, trees and 2,000 batched moving shadows")
 quit(1 if failures else 0)
