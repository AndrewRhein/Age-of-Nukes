extends SceneTree
const Main=preload("res://main.gd")
const Deck=preload("res://command.gd")
# Independent exact previous group-strip draw; unrelated native HUD methods
# inherit the current source, not a duplicated command implementation.
class ReferenceDeck extends Deck:
 func draw_group_strip():
  for item in g.group_strip_rects():
   var r=item[0]
   var key=item[1]
   if key==-1:
    var hint=["group_toggle","Show control groups" if not g.group_strip_open else "Collapse control groups"]
    var hot=pressable(r,["group_toggle"],hint)
    frame(r,hot)
    center("‹" if g.group_strip_open else "Groups ›",r.position.x,r.position.y+21,r.size.x,13,GOLD)
    continue
   var summary=group_summary(g.group_strip_members(key))
   var count=summary.count
   var saved=g.groups.has(key) or g.group_squads.has(key)
   var title="Group %d · %d deployed"%[key-KEY_0,count]
   var description=summary.composition if count>0 else "No deployed members. Group may contain boarded or lost units." if saved else "Empty. Ctrl-click to save your selection."
   var hot=pressable(r,["control_group",key],["group_slot",title,description])
   frame(r,hot,count>0)
   center(str(key-KEY_0),r.position.x,r.position.y+13,r.size.x,11,GOLD if saved else Color("b0b1aa"))
   center(str(count) if count>0 else "·" if saved else "–",r.position.x+1,r.position.y+25,r.size.x-2,9 if count>=1000 and r.size.x<26 else 10,IVORY if count>0 else Color("a7aaa3"))
const Memo=preload("res://group_memo_deck.gd")
const Intake=preload("res://intake.gd")
class Art:
 var textures={}
 var objs={}
 var mapn=448
 var palette=[]
 var roster=[]
 var db
 func _init(info,data):
  mapn=int(info.n);roster=info.players;db=data
  for c in data.colors:palette.append(Color(c))
  # Unrelated dynamic atlas textures are dimensioned stand-ins only;
  # actual group frames/fonts/text and native draw commands are unchanged.
  var img=Image.create_empty(480,480,false,Image.FORMAT_RGBA8);img.fill(Color.WHITE)
  var t=ImageTexture.create_from_image(img)
  for k in ["icons","people","town","flags","shared","armor","defense","planes","fighters","ships","fleet","warships","tanks","poses-layers","poses-aviation"]:textures[k]=t
 func model_for(k,_civ,_seat):return db.catalog.get(k,{})
 func seat_hero(seat):return {"heroModel":roster[seat].heroModel,"name":"Hero"}
 func remove(id):objs.erase(id)
class Game extends Main:
 var sent=[]
 func _ready():pass
 func _process(_dt):pass
 func send(p):sent.append(p.duplicate(true))
 func save_profile():pass
 func refresh():pass
var failures=0
var g
var decks=[]
var times=[]
var full_panel=false
var runs=0
var draws=0
var should_measure=false
func check(ok,label):
 if not ok:
  failures+=1
  if failures<10:printerr("group strip: "+label)
func setup(f):
 g=Game.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart]:g.add_child(child)
 if is_instance_valid(g.civ_files):g.add_child(g.civ_files)
 root.add_child(g.hud)
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.session=f.init;g.state=f.news;g.units=Intake.new_rows(f.news)
 g.vis=Art.new(f.init,g.db)
 g.page="game";g.size=Vector2(1600,900)
 g.group_strip_open=true
 g.city_views_open=false
 g.mouse=Vector2(-100,-100)
 decks=[ReferenceDeck.new(g),Deck.new(g)]
 for d in decks:
  g.deck=d;d.layout();d.update_data()
 g.hud.draw.connect(draw)
func dispose():
 g.hud.free();g.free();decks=[];g=null
func draw():
 for j in decks.size():
  var k=(j+runs)%decks.size()
  var d=decks[k];g.deck=d
  var start=Time.get_ticks_usec()
  if full_panel:d.draw_panel()
  else:
   d.buttons.clear();d.hover=[]
   d.draw_group_strip()
   if d.hover:d.tooltip(d.hover[2])
  var dt=Time.get_ticks_usec()-start
  if should_measure:times[k].append(dt)
 for d in decks:
  check(decks[0].buttons==d.buttons and decks[0].hover==d.hover,"same full button/tooltip output")
 runs+=1
 draws+=1
func stat(x:Array):
 x.sort();return "%.3f/%.3f/%.1f"%[x[x.size()/2]/1000.,x[ceili(x.size()*.95)-1]/1000.,x.reduce(func(a,b):return a+b,0)/1000.]
func configure(members:Array,mode:String):
 g.groups.clear();g.group_squads.clear();g.group_strip_open=mode!="collapsed";g.city_views_open=false
 for j in 10:
  var key=KEY_0+j
  match mode:
   "identical":g.groups[key]=members.duplicate()
   "overlap":
    if j==0:g.groups[key]=members.duplicate()
    else:g.groups[key]=members.slice(int(members.size()*j/20),mini(members.size(),int(members.size()*(j+10)/20)))
   "disjoint":g.groups[key]=members.slice(int(members.size()*j/10),int(members.size()*(j+1)/10))
   "collapsed":g.groups[key]=members.duplicate()
   "stale disjoint":
    var ids=members.slice(int(members.size()*j/10),int(members.size()*(j+1)/10))
    for i in members.size():ids.append(900000000+j*10000+i)
    g.groups[key]=ids
   "two-ID overlap","near-prefix":
    var ids=[]
    for i in maxi(64,members.size()):ids.append(800000000+j*10000+i)
    if members.size()>3:
     ids[0]=members[0];ids[ids.size()/2]=members[1]
     if mode=="near-prefix":ids[1]=members[2];ids[ids.size()-1]=members[3]
    g.groups[key]=ids
   "empty":pass
