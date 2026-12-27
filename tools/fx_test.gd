extends SceneTree
# Battlefield rounds: direct fire leaves the real muzzle and flies flat, only
# indirect fire arcs, bombs fall, and the silo launch lifts off and descends.
# Headless it checks the paths; under a display with IT_CAPTURE set it also
# saves frames of each scene (tank, artillery, bomb, mixed fire, silo launch).
var vis
var world
var camera
var out=OS.get_environment("IT_CAPTURE")
var failures=0

class ImpactRecorder:
 var positions=[]
 func blast(at:Vector3,_kind,_born):
  positions.append(at.x)

class DispatchView:
 const WINDUP=["arty"]
 var fx=ImpactRecorder.new()
 var windups=[]
 func aim_launch(event,amount):
  windups.append([event.t,amount])

func _initialize():
 call_deferred("run")

func unit(id,k,x,y,angle,gun=0.,phase=0.,fired=0):
 return [id,k,0,x,y,angle,gun,100,100,0,0.,0,false,false,phase,"",fired,[],[],[],0]

func fail(msg):
 printerr("FX: "+msg)
 failures+=1

func run():
 world=Node3D.new()
 root.add_child(world)
 camera=Camera3D.new()
 camera.projection=Camera3D.PROJECTION_ORTHOGONAL
 camera.far=700
 root.add_child(camera)
 vis=preload("res://visuals.gd").new(world)
 var raw=PackedByteArray()
 raw.resize(208*208)
 raw.fill(200)
 vis.battlefield({"stress":false,"players":[{"civ":1},{"civ":1}],"terrain":Marshalls.raw_to_base64(raw),"nodes":[]})
 root.size=Vector2i(1600,900)
 check_paths()
 dispatch_burst()
 infantry_transition()
 batched_infantry_transition()
 await tank_scene()
 await artillery_scene()
 await bomb_scene()
 await mixed_scene()
 await air_sea_scene()
 check_submarine_impact()
 await flame_scene()
 await silo_scene()
 if failures:
  quit(1)
  return
 print("Pass: ordered combat bursts, infantry bridge poses and muzzle timing, direct fire, indirect arcs, bombs and silo flight")
 quit(0)

func dispatch_burst():
 var scene=preload("res://main.gd").new()
 var view=DispatchView.new()
 scene.vis=view
 scene.focus=Vector2(100.,100.)
 var expected=[]
 for i in 512:
  var x=100.+float(i)/1024.
  expected.append(x)
  scene.waiting_fx.append({"t":10 if i<480 else 11,"x":x,"y":100.,"k":"arty","impact":true})
 scene.waiting_fx[480].tx=101.
 scene.motion.cursor=10.
 scene.dispatch_effects()
 if view.fx.positions!=expected.slice(0,480) or scene.waiting_fx.size()!=32 or view.windups.size()!=1 or view.windups[0][1]<=0.:
  fail("A firing burst must dispatch in order and retain the upcoming windup")
 scene.motion.cursor=11.
 scene.dispatch_effects()
 if view.fx.positions!=expected or not scene.waiting_fx.is_empty():
  fail("Deferred effects must play once when the presentation clock reaches them")
 for node in [scene.world,scene.camera,scene.hud,scene.chart,scene.dash,scene.lens,scene.ui]:node.free()
 scene.free()

func infantry_transition():
 var troop=unit(81,"rifle",98.5,101.5,.2)
 troop.resize(29)
 troop[28]="stand"
 var deck=Vector2i(98,100)
 vis.decks[deck]=0
 for frame in 31:vis.update(troop,.016,frame*.016)
 var rig=vis.objs[81]
 var c=rig.model.clips
 if not is_equal_approx(rig.root.position.y,.72) or rig.pose!=int(c.low):
  fail("Standing orders must kneel on the bridge deck")
 var low_tip=vis.muzzle({"from":81,"k":"rifle","x":98.5,"y":101.5})
 troop[16]=5
 troop[5]=1.7
 vis.update(troop,.016,.50)
 var shot_tip=vis.muzzle({"from":81,"k":"rifle","x":98.5,"y":101.5})
 if rig.pose!=int(c.lowFire) or not is_equal_approx(rig.yaw,1.7) or low_tip.is_equal_approx(shot_tip):
  fail("A new shot must turn and use the firing pose socket")
 vis.decks.erase(deck)
 troop[3]=99.5
 troop[10]=.7
 troop[11]=1
 vis.update(troop,.12,.62)
 if not rig.root.position.is_equal_approx(Vector3(99.5,0.,101.5)) or rig.pose<int(c.run) or rig.pose>=int(c.run)+int(c.strides):
  fail("Moving infantry must step off the deck and use the run cycle")
 vis.remove(81)

