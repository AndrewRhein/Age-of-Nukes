extends Control
## Generic read-only actual-map rectangle picker. Emits only an explicitly
## completed in-bounds authoring selection. No scenario/schema mutation,
## runtime orders, guessed terrain or generated positions.
signal selection_changed(rect:Rect2i)
signal selection_rejected(message:String)
const PreviewMap=preload("res://scenario_preview_image.gd")
const FACE=preload("res://ui/OpenSans-Semibold.ttf")
const GOLD=Color("edc889")
const FADE=Color("a2b7bf")
const WARN=Color("ff7768")
var edge=0
var texture:ImageTexture
var selection=Rect2i()
var others=[]
var zoom=1.
var pan=Vector2.ZERO
var dragging=false
var panning=false
var start=Vector2i.ZERO
var hover=Vector2i(-1,-1)
var locked=false
# Workbench overview can remain navigable without allowing implicit edits.
# Existing standalone region tools retain rectangle picking by default.
var pick_enabled=true
var source_key=""
# Optional borrowed native world; owns no assets, orders or game state.
# Standalone rectangle pickers remain exact overhead only.
var world_view
var want_rendered=false
var world_initial_fit=false
var scope_guard=Callable()
func scope_current()->bool:return not scope_guard.is_valid() or bool(scope_guard.call())
func has_world()->bool:return is_instance_valid(world_view) and world_view.valid and world_view.current_hash==source_key and world_view.edge==edge
func is_rendered()->bool:return want_rendered and has_world() and scope_current()
func attach_world(view):
 world_view=view;want_rendered=true;dragging=false;panning=false
func world_attached(fit_new=false):
 if has_world():world_view.set_extent(size);world_view.sync_camera()
 # A pending detached geometry response replaces a hidden JSON pane.
 # Its first visible layout arrives after setup, so initial fit must
 # use the actual viewport extent, not the old hidden minimum size.
 world_initial_fit=fit_new
 if fit_new:_fit_world_after_layout()
 queue_redraw()
func _fit_world_after_layout():
 await get_tree().process_frame
 if world_initial_fit and is_rendered():
  world_initial_fit=false;world_view.set_extent(size);world_view.fit();queue_redraw()

func detach_world():
 if is_instance_valid(world_view):world_view.suspend()
 world_view=null;want_rendered=false;world_initial_fit=false;dragging=false;panning=false;queue_redraw()
func set_rendered(on:bool)->bool:
 world_initial_fit=false;dragging=false;panning=false;want_rendered=on and has_world() and scope_current()
 if is_instance_valid(world_view):
  if is_rendered():world_view.set_extent(size);world_view.sync_camera()
  else:world_view.suspend()
 queue_redraw();return is_rendered()
func display_zoom()->float:return world_view.scale if is_rendered() else zoom
func validated_ready()->bool:return scope_current() and texture!=null and edge>0

var last_message=""
func _ready():
 mouse_filter=Control.MOUSE_FILTER_STOP;mouse_default_cursor_shape=Control.CURSOR_CROSS
 clip_contents=true;texture_filter=CanvasItem.TEXTURE_FILTER_NEAREST
 custom_minimum_size=Vector2(240,220);size_flags_horizontal=Control.SIZE_EXPAND_FILL
 resized.connect(func():
  clamp_pan()
  if is_rendered():world_view.set_extent(size)
  queue_redraw())
 visibility_changed.connect(func():
  if not is_instance_valid(world_view):return
  if is_visible_in_tree() and is_rendered():world_view.set_extent(size);world_view.sync_camera()
  else:world_view.suspend())
func setup(raw:PackedByteArray,n:int,rect:Rect2i,packet:Dictionary={},doc:Dictionary={},palette:Array=[],context_key:String=""):
 # A changed actual geometry or preview identity invalidates an in-flight
 # gesture. Numeric selection remains explicit; no clipping silently.
 if context_key!=source_key or n!=edge:
  dragging=false;panning=false;source_key=context_key;fit()
 edge=n
 texture=null
 if n>0 and n<=512 and raw.size()==n*n:
  var rendered=PreviewMap.render(raw,n,packet,doc,palette)
  if not rendered.is_empty():texture=ImageTexture.create_from_image(rendered.image)
 set_selection(rect)
 queue_redraw()
