extends SceneTree

func _init():call_deferred("run")

func press(g,code,shift=false):
 var e=InputEventKey.new()
 e.pressed=true
 e.keycode=code
 e.shift_pressed=shift
 g._unhandled_input(e)

func mouse(g,pos,alt=false):
 var e=InputEventMouseButton.new()
 e.position=pos
 e.button_index=MOUSE_BUTTON_LEFT
 e.pressed=true
 e.alt_pressed=alt
 g._unhandled_input(e)
 e.pressed=false
 g._unhandled_input(e)

func run():
 root.size=Vector2i(1024,600)
 var g=load("res://main.tscn").instantiate()
 root.add_child(g)
 while not g.ready_net:await process_frame
 g.sound=false
 g.pointer_inside=false
 g.profile=g.DEFAULTS.duplicate(true)
 g.profile.count=2
 g.profile.size=0
 g.play(false,false)
 while not g.state or g.deck.map_shape.is_empty():await process_frame
 var d=g.desk
 d.cue.load_bank()
 for key in d.cue.MIX:
  for id in d.cue.TAKES.get(key,[key]):
   if not d.cue.bank.has(id):
    printerr("Missing sound ",id)
    quit(2)
    return
 for clip in d.cue.bank.values():
  if not clip or clip.get_length()<.08:quit(3);return
 press(g,KEY_F1)
 for i in 4:await process_frame
 if d.page!="help" or not d.regions:quit(4);return
 press(g,KEY_ESCAPE)
 press(g,KEY_F3)
 for i in 4:await process_frame
 if d.page!="teams" or d.regions.size()!=1:quit(5);return
 press(g,KEY_ESCAPE)
 var old=g.focus
 mouse(g,g.deck.map_center,true)
 while g.state.dispatch.is_empty():await process_frame
 if g.state.dispatch.back().kind!="ping" or g.focus!=old:
  printerr("Unexpected ping or camera movement ",g.state.dispatch,old,g.focus)
  quit(6);return
 press(g,KEY_ENTER,true)
 if not g.chatting or not d.channel:quit(7);return
 g.match_msg="North"
 g.submit_chat()
 while not g.state.chat:await process_frame
 if g.state.chat[-1].size()!=4 or g.state.chat[-1][1]!="North":quit(8);return
 g.state.lastAttack={"x":70,"y":75}
 press(g,KEY_F4)
 if g.focus!=Vector2(70,75):quit(9);return
 g.send({"op":"command","data":{"kind":"giveup","what":"","ids":[],"x":0,"y":0,"target":0}})
 while g.state.win==-1:await process_frame
 for i in 4:await process_frame
 if d.page!="results" or g.ui.visible or g.state.report.size()!=2 or d.regions.size()<3:quit(10);return
 mouse(g,d.regions.back()[0].get_center())
 if d.chart!=2:quit(11);return
 press(g,KEY_TAB)
 if d.page or not g.ui.visible or g.results_tab!=0:quit(15);return
 press(g,KEY_TAB)
 press(g,KEY_F3)
 if g.results_tab!=-1 or d.page!="results":quit(16);return
 press(g,KEY_ESCAPE)
 if d.page or not g.ui.visible:quit(12);return
 press(g,KEY_F3)
 if d.page!="results":quit(13);return
 g.leave()
 if d.page or not g.ui.visible:quit(14);return
 print("Field desk verified: sounds, manual, roster, ping, team message, attack jump and postgame charts")
 quit(0)
