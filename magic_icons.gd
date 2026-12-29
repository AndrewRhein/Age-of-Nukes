extends RefCounted
## Original painted UI art only. One lossless atlas, stable source-cell IDs;
## no action, availability, costs, cooldowns or simulation state is inferred.
const ATLAS=preload("res://art/magic_abilities.webp")
const CELL=128
const KEYS=[
 "invokerHush","invokerStone","invokerTide","invokerMend",
 "sanctuaryCharter","sanctuaryArchive","invokerCancel","invoker",
 "harvest","mason","renewal","workshop",
 "wayfarer","communityWorkday","civicRelief","civicSettlers"]
const ALIASES={"sanctuaryCancel":"invokerCancel","sanctuaryArchiveCancel":"invokerCancel","civicRenewal":"renewal"}
const DIM=Color(.64,.64,.64,.58)

static func source(key:String)->Rect2:
 var i=KEYS.find(ALIASES.get(key,key))
 return Rect2() if i<0 else Rect2((i%4)*CELL,floori(float(i)/4.)*CELL,CELL,CELL)

static func square(area:Rect2,card=false,tagged=false)->Rect2:
 # The native 50×41 command card has an existing 13 px caption below the
 # art and a state/cost badge above. Other icon contexts keep their area.
 var avail=area
 if card:avail.size.y=maxf(0.,avail.size.y-12.)
 var side=minf(avail.size.x,avail.size.y)
 var pos=avail.get_center()-Vector2.ONE*side*.5
 if tagged and card:pos.x=avail.position.x+1.
 return Rect2(pos,Vector2.ONE*side)

static func draw(canvas,key:String,area:Rect2,dim=false,card=false,tagged=false)->bool:
 var src=source(key)
 var dest=square(area,card,tagged)
 if not src.has_area() or not dest.has_area():return false
 canvas.draw_texture_rect_region(ATLAS,dest,src,DIM if dim else Color.WHITE)
 return true

static func command(canvas,key:String,area:Rect2,dim=false,tagged=false)->bool:
 # Command slot geometry is fixed by command.gd; tooltip/queue/portrait
 # uses are not mistaken for captioned slots.
 var card=area.size.x>=42. and area.size.x<=50. and area.size.y>=32. and area.size.y<=41.
 return draw(canvas,key,area,dim,card,tagged)
