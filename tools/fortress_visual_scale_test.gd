extends SceneTree
# Native visual path: actual shipped catalog/footprint and native transforms.
# Substitute only unavailable generated mesh/atlas bytes and baked light mask;
# this is a geometry/placement UI test, not a rendered gameplay screenshot.
const V=preload("res://visuals.gd")
const Deck=preload("res://command.gd")
class Art extends V:
 var fixture_model=null
 var fixture_cast=ShaderMaterial.new()
 var fixture_sheet=ShaderMaterial.new()
 func _init(parent,data):
  scene=parent;db=data;unit_defs=db.types;roster=[{"civ":0}]
  var mesh=BoxMesh.new();mesh.size=Vector3(2,2,2)
  for j in 10000:meshes.append(mesh)
  var image=Image.create_empty(16,16,false,Image.FORMAT_RGBA8);image.fill(Color.WHITE)
  var texture=ImageTexture.create_from_image(image)
  textures={"shared":texture,"tops-france":texture}
  team_mats=[ShaderMaterial.new()]
  team_mats[0].shader=preload("res://armor.gdshader")
  var shadow=ShaderMaterial.new();shadow.shader=preload("res://shadow.gdshader")
  shades=[shadow,shadow]
  shadow_plane.size=Vector2.ONE
  fixture_cast.shader=preload("res://sun_shadow.gdshader")
  fixture_sheet.shader=preload("res://sprite.gdshader")
 func model_for(k,_civ,_seat=-1):
  if k=="fort" and fixture_model:return fixture_model
  return db.catalog.get(k)
 func sunlight(_data,_moving=false):return fixture_cast
 func frame_sheet(_f,_seat,_solid=Vector2.ZERO):return fixture_sheet
 func site_life(_rig,_u,_d):pass
class Field extends "res://main.gd":
 func _ready():pass
 func _process(_dt):pass
class Ink:
 var rects=[]
 func draw_texture_rect_region(_tex,r,_src,_tint):rects.append(r)
class PlacementDeck extends Deck:
 func model_art(_k,_civ):return [g.vis.textures.shared,Rect2(0,0,16,16)]
 func shared_tile(_slot,_sheet="shared"):return [g.vis.textures.shared,Rect2(0,0,16,16)]
var failures=0
func check(ok,why):
 if not ok:
  failures+=1;printerr("Fortress visual scale: "+why)
func row(id,k,work=0):
 var u=[];u.resize(37);u.fill(0)
 u[0]=id;u[1]=k;u[2]=0;u[3]=32.5;u[4]=38.5;u[7]=100;u[8]=100;u[9]=work
 return u
