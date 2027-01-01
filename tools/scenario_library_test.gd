extends SceneTree
const Library=preload("res://scenario_library.gd")

var failures=0
var opened=[]
var closes=0
var panel
var host
var folder=""

func check(ok,why):
 if not ok:failures+=1;printerr(why)

func content(title:String,version=1)->String:
 return JSON.stringify({"format":"age-of-nukes-scenario","version":version,"name":title,"template":{"map":"sapphire-coast","size":"small","seed":0},"seats":[{},{}],"rules":{},"terrain":[[1,1,2,"land"]],"resources":[[1,1,"food",120]]},"",false)

func write(name:String,raw:String):
 var f=FileAccess.open(folder.path_join(name),FileAccess.WRITE)
 if f==null:check(false,"Could not write test fixture");return
 f.store_string(raw);f.close()

func valid_file(slug:String,raw:String,full=false)->String:
 var name=slug+"-"+(raw.sha256_text() if full else raw.sha256_text().left(16))+".json"
 write(name,raw)
 return name

func choose(name:String):
 for i in panel.rows.size():
  if panel.rows[i].name==name:
   panel.list.select(i)
   panel.list.item_selected.emit(i)
   return
 check(false,"Missing fixture filename "+name)

func query(value:String):
 panel.search.text=value
 panel.search.text_changed.emit(value)

func frames():
 await process_frame
 await process_frame

func inspect(width:int,height:int):
 host.size=Vector2(width,height)
 await frames()
 var bounds=Rect2(Vector2.ZERO,Vector2(width,height))
 check(bounds.encloses(panel.panel.get_global_rect()),"Modal overflows %dx%d: %s"%[width,height,panel.panel.get_global_rect()])
 for control in [panel.search,panel.list,panel.details,panel.open_button,panel.delete_button,panel.refresh_button,panel.close_button,panel.status]:
  check(panel.panel.get_global_rect().encloses(control.get_global_rect()),"Control outside modal: "+str(control.get_global_rect()))

