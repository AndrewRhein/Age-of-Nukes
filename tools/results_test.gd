extends SceneTree

# Mount the real controls without a baked battlefield.
const Results=preload("res://results.gd")
var game=preload("res://main.gd").new()

func press(key):
 var event=InputEventKey.new()
 event.keycode=key
 event.pressed=true
 game._unhandled_input(event)

func button(text):
 for n in game.ui.get_children():
  if n is Button and n.text==text:return n
 return null

func banner_has(text):
 for n in game.ui.get_children():
  if n is Label and n.text==text and fits(n):return true
 return false

func timeline_key(key,repeat=false):
 var event=InputEventKey.new()
 event.keycode=key
 event.pressed=true
 event.echo=repeat
 root.push_input(event,true)
 event.pressed=false
 root.push_input(event,true)

func point_at(panel,fraction,button_index=0):
 var event=InputEventMouseButton.new() if button_index else InputEventMouseMotion.new()
 event.position=panel.graph.position+panel.graph.size*Vector2(fraction,.5)
 if button_index:
  event.button_index=button_index
  event.pressed=true
 root.push_input(event,true)
 if button_index:
  event.pressed=false
  root.push_input(event,true)

func fits(n):
 return n.get_theme_font("font").get_string_size(n.text,HORIZONTAL_ALIGNMENT_LEFT,-1,n.get_theme_font_size("font_size")).x<=n.size.x

