extends SceneTree
const Form=preload("res://scenario_trigger_form.gd")
const TriggerPanel=preload("res://scenario_triggers_editor.gd")
const Draft=preload("res://scenario_draft.gd")
var fails=0
func check(ok,why):
 if not ok:fails+=1;printerr(why)
func _initialize():call_deferred("run")
func frames():
 await process_frame
 await process_frame
func select_kind(panel,kind):
 for row in panel.entry_list.item_count:
  var meta=panel.entry_list.get_item_metadata(row)
  if meta.get("section")=="when" and meta.get("index")==0:panel.entry_list.select(row);panel.entry_list.item_selected.emit(row);break
 var pick=panel.find_child("EntryKind",true,false)
 var i=-1
 for j in pick.item_count:
  if pick.get_item_metadata(j)==kind:i=j;break
 check(i>=0,"Missing native condition "+kind)
 if i>=0:pick.select(i);pick.item_selected.emit(i)
func run():
 root.size=Vector2i(1024,600)
 var legacy={"format":Form.FORMAT,"version":2,"objectives":[{"id":"arrive","title":"Arrive","audience":0}],"triggers":[{"id":"first","name":"First","when":[{"kind":"start"}],"effects":[{"kind":"complete","objective":"arrive"}]}]}
 var raw=PackedByteArray();raw.resize(184*184);raw.fill(173)
 var geometry={"edge":184,"raw":raw,"packet":{"bases":[[40,40],[140,140]]},"document":{"seats":[{"color":0},{"color":1}]},"palette":["5aaff0","e06a55"],"hash":"a".repeat(64)}
 var p=TriggerPanel.new();root.add_child(p);p.size=Vector2(1024,600);p.setup(legacy,2,4,geometry)
 await frames()
 check(not p.regional_button.visible and p.tabs.tab_count==2 and p.get_document()==legacy,"V4 must not expose or convert regional docs")
 p.setup(legacy,2,5,geometry);await frames()
 check(p.regional_button.visible and p.tabs.tab_count==2 and p.get_document()==legacy,"V5 must preserve imported legacy document explicitly")
 p.regional_button.pressed.emit();await frames()
 check(p.regional() and p.tabs.tab_count==3 and p.document.regions.is_empty(),"Explicit enable regions")
 p.undo();check(p.get_document()==legacy and p.tabs.tab_count==2,"Undo explicit trigger format conversion")
 p.redo();check(p.regional() and p.tabs.tab_count==3,"Redo explicit trigger format conversion")
 p._tab_changed(2);p.add_button.pressed.emit();await frames()
 check(p.document.regions.size()==1 and is_instance_valid(p.region_picker),"Native named region picker not created")
 p.edit_region_rect(Rect2i(40,43,8,5));p.edit_item("id","yard")
 p._tab_changed(1);p._selection_changed(0);await frames();select_kind(p,"civilianRegion");await frames()
 check(p.document.triggers[0].when[0]=={"kind":"civilianRegion","seat":0,"region":"yard","unit":"worker","atLeast":1,"holdTicks":10},"Default native region condition shape")
 p.find_child("RegionThreshold",true,false).value=2;p.find_child("RegionDwellTicks",true,false).value=25
 check(p.is_locally_valid(),"V5 region condition local diagnostics")
 p._tab_changed(2);p._selection_changed(0);await frames();p.edit_item("id","courtyard")
 check(p.document.triggers[0].when[0].region=="courtyard" and p.remove_button.disabled,"Native atomic rename / referenced-delete lock")
 var before=p.get_document();p.delete_item();check(p.get_document()==before,"Referenced named region deleted")
 p.undo();check(p.document.triggers[0].when[0].region=="yard","Undo region reference rename")
 p.redo();check(p.document.triggers[0].when[0].region=="courtyard","Redo region reference rename")
 var invalid=p.get_document();invalid.regions[0].x=183
 check(not Form.validate(invalid,2,true,184).is_empty() and not Form.validate(p.get_document(),2).is_empty(),"Actual map bounds and legacy version guard")
 for dims in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  p.size=dims;await frames()
  check(Rect2(Vector2.ZERO,dims).encloses(p._frame.get_global_rect()),"V5 trigger controls overflow "+str(dims))
 var valid=p.get_document();p.setup(valid,2,5,{"edge":184,"raw":raw,"hash":"not-a-validated-digest"});await frames()
 p._tab_changed(1);p._selection_changed(0);await frames()
 for row in p.entry_list.item_count:
  var meta=p.entry_list.get_item_metadata(row)
  if meta.get("section")=="when" and meta.get("index")==0:p.entry_list.select(row);p.entry_list.item_selected.emit(row);break
 await frames()
 check(not p._map_ready() and p.area_go.disabled and p.area_set.disabled and p.region_picker.texture==null,"Missing or invalid validated snapshot exposed area controls")
 var unchanged=p.get_document();p.arm_area();p.region_picker.selection_changed.emit(Rect2i(30,30,2,2))
 check(p.area_arm.is_empty() and p.get_document()==unchanged and p.undo_stack.is_empty(),"Invalid snapshot accepted stale map selection")
 p.queue_free();await frames()
 var d=Draft.new();d.load_canonical(Draft.blank(4),184)
 var old=d.serialized()
 check(d.upgrade(5) and d.serialized().version==5 and d.serialized().berths==[] and d.undo() and d.serialized()==old,"V5 outer upgrade undo")
 if not fails:print("Pass: V5 region tab and exact legacy v2 preservation/explicit conversion, native dwell fields, referenced rename/delete guard, exact map bounds and three viewport sizes")
 quit(int(fails>0))
