extends SceneTree

const Rounds=preload("res://projectiles.gd")
var game=preload("res://main.gd").new()
var failures=0

func check(ok,message):
 if not ok:
  failures+=1
  printerr(message)

func _init():
 call_deferred("test")

func actor(id,k,x,z,angle=0.):
 return [id,k,0,x,z,angle,angle,1,1,0,0.,1,false,false,0,"",-50,[],[],[],0]

func test():
 for node in [game.world,game.camera,game.hud,game.ui]:root.add_child(node)
 game.sound=false
 game.camera.projection=Camera3D.PROJECTION_ORTHOGONAL
 game.camera.far=700
 game.focus=Vector2(100.,100.)
 game.move_camera()
 game.vis=preload("res://visuals.gd").new(game.world)
 var vis=game.vis
 game.db=vis.db
 game.session={"stress":false}
 var terrain=PackedByteArray()
 terrain.resize(208*208)
 terrain.fill(220)
 vis.battlefield({"players":[{"civ":0}],"stress":false,"terrain":Marshalls.raw_to_base64(terrain),"nodes":[]})
 game.hud.draw.connect(game.show_fx)
 game.move_camera()
 for k in game.db.types:
  var d=game.db.types[k]
  if not d.get("b",false):continue
  for turn in [0,1]:
   var building=actor(100,k,100.,100.)
   building[14]=turn
   var half=Vector2(d.get("span",d.size),d.size)*.5
   if k=="gate":half=Vector2(2.,.5) if turn else Vector2(.5,2.)
   for v in [Vector2.LEFT,Vector2.RIGHT,Vector2.UP,Vector2.DOWN,Vector2.ONE,-Vector2.ONE]:
    var edge=game.focus+v*half
    check(is_finite(game.hit(game.screen(edge-v*.01),building)),"Miss inside "+k)
    check(is_inf(game.hit(game.screen(edge+v*.01),building)),"Hit outside "+k)
 var id=0
 for k in ["mortar","arty","mlrs","missileSub","sub","fighter","jet"]:
  id+=1
  var u=actor(id,k,94.+2.*id,100.,.7)
  vis.update(u,.016,1.,true)
  var rig=vis.objs[id]
  if k in ["fighter","jet"]:
   check(rig.jets.size()==(2 if k=="fighter" else 1),"Engine count "+k)
   continue
  var event={"k":k,"from":id,"t":10,"x":u[3],"y":u[4],"seat":0,"angle":.7,"tx":u[3]+6.,"ty":105.}
  if k in Rounds.ELEVATION:event.flight=9
  game.waiting_fx=[event]
  game.motion.cursor=9.25
  game.dispatch_effects()
  if k in ["sub","missileSub"]:check(rig.model.source=="typhoon-sub","Stale submarine model")
  if k=="missileSub":check(rig.hatch.angle>0. and rig.hatch.angle<1.85,"Hatch windup")
  if k=="arty":check(rig.parts[2].basis.x.y>.1,"Barrel did not elevate before firing")
  game.motion.cursor=10.
  game.dispatch_effects()
  var fx=game.effects.back()
  var a=fx[0]
  var b=fx[1]
  var heading=vis.launch_heading(event)
  check(Rounds.point(a,b,1.,fx[3],k,fx[5],heading).is_equal_approx(b),"Wrong impact "+k)
  var first=Rounds.point(a,b,.001,fx[3],k,fx[5],heading)-a
  if k in Rounds.ELEVATION:
   check(is_equal_approx(fx[5],.9),"Changed flight time "+k)
   check(absf(asin(first.normalized().y)-Rounds.ELEVATION[k])<.005,"Launch angle "+k)
   check(a.is_equal_approx(vis.muzzle(event)),"Wrong muzzle "+k)
  if k=="missileSub":
   var hatch=rig.hatch
   check(hatch.angle>PI*.5 and first.normalized().y>.999,"Vertical breach")
   var local=rig.body.to_local(a)
   check(a.is_equal_approx(hatch.socket()) and local.x>1. and local.z>0.,"Wrong forward tube")
   hatch.advance(.9)
   check(is_zero_approx(hatch.angle) and hatch.multimesh.get_instance_transform(0).basis.is_equal_approx(Basis.IDENTITY),"Lid did not close")
   event.t+=1
   vis.aim_launch(event,1.)
   check(rig.body.to_local(hatch.socket()).z<0. and hatch.slot==1,"Second bank")
   var tubes={}
   for tick in range(12,32):
    hatch.open(tick,.5)
    var socket=hatch.socket()
    hatch.open(tick,1.)
    check(hatch.socket()==socket,"Changed tube during windup")
    var pivot=hatch.lid_transform(hatch.slot,hatch.angle)
    if DisplayServer.get_name()!="headless":
     check(hatch.multimesh.get_instance_transform(hatch.slot).is_equal_approx(pivot),"Lid pose not applied")
    var mouth=rig.body.to_local(socket)
    check(absf(pivot.origin.x-mouth.x)<.001 and absf(pivot.origin.z)>absf(mouth.z),"Hinge alignment")
    tubes[socket]=true
   check(tubes.size()==20,"Incomplete dorsal bank")
  if k=="sub":check(not rig.has("hatch") and fx[3]=="torpedo" and a.y==b.y,"Torpedo used deck launch")
  fx[2]=.18
 check(Rounds.duration("shell",8.)<Rounds.duration("shell",12.),"Fixed shell speed")
 var battery=Rounds.point(Vector3.ZERO,Vector3(-4,3,1),.001,"missile","samSite",.35)
 check(battery.normalized().dot(Vector3(cos(.84),sin(.84),0.))>.999,"Wrong SAM elevation")
 var turret={"tile":game.db.catalog.guard,"frame":game.db.catalog.guard.anim.start}
 var guard=vis.defense_tip(turret,"guard")
 turret.frame+=4
 check(guard.distance_to(vis.defense_tip(turret,"guard"))>.3,"Guard tip ignored scan")
 game.waiting_fx=[{"k":"silo","t":10,"x":100.,"y":100.,"nuclear":true,"radius":10.}]
 game.dispatch_effects()
 check(game.effects.back()[3]=="nuclear","Missing cloud")
 for age in [.1,1.7,5.]:
  game.effects.back()[2]=age
  game.hud.queue_redraw()
  await process_frame
  await process_frame
 game.effects.clear()
 game.hud.queue_redraw()
 for key in vis.objs.keys():vis.remove(key)
 await process_frame
 await test_cover(vis)
 game.free()
 print("Battlefield checks finished, failures: ",failures)
 quit(1 if failures else 0)

