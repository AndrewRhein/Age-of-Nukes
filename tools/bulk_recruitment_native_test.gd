extends SceneTree
const Fixture=preload("res://tools/command_card_test.gd")
const Civic=preload("res://tools/initiatives_panel_test.gd")
const Keys=preload("res://hotkeys.gd")
var g
var failures=0
var fixtures={}
var records=[]
var folder=""
var node=""
func check(ok,why):
 if not ok:failures+=1;printerr("Bulk recruitment QA: "+why)
func node_run(phase):
 var output=[]
 var status=OS.execute(node,[ProjectSettings.globalize_path("res://tools/bulk_recruitment_bridge_test.mjs"),phase,folder],output,true)
 for line in output:print(str(line).strip_edges())
 check(status==0,"Actual desktop TCP "+phase)
 return status==0
func action(k):
 for b in g.deck.buttons:
  if b[1]==["do",k]:return b
 return []
func draw_():
 g.deck.lines.clear();g.deck.panels.clear();g.hud.queue_redraw()
 await process_frame;await process_frame
func click(b,shift=false,ctrl=false,button=MOUSE_BUTTON_LEFT):
 if b.is_empty():check(false,"Missing native action");return
 var e=InputEventMouseButton.new()
 e.pressed=true;e.button_index=button;e.position=b[0].get_center();e.shift_pressed=shift;e.ctrl_pressed=ctrl
 g.deck.press(e)
func setup(which,k):
 var f=fixtures[which].duplicate(true)
 g.state=f.state;g.session.popLimit=f.popLimit;g.session.players=f.players;g.session.watch=false
 g.units={}
 for u in f.rows:g.units[int(u[0])]=u
 g.selected=f.rows.filter(func(u):return u[1]==("hq" if k=="worker" else "camp")).map(func(u):return int(u[0]))
 g.deck.selection_rows();g.deck.production=g.units.values()
 g.mouse=Vector2(-1,-1);g.sent.clear()
func packets(k,n):
 check(g.sent.size()==n,"Expected %d %s packets, got %d"%[n,k,g.sent.size()])
 for p in g.sent:
  check(p.op=="command" and p.data.kind=="train" and p.data.what==k and p.data.ids.size()==1 and p.data.ids[0] in g.selected,"Wrong live recipient or packet")
func record(which,k,n):
 packets(k,n)
 records.append({"which":which,"k":k,"packets":g.sent.duplicate(true)})
func hover(b):
 if b.is_empty():return
 g.mouse=b[0].get_center();await draw_()
 check(not g.deck.panels.is_empty(),"No actual bulk hover card")
 if not g.deck.panels.is_empty():
  var panel=g.deck.panels.back()
  check(Rect2(Vector2.ZERO,g.size).encloses(panel),"Bulk tooltip outside viewport")
  for line in g.deck.lines:
   if line.x<panel.position.x+15. or line.x>panel.end.x or line.y<panel.position.y or line.y>panel.end.y:continue
   check(line.width<=0 or line.font.get_string_size(line.text,HORIZONTAL_ALIGNMENT_LEFT,-1,line.size).x<=line.width+.1,"Clipped tooltip: "+line.text)
 var text=" ".join(g.deck.lines.map(func(r):return r.text))
 check("Shift-click" in text and "Ctrl+Shift-click:" in text and "25 orders total" in text,"Bulk gesture missing or ambiguous")
func stale(b,label):
 g.sent.clear();click(b,true,true)
 check(g.sent.is_empty(),"Stale "+label+" emitted recruitment packet")
 check(not g.deck.local_notice.is_empty(),"Stale "+label+" missing explanation")
