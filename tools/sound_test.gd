extends SceneTree
class Listener extends Node3D:
 var size=Vector2(1280,720)
 var sound=true
 var units_in_view=[]
 var state={"win":-1,"pause":false}
 var db={"types":{"rifle":{"category":"Infantry"}}}
 func screen(at):return size*.5+at

func _init():call_deferred("run")

func run():
 var g=Listener.new()
 root.add_child(g)
 var a=preload("res://field_sound.gd").new()
 a.enabled=true
 a.load_bank()
 var passed=verify(a,g)
 a.reset()
 g.queue_free()
 await create_timer(.15).timeout
 if not passed:printerr("Sound bank or mix regression")
 else:print("Pass: weapon cues, 2000 events, camera, levels, variants, alerts, aircraft and mute")
 quit(0 if passed else 1)

func verify(a,g):
 # Clicks to select and give orders sit well under the battle (playtest, Dec 27).
 for key in ["select","order"]:
  if a.MIX[key][1]>-22:return false
  if a.MIX[key][1]>a.MIX["rifle"][1]-6:return false
 for key in a.MIX:
  for id in a.TAKES.get(key,[key]):
   if not a.bank.has(id) or a.bank[id].get_length()<.08:return false
   if a.bank[id].loop!=(id=="rotor"):return false
 if a.weapon("sub")!="torpedo" or a.weapon("arty")!="howitzer" or a.weapon("apache",false,3)!="chain" or a.weapon("apache",true,3)!="launch":return false
 a.combat(g,{"k":"rifle","boom":true})
 a.combat(g,{"k":"bomber","bomb":true})
 a.offer(g,"tank",Vector2(1400,0))
 if a.pending:return false
 for i in 2000:a.combat(g,{"k":"tank","x":-580 if i%2 else 100,"y":0,"t":10})
 if a.pending.size()!=1:return false
 a.finish_frame(g,.016)
 if a.voices.size()!=1 or a.voices[0].position.x<=640 or a.pending:return false
 var first=a.voices[0].stream
 a.play(g,"tank",Vector2.ZERO)
 if a.voices.size()!=1:return false
 a.next.clear()
 a.play(g,"tank",Vector2(-520,0))
 if a.voices[1].stream==first or a.voices[1].volume_db>=a.voices[0].volume_db:return false
 for key in a.MIX:
  if key!="rotor":a.play(g,key,Vector2.ZERO)
 if a.voices.size()!=a.FIELD:return false
 a.next.clear()
 a.play(g,"danger")
 if not a.notices or not a.notices[0].playing:return false
 a.reset()
 if a.notices[0].playing or a.voices[0].playing:return false
 var heli=[1,"apache",0,160.,0.,0,0,0,0,0,0,0,0,true]
 g.units_in_view=[heli]
 a.finish_frame(g,.2)
 if a.rotor:return false
 heli[13]=false
 a.scan=0
 a.finish_frame(g,.2)
 if not a.rotor or not a.rotor.playing:return false
 g.state.pause=true
 a.scan=0
 a.finish_frame(g,1.)
 if a.rotor.playing:return false
 g.sound=false
 a.play(g,"danger")
 return not a.notices[0].playing
