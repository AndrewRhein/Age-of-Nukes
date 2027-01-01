extends RefCounted
const LeaderProfiles=preload("res://leader_profiles.gd")
var db
const Diagonal=preload("res://diagonal.gd")
const Arrivals=preload("res://sky_arrivals.gd")
var diagonals=Diagonal.new()
var meshes=[]
var textures={}
var team_mats=[]
var quad=QuadMesh.new()
# Gates fold their sprite onto solid boxes, so they need vertices inside the quad.
var fine_quad=QuadMesh.new()
var outlines
var shadow_plane=PlaneMesh.new()
# Time spent laying out the rolling ground for this map, for the tests.
var hills_usec=0
var shades=[]
var sheets={}
var scene
var fog
var objs={}
# Finished bridge tiles by cell, with the frame engine/barriers.mjs picked: ground units ride on the deck.
var decks={}
# Only plots the renderer knows about, including remembered sightings.
# Each occupied tile points to the plot, so partial joins need no scene scan.
var farmland={}
var deck_version=0
var remains=[]
# Lasting ground scars where buildings fell, oldest first.
var scars=[]
const SCAR_CAP=64
const RUBBLE_SECONDS=90.
var scar_shader=preload("res://scar.gdshader")
var incoming={}
var study_skin=0
var plume=ShaderMaterial.new()
var fx
var burnt
const ARMOR=["tank","lightTank","heavyTank","superTank","superArty","destroyer","arty","mlrs","bradley","lav","apc","aa","sam"]
var surface
var palette=[]
# Seat colours follow the setup screen. The base lists keep the catalog order.
var base_palette=[]
var base_mats=[]
var desert=false
const Atmosphere=preload("res://atmosphere.gd")
const Terrain=preload("res://terrain.gd")
var unit_defs
var roster
var local_seat=-1
var mini
var forest
var wells={}
var scouted_wells=null

# Remember the terrain underneath each tree, including sand along the
# coasts. Apply the same observed changes as the battlefield in one upload.
class Forest:
 var image: Image
 var texture: ImageTexture
 var trees={}
 var canopy_color: Color

 func _init(terrain,resources,desert):
  image=terrain
  canopy_color=Color("4d6b2c") if desert else Color("203e2a")
  for o in resources:
   if int(o[5])!=1:continue
   var tile=Vector2i(int(o[1]),int(o[2]))
   trees[int(o[0])]=[tile,image.get_pixelv(tile)]
   image.set_pixelv(tile,canopy_color)
  texture=ImageTexture.create_from_image(image)

 func set_tree(id,standing):
  var entry=trees.get(int(id))
  if not entry:return false
  var color=canopy_color if standing else entry[1]
  if image.get_pixelv(entry[0])==color:return false
  image.set_pixelv(entry[0],color)
  return true

 func update(packet):
  var changed=false
  if packet.has("correction"):
   for id in packet.correction.restored:
    if set_tree(id,true):changed=true
  for id in packet.lost:
   if set_tree(id,false):changed=true
  for d in packet.get("drain",[]):
   if set_tree(d[0],d[1]==0):changed=true
  if changed:texture.update(image)
var throttle=false
var benchmark_art=false
const BENCHMARK_MODELS=["rifle","rocket","apc","humvee","tank","arty"]
# Batched drawing of the units in a match. Null on the model screens and in tests.
var crowd
const layered=["tank","bradley","humvee","arty","ship"]
const crew=["rifle","rocket","worker"]
const lengths={
 "tank":[50,55,68,55,50],"aa":[45,49,54,49,45],"arty":[53,61,70,61,53],
 "ship":[108,138,180,138,108],"boat":[57,65,79,65,57],"cruiser":[114,148,192,148,114],
 "jet":[72,76,87,76,72],"bomber":[102,108,111,108,102]}

var editor_only=false
var surface_edges="smooth"
var editor_source
func _init(parent,source=null):
 scene=parent
 if source:
  editor_only=true;editor_source=source
  surface_edges=Terrain.edge_preference(source.surface_edges)
  db=source.db.duplicate(true);unit_defs=db.types
  textures=source.textures.duplicate();meshes=source.meshes.duplicate()
  nation_art=source.nation_art.duplicate(true)
  nature_mask=source.nature_mask;nature_frame=source.nature_frame;nature=source.nature
  palette=source.base_palette.duplicate();base_palette=palette.duplicate()
  team_mats=source.base_mats.duplicate();base_mats=team_mats.duplicate()
  shades=source.shades.duplicate();burnt=source.burnt
  assignments=source.assignments;unit_models=source.unit_models.duplicate()
  detailed_nature=source.detailed_nature
  fine_quad.subdivide_width=47;fine_quad.subdivide_depth=47
  shadow_plane.size=Vector2.ONE
  fog=ImageTexture.create_from_image(clear_sky())
  return

 plume.shader=preload("res://exhaust.gdshader")
 db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 preload("res://civs.gd").join(db)
 # Resolve presidential styles before the lot selector sees them.
 presidents=db.catalog.get("president",{}).get("skins",[])
 if presidents:select_president("us-president")
 unit_defs=db.types
 for key in ["armor","cover","crops","defense","effects","fighters","flags","fleet","grass","icons","materials","people","planes","poses-infantry","poses-layers","poses-aviation","runway","ships","tanks","town","warships"]:
  textures[key]=load("res://art/"+key+".webp")
 textures.flags=preload("res://civs.gd").flags(db,textures.flags)
 load_nature()
 textures.shared=load("res://art/shared.png")
 textures.tops=load("res://art/tops.png")
 textures.grain=load("res://art/grain.png")
 for model in db.catalog.values():
  if model.get("marine",false):
   for look in model.get("looks",[model]):textures[look.texture]=load("res://art/"+look.texture+".png")
 load_meshes("res://data/meshes.bin")
 for c in db.colors:
  var m=ShaderMaterial.new()
  m.shader=HULL_PAINT
  m.set_shader_parameter("atlas",textures.materials)
  m.set_shader_parameter("tops",textures.tops)
  m.set_shader_parameter("grain_map",textures.grain)
  var color=Color(c)
  palette.append(color)
  m.set_shader_parameter("team",Vector3(color.r,color.g,color.b))
  team_mats.append(m)
 base_palette=palette.duplicate()
 base_mats=team_mats.duplicate()
 burnt=team_mats[0].duplicate()
 burnt.shader=preload("res://armor_burnt.gdshader")
 burnt.set_shader_parameter("scorch",1.)
 burnt.set_shader_parameter("team",Vector3(.15,.12,.08))
 fine_quad.subdivide_width=47
 fine_quad.subdivide_depth=47
 shadow_plane.size=Vector2.ONE
 for x in [0.,1.]:
  var mat=ShaderMaterial.new()
  mat.shader=preload("res://shadow.gdshader")
  mat.set_shader_parameter("box",x)
  mat.render_priority=-5
  shades.append(mat)
 fog=ImageTexture.create_from_image(clear_sky())
 fx=preload("res://projectiles.gd").new(scene,textures.effects,team_mats,meshes,db.get("rounds",{}))
 fx.wet=func(x,z):return terrain!=null and water_at(x,z) and not decks.has(Vector2i(int(x),int(z)))
 fx.plated=func(id):
  var struck=objs.get(id)
  var def=unit_defs.get(struck.get("kind",""),{}) if struck else {}
  return 1 if def.get("armor",false) or def.get("sea",false) or def.get("air",false) else 2 if def.get("b",false) else 0
 fx.locate=func(id):
  var rig=objs.get(id)
  if rig and crowd:crowd.sync(rig)
  return rig.root.position if rig and is_instance_valid(rig.root) else null

# Every mesh of one baked file, added to the end of the list.
# tools/slim.mjs writes these files: per mesh its vertex count, how much of it
# each lighter version needs, the packed length and the vertex arrays.
# Pixels per tile the far, middle and near versions are made for.
const DETAIL=[30.,48.,104.]
var counting=PackedInt32Array()
func load_meshes(path):
 var file=FileAccess.open(path,FileAccess.READ)
 while file.get_position()<file.get_length():
  var size=file.get_32()
  # The top bit marks a realistic model with height map coordinates in UV2.
  var real=size>=2147483648
  size&=2147483647
  var share=[file.get_32(),file.get_32(),file.get_32()]
  var raw=file.get_buffer(file.get_32()).decompress(size*(56 if real else 48),FileAccess.COMPRESSION_ZSTD)
  var data=[]
  data.resize(Mesh.ARRAY_MAX)
  data[Mesh.ARRAY_VERTEX]=raw.slice(0,size*12).to_vector3_array()
  data[Mesh.ARRAY_NORMAL]=raw.slice(size*12,size*24).to_vector3_array()
  data[Mesh.ARRAY_COLOR]=raw.slice(size*24,size*40).to_color_array()
  data[Mesh.ARRAY_TEX_UV]=raw.slice(size*40,size*48).to_vector2_array()
  if real:data[Mesh.ARRAY_TEX_UV2]=raw.slice(size*48,size*56).to_vector2_array()
  # Lighter versions are the start of the same triangle list (tools/slim.mjs).
  # Godot draws the lightest one that is off by less than a pixel.
  while counting.size()<size:counting.append_array(range(counting.size(),counting.size()+65536))
  data[Mesh.ARRAY_INDEX]=counting.slice(0,size)
  var lods={}
  for j in 3:
   if share[j]<size and share[j]>0:lods[1./DETAIL[j]]=counting.slice(0,share[j])
  var mesh=ArrayMesh.new()
  mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES,data,[],lods)
  meshes.append(mesh)

# Nations with their own look, by nation number: role -> model, as in the
# shared catalog. Loaded the first time that nation takes part, so a match
# only pays for the art it shows. tools/bake_nation.mjs writes the files.
var nation_art={}
func art_of(civ):
 if nation_art.has(civ):return nation_art[civ]
 if editor_only and editor_source:
  # Share immutable already-imported model resources, not match state.
  var art=editor_source.art_of(civ)
  meshes=editor_source.meshes.duplicate()
  textures.merge(editor_source.textures,false)
  nation_art[civ]=art.duplicate(true)
  return nation_art[civ]
 nation_art[civ]={}
 if civ<0 or civ>=db.nations.size():return {}
 var key=art_key(civ)
 var path=art_file(civ)
 if not FileAccess.file_exists(path):return {}
 var from=JSON.parse_string(FileAccess.get_file_as_string(path))
 var own=from.catalog
 if from.has("borrow") and own.is_empty():
  nation_art[civ]=lend(from.borrow,own)
  return own
 for name in ["shared-"+key,"tops-"+key]:textures[name]=load("res://art/"+name+".png")
 # Its mesh numbers start at 0. Move them behind the ones already loaded.
 var first=meshes.size()
 load_meshes("res://data/meshes-%s.bin"%key)
 for model in own.values():
  for frame in model.get("frames",[]):
   for part in frame:part[0]+=first
  if model.has("lidMesh"):model.lidMesh+=first
  if model.get("marine",false):
   for look in model.get("looks",[model]):textures[look.texture]=load("res://art/"+look.texture+".png")
 nation_art[civ]=lend(from.get("borrow",{}),own)
 return own
# A custom civ can show another nation's models where it has none of its own:
# one nation for everything ("*"), or one per role.
func lend(borrow,own):
 for k in db.types if borrow else {}:
  var name=borrow.get(k,borrow.get("*",""))
  if own.has(k) or name=="":continue
  for i in int(db.built_in):
   if db.nations[i][0]!=name:continue
   var other=art_of(i)
   if other.has(k):own[k]=other[k]
 return own
func art_key(civ):
 if db.civ_keys.has(int(civ)):return "civ-"+str(db.civ_keys[int(civ)])
 return str(db.nations[civ][0]).to_lower().replace(" ","-")
func art_file(civ):
 return ("res://data/%s.json" if db.civ_keys.has(int(civ)) else "res://data/atlas-%s.json")%art_key(civ)
func has_art(civ):
 return FileAccess.file_exists(art_file(civ))
# Preferences are local art choices. Store stable art keys on disk and
# resolve them once, so a reordered roster can't select a different kit.
var unit_models={}
var assignments

func configure_models():
 assignments=preload("res://model_assignments.gd").new(self)

func sync_study():
 unit_models.clear()
 for k in assignments.choices:
  if not universal(k):continue
  var source=assignments.choices[k][assignments.get_cell(k,-1)].civ
  if source>=0:unit_models[k]=source

func share_model(k,civ):
 if civ==1:unit_models.erase(k)
 else:unit_models[k]=civ
 if assignments and assignments.choices.has(k):
  assignments.put(k,-1,"shared" if civ==1 else art_key(civ))
  assignments.share(k,int(db.built_in))
  assignments.refresh()

var studying=false
var study_roles={}
var presidents=[]
var president_index=0

# Only the chosen portrait and texture change. Every client still receives
# the same president role, stats, power and train limit from the simulation.
func select_president(source):
 if not presidents:return
 var index=presidents.find_custom(func(m):return m.source==source)
 if index<0:index=presidents.find_custom(func(m):return m.source=="us-president")
 president_index=maxi(0,index)
 var model=president_model(president_index)
 db.catalog.president=model
 db.types.president.name=model.name
 db.types.president.names.fill(model.name)

func president_model(index):
 var model=presidents[index]
 if not textures.has(model.texture):
  textures[model.texture]=load("res://art/"+model.texture+".png")
 return model

func universal(k):
 var d=db.types.get(k)
 return d and db.catalog.has(k) and not d.get("b",false) and not d.get("tech",false) and not d.has("only_for")

# Read the small catalogs on first use. Opening the study shouldn't load
# the meshes and textures of every nation just to populate a drop-down.
func offers_model(civ,k):
 if not has_art(civ):return false
 if db.civ_keys.has(civ):return true # Custom packs may borrow other models.
 if not study_roles.has(civ):
  var data=JSON.parse_string(FileAccess.get_file_as_string(art_file(civ)))
  study_roles[civ]=data.catalog.keys() if data and data.has("catalog") else []
 return k in study_roles[civ]

func load_models(cfg):
 unit_models.clear()
 select_president(cfg.get_value("appearance","president","us-president"))
 if assignments and cfg.has_section_key("appearance","models"):
  assignments.read_rows(cfg.get_value("appearance","models"))
  sync_study()
  return
 if not cfg.has_section("unit_models"):return
 var sources={}
 for i in int(db.built_in):sources[art_key(i)]=i
 for k in cfg.get_section_keys("unit_models"):
  var source=sources.get(cfg.get_value("unit_models",k),-1)
  if source>=0 and universal(k) and offers_model(source,k):share_model(k,source)

func save_models(cfg):
 if assignments:cfg.set_value("appearance","models",assignments.edits)
 if presidents:cfg.set_value("appearance","president",presidents[president_index].source)
 for k in unit_models:cfg.set_value("unit_models",k,art_key(unit_models[k]))

func seat_hero(seat):
 if seat>=0 and roster and seat<roster.size():
  var number=int(roster[seat].get("heroModel",-1))
  if LeaderProfiles.has_id(number):return LeaderProfiles.identity(number)
  for model in presidents:
   if int(model.get("heroModel",-2))==number:return model
 return db.catalog.president

# The type of dress each portrait leader wears in the field: a suit, a general's
# or a party leader's uniform. These are shared figures, never a likeness.
const WOMEN=[5,7,10,14,42,47]
const DARK=[0,1,2,13,15,19,25,40,41,46]
const OFFICERS=[16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,43]
const TUNICS=[38,39,44,45]
func commander(id):
 var set=db.catalog.get("commander",{}).get("skins",[])
 if set.size()<6:return db.catalog.special
 var i=id-LeaderProfiles.FIRST
 if i in WOMEN:return set[2]
 if i in TUNICS:return set[5]
 if i in OFFICERS:return set[4 if i in DARK else 3]
 return set[1 if i in DARK else 0]

func model_for(k,civ,seat=-1):
 # Both benchmark render paths use the identical shared visual assets, even
 # when the player selected an alternative or a custom civilization.
 if benchmark_art and k in BENCHMARK_MODELS:return db.catalog[k]
 if k=="president" and presidents:
  if studying:return president_model(clampi(study_skin,0,presidents.size()-1))
  var hero=seat_hero(seat)
  # The portrait is a commander. Its field representative is the existing security unit.
  if LeaderProfiles.has_id(int(hero.get("heroModel",-1))):hero=commander(int(hero.heroModel))
  if not textures.has(hero.texture):textures[hero.texture]=load("res://art/"+hero.texture+".png")
  return hero
 if not studying and assignments and assignments.resolved.has(k) and int(civ)>=0 and int(civ)<assignments.keys.size():
  var source=assignments.resolved[k][int(civ)]
  var model=native_model(k,source.civ)
  if source.style>=0 and model and source.style<model.get("skins",[]).size():return model.skins[source.style]
  return model
 if not studying and int(civ)<db.get("built_in",0) and universal(k):
  if not unit_models.has(k):return db.catalog[k]
  civ=unit_models[k]
 return native_model(k,civ)

# A unique unit that borrows a model keeps its original national source.
func native_model(k,civ):
 var own=art_of(int(civ))
 # Older national atlases can remain installed across an incremental
 # rebuild. Prefer the shared articulated version until those are rebaked.
 if k in ["fort","guard","coastal"] and own.has(k) and own[k].get("flat",false) and db.catalog[k].get("emplacement",false) and int(civ)<db.get("built_in",db.nations.size()):return db.catalog[k]
 if own.has(k):return own[k]
 if db.catalog.has(k):return db.catalog[k]
 # Some units borrow another's model, larger.
 var d=db.types.get(k,{})
 if not d.has("look"):return null
 var key=k+str(civ)
 if not borrowed.has(key):
  borrowed[key]=null
  var model=native_model(d.look,civ)
  if model!=null:
   borrowed[key]=model.duplicate()
   borrowed[key].s=model.get("s",1.)*d.get("grow",1.)
 return borrowed[key]
var borrowed={}
# Paint for a live mesh. Each nation's models read their own height maps.
var nation_mats={}
func armor(seat,model):
 return nation_paint(team_mats[seat],model,str(seat))
# The paint that can have holes: damage, construction ghosts, diving boats.
const HULL_PAINT=preload("res://armor.gdshader")
const CUT_PAINT=preload("res://armor_cut.gdshader")
func cut(mat):
 if mat.shader==HULL_PAINT:mat.shader=CUT_PAINT
 return mat
