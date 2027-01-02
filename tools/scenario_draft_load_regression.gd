extends SceneTree
# Independent reference expansion retains the original per-cell conversion
# and insertion order. No baseline checkout needed.
const Draft=preload("res://scenario_draft.gd")
var failures=0
func check(ok,why):
 if not ok:failures+=1;printerr("Draft load: "+why)

func original_layer(rows):
 var result={}
 for row in rows:
  for x in range(int(row[0]),int(row[0])+int(row[2])):result[Vector2i(x,int(row[1]))]=str(row[3])
 return result

func exercise(label,doc,n):
 var original=doc.duplicate(true)
 var expected_terrain=original_layer(doc.terrain)
 var expected_surfaces=original_layer(doc.get("surfaces",[]))
 var d=Draft.new()
 var revision=d.revision
 d.load_canonical(doc,n)
 check(d.terrain==expected_terrain and d.terrain.keys()==expected_terrain.keys(),label+" exact terrain and insertion order")
 check(d.surfaces==expected_surfaces and d.surfaces.keys()==expected_surfaces.keys(),label+" exact appearance and insertion order")
 check(doc==original and d.revision==revision+1 and d.n==n and d.past.is_empty() and d.future.is_empty() and not d.painting,label+" unchanged input and load state")
 var saved=d.serialized()
 # The source remains independently owned, including mutable metadata and
 # geometry row arrays. No deep-copy/alias behavior may change.
 doc.name="Edited source"
 doc.template.seed=999
 doc.seats[0].team=6
 if not doc.terrain.is_empty():doc.terrain[0].append("source mutation")
 if not doc.get("surfaces",[]).is_empty():doc.surfaces[0].append("source mutation")
 check(d.serialized()==saved,label+" source mutations do not affect loaded draft")
 # Metadata-only whole-document replacement uses load_canonical with
 # reset_history=false and the normal authoritative undo/redo path.
 var next=saved.duplicate(true);next.name="Changed "+label
 check(d.replace_document(next,n) and d.past.size()==1 and d.future.is_empty(),label+" replace document and one history entry")
 check(d.serialized()==next,label+" exact replacement serialization")
 check(d.undo() and d.serialized()==saved and d.future.size()==1,label+" exact undo")
 check(d.redo() and d.serialized()==next and d.past.size()==1,label+" exact redo")
 var past=d.past.duplicate(true);var future=d.future.duplicate(true)
 d.load_canonical(original,n,false)
 check(d.serialized()==saved and d.past==past and d.future==future,label+" non-reset load keeps history")
 d.load_canonical(original,n)
 check(d.serialized()==saved and d.past.is_empty() and d.future.is_empty(),label+" reset load clears history")
 # Output mutation must not alias the loaded metadata or geometry.
 var exported=d.serialized()
 exported.name="Edited output";exported.template.seed=123
 if not exported.terrain.is_empty():exported.terrain[0].append("output mutation")
 if not exported.get("surfaces",[]).is_empty():exported.surfaces[0].append("output mutation")
 check(d.serialized()==saved,label+" output mutations do not affect loaded draft")

func _initialize():call_deferred("run")
func run():
 for key in ["caribbean-12","gaul-12"]:
  var doc=JSON.parse_string(FileAccess.get_file_as_string("res://data/"+key+".json"))
  check(doc is Dictionary,"actual packaged map "+key)
  if doc is Dictionary:exercise(key,doc,448)
 var full=JSON.parse_string(FileAccess.get_file_as_string("res://data/caribbean-12.json"))
 full.version=6
 full.surfaces=[]
 # V6 appearance is independent of gameplay terrain. Whole valid raster
 # rows, no overlapping spans, all four existing material IDs.
 for y in 448:full.surfaces.append([0,y,448,Draft.SURFACES[y%4]])
 exercise("V6 full appearance",full,448)
 for version in range(1,8):
  var doc=Draft.blank(version)
  doc.terrain=[[2.0,7.0,4.0,"land"],[0,0,1,"water"],[2,8,2,"deep-water"],[4,8,1,"land"]]
  if version>=6:doc.surfaces=[[2,7,4,"grass"],[4,8,2,"desert"],[0,0,1,"snow"]]
  exercise("V%d"%version,doc,184)
 # The canonical service rejects empty/negative-length rows; direct native
 # legacy/malformed callers previously performed no cell conversion on
 # these, including absent brush fields. Preserve that no-op behavior.
 var malformed=Draft.blank(6)
 malformed.terrain=[[5,2,0],[5,2,-1],[4,2,3,"land"],[5,2,1,"water"]]
 malformed.surfaces=[[8,4,0],[8,4,-2],[7,4,3,"grass"],[8,4,1,"snow"]]
 exercise("direct malformed empty/overlap rows",malformed,184)
 if failures==0:print("Pass: native canonical terrain/appearance loading, exact row order, V1–V7, packaged maps, full V6 layer, input/output ownership and document history")
 quit(int(failures>0))
