extends Control
# Editor-only overhead map. The validated renderer bytes remain authoritative;
# local brush edits are immediately tinted until the next service preview.
const Shapes=preload("res://scenario_shapes.gd")
const FACE=preload("res://ui/OpenSans-Semibold.ttf")
const GOLD=Color("edc889")
const LAND=Color("587c46")
const WATER=Color("22628a")
const DEEP=Color("133950")
const RESOURCE_COLORS={"food":Color("d8b64f"),"timber":Color("a66a3b"),"steel":Color("c8d5ed"),"oil":Color("c89c65")}
var editor
var model
var raw=PackedByteArray()
var base_texture:ImageTexture
var edit_texture:ImageTexture
var restricted_terrain:ImageTexture
var restricted_resources:ImageTexture
var removable_texture:ImageTexture
var authored_sites=[]
var authored_units=[]
var authored_berths=[]
var authored_regions=[]
var actual_sites={}
var actual_units={}
var oil_fields=[]
var show_mask=true
var overlay_image:Image
var nodes=[]
var bases=[]
var tex_revision=-1
var zoom=1.
var pan=Vector2.ZERO
var dragging=false
var shape_dragging=false
var shape_start=Vector2i(-1,-1)
var shape_end=Vector2i(-1,-1)
var shape_capture=[]
var shape_guide={}
var region_dragging=false
var region_start=Vector2i.ZERO
var panning=false
var last=Vector2i(-1,-1)
var hover_tile=Vector2i(-1,-1)
var cursor=Vector2.ZERO
var grid=true
var dirty_overlay=true
func _init(owner):
 editor=owner;model=editor.model
 mouse_filter=Control.MOUSE_FILTER_STOP
 focus_mode=Control.FOCUS_CLICK
 clip_contents=true
 texture_filter=CanvasItem.TEXTURE_FILTER_NEAREST
 mouse_default_cursor_shape=Control.CURSOR_CROSS
func _ready():mouse_exited.connect(func():if shape_dragging:cancel_shape(true))
func shape_signature():
 return [model.revision,editor.validated.get("hash",""),editor.geometry(),editor.shape_tool,editor.shape_brush(),editor.brush_size]
func begin_shape(tile):
 if not editor.can_shape() or not model.in_bounds(tile):return
 shape_dragging=true;shape_start=tile;shape_end=Vector2i(-1,-1);shape_capture=shape_signature()
 update_shape(tile)
 editor.set_notice("Shape preview only · requested tiles; protected tiles skipped. Release inside map; Esc cancels.",GOLD)
func update_shape(tile):
 if not shape_dragging or tile==shape_end:return
 shape_end=tile
 shape_guide=Shapes.geometry(shape_capture[3],shape_start,tile,shape_capture[5],model.n) if Rect2(Vector2.ZERO,size).has_point(cursor) else {}
 queue_redraw()
func cancel_shape(announce=false):
 if not shape_dragging:return false
 shape_dragging=false;shape_capture=[];shape_guide={};shape_start=Vector2i(-1,-1);shape_end=Vector2i(-1,-1)
 if announce:editor.set_notice("Shape canceled. No tiles changed.",GOLD)
 queue_redraw();return true
func release_shape(tile):
 if not shape_dragging:return
 var current=editor.can_shape() and shape_capture==shape_signature()
 var inside=Rect2(Vector2.ZERO,size).has_point(cursor) and model.in_bounds(tile)
 var start_tile=shape_start;var capture=shape_capture.duplicate()
 cancel_shape()
 if not current or not inside:
  editor.set_notice("Shape canceled: map revision or endpoint changed. No tiles changed.",Color("ff7768"));return
 var changed=model.apply_shape(capture[3],start_tile,tile,capture[4],capture[5])
 editor.stroke_complete(changed)
 dirty_overlay=true;update_overlay();queue_redraw()
 if not changed and model.error.is_empty() and model.blocked_points.is_empty():editor.set_notice("Shape contains no new terrain changes.",GOLD)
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
# Camera-only input. Never finish or cancel a brush gesture to make room for
# keyboard movement: the author controls when the current edit is released.
func keyboard_pan(direction:Vector2,fast=false)->bool:
 if direction==Vector2.ZERO or model.n<=0 or base_texture==null or dragging or shape_dragging or region_dragging or panning or model.painting:return false
 var stride=maxf(28.,minf(size.x,size.y)*.12)*(3. if fast else 1.)
 var old=pan
 pan-=direction.normalized()*stride
 clamp_pan()
 if pan==old:return false
 hover_tile=tile_at(cursor)
 editor.cursor_feedback(hover_tile)
 queue_redraw()
 return true

