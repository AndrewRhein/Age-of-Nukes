extends "res://tools/scenario_native_room_tcp_qa.gd"
# QA-only detached native request; current editor does not adopt it.
func fixture():
 var doc=Draft.blank(5);doc.template.size="colossal";doc.seats[1].bot=false
 doc.triggers={"format":"age-of-nukes-scenario-triggers","version":3,"regions":[{"id":"far","name":"Far region","x":300,"y":300,"width":8,"height":8}],"objectives":[{"id":"keep","audience":"all","title":"Keep public","description":"Persist"}],"triggers":[{"id":"keep_trigger","name":"Keep trigger","when":[{"kind":"civilianRegion","seat":0,"region":"far","unit":"worker","atLeast":1,"holdTicks":1}],"effects":[{"kind":"complete","objective":"keep"}]}]}
 return doc
func import_exact(g,e,doc):
 e.import_text(JSON.stringify(doc));var p=await packet(g,e.import_pending)
 check(p.get("ok",false) and e.is_valid(),"Actual exact parent import: "+str(p.get("error","")))
 return p
func snapshot(e):
 return [e.model.serialized().duplicate(true),e.model.past.duplicate(true),e.model.future.duplicate(true),e.model.revision,e.model.n,e.validated.duplicate(true),e.saved_hash,e.saved_canonical,e.latest_preview,e.preview_geometry.duplicate(true),e.preview_raster_key.duplicate(true),e.map_canvas.raw.duplicate()]
func reject_current(g,e):
 e.validate_now();var p=await packet(g,e.latest_preview)
 check(not p.get("ok",false) and not e.is_valid(),"Actual current trigger/placement validation rejects")
 return p
func detached(g,e,hold=false):
 var source=e.model.serialized();var copy=source.duplicate(true);copy.triggers=null
 var req={"rev":e.model.revision,"geometry":e.geometry().duplicate(true),"raster":e.raster_key().duplicate(true),"source":source.duplicate(true),"snapshot":snapshot(e)}
 var id=e.send_packet("scenario_preview","qa_detached_geometry",{"scenario":copy},e.model.revision)
 if hold:g.hold_ids[id]=true
 var reply=await packet(g,id)
 req.id=id;req.reply=reply
 check(snapshot(e)==req.snapshot,"Detached geometry preview must not adopt or change parent/digest/history/raster")
 check(g.sent.back().op=="scenario_preview" or g.sent.any(func(p):return p.get("requestId")==id and p.get("scenario",{}).get("triggers","missing")==null),"Exact detached request")
 return req
func current(e,req):
 return e.model.revision==req.rev and e.geometry()==req.geometry and e.raster_key()==req.raster and e.model.serialized()==req.source
func valid_detached(e,req):
 if not current(e,req):return {}
 var parsed=e.validated_packet(req.reply)
 if parsed.is_empty() or parsed.scenario.get("triggers","missing")!=null:return {}
 return parsed
func shrink(g,e):
 await button_click(e.tabs[2]);e.map_setup_panel.size_picker.select(0);e.map_setup_panel.size_picker.item_selected.emit(0);await reject_current(g,e)
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1280,800)
 var g=Game.new();root.add_child(g);games.append(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","real TCP handshake"):await cleanup();quit(1);return
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;await validate(g,e)
 var p=await import_exact(g,e,fixture());if not p.get("ok",false):await cleanup();quit(1);return
 var original=e.model.config.triggers.duplicate(true)
 await shrink(g,e)
 var d=await detached(g,e);var det=valid_detached(e,d)
 check(not det.is_empty() and int(d.reply.n)==184 and e.model.n==448 and e.model.config.triggers==original,"Actual Small two-seat edge comes from detached engine, parent retained Colossal raster and exact original rows")
 print("Detached Small two-seat actual edge ",d.reply.get("n"),", stale parent ",e.model.n)
 # Held real reply becomes stale after outer Undo. Neither that reply nor a
 # same request ID with old geometry can be admitted for the new revision.
 d=await detached(g,e,true);check(g.held.has(d.id),"Actual detached response held before native delivery")
 e.undo();await validate(g,e);check(e.model.n==448 and not current(e,d) and valid_detached(e,d).is_empty(),"Held old geometry/revision reply rejected after Undo")
 var newer=snapshot(e);g.release(d.id);await process_frame
 check(snapshot(e)==newer,"Released stale detached reply cannot change parent")
 e.redo();await reject_current(g,e)
 d=await detached(g,e);check(not valid_detached(e,d).is_empty() and int(d.reply.n)==184,"Redo requires fresh actual current geometry")
 # Actual count and map picker changes. Same Small key can have a larger
 # engine edge due to crowded ring and Team Islands row packing.
 await button_click(e.tabs[1]);e.player_panel.count_picker.select(10);e.player_panel.count_picker.item_selected.emit(10)
 await reject_current(g,e);d=await detached(g,e)
 check(not valid_detached(e,d).is_empty() and int(d.reply.n)==184 and e.model.config.seats.size()==12,"Crowded ordinary land map may retain actual Small minimum")
 print("Detached Small crowded land 12-seat actual edge ",d.reply.get("n"))
 await button_click(e.tabs[2]);e.map_setup_panel.map_picker.select(6);e.map_setup_panel.map_picker.item_selected.emit(6)
 await reject_current(g,e);d=await detached(g,e)
 check(not valid_detached(e,d).is_empty() and int(d.reply.n)>184 and e.model.config.template.map=="islands","Crowded ring Islands grows actual Small map")
 print("Detached Small crowded Islands 12-seat actual edge ",d.reply.get("n"))
 e.map_setup_panel.map_picker.select(7);e.map_setup_panel.map_picker.item_selected.emit(7)
 await reject_current(g,e);d=await detached(g,e)
 check(not valid_detached(e,d).is_empty() and int(d.reply.n)>184 and e.model.config.template.map=="team-islands","Team Islands 12-seat actual edge exceeds static Small minimum")
 print("Detached Small Team Islands 12-seat actual edge ",d.reply.get("n"))
 # A second independent authored edit can still invalidate the detached
 # document. Only triggers are removed; do not strip unrelated authoring.
 p=await import_exact(g,e,fixture())
 var n=int(p.n);var mask=Marshalls.base64_to_raw(p.editMask);var raw=Marshalls.base64_to_raw(p.preview);var tile=Vector2i(-1,-1)
 for y in range(300,n-1):
  for x in range(300,n-1):
   if mask[x+y*n]:tile=Vector2i(x,y);break
  if tile.x>=0:break
 check(tile.x>=300,"Actual editable tile fixture")
 if tile.x<0:await cleanup();quit(1);return
 var authored=e.model.serialized();authored.terrain.append([tile.x,tile.y,1,"water" if raw[tile.x+tile.y*n]>=128 else "land"])
 p=await import_exact(g,e,authored)
 if not p.get("ok",false):await cleanup();quit(1);return
 await shrink(g,e);d=await detached(g,e)
 check(d.reply.get("ok",false)==false and valid_detached(e,d).is_empty() and e.model.terrain.has(tile) and e.model.config.triggers==original,"Unrelated invalid authored tile blocks detached preview without stripping any parent data")
 print("Detached other-invalid authored edit rejected: ",d.reply.get("error",""))
 if not failures:print("Pass: actual current-size detached native geometry preview, crowded and Team Islands nonconstant edges, stale held/Undo/Redo exact parent preservation, other-invalid authoring fails without mutation.")
 await cleanup();quit(1 if failures else 0)
