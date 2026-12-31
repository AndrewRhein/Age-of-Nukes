extends Panel
## Lightweight editor-only map overview using the current validated raster
## by reference. Navigation never paints, edits a draft, or sends a match op.
const FACE=preload("res://ui/OpenSans-Semibold.ttf")
const GOLD=Color("edc889")
const FADE=Color("a2b7bf")
const WARN=Color("f1ae70")
const WIDTH=208.
const HEIGHT=276.
var editor
var title_label:Label
var map_view:Control
var x_box:LineEdit
var y_box:LineEdit
var jump_button:Button
var fit_button:Button
var close_button:Button
var status:Label
var current=false
var current_hash=""
var raster:Texture2D
var last_signature=[]
var last_error=""
class Overview extends Control:
 var nav
 var dragging=false
 func _init(parent):nav=parent
 func _ready():mouse_filter=Control.MOUSE_FILTER_STOP;clip_contents=true;texture_filter=CanvasItem.TEXTURE_FILTER_NEAREST
 func map_rect()->Rect2:
  var side=minf(size.x,size.y);return Rect2((size-Vector2.ONE*side)*.5,Vector2.ONE*side)
 func tile_at(at:Vector2)->Vector2i:
  var r=map_rect()
  if not r.has_point(at) or not nav.current:return Vector2i(-1,-1)
  var uv=(at-r.position)/r.size
  return Vector2i(floori(uv.x*nav.editor.model.n),floori(uv.y*nav.editor.model.n))
 func point_at(tile:Vector2i)->Vector2:
  var r=map_rect();return r.position+(Vector2(tile)+Vector2.ONE*.5)*r.size/nav.editor.model.n
 func viewport_outline()->Rect2:
  if not nav.current:return Rect2()
  var r=map_rect();var tiles=nav.visible_tiles()
  return Rect2(r.position+tiles.position*r.size/nav.editor.model.n,tiles.size*r.size/nav.editor.model.n)
 func _draw():
  draw_rect(Rect2(Vector2.ZERO,size),Color("0c1923"))
  if not nav.current or not nav.raster:
   draw_string(FACE,Vector2(11,size.y*.5),"Validate current draft",HORIZONTAL_ALIGNMENT_LEFT,size.x-20.,13,FADE);return
  var r=map_rect()
  draw_texture_rect(nav.raster,r,false)
  draw_rect(r,Color("7d9098"),false,1.)
  # Only current actual preview bases, already shown on the editor map.
  for i in nav.editor.map_canvas.bases.size():
   var row=nav.editor.map_canvas.bases[i]
   if not row is Array or row.size()<2:continue
   var p=r.position+Vector2(float(row[0]),float(row[1]))*r.size/nav.editor.model.n
   if r.has_point(p):
    draw_circle(p,3.3,Color("071720"));draw_circle(p,2.5,nav.editor.seat_color(i))
  var box=viewport_outline()
  if box.size.x>0 and box.size.y>0:draw_rect(box,Color(1.,.87,.5,.12));draw_rect(box,GOLD,false,2.)
 func _gui_input(event):
  if event is InputEventMouseButton and event.button_index==MOUSE_BUTTON_LEFT:
   if event.pressed:
    var tile=tile_at(event.position)
    dragging=nav.editor.model.in_bounds(tile) and nav.can_move()
    if dragging:nav.recenter(tile)
   else:dragging=false
   accept_event();return
  if event is InputEventMouseMotion:
   if dragging:
    var tile=tile_at(event.position)
    if not nav.can_move():dragging=false
    elif nav.editor.model.in_bounds(tile):nav.recenter(tile)
   accept_event();return
  # Never let any pointer action through to terrain/object tools beneath.
  if event is InputEventMouseButton:accept_event()
func _init(owner):editor=owner
func _ready():
 mouse_filter=Control.MOUSE_FILTER_STOP;clip_contents=true
 var skin=StyleBoxFlat.new();skin.bg_color=Color("142a35");skin.border_color=Color("bd9b62");skin.set_border_width_all(1);skin.set_corner_radius_all(7);add_theme_stylebox_override("panel",skin)
 size=Vector2(WIDTH,HEIGHT)
 title_label=Label.new();title_label.text="Map overview";title_label.add_theme_font_override("font",FACE);title_label.add_theme_font_size_override("font_size",14);title_label.add_theme_color_override("font_color",GOLD);add_child(title_label);put(title_label,9,5,155,24)
 close_button=make_button("×",func():editor.toggle_navigation());close_button.tooltip_text="Collapse map overview (M)";put(close_button,174,5,27,26)
 map_view=Overview.new(self);add_child(map_view);put(map_view,17,35,174,174)
 map_view.tooltip_text="Current actual validated terrain. Gold frame is the visible main map area. Click/drag to recenter; zoom does not change."
 x_box=LineEdit.new();x_box.placeholder_text="Tile X";x_box.max_length=4;x_box.tooltip_text="Exact zero-based map column";add_child(x_box);put(x_box,7,214,63,28)
 y_box=LineEdit.new();y_box.placeholder_text="Tile Y";y_box.max_length=4;y_box.tooltip_text="Exact zero-based map row";add_child(y_box);put(y_box,73,214,63,28)
 jump_button=make_button("Jump",jump);jump_button.tooltip_text="Center the exact tile at current zoom. No draft changes.";put(jump_button,139,214,62,28)
 fit_button=make_button("Fit",fit);fit_button.tooltip_text="Fit the whole current validated map.";put(fit_button,7,248,42,25)
 status=Label.new();status.text="Validate draft";status.clip_text=true;status.add_theme_font_override("font",FACE);status.add_theme_font_size_override("font_size",11);status.add_theme_color_override("font_color",FADE);add_child(status);put(status,54,249,148,23)
 x_box.text_submitted.connect(func(_value):jump());y_box.text_submitted.connect(func(_value):jump())
 refresh()