func nation_paint(base,model,tag):
 var top=model.get("tops","tops")
 if top=="tops":return base
 if not nation_mats.has(top+tag):
  var m=base.duplicate()
  m.set_shader_parameter("tops",textures[top])
  nation_mats[top+tag]=m
 return nation_mats[top+tag]

# Tiles along one side of the map. Each match sets its own.
var mapn=208
func resize_map(n):
 mapn=n
 if not editor_only:RenderingServer.global_shader_parameter_set("map_edge",float(n))
 shade=null
 fog.set_image(clear_sky())
func clear_sky():
 var white=Image.create_empty(mapn,mapn,false,Image.FORMAT_L8)
 white.fill(Color.WHITE)
 white.generate_mipmaps()
 return white

var shade
var visibility
# The height map the field is drawn from: below 125 is open water.
var terrain
func water_at(x,z):
 if terrain==null:return false
 return terrain.get_pixel(clampi(int(x),0,mapn-1),clampi(int(z),0,mapn-1)).r*255.<125.

# A weapon's round is drawn in proportion to what fires it: the length in
# tiles of the firing unit, rotors and wings included; a soldier counts as
# 0.9 for his height. Unknown or unseen launchers count as one tile.
func launcher_length(f):
 var rig=objs.get(int(f.get("from",-1)))
 if rig and rig.has("length"):return float(rig.length)
 return 1.

# The same maps, already unpacked by intake.gd.
func show_fog(sight,light,overlay):
 visibility=sight
 if shade:shade.update(overlay)
 else:shade=ImageTexture.create_from_image(overlay)
 fog.update(light)

func set_fog(b64,mask):
 if b64.is_empty():return
 var img=Image.create_from_data(mapn,mapn,false,Image.FORMAT_L8,Marshalls.base64_to_raw(b64))
 visibility=img
 var overlay=Image.create_from_data(mapn,mapn,false,Image.FORMAT_LA8,Marshalls.base64_to_raw(mask))
 if shade:shade.update(overlay)
 else:shade=ImageTexture.create_from_image(overlay)
 img.generate_mipmaps()
 fog.update(img)

const Figures=preload("res://figures.gd")
# Animals and dens are pictures baked from sculpted models (tools/wildlife.mjs),
# drawn like the infantry. Each entry of `animals` is a Dictionary:
#  node, sprite, look (catalog entry), yaw, pose, travel (tiles walked), at, bite
var animals={}
func wild_look(k,id):
 var set=db.catalog[k].skins
 var look=set[posmod(id*7+int(id/3.),set.size())]
 if not textures.has(look.texture):textures[look.texture]=load("res://art/"+look.texture+".png")
 return look

func wildlife(rows,dt,time):
 var stale=animals.duplicate()
 for v in rows:
  var id=int(v.id)
  stale.erase(id)
  var at=Vector3(v.x,0,v.y)
  if not animals.has(id):
   var node=Node3D.new()
   scene.add_child(node)
   node.position=at
   var look=wild_look(v.k,id)
   # The den's picture includes its own worn ground, so its shade stays behind it.
   var shadow=add_shadow(node,1.5 if v.k=="cave" else 1.15,1.1 if v.k=="cave" else .44)
   if v.k=="cave":shadow.position=Vector3(-.75,.006,-.35)
   var sprite=piece(node,quad,sheet(look.texture,0,int(look.dirs),int(look.poses),0,look.anchor))
   sprite.scale=Vector3.ONE*look.span
   animals[id]={"node":node,"sprite":sprite,"shadow":shadow,"look":look,"k":v.k,"yaw":-float(v.angle),"pose":0,"travel":float(id)*.37,"speed":0.,"frame":0,"bite":9.}
  var a=animals[id]
  if v.k=="cave":
   a.node.position=at
   continue
  var blend=1.-exp(-dt*18.)
  var before=a.node.position
  a.node.position=before.lerp(at,blend)
  a.yaw=lerp_angle(a.yaw,-float(v.angle),1.-exp(-dt*9.))
  var dead=float(v.get("food",0))>0
  var step=before.distance_to(a.node.position)
  if step<2.:a.travel+=step
  if dt>0.:a.speed=lerpf(a.speed,minf(step/dt,9.),1.-exp(-dt*6.))
  a.bite+=dt
  # A wolf that has stopped against something it can reach is biting it.
  if v.k=="wolf" and not dead and not v.move and a.bite>1.2 and prey_near(a.node.position):a.bite=0.
  a.pose=wild_pose(v.k,id,a,dead,bool(v.move),time)
  # A fallen animal keeps the heading it died with.
  var look=a.look
  var direction=posmod(roundi(a.yaw*look.dirs/TAU),int(look.dirs))
  var frame=a.pose*int(look.dirs)+direction
  a.shadow.rotation.y=a.yaw
  if frame!=a.frame:
   a.frame=frame
   a.sprite.material_override=sheet(look.texture,frame,int(look.dirs),int(look.poses),0,look.anchor)
 for id in stale:
  stale[id].node.queue_free()
  animals.erase(id)

# The Prophet throws his arms up as his spell leaves him.
func prophet_cast(at):
 for rig in objs.values():
  if rig.get("model") and rig.model.get("source","")=="prophet" and is_instance_valid(rig.root) and rig.root.position.distance_squared_to(at)<2.3:rig.fire=0.

func prey_near(at):
 for rig in objs.values():
  if rig.has("yaw") and is_instance_valid(rig.root) and rig.root.position.distance_squared_to(at)<1.3:return true
 return false

# Clip row for an animal: lying, biting, walking or running by how fast it is
# really moving, otherwise standing and grazing in turns.
func wild_pose(k,id,a,dead,moving,time):
 var c=db.catalog[k].clips
 if dead:return int(c.rest)
 if a.bite<.44:return int(c.bite)+mini(int(c.biteFrames)-1,int(a.bite/.11))
 if moving and a.speed>.05:
  var fast=a.speed>1.7
  var stride=float(c.stride[1 if fast else 0])
  var count=int(c.runFrames if fast else c.walkFrames)
  return int(c.run if fast else c.walk)+posmod(int(a.travel/stride*count),count)
 if moving:return a.pose if a.pose>=int(c.walk) and a.pose<int(c.bite) else int(c.walk)
 if posmod(int(time*.22+id*1.7),3)>0:return int(c.graze)+posmod(int(time*2.4)+id,int(c.grazeFrames))
 return int(c.idle)

var surge_reactions={}
var surge_tick=0.
const SurgeAnimation=preload("res://surge_animation.gd")
func observe_surge(events:Array,reactions:Array,corrected=false):
 surge_reactions.clear()
 for row in reactions:
  if row is Array and row.size()==3:surge_reactions[int(row[0])]=Vector2(float(row[1]),float(row[2]))
 fx.surge.observe(events,corrected)

func reset():
 surge_reactions.clear()
 surge_tick=0.

 if not editor_only:Atmosphere.apply("daylight")
 animals.clear()
 falling.clear()
 studying=false
 outlines=null
 crowd=null
 wells.clear()
 spare_plants.clear()
 scouted_wells=null
 for child in scene.get_children():child.queue_free()
 if fx:fx.clear()
 palette=base_palette.duplicate()
 # Projectiles keep a reference to this array across matches.
 team_mats.assign(base_mats)
 nation_mats.clear()
 objs.clear()
 decks.clear()
 farmland.clear()
 remains.clear()
 scars.clear()
 scar_tick=-1.
 incoming.clear()
 sheets.clear()
 throttle=false
 benchmark_art=false

func piece(parent,mesh,mat):
 var v=MeshInstance3D.new()
 v.mesh=mesh
 v.material_override=mat
 v.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
 parent.add_child(v)
 return v

var discovered_wells={}
func sync_discoveries(deposits):
 var oilfield=db.catalog.get("oilfield")
 if not oilfield:return
 for a in deposits:
  var key=Vector2(a[0],a[1])
  if discovered_wells.has(key):continue
  var spot=piece(scene,quad,sheet(oilfield.texture,int(oilfield.slot),int(oilfield.cols),int(oilfield.rows),0,oilfield.anchor,false,true))
  spot.position=Vector3(a[0],.004,a[1])
  spot.scale=Vector3.ONE*oilfield.span
  spot.custom_aabb=AABB(Vector3(-.8,-.2,-.8),Vector3(1.6,1.6,1.6))
  discovered_wells[key]=true

func battlefield(info,local_surface="auto",local_atmosphere="daylight"):
 discovered_wells.clear()
 reset()
 if not editor_only:
  Atmosphere.apply(local_atmosphere)
  outlines=preload("res://outlines.gd").new()
  scene.add_child(outlines)
 benchmark_art=info.get("stress",false) and not info.get("online",false)
 # Matches draw in batches. Scenes that pose single units themselves do not.
 if info.get("init",false):
  crowd=preload("res://crowd.gd").new(self,benchmark_art)
  scene.add_child(crowd)
 if int(info.get("n",208))!=mapn:resize_map(int(info.get("n",208)))
 throttle=info.stress
 roster=info.players
 local_seat=int(info.get("seat",-1))
 for i in roster.size():
  var c=int(roster[i].get("color",i))%base_palette.size()
  palette[i]=base_palette[c]
  team_mats[i]=base_mats[c]
  if not editor_only:art_of(int(roster[i].civ))
 desert=info.get("biome","")=="desert"
 var raw=Marshalls.base64_to_raw(info.terrain)
 var paint=Terrain.style(info,local_surface)
 var appearance=Terrain.surface_mask(info,mapn)
 var mat
 if editor_only:mat=editor_terrain_material(raw,paint,null,appearance)
 else:
  var height=Image.create_from_data(mapn,mapn,false,Image.FORMAT_L8,raw)
  terrain=height
  var t0=Time.get_ticks_usec()
  var relief=PackedByteArray()
  var hill_tex=hills(raw,relief)
  hills_usec=Time.get_ticks_usec()-t0
  mat=ground_material(ImageTexture.create_from_image(height),hill_tex,paint,appearance)
  var mi=Terrain.minimap(raw,mapn,paint,relief,appearance)
  Terrain.cliff_marks(mi,info.get("cliffs",[]))
  forest=Forest.new(mi,info.nodes,desert)
  mini=forest.texture
 var plane=PlaneMesh.new()
 plane.size=Vector2(mapn,mapn)
 surface=piece(scene,plane,mat)
 surface.position=Vector3(mapn*.5,-.025,mapn*.5)
 # Oil reserves read on the ground itself: stained earth, a capped wellhead, stakes and drums.
 var oilfield=db.catalog.get("oilfield")
 if oilfield:
  for a in info.get("oilFields",[]):
   discovered_wells[Vector2(a[0],a[1])]=true
   var spot=piece(scene,quad,sheet(oilfield.texture,int(oilfield.slot),int(oilfield.cols),int(oilfield.rows),0,oilfield.anchor,false,true))
   spot.position=Vector3(a[0],.004,a[1])
   spot.scale=Vector3.ONE*oilfield.span
   spot.custom_aabb=AABB(Vector3(-.8,-.2,-.8),Vector3(1.6,1.6,1.6))

# Exactly the same native game material; editor owns its map dimensions.
func ground_material(height_tex,hill_tex,paint,appearance=PackedByteArray()):
 var mat=ShaderMaterial.new()
 mat.shader=preload("res://map.gdshader")
 if editor_only:mat.set_shader_parameter("editor_map_edge",float(mapn))
 mat.set_shader_parameter("ground",textures.grass)
 if not textures.has("ground_atlas"):
  if editor_only and editor_source:
   if not editor_source.textures.has("ground_atlas"):editor_source.textures.ground_atlas=Terrain.load_ground()
   textures.ground_atlas=editor_source.textures.ground_atlas
  else:textures.ground_atlas=Terrain.load_ground()
 mat.set_shader_parameter("materials",textures.ground_atlas)
 mat.set_shader_parameter("climate",paint[0])
 mat.set_shader_parameter("land",height_tex)
 mat.set_shader_parameter("visibility_map",fog)
 mat.set_shader_parameter("hills",hill_tex)
 apply_surface_material(mat,appearance)
 return mat

var editor_surface_bytes=PackedByteArray()
var editor_surface_texture:ImageTexture
func set_surface_edges(value):
 surface_edges=Terrain.edge_preference(value)
 if is_instance_valid(surface) and surface.material_override is ShaderMaterial:
  var mat=surface.material_override
  mat.set_shader_parameter("feather_authored_surface",surface_edges=="smooth" and editor_surface_bytes.size()==mapn*mapn)
func apply_surface_material(mat,appearance):
 var active=appearance.size()==mapn*mapn
 mat.set_shader_parameter("has_authored_surface",active)
 mat.set_shader_parameter("feather_authored_surface",active and surface_edges=="smooth")
 if active:
  if not editor_only or appearance!=editor_surface_bytes or not editor_surface_texture:
   editor_surface_texture=ImageTexture.create_from_image(Image.create_from_data(mapn,mapn,false,Image.FORMAT_L8,appearance))
   editor_surface_bytes=appearance.duplicate()
  mat.set_shader_parameter("authored_surface",editor_surface_texture)
 else:
  editor_surface_bytes.clear();editor_surface_texture=null

# Bounded exact accepted terrain cache; no relighting while painting.
var editor_terrain_cache={}
var editor_terrain_order=[]
var editor_terrain_rebuilds=0
func editor_terrain_material(raw,paint,existing=null,appearance=PackedByteArray()):
 var sha=HashingContext.new();sha.start(HashingContext.HASH_SHA256);sha.update(raw)
 var key=str(mapn)+":"+str(paint[0])+":"+sha.finish().hex_encode()
 var entry=editor_terrain_cache.get(key)
 if entry==null:
  var t0=Time.get_ticks_usec()
  var height=Image.create_from_data(mapn,mapn,false,Image.FORMAT_L8,raw)
  entry={"image":height,"land":ImageTexture.create_from_image(height),"hills":hills(raw)}
  editor_terrain_cache[key]=entry;editor_terrain_rebuilds+=1
  hills_usec=Time.get_ticks_usec()-t0
 else:hills_usec=0
 editor_terrain_order.erase(key);editor_terrain_order.append(key)
 while editor_terrain_order.size()>3:editor_terrain_cache.erase(editor_terrain_order.pop_front())
 terrain=entry.image
 if existing:
  existing.set_shader_parameter("climate",paint[0])
  existing.set_shader_parameter("land",entry.land)
  existing.set_shader_parameter("hills",entry.hills)
  apply_surface_material(existing,appearance)
  return existing
 return ground_material(entry.land,entry.hills,paint,appearance)
func editor_refresh_terrain(info,raw,local_surface):
 if not editor_only or not is_instance_valid(surface) or raw.size()!=mapn*mapn:return false
 editor_terrain_material(raw,Terrain.style(info,local_surface),surface.material_override,Terrain.surface_mask(info,mapn))
 return true

# Rolling ground for the shader to shade: gentle hills and hollows, the same
# on every PC for the same map, fading to flat at the shore so beaches and
# water stay level. Drawn only: units, buildings and orders stay on the grid.
# Red holds the light on each slope (0.5 is level ground), green the height.
func hills(raw,out=PackedByteArray()):
 var noise=FastNoiseLite.new()
 noise.noise_type=FastNoiseLite.TYPE_SIMPLEX_SMOOTH
 noise.seed=hash(raw)
 noise.frequency=1./32.
 noise.fractal_type=FastNoiseLite.FRACTAL_FBM
 noise.fractal_octaves=3
 noise.fractal_gain=.35
 # Land a few tiles in from the water, soft at the edges.
 var mask=Image.create_from_data(mapn,mapn,false,Image.FORMAT_L8,raw)
 var coarse=maxi(8,mapn/6)
 mask.resize(coarse,coarse,Image.INTERPOLATE_BILINEAR)
 mask.resize(mapn,mapn,Image.INTERPOLATE_BILINEAR)
 var keep=mask.get_data()
 var h=PackedFloat32Array()
 h.resize(mapn*mapn)
 for y in mapn:
  for x in mapn:
   var i=y*mapn+x
   h[i]=noise.get_noise_2d(x,y)
 out.resize(mapn*mapn*2)
 # Height increases against the light on a sun-facing slope.
 var sun=Vector2(-1.,.42).normalized()
 for y in mapn:
  for x in mapn:
   var i=y*mapn+x
   var gx=h[y*mapn+mini(x+2,mapn-1)]-h[y*mapn+maxi(x-2,0)]
   var gy=h[mini(y+2,mapn-1)*mapn+x]-h[maxi(y-2,0)*mapn+x]
   # Dry land is 200 in the terrain bytes, beaches 140: full hills from
   # about two tiles inland, none on the sand.
   var shore=clampf((keep[i]-152.)/42.,0.,1.)
   shore*=shore*(3.-2.*shore)
   out[2*i]=clampi(roundi(128.+(gx*sun.x+gy*sun.y)*520.*shore),0,255)
   out[2*i+1]=clampi(roundi(128.+h[i]*127.*shore),0,255)
 return ImageTexture.create_from_image(Image.create_from_data(mapn,mapn,false,Image.FORMAT_RG8,out))

# A missing pad can mean fog or a pump. Only clear a remembered wellhead
# when we see its tile occupied, including a pump restored by a replay.
func update_wells(deposits,god=false):
 if god and scouted_wells==null:
  scouted_wells={}
  for tile in wells:scouted_wells[tile]=wells[tile].level
 var ending_god=not god and scouted_wells!=null
 var levels={}
 if ending_god:
  for tile in scouted_wells:
   if visibility.get_pixelv(tile).r<.9:levels[tile]=scouted_wells[tile]
  scouted_wells=null
 for a in deposits:
  var tile=Vector2i(int(a[0]),int(a[1]))
  levels[tile]=clampi(ceili(3.*a[2]/a[3]),0,3)
 for tile in levels:
  var level=levels[tile]
  var rig=wells.get(tile)
  if not rig:
   if not grove:grove=preload("res://nature.gd").new(fog)
   var root=Node3D.new()
   root.position=Vector3(tile.x+.5,.009,tile.y+.5)
   scene.add_child(root)
   add_shadow(root,1.34,1.16).position=Vector3(-.13,.006,.055)
   rig={"root":root,"level":-1,"body":piece(root,null,grove.material)}
   wells[tile]=rig
  if rig.level!=level:
   rig.level=level
   rig.body.mesh=grove.model(grove.WELL,level)
 for tile in wells.keys():
  if not levels.has(tile) and (ending_god or visibility.get_pixelv(tile).r>.9):
   wells[tile].root.queue_free()
   wells.erase(tile)

