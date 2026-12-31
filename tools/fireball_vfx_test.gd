extends SceneTree
# Regression for the retired experimental artillery appearance. All calls
# below are the actual native menu/profile and cosmetic renderer entrypoints.
const FX=preload("res://projectiles.gd")
const Paint=preload("res://impact_paint.gd")
var failures=0

class Art:
 var fx
 func _init(renderer):fx=renderer
 func load_models(_cfg):pass
 func save_models(_cfg):pass

class MenuHarness extends "res://main.gd":
 func _ready():
  for child in [world,camera,hud,chart,dash,lens,ui,civ_files]:add_child(child)
 func _process(_dt):pass
 func _exit_tree():pass

func _initialize():call_deferred("run")

func check(condition,message):
 if not condition:
  printerr("Artillery visual cleanup: "+message)
  failures+=1

func make_fx():
 var world=Node3D.new()
 root.add_child(world)
 # The production renderer consumes a baked body; a fixture mesh proves it
 # uses that body rather than substituting a magical overlay in this test.
 return FX.new(world,load("res://art/effects.webp"),[StandardMaterial3D.new()],[BoxMesh.new()],{"shell":{"mesh":0}})

func at(fx,t:float):
 fx.set_clock(t)
 fx.advance()

func ordinary_check(fx,born:float):
 var a=Vector3(10,1,10)
 var b=Vector3(18,.14,14)
 var r=fx.fire(a,b,"arty",{"born":born,"flight":1.2})[0]
 var paint=Paint.for_event("arty")
 check(r.style=="artillery" and is_equal_approx(r.flight,1.2),"Ordinary presentation identity/timing changed")
 for t in [.01,.35,.7,1.1]:
  at(fx,born+t)
  check(r.node is MeshInstance3D and r.node.mesh==fx.bodies.shell and r.node.visible,"Missing supplied ordinary shell body")
  if r.node!=null:check(r.node.position.is_equal_approx(fx.where(r)[0]),"Body did not follow existing arc sample")
  check(fx.fantasy.active.is_empty() and fx.root.get_node_or_null("ExperimentalFireball")==null,"Artillery emitted a magical fireball")
 check(fx.puffs.size()>0,"Ordinary smoke trail missing")
 at(fx,born+1.3)
 check(fx.rounds.is_empty() and r.node==null,"Ordinary shell did not retire at arrival")
 check(not fx.puffs.any(func(p):return p[7]==-4),"Arrival invented a confirmed impact")
 fx.blast(b,"arty",born+1.3)
 check(fx.flashes[-2][4]==paint.flash and fx.flashes[-2][5]==paint.shape,"Confirmed impact bypassed ordinary painter")
 check(fx.puffs.any(func(p):return p[7]==-4),"Confirmed impact did not leave ordinary scorched ground")
 at(fx,born+1.35)
 check(fx.root.get_node_or_null("ExperimentalFireball")==null and fx.smoke.multimesh.visible_instance_count>0,"Ordinary impact did not use the native batched smoke painter")
 at(fx,born+40.)
 check(fx.puffs.is_empty() and fx.flashes.is_empty(),"Ordinary visual batches did not expire")

func menu_check(fx):
 # The desktop checks runner allocates a fresh XDG data folder per check.
 # Never overwrite a player's real configuration on a manual invocation.
 var home=OS.get_environment("XDG_DATA_HOME")
 if home.is_empty() or not ProjectSettings.globalize_path("user://").begins_with(home+"/") or FileAccess.file_exists("user://setup.cfg"):
  check(false,"Use a new isolated XDG_DATA_HOME; refusing to overwrite an existing profile")
  return
 var menu=MenuHarness.new()
 menu.vis=Art.new(fx)
 root.add_child(menu)
 for value in [true,false,"malformed retired value"]:
  var old=ConfigFile.new()
  old.set_value("options","experimental_fireball",value)
  old.set_value("options","sound",false)
  check(old.save("user://setup.cfg")==OK,"Could not write isolated legacy fixture")
  menu.load_profile()
  check(not menu.sound,"Unrelated legacy sound setting was lost")
  for extent in [Vector2(1024,600),Vector2(1280,720),Vector2(1920,1080)]:
   menu.size=extent
   menu.options_ui()
   var sound_found=false
   var economy_found=false
   var back_found=false
   for child in menu.ui.get_children():
    if child is Label:
     check(child.text!="Artillery visuals","Retired artillery appearance label still exists")
     sound_found=sound_found or child.text=="Sound effects"
     economy_found=economy_found or child.text=="Economy alerts"
    if child is OptionButton:
     for i in child.get_item_count():
      check(child.get_item_text(i) not in ["Fireball test","Normal projectiles"],"Retired appearance selector still exists")
    if child is Button and child.text=="Back":back_found=true
    check(Rect2(Vector2.ZERO,extent).encloses(Rect2(child.position,child.size)),"Options control exceeds available viewport")
   check(sound_found and economy_found and back_found,"Remaining options missing")
  ordinary_check(fx,fx.clock+1.)
  menu.save_profile()
  var copy=ConfigFile.new()
  check(copy.load("user://setup.cfg")==OK and not copy.has_section_key("options","experimental_fireball"),"Saving a migrated profile did not retire the old key")
  check(copy.get_value("options","sound",true)==false,"Saving a migrated profile lost the unrelated sound setting")
  menu.load_profile()
  check(not menu.sound,"Saved native profile could not reload")
 DirAccess.remove_absolute(ProjectSettings.globalize_path("user://setup.cfg"))
 menu.free()

func run():
 var fx=make_fx()
 ordinary_check(fx,1.)
 menu_check(fx)
 var magic=make_fx()
 # An explicitly requested spell must still exercise the original reusable
 # magical library; the artillery renderer no longer selects it implicitly.
 check(magic.play_fantasy("fireball",Vector3(10,1,10),Vector3(18,.14,14),1.),"Explicit fantasy Fireball rejected")
 at(magic,1.35)
 check(magic.fantasy.active.size()==1 and magic.fantasy.original.node!=null and magic.fantasy.original.node.multimesh.visible_instance_count>0,"Explicit fantasy Fireball no longer rendered")
 at(magic,2.3)
 check(magic.fantasy.original.patches.size()==1,"Explicit Fireball impact missing")
 at(magic,10.)
 check(magic.fantasy.active.is_empty() and magic.fantasy.original.patches.is_empty(),"Explicit Fireball did not expire")
 fx.scene.free()
 magic.scene.free()
 if failures:quit(1)
 else:
  print("Pass: ordinary artillery shell and confirmed impact, migrated native configurations, three menu sizes, preserved explicit magical Fireball")
  quit(0)
