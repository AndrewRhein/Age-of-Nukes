extends Control
# Editor-only overhead map. The validated renderer bytes remain authoritative;
# local brush edits are immediately tinted until the next service preview.
const WorldView=preload("res://scenario_world_view.gd")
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
const SurfaceTerrain=preload("res://terrain.gd")
var accepted_surface=PackedByteArray()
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
var world_view
# One private renderer, borrowed by the modal trigger picker. Main canvas
# never drives its camera or paint input while borrowed.
var borrowed_world={}
var view_button:Button
var want_rendered=true
var world_failed=false
var world_revision=-1
var world_values={}
var pending_image:Image
var pending_texture:ImageTexture
var latest_world_packet={}
# Accepted local neutral opening poses are also available without a 3D source.
var relocation_visual_hash=""
var relocation_visual_rev=-1
var relocation_visual_rows=[]
var latest_world_bytes=PackedByteArray()
var overhead_signature=[]
var mask_signature=[]
var marker_revision=-1
var marker_buckets={}

func _init(owner):
 editor=owner;model=editor.model
 mouse_filter=Control.MOUSE_FILTER_STOP
 clip_contents=true
 texture_filter=CanvasItem.TEXTURE_FILTER_NEAREST
 mouse_default_cursor_shape=Control.CURSOR_CROSS
func _ready():
 mouse_exited.connect(func():if shape_dragging:cancel_shape(true))
 # Missing or older render sources retain the exact overhead editor.
 if editor.g.vis==null or editor.g.vis.get_script()!=WorldView.Visuals:return
 world_view=WorldView.new(editor.g.vis);add_child(world_view)
 world_view.set_surface_edges(editor.g.terrain_edges)
 view_button=Button.new();view_button.name="EditorWorldMode";view_button.text="World view";view_button.focus_mode=Control.FOCUS_NONE;view_button.mouse_filter=Control.MOUSE_FILTER_STOP;view_button.z_index=5
 view_button.tooltip_text="Switch between the rendered editable game world and precise overhead map."
 view_button.position=Vector2(9,9);view_button.size=Vector2(106,30);add_child(view_button)
 view_button.pressed.connect(func():set_rendered(not is_rendered()))
 view_button.hide()
 visibility_changed.connect(func():
  if not is_instance_valid(world_view) or not borrowed_world.is_empty():return
  if not is_visible_in_tree():world_view.suspend()
  elif want_rendered and not latest_world_packet.is_empty():refresh_world())
 resized.connect(func():if is_instance_valid(world_view) and borrowed_world.is_empty():world_view.set_extent(size);queue_redraw())
 world_view.set_extent(size)
func set_trigger_modal(open:bool):
 # Main map's elevated world toggle otherwise draws above the modal.
 # Hide it and remove the painter from GUI dispatch even in the precise
 # overhead or blocked-source path; restore only an accepted preview.
 if open:finish_gesture()
 mouse_filter=Control.MOUSE_FILTER_IGNORE if open else Control.MOUSE_FILTER_STOP
 if is_instance_valid(view_button):view_button.visible=not open and not world_failed and not latest_world_packet.is_empty()
func is_rendered()->bool:
 return borrowed_world.is_empty() and want_rendered and is_instance_valid(world_view) and world_view.valid and base_texture!=null and model.n==world_view.edge
func set_rendered(enabled:bool)->bool:
 if not borrowed_world.is_empty():return false
 finish_gesture()
 want_rendered=enabled
 if enabled and is_instance_valid(world_view) and not latest_world_packet.is_empty():
  refresh_world()
  if is_rendered():world_view.set_extent(size);world_view.sync_camera()
 elif is_instance_valid(world_view):world_view.suspend()
 if is_instance_valid(view_button):view_button.text="Overhead" if is_rendered() else "World view"
 editor.cursor_feedback(hover_tile);queue_redraw()
 return is_rendered()
# Only exact validated caller-supplied geometry can become a borrowed view.
# Even detached repair geometry uses this same renderer, not a second world.
func borrow_world(picker,packet:Dictionary,bytes:PackedByteArray)->bool:
 if not borrowed_world.is_empty() or not is_instance_valid(world_view) or not is_instance_valid(picker) or not picker.has_method("attach_world") or not world_view.accepts(packet,bytes) or str(packet.get("hash",""))!=picker.source_key or int(packet.get("n",0))!=picker.edge:return false
 finish_gesture()
 borrowed_world={"picker":picker,"focus":world_view.focus,"scale":world_view.scale,"hash":world_view.current_hash,"valid":world_view.valid,"packet":latest_world_packet.duplicate(),"bytes":latest_world_bytes}
 world_view.suspend();world_view.reparent(picker)
 picker.attach_world(world_view)
 world_view.set_extent(picker.size)
 if not world_view.valid or world_view.current_hash!=picker.source_key or world_view.edge!=picker.edge:
  if not world_view.load_validated(packet,bytes,editor.g.terrain_surface):
   release_world();return false
 # Preserve main camera independently. Workbench starts at the validated
 # main focus when available; otherwise a useful centered whole-map view.
 var fit_new=not borrowed_world.valid or borrowed_world.hash!=picker.source_key
 if not fit_new:
  world_view.focus=borrowed_world.focus;world_view.scale=borrowed_world.scale
 else:
  world_view.fit()
 picker.world_attached(fit_new)
 queue_redraw()
 return true

