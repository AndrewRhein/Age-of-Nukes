extends SceneTree
# Actual native pointer routing and model picking over real bridge snapshots.
class Art:
 var objs={}
 var lengths={}
 var crowd=null
 var mapn=208
 var textures={"flags":preload("res://art/flags.webp"),"icons":preload("res://art/icons.webp")}
 func model_for(_k,_civ,_owner=-1):return null
class Game extends "res://main.gd":
 var sent=[]
 func _ready():pass
 func _process(_dt):pass
 func send(p):sent.append(p.duplicate(true))
 func refresh():pass
 func move_camera():pass
var g
var failures=0
var folder=""
var node=""
func check(ok,why):
 if not ok:failures+=1;printerr("Formation gesture baseline QA: "+why)
func settle():
 await process_frame;await process_frame
func node_run(phase):
 var output=[]
 var status=OS.execute(node,[ProjectSettings.globalize_path("res://tools/dot_formation_gesture_bridge.mjs"),phase,folder],output,true)
 for line in output:print(str(line).strip_edges())
 check(status==0,"Actual local bridge "+phase)
 return status==0
func button(pt,k,pressed,shift=false):
 var e=InputEventMouseButton.new()
 e.position=pt;e.global_position=pt;e.button_index=k;e.pressed=pressed;e.shift_pressed=shift
 e.button_mask=MOUSE_BUTTON_MASK_RIGHT if k==MOUSE_BUTTON_RIGHT and pressed else 0
 root.push_input(e,true)
func motion(pt):
 var e=InputEventMouseMotion.new()
 e.position=pt;e.global_position=pt;e.relative=pt-g.mouse;e.button_mask=MOUSE_BUTTON_MASK_RIGHT
 root.push_input(e,true)
func model_row(u):
 var id=int(u[0]);g.units[id]=u
 var rig=Node3D.new();g.world.add_child(rig);rig.position=Vector3(u[3],0,u[4])
 var body=Node3D.new();rig.add_child(body)
 g.vis.objs[id]={"root":rig,"body":body}
func _init():run.call_deferred()
func run():
 node=OS.get_environment("AON_QA_NODE");if node.is_empty():node="node"
 folder=ProjectSettings.globalize_path("user://formation_gesture_qa_%d"%OS.get_process_id())
 DirAccess.make_dir_recursive_absolute(folder)
 if not node_run("prepare"):finish();return
 var f=JSON.parse_string(FileAccess.get_file_as_string(folder+"/rows.json"))
 g=Game.new()
 for child in [g.world,g.camera,g.hud,g.ui,g.lens,g.dash,g.chart]:
  g.add_child(child)
  if child is Control:child.mouse_filter=Control.MOUSE_FILTER_IGNORE
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 root.size=Vector2i(1024,600);g.size=Vector2(1024,600);g.page="game";g.sound=false;g.panel_y=174;g.zoom=1.
 g.vis=Art.new();g.vis.mapn=int(f.session.n);g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.session=f.session;g.state=f.state;g.deck=preload("res://command.gd").new(g);g.deck.layout()
 for u in f.units:model_row(u)
 var group=int(f.groups[0]);var rows=f.units.filter(func(u):return int(u[36])==group)
 var anchor=Vector2.ZERO
 for u in rows:anchor+=Vector2(u[3],u[4])
 anchor/=rows.size();g.focus=anchor;await settle()
 var u=rows[0];var shape=g.band(u);var own_pt=shape[0]-Vector2(0,shape[1]*.4)
 var own_id=int(u[0])
 check(g.pick(own_pt)==own_id,"Real projected selected unit could not be picked")
 button(own_pt,MOUSE_BUTTON_LEFT,true);button(own_pt,MOUSE_BUTTON_LEFT,false);await settle()
 check(g.selected.size()==15 and g.selected_squad_token()==-group,"Actual native click did not select squad")
 # Empty-ground hold and drag: existing supported one-squad game path.
 var ground=g.screen(anchor+Vector2(-4,3))
 check(g.pick(ground)==-1,"Fixture move ground unexpectedly occupied")
 g.sent.clear();button(ground,MOUSE_BUTTON_RIGHT,true);await settle()
 check(g.squad_drag and g.sent.is_empty(),"Baseline empty-ground hold didn't start")
 var dest=g.at(ground);var turn=g.screen(dest+Vector2(0,3))
 motion(turn);await settle()
 if g.squad_drag:g.update_facing()
 check(g.sent.size()==1 and g.sent[0].op=="squadPreview" and g.sent[0].data.what=="unit@90","Real pointer move did not preview facing")
 var single_preview=g.sent.back() if g.sent else {}
 button(turn,MOUSE_BUTTON_RIGHT,false);await settle()
 check(g.sent.size()==2 and g.sent.back().data.what=="unit@90" and not g.squad_drag,"Existing native one-squad ground drag failed")
 var single_order=g.sent.back() if g.sent else {}
 # Reproduce the reported selected-unit hold: old source commits a target
 # packet on press and never enters the right-drag gesture.
 g.sent.clear();button(own_pt,MOUSE_BUTTON_RIGHT,true);await settle()
 check(g.sent.size()==1 and g.sent[0].data.target==own_id and not g.squad_drag,"Selected-unit baseline reproduction did not match observed source")
 motion(g.screen(g.at(own_pt)+Vector2(0,3)));await settle()
 button(g.mouse,MOUSE_BUTTON_RIGHT,false);await settle()
 check(g.sent.size()==1 and not str(g.sent[0].data.what).contains("@"),"Selected-unit baseline unexpectedly rotated")
 # Mixed actual squads: old source sends ordinary movement immediately.
 var group_ids=f.groups.map(func(v):return int(v))
 g.selected=f.units.filter(func(r):return int(r[36]) in group_ids).map(func(r):return int(r[0]))
 check(g.selected.size()==30,"Real mixed selection must contain both full groups")
 g.sent.clear();button(ground,MOUSE_BUTTON_RIGHT,true);await settle()
 print("Native mixed witness: selected="+str(g.selected.size())+" tokens="+str(g.command_ids(g.selected))+" drag="+str(not g.squad_drag.is_empty())+" packets="+JSON.stringify(g.sent))
 check(g.sent.size()==1 and not g.squad_drag and g.sent[0].data.ids.size()==2,"Mixed-squad baseline did not send ordinary movement")
 motion(turn);button(turn,MOUSE_BUTTON_RIGHT,false);await settle()
 check(g.sent.size()==1 and not str(g.sent[0].data.what).contains("@"),"Mixed-squad baseline unexpectedly rotated or resized")
 var mixed=g.sent.back() if g.sent else {}
 if failures==0:
  FileAccess.open(folder+"/baseline.json",FileAccess.WRITE).store_string(JSON.stringify({"singlePreview":single_preview,"singleOrder":single_order,"mixedOrder":mixed}))
  node_run("verify-baseline")
 if failures==0:print("Pass: reproduced actual native selected-unit hold failure and mixed-squad immediate move; single-squad empty-ground facing still works")
 finish()
func finish():
 if is_instance_valid(g):g.queue_free()
 for name in ["rows.json","baseline.json"]:DirAccess.remove_absolute(folder+"/"+name)
 DirAccess.remove_absolute(folder)
 quit(int(failures>0))
