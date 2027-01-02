extends SceneTree
const Assign=preload("res://idle_assignment.gd")
class Host extends RefCounted:
 var units={}
 var session={"seat":0,"idleAssignment":true,"online":false}
 var economy=true
 func economy_needs_allowed():return economy
class Desk extends RefCounted:
 var page=Assign.PAGE
var failures=0

func check(ok,why):
 if not ok:failures+=1;printerr(why)

func row(id,seat=0,job="idle",hp=100):
 var u=[];u.resize(32)
 u[0]=id;u[1]="worker";u[2]=seat;u[7]=hp;u[15]=job;u[21]=0;u[24]=[];u[25]=0;u[30]=[];u[31]=""
 return u

func measure(a,label):
 var old=[]
 var revised=[]
 var ratios=[]
 var counts=[0,0]
 for sample in range(7):
  var pair=[0.,0.]
  for i in ([0,1] if sample%2==0 else [1,0]):
   var start=Time.get_ticks_usec()
   for _frame in range(120):
    counts[i]+=a.crew().size() if i==0 else a.crew_count()
   pair[i]=(Time.get_ticks_usec()-start)/1000.
  old.append(pair[0]);revised.append(pair[1]);ratios.append(pair[1]/maxf(.001,pair[0]))
 check(counts[0]==counts[1],"Count checksum differs")
 old.sort();revised.sort();ratios.sort()
 print("IDLE_CREW_MEDIAN_MS ",label," 120 redraws ",old[3]," -> ",revised[3]," paired ratio=",ratios[3]," checksum=",counts)

func run():
 var host=Host.new();var desk=Desk.new();var a=Assign.new(host,desk);a.opened()
 for i in range(3000):
  var id=(i*7919+37)%3000+1
  var u=row(id,0 if id<=2000 else id%12)
  if id>2000 and id%2:u[15]="gather"
  if id>2000 and id%3==0:u[1]="home"
  host.units[id]=u
 check(a.crew_count()==a.crew().size(),"Initial large count differs")
 measure(a,"3k visible rows, 2k+ own idle")
 var original=a.crew()
 check(original[0]==1,"Fixture sorted first worker wrong")
 # Same dictionary is deliberately mutated between reads, so a stale
 # snapshot-identity cache cannot hide eligibility changes.
 host.units.erase(1);host.units[2][7]=0;host.units[3][2]=1;host.units[4][15]="build";host.units[5][24].append(1)
 check(a.crew_count()==a.crew().size() and a.crew()[0]==6 and a.crew().size()==original.size()-5,"Removal/death/foreign/busy/carry changes stale")
 host.units[9][1]="home";host.units[10][31]="Route blocked";host.units[11]=[1];host.units[12]=null
 check(a.crew_count()==a.crew().size(),"Mixed malformed/busy count differs")
 host.session.seat=1;check(a.crew_count()==0 and a.crew().is_empty(),"Foreign seat count leaked")
 host.session.seat=0;host.session.online=true;check(a.crew_count()==0,"Online disabled count leaked")
 host.session.online=false;host.session.scenarioHash="x";check(a.crew_count()==0,"Scenario disabled count leaked")
 host.session.erase("scenarioHash");host.economy=false;check(a.crew_count()==0,"Unavailable economy count leaked")
 host.economy=true;check(a.crew_count()==a.crew().size(),"Restored availability stale")
 for id in host.units:
  if host.units[id] is Array and host.units[id].size()>=32 and id>300:host.units[id][15]="gather"
 measure(a,"3k visible rows, fewer than 300 idle")
 for id in host.units:
  if host.units[id] is Array and host.units[id].size()>=32:host.units[id][15]="gather"
 measure(a,"3k visible rows, zero idle")
 host.units.clear();check(a.crew_count()==0,"Empty units not empty")
 if not failures:print("Pass: exact display-only idle crew count, large row fixture, all fresh eligibility and disabled cases")
 quit(int(failures>0))
func _init():run.call_deferred()
