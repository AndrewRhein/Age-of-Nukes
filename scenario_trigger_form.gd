extends RefCounted
# Immediate local form diagnostics only. The authoritative V2 parser/hash is
# engine/scenario_triggers.mjs; never install or transport a GDScript draft.
const FORMAT="age-of-nukes-scenario-triggers"
const VERSION=2
const REGIONAL_VERSION=3
const FLOW_VERSION=4
const MAX_FIRES=8
const MIN_COOLDOWN=100
const MAX_EXECUTED_EFFECTS=256
const MAX_REGIONS=16
const MAX_COUNTERS=16
const MIN_CUE_TICKS=10
const MAX_CUE_TICKS=300
const COUNTER_MAGNITUDE=1000000
const COUNTER_OPERATORS=["eq","gte","lte"]
const COUNTER_WRITES=["setCounter","addCounter"]
const MAX_REGION_UNITS=2000
const REGION_UNITS=["worker","trade","fishing","cargo","any"]
const REGION_UNIT_LABELS=["Civilian worker","Trade transport","Fishing boat","Cargo transport","Any approved civilian"]
const MAX_BYTES=65536
const MAX_OBJECTIVES=16
const MAX_TRIGGERS=32
const MAX_ROWS=4
const MAX_EFFECTS=64
const MAX_GRANT=1000
const MAX_SEAT_GRANTS=5000
const MAX_TICKS=216000
const MAX_STOCK=1000000
const MAX_SITES=2000
const RESOURCES=["food","timber","steel","oil","money"]
const SITES=["hq","townCenter","home","flats","office","farm","field","lumber","mine","market","university","oil","refinery","road","pipe"]
const CONDITIONS=["start","timer","stock","completedSite","objectiveComplete"]
const EFFECTS=["message","complete","grant","victory"]
const CONDITION_LABELS=["Match starts","Game timer","Resource stock","Completed civilian site","Objective completed"]
const EFFECT_LABELS=["Show message","Complete objective","Grant supplies","Declare scenario victory"]
const SITE_LABELS=["Headquarters","Town center","House","Apartments","Office","Barn","Field","Lumberyard","Mining camp","Market","University","Oil pump","Refinery","Road","Pipeline"]

static func blank(regional=false,flow=false)->Dictionary:
 var result={"format":FORMAT,"version":FLOW_VERSION if flow else REGIONAL_VERSION if regional else VERSION,"objectives":[],"triggers":[]}
 if regional or flow:result.regions=[]
 return result

static func valid_id(value)->bool:
 return value is String and RegEx.create_from_string("^[a-z][a-z0-9_-]{0,31}\\z").search(value)!=null

static func next_id(rows:Array,prefix:String)->String:
 var used={}
 for row in rows:
  if row is Dictionary:used[str(row.get("id",""))]=true
 var n=1
 while used.has(prefix+"_"+str(n)):n+=1
 return prefix+"_"+str(n)

static func condition(kind:String,objective_id:String="",region_id:String="",counter_id:String="")->Dictionary:
 match kind:
  "start":return {"kind":"start"}
  "timer":return {"kind":"timer","ticks":600}
  "stock":return {"kind":"stock","seat":0,"resource":"food","atLeast":100}
  "completedSite":return {"kind":"completedSite","seat":0,"site":"home","atLeast":1}
  "objectiveComplete":return {"kind":"objectiveComplete","objective":objective_id}
  "civilianRegion":return {"kind":"civilianRegion","seat":0,"region":region_id,"unit":"worker","atLeast":1,"holdTicks":10}
  "counterCompare":return {"kind":"counterCompare","counter":counter_id,"operator":"eq","value":0}
 return condition("timer")

