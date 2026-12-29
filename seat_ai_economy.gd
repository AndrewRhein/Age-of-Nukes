extends RefCounted
# Optional local AI economy choices per color, separate from military styles.
const OPTIONS=[0,1,2,3]
const NAMES=["Automatic","Builder","Scholar","Merchant"]
const DESCRIPTIONS=[
 "Original computer economy. No additional preference.",
 "Prefers affordable spare housing, supported offices and building supplies. Normal housing/worker limits.",
 "Saves for useful civilian research once enough workers exist. Protects basic Food and pauses stalled budgets.",
 "Uses affordable markets earlier, buys shortages more proactively and invests in normal road freight when funds allow."
]
static func choice(value)->int:
 if value is int and value in OPTIONS:return value
 if value is float and is_finite(value) and value==floorf(value) and int(value) in OPTIONS:return int(value)
 return 0
static func normalized(value)->Dictionary:
 var out={}
 if not value is Dictionary:return out
 for i in 12:
  var key=str(i)
  var n=choice(value.get(key,0))
  if n:out[key]=n
 return out
static func assign(d:Dictionary,color:int,n:int):
 var key=str(color)
 if not choice(n):d.erase(key)
 else:d[key]=n
static func swap(d:Dictionary,old_color:int,new_color:int):
 if old_color==new_color:return
 var old=choice(d.get(str(old_color),0))
 var next=choice(d.get(str(new_color),0))
 assign(d,new_color,old)
 assign(d,old_color,next)
static func ordered(d:Dictionary,seats:Array,viewing:bool)->Array:
 var out=[]
 for i in seats.size():out.append(0 if i==0 and not viewing else choice(d.get(str(seats[i].color),0)))
 return out
