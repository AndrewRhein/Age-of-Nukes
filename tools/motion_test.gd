extends SceneTree

class WorldRigs:
 var objs={1:true,2:true}
 func remove(id):objs.erase(id)

func _init():
 run_checks.call_deferred()

func run_checks():
 if not check_projectiles():
  printerr("Projectile timing, path or class failed")
  quit(4)
  return
 print("Pass: shell paths, mortar and artillery arcs, missiles and torpedoes")
 var scene=Node3D.new()
 root.add_child(scene)
 var fx=preload("res://projectiles.gd").new(scene,null,[null],{}, {})
 var strikes_ok=check_strikes(fx)
 var trails_ok=check_trails(fx,24) and check_trails(fx,1) and check_tracking(fx)
 scene.free()
 if not strikes_ok:printerr("Simultaneous or restarted strike lost its cloud")
 if not trails_ok:printerr("Missile trail broke during descent, tracking, pause or skipped frames")
 if not strikes_ok or not trails_ok:
  quit(5)
  return
 print("Pass: simultaneous strike clouds and continuous missile exhaust")
 var clock=preload("res://motion.gd").new()
 if not check_shared_frames(clock):
  printerr("Shared unit tables changed motion step timing")
  quit(6)
  return
 print("Pass: shared tables, buffered steps, same-tick replacement and rewind")
 var models=preload("res://visuals.gd")
 for k in models.AIR_LENGTH:
  var old_size=2.05*pow(models.AIR_LENGTH[k]/19.,.55)
  var plane=k in ["fighter","jet","cas","bomber","heavyBomber","kamikaze","airlift","awacs"]
  var growth=1.20 if k in ["bomber","heavyBomber"] else 1.15 if plane else 1.
  if not is_equal_approx(models.air_size(k),old_size*(.85 if plane else 1.)*growth):
   printerr("Unexpected aircraft size ",k)
   quit(5)
   return
 if not is_equal_approx(models.PLANE_HEIGHT,6.) or not is_equal_approx(models.plane_height(0.),6.) or not is_equal_approx(models.plane_height(1.),.14) or not is_equal_approx(models.event_display_height({"height":4.8},0.),6.) or not is_equal_approx(models.event_display_height({"height":2.5},0.),2.5):
  printerr("Cruise altitude, touchdown or non-plane visual height changed incorrectly")
  quit(5)
  return
 for online in [false,true]:
  clock.reset(online)
  var last=0.
  for frame in range(180):
   if frame%6==0:
    var t=int(frame/6)
    var yaw=3.13 if t%2==0 else -3.13
    var pose=[1,"tank",0,t*1.,10.,yaw,yaw,10,10,0,t*1.,1,false,false,0,"move",-1]
    clock.push(t,{1:pose})
    clock.push(t,{1:pose})
   clock.advance(1./60.,1.,false)
   var sample=clock.sample([1])
   if absf(sample[5])<3.1 or sample[3]<last or (frame>36 and (sample[3]-last<.12 or sample[3]-last>.21)):
    printerr("Interpolation failure at frame ",frame)
    quit(1)
    return
   last=sample[3]
  clock.advance(.1,1.,true)
  if clock.sample([1])[3]!=29.:
   quit(2)
   return
 # Flight approach should blend. Structure variants must remain discrete.
 for k in ["fighter","gate"]:
  var first=[1,k,0,0.,0.,0.,0.,1,1,0,0.,1,false,false,0.,"move",-1]
  var last=first.duplicate()
  last[14]=1.
  clock.prev={1:first}
  clock.following={1:last}
  clock.weight=.5
  if clock.sample(first)[14]!=(.5 if k=="fighter" else 1.):
   printerr("Visual channel interpolation failed ",k)
   quit(3)
   return
 # An otherwise static snapshot can share the authoritative row even
 # when status changes. Firing and landing transitions still ease on time.
 var still=[1,"tank",0,13.,10.,.3,.7,100,100,0,12.3,0,false,false,0.,"idle",-1]
 var newer=still.duplicate()
 newer[7]=92
 clock.prev={1:still}
 clock.following={1:newer}
 clock.weight=.5
 if not is_same(clock.sample(still),newer):
  printerr("A stationary unit did not reuse its newest pose")
  quit(5)
  return
 newer[16]=20
 var shot=clock.sample(still)
 if shot[16]!=-1 or shot[7]!=92 or newer[16]!=20:
  printerr("Reused pose changed the firing frame")
  quit(6)
  return
 clock.weight=1.
 if not is_same(clock.sample(still),newer):
  printerr("Interpolation did not reach its exact endpoint")
  quit(7)
  return
 if not check_culling():
  printerr("The visible unit cache retained the wrong snapshot or camera region")
  quit(8)
  return
 print("Pass: motion, firing frames, pause and viewport culling")
 quit(0)

func check_culling():
 var field=preload("res://main.gd").new()
 field.vis=WorldRigs.new()
 field.size=Vector2(1280.,720.)
 field.zoom=1.
 var near=[1,"tank",0,20.,20.]
 var far=[2,"boat",1,120.,120.]
 field.focus=Vector2(20.,20.)
 field.units={1:near,2:far}
 field.update_units_in_view()
 var initial=field.units_in_view==[near] and not field.view_dirty and not field.vis.objs.has(2)
 field.focus=Vector2(120.,120.)
 field.view_dirty=true
 field.update_units_in_view()
 var panned=field.units_in_view==[far] and not field.vis.objs.has(1)
 var arrived=[2,"boat",1,121.,122.]
 field.units={2:arrived}
 field.view_dirty=true
 field.update_units_in_view()
 var latest=is_same(field.units_in_view[0],arrived) if field.units_in_view.size()==1 else false
 field.focus=Vector2(20.,20.)
 var plane=[3,"bomber",0,47.5,47.5,0.,0.,100,100,0,0.,1,false,false,0.,"move",-1]
 var hull=plane.duplicate()
 hull[0]=4
 hull[1]="tank"
 field.units={3:plane,4:hull}
 field.view_dirty=true
 field.update_units_in_view()
 var elevated=field.units_in_view==[plane]
 plane[13]=true
 field.update_units_in_view()
 var parked=field.units_in_view.is_empty()
 for child in [field.world,field.camera,field.hud,field.chart,field.dash,field.lens,field.ui]:child.free()
 field.free()
 return initial and panned and latest and elevated and parked

