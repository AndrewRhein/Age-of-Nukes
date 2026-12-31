extends RefCounted
const Arrivals=preload("res://sky_arrivals.gd")
# Transient art for server-confirmed casts. Never add targets to the unit list.
const Operations=preload("res://operation_vfx.gd")
var operations=Operations.new()
var aircraft={}
var played={}
var serial=-900000

func reset():
 operations.reset()
 for rig in aircraft.values():
  if is_instance_valid(rig.root):rig.root.queue_free()
 aircraft.clear()
 played.clear()

# Each pass crosses the target in +X. The bombs keep exactly this horizontal
# velocity for 0.6 seconds, accelerating down from the moving bomb bay.
func height_at(t):
 # The three bay releases are at -0.9, -0.6 and -0.3 seconds.
 return Arrivals.pass_height(t,-.95,.2,-2.4,2.5)

func position(e,lane,age):
 var t=age-2.4-(.3 if lane==1 else 0.)
 return Vector3(e.x+t*40./3.,height_at(t),e.y+lane*1.55)

func plane(vis,e,key,lane,age):
 var p=position(e,lane,age)
 if not aircraft.has(key):
  serial-=1
  var u=[serial,"bomber",int(e.i),p.x,p.z,0.,0.,1.,1.,0.,0.,1,0,0,0.,0,0]
  u.resize(48)
  # Keep cinematic planes out of the simulation crowd batches.
  vis.unit_layers(vis.make(u),3)
  vis.update(u,0.,vis.fx.clock,true)
  aircraft[key]=vis.objs[serial]
  vis.objs.erase(serial)
 var rig=aircraft[key]
 rig.root.position=Vector3(p.x,0.,p.z)
 rig.body.position.y=p.y
 var slope=position(e,lane,age+.025).y-position(e,lane,age-.025).y
 rig.body.rotation.z=atan2(slope,.05*40./3.)
 rig.body.rotation.x=lane*(.32*smoothstep(2.9,4.4,age)-.24*(1.-smoothstep(0.,1.4,age)))
 for jet in rig.get("jets",[]):jet.scale.x=1.08+.09*sin(43.*age)

func advance(vis,events,units={}):
 operations.advance(vis.scene,events,vis.fx.clock,units)
 if events.is_empty() and aircraft.is_empty() and played.is_empty():return
 var current={}
 var alive={}
 var fx=vis.fx
 for e in events:
  if e.k in Operations.IDS:continue
  var age=fx.clock-e.t*.1
  var key=str(e.get("id","%d/%d/%s"%[int(e.t),int(e.i),e.k]))
  var dest=Vector3(e.x,.04,e.y)
  if age<0:continue
  current[key]=true
  if not played.has(key):
   played[key]={}
   if age<1.5 and e.k!="raid":
    var origin=dest+Vector3(-1.4,9.,.4) if e.k=="bolt" else dest+Vector3(-2.,1.,.6)
    fx.play_fantasy(e.effect,origin,dest,e.t*.1)
    if e.k=="renew":fx.play_fantasy("sanctuaryVeil",origin,dest,e.t*.1)
    if e.k=="bolt":
     for j in [-1,1]:
      fx.play_fantasy("stormArc",origin+Vector3(j*1.6,1.,.4),dest+Vector3(j*1.2,0.,j*.65),e.t*.1+.12)
  if e.k=="raid" and age<5.3:
   for lane in [-1,1]:
    var id=key+"/"+str(lane)
    alive[id]=true
    plane(vis,e,id,lane,age)
  for hit in e.hits:
   var due=hit.t*.1
   var tag=int(hit.t)*3+int(hit.lane)
   var pt=Vector3(hit.x,.03,hit.y)
   if not played[key].has(tag) and fx.clock>=due-.6:
    played[key][tag]=true
    if fx.clock<due:
     if e.k=="raid":
      var bay=position(e,int(hit.lane),due-.6-e.t*.1)-Vector3.UP*.14
      fx.fire(bay,pt,"bomber",{"flight":.6,"born":due-.6,"seat":int(e.i)})
     elif e.k=="tempest":
      fx.play_fantasy("sunLance",pt+Vector3(-2.,8.,0.),pt,due-.6)
   if fx.clock>=due and not played[key].has(-tag):
    played[key][-tag]=true
    if fx.clock-due<.55:
     if e.k=="bolt":fx.play_fantasy("frostNova",pt+Vector3.UP,pt,due)
     else:fx.blast(pt,"bomber",due)
 for id in aircraft.keys():
  if not alive.has(id):
   if is_instance_valid(aircraft[id].root):aircraft[id].root.queue_free()
   aircraft.erase(id)
 for key in played.keys():
  if not current.has(key):played.erase(key)
