extends SceneTree
const CardFixture=preload("res://tools/command_card_test.gd")
const Civic=preload("res://tools/initiatives_panel_test.gd")
const Keys=preload("res://hotkeys.gd")
var g
var failures=0
var folder=""
var node=""
func check(ok,why):
 if not ok:failures+=1;printerr("Carrier queue QA: "+why)
func action(cmd):
 for b in g.deck.buttons:
  if b[1]==cmd:return b
 return []
func draw_():
 g.hud.queue_redraw()
 await process_frame;await process_frame
func click(b,shift=false):
 if b.is_empty():check(false,"Missing native card");return
 var e=InputEventMouseButton.new();e.pressed=true;e.button_index=MOUSE_BUTTON_LEFT;e.position=b[0].get_center();e.shift_pressed=shift
 g.deck.press(e)
func node_run(phase):
 var output=[]
 var status=OS.execute(node,[ProjectSettings.globalize_path("res://tools/dot_carrier_bridge_qa.mjs"),phase,folder],output,true)
 for line in output:print(str(line).strip_edges())
 check(status==0,"Bridge subprocess "+phase)
 return status==0
func _init():run.call_deferred()
func run():
 node=OS.get_environment("AON_QA_NODE");if node.is_empty():node="node"
 folder=ProjectSettings.globalize_path("user://carrier_queue_qa_%d"%OS.get_process_id())
 DirAccess.make_dir_recursive_absolute(folder)
 if not node_run("prepare"):finish();return
 var f=JSON.parse_string(FileAccess.get_file_as_string(folder+"/rows.json"))
 g=CardFixture.Game.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.page="game";g.sound=false;g.panel_y=174;g.vis=Civic.Art.new()
 for name in ["town","people","armor","planes","tanks","defense","warships","fighters","ships","fleet","poses-layers","poses-aviation"]:g.vis.textures[name]=g.vis.textures.shared
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.session=f.session
 g.state=f.state
 var id=int(f.row[0])
 g.units={id:f.row};g.selected=[id];g.key_bindings=Keys.defaults();g.deck=CardFixture.MeasureDeck.new(g)
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var draw=func():
  g.deck.buttons.clear();g.deck.shortcuts.clear();g.deck.hover=[];g.deck.layout();g.deck.selection_rows();g.deck.actions()
  g.deck.queue_panel(g.units[id],300,g.size.y-g.panel_y,340)
 g.hud.draw.connect(draw)
 for viewport in [Vector2(1024,600),Vector2(1920,1080)]:
  root.size=Vector2i(viewport);g.size=viewport;g.mouse=Vector2(-1,-1);await draw_()
  var b=action(["do","fighter"])
  check(not b.is_empty() and str(b[2][1]).is_empty(),"Carrier fighter button absent or blocked")
  check(action(["do","bomber"]).is_empty(),"Carrier unexpectedly offers bomber creation")
  check(action(["do","rally"]).is_empty(),"Carrier should retain ship move controls not building rally")
  for k in ["stop","patrol","vision"]:check(not action(["do",k]).is_empty(),"Missing existing carrier command "+k)
  g.sent.clear();click(b,true)
  check(g.sent.size()==3,"Shift-click did not respect exactly three vacant game berths")
  for packet in g.sent:
   check(packet.data.kind=="train" and packet.data.what=="fighter" and packet.data.ids==[id],"Invalid native command")
  print("Pass: visible native fighter card and exact three queued game orders at %s"%viewport)
 g.hud.draw.disconnect(draw)
 FileAccess.open(folder+"/packets.json",FileAccess.WRITE).store_string(JSON.stringify(g.sent))
 if failures==0:node_run("verify")
 finish()
func finish():
 if is_instance_valid(g):g.queue_free()
 for name in ["rows.json","packets.json"]:DirAccess.remove_absolute(folder+"/"+name)
 DirAccess.remove_absolute(folder)
 quit(int(failures>0))
