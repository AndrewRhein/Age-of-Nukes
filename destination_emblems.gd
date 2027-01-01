extends RefCounted
# Local-only read-only UI presentation of the actual typed plan reply.
# Never infer actor identity from selection order, art aliases or position.
const FONT=preload("res://ui/OpenSans-Semibold.ttf")
const MIN_SIDE=7.
const MAX_SIDE=36.
const CELL_SAMPLES=8
const GLYPH_SIZES=[12,18,24,30,36]
const FULL_DETAIL_LIMIT=512
const DENSE_GLYPH_LIMIT=256
static var texture_cache={}

static func number(v)->bool:return v is int or v is float

static func fallback_base(kind:String)->String:
 # Prefer the catalogue leaf rather than a shared custom-pack namespace.
 var s=kind.get_slice(":",kind.get_slice_count(":")-1)
 s=s.get_slice("/",s.get_slice_count("/")-1).to_upper()
 for c in ["_",":","-",".","/"," "]:s=s.replace(c,"")
 return s if not s.is_empty() else "UNIT"

# Cache anti-aliased original vector symbols and fallback labels at receipt.
# The old second argument stays API-compatible but is never used as art.
static func prepare(entities:Array,_illustrations:Dictionary={})->Array:
 var prepared=[]
 var seen={}
 var bare={}
 var cache={}
 for item in entities:
  if not item is Dictionary:continue
  var value=item.get("token",0)
  var kind=item.get("kind","")
  var point=item.get("point",[])
  if not number(value) or not is_finite(float(value)) or float(value)!=floorf(float(value)) or not kind is String:continue
  var token=int(value)
  if token==0 or seen.has(token) or kind.is_empty():continue
  var at=Vector2.ZERO
  if point is Vector2:at=point
  elif point is Array and point.size()==2 and number(point[0]) and number(point[1]):at=Vector2(float(point[0]),float(point[1]))
  else:continue
  if not is_finite(at.x) or not is_finite(at.y):continue
  seen[token]=true
  var count=item.get("count",1)
  if not number(count) or not is_finite(float(count)):count=1
  if not cache.has(kind):cache[kind]=glyph_textures(kind)
  var shapes=cache[kind]
  var e={"token":token,"kind":kind,"point":at,"count":maxi(1,int(count)),"glyph":shapes,"tag":""}
  if shapes.is_empty():bare[kind]=true
  prepared.append(e)
 var keys=bare.keys()
 keys.sort()
 var tags={}
 var occupied={}
 for kind in keys:
  var base=fallback_base(kind)
  var tag=base.left(4)
  var serial=1
  while occupied.has(tag):
   serial+=1
   var number=str(serial)
   tag=base.left(maxi(1,4-number.length()))+number
  occupied[tag]=true
  tags[kind]=tag
 for e in prepared:
  if e.glyph.is_empty():e.tag=tags[e.kind]
 return prepared

# Original white game signage. The 64-unit optical grid uses deliberately
# broad silhouettes, rounded terminals, and transparent cutouts. These are
# abstract game-role pictograms, not technical drawings or model images.
static func path(d:String)->String:return "<path d='"+d+"'/>"
static func cut(d:String)->String:return "<path fill-rule='evenodd' d='"+d+"'/>"
static func round_box(x:float,y:float,w:float,h:float,r:float)->String:
 return "<rect x='%.2f' y='%.2f' width='%.2f' height='%.2f' rx='%.2f'/>"%[x,y,w,h,r]
static func dot(x:float,y:float,r:float)->String:
 return "<circle cx='%.2f' cy='%.2f' r='%.2f'/>"%[x,y,r]
static func line(d:String,width:float)->String:
 return "<path d='"+d+"' fill='none' stroke='#fff' stroke-width='%.2f' stroke-linecap='round' stroke-linejoin='round'/>"%width