func batched_infantry_transition():
 var batch=preload("res://crowd.gd").new(vis)
 world.add_child(batch)
 vis.crowd=batch
 var stand=unit(82,"rifle",98.5,101.5,.2,-.1,0.,-1)
 stand.resize(29)
 stand[28]="stand"
 var deck=Vector2i(98,100)
 vis.change_deck(deck,0)
 if not batch.plot(stand,stand,stand,0.,1.,0.):
  fail("Infantry did not enter the batch")
  return
 var rig=vis.objs[82]
 var c=rig.model.clips
 var f={"from":82,"k":"rifle","x":98.5,"y":101.5,"angle":.2}
 batch.advance(3.)
 vis.muzzle(f)
 if rig.pose!=int(c.low) or not is_equal_approx(rig.root.position.y,.72):
  fail("A batched soldier must kneel at deck height")
 var shot=stand.duplicate()
 shot[16]=4
 batch.plot(shot,stand,shot,3.,4.,.4)
 batch.advance(3.5)
 vis.muzzle(f)
 if rig.pose!=int(c.low):fail("A future shot must not change the muzzle before its frame")
 batch.advance(4.)
 var raised=vis.muzzle(f)
 if rig.pose!=int(c.lowFire):fail("A batched kneeling shot must use its low firing socket")
 vis.change_deck(deck,-1)
 batch.plot(shot,stand,shot,3.,4.,.4)
 var ground=vis.muzzle(f)
 if not is_equal_approx(raised.y-ground.y,.72) or rig.shots!=1:
  fail("An unchanged batched row must follow demolition without counting the shot again")
 # A batched soldier that dies shows its fall at once, never a bare card,
 # even while the death tick is still ahead of the screen.
 vis.retire({"from":82,"k":"rifle","t":1e9,"seat":0})
 if rig.sprite.layers==0 or rig.sprite.material_override==null or rig.pose!=int(c.fall):
  fail("A batched soldier that dies must show its first fall frame at once")
 vis.advance_remains(0)
 if rig.sprite.material_override==null:fail("A death still ahead must keep the fall frame")
 vis.remains.erase(rig)
 vis.bury(rig)
 vis.crowd=null
 batch.queue_free()

func look_at_field(x,y,zoom=1.632):
 var center=Vector3(x,0.,y)
 camera.size=900./(28.28427*zoom)
 camera.position=center+Vector3(1.,.81649658,1.)*190
 camera.look_at(center)

func settle(frames=3):
 for j in frames:await process_frame

func snap(name):
 if out=="" or DisplayServer.get_name()=="headless":return
 await process_frame
 await process_frame
 root.get_texture().get_image().save_png(out+"/fx-"+name+".png")

# Step the effect clock to a time and draw that frame.
func at_time(t):
 vis.fx.set_clock(t)
 vis.fx.advance(0.)