func release_world():
 if borrowed_world.is_empty():return
 var saved=borrowed_world;borrowed_world={}
 if not is_instance_valid(world_view):return
 world_view.suspend()
 if is_instance_valid(saved.picker):saved.picker.detach_world()
 if world_view.get_parent()!=self:world_view.reparent(self)
 # Detached repair geometry must never become the main canvas snapshot.
 # If a newer parent preview arrived, refresh only that accepted packet.
 var same=saved.packet.get("hash","")==latest_world_packet.get("hash","") and saved.bytes==latest_world_bytes
 var restore=saved.valid and same
 if restore and (not world_view.valid or world_view.current_hash!=saved.hash):
  restore=not saved.packet.is_empty() and world_view.load_validated(saved.packet,saved.bytes,editor.g.terrain_surface)
 if not restore:world_view.valid=false
 world_view.focus=saved.focus;world_view.scale=saved.scale
 world_view.set_extent(size)
 if restore and want_rendered and is_visible_in_tree():world_view.sync_camera()
 elif not same and want_rendered and is_visible_in_tree():refresh_world()
 else:world_view.suspend()
 if is_instance_valid(view_button):view_button.text="Overhead" if is_rendered() else "World view"
 queue_redraw()

func visible_tiles()->Rect2:
 if is_rendered():return world_view.visible_bounds()
 var r=rect_map();var view=r.intersection(Rect2(Vector2.ZERO,size))
 if view.size.x<=0 or view.size.y<=0 or r.size.x<=0:return Rect2()
 return Rect2((view.position-r.position)*model.n/r.size,view.size*model.n/r.size)
func display_zoom()->float:return world_view.scale if is_rendered() else zoom
func camera_signature():return [is_rendered(),world_view.focus,world_view.scale] if is_rendered() else [false,zoom,pan]
func world_ground(p):return world_view.project(Vector2(p))
func world_poly(r:Rect2)->PackedVector2Array:
 return PackedVector2Array([world_ground(r.position),world_ground(Vector2(r.end.x,r.position.y)),world_ground(r.end),world_ground(Vector2(r.position.x,r.end.y))])
func world_outline(r:Rect2,color:Color,filled=false,width=1.5):
 if r.size.x<=0 or r.size.y<=0:return
 var poly=world_poly(r)
 if filled:draw_colored_polygon(poly,Color(color,.16))
 poly.append(poly[0]);draw_polyline(poly,color,width,true)
func world_texture(tex:Texture2D):
 if not tex:return
 var p=world_ground(Vector2.ZERO)
 var vx=world_ground(Vector2(1,0))-p;var vy=world_ground(Vector2(0,1))-p
 draw_set_transform_matrix(Transform2D(vx,vy,p))
 draw_texture_rect(tex,Rect2(0,0,model.n,model.n),false)
 draw_set_transform_matrix(Transform2D.IDENTITY)
func refresh_markers():
 if marker_revision==model.revision:return
 marker_revision=model.revision;marker_buckets.clear()
 for layer in ["site","unit"]:
  var authored=model.sites if layer=="site" else model.units
  for key in authored:
   var bucket=Vector2i(floori(float(key.x)/WorldView.CELL),floori(float(key.y)/WorldView.CELL))
   if not marker_buckets.has(bucket):marker_buckets[bucket]=[]
   marker_buckets[bucket].append([layer,key])
func visible_markers(bounds):
 if world_view.scale<.20:return []
 var clipped=bounds.grow(6.).intersection(Rect2(0,0,model.n,model.n))
 var lo=Vector2i(floori(clipped.position.x/WorldView.CELL),floori(clipped.position.y/WorldView.CELL))
 var hi=Vector2i(floori(clipped.end.x/WorldView.CELL),floori(clipped.end.y/WorldView.CELL))
 var rows=[]
 for y in range(lo.y,hi.y+1):
  for x in range(lo.x,hi.x+1):rows.append_array(marker_buckets.get(Vector2i(x,y),[]))
 return rows
