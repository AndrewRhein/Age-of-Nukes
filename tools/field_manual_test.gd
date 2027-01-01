extends SceneTree
const Manual=preload("res://field_manual.gd")
const Keys=preload("res://hotkeys.gd")
const Deck=preload("res://command.gd")

class ManualCanvas extends Node2D:
 var desk
 var draws=0
 func _draw():
  if desk:
   draws+=1
   desk.draw()

class Game extends "res://main.gd":
 var writes=[]
 var refreshes=0
 func _ready():pass
 func _process(_dt):pass
 func send(data):writes.append(data.duplicate(true))
 func refresh():refreshes+=1
 func move_camera():pass

class Art:
 var textures={}
 var mapn=208

var failures=0
func check(ok,why):
 if not ok:printerr(why);failures+=1

func press(g,code,mod=0):
 var e=InputEventKey.new()
 e.keycode=code;e.pressed=true;e.ctrl_pressed=bool(mod&Keys.CTRL)
 e.shift_pressed=bool(mod&Keys.SHIFT);e.alt_pressed=bool(mod&Keys.ALT)
 g._unhandled_input(e)

func mouse(g,point,button=MOUSE_BUTTON_LEFT,down=true,alt=false):
 var e=InputEventMouseButton.new()
 e.position=point;e.button_index=button;e.pressed=down;e.alt_pressed=alt
 g._unhandled_input(e)

func redraw(g):
 g.hud.queue_redraw()
 await process_frame
 await process_frame

func click_region(g,action):
 for item in g.desk.regions:
  if item[1]==action:
   var pt=item[0].get_center()
   mouse(g,pt)
   mouse(g,pt,MOUSE_BUTTON_LEFT,false)
   return true
 return false

func normalized(value):
 return " ".join(str(value).split(" ",false))

func inspect_layout(g):
 var layout=g.desk.manual_layout()
 var sections=g.desk.manual_sections()
 var bounds=Rect2(Vector2.ZERO,g.size)
 check(bounds.encloses(layout.frame) and layout.frame.encloses(layout.body) and layout.frame.encloses(layout.footer),"Manual outside window "+str(g.size))
 var font=g.desk.FACE
 check(layout.groups.size()==sections.size() and layout.total>=sections.size(),"Manual lost sections")
 for section in sections.size():
  var expected=sections[section].rows
  var actual={}
  for page in layout.groups[section].pages:
   var h=0.
   for row in page:
    h+=row.height
    var title=row.title+(" …" if row.continued else "")
    check(Manual.measure(title,layout.title_width-6,font,Manual.LABEL_SIZE),"Title clipped "+title)
    for line in row.lines:
     check(Manual.measure(line,layout.text_width,font),"Body line clipped: "+line)
    if not actual.has(row.title):actual[row.title]=[]
    actual[row.title].append_array(row.lines)
   check(h<=layout.body.size.y+.01,"Page rows exceed actual body height")
  check(actual.size()==expected.size(),"Manual lost a row in "+sections[section].name)
  for entry in expected:
   check(actual.has(entry[0]) and " ".join(actual.get(entry[0],[]))==normalized(entry[1]),"Wrapped text lost content: "+entry[0])
  check(Manual.measure(sections[section].name,layout.tab_rects[section].size.x,font,14),"Tab name clipped")
 var status="Page %d / %d   •   Tabs, arrows, PgUp/PgDn or wheel   •   F1 / Esc closes"%[layout.total,layout.total]
 check(Manual.measure(status,layout.footer.size.x-244,font,13),"Footer text clipped")
 return layout

func _init():run.call_deferred()