static func hole(x:float,y:float,r:float)->String:
 return " M %.2f %.2f a %.2f %.2f 0 1 0 %.2f 0 a %.2f %.2f 0 1 0 %.2f 0Z"%[x-r,y,r,r,2*r,r,r,-2*r]
static func group(body:String,transform:String)->String:
 return "<g transform='"+transform+"'>"+body+"</g>"

static func track(left:float=4.,right:float=60.,top:float=39.,height:float=18.,wheels:int=4)->String:
 # A deliberate continuous low track silhouette: long flat edges, rounded
 # shoulders and cut-away lower ends, with broad transparent wheel holes.
 # This is only an abstract icon grid, not a physical vehicle design.
 var d="M5 0 H51 Q56 0 56 5 V9 L49 15 Q48 16 45 16 H11 Q8 16 7 15 L0 9 V5 Q0 0 5 0Z"
 for j in wheels:
  var center=lerpf(10.,46.,float(j)/maxf(1.,wheels-1))
  d+=hole(center,8.2,4.1 if wheels==4 else 3.45)
 return group(cut(d),"translate(%.2f %.2f) scale(%.4f %.4f)"%[left,top,(right-left)/56.,height/16.])

static func tank_sign(kind:String)->String:
 match kind:
  "lightTank":
   return track(7,57,41,15,4)+path("M9 39 Q9 30 18 28 H33 L38 25 H44 L52 30 Q56 33 56 39Z")+path("M19 27 V21 Q19 15 25 15 H37 Q44 15 45 22 V26Z")+round_box(42,19,19,5,2.5)
  "heavyTank":
   return track(3,61,39,18,4)+path("M5 37 Q6 26 17 25 H32 L38 22 H48 L57 28 Q60 31 60 37Z")+path("M13 24 V18 Q13 10 23 10 H39 Q49 10 50 19 V24Z")+round_box(47,14,15,6,3)
  "destroyer":
   return track(4,60,41,16,4)+path("M5 39 L11 28 Q14 24 21 24 H45 Q52 24 56 32 L59 39Z")+round_box(43,27,19,5.5,2.75)
  "flameTank":
   return track(4,60,40,17,4)+path("M6 38 Q6 29 16 27 H33 L38 24 H47 L56 30 Q59 33 59 38Z")+path("M17 26 V21 Q17 15 25 15 H35 Q43 15 44 22 V25Z")+round_box(41,19,14,5,2.5)+path("M53 7 Q61 13 59 19 Q57 23 53 21 Q49 18 52 14 Q54 11 53 7Z")
  "superTank":
   return track(2,62,38,19,5)+path("M4 36 Q5 24 17 23 H32 L38 21 H47 Q58 24 60 36Z")+path("M12 23 V16 Q12 8 22 8 H40 Q51 8 52 17 V23Z")+round_box(49,13,14,6,3)
  "arty":
   return track(7,57,43,13,4)+path("M9 41 Q11 33 20 32 H42 Q51 32 55 41Z")+path("M20 33 L44 10 Q47 7 50 10 L53 13 Q55 16 52 19 L34 34Z")
  "superArty":
   return track(3,61,42,14,4)+path("M6 40 Q8 30 19 29 H44 Q54 29 58 40Z")+path("M19 31 L50 8 Q53 5 56 8 L59 12 Q61 15 58 18 L36 33Z")
  _:
   return track(4,60,39,18,4)+path("M4 37 Q5 28 14 26 H31 L37 23 H47 L56 28 Q61 31 61 37Z")+path("M15 25 V20 Q15 12 24 12 H39 Q47 12 48 20 V25Z")+round_box(44,16.5,19,5.5,2.75)

