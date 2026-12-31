extends SceneTree
const Fixture=preload("res://tools/command_card_test.gd")
const Civic=preload("res://tools/initiatives_panel_test.gd")
const Keys=preload("res://hotkeys.gd")
var g
var failures=0
var fixtures={}
var packets=[]
var forced_tip=[]
var folder=""
var node=""
func check(ok,why):
 if not ok:failures+=1;printerr("Mixed research QA: "+why)
func node_run(phase):
 var output=[]
 var status=OS.execute(node,[ProjectSettings.globalize_path("res://tools/mixed_research_queue_world.mjs"),phase,folder],output,true)
 for line in output:print(str(line).strip_edges())
 check(status==0,"Actual World fixture "+phase);return status==0
func action(k):
 for b in g.deck.buttons:
  if b[1]==["do",k]:return b
 return []
func text_():return " ".join(g.deck.lines.map(func(r):return r.text))
func draw_():g.deck.lines.clear();g.deck.panels.clear();g.deck.icons.clear();g.hud.queue_redraw();await process_frame;await process_frame
func setup(which,mixed=true):
 var f=fixtures[which].duplicate(true);g.state=f.state;g.session.popLimit=f.popLimit;g.session.watch=false
 g.units={int(f.market[0]):f.market,int(f.other[0]):f.other,int(f.hq[0]):f.hq};g.selected=[int(f.market[0])]
 if mixed:g.selected.append(int(f.hq[0]))
 g.deck.selection_rows();g.deck.production=g.units.values();g.mouse=Vector2(-1,-1);g.sent.clear();forced_tip=[]
func click(b):
 var e=InputEventMouseButton.new();e.pressed=true;e.button_index=MOUSE_BUTTON_LEFT;e.position=b[0].get_center();g.deck.press(e)
func hover(b):
 g.mouse=b[0].get_center();await draw_()
 check(not g.deck.panels.is_empty(),"Actual tooltip missing")
 if not g.deck.panels.is_empty():
  var panel=g.deck.panels.back();check(Rect2(Vector2.ZERO,g.size).encloses(panel),"Tooltip outside viewport")
  for line in g.deck.lines:
   if line.x<panel.position.x+15. or line.x>panel.end.x or line.y<panel.position.y or line.y>panel.end.y:continue
   check(line.width<=0 or line.font.get_string_size(line.text,HORIZONTAL_ALIGNMENT_LEFT,-1,line.size).x<=line.width+.1,"Clipped tooltip: "+line.text)
func dimmed():
 return g.deck.icons.any(func(a):return a[0]=="roadFreight" and a[2])