func frame():
 var before=draws
 g.hud.queue_redraw()
 for i in 8:
  await process_frame
  if draws>before:return
 check(false,"native UI no draw")
func run():
 var bench=OS.get_environment("AON_CONTROL_GROUP_BENCH")=="1"
 var folder=OS.get_environment("AON_CONTROL_GROUP_FIXTURE_DIR")
 if folder.is_empty():
  printerr("Generate local fixtures with node tools/control_group_strip_fixture.mjs");quit(1);return

 for name in ["small","medium","colossal"]:
  var f=JSON.parse_string(FileAccess.get_file_as_string(folder.path_join(name+".json")))
  if not f is Dictionary or not f.has("init") or not f.has("news"):
   printerr("Missing actual local fixture "+name);quit(1);return
  setup(f)
  var members=[]
  for id in g.units:
   var u=g.units[id]
   if g.own(u) and u[1]=="worker" and u[7]>0:members.append(id)
  for mode in ["identical","overlap","disjoint","stale disjoint","two-ID overlap","near-prefix","collapsed","empty"]:
   configure(members,mode)
   var groups_before=g.groups.duplicate(true);var anchors_before=g.group_squads.duplicate(true)
   var accepted_before=g.units.duplicate(true);var state_before=g.state.duplicate(true)
   g.deck=decks[1]
   var group_rows=g.group_strip_rects()
   var gated=decks[1].group_memo_allowed(group_rows)
   if bench:
    var gt=[]
    for i in 200:
     var t=Time.get_ticks_usec();decks[1].group_memo_allowed(group_rows);gt.append(Time.get_ticks_usec()-t)
    gt.sort();print(name," ",mode," gate p50/p95 us ",gt[gt.size()/2],"/",gt[ceili(gt.size()*.95)-1])
   if mode in ["disjoint","stale disjoint","two-ID overlap","near-prefix","collapsed","empty"]:check(not gated,"fallback "+mode)
   if mode in ["identical","overlap"] and name in ["medium","colossal"]:check(gated,"overlap gate "+name+" "+mode)
   for screen_ in [true]:
    full_panel=screen_
    should_measure=false
    await frame();await frame()
    times=[[],[]]
    should_measure=bench
    for i in (50 if bench else 1):
     if g.group_strip_open and i%2:
      var r=g.group_strip_rects()[i%10][0]
      g.mouse=r.get_center()
     else:g.mouse=Vector2(-100,-100)
     await frame()
    should_measure=false
    if bench:print(name," ",mode," ",("panel" if screen_ else "strip")," members=",members.size()," p50/p95/total old ",stat(times[0])," gated ",stat(times[1]),"ms")
   check(g.groups==groups_before and g.group_squads==anchors_before and g.units==accepted_before and g.state==state_before,"display input unchanged")
  # Direct live mutation controls: same dictionary, removed/dead/foreign,
  # changed seat, return/replacement, stale IDs, collapse and modal.
  configure(members,"identical");full_panel=false
  if members.size()>2:
   var a=members[0];var b=members[1];var c=members[2]
   var old_a=g.units[a];var old_b=g.units[b];var old_c=g.units[c]
   g.units.erase(a)
   var dead=old_b.duplicate();dead[7]=0;g.units[b]=dead
   var enemy=old_c.duplicate();enemy[2]=1;g.units[c]=enemy
   await frame()
   g.units[a]=old_a;g.units[b]=old_b;g.units[c]=old_c
   g.groups[KEY_1].append(987654321);await frame()
   g.groups[KEY_1].erase(987654321)
   g.session.seat=1;await frame();g.session.seat=0
   g.group_strip_open=false;await frame();g.group_strip_open=true
   g.desk.page="workers";await frame();g.desk.page=""
   g.session.watch=true;await frame();g.session.watch=false
   g.state.dead=true;await frame();g.state.dead=false
   # Existing anchored group is deliberately mixed with plain memo-
   # eligible groups; one replacement and one dead row retain old display.
   if name=="colossal":
    var anchored=old_a.duplicate(true);anchored.resize(maxi(37,anchored.size()));anchored[36]=987
    var replacement=old_b.duplicate(true);replacement.resize(maxi(37,replacement.size()));replacement[36]=987
    g.units[a]=anchored;g.units[b]=replacement
    g.groups[KEY_1]=[a];g.group_squads[KEY_1]={987:a}
    await frame()
    g.units.erase(a);await frame()
    g.units[a]=old_a;g.units[b]=old_b
    g.group_squads.erase(KEY_1);g.groups[KEY_1]=members.duplicate()
   await frame()
  check(g.sent.is_empty(),"no network commands")
  dispose()
 if not failures:print("Pass: actual native civilian control-group full panel exact legacy draw, master/subgroup gate and fallback, live mutations, anchored groups, local-only unchanged input")
 quit(int(failures>0))
func _initialize():call_deferred("run")