static func human(helmet=true)->String:
 var head=path("M23 17 Q23 7 32 7 Q41 7 41 17 V20 H23Z")+round_box(21,18,22,3.6,1.8) if helmet else dot(32,15,8)
 return head+path("M23 25 Q15 27 14 36 V43 Q14 47 18 47 Q22 47 22 43 V36 H24 V55 Q24 59 28 59 Q32 59 32 55 V44 H34 V55 Q34 59 38 59 Q42 59 42 55 V36 H44 V43 Q44 47 48 47 Q52 47 52 43 V36 Q51 27 43 25 Q32 30 23 25Z")
static func worker_sign()->String:
 # Human mass remains primary; the tool is a small secondary role cue.
 return group(human(false),"translate(-5 3) scale(.90)")+group(wrench_sign(),"translate(31 12) scale(.48)")
static func cross_sign()->String:
 return path("M26 7 H38 Q41 7 41 10 V23 H54 Q57 23 57 26 V38 Q57 41 54 41 H41 V54 Q41 57 38 57 H26 Q23 57 23 54 V41 H10 Q7 41 7 38 V26 Q7 23 10 23 H23 V10 Q23 7 26 7Z")
static func wrench_sign()->String:
 return path("M45 6 Q54 3 60 10 L49 21 L42 18 L40 10 Q35 14 36 21 Q36 27 41 30 L11 51 Q7 54 10 58 Q13 62 18 59 L49 34 Q59 33 61 24 Q62 19 59 15 L49 25 L42 22 L40 16Z")
static func flame_sign()->String:
 return cut("M32 3 Q36 17 46 25 Q56 35 51 47 Q46 61 32 61 Q17 61 12 49 Q7 37 18 24 Q19 37 27 39 Q23 23 32 3Z M32 35 Q23 47 28 53 Q32 58 38 52 Q43 45 32 35Z")
static func star_sign()->String:
 return path("M32 4 Q36 22 41 23 L58 32 Q40 36 39 42 L32 60 Q27 42 21 40 L6 32 Q24 26 25 21Z")

static func wheel_pair(a:float=15.,b:float=49.)->String:return dot(a,49,6.6)+dot(b,49,6.6)
static func truck_sign(kind:String)->String:
 match kind:
  "trade":
   return path("M4 17 Q4 13 8 13 H37 Q41 13 41 17 V42 H4Z")+cut("M43 23 H51 Q54 23 56 26 L60 34 V42 H43Z M46 27 H51 L55 34 H46Z")+wheel_pair()
  "humvee":
   return cut("M4 34 H13 L19 22 Q21 18 26 18 H39 Q44 18 48 27 L57 31 Q60 32 60 41 H4Z M23 23 H33 V30 H19Z M36 23 H39 L44 30 H36Z")+wheel_pair(15,48)
  "lav":
   return path("M4 31 L13 21 Q16 18 22 18 H43 L58 29 Q61 32 60 40 H5Z")+round_box(25,13,16,5,2.5)+dot(13,48,6)+dot(32,48,6)+dot(51,48,6)
  "apc":
   return track(4,60,42,14,4)+path("M6 39 L10 24 Q11 20 17 20 H43 Q52 20 58 31 V39Z")+round_box(22,15,19,4,2)
  "recovery":
   return path("M5 28 Q5 24 10 24 H39 V41 H5Z")+cut("M41 25 H49 Q53 25 56 30 L60 35 V41 H41Z M45 29 H50 L54 35 H45Z")+line("M12 24 L31 9 Q34 7 37 9 L40 12",5.5)+line("M39 12 V20",4)+wheel_pair()
  "radar":
   return round_box(5,32,54,10,4)+wheel_pair(15,49)+line("M32 21 V32",5)+path("M14 8 Q32 19 50 8 Q48 28 32 28 Q16 28 14 8Z")
  "aa":
   return round_box(5,32,54,10,4)+wheel_pair(15,49)+line("M17 24 L32 10 L47 24",7)+round_box(28,24,8,9,3)
  "sam":
   return round_box(5,32,54,10,4)+wheel_pair(15,49)+path("M20 23 L32 6 L44 23 Q45 26 41 26 H23 Q19 26 20 23Z")+round_box(28,24,8,9,3)
  "mlrs":
   return round_box(5,32,54,10,4)+wheel_pair(15,49)+group(round_box(12,13,38,13,4),"rotate(-19 32 20)")+round_box(24,26,14,7,3)
 return ""

