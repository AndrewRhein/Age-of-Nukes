extends RefCounted
# Layout only: use actual font advances and line height, never fixed text
# row heights. A section may gain another page when the window gets smaller.
const BODY_SIZE=15
const LABEL_SIZE=13
const ROW_PADDING=16
const TAB_GAP=6.0

static func measure(text,width,font,size=BODY_SIZE)->bool:
 return font.get_string_size(text,HORIZONTAL_ALIGNMENT_LEFT,-1,size).x<=width+.01

static func wrap_words(text,width,font,size=BODY_SIZE)->Array[String]:
 var lines:Array[String]=[]
 var line=""
 for word in str(text).split(" ",false):
  var candidate=word if line=="" else line+" "+word
  if measure(candidate,width,font,size):
   line=candidate
   continue
  if line!="":lines.append(line)
  line=""
  # Long unbroken tokens still fit. Normal words and keyboard chords are
  # preserved whole whenever they fit the actual column.
  for character in word:
   if line!="" and not measure(line+character,width,font,size):
    lines.append(line)
    line=""
   line+=character
 if line!="" or lines.is_empty():lines.append(line)
 return lines

static func calculate(size:Vector2,sections:Array,font)->Dictionary:
 var extent=Vector2(minf(1080.,size.x-40.),minf(548.,size.y-36.))
 var frame=Rect2((size-extent)*.5,extent)
 var tabs=Rect2(frame.position+Vector2(20,58),Vector2(extent.x-40,36))
 var body=Rect2(frame.position+Vector2(20,108),Vector2(extent.x-40,extent.y-166))
 var footer=Rect2(Vector2(body.position.x,frame.end.y-46),Vector2(body.size.x,30))
 var titles=clampf(body.size.x*.18,120.,172.)
 var text_width=body.size.x-titles-12.
 var line_height=ceilf(font.get_height(BODY_SIZE))+4.
 var groups=[]
 var total=0
 for section in sections:
  var pages=[]
  var current=[]
  var used=0.
  for entry in section.rows:
   var lines=wrap_words(entry[1],text_width,font)
   # A long item can continue on a second page rather than exceed the
   # viewport. At the supported desktop minimum ordinary rows fit whole.
   var max_lines=maxi(1,floori((body.size.y-ROW_PADDING)/line_height))
   for start in range(0,lines.size(),max_lines):
    var chunk=lines.slice(start,mini(start+max_lines,lines.size()))
    var h=maxf(font.get_height(LABEL_SIZE),chunk.size()*line_height)+ROW_PADDING
    if current and used+h>body.size.y:
     pages.append(current)
     current=[]
     used=0.
    current.append({"title":entry[0],"lines":chunk,"height":h,"continued":start>0})
    used+=h
  if current or pages.is_empty():pages.append(current)
  groups.append({"name":section.name,"pages":pages})
  total+=pages.size()
 var tab_width=(tabs.size.x-TAB_GAP*(groups.size()-1))/groups.size()
 var tab_rects=[]
 for i in groups.size():
  tab_rects.append(Rect2(tabs.position+Vector2(i*(tab_width+TAB_GAP),0),Vector2(tab_width,tabs.size.y)))
 return {"frame":frame,"body":body,"footer":footer,"groups":groups,"total":total,"tab_rects":tab_rects,
  "title_width":titles,"text_width":text_width,"line_height":line_height}