func zoom_by(factor,point):
 cancel_shape(true)
 var before=rect_map()
 var uv=(point-before.position)/before.size
 zoom=clampf(zoom*factor,1.,20.)
 var after=rect_map()
 pan+=point-(after.position+uv*after.size)
 clamp_pan();queue_redraw()
func fit():cancel_shape();zoom=1.;pan=Vector2.ZERO;queue_redraw()
func center_on_tile(tile:Vector2i):
 if not model.in_bounds(tile):return
 cancel_shape();pan=Vector2.ZERO;pan=size*.5-point_at(tile);clamp_pan();queue_redraw()
func color_for(brush):
 return LAND if brush=="land" else WATER if brush=="water" else DEEP if brush=="deep-water" else Color.TRANSPARENT
func load_preview(packet,bytes):
 raw=bytes;nodes=packet.get("nodes",[]);bases=packet.get("bases",[])
 authored_sites=packet.get("authoredSites",[]);authored_units=packet.get("authoredUnits",[]);authored_berths=packet.get("authoredBerths",[]);authored_regions=packet.get("authoredRegions",[]);oil_fields=packet.get("oilFields",[])
 actual_sites=index_actual(authored_sites);actual_units=index_actual(authored_units)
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
  var kind=model.V2_RESOURCES[int(r)] if (r is int or r is float) and int(r)>=0 and int(r)<4 else str(r)
  if RESOURCE_COLORS.has(kind):img.set_pixelv(at,RESOURCE_COLORS[kind].darkened(.15))
 for pad in oil_fields:
  if pad is Array and pad.size()>=2:
   var at=Vector2i(int(pad[0]),int(pad[1]))
   if model.in_bounds(at):img.set_pixelv(at,RESOURCE_COLORS.oil)
 base_texture=ImageTexture.create_from_image(img)
 restricted_terrain=mask_texture(model.edit_mask,edge)
 restricted_resources=mask_texture(model.resource_mask,edge)
 removable_texture=mask_texture(model.removal_mask,edge,true)
 overlay_image=null
 dirty_overlay=true;update_overlay();queue_redraw()
func mask_texture(mask,edge,removable=false):
 if mask.size()!=edge*edge:return null
 var pixels=PackedByteArray();pixels.resize(edge*edge*4)
 for j in mask.size():
  if removable and mask[j]>0:pixels[j*4]=83;pixels[j*4+1]=233;pixels[j*4+2]=213;pixels[j*4+3]=215
  elif not removable and mask[j]==0:pixels[j*4]=201;pixels[j*4+1]=76;pixels[j*4+2]=54;pixels[j*4+3]=75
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
  for p in model.removals:model.dirty_points[p]=true
 for p in model.dirty_points:
  if not model.in_bounds(p):continue
  var c=Color.TRANSPARENT
  if model.terrain.has(p):c=Color(color_for(model.terrain[p]),.8)
  if model.removals.has(p):c=Color("ed746e")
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
 if show_mask and editor.brush!="erase" and editor.tab==0 and editor.paint_mode==0:
  var mask=removable_texture if editor.brush=="remove" else restricted_resources if editor.brush in model.V2_RESOURCES else restricted_terrain
  if mask:draw_texture_rect_region(mask,visible,src)
 draw_rect(visible,Color("7e8f8f"),false,1.)
 var pitch=r.size.x/model.n
 if editor.region_active():draw_region_guides(r,pitch)
 elif model.v5() and editor.is_valid():draw_named_regions(r,pitch)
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
 if model.v2():draw_authored(r,pitch)
 if shape_dragging:draw_shape_guides(r,pitch)
 elif model.in_bounds(hover_tile) and editor.can_click_map():draw_click_intent(r,pitch)
 elif model.in_bounds(hover_tile) and editor.can_paint():
  var d=1 if editor.fill_mode or editor.shape_tool in ["rectangle","outline"] else editor.brush_size
  var p=point_at(hover_tile)-Vector2.ONE*pitch*d*.5
  draw_rect(Rect2(p,Vector2.ONE*pitch*d).intersection(Rect2(Vector2.ZERO,size)),Color(1,.95,.7,.9) if model.paint_allowed(hover_tile,editor.active_brush()) else Color("ff7768"),false,maxf(1.,minf(2.,pitch*.4)))
