extends SceneTree
const Draft=preload("res://scenario_draft.gd")
var failures=0

func check(ok,why):
 if not ok:failures+=1;printerr(why)

# Prior implementation, intentionally unchanged for exact ordering proof.
func reference(d):
 var result=d.config.duplicate(true)
 var keys=d.terrain.keys()
 keys.sort_custom(d.ordered)
 var runs=[]
 for p in keys:
  var brush=d.terrain[p]
  if not runs.is_empty() and int(runs.back()[1])==p.y and int(runs.back()[0])+int(runs.back()[2])==p.x and runs.back()[3]==brush:runs.back()[2]+=1
  else:runs.append([p.x,p.y,1,brush])
 var nodes=[]
 keys=d.resources.keys();keys.sort_custom(d.ordered)
 for p in keys:nodes.append([p.x,p.y,d.resources[p][0],d.resources[p][1]])
 result.terrain=runs
 if d.v6():
  var surface_runs=[]
  keys=d.surfaces.keys();keys.sort_custom(d.ordered)
  for at in keys:
   var appearance=d.surfaces[at]
   if not surface_runs.is_empty() and int(surface_runs.back()[1])==at.y and int(surface_runs.back()[0])+int(surface_runs.back()[2])==at.x and surface_runs.back()[3]==appearance:surface_runs.back()[2]+=1
   else:surface_runs.append([at.x,at.y,1,appearance])
  result.surfaces=surface_runs
 result.resources=nodes
 if d.v2():
  var removed=[];keys=d.removals.keys();keys.sort_custom(d.ordered)
  for p in keys:removed.append([p.x,p.y,d.removals[p]])
  result.removals=removed
  result.sites=d.placement_rows(d.sites,false,d.v4());result.units=d.placement_rows(d.units,d.v3())
  if d.v4():
   var ready=[]
   for p in d.berths:
    for value in d.berths[p]:ready.append([value[0],value[1],p.x,p.y])
   ready.sort_custom(func(a,b):return a[0]<b[0] or a[0]==b[0] and (a[3]<b[3] or a[3]==b[3] and (a[2]<b[2] or a[2]==b[2] and a[1]<b[1])))
   result.berths=ready
 return result

func measure(d,label):
 var before=reference(d);var current=d.serialized()
 check(current==before and JSON.stringify(current).sha256_text()==JSON.stringify(before).sha256_text(),"Serialized bytes/digest differ from original "+label)
 var old=[]
 var revised=[]
 var ratios=[]
 for sample in range(7):
  var pair=[0.,0.]
  for i in ([0,1] if sample%2==0 else [1,0]):
   var start=Time.get_ticks_usec()
   for _repeat in range(3):
    if i==0:reference(d)
    else:d.serialized()
   pair[i]=(Time.get_ticks_usec()-start)/1000.
  old.append(pair[0]);revised.append(pair[1]);ratios.append(pair[1]/maxf(.001,pair[0]))
 old.sort();revised.sort();ratios.sort()
 print("DRAFT_SORT_PAIRED_MS ",label," 3 calls: ",old[3]," -> ",revised[3]," paired ratio=",ratios[3])

func run():
 var d=Draft.new()
 d.load_canonical(Draft.blank(7),448)
 # Deterministic randomized insertion order, large paint area, bounded runs.
 # Mix all four tile-indexed layers; authored placement sorting unchanged.
 for i in range(65536):
  var j=(i*32771+31991)%65536
  var p=Vector2i(j%256,j/256)
  d.terrain[p]="land" if p.x<128 else "water"
  d.surfaces[p]="grass" if p.y<128 else "snow"
  if i<2048:d.resources[p]=["food",500+i]
  if i>=2048 and i<6144:d.removals[p]="timber"
 for i in range(1024):d.sites[Vector2i(i%32+2,i/32+2)]=[i%2,"home"]
 for i in range(4096):d.units[Vector2i(i%64+2,i/64+2)]=[i%2,"worker"]
 measure(d,"colossal 448-edge, 65536 terrain + 65536 surfaces + all bounded layers")
 var first=d.serialized()
 d.begin_stroke()
 d.stamp(Vector2i(88,90),"surface-desert",1)
 check(d.finish_stroke() and d.serialized()==reference(d),"Stroke changed canonical ordering")
 check(d.undo() and d.serialized()==first,"Undo did not restore exact canonical")
 check(d.redo() and d.serialized()==reference(d),"Redo changed canonical ordering")
 # Preserve even out-of-bounds signed keys in local serialization; remote
 # validation, not the sorter, decides whether coordinates are legal.
 d.terrain[Vector2i(-2147483648,2147483647)]="land"
 d.terrain[Vector2i(2147483647,-2147483648)]="water"
 d.terrain[Vector2i(-8,-4)]="land"
 d.terrain[Vector2i(0,-4)]="water"
 check(d.serialized()==reference(d),"Signed coordinate ordering differs")
 d.terrain[Vector2(-3.5,-0.5)]="land"
 check(d.serialized()==reference(d),"Malformed fractional key coerced instead of preserving old ordering")
 # Typical localized brush patches on genuinely supported map widths.
 for spec in [[184,16],[264,128]]:
  d.load_canonical(Draft.blank(7),spec[0])
  var side:int=spec[1]
  for i in range(side*side):
   var j=(i*31+7)%(side*side)
   var p=Vector2i(4+j%side,4+j/side)
   d.terrain[p]="land" if p.x%5 else "water"
   d.surfaces[p]="grass" if p.y%5 else "snow"
  measure(d,"%d-edge %d tiles per painted layer"%[spec[0],side*side])
 # Cross both sides of the packed-sort threshold with signed tile keys.
 for count in [0,1,63,64,65,1024]:
  var layer={}
  for i in count:layer[Vector2i((i*31)%1024-512,(i*13)%64-32)]="land"
  var sorted=layer.keys();sorted.sort_custom(d.ordered)
  check(d.ordered_tiles(layer)==sorted,"Mismatched sort threshold %d"%count)
 for version in range(1,8):
  d.load_canonical(Draft.blank(version),184)
  d.terrain[Vector2i(45,2)]="land";d.terrain[Vector2i(1,20)]="water";d.terrain[Vector2i(4,2)]="land"
  d.resources[Vector2i(1,50)]=["steel",120]
  var exact=d.serialized();var raw=JSON.stringify(exact)
  check(exact==reference(d) and raw.sha256_text()==JSON.stringify(reference(d)).sha256_text(),"Version %d serialization differs"%version)
  var parsed=Draft.parse_text(raw)
  check(parsed.ok,"Version %d import parse failed"%version)
  if parsed.ok:
   var imported=Draft.new();imported.load_canonical(parsed.scenario,184)
   check(imported.serialized()==exact and JSON.stringify(imported.serialized()).sha256_text()==raw.sha256_text(),"Version %d import/hash roundtrip differs"%version)
 if not failures:print("Pass: exact native draft canonical y-major serialization, all layers/versions, signed coordinates and paint Undo/Redo")
 quit(int(failures>0))

func _init():run.call_deferred()
