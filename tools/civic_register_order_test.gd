extends SceneTree
const Sites=preload("res://civic_sites.gd")
var failures=0
func check(ok,why):
 if not ok:failures+=1;printerr(why)
func row(id,k,seat,unfinished=false,work=0,waiting=false,install=false):
 var u=[];u.resize(38)
 u[0]=id;u[1]=k;u[2]=seat;u[7]=100;u[9]=10 if unfinished else 0;u[18]=[["worker",0 if waiting else 20]] if work else [];u[31]="Route blocked" if waiting else "";u[34]={"district":{"left":25,"kind":"districtHousing"}} if install else {};u[37]=unfinished
 return u
# Original collector, including comparator and exact group/totals semantics.
func reference(units,seat,types,which=0):
 var groups={}
 var total={"count":0,"ready":0,"unfinished":0,"jobs":0,"installs":0,"waiting":0}
 for r in units.values():
  if not Sites.valid(r,seat,types):continue
  var f=Sites.facts(r)
  total.count+=1;total.ready+=int(f.ready);total.unfinished+=int(f.unfinished)
  total.jobs+=f.jobs;total.installs+=int(not f.installation.is_empty());total.waiting+=int(f.waiting)
  if not Sites.eligible(f,which):continue
  var key=r[1]
  if not groups.has(key):groups[key]={"kind":key,"rows":[],"ready":0,"unfinished":0,"jobs":0,"installs":0,"waiting":0}
  var group=groups[key];group.rows.append(r)
  group.ready+=int(f.ready);group.unfinished+=int(f.unfinished);group.jobs+=f.jobs
  group.installs+=int(not f.installation.is_empty());group.waiting+=int(f.waiting)
 var ordered=[]
 for key in Sites.KINDS:
  if groups.has(key):
   groups[key].rows.sort_custom(func(a,b):return int(a[0])<int(b[0]))
   ordered.append(groups[key])
 return {"total":total,"groups":ordered,"by_kind":groups}

func fixture(random_order=false):
 var units={}
 for i in 3000:
  var id=(i*7919+37)%3000+1 if random_order else i+1
  if id<=1000:
   # Dense large city: many houses and fields, smaller other groups.
   var k="home" if id%4==0 else "field" if id%4==1 else Sites.KINDS[id%Sites.KINDS.size()]
   units[id]=row(id,k,0,id%7==0,int(id%11==0),id%15==0,id%17==0)
  else:units[id]=row(id,"worker" if id%2 else "home",1+id%11)
 return units
func measure(units,types,label):
 for filter in 4:check(Sites.collect(units,0,types,filter)==reference(units,0,types,filter),"Exact collector differs "+label+":"+str(filter))
 var old=[];var revised=[];var ratios=[];var checksums=[0,0]
 for sample in range(7):
  var pair=[0.,0.]
  for i in ([0,1] if sample%2==0 else [1,0]):
   var start=Time.get_ticks_usec()
   for _frame in range(50):
    var data=reference(units,0,types) if i==0 else Sites.collect(units,0,types)
    checksums[i]+=data.total.count
   pair[i]=(Time.get_ticks_usec()-start)/1000.
  old.append(pair[0]);revised.append(pair[1]);ratios.append(pair[1]/maxf(.001,pair[0]))
 check(checksums[0]==checksums[1],"Timed count mismatch")
 old.sort();revised.sort();ratios.sort()
 print("CIVIC_REGISTER_MEDIAN_MS ",label," 50 snapshots ",old[3]," -> ",revised[3]," ratio=",ratios[3]," checksum=",checksums)
func run():
 var types=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json")).types
 var units=fixture()
 measure(units,types,"3000 rows, 1000 ordered own sites")
 var randomized=fixture(true);measure(randomized,types,"3000 rows, 1000 reordered own sites")
 # Equal integer IDs (even differing numeric type) use original comparator;
 # preserve the exact tie behavior, not merely the aggregate totals.
 randomized[9001]=row(1.0,"field",0,true,1,true,true)
 randomized[9002]=row(1,"field",0,false,0,false,false)
 randomized[9003]=[1]
 randomized[9004]=null
 randomized[9005]=row(9005,"home",1)
 randomized[9006]=row(9006,"worker",0)
 for filter in 4:check(Sites.collect(randomized,0,types,filter)==reference(randomized,0,types,filter),"Duplicate/malformed/foreign/cross-group parity "+str(filter))
 if not failures:print("Pass: exact civic register order/totals/filters, sorted/reordered/duplicate/malformed/foreign native rows")
 quit(int(failures>0))
func _init():run.call_deferred()