# Building-standard sheets load on first use: one per building or city style.
func picture(key):
 if not textures.has(key) and key.begins_with("b:"):
  if editor_only and editor_source:textures[key]=editor_source.picture(key)
  else:textures[key]=load("res://art/buildings/"+key.substr(2)+".png")
 return textures[key]

func sheet(key,i,cols,rows,team,anchor,flat=false,ground=false,plan=false,solid=Vector2.ZERO):
 var tag=key+str(i)+"-"+str(team)+("-floor" if ground else "")+("-plan" if plan else "")+("-lot%.2fx%.2f"%[solid.x,solid.y] if solid!=Vector2.ZERO else "")
 if sheets.has(tag):return sheets[tag]
 var m=ShaderMaterial.new()
 m.shader=preload("res://sprite.gdshader")
 m.set_shader_parameter("sheet",picture(key))
 m.set_shader_parameter("sight",fog)
 m.set_shader_parameter("rect",Vector4(float(i%cols)/cols,float(int(i/cols))/rows,1./cols,1./rows))
 m.set_shader_parameter("anchor",anchor)
 m.set_shader_parameter("is_ground",flat)
 m.set_shader_parameter("projected_ground",ground)
 m.set_shader_parameter("blueprint",plan)
 m.set_shader_parameter("lot",solid)
 var c=palette[team]
 m.set_shader_parameter("team",Vector3(c.r,c.g,c.b))
 sheets[tag]=m
 return m

# Projected masks are shared by every seat using that model. Only decode
# roles actually seen on screen. Keep lighting separate from collision size.
var cast_maps={}
var cast_materials={}
func sunlight(data,moving=false):
 var path="res://"+data.path
 var key=path+str(moving)
 if cast_materials.has(key):return cast_materials[key]
 if not cast_maps.has(path):
  var cols=mini(int(data.turns),8)
  var width=int(data.side)*cols
  var height=int(data.side)*int(data.turns)/cols
  var bytes=FileAccess.get_file_as_bytes(path).decompress(width*height*2,FileAccess.COMPRESSION_DEFLATE)
  if bytes.size()!=width*height*2:
   push_error("Invalid sunlight mask "+path)
   return shades[0]
  var image=Image.create_from_data(width,height,false,Image.FORMAT_RG8,bytes)
  image.generate_mipmaps()
  cast_maps[path]=ImageTexture.create_from_image(image)
 var mat=ShaderMaterial.new()
 mat.shader=preload("res://sun_moving.gdshader") if moving else preload("res://sun_shadow.gdshader")
 mat.set_shader_parameter("cast_sheet",cast_maps[path])
 mat.set_shader_parameter("span",float(data.span))
 mat.set_shader_parameter("turns",float(data.turns))
 mat.set_shader_parameter("pivot",Vector2(data.pivot[0],data.pivot[1]))
 mat.render_priority=-5
 cast_materials[key]=mat
 return mat

func light_site(rig,tile,ready):
 if not rig.has("shadow"):return
 var cast_data=tile.get("cast") if ready else null
 var path=cast_data.path if cast_data else ""
 if rig.get("lit_site","")==path:return
 rig.lit_site=path
 rig.shadow.material_override=sunlight(cast_data) if cast_data else shades[1]
 # Shader extends the contact plane past the building's own bounds.
 rig.shadow.custom_aabb=AABB(Vector3(-1.,-.1,-1.),Vector3(2.,.2,2.)).grow(float(cast_data.span) if cast_data else 0.)

func add_shadow(parent,sx,sz,box=false):
 var sh=piece(parent,shadow_plane,shades[int(box)])
 sh.scale=Vector3(sx,1.,sz)
 sh.position=Vector3(0.,.006,0.) if box else Vector3(.065,.006,.038)
 return sh

# Keep the contributor's baked sheet at strategic zoom. The same kind and
# depletion stage select a depth-writing mesh at normal and close zoom.
var nature=JSON.parse_string(FileAccess.get_file_as_string("res://data/nature-sprites.json"))
var grove
var detailed_nature=true
# A pan retires one strip before drawing the next. Keep a bounded set of
# hidden roots attached to the scene so those strips can reuse their nodes.
const SPARE_PLANT_LIMIT=128
var spare_plants=[]
var falling=preload("res://tree_fall.gd").new()
var nature_mask=BitMap.new()
var nature_frame:Vector2i
func load_nature():
 textures.nature=load("res://art/nature.png")
 # Match sprite.gdshader's alpha cutoff. Keep one bit per atlas pixel
 # and avoid a texture readback during hover or on each zoom change.
 nature_mask.create_from_image_alpha(textures.nature.get_image(),.32)
 nature_frame=nature_mask.get_size()/Vector2i(nature.cols,nature.rows)

func plant(o):
 var id=int(o[0])
 var rig=objs.get(id)
 var tree=int(o[5])==1
 var kind=int(o[3])
 if not nature.kinds.has(str(kind)):kind=0
 var frames=nature.kinds[str(kind)]
 var stage=clampi(int(o[6]) if o.size()>6 and o[6]!=null else 0,0,frames.size()-1)
 if rig and rig.detailed==detailed_nature and rig.stage==stage:return
 var s=o[4]*(1. if tree else .82)
 var felled=tree and stage>0
 # Offset toward screen left, opposite the building kit's sun.
 var spread=Vector2(1.8,1.48) if tree and not felled else Vector2(1.28,.96)
 var offset=.36 if tree and not felled else .07
 if detailed_nature and not grove:grove=preload("res://nature.gd").new(fog)
 var canopy=null
 if detailed_nature and tree and not felled:
  canopy=grove.canopy(kind)
  spread=grove.SHADOW_SPAN
  offset=grove.SHADOW_OFFSET
 elif kind==8:
  spread=Vector2(1.98,1.67)*(1.-stage*.093)
  offset=.18-stage*.05
 elif kind==10:
  spread=Vector2(1.7,1.44)
  offset=.14
 if crowd and rig:
  crowd.uproot(rig)
  rig=null
 if crowd:
  var plant_rig=crowd.plant(o,kind,stage,s,spread,offset,canopy)
  plant_rig.stage=stage
  if not detailed_nature:
   var slot=int(frames[stage])
   var cols=int(nature.cols)
   plant_rig.sprite_origin=Vector2i(slot%cols,int(slot/cols))*nature_frame
   plant_rig.span=s*nature.span
  objs[id]=plant_rig
  return
 if not rig:
  if spare_plants:
   rig=spare_plants.pop_back()
  else:
   var root=Node3D.new()
   scene.add_child(root)
   rig={"root":root,"tree":true,"shadow":add_shadow(root,1.,1.),"img":piece(root,quad,null)}
  rig.root.position=Vector3(o[1],0,o[2])
  objs[id]=rig
 rig.shadow.material_override=canopy if canopy else shades[0]
 rig.shadow.scale=Vector3(s*spread.x,1.,s*spread.y)
 rig.shadow.position=Vector3(-offset*s,.006,.42*offset*s)
 rig.stage=stage
 var img=rig.img
 rig.detailed=detailed_nature
 if detailed_nature:
  img.mesh=grove.model(kind,stage)
  img.material_override=grove.material
  img.scale=Vector3.ONE*s
  img.rotation.y=fposmod(o[1]*2.4+o[2]*1.37,TAU)
  img.custom_aabb=img.mesh.get_aabb().grow(.06)
 else:
  img.mesh=quad
  var slot=int(frames[stage])
  var cols=int(nature.cols)
  rig.sprite_origin=Vector2i(slot%cols,int(slot/cols))*nature_frame
  img.material_override=sheet("nature",slot,cols,int(nature.rows),0,nature.anchor)
  img.rotation.y=0.
  img.scale=Vector3.ONE*s*nature.span
  img.custom_aabb=AABB(Vector3(-.5,0,-.5),Vector3(1,1.3,1))
 rig.root.show()

# Undo sprite.gdshader's isometric projection at the ray's ground point.
# Above the foot the sprite is upright. Below it the image lies flat.
func sprite_height(rig,ground:Vector3)->float:
 var delta=ground-(rig.at if rig.has("at") else rig.root.position)
 var span=rig.span if rig.has("span") else rig.img.scale.x
 var uv=Vector2(.5,nature.anchor)+Vector2((delta.x-delta.z)*.707107,(delta.x+delta.z)*.353553)/span
 if not Rect2(0,0,1,1).has_point(uv):return -INF
 var pixel=rig.sprite_origin+Vector2i(uv*Vector2(nature_frame))
 if not nature_mask.get_bitv(pixel):return -INF
 return maxf(0.,(nature.anchor-uv.y)*span*1.154701)

# Godot caches the triangle mesh on each shared nature model. Transform
# the camera ray into its local space, including the plant's yaw and scale.
func resource_height(id,origin:Vector3,direction:Vector3)->float:
 var rig=objs[id]
 if not rig.detailed:return sprite_height(rig,origin-direction*(origin.y/direction.y))
 var pose=rig.pose if rig.has("pose") else rig.root.transform*rig.img.transform
 var inverse=pose.affine_inverse()
 var shape=(rig.mesh if rig.has("mesh") else rig.img.mesh).generate_triangle_mesh()
 var hit=shape.intersect_ray(inverse*origin,(inverse.basis*direction).normalized())
 return (pose*hit.position).y if hit else -INF

# Height of the bridge deck under a ground point, in tiles, matching the baked
# pieces (buildings/bridge.js at 5 m a tile, two tiles wide): span 0.72,
# approaches ramp from the road's 0.044 at their low end, a lone piece humps
# 0.28 above the road.
func deck_height(x,y):
 if decks.is_empty():return 0.
 var at=Vector2i(floori(x*.5)*2,floori(y*.5)*2)
 if not decks.has(at):return 0.
 var f=int(decks[at])
 var lx=(x-at.x)*.5-.5
 var lz=(y-at.y)*.5-.5
 if f<2 or f>=8:return .72
 if f>=6:return .044+.28*pow(cos(PI*(lz if f==6 else lx)),2.)
 var t=[lz+.5,.5-lx,.5-lz,lx+.5][f-2]
 return .044+.676*clampf(t,0.,1.)

# Invalidate batched ground poses even when the unit's own row never moves.
func change_deck(at,frame):
 if decks.get(at,-1)==frame:return
 if frame<0:decks.erase(at)
 else:decks[at]=frame
 deck_version+=1

# The four tiles along each side are independent: a neighbor
# may be offset by one, two or three tiles. Revisit just the touching lots.
const PLOT_SIZE=4
func plot_edges(plot,refresh_neighbors=false):
 var edges=Vector4i.ZERO
 var adjacent={}
 for i in PLOT_SIZE:
  var ring=[Vector2i(-1,i),Vector2i(PLOT_SIZE,i),Vector2i(i,-1),Vector2i(i,PLOT_SIZE)]
  for side in 4:
   var neighbor=farmland.get(plot.origin+ring[side])
   if neighbor:
    edges[side]|=(neighbor.stage+1)<<(3*i)
    if refresh_neighbors:adjacent[neighbor.origin]=neighbor
 plot.material.set_shader_parameter("edges",edges)
 for neighbor in adjacent.values():plot_edges(neighbor)

func remove_plot(rig):
 var plot=rig.plot
 for y in PLOT_SIZE:
  for x in PLOT_SIZE:
   var cell=plot.origin+Vector2i(x,y)
   if is_same(farmland.get(cell),plot):farmland.erase(cell)
 rig.erase("plot")
 rig.frame=-1
 plot_edges(plot,true)

func draw_plot(rig,u,tile):
 var origin=Vector2i(roundi(u[3]),roundi(u[4]))-Vector2i.ONE*2
 var stage=0 if u[14]<20 else 1 if u[14]<55 else 2 if u[14]<100 else 3
 if rig.has("plot") and rig.plot.origin!=origin:remove_plot(rig)
 if not rig.has("plot"):
  var mat=ShaderMaterial.new()
  mat.shader=preload("res://farmland.gdshader")
  mat.render_priority=-6
  mat.set_shader_parameter("crops",picture(tile.texture))
  mat.set_shader_parameter("sight",fog)
  mat.set_shader_parameter("grid",Vector2(tile.cols,tile.rows))
  mat.set_shader_parameter("anchor",tile.anchor)
  mat.set_shader_parameter("first_frame",int(tile.slot))
  rig.sprite.scale=Vector3.ONE*PLOT_SIZE
  rig.sprite.material_override=mat
  rig.plot={"material":mat,"origin":origin,"stage":-1}
  for y in PLOT_SIZE:
   for x in PLOT_SIZE:farmland[origin+Vector2i(x,y)]=rig.plot
 if rig.plot.stage==stage:return
 rig.frame=int(tile.slot)+stage
 rig.plot.stage=stage
 rig.plot.material.set_shader_parameter("growth",stage)
 plot_edges(rig.plot,true)

func remove(id):
 if objs.has(id):
  var rig=objs[id]
  if editor_only and is_instance_valid(rig.root):rig.root.hide()
  if rig.has("plot"):remove_plot(rig)
  if objs[id].has("deck") and decks.get(objs[id].deck,-1)==objs[id].deck_frame:change_deck(objs[id].deck,-1)
  if objs[id].has("spots"):
   crowd.uproot(objs[id])
   objs.erase(id)
   return
  if crowd:crowd.drop(objs[id])
  objs.erase(id)
  if rig.has("tree") and spare_plants.size()<SPARE_PLANT_LIMIT:
   rig.root.hide()
   spare_plants.append(rig)
  else:rig.root.queue_free()

# Use only the snapped lot center so the ghost, completed site, fog
# memory and a rebuilt house agree on every client without simulation RNG.
func lot(model,x,y):
 if not model or not model.has("skins"):return model
 var ix=floori(x)
 var iy=floori(y)
 var variant=(ix*73856093)^(iy*19349663)^((ix+iy)*83492791>>5)
 return model.skins[posmod(variant,model.skins.size())]

# Real overall length in meters, rotors included. Display size grows with
# the 0.55 power of length so a bomber reads larger than a fighter without
# covering a city block. Match the playtest's larger fixed-wing silhouettes
# relative to the previous 85% size ladder; retain rotor/drone sizes.
# Drones are drawn small on purpose: a TB2 or Reaper is a light airframe, not a jet.
const AIR_LENGTH={"fighter":19.,"jet":17.,"cas":16.,"bomber":40.,"heavyBomber":54.,"kamikaze":17.,"airlift":44.,"awacs":46.,
 "apache":17.7,"lift":30.,"drone":4.5,"strikeDrone":6.}
const FIXED_WINGS=["fighter","jet","cas","bomber","heavyBomber","kamikaze","airlift","awacs"]
static func air_growth(k):
 return 1.20 if k in ["bomber","heavyBomber"] else 1.15 if k in FIXED_WINGS else 1.
static func air_size(k):
 var scale=.85 if k in FIXED_WINGS else 1.
 return 2.05*scale*air_growth(k)*pow(AIR_LENGTH[k]/19.,.55)

# Display-only multipliers relative to the previous live rig (not collision).
# Fishing vessels grow more than the military fleet; cargo remains restrained.
const CARGO_SCALE=1.05*1.10
static func naval_scale(k):
 if k=="seaMine":return 1.
 if k=="cargo":return CARGO_SCALE
 return 1.30 if k=="fishing" else 1.20

# The selection circle is at least half the displayed hull's length in diameter.
# Never shrink the previous circle for a smaller model/fallback.
static func naval_ring_radius(length):
 return maxf(23.,28.284*float(length)*.25)
