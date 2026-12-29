extends RefCounted
# Optional local Standard-game epochs. Color keys follow the same seat
# identity rules as resource handicaps and AI targets; -1 inherits global.
const INHERIT=-1
const OPTIONS=[-1,0,1,2,3]
const COLORS=12
const NAMES=["Inherit global","1970s","2000s","Modern Day","Post Modern Day"]

static func era(value)->int:
 if value is int and value in OPTIONS:return value
 if value is float and is_finite(value) and value==floorf(value) and int(value) in OPTIONS:return int(value)
 return INHERIT

static func normalized(value)->Dictionary:
 var out={}
 if not value is Dictionary:return out
 for i in COLORS:
  var key=str(i)
  var n=era(value.get(key,INHERIT))
  if n!=INHERIT:out[key]=n
 return out

static func assign(d:Dictionary,color:int,n:int):
 var key=str(color)
 if era(n)==INHERIT:d.erase(key)
 else:d[key]=n

static func swap(d:Dictionary,old_color:int,new_color:int):
 if old_color==new_color:return
 var old=era(d.get(str(old_color),INHERIT))
 var next=era(d.get(str(new_color),INHERIT))
 assign(d,new_color,old)
 assign(d,old_color,next)

static func ordered(d:Dictionary,seats:Array)->Array:
 return seats.map(func(s):return era(d.get(str(s.color),INHERIT)))
