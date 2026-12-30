extends SceneTree
# Verify the production construction tooltip displays the real baked role
# description at narrow and wide viewport sizes. The optional metadata
# fixture is only for development checkouts without the full model bake.
const UI=preload("res://tools/command_card_test.gd")
const Civic=preload("res://tools/initiatives_panel_test.gd")
var failures=0
func check(ok,reason):
 if not ok:failures+=1;printerr("DEFENSE ROLE UI: "+reason)
func _initialize():call_deferred("run")
func run():
 var g=UI.Game.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.page="game";g.sound=false;g.vis=Civic.Art.new();g.panel_y=174
 for name in ["town","people","armor","planes","tanks","defense","warships","fighters","ships","fleet","poses-layers","poses-aviation"]:g.vis.textures[name]=g.vis.textures.shared
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 var fixture=OS.get_environment("AON_DEFENSE_ROSTER_FIXTURE")
 if not fixture.is_empty():
  var data=JSON.parse_string(FileAccess.get_file_as_string(fixture))
  for k in ["guard","bunker"]:g.db.types[k].merge(data[k],true)
 g.session={"seat":0,"online":false,"watch":false,"players":[{"name":"Fixture","civ":3}],"stress":false,"popLimit":500}
 g.state={"win":-1,"dead":false,"tick":20,"stock":[1000,1000,1000,1000,1000],"era":1,"tech":{},"locks":{},"pending":0,"used":8,"cap":30,"finances":{"gain":{}}}
 g.key_bindings=preload("res://hotkeys.gd").defaults()
 g.deck=UI.MeasureDeck.new(g)
 g.place="guard"
 var draw=func():
  g.deck.layout()
  g.deck.tooltip([g.place,"",""])
 g.hud.draw.connect(draw)
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 for size_ in [Vector2(1024,600),Vector2(1920,1080)]:
  root.size=Vector2i(size_);g.size=size_;g.mouse=Vector2(450,320)
  for k in ["guard","bunker"]:
   var d=g.db.types[k]
   check(d.get("against","")=="foot" and absf(float(d.get("armoredTargetMultiplier",0.))-.12)<.0001,"baked shared game counter metadata "+k)
   g.place=k
   g.deck.lines.clear();g.deck.panels.clear();g.hud.queue_redraw()
   await process_frame;await process_frame
   var text=" ".join(g.deck.lines.map(func(row):return row.text))
   check(text.contains("+80% game damage") and text.contains("12% of normal"),"actual hover description missing for "+k)
   check(text.contains("Cost:") and text.contains("Base work:"),"normal construction quote missing for "+k)
   check(not g.deck.panels.is_empty(),"missing hover panel "+k)
   if g.deck.panels.is_empty():continue
   var panel=g.deck.panels.back()
   check(Rect2(Vector2.ZERO,g.size).encloses(panel),"tooltip outside viewport")
   for l in g.deck.lines:
    if l.x<panel.position.x+15. or l.y<panel.position.y or l.y>panel.end.y or l.x>panel.end.x:continue
    check(l.width<=0 or l.font.get_string_size(l.text,HORIZONTAL_ALIGNMENT_LEFT,-1,l.size).x<=l.width+.1,"clipped role text "+l.text)
 g.queue_free()
 await process_frame
 if failures:quit(1)
 else:
  print("Pass: actual native Guard/Bunker construction hover describes the shared fictional class counter and preserves quote/viewport")
  quit()
