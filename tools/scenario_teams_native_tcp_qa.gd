extends "res://tools/scenario_shell_native_tcp_qa.gd"
const TeamPanel=preload("res://scenario_teams.gd")

func choose_seat_team(e,i,team):
 var p=e.teams_panel
 var node=p.pickers[i]
 e.sidebar.ensure_control_visible(node);await process_frame;await process_frame
 check(e.sidebar.get_global_rect().encloses(node.get_global_rect()),"Team seat selector reachable: "+str(i))
 await choose(node,team)
func matrix_parity(e,init={}):
 var p=e.teams_panel
 var seats=e.model.config.seats
 var islands=e.model.config.template.map=="team-islands"
 check(p.pickers.size()==seats.size() and p.cells.size()==seats.size()*seats.size(),"All authored seats and relationship cells represented")
 var effective=[]
 for i in seats.size():
  effective.append(i%2+1 if islands else int(seats[i].team))
  check(p.pickers[i].selected==int(seats[i].team) and p.pickers[i].disabled==(islands or p.locked),"Stored team choice remains exact")
 for i in seats.size():
  for j in seats.size():
   var relation="Self" if i==j else "Teammate" if effective[i]>0 and effective[i]==effective[j] else "Separate"
   var cell=p.cells.get(Vector2i(i,j))
   check(is_instance_valid(cell) and cell.text==("S" if relation=="Self" else "T" if relation=="Teammate" else "–") and cell.tooltip_text.ends_with(relation),"Exact relationship matrix "+str([i,j,relation]))
   if not init.is_empty():
    var allies=init.get("allies",[])
    check(allies.size()==seats.size(),"Actual game init alliance vector size")
    if allies.size()==seats.size():check((allies[i]==allies[j])==(relation!="Separate"),"Matrix vs actual decoded World allies "+str([i,j]))
func choose_map(g,e,key):
 await button_click(e.map_button);await process_frame
 var picker=e.map_setup_panel.map_picker if e.model.v2() else option_tooltip(e.sidebar_items,"Map")
 await show_control(e,picker);await choose(picker,Draft.MAP_KEYS.find(key))
 return await validate(g,e)
func game_parity(g,e,hash):
 var before=g.received.size()
 var doc=e.model.serialized().duplicate(true);var history=e.model.past.duplicate(true);var future=e.model.future.duplicate(true)
 await button_click(e.play_button)
 if not await until(func():return g.page=="game" and g.can_return_to_scenario_editor(),"Actual teams scenario playtest"):return
 var init={}
 for i in range(before,g.received.size()):
  if g.received[i].has("init"):init=g.received[i];break
 check(init.get("scenarioHash","")==hash and init.get("players",[]).size()==doc.seats.size(),"Actual authored game init identity")
 matrix_parity(e,init)
 if not await until(func():return g.state.has("pause") and g.state.has("tick"),"Actual initialized team game state before Return"):return
 g.menu();await process_frame
 var return_button=named_button(g.ui,"Return to editor")
 check(is_instance_valid(return_button),"Return to editor from actual teams game")
 if is_instance_valid(return_button):await button_click(return_button)
 if not await until(func():return g.page=="scenario" and g.scenario_editor==e,"Actual Teams Return"):return
 check(e.current_workspace()=="teams" and e.model.serialized()==doc and e.model.past==history and e.model.future==future and e.validated.hash==hash,"Return preserves exact Teams workspace/draft/history")
