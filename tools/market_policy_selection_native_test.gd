extends SceneTree
const Fixture=preload("res://tools/command_card_test.gd")
const Civic=preload("res://tools/initiatives_panel_test.gd")
class Art extends Civic.Art:
 var palette=[Color.RED,Color.BLUE]
var g
var fixtures={}
var packets=[]
var failures=0
var folder=""
var node=""
func check(ok,why):
 if not ok:failures+=1;printerr("Market policy QA: "+why)
func policies():return g.deck.buttons.filter(func(b):return b[1][0] in ["reserve","restock","marketFloor"])
func find(kind,resource=-1):
 for b in g.deck.buttons:
  if b[1][0]==kind and (resource==-1 or b[1].size()>2 and int(b[1][2])==resource):return b
 return []
func click(b):
 if b.is_empty():check(false,"Missing actual native control");return
 var e=InputEventMouseButton.new();e.pressed=true;e.button_index=MOUSE_BUTTON_LEFT;e.position=b[0].get_center();g.deck.press(e)
func draw_():g.deck.lines.clear();g.deck.panels.clear();g.hud.queue_redraw();await process_frame;await process_frame
func node_run(phase):
 var output=[];var code=OS.execute(node,[ProjectSettings.globalize_path("res://tools/market_policy_selection_world_fixture.mjs"),phase,folder],output,true)
 if code!=0:check(false,"Actual World fixture subprocess: "+"\n".join(output))
 else:for line in output:print(str(line).strip_edges())
 return code==0
func setup(name="base",selected="market"):
 var f=fixtures[name].duplicate(true);g.deck.reset();g.sent.clear();g.state=f.state;g.session.watch=false;g.session.popLimit=f.popLimit
 g.units={};for key in ["market","other","worker","hq"]:g.units[int(f[key][0])]=f[key]
 g.selected=[int(f[selected][0])];g.mouse=Vector2(-1,-1)
func record(kind,snapshot,id,keys):
 check(g.sent.size()==keys.size(),"Wrong actual native standing policy packet count "+kind)
 if g.sent.size()!=keys.size():return
 for j in keys.size():check(g.sent[j].data.ids==[id] and g.sent[j].data.kind=="up" and g.sent[j].data.what==keys[j],"Wrong exact Market policy command")
 packets.append({"kind":kind,"snapshot":snapshot,"id":id,"keys":keys,"packets":g.sent.duplicate(true)})
func _init():run.call_deferred()
func run():
 node=OS.get_environment("AON_QA_NODE");if node.is_empty():node="node"
 folder=ProjectSettings.globalize_path("user://market_policy_selection_%d"%OS.get_process_id());DirAccess.make_dir_recursive_absolute(folder)
 if not node_run("prepare"):finish();return
 fixtures=JSON.parse_string(FileAccess.get_file_as_string(folder+"/rows.json"))
 g=Fixture.Game.new();for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g);if is_instance_valid(g.civ_files):g.civ_files.free()
 g.page="game";g.sound=false;g.panel_y=174;g.vis=Art.new()
 for name in ["town","people","armor","planes","tanks","defense","warships","fighters","ships","fleet","poses-layers","poses-aviation","flags"]:g.vis.textures[name]=g.vis.textures.shared
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"));g.session={"seat":0,"online":false,"watch":false,"players":[{"name":"Own","civ":3},{"name":"Other","civ":3}],"stress":false,"popLimit":500};g.deck=Fixture.MeasureDeck.new(g)
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var draw=func():
  g.deck.buttons.clear();g.deck.shortcuts.clear();g.deck.hover=[];g.deck.layout();g.deck.selection_rows()
  if g.one():g.deck.single(g.one())
  if g.deck.hover:g.deck.tooltip(g.deck.hover[2])
 g.hud.draw.connect(draw)
 var id=int(fixtures.base.market[0]);var other=int(fixtures.base.other[0]);var worker=int(fixtures.base.worker[0])
 for viewport in [Vector2(1024,600),Vector2(1366,768),Vector2(1920,1080)]:
  root.size=Vector2i(viewport);g.size=viewport
  setup();await draw_();check(policies().size()==9,"Nine current Market policy controls changed")
  click(find("restock",1));click(find("reserve",2));click(find("marketFloor"));record("valid","base",id,["restock1","reserve2","marketFloor"])
  setup();await draw_();var keys=[]
  for r in 4:
   click(find("reserve",r));keys.append("reserve"+str(r));click(find("restock",r));keys.append("restock"+str(r))
  click(find("marketFloor"));keys.append("marketFloor");record("all","base",id,keys)
  setup("base","other");await draw_();click(find("reserve",3));record("other","base",other,["reserve3"])
  # Keep the exact previously drawn hit regions. Changing current selection
  # or live snapshot before the next draw must not start automatic trades.
  for edge in ["worker","empty","multi","different","foreign","dead","unfinished","wrong-kind","missing","watch","defeat","finished"]:
   setup();await draw_();var old=policies().duplicate();var u=g.units[id].duplicate(true)
   match edge:
    "worker":g.selected=[worker]
    "empty":g.selected=[]
    "multi":g.selected=[id,other]
    "different":g.selected=[other]
    "foreign":u[2]=1;g.units[id]=u
    "dead":u[7]=0;g.units[id]=u
    "unfinished":u[9]=1;g.units[id]=u
    "wrong-kind":u[1]="hq";g.units[id]=u
    "missing":g.units.erase(id)
    "watch":g.session.watch=true
    "defeat":g.state.dead=true
    "finished":g.state.win=0
   for b in old:click(b)
   check(g.sent.is_empty(),"Stale "+edge+" policy unexpectedly sent automatic order")
   record("stale","base",id,[])
  # An explicitly opened paid queue also invalidates an old prices card.
  setup("queued");await draw_();var old=policies().duplicate();var entry=find("marketQueue")
  click(entry);check(g.sent.is_empty(),"Opening queue emitted an order")
  for b in old:click(b)
  check(g.sent.is_empty(),"Old prices policy acted after opening queue view");record("stale","queued",id,[])
  await draw_();check(policies().is_empty() and not find("marketCancel",int(fixtures.queued.market[18][0][2])).is_empty(),"Existing paid queue view changed")
  click(find("marketQueue"));await draw_();check(policies().size()==9 and g.sent.is_empty(),"Queue return changed policy controls or sent a packet")
  click(find("restock",1));record("return","queued",id,["restock1"])
  print("Pass: actual native standing Market policies, exact current selection, stale/no-paid-packet and queue-view guards at %s"%viewport)
 g.hud.draw.disconnect(draw);FileAccess.open(folder+"/packets.json",FileAccess.WRITE).store_string(JSON.stringify(packets));node_run("verify");finish()
func finish():
 if is_instance_valid(g):g.queue_free()
 for name in ["base.bin","queued.bin","rows.json","packets.json"]:DirAccess.remove_absolute(folder+"/"+name)
 DirAccess.remove_absolute(folder);quit(int(failures>0))