func check():
 game.page="game"
 game.db={"nations":[["United States"]],"maps":["Team Islands"]}
 game.vis={"palette":[]}
 game.session={"players":[],"allies":[],"seat":0,"online":true,"map":0}
 var report={"rows":[],"history":[[0],[100],[205]]}
 for i in 12:
  game.vis.palette.append(Color.from_hsv(i/12.,.8,.95))
  game.session.players.append({"name":"An exceptionally long commander name","team":i%2+1,"civ":0})
  game.session.allies.append(i%2+101)
  report.rows.append({"end":80 if i==0 else 205,"reason":"resigned" if i==0 else "",
   "economy":88,"army":61,"total":149,"pop":15,"workers":8,"peak":19,"buildings":4,
   "land":4,"air":0,"navy":1,"lost":2,"income":[35,10,0,60,123456],
   "industrial":0,"modern":-1,"era":1,"known":7,"researched":2})
  for sample in report.history:sample.append(15 if not sample[0] else 19)
 report.history[1][2]=22
 report.history[2][2]=0 # Final cleanup must not replace the exit population.
 game.state={"era":1,"tick":195,"dead":true,"win":-1,"pause":false,"speed":1}
 # A team match can outlast the local alliance. Refresh only as allies fall.
 game.session.teams=true
 game.state.statusRows=[]
 for i in 12:game.state.statusRows.append([i==0 or i>4])
 # Opposing players can be teamed while the local commander plays solo.
 game.session.allies[0]=0
 game.refresh()
 if not banner_has("You can keep watching."):return false
 game.session.allies[0]=101
 game.refresh()
 if not banner_has("Eliminated") or not banner_has("2 allies are still fighting."):return false
 var leave=button("Leave match")
 game.state.tick+=10
 game.refresh()
 if button("Leave match")!=leave:return false
 game.state.statusRows[2][0]=true
 game.refresh()
 if not banner_has("1 ally is still fighting."):return false
 game.state.statusRows[4][0]=true
 game.refresh()
 if not banner_has("You can keep watching."):return false
 press(KEY_TAB)
 if game.results_tab!=-1 or button("Results"):return false
 game.session.victory="defend"
 game.state.wonder={"duration":1800,"hold":3000,"decided":false}
 report.rows[1].possible=51
 report.rows[1].wonderTicks=135
 report.rows[2].wonderTicks=1920
 game.state.win=2
 game.state.results=JSON.parse_string(JSON.stringify(report))
 game.refresh()
 if not button("Results"):return false
 button("Results").pressed.emit()
 for resolution in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  root.size=Vector2i(resolution)
  root.content_scale_size=Vector2i(resolution)
  game.size=resolution
  game.ui.size=resolution
  for j in 6:
   game.show_results(j)
   await process_frame
   var panel=game.ui.get_child(0)
   if not panel is Results or panel.tab!=j or not button(Results.TABS[j]):return false
   var caption=false
   for n in game.ui.get_children():
    if n is Label and n.text=="Defend the Wonder    /    Team Islands    /    0:20":
     caption=n.get_theme_font("font").get_string_size(n.text,HORIZONTAL_ALIGNMENT_LEFT,-1,n.get_theme_font_size("font_size")).x<=n.size.x
    if n is Label and n.text in ["Best attempt","Build 0:13","Held 0:12","Known / total","7 / 51"]:
     var fs=n.get_theme_font_size("font_size")
     if n.get_theme_font("font").get_string_size(n.text,HORIZONTAL_ALIGNMENT_LEFT,-1,fs).x>n.size.x:return false
    if n!=panel and not panel.frame.encloses(n.get_rect()):
     printerr(n.text," outside the frame at ",resolution," ",n.get_rect())
     return false
   if not caption:return false
   if j<5:
    if panel.row_step<34 or not panel.frame.encloses(panel.row_scroll.get_rect()):return false
    for n in panel.row_body.get_children():
     if n is Label and n.text in ["Build 0:13","Held 0:12","7 / 51"] and not fits(n):return false
    for title in panel.sort_headers:
     var header=panel.sort_headers[title]
     if not fits(header) or not header.tooltip_text.begins_with(title):return false
   if j==5:
    if panel.paths.size()!=12 or panel.paths[0].size()!=2 or panel.paths[1].size()!=3:return false
    if panel.paths[0][-1].x>=panel.graph.end.x:return false
    if panel.counts[0].text!="Out" or panel.counts[1].text!="15" or panel.objective_label.text:return false
    point_at(panel,.01)
    if panel.sample_index!=0 or panel.counts[0].text!="15":return false
    point_at(panel,.49,MOUSE_BUTTON_LEFT)
    if not panel.pinned or panel.counts[1].text!="22" or panel.counts[0].text!="Out":return false
    if not panel.stamp.text.contains("0:10.0") or not fits(panel.stamp):return false
    point_at(panel,.98)
    if panel.sample_index!=1:return false
    panel.legend[1].pressed.emit()
    if panel.highlight!=1 or panel.sample_index!=1:return false
    press(KEY_RIGHT)
    if game.results_tab!=0:return false
    press(KEY_LEFT)
    await process_frame
    panel=game.ui.get_child(0)
    if not panel.pinned or panel.sample_index!=1 or panel.highlight!=1 or not panel.legend[1].button_pressed:
     printerr("Lost the pinned comparison when returning from Score")
     return false
    point_at(panel,.98,MOUSE_BUTTON_LEFT)
    if panel.pinned or panel.sample_index!=2 or not panel.stamp.text.contains("0:20.5"):return false
    point_at(panel,.98,MOUSE_BUTTON_WHEEL_UP)
    if not panel.pinned or panel.sample_index!=1:return false
    point_at(panel,.98,MOUSE_BUTTON_WHEEL_DOWN)
    point_at(panel,.98,MOUSE_BUTTON_WHEEL_DOWN)
    if panel.sample_index!=2:return false
    await process_frame
    panel.legend[1].pressed.emit()
    if panel.highlight!=-1:return false
    timeline_key(KEY_HOME)
    timeline_key(KEY_UP)
    if not panel.pinned or panel.sample_index!=0:return false
    timeline_key(KEY_DOWN)
    if panel.sample_index!=1:return false
    timeline_key(KEY_END)
    if panel.sample_index!=2:return false
    timeline_key(KEY_UP)
    timeline_key(KEY_SPACE)
    timeline_key(KEY_SPACE,true)
    if panel.pinned or panel.sample_index!=1:return false
    point_at(panel,.98)
    if panel.sample_index!=2:return false
   elif panel.stripes.size()!=12 or panel.values(0).size()!=(6 if j==0 else 5):return false
   elif j==0 and (panel.values(0)[0]!="Won" or panel.values(1)[0]!="Lost"):return false
   elif j==0:
    if panel.values(0)[5]!="—" or panel.values(1)[5]!="Build 0:13" or panel.values(2)[5]!="Held 0:12":return false
    if not panel.score_note().contains("last surviving side"):return false
   elif j==3:
    if panel.values(1)!=["2000s","0:00","—",2.0,"7 / 51"]:return false
    if panel.values(0)[4]!=7:return false
 # Sort the actual rendered table using raw numbers; colors and score
 # bars must keep seat identity, and the report stays in seat order.
 game.show_results(0)
 var report_rows=game.state.results.rows
 report_rows[8].total=1000
 report_rows[2].total=500
 report_rows[5].total=500
 report_rows[0].total=20
 var order=game.ui.get_child(0)
 order.sort_headers["Total"].pressed.emit()
 order=game.ui.get_child(0)
 if order.row_order.slice(0,3)!=[8,2,5] or order.row_order[-1]!=0:return false
 if not fits(order.sort_headers["Total"]) or not order.sort_headers["Total"].text.begins_with("▼"):return false
 if order.stripe_seats!=order.row_order or order.bar_seats!=order.row_order:return false
 if order.values(0)[3]!=20 or order.values(8)[3]!=1000:return false
 # Sorting remains a local, tab-specific preference across rebuilds.
 game.show_results(1)
 order=game.ui.get_child(0)
 if order.row_order!=range(12):return false
 game.show_results(0)
 order=game.ui.get_child(0)
 if order.row_order[0]!=8:return false
 order.sort_headers["Total"].pressed.emit()
 order=game.ui.get_child(0)
 if order.row_order[0]!=0 or order.row_order[-1]!=8:return false
 order.sort_headers["Total"].pressed.emit()
 order=game.ui.get_child(0)
 if order.row_order!=range(12):return false
 for i in [8,2,5,0]:report_rows[i].total=149
 # Durations sort chronologically, not by the formatted text. Missing
 # technologies stay last in both directions and equal values are stable.
 game.show_results(3)
 report_rows[0].industrial=-1
 report_rows[1].industrial=700
 report_rows[2].industrial=90
 order=game.ui.get_child(0)
 order.sort_headers["2000s"].pressed.emit()
 order=game.ui.get_child(0)
 if order.row_order.slice(0,2)!=[1,2] or order.row_order[-1]!=0:return false
 order.sort_headers["2000s"].pressed.emit()
 order=game.ui.get_child(0)
 if order.row_order.slice(0,2)!=[3,4] or order.row_order.slice(-3)!=[2,1,0]:return false
 order.sort_headers["2000s"].pressed.emit()
 if game.ui.get_child(0).row_order!=range(12):return false
 for i in [0,1,2]:report_rows[i].industrial=0
 game.show_results(5)
 press(KEY_RIGHT)
 if game.results_tab!=0:return false
 press(KEY_LEFT)
 if game.results_tab!=5:return false
 timeline_key(KEY_HOME)
 game.ui.get_child(0).legend[0].pressed.emit()
 game.size=Vector2(1280,720)
 game.ui.size=game.size
 game.ui_tag=""
 game.refresh()
 await process_frame
 var resized=game.ui.get_child(0)
 if not resized.pinned or resized.sample_index!=0 or resized.highlight!=0:return false
 press(KEY_ESCAPE)
 if game.timeline_pin!=-1 or game.timeline_highlight!=-1:return false
 if game.results_tab!=-1 or not button("Results") or game.showing_menu:return false
 game.session.watch=true
 game.state.win=-2
 press(KEY_TAB)
 var score=game.ui.get_child(0)
 if score.values(0)[0]!="Draw" or game.result_title()!="Draw":return false
 if not score.score_note().contains("No side survived"):return false
 game.state.wonder.decided=true
 game.state.results.rows[1].wonderTicks=4800
 if score.values(1)[5]!="Defended" or not score.score_note().contains("together"):return false
 game.state.win=1
 game.state.wonder.hold=0
 game.session.victory="wonder"
 game.state.results.rows[1].wonderTicks=1800
 game.show_results(0)
 score=game.ui.get_child(0)
 if score.values(1)[5]!="Built" or not score.score_note().contains("completed"):return false
 game.state.erase("wonder")
 game.session.victory="hill"
 game.state.hill={"goal":1800,"held":1800}
 game.state.results.rows[1].hillBest=1800
 game.show_results(0)
 score=game.ui.get_child(0)
 if score.values(1)[5]!="3:00" or not score.score_note().contains("three minutes"):return false
 game.state.erase("hill")
 game.session.victory="regicide"
 game.state.results.rows[3].reason="lost the command tank"
 game.show_results(0)
 score=game.ui.get_child(0)
 if score.values(3)[0]!="Won" or score.values(3)[5]!="Tank lost" or score.values(1)[5]!="Standing":return false
 # The Death Match preset must not replace the actual win condition.
 game.session.deathMatch=true
 game.session.conquest=true
 game.db.maps.append("Sapphire Coast")
 game.session.map=1
 for key in ["conquest","hq","time"]:
  game.session.victory=key
  game.show_results(0)
  if not banner_has("Death Match · "+game.victory_name(key)+"    /    Sapphire Coast    /    0:20"):return false
 game.session.map=0
 game.session.deathMatch=false
 game.session.conquest=false
 game.session.victory="time"
 game.show_results(0)
 score=game.ui.get_child(0)
 if score.values(0).size()!=5 or score.score_note()!=Results.NOTES[0]:return false
 # The two highest rows belong to one side. Compare distinct sides.
 game.state.results.rows[1].timeValue=20150
 game.state.results.rows[1].investment=10128
 game.state.results.rows[3].timeValue=20150
 game.state.results.rows[3].investment=10022
 game.state.results.rows[2].timeValue=20149
 game.state.results.rows[2].investment=20149
 for resolution in [Vector2(1280,720),Vector2(1920,1080)]:
  root.size=Vector2i(resolution)
  root.content_scale_size=Vector2i(resolution)
  game.size=resolution
  game.ui.size=resolution
  game.show_results(0)
  await process_frame
  score=game.ui.get_child(0)
  if score.values(0)[5]!="—" or score.values(1)[5]!="20150" or score.values(2)[5]!="20149":return false
  if not score.score_note().contains("margin of 1 ") or not game.result_note().contains("margin of 1 "):return false
  var found=false
  for n in game.ui.get_children()+score.row_body.get_children():
   if not n is Label:continue
   if n.text=="20150" and n.tooltip_text.contains("10128 of 20150"):found=true
   if n.text==score.score_note() and n.get_line_count()*n.get_line_height()>n.size.y:return false
   if n.text=="Side value" and n.get_theme_font("font").get_string_size(n.text,HORIZONTAL_ALIGNMENT_LEFT,-1,14).x>n.size.x:return false
  if not found:return false
 # Two sides with the same integer part can have different squad shares.
 game.state.results.rows[2].timeValue=20150.0+1.0/3
 game.state.results.rows[2].investment=game.state.results.rows[2].timeValue
 game.show_results(0)
 score=game.ui.get_child(0)
 if score.values(2)[5]!="20150.33" or not score.score_note().contains("margin of 0.33 "):return false
 score.sort_headers["Side value"].pressed.emit()
 score=game.ui.get_child(0)
 if score.row_order.slice(0,3)!=[2,1,3] or score.row_order[-1]!=11:return false
 score.sort_headers["Side value"].pressed.emit()
 score=game.ui.get_child(0)
 if score.row_order.slice(0,3)!=[1,3,2] or score.row_order[-1]!=11:return false
 score.sort_headers["Side value"].pressed.emit()
 score=game.ui.get_child(0)
 if score.row_order!=range(12):return false
 var fractional=false
 for n in game.ui.get_children()+score.row_body.get_children():
  if n is Label and n.text=="20150.33" and n.tooltip_text.contains("20150.33 of 20150.33"):fractional=true
 if not fractional:return false
 game.state.results.rows[2].timeValue=20150
 game.show_results(0)
 score=game.ui.get_child(0)
 if not score.score_note().contains("Tied at 20150") or not score.score_note().contains("lowest active seat"):return false
 if not game.result_note().contains("Seat 2 won"):return false
 game.state.win=-2
 if not score.score_note().contains("No side survived"):return false
 game.state.results.rows[2].timeValue=0
 game.show_results(0)
 if game.ui.get_child(0).values(2)[5]!="0":return false
 game.session.limit=3000
 game.show_results(5)
 if game.ui.get_child(0).objective_label.text!="Time limit   ·   4:40 left":return false
 # Short last interval, compressed samples and an exit exactly on a sample.
 game.size=Vector2(1024,600)
 game.ui.size=game.size
 game.session.victory="hill"
 var history=game.state.results.history
 history[1][0]=200
 history[1].append({"side":102,"held":120,"contested":true})
 history[2].append({"side":-1,"held":0,"contested":false})
 game.state.results.rows[0].end=200
 game.state.results.rows[0].pop=37
 game.show_results(5)
 await process_frame
 var panel=game.ui.get_child(0)
 if not panel.objective_label.text.contains("Neutral"):return false
 point_at(panel,.96)
 if panel.sample_index!=1 or panel.counts[0].text!="37":return false
 if panel.objective_label.text!="Hill   ·   Team 2   ·   0:12 held   ·   Contested" or not fits(panel.objective_label):return false
 await process_frame
 game.session.victory="defend"
 history[1][-1]={"leader":1,"ready":211,"end":3211,"tied":true}
 history[2][-1]={"leader":11,"ready":200,"end":3200,"tied":false}
 game.show_results(5)
 await process_frame
 panel=game.ui.get_child(0)
 if panel.objective_label.text!="Wonder   ·   Seat 12   ·   Defending   5:00":return false
 point_at(panel,.96)
 if panel.objective_label.text!="Wonder   ·   Joint lead   ·   Building   0:02" or not fits(panel.objective_label):return false
 game.session.victory="regicide"
 game.show_results(5)
 await process_frame
 panel=game.ui.get_child(0)
 if panel.objective_label.text!="Command tanks lost   1":return false
 point_at(panel,.96)
 if panel.objective_label.text!="Command tanks lost   0":return false
 button("Battlefield").pressed.emit()
 return game.results_tab==-1 and button("Leave match")!=null

func run():
 root.add_child(game.ui)
 var passed=await check()
 game.ui.free()
 for node in [game.camera,game.world,game.hud,game.chart,game.dash,game.lens]:node.free()
 game.free()
 if not passed:
  printerr("Unexpected results layout, navigation or standings")
  quit(1)
  return
 print("Pass: six results tabs, 12 seats, early elimination, objective standings, stable sortable columns, time-limit margins and ties, shared victory, timeline inspection and spectator draw")
 quit()

func _init():
 run.call_deferred()
