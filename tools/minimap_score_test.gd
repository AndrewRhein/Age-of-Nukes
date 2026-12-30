extends SceneTree
# Public score totals are read from real local-bridge snapshots, including a
# 12-seat, 2,000-worker match. The native input path and real profile file
# are exercised in a dedicated test data directory, never a user's profile.
const Game=preload("res://main.gd")
const Deck=preload("res://command.gd")
const Display=preload("res://score_display.gd")
class Art:
 var textures={}
 var palette=[]
 func save_models(_cfg):pass
 func load_models(_cfg):pass
class TestGame extends Game:
 var packets=[]
 var saves=0
 func _ready():pass
 func _process(_dt):pass
 func send(packet):packets.append(packet.duplicate(true))
 func save_profile():
  saves+=1
  super.save_profile()
class Ink:
 var labels=[]
 var geometry=[]
 var clipped=[]
 func draw_rect(r,c,filled=true,w=-1.):geometry.append(["rect",[r.position.x,r.position.y,r.size.x,r.size.y],c.to_html(),filled,w])
 func draw_string(font,pt,value,align,width,fs,c):
  var s=str(value)
  labels.append(s)
  if width>0 and font.get_string_size(s,align,-1,fs).x>width+.1:clipped.append([s,width])
  geometry.append(["text",[pt.x,pt.y],s,align,width,fs,c.to_html()])
func check(ok,why):
 if not ok:
  printerr("SCORES QA: "+why)
  quit(1)
  assert(ok,why)
func key_f6(g):
 var e=InputEventKey.new();e.keycode=KEY_F6;e.pressed=true
 return g.desk.key(e)
func click(g,p,button=MOUSE_BUTTON_LEFT):
 var e=InputEventMouseButton.new();e.position=p;e.button_index=button;e.pressed=true
 return g.desk.mouse(e)
func fixture(path):
 var value=JSON.parse_string(FileAccess.get_file_as_string(path))
 check(value is Dictionary and value.has("init") and value.has("news"),"missing real bridge fixture")
 return value
func game(value):
 var g=TestGame.new()
 g.page="game";g.sound=false
 g.vis=Art.new();g.db={"types":{}}
 g.session=value.init.duplicate(true)
 g.session.seat=0;g.session.watch=false
 g.state=value.news.duplicate(true)
 for i in g.session.players.size():g.vis.palette.append(Color.from_hsv(float(i)/g.session.players.size(),.8,.9))
 g.deck=Deck.new(g)
 return g
func cleanup(g):
 for node in [g.camera,g.world,g.hud,g.chart,g.dash,g.lens,g.ui]:node.free()
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.free()
func paint(g):
 var ink=Ink.new();g.deck.h=ink;g.deck.draw_scores()
 check(ink.clipped.is_empty(),"clipped score labels "+str(ink.clipped))
 return ink
