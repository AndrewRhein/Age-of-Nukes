extends "res://tools/scenario_native_tcp_qa.gd"
# Actual native editor and Colossal map from the loopback-only authoritative
# preview service. No playtest, world orders, relay or mutation requests.

func key_press(code:int,shift=false,repeat=false,ctrl=false):
 var e=InputEventKey.new()
 e.keycode=code;e.physical_keycode=code;e.pressed=true;e.shift_pressed=shift;e.echo=repeat;e.ctrl_pressed=ctrl
 root.push_input(e,true)
 await process_frame

func state_of(g,e):
 return {"document":e.model.serialized().duplicate(true),"revision":e.model.revision,"past":e.model.past.duplicate(true),"future":e.model.future.duplicate(true),"hash":e.validated.hash,"packets":g.sent.size(),"brush":e.brush,"shape":e.shape_tool,"asset":e.object_active.duplicate(true),"start":e.start_placing.duplicate()}

func assert_same(g,e,before,label):
 check(state_of(g,e)==before,label+" changed authored revision, history, selection, hash or sent a packet")

func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","local keyboard preview handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 var profile=g.profile.duplicate(true)
 g.open_scenario_editor()
 await process_frame
 var e=g.scenario_editor
 if not is_instance_valid(e):check(false,"Native editor missing");g.queue_free();quit(1);return
 # Exactly the ordinary template/validation path, using actual current size
 # keys rather than a fabricated raster or a gameplay match.
 e.set_template("colossal","size")
 var p=await validate(g,e)
 if not p.get("ok",false) or int(p.n)<300:
  check(false,"Actual Colossal map preview missing")
  g.queue_free();quit(1);return
 check(e.model.n==int(p.n) and e.is_valid() and e.map_canvas.base_texture!=null,"Real large map not applied")
 var canvas=e.map_canvas
 for viewport in [Vector2(1024,600),Vector2(1366,768),Vector2(1920,1080)]:
  root.size=Vector2i(viewport);g.size=viewport;e.arrange()
  await process_frame
  var bounds=Rect2(Vector2.ZERO,viewport)
  var keys=e.keys_button.get_global_rect()
  check(bounds.encloses(keys) and not keys.intersects(e.name_box.get_global_rect()) and not keys.intersects(e.validation_badge.get_global_rect()),"Keys button overlaps native header at "+str(viewport))
  check(e.keys_button.get_theme_font("font").get_string_size(e.keys_button.text,HORIZONTAL_ALIGNMENT_LEFT,-1,e.keys_button.get_theme_font_size("font_size")).x+12<=e.keys_button.size.x,"Keys label clipped")
  canvas.fit();canvas.zoom_by(20.,canvas.size*.5)
  canvas.center_on_tile(Vector2i(e.model.n/2,e.model.n/2))
  canvas.grab_focus()
  await process_frame
  check(canvas.has_focus() and canvas.zoom==20.,"Map keyboard focus/maximum zoom not available")
  var stride=maxf(28.,minf(canvas.size.x,canvas.size.y)*.12)
  var before=state_of(g,e)
  var at=canvas.pan
  await key_press(KEY_RIGHT)
  check(canvas.pan.is_equal_approx(at-Vector2(stride,0)),"Right did not pan the map camera by one deterministic step")
  at=canvas.pan
  await key_press(KEY_RIGHT,false,true)
  check(canvas.pan.is_equal_approx(at-Vector2(stride,0)),"Held arrow repeat did not pan by one step")
  at=canvas.pan
  await key_press(KEY_DOWN,true)
  check(canvas.pan.is_equal_approx(at-Vector2(0,stride*3.)),"Shift pan not three normal steps")
  at=canvas.pan
  await key_press(KEY_LEFT)
  await key_press(KEY_UP)
  check(canvas.pan.is_equal_approx(at+Vector2(stride,stride)),"Left/up did not move camera in correct directions")
  # Existing clamp is shared by mouse and keyboard. A repeated key at the
  # edge cannot scroll farther, wrap or change zoom.
  var side=canvas.rect_map().size.x
  var limit=Vector2(maxf(0.,(side+canvas.size.x)*.5-80.),maxf(0.,(side+canvas.size.y)*.5-80.))
  canvas.pan=Vector2(limit.x-2.,0.)
  await key_press(KEY_LEFT,true)
  check(is_equal_approx(canvas.pan.x,limit.x),"Keyboard pan exceeded or missed existing map clamp")
  await key_press(KEY_LEFT,true,true)
  check(is_equal_approx(canvas.pan.x,limit.x),"Held repeat escaped the map edge")
  canvas.center_on_tile(Vector2i(e.model.n/2,e.model.n/2))
  e.toggle_navigation();await process_frame
  check(e.navigation.current and e.navigation.visible,"Actual large-map overview not available")
  var outline=e.navigation.map_view.viewport_outline()
  canvas.grab_focus();await key_press(KEY_RIGHT,true)
  check(outline!=e.navigation.map_view.viewport_outline(),"Keyboard pan did not refresh overview viewport")
  e.toggle_navigation()
  assert_same(g,e,before,"Large-zoom keyboard pan")
  # Existing focused native text/option widgets keep arrow navigation.
  e.name_box.grab_focus()
  await process_frame
  var name=e.name_box.text
  at=canvas.pan
  await key_press(KEY_RIGHT)
  check(e.name_box.text==name and canvas.pan==at and e.name_box.has_focus(),"Typing focus lost or moved map with arrow")
  e.brush_size_picker.grab_focus()
  await process_frame
  at=canvas.pan
  # Exercise the explicit guard as well as normal native focus routing.
  var direct=InputEventKey.new();direct.keycode=KEY_LEFT;direct.pressed=true
  e.keyboard_pan_key(direct)
  check(canvas.pan==at,"Native option focus was stolen by keyboard pan")
  canvas.grab_focus()
  await key_press(KEY_RIGHT,false,false,true)
  check(canvas.pan==at,"Ctrl+Arrow was taken over by map pan")
  # Every gesture lock is checked without completing, canceling or editing
  # the gesture. The same model/brush/history snapshot must survive.
  canvas.grab_focus()
  for prop in ["dragging","shape_dragging","region_dragging","panning"]:
   canvas.set(prop,true)
   at=canvas.pan
   e.keyboard_pan_key(direct)
   e.open_keys()
   check(canvas.pan==at and canvas.get(prop) and not is_instance_valid(e.keys_panel),"Pan/guide interrupted an active "+prop+" gesture")
   canvas.set(prop,false)
  e.model.painting=true
  at=canvas.pan;e.keyboard_pan_key(direct)
  check(canvas.pan==at and e.model.painting,"Pan changed an active draft stroke")
  e.model.painting=false
  assert_same(g,e,before,"Gesture and focus guards")
  e.open_version_menu();await process_frame
  check(e.version_menu.visible,"Existing native version menu did not open")
  at=canvas.pan;e.keyboard_pan_key(direct);e.open_keys()
  check(canvas.pan==at and not is_instance_valid(e.keys_panel),"Version popup allowed map pan or overlapping Keys guide")
  e.version_menu.hide();await process_frame
  # A native click and F1 both discover the read-only shortcut guide.
  await button_click(e.keys_button)
  await process_frame
  var guide=e.keys_panel
  if not is_instance_valid(guide):check(false,"Native Keys click failed");continue
  check(bounds.encloses(guide.panel.get_global_rect()) and guide.panel.get_global_rect().encloses(guide.stack.get_global_rect()),"Native Keys guide clipped at "+str(viewport))
  check(e.draft_locked() and e.undo_button.disabled and e.save_button.disabled and not e.name_box.editable,"Guide leaves editing controls active")
  at=canvas.pan;await key_press(KEY_LEFT)
  check(canvas.pan==at,"Keys guide allowed underlying camera input")
  await key_press(KEY_F1)
  check(not is_instance_valid(e.keys_panel),"F1 did not close native guide")
  canvas.grab_focus();await key_press(KEY_F1)
  check(is_instance_valid(e.keys_panel),"F1 did not open native guide")
  if is_instance_valid(e.keys_panel):await key_press(KEY_ESCAPE)
  check(not is_instance_valid(e.keys_panel),"Escape did not dismiss guide")
  e.name_box.grab_focus();await process_frame
  var prior_name=e.name_box.text
  await key_press(KEY_F1)
  check(is_instance_valid(e.keys_panel),"Keys guide unavailable from native name focus")
  if is_instance_valid(e.keys_panel):await key_press(KEY_ESCAPE)
  check(e.name_box.has_focus() and e.name_box.text==prior_name,"Keys guide did not restore original text focus")
  assert_same(g,e,before,"Keys reference")
  # A room tab is not a map view. This tab change explicitly suppresses the
  # existing room-list request and should not send any network action.
  e.select_tab(3,false);await process_frame
  at=canvas.pan
  e.keyboard_pan_key(direct)
  check(canvas.pan==at,"Keyboard pan moved the hidden Rooms map")
  e.select_tab(0,false);await process_frame
  assert_same(g,e,before,"Room-tab guard")
 check(g.profile==profile and g.profile_writes==0,"Editor keyboard controls changed player profile")
 g.queue_free();await process_frame;await process_frame
 if not failures:print("Pass: actual local Colossal map keyboard pan, repeats/Shift/clamp, overview, focus/gesture/modal guards, Keys guide at three viewports, no authored revisions/history/packets")
 quit(int(failures>0))
