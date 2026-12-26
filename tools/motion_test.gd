extends SceneTree

func _init():
 if not check_projectiles():
  printerr("Projectile timing, path or class failed")
  quit(4)
  return
 print("Pass: shell paths, mortar and artillery arcs, missiles and torpedoes")
 var clock=preload("res://motion.gd").new()
 var models=preload("res://visuals.gd")
 for k in models.AIR_LENGTH:
  var old_size=2.556*pow(models.AIR_LENGTH[k]/19.,.55)
  var plane=k in ["fighter","jet","cas","bomber","heavyBomber","kamikaze","airlift","awacs"]
  if not is_equal_approx(models.air_size(k),old_size*(.85 if plane else 1.)):
   printerr("Unexpected aircraft size ",k)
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
 print("Pass: 60 Hz motion, angle wrap, repeated ticks and pause in both clock modes")
 quit(0)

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
