extends SceneTree
# Actual native panel + real local TCP bridge: no public service, document
# writes, gameplay commands or automatic fixes. All report data is real.
const PanelUI=preload("res://scenario_playability.gd")
var server=TCPServer.new()
var socket:StreamPeerTCP
var pid=-1
var lines=""
var packets:Array=[]
var sequence=0
var failures=0
var panel:Control
var focused:Array=[]
var refreshed=0

func _initialize():
 call_deferred("run")

func check(ok:bool,why:String):
 if not ok:failures+=1;printerr("PLAYABILITY UI QA: "+why)

func pump():
 if socket==null:
  if server.is_connection_available():socket=server.take_connection()
  return
 socket.poll()
 if socket.get_available_bytes()>0:
  lines+=socket.get_utf8_string(socket.get_available_bytes())
 while lines.contains("\n"):
  var index=lines.find("\n")
  var line=lines.substr(0,index);lines=lines.substr(index+1)
  var value=JSON.parse_string(line)
  if value is Dictionary:packets.append(value)

func until_response(id:int)->Dictionary:
 var end=Time.get_ticks_msec()+15000
 while Time.get_ticks_msec()<end:
  pump()
  for i in packets.size():
   if packets[i].get("requestId",-1)==id:
    var result=packets[i];packets.remove_at(i);return result
  await process_frame
 check(false,"timeout on request "+str(id));return {}

func request(op:String,args:Dictionary={})->Dictionary:
 sequence+=1
 var packet={"op":op,"requestId":sequence};packet.merge(args)
 socket.put_data((JSON.stringify(packet)+"\n").to_utf8_buffer())
 return await until_response(sequence)

func descendants(node:Node)->Array:
 var out:Array=[]
 for c in node.get_children():out.append(c);out.append_array(descendants(c))
 return out

func labels()->String:
 var all=PackedStringArray()
 for child in descendants(panel):
  if child is Label and child.is_visible_in_tree():all.append(child.text)
 return "\n".join(all)

func locate_button(text:String="Locate")->Button:
 for child in descendants(panel.body):
  if child is Button and child.text==text:return child
 return null

func click(button:Button):
 check(is_instance_valid(button),"No native button available")
 if not is_instance_valid(button):return
 if panel.scroll.is_ancestor_of(button):panel.scroll.ensure_control_visible(button)
 await process_frame
 var at=button.get_global_rect().get_center()
 var motion=InputEventMouseMotion.new();motion.position=at;motion.global_position=at;root.push_input(motion,true);await process_frame
 for down in [true,false]:
  var event=InputEventMouseButton.new();event.button_index=MOUSE_BUTTON_LEFT;event.position=at;event.global_position=at;event.pressed=down;root.push_input(event,true)
  await process_frame

func ctx(response:Dictionary,map_size:int=184)->Dictionary:
 return {"current_hash":response.get("hash",""),"report_hash":response.get("hash",""),"map_size":map_size}

func layout():
 for dimensions in [Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]:
  root.size=dimensions
  panel.size=Vector2(280 if dimensions.x==1024 else 340,390 if dimensions.x==1024 else 650)
  await process_frame;await process_frame
  check(panel.frame.size.x<=panel.size.x+1,"panel width grows outside sidebar")
  check(panel.status.get_global_rect().end.x<=panel.get_global_rect().end.x+1,"status fits current width")
  check(panel.scroll.get_global_rect().end.y<=panel.get_global_rect().end.y+1,"scroll fits current height")
 root.size=Vector2i(1024,600);panel.size=Vector2(280,390);await process_frame