static func air_sign(kind:String)->String:
 match kind:
  "apache":
   return path("M8 36 Q8 29 18 27 L39 27 Q45 27 49 33 L60 34 V40 L46 39 Q39 46 19 44 Q8 43 8 36Z")+line("M31 27 V18 M7 17 H55",5)+line("M18 50 H45",4)
  "lift":
   return path("M5 30 Q5 25 13 24 H42 Q50 24 54 32 L61 33 V40 H50 Q45 45 38 45 H13 Q5 44 5 38Z")+line("M30 24 V16 M5 15 H55",5)+line("M12 51 H47",4)
  "drone":
   return line("M16 16 L48 48 M48 16 L16 48",5)+dot(16,16,8)+dot(48,16,8)+dot(16,48,8)+dot(48,48,8)+round_box(24,24,16,16,6)
  "fpv":
   return path("M32 7 Q36 8 40 15 L55 34 Q57 37 53 40 L38 47 L32 58 L26 47 L11 40 Q7 37 9 34 L24 15 Q28 8 32 7Z")
  "strikeDrone":
   return path("M32 6 Q35 7 36 16 L58 37 Q62 42 56 42 L36 37 L35 50 L32 58 L29 50 L28 37 L8 42 Q2 42 6 37 L28 16 Q29 7 32 6Z")
  "shahed":
   return path("M32 5 Q35 5 37 10 L60 49 Q62 53 57 53 L32 44 L7 53 Q2 53 4 49 L27 10 Q29 5 32 5Z")
  "kamikaze":
   return path("M32 4 Q36 5 37 18 L59 36 Q63 40 57 42 L38 40 L36 52 Q35 60 32 60 Q29 60 28 52 L26 40 L7 42 Q1 40 5 36 L27 18 Q28 5 32 4Z")
  "fighter":
   return path("M32 3 Q37 4 38 18 L59 37 Q62 41 56 41 L38 37 L37 49 L45 55 L37 55 L32 60 L27 55 L19 55 L27 49 L26 37 L8 41 Q2 41 5 37 L26 18 Q27 4 32 3Z")
  "jet":
   return path("M32 3 Q37 4 38 16 L61 42 Q63 47 57 46 L39 39 L38 52 L44 58 L32 55 L20 58 L26 52 L25 39 L7 46 Q1 47 3 42 L26 16 Q27 4 32 3Z")
  "cas":
   return path("M32 4 Q38 5 38 20 L57 25 Q61 26 61 31 V37 Q61 40 56 39 L38 36 V52 L43 57 H21 L26 52 V36 L8 39 Q3 40 3 37 V31 Q3 26 7 25 L26 20 Q26 5 32 4Z")
  "bomber":
   return path("M32 5 Q37 7 39 16 L61 39 Q64 44 58 44 L41 38 L36 55 Q32 60 28 55 L23 38 L6 44 Q0 44 3 39 L25 16 Q27 7 32 5Z")
  "heavyBomber":
   return path("M32 4 Q39 5 40 16 L62 45 Q64 50 58 49 L43 40 L38 53 Q35 59 32 59 Q29 59 26 53 L21 40 L6 49 Q0 50 2 45 L24 16 Q25 5 32 4Z")
  "airlift":
   return round_box(25,5,14,53,7)+path("M26 20 L6 29 Q3 30 3 34 V38 Q3 41 8 40 L26 35 H38 L56 40 Q61 41 61 38 V34 Q61 30 58 29 L38 20Z")+round_box(17,49,30,6,3)
  "awacs":
   return round_box(26,4,12,55,6)+path("M27 19 L6 30 Q2 32 3 35 L4 38 L27 34 H37 L60 38 L61 35 Q62 32 58 30 L37 19Z")+round_box(17,50,30,5,2.5)+dot(32,26,12)
 return ""

