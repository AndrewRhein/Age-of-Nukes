extends SceneTree
const Batch=preload("res://scenario_batch.gd")
const Templates=preload("res://scenario_templates.gd")
const Draft=preload("res://scenario_draft.gd")
var fails=0
func check(ok,why):
 if not ok:fails+=1;printerr(why)
func _initialize():call_deferred("run")
func frames():
 await process_frame
 await process_frame
func bounds(panel,controls,viewport):
 check(Rect2(Vector2.ZERO,viewport).encloses(panel.get_global_rect()),"Modal exceeds narrow viewport: "+str(panel.get_global_rect()))
 for c in controls:check(panel.get_global_rect().encloses(c.get_global_rect()),"Modal control overflow: "+str(c.get_global_rect()))
func run():
 root.size=Vector2i(1024,600)
 var owner=Control.new();root.add_child(owner);owner.size=Vector2(1024,600)
 var batch=Batch.new();owner.add_child(batch);batch.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT);batch.setup("a".repeat(64),4)
 var requested=[];var applied=[]
 batch.preview_requested.connect(func(raw,rev):requested.append([raw,rev]))
 batch.apply_requested.connect(func(rev):applied.append(rev))
 await frames()
 bounds(batch.panel,[batch.operations,batch.image_view,batch.preview_button,batch.apply_button,batch.close_button],owner.size)
 check(batch.apply_button.disabled,"Apply enabled initially")
 var raw='[{"op":"set_metadata","changes":{"name":"a","name":"b"}}]'
 batch.operations.text=raw;batch.changed();batch.preview_button.pressed.emit()
 check(requested.size()==1 and requested[0][0]==raw and batch.apply_button.disabled,"Raw duplicate-key input preserved for actual service")
 var old=batch.revision
 batch.operations.text='[{"op":"set_metadata","changes":{"name":"Fresh"}}]';batch.changed()
 var data={"version":4,"name":"Fresh","seats":[{},{}],"terrain":[],"resources":[],"sites":[],"units":[],"berths":[]}
 var raster=PackedByteArray();raster.resize(16);raster.fill(173)
 check(not batch.show_result(old,"b".repeat(64),data,raster,4,1),"Stale preview accepted")
 batch.preview_button.pressed.emit()
 check(batch.show_result(batch.revision,"b".repeat(64),data,raster,4,1),"Current preview rejected")
 check(not batch.apply_button.disabled and batch.image_view.texture!=null,"Actual preview display missing")
 batch.apply_button.pressed.emit();check(applied==[batch.revision],"Explicit apply did not emit")
 batch.changed();check(batch.apply_button.disabled and batch.image_view.texture==null,"Scratch changes retain stale apply")
 owner.size=Vector2(1920,1080);await frames()
 bounds(batch.panel,[batch.operations,batch.apply_button],owner.size)
 batch.queue_free();await frames()
 owner.size=Vector2(1024,600)
 var templates=Templates.new();owner.add_child(templates);templates.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 var rows=[{"id":"blank","name":"Blank city canvas","description":"Editable blank map.","category":"City","version":2,"map":"heartland","size":"small","seatCount":2,"humanCount":1,"opening":"minimal"},{"id":"river","name":"River crossings","description":"Four human seats.","category":"Map","version":2,"map":"river-valley","size":"large","seatCount":4,"humanCount":4,"opening":"standard"}]
 templates.setup(rows);var t_requests=[];var used=[]
 templates.preview_requested.connect(func(id,rev):t_requests.append([id,rev]));templates.use_requested.connect(func(id,rev):used.append([id,rev]))
 await frames()
 bounds(templates.panel,[templates.list,templates.image_view,templates.details,templates.verify_button,templates.use_button],owner.size)
 templates.list.select(0);templates.list.item_selected.emit(0);templates.verify_button.pressed.emit()
 var previous=templates.revision
 templates.list.select(1);templates.list.item_selected.emit(1)
 check(not templates.show_result("blank",previous,"d".repeat(64),data,raster,4,{}),"Stale template preview accepted")
 templates.verify_button.pressed.emit();var current=templates.revision
 check(templates.show_result("river",current,"d".repeat(64),data,raster,4,{"warnings":["Missing supplies"]}),"Current template preview not accepted")
 templates.use_button.pressed.emit();check(used==[["river",current]],"Explicit use did not emit")
 templates.search.text="blank";templates.filter();check(templates.list.item_count==1 and templates.use_button.disabled,"Filter failed or retained stale selection")
 owner.size=Vector2(1920,1080);await frames();bounds(templates.panel,[templates.list,templates.use_button],owner.size)
 owner.queue_free();await frames()
 var draft=Draft.new();draft.load_canonical(Draft.blank(4),184)
 var initial=draft.serialized()
 var changed_data=draft.config.duplicate(true);changed_data.name="Prior authored name";draft.config_change(changed_data)
 var before=draft.serialized();var historic=draft.past.duplicate(true)
 var next=Draft.blank(2);next.name="Template replacement";next.template.kind="blank";next.template.opening="minimal"
 check(draft.replace_document(next,224) and draft.n==224 and draft.past.size()==historic.size()+1,"Whole-document adoption must preserve prior history")
 check(draft.undo() and draft.n==184 and draft.serialized()==before,"Undo template must restore exact prior version and dimensions")
 check(draft.undo() and draft.serialized()==initial,"Prior edit lost after replacement undo")
 check(draft.redo() and draft.serialized()==before and draft.redo() and draft.serialized()==next,"Whole-document redo failed")
 if not fails:print("Pass: native responsive batch/template modals, exact raw JSON, stale result rejection, preview-before-apply, search and bounded metadata")
 quit(int(fails>0))
