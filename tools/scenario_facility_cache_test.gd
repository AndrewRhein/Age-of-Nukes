extends SceneTree
const Editor=preload("res://scenario_editor.gd")
const Draft=preload("res://scenario_draft.gd")
var failures=0

func check(ok,why):
 if not ok:failures+=1;printerr(why)

func document():
 var d=Draft.blank(7)
 for i in range(2,12):d.seats.append(Draft.default_seat(i,7))
 for i in range(Draft.MAX_SITES):
  var type="airport" if i%16==0 else "heliport" if i%16==1 else "home"
  var x=2+(i%32)*5;var y=2+(i/32)*5
  d.sites.append([i%12,type,x,y,0])
  if type!="home":d.berths.append([i%12,"airlift",x,y])
 return d

func accept(e,d,hash):
 e.model.load_canonical(d,256)
 e.validated={"hash":hash,"rev":e.model.revision}

func expected(e):
 var result=[]
 for p in e.model.sites:
  var v=e.model.sites[p]
  if v[1] in ["airport","heliport"] and v[0]<e.model.config.seats.size():
   result.append({"kind":v[1],"seat":v[0],"color":e.model.config.seats[v[0]].color,"anchor":[p.x,p.y],"occupied":e.model.berths.get(p,[]).size(),"capacity":12 if v[1]=="airport" else 1,"complete":true})
 return result

func run():
 var e=Editor.new(null)
 var d=document()
 accept(e,d,"fixture-a")
 var baseline=expected(e)
 check(baseline.size()==128 and e.facility_rows()==baseline,"Initial exact 1024-site/128-facility rows differ")
 var samples=[]
 var proof=0
 for _sample in range(7):
  var t=Time.get_ticks_usec()
  for _frame in range(600):
   proof+=e.facility_rows().size()
  samples.append((Time.get_ticks_usec()-t)/1000.0)
 samples.sort()
 print("FACILITY_CACHE_MEDIAN_MS=",samples[3]," calls=600 sites=1024 facilities=128 checksum=",proof," samples=",samples)
 check(proof==7*600*128,"Repeated reads changed rows")
 var borrowed=e.facility_rows()
 check(borrowed.is_read_only() and borrowed[0].is_read_only() and borrowed[0].anchor.is_read_only(),"Cache can be mutated through a borrowed descriptor")
 # The actual Draft edits/Undo/Redo bump revisions; update the accepted
 # stamp only after each simulated validation acknowledgement.
 var p=Vector2i(2,2)
 check(e.model.erase_berth(p,0) and not e.is_valid(),"Berth edit did not invalidate authority")
 check(e.facility_rows()==expected(e) and e.facility_rows()!=baseline,"Unvalidated berth edit kept cached occupied count")
 e.validated={"hash":"berth-edit","rev":e.model.revision}
 var edited=e.facility_rows()
 check(edited==expected(e),"Accepted berth edit stale")
 check(e.model.undo() and not e.is_valid(),"Undo kept validation")
 e.validated={"hash":"fixture-a","rev":e.model.revision}
 check(e.facility_rows()==baseline,"Undo after revalidation stale")
 check(e.model.redo() and not e.is_valid(),"Redo kept validation")
 e.validated={"hash":"berth-edit","rev":e.model.revision}
 check(e.facility_rows()==edited,"Redo after revalidation stale")
 var c=e.model.config.duplicate(true)
 c.seats[0].color=11;c.seats[11].color=0
 check(e.model.config_change(c) and not e.is_valid(),"Seat edit kept validation")
 e.validated={"hash":"seat-edit","rev":e.model.revision}
 check(e.facility_rows()==expected(e) and e.facility_rows()!=edited,"Seat color edit stale")
 check(e.model.erase_catalog(p,"site",0),"Empty berth facility erase failed")
 e.validated={"hash":"site-erase","rev":e.model.revision}
 check(e.facility_rows()==expected(e) and e.facility_rows().size()==127,"Facility erase failed to invalidate cache")
 accept(e,d,"fixture-a")
 check(e.facility_rows()==baseline,"Import after local edit history stale")
 # Same accepted draft, then painting, invalid revision, replacement and
 # same-hash Undo/revalidation all must produce exact live facility state.
 var changed=d.duplicate(true)
 changed.seats[0].color=11;changed.seats[11].color=0
 changed.berths.remove_at(0)
 changed.sites.remove_at(1)
 accept(e,changed,"fixture-b")
 check(e.facility_rows()==expected(e) and e.facility_rows()!=baseline,"Replacement kept stale seats, occupied counts or facility anchors")
 e.model.painting=true
 e.model.sites.erase(Vector2i(2,2))
 check(e.facility_rows()==expected(e),"Unvalidated painting exposed stale facilities")
 e.model.painting=false
 accept(e,d,"fixture-a")
 check(e.facility_rows()==baseline,"Restored hash at new revision kept stale rows")
 e.validated={}
 e.model.sites.clear()
 check(e.facility_rows().is_empty(),"Invalid draft exposed stale rows")
 e.free()
 if not failures:print("Pass: actual editor facility rows preserve exact descriptors, invalidation and bounded large draft workload")
 quit(int(failures>0))

func _init():run.call_deferred()