static func hull()->String:return path("M4 38 H60 L55 46 Q52 51 45 51 H19 Q12 51 8 46Z")
static func vessel_sign(kind:String)->String:
 match kind:
  "fishing":return hull()+round_box(22,27,20,9,3)+line("M30 27 V10",4)+path("M32 11 Q45 18 48 26 H32Z")
  "cargo":return hull()+round_box(6,25,14,11,2)+round_box(22,25,14,11,2)+round_box(38,17,17,19,3)
  "boat":return path("M5 35 Q5 32 9 32 H59 L53 43 Q49 49 43 49 H20 Q12 49 8 42Z")+round_box(23,22,17,9,4)
  "landing":return hull()+path("M7 20 H57 V36 H7Z")+round_box(42,14,12,6,2)
  "corvette":return hull()+path("M16 28 Q19 22 26 22 H38 Q46 22 50 36 H14Z")+line("M32 22 V14",4)
  "frigate":return hull()+round_box(12,27,42,9,3)+round_box(23,18,18,11,3)+line("M32 18 V8",4)
  "ship":return hull()+round_box(11,26,44,10,3)+round_box(17,17,15,11,3)+round_box(37,20,13,7,2)+line("M25 17 V8",4)
  "cruiser":return hull()+round_box(8,25,48,11,4)+round_box(16,15,17,12,3)+round_box(39,17,13,9,3)+line("M25 15 V7",4)
  "battleship":return hull()+round_box(8,25,48,11,4)+round_box(12,16,17,11,3)+round_box(34,13,20,14,3)+round_box(41,6,7,8,3)
  "sub":return path("M4 34 Q4 25 16 24 H46 Q60 25 60 34 Q60 43 46 44 H16 Q4 43 4 34Z")+round_box(26,17,15,8,3)
  "missileSub":return path("M3 33 Q3 24 16 23 H48 Q61 24 61 33 Q61 43 48 44 H16 Q3 43 3 33Z")+round_box(21,14,23,10,4)
  "carrier":return path("M3 35 H61 L56 44 Q52 51 45 51 H16 Q9 50 5 43Z")+round_box(3,27,58,7,3)+round_box(45,17,11,11,2)
  "tender":return hull()+round_box(9,27,46,9,3)+round_box(17,16,30,12,4)+group(cross_sign(),"translate(22 6) scale(.31)")
 return ""

