extends SceneTree
const Grid=preload("res://resource_grid.gd")
const Visuals=preload("res://visuals.gd")
const Game=preload("res://main.gd")
const Deck=preload("res://command.gd")
var failures=0
func check(ok:bool,label:String):
 if not ok:
  failures+=1
  printerr(label)

func _initialize():
 var path=OS.get_environment("AON_ANIMAL_FOOD_NATIVE_FIXTURE")
 var data=JSON.parse_string(FileAccess.get_file_as_string(path))
 if not data is Dictionary:
  printerr("Actual TCP animal-food discovery fixture unavailable")
  quit(1)
  return
 var grid=Grid.new([data.legacy])
 var sight=Image.create_empty(int(data.n),int(data.n),false,Image.FORMAT_L8)
 var seen=data.visible
 var hidden=data.hidden
 var id=int(seen[0])
 sight.set_pixel(int(seen[1]),int(seen[2]),Color.WHITE)
 check(grid.add_animal_food(hidden,sight).is_empty(),"Hidden dynamic resource must fail closed")
 var current=seen.duplicate(true)
 current[6]=2
 var added=grid.add_animal_food(current,sight)
 check(added==current,"Actual visible resource row/stage/metadata")
 check(grid.original[id][6]==0 and grid.original[id][7]==seen[7],"Immutable restore anchor")
 check(grid.supplies.has(id) and not grid.original.has(int(hidden[0])),"Only known visible carcass registered")
 var pos=Vector2((seen[1]-seen[2])*20.,(seen[1]+seen[2])*10.)
 check(grid.nearby(pos,true).has(id),"Real resource spatial index includes discovery")
 check(grid.add_animal_food(current,sight).is_empty(),"Idempotent discovery")
 check(grid.animal_food_after(id-1)==[id],"Unstable dynamic identity prune")
 var visual=Visuals.new()
 # Real asset gate: current source has no appropriate ground-pose art.
 # Never make a berry or invisible clickable resource and claim success.
 visual.plant(current)
 check(not visual.objs.has(id),"No false berry/primitive carcass rig")
 visual.visibility=sight
 var game=Game.new()
 game.vis=visual
 game.nodes={}
 game.nodes[id]=added
 game.resource_grid=grid
 check(not game.visible_resource(id),"Cannot claim visible world selection without actual remains art")
 game.vis=null
 for node in [game.camera,game.world,game.hud,game.chart,game.dash,game.lens,game.ui]:
  node.free()
 if is_instance_valid(game.civ_files):game.civ_files.free()
 game.free()
 check(Deck.resource_title(data.info)=="Cow remains","Truthful actual visible resource inspection label")
 check(Deck.resource_summary(data.info,{"surveyPatch":data.patch}).contains("food source"),"Mixed food patch label is not bushes")
 check(not grid.remove_animal_food(int(data.legacy[0])),"Cannot remove static map resource")
 check(grid.remove_animal_food(id),"Remove dynamic registry and marker")
 check(not grid.original.has(id) and not grid.supplies.has(id) and not grid.nearby(pos,true).has(id),"Discard clears resource grid")
 if not failures:print("Pass: actual TCP visible-only resource registry, metadata and inspection label; asset gate deliberately prevents false visible picking")
 quit(int(failures>0))
