extends Control
# Editor-only overhead map. The validated renderer bytes remain authoritative;
# local brush edits are immediately tinted until the next service preview.
const FACE=preload("res://ui/OpenSans-Semibold.ttf")
const GOLD=Color("edc889")
const LAND=Color("587c46")
const WATER=Color("22628a")
const DEEP=Color("133950")
const RESOURCE_COLORS={"food":Color("d8b64f"),"timber":Color("a66a3b"),"steel":Color("c8d5ed")}
var editor
var model
var raw=PackedByteArray()
var base_texture:ImageTexture
var edit_texture:ImageTexture
var restricted_terrain:ImageTexture
var restricted_resources:ImageTexture
var show_mask=true
var overlay_image:Image
var nodes=[]
var bases=[]
var tex_revision=-1
var zoom=1.
var pan=Vector2.ZERO
var dragging=false
var panning=false
var last=Vector2i(-1,-1)
var hover_tile=Vector2i(-1,-1)
var cursor=Vector2.ZERO
var grid=true
var dirty_overlay=true
func _init(owner):
 editor=owner;model=editor.model
 mouse_filter=Control.MOUSE_FILTER_STOP
 clip_contents=true
 texture_filter=CanvasItem.TEXTURE_FILTER_NEAREST
 mouse_default_cursor_shape=Control.CURSOR_CROSS
func rect_map():
 var side=maxf(1.,minf(size.x-28.,size.y-28.))*zoom
 return Rect2((size-Vector2.ONE*side)*.5+pan,Vector2.ONE*side)
func tile_at(point):
 if model.n<=0:return Vector2i(-1,-1)
 var r=rect_map()
 var uv=(point-r.position)/r.size
 return Vector2i(floori(uv.x*model.n),floori(uv.y*model.n))
func point_at(tile):
 var r=rect_map()
 return r.position+(Vector2(tile)+Vector2.ONE*.5)*r.size.x/maxf(1.,model.n)
func clamp_pan():
 var side=rect_map().size.x
 var limit=Vector2(maxf(0.,(side+size.x)*.5-80.),maxf(0.,(side+size.y)*.5-80.))
 pan=pan.clamp(-limit,limit)
func zoom_by(factor,point):
 var before=rect_map()
 var uv=(point-before.position)/before.size
 zoom=clampf(zoom*factor,1.,20.)
 var after=rect_map()
 pan+=point-(after.position+uv*after.size)
 clamp_pan();queue_redraw()
func fit():zoom=1.;pan=Vector2.ZERO;queue_redraw()
func color_for(brush):
 return LAND if brush=="land" else WATER if brush=="water" else DEEP if brush=="deep-water" else Color.TRANSPARENT
func load_preview(packet,bytes):
 raw=bytes;nodes=packet.get("nodes",[]);bases=packet.get("bases",[])
 var edge=int(packet.n)
 var pixels=PackedByteArray();pixels.resize(edge*edge*3)
 # Preserve terrain readability in the overhead editing view, including a
 # distinct deep-water class that the ordinary setup thumbnail combines.
 for j in bytes.size():
  var v=int(bytes[j]);var c=DEEP if v<=98 else WATER if v<128 else LAND.darkened(.15) if v<=150 else LAND
  pixels[j*3]=roundi(c.r*255);pixels[j*3+1]=roundi(c.g*255);pixels[j*3+2]=roundi(c.b*255)
 var img=Image.create_from_data(edge,edge,false,Image.FORMAT_RGB8,pixels)
 # Generated resource dots are informative only; authors may erase their
 # own additions, not template resources. Starts are separate markers.
 for node in nodes:
  if not node is Array or node.size()<3:continue
  var at=Vector2i(floori(float(node[0])),floori(float(node[1])))
  if at.x<0 or at.y<0 or at.x>=edge or at.y>=edge:continue
  var r=node[2]
  var kind=model.RESOURCES[int(r)] if (r is int or r is float) and int(r)>=0 and int(r)<3 else str(r)
  if RESOURCE_COLORS.has(kind):img.set_pixelv(at,RESOURCE_COLORS[kind].darkened(.15))
 base_texture=ImageTexture.create_from_image(img)
 restricted_terrain=mask_texture(model.edit_mask,edge)
 restricted_resources=mask_texture(model.resource_mask,edge)
 overlay_image=null
 dirty_overlay=true;update_overlay();queue_redraw()
func mask_texture(mask,edge):
 if mask.size()!=edge*edge:return null
 var pixels=PackedByteArray();pixels.resize(edge*edge*4)
 for j in mask.size():
  if mask[j]==0:pixels[j*4]=201;pixels[j*4+1]=76;pixels[j*4+2]=54;pixels[j*4+3]=75
 return ImageTexture.create_from_image(Image.create_from_data(edge,edge,false,Image.FORMAT_RGBA8,pixels))
func update_overlay():
 if model.n<=0:return
 if not dirty_overlay and tex_revision==model.revision:return
 var reset=not overlay_image or overlay_image.get_width()!=model.n
 if reset:
  overlay_image=Image.create_empty(model.n,model.n,false,Image.FORMAT_RGBA8)
  overlay_image.fill(Color.TRANSPARENT)
  for p in model.terrain:model.dirty_points[p]=true
  for p in model.resources:model.dirty_points[p]=true
 for p in model.dirty_points:
  if not model.in_bounds(p):continue
  var c=Color.TRANSPARENT
  if model.terrain.has(p):c=Color(color_for(model.terrain[p]),.8)
  if model.resources.has(p):c=RESOURCE_COLORS.get(model.resources[p][0],GOLD)
  overlay_image.set_pixelv(p,c)
 model.dirty_points.clear()
 if reset or not edit_texture:edit_texture=ImageTexture.create_from_image(overlay_image)
 else:edit_texture.update(overlay_image)
 tex_revision=model.revision;dirty_overlay=false
