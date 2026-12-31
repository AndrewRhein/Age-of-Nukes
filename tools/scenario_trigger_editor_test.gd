extends SceneTree
const Form=preload("res://scenario_trigger_form.gd")
const Editor=preload("res://scenario_triggers_editor.gd")
var failures=0
var delivered=[]
var requests=[]
func check(ok,why):
 if not ok:failures+=1;printerr(why)
func _init():run.call_deferred()
func redraw():
 await process_frame
 await process_frame
func find_named(node,key):return node.find_child(key,true,false)
func select_option(node,index):
 node.select(index);node.item_selected.emit(index)
func select_entry(panel,section,index):
 for i in panel.entry_list.item_count:
  var m=panel.entry_list.get_item_metadata(i)
  if m.get("section")==section and m.get("index")==index:
   panel.entry_list.select(i);panel.entry_list.item_selected.emit(i);return
 check(false,"Missing typed entry "+section+":"+str(index))
func actual_click(button:Button):
 var pt=button.get_global_rect().get_center()
 var e=InputEventMouseButton.new();e.button_index=MOUSE_BUTTON_LEFT;e.position=pt;e.pressed=true;root.push_input(e,true)
 await redraw()
 var release=InputEventMouseButton.new();release.button_index=MOUSE_BUTTON_LEFT;release.position=pt;release.pressed=false;root.push_input(release,true)
 await redraw()
