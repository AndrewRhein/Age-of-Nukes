extends SceneTree
# Nations with their own look (tools/bake_nation.mjs): every model they list has
# its art, stands the size of the shared model it replaces, keeps its styles
# reachable, and can be built, damaged, driven and destroyed beside the shared set.

func _init():
 call_deferred("test")

func fail(code,why):
 printerr(why)
 quit(code)

func seats_ok(vis,k,model):
 for tile in model.get("skins",model.get("variants",[model])):
  if tile.get("fire",[]).size()!=2:return "missing fire seats"
  var slot=int(tile.get("slot",model.portrait))
  var key=tile.get("texture",model.shared)
  var image=vis.picture(key).get_image()
  var cols=int(tile.get("cols",16))
  var size=image.get_width()/cols
  for xyz in tile.fire:
   var p=Vector3(xyz[0],xyz[1],xyz[2])
   var uv=Vector2(.5,tile.anchor)+Vector2(.707107*(p.x-p.z),.353553*(p.x+p.z)-.866025*p.y)/tile.span
   var pixel=Vector2i(uv*size)+Vector2i(slot%cols,int(slot/cols))*size
   if p.y<=0 or not Rect2(0,0,1,1).has_point(uv) or image.get_pixelv(pixel).a<.95:return "fire seat off the building"
 return ""

func test():
 var scene=Node3D.new()
 root.add_child(scene)
 var vis=preload("res://visuals.gd").new(scene)
 var shared=vis.meshes.size()
 var found=0
 for civ in vis.db.nations.size():
  if not vis.has_art(civ):
   if vis.model_for("tank",civ)!=vis.db.catalog.tank:return fail(70,"A nation without art lost the shared models")
   continue
  found+=1
  var nation=vis.db.nations[civ][0]
  var own=vis.art_of(civ)
  # A custom civ (civs/README.md) brings as much or as little as its author made.
  var custom=vis.db.civ_keys.has(civ)
  if not custom and vis.meshes.size()<=shared:return fail(71,nation+" loaded no meshes")
  # A nation may bring units only and keep the shared buildings.
  var builds=own.has("hq") and not custom
  if not custom and not vis.textures[own.tank.shared if own.has("tank") else own.rifle.shared]:return fail(72,nation+" has no portraits")
  for k in vis.db.types:
   var d=vis.db.types[k]
   if builds and d.get("b",false) and not d.get("surface",false) and k!="field" and not own.has(k):return fail(73,nation+" has no "+k)
  for k in own:
   var model=own[k]
   var base=vis.db.catalog[k]
   var d=vis.db.types[k]
   for frame in model.get("frames",[]):
    for part in frame:
     if int(part[0])<shared or int(part[0])>=vis.meshes.size():return fail(74,"%s %s points at another nation's mesh"%[nation,k])
   if model.get("skins",[]).size()!=base.get("skins",[]).size():return fail(75,"%s %s has other styles"%[nation,k])
   if d.get("b",false):
    var why=seats_ok(vis,k,model)
    if why!="":return fail(76,"%s %s: %s"%[nation,k,why])
    for i in maxi(1,model.get("skins",[]).size()):
     var tile=model.skins[i] if model.has("skins") else model
     var old=base.skins[i] if base.has("skins") else base
     if absf(maxf(tile.footprint[0],tile.footprint[1])-maxf(old.footprint[0],old.footprint[1]))>.1 or not tile.has("ruin"):return fail(77,"%s %s has a wrong lot"%[nation,tile.source])
   if model.get("marine",false):
    for look in model.get("looks",[model]):
     var sheet=vis.textures.get(look.texture)
     if not sheet or sheet.get_width()*int(model.poses)!=sheet.get_height()*int(model.dirs):return fail(78,"%s %s has a bad sheet"%[nation,k])
    if model.poses!=base.poses or model.clips!=base.clips:return fail(79,"%s %s moves differently"%[nation,k])
   # Custom building sheets use defense_tip instead of a 3D barrel.
   # Verify the actual socket in the live rig below.
   if custom and d.get("b",false) and model.get("flat",false) and base.tip!=null:
    if vis.defense_tip({"tile":model,"frame":0},k)==null:return fail(80,"%s %s lacks a flat firing point"%[nation,k])
   elif (model.tip==null)!=(base.tip==null) and not k in ["sam"]:return fail(80,"%s %s fires from nowhere"%[nation,k])
  # Exercise each original model and its height maps beside the default.
  # unit_models_test.gd covers which ones are chosen in a match.
  vis.studying=true
  vis.roster=[{"civ":civ},{"civ":1}]
  vis.local_seat=0
  var id=900
  for k in vis.db.types:
   var d=vis.db.types[k]
   if d.has("tech") or d.has("line") or d.has("program"):continue
   for seat in 2:
    id+=1
    var u=[id,k,seat,60.+(id%12)*7.,60.+(id/12%12)*7.,.4,.9,30,100,0,1.5,1,false,false,0,"",0,[],[],[],0]
    vis.update(u,.1,1.,true)
    vis.update(u,.1,1.4)
    var rig=vis.objs.get(id)
    if not rig or not rig.get("model"):continue
    var want=own.get(k,vis.db.catalog.get(k)) if seat==0 else vis.db.catalog.get(k)
    # Study mode deliberately previews the chosen hero, rather than the
    # ordinary default or a nation's model. Its initial style is index 0.
    if k=="president":want=vis.presidents[vis.study_skin]
    if want and rig.model.get("source","")!=vis.lot(want,u[3],u[4]).get("source",""):return fail(81,"%s seat %d shows %s"%[k,seat,rig.model.get("source","")])
    if k=="trade":
     var cab=rig.parts[0].get_aabb()
     var trailer=rig.parts[1].get_aabb()
     var full=cab.merge(trailer).size.x
     # A custom cart may carry its goods on top instead of towing a trailer.
     if not custom and (full<3.1 or full>3.25 or cab.size.x>=full*.6 or trailer.position.y>.005):
      return fail(85,nation+" trailer must include its axles and wheels")
     u.resize(36)
     u[15]="idle"
     vis.update(u,.1,1.5)
     if rig.parts[1].visible!=(seat!=0):return fail(85,nation+" exposed a private freight state")
     if seat==0:
      u[15]="trade"
      for load_amount in [15,0]:
       u[34]={"load":load_amount}
       vis.update(u,.1,1.6)
       if rig.parts[1].visible!=(load_amount>0):return fail(85,nation+" trailer did not follow its load")
    if rig.parts and rig.parts[0].material_override is ShaderMaterial and rig.model.has("s") and rig.model.get("kit",false):
     var tops=rig.parts[0].material_override.get_shader_parameter("tops")
     if tops!=vis.textures[rig.model.get("tops","tops")]:return fail(82,k+" reads another nation's height maps")
    var at=vis.muzzle({"k":k,"from":id,"x":u[3],"y":u[4],"angle":.9,"seat":seat})
    if not at.is_finite():return fail(83,k+" has no muzzle")
    if seat==0 and custom and own.has(k) and d.get("b",false) and rig.model.get("flat",false) and vis.db.catalog[k].tip!=null:
     var socket=vis.defense_tip(rig,k)
     if socket==null or socket.y<=0 or not at.is_equal_approx(rig.root.position+socket):
      return fail(83,"%s %s did not fire from its flat defense socket"%[nation,k])
    vis.retire({"from":id,"t":10,"seat":seat,"k":k})
   vis.advance_remains(14)
   vis.advance_remains(70)
  vis.reset()
  print(nation," verified: ",own.size()," own models beside the shared set")
 if not found:return fail(84,"No nation art was baked")
 quit()