func remember_world():
 world_values={"terrain":model.terrain.duplicate(true),"surfaces":model.surfaces.duplicate(true),"resources":model.resources.duplicate(true),"removals":model.removals.duplicate(true),"sites":model.sites.duplicate(true),"units":model.units.duplicate(true)}
 world_revision=model.revision
 pending_image=Image.create_empty(model.n,model.n,false,Image.FORMAT_RGBA8)
 pending_image.fill(Color.TRANSPARENT);pending_texture=ImageTexture.create_from_image(pending_image)
# The six layers retain their original priority. References and the optional
# default surface tint belong only to this synchronous overlay update.
func update_world_pending(p,previous,current_layers,style_cache):
 var c=Color.TRANSPARENT
 for i in 6:
  var old=previous[i].get(p);var current=current_layers[i].get(p)
  if current==old:continue
  if i==0 and current!=null:c=Color(color_for(current),.65)
  elif i==1:
   if model.effective(p,raw)=="land":
    if current!=null:c=Color(SurfaceTerrain.appearance_color(model.SURFACES.find(current)+1),.65)
    else:
     if style_cache.is_empty():style_cache.append(Color(SurfaceTerrain.style(latest_world_packet,editor.g.terrain_surface)[1],.65))
     c=style_cache[0]
  elif i==2 and current!=null:c=Color(RESOURCE_COLORS.get(current[0],GOLD),.7)
  elif i>=4 and current!=null:c=Color(GOLD,.45)
  else:c=Color("ed746e99")
 pending_image.set_pixelv(p,c)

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
 if is_rendered():
  var p=world_view.at(point)
  return Vector2i(floori(p.x),floori(p.y))
 var r=rect_map()
 var uv=(point-r.position)/r.size
 return Vector2i(floori(uv.x*model.n),floori(uv.y*model.n))
func point_at(tile):
 if is_rendered():return world_ground(Vector2(tile)+Vector2.ONE*.5)
 var r=rect_map()
 return r.position+(Vector2(tile)+Vector2.ONE*.5)*r.size.x/maxf(1.,model.n)
func clamp_pan():
 var side=rect_map().size.x
 var limit=Vector2(maxf(0.,(side+size.x)*.5-80.),maxf(0.,(side+size.y)*.5-80.))
 pan=pan.clamp(-limit,limit)
func zoom_by(factor,point):
 cancel_shape(true)
 if is_rendered():world_view.zoom_by(factor,point);hover_tile=tile_at(point);editor.cursor_feedback(hover_tile);queue_redraw();return
 var before=rect_map()
 var uv=(point-before.position)/before.size
 zoom=clampf(zoom*factor,1.,20.)
 var after=rect_map()
 pan+=point-(after.position+uv*after.size)
 clamp_pan();queue_redraw()
func fit():
 cancel_shape();zoom=1.;pan=Vector2.ZERO
 if is_rendered():world_view.fit();editor.cursor_feedback(tile_at(size*.5))
 elif is_instance_valid(world_view) and base_texture==null:
  if borrowed_world.is_empty():world_view.valid=false;world_view.suspend()
  latest_world_packet.clear();latest_world_bytes.clear();view_button.hide()
 queue_redraw()
func center_on_tile(tile:Vector2i):
 if not model.in_bounds(tile):return
 cancel_shape()
 if is_rendered():world_view.center_on(tile);editor.cursor_feedback(tile);queue_redraw();return
 pan=Vector2.ZERO;pan=size*.5-point_at(tile);clamp_pan();queue_redraw()
func color_for(brush):
 return LAND if brush=="land" else WATER if brush=="water" else DEEP if brush=="deep-water" else Color.TRANSPARENT