func key(editor,code,ctrl=false,shift=false):
 var e=InputEventKey.new();e.pressed=true;e.keycode=code;e.ctrl_pressed=ctrl;e.shift_pressed=shift;editor._unhandled_key_input(e)
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var example=JSON.parse_string(FileAccess.get_file_as_string("res://tools/scenario_triggers_example.json"))
 check(Form.validate(example,2).is_empty(),"Canonical Node example rejected by local form mirror")
 var bad=example.duplicate(true);bad.triggers[0].effects[0].command="/god"
 check(not Form.validate(bad,2).is_empty(),"Unknown arbitrary command field passed local diagnostics")
 bad=example.duplicate(true);bad.triggers[0].when=[{"kind":"objectiveComplete","objective":"prosper"}];bad.triggers[0].effects=[{"kind":"complete","objective":"housing"}]
 check("cycle" in " ".join(Form.validate(bad,2)),"Objective cycle not reported")
 for malformed in [{"format":3,"version":"bad","objectives":[],"triggers":[]},{"format":Form.FORMAT,"version":2,"objectives":[{"id":"x","audience":true,"title":"x"}],"triggers":[]}]:
  check(not Form.validate(malformed,2).is_empty(),"Malformed typed fields passed diagnostics")
 var panel=Editor.new();root.add_child(panel);panel.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 panel.changed.connect(func(d):delivered.append(d));panel.validate_requested.connect(func(raw,seats,id):requests.append([raw,seats,id]))
 panel.setup({},12)
 await redraw()
 check(not panel.is_locally_valid(),"Blank document manufactured valid runnable trigger")
 for size in [Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]:
  root.size=size;await redraw()
  check(panel._frame.get_global_rect().size.x<=size.x+.1,"Editor frame overflow")
  check(panel.list.get_global_rect().end.x<=float(size.x),"Native list overflow")
  check(panel.detail_scroll.get_global_rect().end.x<=float(size.x),"Native details overflow")
  check(panel.status.get_global_rect().end.y<=float(size.y)+.1,"Validation footer overflow")
 root.size=Vector2i(1024,600);await redraw()
 await actual_click(panel.add_button)
 check(panel.get_document().objectives.size()==1,"Native Add objective button failed")
 var title=find_named(panel,"ObjectiveTitle");title.text="My village";title.text_submitted.emit(title.text);await redraw()
 check(panel.get_document().objectives[0].title=="My village","Native objective title edit failed")
 var audience=find_named(panel,"ObjectiveAudience");check(audience.item_count==13,"All +12 audience options missing")
 select_option(audience,12);check(panel.get_document().objectives[0].audience==11,"Seat 12 audience wrong")
 panel.tabs.current_tab=1;await redraw();panel.add_button.pressed.emit();await redraw()
 check(panel.get_document().triggers.size()==1 and panel.is_locally_valid(),"Native Add trigger failed")
 check(find_named(panel,"AddCondition").disabled and panel.duplicate_button.disabled,"Start should stand alone and cannot be copied")
 var first=find_named(panel,"Condition0");select_option(find_named(first,"EntryKind"),1);await redraw()
 var spin=find_named(panel,"TimerTicks");check(spin.min_value==1 and spin.max_value==Form.MAX_TICKS and not spin.allow_greater,"Timer bounds mismatch")
 spin.value=1200;check(panel.get_document().triggers[0].when[0].ticks==1200,"Native timer value failed")
 check("120.0" in panel.summaries["when:0"].text,"Human-readable timer summary stale")
 find_named(panel,"AddCondition").pressed.emit();await redraw()
 var second=find_named(panel,"Condition1");select_option(find_named(second,"EntryKind"),3);await redraw()
 var site=find_named(panel,"ConditionSite");select_option(site,2);check(panel.get_document().triggers[0].when[1].site=="home","Native civilian site selection failed")
 var seat=find_named(panel,"ConditionSeat");check(seat.item_count==12,"12-seat condition picker missing")
 select_option(seat,11);check(panel.get_document().triggers[0].when[1].seat==11,"Wrong seat index")
 var cap=find_named(panel,"SiteThreshold");check(cap.max_value==Form.MAX_SITES and cap.min_value==1,"Site threshold bounds incorrect")
 select_entry(panel,"effects",0);await redraw();var effect=find_named(panel,"Effect0");select_option(find_named(effect,"EntryKind"),1);await redraw()
 var ref=find_named(panel,"ObjectiveReference");check(ref.item_count>=2,"Objective selector missing")
 select_option(ref,1);check(panel.get_document().triggers[0].effects[0].objective=="objective_1","Objective reference failed")
 find_named(panel,"AddEffect").pressed.emit();await redraw()
 var grant=find_named(panel,"Effect1");select_option(find_named(grant,"EntryKind"),2);await redraw()
 var amount=find_named(panel,"GrantAmount");check(amount.min_value==1 and amount.max_value==1000 and not amount.allow_greater,"Grant amount bounds mismatch")
 amount.value=250;check(panel.get_document().triggers[0].effects[1].amount==250,"Native grant value failed")
 # Every remaining kind is editable from native controls at narrow width.
 find_named(panel,"AddCondition").pressed.emit();await redraw();var third=find_named(panel,"Condition2");select_option(find_named(third,"EntryKind"),2);await redraw()
 var res=find_named(panel,"StockResource");select_option(res,3);var threshold=find_named(panel,"StockThreshold");threshold.value=500
 check(panel.get_document().triggers[0].when[2].resource=="oil" and threshold.max_value==Form.MAX_STOCK,"Stock condition native resource/bounds failed")
 find_named(panel,"AddEffect").pressed.emit();await redraw();var third_effect=find_named(panel,"Effect2");select_option(find_named(third_effect,"EntryKind"),3);await redraw()
 var winseat=find_named(panel,"VictorySeat");select_option(winseat,11);check(panel.get_document().triggers[0].effects[2].seat==11,"Victory seat 12 missing")
 var order_before=panel.get_document().triggers[0].effects;find_named(panel,"EntryUp").pressed.emit();await redraw()
 check(panel.get_document().triggers[0].effects[1].kind=="victory","Native effect order not preserved")
 panel.undo();await redraw();check(panel.get_document().triggers[0].effects==order_before,"Undo effect reorder failed")
 select_entry(panel,"when",2);await redraw()
 check(panel.detail.size.x<=panel.detail_scroll.size.x+.1,"Populated narrow forms overflow horizontally")
 
 # A longer objective properties form must still retain native scroll.
 panel.tabs.current_tab=0;await redraw()
 check(panel.detail_scroll.get_v_scroll_bar().max_value>panel.detail_scroll.get_v_scroll_bar().page,"Long populated forms lost vertical scroll")
 # Long objective labels should not force horizontal overflow.
 var longname=find_named(panel,"ObjectiveTitle");longname.text="A".repeat(80);longname.text_submitted.emit(longname.text);await redraw()
 panel.tabs.current_tab=1;await redraw();select_entry(panel,"effects",0);await redraw();check(panel.detail.size.x<=panel.detail_scroll.size.x+.1,"Long objective dropdown expands beyond scroll viewport")
 print("DRAFT_JSON:"+JSON.stringify(panel.get_document()))
 # True native field rename rewrites references in one history command.
 panel.tabs.current_tab=0;await redraw();var id=find_named(panel,"ObjectiveId");id.text="village";id.text_submitted.emit(id.text);await redraw()
 check(panel.get_document().triggers[0].effects[0].objective=="village","Rename lost reference")
 panel.undo_button.pressed.emit();await redraw();check(panel.get_document().objectives[0].id=="objective_1","Undo rename failed")
 panel.redo_button.pressed.emit();await redraw();check(panel.get_document().objectives[0].id=="village","Redo rename failed")
 panel.remove_button.pressed.emit();await redraw();check("unknown objective" in " ".join(panel.get_validation_errors()),"Dangling objective deletion not surfaced")
 key(panel,KEY_Z,true);await redraw();check(panel.is_locally_valid(),"Ctrl+Z did not restore valid objective")
 key(panel,KEY_Y,true);await redraw();check(not panel.is_locally_valid(),"Ctrl+Y failed")
 key(panel,KEY_Z,true);await redraw();check(panel.is_locally_valid(),"Ctrl+Z second restore failed")
 # Create actual dependency cycle via native condition type and selectors.
 panel.tabs.current_tab=1;await redraw();select_entry(panel,"when",0);await redraw();var c=find_named(panel,"Condition0");select_option(find_named(c,"EntryKind"),4);await redraw()
 var cref=find_named(panel,"ObjectiveReference");if cref.item_count>1:select_option(cref,1)
 check("cycle" in " ".join(panel.get_validation_errors()),"Actual form cycle not reported")
 panel.undo();await redraw();check(panel.is_locally_valid(),"Undo of cycle failed")
 # JSON is editable scratch, not imported without an explicit host adapter.
 panel.json_button.pressed.emit();await redraw();check(panel.json_send.disabled,"Import offered without canonical backend adapter")
 var original=panel.get_document();panel.json_edit.text=JSON.stringify(example);panel.json_edit.text_changed.emit()
 check(panel.request_validation()==0 and requests.is_empty() and panel.get_document()==original,"Unvalidated JSON mutated form")
 panel.json_button.pressed.emit();panel.json_button.pressed.emit();await redraw()
 check(panel.json_edit.text==JSON.stringify(example),"Unsent JSON scratch lost on tab switch")
 panel.set_validator_available(true);check(not panel.json_send.disabled,"Explicit adapter did not enable validation")
 var request=panel.request_validation();check(request>0 and requests.size()==1 and requests[0][1]==12,"Canonical validation request not emitted")
 panel.json_edit.text="{}";panel.json_edit.text_changed.emit();check(not panel.apply_validated_document(example,request,"a".repeat(64)),"Stale canonical response applied")
 panel.json_edit.text=JSON.stringify(example);panel.json_edit.text_changed.emit();request=panel.request_validation()
 check(panel.apply_validated_document(example,request,"b".repeat(64)),"Trusted current response not accepted")
 check(panel.get_document()==example and panel.get_validated_hash()=="b".repeat(64),"Validated import wrong")
 panel._selection_changed(1);await redraw();var imported_audience=find_named(panel,"ObjectiveAudience");check(imported_audience.selected==1,"Imported JSON numeric seat showed an unknown option")
 panel.add_button.pressed.emit();await redraw();check(panel.get_validated_hash().is_empty(),"Editing retained stale canonical hash")
 var returned=panel.get_document();returned.objectives.clear();check(not panel.get_document().objectives.is_empty(),"Returned document aliases editor")
 check(not delivered.is_empty(),"Host changed signal missing")
 # Copy must respect the total authored gift cap, not merely row count.
 var cap_doc=Form.blank()
 for i in 5:cap_doc.triggers.append({"id":"cap_"+str(i),"name":"Cap "+str(i),"when":[{"kind":"start"}],"effects":[{"kind":"grant","seat":0,"resource":"food","amount":1000}]})
 panel.setup(cap_doc,12);panel.tabs.current_tab=1;await redraw();select_entry(panel,"effects",0);await redraw()
 check(panel.is_locally_valid() and panel.duplicate_button.disabled,"Copy ignored the existing total per-seat gift cap")
 var capped=panel.get_document();panel.duplicate_entry();check(panel.get_document()==capped and panel.undo_stack.is_empty(),"Rejected capped copy changed history")
 panel.queue_free();await process_frame
 if failures:quit(1)
 else:print("Pass: native V2 trigger editor 1024×600, 1600×900 and 1920×1080; forms, bounded inputs, IDs/references, undo/redo, cycle diagnostics, simulated host adapter/stale JSON isolation");quit(0)
