extends SceneTree
const Deck=preload("res://command.gd")
const Draft=preload("res://scenario_draft.gd")

class Game extends "res://main.gd":
 var sent=[]
 var homes=0
 var profile_writes=0
 func _ready():pass
 func _process(_dt):pass
 func send(packet):sent.append(packet.duplicate(true))
 func move_camera():pass
 func save_profile():profile_writes+=1
 func home():homes+=1;page="home";clear()

class Art:
 var textures={}
 var resets=0
 var battles=0
 func reset():resets+=1
 func battlefield(_packet,_surface,_atmosphere):battles+=1

var failures=0
func check(ok,why):
 if not ok:failures+=1;printerr(why)

func frames():
 await process_frame
 await process_frame

func accept_preview(g,editor):
 editor.validate_now()
 var raw=JSON.stringify(editor.model.serialized(),"",false)
 var grid=PackedByteArray();grid.resize(32*32);grid.fill(180)
 var mask=PackedByteArray();mask.resize(32*32);mask.fill(1)
 g.receive({"scenario_result":true,"requestId":editor.latest_preview,"ok":true,"canonical":raw,"hash":raw.sha256_text(),"n":32,"preview":Marshalls.raw_to_base64(grid),"editMask":Marshalls.raw_to_base64(mask),"resourceMask":Marshalls.raw_to_base64(mask),"nodes":[],"bases":[[4,4],[24,24]]})
 check(editor.is_valid(),"Fixture preview was not accepted")

func init_packet(hash="",viewing=false,online=false):
 var p={"init":true,"online":online,"watch":viewing,"stress":false,"seat":0,"nodes":[],"center":[4,4]}
 if hash!="":p.scenarioHash=hash
 return p

func stroke(editor,start,end):
 var mouse=InputEventMouseButton.new()
 mouse.button_index=MOUSE_BUTTON_LEFT;mouse.pressed=true;mouse.position=editor.map_canvas.point_at(start)
 editor.map_canvas._gui_input(mouse)
 var moving=InputEventMouseMotion.new()
 moving.position=editor.map_canvas.point_at(end);moving.relative=moving.position-mouse.position
 editor.map_canvas._gui_input(moving)
 mouse=InputEventMouseButton.new()
 mouse.button_index=MOUSE_BUTTON_LEFT;mouse.pressed=false;mouse.position=moving.position
 editor.map_canvas._gui_input(mouse)

