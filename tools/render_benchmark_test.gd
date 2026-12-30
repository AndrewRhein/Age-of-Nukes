extends SceneTree
const Crowd=preload("res://crowd.gd")
const Deck=preload("res://command.gd")
const Bench=preload("res://render_benchmark.gd")
const Assets=preload("res://stress_geometry.gd")

class Field:
 var palette=[Color.BLUE,Color.RED]
 var shadow_plane=QuadMesh.new()
 var quad=QuadMesh.new()
 var fog=ImageTexture.new()
 var texture=ImageTexture.new()
 var deck_version=0
 var decks=[]
 var objs={}
 var surge_reactions={}
 var unit_defs={"rifle":{},"rocket":{},"tank":{"armor":true}}
 var materials=[ShaderMaterial.new(),ShaderMaterial.new()]
 var textures={}
 var crowd
 func _init():
  var img=Image.create_empty(8,8,false,Image.FORMAT_RGBA8)
  img.fill(Color.WHITE)
  texture=ImageTexture.create_from_image(img)
  fog=texture
  for mat in materials:
   mat.shader=preload("res://armor.gdshader")
   mat.set_shader_parameter("atlas",texture)
 func deck_height(_x,_y):return 0.
 func picture(_name):return texture
 func armor(seat,_model):return materials[seat]

class Game extends "res://main.gd":
 var sent=[]
 func _ready():pass
 func _process(_dt):pass
 func send(data):sent.append(data)
 func refresh():pass
 func move_camera():pass
 func center_at(pt):focus=pt

var failures=0
func check(ok,why):
 if not ok:
  failures+=1
  printerr("ERROR: "+why)

func actor(id,role,seat,walk):
 return [id,role,seat,40.+id,60.+id,.3,.3,100,100,0,walk,1,false,false,0,"move",-100]

func install(field,g,id,role,seat):
 var model=g.db.catalog[role]
 var root_node=Node3D.new()
 g.world.add_child(root_node)
 var body=Node3D.new()
 root_node.add_child(body)
 var sprite=MeshInstance3D.new()
 sprite.mesh=field.quad
 body.add_child(sprite)
 var rig={"look":id,"body":body,"root":root_node,"model":model,"sprite":sprite,"parts":[],"yaw":0.,"gun":0.,"frame":-1}
 field.objs[id]=rig
 field.crowd.adopt(rig,actor(id,role,seat,0.),{})
 var a=actor(id,role,seat,0.)
 var b=actor(id,role,seat,.5)
 b[3]+=.5
 check(field.crowd.plot(b,a,b,0.,10.,0.),"Actual infantry batching failed")
 return rig

func _init():run.call_deferred()