func load_preview(packet,bytes):
 raw=bytes;nodes=packet.get("nodes",[]);bases=packet.get("bases",[])
 authored_sites=packet.get("authoredSites",[]);authored_units=packet.get("authoredUnits",[]);authored_berths=packet.get("authoredBerths",[]);authored_regions=packet.get("authoredRegions",[]);oil_fields=packet.get("oilFields",[])
 actual_sites=index_actual(authored_sites);actual_units=index_actual(authored_units)
 relocation_visual_hash=str(packet.get("hash",""));relocation_visual_rev=model.revision;relocation_visual_rows=[]
 var relocation_visual=packet.get("editorVisual",{})
 if editor.has_method("relocation_eligible") and relocation_visual is Dictionary and relocation_visual.get("objects") is Array:
  for row in relocation_visual.objects:
   if not row is Array or row.size()!=9:continue
   var kind=str(row[1]);var layer="site" if editor.g.db.types.get(kind,{}).get("b",false) else "unit"
   if kind=="hq" or editor.relocation_eligible(layer,kind):relocation_visual_rows.append(row)
 var edge=int(packet.n)
 accepted_surface=SurfaceTerrain.surface_mask(packet,edge)
 var default_paint=SurfaceTerrain.style(packet,editor.g.terrain_surface) if model.v6() else []
 var next_overhead=[edge,raw,nodes,oil_fields,accepted_surface,default_paint]
 if base_texture==null or overhead_signature!=next_overhead:
  var pixels=PackedByteArray();pixels.resize(edge*edge*3)
  # Preserve terrain readability in the overhead editing view, including a
  # distinct deep-water class that the ordinary setup thumbnail combines.
  for j in bytes.size():
   var v=int(bytes[j]);var c=DEEP if v<=98 else WATER if v<128 else LAND.darkened(.15) if v<=150 else LAND
   if v>=128 and model.v6():
    c=default_paint[2] if v<=150 else default_paint[1]
    if accepted_surface.size()==bytes.size() and accepted_surface[j]>0:c=SurfaceTerrain.appearance_color(accepted_surface[j],v<=150)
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
  overhead_signature=next_overhead.duplicate(true)
 var next_masks=[edge,model.edit_mask,model.resource_mask,model.removal_mask]
 if mask_signature.size()!=4 or mask_signature[0]!=edge or mask_signature[1]!=next_masks[1]:restricted_terrain=mask_texture(model.edit_mask,edge)
 if mask_signature.size()!=4 or mask_signature[0]!=edge or mask_signature[2]!=next_masks[2]:restricted_resources=mask_texture(model.resource_mask,edge)
 if mask_signature.size()!=4 or mask_signature[0]!=edge or mask_signature[3]!=next_masks[3]:removable_texture=mask_texture(model.removal_mask,edge,true)
 mask_signature=next_masks.duplicate(true)
 marker_revision=-1;refresh_markers()
 overlay_image=null
 if is_instance_valid(world_view):
  latest_world_packet={"n":edge,"map":packet.get("map",-1),"biome":packet.get("biome",""),"hash":packet.get("hash",""),"editorVisual":packet.get("editorVisual"),"surfaceMask":packet.get("surfaceMask","")}
  latest_world_bytes=bytes
  world_failed=not world_view.accepts(latest_world_packet,bytes)
  if world_failed:
   if borrowed_world.is_empty():world_view.valid=false;world_view.suspend()
  else:
   remember_world()
   if borrowed_world.is_empty() and want_rendered and is_visible_in_tree():refresh_world()
  view_button.visible=not world_failed and not (is_instance_valid(editor.trigger_panel) and editor.trigger_panel.visible)
  view_button.text="Overhead" if is_rendered() else "World view"
 dirty_overlay=true;update_overlay();queue_redraw()
func refresh_world():
 if not borrowed_world.is_empty() or not is_instance_valid(world_view) or world_failed or latest_world_packet.is_empty() or not want_rendered or not is_visible_in_tree():return
 if world_view.valid and world_view.current_hash==str(latest_world_packet.hash) and world_view.edge==int(latest_world_packet.n):
  world_view.set_extent(size);world_view.sync_camera();return
 var was=world_view.valid;var old_edge=world_view.edge
 world_failed=not world_view.load_validated(latest_world_packet,latest_world_bytes,editor.g.terrain_surface)
 if not world_failed:
  if not was or old_edge!=world_view.edge:
   if bases.size()>0:world_view.center_on(Vector2i(int(bases[0][0]),int(bases[0][1])))
 else:world_view.suspend()
 queue_redraw()
func mask_texture(mask,edge,removable=false):
 if mask.size()!=edge*edge:return null
 var pixels=PackedByteArray();pixels.resize(edge*edge*4)
 # Decode and encode the same four RGBA bytes rather than assuming an
 # integer packing order; untouched pixels remain transparent zero.
 var active=PackedByteArray([83,233,213,215] if removable else [201,76,54,75]).decode_u32(0)
 if removable:
  for j in mask.size():
   if mask[j]>0:pixels.encode_u32(j*4,active)
 else:
  for j in mask.size():
   if mask[j]==0:pixels.encode_u32(j*4,active)
 return ImageTexture.create_from_image(Image.create_from_data(edge,edge,false,Image.FORMAT_RGBA8,pixels))
