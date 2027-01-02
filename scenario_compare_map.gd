extends Control
## Read-only exact tile mask viewer. The background is the editor's actual
## validated current terrain raster; changed pixels come only from the
## backend's bitset, never sampled row details or inferred movement.
signal cursor_changed(tile:Vector2i,changed:bool)
const FACE=preload("res://ui/OpenSans-Semibold.ttf")
const HIGHLIGHT=Color("f6c375")
const OUTSIDE=Color("152632")
var current_edge=0
var frame_edge=0
var actual=PackedByteArray()
var appearance=PackedByteArray()
const Ground=preload("res://terrain.gd")
var bits=PackedByteArray()
var changed_tiles=0
var bounds=Rect2i()
var base_image:Image
var display_image:Image
var texture:ImageTexture
var zoom=1.
var pan=Vector2.ZERO
var panning=false
func _ready():mouse_filter=Control.MOUSE_FILTER_STOP;clip_contents=true;texture_filter=CanvasItem.TEXTURE_FILTER_NEAREST
func whole(v,lo:int,hi:int)->bool:
 return (v is int or v is float) and is_finite(v) and v==floor(v) and v>=lo and v<=hi
func set_current(raw:PackedByteArray,edge:int,paint=PackedByteArray()):
 if edge<184 or edge>448 or edge%8!=0 or raw.size()!=edge*edge:return false
 current_edge=edge;actual=raw.duplicate();appearance=paint.duplicate();base_image=null;return set_frame(edge)
func set_frame(edge:int):
 if edge<current_edge or edge>448 or edge%8!=0 or actual.size()!=current_edge*current_edge:return false
 if frame_edge==edge and base_image!=null:return true
 frame_edge=edge
 # Preserve exact RGB8 colors: classify once per tile and fill its
 # contiguous equal-color span, with outside cells left untouched.
 var colors=[Color("17394c"),Color("285770"),Color("536c49"),Color("6b8057")]
 var appearance_count=Ground.AUTHORED.size()
 for shore in [false,true]:
  for code in range(1,appearance_count+1):colors.append(Ground.appearance_color(code,shore))
 colors.append(Color.TRANSPARENT)
 var has_appearance=appearance.size()==actual.size()
 base_image=Image.create_empty(edge,edge,false,Image.FORMAT_RGB8)
 base_image.fill(OUTSIDE)
 for y in current_edge:
  var start=0;var previous=-1
  for x in current_edge:
   var index=x+y*current_edge
   var v=int(actual[index])
   var code=0 if v<=98 else 1 if v<128 else 2 if v<=150 else 3
   if code>=2 and has_appearance and appearance[index]>0:
    var paint=int(appearance[index])
    code=4+paint-1+(appearance_count if code==2 else 0) if paint<=appearance_count else 4+appearance_count*2
   if code!=previous:
    if previous>=0:base_image.fill_rect(Rect2i(start,y,x-start,1),colors[previous])
    start=x;previous=code
  if previous>=0:base_image.fill_rect(Rect2i(start,y,current_edge-start,1),colors[previous])
 clear_mask();fit();return true
func clear_mask():
 bits.clear();changed_tiles=0;bounds=Rect2i()
 if base_image!=null:display_image=base_image.duplicate();texture=ImageTexture.create_from_image(display_image)
 queue_redraw()
func set_mask(mask:Dictionary,expected_edge:int)->bool:
 clear_mask()
 if not whole(mask.get("edge"),184,448) or int(mask.edge)!=expected_edge or expected_edge<current_edge or expected_edge%8!=0 or not mask.get("encoding") is String or mask.get("encoding")!="base64-bitset-lsb0" or not whole(mask.get("changedTiles"),0,expected_edge*expected_edge) or not mask.get("bits") is String:return false
 var count=int(mask.changedTiles)
 if count==0:
  if mask.bits!="" or mask.get("bounds")!=null:return false
  if not set_frame(expected_edge):return false
  clear_mask();return true
 var rect=mask.get("bounds")
 if not rect is Array or rect.size()!=4 or not whole(rect[0],0,expected_edge-1) or not whole(rect[1],0,expected_edge-1) or not whole(rect[2],1,expected_edge) or not whole(rect[3],1,expected_edge):return false
 var expected=Rect2i(int(rect[0]),int(rect[1]),int(rect[2]),int(rect[3]))
 if not Rect2i(0,0,expected_edge,expected_edge).encloses(expected):return false
 var bytes=Marshalls.base64_to_raw(mask.bits)
 if bytes.size()!=ceili(float(expected_edge*expected_edge)/8.) or Marshalls.raw_to_base64(bytes)!=mask.bits:return false
 var min_x=expected_edge;var min_y=expected_edge;var max_x=-1;var max_y=-1;var actual_count=0
 # Iterate only nonzero bytes; exact changed pixels, even when samples omit
 # every row, remain represented at their true coordinate.
 for index in bytes.size():
  var byte=int(bytes[index])
  if byte==0:continue
  # Valid frame widths are multiples of eight. A full byte is exactly
  # eight adjacent pixels within one row; partial bytes retain bit checks.
  if byte==255:
   var j=index*8
   if j+7>=expected_edge*expected_edge:return false
   var x=j%expected_edge;var y=j/expected_edge
   min_x=mini(min_x,x);max_x=maxi(max_x,x+7);min_y=mini(min_y,y);max_y=maxi(max_y,y);actual_count+=8
   continue
  for k in 8:
   if (byte & (1<<k))==0:continue
   var j=index*8+k
   if j>=expected_edge*expected_edge:return false
   var x=j%expected_edge;var y=j/expected_edge
   min_x=mini(min_x,x);max_x=maxi(max_x,x);min_y=mini(min_y,y);max_y=maxi(max_y,y);actual_count+=1
 if actual_count!=count or expected!=Rect2i(min_x,min_y,max_x-min_x+1,max_y-min_y+1):return false
 if not set_frame(expected_edge):return false
 bits=bytes;changed_tiles=count;bounds=expected;display_image=base_image.duplicate()
 for index in bits.size():
  var byte=int(bits[index])
  if byte==0:continue
  if byte==255:
   var j=index*8
   display_image.fill_rect(Rect2i(j%frame_edge,j/frame_edge,8,1),HIGHLIGHT)
   continue
  for k in 8:
   if byte&(1<<k):
    var j=index*8+k;display_image.set_pixel(j%frame_edge,j/frame_edge,HIGHLIGHT)
 texture=ImageTexture.create_from_image(display_image);queue_redraw();return true