func _draw():
 draw_rect(Rect2(Vector2.ZERO,size),Color("0b1720"))
 if model.n<=0 or not base_texture:
  draw_string(FACE,Vector2(24,size.y*.5),"Generate and validate the template to begin painting.",HORIZONTAL_ALIGNMENT_LEFT,-1,15,GOLD)
  return
 var r=rect_map()
 var visible=r.intersection(Rect2(Vector2.ZERO,size))
 if visible.size.x<=0 or visible.size.y<=0:return
 var src=Rect2((visible.position-r.position)*model.n/r.size.x,visible.size*model.n/r.size.x)
 draw_texture_rect_region(base_texture,visible,src)
 if edit_texture:draw_texture_rect_region(edit_texture,visible,src)
 if show_mask and editor.brush!="erase":
  var mask=restricted_resources if editor.brush in model.RESOURCES else restricted_terrain
  if mask:draw_texture_rect_region(mask,visible,src)
 draw_rect(visible,Color("7e8f8f"),false,1.)
 var pitch=r.size.x/model.n
 if grid and pitch>=7.:
  var x0=clampi(floori(-r.position.x/pitch),0,model.n)
  var x1=clampi(ceili((size.x-r.position.x)/pitch),0,model.n)
  var y0=clampi(floori(-r.position.y/pitch),0,model.n)
  var y1=clampi(ceili((size.y-r.position.y)/pitch),0,model.n)
  for x in range(x0,x1+1):draw_line(Vector2(r.position.x+x*pitch,r.position.y+y0*pitch),Vector2(r.position.x+x*pitch,r.position.y+y1*pitch),Color(0,0,0,.18),1.)
  for y in range(y0,y1+1):draw_line(Vector2(r.position.x+x0*pitch,r.position.y+y*pitch),Vector2(r.position.x+x1*pitch,r.position.y+y*pitch),Color(0,0,0,.18),1.)
 for i in bases.size():
  if not bases[i] is Array or bases[i].size()<2:continue
  var p=r.position+Vector2(float(bases[i][0]),float(bases[i][1]))*pitch
  if not Rect2(Vector2.ZERO,size).grow(-11).has_point(p):continue
  var c=editor.seat_color(i)
  draw_circle(p,10.,Color("0b1720"))
  draw_circle(p,8.,c)
  draw_arc(p,10.,0,TAU,20,Color("f4ead4"),1.5,true)
  var text=str(i+1);var width=FACE.get_string_size(text,HORIZONTAL_ALIGNMENT_LEFT,-1,11).x
  draw_string(FACE,p+Vector2(-width*.5,4),text,HORIZONTAL_ALIGNMENT_LEFT,-1,11,Color("071018"))
 if model.in_bounds(hover_tile) and editor.can_paint():
  var d=1 if editor.fill_mode else editor.brush_size
  var p=point_at(hover_tile)-Vector2.ONE*pitch*d*.5
  draw_rect(Rect2(p,Vector2.ONE*pitch*d).intersection(Rect2(Vector2.ZERO,size)),Color(1,.95,.7,.9) if model.paint_allowed(hover_tile,editor.brush) else Color("ff7768"),false,maxf(1.,minf(2.,pitch*.4)))
func _gui_input(e):
 if e is InputEventMouseMotion:
  cursor=e.position;hover_tile=tile_at(cursor)
  if panning:pan+=e.relative;clamp_pan()
  elif dragging and model.in_bounds(hover_tile):
   model.line(last if model.in_bounds(last) else hover_tile,hover_tile,editor.brush,editor.brush_size,editor.stock)
   last=hover_tile;dirty_overlay=true;update_overlay()
  editor.cursor_feedback(hover_tile)
  queue_redraw();accept_event();return
 if not e is InputEventMouseButton:return
 cursor=e.position;hover_tile=tile_at(cursor)
 if e.button_index in [MOUSE_BUTTON_WHEEL_UP,MOUSE_BUTTON_WHEEL_DOWN] and e.pressed:
  zoom_by(1.25 if e.button_index==MOUSE_BUTTON_WHEEL_UP else .8,cursor)
 elif e.button_index in [MOUSE_BUTTON_MIDDLE,MOUSE_BUTTON_RIGHT]:panning=e.pressed
 elif e.button_index==MOUSE_BUTTON_LEFT:
  if e.pressed and editor.can_paint() and model.in_bounds(hover_tile):
   if editor.fill_mode:
    var ok=model.fill(hover_tile,editor.brush,raw)
    editor.stroke_complete(ok);dirty_overlay=true;update_overlay()
   else:
    dragging=true;last=hover_tile;model.begin_stroke();editor.stroke_started()
    model.stamp(last,editor.brush,editor.brush_size,editor.stock);dirty_overlay=true;update_overlay()
  elif not e.pressed and dragging:
   dragging=false
   if model.in_bounds(hover_tile):model.line(last,hover_tile,editor.brush,editor.brush_size,editor.stock)
   var ok=model.finish_stroke();editor.stroke_complete(ok);dirty_overlay=true;update_overlay()
 editor.cursor_feedback(hover_tile);queue_redraw();accept_event()
func finish_gesture():
 if dragging:dragging=false;var ok=model.finish_stroke();editor.stroke_complete(ok);dirty_overlay=true;update_overlay();queue_redraw()
 panning=false