# Every stock mobile role is explicit. No inferred images, logos or weapon
# details from arbitrary catalogue tags. Unknown keys get neutral text.
static func glyph(kind:String)->String:
 match kind:
  "worker":return worker_sign()
  "rifle":return human()
  "mg":return path("M5 22 Q5 18 9 18 H19 L23 15 H40 Q45 15 45 20 V28 H34 L31 34 H24 L22 28 H9 Q5 28 5 24Z")+round_box(42,20,19,5,2.5)+path("M26 29 H33 L34 35 Q34 39 30 39 H27 L25 33Z")+line("M30 34 L17 54 M30 34 L44 54",6)
  "mortar":return cut("M21 45 L34 10 Q36 5 41 7 L45 9 Q49 11 47 15 L35 46Z"+hole(41,13,3))+line("M29 31 L17 46",5.5)+path("M10 51 Q10 45 17 45 H47 Q54 45 54 51 V55 H10Z")
  "rocket":return group(human(),"translate(-4 7) scale(.72)")+path("M38 18 L59 30 Q62 32 59 34 L38 46 V37 H30 V27 H38Z")
  "manpad":return group(human(),"translate(-4 7) scale(.72)")+path("M42 5 L58 25 H49 V44 H36 V25 H27Z")
  "sniper":return group(human(),"translate(-3 8) scale(.72)")+path("M48 7 L61 22 L48 37 L35 22Z")
  "medic":return cross_sign()
  "engineer":return wrench_sign()
  "scout":return cut("M8 25 Q8 15 18 15 H22 Q28 15 30 23 H34 Q36 15 42 15 H46 Q56 15 56 25 L60 41 Q60 53 48 53 Q38 53 32 44 Q26 53 16 53 Q4 53 4 41Z"+hole(17,40,7)+hole(47,40,7))
  "dog":return path("M8 28 Q12 18 24 20 L38 24 Q44 25 47 18 L53 14 L59 18 L58 27 L50 32 L46 42 V53 H39 V43 L23 42 V53 H16 V41 Q8 39 8 31 L4 24 Q2 20 6 18Z")
  "operator":return cut("M13 18 Q7 18 5 26 L2 44 Q1 53 9 53 Q14 53 22 44 H42 Q50 53 55 53 Q63 53 62 44 L59 26 Q57 18 51 18Z M13 29 H19 V35 H25 V41 H19 V47 H13 V41 H7 V35 H13Z"+hole(47,33,4)+hole(53,41,4))
  "special":return cut("M32 5 Q43 11 55 12 V31 Q55 47 32 59 Q9 47 9 31 V12 Q21 11 32 5Z M32 18 L36 28 L47 29 L38 36 L41 47 L32 40 L23 47 L26 36 L17 29 L28 28Z")
  "flamer":return flame_sign()
  "invoker":return star_sign()+group(star_sign(),"translate(40 1) scale(.34)")
  "prophet":return path("M4 12 Q20 8 29 16 V54 Q18 46 4 49Z M35 16 Q44 8 60 12 V49 Q46 46 35 54Z")
  "president":return path("M5 16 Q3 12 8 12 Q10 12 15 23 L28 10 Q32 5 36 10 L49 23 Q54 12 56 12 Q61 12 59 16 L55 44 Q54 49 49 49 H15 Q10 49 9 44Z")+round_box(11,52,42,5,2.5)
  "lightTank","tank","heavyTank","destroyer","flameTank","superTank","arty","superArty":return tank_sign(kind)
  "trade","humvee","lav","apc","recovery","radar","aa","sam","mlrs":return truck_sign(kind)
  "apache","lift","drone","fpv","strikeDrone","shahed","kamikaze","fighter","jet","cas","bomber","heavyBomber","airlift","awacs":return air_sign(kind)
  "fishing","cargo","boat","landing","corvette","frigate","ship","cruiser","battleship","sub","missileSub","carrier","tender":return vessel_sign(kind)
  # Hand-to-hand troops carry a distinct tool beside the soldier.
  "raider","gurkha","samurai":return group(human(),"translate(-6 8) scale(.72)")+line("M44 50 L58 8" if kind=="samurai" else "M46 44 Q58 32 52 12" if kind=="gurkha" else "M50 52 V12",6.)
  "breacher","legion":return group(human(),"translate(-6 8) scale(.72)")+line("M50 54 V14",5.)+(path("M40 6 H61 V20 H40Z") if kind=="breacher" else path("M48 6 H53 Q62 8 62 24 L48 20Z"))
  "shield":return group(human(),"translate(-6 8) scale(.72)")+path("M40 12 H61 V44 Q61 52 50 57 Q40 52 40 44Z")
  "sas","exo":return group(human(),"translate(-3 8) scale(.72)")+(path("M44 8 L60 8 L52 30Z") if kind=="sas" else cross_sign())
  "warDog":return glyph("dog")
  "tyulpan","walker","char2c":return tank_sign({"tyulpan":"arty","walker":"tank","char2c":"heavyTank"}[kind])
  "dongfeng":return truck_sign("mlrs")
  "hind":return air_sign("apache")
  "seaMine":return star_sign()
 return ""

