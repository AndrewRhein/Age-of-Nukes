extends SceneTree
const Deck=preload("res://command.gd")
const CardFixture=preload("res://tools/command_card_test.gd")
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
 if not ok:failures+=1;printerr("Civilian production QA: "+why)
func action(k):
 for b in g.deck.buttons:
  if b[1]==["do",k]:return b
 return []
func text_():return " ".join(g.deck.lines.map(func(r):return r.text))
func draw_():
 g.deck.lines.clear();g.deck.panels.clear();g.hud.queue_redraw()
 await process_frame;await process_frame
func click(b,shift=false):
 if b.is_empty():check(false,"Missing actual native action");return
 var e=InputEventMouseButton.new();e.pressed=true;e.button_index=MOUSE_BUTTON_LEFT;e.position=b[0].get_center();e.shift_pressed=shift
 g.deck.press(e)
func select_fixture(which,names):
 var f=fixtures[which].duplicate(true)
 g.state=f.state;g.session.popLimit=f.popLimit;g.session.watch=false
 g.units={}
 for name in ["hq","town","market","port"]:g.units[int(f[name][0])]=f[name]
 g.selected=names.map(func(n):return int(f[n][0]))
 g.deck.selection_rows();g.deck.production=g.units.values();g.mouse=Vector2(-1,-1);g.sent.clear();forced_tip=[]
func node_run(phase):
 var output=[]
 var status=OS.execute(node,[ProjectSettings.globalize_path("res://tools/civilian_production_world_fixture.mjs"),phase,folder],output,true)
 if status!=0:check(false,"Actual World fixture subprocess: "+"\n".join(output))
 else:for line in output:print(str(line).strip_edges())
 return status==0
func record(which,k,ids):
 check(g.sent.size()==ids.size(),"Unexpected native packet count "+k)
 if g.sent.size()!=ids.size():return
 for j in ids.size():check(g.sent[j].data.ids==[ids[j]] and g.sent[j].data.what==k and g.sent[j].data.kind=="train","Unexpected native packet recipient/action")
 packets.append({"snapshot":which,"k":k,"ids":ids,"count":ids.size(),"packets":g.sent.duplicate(true)})
func stale_click(b,label):
 var before=g.sent.size();click(b);check(g.sent.size()==before,"Stale "+label+" emitted a paid packet")
 check(not g.deck.local_notice.is_empty(),"Stale "+label+" lacked an explanation")
func hover(b):
 if b.is_empty():return
 g.mouse=b[0].get_center();await draw_()
 check(not g.deck.panels.is_empty(),"Missing actual native tooltip")
 if not g.deck.panels.is_empty():check(Rect2(Vector2.ZERO,g.size).encloses(g.deck.panels.back()),"Tooltip outside current desktop viewport")
