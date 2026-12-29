extends SceneTree
const Mood=preload("res://atmosphere.gd")
const Ground=preload("res://terrain.gd")
const Health=preload("res://health_display.gd")

class Field extends "res://main.gd":
 var saves=0
 func _ready():pass
 func _process(_dt):pass
 func save_profile():saves+=1

var failures=0
func check(ok,why):
 if not ok:printerr(why);failures+=1
func _init():run.call_deferred()

# Headless uses the dummy renderer, which need not expose GPU globals.
# A normal graphical run also checks the actual RenderingServer value.
func check_global(n):
 if DisplayServer.get_name()!="headless":
  check(RenderingServer.global_shader_parameter_get("field_atmosphere")==n,"Shader global did not receive mode "+str(n))

func run():
 var cfg=ConfigFile.new()
 check(Mood.read(cfg)=="daylight","Legacy profile must retain original light")
 cfg.set_value("options","field_atmosphere",19)
 check(Mood.read(cfg)=="daylight","Invalid preference must retain original light")
 cfg.set_value("options","field_atmosphere","unknown")
 check(Mood.read(cfg)=="daylight","Unknown preference must retain original light")
 for i in Mood.MODES.size():
  Mood.write(cfg,Mood.MODES[i])
  var loaded=ConfigFile.new()
  check(loaded.parse(cfg.encode_to_text())==OK and Mood.read(loaded)==Mood.MODES[i],"Local preference did not round-trip")
  check(Mood.apply(Mood.MODES[i])==i,"Wrong shader mode index")
  check_global(i)
 var project=ProjectSettings.get_setting("shader_globals/field_atmosphere")
 check(project!=null and project.type=="int" and project.value==0,"Shader global default must be original")
 # GPU source identity branch and fog/owner safeguards remain explicit.
 var include=FileAccess.get_file_as_string("res://atmosphere.gdshaderinc")
 check("if(field_atmosphere==0)return c;" in include and "if(field_atmosphere==1)" in include and "if(field_atmosphere==2)" in include,"Native default/alternate tone paths missing")
 for file in ["map.gdshader","sprite.gdshader","crowd.gdshader","nature.gdshader","farmland.gdshader","picture.gdshader","scar.gdshader","shadow.gdshader","crowd_shadow.gdshader","march_shadow.gdshader","sun_mask.gdshaderinc","armor.gdshaderinc"]:
  var shader=FileAccess.get_file_as_string("res://"+file)
  check("res://atmosphere.gdshaderinc" in shader and "field_tone(" in shader,"World material bypasses atmosphere: "+file)
  if file in ["map.gdshader","sprite.gdshader","crowd.gdshader","nature.gdshader","farmland.gdshader","scar.gdshader"]:
   check(shader.find("field_tone(")<shader.find("vec3(.088,.125,.165)"),"Mood must be applied before existing fog in "+file)
 for file in ["armor.gdshaderinc","sprite.gdshader","crowd.gdshader","picture.gdshader"]:
  var shader=FileAccess.get_file_as_string("res://"+file)
  check("owner_key(team)" in shader and "CAMERA_VISIBLE_LAYERS==2u" in shader,"Encoded owner silhouette pass changed: "+file)
 var g=Field.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.size=Vector2(1024,600)
 g.options_ui()
 var choices=g.ui.get_children().filter(func(c):return c is OptionButton and c.get_item_text(0)==Mood.NAMES[0])
 check(choices.size()==1,"Atmosphere setting missing from Options")
 if choices.size()!=1:quit(1);return
 var choice=choices[0]
 check(choice.selected==0 and choice.item_count==3,"Default or alternate choices missing")
 check(g.ui.get_children().all(func(c):return Rect2(Vector2.ZERO,g.size).encloses(Rect2(c.position,c.size))),"Options control escaped 1024×600 window")
 var initial_profile=g.profile.duplicate(true)
 var sample={"map":3,"biome":"desert","n":2,"preview":Marshalls.raw_to_base64(PackedByteArray([220,140,80,220])),"bases":[]}
 var untouched=sample.duplicate(true)
 g.show_preview(sample)
 var original=g.preview_tex.get_image().get_data()
 var paint=Ground.style(sample)
 var raw=PackedByteArray([220,140,80,220])
 var relief=PackedByteArray([128,128,128,128,128,128,128,128])
 var mini=Ground.minimap(raw,2,paint,relief).get_data()
 g.set_health_contrast(true)
 for i in Mood.MODES.size():
  choice.select(i);choice.item_selected.emit(i)
  check(g.field_atmosphere==Mood.MODES[i] and g.profile==initial_profile and g.high_contrast_health,"Atmosphere changed match setup or health preference")
  check_global(i)
  g.show_preview(sample)
  check(g.preview_tex.get_image().get_data()==original and sample==untouched,"Preview palette or match data changed")
  check(Ground.minimap(raw,2,paint,relief).get_data()==mini,"Minimap navigation palette changed")
 check(g.saves==Mood.MODES.size(),"UI preference did not save on selection")
 check(Mood.apply("unknown")==0,"Invalid shader mode must reset")
 check_global(0)
 g.queue_free()
 await process_frame
 if not failures:print("Pass: persistent local field atmosphere, exact native shader path, palette/owner/fog isolation, 1024×600 options and health preference")
 quit(int(failures>0))