static func glyph_image(kind:String)->Image:
 var body=glyph(kind)
 if body.is_empty():return null
 var svg="<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64'><g fill='#fff'>"+body+"</g></svg>"
 var image=Image.new()
 # Original vector sign rasterized at 144px, four times the largest gameplay
 # marker. Lanczos reduction produces antialiased alpha edges at game size.
 if image.load_svg_from_string(svg,2.25)!=OK:return null
 image.convert(Image.FORMAT_RGBA8)
 return image

static func glyph_textures(kind:String)->Array:
 if texture_cache.has(kind):return texture_cache[kind]
 var image=glyph_image(kind)
 if image==null:return []
 var variants=[]
 for size in GLYPH_SIZES:
  var reduced=image.duplicate()
  reduced.resize(size,size,Image.INTERPOLATE_LANCZOS)
  variants.append(ImageTexture.create_from_image(reduced))
 texture_cache[kind]=variants
 return variants
static func texture_for(variants:Array,side:float)->Texture2D:
 for i in GLYPH_SIZES.size():
  if side<=float(GLYPH_SIZES[i]):return variants[i]
 return variants.back()

# Keep centers at the actual world destinations. Dense neighboring cells
# shrink their badges instead of shifting planned positions or inventing
# extra units. Limit samples per bucket so a dense 3000-unit preview is
# linear in count; everything visible retains an emblem at its center.
static func layout(prepared:Array,project:Callable,bounds:Rect2,zoom:float)->Array:
 if not bounds.has_area():return []
 var max_side=clampf(roundf(22.*zoom),10.,MAX_SIDE)
 var grid={}
 var placed=[]
 for e in prepared:
  var at=project.call(e.point)
  if not at is Vector2 or not is_finite(at.x) or not is_finite(at.y) or not bounds.has_point(at):continue
  var edge=minf(minf(at.x-bounds.position.x,bounds.end.x-at.x),minf(at.y-bounds.position.y,bounds.end.y-at.y))*2.
  if edge<MIN_SIDE:continue
  var p={"entry":e,"center":at,"side":minf(max_side,edge)}
  var cell=Vector2i(floori(at.x/max_side),floori(at.y/max_side))
  for dy in range(-1,2):
   for dx in range(-1,2):
    for j in grid.get(cell+Vector2i(dx,dy),[]):
     var q=placed[j]
     var delta=(at-q.center).abs()
     var fit=clampf(floorf(maxf(delta.x,delta.y))-1.,MIN_SIDE,max_side)
     p.side=minf(p.side,fit)
     q.side=minf(q.side,fit)
  var index=placed.size()
  placed.append(p)
  if not grid.has(cell):grid[cell]=[]
  if grid[cell].size()<CELL_SAMPLES:grid[cell].append(index)
 return placed

# Detailed signs are most useful when a player can actually read them.
# In a dense mass selection, keep every projected destination at its exact
# center with a batched dot, and retain a stable, spaced sample of glyphs.
# Zooming or panning until fewer slots are visible restores every glyph.
static func render_plan(prepared:Array,project:Callable,bounds:Rect2,zoom:float)->Dictionary:
 if not bounds.has_area():return {"glyphs":[],"dots":PackedVector2Array(),"count":0}
 if prepared.size()<=FULL_DETAIL_LIMIT:
  var glyphs=layout(prepared,project,bounds,zoom)
  return {"glyphs":glyphs,"dots":PackedVector2Array(),"count":glyphs.size()}
 var visible=[]
 var centers=PackedVector2Array()
 for e in prepared:
  var at=project.call(e.point)
  if not at is Vector2 or not is_finite(at.x) or not is_finite(at.y) or not bounds.has_point(at):continue
  var edge=minf(minf(at.x-bounds.position.x,bounds.end.x-at.x),minf(at.y-bounds.position.y,bounds.end.y-at.y))*2.
  if edge<MIN_SIDE:continue
  visible.append(e)
  centers.append(at)
 if visible.size()<=FULL_DETAIL_LIMIT:
  var glyphs=layout(visible,project,bounds,zoom)
  return {"glyphs":glyphs,"dots":PackedVector2Array(),"count":glyphs.size()}
 var grid={}
 var reps=[]
 var dots=PackedVector2Array()
 var cell_side=maxf(24.,clampf(roundf(22.*zoom),10.,MAX_SIDE))
 for i in visible.size():
  var at=centers[i]
  var cell=Vector2i(floori(at.x/cell_side),floori(at.y/cell_side))
  if reps.size()<DENSE_GLYPH_LIMIT and not grid.has(cell):
   grid[cell]=true
   reps.append(visible[i])
  else:
   # A small centered white stroke, batched in one draw call. The actual
   # plan token, role and point remain in prepared; no slots are moved.
   dots.append(at-Vector2(1.5,0.))
   dots.append(at+Vector2(1.5,0.))
 return {"glyphs":layout(reps,project,bounds,zoom),"dots":dots,"count":visible.size()}