func check_projectiles():
 # Direct fire flies straight from the muzzle; only indirect fire arcs.
 # tools/fx_test.gd covers muzzles, bursts, bombs and the silo launch.
 var rounds=preload("res://projectiles.gd")
 var a=Vector3(2.,.6,1.)
 var b=Vector3(12.,.14,5.)
 for k in ["lightTank","tank","heavyTank","destroyer","atGun"]:
  if rounds.look(k)!="sabot":return false
 for k in ["sam","samSite","manpad"]:
  if rounds.look(k)!="sam":return false
 if rounds.look("rocket")!="rpg" or rounds.look("rifle")!="bullet" or rounds.look("sub")!="torpedo" or rounds.look("missileSub")!="breach":return false
 for k in ["tank","arty","mortar","mlrs","sub","missileSub","sam","rifle","lav"]:
  var style=rounds.look(k)
  var flight=rounds.duration(style,a.distance_to(b),.9 if rounds.indirect(style) else 0.)
  if flight<=0.:return false
  if not rounds.point(a,b,0.,style).is_equal_approx(a):return false
  if not rounds.point(a,b,1.,style).is_equal_approx(b):return false
  var mid=rounds.point(a,b,.5,style)
  if k in ["tank","sub","rifle","lav"] and not mid.is_equal_approx(a.lerp(b,.5)):return false
  if rounds.indirect(style) and mid.y<=a.y:return false
  if k=="missileSub":
   var start=rounds.point(a,b,.06,style)
   var descent=rounds.point(a,b,.85,style)
   if start.x!=a.x or start.y<=a.y or mid.y<=start.y or descent.y>=mid.y or descent.y<=b.y:return false
 return true

func check_strikes(fx):
 var a=Vector3(20,0,20)
 var b=Vector3(120,0,20)
 for center in [a,b]:
  var start=fx.puffs.size()
  fx.detonate(center,15.)
  var cap=false
  for q in fx.puffs.slice(start):
   if q[2]>17.:return false # No shockwave delay measured from the other strike.
   if q[0].y>10. and q[0].distance_to(center+Vector3.UP*12.)<4.:cap=true
  if not cap or fx.flashes.back()[0]!=center+Vector3.UP*3.:return false
 fx.clear()
 fx.detonate(a,15.)
 return not fx.flashes.is_empty()

func check_shared_frames(clock):
 var rows={1:[1]}
 for online in [false,true]:
  clock.reset(online)
  for tick in [10,11,11]:
   clock.push(tick,rows)
   clock.advance(0.,1.,false)
   if not clock.stepped or clock.from_tick!=10 or clock.to_tick!=tick:return false
   clock.stepped=false
   clock.advance(0.,1.,false)
   if clock.stepped:return false
  # A queued sample only becomes a step once it reaches the active pair.
  clock.push(12,rows)
  clock.push(12,rows)
  clock.advance(0.,1.,false)
  if clock.stepped or clock.frames.size()!=3:return false
  clock.advance(0.,1.,true)
  if not clock.stepped or clock.from_tick!=11 or clock.to_tick!=12:return false
  clock.stepped=false
  clock.push(9,rows)
  clock.advance(0.,1.,false)
  if not clock.stepped or clock.from_tick!=9 or clock.to_tick!=9:return false
 return true

func check_trails(fx,frames):
 fx.clear()
 fx.set_clock(0.)
 fx.bodies.slbm=BoxMesh.new()
 var r=fx.fire(Vector3.ZERO,Vector3.RIGHT,"missileSub",{"flight":.7})[0]
 # Isolate the exhaust from launch spray and impact debris.
 r.muzzle=true
 r.hit=false
 for i in range(1,frames+1):
  fx.set_clock(r.flight*(float(i)/frames))
  fx.advance()
  var count=fx.puffs.size()
  fx.advance()
  if fx.puffs.size()!=count:return false
 if fx.rounds or fx.puffs.is_empty():return false
 var high=false
 var last=fx.puffs.front()
 for q in fx.puffs:
  if q[2]<last[2] or q[0].distance_to(last[0])>.08:return false
  if q[0].y>1.6:high=true
  last=q
 return high and last[2]>.95*r.flight and last[0].distance_to(r.b)<.5

func check_tracking(fx):
 fx.clear()
 fx.set_clock(0.)
 fx.bodies.missile=BoxMesh.new()
 var target=[Vector3(10,1,0)]
 fx.locate=func(_id):return target[0]
 var r=fx.fire(Vector3.UP,target[0],"fighter",{"to":1,"flight":1.})[0]
 r.muzzle=true
 fx.advance(.5)
 if fx.puffs.is_empty():return false
 var before=fx.puffs.size()
 var last=fx.puffs.back()[0]
 # The target turns toward the launcher. Continue from the old tail
 # even though the missile is now closer to its muzzle.
 target[0]=Vector3(6,1,2)
 fx.advance(.2)
 return fx.puffs.size()>before and fx.puffs[before][0].distance_to(last)<.08 and fx.puffs.back()[0].z>1.