func test_cover(vis):
 var soldier=actor(51,"rifle",99.5,99.5)
 vis.update(soldier,.016,1.,true)
 vis.plant([52,100.,100.,0,1.,1])
 var rig=vis.objs[51]
 check(rig.sprite.layers==3,"Unit missing from silhouette pass")
 check(vis.objs[52].root.get_child(1).layers==1,"Tree in silhouette pass")
 check(vis.outlines.eye.global_transform==game.camera.global_transform,"Outline camera mismatch")
 if DisplayServer.get_name()!="headless":
  # Compare the same covered pixels with and without the overlay.
  game.zoom=3.
  game.move_camera()
  await process_frame
  await RenderingServer.frame_post_draw
  var covered=root.get_texture().get_image()
  vis.outlines.overlay.visible=false
  await process_frame
  await RenderingServer.frame_post_draw
  var plain=root.get_texture().get_image()
  var count=0
  var center=covered.get_size()/2
  for y in range(center.y-135,center.y):
   for x in range(center.x-45,center.x+45):
    if covered.get_pixel(x,y).b>plain.get_pixel(x,y).b+.18:count+=1
  check(count>20,"No silhouette behind foliage")
  vis.outlines.overlay.visible=true
 vis.retire({"k":"rifle","seat":0,"t":11,"from":51})
 check(not vis.objs.has(51) and rig.sprite.layers==1,"Casualty still outlined")
