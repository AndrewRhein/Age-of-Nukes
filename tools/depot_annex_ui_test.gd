extends SceneTree
const Deck=preload("res://command.gd")
const Civic=preload("res://tools/initiatives_panel_test.gd")
const Manual=preload("res://field_manual.gd")
class Game extends "res://main.gd":
 var sent=[]
 func _ready():pass
 func _process(_dt):pass
 func send(packet):sent.append(packet.duplicate(true))
 func refresh():pass
 func move_camera():pass
class MeasureDeck extends "res://command.gd":
 var tracked=[]
 func _init(game):super(game)
 func txt(s,x,y,fs=14,c=INK,w=-1,font=BOLD,align=HORIZONTAL_ALIGNMENT_LEFT):
  if str(s).begins_with("Annex:") or str(s).begins_with("Accepts ") or "annex ·" in str(s) or "35 Timber" in str(s) or str(s) in ["Depot services","ANNEX","One permanent extra delivery resource.","Normal deliveries only; no extra income."]:
   tracked.append([s,w,font.get_string_size(str(s),HORIZONTAL_ALIGNMENT_LEFT,-1,fs).x,Vector2(x,y)])
  super(s,x,y,fs,c,w,font,align)
var failures=0
func check(ok,why):
 if not ok:printerr(why);failures+=1
var choices=["annexFood","annexTimber","annexSteel"]
func site(k="farm",seat=0,kind="",left=0,build=0,tech=true):
 var u=[];u.resize(37)
 u[0]=1;u[1]=k;u[2]=seat;u[3]=92.;u[4]=92.;u[7]=400;u[8]=400;u[9]=build;u[14]=0;u[15]="idle";u[17]=[{"farm":"agricultureII","lumber":"forestryII","mine":"miningII"}.get(k,"agricultureII")] if tech else [];u[18]=[];u[19]=[];u[21]=0;u[23]=0;u[24]=[];u[27]=8;u[28]="";u[29]=0;u[30]=[];u[31]=""
 var base=["farm","lumber","mine"].find(k)
 var options={"annexCancel":{"cost":[0,35,20,0,40],"time":0,"blocked":"" if left>0 else "No installation to cancel."}}
 for r in range(3):
  if r!=base:options[choices[r]]={"cost":[0,35,20,0,40],"time":200,"blocked":"" if not kind else "An annex is installing." if left>0 else "Already installed."}
 u[34]={"annex":{"base":base,"kind":kind,"resource":choices.find(kind),"left":left,"total":200,"options":options}}
 u[36]=0
 return u
func make_game():
 var g=Game.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.page="game";g.size=Vector2(1024,600);g.sound=false;g.vis=Civic.Art.new();g.panel_y=174
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 var players=[]
 for i in 12:players.append({"name":"Nation %d"%i,"civ":i%4})
 g.session={"seat":0,"online":false,"watch":false,"depotAnnex":true,"civicReview":true,"players":players,"stress":false}
 g.state={"win":-1,"dead":false,"tick":20,"stock":[1000,1000,1000,0,1000],"era":1,"tech":{},"locks":{},"pending":0,"gathering":{"load":17.5,"ticks":[480,480,480]},"finances":{"gain":{}}}
 g.selected=[1];g.deck=MeasureDeck.new(g);g.deck.layout()
 return g
func draw(g,u,amount=1):
 g.units={1:u};g.selected=[1] if amount==1 else [1,2];g.deck.unit=u;g.deck.group=[u] if amount==1 else [u,u]
 g.deck.producers=[u] if u[17] and not u[9] and u[2]==0 else []
 g.deck.tracked.clear();g.hud.queue_redraw();await process_frame;await process_frame
 return g.deck.buttons.filter(func(b):return b[1][0]=="do" and b[1][1] in g.deck.ANNEX_ORDERS)
func click(g,b):
 var e=InputEventMouseButton.new();e.pressed=true;e.button_index=MOUSE_BUTTON_LEFT;e.position=b[0].get_center();g.deck.press(e)
