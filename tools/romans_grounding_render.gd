extends SceneTree
# Uses the actual PC204 sprite/depth/sun shaders, world-plane meshes, original
# baked Roman stage strips and roof masks. The cyan outlines are QA-only lots;
# no replacement art, native editor fixture, not a full live match.
var proof_dir=""
var output_dir=""
var world:Node3D
var fog:ImageTexture
var surface:StandardMaterial3D
var failures=0
func check(ok:bool,why:String):
 if not ok:
  printerr(why)
  failures+=1
func _init():run.call_deferred()
func mesh(parent:Node3D,shape:Mesh,material:Material)->MeshInstance3D:
 var m=MeshInstance3D.new()
 m.mesh=shape
 m.material_override=material
 m.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
 parent.add_child(m)
 return m
func matte(c:Color)->StandardMaterial3D:
 var mat=StandardMaterial3D.new()
 mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
 mat.albedo_color=c
 return mat
func make_site(item:Dictionary,which:String,center:Vector3):
 var data:Dictionary=item.states[which]
 var f:Dictionary=data.tile
 var s:Dictionary=data.cast
 var lot=float(item.size)
 var node=Node3D.new()
 world.add_child(node)
 node.position=center
 # Same completed-building sunlight plane as Visuals.sunlight/light_site.
 var raw=FileAccess.get_file_as_bytes(proof_dir.path_join(data.shadow))
 check(raw.size()==int(s.side)*int(s.side)*2,"Invalid actual shadow bytes "+item.file)
 var shadow_image=Image.create_from_data(int(s.side),int(s.side),false,Image.FORMAT_RG8,raw)
 shadow_image.generate_mipmaps()
 var sh=ShaderMaterial.new()
 sh.shader=load("res://sun_shadow.gdshader")
 sh.set_shader_parameter("cast_sheet",ImageTexture.create_from_image(shadow_image))
 sh.set_shader_parameter("span",float(s.span))
 sh.set_shader_parameter("turns",float(s.turns))
 sh.set_shader_parameter("pivot",Vector2(s.pivot[0],s.pivot[1]))
 sh.render_priority=-5
 var p=PlaneMesh.new()
 p.size=Vector2.ONE
 var shade=mesh(node,p,sh)
 shade.scale=Vector3(lot,1.,lot)
 shade.position.y=.006
 shade.custom_aabb=AABB(Vector3(-1.,-.1,-1.),Vector3(2.,.2,2.)).grow(float(s.span))
 # Same loaded frame, exact shader parameters, no altered sprite/projection.
 var pic=Image.load_from_file(proof_dir.path_join(data.png))
 check(not pic.is_empty(),"No actual baked picture for "+item.file)
 pic.generate_mipmaps()
 var material=ShaderMaterial.new()
 material.shader=load("res://sprite.gdshader")
 material.set_shader_parameter("sheet",ImageTexture.create_from_image(pic))
 material.set_shader_parameter("sight",fog)
 material.set_shader_parameter("rect",Vector4(float(int(f.slot)%int(f.cols))/float(f.cols),0.,1./float(f.cols),1./float(f.rows)))
 material.set_shader_parameter("anchor",float(f.anchor))
 material.set_shader_parameter("is_ground",false)
 material.set_shader_parameter("projected_ground",false)
 material.set_shader_parameter("blueprint",false)
 material.set_shader_parameter("lot",Vector2.ONE*maxf(0.,lot*.5-.2))
 material.set_shader_parameter("team",Vector3(.19,.43,.81))
 var sp=mesh(node,QuadMesh.new(),material)
 sp.custom_aabb=AABB(Vector3(-.8,-.2,-.8),Vector3(1.6,1.6,1.6))
 sp.scale=Vector3.ONE*float(f.span)
 # Annotate the true ground square at this world location, not the artwork.
 var outline=ImmediateMesh.new()
 var half=lot*.5
 var corners=[Vector3(-half,.018,-half),Vector3(-half,.018,half),Vector3(half,.018,half),Vector3(half,.018,-half)]
 outline.surface_begin(Mesh.PRIMITIVE_LINES)
 for i in 4:
  outline.surface_add_vertex(corners[i])
  outline.surface_add_vertex(corners[(i+1)%4])
 outline.surface_end()
 mesh(node,outline,matte(Color(0.2,0.93,0.83)))
 return node
