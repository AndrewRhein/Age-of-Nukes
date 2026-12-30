extends "res://tools/scenario_native_room_tcp_qa.gd"
const Writer=preload("res://scenario_file_write.gd")
# Real native canonical previews + an actual locked room on the private local
# relay. No gameplay starts. All fixture files are in isolated user:// paths.
func temporary_files(folder):
 var dir=DirAccess.open(folder)
 if dir==null:return []
 dir.include_hidden=true
 return Array(dir.get_files()).filter(func(name):return str(name).begins_with(".aon-scenario-"))
func exact(path,hash):return FileAccess.file_exists(path) and FileAccess.get_sha256(path)==hash
func failure_fixture(g,e,kind):
 # The Linux test driver applies a file-size limit only after the actual
 # existing canonical file and changed revision have been validated.
 var id=e.send_packet("scenario_template","qa_template",{"id":"twelve-boroughs"},e.model.revision);var t=await packet(g,id)
 e.import_text(t.canonical);var p=await packet(g,e.import_pending)
 var path=OS.get_environment("AON_QA_EXPORT_PATH")
 check(p.get("ok",false) and e.write_file(path) and exact(path,p.hash),"Initial real export failed")
 if kind=="stage":
  var c=e.model.config.duplicate(true);c.name="Changed valid scenario";e.change_config(c)
 else:e.new_draft(1)
 var next=await validate(g,e)
 check(next.hash!=p.hash and (next.canonical.to_utf8_buffer().size()>1024 if kind=="stage" else next.canonical.to_utf8_buffer().size()<1024),"Failure fixture size wrong")
 check(FileAccess.get_file_as_bytes(path).size()>1024,"Prior actual export must exceed failure limit")
 if failures:await cleanup();quit(1);return
 print("READY ",p.hash," ",next.hash," ",FileAccess.get_file_as_bytes(path).size()," ",next.canonical.to_utf8_buffer().size())
 if not await until(func():return FileAccess.file_exists(OS.get_environment("AON_QA_EXPORT_SIGNAL")),"scratch file-size limit",30):await cleanup();quit(1);return
 var ok=e.write_file(path)
 print("RESULT ",ok," ",FileAccess.get_sha256(path)," ",e.notice)
 check(not ok and exact(path,p.hash) and e.saved_hash!=next.hash,"Failed save replaced prior or marked new revision saved")
 await cleanup();quit(1 if failures else 0)
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var node=OS.get_environment("AON_QA_NODE")
 if node.is_empty():node="node"
 var failure=OS.get_environment("AON_QA_EXPORT_FAILURE")
 if failure in ["stage","backup"]:
  var g=await setup_client("Durability failure fixture")
  if not is_instance_valid(g):await cleanup();quit(1);return
  await failure_fixture(g,g.scenario_editor,failure);return
 port_path=ProjectSettings.globalize_path("user://durable-room-port-"+Crypto.new().generate_random_bytes(8).hex_encode()+".txt")
 relay_pid=OS.create_process(node,[ProjectSettings.globalize_path("res://tools/scenario_native_room_relay.mjs"),port_path],false)
 if not await until(func():return FileAccess.file_exists(port_path),"private local relay port"):await cleanup();quit(1);return
 relay_port=int(FileAccess.get_file_as_string(port_path))
 var g=await setup_client("Durable editor")
 if not is_instance_valid(g):await cleanup();quit(1);return
 var e=g.scenario_editor;var folder="user://durable-scenario-"+Crypto.new().generate_random_bytes(8).hex_encode();check(DirAccess.make_dir_recursive_absolute(folder)==OK,"Fixture directory failed")
 var path=folder+"/portable.json";var p=await validate(g,e)
 check(e.is_dirty() and e.write_file(path) and exact(path,p.hash) and not e.is_dirty(),"New verified export failed")
 var stamp=FileAccess.get_modified_time(path);await create_timer(1.1).timeout
 check(e.write_file(path) and FileAccess.get_modified_time(path)==stamp and temporary_files(folder).is_empty(),"Same-content export rewrote file or left a temp")
 var config=e.model.config.duplicate(true);config.name="Edited exact scenario";e.change_config(config)
 check(not e.write_file(path) and exact(path,p.hash) and e.is_dirty(),"Unvalidated edit replaced prior file")
 var next=await validate(g,e);check(next.hash!=p.hash and e.is_dirty(),"Changed revision did not validate")
 root.size=Vector2i(1600,900);g.size=Vector2(root.size);await process_frame
 if OS.get_name()=="Linux":
  check(FileAccess.set_unix_permissions(path,292)==OK,"Read-only fixture setup failed")
  check(not e.write_file(path) and exact(path,p.hash) and e.saved_hash==p.hash and e.is_dirty(),"Read-only file was bypassed or marked saved")
  check(FileAccess.set_unix_permissions(path,384)==OK,"Private fixture permission setup failed")
 check(e.write_file(path) and exact(path,next.hash) and not e.is_dirty() and temporary_files(folder).is_empty(),"Exact replacement failed or left a temp")
 if OS.get_name()=="Linux":check(FileAccess.get_unix_permissions(path)==384,"Existing file permissions lost")
 # The content-addressed local library does not overwrite conflicting
 # short or full digest names, even when an explicit export could replace them.
 var library="user://scenarios";DirAccess.make_dir_recursive_absolute(library)
 var short=library+"/"+e.safe_name()+"-"+next.hash.left(16)+".json"
 var full=library+"/"+e.safe_name()+"-"+next.hash+".json"
 var collision=FileAccess.open(short,FileAccess.WRITE);collision.store_string("keep short collision");collision.close()
 e.save_local();check(FileAccess.get_file_as_string(short)=="keep short collision" and exact(full,next.hash),"Local library short conflict overwritten or full fallback failed")
 check(not Writer.write_exact(short,next.canonical,next.hash,Draft.MAX_BYTES,false).ok and FileAccess.get_file_as_string(short)=="keep short collision","Implicit local replacement bypassed no-replace guard")
 DirAccess.remove_absolute(full);collision=FileAccess.open(full,FileAccess.WRITE);collision.store_string("keep full collision");collision.close()
 e.save_local();check(FileAccess.get_file_as_string(short)=="keep short collision" and FileAccess.get_file_as_string(full)=="keep full collision" and "conflict" in e.notice,"Conflicting full digest file overwritten")
 DirAccess.remove_absolute(short);DirAccess.remove_absolute(full)
 # Reject linked, directory, oversized and unverified targets; the actual
 # selected previous file remains exact and no unrelated data is modified.
 var dir=DirAccess.open(folder);var sub=folder+"/subdir";DirAccess.make_dir_absolute(sub)
 var f=FileAccess.open(sub+"/keep.txt",FileAccess.WRITE);f.store_string("keep");f.close()
 check(not e.write_file(sub) and FileAccess.get_file_as_string(sub+"/keep.txt")=="keep","Directory destination touched unrelated file")
 var big=folder+"/oversized.json";f=FileAccess.open(big,FileAccess.WRITE);var bytes=PackedByteArray();bytes.resize(Draft.MAX_BYTES+1);bytes.fill(97);f.store_buffer(bytes);f.close();var big_hash=FileAccess.get_sha256(big)
 check(not e.write_file(big) and exact(big,big_hash),"Oversized existing file overwritten")
 if OS.get_name()=="Linux":
  var link=folder+"/linked.json";check(dir.create_link(ProjectSettings.globalize_path(path),ProjectSettings.globalize_path(link))==OK,"Symlink fixture failed")
  check(dir.is_link("linked.json") and not e.write_file(link) and exact(path,next.hash) and dir.is_link("linked.json"),"Symlink target or link changed")
  dir.remove("linked.json")
  var protected=folder+"/protected";DirAccess.make_dir_absolute(protected);var old_path=protected+"/old.json"
  f=FileAccess.open(old_path,FileAccess.WRITE);f.store_string(p.canonical);f.close();FileAccess.set_unix_permissions(protected,365)
  check(not e.write_file(old_path) and exact(old_path,p.hash),"Read-only directory allowed replacement or lost old bytes")
  FileAccess.set_unix_permissions(protected,493);DirAccess.remove_absolute(old_path);DirAccess.remove_absolute(protected)
 check(not Writer.write_exact(path,next.canonical,"0".repeat(64),Draft.MAX_BYTES).ok and exact(path,next.hash),"Invalid digest touched destination")
 check(temporary_files(folder).is_empty(),"Graceful rejection left staging files")
 # Actual locked room export uses the same helper to replace a prior valid
 # portable file, preserves exact locked digest and keeps room immutable.
 var host_client=await setup_client("Durable host")
 if not is_instance_valid(host_client):await cleanup();quit(1);return
 root.size=Vector2i(1920,1080);host_client.size=Vector2(root.size);await process_frame
 var details=await host(host_client,"Durable locked room")
 if details.is_empty():await cleanup();quit(1);return
 check(await host_export(host_client,details,path),"Actual locked room replacement failed")
 check(exact(path,details.hash) and temporary_files(folder).is_empty(),"Locked matching file replacement not exact")
 await activate(host_client);var he=host_client.scenario_editor;await button_click(named(he.room_content,"Leave"));await until(func():return not he.in_room(),"actual leave room")
 check(exact(path,details.hash),"Leaving changed exported file")
 for item in [path,big,sub+"/keep.txt"]:DirAccess.remove_absolute(item)
 DirAccess.remove_absolute(sub);DirAccess.remove_absolute(folder)
 await cleanup()
 if not failures:print("Pass: real native/TCP staged scenario export, same-content no rewrite, protected/dirty/linked/directory/oversized rejection, exact replacement and actual locked room export, three viewports")
 quit(1 if failures else 0)