func update_overlay():
 if model.n<=0:return
 if is_instance_valid(world_view):refresh_markers()
 if not dirty_overlay and tex_revision==model.revision:return
 var reset=not overlay_image or overlay_image.get_width()!=model.n
 if reset:
  overlay_image=Image.create_empty(model.n,model.n,false,Image.FORMAT_RGBA8)
  overlay_image.fill(Color.TRANSPARENT)
  for p in model.terrain:model.dirty_points[p]=true
  for p in model.surfaces:model.dirty_points[p]=true
  for p in model.resources:model.dirty_points[p]=true
  for p in model.removals:model.dirty_points[p]=true
 var pending=not model.dirty_points.is_empty() and pending_image!=null and pending_image.get_width()==model.n
 var previous;var current_layers;var style_cache
 if pending:
  previous=[world_values.get("terrain",{}),world_values.get("surfaces",{}),world_values.get("resources",{}),world_values.get("removals",{}),world_values.get("sites",{}),world_values.get("units",{})]
  current_layers=[model.terrain,model.surfaces,model.resources,model.removals,model.sites,model.units]
  style_cache=[]
 for p in model.dirty_points:
  if not model.in_bounds(p):continue
  var c=Color.TRANSPARENT
  if model.terrain.has(p):c=Color(color_for(model.terrain[p]),.8)
  var index=p.x+p.y*model.n
  var current=model.SURFACES.find(model.surfaces.get(p))+1
  var before=int(accepted_surface[index]) if accepted_surface.size()==model.n*model.n else 0
  if model.v6() and model.effective(p,raw)=="land" and (current>0 or before>0):
   c=Color(SurfaceTerrain.appearance_color(current),.85) if current>0 else Color(LAND,.85)
  if model.removals.has(p):c=Color("ed746e")
  if model.resources.has(p):c=RESOURCE_COLORS.get(model.resources[p][0],GOLD)
  overlay_image.set_pixelv(p,c)
  if pending:update_world_pending(p,previous,current_layers,style_cache)
 if pending_texture and pending_image:pending_texture.update(pending_image)
 model.dirty_points.clear()
 if reset or not edit_texture:edit_texture=ImageTexture.create_from_image(overlay_image)
 else:edit_texture.update(overlay_image)
 tex_revision=model.revision;dirty_overlay=false
func _draw():
 if is_rendered():draw_rendered();return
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
 if show_mask and editor.brush!="erase" and not model.surface_brush(editor.active_brush()) and editor.tab==0 and editor.paint_mode==0:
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
 if editor.has_method("relocation_active") and editor.relocation_active():draw_relocation_guides()
 elif shape_dragging:draw_shape_guides(r,pitch)
 elif model.in_bounds(hover_tile) and editor.can_click_map():draw_click_intent(r,pitch)
 elif model.in_bounds(hover_tile) and editor.can_paint():
  var d=brush_preview_diameter()
  var p=point_at(hover_tile)-Vector2.ONE*pitch*d*.5
  draw_rect(Rect2(p,Vector2.ONE*pitch*d).intersection(Rect2(Vector2.ZERO,size)),Color(1,.95,.7,.9) if model.paint_allowed(hover_tile,editor.active_brush()) else Color("ff7768"),false,maxf(1.,minf(2.,pitch*.4)))
