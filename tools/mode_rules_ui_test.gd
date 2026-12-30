extends SceneTree
# Actual setup/room controls, with service sends observed but never forwarded.
class Game extends "res://main.gd":
 var sent=[]
 func _ready():pass
 func _process(_dt):pass
 func send(data):sent.append(data.duplicate(true))
 func save_profile():pass

class Art:
 var base_palette=[]
 func _init():
  for i in 12:base_palette.append(Color.WHITE)

var failures=0
func check(ok,why):
 if not ok:
  failures+=1
  printerr(why)
func rules_button(g):
 var buttons=g.ui.get_children().filter(func(n):return n is Button and n.text=="Rules")
 check(buttons.size()==1,"Expected one discoverable Rules button")
 return buttons[0] if buttons else null

func room(g,mode):
 g.page="lobby";g.watching=false
 var seats=[]
 for i in 12:seats.append({"civ":i%g.db.nations.size(),"color":i,"team":i%3+1,"bot":i>2})
 var opts={"map":0,"size":2,"mode":mode,"level":1,"resources":1,"era":1,"pop":500,"victory":"time","minutes":45,"reveal":0,"speed":1,"cheats":false,"seats":seats}
 g.lobby={"seat":0,"room":{"name":"Commander","code":"RULES1","cap":12,"options":opts,"players":[{"name":"Commander","civ":0,"ready":true},{"name":"Ally","civ":1,"ready":true},{"name":"Guest","civ":2,"ready":true}],"chat":["Ally: ready!"]}}
 g.read_table()
 g.lobby_ui()

func setup(g,mode,watching):
 g.lobby={}
 g.profile.mode=mode
 g.profile.victory=2
 g.profile.minutes=2
 g.profile.secondaryDeadline=30
 g.watching=watching
 g.setup_ui()

func _init():run.call_deferred()
func run():
 var g=Game.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.vis=Art.new()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.profile=g.DEFAULTS.duplicate(true)
 g.profile.map_seed="731"
 g.profile.count=12
 g.ensure_seats()
 for viewport in [Vector2(1024,600),Vector2(1366,768),Vector2(1920,1080)]:
  root.size=Vector2i(viewport)
  g.size=viewport
  for context in ["Solo","Watch","Room"]:
   for mode in g.SPECIAL_MODES:
    if context=="Room":room(g,mode)
    else:setup(g,mode,context=="Watch")
    await process_frame
    var b=rules_button(g)
    if not b:continue
    var label=g.ui.get_children().filter(func(n):return n is Label and n.text=="Game mode")
    check(label.size()==1 and not Rect2(label[0].position,label[0].size).intersects(Rect2(b.position,b.size)),"Rules button overlaps game mode label at "+str(viewport))
    check(Rect2(Vector2.ZERO,g.size).encloses(Rect2(b.position,b.size)) and not b.disabled,"Rules help clipped or disabled")
    check(b.get_theme_font("font").get_string_size(b.text,HORIZONTAL_ALIGNMENT_LEFT,-1,b.get_theme_font_size("font_size")).x+8<=b.size.x,"Rules button label clipped")
    check(g.rows().size()==12 and g.seat_panel().position.y+g.SEAT_HEAD+12*g.row_height()<=g.seat_panel().end.y,"Twelve existing seats no longer fit")
    if context=="Room":
     var chat=g.ui.get_children().filter(func(n):return n is LineEdit and n.placeholder_text=="Message the room")
     check(chat.size()==1 and Rect2(Vector2.ZERO,g.size).encloses(Rect2(chat[0].position,chat[0].size)) and not Rect2(chat[0].position,chat[0].size).intersects(Rect2(b.position,b.size)),"Rules control disturbed the existing room chat")
    var profile_before=g.profile.duplicate(true)
    var room_before=g.lobby.duplicate(true)
    var table_before=g.table.duplicate(true)
    var packet_count=g.sent.size()
    b.pressed.emit()
    await process_frame
    await process_frame
    var modal=g.mode_rules_panel
    check(is_instance_valid(modal) and modal.visible,"Rules button did not open actual native overlay")
    if not is_instance_valid(modal):continue
    check(modal.scrim.size==g.size and Rect2(Vector2.ZERO,g.size).encloses(Rect2(modal.panel.position,modal.panel.size)),"Rules modal clipped at "+str(viewport)+" panel="+str(Rect2(modal.panel.position,modal.panel.size)))
    check(Rect2(Vector2.ZERO,modal.panel.size).encloses(Rect2(modal.stack.position,modal.stack.size)),"Rules content clipped at "+str(viewport)+" stack="+str(Rect2(modal.stack.position,modal.stack.size)))
    check(modal.active_mode==mode and g.MODES[mode] in modal.current_title.text,"Current opening mode not shown")
    var expected="Time limit · 45 minutes" if mode==g.DEATH_MATCH else g.MODES[mode]
    check(modal.current_rule.text.begins_with("Victory: "+expected),"Wrong effective victory rule: "+modal.current_rule.text)
    if mode==g.DEATH_MATCH:
     check("selected Victory rule" in modal.current_description.text,"Death Match opening/victory distinction missing")
    if context=="Room":check(not "deadline" in modal.current_rule.text,"Local-only deadline leaked into room guide")
    check(modal.cards.size()==5 and modal.scroll.vertical_scroll_mode==ScrollContainer.SCROLL_MODE_AUTO,"Five modes missing or guide not scrollable")
    var selected=0
    for key in g.SPECIAL_MODES:
     var card=modal.cards[key]
     check(card.note.text==g.mode_info(key),"Guide invented/omitted a published mode description")
     if card.title.text.ends_with("Selected"):selected+=1
    check(selected==1 and modal.cards[mode].title.text.ends_with("Selected"),"Active mode not marked")
    var end=InputEventKey.new();end.keycode=KEY_END;end.pressed=true;g._input(end)
    var scroll_bar=modal.scroll.get_v_scroll_bar()
    if scroll_bar.max_value>scroll_bar.page:check(modal.scroll.scroll_vertical>0,"Scrollable help could not reach the end")
    if mode==g.HILL:
     var esc=InputEventKey.new();esc.keycode=KEY_ESCAPE;esc.pressed=true;g._input(esc)
    else:modal.close_button.pressed.emit()
    check(not is_instance_valid(g.mode_rules_panel),"Close/Escape did not return to the same setup")
    check(g.profile==profile_before and g.lobby==room_before and g.table==table_before and g.sent.size()==packet_count,"Read-only guide changed settings or sent a packet")
    await process_frame
 # A room refresh should update the guide, not hide it or keep a stale rule.
 room(g,g.HILL)
 var b=rules_button(g)
 b.pressed.emit()
 await process_frame
 var original=g.mode_rules_panel
 g.table.mode=g.DEFEND_WONDER
 g.lobby_ui()
 await process_frame
 check(is_same(g.mode_rules_panel,original) and original.active_mode==g.DEFEND_WONDER and "Defend the Wonder" in original.current_rule.text,"Live room rebuild left stale rules or dismissed the guide")
 # When the room/page ends, it should not obstruct another screen.
 g.page="scenario"
 g.clear()
 g.open_mode_rules()
 check(not is_instance_valid(g.mode_rules_panel),"Lobby guide leaked into the scenario editor")
 g.queue_free()
 await process_frame
 if not failures:print("Pass: read-only rules across five modes, Solo/Watch/Room and three native viewports, effective victory, no packets, twelve seats/chat and live room refresh")
 quit(int(failures>0))