func make(u):
 var id=int(u[0])
 var k=u[1] if db.catalog.has(u[1]) or unit_defs[u[1]].has("look") else unit_defs[u[1]].get("art",u[1])
 var seat=int(u[2])
 var civ=int(roster[seat].civ)
 var def=unit_defs[u[1]]
 var b=def.get("b",false)
 var size=def.size
 var root=Node3D.new()
 scene.add_child(root)
 var body=Node3D.new()
 root.add_child(body)
 var kind=model_for(k,civ,seat)
 var model=lot(kind,u[3],u[4])
 if id==0 and kind and kind.has("skins"):model=kind.skins[study_skin]
 # One size ladder for every aircraft, whatever scale its source model
 # was baked at. Rotor spans count, so helicopters sit beside fighters.
 if model and k==u[1] and AIR_LENGTH.has(k):
  model=model.duplicate()
  var scale_factor=air_size(k)/maxf(model.footprint[0],model.footprint[1])
  model.s*=scale_factor
  model.footprint=[model.footprint[0]*scale_factor,model.footprint[1]*scale_factor]
 if model and u[1]!=k:
  model=model.duplicate()
  model.s*={"lightTank":.84,"heavyTank":1.17,"drone":.52,"strikeDrone":.63,"lav":.88,"carrier":1.28,"battleship":1.22}.get(u[1],1.)
 if model and def.get("sea",false) and not def.get("buoy",false):
  model=model.duplicate()
  model.s*=naval_scale(u[1])
 var rig={"root":root,"body":body,"parts":[],"model":model,"frame":-1,"look":id,"kind":u[1],"civ":civ,"first":true,"yaw":u[5],"gun":u[6],"last":u[16],"fire":2.0,"prog":0.0}
 objs[id]=rig
 if model:
  var fp=model.get("footprint",[size,size])
  rig.length=.9 if model.get("marine",false) else maxf(float(fp[0]),float(fp[1]))*(1. if AIR_LENGTH.has(k) and k==u[1] else float(model.get("s",1.)))
 if b and id:
  var plot=Vector2(def.get("span",size),size)
  if k=="gate":plot=Vector2(6.,1.) if int(u[14])%2 else Vector2(1.,6.)
  elif facing(u)%2:plot=Vector2(plot.y,plot.x)
  if Diagonal.slope(u):
   for pt in Diagonal.cells(u):clear_ground(pt.x,pt.y,1.,1.)
  else:clear_ground(u[3],u[4],plot.x,plot.y)
 var dim=Vector2(def.get("span",size),size) if b else (Vector2(2.96,1.62) if def.get("armor",false) else (Vector2(5.5,1.3) if def.get("sea",false) else Vector2(2.7,2.0) if def.get("air",false) else Vector2(.72,.54)))
 if model and model.get("kit",false):
  dim=Vector2(model.footprint[0],model.footprint[1])
 # Water already shades the hull. The flat ground shadow appears as a
 # dark floating patch beside a turning ship or above a submerged boat.
 if not def.get("sea",false) and not def.get("surface",false) and k!="field":
  rig.shadow=add_shadow(root,dim.x,dim.y,b)
  if not b and model and model.has("cast") and not crowd:
   rig.shadow.material_override=sunlight(model.cast).duplicate()
   rig.individual_cast=true
   rig.shadow.custom_aabb=AABB(Vector3(-10.,-1.,-10.),Vector3(20.,2.,20.))
 if def.get("surface",false) and k!="pipe" and not (model and model.get("flat",false)):
  var paving=PlaneMesh.new()
  paving.size=Vector2(size,size)
  var rm=StandardMaterial3D.new()
  rm.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
  rm.albedo_texture=textures.runway
  rm.albedo_color=Color("ccb389") if k=="bridge" else Color("898f84") if k=="road" else Color.WHITE
  piece(body,paving,rm).position.y=.018
  return rig
 if model and model.get("kit",false):
  rig.low=false
  if model.get("flat",false) or model.get("marine",false):
   rig.sprite=piece(body,fine_quad if k=="gate" else quad,null)
   rig.sprite.custom_aabb=AABB(Vector3(-1.6,-.2,-1.6),Vector3(3.2,1.6,3.2)) if k=="gate" else AABB(Vector3(-.8,-.2,-.8),Vector3(1.6,1.6,1.6))
   rig.sprite.scale=Vector3.ONE*model.span
   return rig
 rig.low=throttle and model!=null and not model.get("kit",false) and (k in layered or k in crew)
 if rig.low:
  var width=model.s*model.span
  for j in 1:
   var plane=piece(body,quad,null)
   plane.custom_aabb=AABB(Vector3(-.8,-.5,-.8),Vector3(1.6,1.6,1.6))
   plane.scale=Vector3(width,width*.75,width)
   rig.parts.append(plane)
   if k in layered:
    var mat=sheet("poses-layers",0,16,40,seat,model.center).duplicate()
    mat.set_shader_parameter("anchor",model.center)
    plane.material_override=mat
 elif model:
  body.scale=Vector3.ONE*model.s
  if model.has("exhaust"):
   rig.jets=[]
   for socket in model.exhaust:
    var jet=piece(body,quad,plume)
    jet.position=Vector3(socket[0],socket[1],socket[2])
    jet.custom_aabb=AABB(Vector3(-1,-.5,-.5),Vector3(1.5,1,1))
    rig.jets.append(jet)
  for part in model.frames[0]:
   var v=piece(body,meshes[int(part[0])],armor(seat,model))
   v.position=Vector3(part[1],part[2],part[3])
   if def.get("sub",false):
    v.material_override=cut(armor(seat,model).duplicate())
   rig.parts.append(v)
  if model.has("tubes"):
   rig.hatch=preload("res://hatch.gd").new(model,meshes[int(model.lidMesh)],rig.parts[0].material_override)
   body.add_child(rig.hatch)
  if def.get("facility","")=="airport" and def.get("air",false):
   # The authored arch has a 70m opening on an 84m apron. Use the
   # actual moving parts, including wingtip controls, to size taxiing jets.
   var half_width=0.
   for part in rig.parts:
    var bounds=part.get_aabb()
    half_width=maxf(half_width,maxf(absf(part.position.z+bounds.position.z),absf(part.position.z+bounds.end.z)))
   rig.taxi_scale=minf(1.,1.17/maxf(half_width*model.s,.01))
   rig.shadow_size=rig.shadow.scale
 else:
  var sprite=piece(body,quad,null)
  rig.sprite=sprite
  sprite.custom_aabb=AABB(Vector3(-.8,-.2,-.8),Vector3(1.6,1.6,1.6))
  if b and k!="field":
   sprite.material_override=sheet("town",int(def.img),4,4,seat,.728,false,false,false,Vector2.ONE*maxf(0.,size*.5-.2))
   sprite.scale=Vector3.ONE*size*1.55
 return rig

func update(u,dt,time,instant=false):
 var id=int(u[0])
 var rig=objs.get(id)
 # Static tiles use immutable match rows. A fresh snapshot (including
 # replay at the same tick) always supplies a new row. Editors and
 # explicit refreshes can redraw the same row with instant=true.
 if not instant and rig and is_same(rig.get("static_row"),u):return
 var k=u[1] if db.catalog.has(u[1]) else unit_defs[u[1]].get("art",u[1])
 var seat=int(u[2])
 var d=unit_defs[u[1]]
 var arriving=Arrivals.active(u)
 if rig and rig.model and not rig.model.get("kit",false) and (k in layered or k in crew) and throttle!=rig.low:
  remove(id)
  rig=null
 if rig==null:
  rig=make(u)
  if not d.get("b",false):
   unit_layers(rig,3)
   if crowd:
    # The hull shader pins the body to terrain. Hand it the rig after landing.
    if arriving and not d.get("air",false):rig.dropping=true
    else:crowd.adopt(rig,u,d)
 # A soldier or hull in a match moves with its batch from here on.
 if rig.has("place") and rig.place.kind!=0:return
 if rig.has("plot") and u[9]>0:remove_plot(rig)
 var model=rig.model
 if model and model.get("marine",false):
  update_infantry(rig,u,seat,dt,time,instant)
  return
 var a=rig.root
 var b=rig.body
 var air=d.get("air",false) and not u[13]
 if u[1]=="bridge":
  # By the upper left tile of its two-by-two plate.
  var at=Vector2i(floori(u[3]-.5),floori(u[4]-.5))
  if u[9]>0 or u[7]<=0:
   if decks.get(at,-1)==rig.get("deck_frame",-2):change_deck(at,-1)
  else:
   change_deck(at,int(u[14]))
   rig.deck=at
   rig.deck_frame=int(u[14])
 var q=1.0 if rig.first or instant else 1.-exp(-dt*20.)
 var sailing=d.get("sea",false) and not d.get("buoy",false)
 var position=Vector3(u[3],0.,u[4])
 if sailing and not rig.first:
  # Ease small course corrections, but never turn a replay jump into
  # a high speed crossing or leave the hull short of its paused position.
  if instant or a.position.distance_squared_to(position)>=1.:
   q=1.
   rig.motion_time=time
   rig.speed=0.
  elif dt>0.:
   position=a.position.lerp(position,1.-exp(-dt*14.))
   q=1.-exp(-dt*5.)
  else:q=1.
 var angle=u[5] if not d.get("b",false) or u[1]=="airport" else 0.
 var gun=u[6]
 if rig.model and rig.model.get("emplacement",false):
  # Hold the firing bearing during a burst, even on a new snapshot.
  if instant:gun=u[6]
  elif rig.fire<.16:gun=rig.gun
  else:gun=lerp_angle(rig.gun,u[6],1.-exp(-dt*14.))
  if rig.fire>1.2 and rig.has("elev"):rig.elev=move_toward(rig.elev,0.,dt*.8)
 var turn=angle_difference(rig.yaw,angle)
 rig.yaw=lerp_angle(rig.yaw,angle,q)
 # A hull without a rotating turret uses this heading on the firing
 # frame too. Keep its course smooth while the gun tracks the target.
 if sailing:angle=rig.yaw
 var altitude=flight_height(d)+sin(time*2.+id)*.048 if air else 0.0
 # A transport helicopter settles and climbs at a steady pace.
 if air and u[1]!="fpv" and d.get("facility","")!="airport":altitude*=1.-smoothstep(0.,1.,float(u[14]))
 if u[1]=="fpv":
  altitude=u[14]
  # Tilt into the turn, then pitch forward during the final descent.
  b.rotation.x=lerpf(b.rotation.x,clampf(turn*1.8,-.42,.42),q)
  var diving=1.-smoothstep(.45,1.65,altitude)
  b.rotation.z=lerpf(b.rotation.z,-.08-.5*diving if u[11] else 0.,q)
 if air and d.get("oneWay",false) and d.get("facility","")!="airport":
  # The Shahed is a winged drone: it banks into its turns like a plane.
  b.rotation.x=lerpf(b.rotation.x,clampf(turn*2.4,-.48,.48) if u[11] else 0.,1.-exp(-dt*6.))
 if d.get("facility","")=="airport" and d.get("air",false):
  # Nose points along +X. A turn toward +Z lowers the starboard wing.
  # Poses of 1.5 and up belong to a landing on open ground: 4..5 on final,
  # 2..3 on the ground with 3 - pose the takeoff rotation. That strip has
  # no hangar to fit, so the aircraft keeps its full size.
  var pose=float(u[14])
  rig.field=pose>=1.5
  var approach=plane_approach(pose) if air else 0.
  if not air:
   altitude=0. if rig.field else db.catalog.airport.hangar_mouth[1]
   rig.yaw=angle
  var rotate=(clampf(3.-pose,0.,1.) if rig.field else clampf(-pose,0.,1.)) if not air else 0.
  var roll=clampf(turn*2.4,-.48,.48)*(1.-approach) if air and u[11]!=0 else 0.
  var ease=1.-exp(-dt*6.)
  b.rotation.x=lerpf(b.rotation.x,roll,ease)
  rig.lower_gear=not air or approach>.15
  # Start the flare above the threshold and let the wheels settle on
  # touchdown. A blocked strip keeps approaching planes at cruise height.
  if air:altitude=plane_height(approach,altitude)
  var flare=smoothstep(.52,1.,approach)
  var pitch=.105*rotate+.115*flare-.085*sin(PI*approach)
  if air and not instant and not rig.first and approach==0. and b.position.y<PLANE_HEIGHT-.08:
   pitch+=.16*(1.-b.position.y/PLANE_HEIGHT)
   q=1.-exp(-dt*3.)
  b.rotation.z=lerpf(b.rotation.z,pitch,ease)
  rig.tail_pitch=-clampf(b.rotation.z*1.65,-.13,.21)
  rig.tail_roll=clampf(b.rotation.x*.46,-.22,.22)
  if rig.has("jets"):
   for jet in rig.jets:
    jet.visible=u[11]!=0
    var pulse=1.+.064*sin(time*41.+id)+.052*cos(time*29.+jet.position.z*7.)
    var thrust=1.-.68*approach if air else .27+.91*rotate
    var diameter=.27 if u[1]=="fighter" else .39
    jet.scale=Vector3((.19+.88*thrust)*pulse,diameter*(.71+.29*thrust),1.)
 rig.gun=gun
 a.position=position
 if not d.get("b",false) and not d.get("air",false) and not d.get("sea",false):a.position.y=deck_height(u[3],u[4])
 b.position.y=lerpf(b.position.y,altitude,q)
 if arriving and air:
  var age=maxf(0.,fx.clock-u[37]*.1)
  if u[1]=="heavyBomber":
   Arrivals.fly(b,age,d.speed)
   rig.tail_pitch=-clampf(b.rotation.z*1.65,-.13,.21)
   rig.tail_roll=clampf(b.rotation.x*.46,-.22,.22)
  else:
   b.position.y=altitude+7.*(1.-smoothstep(0.,Arrivals.TOUCHDOWN,age))
 if rig.has("taxi_scale"):
  var lift=1. if rig.get("field",false) else smoothstep(.18,2.48,b.position.y) if air else 0.
  var display_scale=lerpf(rig.taxi_scale,1.,lift)
  b.scale=Vector3.ONE*display_scale*rig.model.s
  rig.shadow.scale=rig.shadow_size*display_scale
 if d.get("sub",false):
  if rig.has("hatch"):rig.hatch.advance(dt)
  var submerged=u.size()>34 and u[34] and u[34].submerged
  # The ocean and land share an opaque field plane at y=-.025. A
  # physical descent hides the model behind that plane (including in rivers).
  # Keep the waterline mesh anchored and express depth with its existing
  # underwater shader; the simulation still controls whether a row is visible.
  var depth=1. if submerged else 0.
  rig.prog=depth if instant or rig.first else move_toward(rig.prog,depth,dt*2.9)
  b.position.y=0.
  for part in rig.parts:
   part.material_override.set_shader_parameter("depth_mix",rig.prog)
 if arriving and not d.get("air",false):
  Arrivals.lower(rig,maxf(0.,fx.clock-u[37]*.1),fx,d.get("sea",false))
 if rig.has("shadow"):
  if Diagonal.slope(u):rig.shadow.rotation.y=Diagonal.slope(u)*PI*.25
  elif k=="gate":
   rig.turned=int(u[14])%2==1
   rig.shadow.rotation.y=PI*.5 if rig.turned else 0.
  else:rig.shadow.rotation.y=-rig.yaw
  if rig.get("individual_cast",false):
   rig.shadow.material_override.set_shader_parameter("pose",Vector3(rig.gun,b.position.y,b.scale.x))
 advance_fire(rig,u,model,angle,dt)
 if u[1]=="airport":
  # The simulation opens the hangar doors ahead of a departure and for an
  # arrival. Follow its 0..1 state so the leaves glide rather than step.
  var opening=clampf(float(u[14]),0.,1.)
  rig.doors=opening if instant or rig.first else move_toward(rig.get("doors",opening),opening,dt*1.9)
 # Indirect fire raises the gun or the rocket pod while it is in action, so
 # the round leaves at the angle it climbs; it lowers again for travel.
 if u[1] in ELEVATE:
  var want=float(ELEVATE[u[1]]) if rig.get("shots",0)>0 and rig.fire<4.5 else 0.
  rig.elev=move_toward(rig.get("elev",0.),want,dt*1.6)
 rig.first=false
 if d.get("surface",false) and u[1]!="pipe" and not (model and model.get("flat",false)):return
 var step=int(u[10]*8.)
 var action=int(u[11])
 if model and model.get("kit",false):
  update_kit(rig,u,d,seat,air,time,action)
  return
 if rig.low:
  if k in crew:
   var n={"worker":0,"rifle":496,"rocket":704}[k]+posmod(roundi((rig.yaw+PI/4)*16./TAU),16)*(31 if k=="worker" else 13)
   if action==1:n+=1+step%12+(12 if u[12] and k=="worker" else 0)
   elif action==2 and k=="worker":n+=25+int(time*7)%6
   if n!=rig.frame:
    rig.frame=n
    rig.parts[0].material_override=sheet("poses-infantry",n,28,33,seat,model.center)
  else:
   var index=layered.find(k)*128
   var hull=posmod(roundi((rig.yaw+PI/4)*64./TAU),64)
   var gun_index=posmod(roundi((rig.gun+PI/4)*64./TAU),64)
   if rig.frame!=hull*64+gun_index:
    rig.frame=hull*64+gun_index
    var mat=rig.parts[0].material_override
    var bot=index+hull
    var top=index+64+gun_index
    mat.set_shader_parameter("rect",Vector4((bot%16)/16.,floor(bot/16.)/40.,1./16.,1./40.))
    mat.set_shader_parameter("upper_rect",Vector4((top%16)/16.,floor(top/16.)/40.,1./16.,1./40.))
    var bearing=hull*TAU/64.
    mat.set_shader_parameter("shift",Vector2(cos(bearing),sin(bearing)*.5/.75)*model.pivot[0]/model.span)
  return
 if model:
  var f=0
  if k=="tank":f=step%6
  if k=="apache":f=int(time*40)%12
  if k=="mill":
   rig.prog=move_toward(rig.prog,5. if u[18].size()>0 else 0.,dt*6.)
   f=roundi(rig.prog)
  if k in ["worker","rifle","rocket"]:
   f=0 if not action else 1+step%12
   if k=="worker" and action==2:f=13+int(time*12)%12
   elif k=="worker" and u[12]:f=25+step%12
  if rig.frame!=f:
   for j in rig.parts.size():rig.parts[j].mesh=meshes[int(model.frames[f][j][0])]
   rig.frame=f
  b.rotation.y=-rig.yaw
  if model.turret:
   for j in range(2 if k=="tank" else 1,rig.parts.size()):
    rig.parts[j].rotation.y=rig.yaw-rig.gun
   var tip=rig.parts.back()
   var recoil=clampf(1.-rig.fire*4.,0.,1.)*(.21 if k=="humvee" else .42 if k=="ship" else .88)
   tip.position=Vector3(model.pivot[0],0.,0.)-tip.transform.basis.x*recoil
  elif k=="lab":rig.parts[1].rotation.y=time
  elif k=="port":rig.parts[1].rotation.y=.53*sin(time*.45)
  elif k=="apache":rig.parts[1].rotation.y=time*19.
  if d.get("b",false):b.scale.y=model.s
 elif k=="field":
  if u[9]>0:
   rig.sprite.scale=Vector3.ONE*d.size
   rig.sprite.material_override=sheet("crops",0,2,2,seat,.5,true,false,true)
  else:draw_plot(rig,u,{"texture":"crops","slot":0,"cols":2,"rows":2,"anchor":.5})
 elif not d.get("b",false):
  var sp=rig.sprite
  var c=1
  angle=rig.yaw+PI/4
  if k in ["rifle","worker","medic","rocket"]:
   var row=(0 if k=="worker" else 2)+int(sin(angle)<-.03)
   var f=5 if u[12] or k=="rocket" else 3+int(time*6)%2 if action==2 else step%3 if action else 0
   sp.material_override=sheet("people",row*6+f,6,4,seat,.92)
   sp.scale=Vector3(-.84 if cos(angle)<0 else .84,.84,1.)
  else:
   var direction=posmod(roundi((PI/2-angle)/(PI/4)),8)
   var col=mini(direction,8-direction)
   var r={"tank":["tanks",c],"aa":["defense",c],"arty":["armor",2],"ship":["warships",c],"cruiser":["fleet",0],"boat":[["fleet",1],["ships",0],["fleet",2],["ships",1]][c],"bomber":["planes",2],"jet":["fighters",maxi(0,c-1)]}[k]
   var width=lengths[k][col]*1.15/28.284
   sp.material_override=sheet(r[0],r[1]*5+col,5,4 if r[0] in ["tanks","defense","warships"] else 3,seat,.5 if d.get("air",false) else .67)
   sp.scale=Vector3(-width if direction>4 else width,width,width)

 else:b.scale.y=1.


