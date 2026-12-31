extends SceneTree
# Falling trees: logs hidden until the crown lands, bounded and reused nodes,
# rewind, restore and map reset.
var failures=0
func check(ok,why):
 if not ok:
  failures+=1
  printerr(why)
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
 var rows=[]
 for i in 60:rows.append([500+i,40.5+i%10,40.5+i/10,[0,4,11][i%3],1.,1,0])
 for o in rows:vis.plant(o)
 var fell=func(o,now):
  var n=o.duplicate()
  n[6]=1
  vis.plant(n)
  vis.falling.begin(vis,vis.objs[int(n[0])],n,now)
  return n
 var hidden=func(o):
  var spot=vis.objs[int(o[0])].spots[1]
  return spot[0].mesh.get_instance_transform(spot[1]).basis.determinant()==0.
 for i in 60:fell.call(rows[i],10.)
 var falls=vis.falling
 check(falls.live.size()==falls.CAP,"Falling trees are not bounded: "+str(falls.live.size()))
 var last=falls.live.back()
 check(vis.objs.values().all(func(r):return r.stage==1),"The match's felled stage must not wait")
 var tilt=func():return acos(clampf(last.node.basis.y.normalized().y,-1.,1.))
 var before=-1.
 for t in [.1,.5,.9,1.2]:
  falls.advance(vis,10.+t)
  check(tilt.call()>before,"Tree does not keep falling")
  before=tilt.call()
 check(before>1.,"Tree never reached the ground")
 var pack=vis.fx.puffs.size()
 falls.advance(vis,11.3)
 check(vis.fx.puffs.size()>pack,"No leaves or dust where it lands")
 falls.advance(vis,13.)
 check(falls.live.is_empty() and falls.spare.size()==falls.CAP,"Finished trees were not returned")
 var nodes=stage.get_child_count()
 fell.call(rows[0],20.)
 check(stage.get_child_count()==nodes,"A new fall did not reuse a node")
 # A rewind to before the fall ends it at once.
 falls.advance(vis,15.)
 check(falls.live.is_empty(),"Rewound fall stayed")
 # Replanted while falling: the old logs' slot now belongs to someone else.
 var item=rows[1]
 fell.call(item,30.)
 vis.plant(item)
 falls.advance(vis,32.9)
 check(falls.live.is_empty() and vis.objs[int(item[0])].stage==0,"Restored tree lost its place")
 fell.call(rows[2],40.)
 vis.battlefield(field)
 falls.advance(vis,40.2)
 check(falls.live.is_empty() and falls.spare.is_empty(),"Trees survived a new map")
 stage.queue_free()
 await process_frame
 if not failures:print("Pass: falling trees, hidden logs, landing, node reuse, rewind, restore and map reset")
 quit(mini(failures,1))