func draw_shape_guides(r,pitch):
 var viewport=Rect2(Vector2.ZERO,size)
 if shape_guide.is_empty():
  draw_string(FACE,Vector2(12,28),"Release inside the map · outside cancels",HORIZONTAL_ALIGNMENT_LEFT,-1,14,Color("ff7768"));return
 var color=Color("c7eae3") if shape_capture[4]=="erase-terrain" else Color("a9def4") if shape_capture[4]!="land" else Color("d0e8a7")
 for span in shape_guide.spans:
  var row=Rect2(r.position+Vector2(span.y,span.x)*pitch,Vector2(span.z-span.y+1,1)*pitch).intersection(viewport)
  if row.size.x>0 and row.size.y>0:draw_rect(row,Color(color,.22))
 var bounds:Rect2i=shape_guide.bounds
 var screen=Rect2(r.position+Vector2(bounds.position)*pitch,Vector2(bounds.size)*pitch).intersection(viewport)
 if screen.size.x>0 and screen.size.y>0:draw_rect(screen,color,false,2.)
 var title="%s • %d × %d bounds • %d requested tiles"%[str(shape_capture[3]).capitalize(),bounds.size.x,bounds.size.y,shape_guide.count]
 var panel_w=minf(size.x-14.,FACE.get_string_size(title,HORIZONTAL_ALIGNMENT_LEFT,-1,14).x+20.)
 draw_rect(Rect2(7,7,panel_w,31),Color("0d2631"));draw_string(FACE,Vector2(15,28),title,HORIZONTAL_ALIGNMENT_LEFT,panel_w-15.,14,color)
# Index preview positions once, not once per object on every hover/redraw.
func index_actual(rows):
 var out={}
 for row in rows:
  if row is Array and row.size()>=6:
   out[Vector2i(int(row[2]),int(row[3]))]=row
 return out
func actual_point(key,value,layer,geometry_current=null):
 var rows=actual_sites if layer=="site" else actual_units
 if geometry_current==true or geometry_current==null and editor.preview_geometry==editor.geometry():
  var row=rows.get(key,[])
  if row.size()>=6 and int(row[0])==int(value[0]) and str(row[1])==str(value[1]):
   if layer!="site" or not model.v4() or (row.size()>=7 and int(row[6])==int(value[2] if value.size()>2 else 0)):return Vector2(float(row[4]),float(row[5]))
 return Vector2(key)+Vector2.ONE*.5
func authored_at(tile,layer,owner=-1):
 var authored=model.sites if layer=="site" else model.units
 var best=tile;var distance=INF
 var geometry_current=editor.preview_geometry==editor.geometry()
 for p in authored:
  var value=authored[p]
  if owner>=0 and int(value[0])!=owner:continue
  var center=actual_point(p,value,layer,geometry_current)
  var d=editor.g.db.types.get(str(value[1]),{})
  var dims=Vector2(float(d.get("span",d.get("size",1))),float(d.get("size",1))) if layer=="site" else Vector2.ONE*1.4
  if layer=="site" and model.v4() and value.size()>2 and int(value[2])%2:dims=Vector2(dims.y,dims.x)
  var half=dims*.5+Vector2.ONE*.5
  var delta=(Vector2(tile)+Vector2.ONE*.5-center).abs()
  var score=delta.length_squared()
  if delta.x<=half.x and delta.y<=half.y and score<distance:best=p;distance=score
 return best
