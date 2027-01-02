extends Node
# Detached native editor world: assets shared, camera/fog/rigs/scene private.
const Visuals=preload("res://visuals.gd")
const VIEW_OFFSET=Vector3(1.,.81649658,1.)
const PLANE_Y=-.025
const CIVILIAN=["hq","home","flats","office","farm","field","lumber","mine","market","townCenter","university","oil","refinery","hospital","road","bridge","port","worker","trade","fishing","cargo"]
const CELL=16
const MAX_VISIBLE=1800
var viewport:SubViewport
var world:Node3D
var camera:Camera3D
var vis
var source
var raw=PackedByteArray()
var surface_code=""
var edge=0
var focus=Vector2.ZERO
var scale=1.
var extent=Vector2.ONE
var signature=[]
var buckets={}
var drawn={}
var wanted={}
var pending_ids=[]
var shown={}
var active=false
var current_hash=""
var valid=false
var clipped_detail=false
var last_build_usec=0
var last_visible_usec=0

func _init(game_visuals):
 source=game_visuals
 viewport=SubViewport.new()
 viewport.own_world_3d=true
 viewport.render_target_update_mode=SubViewport.UPDATE_DISABLED
 viewport.gui_disable_input=true
 add_child(viewport)
 world=Node3D.new();viewport.add_child(world)
 camera=Camera3D.new();viewport.add_child(camera)
 camera.projection=Camera3D.PROJECTION_ORTHOGONAL
 camera.far=900.;camera.current=true
 vis=Visuals.new(world,source)
 set_process(false)
func finite_number(v):return (v is float or v is int) and is_finite(float(v))
func point_valid(x,y,n):return finite_number(x) and finite_number(y) and x>=0 and y>=0 and x<n and y<n
func accepts(packet,bytes)->bool:
 var n=int(packet.get("n",0))
 var v=packet.get("editorVisual")
 if not v is Dictionary or n<1 or n>512 or bytes.size()!=n*n:return false
 var players=v.get("players");var nodes=v.get("nodes");var objects=v.get("objects");var oil=v.get("oilFields");var cliffs=v.get("cliffs")
 if not players is Array or players.size()<1 or players.size()>source.base_palette.size() or not nodes is Array or nodes.size()>n*n or not objects is Array or objects.size()>8192 or not oil is Array or oil.size()>n*n or not cliffs is Array or cliffs.size()>n*n:return false
 var seen={}
 for p in players:
  if not p is Dictionary or not finite_number(p.get("civ")) or int(p.civ)<0 or int(p.civ)>=source.db.nations.size() or not finite_number(p.get("color")) or int(p.color)<0 or int(p.color)>=source.base_palette.size():return false
 for r in nodes:
  if not r is Array or r.size()!=6 or not finite_number(r[0]) or int(r[0])<=0 or seen.has(int(r[0])) or not point_valid(r[1],r[2],n) or not finite_number(r[3]) or not finite_number(r[4]) or r[4]<=0 or not finite_number(r[5]):return false
  seen[int(r[0])]=true
 for r in objects:
  if not r is Array or r.size()!=9 or not finite_number(r[0]) or int(r[0])<=0 or seen.has(int(r[0])) or not r[1] in CIVILIAN or not finite_number(r[2]) or int(r[2])<0 or int(r[2])>=players.size() or not point_valid(r[3],r[4],n):return false
  for i in range(5,9):
   if not finite_number(r[i]):return false
  seen[int(r[0])]=true
 for r in oil:
  if not r is Array or r.size()!=2 or not point_valid(r[0],r[1],n):return false
 for ridge in cliffs:
  if not ridge is Array or ridge.size()>n*n:return false
  for r in ridge:
   if not r is Array or r.size()<2 or not point_valid(r[0],r[1],n):return false
 return true
