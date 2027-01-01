extends SceneTree
# Soldiers thrown by a blast: survivors rise, land and get up in both draw
# paths, the dead fly, bounce, slide and lie still, a line of dead never
# drops in unison, and landings share a small dust budget.
const Thrown=preload("res://thrown.gd")
var failures=0
func check(ok,why):
 if not ok:
  failures+=1
  printerr("ERROR: "+why)
func _init():run.call_deferred()
func row(id,x,y):return [id,"rifle",0,x,y,0.,0.,80,100,0,0.,0,false,false,0,"idle",-100,0,0]
func run():
 # The arc itself.
 check(Thrown.loft(0.,.1)==0. and Thrown.loft(2.,0.)==0.,"Someone not thrown left the ground")
 check(is_equal_approx(Thrown.loft(2.,Thrown.AIR*.5),2.),"Apex is not the power")
 check(Thrown.loft(2.,Thrown.AIR+Thrown.HOP*.5)>.1 and Thrown.loft(2.,.5)==0.,"No bounce, or he never lands")
 check(Thrown.pack(11.,0.)==11. and int(Thrown.pack(11.,1.5))%64==11 and int(Thrown.pack(11.,1.5))/64==48,"Height does not survive packing")
 for p in [.5,1.,3.]:check(absf(fmod(Thrown.roll(Thrown.turns(p,3),1.),TAU))<.001,"He lands askew")
 # The crowd's shader must fly the same path.
 var code=FileAccess.get_file_as_string("res://march.gdshaderinc")
 check(code.contains("(u-.32)/.08") and Thrown.AIR==.32 and Thrown.HOP==.08,"Shader bounce differs")
 check(code.contains(".56*power") and is_equal_approx(Thrown.BOUNCE*4.,.56) and Thrown.PIVOT==.42,"Shader height differs")
 # Thrown dead: lands where the match said, and stays down.
 var d=Thrown.plan(7,0.,[2.,-1.,1.2],24)
 var end=Thrown.settle(d)
 check(is_equal_approx(Thrown.height(d,d.time*.5),1.2),"Thrown body misses its apex")
 check(is_equal_approx(Thrown.travel(d,end),1.) and Thrown.height(d,end)==0.,"Thrown body does not come to rest at its mark")
 var last=0.
 for i in 40:
  var at=Thrown.travel(d,end*i/39.)
  check(at>=last-.0001,"Thrown body flies back")
  last=at
 var ways={}
 for id in 24:
  var q=Thrown.plan(100+id,0.,null,24)
  ways[[q.mirror,q.delay,q.pace,snappedf(q.yaw,.01)]]=true
 check(ways.size()>=12,"A line of dead drops in unison: "+str(ways.size()))
 # The real thing.
 var stage=Node3D.new()
 root.add_child(stage)
 var vis=preload("res://visuals.gd").new(stage)
 var terrain=PackedByteArray()
 terrain.resize(208*208)
 terrain.fill(200)
 vis.battlefield({"players":[{"civ":1}],"stress":false,"init":true,"terrain":Marshalls.raw_to_base64(terrain),"nodes":[]})
 vis.observe_surge([],[[1,10,32],[2,10,32,1.5],[3,10,32,null]])
 check(vis.surge_reactions[1].z==0. and vis.surge_reactions[2].z==1.5 and vis.surge_reactions[3].z==0.,"Power was not read")
 var N=200
 for id in range(1,N+1):vis.update(row(id,40.+id%20*.5,40.+id/20*.5),0.,0.)
 var rig=vis.objs[2]
 check(rig.has("sprite") and rig.model.get("marine",false),"No soldier to throw")
 if failures:
  quit(1)
  return
 var rest=rig.sprite.transform
 var show=func(tick):
  vis.surge_tick=tick
  for id in [1,2]:vis.update_soldier(vis.objs[id],row(id,40.,40.),0,0.,0)
 show.call(13.5)
 check(rig.sprite.position.y>1. and is_zero_approx(vis.objs[1].sprite.position.y),"Survivor does not leave the ground")
 check(rig.shadow.global_position.y<.1,"Shadow left the ground")
 show.call(33.)
 check(rig.sprite.transform.is_equal_approx(rest),"Survivor is not back on his feet")
 # The batched crowd carries the same height and somersault to its shader.
 var crowd=preload("res://crowd.gd").new(vis)
 stage.add_child(crowd)
 for id in [1,2]:
  crowd.adopt(vis.objs[id],row(id,40.,40.),vis.unit_defs.rifle)
  var r=row(id,40.,40.)
  check(crowd.plot(r,r,r,12.,13.,0.),"Crowd refused a soldier")
  var p=vis.objs[id].place
  var data=p.sheet.customs[p.sheet.slot(p.spot)]
  check(p.pose_mode==5 and p.frame.origin.z==(Thrown.pack(11.,1.5) if id==2 else 11.) and (data.a<0.)==(id==2),"Crowd row lost the throw")
  crowd.release(vis.objs[id])
  vis.unit_layers(vis.objs[id],1)
 # Dust once per landing, never more than the budget in a frame.
 var puffs=vis.fx.puffs.size()
 vis.advance_remains(17.5)
 var one=vis.fx.puffs.size()-puffs
 vis.advance_remains(17.6)
 check(one>0 and vis.fx.puffs.size()-puffs==one,"Landing dust repeats or is missing")
 vis.surge_reactions.clear()
 puffs=vis.fx.puffs.size()
 var from=vis.objs[2].root.position
 for id in range(1,N+1):
  vis.retire({"from":id,"k":"rifle","t":40,"seat":0,"boom":true,"throw":[1.5,0.,1.]} if id%2==0 else {"from":id,"k":"rifle","t":40,"seat":0,"boom":true})
 check(vis.remains.size()==vis.REMAINS,"Remains are not bounded: "+str(vis.remains.size()))
 var body=vis.remains.filter(func(r):return r.fling.power>0.)[0]
 var start=body.root.position
 vis.advance_remains(40.+body.fling.time*5.)
 check(body.sprite.position.y>.5 and body.root.position.x>start.x+.3,"Dead soldier does not fly")
 var poses={}
 for r in vis.remains:
  if r.fling.power==0.:poses[[r.pose,r.yaw,r.fling.mirror]]=true
 check(poses.size()>8,"Dead soldiers fall alike: "+str(poses.size()))
 vis.advance_remains(40.+body.fling.time*10.+.5)
 var dust=vis.fx.puffs.size()-puffs
 check(dust>0 and dust<=Thrown.PUFFS*2,"Landing dust is not capped: "+str(dust))
 vis.advance_remains(40.+Thrown.settle(body.fling)*10.+1.)
 check(body.root.position.is_equal_approx(start+Vector3(1.5,0.,0.)) and is_zero_approx(Basis(body.sprite.basis.orthonormalized()).y.x),"Dead soldier did not come to rest")
 var clock=Time.get_ticks_usec()
 for i in 20:vis.advance_remains(41.+i*.3)
 print("Bodies ",vis.remains.size(),": ",(Time.get_ticks_usec()-clock)/20," us a frame while falling")
 vis.advance_remains(200.)
 check(vis.remains.is_empty(),"Bodies were not cleared")
 stage.queue_free()
 await process_frame
 if not failures:print("Pass: thrown survivors, flying dead, varied falls, landing dust and bounded bodies")
 quit(mini(failures,1))