# The solid parts of a gate as boxes in metres, the model running along Z:
# the two towers or jamb piers on the outer tiles, the leaves across the
# opening while they are shut, and the portal truss of the heavy gate. The
# frame is turn + 2*open + 4*heavy, as engine/barriers.mjs picks it. Boxes
# run tall so towers and masts hide what stands behind them.
const GATE_BOXES={
 "heavy":[[Vector3(-2.25,0.,9.6),Vector3(2.25,16.,14.4)],[Vector3(-2.25,0.,-14.4),Vector3(2.25,16.,-9.6)],[Vector3(-.85,6.3,-9.6),Vector3(.85,16.,9.6)]],
 "light":[[Vector3(-1.75,0.,9.6),Vector3(1.75,16.,14.4)],[Vector3(-1.75,0.,-14.4),Vector3(1.75,16.,-9.6)]],
 "leaves":{"heavy":[Vector3(-.3,0.,-9.6),Vector3(.3,6.,9.6)],"light":[Vector3(-.35,0.,-9.6),Vector3(.35,5.1,9.6)]}}
func gate_material(base,frame,span):
 var tag="gate-%d-%d"%[base.get_instance_id(),frame]
 if sheets.has(tag):return sheets[tag]
 var kind="heavy" if (frame&4) else "light"
 var list=GATE_BOXES[kind].duplicate()
 if not (frame&2):list.append(GATE_BOXES.leaves[kind])
 var lo=PackedVector3Array()
 var hi=PackedVector3Array()
 # One tile is 4.8 m and the sprite is span tiles wide. A turned gate runs along X.
 var k=1./(4.8*float(span))
 for b in list:
  var a=b[0]*k
  var c=b[1]*k
  if frame&1:
   a=Vector3(a.z,a.y,a.x)
   c=Vector3(c.z,c.y,c.x)
  lo.append(Vector3(minf(a.x,c.x),a.y,minf(a.z,c.z)))
  hi.append(Vector3(maxf(a.x,c.x),c.y,maxf(a.z,c.z)))
 var m=base.duplicate()
 m.set_shader_parameter("boxes",list.size())
 m.set_shader_parameter("box_lo",lo)
 m.set_shader_parameter("box_hi",hi)
 sheets[tag]=m
 return m

# One frame of a building sheet: texture, slot, columns, rows, span and anchor.
func frame_sheet(f,seat,solid=Vector2.ZERO):
 return sheet(f.texture,int(f.slot),int(f.cols),int(f.rows),seat,f.anchor,false,false,false,solid)

# Half extents along world x and z of the solid a building frame stands on,
# kept a little inside the art so troops hugging a wall still draw over it.
# Friendly troops walk through a gate, so only its arch line counts.
func depth_lot(k,model,variant=0):
 var fp=model.get("footprint",[1,1])
 var x=float(fp[0])
 var z=float(fp[1])
 if k=="gate":
  x=0.
  z=maxf(float(fp[0]),float(fp[1]))
  if int(variant)%2==1:
   x=z
   z=0.
 elif k=="airport" and int(variant)%2==1:
  x=float(fp[1])
  z=float(fp[0])
 return Vector2(maxf(0.,x*.5-.2),maxf(0.,z*.5-.2))

# Quarter turns clockwise of a building that can face four ways.
func facing(u):
 return posmod(roundi(float(u[5])/(PI*.5)),4) if u[1]=="airport" else 0
func site_tile(model,frame):
 if model.has("turns"):
  # The live mesh turns by itself. Only its sites and wrecks are per direction.
  var t=model.turns[posmod(int(frame),4)]
  if not t.has("kit"):
   for key in model:
    if key!="turns" and not t.has(key):t[key]=model[key]
   t.turn=posmod(int(frame),4)
  return t
 if not model.has("variants"):return model
 return model.variants[clampi(int(frame),0,model.variants.size()-1)]

# The floor shader projects the baked road onto local X/Z. Every piece
# (straight, bend, junction or dead end) fills exactly its two-tile plate,
# so neighbouring pieces meet edge to edge with no gap and no overlap.
# Variants follow ROAD_FRAMES in engine/barriers.mjs.
static func road_scale(_variant):
 return Vector3.ONE

func damage_point(rig,frame,index):
 var tile=rig.tile if rig.get("angled",false) else site_tile(rig.model,frame)
 var p=tile.fire[index]
 return rig.root.position+rig.body.transform*Vector3(p[0],p[1],p[2])

# Never mutate a shared healthy material. Cache by the actual frame so
# alternate city lots, gate rotations and repairs do not inherit old marks.
func damaged_material(base,tile,slot,seat,level,tiles):
 if not level:return base
 var turn=int(tile.get("turn",0))
 var tag="damage-%s-%d-%d-%d-%d"%[tile.get("texture",tile.get("shared","shared")),slot,seat,level,turn]
 if sheets.has(tag):return sheets[tag]
 var mat=cut(base.duplicate())
 mat.set_shader_parameter("damage_span",tile.span)
 mat.set_shader_parameter("breach",level==3)
 var radius=clampf(tiles*.26,.32,1.05)*[0.,.52,.8,1.][level]
 for j in (2 if level==3 and tiles>=3 else 1):
  var p=tile.fire[j]
  for r in turn:p=[-p[2],p[1],p[0]]
  var spot=Vector3(.707107*(p[0]-p[2]),.353553*(p[0]+p[2])-.866025*p[1],radius)
  mat.set_shader_parameter("break_b" if j else "break_a",spot)
 sheets[tag]=mat
 return mat

func advance_fire(rig,u,model,angle,dt):
 if u[16]!=rig.last:
  # Native leader sheets have no authored melee clip yet. Preserve their
  # real idle/run poses instead of using the generic rifle recoil pose.
  if u[1]!="president":rig.fire=0.
  rig.last=u[16]
  rig.shots=rig.get("shots",0)+1
 if model and model.get("kit",false) and rig.fire==0. and not model.turret:rig.yaw=angle
 rig.fire+=dt

# Baked infantry only need a ground transform, a firing clock and their
# atlas frame. Keep moving units interpolated without running the mesh
# updates for pitch, doors, controls, road surfaces and vehicle parts.
func update_infantry(rig,u,seat,dt,time,instant):
 var model=rig.model
 var angle=u[5]
 var yaw=lerp_angle(rig.yaw,angle,1. if rig.first or instant else 1.-exp(-dt*20.))
 rig.yaw=yaw
 var ground=0. if decks.is_empty() else deck_height(u[3],u[4])
 var point=Vector3(u[3],ground,u[4])
 if rig.root.position!=point:rig.root.position=point
 if rig.shadow.rotation.y!=-yaw:rig.shadow.rotation.y=-yaw
 rig.gun=u[6]
 advance_fire(rig,u,model,angle,dt)
 rig.first=false
 update_soldier(rig,u,seat,time,int(u[11]))

# A soldier's or worker's frame for what it is doing.
func update_soldier(rig,u,seat,time,action):
 var c=rig.model.clips
 var pose=c.idle
 if c.has("fall") and c.has("fallFrames") and surge_reactions.has(int(u[0])):
  var reaction=surge_reactions[int(u[0])]
  if surge_tick>=reaction.x and surge_tick<reaction.y:
   infantry_frame(rig,seat,SurgeAnimation.frame(reaction.x,reaction.y,surge_tick,int(c.fall),int(c.fallFrames)))
   return
 # The construction worker walks, carries its load on the shoulder and
 # swings the tool for its job. A hand-to-hand blow uses the hammer.
 if c.has("work"):
  if action!=2 and not db.civ_keys.has(int(rig.civ)):rig.trade=worker_trade(c,u)
  if action==1:pose=(c.carry if u[12] else c.run)+posmod(floori(u[10]*c.strides/c.strideLength),int(c.strides))
  elif action==2:pose=c[work_clip(c,u)]+posmod(int(time*9.)+int(u[0]),int(c.workFrames))
  elif int(u[16])>0 and rig.fire<.6:pose=c.work+mini(int(c.workFrames)-1,floori(rig.fire/.6*c.workFrames))
  infantry_frame(rig,seat,int(pose))
  return
 # The scout dog gallops, stands, and now and then puts its nose down.
 if c.has("sniff"):
  if action==1:pose=c.run+posmod(floori(u[10]*c.strides/c.strideLength),int(c.strides))
  elif posmod(int(time*.35)+int(u[0]),3)==0:pose=c.sniff+posmod(int(time*5.),int(c.sniffFrames))
  infantry_frame(rig,seat,int(pose))
  return
 var still=action==0
 var brace=still and u.size()>28 and u[28]=="stand"
 var low=rig.get("kneel_time",0.)
 if not brace:low=0.
 elif rig.get("brace",false):low=minf(.26,low+maxf(0.,time-rig.get("clock",time)))
 rig.clock=time
 rig.brace=brace
 rig.kneel_time=low
 if action==1:pose=c.run+posmod(floori(u[10]*c.strides/c.strideLength),int(c.strides))
 elif brace:pose=minf(c.low,c.kneel+floor(low/.065))
 elif rig.fire<.64:pose=c.aim
 if rig.fire<.105:pose=c.lowFire if low>.16 else c.fire
 # The Invoker keeps his staff raised while he concentrates.
 if action==0 and u[1]=="invoker" and u.size()>34 and u[34] is Dictionary:
  var rite=u[34].get("invocation")
  if rite is Dictionary and rite.get("cast"):pose=c.fire if posmod(int(time*1.6),2) else c.aim
 infantry_frame(rig,seat,int(pose))

# Extra directions share the hull shader and keep the original sheet for
# cardinal runs. A destroyed neighbor can turn a joint back into a straight.
func update_diagonal(rig,u,d,seat,frame):
 var slope=Diagonal.slope(u)
 var gate=slope!=0
 var stage=0
 if u[9]>0:
  var progress=1.-float(u[9])/(d.time*10.)
  stage=1 if progress<=0. else 2 if progress<.3 else 3 if progress<.7 else 4
 var hp=float(u[7])/u[8]
 var level=0 if stage else 3 if hp<.25 else 2 if hp<.42 else 1 if hp<.65 else 0
 rig.static_row=u
 if rig.frame==frame and rig.get("stage")==stage and rig.get("damage")==level:return
 rig.angled=true
 rig.stage=stage
 rig.frame=frame
 rig.variant=frame
 rig.damage=level
 rig.erase("work")
 rig.lit_site=""
 rig.shadow.material_override=shades[1]
 rig.shadow.scale=Vector3(.96,1.,6.*sqrt(2.)) if gate else Vector3.ONE
 rig.sprite.mesh=diagonals.mesh(frame)
 rig.sprite.scale=Vector3(1.,[1.,1.,.18,.52,.84][stage],1.)
 var fire=[[2.5*slope,1.3,2.5],[-2.5*slope,1.3,-2.5]] if gate else [[0.,.74,0.]]
 rig.tile={"texture":"diagonal","span":9. if gate else 2.,"fire":fire}
 var base=armor(seat,rig.model)
 if stage==1:
  var tag="diagonal-plan-%d"%seat
  if not sheets.has(tag):
   sheets[tag]=cut(base.duplicate())
   sheets[tag].set_shader_parameter("blueprint",true)
  base=sheets[tag]
 rig.sprite.material_override=damaged_material(base,rig.tile,frame,seat,level,d.size)

# Work going on at a site: welding arcs, falling sparks and a little dust while
# its timer runs down, and a ring of dust the moment it is finished.
# Straight toward the camera: moves an effect in front of a drawing without
# moving it on the screen.
const NEARER=Vector3(.6124,.5,.6124)
const NO_WELDING=["farm","field","home","lumber","oilfield"]
func site_life(rig,u,d):
 var now=fx.clock
 var left=float(u[9])
 var before=float(rig.get("left",left))
 rig.left=left
 var size=Vector2(d.size[0],d.size[1]) if d.size is Array else Vector2(float(d.size),float(d.size))
 var at=Vector3(u[3],0.,u[4])
 if left<=0.:
  # Not for a jump through a replay, only for the last stretch of work.
  if before>0. and before<30. and not throttle:
   var wide=maxf(size.x,size.y)
   fx.ring(at,now,wide*1.05,wide*2.3,1.3,Color(.76,.68,.53,.75))
   for i in 6+int(wide)*2:
    var way=TAU*i/(6.+int(wide)*2)
    var out=Vector3(cos(way)*size.x,0.,sin(way)*size.y)*.5
    fx.puff(at+out+Vector3(0.,.12,0.)+NEARER*wide*.35,out.normalized()*1.1+Vector3(0.,.25,0.),now+.02*(i%3),1.9,.45,1.5,Color(.76,.69,.56,.62),1.6,.14)
  return
 if left<before:rig.working=now+.7
 if throttle or now>float(rig.get("working",-1.)) or float(rig.get("working",-1.))-now>1.:return
 var next=float(rig.get("spark",-1.))
 if now<next and next-now<3.:return
 rig.spark=now+randf_range(.18,1.3)
 var spot=at+Vector3(randf_range(-.36,.36)*size.x,0.,randf_range(-.36,.36)*size.y)
 var part=1.-left/maxf(d.time*10.,1.)
 if u[1] in NO_WELDING or randf()<.3:
  fx.puff(spot+Vector3(0.,.12,0.)+NEARER*size.x,Vector3(randf_range(-.2,.2),.35,randf_range(-.2,.2)),now,1.4,.18,.62,Color(.74,.67,.54,.42),1.4,.2)
  return
 spot.y=.25+randf()*(.25+.75*part)
 spot+=NEARER*size.x*1.1
 for i in randi_range(2,4):
  fx.flash(spot,now+i*.085,.055,randf_range(.75,1.25),Color(.78,.90,1.),2)
  fx.flash(spot,now+i*.085,.08,2.1,Color(.42,.60,1.,.62),0)
 for i in 6:fx.puff(spot,Vector3(randf_range(-.8,.8),randf_range(.1,.9),randf_range(-.8,.8)),now+randf()*.25,.6,.07,.03,Color(1.,.76,.34,1.),.01,-1.6)

func update_kit(rig,u,d,seat,air,time,action):
 var model=rig.model
 var body=rig.body
 if model.get("marine",false):
  update_soldier(rig,u,seat,time,action)
  return
 # A full timer is still a walkable plan. Only actual builder work advances
 # the site, so pausing, leaving sight and returning never restart the art.
 var variant=facing(u) if u[1]=="airport" else int(u[14])
 if (u[1]=="gate" and variant>=8) or (u[1] in ["wall","reinforced"] and variant>=16):
  update_diagonal(rig,u,d,seat,variant)
  return
 if rig.get("angled",false):
  rig.angled=false
  rig.frame=-1
  rig.sprite.mesh=fine_quad if u[1]=="gate" else quad
  rig.shadow.scale=Vector3.ONE
 var tile=site_tile(model,variant)
 rig.tile=tile
 rig.variant=variant
 if d.get("b",false):light_site(rig,tile,u[9]<=0)
 if model.get("flat",false) and d.get("b",false):
  rig.static_row=u if u[0]>0 and not tile.has("anim") and not d.get("damage",0) else null
 if u[9]>0 and tile.has("work") and u[9]<d.time*10:
  var progress=1.-u[9]/(d.time*10.)
  var stage=tile.work[0 if progress<.3 else 1 if progress<.7 else 2]
  var slot=int(stage.slot)
  if rig.get("work",-1)!=slot:
   if not rig.has("sprite"):
    # Mesh buildings use the same projection until their moving parts go live.
    for part in rig.parts:part.visible=false
    body.rotation.y=0.
    rig.sprite=piece(body,quad,null)
    rig.sprite.custom_aabb=AABB(Vector3(-.8,-.2,-.8),Vector3(1.6,1.6,1.6))
   rig.sprite.scale=Vector3.ONE*stage.span
   rig.sprite.material_override=frame_sheet(stage,seat,depth_lot(u[1],model,variant))
   rig.work=slot
  site_life(rig,u,d)
  return
 if rig.has("work"):
  site_life(rig,u,d)
  rig.erase("work")
  rig.frame=-1
  if not model.get("flat",false):
   rig.sprite.queue_free()
   rig.erase("sprite")
   for part in rig.parts:part.visible=true
 # Never compress the vertical component of a pre-projected sprite.
 # Switch material once per construction state, not every frame.
 var planned=u[9]>0
 if d.get("b",false) and rig.get("planned",false)!=planned:
  rig.planned=planned
  rig.damage=0
  rig.frame=-1
  for part in rig.parts:
   if planned:
    part.material_override=cut(armor(seat,model).duplicate())
    part.material_override.set_shader_parameter("blueprint",true)
   else:part.material_override=armor(seat,model)
 var level=0
 if tile.has("fire") and not planned:
  var hp=float(u[7])/u[8]
  level=3 if hp<.25 else 2 if hp<.42 else 1 if hp<.65 else 0
 if model.get("flat",false):
  if u[1]=="field" and not planned:
   draw_plot(rig,u,tile)
   return
  if u[1] in ["hq","townCenter","samSite","bunker"] and not planned:point_defense(rig,u[1])
  var frame=int(tile.slot)
  # Standing buildings with moving parts loop their baked frames, each from its own phase.
  if tile.has("anim") and not planned:frame=int(tile.anim.start)+posmod(int(time*tile.anim.fps)+int(u[0])*7,int(tile.anim.count))
  if rig.frame!=frame or rig.get("damage",0)!=level:
   rig.sprite.scale=Vector3.ONE*tile.span
   if u[1]=="road":
    rig.sprite.scale=road_scale(variant)*tile.span
    # Junctions cover the ends of straight pieces. Stagger adjacent
    # shoulders below other surfaces to avoid coplanar flicker.
    var layer=(floori(u[3])&1)+2*(floori(u[4])&1)
    if variant>=2 and variant<=10:layer+=4
    rig.sprite.position.y=-.018+.002*layer
   var floor_tile=u[1] in ["field","road","bridge","runway"]
   var base=sheet(tile.texture,frame,int(tile.cols),int(tile.rows),seat,tile.anchor,false,floor_tile,planned,Vector2(.5,.5) if u[1]=="bridge" else Vector2.ZERO if floor_tile or u[1]=="gate" else depth_lot(u[1],model,u[14]))
   # Gates get stand-in boxes for their towers and opening instead of a solid lot.
   if u[1]=="gate":base=gate_material(base,int(u[14]),tile.span)
   rig.sprite.material_override=damaged_material(base,tile,frame,seat,level,d.size)
   rig.tile=tile
   rig.damage=level
   rig.frame=frame
  return
 if tile.has("fire") and not planned and rig.get("damage",0)!=level:
  # Only the stationary pad or gun chassis takes damage. Doors, missiles
  # and swiveling barrels retain their original material and animation.
  var idx=model.keys.find("pad" if model.keys.has("pad") else "body")
  rig.parts[idx].material_override=damaged_material(armor(seat,model),tile,model.portrait,seat,level,d.size)
  rig.damage=level
 body.rotation.y=-rig.yaw
 if not d.get("b",false) and not d.get("air",false):vehicle_motion(rig,d,u,time)
 if u[1]=="silo":silo_launch(rig,float(u[14]))
 for j in rig.parts.size():
  var part=rig.parts[j]
  if u[1]=="airport":
   var leaf=model.keys[j]
   # Telescoping leaves: each slides its own distance into the pylon pocket.
   if leaf.begins_with("door"):part.position.z=float(model.doors[leaf])*smoothstep(0.,1.,rig.doors)
   continue
  if u[1]=="fpv":
   if model.keys[j].begins_with("blade"):part.rotation.y=time*37.+j
   elif model.keys[j]=="prop":part.rotation.x=time*37.
   continue
  if u[1]=="silo":continue
  if u[1]=="pipe":
   var mask=int(u[34].mask) if u.size()>34 and u[34] else 15
   part.visible=j==0 or bool(mask & (1<<(j-1)))
   body.rotation.y=0
   continue
  match model.keys[j]:
   "freight":
    # A missing manifest is private on another seat. A newly trained
    # or stopped local truck has no trade order and carries nothing.
    var loaded=true
    if u.size()>34:
     if u[34]:loaded=u[34].load>0
     elif u[1]=="trade" and seat==local_seat:loaded=false
    if part.visible!=loaded:
     part.visible=loaded
     if u[1]=="trade":fit_tractor(rig,loaded)
   "turret","barrel":
    part.rotation.y=rig.yaw-rig.gun
    if model.get("emplacement",false) and not model.has("trunnion"):
     var anchor=model.frames[0][j]
     part.position=Vector3(anchor[1],anchor[2],anchor[3])-part.basis.x*model.recoil*pow(maxf(0.,1.-rig.fire/.26),2.)
    var lift=float(rig.get("elev",0.))
    if model.keys[j]=="barrel":
     var kick=model.recoil*pow(maxf(0.,1.-rig.fire/.24),2.)
     pose_barrel(rig,lift,kick)
    elif not model.keys.has("barrel") and not model.get("emplacement",false):part.rotation.z=lift
   "dome":part.rotation.y=time*.9
   "rotor":part.rotation.y=time*18.
   # The rear rotor of a tandem helicopter meshes with the front one.
   "rotor2":part.rotation.y=-time*18.
   "tail":part.rotation.z=time*31.
   "stabL","stabR":
    var side=1. if model.keys[j]=="stabL" else -1.
    # Canards sit ahead of the wing, so they pitch the other way.
    var turn=-1. if model.get("canard",false) else 1.
    part.rotation.z=clampf(rig.tail_pitch*turn+side*rig.tail_roll,-.32,.32)
   "gear":
    var lowered=1. if rig.get("lower_gear",not air) else 0.
    rig.gear=move_toward(rig.get("gear",lowered),lowered,minf(.12,maxf(0.,time-rig.get("gear_time",time)))*2.8)
    rig.gear_time=time
    part.visible=rig.gear>.01
    part.position.y=(1.-rig.gear)*.16
 if d.get("carry",0) and not d.get("b",false):load_lights(rig,u,d)

