extends SceneTree
# Real shared lobby/F2 technology guide with the existing native UI fixture.
# Only the read-only catalogue is inspected; no game order is generated.
const GuideFixture=preload("res://tools/guide_inspector_test.gd")
const Deck=preload("res://command.gd")
var g
var failures=0
const EXPECTED={
 "rifle":["Role · Generalist squad","Less favored vs. · Vehicle class; guard tower, bunker, fortress"],
 "tank":["Role · Vehicle class","Favored vs. · Generalist squad","Less favored vs. · Vehicle-counter specialist"],
 "rocket":["Role · Vehicle-counter specialist","Favored vs. · Vehicle class"],
 "mg":["Role · Group specialist","Budget-dependent · Game resource and population comparisons may differ."],
 "guard":["Role · Static defense","Favored vs. · Generalist squad"],
 "bunker":["Role · Static defense","Favored vs. · Generalist squad"],
 "fort":["Role · Static defense","Favored vs. · Generalist squad"]}
const STATIC_CAVEAT="Budget and mobility · Static sites use no unit population; game costs and layout affect comparisons."
const CAVEAT="Tested game-role tendencies only; not guaranteed or equal-cost outcomes."
func check(ok,why):
 if not ok:failures+=1;printerr("Game matchup guide QA: "+why)
func settle():
 await process_frame;await process_frame;await process_frame
func card(guide,k):
 var groups=guide.groups.filter(func(col):return col.cells.has(k))
 if groups.is_empty():
  check(false,"Missing native catalogue card "+k)
  return {}
 return groups[0]
func pick(guide,k,pin=false):
 var col=card(guide,k)
 if col.is_empty():return
 var e=InputEventMouseMotion.new();e.position=col.cells[k].get_center()
 guide.point(e,col)
 if pin:
  var click=InputEventMouseButton.new()
  click.position=e.position;click.pressed=true;click.button_index=MOUSE_BUTTON_LEFT
  guide.point(click,col)
 check(guide.selected_key==k,"Native hover/click did not select "+k)
func inspect_all(guide):
 var body=guide.detail_fields.matchup
 var heading=guide.detail_headings.matchup
 check(not body.visible and not heading.visible and body.text.is_empty(),"Overview leaked old matchup")
 for k in EXPECTED:
  var pinned=k in ["rifle","guard"]
  pick(guide,k,pinned);await settle()
  check(body.visible and heading.visible and heading.text=="Game matchup","Optional section absent "+k)
  var expected=EXPECTED[k].duplicate()
  if k in ["rifle","guard","bunker","fort"]:expected.append(STATIC_CAVEAT)
  expected.append(CAVEAT)
  check(body.text=="\n".join(expected),"Unexpected or unsupported matchup on "+k+": "+body.text)
  check(body.size.x<=guide.detail_scroll.size.x+1.,"Matchup text exceeds inspector width "+k)
  check(guide.detail_fields.cost.visible and guide.detail_fields.stats.visible,"Existing inspector lost cost/stats "+k)
  if pinned:
   check(guide.pinned,"Native click did not pin matchup "+k)
   guide.release_pin();await settle()
   check(not body.visible and body.text.is_empty(),"Unpin did not clear overview")
 # Existing but untested game cards, including an unrelated unit, research
 # and noncombat rows, must not acquire invented or stale matchups.
 for k in ["worker","farm","fighter","agricultureIII","camp","lab","reinforced","flak","atGun","coastal"]:
  pick(guide,k);await settle()
  check(not body.visible and not heading.visible and body.text.is_empty(),"Untested card leaked matchup "+k)
 check(g.sent.is_empty(),"Read-only guide emitted game packets")
func _init():run.call_deferred()
func run():
 g=GuideFixture.Game.new()
 for child in [g.world,g.camera,g.hud,g.lens,g.ui,g.dash,g.chart]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.vis=GuideFixture.Art.new()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.session={"stress":false,"watch":false,"seat":0,"online":false,"players":[{"civ":0},{"civ":1}]}
 g.state={"stock":[1000,1000,1000,1000,1000],"used":1,"pending":0,"cap":10,"tick":7,"flow":0,"breaks":[],"finances":{"gain":{},"rate":0,"housing":0},"pause":true,"speed":1,"tech":{},"locks":{},"era":2,"dead":false,"win":-1}
 g.units={};g.deck=Deck.new(g);g.sound=false
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 for res in [Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]:
  root.size=res;g.size=Vector2(res);g.page="lobby";g.deck.layout()
  g.open_guide(0);await settle()
  check(is_instance_valid(g.guide) and not g.guide.match_tree,"Lobby catalogue did not open")
  if is_instance_valid(g.guide):
   await inspect_all(g.guide)
   g.guide.close_btn.pressed.emit();await settle()
  g.page="game"
  var f2=InputEventKey.new();f2.keycode=KEY_F2;f2.pressed=true
  g._unhandled_input(f2);await settle()
  check(is_instance_valid(g.guide) and g.guide.match_tree,"F2 match catalogue did not open")
  if is_instance_valid(g.guide):
   await inspect_all(g.guide)
   g.guide.close_btn.pressed.emit();await settle()
  check(not is_instance_valid(g.guide) and not g.deck.tree_open,"Native close left a modal open")
  check(g.sent.is_empty(),"Guide emitted a command")
 g.queue_free();await settle()
 if not failures:print("Pass: verified fictional game-role matchup guide at all three native lobby/F2 resolutions, tested static roles, resource/population/mobility caveat, untested cards hidden and no packets")
 quit(int(failures>0))
