extends SceneTree
const Info=preload("res://wildlife_info.gd")
func fail(message:String):
 printerr(message)
 quit(1)

func _init():
 var seen=Image.create(8,8,false,Image.FORMAT_L8)
 seen.fill(Color.BLACK)
 seen.set_pixel(2,2,Color.WHITE)
 seen.set_pixel(3,3,Color.WHITE)
 seen.set_pixel(5,5,Color(.5,.5,.5))
 var cave={"id":1,"k":"cave","x":2.5,"y":2.5,"hp":200}
 var horse={"id":2,"k":"horse","x":3.5,"y":3.5,"hp":80}
 var hidden={"id":3,"k":"wolf","x":5.5,"y":5.5,"hp":75}
 var undiscovered={"id":4,"k":"cow","x":7.5,"y":7.5,"hp":95}
 var outside={"id":5,"k":"wolf","x":8.5,"y":8.5,"hp":75}
 var dead={"id":6,"k":"cave","x":2.5,"y":2.5,"hp":0}
 var other={"id":7,"k":"unknown","x":2.5,"y":2.5}
 var rows=[outside,dead,other,cave,horse,hidden,undiscovered]
 var project=func(row):return Vector2(row.x,row.y)*40.
 if Info.nearest(rows,Vector2(100,100),project,seen,1.)!=cave or Info.nearest(rows,Vector2(140,140),project,seen,1.)!=horse:
  fail("Visible wildlife was not identified or nearest item changed")
  return
 for point in [Vector2(220,220),Vector2(300,300),Vector2(340,340),Vector2(10,10)]:
  if not Info.nearest(rows,point,project,seen,1.).is_empty():
   fail("Hidden, unseen, off-map or distant habitat leaked")
   return
 if not Info.nearest(rows,Vector2(100,100),project,null,1.).is_empty():
  fail("No current visibility should mean no tooltip")
  return
 # A later fog snapshot hides a stale wildlife row immediately.
 seen.set_pixel(2,2,Color(.5,.5,.5))
 if not Info.nearest(rows,Vector2(100,100),project,seen,1.).is_empty():
  fail("Stale cave remained visible through fog")
  return
 var details=Info.describe("cave")
 if details.title!="Wolf cave" or details.lines!=["Neutral wildlife habitat","Can replenish wolves every 30 game seconds","Clearing reward: 175 Money"]:
  fail("Static cave information doesn't match the existing rules")
  return
 for k in ["wolf","horse","cow"]:
  if Info.describe(k).lines!=["Neutral wildlife"]:
   fail("Wildlife identity should not include live hidden stats")
   return
 if not Info.describe("unknown").is_empty():
  fail("Unknown wildlife should not be labeled")
  return
 for viewport in [Vector2(640,480),Vector2(1920,1080)]:
  var bottom=viewport.y-160.
  for pointer in [Vector2(0,40),Vector2(viewport.x-1,40),Vector2(0,bottom-1),Vector2(viewport.x-1,bottom-1)]:
   var r=Info.layout(pointer,viewport,bottom,details.lines.size())
   if r.size.x<=0 or r.size.y<=0 or r.position.x<12. or r.position.y<40. or r.end.x>viewport.x-12. or r.end.y>bottom-8.:
    fail("Wildlife tooltip overlaps screen edge or command panel")
    return
 print("Pass: neutral wildlife identities, current fog, stale rows, nearest hover and responsive field layout")
 quit()