# The shared meshes are centered on the complete semi. Keep a detached
# tractor, its shadow and wheel dust centered on the same road position.
func fit_tractor(rig,loaded):
 var cab=rig.parts[0]
 if not rig.has("coupled"):
  rig.coupled=rig.model
  var bounds=cab.get_aabb()
  rig.cab_offset=-bounds.get_center().x
  rig.tractor=rig.model.duplicate()
  rig.tractor.footprint=[bounds.size.x,bounds.size.z]
 rig.model=rig.coupled if loaded else rig.tractor
 cab.position.x=0. if loaded else rig.cab_offset
 rig.length=rig.model.footprint[0]
 rig.shadow.scale.x=rig.length
 rig.shadow.scale.z=rig.model.footprint[1]

# A loaded transport lights a row of cabin windows along its roof, one more
# for each share of its capacity filled. An empty transport shows none.
var light_on
var light_off
var light_spots={}
func load_lights(rig,u,d):
 # Short rows (tests, previews) carry no load.
 var full=clampf(float(u[29])/float(d.carry),0.,1.) if u.size()>29 else 0.
 if not rig.has("lights"):
  if full<=0.:return
  make_lights(rig,u,d)
 var n=rig.lights.size()
 var lit=ceili(full*n-.001)
 if rig.get("lit",-1)==lit:return
 rig.lit=lit
 for j in n:
  rig.lights[j].visible=lit>0
  rig.lights[j].material_override=light_on if j<lit else light_off
func make_lights(rig,u,d):
 if light_on==null:
  light_on=StandardMaterial3D.new()
  light_on.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
  light_on.albedo_color=Color("ffd877")
  light_off=StandardMaterial3D.new()
  light_off.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
  light_off.albedo_color=Color("1f272a")
 var n=clampi(int(d.carry/2),3,8)
 var look=u[1]+rig.model.get("tops","")
 if not light_spots.has(look):light_spots[look]=roof_line(rig,d,n)
 var spots=light_spots[look]
 var s=maxf(rig.model.s,.001)
 var size=clampf(rig.model.footprint[0]*.06,.13,.22)
 var box=BoxMesh.new()
 box.size=Vector3(size*.72,size*.3,size*.56)/s
 rig.lights=[]
 for p in spots:
  var v=piece(rig.body,box,light_off)
  v.position=p+Vector3(0.,size*.1/s,0.)
  rig.lights.append(v)
# The cabin or cargo hold along the hull: the rear deck of a ground vehicle,
# the cabin of a helicopter ahead of its tail boom, the hold of an aircraft
# or a boat. Each window sits on the highest point of the centerline there
# over the hull, never on a turret, a spinning rotor or landing gear.
const HOLD={"lift":[.5,.8],"airlift":[.3,.7]}
static func roof_line(rig,d,n):
 var verts=[]
 for j in rig.parts.size():
  if rig.model.keys[j] in ["rotor","rotor2","tail","gear","turret","barrel","dome"]:continue
  var at=rig.parts[j].position
  for v in rig.parts[j].mesh.surface_get_arrays(0)[Mesh.ARRAY_VERTEX]:verts.append(v+at)
 var lo=INF
 var hi=-INF
 var wide=0.
 for v in verts:
  lo=minf(lo,v.x)
  hi=maxf(hi,v.x)
  wide=maxf(wide,absf(v.z))
 var span=HOLD.get(str(d.get("k","")),[.25,.7] if d.get("sea",false) else [.06,.34])
 var length=hi-lo
 var out=[]
 for j in n:
  var x=lo+length*lerpf(span[0],span[1],j/maxf(1.,n-1.))
  var top=-INF
  for v in verts:
   if absf(v.x-x)<length*.05 and absf(v.z)<wide*.18:top=maxf(top,v.y)
  if top==-INF:top=0.
  out.append(Vector3(x,top,0.))
 return out

const ELEVATE={"arty":.52,"superArty":.52,"mlrs":.36}
const WHEELED=["lav","apc","humvee","truck","trade","recovery","radar","sam","mlrs"]
# Hulls answer to their own movement: they squat when they pull away, dip when
# they stop, lean out of turns and rock back when the main gun fires. Ships
# ride a slow swell. Land vehicles raise dust and ships push a wake.
func vehicle_motion(rig,d,u,time):
 # No wheel dust, wake or wave motion while still suspended.
 if rig.has("suspended"):return
 var dt=clampf(time-rig.get("motion_time",time),0.,.1)
 rig.motion_time=time
 var pos=rig.root.position
 var prev=rig.get("motion_pos",pos)
 rig.motion_pos=pos
 var heading=Vector3(cos(rig.yaw),0.,sin(rig.yaw))
 var speed=rig.get("speed",0.)
 var accel=0.
 var turning=0.
 if dt>0.:
  var now=(pos-prev).dot(heading)/dt
  var smooth=lerpf(speed,now,1.-exp(-dt*8.))
  accel=clampf((smooth-speed)/dt,-6.,6.)
  speed=smooth
  turning=clampf(angle_difference(rig.get("motion_yaw",rig.yaw),rig.yaw)/dt,-3.,3.)
 rig.speed=speed
 rig.motion_yaw=rig.yaw
 var sea=d.get("sea",false)
 var lean=.05 if u[1] in WHEELED else .022
 var pitch=clampf(.016*accel,-.06,.06)
 var roll=clampf(-lean*turning*absf(speed)*.35,-.07,.07)
 var heave=0.
 if sea:
  var phase=float(u[0])*1.7
  # Do not amplify small tick-to-tick speed changes at a long bow.
  pitch=.003*accel+.014*sin(time*.8+phase)
  roll=roll*.45+.025*sin(time*.6+phase*1.3)
  heave=.025*sin(time*1.1+phase)
  update_wake(rig,heading,speed)
 var ease=1.-exp(-dt*7.)
 rig.pitch=lerpf(rig.get("pitch",0.),pitch,ease)
 rig.roll=lerpf(rig.get("roll",0.),roll,ease)
 # A short rock against the shot, gone a quarter second after firing.
 var rock=0.
 if rig.model.turret and rig.fire<.25 and u[1] in ARMOR:rock=.045*sin(rig.fire*25.)*(1.-rig.fire/.25)
 var rel=rig.gun-rig.yaw
 rig.body.rotation.z=rig.pitch+rock*cos(rel)
 rig.body.rotation.x=rig.roll-rock*sin(rel)
 if sea and not d.get("sub",false):rig.body.position.y=heave
 if throttle:
  if rig.has("trail") and rig.trail.emitting:rig.trail.emitting=false
  return
 var moving=absf(speed)>.35
 if sea:return
 if moving or rig.has("trail"):
  leave_trail(rig,moving,sea,rig.root.position-heading*rig.model.footprint[0]*.5,-heading)

# Dust behind wheels and tracks, foam behind a ship: a puff every fifth of a
# second in the same batch as all other smoke.
func leave_trail(rig,moving,sea,at,back):
 if not rig.has("trail"):rig.trail={"emitting":false,"next":0.}
 rig.trail.emitting=moving
 if not moving:return
 var now=fx.clock
 if now<rig.trail.next and rig.trail.next-now<1.:return
 rig.trail.next=now+(.16 if sea else .2)
 var wide=rig.model.footprint[1]*float(rig.model.get("s",1.) if not sea else 1.)*.35
 var aside=Vector3(-back.z,0.,back.x)*wide*sin(now*37.+rig.look)
 if sea:
  # Two sides of foam that spread and flatten out behind the stern.
  var beam=float(rig.model.footprint[1])
  for side in [-1.,1.]:
   var out=Vector3(-back.z,0.,back.x)*side
   fx.puff(at-back*.25+out*beam*.22,back*.1+out*.22,now,2.1,.28+beam*.22,.75+beam*.5,Color(.86,.95,.97,.34),1.1,0.)
 else:fx.puff(at+back*.12+aside+Vector3(0.,.08,0.),back*.45+Vector3(0.,.14,0.),now,1.7,.22,.92,Color(.68,.59,.44,.46),1.2,.10)

class Wake extends MeshInstance3D:
 var emitting:bool:
  get:return visible
  set(value):visible=value

 func _init(shared):
  mesh=shared
  cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

# One shared waterline mesh instead of a particle emitter per ship.
var wake_mesh
func update_wake(rig,heading,speed):
 if throttle or speed<.08 or rig.prog>=.5:
  if rig.has("trail"):rig.trail.emitting=false
  return
 if not wake_mesh:
  wake_mesh=PlaneMesh.new()
  var foam=ShaderMaterial.new()
  foam.shader=preload("res://wake.gdshader")
  wake_mesh.material=foam
 if not rig.has("trail"):
  rig.trail=Wake.new(wake_mesh)
  rig.root.add_child(rig.trail)
 var length=minf(3.,speed*1.35)
 var width=rig.model.footprint[1]*rig.model.s
 rig.trail.emitting=true
 rig.trail.rotation.y=-rig.yaw
 rig.trail.position=-heading*(rig.length*.43+length*.5)+Vector3.UP*.025
 rig.trail.scale=Vector3(length*.5,1.,width*.52+length*.28)


# The launch sequence, by simulation ticks since the order: the doors roll
# back, steam vents from the shaft while the missile rises on its elevator,
# ignition floods the pad with smoke near tick 42 and the missile hangs on
# its flame until the point of no return (tick 50), then climbs ever faster
# into a long smoke column that outlives it.
static func silo_rise(phase,height):
 if phase<42.:return lerpf(-height,.5,smoothstep(16.,42.,phase))
 if phase<50.:return .5+(phase-42.)*.09
 var s=phase-50.
 return 1.22+.072*s+.11*s*s

func silo_launch(rig,phase):
 var model=rig.model
 rig.body.rotation.y=0.
 var travel=smoothstep(0.,16.,phase)*(1.-smoothstep(63.,82.,phase))
 var rise=silo_rise(phase,model.missileHeight)
 var rocket=rig.parts[model.keys.find("missile")]
 rig.parts[model.keys.find("west")].position.x=-model.travel*travel
 rig.parts[model.keys.find("east")].position.x=model.travel*travel
 rocket.visible=phase>16. and phase<84.
 rocket.position.y=rise
 if not rig.has("shaft"):
  var box=rocket.get_aabb()
  rig.shaft=Vector3(box.get_center().x,0.,box.get_center().z)
 var last=float(rig.get("launch_phase",-1.))
 rig.launch_phase=phase
 var step=phase-last
 if last<0. or step<0. or step>30.:
  # A new launch, a jump into the middle of one, or the study loop.
  rig.column=1.
  rig.vent=0.
  return
 var now=fx.clock
 var shaft=rig.root.to_global(rig.shaft)
 var nozzle=rocket.to_global(Vector3(rig.shaft.x,0.,rig.shaft.z))
 # Steam vents from the shaft while the doors open and the missile rises.
 if phase>2. and phase<42.:
  rig.vent+=step
  while rig.vent>=1.2:
   rig.vent-=1.2
   var dir=Vector3(randf_range(-1,1),0,randf_range(-1,1)).normalized()
   fx.puff(shaft+dir*randf_range(.3,1.3)+Vector3(0,.3,0),dir*.5+Vector3(0,1.5,0),now,2.8,.8,2.6,Color(.96,.96,.95,.55),1.,.35)
 # Ignition: a flash and a ground cloud bursting out of the shaft.
 if last<42. and phase>=42.:
  fx.flash(shaft+Vector3(0,1.,0),now,.5,7.,Color(1.,.82,.5),0)
  fx.flash(shaft+Vector3(0,.8,0),now,.25,4.5,Color(1.,.9,.7),2)
  for j in 26:
   var dir=Vector3.RIGHT.rotated(Vector3.UP,TAU*j/26.+randf()*.2)
   fx.puff(shaft+Vector3(0,.4,0),dir*randf_range(3.5,6.5)+Vector3(0,.7,0),now+randf()*.15,randf_range(6.,8.5),1.5,randf_range(4.5,6.5),Color(.87,.85,.81,.85),1.25,.2)
 # The exhaust keeps billowing out of the shaft until the missile clears.
 if phase>=42. and phase<62.:
  rig.vent+=step
  var strength=1.-smoothstep(50.,62.,phase)
  while rig.vent>=.6:
   rig.vent-=.6
   var dir=Vector3(randf_range(-1,1),0,randf_range(-1,1)).normalized()
   fx.puff(shaft+Vector3(0,.5,0),dir*randf_range(2.,4.)*strength+Vector3(0,1.2,0),now,randf_range(4.,6.),1.,3.2,Color(.83,.81,.77,.75*strength+.1),1.2,.25)
 # Flame, glow and the smoke column while the missile is out.
 if rocket.visible and phase>=42.:
  var speed=0. if phase<50. else (.072+.22*(phase-50.))*10.
  var long=lerpf(2.6,10.,clampf(speed/40.,0.,1.))
  var flicker=.9+.1*sin(now*61.)+.05*sin(now*37.)
  fx.light(nozzle,1.,Color(1.,.6,.24,.95),3,Vector3.UP*long*flicker,1.7)
  fx.light(nozzle,1.,Color(1.,.92,.74,1.),3,Vector3.UP*long*.55*flicker,.8)
  fx.light(nozzle-Vector3(0,.4,0),5.*flicker,Color(1.,.58,.22,.9),0)
  fx.light(nozzle-Vector3(0,.2,0),2.4*flicker,Color(1.,.85,.6,.9),2)
  var low=1.-smoothstep(2.,14.,nozzle.y)
  if low>0.:fx.light(shaft+Vector3(0,.2,0),8.*low,Color(1.,.55,.2,.55*low),0)
  if phase>=44.:
   while rig.column<minf(nozzle.y-.4,48.):
    var h=rig.column
    rig.column+=.36
    var jitter=Vector3(randf_range(-.25,.25),0,randf_range(-.25,.25))
    fx.puff(Vector3(shaft.x,h,shaft.z)+jitter,jitter*.9+Vector3(.15,0,.05),now,randf_range(9.,12.),1.5+h*.02,4.4+h*.06,Color(.89,.88,.86,.8),.5,.08)