func label(text:String,at:Vector2,layer:CanvasLayer):
 var l=Label.new()
 l.text=text
 l.position=at
 l.z_index=10
 l.add_theme_font_size_override("font_size",25)
 l.add_theme_color_override("font_color",Color.WHITE)
 layer.add_child(l)
func run():
 var args=OS.get_cmdline_user_args()
 if args.size()!=2:
  printerr("Provide proof folder and output folder")
  quit(1)
  return
 proof_dir=args[0];output_dir=args[1]
 DirAccess.make_dir_recursive_absolute(output_dir)
 var records=JSON.parse_string(FileAccess.get_file_as_string(proof_dir.path_join("manifest.json")))
 check(records is Array and records.size()==6,"Expected six representative source variants")
 root.size=Vector2i(1280,720)
 var white=Image.create_empty(16,16,false,Image.FORMAT_L8)
 white.fill(Color.WHITE)
 white.generate_mipmaps()
 fog=ImageTexture.create_from_image(white)
 surface=matte(Color(.8,.86,.79))
 var grass=Image.load_from_file("res://grass.webp")
 if not grass.is_empty():
  grass.generate_mipmaps()
  surface.albedo_texture=ImageTexture.create_from_image(grass)
  surface.texture_repeat=true
  surface.uv1_scale=Vector3(10.,10.,1.)
 for index in records.size():
  var item:Dictionary=records[index]
  world=Node3D.new()
  root.add_child(world)
  var lot=float(item.size)
  var focus=Vector3(44.+index*4.,.18 if index%2 else 0.,60.-index*4.)
  var land=PlaneMesh.new()
  land.size=Vector2(96.,96.)
  var ground=mesh(world,land,surface)
  ground.position=focus-Vector3(0.,.025,0.)
  ground.rotation.y=PI*.5 if index%2 else 0.
  var delta=Vector3(1.,0.,-1.)*lot*.98
  var old=make_site(item,"before",focus-delta)
  var fixed=make_site(item,"after",focus+delta)
  var camera=Camera3D.new()
  world.add_child(camera)
  camera.current=true
  camera.projection=Camera3D.PROJECTION_ORTHOGONAL
  camera.size=maxf(7.25,maxf(lot*2.85,float(item.states.after.tile.span)*1.7))
  camera.position=focus+Vector3(1.,.81649658,1.)*45.
  camera.look_at(focus+Vector3(0.,lot*.16,0.))
  # Preserve the fixed 45-degree, 30-degree game view for projection checks.
  camera.position=focus+Vector3(0.,lot*.16,0.)+Vector3(1.,.81649658,1.)*45.
  camera.look_at(focus+Vector3(0.,lot*.16,0.))
  var layer=CanvasLayer.new()
  world.add_child(layer)
  label(item.file+" | actual PC204 native sprite & shadow shaders",Vector2(25,10),layer)
  label("BEFORE  |  old near-corner anchor",Vector2(95,62),layer)
  label("AFTER  |  measured lot centre",Vector2(745,62),layer)
  label("Cyan = the same occupied ground square. "+("90° terrain texture / raised sample" if index%2 else "Ordinary flat terrain"),Vector2(25,674),layer)
  var pixels=720./camera.size
  for side in [["before",old],["after",fixed]]:
   var data=item.states[side[0]]
   var center=side[1].position
   var origin=camera.unproject_position(center)
   var near=camera.unproject_position(center+Vector3(lot*.5,0.,lot*.5))
   check(absf(near.y-origin.y-lot*sqrt(2.)*.25*pixels)<.35,"Native camera/ground convention changed "+item.file)
   var gap=absf(float(data.delta))*pixels
   check(gap>lot*pixels*.25 if side[0]=="before" else gap<maxf(1.5,lot*pixels*.015),"Native projected contact failed "+item.file+" "+side[0])
  for frame in 3:
   await process_frame
   await RenderingServer.frame_post_draw
  var shot=root.get_texture().get_image()
  check(not shot.is_empty() and shot.get_width()==1280 and shot.get_height()==720,"No native frame "+item.file)
  check(shot.save_png(output_dir.path_join(item.file+".png"))==OK,"Screenshot write failed "+item.file)
  world.queue_free()
  await process_frame
 if failures==0:print("Pass: six actual native PC204 sprite and shadow comparisons, 12 grounded/old projection checks across translated, raised and rotated ground samples")
 quit(mini(failures,1))