func run():
 var g=Game.new()
 for node in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(node)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.size=Vector2(1024,600)
 g.vis=Art.new()
 g.db={"nations":[["France"],["United States"],["Germany"],["United Kingdom"],["Russia"],["Israel"],["Iran"],["China"],["Japan"]],"colors":["#123456","#654321","#17283a","#837465","#222222","#abcdef","#234567","#445566","#987654","#555555","#336699","#888888"]}
 g.profile=g.DEFAULTS.duplicate(true);g.profile.name="Local editor tester"
 g.deck=Deck.new(g)
 g.open_scenario_editor()
 var editor=g.scenario_editor
 editor.set_process(false)
 editor.preview_due=-1.
 accept_preview(g,editor)
 editor.brush="water";editor.brush_size=1
 stroke(editor,Vector2i(5,5),Vector2i(12,5))
 check(editor.model.terrain.size()==8 and editor.model.past.size()==1,"Actual rapid brush gesture not authored")
 editor.undo()
 check(editor.model.terrain.is_empty() and editor.model.future.size()==1,"Undo failed before playtest")
 editor.redo()
 check(editor.model.terrain.size()==8 and editor.model.past.size()==1,"Redo failed before playtest")
 editor.undo()
 # Add one configuration edit after undo, then create history on both sides.
 var config=editor.model.config.duplicate(true);config.name="Unsaved edited scenario"
 editor.change_config(config)
 stroke(editor,Vector2i(6,6),Vector2i(15,6))
 editor.undo()
 accept_preview(g,editor)
 editor.map_canvas.zoom_by(1.8,editor.map_canvas.size*.5)
 editor.map_canvas.pan=Vector2(9.,-7.)
 editor.select_tab(1)
 var model=editor.model
 var draft=model.serialized().duplicate(true)
 var rev=model.revision
 var past=model.past.duplicate(true)
 var future=model.future.duplicate(true)
 var digest=editor.validated.hash
 var saved_hash=editor.saved_hash
 var zoom=editor.map_canvas.zoom
 var pan=editor.map_canvas.pan
 check(editor.is_dirty() and not past.is_empty() and not future.is_empty(),"Test did not create an unsaved draft with undo/redo history")
 # User-facing button is the actual native editor path.
 editor.set_process(true)
 editor.play_button.pressed.emit()
 check(g.sent.back().op=="scenario_play" and g.sent.back().watch==false,"Playtest button did not send exact scenario route")
 check(editor.draft_locked(),"Draft not locked during launch")
 var launch=editor.launch_pending
 # A response can arrive before init, even though the normal local bridge
 # sends init first. The exact pending playtest must remain locked.
 g.receive({"scenario_result":true,"requestId":launch,"ok":true,"hash":digest})
 check(editor.draft_locked(),"Early play acknowledgment unlocked pending draft")
 g.receive(init_packet(digest,false,false))
 check(g.page=="game" and g.scenario_editor==null and g.can_return_to_scenario_editor(),"Exact local playtest not parked")
 check(is_instance_valid(editor) and not editor.visible and not editor.can_process(),"Parked editor still rendered or processing")
 # No backend gameplay order or combat simulation is performed here.
 g.state={"era":0,"pause":true,"speed":1,"win":-1,"dead":false}
 g.showing_menu=true;g.ui_tag="";g.refresh()
 var return_button
 for child in g.ui.get_children():
  if child is Button and child.text=="Return to editor":return_button=child
 check(is_instance_valid(return_button),"Local command menu missing Return to editor")
 if is_instance_valid(return_button):return_button.pressed.emit()
 else:g.end_match()
 await frames()
 check(g.page=="scenario" and g.scenario_editor==editor and editor.model==model and editor.visible and editor.is_processing(),"Intentional local end did not restore exact native editor")
 editor.set_process(false)
 check(model.serialized()==draft and model.revision==rev and model.past==past and model.future==future,"Draft, revision, or history lost")
 check(editor.validated.hash==digest and editor.saved_hash==saved_hash and editor.is_dirty() and editor.tab==1 and editor.map_canvas.zoom==zoom and editor.map_canvas.pan==pan,"Preview, unsaved state, tab, or viewport lost")
 check(not editor.draft_locked() and editor.play_button.disabled==false and g.sent.back().op=="reset","Return did not reset match or unlock editor")
 editor.redo()
 check(editor.model.terrain.size()==10,"Redo was not usable after return")
 editor.undo()
 accept_preview(g,editor)
 # Watch follows the same explicit local path, with preserved editable draft
 # and an ordinary backend init-first response.
 editor.watch_button.pressed.emit()
 digest=editor.validated.hash
 g.receive(init_packet(digest,true,false))
 check(g.can_return_to_scenario_editor(),"Watch playtest was not parked")
 g.end_match()
 await frames()
 check(g.page=="scenario" and g.scenario_editor==editor,"Watch did not return to editor")
 editor.set_process(false)
 # A launch timed out after an early acknowledgment must also unlock.
 editor.play_button.pressed.emit()
 g.receive({"scenario_result":true,"requestId":editor.launch_pending,"ok":true,"hash":editor.validated.hash})
 editor.playtest_expires=Time.get_ticks_msec()-1
 editor._process(0.)
 check(not editor.draft_locked(),"Acknowledged launch timed out without unlocking")
 # Failed launch cannot arm a future unrelated init.
 editor.play_button.pressed.emit()
 g.receive({"scenario_result":true,"requestId":editor.launch_pending,"ok":false,"error":"Fixture failed"})
 check(not editor.draft_locked(),"Failed launch did not unlock draft")
 g.receive(init_packet(editor.validated.hash,false,false))
 check(g.page=="game" and not g.can_return_to_scenario_editor(),"Failed launch parked unrelated match")
 g.end_match();await frames()
 check(g.page=="home" and g.homes==1 and not is_instance_valid(editor),"Ordinary match changed exit behavior")
 # Explicit local playtest cannot be mistaken for another digest or an
 # online scenario. No stale authoring screen is restored.
 for online in [false,true]:
  g.open_scenario_editor()
  editor=g.scenario_editor;editor.set_process(false);editor.preview_due=-1.;accept_preview(g,editor)
  editor.play_button.pressed.emit()
  g.receive(init_packet(editor.validated.hash if online else "0".repeat(64),false,online))
  check(not g.can_return_to_scenario_editor(),"Mismatched/online init parked editor")
  g.leave();await frames()
  check(g.page=="home" and not is_instance_valid(editor),"Unexpected session restored stale draft")
 check(g.profile_writes==0,"Playtest return wrote profile")
 g.queue_free()
 await frames()
 if not failures:print("Pass: native editor brush/history, exact local play/watch init and intentional return, preserved unsaved draft/viewport, repeated and failed launch, mismatched/online/ordinary exit isolation")
 quit(int(failures>0))

func _init():run.call_deferred()
