extends RefCounted
# Paused A/B comparison: the same tick, camera, viewport, and selection.
# Wall-clock frame times include the real renderer and any CPU/GPU stalls.
const WARMUP=1.5
const SAMPLE=4.
const MAX_WAIT=90.
var phase=""
var signature=[]
var original_mode=false
var result={}
var message=""
var elapsed=0.
var wait_elapsed=0.
var samples:PackedFloat32Array=[]

func reset():
 phase=""
 result={}
 message=""
 samples.clear()
 elapsed=0.
 wait_elapsed=0.

func start(before:bool,view:Array):
 reset()
 original_mode=before
 signature=view.duplicate(true)
 phase="optimized_warmup"

func active()->bool:return phase!=""

func stop(reason:String):
 message=reason
 phase=""
 elapsed=0.
 samples.clear()
 return "restore"

static func summarize(t:PackedFloat32Array)->Dictionary:
 if t.is_empty():return {}
 var total=0.
 for v in t:total+=v
 var sorted=t.duplicate()
 sorted.sort()
 return {"fps":1000.*t.size()/maxf(total,.001),"mean":total/t.size(),"p95":sorted[clampi(ceili(sorted.size()*.95)-1,0,sorted.size()-1)],"frames":t.size()}

# Returns a renderer transition for the UI. All state changes are visual.
func step(dt:float,view:Array,paused:bool,warming:bool)->String:
 if not active():return ""
 if not paused or view!=signature:return stop("Comparison cancelled: pause and keep the same camera.")
 if not is_finite(dt) or dt<=0.:return ""
 if phase.ends_with("warmup"):
  wait_elapsed+=dt
  if wait_elapsed>MAX_WAIT:return stop("Comparison cancelled: renderer did not finish warming up.")
  if warming:
   elapsed=0.
   return ""
  elapsed+=dt
  if elapsed>=WARMUP:
   phase=phase.trim_suffix("warmup")+"sample"
   samples.clear()
   elapsed=0.
  return ""
 elapsed+=dt
 samples.append(dt*1000.)
 if elapsed<SAMPLE or samples.size()<3 and elapsed<20.:return ""
 if phase=="optimized_sample":
  result.optimized=summarize(samples)
  phase="geometry_warmup"
  wait_elapsed=0.
  elapsed=0.
  samples.clear()
  return "geometry"
 result.geometry=summarize(samples)
 phase=""
 message="Same paused scene; results from your PC."
 return "restore"

func report()->String:
 if active():
  if phase.ends_with("warmup"):return "Warming "+("optimized renderer…" if phase.begins_with("optimized") else "full geometry…")
  return "%s: %.1f / %.0fs measured"%["Optimized" if phase.begins_with("optimized") else "Full 3D",minf(elapsed,SAMPLE),SAMPLE]
 if result.has("optimized") and result.has("geometry"):
  return "Optimized %.1f FPS / %.1f ms p95  |  3D %.1f FPS / %.1f ms p95"%[result.optimized.fps,result.optimized.p95,result.geometry.fps,result.geometry.p95]
 return message if message else "Pause, then Compare A/B for a same-scene measurement."

# Fit all living benchmark actors in the view without changing their orders.
static func fit(rows:Array,viewport:Vector2,panel:float)->Dictionary:
 if rows.is_empty():return {}
 var lo=Vector2(INF,INF)
 var hi=Vector2(-INF,-INF)
 for u in rows:
  var pt=Vector2(float(u[3])-float(u[4]),float(u[3])+float(u[4]))
  lo=lo.min(pt);hi=hi.max(pt)
 var span=hi-lo+Vector2(8,8)
 var scale=clampf(minf((viewport.x-60.)/(span.x*20.),(viewport.y-panel-72.)/(span.y*10.)),.12,1.8)
 var mid=(lo+hi)*.5
 mid.y+=(panel*.5-16.)/(10.*scale)
 return {"zoom":scale,"focus":Vector2((mid.y+mid.x)*.5,(mid.y-mid.x)*.5)}