func set_selection(rect:Rect2i):
 selection=rect
 queue_redraw()
func set_other_regions(rows:Array):
 others=[]
 for row in rows:
  if row is Dictionary and row.get("rect") is Rect2i and valid_rect(row.rect):
   others.append({"rect":row.rect,"name":str(row.get("name","")).left(32)})
   if others.size()>=64:break
 queue_redraw()
func set_locked(value:bool):
 locked=value
 if locked:dragging=false;panning=false
 queue_redraw()
func set_pick_enabled(value:bool):
 if value==pick_enabled:return
 pick_enabled=value;dragging=false;panning=false;last_message=""
 mouse_default_cursor_shape=Control.CURSOR_CROSS if value else Control.CURSOR_ARROW
 queue_redraw()
func fit():
 world_initial_fit=false
 if is_rendered():world_view.fit()
 else:zoom=1.;pan=Vector2.ZERO
 queue_redraw()
func map_rect():
 var side=maxf(1.,minf(size.x-20.,size.y-26.))*zoom
 return Rect2((size-Vector2.ONE*side)*.5+pan,Vector2.ONE*side)
func tile_at(point:Vector2):
 if edge<=0 or not scope_current():return Vector2i(-1,-1)
 if is_rendered():
  var p=world_view.at(point);return Vector2i(floori(p.x),floori(p.y))
 var r=map_rect()
 var u=(point-r.position)/r.size
 return Vector2i(floori(u.x*edge),floori(u.y*edge))
func point_at(tile:Vector2i):
 if is_rendered():return world_view.project(Vector2(tile)+Vector2.ONE*.5)
 var r=map_rect()
 return r.position+(Vector2(tile)+Vector2.ONE*.5)*r.size.x/maxf(1.,edge)
func valid_rect(rect:Rect2i):
 return edge>0 and rect.size.x>0 and rect.size.y>0 and Rect2i(0,0,edge,edge).encloses(rect)
func in_bounds(tile:Vector2i):return tile.x>=0 and tile.y>=0 and tile.x<edge and tile.y<edge
func clamp_pan():
 var half=map_rect().size*.5;var limit=Vector2(maxf(0.,half.x+size.x*.5-36.),maxf(0.,half.y+size.y*.5-36.))
 pan=pan.clamp(-limit,limit)
func zoom_by(factor:float,point:Vector2):
 if not validated_ready():return
 if is_rendered():world_view.zoom_by(factor,point);queue_redraw();return
 var before=map_rect();var u=(point-before.position)/before.size
 zoom=clampf(zoom*factor,1.,20.)
 pan+=point-(map_rect().position+u*map_rect().size)
 clamp_pan();queue_redraw()
func focus_rect(rect:Rect2i):
 world_initial_fit=false
 if not valid_rect(rect) or not validated_ready():return
 if is_rendered():
  world_view.focus=Vector2(rect.position)+Vector2(rect.size)*.5
  # Orthographic projection: derive screen extent at scale 1 from exact
  # four tile edges, with visible padding and bounded object-detail scale.
  world_view.scale=1.;world_view.update_camera_pose()
  var poly=world_polygon(rect);var lo=poly[0];var hi=poly[0]
  for p in poly:lo=lo.min(p);hi=hi.max(p)
  var span=(hi-lo).max(Vector2.ONE)
  world_view.scale=clampf(minf((size.x-36.)/span.x,(size.y-60.)/span.y),world_view.min_scale(),1.25)
  world_view.clamp_focus();world_view.sync_camera();queue_redraw();return
 zoom=clampf(float(edge)/maxf(24.,maxi(rect.size.x,rect.size.y)*1.5),1.,20.)
 pan=Vector2.ZERO
 var center=Vector2(rect.position)+Vector2(rect.size)*.5
 var r=map_rect()
 pan=size*.5-(r.position+center*r.size.x/edge)
 clamp_pan();queue_redraw()