# The incoming warhead needs only the announced impact point and timer, so it
# descends even if the silo is gone. It falls steeply out of the sky with a
# glowing plasma sheath and a long trail; the strike's impact events explode.
const REENTRY=34.
func update_strikes(strikes,tick):
 if not strikes and not incoming:return
 var active={}
 var flying=strikes.duplicate()
 # A launch cannot be cancelled in terminal descent. The simulation can
 # deliver the impact snapshot a few frames before the display catches up.
 for id in incoming:
  var prior=incoming[id].get_meta("strike")
  if prior.end>tick and not strikes.any(func(s):return int(s.from)==id):flying.append(prior)
 var axis=Vector3(-.36,1.,-.22).normalized()
 for strike in flying:
  var left=strike.end-tick
  if left>REENTRY or left<=0.:continue
  var id=int(strike.from)
  if not incoming.has(id):
   fx.ensure()
   incoming[id]=piece(scene,fx.bodies.rv,team_mats[int(strike.i)])
   incoming[id].set_meta("strike",strike)
   incoming[id].set_meta("trail",-1.)
  var rv=incoming[id]
  var t=1.-left/REENTRY
  var reach=74.*pow(1.-t,1.45)
  var ground=Vector3(strike.x,0.,strike.y)
  var nose=ground+axis*reach
  rv.transform=Transform3D(fx.aim(-axis)*Basis().scaled(Vector3.ONE*1.25),nose)
  var heat=smoothstep(.0,.35,t)
  fx.light(nose,1.,Color(1.,.82,.55,1.),1,-axis*(5.+7.*heat),.75+.5*heat)
  fx.light(nose,1.,Color(1.,.45,.18,.6),1,-axis*(12.+10.*heat),1.8)
  fx.light(nose,2.4+1.4*heat,Color(1.,.85,.65,.95),0)
  # Smoke trail, emitted by distance and left hanging in the sky.
  var last=float(rv.get_meta("trail"))
  if last<0.:last=reach
  while last-.7>reach:
   last-=.7
   if last<60.:
    var at=ground+axis*(last+1.)
    fx.puff(at+Vector3(randf_range(-.15,.15),0,randf_range(-.15,.15)),Vector3(randf_range(-.2,.2),0,randf_range(-.2,.2)),fx.clock,randf_range(5.,7.),1.,3.2,Color(.66,.63,.6,.66),.8,.05)
  rv.set_meta("trail",last)
  active[id]=true
 for id in incoming.keys():
  if not active.has(id):
   incoming[id].queue_free()
   incoming.erase(id)

# Pitch about the trunnion at the barrel's root, not the turret pivot.
func pose_barrel(rig,lift,kick):
 var j=int(rig.model.keys.find("barrel"))
 var part=rig.parts[j]
 var rest=rig.model.frames[0][j]
 var pivot=Vector3.ZERO
 var axis=Vector3.RIGHT
 if rig.model.has("trunnion"):
  var joint=rig.model.trunnion
  pivot=Vector3(joint[0],joint[1],joint[2])
  # The coastal tube is already inclined in its resting mesh.
  if kick>0.:
   var tip=rig.model.tip
   axis=(Vector3(tip[0],tip[1],tip[2])-pivot).normalized()
 elif lift>0.:
  if not rig.has("trunnion"):
   var box=part.get_aabb()
   rig.trunnion=Vector3(box.position.x+box.size.x*.06,box.get_center().y,0.)
  pivot=rig.trunnion
 var yaw=Basis(Vector3.UP,rig.yaw-rig.gun)
 var pitch=Basis(Vector3.BACK,lift)
 part.transform=Transform3D(yaw*pitch,Vector3(rest[1],rest[2],rest[3])+yaw*(pivot-pitch*pivot))
 if kick>0.:part.position-=part.basis*axis*kick

# Weapons that lay on the target or open a hatch before the round leaves.
const WINDUP=["guard","fort","coastal","hq","townCenter","mortar","arty","superArty","mlrs","missileSub"]
# amount runs 0..1 over the last moments before a queued launch, so the first
# round of an engagement already leaves a raised gun or an open tube.
func aim_launch(f,amount):
 var rig=objs.get(int(f.from))
 # Batched guns raise themselves (crowd.gd).
 if not rig or not rig.get("model") or crowd and crowd.marks_unit(int(f.from)):return
 if rig.model.get("emplacement",false) and f.has("tx"):
  lay_gun(rig,f,amount)
  return
 if rig.has("mount") and f.has("tx"):
  rig.mount.rotation.y=lerp_angle(rig.mount.rotation.y,-f.angle,amount)
  return
 var keys=rig.model.get("keys",[])
 if f.k=="missileSub":
  if rig.has("hatch"):rig.hatch.open(int(f.t),amount)
 elif f.k=="mortar":
  rig.yaw=lerp_angle(rig.yaw,f.angle,amount)
  var pose=rig.model.clips.fire if amount>=1. else rig.model.clips.aim
  infantry_frame(rig,int(f.seat),int(pose))
 elif f.k in ELEVATE and keys.has("turret"):
  rig.gun=lerp_angle(rig.gun,f.angle,amount)
  rig.elev=maxf(rig.get("elev",0.),float(ELEVATE[f.k])*amount)
  var turret=rig.parts[keys.find("turret")]
  turret.rotation.y=rig.yaw-rig.gun
  if keys.has("barrel"):pose_barrel(rig,rig.elev,rig.model.recoil*pow(maxf(0.,1.-rig.fire/.24),2.))
  else:turret.rotation.z=rig.elev

# Use the fixed ring center for aiming. The recoiling barrel can be
# below the roof or raised over it when the next target is acquired.
func lay_gun(rig,f,amount):
 var model=rig.model
 if model.has("trunnion"):
  var ring=rig.parts[model.keys.find("turret")]
  var joint=model.trunnion
  var target=Vector3(f.tx,event_display_height(f,PLANE_HEIGHT) if f.get("toAir",false) else .52,f.ty)
  var delta=rig.body.to_local(target)-ring.position
  rig.gun=lerp_angle(rig.gun,rig.yaw+atan2(delta.z,delta.x),amount)
  ring.rotation.y=rig.yaw-rig.gun
  var distance=maxf(.01,Vector2(delta.x,delta.z).length()-joint[0])
  var pitch=atan2(delta.y-joint[1],distance)
  var rest=atan2(model.tip[1]-joint[1],model.tip[0]-joint[0])
  rig.elev=lerpf(rig.get("elev",0.),clampf(pitch,-.43,.65)-rest,amount)
  # A firing snapshot may already have reset the recoil clock. Lay the
  # first round at full extension before the next frame starts the kick.
  pose_barrel(rig,rig.elev,0.)
  return
 # Older and national assemblies have just one rotating part.
 var weapon=rig.parts[int(rig.model.tipPart)]
 var delta=Vector3(f.tx,0,f.ty)-weapon.global_position
 rig.gun=lerp_angle(rig.gun,atan2(delta.z,delta.x),amount)
 weapon.rotation.y=rig.yaw-rig.gun
 var alt=event_display_height(f,PLANE_HEIGHT) if f.get("toAir",false) else .52
 var pitch=atan2(alt-weapon.global_position.y,Vector2(delta.x,delta.z).length())
 weapon.rotation.z=lerpf(weapon.rotation.z,clampf(pitch,-.43,.65),amount)

# Fixed embrasures recoil along the slot. A battery cycles between its
# three splayed pods. The command post carries a light roof gun.
func point_defense(rig,k):
 if not rig.has("mount"):
  var mount=Node3D.new()
  rig.root.add_child(mount)
  rig.mount=mount
  var gun=Figures.new()
  if k=="bunker":
   mount.position=Vector3(.74,.24,0)
   gun.part("343634",Vector3(.13,0,0),Vector3(.34,.055,.055),0,true)
   rig.mouth=.3
  elif k=="samSite":
   gun.part("555c4b",Vector3(-.13,0,0),Vector3(.28,.135,.245),0,true)
   gun.part("bbaa85",Vector3(0,0,0),Vector3(.032,.154,.27),0,true)
   rig.mouth=.02
  else:
   var roof=rig.tile.fire[1]
   mount.position=Vector3(roof[0],roof[1]+.1,roof[2])
   gun.part("374039",Vector3.ZERO,Vector3(.52,.34,.46))
   gun.part("24292c",Vector3(.41,.04,0),Vector3(.62,.081,.081),0,true)
   rig.mouth=.72
  rig.tube=gun.finish(mount)
 if k=="samSite":
  var side=[0,1,-1][int(rig.get("shots",0))%3]
  rig.mount.position=Vector3(.76-.16*abs(side),1.28,-.18+.89*side)
  rig.mount.rotation=Vector3(0,-.34*side,.84)
 elif k!="bunker":rig.mount.rotation.y=-rig.gun
 rig.tube.position.x=-.076*pow(maxf(0.,1.-rig.fire/.23),2.)

# Flat defenses without live sockets follow the baked scan.
func defense_tip(rig,k):
 var scan=0.
 if rig.tile.has("anim"):
  var clip=rig.tile.anim
  scan=sin(TAU*(rig.frame-clip.start)/clip.count)
 match k:
  "coastal":return Vector3(-.39,.85,0.)+Vector3.RIGHT.rotated(Vector3.UP,.22*scan)*1.88
  "guard":return Vector3(.076,3.03,0.)+Vector3.RIGHT.rotated(Vector3.UP,-.18+.45*scan)*.967
  "fort":return Vector3(-.39,1.86,-.287)+Vector3.RIGHT.rotated(Vector3.UP,-.5+.6*scan)*.605
  "bunker":return Vector3(.98,.24,0.)
  "samSite":return Vector3(.76,1.28,-.18)
 return null

# Also used by the camera before an offscreen plane has a rendered rig.
# Cruise bands are deliberately separate. Fixed wings clear roofs and
# helicopters, while rotorcraft and drones keep their lower maneuvering band.
const HELICOPTER_HEIGHT=2.5
const PLANE_HEIGHT=6.
# Simulation packets use the old presentation height to identify a cruising
# fixed-wing plane. Remap it only at the rendering boundary; leave lower
# helicopters and explicit drone heights as reported. Old replay data and
# synthetic model-study events continue to work without a protocol change.
const LEGACY_PLANE_HEIGHT=4.8
static func event_display_height(f,fallback):
 var height=float(f.get("height",fallback))
 if is_equal_approx(height,LEGACY_PLANE_HEIGHT):return PLANE_HEIGHT
 if f.get("sky",false) and f.get("boom",false) and f.get("k","") in FIXED_WINGS:return PLANE_HEIGHT
 return height
static func plane_approach(pose:float)->float:
 return clampf(pose-4. if pose>=3.5 else pose,0.,1.)
static func plane_height(approach:float,cruise:float=PLANE_HEIGHT)->float:
 return lerpf(cruise,.14,smoothstep(0.,1.,approach))

static func flight_height_for(d):
 # The airport facility is the fixed-wing band. Keep this keyed to both
 # properties so a non-air airport record can never inherit flight altitude.
 return PLANE_HEIGHT if d.get("air",false) and d.get("facility","")=="airport" else HELICOPTER_HEIGHT

func flight_height(d):
 return flight_height_for(d)

# Take one sample per tracer. Later rounds can leave a recoiling gun,
# but an airborne round must never move with the gun after release.
func burst_socket(index,id):
 var rig=objs.get(id)
 if not rig or not rig.get("model") or not rig.model.get("emplacement",false):return null
 if rig.has("work") or rig.get("planned",false):return null
 var model=rig.model
 var tip=model.tip
 var side=model.get("bore",0.)*(-1. if index%2 else 1.)
 rig.fire=0.
 return rig.parts[int(model.tipPart)].to_global(Vector3(tip[0],tip[1],tip[2]+side))

# A blow lands on the target when the event names one, otherwise just ahead
# of whoever swung.
func melee_hit(f):
 var rig=objs.get(int(f.get("from",-1)))
 if rig and crowd:crowd.sync(rig)
 var a=Vector3(f.x,.5,f.y)
 if rig and is_instance_valid(rig.root):a.y+=rig.root.position.y
 var dir=Vector3.ZERO
 if f.has("tx"):dir=Vector3(f.tx-f.x,0.,f.ty-f.y)
 var turn=float(f.angle) if f.has("angle") else float(rig.get("yaw",0.)) if rig else 0.
 var gap=clampf(dir.length()-.3,.3,2.5) if dir!=Vector3.ZERO else .45
 dir=dir.normalized() if dir!=Vector3.ZERO else Vector3(cos(turn),0.,sin(turn))
 fx.strike(a+dir*gap,dir,f.t*.1,fx.plated.call(int(f.to)) if f.get("to",0) else 0)

func muzzle(f):
 var src=Vector3(f.x,flight_height(unit_defs.get(f.k,{})) if f.get("sky",false) else 0.,f.y)
 var rig=objs.get(int(f.get("from",-1)))
 if rig and crowd:crowd.sync(rig)
 if f.k=="missileSub" and rig and rig.has("hatch"):
  return rig.hatch.socket()
 if rig and rig.get("model") and rig.model.get("flat",false) and rig.has("tile"):
  if rig.has("mount"):
   if f.k in ["hq","townCenter"] and f.has("angle"):rig.mount.rotation.y=-f.angle
   return rig.tube.to_global(Vector3(rig.mouth,.04 if f.k in ["hq","townCenter"] else 0.,0.))
  var tip=defense_tip(rig,f.k)
  if tip!=null:return rig.root.position+tip
 if rig and rig.get("model") and rig.model.tip:
  var m=rig.model
  var t=m.tip
  if m.get("marine",false):
   # Leaders, the Prophet and the Invoker carry no weapon: use chest height.
   t=m.tips.get(str(rig.pose),m.tip) if m.tips else m.tip
   if t==null:t=[0.,.6,0.]
   var yaw=roundf(rig.yaw*m.dirs/TAU)*TAU/m.dirs
   return rig.root.position+Vector3(t[0],t[1],t[2]).rotated(Vector3.UP,-yaw)
  if m.get("emplacement",false) and f.has("tx") and f.has("ty"):
   lay_gun(rig,f,1.)
   rig.fire=0.
   if m.has("bore"):t=[t[0],t[1],t[2]+m.bore]
  if m.get("kit",false):return rig.parts[int(m.tipPart)].to_global(Vector3(t[0],t[1],t[2]))
  var p=m.pivot
  var pos=Vector3(p[0],p[2],p[1]).rotated(Vector3.UP,-rig.yaw)
  return rig.root.position+Vector3.UP*rig.body.position.y+(pos+Vector3(t[0],t[2],t[1]).rotated(Vector3.UP,-(rig.gun if m.turret else rig.yaw)))*m.s
 # Without a visible bomb bay use the aircraft position from the release event.
 if f.get("bomb",false):return src
 var long_gun=f.k in ["tank","arty","superTank","superArty","ship","cruiser"]
 return src+Vector3(cos(f.angle),0,sin(f.angle))*(1.84 if long_gun else .44)+Vector3.UP*(2.2 if f.get("b",false) else .62)


# Which work clip a worker plays: the job (u[15]) and, while gathering,
# the resource it is working (u[26]: 0 food, 1 timber, 2 steel).
static func work_clip(c,u):
 if not c.has("chop"):return "work"
 if u[15]=="gather":
  var r=int(u[26]) if u.size()>26 else -1
  if r==1:return "chop"
  if r==2:return "mine"
  if r==0:return "farm"
 return "work"

# Use the current assignment even on the walk out or after coming back
# into view. On a return trip the load can predate a new assignment.
static func worker_trade(c,u):
 if u[11]==1 and u[12] and u.size()>22:return 1 if u[22]==1 else 0
 return int((c[work_clip(c,u)]-c.work)/float(c.workFrames))

func infantry_frame(rig,seat,pose):
 var m=rig.model
 var direction=posmod(roundi(rig.yaw*m.dirs/TAU),int(m.dirs))
 var texture=m.get("texture","marine")
 var row=pose
 var trade=0
 if m.has("looks"):
  # Each tool sheet has one work clip. Fold the numbered swings onto it.
  var c=m.clips
  var swing=int(c.workFrames)
  if pose>=int(c.fall):row=pose-3*swing
  elif pose>=int(c.work):
   rig.trade=int((pose-int(c.work))/float(swing))
   row=int(c.work)+(pose-int(c.work))%swing
  trade=posmod(int(rig.get("trade",rig.get("look",0))),m.looks.size())
  texture=m.looks[trade].texture
 var frame=row*int(m.dirs)+direction
 rig.pose=pose
 if benchmark_art and crowd and crowd.full_geometry and rig.get("infantry",false):
  var mesh=crowd.stress_geometry.frame(rig.get("kind",""),pose)
  if mesh:
   if not rig.has("stress_body"):rig.stress_body=piece(rig.body,mesh,armor(seat,m))
   rig.stress_body.mesh=mesh
   rig.stress_body.rotation.y=-rig.yaw
   rig.stress_body.layers=1
   rig.stress_body.show()
   rig.sprite.layers=0
   rig.frame=-1
   return
 if rig.has("stress_body"):
  rig.stress_body.hide()
  rig.sprite.layers=1
 if frame+trade*100000!=rig.frame:
  rig.sprite.material_override=sheet(texture,frame,int(m.dirs),int(m.poses),seat,m.anchor)
  rig.frame=frame+trade*100000

func unit_layers(rig,mask):
 for part in rig.parts:part.layers=mask
 if rig.has("hatch"):rig.hatch.layers=mask
 if rig.has("sprite"):rig.sprite.layers=mask

# Death events transfer the visible rig out of the selection/render registry.
# Vanishing into fog, embarking and leaving the camera never create casualties.
# Each class dies its own way: infantry fall over, ground vehicles blow up and
# leave a burnt, smoking wreck, aircraft lose control and fall in a smoking
# dive to a fireball where they strike the ground (helicopters spin, drones
# tumble), and ships list and sink. Buildings collapse into rubble.
const DRONES=["drone","strikeDrone","fpv"]
# Seconds from a hit at cruise height to the ground.
const FALL={"air":2.1,"heli":2.4,"drone":1.3}
const WRECK_SECONDS=14.
const CRASH_SECONDS=9.
func retire(f):
 var id=int(f.from)
 var rig=objs.get(id)
 if not rig or not rig.get("model"):return
 var m=rig.model
 var k=str(f.get("k",""))
 var def=unit_defs.get(k,{})
 var infantry=m.get("marine",false)
 var rubble=m.has("ruin")
 var death="rubble" if rubble else "infantry" if infantry else ""
 if death=="":
  if not m.get("kit",false) or def.get("b",false):return
  var sky=f.get("sky",rig.body.position.y>1.)
  # A kamikaze drone that reached its target is gone in its own blast.
  if k=="fpv" and not sky:return
  if def.get("sea",false):death="sea"
  elif def.get("air",false) and sky:death="heli" if m.get("keys",[]).has("rotor") else "drone" if k in DRONES else "air"
  else:death="vehicle"
 if rig.has("plot"):remove_plot(rig)
 if rig.has("chute"):
  Arrivals.clear(rig)
  rig.body.position.y=0.
 objs.erase(id)
 if crowd:crowd.release(rig)
 rig.kind=k
 unit_layers(rig,1)
 rig.rubble=rubble
 rig.infantry=infantry
 rig.dies=death
 rig.death=f.t
 rig.seat=int(f.seat)
 # A soldier the crowd drew has no picture of its own yet. Give it the first
 # frame of its fall now: until the death tick is on screen it would be a
 # bare card, a black square in the middle of a fight.
 if infantry:
  rig.frame=-1
  infantry_frame(rig,rig.seat,int(m.clips.fall))
 rig.spin=-1. if id%2 else 1.
 rig.scorched=false
 rig.puffed=0.
 if rig.has("trail"):rig.trail.emitting=false
 if rig.has("jets"):
  for jet in rig.jets:jet.visible=false
 if death in FALL:
  rig.origin=rig.root.position
  rig.alt=maxf(rig.body.position.y,.4)
  rig.heading=Vector3(cos(rig.yaw),0.,sin(rig.yaw))
  rig.glide=minf(float(def.get("speed",4.)),6.)*{"air":.7,"heli":.22,"drone":.4}[death]
  rig.fall=FALL[death]*sqrt(rig.alt/2.5)
  rig.roll0=rig.body.rotation.x
  rig.pitch0=rig.body.rotation.z
  # Roll about the plane's own axis, then drop the nose, then the heading.
  # In the usual order a rolling plane swings its nose back up.
  if death=="air":rig.body.rotation_order=EULER_ORDER_YZX
 elif death=="sea":
  rig.afloat=rig.body.position.y
  rig.depth=float(rig.get("length",3.))*.2+.8
  rig.sink=5.+minf(float(rig.get("length",3.)),7.)*.4
 if remains.size()>=96:bury(remains.pop_front())
 remains.append(rig)