func _initialize():call_deferred("run")
func run():
 var data=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 var original=data.duplicate(true)
 var field=Field.new();field.db=data
 var stage=Node3D.new();root.add_child(stage)
 var art=Art.new(stage,data);field.vis=art
 field.size=Vector2(1024,600);field.zoom=1.
 field.hud.free();field.hud=Ink.new()
 var deck=PlacementDeck.new(field);deck.faction=0;deck.owner=0
 var fort=row(1,"fort")
 var rig=art.make(fort);rig.root.position=Vector3(fort[3],0.,fort[4])
 var expected=Vector3.ONE*1.15*float(data.catalog.fort.s)
 check(rig.body.scale.is_equal_approx(expected),"native default articulated body uniformly +15%")
 check(rig.root.scale==Vector3.ONE and rig.body.position==Vector3.ZERO,"grounded root/center unchanged")
 var footprint=Vector2(data.catalog.fort.footprint[0],data.catalog.fort.footprint[1])
 check(rig.shadow.scale.is_equal_approx(Vector3(footprint.x,1.,footprint.y)) and is_zero_approx(rig.shadow.position.x) and is_zero_approx(rig.shadow.position.z),"contact shadow stays centered in the exact logical lot")
 for child in rig.parts:
  var base=child.get_aabb().size*float(data.catalog.fort.s)
  check((child.get_aabb().size*rig.body.scale).is_equal_approx(base*1.15),"native part geometry +15%")
 art.light_site(rig,data.catalog.fort,true)
 check(not is_same(rig.shadow.material_override,art.fixture_cast),"fort cast owns independent copy")
 check(rig.shadow.material_override.get_shader_parameter("pose").is_equal_approx(Vector3(0,0,1.15)),"baked cast grows exactly")
 check(art.fixture_cast.get_shader_parameter("pose")==null or art.fixture_cast.get_shader_parameter("pose").is_equal_approx(Vector3(0,0,1)),"base shared cast remains unchanged")
 art.light_site(rig,data.catalog.fort,false)
 check(is_same(rig.shadow.material_override,art.shades[1]),"construction contact shadow preserved")
 check(rig.shadow.scale.is_equal_approx(Vector3(footprint.x,1.,footprint.y)) and is_zero_approx(rig.shadow.position.x) and is_zero_approx(rig.shadow.position.z),"construction contact keeps exact lot after returning from completed cast")
 var plan=row(2,"fort",int(data.types.fort.time*10*.6))
 var staged=art.make(plan)
 art.update_kit(staged,plan,data.types.fort,0,false,0.,0)
 check(staged.has("sprite") and staged.body.scale.is_equal_approx(expected),"native construction art inherits growth")
 check(is_same(staged.shadow.material_override,art.shades[1]) and staged.shadow.scale.is_equal_approx(Vector3(footprint.x,1.,footprint.y)) and is_zero_approx(staged.shadow.position.x) and is_zero_approx(staged.shadow.position.z),"new construction contact uses original lot-bounded shade")
 check(staged.sprite.scale.is_equal_approx(Vector3.ONE*data.catalog.fort.work[1].span),"stage's native visual span unchanged before parent scaling")
 # Actual national articulated model plus legacy flat fallback representation.
 var national=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas-france.json"))
 art.fixture_model=national.catalog.fort
 var national_rig=art.make(row(3,"fort"))
 check(national_rig.body.scale.is_equal_approx(Vector3.ONE*1.15*float(national.catalog.fort.s)),"national model +15%")
 art.fixture_model=national.catalog.fort.duplicate(true)
 art.fixture_model.flat=true
 var flat=art.make(row(4,"fort"))
 check(flat.body.scale.is_equal_approx(Vector3.ONE*1.15),"legacy flat fallback +15%")
 check(flat.has("sprite") and flat.sprite.scale.is_equal_approx(Vector3.ONE*national.catalog.fort.span),"flat stage catalog span unchanged")
 art.fixture_model=null
 check(field.footprint(fort)==Vector2(5,5),"authoritative 5x5 selection/placement footprint unchanged")
 var pp=field.band(fort)
 check(is_equal_approx(pp[1],5*.88*1.15*24.49),"health bar height tracks scaled visual")
 var at=Vector2(fort[3],fort[4])
 check(is_finite(field.hit(field.screen(at),fort,at+Vector2(2.49,0))) and is_inf(field.hit(field.screen(at),fort,at+Vector2(2.51,0))),"picking continues exact logical footprint")
 field.place="fort";deck.ghost(at,true)
 var ghost=field.hud.rects.back()
 var width=data.catalog.fort.get("portraitSpan",data.catalog.fort.span)*28.28427*field.zoom
 var anchor=Vector2(.5,data.catalog.fort.get("portraitAnchor",data.catalog.fort.anchor))
 check(ghost.size.is_equal_approx(Vector2.ONE*width*1.15) and ghost.position.is_equal_approx(field.screen(at)-anchor*width*1.15),"placement ghost +15%, same ground anchor")
 for key in ["home","townCenter"]:
  var u=row(10 if key=="home" else 11,key)
  check(V.site_growth(key)==1.,"other buildings exact scale")
  var r=art.make(u)
  var m=r.model
  check(r.body.scale.is_equal_approx(Vector3.ONE*(1. if m.get("flat",false) else float(m.s))),"other building transform unchanged")
  field.place=key;deck.ghost(at,true)
  var kind=art.lot(m,at.x,at.y)
  var view=kind.get("preview",kind)
  var w=view.get("portraitSpan",view.span)*28.28427*field.zoom
  check(field.hud.rects.back().size.is_equal_approx(Vector2.ONE*w),"other ghost unchanged")
 check(data==original,"actual shipped definitions/model catalog not changed")
 stage.free()
 for node in [field.camera,field.world,field.chart,field.dash,field.lens,field.ui]:
  if is_instance_valid(node):node.free()
 if is_instance_valid(field.civ_files):field.civ_files.free()
 field.free()
 if not failures:print("PASS native fortress visual growth, grounded geometry, stages, independent casts, scope, exact logical footprint/selection and placement preview")
 quit(int(failures>0))