func draw_authored(r,pitch):
 var view=Rect2(Vector2.ZERO,size)
 var geometry_current=editor.preview_geometry==editor.geometry()
 var hovered=model.units.get(hover_tile,[])
 var highlighted=hovered.size()>2 and model.v3()
 for pad in oil_fields:
  if not pad is Array or pad.size()<3:continue
  var p=r.position+Vector2(float(pad[0])+.5,float(pad[1])+.5)*pitch
  if view.grow(-4).has_point(p):draw_circle(p,maxf(2.,minf(5.,pitch*.65)),RESOURCE_COLORS.oil)
 for tile in model.removals:
  var p=point_at(tile)
  if not view.grow(-5).has_point(p):continue
  var q=maxf(3.,minf(6.,pitch*.6));draw_line(p-Vector2.ONE*q,p+Vector2.ONE*q,Color("ff7768"),1.7,true);draw_line(p+Vector2(-q,q),p+Vector2(q,-q),Color("ff7768"),1.7,true)
 for layer in ["site","unit"]:
  var authored=model.sites if layer=="site" else model.units
  for key in authored:
   var value=authored[key];var p=r.position+actual_point(key,value,layer,geometry_current)*pitch
   if not view.grow(10).has_point(p):continue
   var c=editor.seat_color(int(value[0]));var d=editor.g.db.types.get(str(value[1]),{})
   if layer=="site":
    var dims=Vector2(float(d.get("span",d.get("size",1))),float(d.get("size",1)))*pitch
    if model.v4() and value.size()>2 and int(value[2])%2:dims=Vector2(dims.y,dims.x)
    dims=dims.max(Vector2.ONE*5.)
    var rect=Rect2(p-dims*.5,dims).intersection(view)
    if rect.size.x>0 and rect.size.y>0:draw_rect(rect,Color(c,.36));draw_rect(rect,c,false,1.5)
    if pitch>=3. and view.grow(-8).has_point(p):draw_string(FACE,p+Vector2(-3,4),"S",HORIZONTAL_ALIGNMENT_LEFT,-1,10,Color.WHITE)
    if model.v4() and model.berths.has(key) and view.grow(-9).has_point(p):
     var label=str(model.berths[key].size())
     draw_circle(p+Vector2(8,-8),8.,Color("10252c"));draw_string(FACE,p+Vector2(5,-4),label,HORIZONTAL_ALIGNMENT_LEFT,-1,10,GOLD)
   elif view.grow(-5).has_point(p):
    draw_circle(p,4.,Color("081018"));draw_circle(p,3.,c)
    if highlighted and value.size()>2 and value[0]==hovered[0] and value[2]==hovered[2]:
     draw_arc(p,6.,0,TAU,14,GOLD,1.5,true)
 for i in model.config.seats.size():
  var authored=model.config.seats[i].get("start")
  if authored==null or editor.is_valid():continue
  var p=point_at(Vector2i(int(authored[0]),int(authored[1])))
  if view.grow(-12).has_point(p):
   draw_arc(p,12.,0,TAU,24,editor.seat_color(i),2.,true)
   draw_string(FACE,p+Vector2(12,4),"Seat %d (draft)"%(i+1),HORIZONTAL_ALIGNMENT_LEFT,-1,12,GOLD)