static func effect(kind:String,objective_id:String="",trigger_id:String="",counter_id:String="")->Dictionary:
 match kind:
  "message":return {"kind":"message","audience":"all","title":"Scenario update","text":"A new chapter begins."}
  "complete":return {"kind":"complete","objective":objective_id}
  "grant":return {"kind":"grant","seat":0,"resource":"food","amount":100}
  "victory":return {"kind":"victory","seat":0}
  "setTriggerEnabled":return {"kind":"setTriggerEnabled","trigger":trigger_id,"enabled":true}
  "showCue":return {"kind":"showCue","audience":"all","title":"Tutorial cue","text":"A new chapter begins.","durationTicks":50,"region":null}
  "setCounter":return {"kind":"setCounter","counter":counter_id,"value":0}
  "addCounter":return {"kind":"addCounter","counter":counter_id,"delta":1}
 return effect("message")

static func human_audience(value)->String:
 return "All players" if value is String and value=="all" else "Player %d"%(int(value)+1) if value is int or value is float else "Unknown audience"

static func objective_label(doc:Dictionary,key:String)->String:
 for obj in doc.get("objectives",[]):
  if obj is Dictionary and obj.get("id","")==key:return str(obj.get("title",key))+"  ["+key+"]"
 return "Choose an objective" if key.is_empty() else "Missing objective ["+key+"]"

static func region_label(doc:Dictionary,key:String)->String:
 for region in doc.get("regions",[]):
  if region is Dictionary and region.get("id","")==key:return str(region.get("name",key))+" ["+key+"]"
 return "Choose a named region" if key.is_empty() else "Missing region ["+key+"]"
static func trigger_label(doc:Dictionary,key:String)->String:
 for tr in doc.get("triggers",[]):
  if tr is Dictionary and tr.get("id","")==key:return str(tr.get("name",key))+" ["+key+"]"
 return "Choose a named trigger" if key.is_empty() else "Missing trigger ["+key+"]"
static func counter_label(doc:Dictionary,key:String)->String:
 for c in doc.get("counters",[]):
  if c is Dictionary and c.get("id","")==key:return str(c.get("name",key))+" ["+key+"]"
 return "Missing counter ["+key+"]"
static func summary(entry:Dictionary,doc:Dictionary)->String:
 var kind=str(entry.get("kind",""))
 match kind:
  "start":return "On the first game tick"
  "timer":
   var ticks=int(entry.get("ticks",0))
   return "At or after %.1f game seconds • %d ticks"%[ticks/10.,ticks]
  "stock":return "%s has at least %d %s"%[human_audience(entry.get("seat",0)),int(entry.get("atLeast",0)),str(entry.get("resource","")).capitalize()]
  "completedSite":
   var at=SITES.find(entry.get("site"))
   return "%s owns %d+ completed %s"%[human_audience(entry.get("seat",0)),int(entry.get("atLeast",0)),SITE_LABELS[at] if at>=0 else "unknown sites"]
  "objectiveComplete":return "After objective: "+objective_label(doc,str(entry.get("objective","")))
  "civilianRegion":
   var unit_index=REGION_UNITS.find(entry.get("unit"))
   return "%s: %d+ %s in %s for %.1f game seconds"%[human_audience(entry.get("seat",0)),int(entry.get("atLeast",0)),REGION_UNIT_LABELS[unit_index] if unit_index>=0 else "unknown civilian",region_label(doc,str(entry.get("region",""))),float(entry.get("holdTicks",0))/10.]
  "message":return "Message to %s: %s"%[human_audience(entry.get("audience","all")),str(entry.get("title",""))]
  "complete":return "Complete objective: "+objective_label(doc,str(entry.get("objective","")))
  "grant":return "Grant %d %s to %s (authored gift)"%[int(entry.get("amount",0)),str(entry.get("resource","")).capitalize(),human_audience(entry.get("seat",0))]
  "victory":return "Declare scenario victory for "+human_audience(entry.get("seat",0))
  "setTriggerEnabled":return ("Enable: " if entry.get("enabled",false) else "Disable: ")+trigger_label(doc,str(entry.get("trigger","")))+" · next tick"
  "showCue":return "Cue to "+human_audience(entry.get("audience","all"))+": "+str(entry.get("title",""))+" · %.1fs"%[float(entry.get("durationTicks",0))/10.]+(" · "+region_label(doc,str(entry.region)) if entry.get("region")!=null else "")
  "counterCompare":return counter_label(doc,str(entry.get("counter","")))+" "+str({"eq":"equals","gte":"at least","lte":"at most"}.get(entry.get("operator"),"?"))+" "+str(int(entry.get("value",0)))
  "setCounter":return "Set "+counter_label(doc,str(entry.get("counter","")))+" to "+str(int(entry.get("value",0)))
  "addCounter":return "Add "+str(int(entry.get("delta",0)))+" to "+counter_label(doc,str(entry.get("counter","")))+" · clamp"
 return "Unknown entry type"