func _init():run.call_deferred()
func run():
 node=OS.get_environment("AON_QA_NODE");if node.is_empty():node="node"
 folder=ProjectSettings.globalize_path("user://mixed_research_queue_qa_%d"%OS.get_process_id());DirAccess.make_dir_recursive_absolute(folder)
 if not node_run("prepare"):finish();return
 fixtures=JSON.parse_string(FileAccess.get_file_as_string(folder+"/rows.json"))
 g=Fixture.Game.new();for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g);if is_instance_valid(g.civ_files):g.civ_files.free()
 g.page="game";g.sound=false;g.panel_y=174;g.vis=Civic.Art.new()
 for name in ["town","people","armor","planes","tanks","defense","warships","fighters","ships","fleet","poses-layers","poses-aviation","flags"]:g.vis.textures[name]=g.vis.textures.shared
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"));g.deck=Fixture.MeasureDeck.new(g)
 g.session={"seat":0,"online":false,"watch":false,"players":[{"name":"Own","civ":3},{"name":"Other","civ":3}],"stress":false,"popLimit":500,"freightResearch":true,"municipalWorks":true}
 g.key_bindings=Keys.defaults();root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var draw=func():
  if forced_tip:g.deck.tooltip(forced_tip);return
  g.deck.buttons.clear();g.deck.shortcuts.clear();g.deck.hover=[];g.deck.layout();g.deck.selection_rows();g.deck.production=g.units.values();g.deck.actions()
  if g.deck.hover:g.deck.tooltip(g.deck.hover[2])
 g.hud.draw.connect(draw)
 for viewport in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  root.size=Vector2i(viewport);g.size=viewport
  setup("full",false);await draw_();var b=action("roadFreight")
  check(not b.is_empty() and "Queue full" in str(b[2][1]) and dimmed(),"Market-only full research card not blocked")
  setup("full");await draw_();b=action("roadFreight")
  check(not b.is_empty() and "Queue full" in str(b[2][1]) and dimmed(),"Unrelated empty HQ still falsely enables full research card")
  await hover(b);var text=text_()
  check("Selected eligible queues: 25 / 25 slots used (1 facility)" in text and "Queue full" in text,"Actual full eligible research tooltip mismatch not reproduced")
  print("Actual native ",viewport," selected Market25 + HQ0; card blocker '",b[2][1],"' dimmed ",dimmed(),"; actual hover '",text,"'")
  click(b);check(g.sent.is_empty() and "Queue full" in g.deck.local_notice,"Full actual paid research emitted a command or no reason")
  # Authoritative canceled truck receipt opened one slot; unchanged mixed
  # selection now correctly offers the paid study.
  setup("canceled");await draw_();b=action("roadFreight")
  check(not b.is_empty() and str(b[2][1]).is_empty() and not dimmed(),"Actual one open eligible slot not available")
  await hover(b)
  check("Selected eligible queues: 24 / 25 slots used (1 facility)" in text_() and "Ready to request queue order" in text_(),"Open research tooltip missing availability")
  click(b);var id=int(fixtures.canceled.market[0])
  check(g.sent.size()==1 and g.sent[0].data.ids==[id] and g.sent[0].data.what=="roadFreight" and g.sent[0].data.kind=="train","Actual reopened slot sent wrong research")
  packets.append({"snapshot":"canceled","id":id,"packets":g.sent.duplicate(true)})
  print("Actual native ",viewport," actual cancellation opened one Market slot; selected HQ unchanged; paid research packet ",g.sent)
  # Only another completed selected facility offering this same study opens
  # the mixed group. Its paid research stays out of the unrelated HQ.
  setup("full");g.selected.insert(1,int(fixtures.full.other[0]));await draw_();b=action("roadFreight")
  check(not b.is_empty() and str(b[2][1]).is_empty() and not dimmed(),"Actual another eligible open facility incorrectly blocked")
  await hover(b)
  check("Selected eligible queues: 25 / 50 slots used (2 facilities)" in text_() and "Ready to request queue order" in text_(),"Actual partial mixed eligible queue count misleading")
  click(b);var other=int(fixtures.full.other[0])
  check(g.sent.size()==1 and g.sent[0].data.ids==[other] and g.sent[0].data.what=="roadFreight","Partial eligibility sent wrong paid order")
  packets.append({"snapshot":"full","id":other,"packets":g.sent.duplicate(true)})
  setup("canceled");await draw_();b=action("roadFreight")
  g.selected=[int(fixtures.canceled.hq[0])]
  forced_tip=b[2];await draw_()
  check("Select a completed own producer that offers this order." in text_() and "Ready to request queue order" not in text_(),"Stale no-eligible research tooltip incorrectly ready")
  forced_tip=[];click(b)
  check(g.sent.is_empty() and "Select a completed own producer that offers this order." in g.deck.local_notice,"Stale no-eligible research card sent invalid order")
 g.hud.draw.disconnect(draw)
 FileAccess.open(folder+"/packets.json",FileAccess.WRITE).store_string(JSON.stringify(packets));node_run("verify")
 if not failures:print("Pass: actual full mixed-selection civilian research card disabled by own eligible queue, exact paid slot/refund at three sizes")
 finish()
func finish():
 if is_instance_valid(g):g.queue_free()
 for name in ["full.bin","canceled.bin","rows.json","packets.json"]:DirAccess.remove_absolute(folder+"/"+name)
 DirAccess.remove_absolute(folder);quit(int(failures>0))
