extends SceneTree
# Idle soldiers follow a passing hero and salute their leader, in the real batch
# renderer. Drawn only: rows from the match are never changed.
var failures=0
func check(ok,why):
 if not ok:
  failures+=1
  printerr(why)

func row(id,k,x,z,seat=0,angle=0.,action=0):
 var u=[id,k,seat,x,z,angle,angle,100,100,0,0.,action,false,false,0,"idle",-900,[],[],[],0]
 u.resize(37)
 u[28]=""
 return u

func _init():run.call_deferred()
func run():
 var stage=Node3D.new()
 root.add_child(stage)
 var vis=preload("res://visuals.gd").new(stage)
 var terrain=PackedByteArray()
 terrain.resize(208*208)
 terrain.fill(200)
 vis.battlefield({"players":[{"civ":1,"heroModel":190},{"civ":1,"heroModel":191}],"stress":false,"init":true,"terrain":Marshalls.raw_to_base64(terrain),"nodes":[]})
 var crowd=vis.crowd
 var own=row(10,"rifle",100.,100.)
 var enemy=row(11,"rifle",100.,101.,1)
 var marching=row(12,"mg",101.,100.,0,0.,1)
 marching[10]=1.
 var kneeling=row(13,"rocket",101.,101.)
 kneeling[28]="stand"
 var firing=row(14,"sniper",99.,101.)
 var gunner=row(15,"mortar",99.,100.)
 var men=[own,enemy,marching,kneeling,firing,gunner]
 var saved=men.map(func(u):return u.duplicate(true))
 var step=func(tick,extra):
  var next={}
  for u in extra:
   var n=u.duplicate(true)
   if int(n[11])==1:n[3]+=.1
   next[int(u[0])]=n
  crowd.watch_heroes(men+extra,next,float(tick+1))
  for u in men+extra:
   if not next.has(int(u[0])) and u!=firing:crowd.plot(u,u,u,tick,tick+1,tick*.1)
   elif u==firing:
    var b=u.duplicate(true)
    b[16]=tick
    crowd.plot(u,u,b,tick,tick+1,tick*.1)
   else:crowd.plot(u,u,next[int(u[0])],tick,tick+1,tick*.1)
  crowd.advance(tick+.5)
 var salutes=func(u):return vis.objs[int(u[0])].place.pose_mode==6
 # Walks past two tiles away for four seconds.
 var seen={}
 for i in 40:
  var hero=row(1,"president",98.5+i*.1,102.,0,0.,1)
  hero[10]=i*.1
  step.call(1000+i,[hero])
  for u in men:
   if salutes.call(u):seen[int(u[0])]=true
  if i==25:
   var c=vis.objs[10].place.clips
   crowd.sync(vis.objs[10])
   check(vis.objs[10].pose==int(c.salute)+1,"Idle soldier is not holding his salute: "+str(vis.objs[10].pose))
   var want=atan2(102.-100.,98.5+2.6-100.)
   check(absf(angle_difference(vis.objs[10].yaw,want))<.35,"Soldier does not look at the hero")
 check(seen.keys()==[10],"Only the idle friendly soldier should salute: "+str(seen.keys()))
 check(not vis.objs[15].place.clips.has("salute"),"Mortar crew left the tube")
 # The hero walks off: the arm comes down and he turns back.
 for i in range(40,75):step.call(1000+i,[])
 check(not vis.objs[10].place.gazing and not salutes.call(own),"Salute never ended")
 crowd.sync(vis.objs[10])
 check(absf(angle_difference(vis.objs[10].yaw,own[5]))<.45,"Soldier kept staring")
 # A hero who stands still is not saluted forever.
 var held=0
 for i in 90:
  step.call(1200+i,[row(1,"president",101.,102.)])
  if i>40 and salutes.call(own):held+=1
 check(held==0,"Saluted a hero who only stands there")
 # The Prophet gets stares, not salutes.
 var stared=false
 for i in 30:
  var prophet=row(2,"prophet",98.5+i*.1,102.,0,0.,1)
  step.call(1400+i,[prophet])
  check(not salutes.call(own),"Saluted the Prophet")
  stared=stared or vis.objs[10].place.gazing
 check(stared,"Nobody looks at the Prophet")
 for i in 40:step.call(1500+i,[])
 # Victory: the winners cheer, the losers don't.
 crowd.jubilant={0:true}
 step.call(1600,[])
 check(vis.objs[10].place.pose_mode==7 and vis.objs[12].place.pose_mode==7,"Winners do not cheer")
 check(vis.objs[11].place.pose_mode!=7 and vis.objs[15].place.pose_mode!=7,"Losers or a gun crew cheered")
 for i in men.size():check(men[i]==saved[i],"A match row was changed")
 stage.queue_free()
 await process_frame
 if not failures:print("Pass: salutes, glances, return to post, enemies, marching, kneeling, firing and gun crews left alone, victory cheer, match rows unchanged")
 quit(mini(failures,1))
