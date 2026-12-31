extends SceneTree
const Fixture=preload("res://tools/command_card_test.gd")
const Civic=preload("res://tools/initiatives_panel_test.gd")
class Art extends Civic.Art:
 var palette=[Color.RED,Color.BLUE]
var g
var fixtures={}
var failures=0
func check(ok,why):
 if not ok:failures+=1;printerr("Market sale QA: "+why)
func find(kind,res=-1):
 for b in g.deck.buttons:
  if b[1][0]==kind and (res==-1 or b[1].size()>2 and int(b[1][2])==res):return b
 return []
func draw_():g.deck.lines.clear();g.deck.panels.clear();g.hud.queue_redraw();await process_frame;await process_frame
func setup(name):
 var f=fixtures[name].duplicate(true);g.deck.reset();g.sent.clear();g.state=f;g.session=fixtures.init.duplicate(true)
 g.units={};var rows=f.units.duplicate(true)
 if f.has("unitWidth"):check(g.expand_units(rows,int(f.unitWidth)),"Actual bridge reconstruction")
 for u in rows:g.units[int(u[0])]=u
 g.selected=[int(fixtures.id)];g.mouse=Vector2(-1,-1)
func hover(kind,res=-1):
 g.mouse=Vector2(-1,-1);await draw_()
 var b=find(kind,res);check(not b.is_empty(),"Missing actual "+kind)
 if b.is_empty():return []
 g.mouse=b[0].get_center();await draw_()
 check(g.deck.hover and g.deck.hover[1]==b[1],"Actual hover missed "+kind)
 check(not g.deck.panels.is_empty(),"No actual tooltip")
 if g.deck.panels:
  var panel=g.deck.panels.back();check(Rect2(Vector2.ZERO,g.size).encloses(panel),"Tooltip off-screen")
  for l in g.deck.lines:
   if l.x<panel.position.x+15. or l.y<panel.position.y or l.y>panel.end.y or l.x>panel.end.x:continue
   check(l.width<=0 or l.font.get_string_size(l.text,HORIZONTAL_ALIGNMENT_LEFT,-1,l.size).x<=l.width+.1,"Clipped tooltip "+l.text)
 return g.deck.hover[2]
func _init():run.call_deferred()
func run():
 fixtures=JSON.parse_string(FileAccess.get_file_as_string(OS.get_environment("AON_MARKET_SELL_FIXTURE")))
 if not fixtures is Dictionary:quit(1);return
 g=Fixture.Game.new();for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g);if is_instance_valid(g.civ_files):g.civ_files.free()
 g.page="game";g.sound=false;g.panel_y=174;g.vis=Art.new()
 for name in ["town","people","armor","planes","tanks","defense","warships","fighters","ships","fleet","poses-layers","poses-aviation","flags"]:g.vis.textures[name]=g.vis.textures.shared
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"));g.deck=Fixture.MeasureDeck.new(g)
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var draw=func():
  g.deck.buttons.clear();g.deck.shortcuts.clear();g.deck.hover=[];g.deck.layout();g.deck.selection_rows()
  if g.one():g.deck.single(g.one())
  if g.deck.hover:g.deck.tooltip(g.deck.hover[2])
 g.hud.draw.connect(draw)
 for viewport in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  root.size=Vector2i(viewport);g.size=viewport
  for name in ["waiting","noSale","ready","sold"]:
   setup(name)
   var tip=await hover("reserve",0)
   if tip.is_empty():continue
   var expected="Full lot available" if name=="ready" else "Waiting for full lot"
   check(tip[1]=="Automatic surplus sale · "+expected and "Sell one full 100-unit lot every 5s, only if the reserve remains intact" in tip[2],"Accurate full-lot status or explanation absent")
   check("20k" in tip[2] and "Replaces auto buy" in tip[2],"Current threshold/switch description absent")
   print("Actual native ",viewport," ",name," stock ",g.state.stock[0]," reserve ",g.state.market.reserve[0]," sell price ",g.state.market.sell[0]," tooltip ",tip[1]," / ",tip[2])
   check(g.sent.is_empty(),"Hover sent action")
  setup("god")
  var tip=await hover("reserve",0)
  check(tip[1]=="Automatic surplus sale · Paused in God mode","God-mode sale caption does not explain pause")
  var buy=await hover("restock",0)
  check("20k" in buy[2] and "Replaces auto sell" in buy[2],"Existing buy control changed")
  var floor=await hover("marketFloor")
  check("20k" in floor[2] and "Manual trades" in floor[2],"Existing Money floor changed")
  print("Actual native ",viewport," God sale title ",tip[1]," / ",tip[2])
  check(g.sent.is_empty(),"God-mode hover sent action")
  setup("before")
  tip=await hover("reserve",0)
  check(tip[1]=="Automatic surplus sale","Disabled rule implies active status")
  setup("ready");g.state.stock[0]=600
  tip=await hover("reserve",0)
  check("Full lot available" in tip[1],"Exact full lot boundary excluded")
  g.state.stock[0]=599
  tip=await hover("reserve",0)
  check("Waiting for full lot" in tip[1],"Fractional surplus incorrectly ready")
  g.state.market.reserve[0]=20000;g.state.stock[0]=20099
  tip=await hover("reserve",0)
  check("Waiting for full lot" in tip[1] and "20k" in tip[2],"Maximum reserve wait misreported")
  g.state.stock[0]=20100
  tip=await hover("reserve",0)
  check("Full lot available" in tip[1],"Maximum reserve full lot misreported")
  g.state.market.erase("restock");g.state.market.erase("cashFloor")
  tip=await hover("reserve",0)
  check(tip[1]=="Automatic surplus sale" and "Sell one lot every five seconds above this reserve" in tip[2],"Legacy tooltip or controls changed")
  check(find("restock",0).is_empty() and find("marketFloor").is_empty(),"Legacy buy controls exposed")
  check(g.sent.is_empty(),"Status-only hover sent action")
 g.hud.draw.disconnect(draw);g.queue_free();await process_frame
 if not failures:print("Pass: actual native auto-sell full-lot/God wait status at three sizes; existing threshold and buy controls, no actions")
 quit(int(failures>0))
