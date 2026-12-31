extends "res://tools/scenario_native_v2_tcp_qa.gd"
# Actual authoritative marker/data pixels, not a GPU screenshot. This
# exercises the native controls and separate real local TCP bridge.
const PreviewMap=preload("res://scenario_preview_image.gd")
func close_color(a,b):return absf(a.r-b.r)<.012 and absf(a.g-b.g)<.012 and absf(a.b-b.b)<.012
func nearby(img,p,c,r):
 for y in range(p.y-r,p.y+r+1):
  for x in range(p.x-r,p.x+r+1):
   if x>=0 and y>=0 and x<img.get_width() and y<img.get_height() and close_color(img.get_pixel(x,y),c):return true
 return false
func select_template(panel,id):
 for i in panel.visible_rows.size():
  if panel.visible_rows[i].id==id:panel.list.select(i);panel.list.item_selected.emit(i);await process_frame;return
 check(false,"Actual template missing: "+id)
func request_id(g,op,start):
 for i in range(start,g.sent.size()):
  if g.sent[i].op==op:return int(g.sent[i].requestId)
 return 0
func actual_template(g,e,id):
 var panel=e.template_panel;await select_template(panel,id);var start=g.sent.size();await button_click(panel.verify_button)
 var req=request_id(g,"scenario_template",start);check(req>0,"No actual native template request")
 return await packet(g,req) if req else {}
func marker_check(g,p,data):
 check(p.get("ok",false) and data.has("image"),"No actual rendered template preview pixels")
 if not p.get("ok",false) or not data.has("image"):return
 var img=data.image;var d=JSON.parse_string(p.canonical);var n=int(p.n)
 check(img.get_size()==Vector2i(PreviewMap.EDGE,PreviewMap.EDGE),"Preview has unstable large-map dimensions")
 check(data.counts.starts==p.bases.size() and data.counts.nodes==p.nodes.size(),"Actual resource/start marker counts missing")
 for i in p.bases.size():
  var xy=p.bases[i];var pos=PreviewMap.project(xy[0],xy[1],n);var col=PreviewMap.owner_color(i,d,g.db.colors)
  check(nearby(img,pos,col,7),"Actual seat start ring missing pixels: "+str(i+1))
 if not p.nodes.is_empty():
  var any=false
  for row in p.nodes:
   var pos=PreviewMap.project(float(row[0])+.5,float(row[1])+.5,n)
   if close_color(img.get_pixelv(pos),PreviewMap.RESOURCE_COLORS[int(row[2])]):any=true;break
  check(any,"No actual source resource dot color present")
 if d.version>=4:
  check(data.counts.sites==p.authoredSites.size() and data.counts.units==p.authoredUnits.size() and data.counts.berths==p.authoredBerths.size(),"V4 actual authored marker counts missing")
  for row in p.authoredBerths:
   var xy=PreviewMap.project(row[5],row[6],n);check(nearby(img,xy,PreviewMap.READY,4),"Actual authored ready facility diamond missing")
  var site_seen=false
  for row in p.authoredSites:
   var xy=PreviewMap.project(row[4],row[5],n);if nearby(img,xy,PreviewMap.owner_color(row[0],d,g.db.colors),2):site_seen=true;break
  check(site_seen,"Actual owner-colored authored site marker missing")
func capture(name,data):
 var dir=OS.get_environment("AON_QA_PREVIEW_DIR")
 if not dir.is_empty() and data.has("image"):
  DirAccess.make_dir_recursive_absolute(dir);check(data.image.save_png(dir.path_join(name+".png"))==OK,"Actual preview pixel capture failed")