func check_paths():
 var fx=vis.fx
 var a=Vector3(2.,.9,1.)
 var b=Vector3(9.,.52,4.)
 for k in ["tank","lightTank","heavyTank","destroyer","atGun","bradley","lav","aa","humvee","rifle","mg","sniper","rocket","jet","strikeDrone","ship","coastal","guard","bunker"]:
  var style=fx.look(k)
  if fx.indirect(style) or fx.apex(style,a,b)!=0.:fail(k+" direct fire arcs ("+style+")")
  for t in [.25,.5,.75]:
   if not fx.point(a,b,t,style).is_equal_approx(a.lerp(b,t)):fail(k+" leaves the straight line")
 if fx.look("tank")!="sabot" or fx.look("arty")!="artillery" or fx.look("mlrs")!="mlrs" or fx.look("bomber")!="bomb":fail("weapon looks")
 if fx.look("ship",true)!="aam" or fx.look("ship")!="naval" or fx.look("sam")!="sam" or fx.look("sub")!="torpedo":fail("air and naval looks")
 for k in ["arty","mortar","mlrs"]:
  var style=fx.look(k)
  var mid=fx.point(a,b,.5,style)
  if mid.y<=a.y+.5:fail(k+" indirect fire does not arc")
  if not fx.point(a,b,0.,style).is_equal_approx(a) or not fx.point(a,b,1.,style).is_equal_approx(b):fail(k+" arc ends")
 var drop=[]
 for t in [0.,.25,.5,.75,1.]:drop.append(fx.point(Vector3(0,2.5,0),Vector3(3,.1,0),t,"bomb"))
 for j in range(1,drop.size()):
  if drop[j].y>=drop[j-1].y or drop[j].x<=drop[j-1].x:fail("bomb does not fall forward")
 var start=fx.point(a,b,.06,"breach")
 var top=fx.point(a,b,.5,"breach")
 var low=fx.point(a,b,.85,"breach")
 if start.y<=a.y or top.y<=start.y or low.y>=top.y:fail("submarine missile path")

func tank_scene():
 look_at_field(101.5,100.5)
 var bearing=atan2(2.,6.)
 var tank=unit(1,"tank",100.,100.,bearing,bearing)
 var foe=unit(2,"tank",106.,102.,PI+bearing,PI+bearing)
 foe[2]=1
 for j in 3:
  vis.update(tank,.1,j*.1)
  vis.update(foe,.1,j*.1)
  await settle(1)
 var tip=vis.muzzle({"x":100.,"y":100.,"k":"tank","from":1,"angle":bearing})
 var rig=vis.objs[1]
 var barrel=rig.parts[rig.model.keys.find("barrel")]
 if tip.distance_to(barrel.global_position)>rig.model.tip[0]*1.2:fail("tank muzzle is not at the barrel")
 at_time(10.)
 var shot=vis.fx.fire(tip,Vector3(106.,.52,102.),"tank",{"born":10.,"launcher":vis.launcher_length({"from":1})})[0]
 if vis.fx.where(shot)[0].distance_to(tip)>.001:fail("tank round does not start at the muzzle")
 for t in [10.01,10.03]:
  at_time(t)
  var w=vis.fx.where(shot)
  var line=tip.lerp(shot.b,clampf((t-10.)/shot.flight,0.,1.))
  if w[0].distance_to(line)>.001:fail("tank round off its line")
  if absf(w[1].normalized().dot((shot.b-tip).normalized()))<.999:fail("tank round does not point along its line")
 at_time(10.05)
 await snap("tank-shot")
 at_time(10.17)
 await snap("tank-hit")
 at_time(11.)
 vis.remove(1)
 vis.remove(2)

func artillery_scene():
 look_at_field(104.,101.5,1.3)
 var bearing=atan2(4.,9.)
 var gun=unit(3,"arty",100.,100.,bearing,bearing)
 vis.update(gun,.1,0.)
 var flat=vis.muzzle({"x":100.,"y":100.,"k":"arty","from":3,"angle":bearing})
 # A shot raises the barrel; the next round leaves the raised muzzle.
 gun[16]=5
 for j in 12:
  vis.update(gun,.1,j*.1)
  await settle(1)
 var tip=vis.muzzle({"x":100.,"y":100.,"k":"arty","from":3,"angle":bearing})
 if tip.y<flat.y+.4:fail("artillery barrel does not elevate in action")
 at_time(20.)
 var shell=vis.fx.fire(tip,Vector3(109.,.14,104.),"arty",{"born":20.,"flight":1.2,"launcher":vis.launcher_length({"from":3})})[0]
 var peak=0.
 for t in [20.3,20.6,20.9]:
  at_time(t)
  peak=maxf(peak,vis.fx.where(shell)[0].y)
 if peak<tip.y+1.:fail("artillery shell does not lob")
 at_time(20.08)
 await snap("artillery-fire")
 at_time(20.55)
 print("DBG shell ",vis.fx.where(shell)[0]," node ",shell.node.visible if shell.node else null," tip ",tip, " pos ", shell.node.global_position if shell.node else null)
 await snap("artillery-arc")
 vis.fx.blast(Vector3(109.,0,104.),"arty",21.2)
 at_time(21.35)
 await snap("artillery-impact")
 at_time(25.)
 vis.remove(3)