func run():
 var g=make_game()
 var painter=func():
  g.deck.buttons.clear();g.deck.shortcuts.clear();g.deck.layout();g.deck.actions()
 g.hud.draw.connect(painter)
 g.session.erase("civicReview")
 check((await draw(g,site())).is_empty(),"Retired annex exposed without review flag")
 g.deck.activate("annexTimber",false);check(g.sent.is_empty(),"Retired annex order emitted")
 g.session.civicReview=true
 for k in ["farm","lumber","mine"]:
  var u=site(k)
  var buttons=await draw(g,u)
  check(buttons.size()==2,"Exactly two annex choices missing: "+k)
  if buttons.size()!=2:continue
  check(not buttons.any(func(b):return b[1][1]==choices[u[34].annex.base]),"Original resource offered")
  for b in buttons:
   check(Rect2(0,426,290,174).encloses(b[0]) and b[2][1]=="" and b[2][2]=="" and not g.deck.shortcuts.values().has(b[1][1]),"Annex button outside narrow panel or unsafe hotkey")
  check(g.deck.buttons.any(func(b):return b[1]==["do",u[17][0]]),"National research control lost")
  check(g.deck.tracked.any(func(v):return "35 Timber" in v[0] and "20 Steel" in v[0] and "40 Money" in v[0] and "20s" in v[0]),"Visible installation cost or time missing")
  for line in g.deck.tracked:check(line[1]<0 or line[2]<=line[1]+.1,"Clipped annex label: "+str(line))
  var first=buttons[0];g.sent.clear();click(g,first)
  check(g.sent.size()==1 and g.sent.back().data=={"kind":"up","what":first[1][1],"ids":[1],"x":0,"y":0,"target":0,"queue":false,"attack":false},"Incorrect explicit paid command")
  u[34].annex.options[first[1][1]].blocked="Insufficient supplies."
  click(g,first);check(g.sent.size()==1,"Stale affordability allowed purchase")
  var installing=site(k,0,first[1][1],100,0,false)
  buttons=await draw(g,installing)
  check(buttons.size()==2 and buttons[0][1][1]==first[1][1] and buttons[1][1][1]=="annexCancel","Installing state missing chosen button/cancel after research ends")
  check(g.deck.annex_caption(installing).ends_with("10s"),"Installing readout missing")
  if buttons.size()==2:
   click(g,buttons[0]);check(g.sent.size()==1,"Duplicate install allowed")
   click(g,buttons[1]);check(g.sent.size()==2 and g.sent.back().data.what=="annexCancel","Cancel missing exact packet")
  g.deck.update_data();check(g.deck.production_total()==1 and g.deck.production_sites("").size()==1,"Annex installation absent or duplicated in F8 overview")
  var complete=site(k,0,first[1][1],0,0,false)
  buttons=await draw(g,complete)
  check(buttons.size()==1 and buttons[0][1][1]==first[1][1] and g.deck.annex_caption(complete).begins_with("Accepts "),"Permanent choice/status incorrect")
  if buttons:click(g,buttons[0]);check(g.sent.size()==2,"Completed permanent annex reordered")
 # Stale selections, missing rows, completed site privacy and old clients.
 var u=site();var buttons=await draw(g,u);g.sent.clear();var order=buttons[0]
 g.selected=[2];g.units[2]=site();click(g,order);check(g.sent.is_empty(),"Stale selected ID issued an order")
 g.selected=[1];g.units.clear();click(g,order);check(g.sent.is_empty(),"Removed site issued order")
 for bad in [site("farm",1),site("farm",0,"",0,20),site("farm",0,"",0,0,false)]:
  if bad[7]>0 and not bad[9] and bad[2]==0:bad[34]=null
  check((await draw(g,bad)).is_empty(),"Foreign, unfinished or legacy row fabricated annex")
 check((await draw(g,u,2)).is_empty(),"Multi-selection offered paid annex")
 g.session.online=true;check((await draw(g,u)).is_empty(),"Online leaked control")
 g.session.online=false;g.session.depotAnnex=false;check((await draw(g,u)).is_empty(),"Unsupported session leaked control")
 g.session.depotAnnex=true;g.session.watch=true;check((await draw(g,u)).is_empty(),"Watcher can add annex")
 g.session.watch=false;g.state.dead=true;check((await draw(g,u)).is_empty(),"Defeated site can add annex")
 g.state.dead=false;g.state.win=0;check((await draw(g,u)).is_empty(),"Finished match can add annex")
 g.state.win=-1
 # Actual tooltip, using same font and max two wrapped lines; no ellipsis.
 buttons=await draw(g,u);g.hud.draw.disconnect(painter)
 var tooltip=func():g.deck.tooltip(buttons[0][2])
 g.hud.draw.connect(tooltip);g.hud.queue_redraw();await process_frame;await process_frame
 var msg="Permanently accept Timber deliveries here. No extra cargo or income.  ·  35 Timber, 20 Steel, 40 Money  ·  20s"
 check(Manual.wrap_words(msg,426,g.deck.TEXT,14).size()<=2,"Annex details exceed tooltip lines")
 g.hud.draw.disconnect(tooltip);g.queue_free();await process_frame
 if failures:quit(1)
 else:print("Pass: real 1024x600 annex controls, glyph-fit costs and time, research and F8 integration, cancel/permanent state, exact click packets, stale/foreign/legacy/online/Watch privacy");quit()
func _init():run.call_deferred()
