extends SceneTree
# Actual library UI and actual native receive(init/news) on local TCP
# fixtures. Weak references measure texture lifetime, not GPU/RSS memory.
const Snapshot=preload("res://tools/snapshot_reconcile_performance.gd")
const Library=preload("res://library.gd")
class HomeArt extends Snapshot.RecordedArt:
 func reset():pass
class KeepLibrary extends Library:
 func release_pictures_for_game():pass
class TimedLibrary extends Library:
 var release_usec=0
 func release_pictures_for_game():
  var stamp=Time.get_ticks_usec()
  super.release_pictures_for_game()
  release_usec=Time.get_ticks_usec()-stamp

var failures=0
var source_pictures={}
func check(value,why):
 if not value:failures+=1;printerr("LIBRARY GAME ENTRY QA: "+why)

func fallbacks(game,lib):
 # Generated nation atlases are not required by this check. Equal
 # fallback atlas placeholders isolate actual checked-in WebP thumbnails.
 for m in lib.models:
  for u in m.uses:game.vis.textures[u.get("shared","shared")]=null

func weak_pictures(lib):
 var result={}
 for id in lib.pictures:
  if lib.pictures[id]!=null:result[id]=weakref(lib.pictures[id])
 return result

func live(refs):
 var n=0
 for id in refs:
  if refs[id].get_ref()!=null:n+=1
 return n

func missing(lib):
 return lib.pictures.keys().filter(func(id):return lib.pictures[id]==null)

func digest(data):
 var hash=HashingContext.new()
 hash.start(HashingContext.HASH_SHA256)
 hash.update(data)
 return hash.finish()

func display(lib):
 var rows=[]
 for i in lib.list.item_count:
  var icon=lib.list.get_item_icon(i)
  rows.append([lib.shown[i].id,lib.list.get_item_text(i),lib.list.get_item_tooltip(i),lib.list.get_item_custom_fg_color(i),icon.get_size() if icon else Vector2.ZERO])
 var pictures=[]
 for id in lib.pictures:
  var tex=lib.pictures[id]
  if tex!=null:
   if not source_pictures.has(id):
    var image=Image.new()
    check(image.load_webp_from_buffer(FileAccess.get_file_as_bytes("res://data/library/%s.pic"%id))==OK,"decode "+id)
    source_pictures[id]=[image.get_size(),digest(image.get_data())]
   check(tex.get_size()==Vector2(source_pictures[id][0]),"picture dimensions "+id)
   var readback=tex.get_image()
   if readback!=null and not readback.is_empty():check(digest(readback.get_data())==source_pictures[id][1],"picture pixels "+id)
   pictures.append([id,source_pictures[id]])
 return [rows,lib.chosen,lib.list.get_selected_items(),pictures]

func settle():
 await process_frame
 await process_frame

func sample(fixture,keep):
 var game=Snapshot.SnapshotGame.new()
 root.add_child(game)
 game.page="home";game.size=Vector2(1280,720)
 game.vis=Snapshot.RecordedArt.new()
 game.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 var lib=KeepLibrary.new() if keep else TimedLibrary.new()
 game.library=lib
 game.add_child(lib)
 fallbacks(game,lib)
 lib.open()
 await settle()
 var refs=weak_pictures(lib)
 var old_missing=missing(lib)
 check(refs.size()>0 and old_missing.size()>0,"actual pictures and missing markers")
 var before=display(lib)
 lib.release_pictures_for_game()
 check(live(refs)==refs.size(),"visible library retains pictures")
 lib.close()
 await settle()
 check(live(refs)==refs.size(),"ordinary close retains warm pictures")
 lib.open()
 await settle()
 for id in refs:check(is_same(refs[id].get_ref(),lib.pictures[id]),"warm reopen identity "+id)
 lib.close()
 await settle()
 var stamp=Time.get_ticks_usec()
 game.setup_fixture(fixture.init,fixture.news)
 var game_usec=Time.get_ticks_usec()-stamp
 await settle()
 check(game.page=="game","native initial receive enters game")
 var retained=live(refs)
 check(retained==(refs.size() if keep else 0),"game-entry weak reference lifetime")
 check(missing(lib)==old_missing,"ordered missing-file markers retained")
 var state=game.result().duplicate(true)
 var release_usec=0 if keep else lib.release_usec
 game.vis=HomeArt.new()
 game.home()
 check(game.page=="home","actual native match return to home")
 fallbacks(game,lib)
 stamp=Time.get_ticks_usec()
 lib.open()
 var reopen_usec=Time.get_ticks_usec()-stamp
 await settle()
 check(display(lib)==before,"exact library rows/selection/decoded picture contents on post-game reopen")
 check(missing(lib)==old_missing,"missing markers unchanged on reopen")
 check(live(refs)==retained,"no resurrection of released textures")
 check(weak_pictures(lib).size()==refs.size(),"all pictures available again")
 print(JSON.stringify({"map":fixture.init.n,"keep":keep,"pictures":refs.size(),"missing":old_missing.size(),"retained":retained,"gameUsec":game_usec,"releaseUsec":release_usec,"reopenUsec":reopen_usec}))
 lib.close()
 game.dispose()
 await settle()
 return [state,before]

func _initialize():call_deferred("run")
func run():
 var dir=OS.get_environment("AON_MINIMAP_FIXTURE_DIR")
 for size in ["small","colossal"]:
  var fixture=JSON.parse_string(FileAccess.get_file_as_string(dir.path_join(size+".json")))
  check(fixture is Dictionary,"actual fixture "+size)
  if not fixture is Dictionary:continue
  for r in 3:
   var pair=[]
   for keep in ([true,false] if r%2==0 else [false,true]):pair.append(await sample(fixture,keep))
   check(pair[0]==pair[1],"exact native presentation and library state "+size)
 if failures==0:print("Library native match-entry lifetime QA passed.")
 quit(0 if failures==0 else 1)
