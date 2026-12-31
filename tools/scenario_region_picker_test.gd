extends SceneTree
const Picker=preload("res://scenario_region_picker.gd")
var failures=0
func check(ok,why):
 if not ok:failures+=1;printerr(why)
func _initialize():call_deferred("run")
func drag(a,b):
 var event=InputEventMouseButton.new();event.button_index=MOUSE_BUTTON_LEFT;event.position=a;event.global_position=a;event.pressed=true;root.push_input(event,true);await process_frame
 var motion=InputEventMouseMotion.new();motion.position=b;motion.global_position=b;motion.relative=b-a;motion.button_mask=MOUSE_BUTTON_MASK_LEFT;root.push_input(motion,true);await process_frame
 event=InputEventMouseButton.new();event.button_index=MOUSE_BUTTON_LEFT;event.position=b;event.global_position=b;event.pressed=false;root.push_input(event,true);await process_frame
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var picker=Picker.new();root.add_child(picker);picker.position=Vector2(120,40);picker.size=Vector2(580,360)
 var raw=PackedByteArray();raw.resize(184*184);raw.fill(173)
 for j in range(40*184,50*184):raw[j]=83
 var packet={"bases":[[40,40],[140,140]],"nodes":[[48,48,0,180]],"authoredSites":[[0,"home",34,36,34.5,36.5]]}
 var doc={"seats":[{"color":0},{"color":1}]};var selected=[];var rejected=[]
 picker.selection_changed.connect(func(rect):selected.append(rect))
 picker.selection_rejected.connect(func(msg):rejected.append(msg))
 picker.setup(raw,184,Rect2i(25,25,8,5),packet,doc,["5aaff0","e06a55"],"exact-map")
 picker.set_other_regions([{"rect":Rect2i(40,40,4,5),"name":"Other region"}])
 await process_frame;await process_frame
 check(picker.texture!=null and picker.valid_rect(picker.selection),"Actual map texture/selection unavailable")
 await drag(picker.global_position+picker.point_at(Vector2i(46,43)),picker.global_position+picker.point_at(Vector2i(40,38)))
 check(selected==[Rect2i(40,38,7,6)] and picker.selection==selected[0],"Reverse native drag must select inclusive exact tile rectangle")
 var old=picker.selection
 picker.zoom_by(3.,picker.size*.5);picker.focus_rect(Rect2i(140,140,10,10));await process_frame
 var pt=Vector2i(143,144)
 check(picker.tile_at(picker.point_at(pt))==pt,"Zoom/pan exact coordinate conversion")
 await drag(picker.global_position+picker.point_at(pt),picker.global_position+picker.point_at(pt+Vector2i(2,3)))
 check(selected.back()==Rect2i(143,144,3,4),"Zoomed exact native drag")
 old=picker.selection;picker.fit();await process_frame
 await drag(picker.global_position+picker.point_at(Vector2i(5,5)),picker.global_position+Vector2(1,1))
 check(picker.selection==old and rejected.size()==1,"Outside-map release changed selection")
 picker.set_locked(true);await drag(picker.global_position+picker.point_at(Vector2i(20,20)),picker.global_position+picker.point_at(Vector2i(22,23)))
 check(picker.selection==old,"Locked picker emitted mutation")
 picker.set_locked(false)
 # Read-only overview still navigates, but never edits implicitly.
 var count=selected.size();picker.set_pick_enabled(false)
 await drag(picker.global_position+picker.point_at(Vector2i(20,20)),picker.global_position+picker.point_at(Vector2i(22,23)))
 check(selected.size()==count and picker.selection==old,"Read-only overview accepted a rectangle")
 var center=picker.global_position+picker.size*.5
 var wheel=InputEventMouseButton.new();wheel.button_index=MOUSE_BUTTON_WHEEL_UP;wheel.position=center;wheel.global_position=center;wheel.pressed=true;root.push_input(wheel,true);await process_frame
 var zoomed=picker.zoom;var pan_before=picker.pan
 var right=InputEventMouseButton.new();right.button_index=MOUSE_BUTTON_RIGHT;right.position=center;right.global_position=center;right.pressed=true;root.push_input(right,true);await process_frame
 var motion=InputEventMouseMotion.new();motion.position=center+Vector2(20,10);motion.global_position=motion.position;motion.relative=Vector2(20,10);motion.button_mask=MOUSE_BUTTON_MASK_RIGHT;root.push_input(motion,true);await process_frame
 right=InputEventMouseButton.new();right.button_index=MOUSE_BUTTON_RIGHT;right.position=motion.position;right.global_position=right.position;right.pressed=false;root.push_input(right,true);await process_frame
 check(zoomed>1. and picker.pan!=pan_before and selected.size()==count,"Read-only overview lost native zoom/pan or emitted mutation")
 picker.set_pick_enabled(true);picker.fit();await process_frame
 root.size=Vector2i(1600,900);picker.size=Vector2(850,480);await process_frame
 check(picker.tile_at(picker.point_at(Vector2i(183,183)))==Vector2i(183,183),"Wide map edge exact selection")
 root.size=Vector2i(1920,1080);picker.size=Vector2(1000,600);await process_frame
 picker.setup(raw,184,Rect2i(1,1,2,2),packet,doc,[],"new-map")
 check(picker.zoom==1. and picker.pan==Vector2.ZERO and not picker.dragging and picker.selection==Rect2i(1,1,2,2),"Changed map identity retains stale gesture")
 picker.setup(PackedByteArray(),184,Rect2i(1,1,2,2),{},doc,[],"no-preview")
 check(picker.texture==null,"Missing preview must not invent terrain")
 await drag(picker.global_position+picker.point_at(Vector2i(4,4)),picker.global_position+picker.point_at(Vector2i(7,7)))
 check(picker.selection==Rect2i(1,1,2,2),"No actual raster picker accepted selection")
 picker.queue_free();await process_frame
 if not failures:print("Pass: actual native rectangle picker reverse drag, precise zoom/pan/edge, out-of-map cancel, locked and missing-preview safeguards, three viewport sizes")
 quit(int(failures>0))
