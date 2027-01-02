extends SceneTree
# The selection metadata and full digest are authoritative only for the
# exact bytes just selected. Every action must freshly read and verify.
const Library=preload("res://scenario_library.gd")
class AuditLibrary extends Library:
 var metadata_reads=0
 var byte_reads=0
 func _read(name:String)->Dictionary:
  metadata_reads+=1
  return super._read(name)
 func _read_bytes(name:String)->Dictionary:
  byte_reads+=1
  return super._read_bytes(name)

var panel
var opened=[]
var failures=0
var folder=""
var name=""
var raw=""
func check(ok,why):
 if not ok:failures+=1;printerr("Scenario recheck: "+why)

func choose(key):
 for i in panel.rows.size():
  if panel.rows[i].name==key:
   panel.list.select(i)
   panel.list.item_selected.emit(i)
   return
 check(false,"Missing selected row "+key)

func write(bytes):
 var f=FileAccess.open(folder.path_join(name),FileAccess.WRITE)
 if f==null:check(false,"Could not write own fixture");return
 f.store_buffer(bytes)
 f.close()

func open_exact(key,text):
 panel.show()
 var metadata=panel.metadata_reads
 var reads=panel.byte_reads
 choose(key)
 check(panel.metadata_reads==metadata+1 and panel.byte_reads==reads+1,"Selection parsed and read exactly once")
 check(panel.selected.get("hash","")==text.sha256_text(),"Selected exact full digest")
 opened.clear()
 metadata=panel.metadata_reads;reads=panel.byte_reads
 panel._open_selected()
 check(opened==[[text,text.sha256_text()]] and not panel.visible,"Open emitted exact newly read bytes/hash and closed")
 check(panel.metadata_reads==metadata and panel.byte_reads==reads+1,"Open verified freshly without redundant parse")

func reset_local():
 write(raw.to_utf8_buffer())
 panel.show();panel.refresh();choose(name)
 opened.clear()

func stale_open(why):
 panel._open_selected()
 check(opened.is_empty() and panel.visible and panel.status.text=="Saved file changed or disappeared. Select it again.",why)

func run():
 var holder=Control.new();root.add_child(holder)
 panel=AuditLibrary.new();holder.add_child(panel)
 panel.open_requested.connect(func(text,digest):opened.append([text,digest]))
 # Actual fixed packaged files, without enumerating any user's real saves.
 for key in ["caribbean-12","gaul-12"]:
  var content=FileAccess.get_file_as_string(Library.BUNDLED[key].path)
  if content.is_empty():check(false,"Missing packaged fixture "+key);continue
  panel.rows=[{"name":key,"bundled":true}]
  panel.list.clear();panel.list.add_item(key)
  open_exact(key,content)
  check(panel.delete_button.disabled,"Packaged map is read-only")
 folder="user://scenario-library-test-"+str(Time.get_ticks_usec())
 check(DirAccess.make_dir_recursive_absolute(folder)==OK,"Create isolated fixture directory")
 var parsed=JSON.parse_string(FileAccess.get_file_as_string(Library.BUNDLED["caribbean-12"].path))
 # The same production scenario document, with legal whitespace. No
 # generated terrain, extra content or backend validation assumptions.
 for n in range(1,9):
  var text=JSON.stringify(parsed," ".repeat(n),false)
  if text.to_utf8_buffer().size()<=Library.MAX_BYTES:raw=text
 check(raw.to_utf8_buffer().size()>300000 and JSON.parse_string(raw)==parsed,"Large exact-semantic portable scenario")
 name="large-"+raw.sha256_text().left(16)+".json"
 write(raw.to_utf8_buffer())
 check(panel.setup(folder),"Open scoped library")
 open_exact(name,raw)
 reset_local()
 var changed=raw.to_utf8_buffer()
 changed[5]^=1
 write(changed)
 stale_open("Same-size external edit rejected")
 reset_local()
 # Simulate a stale full digest with the same saved filename prefix.
 var digest=raw.sha256_text()
 panel.selected.hash=digest.left(16)+"0".repeat(48)
 if panel.selected.hash==digest:panel.selected.hash=digest.left(16)+"1".repeat(48)
 stale_open("Full digest, not merely filename prefix, checked")
 reset_local()
 write(PackedByteArray([1]))
 stale_open("Truncated file rejected")
 reset_local()
 var oversized=PackedByteArray();oversized.resize(Library.MAX_BYTES+1)
 write(oversized)
 stale_open("Oversized file rejected")
 reset_local()
 var malformed=raw.to_utf8_buffer();malformed[0]=255
 write(malformed)
 # Godot may report the expected invalid UTF-8 replacement diagnostic.
 # The product must reject the failed byte round trip.
 stale_open("Invalid UTF-8 rejected")
 reset_local()
 var dir=DirAccess.open(folder)
 var target="test-link-target.json"
 var file=FileAccess.open(folder.path_join(target),FileAccess.WRITE)
 file.store_string(raw);file.close()
 check(dir.remove(name)==OK,"Replace own regular fixture")
 var linked=dir.create_link(ProjectSettings.globalize_path(folder.path_join(target)),ProjectSettings.globalize_path(folder.path_join(name)))==OK
 if linked:
  stale_open("Symlink replacement after selection rejected")
  dir.remove(name)
 reset_local()
 dir.remove(target)
 var metadata=panel.metadata_reads
 var reads=panel.byte_reads
 panel._ask_delete()
 check(panel.pending_delete.get("name","")==name and panel.confirmation.visible and panel.metadata_reads==metadata+1 and panel.byte_reads==reads+1,"Delete prompt still freshly parses metadata")
 check(panel.confirmation.dialog_text=="Delete this local saved copy?\n"+str(parsed.name).left(72)+"\nThe current editor draft will not be changed.","Exact delete prompt text")
 write(raw.to_utf8_buffer()+PackedByteArray([32]))
 panel._confirm_delete()
 check(dir.file_exists(name) and panel.status.text=="Saved file changed or disappeared. Select it again.","Stale delete confirmation rejected")
 reset_local()
 panel._ask_delete()
 metadata=panel.metadata_reads;reads=panel.byte_reads
 panel._confirm_delete()
 check(not dir.file_exists(name) and panel.status.text=="Deleted the selected local saved copy.","Verified unchanged file deleted")
 check(panel.metadata_reads==metadata and panel.byte_reads==reads+1,"Confirmation freshly verified without redundant parse")
 var invalid=JSON.stringify({"format":"age-of-nukes-scenario","version":999,"name":"Not supported","template":{},"seats":[],"terrain":[],"resources":[]})
 name="invalid-"+invalid.sha256_text()+".json"
 write(invalid.to_utf8_buffer())
 panel.refresh();choose(name)
 check(panel.selected.is_empty() and panel.open_button.disabled and panel.delete_button.disabled,"Matching digest but invalid metadata cannot become actionable")
 check(panel._read(name)=={"ok":false,"error":"Not a supported scenario document."},"Original metadata error retained")
 dir.remove(name)
 holder.queue_free()
 await process_frame
 DirAccess.remove_absolute(folder)
 if failures==0:print("Pass: exact scenario recheck, bundled/large local bytes, fresh full hash/path/size/UTF checks, original metadata and stale delete semantics")
 quit(int(failures>0))
func _init():run.call_deferred()
