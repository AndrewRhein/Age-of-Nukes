extends SceneTree
# Ground explosions, water columns, small-arms hits and blows: what they leave
# in the batches, their hard caps and what 200 of them cost. Needs no baked
# art. Under a display with IT_CAPTURE set it also saves a picture of each.
# FX=res://other.gd times another version of projectiles.gd, for before/after.
var out=OS.get_environment("IT_CAPTURE")
var failures=0
var fx
var camera

func _initialize():call_deferred("run")
func fail(msg):
 printerr("FX debris: "+msg)
 failures+=1

func make(world):
 var path=OS.get_environment("FX")
 return load(path if path else "res://projectiles.gd").new(world,null,[StandardMaterial3D.new()],[],{})

func run():
 var world=Node3D.new()
 root.add_child(world)
 root.size=Vector2i(1500,900)
 camera=Camera3D.new()
 camera.projection=Camera3D.PROJECTION_ORTHOGONAL
 camera.far=700
 root.add_child(camera)
 camera.size=14.
 camera.position=Vector3(0,0,0)+Vector3(1.,.81649658,1.)*190
 camera.look_at(Vector3.ZERO)
 field(world)
 fx=make(world)
 if not OS.get_environment("FX"):
  fx.wet=func(x,z):return z<-4.
  fx.plated=func(id):return id-100
  check()
  await scenes()
 await stress()
 if failures:
  quit(1)
  return
 print("Pass: thrown earth, sparks, water columns, blows and their caps")
 quit(0)

# Meadow with a strip of water, so the picture shows both.
func field(world):
 for part in [[Vector3(0,-.02,8),Vector2(60,24),Color(.36,.44,.22)],[Vector3(0,-.02,-16),Vector2(60,24),Color(.13,.30,.38)]]:
  var m=MeshInstance3D.new()
  m.mesh=PlaneMesh.new()
  m.mesh.size=part[1]
  m.position=part[0]
  var mat=StandardMaterial3D.new()
  mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
  mat.albedo_color=part[2]
  m.material_override=mat
  world.add_child(m)

func kinds():
 var have={}
 for q in fx.puffs:have[int(q[7])]=have.get(int(q[7]),0)+1
 return have

func at_time(t):
 fx.set_clock(t)
 fx.advance()

func check():
 at_time(1.)
 fx.blast(Vector3(0,0,2),"arty",1.)
 var k=kinds()
 if fx.debris.slot<3:fail("a ground burst throws no earth or sparks")
 if not k.has(-4) or not k.has(-3) or not k.has(-2) or k.has(-5):fail("a ground burst needs scorch, dust ring and fire, and no water")
 if fx.puffs.size()>22:fail("a ground burst now writes %d puffs"%fx.puffs.size())
 at_time(40.)
 fx.blast(Vector3(0,0,-8),"arty",40.)
 k=kinds()
 if not k.has(-5) or k.has(-4) or k.has(-2):fail("a shell in water must raise a column and burn nothing")
 at_time(60.)
 for hit in [0,1,2]:
  var before=fx.debris.slot
  fx.strike(Vector3(hit,.5,1),Vector3.RIGHT,60.,hit)
  if (fx.debris.slot>before)!=(hit>0):fail("a blow on surface %d"%hit)
 if kinds().get(-6,0)!=3:fail("each blow draws one arc")
 # Sparks only where a round meets armor.
 at_time(80.)
 for surface in [0,1,2]:
  var thrown=fx.debris.slot
  for j in 20:fx.small_hit({"struck":100+surface},Vector3(0,.5,3),80.,Vector3.RIGHT,false)
  if (fx.debris.slot>thrown)!=(surface>0):fail("small arms on surface %d"%surface)
 # The heaviest hits rock the view, then it comes back to rest.
 fx.shake(.7)
 at_time(80.03)
 if fx.jolt==Vector2.ZERO or fx.jolt.length()>1.1:fail("camera jolt %s"%fx.jolt)
 for j in 60:at_time(80.03+j*.05)
 if fx.jolt.length()>.001:fail("the view keeps shaking")
 at_time(200.)
 if fx.debris.node.multimesh.visible_instance_count:fail("spent debris still draws")

func snap(name):
 if out=="" or DisplayServer.get_name()=="headless":return
 for j in 3:await process_frame
 root.get_texture().get_image().save_png(out+"/debris-"+name+".png")

func scenes():
 if DisplayServer.get_name()=="headless":return
 var born=300.
 at_time(born)
 fx.blast(Vector3(-4.5,0,3.),"arty",born)
 fx.blast(Vector3(1.5,0,1.),"bomber",born)
 fx.blast(Vector3(5.5,0,-2.5),"mortar",born)
 fx.blast(Vector3(-1.,0,-7.),"arty",born)
 fx.blast(Vector3(4.,0,-9.),"bomber",born)
 fx.scrap(Vector3(-2.,.4,7.),born)
 for t in [.06,.2,.5,1.1,2.2]:
  at_time(born+t)
  await snap("blast-%03d"%int(t*100))
 born=400.
 camera.size=5.
 at_time(born)
 for j in 3:
  fx.strike(Vector3(-2.+j,.5,2.-j),Vector3.RIGHT,born,j)
  for q in 3:fx.small_hit({"struck":100+j},Vector3(j*.9,.5,2.6-j*.9),born,Vector3.RIGHT,q==0)
 for t in [.07,.14,.25]:
  at_time(born+t)
  await snap("small-%03d"%int(t*100))
 camera.size=14.

func stress():
 var t0=Time.get_ticks_usec()
 var worst=0
 for j in 200:fx.blast(Vector3((j%20)*.7-7.,0,(j/20)*.7-2.),["arty","mlrs","bomber","mortar"][j%4],500.+j*.01)
 var made=Time.get_ticks_usec()-t0
 var draws=0
 var tris=0
 var frames=0
 for j in 90:
  t0=Time.get_ticks_usec()
  fx.set_clock(500.+j/30.)
  fx.advance()
  var took=Time.get_ticks_usec()-t0
  worst=maxi(worst,took)
  frames+=took
  if j%15==5:
   await process_frame
   await process_frame
   draws=maxi(draws,int(Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)))
   tris=maxi(tris,int(Performance.get_monitor(Performance.RENDER_TOTAL_PRIMITIVES_IN_FRAME)))
 print("STRESS 200 explosions: spawn %.1f ms, frame avg %.3f ms, worst %.2f ms, puffs %d, draws %d, primitives %d"%[made/1000.,frames/90000.,worst/1000.,fx.puffs.size(),draws,tris])
 if fx.puffs.size()>fx.cap_puffs:fail("puffs over their cap")
 if not OS.get_environment("FX") and fx.debris.node.multimesh.visible_instance_count>fx.debris.CAP:fail("debris over its cap")
