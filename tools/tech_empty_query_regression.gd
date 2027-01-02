extends SceneTree
# The literal old matching predicate is an independent oracle. All other
# actual native Guide behavior, including group/layout/controls, is shared.
class Prior extends "res://guide.gd":
 func matches_entry(d,site,civ):
  if not offered(d,civ) or d.get("transient",false):return false
  if era_picker.selected>0 and int(d.get("age",0))!=era_picker.selected-1:return false
  var tech=d.get("tech",false)
  var building=d.get("b",false)
  match filter_picker.selected:
   1:
    if tech or building:return false
   2:
    if not tech:return false
   3:
    if not is_unique(d):return false
   4:
    if not building:return false
  var full=(name_for(d,civ)+" "+d.name+" "+name_for(site,civ)+" "+d.get("desc","")+" "+d.get("category","")).to_lower()
  for word in search.text.to_lower().split(" ",false):
   if not full.contains(word):return false
  return true
const Candidate=preload("res://guide.gd")
func _init():run.call_deferred()
func signature(g):
 var groups=[]
 for c in g.groups:
  groups.append([c.section,c.site,c.keys.duplicate(),c.caption,c.cells.duplicate(true),c.lanes,c.parents.duplicate(true)])
 var fields={}
 for k in g.detail_fields:fields[k]=[g.detail_fields[k].text,g.detail_fields[k].visible,g.detail_fields[k].get_theme_color("font_color")]
 return [g.visible_keys.duplicate(),groups,g.summary.text,g.empty.visible,g.scroll.visible,g.selected_key,g.selected_site,g.active_id,fields,g.detail_footer.text,g.locate.visible,g.locate.text,g.nav.keys().map(func(k):return g.nav[k].disabled)]
func apply(g,c):
 g.selected_nation=c[0]
 g.picker.select(c[0]);g.era_picker.select(c[1]);g.filter_picker.select(c[2]);g.search.text=c[3]
 var t=Time.get_ticks_usec();g.refresh();return Time.get_ticks_usec()-t
func median(a):
 a.sort();return a[a.size()/2]
func p95(a):
 a.sort();return a[mini(a.size()-1,ceili(a.size()*.95)-1)]
func run():
 root.size=Vector2i(1600,900)
 var db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 assert(db is Dictionary and db.has("types"))
 var a=Prior.new();root.add_child(a);a.open(db,0)
 var b=Candidate.new();root.add_child(b);b.open(db,0)
 await process_frame
 var inputs=[[0,0,0,""],[0,0,0,"  "],[0,0,0,"worker"],[0,0,0,"town center"],[1,0,0,"WORKER"],[2,0,0,"工人"],[0,0,0,"\t"],[0,0,0,"\u00a0"],[0,0,0,"nonsense"],[0,1,0,""],[0,2,1,""],[0,3,2,""],[0,0,3,""],[0,0,4,""],[0,0,0,"food  timber"]]
 for civ in db.nations.size():inputs.append([civ,0,0,""])
 for c in inputs:
  apply(a,c);apply(b,c)
  assert(signature(a)==signature(b),"Mismatch "+str(c))
  await process_frame
 for viewport in [Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]:
  root.size=viewport
  await process_frame
  for civ in db.nations.size():
   for g in [a,b]:g.picker.select(civ);g.picker.item_selected.emit(civ)
   assert(signature(a)==signature(b) and a.doctrine.text==b.doctrine.text and a.doctrine.tooltip_text==b.doctrine.tooltip_text)
   for query in ["", "worker", "WORKER", "town center", "  ", "\t", "\u00a0", "é", "不存在", ""]:
    for g in [a,b]:g.search.text=query;g.search.text_changed.emit(query)
    assert(signature(a)==signature(b))
    await process_frame
   for filter: int in range(5):
    for g in [a,b]:g.filter_picker.select(filter);g.filter_picker.item_selected.emit(filter)
    assert(signature(a)==signature(b))
    await process_frame
   for g in [a,b]:g.reset_filters()
   assert(signature(a)==signature(b))
 print("Signal parity: actual nation/search/filter/reset controls for every nation and three viewports")
 if OS.get_environment("AON_TECH_EMPTY_QUERY_BENCH")!="1":
  a.queue_free();b.queue_free();await process_frame;quit(0)
  return
 var cases=[[0,0,0,""],[0,0,0,"worker"],[0,0,0,"town center"],[0,0,0,"nonsense"],[0,0,2,""]]
 for c in cases:
  var aa=[];var bb=[]
  for i in 60:
   if i%2==0:
    aa.append(apply(a,c));bb.append(apply(b,c))
   else:
    bb.append(apply(b,c));aa.append(apply(a,c))
   assert(signature(a)==signature(b),"Mismatch timed "+str(c))
   await process_frame
  print("case ",str(c)," count ",a.visible_keys.size()," median ",median(aa)," -> ",median(bb)," p95 ",p95(aa)," -> ",p95(bb))
 a.queue_free();b.queue_free();await process_frame;quit(0)
