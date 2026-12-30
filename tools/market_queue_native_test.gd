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
 if not ok:failures+=1;printerr("Market queue QA: "+why)
func buttons(kind):return g.deck.buttons.filter(func(b):return b[1][0]==kind)
func find(kind,serial=-1):
 for b in buttons(kind):
  if serial==-1 or b[1].size()>2 and int(b[1][2])==serial:return b
 return []
func text_():return " ".join(g.deck.lines.map(func(r):return r.text))
func draw_():
 g.deck.lines.clear();g.deck.panels.clear();g.hud.queue_redraw();await process_frame;await process_frame
func click(b,right=false):
 if b.is_empty():check(false,"Missing native control");return
 var e=InputEventMouseButton.new();e.pressed=true;e.button_index=MOUSE_BUTTON_RIGHT if right else MOUSE_BUTTON_LEFT;e.position=b[0].get_center();g.deck.press(e)
func node_run(phase):
 var output=[];var code=OS.execute(node,[ProjectSettings.globalize_path("res://tools/market_queue_world_fixture.mjs"),phase,folder],output,true)
 if code!=0:check(false,"Actual World fixture subprocess: "+"\n".join(output))
 else:for line in output:print(str(line).strip_edges())
 return code==0
func snapshot(name,select_market=true,reset=false):
 var f=fixtures[name].duplicate(true)
 if reset:g.deck.reset();g.sent.clear()
 g.state=f.state;g.session.watch=false;g.session.popLimit=f.popLimit
 g.units={int(f.market[0]):f.market,int(f.hq[0]):f.hq};g.selected=[int(f.market[0] if select_market else f.hq[0])]
 g.mouse=Vector2(-1,-1)
func current_market():return g.units.get(int(fixtures.two.market[0]))
func policies():return g.deck.buttons.filter(func(b):return b[1][0] in ["reserve","restock","marketFloor"])
func bounds(controls,label):
 var panel=Rect2(g.deck.x0,g.deck.top,g.deck.x1-g.deck.x0,g.panel_y)
 for i in controls.size():
  check(panel.encloses(controls[i][0]),label+" control outside panel: "+str(controls[i][1]))
  for j in range(i+1,controls.size()):check(not controls[i][0].intersects(controls[j][0]),label+" controls overlap")
 for line in g.deck.lines:
  if str(line.text).begins_with("Queue ") or line.text=="Market prices" or "queued" in line.text and "Trade" in line.text:
   check(line.width>0 and line.font.get_string_size(line.text,HORIZONTAL_ALIGNMENT_LEFT,-1,line.size).x<=line.width+.1,label+" clipped actual font: "+line.text)
func record(name,id,serials):
 check(g.sent.size()==serials.size(),"Unexpected cancellation packet count")
 if g.sent.size()!=serials.size():return
 for j in serials.size():check(g.sent[j].data.ids==[id] and g.sent[j].data.kind=="cancel" and int(g.sent[j].data.target)==serials[j],"Wrong exact paid serial or producer")
 packets.append({"snapshot":name,"id":id,"serials":serials,"packets":g.sent.duplicate(true)})
func open_queue(name):
 snapshot(name,true,true);await draw_()
 check(policies().size()==9,"Default nine policy controls changed")
 check(buttons("marketQueue").size()==1 and buttons("marketCancel").is_empty(),"Market queue entry missing in default prices")
 bounds(policies()+buttons("marketQueue"),"Default Market")
 click(find("marketQueue"));check(g.sent.is_empty(),"Opening Market queue emitted a packet")
 await draw_()
 check(buttons("marketCancel").size()==fixtures[name].market[18].size() and buttons("marketQueue").size()==1 and policies().is_empty(),"Exact paid queue or explicit return missing")
 bounds(buttons("marketCancel")+buttons("marketQueue"),"Market queue")