func put(node,x,y,w,h):
 node.position=Vector2(x,y);node.size=Vector2(w,h)
func make_button(text,action):
 var b=Button.new();b.text=text;b.add_theme_font_override("font",FACE);b.add_theme_font_size_override("font_size",13);b.pressed.connect(action);add_child(b);return b
func place_on(canvas_rect:Rect2):
 position=canvas_rect.position+Vector2(canvas_rect.size.x-WIDTH-8.,8.)
# Dock the overview beside the contextual inspector, never on top of
# authored canvas tiles. Camera/validation behavior remains unchanged.
func place_docked(rect:Rect2):
 position=rect.position;size=rect.size
 if not is_instance_valid(map_view):return
 var side=minf(size.y-36.,size.x*.52)
 var right=side+15.;var rw=size.x-right-8.
 put(title_label,8,3,size.x-42.,25)
 put(close_button,size.x-35.,3,28,25)
 put(map_view,7,29,side,side)
 var half=(rw-4.)*.5
 put(x_box,right,31,half,27);put(y_box,right+half+4.,31,half,27)
 put(jump_button,right,62,half,26);put(fit_button,right+half+4.,62,half,26)
 put(status,right,92,rw,25)
func can_move()->bool:
 return visible and current and editor.navigation_allowed() and editor.validated.get("hash","")==current_hash
func visible_tiles()->Rect2:
 var c=editor.map_canvas;var r=c.rect_map()
 if not current or editor.model.n<=0 or r.size.x<=0.:return Rect2()
 var view=r.intersection(Rect2(Vector2.ZERO,c.size))
 if view.size.x<=0 or view.size.y<=0:return Rect2()
 return Rect2((view.position-r.position)*editor.model.n/r.size,view.size*editor.model.n/r.size)
func show_status(message:String,warn=false):
 status.text=message;status.tooltip_text=message;status.add_theme_color_override("font_color",WARN if warn else FADE)
func refresh():
 if not is_instance_valid(map_view):return
 var c=editor.map_canvas
 var allowed=visible and editor.navigation_allowed()
 var hash_value=str(editor.validated.get("hash","")) if allowed else ""
 var tex=c.base_texture if allowed else null
 var texture_id=tex.get_instance_id() if tex else 0
 var signature=[allowed,hash_value,editor.model.revision,editor.model.n,texture_id,c.zoom,c.pan,c.size]
 if last_signature==signature:return
 last_signature=signature;current=allowed;current_hash=hash_value;raster=tex
 x_box.editable=current;y_box.editable=current;jump_button.disabled=not current;fit_button.disabled=not current
 if not current:
  map_view.dragging=false;last_error="";show_status("Validate current draft",true)
 else:
  if not last_error.is_empty():last_error=""
  var center=c.tile_at(c.size*.5)
  show_status("Center %d,%d · %.1f×"%[center.x,center.y,c.zoom] if editor.model.in_bounds(center) else "Center outside map · %.1f×"%c.zoom)
 map_view.queue_redraw()
func recenter(tile:Vector2i)->bool:
 if not can_move() or not editor.model.in_bounds(tile):return false
 last_error="";editor.map_canvas.center_on_tile(tile);refresh();return true
func jump():
 if not can_move():return
 var x=x_box.text.strip_edges();var y=y_box.text.strip_edges()
 if not x.is_valid_int() or not y.is_valid_int():
  last_error="Enter whole tile X and Y.";show_status(last_error,true);return
 var tile=Vector2i(int(x),int(y))
 if not editor.model.in_bounds(tile):
  last_error="Tile range is 0–%d."%(editor.model.n-1);show_status(last_error,true);return
 recenter(tile)
func fit():
 if can_move():last_error="";editor.map_canvas.fit();refresh()
func cancel_pointer():
 if is_instance_valid(map_view):map_view.dragging=false
