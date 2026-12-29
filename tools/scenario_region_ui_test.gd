extends SceneTree
const Region=preload("res://scenario_region.gd")
var fails=0
func check(ok,why):
 if not ok:fails+=1;printerr(why)
func _initialize():call_deferred("run")
func run():
 root.size=Vector2i(1024,600)
 var scroll=ScrollContainer.new();root.add_child(scroll);scroll.size=Vector2(290,390);scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
 var r=Region.new();scroll.add_child(r)
 var context={"edge":184,"version":4,"hash":"a".repeat(64),"valid":true,"locked":false,"seat_names":["Blue","Red","Green"],"owners":[],"counts":{}}
 r.setup(context)
 await process_frame;await process_frame
 check(r.size.x<=scroll.size.x,"Region sidebar overflows narrow dock")
 r.choose_source(Vector2i(53,48),Vector2i(40,40));r.choose_target(Vector2i(120,120))
 check(r.source==Rect2i(40,40,14,9),"Reverse drag source")
 r.transform_picker.select(4);r.transform_picker.item_selected.emit(4)
 check(r.destination_rect()==Rect2i(120,120,9,14),"Quarter turn swaps dimensions")
 r.layer_buttons["civilian-sites"].button_pressed=true;r.layer_buttons["civilian-units"].button_pressed=true
 context.owners=[0,1];context.counts={"terrain":10,"sites":2,"units":2};r.setup(context)
 check(r.preview_button.disabled,"Explicit owner mapping required")
 r.remap_pickers[0].select(3);r.remap_pickers[0].item_selected.emit(3)
 r.remap_pickers[1].select(3);r.remap_pickers[1].item_selected.emit(3)
 check(r.preview_button.disabled,"Duplicate target owner rejected")
 r.remap_pickers[1].select(2);r.remap_pickers[1].item_selected.emit(2)
 check(not r.preview_button.disabled,"Valid distinct owner targets")
 var captured=[];var applied=[]
 r.preview_requested.connect(func(op,rev):captured.append([op,rev]))
 r.apply_requested.connect(func(rev):applied.append(rev))
 r.preview_button.pressed.emit()
 check(captured.size()==1 and captured[0][0]=={"op":"copy_region","source":[40,40,14,9],"destination":[120,120],"transform":"rotate-90","layers":["terrain","civilian-sites","civilian-units"],"terrainMode":"overlay","seatMap":[[0,2],[1,1]]},"Exact native operation schema")
 var old=r.revision;r.choose_target(Vector2i(121,120))
 var raw=PackedByteArray();raw.resize(16);raw.fill(173)
 check(not r.show_result(old,"f".repeat(64),raw,4,{}),"Stale result accepted")
 r.preview_button.pressed.emit()
 check(r.show_result(r.revision,"f".repeat(64),raw,4,{"terrain":10,"sites":2}),"Current preview failed")
 check(not r.apply_button.disabled and r.image_view.texture!=null,"Actual preview not visible")
 r.apply_button.pressed.emit();check(applied==[r.revision],"Explicit Apply event")
 r.choose_target(Vector2i(183,183));check(r.preview_button.disabled and r.apply_button.disabled,"Out-of-map target not rejected")
 r.choose_target(Vector2i(100,100))
 context.hash="b".repeat(64);r.setup(context)
 check(r.apply_button.disabled and r.image_view.texture==null,"Current canonical base change invalidates preview")
 context.version=1;context.owners=[];r.setup(context)
 check(r.layer_buttons["civilian-sites"].disabled and not r.layers["civilian-sites"] and r.operation().seatMap.is_empty(),"V1 civilian layers disabled")
 r.layer_buttons["terrain"].button_pressed=false;r.layer_buttons["resources"].button_pressed=true
 check(r.operation().terrainMode==null and r.operation().layers==["resources"],"No terrain mode without terrain")
 await process_frame;await process_frame
 check(r.size.x<=scroll.size.x,"Region long mapping UI overflows")
 scroll.queue_free();await process_frame
 if not fails:print("Pass: responsive native region source/target, quarter-turn dimensions, explicit unique owner mapping, exact op, stale preview, bounds and V1 isolation")
 quit(int(fails>0))