func load_validated(packet,bytes,surface="auto"):
 if not accepts(packet,bytes):
  valid=false;suspend();return false
 var t=Time.get_ticks_usec()
 var data=packet.editorVisual
 var n=int(packet.n)
 var next=[n,packet.get("map",-1),packet.get("biome",""),surface,data.players,data.oilFields,data.cliffs]
 var rebuild=signature!=next or not is_instance_valid(vis.surface)
 var new_geometry=edge!=n or not valid
 if rebuild:
  var info={"n":n,"map":packet.get("map",-1),"biome":packet.get("biome",""),"stress":false,"players":data.players,"terrain":Marshalls.raw_to_base64(bytes),"nodes":data.nodes,"oilFields":data.oilFields,"surfaceMask":packet.get("surfaceMask","")}
  vis.battlefield(info,surface)
  for ridge in data.cliffs:preload("res://figures.gd").new().ridge(world,ridge)
  drawn.clear();shown.clear();wanted.clear();pending_ids.clear()
  signature=next.duplicate(true)
 elif raw!=bytes or surface_code!=packet.get("surfaceMask",""):
  vis.editor_refresh_terrain({"map":packet.get("map",-1),"biome":packet.get("biome",""),"surfaceMask":packet.get("surfaceMask","")},bytes,surface)
 raw=bytes;surface_code=packet.get("surfaceMask","")
 edge=n;current_hash=str(packet.get("hash",""));valid=true
 buckets.clear()
 for rows in [data.nodes,data.objects]:
  for r in rows:
   var at=Vector2(float(r[1]),float(r[2])) if r.size()==6 else Vector2(float(r[3]),float(r[4]))
   var key=Vector2i(floori(at.x/CELL),floori(at.y/CELL))
   if not buckets.has(key):buckets[key]=[]
   buckets[key].append(r)
 if new_geometry:focus=Vector2.ONE*edge*.5;scale=1.
 sync_camera()
 last_build_usec=Time.get_ticks_usec()-t
 return true
func set_surface_edges(value):
 vis.set_surface_edges(value)
 if valid and active:viewport.render_target_update_mode=SubViewport.UPDATE_ONCE
func suspend():
 active=false;set_process(false);viewport.render_target_update_mode=SubViewport.UPDATE_DISABLED
func set_extent(value):
 extent=value.max(Vector2.ONE)
 var pixel=Vector2i(extent).max(Vector2i(2,2))
 if viewport.size!=pixel:viewport.size=pixel
 if valid and active:sync_camera()
func texture():return viewport.get_texture()
func at(p):
 var pixel=Vector2(p)*Vector2(viewport.size)/extent
 var origin=camera.project_ray_origin(pixel)
 var direction=camera.project_ray_normal(pixel)
 if absf(direction.y)<.00001:return Vector2(-1.,-1.)
 var hit=origin+direction*((PLANE_Y-origin.y)/direction.y)
 return Vector2(hit.x,hit.z)
func project(p):return camera.unproject_position(Vector3(p.x,PLANE_Y,p.y))*extent/Vector2(viewport.size)
func visible_bounds()->Rect2:
 var a=at(Vector2.ZERO);var b=at(Vector2(extent.x,0));var c=at(extent);var d=at(Vector2(0,extent.y))
 var lo=a.min(b).min(c).min(d);var hi=a.max(b).max(c).max(d)
 return Rect2(lo,hi-lo).intersection(Rect2(0,0,edge,edge))
func clamp_focus():focus=focus.clamp(Vector2.ZERO,Vector2.ONE*edge)
func pan_by(delta):
 focus=at(extent*.5-delta);clamp_focus();sync_camera()
func zoom_by(factor,p):
 var anchor=at(p)
 scale=clampf(scale*factor,min_scale(),3.25)
 update_camera_pose();focus+=anchor-at(p);clamp_focus();sync_camera()
func min_scale():return maxf(.025,minf(extent.x/(edge*40.+40.),extent.y/(edge*20.+40.)))
func fit():
 focus=Vector2.ONE*edge*.5;scale=min_scale();sync_camera()
func center_on(tile):
 focus=Vector2(tile)+Vector2.ONE*.5;scale=maxf(scale,.8);clamp_focus();sync_camera()
func update_camera_pose():
 var center=Vector3(focus.x,PLANE_Y,focus.y)
 camera.size=extent.y/(28.28427*scale)
 camera.position=center+VIEW_OFFSET*230.;camera.look_at(center)
func sync_camera():
 if not valid:return
 update_camera_pose()
 active=is_inside_tree() and get_parent().is_visible_in_tree() and get_parent().want_rendered
 if not active:suspend();return
 sync_visible()
 viewport.render_target_update_mode=SubViewport.UPDATE_ONCE
 set_process(not pending_ids.is_empty())
