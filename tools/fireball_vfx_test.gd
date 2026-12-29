extends SceneTree
# Cosmetic native test: no engine, commands, damage or network packets.
const FX=preload("res://projectiles.gd")
const Preview=preload("res://fireball_preview.gd")
var failures=0

class MenuHarness extends "res://main.gd":
 func _ready():
  test="fireball-ui"
  for child in [world,camera,hud,chart,dash,lens,ui,civ_files]:add_child(child)
 func _process(_dt):pass
 func _exit_tree():pass


func _initialize():
 call_deferred("run")

func check(condition,message):
 if not condition:
  printerr("Fireball VFX: "+message)
  failures+=1

func make_fx():
 var world=Node3D.new()
 root.add_child(world)
 return FX.new(world,null,[StandardMaterial3D.new()],[BoxMesh.new()],{"shell":{"mesh":0}})

func at(fx,t:float):
 fx.set_clock(t)
 fx.advance()

func menu_check(fx):
 var cfg=ConfigFile.new()
 check(Preview.read_preference(cfg),"The test appearance should be the default")
 Preview.write_preference(cfg,false)
 var copy=ConfigFile.new()
 check(copy.parse(cfg.encode_to_text())==OK and not Preview.read_preference(copy),"Normal setting must survive configuration serialization")
 copy.set_value("options","experimental_fireball","invalid")
 check(Preview.read_preference(copy),"Invalid old preference must use the documented default")
 var menu=MenuHarness.new()
 menu.vis={"fx":fx}
 root.add_child(menu)
 for extent in [Vector2(1024,600),Vector2(1280,720),Vector2(1920,1080)]:
  menu.size=extent
  menu.options_ui()
  var control:OptionButton
  for child in menu.ui.get_children():
   if child is OptionButton and child.get_item_count()==2 and child.get_item_text(0)=="Fireball test":control=child
   check(Rect2(Vector2.ZERO,extent).encloses(Rect2(child.position,child.size)),"Options control exceeds available viewport")
  check(control!=null,"Actual options screen is missing the local appearance choice")
  if control!=null:
   control.select(1)
   control.item_selected.emit(1)
   check(not menu.experimental_fireball and not fx.fireball_enabled,"Normal option did not propagate to the actual renderer")
   control.select(0)
   control.item_selected.emit(0)
   check(menu.experimental_fireball and fx.fireball_enabled,"Fireball option did not propagate to the actual renderer")
 menu.free()

func run():
 var a=Vector3(10,1,10)
 var b=Vector3(18,.14,14)
 var normal=make_fx()
 var magic=make_fx()
 magic.fireball_enabled=true
 var plain=normal.fire(a,b,"arty",{"born":1.,"flight":1.2})[0]
 var styled=magic.fire(a,b,"arty",{"born":1.,"flight":1.2})[0]
 for t in [1.01,1.35,1.7,2.1]:
  at(normal,t)
  at(magic,t)
  check(normal.where(plain)[0].is_equal_approx(magic.where(styled)[0]),"Appearance option changed the existing presentation position")
  check(styled.node==null and magic.fireball_preview.node!=null and magic.fireball_preview.node.multimesh.visible_instance_count>0,"Experimental appearance did not replace the ordinary mesh")
  check(plain.node!=null and normal.fireball_preview.node==null,"Normal preference did not preserve the original visual")
  if t>1.1:
   var ribbons=magic.fireball_preview.sprites.filter(func(s):return s[3].r==4.)
   check(ribbons.size()==1 and ribbons[0][4].length_squared()>.01,"Flight should have one continuous tapered trail, not a string of fireballs")
 at(magic,2.3)
 check(magic.fireball_preview.patches.is_empty(),"Arrival alone must not create a ground effect; wait for a confirmed impact")
 magic.blast(b,"arty",2.2)
 at(magic,2.25)
 check(magic.fireball_preview.patches.size()==1 and magic.fireball_preview.sprites.any(func(s):return s[3].r==3.),"Confirmed event must show the implosion")
 at(magic,4.)
 check(magic.fireball_preview.sprites.any(func(s):return s[3].r==1.) and magic.fireball_preview.sprites.any(func(s):return s[3].r==2.),"Persistent flames and ground glow missing")
 check(magic.puffs.any(func(p):return p[6].r<.35),"Smoke wake/impact smoke missing")
 at(magic,9.)
 check(magic.fireball_preview.patches.is_empty() and magic.fireball_preview.node.multimesh.visible_instance_count==0,"Persistent visual did not expire")
 var other=magic.fire(a,b,"superArty",{"born":10.,"flight":1.2})[0]
 at(magic,10.3)
 check(other.node!=null and magic.fireball_preview.node.multimesh.visible_instance_count==0,"Experiment leaked to a second unit class")
 magic.fireball_enabled=false
 var reverted=magic.fire(a,b,"arty",{"born":12.,"flight":1.2})[0]
 at(magic,12.3)
 magic.blast(b,"arty",13.2)
 check(reverted.node!=null and magic.fireball_preview.patches.is_empty(),"Normal projectiles must restore the ordinary visuals")
 var stress=make_fx()
 stress.fireball_enabled=true
 for i in 300:stress.blast(Vector3(i%30,0,i/30.),"arty",1.)
 at(stress,1.2)
 check(stress.fireball_preview.patches.size()<=stress.fireball_preview.MAX_PATCHES and stress.fireball_preview.sprites.size()<=stress.fireball_preview.CAPACITY,"Experimental impact exceeded visual budgets")
 check(stress.puffs.size()<=stress.cap_puffs,"Smoke batch exceeded its cap")
 at(stress,8.)
 check(stress.fireball_preview.patches.is_empty() and stress.fireball_preview.node.multimesh.visible_instance_count==0,"Crowded presentation did not expire")
 menu_check(magic)
 normal.scene.free()
 magic.scene.free()
 stress.scene.free()
 if failures:
  quit(1)
  return
 print("Pass: experimental visual flight, confirmed impact, ground fire, ordinary preference, other unit isolation and bounded batches")
 quit(0)
