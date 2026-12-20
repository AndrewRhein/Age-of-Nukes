extends SceneTree

func _init():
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
 print("Pass: 60 Hz motion, angle wrap, repeated ticks and pause in both clock modes")
 quit(0)
