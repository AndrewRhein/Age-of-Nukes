extends SceneTree
# Default normal-player UI. The retained historical panel fixtures explicitly
# opt into their old controls; this test never turns that test seam on.
const Recruit=preload("res://tools/recruitment_panel_test.gd")
const Workday=preload("res://tools/workday_panel_test.gd")
const Deck=preload("res://command.gd")
const HIDDEN=["civicRelief","civicSettlers","civicRenewal","communityWorkday"]
var failures=0
func check(ok,why):
 if not ok:failures+=1;printerr(why)

func government(kind,owner=0,target=0):
 var u=[];u.resize(37)
 u[0]=1;u[1]=kind;u[2]=owner;u[7]=300;u[8]=350;u[9]=0;u[17]=["worker"];u[18]=[];u[19]=[];u[28]=""
 u[34]={"repeat":{"target":target,"workers":8,"queued":1,"status":"Waiting for resources"}}
 return u

func draw(deck,game,u):
 game.hud.texts.clear()
 game.units={1:u};game.selected=[1]
 deck.unit=u;deck.group=[u]
 deck.producers=[u] if u[1] in ["hq","townCenter"] and u[2]==0 and not u[9] else []
 deck.buttons.clear();deck.shortcuts.clear()
 deck.actions()
 return deck.buttons.filter(func(b):return b[1][0]=="do")

func click(deck,b):
 var e=InputEventMouseButton.new()
 e.pressed=true;e.button_index=MOUSE_BUTTON_LEFT;e.position=b[0].get_center()
 deck.press(e)

func _init():
 var game=Recruit.Town.new()
 game.ensure_leader_catalog()
 game.size=Vector2(1024,600)
 game.state.dead=false;game.state.win=-1
 var deck=Deck.new(game)
 deck.top=426
 for mode in ["standard","conquest","deathMatch","online","scenario"]:
  game.session.online=mode=="online"
  game.session.conquest=mode=="conquest"
  game.session.deathMatch=mode=="deathMatch"
  if mode=="scenario":game.session.scenarioHash="fixture"
  else:game.session.erase("scenarioHash")
  for kind in ["hq","townCenter"]:
   var u=government(kind)
   var cards=draw(deck,game,u)
   var keys=cards.map(func(b):return b[1][1])
   check("worker" in keys and "rally" in keys,"Ordinary production lost in "+mode)
   check(not keys.any(func(k):return k in HIDDEN or k=="repeatWorkers") and not game.hud.texts.any(func(t):return "Civic credits" in str(t) or "Civic ◇" in str(t)),"Normal civic controls exposed in "+mode)
   var sent=game.sent.size()
   for k in HIDDEN+["repeatWorkers"]:deck.activate(k,false)
   check(game.sent.size()==sent,"Hidden direct/stale button emitted a civic order in "+mode)
   # An active policy from an older match still uses the original engine.
   # The only visible escape hatch is the existing target-zero cancellation.
   u[34].repeat.target=25
   u[18]=[["worker",30,1]]
   var paid=u[18].duplicate(true)
   cards=draw(deck,game,u)
   var repeat=cards.filter(func(b):return b[1][1]=="repeatWorkers")
   check(repeat.size()==1 and "Stop" in game.hud.texts and not deck.shortcuts.values().has("repeatWorkers"),"Missing clear cancel-only legacy control in "+mode)
   if repeat.is_empty():continue
   game.hud.texts.clear()
   deck.tooltip(repeat[0][2])
   var tip=" ".join(game.hud.texts.map(str))
   check("Legacy repeat recruitment remains active until stopped" in tip and "still spend supplies" in tip and "Already-paid production stays in the queue" in tip,"Legacy notice is untruthful or incomplete")
   click(deck,repeat[0])
   check(game.sent.size()==sent+1 and game.sent.back().data=={"kind":"up","what":"repeatWorkers","ids":[1],"x":0,"y":0,"target":0,"queue":false,"attack":false},"Legacy click did not emit exact existing cancellation")
   check(u[18]==paid,"Cancel-only UI touched the already-paid production queue")
   # The old hitbox/direct dispatch cannot re-enable an acknowledged policy.
   u[34].repeat.target=0
   deck.activate("repeatWorkers",false)
   check(game.sent.size()==sent+1,"Stale cancel button activated a new target")
   check(not draw(deck,game,u).any(func(b):return b[1][1]=="repeatWorkers"),"Stopped legacy policy remained an action")
   # Stale selection and ownership are checked against live state.
   u[34].repeat.target=25
   draw(deck,game,u);game.selected=[2]
   deck.activate("repeatWorkers",false)
   game.selected=[1];game.units[1]=government(kind,1,25)
   deck.activate("repeatWorkers",false)
   check(game.sent.size()==sent+1,"Legacy cancellation retargeted stale selection/ownership")
 game.watch.enabled=true
 check(not draw(deck,game,government("hq",0,25)).any(func(b):return b[1][1]=="repeatWorkers"),"Spectator received legacy action")
 game.watch.enabled=false;game.state.dead=true
 draw(deck,game,government("hq",0,25))
 var sent=game.sent.size()
 deck.activate("repeatWorkers",false)
 check(game.sent.size()==sent,"Defeated seat could dispatch legacy cancel")
 var hero_game=Workday.Game.new()
 hero_game.ensure_leader_catalog()
 var hero_deck=Deck.new(hero_game)
 hero_deck.top=430
 var hero=[];hero.resize(37)
 hero[0]=1;hero[1]="president";hero[2]=0;hero[7]=300;hero[9]=0;hero[17]=[];hero[18]=[];hero[23]=117;hero[28]=""
 var hero_cards=draw(hero_deck,hero_game,hero).map(func(b):return b[1][1])
 check("stop" in hero_cards and "vision" in hero_cards and not "communityWorkday" in hero_cards,"Hero review pause changed ordinary controls or exposed Workday")
 hero_deck.activate("communityWorkday",false)
 check(hero_game.sent.is_empty(),"Hidden Workday stale dispatch emitted an order")
 if not failures:print("Pass: default civic UI pause in five modes, truthful legacy cancel-only exact packet and paid queue preservation, stale/owner/spectator guards")
 quit(int(failures>0))
