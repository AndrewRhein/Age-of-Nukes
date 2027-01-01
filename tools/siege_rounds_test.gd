extends SceneTree
# The siege mortar's bomb and the ballistic missile: a high climb, a fall onto
# the aim point, and bodies larger than an ordinary shell or rocket.
const P=preload("res://projectiles.gd")
func _init():
 var bad=[]
 for row in [["tyulpan","siege","mortar"],["dongfeng","ballistic","mlrs"]]:
  var style=P.look(row[0])
  if style!=row[1] or not P.indirect(style):bad.append(row[0]+" style")
  for d in [6.,13.,21.]:
   var a=Vector3(0,1,0)
   var b=Vector3(d,0,0)
   if P.point(a,b,0.,style).distance_to(a)>.01 or P.point(a,b,1.,style).distance_to(b)>.01:bad.append(row[0]+" ends")
   var mid=P.point(a,b,.5,style).y
   if mid<4. or mid>13. or mid<=P.point(a,b,.5,P.look(row[2])).y:bad.append(row[0]+" height %s"%mid)
   # Steep dive at the end.
   var near=P.point(a,b,.95,style)
   if near.y<.5*Vector2(near.x-b.x,near.z-b.z).length():bad.append(row[0]+" dive")
  if P.round_scale(style,2.6)*P.BODY_LENGTH[P.LOOKS[style].body]<=P.round_scale(P.look(row[2]),2.6)*P.BODY_LENGTH[P.LOOKS[P.look(row[2])].body]:bad.append(row[0]+" size")
 if bad:
  printerr("Fail: ",bad)
  quit(1)
  return
 print("Pass: siege bomb and ballistic missile flights")
 quit()