func is_changed(tile:Vector2i)->bool:
 if bits.is_empty() or not Rect2i(0,0,frame_edge,frame_edge).has_point(tile):return false
 var j=tile.x+tile.y*frame_edge
 return (int(bits[j>>3])&(1<<(j&7)))!=0
func rect_map()->Rect2:
 var side=maxf(1.,minf(size.x-20.,size.y-20.))*zoom
 return Rect2((size-Vector2.ONE*side)*.5+pan,Vector2.ONE*side)
func tile_at(at:Vector2)->Vector2i:
 if frame_edge<=0:return Vector2i(-1,-1)
 var r=rect_map();var uv=(at-r.position)/r.size
 return Vector2i(floori(uv.x*frame_edge),floori(uv.y*frame_edge))
func point_at(tile:Vector2i)->Vector2:
 var r=rect_map();return r.position+(Vector2(tile)+Vector2.ONE*.5)*r.size.x/maxi(1,frame_edge)
func clamp_pan():
 var side=rect_map().size.x;var lim=Vector2(maxf(0.,(side+size.x)*.5-35.),maxf(0.,(side+size.y)*.5-35.));pan=pan.clamp(-lim,lim)
func fit():zoom=1.;pan=Vector2.ZERO;queue_redraw()
func focus_changes():
 if changed_tiles==0 or frame_edge<=0:return false
 var inner=maxf(1.,minf(size.x-20.,size.y-20.))
 zoom=clampf(inner/(float(maxi(bounds.size.x,bounds.size.y))*inner/frame_edge+32.),1.,24.)
 pan=Vector2.ZERO
 pan=size*.5-(rect_map().position+(Vector2(bounds.position)+Vector2(bounds.size)*.5)*rect_map().size.x/frame_edge)
 clamp_pan();queue_redraw();return true
func _draw():
 draw_rect(Rect2(Vector2.ZERO,size),Color("0b1720"))
 if not texture:return
 var r=rect_map();var visible=r.intersection(Rect2(Vector2.ZERO,size))
 if visible.size.x<=0 or visible.size.y<=0:return
 var src=Rect2((visible.position-r.position)*frame_edge/r.size.x,visible.size*frame_edge/r.size.x)
 draw_texture_rect_region(texture,visible,src)
 draw_rect(visible,Color("6d8290"),false,1.)
 var current=Rect2(r.position,Vector2.ONE*r.size.x*current_edge/frame_edge).intersection(Rect2(Vector2.ZERO,size))
 if frame_edge!=current_edge and current.size.x>0 and current.size.y>0:draw_rect(current,Color("9dc9dc"),false,2.)
 if changed_tiles>0:
  var area=Rect2(r.position+Vector2(bounds.position)*r.size.x/frame_edge,Vector2(bounds.size)*r.size.x/frame_edge).intersection(Rect2(Vector2.ZERO,size))
  if area.size.x>0 and area.size.y>0:draw_rect(area,HIGHLIGHT,false,1.5)
func _gui_input(event):
 if event is InputEventMouseMotion:
  if panning:pan+=event.relative;clamp_pan();queue_redraw()
  var tile=tile_at(event.position);cursor_changed.emit(tile,is_changed(tile));accept_event();return
 if not event is InputEventMouseButton:return
 if event.button_index in [MOUSE_BUTTON_LEFT,MOUSE_BUTTON_MIDDLE,MOUSE_BUTTON_RIGHT]:panning=event.pressed
 elif event.pressed and event.button_index in [MOUSE_BUTTON_WHEEL_UP,MOUSE_BUTTON_WHEEL_DOWN]:
  var prior=rect_map();var ratio=(event.position-prior.position)/prior.size
  zoom=clampf(zoom*(1.25 if event.button_index==MOUSE_BUTTON_WHEEL_UP else .8),1.,24.)
  var next=rect_map();pan+=event.position-(next.position+ratio*next.size);clamp_pan();queue_redraw()
 accept_event()