static func _fields(value,required:Array,optional:Array,at:String,errors:Array)->bool:
 if not value is Dictionary:
  errors.append(at+": expected an object")
  return false
 var ok=true
 for key in value:
  if not key in required and not key in optional:errors.append(at+": unknown field "+str(key));ok=false
 for key in required:
  if not value.has(key):errors.append(at+": missing field "+str(key));ok=false
 return ok

static func _integer(value,lo:int,hi:int,at:String,errors:Array)->bool:
 if not (value is int or value is float) or not is_finite(float(value)) or float(value)!=floorf(float(value)) or float(value)<lo or float(value)>hi:
  errors.append("%s: expected an integer %d–%d"%[at,lo,hi])
  return false
 return true

static func _text(value,max_len:int,at:String,errors:Array,allow_empty=false)->bool:
 if not value is String or RegEx.create_from_string("[\\p{Cc}\\p{Cf}\\p{Cs}]").search(value)!=null:
  errors.append(at+": plain single-line text required")
  return false
 var cleaned=value.strip_edges()
 if (not allow_empty and cleaned.is_empty()) or cleaned.length()>max_len:
  errors.append("%s: enter %d–%d characters"%[at,0 if allow_empty else 1,max_len]);return false
 return true

static func _id(value,at:String,errors:Array,used:Dictionary)->bool:
 if not valid_id(value):errors.append(at+": lowercase ID, up to 32 letters, digits, _ or -");return false
 if used.has(value):errors.append(at+": duplicate ID "+value);return false
 used[value]=true
 return true

static func _audience(value,seats:int,at:String,errors:Array)->void:
 if not (value is String and value=="all"):_integer(value,0,seats-1,at,errors)

static func _ref(value,ids:Dictionary,at:String,errors:Array)->bool:
 if not valid_id(value) or not ids.has(value):errors.append(at+": unknown objective "+str(value));return false
 return true

static func _cycle(k:String,edges:Dictionary,visited:Dictionary,visiting:Dictionary)->bool:
 if visiting.has(k):return true
 if visited.has(k):return false
 visiting[k]=true
 for child in edges.get(k,[]):
  if _cycle(child,edges,visited,visiting):return true
 visiting.erase(k);visited[k]=true
 return false

