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
var provisional_draws=0
var folder=""
var node=""
func check(ok,why):
 if not ok:failures+=1;printerr("Formation gesture native QA: "+why)
func settle():
 await process_frame;await process_frame
func node_run(phase):
 var output=[]
 var status=OS.execute(node,[ProjectSettings.globalize_path("res://tools/formation_gesture_bridge_fixture.mjs"),phase,folder],output,true)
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
func actual_preview():
 await create_timer(.06).timeout
 var before=g.sent.size()
 if g.squad_drag:g.update_facing()
 check(g.sent.size()==before+1 and g.sent.back().op=="squadPreview","Actual held pointer did not request the current preview")
 if g.sent.size()!=before+1:return {}
 var query=g.sent.back()
 FileAccess.open(folder+"/request.json",FileAccess.WRITE).store_string(JSON.stringify(query))
 if not node_run("preview"):return {}
 var reply=JSON.parse_string(FileAccess.get_file_as_string(folder+"/reply.json"))
 g.receive(reply)
 g.hud.queue_redraw();await settle()
 check(g.squad_drag and g.squad_drag.preview_columns==g.squad_drag.columns,"Native current-width preview not applied")
 check(g.squad_drag.entities==reply.entities and g.squad_drag.emblems.size()==reply.entities.size(),"Native held emblem identity diverged from actual game plan")
 return {"preview":query,"reply":reply,"columns":g.squad_drag.columns}
