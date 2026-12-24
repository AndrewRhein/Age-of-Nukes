extends SceneTree

# Exercise the regular packet receiver without a window, art bake or relay.
class Field:
 var visibility=Image.create_empty(16,16,false,Image.FORMAT_L8)
 var forest
 var objs={}
 var removed=[]
 func remove(id):
  removed.append(id)
  objs.erase(id)
 func plant(node):objs[int(node[0])]=true
 func set_fog(_fog,_shade):pass

class Deck:
 var launches={1:[],11:[]}
 func update_data():pass
 func track_launches(_strikes,_units,_tick):pass

func unit(id):
 return [id,"tank",0,5.,5.,0.,0.,100,100,0,0.,0,false,false,0,"idle",-100,[],[]]

func check(game):
 game.page="game"
 game.vis=Field.new()
 game.deck=Deck.new()
 game.session={"seat":0,"online":true,"nodes":[[4,6.5,5.5,10,1.,0],[5,7.5,5.5,10,1.,0]]}
 game.vis.forest=preload("res://visuals.gd").Forest.new(Image.create_empty(16,16,false,Image.FORMAT_RGB8),game.session.nodes,false)
 game.state={"tick":120}
 game.focus=Vector2(79,84)
 game.zoom=2.5
 game.groups={KEY_1:[1,11]}
 game.units={1:unit(1),11:unit(11)}
 game.selected=[1,11]
 game.hover=11
 game.formation="box"
 game.motion.reset(true)
 game.motion.push(120,game.units)
 game.chatting=true
 game.match_msg="Defend the dock"
 game.ui_tag="chat"
 var packet={"tick":120,"win":-1,"dead":false,"speed":1,"pause":false,"era":0,"god":false,
  "units":[unit(1),unit(11)],"fx":[],"lost":[],"fog":"","shade":"","correction":{"restored":[]}}
 game.receive(packet)
 if game.selected!=[1,11] or game.groups[KEY_1]!=[1,11]:return false
 if game.vis.removed or not game.chatting or game.match_msg!="Defend the dock":return false
 # The corrected timeline reuses ID 11. The old rig, selection and
 # control group must not transfer even if the ID is visible again.
 game.last_seen={12:unit(12)}
 packet.correction={"restored":[4.0],"stable":10.0}
 packet.units[1][2]=1
 game.receive(packet)
 if game.selected!=[1] or game.groups[KEY_1]!=[1] or game.hover!=-1:return false
 if game.vis.removed!=[11,12] or game.last_seen or game.deck.launches.keys()!=[1]:return false
 if game.nodes.keys()!=[4] or game.nodes[4]!=game.session.nodes[0]:return false
 if game.motion.frames.size()!=1 or game.motion.cursor!=120:return false
 return game.focus==Vector2(79,84) and game.zoom==2.5 and game.formation=="box" and game.chatting

func check_forest(game):
 var tree=[6,8.5,7.5,11,1.,1]
 var terrain=Image.create_empty(16,16,false,Image.FORMAT_RGB8)
 var sand=Color("b4a562")
 terrain.fill(sand)
 game.session.nodes=[tree]
 game.units={}
 game.nodes={6:tree}
 game.vis.plant(tree)
 var point=game.screen(Vector2(8.5,7.5),.78)
 game.vis.visibility.set_pixel(8,7,Color8(108,108,108))
 if game.pick(point)!=-1:return false
 game.vis.visibility.set_pixel(8,7,Color.WHITE)
 if game.pick(point)!=6:return false
 var crown=game.screen(Vector2(8.5,7.5),1.66)
 if game.pick(crown)!=6:return false
 var packet={"tick":121,"win":-1,"dead":false,"speed":1,"pause":false,"era":0,"god":false,
  "units":[],"fx":[],"lost":[],"fog":"","shade":"","drain":[[6.,1.]]}
 for desert in [false,true]:
  var forest=preload("res://visuals.gd").Forest.new(terrain.duplicate(),[tree],desert)
  game.vis.forest=forest
  var leaves=Color("4d6b2c") if desert else Color("203e2a")
  if forest.image.get_pixel(8,7)!=leaves:return false
  game.receive(packet)
  if forest.image.get_pixel(8,7)!=sand or game.nodes[6][6]!=1:return false
  if game.pick(crown)!=-1:return false
  if game.pick(game.screen(Vector2(8.5,7.5),.1))!=6 or tree.size()!=6:return false
  game.survey=6
  var loss=packet.duplicate()
  loss.drain=[]
  loss.lost=[6.]
  game.receive(loss)
  if game.survey or game.nodes.has(6) or game.pick(point)!=-1:return false
  var restore=packet.duplicate()
  restore.correction={"restored":[6.]}
  restore.drain=[]
  game.receive(restore)
  if forest.image.get_pixel(8,7)!=leaves or game.nodes[6]!=tree:return false
  game.vis.plant(tree)
  restore.drain=[[6.,1.]]
  game.receive(restore)
  if forest.image.get_pixel(8,7)!=sand:return false
 return true

func _init():
 var game=preload("res://main.gd").new()
 for node in [game.camera,game.world,game.hud,game.ui]:game.add_child(node)
 var passed=check(game) and check_forest(game)
 game.free()
 if not passed:
  printerr("Replay changed player controls, stale IDs or restored resources")
  quit(1)
  return
 print("Pass: replay preserves controls, retires reassigned IDs and restores trees and minimap through fog")
 quit()
