extends RefCounted
# Zero preserves the ordinary eight-worker opening.
const OPTIONS=[0,3,5,12,16,20]
const COLORS=12

static func target(value)->int:
 if value is int and value in OPTIONS:return value
 if value is float and is_finite(value) and value==floorf(value) and int(value) in OPTIONS:return int(value)
 return 0

static func normalized(value)->Dictionary:
 var out={}
 if not value is Dictionary:return out
 for i in COLORS:
  var key=str(i)
  var n=target(value.get(key,0))
  if n:out[key]=n
 return out

static func assign(d:Dictionary,color:int,n:int):
 var key=str(color)
 if not target(n):d.erase(key)
 else:d[key]=n

static func swap(d:Dictionary,old_color:int,new_color:int):
 if old_color==new_color:return
 var old=target(d.get(str(old_color),0))
 var next=target(d.get(str(new_color),0))
 assign(d,new_color,old)
 assign(d,old_color,next)

static func ordered(d:Dictionary,seats:Array)->Array:
 return seats.map(func(s):return target(d.get(str(s.color),0)))
