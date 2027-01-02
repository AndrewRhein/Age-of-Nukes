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
# The step on screen: its ticks, and whether it changed since last asked.
var from_tick=0.
var to_tick=1.
var stepped=true
var start_frame
var end_frame

func reset(net):
 frames.clear()
 start_frame=null
 end_frame=null
 playing=false
 cursor=0.
 prev={}
 following={}
 buffer=2.7 if net else 1.22
 stepped=true

func push(tick,units):
 if frames and tick==frames.back()[0]:
  frames[-1]=[float(tick),units]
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
 # Two samples can share a unit table. Track the actual frame pair so
 # advancing the clock and replacing a same-tick reply still refresh rigs.
 var start=frames.front()
 var end=frames[1] if frames.size()>1 else start
 if not is_same(start,start_frame) or not is_same(end,end_frame):stepped=true
 start_frame=start
 end_frame=end
 prev=start[1]
 following=end[1]
 from_tick=start[0]
 to_tick=end[0]
 weight=clampf((cursor-frames[0][0])/maxf(.001,frames[1][0]-frames[0][0]),0.,1.) if frames.size()>1 else 1.

func sample(u):
 var id=int(u[0])
 var a=prev.get(id)
 var b=following.get(id)
 if a==null or b==null or is_same(a,b):return b if b!=null else u
 var t=weight
 # At rest most snapshots differ only in status information we already
 # read from the newest row. No need for an interpolated copy there.
 if t>=1.:return b
 if a[10]==b[10] and a[3]==b[3] and a[4]==b[4] and a[5]==b[5] and a[6]==b[6] and a[14]==b[14] and (a[16]==b[16] or t>=.99):
  return b
 var pose=b.duplicate()
 pose[3]=lerpf(a[3],b[3],t)
 pose[4]=lerpf(a[4],b[4],t)
 pose[10]=lerpf(a[10],b[10],t)
 # Slot 14 is a discrete tile frame for structures. Only planes use
 # fractional values, and a touchdown should settle from the last sample.
 if a[14]!=b[14] and a[13]==b[13] and a[1] in ["fighter","jet","cas","bomber","heavyBomber","airlift","awacs","lift"]:
  pose[14]=lerpf(a[14],b[14],t)
 pose[5]=lerp_angle(a[5],b[5],t)
 pose[6]=lerp_angle(a[6],b[6],t)
 if a[10]!=b[10] and t<1.:pose[11]=1
 if t<.99:pose[16]=a[16]
 return pose