func draw_rendered():
 draw_texture_rect(world_view.texture(),Rect2(Vector2.ZERO,size),false)
 if pending_texture and (model.revision!=world_revision or model.painting):world_texture(pending_texture)
 if show_mask and editor.brush!="erase" and not model.surface_brush(editor.active_brush()) and editor.tab==0 and editor.paint_mode==0:
  world_texture(removable_texture if editor.brush=="remove" else restricted_resources if editor.brush in model.V2_RESOURCES else restricted_terrain)
 var bounds=world_view.visible_bounds()
 if grid and world_view.scale>=.42:
  for x in range(floori(bounds.position.x),ceili(bounds.end.x)+1):
   draw_line(world_ground(Vector2(x,bounds.position.y)),world_ground(Vector2(x,bounds.end.y)),Color(0,0,0,.15),1.)
  for y in range(floori(bounds.position.y),ceili(bounds.end.y)+1):
   draw_line(world_ground(Vector2(bounds.position.x,y)),world_ground(Vector2(bounds.end.x,y)),Color(0,0,0,.15),1.)
 for i in bases.size():
  var p=world_ground(Vector2(bases[i][0],bases[i][1]))
  if Rect2(Vector2.ZERO,size).has_point(p):
   draw_circle(p,9.,Color("0b1720"));draw_circle(p,7.,editor.seat_color(i))
   draw_string(FACE,p+Vector2(-3,4),str(i+1),HORIZONTAL_ALIGNMENT_LEFT,-1,10,Color.WHITE)
 if not editor.is_valid():
  for i in model.config.seats.size():
   var draft_start=model.config.seats[i].get("start")
   if draft_start==null:continue
   var p=point_at(Vector2i(int(draft_start[0]),int(draft_start[1])))
   if Rect2(Vector2.ZERO,size).grow(-12).has_point(p):
    draw_arc(p,12.,0.,TAU,24,editor.seat_color(i),2.,true)
    draw_string(FACE,p+Vector2(12,4),"Seat %d (draft)"%(i+1),HORIZONTAL_ALIGNMENT_LEFT,-1,12,GOLD)
 # Generic non-rendered entries and unvalidated local changes keep owner
 # markers, bounded to visible spatial buckets. Overview remains cheap.
 var marker_count=0
 # Geometry is fixed throughout this redraw; match the overhead renderer
 # and avoid copying the template and seat assignments per visible marker.
 var marker_rows=visible_markers(bounds)
 var geometry_current=editor.preview_geometry==editor.geometry() if not marker_rows.is_empty() else false
 for row in marker_rows:
  if marker_count>=600:break
  var layer=row[0];var key=row[1]
  var authored=model.sites if layer=="site" else model.units
  if not authored.has(key):continue
  var value=authored[key]
  var pending=world_values.get(layer+"s",{}).get(key)!=value
  var center=actual_point(key,value,layer,geometry_current)
  if not pending and world_view.has_object(value[1],value[0],center):continue
  var p=world_ground(center)
  if not Rect2(Vector2.ZERO,size).grow(12).has_point(p):continue
  var c=editor.seat_color(int(value[0]));marker_count+=1
  if layer=="site":
   var d=editor.g.db.types.get(str(value[1]),{})
   var dims=Vector2(float(d.get("span",d.get("size",1))),float(d.get("size",1)))
   if model.v4() and value.size()>2 and int(value[2])%2:dims=Vector2(dims.y,dims.x)
   world_outline(Rect2(center-dims*.5,dims),c,true)
  else:draw_circle(p,4.,c);draw_arc(p,5.,0,TAU,16,GOLD if pending else Color("0b1720"),1.,true)
 if editor.region_active():draw_region_guides(Rect2(),0.)
 elif model.v5() and editor.is_valid():draw_named_regions(Rect2(),0.)
 if editor.has_method("relocation_active") and editor.relocation_active():draw_relocation_guides()
 elif shape_dragging:
  if not shape_guide.is_empty():
   for span in shape_guide.spans:
    var rr=Rect2(span.y,span.x,span.z-span.y+1,1)
    if rr.intersects(bounds):draw_colored_polygon(world_poly(rr),Color(.55,.9,.8,.25))
   world_outline(Rect2(shape_guide.bounds),GOLD,false,2.)
   var title="%s · %d × %d · %d requested tiles"%[str(shape_capture[3]).capitalize(),shape_guide.bounds.size.x,shape_guide.bounds.size.y,shape_guide.count]
   var title_width=minf(size.x-16.,FACE.get_string_size(title,HORIZONTAL_ALIGNMENT_LEFT,-1,13).x+18.)
   draw_rect(Rect2(9,47,title_width,26),Color("0d2631dd"))
   draw_string(FACE,Vector2(17,65),title,HORIZONTAL_ALIGNMENT_LEFT,title_width-12.,13,GOLD)
 elif model.in_bounds(hover_tile):
  var p=point_at(hover_tile)
  if editor.can_click_map():
   if not editor.start_placing.is_empty():draw_arc(p,12.,0.,TAU,24,editor.seat_color(editor.start_placing[0]),2.,true)
   elif model.v4() and editor.asset_layer=="berth":
    var at=authored_at(hover_tile,"site",editor.asset_seat)
    var value=model.sites.get(at,[])
    if not value.is_empty() and value[0]==editor.asset_seat:
     draw_arc(world_ground(actual_point(at,value,"site")),maxf(10.,40.*world_view.scale),0.,TAU,24,editor.seat_color(editor.asset_seat),2.,true)
    else:draw_arc(p,10.,0.,TAU,24,Color("ff7768"),2.,true)
   elif model.v3() and editor.asset_layer=="unit" and not editor.asset_erase:
    var entry=editor.catalog_entry(editor.asset_kind,"unit")
    for tile in model.group_tiles(hover_tile,editor.asset_count,clampi(int(entry.get("spacing",1)),1,4)):
     world_outline(Rect2(Vector2(tile),Vector2.ONE),editor.seat_color(editor.asset_seat),false,1.5)
   else:
    var d=editor.g.db.types.get(editor.asset_kind,{})
    var dims=Vector2(float(d.get("span",d.get("size",1))),float(d.get("size",1))) if editor.asset_layer=="site" else Vector2.ONE
    if model.v4() and editor.asset_layer=="site" and editor.asset_turn%2:dims=Vector2(dims.y,dims.x)
    world_outline(Rect2(Vector2(hover_tile)+Vector2.ONE*.5-dims*.5,dims),Color("ff7768") if editor.asset_erase else editor.seat_color(editor.asset_seat),false,2.)
  elif editor.can_paint():
   var d=brush_preview_diameter()
   world_outline(Rect2(Vector2(hover_tile)+Vector2.ONE*.5-Vector2.ONE*d*.5,Vector2.ONE*d),GOLD if model.paint_allowed(hover_tile,editor.active_brush()) else Color("ff7768"),false,2.)
 var label="Validated world · civilian art" if editor.is_valid() else "Last validated world · draft changes pending"
 if world_view.clipped_detail:label+=" · zoom in for object detail"
 var w=minf(size.x-16.,FACE.get_string_size(label,HORIZONTAL_ALIGNMENT_LEFT,-1,12).x+14.)
 draw_rect(Rect2(size.x-w-8.,size.y-29.,w,23),Color("0d2631dd"))
 draw_string(FACE,Vector2(size.x-w-1.,size.y-13.),label,HORIZONTAL_ALIGNMENT_LEFT,w-10.,12,GOLD)
