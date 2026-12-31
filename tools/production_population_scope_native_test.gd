extends SceneTree
const Deck=preload("res://command.gd")
const Card=preload("res://command_card.gd")
const Civic=preload("res://tools/initiatives_panel_test.gd")
const Keys=preload("res://hotkeys.gd")
class Game extends "res://main.gd":
 var sent=[]
 func _ready():pass
 func _process(_dt):pass
 func send(packet):sent.append(packet.duplicate(true))
 func refresh():pass
 func move_camera():pass
class MeasureDeck extends "res://command.gd":
 var lines=[]
 var panels=[]
 var icons=[]
 func _init(game):super(game)
 func icon(k,r,civ=-1,dim=false):
  icons.append([k,r,dim])
  super(k,r,civ,dim)
 func txt(s,x,y,fs=14,c=INK,w=-1,font=BOLD,align=HORIZONTAL_ALIGNMENT_LEFT):
  lines.append({"text":str(s),"x":x,"y":y,"width":w,"font":font,"size":fs})
  super(s,x,y,fs,c,w,font,align)
 func box(r,c):
  if c==Color("101c1df9"):panels.append(r)
  super(r,c)
var failures=0
func check(ok,why):
 if not ok:failures+=1;printerr(why)
func row(k,id=1,seat=0):
 var u=[];u.resize(38)
 u[0]=id;u[1]=k;u[2]=seat;u[3]=94.;u[4]=100.;u[7]=100;u[8]=100;u[9]=0;u[14]=0;u[15]="idle";u[17]=[];u[18]=[];u[19]=[];u[21]=0;u[23]=0;u[24]=[];u[27]=13;u[28]="defensive";u[29]=0;u[30]=[];u[31]="";u[32]=-1;u[33]=0;u[36]=0;u[37]=false
 return u
func make_game():
 var g=Game.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.page="game";g.size=Vector2(1024,600);g.sound=false;g.vis=Civic.Art.new();g.panel_y=174
 for name in ["town","people","armor","planes","tanks","defense","warships","fighters","ships","fleet","poses-layers","poses-aviation"]:g.vis.textures[name]=g.vis.textures.shared
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 var players=[]
 for i in 12:players.append({"name":"Nation %d"%i,"civ":i%4})
 g.session={"seat":0,"online":false,"watch":false,"civicReview":true,"players":players,"stress":false,"popLimit":500}
 g.state={"win":-1,"dead":false,"tick":20,"stock":[1000,1000,1000,1000,1000],"era":1,"tech":{},"locks":{},"pending":0,"used":8,"cap":30,"gathering":{"load":17.5,"ticks":[480,480,480]},"finances":{"gain":{}}}
 g.key_bindings=Keys.defaults()
 g.deck=MeasureDeck.new(g)
 return g
func select_(g,u):
 g.units={int(u[0]):u}
 g.selected=[int(u[0])]
 g.deck.unit=u;g.deck.group=[u]
 g.deck.producers=[u] if u[17] and g.own(u) and not u[9] else []
func action(g,k):
 for b in g.deck.buttons:
  if b[1]==["do",k]:return b
 return []
func text_(g):
 return " ".join(g.deck.lines.map(func(r):return r.text))
func draw_(g):
 g.deck.lines.clear();g.deck.panels.clear();g.deck.icons.clear()
 g.hud.queue_redraw()
 await process_frame;await process_frame
func click(g,b,shift=false):
 var e=InputEventMouseButton.new()
 e.pressed=true;e.button_index=MOUSE_BUTTON_LEFT;e.position=b[0].get_center();e.shift_pressed=shift
 g.deck.press(e)
func tooltip_check(g,k):
 var b=action(g,k)
 check(not b.is_empty(),"Missing action "+k)
 if b.is_empty():return
 g.mouse=b[0].get_center()
 await draw_(g)
 check(not g.deck.panels.is_empty(),"No hover panel drawn "+k)
 if g.deck.panels.is_empty():return
 var panel=g.deck.panels.back()
 check(Rect2(Vector2.ZERO,g.size).encloses(panel),"Tooltip outside viewport for "+k)
 for l in g.deck.lines:
  if l.x<panel.position.x+15. or l.y<panel.position.y or l.y>panel.end.y:continue
  if l.x>panel.end.x:continue
  check(l.width<=0 or l.font.get_string_size(l.text,HORIZONTAL_ALIGNMENT_LEFT,-1,l.size).x<=l.width+.1,"Clipped tooltip text: "+l.text)