func bomb_scene():
 look_at_field(102.,100.,1.3)
 var plane=unit(4,"bomber",100.,100.,0.)
 plane[11]=1
 for j in 4:
  vis.update(plane,.1,j*.1)
  await settle(1)
 var tip=vis.muzzle({"x":100.,"y":100.,"k":"bomber","from":4,"angle":0.,"sky":true})
 if tip.y<1.:fail("bomb release is not at the aircraft")
 at_time(30.)
 var bomb=vis.fx.fire(tip,Vector3(103.,.14,100.),"bomber",{"born":30.,"flight":.8,"launcher":vis.launcher_length({"from":4})})[0]
 at_time(30.35)
 var w=vis.fx.where(bomb)
 if w[1].y>=0.:fail("bomb is not falling")
 await snap("bomb-fall")
 vis.fx.blast(Vector3(103.,0,100.),"bomber",30.8)
 at_time(30.95)
 await snap("bomb-impact")
 at_time(35.)
 vis.remove(4)

func mixed_scene():
 look_at_field(103.,101.,1.3)
 var shooters=[[5,"bradley",98.,99.],[6,"rifle",99.,103.],[7,"rocket",100.,104.],[8,"mlrs",97.,101.],[9,"sam",98.,97.],[10,"mg",100.,102.]]
 for s in shooters:
  var bearing=atan2(101.-s[3],107.-s[2])
  for j in 3:vis.update(unit(s[0],s[1],s[2],s[3],bearing,bearing),.1,j*.1)
 await settle(2)
 at_time(40.)
 for s in shooters:
  var bearing=atan2(101.-s[3],107.-s[2])
  var tip=vis.muzzle({"x":s[2],"y":s[3],"k":s[1],"from":s[0],"angle":bearing})
  var air=s[1]=="sam"
  var target=Vector3(108.,3.,99.) if air else Vector3(107.,.52,101.)
  var flight=1.1 if s[1]=="mlrs" else 0.
  vis.fx.fire(tip,target,s[1],{"born":40.,"to_air":air,"flight":flight,"launcher":vis.launcher_length({"from":s[0]})})
 at_time(40.04)
 await snap("mixed-early")
 at_time(40.3)
 await snap("mixed-mid")
 at_time(45.)
 for s in shooters:vis.remove(s[0])

# Flame weapons fire a short burst of wide, slow jets from the nozzle.
func flame_scene():
 look_at_field(102.,101.,2.)
 if vis.fx.look("flamer")!="flame" or vis.fx.look("flameTank")!="flame_heavy":fail("flame looks")
 var shooters=[[20,"flameTank",99.,99.5],[21,"flamer",100.,102.5]]
 for s in shooters:
  var bearing=atan2(101.-s[3],103.5-s[2])
  for j in 3:vis.update(unit(s[0],s[1],s[2],s[3],bearing,bearing),.1,j*.1)
 await settle(2)
 at_time(70.)
 for s in shooters:
  var bearing=atan2(101.-s[3],103.5-s[2])
  var tip=vis.muzzle({"x":s[2],"y":s[3],"k":s[1],"from":s[0],"angle":bearing})
  if Vector2(tip.x-s[2],tip.z-s[3]).length()<.2:fail(s[1]+" flame leaves the hull center")
  var jets=vis.fx.fire(tip,Vector3(103.5,.52,101.),s[1],{"born":70.})
  if jets.size()<6:fail(s[1]+" fires a single jet")
  for r in jets:
   if r.a.distance_to(tip)>.001:fail(s[1]+" jet does not start at the nozzle")
 at_time(70.16)
 await snap("flame-stream")
 at_time(70.42)
 await snap("flame-hit")
 at_time(75.)
 for s in shooters:vis.remove(s[0])

