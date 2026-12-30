extends SceneTree
# Native battle-book event routing and rendering of temporary God access.
const Deck=preload("res://command.gd")
class Canvas extends Node2D:
 var game
 var draws=0
 func _draw():
  if game:draws+=1;game.battle_book.draw(game)
class Game extends "res://main.gd":
 var packets=[]
 func _ready():pass
 func _process(_dt):pass
 func send(p):packets.append(p.duplicate(true))
 func move_camera():pass
 func refresh():pass
class Art:
 var textures={}
 var mapn=208
var failures=0
func check(ok,msg):
 if not ok:failures+=1;printerr(msg)
func click(g,p):
 var e=InputEventMouseButton.new()
 e.position=p;e.button_index=MOUSE_BUTTON_LEFT;e.pressed=true
 return g.battle_book.input(g,e)
func _initialize():call_deferred("run")
func run():
 var g=Game.new()
 g.hud.free();g.hud=Canvas.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.hud.game=g
 g.page="game";g.sound=false;g.vis=Art.new();g.db={"types":{}}
 g.deck=Deck.new(g);g.size=Vector2(1024,600);g.focus=Vector2(90,90)
 g.session={"seat":0,"online":false,"watch":false}
 var b=g.battle_book
 var powers={}
 var ready={}
 for k in b.SLOTS:
  # Actual native icon renderer; no generated meshes are needed to test the
  # unlimited overlay label and click routing.
  powers[k]={"name":k,"description":"Fictional test","cost":5,"cd":900,"radius":4,"needs":[],"icon":"invokerMend","effect":"verdantMend"}
  ready[k]=0
 g.state={"win":-1,"dead":false,"tick":100,"reconnecting":false,"god":true,"battleBook":{"unlimited":true,"points":0,"progress":0.,"ready":ready,"powers":powers}}
 g.hud.queue_redraw();await process_frame;await process_frame
 check(g.hud.draws>0 and b.rail(g).size()==8,"Unlimited rail does not expose all powers")
 var p=b.rail(g).heal
 check(click(g,p) and b.armed=="heal","God cast did not arm")
 check(click(g,Vector2(520,160)) and g.packets.size()==1 and g.packets[-1].data.what=="pp!heal","God cast did not send")
 check(click(g,p) and b.armed=="heal","God cast cannot instantly re-arm")
 g.state.god=false
 g.state.battleBook.erase("unlimited")
 g.state.battleBook.ready={}
 click(g,Vector2(520,160))
 check(b.armed=="" and g.packets.size()==1,"Stale temporary power cast after leaving God mode")
 g.state.battleBook.ready={"heal":190}
 click(g,b.rail(g).heal)
 check(b.armed=="","Ordinary cooldown bypassed after exit")
 # Ordinary tree is available even with zero learned spells, but it cannot
 # send a purchase until the authoritative damage-derived balance suffices.
 g.state.battleBook.ready={};g.state.battleBook.damagePerPoint=700;g.state.battleBook.damageToNext=680
 check(b.earning_hint(g.state.battleBook)=="680 damage to next point · Enemy damage only","Wrong ordinary earning tooltip")
 click(g,b.counter(g));click(g,b.center(g)+b.SLOTS.heal)
 check(b.message=="Need 5 more points" and g.packets.size()==1,"Zero-damage purchase escaped locked tree")
 g.state.battleBook.points=5
 click(g,b.center(g)+b.SLOTS.heal)
 check(g.packets.size()==2 and g.packets[-1].data.what=="pp+heal","Earned balance did not permit ordinary purchase")
 b.cancel()
 g.state.god=true
 g.state.battleBook.unlimited=true
 g.state.battleBook.ready=ready
 g.state.battleBook.blocked="Effect limit reached"
 click(g,b.rail(g).heal)
 check(b.armed=="","Effect cap ignored")
 g.state.battleBook.erase("blocked")
 click(g,b.counter(g))
 check(b.opened,"God power tree missing")
 click(g,b.center(g)+b.SLOTS.heal)
 check(g.packets.size()==2 and "Temporarily" in b.message,"Temporary God unlock attempted a permanent purchase")
 g.hud.queue_redraw();await process_frame;await process_frame
 g.queue_free();await process_frame
 if failures:quit(1)
 else:print("Pass: native unlimited battle rail, instant recast, temporary unlock UI, effect cap and ordinary cooldown/selection restoration");quit(0)