func _init():run.call_deferred()
var fixture={}
var cases=[]
func setup_(g,names):
 g.state=fixture.state.duplicate(true);g.session.popLimit=fixture.popLimit;g.session.players=[{"name":"Own","civ":3},{"name":"Other","civ":3}]
 g.units={}
 for n in ["hq","town","market","port"]:g.units[int(fixture[n][0])]=fixture[n].duplicate(true)
 g.selected=names.map(func(n):return int(fixture[n][0]))
 g.deck.selection_rows();g.deck.production=g.units.values().filter(func(u):return not u[18].is_empty())
 g.deck.own=g.units.values();g.mouse=Vector2(-1,-1);g.sent.clear();g.deck.local_notice=""
func click_mode(g,b,mode):
 if b.is_empty():check(false,"Missing native button "+mode);return
 var e=InputEventMouseButton.new()
 e.pressed=true;e.button_index=MOUSE_BUTTON_LEFT;e.position=b[0].get_center();e.shift_pressed=mode in ["shift","bulk"];e.ctrl_pressed=mode=="bulk"
 g.deck.press(e)
func run():
 var folder=OS.get_environment("AON_POP_SCOPE_FIXTURE")
 fixture=JSON.parse_string(FileAccess.get_file_as_string(folder+"/partial.json"))
 if not fixture is Dictionary:
  printerr("Actual paid civilian World fixture missing");quit(1);return
 var g=make_game()
 root.content_scale_mode=Window.CONTENT_SCALE_MODE_DISABLED
 var draw=func():
  g.deck.buttons.clear();g.deck.shortcuts.clear();g.deck.hover=[];g.deck.layout();g.deck.actions()
  # Use the same single-inspector queue geometry and actual native draw
  # helper as single(), without depending on unrelated unit portrait art.
  if g.deck.group.size()==1:
   var x=g.deck.x0+19
   var room=minf(g.deck.x1-g.deck.x0-18,680.)
   var detail=x+minf(246.,room*.385)
   var width=x+room-detail-9
   if g.deck.unit[1]=="market":g.deck.queue_panel(g.deck.unit,x,g.deck.top,room,true)
   else:g.deck.queue_panel(g.deck.unit,detail+9,g.deck.top,width)
  if g.deck.hover:g.deck.tooltip(g.deck.hover[2])
 g.hud.draw.connect(draw)
 for size_ in [Vector2(1024,600),Vector2(1600,900),Vector2(1920,1080)]:
  root.size=Vector2i(size_);g.size=size_;g.mouse=Vector2(-1,-1)
  # Actual distinct paid queues and empty unrelated Port show the
  # same authoritative nationwide total, explicitly labeled as such.
  for name in ["hq","town","port","market"]:
   setup_(g,[name]);await draw_(g)
   var count=fixture[name][18].size()
   var shown=text_(g)
   check(("%d / %d slots"%[count,int(g.db.queueLimit)]) in shown,"Facility queue count incorrect: "+name)
   check("No rally · 3 pop reserved nationwide" in shown or "No rally · 3 reserved nationwide" in shown,"Actual nationwide scope or rally status absent: "+name)
   if name=="market":check("Market prices" in shown and g.deck.buttons.any(func(b):return b[1]==["marketQueue",int(fixture.market[0])]),"Existing Market prices return control lost")
   print("Actual native ",size_," ",name," queue ",count," with nationwide ",fixture.state.pending,": ",shown)
   # Presentation boundaries only: mutate the authoritative display count
   # and rally field in a copied actual row, not the paid World fixture.
   for n in [0,3,2000]:
    for has_rally in [false,true]:
     g.state.pending=n;g.deck.unit[19]=[100.0,110.0] if has_rally else []
     await draw_(g)
     var found=false
     for line_ in g.deck.lines:
      if "reserved nationwide" not in line_.text:continue
      found=true
      var rally="Rally set" if has_rally else "No rally"
      var full="%s · %d pop reserved nationwide"%[rally,n]
      var compact="%s · %d reserved nationwide"%[rally,n]
      var full_width=line_.font.get_string_size(full,HORIZONTAL_ALIGNMENT_LEFT,-1,line_.size).x
      var expected=full if full_width<=line_.width else compact
      var measured=line_.font.get_string_size(line_.text,HORIZONTAL_ALIGNMENT_LEFT,-1,line_.size).x
      check(line_.text==expected,"Wrong adaptive nationwide footer: "+line_.text+" expected "+expected)
      check(measured<=line_.width+.1,"Nationwide footer clipped: "+name)
      print("Actual native queue footer ",size_," ",name,": ",line_.text," / ",measured," of ",line_.width," px")
     check(found,"Missing nationwide footer at boundary")
     check(g.sent.is_empty(),"Population footer/rally render emitted command")
  # Existing exit blockage and stress modes retain their specialized text.
  setup_(g,["hq"]);g.deck.unit[18][0][1]=0;await draw_(g)
  check("Clear a connected exit. Deployment resumes automatically." in text_(g) and "reserved nationwide" not in text_(g),"Blocked exit footer overridden")
  setup_(g,["hq"]);g.session.stress=true;await draw_(g)
  check("No rally point" in text_(g) and "reserved nationwide" not in text_(g),"Existing stress mode footer altered")
  g.session.stress=false
  for mode in ["plain","shift","bulk"]:
   setup_(g,["hq","town","market"]);await draw_(g)
   await tooltip_check(g,"worker")
   var shown=text_(g)
   check("Selected eligible queues: 3 / 50 slots used (2 facilities)" in shown,"Actual multi-building eligible queue count includes unrelated market")
   check("Click: train one" in shown and "Shift-click: queue up to five." in shown and "Ctrl+Shift-click: up to 25 orders total across selected producers." in shown,"Actual batch gesture missing")
   click_mode(g,action(g,"worker"),mode)
   var count=1 if mode=="plain" else 3
   check(g.sent.size()==count,"Multi-building partial affordability packet count "+mode)
   if mode!="plain":check(("%d of %d queued"%[count,5 if mode=="shift" else 25]) in g.deck.local_notice,"Partial affordability message missing: "+g.deck.local_notice)
   var expected=[int(fixture.hq[0])] if mode=="plain" else [int(fixture.hq[0]),int(fixture.hq[0]),int(fixture.town[0])]
   check(g.sent.map(func(packet):return int(packet.data.ids[0]))==expected,"Actual native least-loaded partial distribution wrong")
   cases.append({"mode":mode,"packets":g.sent.duplicate(true)})
   print("Actual native ",size_," ",mode," requests ",g.sent.size()," exact producers ",expected," / ",g.deck.local_notice)
  setup_(g,["town"]);await draw_(g)
  var cancel=[]
  for b in g.deck.buttons:
   if b[1]==["cancel",int(fixture.town[0]),int(fixture.town[18][0][2])]:cancel=b
  check(not cancel.is_empty(),"Exact actual Town queue cancellation missing")
  if not cancel.is_empty():
   g.mouse=cancel[0].get_center();await draw_(g)
   check("refund its paid cost" in text_(g),"Exact paid cancellation gesture missing")
   click_mode(g,cancel,"plain")
   check(g.sent.size()==1 and g.sent[0].data.kind=="cancel","Native cancellation packet wrong")
   cases.append({"mode":"cancel","packets":g.sent.duplicate(true)})
 var out=FileAccess.open(folder+"/partial_packets.json",FileAccess.WRITE);out.store_string(JSON.stringify(cases));out.close()
 g.hud.draw.disconnect(draw);g.queue_free()
 await process_frame
 if failures:quit(1);return
 print("Pass: actual native queue panels clearly label nationwide population, rally and fitted 0/3/2000 at three sizes; actual multiselection and partial affordability/cancel packet evidence")
 quit(0)