func draw_click_intent(r,pitch):
 var p=point_at(hover_tile)
 if not editor.start_placing.is_empty():
  var c=editor.seat_color(editor.start_placing[0]);draw_arc(p,12,0,TAU,24,c,2.,true);draw_line(p-Vector2(7,0),p+Vector2(7,0),c,1.5);draw_line(p-Vector2(0,7),p+Vector2(0,7),c,1.5)
 elif model.v4() and editor.asset_layer=="berth":
  var at=authored_at(hover_tile,"site",editor.asset_seat)
  var value=model.sites.get(at,[])
  if not value.is_empty() and value[0]==editor.asset_seat:
   var center=r.position+actual_point(at,value,"site")*pitch
   draw_arc(center,maxf(10.,pitch*2.),0,TAU,24,editor.seat_color(editor.asset_seat),2.,true)
  else:draw_arc(p,10.,0,TAU,24,Color("ff7768"),2.,true)
 elif model.v3() and editor.asset_layer=="unit" and not editor.asset_erase:
  var entry=editor.catalog_entry(editor.asset_kind,"unit")
  for tile in model.group_tiles(hover_tile,editor.asset_count,clampi(int(entry.get("spacing",1)),1,4)):
   draw_circle(point_at(tile),maxf(3.,pitch*.5),editor.seat_color(editor.asset_seat),false,1.5)
 else:
  var d=editor.g.db.types.get(editor.asset_kind,{})
  var dims=Vector2(float(d.get("span",d.get("size",1))),float(d.get("size",1)))*pitch if editor.asset_layer=="site" else Vector2.ONE*maxf(7.,pitch)
  if model.v4() and editor.asset_layer=="site" and editor.asset_turn%2:dims=Vector2(dims.y,dims.x)
  dims=dims.max(Vector2.ONE*7.)
  draw_rect(Rect2(p-dims*.5,dims).intersection(Rect2(Vector2.ZERO,size)),Color("ff7768") if editor.asset_erase else editor.seat_color(editor.asset_seat),false,2.)
func draw_named_regions(r,pitch):
 for region in authored_regions:
  if not region is Dictionary:continue
  var area=Rect2i(int(region.get("x",-1)),int(region.get("y",-1)),int(region.get("width",0)),int(region.get("height",0)))
  if not Rect2i(0,0,model.n,model.n).encloses(area) or area.size.x<=0 or area.size.y<=0:continue
  region_outline(area,r,pitch,Color("b5a1e8"),str(region.get("name","")).left(36))
func region_outline(rect,r,pitch,color,label_text):
 if rect.size.x<=0 or rect.size.y<=0:return
 var screen=Rect2(r.position+Vector2(rect.position)*pitch,Vector2(rect.size)*pitch)
 var visible=screen.intersection(Rect2(Vector2.ZERO,size))
 if visible.size.x<=0 or visible.size.y<=0:return
 draw_rect(visible,Color(color,.13));draw_rect(visible,color,false,2.)
 if Rect2(Vector2.ZERO,size).has_point(screen.position):
  draw_string(FACE,screen.position+Vector2(4,14),label_text,HORIZONTAL_ALIGNMENT_LEFT,-1,12,color)
func draw_region_guides(r,pitch):
 var panel=editor.region_panel
 if not is_instance_valid(panel):return
 var map=Rect2i(0,0,model.n,model.n)
 var source=panel.source
 if region_dragging:
  var corner=Vector2i(mini(region_start.x,hover_tile.x),mini(region_start.y,hover_tile.y))
  var other=Vector2i(maxi(region_start.x,hover_tile.x),maxi(region_start.y,hover_tile.y))
  source=Rect2i(corner,other-corner+Vector2i.ONE)
 if panel.has_source or region_dragging:
  region_outline(source,r,pitch,Color("6ddfd7") if map.encloses(source) else Color("ff7768"),"SOURCE %d×%d"%[source.size.x,source.size.y])
 if panel.has_source and (panel.has_target or editor.region_pick_mode=="destination"):
  var destination=panel.destination_rect()
  if editor.region_pick_mode=="destination" and model.in_bounds(hover_tile):destination.position=hover_tile
  region_outline(destination,r,pitch,GOLD if map.encloses(destination) else Color("ff7768"),"TARGET %d×%d"%[destination.size.x,destination.size.y])