func run():
 var g=Game.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.size=Vector2(1024,600)
 g.page="game"
 g.session={"seat":0,"stress":true,"online":false}
 g.state={"pause":true,"tick":0,"win":-1,"dead":false}
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 var field=Field.new()
 g.vis=field
 g.deck=Deck.new(g)
 var c=Crowd.new(field,true)
 field.crowd=c
 g.world.add_child(c)
 var rifle=install(field,g,1,"rifle",0)
 var rocket=install(field,g,2,"rocket",1)
 # The dynamic vehicle impostor also has a real mesh with a reversible switch.
 var hull=BoxMesh.new()
 var batch=Crowd.Batch.new(c,hull,field.materials[0],false,3)
 batch.picture=field.materials[1]
 c.flat_batches.append(batch)
 c.wear(batch)
 check(batch.mesh.mesh==c.card,"Optimized vehicle uses its normal impostor")
 var original=rifle.place.spot
 c.choose([1],0)
 var marker=rifle.place.mark
 g.benchmark_ui()
 check(is_instance_valid(g.benchmark_mode_button) and g.benchmark_mode_button.text=="Full 3D","Real benchmark UI missing")
 g.benchmark_mode_button.pressed.emit()
 check(c.full_geometry and not c.pictures.is_processing(),"Full geometry toggle did not disable photography")
 if not c.full_geometry:
  check(false,"Cannot load baked asset: "+str(c.stress_geometry.error))
  g.queue_free()
  await process_frame
  quit(1)
  return
 check(batch.mesh.mesh==hull and batch.node.material_override==batch.paint,"Vehicle still displays an impostor")
 check(c.sheets.marine.node.layers==0 and c.sheets.infantry_rocket.node.layers==0,"A sprite body still draws in full mode")
 check(rifle.place.geometry.mesh.mesh is ArrayMesh and rocket.place.geometry.mesh.mesh is ArrayMesh,"Actual geometry missing")
 for role in Assets.ROLES:
  var poses=c.stress_geometry.poses[role]
  var unique={}
  for mesh in poses:
   unique[mesh]=true
   var a=mesh.surface_get_arrays(0)
   check(a[Mesh.ARRAY_VERTEX].size()>1000 and a[Mesh.ARRAY_INDEX].size()>12000 and mesh.get_aabb().size.length()>.5,"Pose is not a full authored triangle mesh")
  check(poses.size()==31 and unique.size()==20,"Not all animation states resolve to sampled real geometry")
 c.advance(6.)
 check(rifle.place.geometry_slot>=0 and rifle.place.geometry.mesh.mesh==c.stress_geometry.frame("rifle",int(rifle.pose)),"Walk animation did not drive geometry")
 check(rifle.place.geometry.transforms[rifle.place.geometry.slot(rifle.place.geometry_slot)].origin.is_equal_approx(rifle.root.position),"Geometry and authoritative motion diverged")
 check(rifle.place.spot==original and rifle.place.mark==marker and c.marks.used==1,"Mode change broke selection/sprite slots")
 check(c.geometry_counts().infantry==2 and c.geometry_counts().impostor_parts==0,"Geometry counters incorrect")
 g.benchmark_mode_button.pressed.emit()
 check(not c.full_geometry and c.pictures.is_processing() and c.sheets.marine.node.layers==3 and batch.mesh.mesh==c.card,"Optimized restore failed")
 check(c.geometry_counts().infantry==0 and rifle.place.spot==original,"Geometry slots leaked or sprite slot changed")
 # Same paused tick through both renderer windows, restoring original mode.
 g.benchmark_compare_button.pressed.emit()
 check(g.render_benchmark.active() and not c.full_geometry,"Paired comparison did not begin with optimized mode")
 var fake_clock=g.benchmark_last_frame_usec
 for i in 180:
  fake_clock+=100000
  g.benchmark_frame(.001,fake_clock)
  if not g.render_benchmark.active():break
 check(g.render_benchmark.result.has("optimized") and g.render_benchmark.result.has("geometry") and not c.full_geometry,"Paired comparison failed or didn't restore original mode")
 check(is_equal_approx(float(g.render_benchmark.result.optimized.fps),10.) and is_equal_approx(float(g.render_benchmark.result.geometry.p95),100.),"Frame sample calculation incorrect")
 g.benchmark_compare()
 g.focus+=Vector2.ONE
 g.benchmark_frame(.1,g.benchmark_last_frame_usec+100000)
 check(not g.render_benchmark.active() and not c.full_geometry,"Comparison failed to cancel on camera movement")
 g.benchmark_toggle()
 c.drop(rifle)
 field.objs.erase(1)
 check(c.geometry_counts().infantry==1 and c.geometry_counts().supported_infantry==1,"Cull or casualty leaked a mesh slot")
 c.drop(rocket)
 field.objs.erase(2)
 check(c.geometry_counts().infantry==0,"Returning all soldiers left orphan geometry")
 # Normal matches and networking must not send or inherit this mode.
 g.session.online=true
 check(not g.benchmark_available() and not g.benchmark_set_mode(false),"Benchmark mode reachable online")
 check(g.sent.is_empty(),"Renderer toggle emitted a match order")
 var normal=Crowd.new(field)
 g.world.add_child(normal)
 check(not normal.set_full_geometry(true),"Ordinary renderer allowed test toggle")
 var fit=Bench.fit([actor(1,"rifle",0,0),actor(60,"rifle",1,0)],Vector2(1024,600),176.)
 check(fit.zoom>0 and fit.focus.is_finite(),"Fit all armies produced invalid camera")
 var all=[]
 for seat in 4:
  for j in 500:
   var direction=-1 if seat%2 else 1
   var u=actor(j,"rifle",seat,0.)
   u[3]=104.-direction*(1.35+j%25*1.15)
   u[4]=65.+floori(float(seat)/2.)*60+floori(float(j)/25.)*1.17
   all.append(u)
 fit=Bench.fit(all,Vector2(1024,600),176.)
 for u in all:
  var d=Vector2(u[3],u[4])-fit.focus
  var pt=Vector2(512,300)+Vector2((d.x-d.y)*20.,(d.x+d.y)*10.)*fit.zoom
  check(Rect2(0,32,1024,392).has_point(pt),"Full army fit leaves a unit outside the battlefield")
 g.queue_free()
 await process_frame
 if not failures:print("Pass: actual authored mesh assets and batched animation, sprite/impostor toggle, selection, culling, native benchmark controls, timing and isolation")
 quit(int(failures>0))