func render_row(r):
 # Completed, idle civilian visual pose, never an authored gameplay order.
 var u=[];u.resize(37);u.fill(0)
 u[0]=r[0];u[1]=r[1];u[2]=r[2];u[3]=r[3];u[4]=r[4];u[5]=r[5];u[6]=r[5];u[7]=r[6];u[8]=r[7];u[13]=false;u[14]=r[8];u[15]="";u[16]=-100;u[17]=[];u[18]=[];u[19]=[];u[24]=[];u[28]="";u[30]=[];u[31]="";u[32]=-1;u[34]=null;u[35]=""
 return u
func row_point(r):return Vector2(r[1],r[2]) if r.size()==6 else Vector2(r[3],r[4])
# Sort the exact same object-first/distance/ID keys, but compute distance
# once per row instead of twice at every comparator invocation.
func ordered_rows(rows:Array)->Array:
 var ranked=[]
 # The accepted row IDs are unique, so the first three fields totally
 # order the records. Native lexicographic sort never compares row data.
 for r in rows:ranked.append([-r.size(),row_point(r).distance_squared_to(focus),r[0],r])
 ranked.sort()
 var result=[]
 result.resize(ranked.size())
 for i in ranked.size():result[i]=ranked[i][3]
 return result
func sync_visible():
 if not valid:return
 var t=Time.get_ticks_usec();var want={}
 var already_ordered=false
 clipped_detail=scale<.20
 if not clipped_detail:
  var box=visible_bounds().grow(8.).intersection(Rect2(0,0,edge,edge))
  var low=Vector2i(floori(box.position.x/CELL),floori(box.position.y/CELL))
  var high=Vector2i(floori(box.end.x/CELL),floori(box.end.y/CELL))
  var available=[]
  var screen_box=Rect2(Vector2.ZERO,extent).grow(150.)
  for y in range(low.y,high.y+1):
   for x in range(low.x,high.x+1):
    for r in buckets.get(Vector2i(x,y),[]):
     if screen_box.has_point(project(row_point(r))):available.append(r)
  if available.size()>MAX_VISIBLE:
   clipped_detail=true;available=ordered_rows(available);available.resize(MAX_VISIBLE)
   already_ordered=true
  for r in available:want[int(r[0])]=r
 wanted=want
 for id in drawn.keys():
  if not wanted.has(id) or wanted[id]!=drawn[id]:
   var old=drawn[id];vis.remove(id);drawn.erase(id)
   if old.size()==9:shown.erase(object_key(old[1],old[2],row_point(old)))
 pending_ids=[]
 var pending=[]
 for id in wanted:
  if drawn.has(id):continue
  if already_ordered:pending_ids.append(id)
  else:pending.append(wanted[id])
 if not already_ordered:
  for r in ordered_rows(pending):pending_ids.append(int(r[0]))
 # Clipped available was already ranked; dictionary insertion order and
 # filtering out drawn rows preserve that rank without a second sort.
 pending_ids.reverse()
 last_visible_usec=Time.get_ticks_usec()-t
func object_key(kind,seat,point:Vector2):return str(kind)+":"+str(int(seat))+":"+str(point.x)+":"+str(point.y)
func has_object(kind,seat,point:Vector2):return shown.has(object_key(kind,seat,point))
func _process(_delta):
 if not active or not get_parent().is_visible_in_tree():suspend();return
 if pending_ids.is_empty():set_process(false);return
 var t=Time.get_ticks_usec();var count=0
 while not pending_ids.is_empty() and count<48 and Time.get_ticks_usec()-t<4500:
  var id=pending_ids.pop_back()
  if not wanted.has(id) or drawn.has(id):continue
  var r=wanted[id]
  if r.size()==6:vis.plant(r)
  else:
   var model=vis.model_for(str(r[1]),int(vis.roster[int(r[2])].civ),int(r[2]))
   if model and not model.get("flat",false) and not model.get("marine",false) and model.has("frames"):
    var available=true
    for part in model.frames[0]:
     if int(part[0])<0 or int(part[0])>=vis.meshes.size():available=false;break
    if not available:continue
   vis.update(render_row(r),0.,0.,true)
   if vis.objs.has(id):shown[object_key(r[1],r[2],row_point(r))]=true
  if vis.objs.has(id):drawn[id]=r
  count+=1
 viewport.render_target_update_mode=SubViewport.UPDATE_ONCE
 get_parent().queue_redraw()
 if pending_ids.is_empty():set_process(false)

