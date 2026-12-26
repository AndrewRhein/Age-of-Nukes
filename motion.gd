extends RefCounted
# One presentation clock for all units. Read snapshots without modifying the
# command state. Equal-tick replies (e.g. a rally order) must not restart motion.
var frames=[]
var cursor=0.0
var prev={}
var following={}
var weight=1.
var playing=false
var buffer=1.22

func reset(net):
 frames.clear()
 playing=false
 cursor=0.
 prev={}
 following={}
 buffer=2.7 if net else 1.22

func push(tick,units):
 if frames and tick==frames.back()[0]:
  frames.back()[1]=units
  return
 if not frames or tick<frames.back()[0] or tick-frames.back()[0]>6:
  frames.clear()
  cursor=tick
  playing=false
 frames.append([float(tick),units])
 while frames.size()>8:frames.pop_front()

func advance(dt,speed,stopped):
 if not frames:return
 var latest=frames.back()[0]
 if stopped:
  cursor=latest
  playing=false
 elif frames.size()>1:
  # Correct clock drift gradually instead of easing towards every fresh sample.
  var delta=latest-cursor
  if not playing and delta>=floor(buffer):playing=true
  if playing:
   var adjust=clampf((delta-buffer+.5)*.07,-.08,.12)
   cursor=clampf(cursor+dt*10.*speed*(1.+adjust),maxf(latest-buffer-2.,frames[0][0]),latest)
 while frames.size()>2 and cursor>=frames[1][0]:frames.pop_front()
 prev=frames.front()[1]
 following=frames[1][1] if frames.size()>1 else prev
 weight=clampf((cursor-frames[0][0])/maxf(.001,frames[1][0]-frames[0][0]),0.,1.) if frames.size()>1 else 1.

func sample(u):
 var id=int(u[0])
 var a=prev.get(id)
 var b=following.get(id)
 if a==null or b==null or is_same(a,b):return b if b!=null else u
 var t=weight
 var pose=b.duplicate()
 for i in [3,4,10]:pose[i]=lerpf(a[i],b[i],t)
 # Slot 14 is a discrete tile frame for structures. Only planes use
 # fractional values, and a touchdown should settle from the last sample.
 if a[14]!=b[14] and a[13]==b[13] and a[1] in ["fighter","jet","cas","bomber","heavyBomber","airlift","awacs","lift"]:
  pose[14]=lerpf(a[14],b[14],t)
 pose[5]=lerp_angle(a[5],b[5],t)
 pose[6]=lerp_angle(a[6],b[6],t)
 if a[10]!=b[10] and t<1.:pose[11]=1
 if t<.99:pose[16]=a[16]
 return pose