func release_pair(pair,pt):
 button(pt,MOUSE_BUTTON_RIGHT,false);await settle()
 check(not g.squad_drag and g.sent and g.sent.back().op=="command","Actual right release did not commit exactly one movement")
 if g.sent:pair.order=g.sent.back()
 if pair.has("preview") and pair.has("order"):
  for k in ["kind","what","ids","x","y","queue"]:check(pair.order.data[k]==pair.preview.data[k],"Native preview and release differ "+k)
 return pair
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
 g.hud.draw.connect(func():
  if g.squad_drag:g.draw_facing()
  for m in g.order_marks:
   g.draw_order_mark(m)
   if m.get("awaiting_preview",false) and g.order_mark_alpha(m)>0.:provisional_draws+=1)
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
 var pairs=[]
 # New selected-unit turn: no paid/real order until release; actual
 # movement envelope is anchored at the original game squad center.
 g.sent.clear();button(own_pt,MOUSE_BUTTON_RIGHT,true);await settle()
 check(g.squad_drag and g.sent.is_empty() and g.squad_drag.point.is_equal_approx(anchor),"Selected member hold didn't start an in-place turn")
 var turn=g.screen(g.at(own_pt)+Vector2(0,3))
 motion(turn);await settle()
 var pair=await actual_preview()
 if not pair.is_empty():
  check(pair.preview.data.what=="unit@90" and pair.preview.data.ids==[-group],"Existing one-squad facing grammar or stable token changed")
  check(pair.preview.data.x==roundi(anchor.x*100) and pair.preview.data.y==roundi(anchor.y*100),"In-place turn anchor shifted")
  pairs.append(await release_pair(pair,turn))
 else:button(turn,MOUSE_BUTTON_RIGHT,false)
 # Ordinary selected-member quick click and captured Shift retain their
 # original actor context rather than being converted into a ground turn.
 g.sent.clear();button(own_pt,MOUSE_BUTTON_RIGHT,true,true);button(own_pt+Vector2(3,1),MOUSE_BUTTON_RIGHT,false);await settle()
 check(g.sent.size()==1 and g.sent[0].data.target==own_id and g.sent[0].data.queue and g.sent[0].data.what=="unit ","Selected-member quick click/Shift context changed")
 # Real authored mixed squads and independent actor, canonical IDs from
 # actual snapshot rows. Outward expands columns; inward narrows them.
 var mixed_ids=f.units.filter(func(r):return r[1]!="worker").map(func(r):return int(r[0]))
 g.selected=mixed_ids.duplicate();g.focus=g.facing_center();g.zoom=.8
 var tokens=g.facing_tokens()
 check(tokens.size()==4 and g.selected.size()==24,"Actual mixed game role selection is incomplete")
 var ground=g.screen(g.focus+Vector2(-5,5))
 check(g.pick(ground)==-1,"Fixture target is not empty ground")
 var outward=ground+Vector2(-130,65)
 var inward=ground+Vector2(-12,6)
 var near=ground+Vector2(-2,1) # inside the initial click deadzone after an actual outward drag
 g.sent.clear();button(ground,MOUSE_BUTTON_RIGHT,true);await settle()
 check(g.squad_drag and g.sent.is_empty(),"Mixed selection didn't enter a held gesture")
 motion(outward);await settle()
 var wide=await actual_preview()
 if not wide.is_empty():check(wide.columns==tokens.size() and wide.preview.data.what=="unit@90:"+str(tokens.size()),"Outward gesture didn't choose one row")
 # Global pointer motion must reach the held gesture even when a native
 # Control consumes the unhandled event. Release still uses field guards.
 var blocker=Control.new();blocker.mouse_filter=Control.MOUSE_FILTER_STOP;blocker.position=near-Vector2(5,5);blocker.size=Vector2(10,10);root.add_child(blocker)
 await settle();motion(near);await settle()
 check(g.mouse.is_equal_approx(near),"Native Control swallowed held formation pointer motion")
 var narrow=await actual_preview()
 blocker.queue_free();await settle()
 if not narrow.is_empty():
  check(narrow.columns==1 and narrow.preview.data.what=="unit@90:1","Pushing inward didn't choose multiple rows")
  pairs.append(await release_pair(narrow,near))
 else:button(near,MOUSE_BUTTON_RIGHT,false)
 g.sent.clear();button(ground,MOUSE_BUTTON_RIGHT,true);motion(outward);await settle()
 var wide_commit=await actual_preview()
 if not wide_commit.is_empty():
  check(wide_commit.columns==tokens.size(),"Wide final preview lost column count")
  pairs.append(await release_pair(wide_commit,outward))
 else:button(outward,MOUSE_BUTTON_RIGHT,false)
 if failures==0:
  FileAccess.open(folder+"/packets.json",FileAccess.WRITE).store_string(JSON.stringify(pairs))
  if node_run("verify"):
   var marks=JSON.parse_string(FileAccess.get_file_as_string(folder+"/marks.json"))
   check(g.order_marks and g.order_marks.back().get("awaiting_preview",false),"Ordinary ground release must create a provisional pointer")
   var pending=g.order_marks.back()
   check(pending.points.is_empty() and pending.squads.is_empty() and g.order_mark_alpha(pending)>0.,"Immediate pointer must be visible without invented slots")
   var draws_before=provisional_draws
   g.hud.queue_redraw();await settle()
   check(provisional_draws>draws_before,"Provisional pointer not drawn on actual native HUD frame")
   g.advance_order_marks(.90)
   check(not g.order_marks.is_empty() and g.order_marks.back()==pending,"Delayed local preview lost pointer at old fade deadline")
   g.receive(marks.back());await settle()
   check(g.order_marks and g.order_marks.back().entities==marks.back().entities and g.order_marks.back().emblems.size()==tokens.size(),"Actual preview emblem identities not retained by native renderer")
   check(not pending.awaiting_preview and pending.age<.10 and g.order_mark_alpha(pending)>0.,"Matching delayed preview needs fresh visible fade")
   g.advance_order_marks(.20)
   var before_duplicate=pending.duplicate(true)
   g.receive(marks.back())
   check(pending==before_duplicate,"Duplicate preview changed already displayed points or fade")
   g.advance_order_marks(.55)
   check(g.order_marks.is_empty(),"Detailed preview did not expire normally")
   # An actual quick ground click delivers the ordinary command once while
   # no-response and empty-response paths stay local and bounded.
   g.sent.clear();var before=provisional_draws
   button(ground,MOUSE_BUTTON_RIGHT,true);button(ground,MOUSE_BUTTON_RIGHT,false);await settle()
   check(g.sent.size()==1 and g.sent.back().op=="command" and g.sent.back().data.ids==g.command_ids(g.selected),"Immediate pointer changed original ordered quick-click tokens")
   check(g.order_marks.size()==1 and provisional_draws>before and g.order_marks.back().points.is_empty(),"No-response input must draw pointer first frame")
   var missing_serial=int(g.order_marks.back().serial)
   g.advance_order_marks(2.05)
   check(g.order_marks.is_empty(),"Missing local preview never expired")
   g.receive({"mark":missing_serial,"slots":[],"squads":[],"entities":[]})
   check(g.order_marks.is_empty(),"Late preview revived expired pointer")
   g.sent.clear();button(ground,MOUSE_BUTTON_RIGHT,true);button(ground,MOUSE_BUTTON_RIGHT,false);await settle()
   var empty=g.order_marks.back()
   g.receive({"mark":missing_serial,"slots":[],"squads":[],"entities":[]})
   check(empty.awaiting_preview,"Stale preview canceled current pointer")
   g.receive({"mark":empty.serial,"slots":[],"squads":[],"entities":[]})
   check(not empty.awaiting_preview and empty.preview_empty and empty.points.is_empty(),"Empty preview must remain only provisional pointer")
   g.advance_order_marks(.70)
   check(g.order_marks.is_empty(),"Empty preview did not fade")
   # Nonqueued replacement and bounded queued ring history retain existing
   # semantics. Late older replies must not affect the newest pointer.
   for j in 5:g.send_move(g.at(ground)+Vector2(j,0),0,"unit ",true)
   check(g.order_marks.size()==4,"Queued pointer history must remain bounded")
   var older=int(g.order_marks[0].serial)
   g.send_move(g.at(ground),0,"unit ",false)
   check(g.order_marks.size()==1,"New unqueued movement did not replace prior pointers")
   var newest=g.order_marks.back()
   g.receive({"mark":older,"slots":[],"squads":[],"entities":[]})
   check(newest.awaiting_preview,"Superseded queued preview touched newest pointer")
   g.advance_order_marks(2.05)
   check(g.order_marks.is_empty(),"Queued/replacement pointer lifecycle did not expire")
   if failures==0:print("Pass: first native provisional pointer frame; delayed, missing, empty, duplicate and stale preview reconciliation and bounded queued history")
 # Stale, focus, selection, menu, Escape and non-field release guards.
 var stale_id=int(rows[0][0]);var old_row=g.units[stale_id]
 for edge in ["owner","selection","focus","context","escape","panel"]:
  g.selected=mixed_ids.duplicate();g.units[stale_id]=old_row;g.intent="";g.sent.clear()
  button(ground,MOUSE_BUTTON_RIGHT,true);motion(outward);await settle()
  check(g.squad_drag,"Test did not enter mixed gesture before "+edge)
  match edge:
   "owner":g.units[stale_id]=old_row.duplicate(true);g.units[stale_id][2]=1
   "selection":g.selected=rows.map(func(row):return int(row[0]))
   "focus":g.notification(Node.NOTIFICATION_WM_WINDOW_FOCUS_OUT)
   "context":g.intent="patrol"
   "escape":
    var e=InputEventKey.new();e.keycode=KEY_ESCAPE;e.pressed=true;root.push_input(e,true)
  button(Vector2(50,g.size.y-10) if edge=="panel" else outward,MOUSE_BUTTON_RIGHT,false);await settle()
  check(g.sent.filter(func(p):return p.op=="command").is_empty() and not g.squad_drag,"Stale or cancelled gesture issued movement after "+edge)
  g.notification(Node.NOTIFICATION_WM_WINDOW_FOCUS_IN)
 g.units[stale_id]=old_row;g.selected=mixed_ids.duplicate();g.intent=""
 # Ordinary quick click and a captured queued mixed turn preserve existing order semantics.
 g.sent.clear();button(ground,MOUSE_BUTTON_RIGHT,true);button(ground+Vector2(3,1),MOUSE_BUTTON_RIGHT,false);await settle()
 check(g.sent.size()==1 and g.sent[0].data.what=="unit " and g.sent[0].data.target==0,"Mixed ordinary quick click changed")
 # Real input events may move outward and back between render frames.
 # The engaged gesture must still narrow rather than send a quick move.
 g.sent.clear();button(ground,MOUSE_BUTTON_RIGHT,true);motion(outward);motion(near);button(near,MOUSE_BUTTON_RIGHT,false);await settle()
 check(g.sent.size()==1 and g.sent[0].data.what=="unit@90:1","Fast outward-and-near-center gesture lost its latched facing")
 g.sent.clear();button(ground,MOUSE_BUTTON_RIGHT,true,true);motion(inward);button(inward,MOUSE_BUTTON_RIGHT,false);await settle()
 check(g.sent.size()==1 and g.sent[0].data.queue and g.sent[0].data.what=="unit@90:1","Shift-held mixed turn lost queued movement")
 # Explicit context cancellation and another owned actor remain ordinary clicks.
 g.sent.clear();g.intent="patrol";button(ground,MOUSE_BUTTON_RIGHT,true);button(ground,MOUSE_BUTTON_RIGHT,false);await settle()
 check(not g.squad_drag and g.intent=="" and g.sent.is_empty(),"Existing explicit context cancel was intercepted")
 var worker=f.units.filter(func(row):return row[1]=="worker")[0]
 g.focus=Vector2(worker[3],worker[4]);var worker_shape=g.band(worker);var target=worker_shape[0]-Vector2(0,worker_shape[1]*.4)
 g.sent.clear();button(target,MOUSE_BUTTON_RIGHT,true);await settle()
 check(g.sent.size()==1 and g.sent[0].data.target==int(worker[0]) and not g.squad_drag,"Non-selected owned actor context was intercepted")
 button(target,MOUSE_BUTTON_RIGHT,false)
 if failures==0:print("Pass: actual native member turn, mixed inward/outward game layout, preview/dispatch identities, Shift/ordinary/context/focus/stale guards")
 finish()
func finish():
 if is_instance_valid(g):g.queue_free()
 for name in ["rows.json","request.json","reply.json","packets.json","marks.json"]:DirAccess.remove_absolute(folder+"/"+name)
 DirAccess.remove_absolute(folder)
 quit(int(failures>0))
