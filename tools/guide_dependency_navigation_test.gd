extends SceneTree
# Actual shared lobby/match Guide, native buttons and input, exact frozen
# catalogue; small fixture meshes make the same turntable entry testable
# without regenerating the unchanged model library or issuing orders.
const Inspector=preload("res://tools/guide_inspector_test.gd")
const Deck=preload("res://command.gd")
var failures=0
func check(ok,why):
 if not ok:printerr("DEPENDENCY NAV: "+why);failures+=1
func settle():
 for i in 4:await process_frame
func key(code,shift=false):
 for down in [true,false]:
  var e=InputEventKey.new();e.keycode=code;e.physical_keycode=code;e.pressed=down;e.shift_pressed=shift
  root.push_input(e,true)
func click(pt):
 var motion=InputEventMouseMotion.new();motion.position=pt;motion.global_position=pt
 root.push_input(motion,true)
 for down in [true,false]:
  var e=InputEventMouseButton.new();e.position=pt;e.global_position=pt;e.button_index=MOUSE_BUTTON_LEFT;e.pressed=down
  root.push_input(e,true)
func unit(id,k,seat=0,q=[]):
 var u=[id,k,seat,30.,32.,0.,0.,100,100,0,0.,0,false,false,0,"idle",-1,[],q]
 u.resize(37);u[36]=0
 return u
func make_game():
 var g=Inspector.Game.new()
 for child in [g.world,g.camera,g.hud,g.lens,g.ui,g.dash,g.chart]:g.add_child(child)
 root.add_child(g)
 if is_instance_valid(g.civ_files):g.civ_files.free()
 g.vis=Inspector.Art.new()
 g.db=JSON.parse_string(FileAccess.get_file_as_string("res://data/atlas.json"))
 g.session={"stress":false,"watch":false,"seat":0,"online":false,"players":[{"civ":0},{"civ":1}]}
 g.state={"stock":[1000,1000,1000,1000,1000],"used":1,"pending":0,"cap":10,"tick":7,"flow":0,"breaks":[],"finances":{"gain":{},"rate":0,"housing":0},"pause":true,"speed":1,"tech":{},"locks":{},"era":2,"dead":false,"win":-1}
 g.units={2:unit(2,"hq"),10:unit(10,"farm",0,[["agricultureIII",130]]),11:unit(11,"farm",1)}
 g.selected=[2]
 g.deck=Deck.new(g)
 return g
func card_rect(a):
 if a.hover_group==null or not a.hover_group.cells.has(a.selected_key):return Rect2()
 var r=a.hover_group.cells[a.selected_key]
 r.position+=a.hover_group.node.global_position
 return r
func card_in_view(a):
 var r=card_rect(a)
 return r.size.x>0 and a.scroll.get_global_rect().grow(2).encloses(r)
func filtered_study(a):
 a.filter_picker.select(2);a.filter_picker.item_selected.emit(2)
 a.era_picker.select(3);a.era_picker.item_selected.emit(3)
 a.search.text="precision farming";a.search.text_changed.emit(a.search.text)
 await settle()
 a.search.grab_focus();key(KEY_ENTER);await settle()
 check(a.pinned and a.selected_key=="agricultureIII" and a.visible_keys==["agricultureIII"],"Actual filtered Precision Farming not pinned")
 check(a.dependency_buttons.size()==3 and a.dependency_buttons.has("avi") and a.dependency_buttons.has("farm") and a.dependency_buttons.has("agricultureII"),"Missing real visible civilian prerequisite targets")
 check(a.detail_fields.requires.text.contains(a.title("agricultureII")) and not a.detail_fields.requires.visible and a.dependency_list.visible,"Prerequisite text not preserved by native link controls")
func click_link(a,target):
 var b=a.dependency_buttons.get(target)
 check(is_instance_valid(b),"Missing dependency button "+target)
 if not is_instance_valid(b):return false
 a.detail_scroll.ensure_control_visible(b);await settle()
 check(a.detail_scroll.get_global_rect().grow(2).encloses(b.get_global_rect()),"Dependency button cannot be reached in inspector")
 click(b.get_global_rect().get_center());await settle()
 return true
func snapshot(a):
 return [a.selected_nation,a.search.text,a.filter_picker.selected,a.era_picker.selected,a.selected_key,a.selected_site,a.scroll.scroll_horizontal,a.detail_scroll.scroll_vertical]
func same_view(a,prior):
 var current=snapshot(a)
 return current.slice(0,6)==prior.slice(0,6) and absf(current[6]-prior[6])<=1 and absf(current[7]-prior[7])<=1
func visible_target(a,target):
 check(a.selected_key==target and a.pinned and card_in_view(a),"Actual target card not pinned and visible: "+target+" rect "+str(card_rect(a)))
 check(a.back_entry.visible and a.trail.size()>0,"Navigation lost explicit Back trail")
