extends SceneTree

func _init():
 call_deferred("test")

func test():
 var scene=Node3D.new()
 root.add_child(scene)
 var vis=preload("res://visuals.gd").new(scene)
 vis.roster=[{"civ":0}]
 var tested=0
 for k in vis.db.catalog:
  var m=vis.db.catalog[k]
  if k=="operator" and (m.get("source","")!="us-drone-op" or m.get("texture","")!="operator" or not m.get("kit",false)):
   printerr("Missing FPV controller rig")
   quit(39)
   return
  if not m.get("kit",false):continue
  tested+=1
  var id=1000+tested
  var u=[id,k,0,42.,41.,.42,-1.23,100,100,0,.3,1,false,false,0,"move",-100,[],[]]
  vis.update(u,.016,.3,true)
  var rig=vis.objs[id]
  if vis.db.types[k].get("b",false):
   var completed=rig.body.scale
   u[9]=maxi(1,int(vis.db.types[k].time*10))
   vis.update(u,.016,.32,true)
   if not rig.body.scale.is_equal_approx(completed) or (m.get("flat",false) and not rig.sprite.material_override.get_shader_parameter("blueprint")):
    printerr("Distorted or unmarked plan ",k)
    quit(40)
    return
   u[9]=0
   vis.update(u,.016,.34,true)
   if k=="field" and not rig.sprite.material_override.get_shader_parameter("projected_ground"):
    quit(41)
    return
   var limit=(4 if k=="gate" else vis.db.types[k].size)+.001
   if k=="gate" and (m.footprint[0]!=1 or m.footprint[1]!=4):
    quit(42)
    return
   if maxf(m.footprint[0],m.footprint[1])>limit:
    printerr("Outside footprint ",k)
    quit(11)
    return
   if m.has("variants"):
    for index in m.variants.size():
     u[14]=index
     vis.update(u,.016,.35,true)
     if rig.frame!=int(m.variants[index].slot):
      printerr("Missing tile frame ",k)
      quit(12)
      return
   if not k in ["field","pipe","bridge","road","runway"] and not m.has("ruin"):
    printerr("Missing debris frame ",k)
    quit(34)
    return
   if k in ["oil","refinery","depot","market","dock","university","power","hospital","office","camp","academy","garage","mill","works","flak"]:
    if not m.source.ends_with("-rts") or maxf(m.footprint[0],m.footprint[1])<limit-.01:
     printerr("Standalone model or footprint missing ",k)
     quit(35)
     return
  if k=="fpv":
   u[14]=1.65
   vis.update(u,.1,.4,true)
   var blade=rig.parts[1]
   var hub=blade.position
   var bearing=blade.rotation.y
   u[14]=.55
   u[5]=1.3
   vis.update(u,.1,.5)
   if rig.body.rotation.z>-.35 or rig.body.rotation.x<.1 or rig.body.position.y>1. or blade.position!=hub or blade.rotation.y==bearing:
    printerr("Missing drone dive, bank or rotor motion")
    quit(33)
    return
  if k in ["fighter","jet"]:
   if rig.jets.size()!=(2 if k=="fighter" else 1):
    quit(15)
    return
   u[5]=1.7
   vis.update(u,.05,.35)
   if absf(rig.body.rotation.x)<.01 or not rig.jets[0].visible or rig.jets[0].position.x>=0:
    printerr("Missing bank or exhaust ",k)
    quit(16)
    return
   var port=rig.parts[m.keys.find("stabL")]
   var starboard=rig.parts[m.keys.find("stabR")]
   var hinge=port.position
   if hinge.z>=0 or starboard.position.z<=0 or rig.body.rotation.x<=0 or port.rotation.z<=0 or starboard.rotation.z>=0:
    printerr("Incorrect bank or differential stabilators ",k)
    quit(18)
    return
   u[5]=-.4
   for j in 4:vis.update(u,.04,.39+j*.04)
   if port.rotation.z>=0 or starboard.rotation.z<=0 or port.position!=hinge:
    printerr("Bank reversal or hinge drift ",k)
    quit(19)
    return
   u[14]=.96
   for j in 14:vis.update(u,.05,.56+j*.05)
   if rig.gear<.99 or rig.body.position.y>.3 or rig.body.rotation.z<.07 or maxf(port.rotation.z,starboard.rotation.z)>=0:
    printerr("Approach flare or gear missing ",k)
    quit(20)
    return
   u[14]=0
   u[13]=true
   u[11]=0
   for j in 12:vis.update(u,.05,1.26+.05*j)
   if rig.gear<.99 or rig.jets[0].visible or absf(rig.body.rotation.x)>.02:
    printerr("Landing fails to settle ",k)
    quit(17)
    return
   if absf(port.rotation.z)+absf(starboard.rotation.z)>.02:
    printerr("Tail controls failed to return to neutral ",k)
    quit(21)
    return
   u[14]=-.9
   u[11]=1
   for j in 5:vis.update(u,.05,1.86+.05*j)
   if rig.body.rotation.z<.05 or rig.body.position.y>.01 or rig.gear<.99:
    printerr("Runway rotation failed ",k)
    quit(22)
    return
   u[13]=false
   u[14]=0
   vis.update(u,.05,2.11)
   if rig.body.position.y<.1 or rig.body.position.y>1. or rig.gear>=1.:
    printerr("Liftoff failed ",k)
    quit(23)
    return
  if m.turret:
   var part=rig.parts[int(m.tipPart)]
   var shot={"x":42.,"y":41.,"k":k,"from":id}
   var before=vis.muzzle(shot)
   var direction=Vector3(cos(u[6]),0.,sin(u[6]))
   if part.global_basis.x.normalized().dot(direction)<.999:
    printerr("Mount does not track ",k)
    quit(1)
    return
   u[16]=5
   vis.update(u,.001,.301,true)
   var kick=(before-vis.muzzle(shot)).dot(direction)
   if m.keys.has("barrel") and kick<m.recoil*.95:
    printerr("Recoil missing ",k)
    quit(2)
    return
   vis.update(u,.3,.601,true)
   if before.distance_to(vis.muzzle(shot))>.0001:
    printerr("Barrel did not return ",k)
    quit(3)
    return
  if vis.db.types[k].get("b",false):
   if m.has("ruin"):
    vis.retire({"from":id,"t":0,"seat":0,"k":k})
    vis.advance_remains(3)
    if rig.body.scale.y>=1. or rig.scorched:
     printerr("Missing collapse phase ",k)
     quit(36)
     return
    vis.advance_remains(6)
    if vis.objs.has(id) or not rig.scorched or not rig.sprite.material_override or rig.shadow.visible:
     printerr("Missing rubble ",k)
     quit(13)
     return
    vis.advance_remains(230)
    if vis.remains.is_empty():
     quit(42)
     return
    vis.advance_remains(610)
    if not vis.remains.is_empty():
     quit(14)
     return
    continue
  if m.get("marine",false):
   var walk=rig.frame
   u[16]=5
   vis.update(u,.016,.32,true)
   if walk==rig.frame or rig.frame<10*m.dirs:
    printerr("Missing Marine firing frame ",k)
    quit(4)
    return
   u.resize(29)
   u[28]="stand"
   u[11]=0
   vis.update(u,.35,.7,true)
   vis.update(u,.32,1.02,true)
   var shot={"x":42.,"y":41.,"k":k,"from":id}
   var low=vis.muzzle(shot)
   if rig.pose!=int(m.clips.low) or low.y>m.tip[1]-.1:
    printerr("Kneeling weapon socket missing ",k)
    quit(6)
    return
   u[16]=15
   vis.update(u,.016,1.036,true)
   if rig.pose!=int(m.clips.lowFire) or low.distance_to(vis.muzzle(shot))<.01:
    printerr("Kneeling recoil missing ",k)
    quit(7)
    return
  if m.get("marine",false) or k in vis.ARMOR:
   vis.retire({"from":id,"t":9,"seat":0,"k":k})
   vis.advance_remains(12)
   if vis.objs.has(id) or vis.remains.is_empty():
    printerr("Death lifecycle failed ",k)
    quit(8)
    return
   if m.get("marine",false) and rig.pose<=int(m.clips.fall) or k in vis.ARMOR and not rig.scorched:
    printerr("Death animation failed ",k)
    quit(9)
    return
   vis.advance_remains(65)
   if not vis.remains.is_empty():
    printerr("Wreck still active ",k)
    quit(10)
    return
  vis.remove(id)
 print("Validated shared models, aim, recoil and infantry poses for ",tested," roles")
 quit(0 if tested==83 else 5)
