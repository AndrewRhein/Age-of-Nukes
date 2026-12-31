extends SceneTree
const Fixture=preload("res://tools/command_card_test.gd")
class Art:
 var textures={}
 var mapn=448
 var palette=[Color.RED,Color.BLUE]
 var meshes=[BoxMesh.new(),BoxMesh.new()]
 var db={"types":{},"catalog":{"worker":{"frames":[[[0,0.,0.,0.],[1,0.,.8,0.]]]},"farm":{"studyMesh":1}}}
 func _init():
  for k in ["armor","defense","fighters","flags","fleet","icons","people","planes","poses-aviation","poses-layers","ships","tanks","town","warships"]:
   textures[k]=load("res://art/"+k+".webp")
 func native_model(k,_civ):return db.catalog.get(k)
 func model_for(k,civ,_seat=-1):return native_model(k,civ)
 func armor(_seat,_model):return null

var failures=0
var g
var fixtures={}
func check(ok,why):
 if not ok:failures+=1;printerr(why)
func settle():await process_frame;await process_frame;await process_frame
func setup(name):
 g.session=(fixtures.fastInit if name=="fast" else fixtures.init).duplicate(true)
 g.state=fixtures[name].duplicate(true);g.units={};g.selected=[];g.mouse=Vector2(-1,-1);g.sent.clear()
 var rows=g.state.units.duplicate(true)
 if g.state.has("unitWidth"):check(g.expand_units(rows,int(g.state.unitWidth)),"Actual bridge row reconstruction")
 for u in rows:g.units[int(u[0])]=u
func draw_():
 g.deck.lines.clear();g.deck.panels.clear();g.hud.queue_redraw();await settle()
func key(code):
 var e=InputEventKey.new();e.keycode=code;e.pressed=true;g._unhandled_input(e)
func hover_resource(r):
 g.mouse=Vector2(-1,-1);await draw_()
 var b=g.deck.buttons.filter(func(b):return b[1]==["resource",r])
 check(b.size()==1,"Missing actual native resource control")
 if b.size()!=1:return ""
 g.mouse=b[0][0].get_center();await draw_()
 check(g.deck.hover and g.deck.hover[1]==["resource",r],"Actual resource hover missed")
 check(g.deck.lines.any(func(l):return l.text=="Click to select crew     ·     Shift-click to find blockages"),"Existing crew selection/blockage help changed")
 var lines=g.deck.lines.filter(func(l):return "current labor" in l.text)
 check(lines.size()==1,"Current labor tooltip line absent")
 if lines.is_empty():return ""
 var line=lines[0]
 check(line.font.get_string_size(line.text,HORIZONTAL_ALIGNMENT_LEFT,-1,line.size).x<=line.width+.1,"Current labor tooltip text clipped")
 check(g.deck.panels and Rect2(Vector2.ZERO,g.size).encloses(g.deck.panels.back()),"Resource tooltip outside viewport")
 return line.text
func _init():run.call_deferred()
func run():
 fixtures=JSON.parse_string(FileAccess.get_file_as_string(OS.get_environment("AON_GATHER_TOOLTIP_FIXTURE")))
 if not fixtures is Dictionary:quit(1);return
 g=Fixture.Game.new();for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g);if is_instance_valid(g.civ_files):g.civ_files.free()
 g.page="game";g.sound=false;g.panel_y=174;g.vis=Art.new()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"));g.deck=Fixture.MeasureDeck.new(g)
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var draw=func():
  g.deck.buttons.clear();g.deck.shortcuts.clear();g.deck.hover=[];g.deck.layout();g.deck.top_strip()
  if g.deck.hover:g.deck.tooltip(g.deck.hover[2])
 g.hud.draw.connect(draw)
 for viewport in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  root.size=Vector2i(viewport);g.size=viewport
  for name in ["before","queued","after","fast"]:
   setup(name)
   for r in 3:
    var text=await hover_resource(r)
    check("%.1fs current labor"%[g.state.gathering.ticks[r]*.1] in text and "F2 Tech tree" in text,"Current labor or exact F2 destination not shown")
    check("17.5/load" in text,"Actual capacity changed")
    print("Actual native ",viewport," ",name," resource ",r," bridge ticks ",g.state.gathering.ticks[r]," label '",text,"'")
   check(g.sent.is_empty(),"Resource hover emitted packet")
  setup("after");await draw_()
  key(KEY_F2);await settle()
  var guide=g.guide
  check(is_instance_valid(guide) and guide.match_tree and guide.live(),"F2 did not open actual shared match tech atlas")
  if not is_instance_valid(guide):break
  var labels=[]
  for i in guide.filter_picker.item_count:labels.append(guide.filter_picker.get_item_text(i))
  check("Gathering" not in labels and "Research" in labels,"Native F2 filter differs from expected current atlas")
  guide.search.text="Crop rotation";guide.search.text_changed.emit("Crop rotation");await settle()
  check("agricultureII" in guide.visible_keys and guide.tags.get("agricultureII",[])[0]=="Researched","Actual F2 search can't find paid completed Crop rotation")
  print("Actual native ",viewport," F2 opens shared atlas filters ",labels,"; Crop rotation search ",guide.tags.get("agricultureII"))
  guide.dismiss();await settle()
  check(not is_instance_valid(g.guide) and g.sent.is_empty(),"F2 guide close emitted packet")
 g.hud.draw.disconnect(draw);g.queue_free();await process_frame
 if not failures:print("Pass: actual paid modified gathering ticks labelled current labor and exact F2 Tech tree destination, all three viewports")
 quit(int(failures>0))
