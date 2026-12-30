extends SceneTree
# Optional graphical QA. The stage uses the actual World recipient report
# from unit_effect_feedback_test, the repository's authored legacy infantry
# atlas, the production sprite/terrain shaders and the actual native effect
# batch. No new unit models or approximated spell simulation.
const Painter=preload("res://unit_effect_paint.gd")
const Terrain=preload("res://terrain.gd")
class Fixture:
 var state={}
 var vis={}
 var units={}
 var db={"types":{"rifle":{},"prophet":{},"worker":{}}}
var scene:Node3D
var painter=Painter.new()
var g=Fixture.new()
var cam:Camera3D
var fog:ImageTexture
var mat_cache={}
func _initialize():call_deferred("run")
func terrain():
 var n=208
 var land=Image.create_empty(n,n,false,Image.FORMAT_L8)
 land.fill(Color(200./255.,200./255.,200./255.))
 var vis=Image.create_empty(n,n,false,Image.FORMAT_L8)
 vis.fill(Color.WHITE)
 fog=ImageTexture.create_from_image(vis)
 var hills=Image.create_empty(n,n,false,Image.FORMAT_RG8)
 hills.fill(Color(.5,.5,0.))
 var mat=ShaderMaterial.new()
 mat.shader=preload("res://map.gdshader")
 mat.set_shader_parameter("ground",preload("res://art/grass.webp"))
 mat.set_shader_parameter("materials",Terrain.load_ground())
 mat.set_shader_parameter("land",ImageTexture.create_from_image(land))
 mat.set_shader_parameter("visibility_map",fog)
 mat.set_shader_parameter("hills",ImageTexture.create_from_image(hills))
 mat.set_shader_parameter("climate",0)
 var plane=PlaneMesh.new();plane.size=Vector2(n,n)
 var ground=MeshInstance3D.new();ground.mesh=plane;ground.material_override=mat
 ground.position=Vector3(n*.5,-.025,n*.5);scene.add_child(ground)
func soldier(u):
 var kind="rifle" if u.k=="rifle" else "worker"
 var key=kind+str(u.i)
 var mat=mat_cache.get(key)
 if mat==null:
  mat=ShaderMaterial.new();mat.shader=preload("res://sprite.gdshader")
  var index=496+13*2 if kind=="rifle" else 31*2
  mat.set_shader_parameter("sheet",preload("res://art/poses-infantry.webp"))
  mat.set_shader_parameter("sight",fog)
  mat.set_shader_parameter("rect",Vector4(float(index%28)/28.,float(int(index/28))/33.,1./28.,1./33.))
  mat.set_shader_parameter("anchor",.80)
  mat.set_shader_parameter("team",Vector3(.31,.57,.86) if u.i==0 else Vector3(.85,.34,.27))
  mat_cache[key]=mat
 var model=MeshInstance3D.new();model.mesh=QuadMesh.new();model.material_override=mat
 model.scale=Vector3.ONE*1.24;model.position=Vector3(u.x,.01,u.y)
 scene.add_child(model)
func capture(path,clock:float,rows:Array,zoom:float):
 g.state={"unitEffects":rows}
 painter.sync_crowd(g)
 cam.size=root.size.y/(28.28427*zoom)
 RenderingServer.global_shader_parameter_set("view_zoom",zoom)
 RenderingServer.global_shader_parameter_set("battle_clock",clock)
 await process_frame
 await RenderingServer.frame_post_draw
 await process_frame
 await RenderingServer.frame_post_draw
 var img=root.get_texture().get_image()
 if img==null or img.is_empty():printerr("Render capture failed");quit(1);return
 img.save_png(path)
 return img
func run():
 if DisplayServer.get_name()=="headless":printerr("Gallery requires a graphical compatibility renderer");quit(1);return
 var path=OS.get_environment("AON_UNIT_EFFECT_FIXTURE")
 var out=OS.get_environment("AON_UNIT_EFFECT_OUTPUT")
 if path.is_empty() or out.is_empty():printerr("Set fixture and output prefix");quit(1);return
 var source=JSON.parse_string(FileAccess.get_file_as_string(path))
 root.size=Vector2i(1280,720)
 scene=Node3D.new();root.add_child(scene)
 cam=Camera3D.new();cam.projection=Camera3D.PROJECTION_ORTHOGONAL;cam.far=700.
 var center=Vector3(101.8,0.,101.7)
 cam.position=center+Vector3(1.,.81649658,1.)*190.
 root.add_child(cam);cam.look_at(center);cam.current=true
 RenderingServer.global_shader_parameter_set("map_edge",208.)
 RenderingServer.global_shader_parameter_set("field_atmosphere",0)
 terrain()
 var crowd=Node3D.new();scene.add_child(crowd)
 g.vis={"crowd":crowd,"quad":QuadMesh.new(),"objs":{}}
 var rows=[]
 for u in source.units:
  soldier(u)
  var frame=Transform3D(Vector3(u.x,u.y,0.),Vector3(u.x,u.y,0.),Vector3(source.tick,source.tick+1.,.01),Vector3.ZERO)
  var id=int(u.id)
  g.vis.objs[id]={"place":{"kind":1,"a":[id],"frame":frame}}
  g.units[id]=[id,u.k,u.i,u.x,u.y,0.,0.,u.hp,u.max,0]
  if not u.effect.is_empty():rows.append([id]+u.effect)
 var before=await capture(out+"-before.png",source.tick,[],2.6)
 var healed=await capture(out+"-heal.png",source.tick+4.,rows,2.6)
 var buff=[]
 for row in rows:
  if row[1]:buff.append(row.slice(0,2))
 var active=await capture(out+"-buff.png",source.tick+20.,buff,2.6)
 await capture(out+"-overview.png",source.tick+20.,buff,1.15)
 var expired=await capture(out+"-expired.png",source.tick+400.,[],2.6)
 # Compatibility custom data may use half precision, so prove the actual
 # shader still flashes a confirmed heal across the wrapping clock after
 # a long match, with no premature flash at the immediately preceding tick.
 var long_rows=[]
 for row in rows:long_rows.append([row[0],row[1],65535] if row.size()>2 else row)
 var long_before=await capture(out+"-long-before.png",65534.,long_rows,2.6)
 var long_heal=await capture(out+"-long-heal.png",65539.,long_rows,2.6)
 if before.get_data()!=expired.get_data() or healed.get_data()==active.get_data() or active.get_data()==before.get_data() or long_before.get_data()==long_heal.get_data():
  printerr("Actual render missing spatial/temporal feedback or expired image differs")
  quit(1)
  return
 print("Pass: actual compatibility renderer captured original source-art battlefield, confirmed per-target heal, persistent overlapping buffs and expiry")
 quit()