func run():
 root.size=Vector2i(1024,600)
 panel=PanelUI.new();root.add_child(panel);panel.position=Vector2(12,18);panel.size=Vector2(280,390)
 panel.focus_requested.connect(func(seat,tile):focused.append([seat,tile]))
 panel.refresh_requested.connect(func():refreshed+=1)
 await process_frame
 if server.listen(0,"127.0.0.1")!=OK:check(false,"local server listen failed");quit(1);return
 var node=OS.get_environment("AON_QA_NODE");if node.is_empty():node="node"
 var token=Crypto.new().generate_random_bytes(16).hex_encode()
 var deny="globalThis.fetch=async()=>{throw Error('Remote fetch disabled in advisory QA')}"
 var keep=ProjectSettings.globalize_path("user://playability-panel-"+token)
 pid=OS.create_process(node,["--import","data:text/javascript,"+deny.uri_encode(),ProjectSettings.globalize_path("res://engine/bridge.mjs"),str(server.get_local_port()),token,keep],false)
 var end=Time.get_ticks_msec()+15000
 while socket==null and Time.get_ticks_msec()<end:pump();await process_frame
 if socket==null:check(false,"bridge failed to connect");finish();return
 var selected=await request("scenario_template",{"id":"balanced-two-townships"})
 if not selected.get("ok",false):check(false,"actual template unavailable");finish();return
 var draft=JSON.parse_string(selected.canonical)
 draft.template.fairStarts=false
 draft.resources=draft.resources.filter(func(row):return row[2]!="food" or row[0]!=148)
 var raw=JSON.stringify(draft)
 var warned=await request("scenario_lint",{"scenario":raw})
 if not warned.get("ok",false):check(false,"actual warning scenario invalid: "+str(warned));finish();return
 check(warned.report.summary.warning>0,"actual asymmetric resource warning")
 check(String(warned.canonical).sha256_text()==warned.hash,"backend canonical identity")
 var frozen=warned.duplicate(true)
 panel.setup(warned.report,ctx(warned))
 await process_frame
 check(panel.current and labels().contains("advisory only") and labels().contains("Food"),"actual warning displayed as advisory")
 check(not panel.refresh_button.disabled,"explicit refresh available")
 await layout()
 var button=locate_button()
 if is_instance_valid(button):
  await click(button)
  check(focused.size()==1 and focused[0]==[1,Vector2i(140,140)],"real native focus selected exact affected seat/tile: "+str(focused))
 else:check(false,"warning focus button missing")
 await click(panel.refresh_button)
 check(refreshed==1,"explicit native refresh emits once")
 # Changing report hash or marking request pending must not expose or
 # focus prior locations, even if a delayed pressed signal is delivered.
 var stale=ctx(warned);stale.current_hash="a".repeat(64)
 var before=focused.size()
 panel.setup(warned.report,stale)
 if is_instance_valid(button):button.pressed.emit()
 check(not panel.current and not labels().contains("Suggestion:") and focused.size()==before,"stale report withheld and queued action ignored")
 stale.pending=true;panel.setup(warned.report,stale)
 check(panel.refresh_button.disabled and not panel.current,"pending hides stale findings")
 panel.setup(warned.report,ctx(warned));await process_frame
 panel.tabs.current_tab=1;await process_frame
 check(labels().contains("Actual starts") and labels().contains("Worker can queue now"),"actual per-seat diagnostics")
 await layout()
 var start=locate_button("Locate start");await click(start)
 check(focused.size()==before+1 and focused.back()==[0,Vector2i(40,40)],"seat start focus exact")
 panel.tabs.current_tab=0;panel.filter.select(2);panel.filter.item_selected.emit(2);await process_frame
 check(not labels().contains("Warnings ("),"severity filter hides warning cards")
 panel.filter.select(0);panel.filter.item_selected.emit(0)
 var strict_draft=draft.duplicate(true);strict_draft.template.fairStarts=true
 var strict=await request("scenario_lint",{"scenario":JSON.stringify(strict_draft)})
 check(not strict.get("ok",true) and not strict.has("report"),"actual strict error no report")
 panel.setup(warned.report,{"error":strict.get("error",""),"strict_error":true})
 check(not panel.current and labels().contains("Strict validation failed") and labels().contains("No advisory report"),"actual strict blocker distinguished")
 panel.setup({},{"error":"Loopback unavailable"})
 check(labels().contains("Check unavailable") and not labels().contains("Strict validation failed"),"nonvalidation failure not strict")
 var valid=await request("scenario_validate",{"scenario":raw})
 check(valid.get("ok",false) and valid.get("hash")==warned.hash and JSON.stringify(draft)==raw and warned==frozen,"warning remained valid; panel did not mutate draft or report")
 var blank=await request("scenario_template",{"id":"blank-city-canvas"})
 var info=await request("scenario_lint",{"scenario":blank.canonical})
 panel.setup(info.report,ctx(info));await process_frame
 check(info.report.summary.warning==0 and info.report.summary.info==8 and labels().contains("Information (8)"),"actual deliberate blank canvas info not mislabeled")
 var twelve=await request("scenario_template",{"id":"twelve-boroughs"})
 var healthy=await request("scenario_lint",{"scenario":twelve.canonical})
 panel.setup(healthy.report,ctx(healthy,448));await process_frame
 check(labels().contains("No findings"),"actual clean result")
 panel.tabs.current_tab=1;await process_frame
 check(labels().contains("Seat 12") and healthy.report.seats.size()==12,"real 12-seat report")
 await layout()
 # Global finding: actual isolated terrain areas on island template.
 var landing=await request("scenario_template",{"id":"river-valley-classic"})
 var island=JSON.parse_string(landing.canonical);island.template.map="islands"
 var global_report=await request("scenario_lint",{"scenario":JSON.stringify(island)})
 check(global_report.get("ok",false) and global_report.get("report",{}).get("landGroups",[]).size()>1,"actual generated islands have separate land areas")
 if global_report.get("ok",false):
  panel.setup(global_report.report,ctx(global_report,184));panel.tabs.current_tab=0;await process_frame
  check(labels().contains("Scenario-wide") and locate_button("Locate Seat 1")!=null,"global actual land-group finding links to affected seats")
  var group_button=locate_button("Locate Seat 1")
  var group_tile=global_report.report.seats[0].tile
  var prior=focused.size();await click(group_button)
  check(focused.size()==prior+1 and focused.back()==[0,Vector2i(group_tile[0],group_tile[1])],"global group focus uses real affected seat coordinates")
 finish()

func finish():
 if socket!=null:socket.disconnect_from_host()
 if pid>0:OS.kill(pid)
 server.stop()
 if failures==0:print("Pass: actual TCP native playability advisory/strict state, exact focus/refresh, stale report, severity, seat diagnostics, 12-seat layout and unchanged draft")
 quit(1 if failures else 0)
