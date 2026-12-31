extends SceneTree
const Fixture=preload("res://tools/command_card_test.gd")
const Civic=preload("res://tools/initiatives_panel_test.gd")
const Manual=preload("res://field_manual.gd")
const Keys=preload("res://hotkeys.gd")
var g
var failures=0
var fixtures={}
var records=[]
var folder=""
var node=""
func check(ok,why):
 if not ok:failures+=1;printerr(why)
func node_run(phase):
 var output=[]
 var status=OS.execute(node,[ProjectSettings.globalize_path("res://tools/manual_production_help_bridge.mjs"),phase,folder],output,true)
 for line in output:print(str(line).strip_edges())
 check(status==0,"Actual TCP "+phase);return status==0
func setup(types):
 g.state=fixtures.frame.duplicate(true);g.session=fixtures.init.duplicate(true);g.units={};g.selected=[];g.sent.clear();g.mouse=Vector2(-1,-1)
 var rows=g.state.units.duplicate(true)
 if g.state.has("unitWidth"):check(g.expand_units(rows,int(g.state.unitWidth)),"Actual bridge row reconstruction")
 for u in rows:
  g.units[int(u[0])]=u
  if u[1] in types and g.own(u):g.selected.append(int(u[0]))
func draw_():g.deck.lines.clear();g.deck.panels.clear();g.hud.queue_redraw();await process_frame;await process_frame
func key(code):
 var e=InputEventKey.new();e.keycode=code;e.pressed=true;g._unhandled_input(e)
func actual_manual_tab():
 for b in g.desk.regions:
  if b[1]==["manual_tab",2]:
   var e=InputEventMouseButton.new();e.position=b[0].get_center();e.button_index=MOUSE_BUTTON_LEFT
   e.pressed=true;g._unhandled_input(e);e.pressed=false;g._unhandled_input(e);return true
 return false
func click_action(k,shift,ctrl):
 g.mouse=Vector2(-1,-1);await draw_()
 var bs=g.deck.buttons.filter(func(b):return b[1]==["do",k])
 check(bs.size()==1,"Actual command card missing "+k)
 if bs.size()!=1:return
 var b=bs[0];g.mouse=b[0].get_center();await draw_()
 var text=" ".join(g.deck.lines.map(func(l):return l.text))
 check("Shift-click: queue up to five" in text and "Ctrl+Shift-click: up to 25 orders total" in text if k=="worker" else "Click: queue one research order" in text,"Actual card help unexpected: "+text)
 var e=InputEventMouseButton.new();e.pressed=true;e.button_index=MOUSE_BUTTON_LEFT;e.position=b[0].get_center();e.shift_pressed=shift;e.ctrl_pressed=ctrl
 g.deck.press(e)
 var n=25 if k=="worker" else 1
 check(g.sent.size()==n,"Actual native "+k+" expected "+str(n)+" packets, saw "+str(g.sent.size()))
 check(g.sent.all(func(p):return p.data.kind=="train" and p.data.what==k and p.data.ids.size()==1 and p.data.ids[0] in g.selected),"Actual card sent unexpected action")
 if k=="worker":
  var first=g.selected[0]
  var a=g.sent.filter(func(p):return int(p.data.ids[0])==first).size()
  check(g.selected.size()==2 and absi(a-(n-a))<=1,"Actual Worker bulk not balanced across selected facilities")
 records.append({"k":k,"packets":g.sent.duplicate(true)})
 print("Actual native ",g.size," ",k," uses ",n," order packets; card tooltip ",text)
func _init():run.call_deferred()
func run():
 node=OS.get_environment("AON_QA_NODE");if node.is_empty():node="node"
 folder=ProjectSettings.globalize_path("user://manual_production_qa_%d"%OS.get_process_id());DirAccess.make_dir_recursive_absolute(folder)
 if not node_run("prepare"):finish();return
 fixtures=JSON.parse_string(FileAccess.get_file_as_string(folder+"/rows.json"))
 g=Fixture.Game.new();for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g);if is_instance_valid(g.civ_files):g.civ_files.free()
 g.page="game";g.sound=false;g.panel_y=174;g.vis=Civic.Art.new()
 for name in ["town","people","armor","planes","tanks","defense","warships","fighters","ships","fleet","poses-layers","poses-aviation","flags"]:g.vis.textures[name]=g.vis.textures.shared
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"));g.deck=Fixture.MeasureDeck.new(g);g.key_bindings=Keys.defaults()
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var draw=func():
  if g.desk.page=="help":g.desk.draw();return
  g.deck.buttons.clear();g.deck.shortcuts.clear();g.deck.hover=[];g.deck.layout();g.deck.selection_rows();g.deck.actions()
  if g.deck.hover:g.deck.tooltip(g.deck.hover[2])
 g.hud.draw.connect(draw)
 for viewport in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  root.size=Vector2i(viewport);g.size=viewport
  setup(["hq","townCenter"]);key(KEY_F1);await draw_()
  check(g.desk.page=="help","Actual F1 did not open manual")
  check(actual_manual_tab(),"Actual Production tab missing");await draw_()
  check(g.desk.manual_section==2,"Actual Production tab did not open")
  var layout=g.desk.manual_layout();var rows={}
  for page in layout.groups[2].pages:
   for row in page:
    if not rows.has(row.title):rows[row.title]=[]
    rows[row.title].append_array(row.lines)
  var p=" ".join(rows.get("PRODUCTION",[]));var q=" ".join(rows.get("QUEUES",[]))
  check("F2 Tech tree, F5 nation" in p and "F8 active" in p and "Shift+F8 waiting" in p and "Ctrl+F8 idle" in p,"Actual manual lost navigation or configured family")
  check("Train: click one; Shift-click up to five; Ctrl+Shift-click up to 25 total for eligible training across selected facilities." in q,"Actual manual missing eligible training and bulk help")
  check("Research is one order." in q and "Leave exits clear." in q and "Click a paid queue entry to cancel and refund it." in q,"Actual manual missing one-research, exit or refund detail")
  for page in layout.groups[2].pages:
   var h=0.
   for row in page:
    h+=row.height
    for line in row.lines:check(Manual.measure(line,layout.text_width,g.desk.FACE),"Actual manual body clipped")
   check(h<=layout.body.size.y+.01,"Actual production manual page overflow")
  for i in layout.groups[2].pages.size():
   g.desk.manual_select(2,i);await draw_()
   check(g.desk.regions.size()>=6,"Production page render lost navigation")
  print("Actual native ",viewport," F1 Production '",p,"'; Queues '",q,"'")
  key(KEY_F1);await draw_();check(g.desk.page=="" and g.sent.is_empty(),"Manual interaction sent order")
  await click_action("worker",true,true)
  setup(["farm"]);await click_action("agricultureII",true,false)
 g.hud.draw.disconnect(draw)
 FileAccess.open(folder+"/packets.json",FileAccess.WRITE).store_string(JSON.stringify(records))
 node_run("verify")
 if not failures:print("Pass: actual three-width F1 production help documents eligible 25-order shortcut and one-research rule; actual civilian clicks/paid receipts")
 finish()
func finish():
 if is_instance_valid(g):g.queue_free()
 for name in ["rows.json","packets.json"]:DirAccess.remove_absolute(folder+"/"+name)
 DirAccess.remove_absolute(folder);quit(int(failures>0))