func _init():run.call_deferred()
func run():
 node=OS.get_environment("AON_QA_NODE");if node.is_empty():node="node"
 folder=ProjectSettings.globalize_path("user://civilian_production_qa_%d"%OS.get_process_id())
 DirAccess.make_dir_recursive_absolute(folder)
 if not node_run("prepare"):finish();return
 fixtures=JSON.parse_string(FileAccess.get_file_as_string(folder+"/rows.json"))
 g=CardFixture.Game.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.page="game";g.sound=false;g.panel_y=174;g.vis=Civic.Art.new()
 for name in ["town","people","armor","planes","tanks","defense","warships","fighters","ships","fleet","poses-layers","poses-aviation"]:g.vis.textures[name]=g.vis.textures.shared
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.session={"seat":0,"online":false,"watch":false,"players":[{"name":"Own","civ":3},{"name":"Other","civ":3}],"stress":false,"popLimit":500}
 g.key_bindings=Keys.defaults();g.deck=CardFixture.MeasureDeck.new(g)
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var draw=func():
  if forced_tip:g.deck.tooltip(forced_tip);return
  g.deck.buttons.clear();g.deck.shortcuts.clear();g.deck.hover=[];g.deck.layout();g.deck.actions()
  if g.deck.hover:g.deck.tooltip(g.deck.hover[2])
 g.hud.draw.connect(draw)
 for viewport in [Vector2(1024,600),Vector2(1366,768),Vector2(1920,1080)]:
  root.size=Vector2i(viewport);g.size=viewport
  select_fixture("full",["hq","market"]);await draw_();var full_card=action("worker")
  check(not full_card.is_empty() and "Queue full" in str(full_card[2][1]),"Unrelated empty Market falsely enables full HQ")
  await hover(full_card);check("Selected eligible queues: 25 / 25" in text_() and "Queue full" in text_(),"Full eligible queue tooltip misleading")
  stale_click(full_card,"full eligible queue")
  # Live paid cancellation is not blocked by a previously drawn full row.
  var id=int(fixtures.full.hq[0]);g.units[id]=fixtures.canceled.hq.duplicate(true);g.state=fixtures.canceled.state.duplicate(true)
  g.sent.clear();click(full_card);record("canceled","worker",[id])
  # All four normal civilian keys respect current live selection. Also
  # prove the actual valid action still routes to the real producer.
  for pair in [["worker","hq","market"],["trade","market","hq"],["cargo","port","market"],["fishing","port","hq"]]:
   var k=pair[0];var name=pair[1];select_fixture("base",[name]);await draw_();var b=action(k)
   check(not b.is_empty() and str(b[2][1]).is_empty(),"Valid civilian card absent/blocked "+k)
   await hover(b);check("Ready to request queue order" in text_() and "Selected eligible queues:" in text_(),"Valid civilian tooltip missing "+k)
   click(b);record("base",k,[int(fixtures.base[name][0])]);g.sent.clear()
   g.selected=[int(fixtures.base[pair[2]][0])]
   forced_tip=b[2];await draw_();check(Deck.CIVILIAN_PRODUCER_MISSING in text_(),"Stale civilian tooltip still claims ready "+k);forced_tip=[]
   stale_click(b,k+" selection changed");g.deck.train(k,1);check(g.sent.is_empty(),"Direct training bypassed live civilian guard "+k)
  # Current authoritative row changes after the card's original draw.
  for edge in ["owner","dead","incomplete","offer","missing","full","watch","defeat","finished","stock","cap"]:
   select_fixture("base",["hq"]);await draw_();var b=action("worker");var old_id=int(fixtures.base.hq[0]);var row=g.units[old_id].duplicate(true)
   match edge:
    "owner":row[2]=1;g.units[old_id]=row
    "dead":row[7]=0;g.units[old_id]=row
    "incomplete":row[9]=1;g.units[old_id]=row
    "offer":row[17]=[];g.units[old_id]=row
    "missing":g.units.erase(old_id)
    "full":g.units[old_id]=fixtures.full.hq.duplicate(true);g.state=fixtures.full.state.duplicate(true)
    "watch":g.session.watch=true
    "defeat":g.state.dead=true
    "finished":g.state.win=1
    "stock":g.state.stock[0]=0
    "cap":g.state.pending=g.state.cap-g.state.used
   stale_click(b,edge)
  # Existing multi-producer Shift behavior uses only eligible open queues.
  select_fixture("full",["hq","town","market"]);await draw_();var batch=action("worker")
  check(not batch.is_empty() and str(batch[2][1]).is_empty(),"Eligible open Town Center incorrectly blocked")
  click(batch,true);var town_id=int(fixtures.full.town[0]);record("full","worker",[town_id,town_id,town_id,town_id,town_id])
  print("Pass: actual native civilian buttons, tooltip, stale/no-paid-packet guards, canceled slot, four valid actions and existing multi-producer Shift at %s"%viewport)
 g.hud.draw.disconnect(draw)
 FileAccess.open(folder+"/packets.json",FileAccess.WRITE).store_string(JSON.stringify(packets))
 node_run("verify")
 finish()
func finish():
 if is_instance_valid(g):g.queue_free()
 for name in ["base.bin","full.bin","canceled.bin","rows.json","packets.json"]:DirAccess.remove_absolute(folder+"/"+name)
 DirAccess.remove_absolute(folder)
 if failures:quit(1)
 else:quit(0)
