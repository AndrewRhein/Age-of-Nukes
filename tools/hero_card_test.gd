extends SceneTree
# Draw the real command panel shortcut, then route its actual mouse button
# and F7 event through the panel. No generated meshes are needed for this test.
const Deck=preload("res://command.gd")
class Ink extends Node2D:
 var deck
 var bounds=Rect2(53,13,68,30)
 func _draw():
  if deck:
   deck.buttons.clear()
   deck.hero_card(bounds)

class Art:
 var textures={}
 func _init():
  var image=Image.create_empty(256,256,false,Image.FORMAT_RGBA8)
  image.fill(Color("9c7048"))
  textures.shared=ImageTexture.create_from_image(image)
 func seat_hero(seat):return {"name":"Hero %d"%seat,"portrait":0}

class WatchStub:
 var enabled=false
 func on():return enabled

class Game:
 var hud=Ink.new()
 var vis=Art.new()
 var watch=WatchStub.new()
 var db={}
 var mouse=Vector2(65,30)
 var session={"seat":0,"stress":false}
 var state={"hero":{"status":"field","focus":7,"hp":262,"max":350,"cd":117},"dead":false,"win":-1}
 var units={7:[7,"president",0,12.,23.,0.,0.,262],9:[9,"apc",0,17.,28.,0.,0.,300],10:[10,"hq",0,5.,8.,0.,0.,500],11:[11,"president",1,99.,99.,0.,0.,350]}
 var selected=[]
 var focus=0
 var place="farm"
 func set_place(k):place=k
 func own(u):return int(u[2])==int(session.seat)
 func center_on(u):focus=int(u[0])
 func refresh():pass

var failures=0
func check(ok,message):
 if not ok:
  failures+=1
  printerr(message)
func _init():run.call_deferred()
func redraw(g):
 g.hud.queue_redraw()
 await process_frame
 await process_frame
func run():
 var g=Game.new()
 var deck=Deck.new(g)
 g.hud.deck=deck
 root.add_child(g.hud)
 await redraw(g)
 check(deck.buttons.size()==1 and deck.buttons[0][1]==["do","hero"],"Hero card not drawn")
 check(deck.buttons[0][2][1]=="Hero 0   ·   F7" and "262 / 350 HP" in deck.buttons[0][2][2],"Card did not use actual seat portrait and health")
 var key=InputEventKey.new()
 key.keycode=KEY_F7
 key.pressed=true
 check(deck.hotkey(key) and g.selected==[7] and g.focus==7 and g.place=="","F7 should select the owner’s hero and clear placement")
 g.state.hero={"status":"aboard","focus":9,"hp":262,"max":350,"cd":100}
 await redraw(g)
 check("transport" in deck.buttons[0][2][2],"Aboard card lacks transport hint")
 var click=InputEventMouseButton.new()
 click.button_index=MOUSE_BUTTON_LEFT
 click.pressed=true
 click.position=g.hud.bounds.get_center()
 deck.press(click)
 check(g.selected==[9] and g.focus==9,"Card should locate the carrying transport")
 g.state.hero={"status":"training","focus":10,"remaining":57}
 await redraw(g)
 check("training" in deck.buttons[0][2][2],"Training card lacks queue hint")
 check(deck.hotkey(key) and g.selected==[10],"F7 should find the replacement queue")
 g.state.hero.remaining=0
 await redraw(g)
 check("clear exit" in deck.buttons[0][2][2],"Completed queue should indicate blocked exit")
 g.state.hero={"status":"lost","focus":10}
 check(deck.hotkey(key) and g.selected==[10],"F7 should find HQ if the hero is lost")
 g.state.hero.focus=0
 g.selected=[9]
 check(deck.hotkey(key) and g.selected==[9] and "Rebuild HQ" in deck.local_notice,"Missing HQ should not change selection")
 g.state.hero={"status":"field","focus":11,"hp":350,"max":350,"cd":0}
 check(deck.hotkey(key) and g.selected==[9],"F7 accepted a stale rival locator")
 g.watch.enabled=true
 await redraw(g)
 check(not deck.buttons and not deck.hotkey(key),"Spectators must not get the hero shortcut")
 g.watch.enabled=false
 g.session.stress=true
 await redraw(g)
 check(not deck.buttons and not deck.hotkey(key),"Hero card shouldn't be drawn in a stress fixture")
 g.session.stress=false
 g.state.dead=true
 check(not deck.hotkey(key),"Eliminated player still received hero shortcut")
 g.state.dead=false
 g.state.win=0
 check(not deck.hotkey(key),"Finished match still received hero shortcut")
 g.state.win=-1
 g.state.erase("hero")
 check(not deck.hotkey(key),"Old packet without a locator must remain valid")
 g.hud.free()
 if not failures:print("Pass: hero portrait, health, F7, mouse, transport, queue, lost HQ, stale locator and spectator isolation")
 quit(int(failures>0))