func _gui_input(e):
 if e is InputEventKey and e.pressed and e.keycode in [KEY_LEFT,KEY_RIGHT,KEY_UP,KEY_DOWN] and not e.ctrl_pressed and not e.alt_pressed and not e.meta_pressed:
  editor.keyboard_pan_key(e)
  accept_event()
  return
 if e is InputEventMouseMotion:
  cursor=e.position;hover_tile=tile_at(cursor)
  if editor.has_method("navigation_blocks") and editor.navigation_blocks(global_position+cursor) and (dragging or shape_dragging or region_dragging or panning):
   finish_gesture();queue_redraw();accept_event();return
  if panning:pan+=e.relative;clamp_pan()
  elif shape_dragging:update_shape(hover_tile)
  elif dragging and model.in_bounds(hover_tile):
   model.line(last if model.in_bounds(last) else hover_tile,hover_tile,editor.active_brush(),editor.brush_size,editor.stock)
   last=hover_tile;dirty_overlay=true;update_overlay()
  editor.cursor_feedback(hover_tile)
  queue_redraw();accept_event();return
 if not e is InputEventMouseButton:return
 cursor=e.position;hover_tile=tile_at(cursor)
 if editor.has_method("navigation_blocks") and editor.navigation_blocks(global_position+cursor):
  if dragging or shape_dragging or region_dragging or panning:finish_gesture()
  accept_event();return
 if e.button_index in [MOUSE_BUTTON_WHEEL_UP,MOUSE_BUTTON_WHEEL_DOWN] and e.pressed:
  zoom_by(1.25 if e.button_index==MOUSE_BUTTON_WHEEL_UP else .8,cursor)
 elif e.button_index in [MOUSE_BUTTON_MIDDLE,MOUSE_BUTTON_RIGHT]:
  if e.pressed:cancel_shape(true)
  panning=e.pressed
 elif e.button_index==MOUSE_BUTTON_LEFT:
  if e.pressed and editor.region_can_pick() and model.in_bounds(hover_tile):
   if editor.region_pick_mode=="source":region_dragging=true;region_start=hover_tile
   else:editor.region_select_target(hover_tile)
  elif not e.pressed and region_dragging:
   region_dragging=false
   if model.in_bounds(hover_tile):editor.region_select_source(region_start,hover_tile)
   else:editor.set_notice("Source rectangle must remain fully on the map. Nothing changed.",Color("ff7768"))
  elif not e.pressed and shape_dragging:release_shape(hover_tile)
  elif e.pressed and editor.can_shape() and model.in_bounds(hover_tile):begin_shape(hover_tile)
  elif e.pressed and editor.can_click_map() and model.in_bounds(hover_tile):editor.map_click(hover_tile)
  elif e.pressed and editor.can_paint() and model.in_bounds(hover_tile):
   if editor.active_brush() in ["erase-site","erase-unit"]:
    var at=authored_at(hover_tile,"site" if editor.active_brush()=="erase-site" else "unit")
    model.begin_stroke();model.stamp(at,editor.active_brush(),1);editor.stroke_complete(model.finish_stroke());dirty_overlay=true;update_overlay()
   elif editor.fill_mode:
    var ok=model.fill(hover_tile,editor.active_brush(),raw)
    editor.stroke_complete(ok);dirty_overlay=true;update_overlay()
   else:
    dragging=true;last=hover_tile;model.begin_stroke();editor.stroke_started()
    var at=authored_at(last,"site") if editor.active_brush()=="erase-site" else authored_at(last,"unit") if editor.active_brush()=="erase-unit" else last
    model.stamp(at,editor.active_brush(),editor.brush_size,editor.stock);dirty_overlay=true;update_overlay()
  elif not e.pressed and dragging:
   dragging=false
   if model.in_bounds(hover_tile):model.line(last,hover_tile,editor.active_brush(),editor.brush_size,editor.stock)
   var ok=model.finish_stroke();editor.stroke_complete(ok);dirty_overlay=true;update_overlay()
 editor.cursor_feedback(hover_tile);queue_redraw();accept_event()
func finish_gesture():
 cancel_shape()
 region_dragging=false
 if dragging:dragging=false;var ok=model.finish_stroke();editor.stroke_complete(ok);dirty_overlay=true;update_overlay();queue_redraw()
 panning=false