# A stationary camera and unchanged plan do not need a new projection or
# neighborhood layout on each render. Cache belongs to that local order.
static func cached_plan(prepared:Array,project:Callable,bounds:Rect2,zoom:float,cache:Dictionary,key):
 if key!=null and cache.has("plan") and cache.get("key")==key and is_same(cache.get("entries"),prepared):return cache.plan
 var plan=render_plan(prepared,project,bounds,zoom)
 if key!=null:
  cache.key=key;cache.entries=prepared;cache.plan=plan
 return plan

static func square(tint:Color,alpha:float)->StyleBoxFlat:
 var style=StyleBoxFlat.new()
 # Bare white sign takes priority. Leave only the faint game slot outline.
 style.bg_color=Color(0,0,0,0)
 style.border_color=Color(tint.r,tint.g,tint.b,alpha*.26)
 style.set_border_width_all(1)
 style.set_corner_radius_all(4)
 style.anti_aliasing=true
 style.anti_aliasing_size=.7
 return style

# Draw only antialiased monochrome vector signs derived from the above
# original paths, never miniature game models or command illustrations.
# Original count metadata remains intact without a distracting count chip.
static func draw(canvas:CanvasItem,prepared:Array,project:Callable,bounds:Rect2,zoom:float,tint:Color,alpha:float=1.,cache:Dictionary={},key=null)->int:
 if prepared.is_empty() or alpha<=0.:return 0
 alpha=clampf(alpha,0.,1.)
 var plan=cached_plan(prepared,project,bounds,zoom,cache,key)
 if not plan.count:return 0
 var placed=plan.glyphs
 var style=square(tint,alpha)
 var white=Color(1.,1.,1.,alpha)
 if not plan.dots.is_empty():canvas.draw_multiline(plan.dots,Color(1.,1.,1.,alpha*.7),1.4,true)
 for p in placed:
  var side=p.side
  canvas.draw_style_box(style,Rect2(p.center-Vector2.ONE*side*.5,Vector2.ONE*side))
 for p in placed:
  var e=p.entry
  if e.glyph.is_empty():continue
  var side=maxf(3.,p.side-1.)
  var rect=Rect2(p.center-Vector2.ONE*side*.5,Vector2.ONE*side)
  canvas.draw_texture_rect(texture_for(e.glyph,side),rect,false,white)
 # Unknown catalogue entries use distinct neutral white labels only.
 for p in placed:
  var e=p.entry
  if not e.glyph.is_empty():continue
  var side=p.side
  var label=str(e.tag)
  var font_size=clampi(floori((side-2.)/maxf(1.,label.length()*.64)),5,12)
  canvas.draw_string(FONT,Vector2(p.center.x-side*.5,p.center.y+font_size*.34),label,HORIZONTAL_ALIGNMENT_CENTER,side,font_size,white)
 return int(plan.count)