func drag_rect(a:Vector2i,b:Vector2i):
 var pos=Vector2i(mini(a.x,b.x),mini(a.y,b.y));var end=Vector2i(maxi(a.x,b.x),maxi(a.y,b.y))
 return Rect2i(pos,end-pos+Vector2i.ONE)
func region_outline(rect:Rect2i,map:Rect2,which:Color,label:String,fill:bool):
 if rect.size.x<=0 or rect.size.y<=0 or edge<=0:return
 var pitch=map.size.x/edge
 var r=Rect2(map.position+Vector2(rect.position)*pitch,Vector2(rect.size)*pitch)
 var visible=r.intersection(Rect2(Vector2.ZERO,size))
 if visible.size.x<=0 or visible.size.y<=0:return
 if fill:draw_rect(visible,Color(which,.18))
 draw_rect(visible,which,false,2.)
 if Rect2(Vector2.ZERO,size).has_point(r.position+Vector2(3,12)):
  draw_string(FACE,r.position+Vector2(3,12),label,HORIZONTAL_ALIGNMENT_LEFT,-1,11,which)
func world_polygon(rect:Rect2i)->PackedVector2Array:
 return PackedVector2Array([world_view.project(Vector2(rect.position)),world_view.project(Vector2(rect.end.x,rect.position.y)),world_view.project(Vector2(rect.end)),world_view.project(Vector2(rect.position.x,rect.end.y))])
func world_outline(rect:Rect2i,which:Color,label:String,fill:bool):
 if rect.size.x<=0 or rect.size.y<=0:return
 var poly=world_polygon(rect)
 var view=PackedVector2Array([Vector2.ZERO,Vector2(size.x,0),Vector2(size.x,size.y-22.),Vector2(0,size.y-22.)])
 for clipped in Geometry2D.intersect_polygons(poly,view):
  if clipped.size()<3:continue
  if fill:draw_colored_polygon(clipped,Color(which,.16))
  var line=clipped.duplicate();line.append(clipped[0]);draw_polyline(line,which,2.,true)
 if Rect2(Vector2.ZERO,Vector2(size.x,size.y-22.)).has_point(poly[0]+Vector2(3,-4)) and not label.is_empty():draw_string(FACE,poly[0]+Vector2(3,-4),label,HORIZONTAL_ALIGNMENT_LEFT,-1,11,which)
func _draw_world():
 draw_texture_rect(world_view.texture(),Rect2(Vector2.ZERO,size),false)
 for item in others:
  if item.rect!=selection:world_outline(item.rect,Color("76bfc9"),item.name,false)
 var rect=drag_rect(start,hover) if dragging else selection
 world_outline(rect,GOLD if valid_rect(rect) else WARN,"%d × %d"%[rect.size.x,rect.size.y],true)
 if in_bounds(hover) and not dragging:world_outline(Rect2i(hover,Vector2i.ONE),Color(1.,.95,.7,.8),"",false)
 var text="Wheel zoom · right drag pan · left drag rectangle" if pick_enabled else "Wheel zoom · right drag pan · Set area to draw"
 if in_bounds(hover):text="Tile %d,%d · %d%% world zoom"%[hover.x,hover.y,roundi(world_view.scale*100.)]
 if not last_message.is_empty():text=last_message
 elif world_view.clipped_detail:text+=" · zoom in for objects"
 draw_rect(Rect2(0,size.y-22,size.x,22),Color("0a151ddc"));draw_string(FACE,Vector2(8,size.y-6),text.left(90),HORIZONTAL_ALIGNMENT_LEFT,-1,12,WARN if not last_message.is_empty() else FADE)