func layout_check(panel,widgets):
 for item in widgets:check(panel.panel.get_global_rect().encloses(item.get_global_rect()),"Native preview legend/texture/button overflow: "+str(item))
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1024,600)
 var g=Game.new();root.add_child(g);g.initialize()
 if not await until(func():return g.ready_net and g.page=="home","actual preview TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;await validate(g,e);await button_click(e.tools_button);await process_frame;await process_frame
 await button_click(named_button(e.sidebar_items,"Quick-start templates…"))
 if not await until(func():return is_instance_valid(e.template_panel) and e.template_panel.catalog.size()==7,"actual template catalog"):g.queue_free();quit(1);return
 var panel=e.template_panel;var v1=await actual_template(g,e,"river-valley-classic")
 marker_check(g,v1,panel.preview_data);capture("v1-generated-actual-preview",panel.preview_data)
 layout_check(panel,[panel.legend,panel.image_view,panel.verify_button,panel.use_button])
 # Hold a genuine old native preview reply then verify another format.
 var start=g.sent.size();panel.verify_button.pressed.emit();var old_id=request_id(g,"scenario_template",start);g.hold_ids[old_id]=true
 if not await until(func():return g.held.has(old_id),"held actual V1 preview"):g.queue_free();quit(1);return
 await select_template(panel,"coastal-logistics");check(panel.preview_data.is_empty() and panel.image_view.texture==null and panel.use_button.disabled,"Stale texture survived changed template choice")
 start=g.sent.size();await button_click(panel.verify_button);var v4=await packet(g,request_id(g,"scenario_template",start))
 marker_check(g,v4,panel.preview_data);var actual_bytes=panel.preview_data.image.get_data();g.release(old_id);await process_frame
 check(panel.preview_data.image.get_data()==actual_bytes and e.template_candidate.get("packet",{}).get("hash","")==v4.hash,"Old actual packet overwrote current marker texture")
 capture("v4-coastal-actual-preview",panel.preview_data)
 var large=await actual_template(g,e,"twelve-boroughs");marker_check(g,large,panel.preview_data)
 check(panel.preview_data.counts.starts==12 and int(large.n)>=448,"Large actual 12-seat preview lost markers")
 capture("v3-twelve-boroughs-actual-preview",panel.preview_data)
 root.size=Vector2i(1920,1080);g.size=Vector2(1920,1080);await process_frame;await process_frame;layout_check(panel,[panel.legend,panel.image_view,panel.verify_button,panel.use_button])
 root.size=Vector2i(1024,600);g.size=Vector2(1024,600);await process_frame;await process_frame
 v4=await actual_template(g,e,"coastal-logistics");await button_click(panel.use_button)
 if e.confirmation.visible:e.confirmation.hide();e.confirmation.confirmed.emit();await process_frame;await process_frame
 check(e.validated.hash==v4.hash and not is_instance_valid(e.template_panel),"Actual selected V4 template not adopted")
 await button_click(e.tools_button);await process_frame;await process_frame;await button_click(named_button(e.sidebar_items,"Apply edit batch…"));await process_frame
 var bp=e.batch_panel
 var ops=[{"op":"set_metadata","changes":{"name":"Marker-only preview"}},{"op":"remove_unit","seat":0,"x":42,"y":45},{"op":"add_units","rows":[[0,"worker",45,45,null]]},{"op":"add_sites","rows":[[0,"home",30,60,0]]},{"op":"put_resource","row":[5,1,"steel",321]},{"op":"add_berths","rows":[[0,"airlift",60,46]]}]
 bp.operations.text=JSON.stringify(ops);bp.changed();start=g.sent.size();await button_click(bp.preview_button);var batch=await packet(g,request_id(g,"scenario_apply",start))
 if not batch.get("ok",false):check(false,"Actual marker-only batch rejected: "+str(batch.get("error","")));g.queue_free();quit(1);return
 marker_check(g,batch,bp.preview_data);check(batch.preview==v4.preview and bp.preview_data.terrainChanges==0 and bp.preview_data.markerChanges>=4,"Non-terrain edits absent from real preview change highlights")
 check(e.validated.hash==v4.hash and bp.legend.text.contains("0 changed terrain"),"Preview mutated draft or showed false terrain changes")
 var img=bp.preview_data.image;var n=int(batch.n)
 check(nearby(img,PreviewMap.project(42.5,45.5,n),PreviewMap.GOLD,6),"Actual removed worker location not highlighted")
 check(nearby(img,PreviewMap.project(31.,61.,n),PreviewMap.GOLD,6),"Actual snapped new home not highlighted")
 check(nearby(img,PreviewMap.project(60.5,46.5,n),PreviewMap.GOLD,6),"Actual ready berth change not highlighted")
 capture("v4-marker-only-batch-actual-preview",bp.preview_data);layout_check(bp,[bp.legend,bp.image_view,bp.preview_button,bp.apply_button])
 root.size=Vector2i(1920,1080);g.size=Vector2(1920,1080);await process_frame;await process_frame;layout_check(bp,[bp.legend,bp.image_view,bp.preview_button,bp.apply_button])
 bp.operations.text='[{"op":"set_metadata","changes":{"name":"New scratch"}}]';bp.changed()
 check(bp.preview_data.is_empty() and bp.image_view.texture==null and bp.apply_button.disabled and not bp.legend.text.contains("changed terrain"),"Old marker pixels or change metrics remained after editing scratch")
 g.queue_free();await process_frame;await process_frame
 if not failures:print("Pass: actual V1/V4/12-seat template and native V4 marker-only batch TCP; original raster colors and owner/start/resources/site/ready marker pixels, stable stale guard, native two-viewport legend and actual change highlights")
 quit(int(failures>0))
