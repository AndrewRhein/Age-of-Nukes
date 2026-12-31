extends "res://tools/scenario_native_tcp_qa.gd"
func file_write_fixture(path,body):
 var f=FileAccess.open(path,FileAccess.WRITE)
 if not f:return false
 f.store_string(body);f.close();return FileAccess.get_file_as_string(path)==body
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","real TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor
 if not is_instance_valid(e):check(false,"No actual editor");g.queue_free();quit(1);return
 await validate(g,e)
 var unique="Save audit "+Crypto.new().generate_random_bytes(8).hex_encode()
 var config=e.model.config.duplicate(true);config.name=unique;e.change_config(config)
 var p=await validate(g,e);var old_hash=p.hash;var old_canonical=p.canonical;var local_dir="user://scenarios"
 var original=local_dir+"/"+e.safe_name()+"-"+old_hash.left(16)+".json"
 check(not FileAccess.file_exists(original),"Unique sandbox file already exists")
 await button_click(e.save_button)
 check(FileAccess.file_exists(original) and FileAccess.get_sha256(original)==old_hash and e.saved_hash==old_hash and not e.is_dirty(),"Actual Save locally failed or marked wrong digest")
 var folder="user://save-audit-"+Crypto.new().generate_random_bytes(8).hex_encode()
 check(DirAccess.make_dir_recursive_absolute(folder)==OK,"Unique sandbox export folder failed")
 var exported=folder+"/"+e.safe_name()+".json"
 await button_click(e.export_button)
 check(e.file_dialog.visible and e.file_dialog.file_mode==FileDialog.FILE_MODE_SAVE_FILE and e.file_dialog.current_file==e.safe_name()+".json","Actual Export dialog naming/mode incorrect")
 e.file_dialog.hide();e.file_dialog.file_selected.emit(exported);await process_frame
 check(FileAccess.get_sha256(exported)==old_hash and not e.is_dirty(),"Actual export selection did not preserve same canonical digest")
 # Same display name, changed actual authored terrain. A different revision
 # uses a distinct content-addressed library name rather than replacing old.
 var edit=run_for(p,3)
 if edit.is_empty():check(false,"No legal terrain edit");g.queue_free();quit(1);return
 e.set_brush(edit.brush);e.brush_size=1;await drag(e.map_canvas,edit.a,edit.b)
 p=await validate(g,e);var new_hash=p.hash;var new_canonical=p.canonical
 check(old_hash!=new_hash and e.model.config.name==unique and e.is_dirty(),"Changed same-name authored draft not dirty")
 var short=local_dir+"/"+e.safe_name()+"-"+new_hash.left(16)+".json"
 var full=local_dir+"/"+e.safe_name()+"-"+new_hash+".json"
 check(short!=original and full!=original and not FileAccess.file_exists(short) and not FileAccess.file_exists(full),"Changed same-name digest did not create distinct fixture paths")
 check(file_write_fixture(short,"short collision fixture") and file_write_fixture(full,"full collision fixture"),"Sandbox collision fixture creation failed")
 await button_click(e.save_button)
 check(e.is_dirty() and e.saved_hash==old_hash and "conflict" in e.status_box.text.to_lower(),"Local same-name conflict falsely marked draft saved")
 check(FileAccess.get_file_as_string(short)=="short collision fixture" and FileAccess.get_file_as_string(full)=="full collision fixture" and FileAccess.get_sha256(original)==old_hash,"Local Save replaced existing collision or prior file")
 # A genuinely protected exact earlier export cannot be overwritten.
 if OS.get_name()=="Linux":check(FileAccess.set_unix_permissions(exported,292)==OK,"Read-only fixture permissions failed")
 await button_click(e.export_button);check(e.file_dialog.visible,"Actual Export dialog unavailable after failure")
 e.file_dialog.hide();e.file_dialog.file_selected.emit(exported);await process_frame
 check(e.is_dirty() and e.saved_hash==old_hash and e.saved_canonical==old_canonical and FileAccess.get_sha256(exported)==old_hash and "writable" in e.status_box.text.to_lower(),"Actual failed export changed previous exact bytes or marked current saved")
 var doc=e.model.serialized().duplicate(true);var history=e.model.past.duplicate(true);var future=e.model.future.duplicate(true);var revision=e.model.revision
 for viewport in [Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]:
  root.size=viewport;g.size=Vector2(viewport);e.arrange();await process_frame;await process_frame
  for watching in [false,true]:
   await button_click(e.watch_button if watching else e.play_button)
   check(await until(func():return g.page=="game" and g.can_return_to_scenario_editor(),"actual local play/watch"),"No local scenario return identity")
   check(await until(func():return not g.state.is_empty(),"actual game snapshot"),"No real snapshot")
   check(g.session.get("scenarioHash","")==new_hash and bool(g.session.get("watch",false))==watching,"Actual local test chose wrong unsaved digest")
   g.menu();await process_frame
   var back
   for child in g.ui.get_children():
    if child is Button and child.text=="Return to editor":back=child
   check(is_instance_valid(back),"Native Return to editor missing")
   if is_instance_valid(back):await button_click(back)
   else:g.end_match()
   check(await until(func():return g.page=="scenario" and g.scenario_editor==e,"actual return"),"Lost editor")
   check(e.is_dirty() and e.saved_hash==old_hash and e.saved_canonical==old_canonical and e.validated.hash==new_hash and e.validated.canonical==new_canonical and e.model.serialized()==doc and e.model.past==history and e.model.future==future and e.model.revision==revision,"Failed-save draft or previous saved reference lost on local return")
   check(FileAccess.get_sha256(original)==old_hash and FileAccess.get_sha256(exported)==old_hash and FileAccess.get_file_as_string(short)=="short collision fixture" and FileAccess.get_file_as_string(full)=="full collision fixture","Local Playtest/Watch changed any prior sandbox file")
   await button_click(e.back);await process_frame
   check(e.confirmation.visible and "without saving" in e.confirmation.dialog_text.to_lower(),"Dirty failed-save draft would close without confirmation")
   e.confirmation.hide();await process_frame
   print("Actual native ",viewport," ", "Watch" if watching else "Playtest"," returned exact dirty ",new_hash,"; previous saved ",old_hash,"; Back warns")
 # Remove only our two unique collision fixtures and permit explicit export
 # to our exact old sandbox file. The original library file remains intact.
 DirAccess.remove_absolute(short);DirAccess.remove_absolute(full)
 if OS.get_name()=="Linux":check(FileAccess.set_unix_permissions(exported,384)==OK,"Sandbox export permission restore failed")
 await button_click(e.export_button);e.file_dialog.hide();e.file_dialog.file_selected.emit(exported);await process_frame
 check(FileAccess.get_sha256(exported)==new_hash and FileAccess.get_sha256(original)==old_hash and not e.is_dirty() and e.saved_hash==new_hash and e.saved_canonical==new_canonical,"Explicit confirmed replacement did not save exact new digest or touched prior library file")
 await button_click(e.save_button)
 check(FileAccess.get_sha256(short)==new_hash and FileAccess.get_sha256(original)==old_hash and not e.is_dirty(),"Distinct same-display-name local save failed")
 check(g.sent.all(func(q):return str(q.op).begins_with("scenario_") or q.op in ["changes","reuse-fog","speed","reset"]),"Unexpected gameplay/network command")
 for path in [original,short,full,exported]:
  if FileAccess.file_exists(path):DirAccess.remove_absolute(path)
 DirAccess.remove_absolute(folder)
 g.queue_free();await process_frame
 if not failures:print("Pass: actual distinct same-name saves, collision/read-only export failures preserve dirty exact draft, six native Playtest/Watch returns and Back confirmation, successful exact replacement and no unrelated file writes")
 quit(int(failures>0))
