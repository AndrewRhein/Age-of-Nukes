extends SceneTree
const Results=preload("res://results.gd")
class Field extends "res://main.gd":
 func _ready():pass
 func _process(_dt):pass
 func save_profile():pass
 func changed():clear();settings_panel()
class Art:
 var palette=[]
class Ink:
 var strings=[]
 func draw_rect(_r,_c,_fill=true,_width=-1.):pass
 func draw_string(_font,_p,value,_align,_width,_size,_color):strings.append(str(value))
class WatchDeck:
 const TITLE=null
 var seen=[]
 func box(_r,_color):pass
 func border(_r,_color):pass
 func pressable(_r,_a,_t):return false
 func txt(text,_x,_y,_fs,_c,_w,_font=null):seen.append(str(text))
 func right(text,_x,_y,_w,_fs,_c):seen.append(str(text))
 func center(text,_x,_y,_w,_fs,_c):seen.append(str(text))
var fails=0
func check(ok,why):
 if not ok:
  fails+=1
  printerr(why)
func option(g,first):
 for n in g.ui.get_children():
  if n is OptionButton and not n.is_queued_for_deletion() and n.item_count and n.get_item_text(0)==first:return n
 return null
func run():
 var g=Field.new()
 g.size=Vector2(1024,600)
 g.page="setup"
 g.profile=g.DEFAULTS.duplicate(true);g.profile.god=true;g.profile.count=12
 g.db={"maps":["Sapphire Coast"],"nations":[["Nation"]],"res":["Food","Timber","Steel","Oil","Money"]}
 for i in 12:g.profile.seats.append({"civ":0,"color":i,"team":i%2+1,"bot":i>0})
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.settings_panel()
 var victory=option(g,"Conquest")
 check(victory and victory.item_count==4 and victory.get_item_text(3)=="Prosperity","Victory selector missing race")
 if not victory:quit(1);return
 victory.item_selected.emit(3)
 var goal=option(g,"5,000 points")
 check(goal and goal.item_count==5 and not goal.disabled,"Race goal selector missing")
 if not goal:quit(1);return
 check(goal.get_item_text(4)=="80,000 points" and "per original team seat" in goal.tooltip_text,"Goals/tooltip incorrect")
 var god=option(g,"Off")
 check(god and god.disabled and god.selected==0,"God mode available in race")
 goal.item_selected.emit(4)
 check(g.profile.minutes==4 and g.profile.victory==3,"Goal choice did not persist")
 var setup=g.profile.duplicate(true);setup.cheats=true
 var options=g.room_options(setup)
 check(options.victory=="prosperity" and options.minutes==90 and not options.cheats and options.seats.size()==12,"Room setup lost race options")
 victory=option(g,"Conquest")
 victory.item_selected.emit(2)
 var time=option(g,"15 minutes")
 check(time and time.selected==4 and not time.disabled,"Switching to time retained incorrect goal row")
 god=option(g,"Off")
 check(god and god.selected==1 and not god.disabled,"Ordinary God option not restored after race")
 g.profile.mode=g.REGICIDE;g.profile.victory=3;g.changed()
 var special=option(g,"Regicide")
 check(special and special.disabled and special.item_count==1,"Special objectives no longer override victory")
 check(option(g,"15 minutes").disabled,"Special mode exposed race/time goals")
 # Real public-progress methods, including ally and rival rows without private data.
 g.clear()
 g.page="game";g.session={"seat":0,"victory":"prosperity","players":[],"allies":[]}
 g.vis=Art.new()
 for i in 12:
  g.session.players.append({"name":"Commander %d"%i,"team":i%2+1,"civ":0})
  g.session.allies.append(i%2+101)
  g.vis.palette.append(Color.WHITE)
 g.state={"win":-1,"dead":false,"tick":300,"statusRows":[],"prosperity":{"goal":5000,"decided":false,"leaderPercent":80,"sides":[{"key":101,"seat":0,"earned":9000,"goal":30000,"percent":30},{"key":102,"seat":1,"earned":24000,"goal":30000,"percent":80}]}}
 for i in 12:g.state.statusRows.append([false,8,20,3] if i%2==0 else [false])
 check(g.desk.race_percent(0)==30 and g.desk.race_percent(11)==80,"Public team progress wrong")
 check(g.desk.objective()=="Race 30%  ·  lead 80%","HUD progress missing")
 var old_hud=g.hud
 g.hud=Ink.new()
 g.desk.page="teams";g.desk.panel()
 check("Race progress" in g.hud.strings and g.hud.strings.count("30%")==6 and g.hud.strings.count("80%")==6,"F3 progress missing for twelve seats")
 check(g.hud.strings.any(func(s):return "9000 / 30000 points" in s),"Exact earned and goal amounts missing")
 g.hud=old_hud
 g.session.watch=true;g.session.teams=true;g.db.ages=["1970s","2000s","Modern Day"]
 g.state.board=[]
 for i in 12:g.state.board.append([i,false,0,18,40,6,2,1,0,100,20])
 g.deck=WatchDeck.new()
 g.watch.draw()
 check("Race lead 80%" in g.deck.seen and "Race" in g.deck.seen and g.deck.seen.count("30%")==6 and g.deck.seen.count("80%")==6,"Spectator progress missing")
 g.session.watch=false
 g.state.win=1;g.state.prosperity.decided=true;g.state.prosperity.winner=1;g.state.prosperity.tied=false
 g.state.prosperity.sides[1].earned=30000;g.state.prosperity.sides[1].percent=100
 check("economic goal reached" in g.result_note(),"Race result reason missing")
 var result=Results.new()
 result.victory="prosperity";result.g=g;result.rows=[{"prosperityPercent":30},{"prosperityPercent":100}];result.tab=0
 check(result.objective_value(result.rows[1])=="100%" and result.sort_value(0,"Race %")==30,"Results value/order wrong")
 var sample=[0];sample.resize(4);sample[3]={"leader":1,"percent":80}
 check(result.sample_objective(sample)=="Race lead   ·   Seat 2   ·   80%","Replay timeline progress missing")
 result.free()
 g.state.prosperity.decided=false
 check("last surviving" in g.result_note(),"Elimination fallback not explained")
 g.queue_free()
 await process_frame
 if not fails:print("Pass: Prosperity setup goals, ordinary and special rule switching, cheats, 12-seat room, public progress and result timeline")
 quit(int(fails>0))
func _init():run.call_deferred()