func _draw():
 draw_rect(Rect2(Vector2.ZERO,size),Color("0d1d28"))
 if not validated_ready():
  draw_string(FACE,Vector2(12,size.y*.5),"No current actual map preview.",HORIZONTAL_ALIGNMENT_LEFT,-1,14,FADE)
  draw_string(FACE,Vector2(12,size.y*.5+20),"Use exact tile fields or validate the scenario first.",HORIZONTAL_ALIGNMENT_LEFT,-1,12,FADE)
  return
 if is_rendered():_draw_world();return
 var r=map_rect();var view=Rect2(Vector2.ZERO,size);var visible=r.intersection(view)
 if visible.size.x>0 and visible.size.y>0:
  var src=Rect2((visible.position-r.position)*texture.get_width()/r.size.x,visible.size*texture.get_width()/r.size.x)
  draw_texture_rect_region(texture,visible,src)
  draw_rect(visible,FADE,false,1.)
 var pitch=r.size.x/edge
 if pitch>=9.:
  var x0=clampi(floori(-r.position.x/pitch),0,edge);var x1=clampi(ceili((size.x-r.position.x)/pitch),0,edge)
  var y0=clampi(floori(-r.position.y/pitch),0,edge);var y1=clampi(ceili((size.y-r.position.y)/pitch),0,edge)
  for x in range(x0,x1+1):draw_line(Vector2(r.position.x+x*pitch,r.position.y+y0*pitch),Vector2(r.position.x+x*pitch,r.position.y+y1*pitch),Color(0.,0.,0.,.25),1.)
  for y in range(y0,y1+1):draw_line(Vector2(r.position.x+x0*pitch,r.position.y+y*pitch),Vector2(r.position.x+x1*pitch,r.position.y+y*pitch),Color(0.,0.,0.,.25),1.)
 for item in others:
  if item.rect!=selection:region_outline(item.rect,r,Color("76bfc9"),item.name,false)
 var rect=drag_rect(start,hover) if dragging else selection
 region_outline(rect,r,GOLD if valid_rect(rect) else WARN,"%d × %d"%[rect.size.x,rect.size.y],true)
 if in_bounds(hover) and not dragging:
  var point=point_at(hover);draw_rect(Rect2(point-Vector2.ONE*pitch*.5,Vector2.ONE*pitch).intersection(view),Color(1.,.95,.7,.8),false,1.)
 var text="Wheel zoom · right drag pan · left drag rectangle" if pick_enabled else "Wheel zoom · right drag pan · Set area to draw"
 if in_bounds(hover):text="Tile %d,%d · %d%% zoom"%[hover.x,hover.y,roundi(zoom*100.)]
 if not last_message.is_empty():text=last_message
 draw_rect(Rect2(0,size.y-22,size.x,22),Color("0a151ddc"));draw_string(FACE,Vector2(8,size.y-6),text.left(90),HORIZONTAL_ALIGNMENT_LEFT,-1,12,WARN if not last_message.is_empty() else FADE)
func _gui_input(e):
 if not scope_current():
  dragging=false;panning=false
  if is_instance_valid(world_view):world_view.suspend()
  if pick_enabled:selection_rejected.emit("Scenario changed: selection not changed.")
  set_pick_enabled(false);queue_redraw();accept_event();return
 if e is InputEventMouseMotion:
  hover=tile_at(e.position)
  if panning and not locked:
   if is_rendered():world_view.pan_by(e.relative)
   else:pan+=e.relative;clamp_pan()
   hover=tile_at(e.position)
  queue_redraw();accept_event();return
 if not e is InputEventMouseButton:return
 if e.pressed:world_initial_fit=false
 hover=tile_at(e.position)
 if locked or not validated_ready():accept_event();return
 if e.button_index in [MOUSE_BUTTON_WHEEL_UP,MOUSE_BUTTON_WHEEL_DOWN] and e.pressed:
  zoom_by(1.25 if e.button_index==MOUSE_BUTTON_WHEEL_UP else .8,e.position)
 elif e.button_index in [MOUSE_BUTTON_RIGHT,MOUSE_BUTTON_MIDDLE]:
  panning=e.pressed;dragging=false
 elif e.button_index==MOUSE_BUTTON_LEFT and pick_enabled:
  if e.pressed and in_bounds(hover):
   dragging=true;start=hover;last_message=""
  elif not e.pressed and dragging:
   dragging=false
   var rect=drag_rect(start,hover)
   if in_bounds(hover) and valid_rect(rect):
    selection=rect;last_message="";selection_changed.emit(rect)
   else:
    last_message="Outside map: selection not changed.";selection_rejected.emit(last_message)
 queue_redraw();accept_event()
