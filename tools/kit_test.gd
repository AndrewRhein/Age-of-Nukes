extends SceneTree

func _init():
 call_deferred("test")

func test():
 var scene=Node3D.new()
 root.add_child(scene)
 var vis=preload("res://visuals.gd").new(scene)
 vis.roster=[{"civ":1}] # a nation that draws the shared set
 var tested=0
 # Project the damage sockets back onto each finished portrait. Catch
 # smoke over empty pixels, including open gates and alternate city lots.
 var images={}
 var surfaces=0
 for k in vis.db.types:
  var d=vis.db.types[k]
  if not d.get("b",false) or d.get("surface",false) or k=="field":continue
  var model=vis.db.catalog[k]
  for tile in model.get("skins",model.get("variants",[model])):
   if tile.get("fire",[]).size()!=2:
    printerr("Missing fire seats ",k)
    quit(60)
    return
   var slot=int(tile.get("slot",model.portrait))
   # Building-standard frames live in their own sheets; live meshes keep a raster in the shared atlas.
   var key=tile.get("texture","shared")
   if not images.has(key):
    vis.sheet(key,0,1,1,0,.5)
    images[key]=vis.textures[key].get_image()
   var image=images[key]
   var cols=int(tile.get("cols",16))
   var size=image.get_width()/cols
   var points=[]
   for xyz in tile.fire:
    var p=Vector3(xyz[0],xyz[1],xyz[2])
    var uv=Vector2(.5,tile.anchor)+Vector2(.707107*(p.x-p.z),.353553*(p.x+p.z)-.866025*p.y)/tile.span
    var pixel=Vector2i(uv*size)+Vector2i(slot%cols,int(slot/cols))*size
    if p.y<=0 or not Rect2(0,0,1,1).has_point(uv) or image.get_pixelv(pixel).a<.95:
     printerr("Unsupported fire seat ",k," ",slot," ",p)
     quit(61)
     return
    points.append(uv)
   if points[0].distance_to(points[1])<.12:
    printerr("Overlapping fire seats ",k," ",slot)
    quit(62)
    return
   surfaces+=1
 print("Checked visible damage surfaces on ",surfaces," building frames")
 var soldiers={"rifle":"us-marine","mg":"us-m250","rocket":"us-javelin","manpad":"ua-stinger",
  "sniper":"ru-svd","special":"us-seal","scout":"ph-scout","medic":"us-medic",
  "engineer":"de-breacher","mortar":"fi-mortar","operator":"us-drone-op"}
 for role in soldiers:
  var data=vis.db.catalog[role]
  var atlas=vis.textures.get(data.texture)
  if data.source!=soldiers[role] or not atlas or atlas.get_width()*data.poses!=atlas.get_height()*data.dirs:
   printerr("Bad infantry atlas ",role)
   quit(43)
   return
 var counts={"home":8,"flats":6,"office":8,"market":1}
 for role in counts:
  var data=vis.db.catalog[role]
  var lot_size=vis.db.types[role].size
  var seen={}
  for j in 256:
   var tile=vis.lot(data,10+j%16*lot_size,10+floori(j/16.)*lot_size)
   seen[tile.source]=true
   if absf(maxf(tile.footprint[0],tile.footprint[1])-lot_size)>.001 or not tile.has("ruin"):
    printerr("Bad lot ",tile.source)
    quit(44)
    return
  if seen.size()!=counts[role]:
   printerr("Unreachable variations ",role," ",seen.size())
   quit(45)
   return
 # A site first seen halfway through work must survive destruction without
 # showing the finished mesh. A horizontal gate leaves horizontal debris.
 # Finished gates fold their sprite onto solid towers (and shut leaves, and the
 # heavy gate's portal) so units in the four-tile opening draw in front of the
 # far tower and under no floor. Frame = turn + 2*open + 4*heavy.
 for frame in 8:
  var g=[906+frame,"gate",0,60.+frame*6.,60.,0.,0.,100,100,0,0,0,false,false,frame,"",-100,[],[]]
  vis.update(g,0.,1.,true)
  var mat=vis.objs[906+frame].sprite.material_override
  var want=2+(1 if frame&4 else 0)+(0 if frame&2 else 1)
  var lo=mat.get_shader_parameter("box_lo")
  var hi=mat.get_shader_parameter("box_hi")
  if vis.objs[906+frame].sprite.mesh!=vis.fine_quad or mat.get_shader_parameter("boxes")!=want or lo.size()!=want:
   printerr("Gate frame ",frame," lacks its solid boxes")
   quit(63)
   return
  # The towers sit on the outer tiles only: their inner faces are two tiles from the centre.
  var span=float(vis.objs[906+frame].tile.span)
  var inner=minf(absf(lo[0].z if frame%2==0 else lo[0].x),absf(hi[0].z if frame%2==0 else hi[0].x))*span
  if absf(inner-2.)>.001:
   printerr("Gate frame ",frame," tower starts at ",inner," tiles")
   quit(64)
   return
 for k in ["airport","gate"]:
  var site=[905,k,0,53.,55.,0.,0.,70,100,vis.db.types[k].time*5.,0,0,false,false,1,"",-100,[],[]]
  vis.update(site,0.,1.,true)
  var build=vis.objs[905]
  var tile=build.model.variants[1] if k=="gate" else build.model
  if build.get("work",-1)!=tile.work[1].slot:
   printerr("Wrong site on first sight ",k)
   quit(59)
   return
  vis.retire({"from":905,"t":10,"seat":0,"k":k})
  vis.advance_remains(16)
  var debris=tile.ruin
  # The burning shell stands on its lot; rubble with no later stage lies flat.
  var material=vis.frame_sheet(debris,0,vis.depth_lot(k,build.model,1 if k=="gate" else 0)) if tile.has("ruin2") else vis.ruin_sheet(debris,0)
  if not build.parts.is_empty() or build.sprite.material_override!=material:
   printerr("Wrong debris after construction loss ",k)
   quit(60)
   return
  vis.advance_remains(920)
 # Building frames carry the solid lot their pixels take depth from; troops
 # stand on a point. Gates take their depth from stand-in tower boxes instead.
 for probe in [[9906,"hq",0,Vector2(2.3,2.3)],[9907,"gate",0,Vector2.ZERO],[9908,"gate",1,Vector2.ZERO],[9909,"rifle",0,Vector2.ZERO]]:
  var built=[probe[0],probe[1],0,30.,30.,0.,0.,100,100,0,.3,0,false,false,probe[2],"",-100,[],[]]
  vis.update(built,0.,1.,true)
  var lot=vis.objs[probe[0]].sprite.material_override.get_shader_parameter("lot")
  if lot.distance_to(probe[3])>.06:
   printerr("Wrong depth lot ",probe[1]," ",lot)
   quit(73)
   return
  vis.remove(probe[0])
 var incoming=[{"from":121,"i":0,"x":83.,"y":69.,"end":150.}]
 # The warhead appears REENTRY ticks before impact, high in the sky, and
 # its nose (the node origin) comes down on the announced point.
 vis.update_strikes(incoming,150.-vis.REENTRY-1.)
 if not vis.incoming.is_empty():quit(46);return
 vis.update_strikes(incoming,150.-vis.REENTRY+4.)
 var missile=vis.incoming[121]
 var first=missile.position.y
 if first<20.:
  printerr("Warhead starts too low")
  quit(47)
  return
 vis.update_strikes([],149.999)
 var tip=missile.position
 if first<=missile.position.y or tip.distance_to(Vector3(83.,0.,69.))>.01:
  printerr("Descent missed the impact point")
  quit(47)
  return
 vis.update_strikes([],150.)
 if not vis.incoming.is_empty():quit(48);return
 for k in ["trade","cargo"]:
  if not vis.db.catalog.has(k) or not vis.db.catalog[k].get("kit",false):
   printerr("Missing dedicated freight role ",k)
   quit(52)
   return
 if vis.db.catalog.trade.portrait==vis.db.catalog.cargo.portrait:
  quit(53)
  return
 for k in vis.db.catalog:
  var m=vis.db.catalog[k]
  if k=="operator" and (m.get("source","")!="us-drone-op" or m.get("texture","")!="operator" or not m.get("kit",false)):
   printerr("Missing FPV controller rig")
   quit(39)
   return
  if not m.get("kit",false):continue
  # Map art such as the oil field has no game type: check its sheet instead of spawning it.
  # Animals, dens and the shared commander figures are sheets drawn for something else.
  if m.get("neutral",false):
   for s in m.skins:
    if not ResourceLoader.exists("res://art/"+s.texture+".png"):
     printerr("Missing neutral or commander sheet ",s.texture)
     quit(61)
     return
   continue
  if not vis.db.types.has(k):
   if k!="oilfield" or not m.get("flat",false) or not ResourceLoader.exists("res://art/buildings/"+str(m.texture).substr(2)+".png"):
    printerr("Unexpected catalog entry without a type ",k)
    quit(61)
    return
   continue
  tested+=1
  var id=1000+tested
  var u=[id,k,0,42.,41.,.42,-1.23,100,100,0,.3,1,false,false,0,"move",-100,[],[]]
  vis.update(u,.016,.3,true)
  var rig=vis.objs[id]
  # Every aircraft sits on one size ladder; the shared catalog entry stays untouched.
  if vis.AIR_LENGTH.has(k) and (not is_equal_approx(rig.model.s,vis.air_size(k)/maxf(m.footprint[0],m.footprint[1])) or m.s!=1.):
   printerr("Incorrect aircraft scale or modified source kit ",k)
   quit(49)
   return
  if vis.db.types[k].get("b",false):
   var completed=rig.body.scale
   u[9]=maxi(1,int(vis.db.types[k].time*10))
   vis.update(u,.016,.32,true)
   if not rig.body.scale.is_equal_approx(completed) or (m.get("flat",false) and not rig.sprite.material_override.get_shader_parameter("blueprint")):
    printerr("Distorted or unmarked plan ",k)
    quit(40)
    return
   var def=vis.db.types[k]
   if not def.get("surface",false) and k!="field":
    var total=u[9]
    var seen_slots={}
    var tile=rig.model.variants[0] if m.has("variants") else rig.model
    for fraction in [.9,.5,.1]:
     u[9]=roundi(total*fraction)
     vis.update(u,.016,.33,true)
     var stage=tile.work[seen_slots.size()]
     var slot=int(stage.slot)
     if rig.get("work",-1)!=slot or seen_slots.has(slot) or not is_equal_approx(rig.sprite.scale.x,stage.span) or rig.sprite.material_override.get_shader_parameter("sheet")!=vis.textures[stage.texture]:
      printerr("Wrong construction stage ",k," ",fraction)
      quit(53)
      return
     seen_slots[slot]=true
     var mat=rig.sprite.material_override
     vis.update(u,0.,30.,true)
     if rig.sprite.material_override!=mat or rig.parts.any(func(part):return part.visible):
      printerr("Unchanged construction site moved or exposed finished parts ",k)
      quit(54)
      return
    if absf(rig.shadow.position.x)+rig.shadow.scale.x*.5>def.get("span",def.size)*.5+.001 or absf(rig.shadow.position.z)+rig.shadow.scale.z*.5>(6 if k=="gate" else def.size)*.5+.001:
     printerr("Shadow outside lot ",k)
     quit(55)
     return
   u[9]=0
   vis.update(u,.016,.34,true)
   if rig.has("work") or (m.get("flat",false) and rig.sprite.material_override.get_shader_parameter("crops" if k=="field" else "sheet")!=vis.textures[rig.model.texture]) or (not m.get("flat",false) and (rig.has("sprite") or not rig.parts[0].visible)):
    printerr("Temporary art left on completed building ",k)
    quit(56)
    return
   if not def.get("surface",false) and k!="field":
    var frames=m.get("variants",[rig.model])
    # Only an airfield turns with its heading; it is checked facing east here
    # and in all four directions below.
    if k=="airport":
     for turn in 4:
      u[5]=turn*PI*.5
      vis.update(u,.016,.35,true)
      var fire=Vector3(m.fire[0][0],m.fire[0][1],m.fire[0][2]).rotated(Vector3.UP,-turn*PI*.5)
      if vis.damage_point(rig,turn,0).distance_to(Vector3(u[3],0.,u[4])+fire)>.01:
       printerr("Airfield fire off its hangar, direction ",turn)
       quit(63)
       return
     u[5]=0.
    for frame in frames.size():
     u[14]=frame
     vis.update(u,.016,.35,true)
     var point=frames[frame].fire[0]
     var expected=Vector3(u[3]+point[0],point[1],u[4]+point[2])
     if not vis.damage_point(rig,u[14],0).is_equal_approx(expected):
      printerr("Damage point misplaced ",k," ",frame)
      quit(63)
      return
     var surface=rig.sprite if m.get("flat",false) else rig.parts[m.keys.find("pad" if m.keys.has("pad") else "body")]
     var clean=surface.material_override
     for hp in [65,64,42,41,25,24,100]:
      u[7]=hp
      vis.update(u,.016,.35,true)
      var level=3 if hp<25 else 2 if hp<42 else 1 if hp<65 else 0
      var material=surface.material_override
      if rig.get("damage",0)!=level or (material==clean)!=(level==0):
       printerr("Wrong building damage or repair ",k," ",hp)
       quit(64)
       return
      if level:
       var spot=material.get_shader_parameter("break_a")
       var other=material.get_shader_parameter("break_b")
       if not spot or spot.z<=0 or (other!=null and other.z>0)!=(hp<25 and def.size>=3):
        printerr("Wrong damage sites ",k," ",hp)
        quit(65)
        return
       # Animated buildings change frame over time; hold the clock for them.
       vis.update(u,0.,.35 if frames[frame].has("anim") else 1.,true)
       if surface.material_override!=material:
        printerr("Damage material changed at constant health ",k)
        quit(66)
        return
    u[14]=0
    vis.update(u,.016,.36,true)
    if rig.model.has("anim"):
     var still=rig.frame
     vis.update(u,.016,.36+1./float(rig.model.anim.fps),true)
     if rig.frame==still or rig.frame<int(rig.model.anim.start) or rig.frame>=int(rig.model.anim.start)+int(rig.model.anim.count):
      printerr("Building animation does not advance ",k)
      quit(67)
      return
   if m.turret:
    # A full turn sweeps a disk centered on the mount, not the lot center.
    for part in rig.parts:
     if part==rig.parts[0]:continue
     var offset=maxf(absf(part.position.x),absf(part.position.z))
     for v in part.mesh.get_faces():
      if offset+Vector2(v.x,v.z).length()>def.size*.5+.001:
       printerr("Mount extends past lot ",k)
       quit(57)
       return
   if k=="field" and rig.sprite.material_override.shader!=preload("res://farmland.gdshader"):
    quit(41)
    return
   var limit=(6 if k=="gate" else vis.db.types[k].size)+.001
   if k=="gate" and (m.footprint[0]!=1 or m.footprint[1]!=6):
    quit(42)
    return
   if k=="airport":
    limit=vis.db.types[k].span+.001
    if m.source!="building-standard/airport" or m.footprint[0]<10.9 or m.footprint[1]>3.001 or rig.body.position.x!=0 or m.hangar_mouth[0]>-2.4 or m.runway_end[0]<5.:
     printerr("Misaligned airfield")
     quit(49)
     return
    # Twelve live door leaves, shut at 0 and slid into the pylon pockets at 1.
    var leaves=m.keys.filter(func(key):return key.begins_with("door"))
    if leaves.size()!=12 or not m.has("doors"):
     printerr("Airfield doors missing")
     quit(70)
     return
    var probe=u.duplicate()
    for state in [0.,1.,0.]:
     probe[14]=state
     vis.update(probe,.016,.4,true)
     for key in leaves:
      var z=rig.parts[m.keys.find(key)].position.z
      if absf(z-float(m.doors[key])*state)>.001 or absf(float(m.doors[key]))>1.5:
       printerr("Airfield door leaf misplaced ",key," ",state)
       quit(71)
       return
    if absf(float(m.doors.doorN0))<1.1 or float(m.doors.doorN0)*float(m.doors.doorS0)>=0.:
     printerr("Airfield doors do not part at the centre")
     quit(71)
     return
   if k=="silo" and (m.source!="building-standard/silo" or m.travel<1.2 or m.missileHeight<5.):
    quit(50)
    return
   if maxf(m.footprint[0],m.footprint[1])>limit:
    printerr("Outside footprint ",k)
    quit(11)
    return
   if m.has("variants"):
    for index in m.variants.size():
     u[14]=index
     vis.update(u,.016,.35,true)
     if k=="gate" and not is_equal_approx(absf(rig.shadow.rotation.y),PI*.5 if index%2 else 0.):
      printerr("Wrong gate shadow axis ",index)
      quit(58)
      return
     if rig.frame!=int(m.variants[index].slot):
      printerr("Missing tile frame ",k)
      quit(12)
      return
     if k=="road":
      # Every road piece fills exactly its plate, so neighbours meet edge to edge.
      var stretch=rig.sprite.scale/m.variants[index].span
      if not stretch.is_equal_approx(Vector3.ONE):
       printerr("Road piece no longer fills its plate ",index)
       quit(12)
       return
   if not k in ["field","pipe","bridge","road","runway"] and not m.has("ruin"):
    printerr("Missing debris frame ",k)
    quit(34)
    return
   if k in ["oil","refinery","university","hospital","camp","academy","garage","mill","works","flak"]:
    if not m.source.begins_with("building-standard/") or maxf(m.footprint[0],m.footprint[1])<limit-.01:
     printerr("Standalone model or footprint missing ",k)
     quit(35)
     return
  if vis.db.types[k].get("sea",false) and not vis.db.types[k].get("buoy",false):
   var factor=1.155 if k=="cargo" else 1.30 if k=="fishing" else 1.20
   if not is_equal_approx(rig.body.scale.x,m.s*factor) or not is_equal_approx(rig.length,maxf(m.footprint[0],m.footprint[1])*m.s*factor) or vis.naval_ring_radius(rig.length)*2./28.284<rig.length*.499:
    printerr("Incorrect scaled naval rig or selection ring ",k)
    quit(70)
    return
  # Warships and boats from the naval model set ride on the waterline at RTS ship scale.
  if vis.db.types[k].get("sea",false) and not k in ["cargo","sub","seaMine"]:
   var hull_box=rig.parts[0].get_aabb()
   if m.get("source","")=="kit" or hull_box.end.y<=0 or (hull_box.position.y>.001 and not vis.db.types[k].get("sub",false)) or hull_box.size.x<2.5 or hull_box.size.x>8.:
    printerr("Vessel off the waterline or outside ship scale ",k," ",hull_box)
    quit(70)
    return
  if k in ["trade","cargo"]:
   if m.turret or m.tip or m.keys!=["body","freight"] or rig.parts.size()!=2:
    printerr("Unexpected freight rig ",k)
    quit(54)
    return
   var hull=rig.parts[0]
   var load_mesh=rig.parts[1]
   var bounds=hull.get_aabb().merge(load_mesh.get_aabb())
   if k=="trade" and (absf(bounds.position.y)>.002 or bounds.position.z<-.42 or bounds.end.z>.42 or bounds.size.x<3.1 or bounds.size.x>3.25):
    printerr("Truck outside its lane, off the road or at the wrong scale")
    quit(55)
    return
   if k=="cargo" and (bounds.position.y>=0 or bounds.end.y<=0 or bounds.size.x<4. or bounds.size.x>5.5 or not is_equal_approx(rig.body.scale.x,vis.CARGO_SCALE*m.s)):
    printerr("Vessel misses waterline or exceeds ship scale")
    quit(56)
    return
   # The model viewer uses a short snapshot. Only the owner receives
   # the live load. Reuse the same rig across pickups and deliveries.
   if not load_mesh.visible:
    quit(57)
    return
   u.resize(35)
   u[15]="trade"
   for manifest in [{"load":0},{"load":15},{"load":0},null]:
    u[34]=manifest
    vis.update(u,.016,.32,true)
    if not hull.visible or load_mesh.visible!=(manifest==null or manifest.load>0):
     printerr("Incorrect freight visibility ",k," ",manifest)
     quit(58)
     return
    if k=="trade":
     var cab=hull.get_aabb()
     var empty=not load_mesh.visible
     var center=cab.get_center().x+hull.position.x if empty else hull.position.x
     var length=cab.size.x if empty else m.footprint[0]
     if cab.size.x>=bounds.size.x*.6 or load_mesh.get_aabb().position.y>.005 or absf(center)>.001 or not is_equal_approx(rig.shadow.scale.x,length):
      printerr("Detached trailer, cab centering or shadow failed ",manifest)
      quit(58)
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
  if vis.db.types[k].get("facility","")=="airport" and vis.db.types[k].get("air",false):
   u[13]=true
   vis.update(u,.05,.31,true)
   for mesh in rig.parts:
    var box=mesh.get_aabb()
    for edge in [box.position.z,box.end.z]:
     if absf(mesh.position.z+edge)*rig.body.scale.z>1.18:
      printerr("Wing clips the new hangar ",k)
      quit(52)
      return
   u[13]=false
   vis.update(u,.05,.32,true)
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
   if rig.body.rotation.z<.05 or absf(rig.body.position.y-vis.db.catalog.airport.hangar_mouth[1])>.01 or rig.gear<.99:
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
   # Indirect fire raises the gun or pod in action instead of returning flat.
   if k in vis.ELEVATE:
    if vis.muzzle(shot).y<before.y+.1:
     printerr("Gun not raised in action ",k)
     quit(3)
     return
   elif before.distance_to(vis.muzzle(shot))>.0001:
    printerr("Barrel did not return ",k)
    quit(3)
    return
  if vis.db.types[k].get("b",false):
   if m.has("ruin"):
    vis.retire({"from":id,"t":0,"seat":0,"k":k})
    # The ruin stands at full height in the first frame: it never sinks away
    # and never rises from the ground.
    var lot_height=rig.root.position.y
    vis.advance_remains(0)
    if rig.body.scale.y!=1. or rig.root.position.y!=lot_height or not rig.scorched:
     printerr("Building moved as it became a ruin ",k)
     quit(36)
     return
    vis.advance_remains(6)
    if vis.objs.has(id) or not rig.scorched or not rig.sprite.material_override or rig.shadow.visible:
     printerr("Missing rubble ",k)
     quit(13)
     return
    if rig.get("wreck",0)!=1:
     printerr("Missing fresh wreck ",k)
     quit(37)
     return
    vis.advance_remains(230)
    if vis.remains.is_empty():
     quit(42)
     return
    # Settled rubble lies flat in its baked projection so it never hides
    # anything behind it, and it lays a scar of beaten ground on the lot.
    var settled=vis.ruin_sheet(rig.tile.get("ruin2",rig.tile.get("ruin",m.get("ruin"))),0)
    if rig.get("wreck",0)!=(2 if rig.tile.has("ruin2") else 1) or rig.sprite.material_override!=settled or not settled.get_shader_parameter("projected_ground"):
     printerr("Missing settled wreck ",k)
     quit(38)
     return
    if vis.scars.is_empty() or vis.scars.back().at.distance_to(Vector2(rig.root.position.x,rig.root.position.z))>.01:
     printerr("Missing ground scar ",k)
     quit(70)
     return
    vis.advance_remains(610)
    if vis.remains.is_empty():
     printerr("Rubble cleared too soon ",k)
     quit(71)
     return
    vis.advance_remains(910)
    if not vis.remains.is_empty():
     quit(14)
     return
    if vis.scars.filter(func(s):return s.fade<0.).size()>vis.SCAR_CAP:
     printerr("Ground scars past their cap")
     quit(72)
     return
    continue
  if m.get("marine",false) and m.clips.has("work") and not m.clips.has("chop"):
   # A hand-to-hand soldier walks, stands, and swings once per hit.
   var c=m.clips
   for check in [[1,-100,c.run,c.work],[0,-100,c.idle,c.idle+1],[0,50,c.work,c.fall]]:
    u[11]=check[0]
    u[16]=check[1]
    vis.update(u,.016,.4,true)
    if check[1]==-100:vis.update(u,1.,1.4,true)
    if rig.pose<int(check[2]) or rig.pose>=int(check[3]):
     printerr("Melee pose out of its clip ",k," ",check," ",rig.pose)
     quit(71)
     return
   u[16]=-100
  elif m.get("marine",false) and m.clips.has("work"):
   # The worker walks, walks loaded, swings at work and stands; it never aims.
   var c=m.clips
   var checks=[[1,false,c.run,c.carry],[1,true,c.carry,c.work],[2,false,c.work,c.fall],[0,false,c.idle,c.idle+1]]
   for check in checks:
    u[11]=check[0]
    u[12]=check[1]
    vis.update(u,.016,.4,true)
    if rig.pose<int(check[2]) or rig.pose>=int(check[3]):
     printerr("Worker pose out of its clip ",check," ",rig.pose)
     quit(71)
     return
   # Each job swings its own tool: build/repair hammer, timber axe, steel pick, food hoe.
   u.resize(29)
   u[11]=2
   u[12]=false
   for job in [["build",-1,"work"],["gather",1,"chop"],["gather",2,"mine"],["gather",0,"farm"],["return",1,"work"]]:
    u[15]=job[0]
    u[26]=job[1]
    vis.update(u,.016,.5,true)
    var clip_start=int(c[job[2]])
    if rig.pose<clip_start or rig.pose>=clip_start+int(c.workFrames):
     printerr("Worker tool clip wrong for ",job," ",rig.pose)
     quit(73)
     return
   # A blow in a fight plays the hammer swing.
   u[11]=0
   u[15]="attack"
   u[16]=50
   vis.update(u,.016,.6,true)
   if rig.pose<int(c.work) or rig.pose>=int(c.work)+int(c.workFrames):
    printerr("Worker attack swing missing ",rig.pose)
    quit(74)
    return
   u[16]=-100
   u[15]="move"
  elif m.get("marine",false) and m.clips.has("sniff"):
   # The scout dog gallops and stands or sniffs; it has no weapon pose.
   var c=m.clips
   u[11]=1
   vis.update(u,.016,.4,true)
   if rig.pose<int(c.run) or rig.pose>=int(c.run)+int(c.strides):
    printerr("Dog gallop out of its clip ",rig.pose)
    quit(75)
    return
   u[11]=0
   var seen={}
   for j in 40:
    vis.update(u,.1,1.+j*.3,true)
    seen[rig.pose>=int(c.sniff)]=true
    if rig.pose>=int(c.fall):
     printerr("Dog idle pose wrong ",rig.pose)
     quit(76)
     return
   if seen.size()<2:
    printerr("Dog never stands and sniffs")
    quit(77)
    return
  elif k in ["president","prophet","invoker"]:
   if not m.get("marine",false) or m.tip or not m.tips.is_empty() or m.dirs!=24 or rig.pose<m.clips.run or rig.pose>=m.clips.aim:
    printerr("Missing unarmed hero stride or unexpected weapon")
    quit(78)
    return
  elif m.get("marine",false):
   if k=="mortar" and (absf(m.tip[1]-.498)>.01 or absf(m.tip[0]-.142)>.01):
    printerr("Misaligned mortar tube")
    quit(51)
    return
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
   if rig.pose!=int(m.clips.low) or (k!="mortar" and low.y>m.tip[1]-.1):
    printerr("Kneeling weapon socket missing ",k)
    quit(6)
    return
   u[16]=15
   vis.update(u,.016,1.036,true)
   if rig.pose!=int(m.clips.lowFire) or (k!="mortar" and low.distance_to(vis.muzzle(shot))<.01):
    printerr("Kneeling recoil missing ",k)
    quit(7)
    return
  if k in ["tank","lav","ship","cargo"]:
   # Pulling away squats the hull, raises dust or a wake, and the hull settles when it stops.
   var start=u[3]
   for j in 8:
    u[3]=start+.02*j*j
    vis.update(u,1./30.,5.+j/30.,false)
   var sea=vis.db.types[k].get("sea",false)
   var moving=rig.has("trail") and rig.trail.emitting and (not rig.has("shadow") if sea else rig.body.rotation.z>.002)
   if not moving:
    printerr("Missing hull squat or trail ",k," ",rig.body.rotation.z)
    quit(68)
    return
   for j in 90:vis.update(u,1./30.,6.+j/30.,false)
   if rig.trail.emitting or (not sea and absf(rig.body.rotation.z)>.002):
    printerr("Hull did not settle ",k)
    quit(69)
    return
  # Every mobile unit dies its own way: infantry fall, vehicles blow up and
  # leave a burnt, smoking wreck, aircraft fall to a crash, ships sink.
  var def=vis.db.types[k]
  if m.get("marine",false) or (m.get("kit",false) and not def.get("b",false)):
   var sky=def.get("air",false)
   if sky:
    u[13]=false
    u[14]=2. if k=="fpv" else 0
    vis.update(u,.05,3.,true)
   var start=rig.root.position
   var high=rig.body.position.y
   # Earlier deaths may have filled the smoke to its cap.
   vis.fx.puffs.clear()
   var smoke=0
   vis.retire({"from":id,"t":9,"seat":0,"k":k,"sky":sky})
   vis.advance_remains(12)
   if vis.objs.has(id) or vis.remains.is_empty() or vis.remains.back()!=rig:
    printerr("Death lifecycle failed ",k)
    quit(8)
    return
   var dies=rig.get("dies","")
   var want="infantry" if m.get("marine",false) else "sea" if def.get("sea",false) else ("heli" if m.keys.has("rotor") else "drone" if k in vis.DRONES else "air") if sky else "vehicle"
   if dies!=want:
    printerr("Wrong death for ",k,": ",dies)
    quit(9)
    return
   if dies=="infantry" and rig.pose<=int(m.clips.fall) or dies=="vehicle" and not rig.scorched:
    printerr("Death animation failed ",k)
    quit(9)
    return
   if dies in vis.FALL:
    # Out of control it falls, keeps going and trails smoke.
    if rig.body.position.y>=high-.01 or not rig.scorched or vis.fx.puffs.size()<=smoke or dies=="air" and rig.root.position.distance_to(start)<.3:
     printerr("Aircraft does not fall ",k," ",rig.body.position.y," ",high)
     quit(73)
     return
    if dies=="heli" and absf(angle_difference(rig.body.rotation.y,-rig.yaw))<.2:
     printerr("Helicopter does not spin ",k)
     quit(74)
     return
    var landed=vis.fx.puffs.size()
    vis.advance_remains(9+int(ceil(rig.fall*10.))+3)
    if not rig.get("crashed",false) or rig.body.position.y>(.05 if dies!="air" else .25*float(rig.length)) or dies=="air" and rig.body.rotation.z>-.9 or vis.fx.puffs.size()<=landed:
     printerr("Aircraft does not crash ",k)
     quit(75)
     return
   if dies=="sea":
    vis.advance_remains(9+int(rig.sink*5.))
    if rig.body.position.y>=rig.afloat-.1 or absf(rig.body.rotation.x)<.1:
     printerr("Ship does not list and sink ",k)
     quit(76)
     return
   if dies=="vehicle":
    # The burnt wreck stays and smokes well after the blast.
    vis.advance_remains(9+80)
    if vis.remains.is_empty() or vis.fx.puffs.size()<=smoke:
     printerr("Wreck gone too soon ",k)
     quit(77)
     return
   vis.advance_remains(9+int(ceil(vis.remains_seconds(rig)*10.))+1)
   if not vis.remains.is_empty():
    printerr("Wreck still active ",k)
    quit(10)
    return
  vis.remove(id)
 print("Validated shared models, aim, recoil and infantry poses for ",tested," roles")
 # 107 less two vehicles and seven buildings, plus the hero, the Prophet and the Invoker.
 quit(0 if tested==101 else 5)
