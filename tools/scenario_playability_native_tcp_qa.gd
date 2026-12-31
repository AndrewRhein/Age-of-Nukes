extends "res://tools/scenario_native_tcp_qa.gd"
# Actual native editor route + native button input, live loopback backend,
# held real replies, exact draft revision, camera-only Locate.
func child_button(parent:Node,title:String)->Button:
 for child in parent.get_children():
  if child is Button and child.text==title:return child
  var found=child_button(child,title)
  if found!=null:return found
 return null

func open_check(e):
 e.select_workspace("tools",false);await process_frame
 var button=child_button(e.sidebar_items,"Playability Check…")
 if button!=null:e.sidebar.ensure_control_visible(button);await process_frame
 await button_click(button)
 check(is_instance_valid(e.lint_panel),"actual Rules Playability button did not open")

func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","real TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor
 if not is_instance_valid(e):g.queue_free();quit(1);return
 await validate(g,e)
 var selected_id=e.send_packet("scenario_template","qa_template",{"id":"balanced-two-townships"},e.model.revision)
 var selected=await packet(g,selected_id)
 if not selected.get("ok",false):check(false,"actual template failed");g.queue_free();quit(1);return
 var candidate=JSON.parse_string(selected.canonical);candidate.template.fairStarts=false
 candidate.resources=candidate.resources.filter(func(row):return row[2]!="food" or row[0]!=148)
 e.request_preview(JSON.stringify(candidate),true)
 var intro=await packet(g,e.import_pending)
 check(intro.get("ok",false) and await until(func():return e.is_valid() and e.validated.hash==intro.hash,"actual warning fixture import"),"Warning fixture unavailable")
 var frozen=e.model.serialized();var revision=e.model.revision;var history=e.model.past.duplicate(true);var profile=g.profile.duplicate(true);var initial_writes=g.profile_writes
 await open_check(e)
 if not is_instance_valid(e.lint_panel):g.queue_free();quit(1);return
 var id=e.lint_request
 if id!=0:
  var result=await packet(g,id)
  check(result.get("ok",false) and result.hash==intro.hash,"actual lint returned wrong exact hash")
 check(await until(func():return is_instance_valid(e.lint_panel) and e.lint_panel.current,"actual modal report"),"No active advisory")
 check(e.lint_report.summary.warning==1 and e.lint_hash==intro.hash,"real warning not displayed")
 check(e.authoring_open() and e.draft_locked() and e.play_button.disabled and e.import_button.disabled and e.undo_button.disabled and e.sidebar_guard.visible,"underlay controls not isolated")
 e.open_batch();e.open_templates()
 check(not is_instance_valid(e.batch_panel) and not is_instance_valid(e.template_panel),"overlapping authoring modals allowed")
 var mutate=e.model.config.duplicate(true);mutate.name="Should not change"
 e.change_config(mutate);e.undo()
 check(e.model.revision==revision and e.model.serialized()==frozen and e.model.past==history,"locked modal allowed draft mutation")
 # Actual large and compact native geometry.
 for dims in [Vector2i(1600,900),Vector2i(1920,1080),Vector2i(1024,600)]:
  root.size=dims;g.size=Vector2(dims);e.arrange();await process_frame;await process_frame
  check(e.lint_shell.get_global_rect().end.x<=dims.x and e.lint_shell.get_global_rect().end.y<=dims.y and e.lint_panel.scroll.get_global_rect().end.y<=e.lint_shell.get_global_rect().end.y,"modal outside viewport")
 var focus=child_button(e.lint_panel.body,"Locate")
 if focus==null:check(false,"no real warning focus link");g.queue_free();quit(1);return
 e.lint_panel.scroll.ensure_control_visible(focus);await process_frame;await button_click(focus)
 check(not is_instance_valid(e.lint_panel) and e.play_button.disabled==false,"focus did not close or restore ordinary play")
 check(e.map_canvas.point_at(Vector2i(140,140)).distance_to(e.map_canvas.size*.5)<2.0 and e.map_canvas.zoom>1.0,"camera did not focus actual seat/tile")
 check(e.model.revision==revision and e.model.serialized()==frozen and e.model.past==history,"focus mutated document/history")
 # Hold actual reply for a closed panel, then reopen: old app request must
 # neither populate nor close the new modal.
 e.open_playability()
 var old_id=e.lint_request;g.hold_ids[old_id]=true
 check(await until(func():return g.held.has(old_id),"held old live lint"),"No old live response")
 await button_click(e.lint_close)
 e.open_playability()
 var new_id=e.lint_request;g.hold_ids[new_id]=true
 check(await until(func():return g.held.has(new_id),"held new live lint"),"No new live response")
 g.release(old_id);await process_frame
 check(e.lint_request==new_id and not e.lint_panel.current and e.lint_panel.refresh_button.disabled,"old response leaked to new pending modal")
 g.release(new_id);await until(func():return e.lint_panel.current,"new exact lint")
 check(e.lint_hash==intro.hash,"new modal lost exact canonical revision")
 # Explicit Refresh button sends another real request. Corrupt response
 # action alone and verify no findings; next real Refresh recovers.
 await button_click(e.lint_panel.refresh_button)
 var corrupt_id=e.lint_request
 if corrupt_id>0:
  g.hold_ids[corrupt_id]=true
  if await until(func():return g.held.has(corrupt_id),"held current lint response"):
   g.held[corrupt_id].action="preview";g.release(corrupt_id);await process_frame
   check(not e.lint_panel.current and not e.lint_strict and e.lint_error.contains("Unexpected"),"wrong response action accepted")
   await button_click(e.lint_panel.refresh_button)
   await until(func():return e.lint_panel.current,"fresh valid response after error")
 else:check(false,"refresh did not emit live request")
 await button_click(e.lint_close)
 # Real strict blocker for same raw asymmetric scenario with fairStarts.
 e.set_template(true,"fairStarts");e.preview_due=-1.;e.validate_now()
 var strict_preview=await packet(g,e.latest_preview)
 check(not strict_preview.get("ok",true) and not e.is_valid(),"strict preview blocker missing")
 await open_check(e)
 var strict_id=e.lint_request
 if strict_id>0:await packet(g,strict_id)
 check(await until(func():return e.lint_strict,"actual strict lint blocker"),"strict error lost")
 check(not e.lint_panel.current and e.lint_error==strict_preview.error,"strict issue not same exact backend validation")
 var esc=InputEventKey.new();esc.keycode=KEY_ESCAPE;esc.pressed=true;e.key(esc);await process_frame
 check(not e.authoring_open() and e.play_button.disabled,"strict scenario playable after closing")
 e.set_template(false,"fairStarts");await validate(g,e)
 check(e.validated.hash==intro.hash and e.model.serialized()==frozen and not e.play_button.disabled,"restored valid draft changed or warning blocked play")
 # Open the two older tools and verify check entry cannot overlap.
 e.open_batch();check(is_instance_valid(e.batch_panel),"batch tool no longer opens")
 e.open_playability();check(not is_instance_valid(e.lint_panel),"lint overlaps batch modal");e.close_batch()
 e.open_templates();check(is_instance_valid(e.template_panel),"template tool no longer opens")
 e.open_playability();check(not is_instance_valid(e.lint_panel),"lint overlaps template modal");e.close_templates()
 check(g.profile==profile and g.profile_writes==initial_writes,"lint changed ordinary profile")
 g.queue_free();await process_frame
 if failures==0:print("Pass: actual native Rules Playability modal, exact revision/strict advisory, delayed replies, current focus and unchanged history/profile, three viewport sizes and authoring isolation")
 quit(1 if failures else 0)