func _init():run.call_deferred()
func run():
 node=OS.get_environment("AON_QA_NODE");if node.is_empty():node="node"
 folder=ProjectSettings.globalize_path("user://market_queue_qa_%d"%OS.get_process_id());DirAccess.make_dir_recursive_absolute(folder)
 if not node_run("prepare"):finish();return
 fixtures=JSON.parse_string(FileAccess.get_file_as_string(folder+"/rows.json"))
 g=Fixture.Game.new();for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g);if is_instance_valid(g.civ_files):g.civ_files.free()
 g.page="game";g.sound=false;g.panel_y=174;g.vis=Art.new()
 for name in ["town","people","armor","planes","tanks","defense","warships","fighters","ships","fleet","poses-layers","poses-aviation","flags"]:g.vis.textures[name]=g.vis.textures.shared
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.session={"seat":0,"online":false,"watch":false,"players":[{"name":"Own","civ":3},{"name":"Other","civ":3}],"stress":false,"popLimit":500}
 g.deck=Fixture.MeasureDeck.new(g);root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var draw=func():
  g.deck.buttons.clear();g.deck.shortcuts.clear();g.deck.hover=[];g.deck.layout();g.deck.selection_rows()
  if g.one():g.deck.single(g.one())
  if g.deck.hover:g.deck.tooltip(g.deck.hover[2])
 g.hud.draw.connect(draw)
 for viewport in [Vector2(1024,600),Vector2(1366,768),Vector2(1920,1080)]:
  root.size=Vector2i(viewport);g.size=viewport
  for name in ["two","full"]:
   await open_queue(name)
   click(find("marketQueue"));check(g.sent.is_empty(),"Returning to prices emitted a packet");await draw_()
   check(policies().size()==9 and buttons("marketCancel").is_empty(),"Prices/policies did not return")
   click(find("marketQueue"));await draw_();check(g.sent.is_empty(),"Reopening emitted a packet")
   var market_id=int(fixtures[name].market[0]);var first=int(fixtures[name].market[18][0][2]);var second=int(fixtures[name].market[18][1][2]);var b=find("marketCancel",second)
   g.mouse=b[0].get_center();await draw_();check("refund its paid cost" in b[2][2],"Cancellation exact refund explanation missing")
   click(b,true);check(g.sent.size()==1,"Right-click second paid serial failed")
   click(b);check(g.sent.size()==1,"Duplicate before snapshot sent again")
   snapshot(name+"_second");click(b);check(g.sent.size()==1,"Stale removed serial sent again")
   await draw_();check(buttons("marketCancel").size()==fixtures[name].market[18].size()-1,"New live queue not reflected")
   click(find("marketCancel",first));record(name,market_id,[second,first])
   var sent_count=g.sent.size();snapshot(name+"_both");await draw_()
   if name=="two":check(g.deck.market_queue_site==0 and policies().size()==9 and buttons("marketQueue").is_empty(),"Empty queue did not restore prices")
   else:click(find("marketQueue"));await draw_();check(policies().size()==9,"Return with remaining paid queue failed")
   check(g.sent.size()==sent_count,"View change sent an order")
  # A separate native stale button must never cancel a real paid receipt.
  for edge in ["selection","multi","owner","dead","unfinished","missing","watch","defeated","finished","removed","ambiguous","closed"]:
   await open_queue("two");var id=int(fixtures.two.market[0]);var serial=int(fixtures.two.market[18][1][2]);var cancel=find("marketCancel",serial);var u=current_market().duplicate(true)
   match edge:
    "selection":g.selected=[int(fixtures.two.hq[0])]
    "multi":g.selected.append(int(fixtures.two.hq[0]))
    "owner":u[2]=1;g.units[id]=u
    "dead":u[7]=0;g.units[id]=u
    "unfinished":u[9]=1;g.units[id]=u
    "missing":g.units.erase(id)
    "watch":g.session.watch=true
    "defeated":g.state.dead=true
    "finished":g.state.win=0
    "removed":u[18].pop_back();g.units[id]=u
    "ambiguous":u[18][0][2]=serial;g.units[id]=u
    "closed":click(find("marketQueue"))
   click(cancel);check(g.sent.is_empty(),"Stale/invalid "+edge+" canceled a paid order")
  await open_queue("two");var id=int(fixtures.two.market[0]);var u=current_market().duplicate(true)
  u[18][0][2]=0;u[18][1][2]=0;g.units[id]=u;await draw_()
  check(buttons("marketCancel").is_empty(),"Ambiguous zero receipt shown as cancelable")
  g.deck.market_cancel_order(id,0);check(g.sent.is_empty(),"Zero receipt invoked last-slot fallback")
  # The ordinary non-Market producer still uses its existing exact cancel.
  snapshot("two",false,true);await draw_();var hq_id=int(fixtures.two.hq[0]);var serial=int(fixtures.two.hq[18][1][2]);var old=find("cancel",serial)
  check(not old.is_empty(),"Other producer ordinary cancel route changed");click(old);record("two",hq_id,[serial])
  print("Pass: actual native Market paid two/25 queue, exact serial cancellation and existing price/other producer paths at %s"%viewport)
 g.hud.draw.disconnect(draw)
 FileAccess.open(folder+"/packets.json",FileAccess.WRITE).store_string(JSON.stringify(packets));node_run("verify");finish()
func finish():
 if is_instance_valid(g):g.queue_free()
 for name in ["two.bin","full.bin","rows.json","packets.json"]:DirAccess.remove_absolute(folder+"/"+name)
 DirAccess.remove_absolute(folder)
 quit(int(failures>0))