func draw_shape_guides(r,pitch):
 var viewport=Rect2(Vector2.ZERO,size)
 if shape_guide.is_empty():
  draw_string(FACE,Vector2(12,28),"Release inside the map · outside cancels",HORIZONTAL_ALIGNMENT_LEFT,-1,14,Color("ff7768"));return
 var color=Color("c7eae3") if shape_capture[4]=="erase-terrain" else Color("a9def4") if shape_capture[4]!="land" else Color("d0e8a7")
 if model.surface_brush(shape_capture[4]):color=Color("c7eae3") if shape_capture[4]=="erase-surface" else SurfaceTerrain.appearance_color(model.SURFACES.find(shape_capture[4].trim_prefix("surface-"))+1).lightened(.3)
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
# Selection uses the validated authored anchor, never a regenerated World ID.
func relocation_screen(point:Vector2)->Vector2:
 if is_rendered():return world_ground(point)
 var r=rect_map()
 return r.position+point*r.size.x/maxf(1.,model.n)
func relocation_ground(screen:Vector2)->Vector2:
 if is_rendered():return world_view.at(screen)
 var r=rect_map()
 return (screen-r.position)*model.n/r.size
func relocation_size(kind:String,layer:String)->Vector2:
 var d=editor.g.db.types.get(kind,{})
 return Vector2(float(d.get("span",d.get("size",1))),float(d.get("size",1))) if layer=="site" else Vector2.ONE
func relocation_score(screen:Vector2,ground:Vector2,center:Vector2,kind:String,layer:String)->float:
 if layer=="site":
  var delta=(ground-center).abs()
  var half=relocation_size(kind,layer)*.5
  return 100.+delta.length_squared() if delta.x<=half.x+.08 and delta.y<=half.y+.08 else INF
 var foot=relocation_screen(center)
 var p=foot-Vector2(0.,9.*world_view.scale) if is_rendered() else foot
 var radius=maxf(7.,13.*world_view.scale) if is_rendered() else maxf(6.,minf(14.,rect_map().size.x/maxf(1.,model.n)*.65))
 var dist=minf(screen.distance_to(p),screen.distance_to(foot))
 return dist if dist<=radius else INF
func clear_relocation_visual_if_stale():
 if relocation_visual_hash!="" and (not editor.is_valid() or relocation_visual_rev!=model.revision or relocation_visual_hash!=editor.validated.get("hash","")):
  relocation_visual_hash="";relocation_visual_rev=-1;relocation_visual_rows=[]
func relocation_pick(tile:Vector2i)->Dictionary:
 if not model.in_bounds(tile) or not editor.is_valid():return {}
 var screen=cursor if tile_at(cursor)==tile else point_at(tile)
 var ground=relocation_ground(screen);var best={};var score=INF
 for layer in ["unit","site"]:
  var authored=model.sites if layer=="site" else model.units
  for key in authored:
   var value=authored[key]
   if not editor.relocation_eligible(layer,str(value[1])):continue
   var center=actual_point(key,value,layer,true)
   var f=relocation_score(screen,ground,center,str(value[1]),layer)
   if f<score:score=f;best={"layer":layer,"anchor":key}
 if not best.is_empty():return best
 # Generated opening data is inspect-only and never a movable identity.
 # Exact current visual rows are local preview metadata, not durable IDs.
 if relocation_visual_rev!=model.revision or relocation_visual_hash!=editor.validated.hash:return {}
 var authored_visual={}
 for row in authored_sites+authored_units:
  if row is Array and row.size()>=6:
   authored_visual[relocation_visual_key(row[1],row[0],Vector2(row[4],row[5]))]=true
 for row in relocation_visual_rows:
  var kind=str(row[1]);var layer="site" if editor.g.db.types.get(kind,{}).get("b",false) else "unit"
  if kind!="hq" and not editor.relocation_eligible(layer,kind):continue
  var center=Vector2(row[3],row[4])
  if authored_visual.has(relocation_visual_key(kind,row[2],center)):continue
  var f=relocation_score(screen,ground,center,kind,layer)
  if f<score:score=f;best={"generated":true,"kind":kind,"owner":int(row[2]),"layer":layer,"center":center}
 return best