func run():
 folder="user://scenario-library-test-"+str(Time.get_ticks_usec())
 check(DirAccess.make_dir_recursive_absolute(folder)==OK,"Create isolated fixture folder")
 var raw=content("Long saved town with an exact digest and a readable title")
 var a=valid_file("town",raw)
 var b=valid_file("other",content("Other town"),true)
 var v2=valid_file("advanced",content("Advanced town",2))
 var v3=valid_file("roster",content("Roster town",3))
 var v4=valid_file("facilities",content("Facilities town",4))
 var v5=valid_file("regions",content("Named region town",5))
 var v6=valid_file("surfaces",content("Surface town",6))
 var v7=valid_file("events",content("Event town",7))
 var unknown=valid_file("future",content("Future town",99))
 var bad="bad-"+"0".repeat(16)+".json";write(bad,content("Bad digest"))
 var unsupported=valid_file("wrong","{\"format\":\"unsupported\"}")
 var oversized=valid_file("oversized","x".repeat(Library.MAX_BYTES+1))
 write("arbitrary.json",raw)
 var directory=DirAccess.open(folder)
 var link_name="linked-"+raw.sha256_text().left(16)+".json"
 var linked=directory.create_link(ProjectSettings.globalize_path(folder.path_join(a)),ProjectSettings.globalize_path(folder.path_join(link_name)))==OK
 host=Control.new();root.add_child(host);host.size=Vector2(1024,600)
 panel=Library.new()
 host.add_child(panel)
 panel.open_requested.connect(func(text,hash):opened.append([text,hash]))
 panel.closed.connect(func():closes+=1)
 # No implicit filesystem work on ready, and only a narrow fixture dir
 # is accepted in unit tests. The production path remains app-owned.
 check(panel.rows.is_empty(),"Ready implicitly scanned local files")
 check(not panel.setup("user://other") and not panel.setup("/tmp"),"Accepted arbitrary directory")
 check(panel.setup(folder),"Could not open scoped fixture library")
 check(panel.rows.size()==12 and panel.catalog_rows.size()==12 and not panel.rows.any(func(r):return r.name=="arbitrary.json" or r.name==link_name),"Unmanaged or symlink file listed")
 if linked:check(not panel._read(link_name).ok,"Symlink read permitted")
 choose(a)
 check(not panel.open_button.disabled and not panel.delete_button.disabled and panel.selected.hash==raw.sha256_text(),"Valid hash unavailable")
 check("Players: 2" in panel.details.text and "Terrain runs: 1" in panel.details.text and raw.sha256_text().left(32) in panel.details.text,"Missing selected metadata")
 await inspect(1024,600)
 await inspect(1366,768)
 await inspect(1920,1080)
 # Filter the existing bounded index only. Hidden rows must immediately
 # lose their actions; Enter may inspect the first result but never opens it.
 query("TOWN")
 check(panel.rows.size()==1 and panel.rows[0].name==a and panel.selected.hash==raw.sha256_text(),"Exact visible selection did not survive its filter")
 query("OtHeR")
 check(panel.rows.size()==1 and panel.rows[0].name==b and panel.selected.is_empty() and panel.open_button.disabled and panel.delete_button.disabled,"Filtered-out selection remained actionable")
 panel.search.text_submitted.emit(panel.search.text)
 check(panel.selected.name==b and panel.selected.hash==content("Other town").sha256_text() and opened.is_empty() and panel.visible,"Enter did not safely inspect the single match")
 query("other "+content("Other town").sha256_text())
 check(panel.rows.size()==1 and panel.rows[0].name==b and panel.selected.hash==content("Other town").sha256_text(),"Multiword exact digest search or selection failed")
 var date=panel.rows[0].timestamp.left(10)
 query("OTHER "+date)
 check(panel.rows.size()==1 and panel.rows[0].name==b,"Modified date/name search failed")
 for term in ["../","ARBITRARY.JSON","no such saved file"]:
  query(term)
  panel.search.text_submitted.emit(term)
  check(panel.rows.is_empty() and panel.selected.is_empty() and panel.open_button.disabled and panel.delete_button.disabled and "No saved files match" in panel.status.text and opened.is_empty(),"Unsafe/no-match query became actionable")
 query("")
 panel.list.grab_focus()
 var find_key=InputEventKey.new();find_key.keycode=KEY_F;find_key.ctrl_pressed=true;find_key.pressed=true
 panel._unhandled_key_input(find_key)
 check(panel.search.has_focus(),"Ctrl+F did not focus library search")
 check(panel.rows.size()==12 and panel.catalog_rows.size()==12 and panel.selected.is_empty(),"Clearing search changed the catalog or restored a hidden action")
 choose(b)
 check(panel.selected.hash==content("Other town").sha256_text(),"Full hash filename rejected")
 for filename in [v2,v3,v4,v5,v6,v7]:
  choose(filename);check(not panel.open_button.disabled and "Format version:" in panel.details.text,"Supported scenario version rejected by library")
 for bad_name in [bad,unsupported,oversized,unknown]:
  choose(bad_name)
  check(panel.open_button.disabled and panel.delete_button.disabled and panel.selected.is_empty(),"Unsafe or invalid file became actionable")
 choose(a)
 query("town")
 write(a,content("Changed after selection"))
 query("TOWN "+raw.sha256_text().left(16))
 check(panel.selected.get("hash","")==raw.sha256_text(),"Filtering reread or retargeted a still-visible exact selection")
 panel.open_button.pressed.emit()
 check(opened.is_empty() and panel.visible and "changed" in panel.status.text,"Stale opened file passed")
 write(a,raw);panel.refresh()
 choose(a);panel.delete_button.pressed.emit()
 query("other")
 panel.confirmation.confirmed.emit()
 check(panel.pending_delete.is_empty() and panel.selected.is_empty() and FileAccess.file_exists(folder.path_join(a)) and FileAccess.file_exists(folder.path_join(b)),"Filter left a stale deletion or retargeted its row")
 query("")
 choose(a);panel.delete_button.pressed.emit()
 check(panel.confirmation.visible and panel.pending_delete.name==a and FileAccess.file_exists(folder.path_join(a)),"Deletion happened before confirmation")
 panel.confirmation.canceled.emit()
 check(panel.pending_delete.is_empty() and FileAccess.file_exists(folder.path_join(a)),"Cancel deleted file")
 choose(a);panel.delete_button.pressed.emit();write(a,content("External edit while confirming"))
 panel.confirmation.confirmed.emit()
 check(FileAccess.file_exists(folder.path_join(a)) and "changed" in panel.status.text,"Stale confirmation deleted modified file")
 write(a,raw);panel.refresh();choose(a);panel.delete_button.pressed.emit()
 panel.refresh();panel.confirmation.confirmed.emit()
 check(FileAccess.file_exists(folder.path_join(a)),"Refresh left stale confirmation active")
 choose(a);panel.delete_button.pressed.emit();panel.confirmation.confirmed.emit()
 check(not FileAccess.file_exists(folder.path_join(a)) and FileAccess.file_exists(folder.path_join(b)) and opened.is_empty(),"Confirmed deletion removed wrong file or did not delete")
 choose(b);panel.open_button.pressed.emit()
 check(opened==[[content("Other town"),content("Other town").sha256_text()]] and not panel.visible and closes==1,"Open emitted wrong data/hash or did not close")
 # Never scan beyond the bounded catalog. Only our own fixture is modified.
 for i in 140:
  valid_file("fixture-%03d"%i,content("Fixture %d"%i))
 panel.setup(folder)
 check(panel.rows.size()==Library.MAX_ROWS and panel.catalog_rows.size()==Library.MAX_ROWS and "omitted" in panel.status.text,"Unbounded library list")
 query("fixture")
 check(panel.rows.size()>0 and panel.rows.size()<=Library.MAX_ROWS and panel.catalog_rows.size()==Library.MAX_ROWS and "omitted" in panel.status.text and panel.rows.all(func(r):return r.name.begins_with("fixture-")),"Search expanded or misreported the bounded index")
 query("not a fixture")
 check(panel.rows.is_empty() and panel.open_button.disabled and panel.delete_button.disabled and "No saved files match" in panel.status.text and "omitted" in panel.status.text,"Capped no-match state is misleading")
 panel.close_button.pressed.emit()
 check(not panel.visible and closes==2,"Close did not signal")
 # Production shipped geography is protected and searchable without reading
 # local contents. The packaged selection always stays read-only.
 check(panel.setup(Library.FOLDER),"Could not open production packaged list")
 query("packaged")
 check(panel.rows.filter(func(row):return row.get("bundled",false)).size()==Library.BUNDLED.size(),"Filtering hid protected packaged maps")
 query("Caribbean 12")
 check(panel.rows.any(func(row):return row.name=="caribbean-12" and row.get("bundled",false)),"Packaged name and seat filter missed Caribbean")
 choose("caribbean-12")
 var bundled_hash=panel.selected.get("hash","")
 check(bundled_hash.length()==64 and not panel.open_button.disabled and panel.delete_button.disabled and panel.selected.get("bundled",false),"Packaged digest or read-only action changed")
 query("West Asia 4")
 check(panel.selected.is_empty() and panel.open_button.disabled and panel.delete_button.disabled and panel.rows.any(func(row):return row.name=="west-asia-4"),"Hidden packaged selection retained an action")
 query("Caribbean 12")
 check(panel.selected.is_empty() and panel.open_button.disabled and opened.size()==1,"Reappearing packaged entry automatically reopened")
 panel.close_button.pressed.emit()
 check(not panel.visible and closes==3,"Packaged list close did not signal")
 host.queue_free()
 await frames()
 # Clean only the directory created by this test, including the link itself.
 directory=DirAccess.open(folder)
 for file in directory.get_files():directory.remove(file)
 if linked and directory.is_link(link_name):directory.remove(link_name)
 DirAccess.remove_absolute(folder)
 if not failures:print("Pass: native scenario library search/focus/Enter, bounded exact files, metadata, symlink/size rejection, filtered/stale open/delete/cancel/refresh, protected packaged geography, V1–V7 and three viewports")
 quit(int(failures>0))

func _init():run.call_deferred()