static func validate(doc,seat_count:int,allow_regions=false,map_edge=0,allow_flow=false)->Array:
 var errors=[]
 if seat_count<2 or seat_count>12:return ["Scenario requires 2–12 seats."]
 var flow=doc is Dictionary and (doc.get("version") is int or doc.get("version") is float) and doc.get("version")==FLOW_VERSION
 var regional=doc is Dictionary and (doc.get("version") is int or doc.get("version") is float) and doc.get("version")==REGIONAL_VERSION or flow
 var required=["format","version","objectives","triggers"]
 if regional:required.append("regions")
 if not _fields(doc,required,["counters"] if flow else [],"Document",errors):
  if not doc is Dictionary:return errors
 if JSON.stringify(doc).to_utf8_buffer().size()>MAX_BYTES:return ["Document exceeds 64 KiB."]
 if not doc.get("format") is String or doc.get("format")!=FORMAT or not (doc.get("version") is int or doc.get("version") is float) or (doc.get("version")!=VERSION and not (doc.get("version")==REGIONAL_VERSION and allow_regions) and not (flow and allow_regions and allow_flow)):errors.append("Document: expected supported trigger format (V3 regions require scenario V5; V4 flow requires scenario V7)" if flow else "Document: expected supported trigger format (V3 regions require scenario V5)")
 var objectives=doc.get("objectives")
 var triggers=doc.get("triggers")
 if not objectives is Array:errors.append("Objectives: expected a list");objectives=[]
 if not triggers is Array:errors.append("Triggers: expected a list");triggers=[]
 if objectives.size()>MAX_OBJECTIVES:errors.append("Objectives: maximum 16")
 if triggers.is_empty() or triggers.size()>MAX_TRIGGERS:errors.append("Triggers: enter 1–32 named triggers")
 var counter_ids={}
 if flow and doc.has("counters"):
  var counters=doc.get("counters")
  if not counters is Array:errors.append("Counters: expected a list");counters=[]
  if counters.is_empty() or counters.size()>MAX_COUNTERS:errors.append("Counters: enter 1–16 declarations or omit the field")
  for i in mini(counters.size(),MAX_COUNTERS+1):
   var c=counters[i];var at="Counter %d"%(i+1)
   if not _fields(c,["id","name","initial"],[],at,errors):
    if not c is Dictionary:continue
   _id(c.get("id"),at+" ID",errors,counter_ids);_text(c.get("name"),80,at+" name",errors);_integer(c.get("initial"),-COUNTER_MAGNITUDE,COUNTER_MAGNITUDE,at+" initial",errors)
 var region_ids={}
 if regional:
  var regions=doc.get("regions")
  if not regions is Array:errors.append("Regions: expected a list");regions=[]
  if regions.size()>MAX_REGIONS:errors.append("Regions: maximum 16")
  var valid_edge=map_edge>=184 and map_edge<=448 and int(map_edge)%8==0
  if not valid_edge:errors.append("Regions: current actual map size is required")
  for i in mini(regions.size(),MAX_REGIONS+1):
   var r=regions[i];var path="Region %d"%(i+1)
   if not _fields(r,["id","name","x","y","width","height"],[],path,errors):
    if not r is Dictionary:continue
   _id(r.get("id"),path+" ID",errors,region_ids);_text(r.get("name"),80,path+" name",errors)
   if valid_edge:
    var x_ok=_integer(r.get("x"),0,map_edge-1,path+" x",errors);var y_ok=_integer(r.get("y"),0,map_edge-1,path+" y",errors)
    _integer(r.get("width"),1,map_edge-int(r.x) if x_ok else map_edge,path+" width",errors)
    _integer(r.get("height"),1,map_edge-int(r.y) if y_ok else map_edge,path+" height",errors)
 var ids={};var trigger_ids={};var edges={};var grants=[];grants.resize(seat_count);grants.fill(0);var total=0;var executed=0;var known_triggers={}
 if flow:
  for tr in triggers:
   if tr is Dictionary and valid_id(tr.get("id")):known_triggers[tr.id]=true
 for i in mini(objectives.size(),MAX_OBJECTIVES+1):
  var o=objectives[i];var at="Objective %d"%(i+1)
  if not _fields(o,["id","audience","title"],["description"],at,errors):
   if not o is Dictionary:continue
  if _id(o.get("id"),at+" ID",errors,ids):edges[o.id]=[]
  _audience(o.get("audience"),seat_count,at+" audience",errors)
  _text(o.get("title"),80,at+" title",errors)
  if o.has("description"):_text(o.description,180,at+" description",errors,true)
 for i in mini(triggers.size(),MAX_TRIGGERS+1):
  var tr=triggers[i];var at="Trigger %d"%(i+1)
  if not _fields(tr,["id","name","when","effects"]+(["initiallyEnabled","maxFires","cooldownTicks"] if flow else []),[],at,errors):
   if not tr is Dictionary:continue
  _id(tr.get("id"),at+" ID",errors,trigger_ids);_text(tr.get("name"),80,at+" name",errors)
  var max_fires=1
  if flow:
   if not tr.get("initiallyEnabled") is bool:errors.append(at+": initial enabled must be a boolean")
   if _integer(tr.get("maxFires"),1,MAX_FIRES,at+" maximum fires",errors):max_fires=int(tr.maxFires)
   _integer(tr.get("cooldownTicks"),0 if max_fires==1 else MIN_COOLDOWN,0 if max_fires==1 else MAX_TICKS,at+" cooldown ticks",errors)
  var conditions=tr.get("when");var effects=tr.get("effects")
  if not conditions is Array:errors.append(at+": conditions must be a list");conditions=[]
  if not effects is Array:errors.append(at+": effects must be a list");effects=[]
  if conditions.is_empty() or conditions.size()>MAX_ROWS:errors.append(at+": requires 1–4 conditions")
  if effects.is_empty() or effects.size()>MAX_ROWS:errors.append(at+": requires 1–4 effects")
  var dependencies=[];var completions=[]
  var counter_related=conditions.any(func(c):return c is Dictionary and c.get("kind")=="counterCompare") or effects.any(func(e):return e is Dictionary and e.get("kind") in COUNTER_WRITES)
  for j in mini(conditions.size(),MAX_ROWS+1):
   var c=conditions[j];var path=at+", condition %d"%(j+1)
   if not c is Dictionary:errors.append(path+": expected an object");continue
   match c.get("kind"):
    "start":
     _fields(c,["kind"],[],path,errors)
     if conditions.size()>1:errors.append(path+": Match starts must stand alone")
     if flow and (tr.get("initiallyEnabled")!=true or max_fires!=1):errors.append(path+": Match starts must be initially enabled and one-shot")
    "timer":
     _fields(c,["kind","ticks"],[],path,errors);_integer(c.get("ticks"),1,MAX_TICKS,path+" ticks",errors)
    "stock":
     _fields(c,["kind","seat","resource","atLeast"],[],path,errors);_integer(c.get("seat"),0,seat_count-1,path+" seat",errors);_integer(c.get("atLeast"),1,MAX_STOCK,path+" threshold",errors)
     if not c.get("resource") in RESOURCES:errors.append(path+": unknown resource")
    "completedSite":
     _fields(c,["kind","seat","site","atLeast"],[],path,errors);_integer(c.get("seat"),0,seat_count-1,path+" seat",errors);_integer(c.get("atLeast"),1,MAX_SITES,path+" count",errors)
     if not c.get("site") in SITES:errors.append(path+": unknown civilian site")
    "objectiveComplete":
     _fields(c,["kind","objective"],[],path,errors)
     if _ref(c.get("objective"),ids,path,errors):dependencies.append(c.objective)
    "counterCompare":
     if not flow:errors.append(path+": unknown condition type");continue
     _fields(c,["kind","counter","operator","value"],[],path,errors)
     if not valid_id(c.get("counter")) or not counter_ids.has(c.get("counter")):errors.append(path+": unknown named counter")
     if not c.get("operator") in COUNTER_OPERATORS:errors.append(path+": expected equals, at least or at most")
     _integer(c.get("value"),-COUNTER_MAGNITUDE,COUNTER_MAGNITUDE,path+" value",errors)
    "civilianRegion":
     if not regional or not allow_regions:errors.append(path+": civilian regions require trigger version 3 in scenario V5");continue
     _fields(c,["kind","seat","region","unit","atLeast","holdTicks"],[],path,errors)
     _integer(c.get("seat"),0,seat_count-1,path+" seat",errors);_integer(c.get("atLeast"),1,MAX_REGION_UNITS,path+" count",errors);_integer(c.get("holdTicks"),1,MAX_TICKS,path+" dwell ticks",errors)
     if not c.get("unit") in REGION_UNITS:errors.append(path+": unsupported civilian unit")
     if not valid_id(c.get("region")) or not region_ids.has(c.get("region")):errors.append(path+": unknown named region")
    _:errors.append(path+": unknown condition type")
  for j in mini(effects.size(),MAX_ROWS+1):
   var e=effects[j];var path=at+", effect %d"%(j+1);total+=1
   if not e is Dictionary:errors.append(path+": expected an object");continue
   if flow and (max_fires>1 or counter_related) and not e.get("kind") in (["message","complete","setTriggerEnabled","showCue"]+COUNTER_WRITES):errors.append(path+": counter-related effects must remain neutral" if counter_related else path+": repeat effects are limited to messages, objective completion and named activation")
   match e.get("kind"):
    "showCue":
     if not flow:errors.append(path+": tutorial cues require V4 named flow");continue
     _fields(e,["kind","audience","title","text","durationTicks","region"],[],path,errors);_audience(e.get("audience"),seat_count,path+" audience",errors);_text(e.get("title"),48,path+" title",errors);_text(e.get("text"),160,path+" message",errors)
     _integer(e.get("durationTicks"),MIN_CUE_TICKS,MAX_CUE_TICKS,path+" duration",errors)
     if e.get("region")!=null and (not valid_id(e.get("region")) or not region_ids.has(e.get("region"))):errors.append(path+": unknown named region")
    "message":
     _fields(e,["kind","audience","title","text"],[],path,errors);_audience(e.get("audience"),seat_count,path+" audience",errors);_text(e.get("title"),48,path+" title",errors);_text(e.get("text"),160,path+" message",errors)
    "complete":
     _fields(e,["kind","objective"],[],path,errors)
     if _ref(e.get("objective"),ids,path,errors):completions.append(e.objective)
    "grant":
     _fields(e,["kind","seat","resource","amount"],[],path,errors)
     var seat_ok=_integer(e.get("seat"),0,seat_count-1,path+" seat",errors);var amount_ok=_integer(e.get("amount"),1,MAX_GRANT,path+" amount",errors)
     if not e.get("resource") in RESOURCES:errors.append(path+": unknown resource")
     if seat_ok and amount_ok:grants[int(e.seat)]+=int(e.amount)
    "victory":
     _fields(e,["kind","seat"],[],path,errors);_integer(e.get("seat"),0,seat_count-1,path+" seat",errors)
    "setCounter","addCounter":
     if not flow:errors.append(path+": unknown effect type");continue
     var key="value" if e.kind=="setCounter" else "delta"
     _fields(e,["kind","counter",key],[],path,errors)
     if not valid_id(e.get("counter")) or not counter_ids.has(e.get("counter")):errors.append(path+": unknown named counter")
     _integer(e.get(key),-COUNTER_MAGNITUDE,COUNTER_MAGNITUDE,path+" value",errors)
    "setTriggerEnabled":
     if not flow:errors.append(path+": unknown effect type");continue
     _fields(e,["kind","trigger","enabled"],[],path,errors)
     if not valid_id(e.get("trigger")) or not known_triggers.has(e.get("trigger")):errors.append(path+": unknown named trigger")
     if not e.get("enabled") is bool:errors.append(path+": enabled must be a boolean")
    _:errors.append(path+": unknown effect type")
  for dep in dependencies:
   for target in completions:edges[dep].append(target)
  if flow:executed+=effects.size()*max_fires
 if flow and executed>MAX_EXECUTED_EFFECTS:errors.append("Document: maximum 256 potential executed effects")
 if total>MAX_EFFECTS:errors.append("Document: maximum 64 effects")
 for i in grants.size():
  if grants[i]>MAX_SEAT_GRANTS:errors.append("Player %d: authored grants exceed 5,000 total supplies"%(i+1))
 var visited={}
 for key in ids:
  if _cycle(key,edges,visited,{}):errors.append("Objectives: dependency cycle involving "+key);break
 return errors