func relocation_visual_key(kind,owner,center:Vector2)->String:
 return str(kind)+":"+str(int(owner))+":"+str(center.x)+":"+str(center.y)
func relocation_outline(center:Vector2,dims:Vector2,color:Color,filled=false):
 if is_rendered():
  world_outline(Rect2(center-dims*.5,dims),color,filled,2.)
  return
 var p=relocation_screen(center);var pitch=rect_map().size.x/maxf(1.,model.n)
 var d=(dims*pitch).max(Vector2.ONE*7.)
 var r=Rect2(p-d*.5,d).intersection(Rect2(Vector2.ZERO,size))
 if r.size.x<=0 or r.size.y<=0:return
 if filled:draw_rect(r,Color(color,.16))
 draw_rect(r,color,false,2.)
func draw_relocation_guides():
 var info=editor.relocation_guide(hover_tile)
 if info.is_empty() or not info.has("center"):return
 var source=info.center;var dims=relocation_size(str(info.kind),str(info.layer))
 var color=Color("8fc2ca") if info.get("generated",false) else Color("6ddfd7")
 relocation_outline(source,dims,color,true)
 var label="Read-only opening" if info.get("generated",false) else "Selected"
 var p=relocation_screen(source)
 if info.has("heading"):
  var d=(relocation_screen(source+Vector2.RIGHT.rotated(float(info.heading)*PI*.5))-p).normalized()
  if d.length_squared()>.5:
   var tip=p+d*20.;draw_line(p+d*7.,tip,GOLD,2.,true);draw_colored_polygon(PackedVector2Array([tip+d*4.,tip-d*4.+d.orthogonal()*4.,tip-d*4.-d.orthogonal()*4.]),GOLD)
 if Rect2(Vector2.ZERO,size).has_point(p):draw_string(FACE,p+Vector2(9,-8),label,HORIZONTAL_ALIGNMENT_LEFT,-1,12,color)
 if info.has("destination"):
  var q=info.destination
  var target_color=Color("ff7768") if info.get("occupied",false) else GOLD
  relocation_outline(q,dims,target_color,true)
  var target=relocation_screen(q)
  if p.distance_to(target)>5.:draw_dashed_line(p,target,Color(target_color,.65),1.5,8.,true,true)
  if Rect2(Vector2.ZERO,size).has_point(target):
   draw_string(FACE,target+Vector2(9,-9),"Checking…" if info.get("pending",false) else "Proposed move",HORIZONTAL_ALIGNMENT_LEFT,-1,12,target_color)
func draw_authored(r,pitch):
 var view=Rect2(Vector2.ZERO,size)
 var geometry_current=editor.preview_geometry==editor.geometry()
 var hovered=model.units.get(hover_tile,[])
 var highlighted=hovered.size()>2 and hovered[2]!=null and model.v3()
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
    if model.v7() and value[1]=="worker" and value.size()==4 and pitch>=4.:
     var dir=Vector2.RIGHT.rotated(float(value[3])*PI*.5);draw_line(p+dir*4.,p+dir*9.,GOLD,1.5,true)
    if highlighted and value.size()>2 and value[2]!=null and value[0]==hovered[0] and value[2]==hovered[2]:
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
 if is_rendered():
  world_outline(Rect2(rect),color,true,2.)
  var p=world_ground(rect.position)
  if Rect2(Vector2.ZERO,size).has_point(p):draw_string(FACE,p+Vector2(4,-5),label_text,HORIZONTAL_ALIGNMENT_LEFT,-1,12,color)
  return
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
func brush_preview_diameter()->int:
 return 1 if editor.fill_mode or editor.shape_tool in ["rectangle","outline"] or editor.active_brush() in ["erase-site","erase-unit"] else editor.brush_size
func _gui_input(e):
 if editor.model_preview_open():accept_event();return
 if not borrowed_world.is_empty() or (is_instance_valid(editor.trigger_panel) and editor.trigger_panel.visible):accept_event();return
 # Mode switch cannot ever stamp the map as a bubbled pointer event.
 if e is InputEventMouse and is_instance_valid(view_button) and view_button.visible and view_button.get_rect().has_point(e.position):
  if dragging or region_dragging or shape_dragging or panning:finish_gesture()
  accept_event();return
 if e is InputEventMouseMotion:
  cursor=e.position;hover_tile=tile_at(cursor)
  if editor.has_method("navigation_blocks") and editor.navigation_blocks(global_position+cursor) and (dragging or shape_dragging or region_dragging or panning):
   finish_gesture();queue_redraw();accept_event();return
  if panning:
   if is_rendered():world_view.pan_by(e.relative)
   else:pan+=e.relative;clamp_pan()
   hover_tile=tile_at(cursor)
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