func run():
 var g=Game.new()
 g.hud.free()
 g.hud=ManualCanvas.new()
 for child in [g.world,g.camera,g.ui,g.lens,g.dash,g.chart,g.hud]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.hud.desk=g.desk
 g.page="game";g.sound=false
 g.vis=Art.new()
 g.db={"types":{}}
 g.deck=Deck.new(g)
 g.session={"seat":0,"watch":false,"online":true,"players":[{"name":"Commander","civ":0},{"name":"Rival","civ":0}]}
 g.state={"win":-1,"dead":false,"tick":123,"producers":2}
 g.key_bindings=Keys.normalized({"hq":[KEY_Q,Keys.ALT],"idle":[KEY_V,Keys.ALT],"hero":[KEY_K,Keys.CTRL],"production":[KEY_J,Keys.ALT],"workforce":[KEY_L,Keys.CTRL]})
 # Real UI font wrapping, long configured chords, and actual CanvasItem draw.
 for size in [Vector2(1024,600),Vector2(1280,720),Vector2(1920,1080),Vector2(2560,1440)]:
  g.size=size
  if g.desk.page!="help":press(g,KEY_F1)
  check(g.desk.page=="help","F1 did not open manual")
  var layout=inspect_layout(g)
  var formation_rows=g.desk.manual_sections()[0].rows.filter(func(row):return row[0]=="FORMATIONS")
  check(formation_rows.size()==1,"F1 Controls lost the formation gesture row")
  if formation_rows.size()==1:
   var hint=str(formation_rows[0][1])
   for detail in ["own squad","multiple mobile units","Hold right-click on empty ground","selected unit to turn in place","farther for a wider line","back inward for more rows","Shift at press","Esc cancels","quick right-click"]:
    check(detail in hint,"F1 formation control missing "+detail)
  check("Shift+Alt+V" in g.desk.finding_help() and "Ctrl+Alt+J" in g.desk.production_help(),"Configured chords missing")
  for section in layout.groups.size():
   for subpage in layout.groups[section].pages.size():
    g.desk.manual_select(section,subpage)
    var before=g.hud.draws
    await redraw(g)
    check(g.hud.draws>before,"Actual CanvasItem didn't draw page")
    var regions=g.desk.regions
    check(regions.size()>=6,"Manual lost tabs or close button")
    for item in regions:check(layout.frame.encloses(item[0]),"Manual hit target outside frame")
    for a in regions.size():
     for b in range(a):check(not regions[a][0].intersects(regions[b][0]),"Manual hit targets overlap")
 # All victory variants remain complete after wrapping and use the live
 # remapped HQ family in objective-specific guidance.
 g.size=Vector2(1024,600)
 for victory in ["regicide","hill","wonder","defend","hq","time","prosperity","conquest","unknown"]:
  g.session.victory=victory
  var layout=inspect_layout(g)
  var row=layout.groups[3].pages[0][0]
  check(row.title=="VICTORY" and " ".join(row.lines)==normalized(g.desk.victory_help()),"Victory rule lost content for "+victory)
  if victory=="regicide":check("Ctrl+Alt+Q" in " ".join(row.lines),"Regicide manual retained stale objective key")
 var saved=g.key_bindings.duplicate(true)
 g.key_bindings=Keys.defaults()
 check("Ctrl+Alt+J" not in g.desk.production_help() and "Ctrl+F8" in g.desk.production_help(),"Default hint changed")
 inspect_layout(g)
 g.key_bindings=saved
 g.session.erase("victory")
 # An artificially small short page must paginate instead of clipping;
 # even a very long unbroken label is wrapped by the same real font.
 var font=g.desk.FACE
 var long_text=("Ordinary wrapped manual words. ").repeat(70)
 var synthetic=Manual.calculate(Vector2(700,400),[{"name":"Example","rows":[["LONG",long_text]]}],font)
 check(synthetic.total>1,"Height-aware pagination did not create continuation pages")
 var joined=[]
 for page in synthetic.groups[0].pages:
  var h=0.
  for row in page:
   h+=row.height
   joined.append_array(row.lines)
  check(h<=synthetic.body.size.y,"Continuation exceeded small body")
 check(" ".join(joined)==normalized(long_text),"Continuation pages lost content")
 var token="abcdefghijklmnopqrstuvwx".repeat(12)
 var parts=Manual.wrap_words(token,100,font)
 check("".join(parts)==token and parts.size()>1,"Long token wrapping lost text")
 for part in parts:check(Manual.measure(part,100,font),"Long token line exceeded column")
 # A resize before the next draw invalidates stale hit targets while
 # continuing to consume the click as a modal, never as a field order.
 g.desk.manual_select(0);await redraw(g)
 var old_close=Vector2.ZERO
 for item in g.desk.regions:
  if item[1]==["page","help"]:old_close=item[0].get_center()
 g.size=Vector2(1024,600)
 # If the preceding loop is already compact, force a distinct geometry.
 g.size=Vector2(1280,720)
 mouse(g,old_close)
 check(g.desk.page=="help" and g.desk.regions.is_empty(),"Resize left a stale manual click target")
 g.size=Vector2(1024,600);g.desk.manual_select(0);await redraw(g)
 check(click_region(g,["manual_tab",2]) and g.desk.manual_section==2,"Mouse category tab not routed")
 await redraw(g)
 press(g,KEY_HOME)
 check(g.desk.manual_section==0 and g.desk.manual_page==0,"Home did not select first page")
 await redraw(g)
 check(click_region(g,["manual_step",1]),"Next page button not active")
 check(g.desk.manual_section>0 or g.desk.manual_page>0,"Next page did not change")
 press(g,KEY_PAGEUP)
 check(g.desk.manual_section==0 and g.desk.manual_page==0,"PageUp did not go back")
 mouse(g,Vector2(500,300),MOUSE_BUTTON_WHEEL_DOWN)
 check(g.desk.manual_section>0 or g.desk.manual_page>0,"Mouse wheel didn't page")
 press(g,KEY_LEFT)
 check(g.desk.manual_section==0 and g.desk.manual_page==0,"Left didn't page back")
 press(g,KEY_END)
 var last=g.desk.manual_layout().groups
 check(g.desk.manual_section==last.size()-1 and g.desk.manual_page==last[-1].pages.size()-1,"End didn't reach last page")
 press(g,KEY_RIGHT)
 check(g.desk.manual_section==last.size()-1 and g.desk.manual_page==last[-1].pages.size()-1,"Navigation crossed end")
 await redraw(g)
 # Modal captures every unrelated key/click; no placement, chat, group
 # recall, dashboard action, ping, camera command or network order leaks.
 g.place="road";g.selected=[7];g.groups={KEY_1:[7]}
 press(g,KEY_ENTER);press(g,KEY_1);press(g,KEY_L,Keys.CTRL);press(g,KEY_X);press(g,KEY_F,Keys.CTRL);press(g,KEY_T,Keys.CTRL)
 mouse(g,Vector2(10,580),MOUSE_BUTTON_RIGHT,true,true)
 mouse(g,Vector2(15,70),MOUSE_BUTTON_LEFT,true)
 check(g.desk.page=="help" and not g.chatting and g.place=="road" and g.selected==[7] and g.writes.is_empty(),"Modal allowed an unrelated game action")
 check(click_region(g,["page","help"]) and g.desk.page=="" and not g.dragging and g.writes.is_empty(),"Close click/release leaked into game")
 press(g,KEY_F1)
 g.desk.manual_select(1);await redraw(g)
 check("Ctrl+F" in g.desk.finding_help() and str(g.desk.manual_sections()).contains("Ctrl+T"),"Combined manual lost finder or freight shortcut")
 check(click_region(g,["page","freight"]) and g.desk.page=="freight" and g.writes.is_empty(),"Manual freight access did not open private dashboard safely")
 press(g,KEY_ESCAPE)
 check(g.desk.page=="","Freight modal did not close")
 g.chatting=true
 press(g,KEY_F1)
 check(g.desk.page=="" and g.chatting,"F1 opened manual while typing in chat")
 g.chatting=false
 press(g,KEY_F1);press(g,KEY_ESCAPE)
 check(g.desk.page=="","Esc did not close manual")
 g.session.watch=true
 press(g,KEY_F1)
 check(g.desk.page=="help","Normal spectator could not open manual")
 press(g,KEY_F10)
 check(not g.watch.cinematic and g.desk.page=="help","Modal fell through to spectator camera action")
 press(g,KEY_F1)
 check(g.desk.page=="","F1 did not close spectator manual")
 press(g,KEY_F10)
 check(g.watch.cinematic,"Normal clean-view shortcut not restored")
 press(g,KEY_F1)
 check(g.desk.page=="","Clean view revealed hidden manual")
 check(g.writes.is_empty(),"Manual generated network orders")
 g.queue_free()
 await process_frame
 if not failures:print("Pass: responsive F1 manual, real font wrapping and pagination, actual CanvasItem pages at four display sizes, live custom chords, modal/tab/wheel/keyboard/spectator isolation")
 quit(int(failures>0))
