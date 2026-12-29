extends SceneTree
const Presets=preload("res://match_presets.gd")
const Share=preload("res://setup_share.gd")
const Results=preload("res://results.gd")
class Field extends "res://main.gd":
 var messages=[]
 var stored=ConfigFile.new()
 func _ready():pass
 func _process(_dt):pass
 func send(data):messages.append(data.duplicate(true))
 func save_profile():pass
 func save_match_presets():Presets.write(stored,match_presets);return OK
 func move_camera():pass
class Art:
 var textures={}
 var base_palette=[]
 var palette=[]
 func _init():
  for i in 12:
   base_palette.append(Color.from_hsv(float(i)/12.,.8,.95))
   palette.append(base_palette.back())
var failures=0
func check(ok,why):
 if not ok:printerr(why);failures+=1
func option(g):
 for node in g.ui.get_children():
  if node is OptionButton and node.item_count==6 and node.get_item_text(0)=="Off" and node.get_item_text(1)=="15 min":return node
 return null
func select_deadline(g,i):
 var opt=option(g)
 check(opt!=null and not opt.disabled,"Missing enabled secondary deadline choice")
 if opt:opt.item_selected.emit(i)
func decode_code(g,packet):
 return Share.decode(JSON.stringify(packet),g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
func bounds(g):
 var area=g.side_panel()
 var controls=g.ui.get_children().filter(func(c):return c is OptionButton and area.has_point(c.position))
 for i in controls.size():
  var a=Rect2(controls[i].position,controls[i].size)
  check(area.encloses(a),"Compact setting outside side panel: "+str(a))
  for j in i:
   var b=Rect2(controls[j].position,controls[j].size)
   check(not a.intersects(b),"Compact setup choices overlap")
 var deadline=option(g)
 check(deadline!=null and area.encloses(Rect2(deadline.position,deadline.size)),"Deadline choice outside 1024×600 panel")
 if deadline:
  check(deadline.get_theme_font("font").get_string_size(deadline.text,HORIZONTAL_ALIGNMENT_LEFT,-1,deadline.get_theme_font_size("font_size")).x+24<=deadline.size.x,"Deadline choice label clipped")
func packet(g):
 g.start_setup()
 return g.messages.back()
func _init():run.call_deferred()
func run():
 root.size=Vector2i(1024,600)
 var g=Field.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.size=Vector2(1024,600)
 g.db={"maps":["Coast","Heartland","Team Islands"],"nations":[["A"],["B"],["C"]],"doctrines":[{"title":"A","text":[]},{"title":"B","text":[]},{"title":"C","text":[]}]}
 g.vis=Art.new()
 g.profile.count=12
 g.profile.map_seed="0"
 g.profile.mode=0
 g.profile.victory=0
 g.setup_ui()
 await process_frame
 bounds(g)
 check(option(g).selected==0,"Legacy default deadline is not Off")
 select_deadline(g,3)
 await process_frame
 bounds(g)
 check(g.profile.secondaryDeadline==45 and option(g).selected==3,"Deadline choice did not persist in local profile")
 var actual=packet(g)
 check(actual.op=="solo" and actual.secondaryDeadline==45 and actual.victory=="conquest" and actual.seed==0 and actual.count==12,"Local setup launch lost deadline/seed/seats")
 g.profile.victory=g.PROSPERITY;g.profile.minutes=4;g.profile.god=true
 g.setup_ui()
 await process_frame
 bounds(g)
 actual=packet(g)
 check(actual.victory=="prosperity" and actual.minutes==90 and actual.secondaryDeadline==45 and not actual.god,"Prosperity goal and deadline not independent")
 # The real preset controls store and load all local settings.
 g.setup_ui()
 g.open_presets()
 g.preset_save(0,"Timed race")
 check(g.match_presets[0].setup.secondaryDeadline==45,"Preset omitted deadline")
 check("45m deadline" in g.setup_rule_summary(g.match_presets[0].setup),"Preset effective summary omitted the deadline")
 g.profile.secondaryDeadline=0
 g.preset_load(0)
 check(g.profile.secondaryDeadline==45 and option(g).selected==3,"Preset load did not restore deadline")
 var code=Share.export_code(g.profile,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)
 var shared=JSON.parse_string(code)
 check(shared.version==1 and shared.setup.secondaryDeadline==45,"Portable code omitted explicit deadline")
 check(decode_code(g,shared).settings.secondaryDeadline==45,"Portable deadline did not roundtrip")
 var legacy=shared.duplicate(true);legacy.setup.erase("secondaryDeadline")
 check(decode_code(g,legacy).ok and decode_code(g,legacy).settings.secondaryDeadline==0,"Older v1 code did not default Off")
 var legacy_preset=g.match_presets[0].setup.duplicate(true);legacy_preset.erase("secondaryDeadline")
 check(Presets.restore(legacy_preset,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps).settings.secondaryDeadline==0,"Legacy preset did not default Off")
 for invalid in [-1,14,15.5,91,"15",true,null]:
  var bad=shared.duplicate(true);bad.setup.secondaryDeadline=invalid
  check(not decode_code(g,bad).ok,"Invalid deadline code accepted: "+str(invalid))
 var off=g.profile.duplicate(true);off.secondaryDeadline=0
 check(not JSON.parse_string(Share.export_code(off,g.DEFAULTS,g.preset_limits(),g.preset_nations(),g.db.maps)).setup.has("secondaryDeadline"),"Default Off altered the legacy share schema")
 # Normal settings in Watch use the same deadline, and no God mode.
 g.watching=true;g.profile.mode=1;g.profile.victory=1
 g.setup_ui()
 await process_frame
 bounds(g)
 actual=packet(g)
 check(actual.watch and actual.conquest and actual.victory=="hq" and actual.secondaryDeadline==45,"Watch setup dropped deadline")
 g.watching=false;g.profile.mode=0;g.profile.victory=2
 g.setup_ui()
 check(option(g).disabled and option(g).selected==0,"Primary time limit incorrectly enables a second clock")
 actual=packet(g)
 check(actual.victory=="time" and actual.minutes==90 and not actual.has("secondaryDeadline"),"Primary time packet altered")
 g.profile.victory=0
 for mode in [2,3,4,5,6,7,8,9]:
  g.profile.mode=mode;g.setup_ui()
  check(option(g).disabled and option(g).selected==0,"Scripted/special mode enabled a secondary deadline")
  check("ignored" in g.setup_rule_summary(g.profile),"Unsupported saved settings did not disclose ignored deadline")
  actual=packet(g)
  check(not actual.has("secondaryDeadline"),"Unsupported mode sent secondary deadline: "+str(mode))
 g.profile.mode=0;g.setup_ui()
 check(option(g).selected==3 and not option(g).disabled,"Switching back lost the normal-mode deadline preference")
 var room=g.profile.duplicate(true);room.cheats=false
 check(not g.room_options(room).has("secondaryDeadline"),"Online room encoding exposed local-only option")

 # HUD and results use the actual server's immutable session clock and
 # finalized timeValue rows. The result is not falsely presented as a
 # completed Prosperity goal or ordinary elimination.
 g.page="game";g.clear()
 g.session={"seat":0,"online":false,"watch":false,"victory":"prosperity","secondaryLimit":9000,"limit":0,"map":0,"allies":[],"players":[]}
 var report={"rows":[],"history":[[0],[9000]]}
 var sides=[]
 for i in 12:
  g.session.allies.append(i)
  g.session.players.append({"name":"Commander "+str(i+1),"team":0,"civ":i%3})
  report.rows.append({"end":9000,"reason":"was outscored at the time limit" if i else "",
   "economy":88,"army":61,"total":149,"pop":15,"workers":8,"peak":19,"buildings":4,
   "land":4,"air":0,"navy":1,"lost":2,"income":[35,10,0,60,123456],
   "industrial":0,"modern":-1,"era":1,"known":7,"possible":20,"researched":2,
   "timeValue":1200.5 if i==0 else 1000.25,"investment":1200.5 if i==0 else 1000.25,
   "prosperityPercent":70 if i==0 else 80,"prosperityEarned":7000 if i==0 else 8000,"prosperityGoal":10000,"prosperitySide":7000 if i==0 else 8000})
  sides.append({"key":i,"percent":70 if i==0 else 80,"earned":7000 if i==0 else 8000,"goal":10000,"seat":i})
  for sample in report.history:sample.append(15)
 report.history[0].append({"leader":1,"percent":0})
 report.history[1].append({"leader":0,"percent":70})
 g.state={"win":-1,"dead":false,"tick":100,"era":1,"pause":false,"speed":1,"producers":4,
  "prosperity":{"sides":sides,"leaderPercent":80,"decided":false,"winner":-1,"tied":false}}
 var hud_line=g.desk.objective()
 check("14:50" in hud_line and "Race" in hud_line,"HUD lost race or deadline clock")
 check(g.desk.FACE.get_string_size(hud_line,HORIZONTAL_ALIGNMENT_LEFT,-1,12).x<=198,"Secondary HUD text clipped")
 check(g.desk.FACE.get_string_size(g.desk.victory_help(),HORIZONTAL_ALIGNMENT_LEFT,-1,14).x<=752 and "standing assets" in g.desk.victory_help(),"F1 tiebreak help clipped or missing")
 for victory in ["conquest","hq"]:
  g.session.victory=victory
  check("14:50" in g.desk.objective() and g.desk.FACE.get_string_size(g.desk.objective(),HORIZONTAL_ALIGNMENT_LEFT,-1,12).x<=198,"Secondary clock missing or clipped for "+victory)
 g.session.victory="prosperity"
 # Draw the real 12-seat observer table, including its compact header.
 g.session.watch=true
 g.state.board=[]
 for i in 12:g.state.board.append([i,false,0,5,16,3,1,1,0,100,20])
 g.db.ages=["1970s","2000s","Modern Day"]
 g.deck=preload("res://command.gd").new(g)
 g.hud.draw.connect(func():
  if g.watch.on():
   g.deck.buttons.clear()
   g.watch.draw())
 g.hud.queue_redraw()
 await process_frame;await process_frame
 check(g.watch.area().end.y<=g.size.y-g.panel_y,"Observer countdown/table overlaps bottom HUD")
 check(g.deck.buttons.size()>12 and g.deck.buttons.all(func(b):return g.watch.area().encloses(b[0])),"Observer table controls escaped compact panel")
 g.session.watch=false
 g.state.tick=9000;g.state.win=0;g.state.results=report
 check(g.result_note()=="Secondary deadline reached. Margin: 200.25.","Secondary score mislabeled as primary race outcome")
 check(g.result_objective()=="Prosperity · 15m deadline","Result heading omitted configured deadline")
 g.show_results(0)
 await process_frame
 var panel=g.ui.get_child(0)
 check(panel.score_column=="Side value" and panel.values(0)[5]=="1200.50" and panel.values(1)[5]=="1000.25","Actual report did not display exact secondary score")
 check("Side value" in panel.sort_headers and "lowest active seat" in panel.score_note().to_lower(),"Deadline scoring column/help absent")
 for n in g.ui.get_children():
  if n!=panel:check(panel.frame.encloses(n.get_rect()),"Results control outside compact frame")
 check(panel.sample_objective(report.history[1])=="Secondary deadline · assets scored","Final timeline showed an incorrect race winner")
 check("15:00" in panel.sample_objective(report.history[0]),"Historical race/clock absent")
 # Primary race wins that happen before or at the configured clock keep
 # the original race column and never fabricate deadline scores.
 for r in report.rows:r.erase("timeValue");r.erase("investment")
 g.state.prosperity.decided=true;g.state.prosperity.winner=0;g.state.prosperity.sides[0].earned=10000
 g.show_results(0);await process_frame
 panel=g.ui.get_child(0)
 check(panel.score_column=="Race %" and "economic goal reached" in g.result_note(),"Primary victory was overridden in report")
 if not failures:print("Pass: compact secondary deadline setup, solo/watch/legacy/primary-time gating, presets/share/seed, HUD and exact deadline results")
 g.free()
 quit(1 if failures else 0)