# Aircraft fire from their hardpoints, ships from their guns, submarines
# launch torpedoes at the waterline.
func air_sea_scene():
 look_at_field(103.,101.,1.3)
 var shooters=[[12,"jet",98.,98.,true],[13,"apache",100.,96.,true],[14,"ship",97.,104.,false],[15,"sub",101.,106.,false]]
 for s in shooters:
  var bearing=atan2(101.-s[3],107.-s[2])
  var u=unit(s[0],s[1],s[2],s[3],bearing,bearing)
  if s[4]:u[11]=1
  for j in 4:vis.update(u,.1,j*.1)
  if not s[4] and vis.objs[s[0]].has("shadow"):fail(s[1]+" draws a ground shadow over water")
  if s[1]=="ship":
   u[3]+=.4
   vis.update(u,.1,.4)
   var rig=vis.objs[s[0]]
   if not rig.has("trail") or not rig.trail.emitting:fail("A moving ship has no wake")
   vis.throttle=true
   u[3]+=.4
   vis.update(u,.1,.5)
   if rig.has("trail") and rig.trail.emitting:fail("Wake keeps emitting after the effects budget changes")
   vis.throttle=false
 await settle(2)
 at_time(60.)
 for s in shooters:
  var bearing=atan2(101.-s[3],107.-s[2])
  var tip=vis.muzzle({"x":s[2],"y":s[3],"k":s[1],"from":s[0],"angle":bearing,"sky":s[4]})
  if s[4] and tip.y<1.:fail(s[1]+" fires from the ground")
  for tick in [0,1]:vis.fx.fire(tip,Vector3(107.,.52,101.),s[1],{"born":60.+tick*.35,"tick":tick,"launcher":vis.launcher_length({"from":s[0]})})
 at_time(60.12)
 await snap("airsea-early")
 at_time(60.5)
 await snap("airsea-mid")
 at_time(65.)
 for s in shooters:vis.remove(s[0])

func check_submarine_impact():
 var aim=Vector3(107.,0.,101.)
 var shot=vis.fx.fire(Vector3(101.,.2,106.),aim,"missileSub",{"born":65.,"flight":1.})[0]
 if shot.style!="breach" or shot.hit:fail("A submarine missile must wait for its confirmed impact")
 var before=vis.fx.flashes.size()
 vis.fx.blast(aim,"missileSub",66.)
 if vis.fx.flashes.size()<=before:fail("The confirmed submarine missile impact has no explosion")
 at_time(69.)

# Phase is in simulation ticks after the launch order (doors 0-16, slow rise,
# ignition near 40, then the accelerating climb), as in visuals.gd.
func silo_scene():
 look_at_field(97.5,97.5,.8)
 var heights=[]
 var clock=50.
 for phase in range(0,90):
  var u=unit(11,"silo",100.,100.,0.,0.,float(phase))
  clock+=.1
  vis.fx.set_clock(clock)
  vis.update(u,.1,clock)
  vis.fx.advance(0.)
  var rig=vis.objs[11]
  var rocket=rig.parts[rig.model.keys.find("missile")]
  heights.append(rocket.global_position.y if rocket.visible else -999.)
  if phase in [8,24,36,43,48,54,60,66,74,86]:await snap("silo-%02d"%phase)
 for p in [44,50,56,62]:
  if heights[p]<=heights[p-4]:fail("missile does not climb at %d"%p)
 if heights[60]-heights[56]<=heights[48]-heights[44]:fail("missile does not accelerate")
 # Incoming warhead: the last seconds before the announced impact.
 var strike={"from":11,"i":0,"x":100.,"y":100.,"end":300.,"radius":16}
 var low=INF
 for left in [30.,22.,14.,8.,3.]:
  vis.fx.set_clock(clock)
  vis.update_strikes([strike],300.-left)
  vis.fx.advance(0.)
  clock+=.1
  var rv=vis.incoming.get(11)
  if not rv:
   fail("no incoming warhead at %d ticks"%left)
   continue
  if rv.global_position.y>=low:fail("warhead does not descend")
  low=rv.global_position.y
  if left in [22.,8.]:
   look_at_field(100.,100.,.8)
   await snap("strike-%02d"%int(left))
 vis.update_strikes([],301.)
 # The detonation: one public event for the whole strike.
 vis.fx.detonate(Vector3(100.,0.,100.),clock)
 vis.fx.set_clock(clock+.3)
 vis.fx.advance(0.)
 await snap("nuke-03")
 vis.fx.set_clock(clock+2.)
 vis.fx.advance(0.)
 await snap("nuke-20")
 vis.fx.set_clock(clock+6.)
 vis.fx.advance(0.)
 await snap("nuke-60")
