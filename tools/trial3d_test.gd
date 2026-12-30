extends SceneTree
const TrialScene=preload("res://trial3d.tscn")
const Game=preload("res://main.gd")
class Models:
 func open():pass
var failures=0
func check(ok,why):
 if not ok:failures+=1;printerr("ERROR: "+why)
func _initialize():call_deferred("run")
func run():
 var game=Game.new()
 game.library=Models.new()
 var main_items=game.home_menu_items()
 check(not main_items.any(func(item):return item[1]==game.open_trial3d),"Stress trial must not occupy the main menu")
 check(main_items.any(func(item):return item[0]=="Model Library"),"Model library entry missing")
 game.menu_mode="models"
 var model_items=game.home_menu_items()
 check(model_items.any(func(item):return item[1]==game.open_trial3d),"Stress trial must remain reachable in model library")
 for child in [game.camera,game.world,game.hud,game.chart,game.dash,game.lens,game.ui]:child.free()
 game.free()
 var trial=TrialScene.instantiate()
 root.add_child(trial)
 await process_frame
 check(trial.has_real_atlas,"Trial did not load the original texture atlas")
 check(trial.total==3000 and trial.actual_counts().reduce(func(a,b):return a+b,0)==3000,"Default 3,000 real model instances missing")
 check(trial.models.size()==4 and not trial.groups.is_empty(),"Missing model roles or spatial batches")
 for group in trial.groups:
  check(group.multi.mesh is ArrayMesh and group.multi.mesh.get_surface_count()>0,"Trial used a non-mesh billboard")
 trial.rebuild(500)
 check(trial.total==500 and trial.actual_counts().reduce(func(a,b):return a+b,0)==500,"500-model preset mismatch")
 trial.rebuild(4000)
 check(trial.total==4000 and trial.actual_counts().reduce(func(a,b):return a+b,0)==4000,"4,000-model preset mismatch")
 await process_frame
 check(trial.submitted>0 and trial.submitted<=4000,"Visibility counter invalid")
 trial.queue_free()
 await process_frame
 if not failures:print("Pass: nested Model Library entry, standalone textured 3D trial, actual mesh batches and 500/3000/4000 presets")
 quit(int(failures>0))
