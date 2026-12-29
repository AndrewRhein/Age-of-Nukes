extends SceneTree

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
 vis.battlefield({"players":[{"civ":1}],"stress":false,"terrain":Marshalls.raw_to_base64(terrain),"nodes":[]})
 game.hud.draw.connect(game.show_fx)
 game.move_camera()
 for k in game.db.types:
  var d=game.db.types[k]
  if not d.get("b",false):continue
  for turn in [0,1]:
   var building=actor(100,k,100.,100.)
   building[14]=turn
   var half=Vector2(d.get("span",d.size),d.size)*.5
   if k=="gate":half=Vector2(3.,.5) if turn else Vector2(.5,3.)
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
  if k in ["mortar","arty","mlrs"]:event.flight=9
  game.waiting_fx=[event]
  game.motion.cursor=9.25
  game.dispatch_effects()
  check(vis.fx.rounds.is_empty(),"Fired early "+k)
  if k in ["sub","missileSub"]:check(rig.model.source==("us-virginia" if k=="sub" else "us-ohio"),"Stale submarine model")
  if k=="missileSub":check(rig.hatch.angle>0. and rig.hatch.angle<1.85,"Hatch windup")
  if k=="arty":check(rig.parts[2].basis.x.y>.1,"Barrel did not elevate before firing")
  game.motion.cursor=10.
  game.dispatch_effects()
  check(vis.fx.rounds.size()==1,"Round count "+k)
  var shot=vis.fx.rounds.back()
  var a=shot.a
  if event.has("flight"):
   check(is_equal_approx(shot.flight,.9),"Changed flight time "+k)
   check(shot.b.is_equal_approx(Vector3(event.tx,.14,event.ty)),"Wrong impact "+k)
   check(a.is_equal_approx(vis.muzzle(event)),"Wrong muzzle "+k)
   check(vis.fx.where(shot,shot.born+.05)[1].y>.2,"Launch does not climb "+k)
  if k in vis.ELEVATE:check(is_equal_approx(rig.elev,vis.ELEVATE[k]),"First round left a lowered weapon "+k)
  if k=="missileSub":
   var hatch=rig.hatch
   check(shot.style=="breach" and vis.fx.where(shot,shot.born)[1].y>.95,"Vertical breach")
   check(hatch.angle>PI*.5,"Hatch still closed")
   var local=rig.body.to_local(a)
   check(a.is_equal_approx(hatch.socket()) and local.x>1. and local.z>0.,"Wrong forward tube")
   hatch.advance(.9)
   check(is_zero_approx(hatch.angle) and (DisplayServer.get_name()=="headless" or hatch.multimesh.get_instance_transform(0).basis.is_equal_approx(Basis.IDENTITY)),"Lid did not close")
   event.t+=1
   vis.aim_launch(event,1.)
   check(rig.body.to_local(hatch.socket()).z<0. and hatch.slot==1,"Second bank")
   var tubes={}
   for tick in range(12,36):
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
   check(tubes.size()==24,"Incomplete dorsal bank")
  if k=="sub":check(not rig.has("hatch") and shot.style=="torpedo" and shot.a.y==shot.b.y,"Torpedo used deck launch")
  vis.fx.clear()
 for k in ["guard","fort","coastal"]:
  var row=actor(880,k,20.,20.)
  vis.update(row,.1,0.,true)
  var site=vis.objs[880]
  var shot={"from":880,"k":k,"x":20.,"y":20.,"tx":28.,"ty":20.,"angle":0.}
  var tip=vis.muzzle(shot)
  shot.tx=12.
  var opposite=vis.muzzle(shot)
  check(tip.x-opposite.x>.9,k+" muzzle did not follow the gun")
  if k=="fort":check(tip.y>2.6,"Fortress gun too low")
  var part=site.parts[1]
  var rest=part.position
  vis.update(row,.05,.05)
  check(rest.distance_to(part.position)>.01,k+" recoil missing")
  vis.remove(880)
 var hero=actor(885,"president",21.,20.)
 vis.update(hero,.1,0.,true)
 var leader=vis.objs[885]
 check(leader.model.get("marine",false) and leader.model.source=="us-president","Missing hero infantry model")
 check(leader.pose==leader.model.clips.run,"Hero stride")
 hero[11]=0
 vis.update(hero,.1,.1,true)
 check(leader.pose==leader.model.clips.idle and not leader.model.tip,"Unarmed hero at rest")
 vis.remove(885)
 # Study previews must not overwrite the saved match look. Select by stable
 # model source so reordering the list cannot silently change a profile.
 var choices=["us-biden","us-president","us-obama","us-bush-w","us-clinton","us-bush-hw","us-reagan"]
 for hero_id in range(196,226):
  var matches=vis.presidents.filter(func(m):return int(m.heroModel)==hero_id)
  check(matches.size()==1,"Missing or repeated world leader "+str(hero_id))
  choices.append(matches[0].source)
 check(vis.presidents.size()==choices.size(),"President roster")
 vis.roster[0].heroModel=196
 check(vis.model_for("president",1,0).source=="leader-winston-churchill","Seat hero override")
 vis.roster[0].erase("heroModel")
 var portraits={}
 for index in vis.presidents.size():
  vis.studying=true
  vis.study_skin=index
  var preview=vis.model_for("president",1)
  vis.studying=false
  check(preview.source==choices[index] and preview.marine,"Wrong study hero")
  check(vis.model_for("president",1).source=="us-president","Study changed the match")
  check(not portraits.has(preview.portrait),"Repeated hero portrait")
  portraits[preview.portrait]=true
  vis.select_president(preview.source)
  var cfg=ConfigFile.new()
  vis.save_models(cfg)
  vis.select_president("us-president")
  vis.load_models(cfg)
  check(game.db.types.president.names[1]==preview.name,"Hero name not restored")
  hero[11]=0
  vis.update(hero,.1,.2,true)
  var instance=vis.objs[885]
  check(instance.model.source==preview.source and instance.pose==preview.clips.idle,"Wrong resting hero")
  check(vis.textures[preview.texture].get_size()==Vector2(112*24,112*31),"Wrong hero atlas")
  hero[11]=1
  vis.update(hero,.1,.3,true)
  check(instance.pose==preview.clips.run and not instance.model.tip,"Missing unarmed stride")
  vis.remove(885)
  vis.select_president("removed-source")
 vis.study_skin=0
 # The strike is public: it plays even with the camera elsewhere.
 game.waiting_fx=[{"k":"silo","t":10,"x":20.,"y":20.,"nuclear":true,"radius":10.}]
 game.dispatch_effects()
 check(vis.fx.nuke_center.is_equal_approx(Vector3(20.,0.,20.)) and vis.fx.puffs.size()>100,"Missing cloud")
 vis.fx.clear()
 for kind in ["wreck","blast"]:
  game.effects.append([Vector3(100,.4,100),Vector3(100,.4,100),0.,kind,"tank",.17,2.6,10])
  for age in [.1,.5,1.7]:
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