func run():
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED;root.size=Vector2i(1920,1080)
 var g=ReturnGame.new();root.add_child(g);g.initialize();g.size=Vector2(root.size)
 if not await until(func():return g.ready_net and g.page=="home","Teams TCP handshake"):g.queue_free();quit(1);return
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.open_scenario_editor();await process_frame;await process_frame
 var e=g.scenario_editor;var canvas=e.map_canvas
 var reply=await validate(g,e)
 var versions=[1,3,5,7,10,12,14]
 for v in range(1,8):
  if v>1:reply=await change_version(g,e,versions[v-1])
  check(int(e.model.config.version)==v,"Actual authored format version")
  await button_click(e.tabs[1]);await process_frame
  var n=2 if v<=2 else 4 if v<=5 else 12
  if n!=2:await choose(e.player_panel.count_picker,n-2)
  await choose(e.player_panel.human_picker,1)
  reply=await validate(g,e)
  check(e.host_button.disabled==(v==7),"Teams version must preserve live V1–V6 and QA-only V7 Host eligibility")
  await button_click(e.teams_button);await process_frame
  check(e.current_workspace()=="teams" and e.map_canvas==canvas and not e.can_click_map() and e.teams_panel.matrix.is_visible_in_tree(),"Actual Teams opens without arming a map edit")
  matrix_parity(e) # all initial unassigned seats must be separate, not one shared zero team
  var baseline=reply.hash
  var old=e.model.serialized().duplicate(true);var rev=e.model.revision;var past=e.model.past.size()
  await choose_seat_team(e,0,1)
  var expected=old.duplicate(true);expected.seats[0].team=1
  check(e.model.serialized()==expected and e.model.revision==rev+1 and e.model.past.size()==past+1,"Exactly one team assignment transaction")
  var stale=e.model.serialized().duplicate(true)
  e.change_team_assignment(rev,0,int(old.seats[0].color),6,e.teams_panel)
  check(e.model.serialized()==stale,"Old team action revision cannot change accepted current draft")
  reply=await validate(g,e);var edited=reply.hash
  await button_click(e.undo_button);reply=await validate(g,e)
  check(reply.hash==baseline and e.model.serialized()==old,"Team Undo exact canonical")
  await button_click(e.redo_button);reply=await validate(g,e)
  check(reply.hash==edited and e.model.serialized()==expected,"Team Redo exact canonical")
  for i in range(1,n):
   if n>2:
    var value=i%7
    if i==1:value=1
    if value!=0:await choose_seat_team(e,i,value)
  reply=await validate(g,e)
  matrix_parity(e)
  var document=e.model.serialized().duplicate(true);var hash=reply.hash
  var parsed=Draft.new();parsed.load_canonical(JSON.parse_string(reply.canonical),reply.n)
  check(parsed.config.seats==document.seats,"Actual validated canonical seats identical to editor (normalized schema integers)")
  var path="user://teams-fixture-v%d.json"%v
  check(e.write_file(path) and FileAccess.get_sha256(path)==hash and FileAccess.get_file_as_string(path)==reply.canonical,"Exact portable native V%d save/export"%v)
  await game_parity(g,e,hash)
  DirAccess.remove_absolute(ProjectSettings.globalize_path(path))
  if v>=6:
   for display in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
    root.size=Vector2i(display);g.size=display;e.arrange();await process_frame;await process_frame
    safe_layout(e,display)
    check(e.inspector.get_global_rect().encloses(e.teams_panel.matrix.get_global_rect()) and not e.map_canvas.get_global_rect().intersects(e.teams_panel.matrix.get_global_rect()),"Actual lower relationship matrix bounds")
    for i in range(n):
     var picker=e.teams_panel.pickers[i]
     e.sidebar.ensure_control_visible(picker);await process_frame;await process_frame
     check(e.sidebar.get_global_rect().encloses(picker.get_global_rect()),"All team selectors reachable at "+str(display))
    var matrix=e.teams_panel.matrix
    var last=e.teams_panel.cells[Vector2i(n-1,n-1)]
    matrix.ensure_control_visible(last);await process_frame;await process_frame
    check(matrix.get_global_rect().encloses(last.get_global_rect()),"Relationship matrix final row reachable at "+str(display))
    if display.x>=1920:check(matrix.get_v_scroll_bar().max_value<=matrix.get_v_scroll_bar().page+.1,"Full relationship matrix visible at desktop size")
    e.sidebar.scroll_vertical=0;e.teams_panel.matrix.scroll_vertical=0;await process_frame
   var own=e.model.serialized().duplicate(true)
   var old_map=own.template.map
   reply=await choose_map(g,e,"team-islands")
   check(reply.get("ok",false) and e.model.config.seats==own.seats,"Map change retains authored stored team assignments")
   await button_click(e.tabs[1]);await process_frame
   check(e.player_panel.team_picker.disabled and e.player_panel.team_note.visible and "effective Team" in e.player_panel.team_note.text,"Players truthfully explains fixed map teams")
   var before_disabled=e.model.serialized().duplicate(true)
   e.player_panel.team_picker.item_selected.emit(6);await process_frame
   check(e.model.serialized()==before_disabled,"Disabled Players team action cannot edit Team Islands")
   await button_click(e.teams_button);await process_frame
   matrix_parity(e)
   e.teams_panel.pickers[0].item_selected.emit(5);await process_frame
   check(e.model.serialized()==before_disabled,"Disabled Teams action cannot edit Team Islands")
   await game_parity(g,e,reply.hash)
   var out=OS.get_environment("AON_TEAMS_CAPTURE")
   if out!="" and DisplayServer.get_name()!="headless":
    await process_frame;await RenderingServer.frame_post_draw
    var im=root.get_texture().get_image()
    check(im!=null and im.get_width()==1920 and im.save_png(out.path_join("Teams-Fixed-Islands-V%d.png"%v))==OK,"Actual Teams Islands screen")
   reply=await choose_map(g,e,old_map)
   check(reply.hash==hash and e.model.serialized()==own,"Other map restores exact stored team semantics")
   await button_click(e.teams_button);await process_frame;matrix_parity(e)
   if out!="" and DisplayServer.get_name()!="headless":
    await process_frame;await RenderingServer.frame_post_draw
    var im=root.get_texture().get_image()
    check(im!=null and im.get_width()==1920 and im.save_png(out.path_join("Teams-Editable-V%d.png"%v))==OK,"Actual editable Teams screen")
 if not failures:print("Pass: actual native Teams workspace V1–V7, 2/4/12 team roster, 3 sizes, authoritative World ally matrix, fixed Team Islands, exact single edit/UndoRedo/save/playtest/return")
 g.queue_free();await process_frame;quit(0 if failures==0 else 1)