func sample(value,worker_count):
 var g=game(value)
 var actual=g.state.playerScores.duplicate(true)
 var count=g.session.players.size()
 check(actual.size()==count and g.state.units.filter(func(u):return u[1]=="worker").size()==worker_count,"fixture counts")
 check(g.deck.score_rows().size()==count,"public rows were not received")
 for viewport in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  g.size=viewport
  for observer in [false,true]:
   g.session.watch=observer
   var area=g.deck.score_area()
   check(Rect2(Vector2(0,32),Vector2(g.size.x,g.size.y-g.panel_y-32)).encloses(area),"score strip escaped field at "+str(viewport))
   if observer:check(not area.intersects(g.watch.area()),"score/watch overlap")
   else:check(not area.intersects(g.desk.alert_area()),"score/alert overlap")
   var ink=paint(g)
   check(ink.labels.size()==3+3*count,"wrong visible row count")
   for i in count:
    check(ink.labels[4+3*i]==str(int(actual[i][0])) and ink.labels[5+3*i]==str(int(actual[i][1])),"score was not actual received total at seat "+str(i))
   # Draw records from the actual native panel, used for optional QA preview.
   if worker_count==2000 and viewport==Vector2(1024,600) and not observer:
    var path=OS.get_environment("AON_SCORE_CAPTURE")
    if path:FileAccess.open(path,FileAccess.WRITE).store_string(JSON.stringify({"source":"native score draw records","viewport":[1024,600],"area":[area.position.x,area.position.y,area.size.x,area.size.y],"rows":actual,"geometry":ink.geometry}))
 g.session.watch=false;g.size=Vector2(1024,600)
 var profile=g.profile.duplicate(true)
 var opened=g.deck.score_area()
 var saves=g.saves
 check(click(g,opened.get_center(),MOUSE_BUTTON_RIGHT),"visible score rows do not own right click")
 check(g.deck.scores_open and g.saves==saves,"row click changed preference")
 check(key_f6(g) and not g.deck.scores_open and not g.player_scores_visible,"actual F6 did not collapse/persist")
 check(g.saves==saves+1 and g.profile==profile and g.packets.is_empty(),"score toggle changed match defaults or emitted packets")
 var collapsed=g.deck.score_area();var collapsed_ink=paint(g)
 check(collapsed.size.y==g.deck.SCORE_HEADER and collapsed_ink.labels.size()==1,"collapsed score geometry")
 if worker_count==2000:
  var path=OS.get_environment("AON_SCORE_CAPTURE")
  if path:
   var capture=JSON.parse_string(FileAccess.get_file_as_string(path))
   capture.collapsed_area=[collapsed.position.x,collapsed.position.y,collapsed.size.x,collapsed.size.y]
   capture.collapsed_geometry=collapsed_ink.geometry
   FileAccess.open(path,FileAccess.WRITE).store_string(JSON.stringify(capture))
  var cfg=ConfigFile.new();check(cfg.load("user://setup.cfg")==OK and not Display.read(cfg),"real profile save did not record collapsed preference")
  var restarted=game(value);restarted.load_profile()
  check(not restarted.deck.scores_open and not restarted.player_scores_visible,"real profile restart did not restore collapsed preference")
  cleanup(restarted)
 check(click(g,collapsed.get_center()) and g.deck.scores_open and g.player_scores_visible,"actual header did not reopen")
 check(g.saves==saves+2 and g.profile==profile and g.packets.is_empty(),"header changed match or dispatched command")
 # Empty and malformed snapshots must reserve no invisible input or
 # layout area, even if stale detailed observer rows still exist.
 for raw in [[],null,{},[[],[1,2,3],["bad",2]]]:
  g.state.playerScores=raw
  var pre=g.saves
  check(not g.deck.score_area().has_area() and paint(g).labels.is_empty(),"phantom empty score rectangle")
  check(not click(g,opened.get_center()) and not click(g,opened.get_center(),MOUSE_BUTTON_RIGHT),"empty panel intercepted field input")
  key_f6(g)
  check(g.saves==pre and g.deck.scores_open,"F6 changed invisible panel preference")
 g.state.erase("playerScores")
 check(not g.deck.score_area().has_area() and paint(g).labels.is_empty(),"missing public scores invented from board")
 # A sparse row cannot shift another seat's name or color and a private
 # 3-column row cannot be mistaken for the public pair of totals.
 var partial=actual.duplicate(true);partial[0]=[]
 g.state.playerScores=partial
 var rows=g.deck.score_rows()
 check(rows.size()==count-1 and rows[0][0]==1 and rows[-1][0]==count-1,"partial rows lost seat identity")
 check(paint(g).labels[3]==g.session.players[1].name,"partial panel shifted seat label")
 g.vis.palette=[]
 check(not g.deck.score_area().has_area(),"unavailable palette reserved phantom panel")
 print("Score snapshot: map %d, %d seats, %d actual workers, 3 viewport sizes, normal and Watch"%[value.init.n,count,worker_count])
 cleanup(g)
func _initialize():call_deferred("run")
func run():
 var dir=OS.get_environment("AON_MINIMAP_FIXTURE_DIR")
 var profile_root=OS.get_environment("AON_SCORE_PROFILE_ROOT")
 check(not dir.is_empty() and not profile_root.is_empty() and ProjectSettings.globalize_path("user://").begins_with(profile_root+"/"),"isolated native profile directory required; will not write a real profile")
 var cfg=ConfigFile.new()
 check(Display.read(cfg),"old profile default must remain expanded")
 cfg.set_value("options","player_scores_visible","bad")
 check(Display.read(cfg),"malformed preference defaults expanded")
 cfg.erase_section_key("options","player_scores_visible")
 check(cfg.save("user://setup.cfg")==OK,"write isolated legacy fixture")
 var first=fixture(dir.path_join("small.json"))
 var old=game(first);old.deck.scores_open=false;old.player_scores_visible=false
 old.load_profile();check(old.deck.scores_open and old.player_scores_visible,"real legacy profile did not restore default expanded")
 cleanup(old)
 sample(first,30)
 sample(fixture(dir.path_join("colossal.json")),2000)
 var normal=fixture(dir.path_join("score-privacy.json"))
 check(not normal.init.watch and not normal.news.has("board"),"normal bridge snapshot contained private observer rows")
 var fog=Marshalls.base64_to_raw(normal.news.fog)
 var hidden=false
 for v in fog:
  if v!=255:hidden=true;break
 check(hidden,"normal fixture lacked fog")
 var normal_game=game(normal)
 normal_game.size=Vector2(1024,600)
 check(normal_game.deck.score_rows().size()==12 and paint(normal_game).labels.size()==39,"normal fogged match lost public scores")
 check(normal_game.packets.is_empty(),"normal score paint emitted a packet")
 cleanup(normal_game)
 print("Pass: native public score rows, persistent F6/header, old profiles, empty and partial snapshot isolation, normal fog/private board isolation, no gameplay packets")
 quit()
