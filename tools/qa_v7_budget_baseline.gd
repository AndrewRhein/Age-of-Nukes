extends "res://tools/scenario_v7_trigger_flow_native_tcp_qa.gd"
func budget(t):
 t.triggers={"format":FlowForm.FORMAT,"version":4,"regions":[],"objectives":[],"triggers":[]}
 for i in 9:
  var effects=[]
  for j in 4 if i<8 else 1:effects.append({"kind":"message","audience":"all","title":"Notice","text":"Civilian update"})
  t.triggers.triggers.append({"id":"row_"+str(i),"name":"Row "+str(i),"initiallyEnabled":true,"maxFires":8 if i<7 else 7 if i==7 else 4,"cooldownTicks":100,"when":[{"kind":"timer","ticks":1}],"effects":effects})
 return t
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","actual V7 budget TCP"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;await validate(g,e)
 var id=e.send_packet("scenario_template","qa_flow_budget",{"id":"balanced-two-townships"},e.model.revision)
 var t=await packet(g,id)
 var d=budget(flow_fixture(JSON.parse_string(t.canonical)))
 var p=await import_workbench(g,e,d)
 if not p.get("ok",false):g.queue_free();quit(1);return
 var panel=await open_workbench(e);await workbench_tab(panel,1)
 panel.list.select(8);panel.list.item_selected.emit(8);await process_frame
 await properties(panel)
 var field=panel.find_child("TriggerMaxFires",true,false)
 var before=panel.get_document()
 check(panel.is_locally_valid() and panel._executed_effect_total()==256 and int(field.value)==4,"Actual maximum budget fixture not valid")
 field.value=5;await process_frame;await process_frame
 field=panel.find_child("TriggerMaxFires",true,false)
 print("DIAG actual budget model=",panel.get_document().triggers[8].maxFires," native field=",field.value," history=",panel.undo_stack.size()," notice=",panel.backend_notice)
 check(panel.get_document()==before and panel.undo_stack.is_empty() and int(field.value)==4,"Rejected native maximum-fires edit displayed an uncommitted value")
 g.queue_free();await process_frame;quit(int(failures>0))
