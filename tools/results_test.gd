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
 game.state={"era":1,"tick":205,"dead":true,"win":-1,"pause":false,"speed":1}
 game.refresh()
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
 for resolution in [Vector2(1280,720),Vector2(1920,1080)]:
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
   if j==5:
    if panel.paths.size()!=12 or panel.paths[0].size()!=2 or panel.paths[1].size()!=3:return false
    if panel.paths[0][-1].x>=panel.graph.end.x:return false
    panel.legend[1].pressed.emit()
    if panel.highlight!=1:return false
    await process_frame
    panel.legend[1].pressed.emit()
    if panel.highlight!=-1:return false
   elif panel.stripes.size()!=12 or panel.values(0).size()!=(6 if j==0 else 5):return false
   elif j==0 and (panel.values(0)[0]!="Won" or panel.values(1)[0]!="Lost"):return false
   elif j==0:
    if panel.values(0)[5]!="—" or panel.values(1)[5]!="Build 0:13" or panel.values(2)[5]!="Held 0:12":return false
    if not panel.score_note().contains("last surviving side"):return false
   elif j==3:
    if panel.values(1)!=["2000s","0:00","—",2.0,"7 / 51"]:return false
    if panel.values(0)[4]!=7:return false
 press(KEY_RIGHT)
 if game.results_tab!=0:return false
 press(KEY_LEFT)
 if game.results_tab!=5:return false
 press(KEY_ESCAPE)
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
  game.size=resolution
  game.ui.size=resolution
  game.show_results(0)
  await process_frame
  score=game.ui.get_child(0)
  if score.values(0)[5]!="—" or score.values(1)[5]!="20150" or score.values(2)[5]!="20149":return false
  if not score.score_note().contains("margin of 1 ") or not game.result_note().contains("margin of 1 "):return false
  var found=false
  for n in game.ui.get_children():
   if not n is Label:continue
   if n.text=="20150" and n.tooltip_text.contains("10128 of 20150"):found=true
   if n.text==score.score_note() and n.get_line_count()*n.get_line_height()>n.size.y:return false
   if n.text=="Side value" and n.get_theme_font("font").get_string_size(n.text,HORIZONTAL_ALIGNMENT_LEFT,-1,14).x>n.size.x:return false
  if not found:return false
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
 print("Pass: six results tabs, 12 seats, early elimination, objective standings, time-limit margins and ties, shared victory, timeline and spectator draw")
 quit()

func _init():
 run.call_deferred()
