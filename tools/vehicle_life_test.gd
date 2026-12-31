extends SceneTree
# Tread marks, exhaust, parked turrets and building sites: drawn only, bounded,
# and clean across pauses, jumps and new maps.
var failures=0
func check(ok,why):
 if not ok:
  failures+=1
  printerr(why)
func row(id,k,x,z,action=0):
 var u=[id,k,0,x,z,0.,0.,900,900,0,0.,action,false,false,0,"idle",-900,[],[],[],0]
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
 var field={"players":[{"civ":1}],"stress":false,"init":true,"terrain":Marshalls.raw_to_base64(terrain),"nodes":[]}
 vis.battlefield(field)
 var crowd=vis.crowd
 var prints=crowd.treads
 var drive=func(tick,far):
  vis.fx.set_clock(tick*.1)
  var a=row(1,"tank",60.+far,60.,1)
  var b=row(1,"tank",60.+far+.08,60.,1)
  crowd.plot(a,a,b,tick,tick+1,tick*.1)
  crowd.advance(tick+.5)
 var still=row(1,"tank",60.,60.)
 crowd.plot(still,still,still,0,1,0.)
 var smoke=vis.fx.puffs.size()
 drive.call(1,0.)
 check(vis.fx.puffs.size()>=smoke+3,"No exhaust when a tank pulls away")
 for i in range(1,60):drive.call(i+1,i*.08)
 var count=prints.node.multimesh.visible_instance_count
 check(count>=8 and count<=11,"Expected a print about every half tile: "+str(count))
 # The same step drawn again adds nothing.
 drive.call(60,59*.08)
 check(prints.node.multimesh.visible_instance_count==count,"A repeated step pressed the ground again")
 # A jump across the map leaves no line between the two places.
 drive.call(61,60.)
 check(prints.node.multimesh.visible_instance_count==count,"A jump drew a track across the map")
 for i in 4200:prints.roll(vis,99,Vector2(20.+i*.6,20.),1.,true,9.)
 check(prints.node.multimesh.visible_instance_count==prints.CAP,"Prints are not bounded")
 check(prints.tracked("bmp2m",true) and not prints.tracked("btr82a",true) and prints.tracked("t90m",false) and not prints.tracked("fr-caesar",false) and not prints.tracked("pantsir-s1",true),"Wrong running gear")
 # Parked, a turret looks around and comes back; the match row stays put.
 var parked=row(2,"tank",70.,60.)
 var saved=parked.duplicate(true)
 var most=0.
 var rest=0
 for t in range(1000,1000+crowd.SCAN_EVERY):
  crowd.plot(parked,parked,parked,t,t+1,t*.1)
  crowd.advance(t+.5)
  crowd.sync(vis.objs[2])
  most=maxf(most,absf(angle_difference(vis.objs[2].gun,parked[6])))
  if absf(vis.objs[2].place.scan1)<.001:rest+=1
 check(most>.45 and most<.9,"Parked turret did not look around: "+str(most))
 check(rest>crowd.SCAN_EVERY/2,"Turret never rests")
 check(parked==saved,"A match row was changed")
 # A shot brings the gun straight back to where the match points it.
 var shot=saved.duplicate(true)
 var at=0
 for t in range(2000,2000+crowd.SCAN_EVERY):
  crowd.plot(parked,parked,parked,t,t+1,t*.1)
  if absf(vis.objs[2].place.scan1)>.3:
   at=t+1
   break
 check(at>0,"No sweep to interrupt")
 shot[16]=at
 crowd.plot(parked,parked,shot,at,at+1,at*.1)
 crowd.plot(shot,shot,shot,at+1,at+2,at*.1)
 crowd.advance(at+2.)
 crowd.sync(vis.objs[2])
 check(absf(angle_difference(vis.objs[2].gun,shot[6]))<.001,"Gun fired off to the side")
 # A site under construction sparks only while its timer runs, then settles.
 var site=func(left,now):
  vis.fx.set_clock(now)
  var u=row(3,"garage",90.,90.)
  u[9]=left
  vis.update(u,.1,now)
 vis.fx.puffs.clear()
 vis.fx.flashes.clear()
 for i in 50:site.call(300.,100.+i*.1)
 check(vis.fx.puffs.is_empty() and vis.fx.flashes.is_empty(),"Work sparks at a site nobody works on")
 for i in 80:site.call(300.-i,105.+i*.1)
 check(not vis.fx.puffs.is_empty() and not vis.fx.flashes.is_empty(),"No sparks at a working site")
 for i in 12:site.call(11.-i,113.+i*.1)
 check(vis.fx.puffs.any(func(q):return q[7]==-3),"No dust when the building is finished")
 var done=vis.fx.puffs.size()
 for i in 30:site.call(0.,115.+i*.1)
 check(vis.fx.puffs.size()==done,"Finished building keeps throwing dust")
 vis.battlefield(field)
 check(vis.crowd.treads!=prints and vis.crowd.treads.node==null,"Prints survived a new map")
 stage.queue_free()
 await process_frame
 if not failures:print("Pass: tread marks, exhaust, scanning turrets, building sites, jumps, bounds and map reset")
 quit(mini(failures,1))
