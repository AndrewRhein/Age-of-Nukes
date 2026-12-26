extends SceneTree

class WorldRigs:
 var objs={1:true,2:true}
 func remove(id):objs.erase(id)

func _init():
 if not check_projectiles():
  printerr("Projectile timing, path or class failed")
  quit(4)
  return
 print("Pass: shell paths, mortar and artillery arcs, missiles and torpedoes")
 var clock=preload("res://motion.gd").new()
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
 for child in [field.world,field.camera,field.hud,field.chart,field.dash,field.lens,field.ui]:child.free()
 field.free()
 return initial and panned and latest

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
 for k in ["tank","arty","mortar","mlrs","sub","missileSub","sam","rifle","bradley"]:
  var style=rounds.look(k)
  var flight=rounds.duration(style,a.distance_to(b),.9 if rounds.indirect(style) else 0.)
  if flight<=0.:return false
  if not rounds.point(a,b,0.,style).is_equal_approx(a):return false
  if not rounds.point(a,b,1.,style).is_equal_approx(b):return false
  var mid=rounds.point(a,b,.5,style)
  if k in ["tank","sub","rifle","bradley"] and not mid.is_equal_approx(a.lerp(b,.5)):return false
  if rounds.indirect(style) and mid.y<=a.y:return false
  if k=="missileSub":
   var start=rounds.point(a,b,.06,style)
   var descent=rounds.point(a,b,.85,style)
   if start.x!=a.x or start.y<=a.y or mid.y<=start.y or descent.y>=mid.y or descent.y<=b.y:return false
 return true