func check_links(g,a):
 await filtered_study(a)
 for target in ["avi","agricultureII","farm"]:
  var b=a.dependency_buttons.get(target)
  if not b:return
  a.detail_scroll.ensure_control_visible(b);await settle()
  if target=="avi":
   b.grab_focus()
   key(KEY_TAB);await settle()
   check(root.gui_get_focus_owner()==a.dependency_buttons.farm,"Native Tab did not reach the next prerequisite")
   key(KEY_TAB,true);await settle()
   check(root.gui_get_focus_owner()==b,"Native Shift+Tab did not return to the epoch prerequisite")
  var prior=snapshot(a)
  if target=="avi":key(KEY_ENTER);await settle()
  elif not await click_link(a,target):return
  visible_target(a,target)
  check(a.search.text=="" and a.filter_picker.selected==0 and a.era_picker.selected==0 and a.selected_nation==prior[0],"Hidden target failed to broaden only filters, not nation")
  check(a.trail.size()==1,"Unexpected history stack growth")
  # Follow a real second prerequisite, then traverse both Back levels.
  if target=="avi":
   var previous=a.dependency_buttons.get("ind")
   if previous:
    a.detail_scroll.ensure_control_visible(previous);await settle()
    var intermediate=snapshot(a)
    if await click_link(a,"ind"):
     visible_target(a,"ind")
     check(a.trail.size()==2,"Second dependency hop lost the first history entry")
     key(KEY_ENTER);await settle()
     check(same_view(a,intermediate) and a.trail.size()==1 and root.gui_get_focus_owner()==a.dependency_buttons.ind,"First Back did not restore previous linked card and keyboard focus")
     a.back_entry.grab_focus()
  # Actual native keyboard activation of the focused Back button.
  check(root.gui_get_focus_owner()==a.back_entry,"Keyboard link navigation did not hand off focus to Back")
  key(KEY_ENTER);await settle()
  check(same_view(a,prior) and a.pinned and a.trail.is_empty() and not a.back_entry.visible,"Back did not restore exact preceding catalogue view for "+target+" current "+str(snapshot(a))+" vs "+str(prior))
  check(a.dependency_buttons.has(target),"Previous study controls not restored")
 # Unrepresented key remains the original plain label, never an action.
 # Simulate a missing catalogue entry; the actual source requirement is unchanged.
 a.catalogue_keys.erase("avi");a.dependency_signature=[];a.refresh_details();await settle()
 check(not a.dependency_buttons.has("avi") and a.dependency_list.get_children().any(func(child):return child is Label and child.text=="Epoch · "+str(a.db.ages[2])),"Unrepresented prerequisite fabricated a jump")
 a.rebuild_catalogue_keys();a.dependency_signature=[];a.refresh_details();await settle()
 # Full unfiltered horizontal tree: center the actual target across branches.
 a.reset_filters();await settle()
 var col=a.group_for_entry("agricultureIII","farm")
 if not col:check(false,"Full atlas omitted Precision Farming");return
 a.scroll.scroll_horizontal=int(col.node.position.x+col.cells.agricultureIII.get_center().x-a.scroll.size.x*.5)
 await settle()
 click(col.node.global_position+col.cells.agricultureIII.get_center());await settle()
 check(a.pinned and a.selected_key=="agricultureIII","Native full tree card click did not pin")
 var link=a.dependency_buttons.get("avi")
 if not link:return
 a.detail_scroll.ensure_control_visible(link);await settle()
 var full=snapshot(a)
 if await click_link(a,"avi"):
  visible_target(a,"avi")
  check(a.search.text==full[1] and a.filter_picker.selected==full[2] and a.era_picker.selected==full[3],"Visible target unnecessarily changed filters")
  click(a.back_entry.get_global_rect().get_center());await settle()
  check(same_view(a,full),"Mouse Back did not restore original full-tree horizontal scroll")
 # Changing actual nation clears trail. Its static typed search stays valid.
 if await click_link(a,"agricultureII"):
  var nation=(a.selected_nation+1)%g.db.nations.size()
  a.picker.select(nation);a.picker.item_selected.emit(nation);await settle()
  check(a.trail.is_empty() and not a.back_entry.visible,"Nation switch retained previous context trail")
  a.picker.select(0);a.picker.item_selected.emit(0);await settle()
func run():
 var g=make_game()
 for res in [Vector2i(1024,600),Vector2i(1600,900),Vector2i(1920,1080)]:
  root.content_scale_size=res;root.size=res;g.size=Vector2(res)
  g.page="lobby";g.deck.layout();g.open_guide(0);await settle()
  var a=g.guide
  check(is_instance_valid(a) and not a.match_tree,"Actual lobby atlas not open")
  if not is_instance_valid(a):continue
  await check_links(g,a)
  key(KEY_ESCAPE);await settle()
  g.page="game";g.deck.layout();key(KEY_F2);await settle()
  a=g.guide
  check(is_instance_valid(a) and a.match_tree,"Actual match F2 atlas not open")
  if not is_instance_valid(a):continue
  await check_links(g,a)
  # Read-only Watch can still follow static dependencies during an
  # asynchronous report transition, without any live quote/Locate.
  g.session.watch=true;g.state.researchSeat=1;a._process(0.)
  await filtered_study(a)
  if await click_link(a,"avi"):
   visible_target(a,"avi")
   check(not a.live() and a.active_id==0 and not a.locate.visible and a.detail_fields.context.text.contains("catalogue"),"Pending Watch dependency navigation exposed unverified live state")
   g.session.seat=1;g.deck.layout();a._process(0.)
   await settle()
   check(a.trail.is_empty() and not a.back_entry.visible,"Followed seat context retained old navigation trail")
  g.session.watch=false;g.session.seat=0;g.state.erase("researchSeat");g.deck.layout()
  key(KEY_ESCAPE);await settle()
  check(g.sent.is_empty() and g.selected==[2] and not g.chatting,"Read-only dependency navigation issued commands")
 g.queue_free();await process_frame
 if failures:printerr(failures," dependency navigation failures");quit(1)
 else:print("Pass: actual native lobby and match civilian prerequisite jumps, hidden filters, full horizontal card centering, native keyboard links, multi-hop keyboard/mouse Back, exact view restoration, Watch and context isolation at 1024/1600/1920");quit()
func _init():run.call_deferred()