func remains_seconds(rig):
 match rig.get("dies",""):
  "rubble":return RUBBLE_SECONDS
  "infantry":return 3.6
  "vehicle":return WRECK_SECONDS
  "sea":return float(rig.sink)
  "air","heli","drone":return float(rig.fall)+CRASH_SECONDS
 return 5.

# Where a falling aircraft is over the ground, s seconds after the hit. It
# keeps flying on its heading while it bleeds speed.
func crash_ground(rig,s):
 var T=float(rig.fall)
 s=clampf(s,0.,T)
 # A plane noses over and drops: most of its way is down, not on.
 if rig.dies=="air":return rig.origin+rig.heading*float(rig.glide)*T/3.*(1.-pow(1.-s/T,3.))
 var run=float(rig.glide)*(s-.225*s*s/T)
 return rig.origin+rig.heading*run

func crash_height(rig,s):
 var u=clampf(s/float(rig.fall),0.,1.)
 return float(rig.alt)*(1.-(pow(u,1.6) if rig.dies=="heli" else pow(u,2.2) if rig.dies=="air" else u*u))

# Puffs of smoke from a casualty, emitted by its own clock so pausing and
# skipping frames never thin or thicken the column.
func emit_smoke(rig,t,until,every,emit):
 var gap=every*(2.2 if throttle else 1.)
 while rig.puffed+gap<=minf(t,until):
  rig.puffed+=gap
  emit.call(rig.puffed,rig.death*.1+rig.puffed,1.-rig.puffed/until)

func bury(rig):
 if crowd:crowd.clear_wreck(rig)
 rig.root.queue_free()

func scorch(rig):
 if rig.scorched:return
 for p in rig.parts:p.material_override=nation_paint(burnt,rig.model,"burnt")
 rig.scorched=true

func advance_remains(tick):
 for idx in range(remains.size()-1,-1,-1):
  var rig=remains[idx]
  var t=(tick-rig.death)*.1
  if t<0:continue
  var duration=remains_seconds(rig)
  if t>=duration:
   if rig.rubble and not rig.scorched:scar(rig)
   bury(rig)
   remains.remove_at(idx)
   continue
  var m=rig.model
  var dies=rig.get("dies","")
  if rig.rubble and rig.get("angled",false):
   # A cardinal wreck would stretch across unrelated cells. Collapse the
   # same geometry in place, keeping the opening and the two end posts.
   if not rig.scorched:
    rig.scorched=true
    rig.shadow.visible=false
    rig.sprite.material_override=burnt
   rig.sprite.scale.y=.12+.22*(1.-smoothstep(0.,4.45,t))
   rig.sprite.position.y=-.24*smoothstep(duration-2.,duration,t)
   continue
  if rig.rubble:
   # The wreck takes the building's place in the frame it falls: nothing
   # sinks and nothing pops back up. It burns for four seconds, then settles
   # into low rubble.
   var src=rig.get("tile",m)
   var late=t>=4.45 and src.has("ruin2")
   var stage=2 if late else 1
   if rig.get("wreck",0)!=stage:
    var ruin=src.ruin2 if late else src.get("ruin",m.ruin)
    if not rig.scorched:
     rig.body.scale.y=1.
     rig.body.rotation.y=0.
     for part in rig.parts:part.queue_free()
     rig.parts.clear()
     if not rig.has("sprite"):
      rig.sprite=piece(rig.body,quad,null)
      rig.sprite.custom_aabb=AABB(Vector3(-.8,-.2,-.8),Vector3(1.6,1.6,1.6))
     rig.shadow.visible=false
     rig.scorched=true
     scar(rig)
    rig.sprite.scale=Vector3.ONE*ruin.span
    # The burning shell stands for its four seconds; the rubble that stays
    # lies flat.
    rig.sprite.material_override=ruin_sheet(ruin,rig.seat) if late or not src.has("ruin2") else frame_sheet(ruin,rig.seat,depth_lot(rig.get("kind",""),m,rig.get("variant",0)))
    rig.wreck=stage
  elif rig.infantry:
   var c=m.clips
   infantry_frame(rig,rig.seat,int(c.fall)+mini(int(c.fallFrames)-1,floori(t*15.)))
   rig.shadow.scale.z=lerpf(.54,1.03,clampf(t*1.8,0.,1.))
  elif dies=="sea":sink(rig,t)
  elif dies in FALL:crash(rig,t,tick)
  else:blow_up(rig,t)
  if rig.rubble:
   # Cleared rubble thins away on the spot and leaves its scar behind.
   if t>duration-2. and rig.has("sprite"):
    if not rig.get("clearing",false):
     rig.sprite.material_override=rig.sprite.material_override.duplicate()
     rig.clearing=true
    rig.sprite.material_override.set_shader_parameter("fade",clampf((t-duration+2.)/2.,0.,1.))
  elif dies!="sea" and not rig.get("wet",false) and t>duration-.68:
   rig.root.position.y=-pow((t-duration+.68)/.68,2.)*1.7
   rig.rests=false
  if crowd and rig.scorched and not rig.rubble and not rig.infantry and not rig.get("rests",false):
   crowd.lay(rig)
   # A wreck lies still between the blast and the day it is cleared.
   rig.rests=dies=="vehicle" and t>.8 or dies in FALL and t>float(rig.fall)+.2 and not rig.get("wet",false)
 advance_scars(tick)

# A ground vehicle: the blast lifts the hull and throws the turret, the paint
# burns off and the wreck smokes, thinning out, until it is cleared.
func blow_up(rig,t):
 var m=rig.model
 if t>.085:scorch(rig)
 var a=clampf(t/.77,0.,1.)
 var hop=4.*a*(1.-a)
 if not rig.get("rests",false):
  rig.body.rotation.x=rig.spin*(.085*a+.1*hop)
  rig.body.position.y=-.10*a
 for j in (0 if rig.get("rests",false) else rig.parts.size()):
  if not m.keys[j] in ["turret","barrel"]:continue
  var p=rig.parts[j]
  var rest=m.frames[0][j]
  p.position=Vector3(rest[1]-.17*a,rest[2]+1.27*hop-.05*a,rest[3]+rig.spin*.44*a)
  p.rotation=Vector3(.43*a*rig.spin,rig.yaw-rig.gun+rig.spin*1.18*a,.21*hop-.18*a)
 var at=rig.root.position+Vector3(0.,.35,0.)
 var size=clampf(float(rig.get("length",2.))/2.4,.55,1.2)
 emit_smoke(rig,t,WRECK_SECONDS-2.,.16,func(s,born,left):
  var j=Vector3(sin(s*13.)*.15,0.,cos(s*17.)*.15)*size
  if left>.45 and int(s/.16)%2==0:fx.fire_puff(at+j*1.6+Vector3(0.,-.08,0.),Vector3(.08,.65,.04),born,.95,.16*size,(.30+.34*left)*size,Color(.13,.12,.11,.5))
  fx.puff(at+j,Vector3(.12,.5,.06),born,2.8,.28*size,1.25*size,Color(.13,.12,.11,.2+.42*left),.7,.42))

# An aircraft out of control: a fixed wing noses over and rolls into a
# smoking dive, a helicopter spins down under a stalling rotor, a drone
# tumbles. Where it strikes the ground it bursts into a fireball and the
# burnt wreck smokes on the spot; over water it splashes and sinks.
func crash(rig,t,tick):
 var b=rig.body
 var T=float(rig.fall)
 var dies=rig.dies
 var size=clampf(float(rig.get("length",2.5))/2.5,.4,1.6)
 if t<T:
  var u=t/T
  var ground=crash_ground(rig,t)
  rig.root.position=Vector3(ground.x,0.,ground.z)
  b.position.y=crash_height(rig,t)
  var sink_rate=float(rig.alt)*(1.6*pow(u,.6) if dies=="heli" else 2.*u)/T
  var speed=float(rig.glide)*((1.-u)*(1.-u) if dies=="air" else 1.-.45*u)
  match dies:
   "air":
    b.rotation.z=lerpf(float(rig.pitch0),-1.38,smoothstep(0.,.55,u))
    b.rotation.x=float(rig.roll0)+rig.spin*(.3+1.7*u*u)
   "heli":
    b.rotation.y=-rig.yaw-rig.spin*(1.6*t+2.1*t*t)
    b.rotation.x=rig.spin*.24*smoothstep(0.,.5,u)
    b.rotation.z=-.18*u
   "drone":
    b.rotation.z=-t*3.2
    b.rotation.x=rig.spin*t*4.5
  for j in rig.parts.size():
   match rig.model.keys[j]:
    "rotor":rig.parts[j].rotation.y+=.3*(1.-u)
    "rotor2":rig.parts[j].rotation.y-=.3*(1.-u)
    "tail":rig.parts[j].rotation.z+=.4*(1.-u)
  if t>.06:scorch(rig)
  # The burning engine trails flame and a dark smoke column down the dive.
  var pos=rig.root.position+Vector3.UP*b.position.y
  var back=-(rig.heading*speed+Vector3.DOWN*sink_rate).normalized()
  fx.light(pos,.42*size,Color(1.,.62,.28,.85),0)
  fx.light(pos+back*.12*size,.3*size,Color(1.,.55,.2,.9),3,back*.55*size,.16*size)
  emit_smoke(rig,t,T,.045,func(s,born,_left):
   var g=crash_ground(rig,s)
   fx.puff(Vector3(g.x,crash_height(rig,s),g.z),Vector3(0.,.25,0.),born,2.2,.18*size,.85*size,Color(.14,.13,.12,.62),1.,.3))
  return
 if not rig.get("crashed",false):
  rig.crashed=true
  var at=crash_ground(rig,T)
  rig.root.position=Vector3(at.x,0.,at.z)
  rig.puffed=T
  var born=rig.death*.1+T
  rig.wet=water_at(at.x,at.z)
  if rig.wet:
   fx.cell(Vector3(at.x,.05,at.z),born,.9,.9*size,2.*size,Color(1,1,1,.95),12,15)
   for j in 4:fx.puff(Vector3(at.x,.1,at.z),Vector3(sin(j*1.6),1.6,cos(j*1.6))*.8,born,1.,.25*size,.9*size,Color(.9,.94,.97,.7),2.,.3)
  else:
   fx.boom(Vector3(at.x,0.,at.z),born,1.05*size)
  if dies=="air":
   # It digs its nose into the ground and burns there, tail in the air.
   b.position.y=.2*float(rig.get("length",2.5))
   b.rotation=Vector3(rig.spin*.7,b.rotation.y,-1.05)
  else:
   # The wreck lies broken on the ground, rolled over.
   b.position.y=-.06
   b.rotation=Vector3(rig.spin*.42,b.rotation.y,.1)
  scorch(rig)
 if rig.wet:
  var s=clampf((t-T)/1.4,0.,1.)
  rig.root.position.y=-s*s*1.8
  return
 var at=rig.root.position+Vector3(0.,.25,0.)
 if t<T+1.6:fx.light(at+Vector3.UP*.15,.55*size*(1.-(t-T)/1.6),Color(1.,.6,.28,.7),0)
 emit_smoke(rig,t,T+CRASH_SECONDS-2.,.15,func(s,born,left):
  var j=Vector3(sin(s*11.)*.2,0.,cos(s*7.)*.2)*size
  if left>.4 and int(s/.15)%2==0:fx.fire_puff(at+j*1.3,Vector3(.08,.7,.04),born,1.,.18*size,(.34+.36*left)*size,Color(.13,.12,.11,.5))
  fx.puff(at+j,Vector3(.12,.5,.06),born,2.8,.26*size,1.2*size,Color(.13,.12,.11,.2+.45*left),.7,.42))

# A ship takes on water: it lists, settles by the bow, smokes and goes under,
# leaving foam where it went down.
func sink(rig,t):
 var b=rig.body
 var T=float(rig.sink)
 var u=clampf(t/T,0.,1.)
 # A boat already under the surface keeps its underwater look.
 if t>.6 and float(rig.afloat)>-.05:scorch(rig)
 b.rotation.x=rig.spin*.5*smoothstep(0.,.6,u)
 b.rotation.z=-.13*smoothstep(.15,1.,u)
 b.position.y=float(rig.afloat)-float(rig.depth)*pow(u,1.7)
 if rig.has("shadow"):rig.shadow.visible=u<.3
 var at=rig.root.position
 var size=clampf(float(rig.get("length",3.))/4.,.5,1.6)
 var axis=rig.heading if rig.has("heading") else Vector3(cos(rig.yaw),0.,sin(rig.yaw))
 emit_smoke(rig,t,T*.85,.22,func(s,born,left):
  var along=axis*sin(s*5.3)*float(rig.get("length",3.))*.3
  if left>.35:fx.puff(at+along+Vector3(0.,.4,0.),Vector3(.1,.45,.05),born,2.6,.3*size,1.2*size,Color(.15,.14,.13,.3+.35*left),.7,.4)
  if int(s/.22)%2==0:fx.cell(Vector3(at.x,.05,at.z)+along*1.3,born,.9,.5*size,1.1*size,Color(1,1,1,.8),12,15))
 if not rig.get("swamped",false) and u>.82:
  rig.swamped=true
  fx.cell(Vector3(at.x,.05,at.z),rig.death*.1+t,1.2,1.2*size,2.6*size,Color(1,1,1,.9),12,15)

# A wreck lies flat on the ground in its baked projection, so it never hides
# troops or vehicles behind it.
func ruin_sheet(f,seat):
 return sheet(f.texture,int(f.slot),int(f.cols),int(f.rows),seat,f.anchor,false,true)

# Lay a patch of beaten ground under a fallen building, sized to its lot.
func scar(rig):
 var at=rig.root.position
 var fp=rig.model.get("footprint",[1,1])
 var x=float(fp[0])
 var z=float(fp[1])
 if rig.get("turned",false):
  x=float(fp[1])
  z=float(fp[0])
 var side=maxf(x,z)
 var node=MeshInstance3D.new()
 node.mesh=shadow_plane
 node.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
 var mat=ShaderMaterial.new()
 mat.shader=scar_shader
 mat.render_priority=-6
 mat.set_shader_parameter("ground",textures.grass)
 mat.set_shader_parameter("sight",fog)
 mat.set_shader_parameter("seed",fmod(absf(at.x*.37+at.z*.73),17.))
 node.material_override=mat
 # A little wider than the lot so the edge frays into the meadow; a gate
 # or wall run keeps its long axis.
 var size=Vector2(maxf(x,side*.45)*1.3+.6,maxf(z,side*.45)*1.3+.6)
 node.scale=Vector3(size.x,1.,size.y)
 node.position=Vector3(at.x,.003,at.z)
 scene.add_child(node)
 scars.append({"node":node,"at":Vector2(at.x,at.z),"size":size,"fade":-1.})
 var live=scars.filter(func(s):return s.fade<0.)
 if live.size()>SCAR_CAP:live[0].fade=1.

# Fade scars past the cap over a few seconds.
var scar_tick=-1.
func advance_scars(tick):
 var dt=clampf((tick-scar_tick)*.1,0.,.5) if scar_tick>=0. else 0.
 scar_tick=tick
 for idx in range(scars.size()-1,-1,-1):
  var s=scars[idx]
  if s.fade<0.:continue
  s.fade-=dt/3.
  if s.fade<=0.:
   s.node.queue_free()
   scars.remove_at(idx)
  else:s.node.material_override.set_shader_parameter("fade",s.fade)

# A new building takes the ground at once: the rubble, wrecks and scorched
# earth under it are gone the moment it is placed.
func clear_ground(x,y,wide,deep):
 for idx in range(remains.size()-1,-1,-1):
  var rig=remains[idx]
  var dies=rig.get("dies","")
  if rig.infantry or dies=="sea" or dies in FALL and not rig.get("crashed",false):continue
  var fp=rig.model.get("footprint",[1,1]) if rig.rubble else [1,1]
  var at=rig.root.position
  var half=Vector2(fp[1],fp[0])*.5 if rig.get("turned",false) else Vector2(fp[0],fp[1])*.5
  if rig.get("angled",false) and rig.get("kind")=="gate":
   var slope=-1 if int(rig.variant)&1 else 1
   var overlaps=false
   for i in 6:
    var off=i-2.5
    if absf(at.x+slope*off-x)<wide*.5+.4 and absf(at.z+off-y)<deep*.5+.4:overlaps=true
   if not overlaps:continue
  elif absf(at.x-x)>=wide*.5+half.x-.1 or absf(at.z-y)>=deep*.5+half.y-.1:continue
  bury(rig)
  remains.remove_at(idx)
 for idx in range(scars.size()-1,-1,-1):
  var s=scars[idx]
  # The frayed edge of a scar reaches past the lot of the building it marks.
  var half=(s.size-Vector2(.6,.6))/2.6
  if absf(s.at.x-x)<wide*.5+half.x-.1 and absf(s.at.y-y)<deep*.5+half.y-.1:
   s.node.queue_free()
   scars.remove_at(idx)