func _init():run.call_deferred()
func run():
 node=OS.get_environment("AON_QA_NODE");if node.is_empty():node="node"
 folder=ProjectSettings.globalize_path("user://bulk_recruitment_qa_%d"%OS.get_process_id())
 DirAccess.make_dir_recursive_absolute(folder)
 if not node_run("prepare"):finish();return
 fixtures=JSON.parse_string(FileAccess.get_file_as_string(folder+"/rows.json"))
 g=Fixture.Game.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.page="game";g.sound=false;g.panel_y=174;g.vis=Civic.Art.new()
 for name in ["town","people","armor","planes","tanks","defense","warships","fighters","ships","fleet","poses-layers","poses-aviation","flags"]:g.vis.textures[name]=g.vis.textures.shared
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.session={"seat":0,"online":false,"watch":false,"players":fixtures.high.players,"stress":false,"popLimit":500}
 g.key_bindings=Keys.defaults();g.deck=Fixture.MeasureDeck.new(g)
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var draw=func():
  g.deck.buttons.clear();g.deck.shortcuts.clear();g.deck.hover=[];g.deck.layout();g.deck.actions()
  if g.deck.hover:g.deck.tooltip(g.deck.hover[2])
 g.hud.draw.connect(draw)
 for viewport in [Vector2(1024,600),Vector2(1366,768),Vector2(1920,1080)]:
  root.size=Vector2i(viewport);g.size=viewport
  setup("high","rifle");await draw_();var b=action("rifle");await hover(b)
  click(b);packets("rifle",1)
  g.sent.clear();click(b,true);packets("rifle",5)
  g.sent.clear();click(b,true,true,MOUSE_BUTTON_RIGHT);packets("rifle",0)
  # High city actual housing cap limits the batch; the two selected
  # equal-duration facilities share all paid orders.
  g.sent.clear();click(b,true,true)
  var capacity=min(25,int((g.state.cap-g.state.used-g.state.pending)/10))
  record("high","rifle",capacity)
  var first=g.selected[0];var count=0
  for p in g.sent:
   if p.data.ids==[first]:count+=1
  check(abs(count-(g.sent.size()-count))<=1,"Unbalanced eligible producers")
  # The actual low-supply start is tighter than housing.
  setup("low","rifle");await draw_();b=action("rifle")
  click(b,true,true);var quote=g.deck.prices(g.db.types.rifle)
  record("low","rifle",min(25,int(g.state.stock[0]/quote[0]),int((g.state.cap-g.state.used-g.state.pending)/10)))
  # A single ordinary worker queue accepts all 25, not one per selected site.
  setup("high","worker");await draw_();b=action("worker");await hover(b)
  click(b,true,true);record("high","worker",25)
  # Real old full queue row paint must use current live queue on click.
  setup("high","rifle");g.state.cap=500;g.state.stock=[50000,50000,50000,50000,50000]
  for id in g.selected:
   for j in 25:g.units[id][18].append(["rifle",180,j+1])
  g.deck.selection_rows();await draw_();b=action("rifle");stale(b,"full")
  var id=g.selected[0];var live=g.units[id].duplicate(true);live[18].pop_back();g.units[id]=live
  g.sent.clear();click(b,true,true);packets("rifle",1)
  check(g.sent.is_empty() or g.sent[0].data.ids==[id],"Canceled slot not allocated to live facility")
  # All eligibility guards evaluated at click time, not old rendered row.
  for edge in ["selection","owner","dead","unfinished","missing","unoffered","watch","defeated","finished","cap","stock"]:
   setup("high","rifle");await draw_();b=action("rifle")
   match edge:
    "selection":g.selected=[]
    "watch":g.session.watch=true
    "defeated":g.state.dead=true
    "finished":g.state.win=0
    "cap":g.state.cap=g.state.used+g.state.pending
    "stock":g.state.stock.fill(0)
    _:
     for selected_id in g.selected:
      var u=g.units[selected_id].duplicate(true)
      match edge:
       "owner":u[2]=1
       "dead":u[7]=0
       "unfinished":u[9]=1
       "unoffered":u[17]=[]
       "missing":g.units.erase(selected_id);continue
      g.units[selected_id]=u
   stale(b,edge)
  setup("high","rifle");g.state.cap=500;g.state.stock=[50000,50000,50000,50000,50000]
  await draw_();b=action("rifle");var removed=g.selected.pop_back()
  click(b,true,true);packets("rifle",25)
  check(g.sent.all(func(p):return p.data.ids[0]!=removed),"Changed selection received a stale packet")
  for k in ["president","prophet","invoker"]:
   check(not g.deck.bulk_recruitment(k) and not "Ctrl+Shift-click" in g.deck.card_gesture(k,""),"One-off has bulk gesture")
  var research=""
  for k in g.db.types:
   if g.db.types[k].get("tech",false):research=k;break
  check(not research.is_empty() and not g.deck.bulk_recruitment(research) and not "Ctrl+Shift-click" in g.deck.card_gesture(research,""),"Research has bulk gesture")
  check(not g.deck.bulk_recruitment("home") and not g.deck.bulk_recruitment("repeatWorkers"),"Nonrecruitment bulk option")
  print("Pass: native ordinary/Shift/bulk, live selection and affordability/cap/full/canceled-slot guards at %s"%viewport)
 g.hud.draw.disconnect(draw)
 # Real native setup option (asset-independent fixture) clarifies per-player
 # reservation without changing the twelve existing cap values/default.
 g.page="setup";g.profile=g.DEFAULTS.duplicate(true);g.settings_panel()
 var options=g.ui.get_children().filter(func(n):return n is OptionButton and "Maximum reserved population" in n.tooltip_text)
 check(options.size()==1,"Population setup tooltip missing")
 if options.size()==1:
  var opt=options[0]
  check(opt.item_count==12 and opt.selected==11 and opt.get_item_text(0)=="75" and opt.get_item_text(11)=="2000","Existing population cap options or default changed")
  check("each player" in opt.tooltip_text and "not the map total" in opt.tooltip_text and "more members" in opt.tooltip_text,"Population wording confusing")
 print("Pass: actual native lobby population option and per-player reservation wording")
 FileAccess.open(folder+"/packets.json",FileAccess.WRITE).store_string(JSON.stringify(records))
 node_run("verify");finish()
func finish():
 if is_instance_valid(g):g.queue_free()
 for name in ["rows.json","packets.json"]:DirAccess.remove_absolute(folder+"/"+name)
 DirAccess.remove_absolute(folder)
 quit(int(failures>0))
