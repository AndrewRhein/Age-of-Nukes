extends CanvasLayer
# One atlas for setup, online lobbies and live matches. The graph is read only.
const Turntable=preload("res://tech_turntable.gd")
const Deck=preload("res://command.gd")
const Nation=preload("res://nation.gd")
const TITLE=preload("res://ui/LiberationSerif-Bold.ttf")
const BODY=preload("res://ui/OpenSans-Regular.ttf")
const SEMI=preload("res://ui/OpenSans-Semibold.ttf")
const GOLD=Color("edc783")
const PALE=Color("fff0cd")
const INK=Color("19282b")
const DEEP=Color("101f25")
const SILT=Color("afbdba")
const BORDER=Color("94754b")
const PAPER=Color("ead5ad")
const COLORS=[Color("984a30"),Color("245c76"),Color("426249"),Color("654676")]
const FILTERS=["All entries","Units","Research","National exclusives","Buildings"]
const CIVILIAN_LINK_ROLES=["worker","trade","fishing","cargo","ind","avi","tools"]
const TRAIL_LIMIT=12
const SECTIONS={
 "Command":["hq","townCenter"],
 "Infantry":["camp","academy"],
 "Armor":["mill","works","garage"],
 "Air":["airport","heliport"],
 "Navy":["port","shipyard"],
 "Science":["armory","university"],
 "Economy":["market","farm","lumber","mine","refinery"],
 "Defense":["fort"],
 "Buildings":[]}
var host
var match_tree=false
var db
var selected_nation=0
var scroll=ScrollContainer.new()
var columns=HBoxContainer.new()
var picker=OptionButton.new()
var search=LineEdit.new()
var era_picker=OptionButton.new()
var filter_picker=OptionButton.new()
var prev=Button.new()
var next=Button.new()
var summary=Label.new()
var doctrine=Label.new()
var empty=Label.new()
var visible_keys:Array=[]
var sidebar=Control.new()
var stage=Turntable.new()
# Reserve the turntable above a real scrollable inspector: the compact
# display must never silently drop the final stat, prerequisite or note.
var detail_scroll=ScrollContainer.new()
var detail_list=VBoxContainer.new()
var detail_fields={}
var detail_headings={}
var detail_footer=Label.new()
var dependency_list=VBoxContainer.new()
var dependency_buttons={}
var dependency_signature=[]
var catalogue_keys={}
var back_entry=Button.new()
var trail=[]
var trail_scope=[]
var travel_serial=0
var last_live_context=[]
var last_live_era=-1
var opened_page=""
var strip=Control.new()
var page=Control.new()
var jumps={}
var groups=[]
var art_cache={}
var art_scope=[]
var tags={}
var built={}
var queued={}
var selected_key=""
var selected_site=""
var pinned=false
var active_section=""
var pitch=109.
var tile_h=77.
var band=190.
var band_count=3
var live_clock=0.
var noise=NoiseTexture2D.new()
var close_btn=Button.new()
var reset=Button.new()
var research=Button.new()
var nation=Button.new()
var locate=Button.new()
var unpin=Button.new()
var nav={}
var small=false
var active_id=0
var hover_group=null
var drag_at=null
var drag_scroll=0
var theme_font=ThemeDB.fallback_font

func watched_report_pending():
 return host!=null and host.page=="game" and not host.state.is_empty() and not Nation.ready(host.deck)

func live():
 if host==null or host.page!="game" or not host.state or watched_report_pending():return false
 var seat=int(host.session.get("seat",-1))
 var players=host.session.get("players",[])
 if seat<0 or seat>=players.size():return false
 # Never show one seat's live data beneath another nation's header, even
 # while the followed seat/layout is changing during a replay.
 return selected_nation==int(players[seat].civ) and selected_nation==host.deck.faction

func live_context():
 if not host or host.page!="game" or not host.state:return []
 return [live(),int(host.session.get("seat",-1)),host.deck.faction,host.watch.on(),watched_report_pending()]

# Input or paint can run before the next process frame. Cached tags, queues
# and sites belong only to the exact live context that populated them.
func live_fields_ready():
 return live() and last_live_context==live_context()

func details_label(parent,font,pts,tint):
 var label=Label.new()
 label.mouse_filter=Control.MOUSE_FILTER_IGNORE
 label.add_theme_font_override("font",font)
 label.add_theme_font_size_override("font_size",pts)
 label.add_theme_color_override("font_color",tint)
 label.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 label.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 parent.add_child(label)
 return label

func make_inspector():
 sidebar.add_child(detail_scroll)
 detail_scroll.mouse_filter=Control.MOUSE_FILTER_STOP
 detail_scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
 detail_scroll.vertical_scroll_mode=ScrollContainer.SCROLL_MODE_AUTO
 detail_scroll.focus_mode=Control.FOCUS_CLICK
 detail_scroll.tooltip_text="Scroll to read the complete catalogue. Pin a card to keep it open."
 detail_scroll.add_child(detail_list)
 detail_list.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 detail_list.add_theme_constant_override("separation",5)
 detail_list.add_child(back_entry)
 style_dependency(back_entry)
 back_entry.pressed.connect(return_to_entry)
 back_entry.hide()
 for pair in [["overview","National doctrine"],["legend","Card key"],["context","Availability"],["cost","Resource cost"],["stats","Game statistics"],["requires","Prerequisites"],["desc","Description"]]:
  var heading=details_label(detail_list,SEMI,12,GOLD)
  heading.text=pair[1]
  detail_headings[pair[0]]=heading
  detail_fields[pair[0]]=details_label(detail_list,BODY,14,PALE)
  if pair[0]=="requires":
   detail_list.add_child(dependency_list)
   dependency_list.size_flags_horizontal=Control.SIZE_EXPAND_FILL
   dependency_list.add_theme_constant_override("separation",4)
   dependency_list.hide()
 sidebar.add_child(detail_footer)
 detail_footer.mouse_filter=Control.MOUSE_FILTER_IGNORE
 detail_footer.add_theme_font_override("font",SEMI)
 detail_footer.add_theme_font_size_override("font_size",12)
 detail_footer.add_theme_color_override("font_color",SILT)
 detail_footer.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER

func arrange_inspector():
 var w=sidebar.size.x
 var h=sidebar.size.y
 var model_height=clampf(h*(.28 if small else .32),98.,226.)
 rect(stage,13,65,w-26,model_height)
 var top=85. if selected_key=="" else stage.position.y+stage.size.y+9.
 rect(detail_scroll,14,top,w-28,maxf(24.,h-top-65.))
 for field in detail_fields.values():field.add_theme_font_size_override("font_size",13 if small else 15)
 back_entry.add_theme_font_size_override("font_size",12 if small else 14)
 for b in dependency_buttons.values():b.add_theme_font_size_override("font_size",12 if small else 14)
 for child in dependency_list.get_children():
  if child is Label:child.add_theme_font_size_override("font_size",13 if small else 15)
 rect(detail_footer,13,h-22,w-26,19)
 rect(locate,14,sidebar.position.y+h-59,w-28,30)

func inspect_first_match(_text=""):
 if visible_keys.is_empty() or groups.is_empty():return
 var col=groups[0]
 clear_trail()
 pinned=true
 inspect(str(col.keys[0]),col)
 unpin.show()
 scroll.scroll_horizontal=int(col.node.position.x)
 search.release_focus()
 refresh_details()

func style(bg,edge):
 var box=StyleBoxFlat.new()
 box.bg_color=bg
 box.set_border_width_all(1)
 box.border_color=edge
 box.set_corner_radius_all(3)
 box.content_margin_left=9
 box.content_margin_right=9
 box.content_margin_top=4
 box.content_margin_bottom=4
 return box

func control(node):
 page.add_child(node)
 node.add_theme_font_size_override("font_size",14)
 node.add_theme_color_override("font_color",PALE)
 node.add_theme_color_override("font_hover_color",Color.WHITE)
 node.add_theme_stylebox_override("normal",style(Color("1d323a"),Color("50616a")))
 node.add_theme_stylebox_override("hover",style(Color("34515a"),GOLD))
 node.add_theme_stylebox_override("pressed",style(Color("314a51"),GOLD))
 node.add_theme_stylebox_override("focus",style(Color.TRANSPARENT,GOLD))
 if node is OptionButton:
  node.fit_to_longest_item=false
  node.clip_text=true
 return node

func btn(node,title,action):
 control(node)
 node.text=title
 node.pressed.connect(action)
 return node

func rect(n,x,y,w,h):
 n.position=Vector2(x,y)
 n.size=Vector2(w,h)

func open(data,civ):
 db=data
 opened_page=str(host.page) if host else ""
 layer=60
 add_child(page)
 page.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
 page.draw.connect(background)
 var grain=FastNoiseLite.new()
 grain.frequency=.14
 grain.fractal_octaves=5
 noise.noise=grain
 noise.seamless=true
 noise.changed.connect(func():page.queue_redraw())
 control(picker)
 for n in db.nations:picker.add_item(n[0])
 picker.item_selected.connect(show_nation)
 control(search)
 search.placeholder_text="Search the tree    Ctrl+F"
 search.clear_button_enabled=true
 search.text_changed.connect(func(_t):refresh())
 search.text_submitted.connect(inspect_first_match)
 control(era_picker)
 era_picker.add_item("All eras")
 for era in db.ages:era_picker.add_item(era)
 era_picker.item_selected.connect(func(_i):refresh())
 control(filter_picker)
 for f in FILTERS:filter_picker.add_item(f)
 filter_picker.item_selected.connect(func(_i):refresh())
 btn(reset,"Reset",reset_filters)
 btn(close_btn,"Close   ×",dismiss)
 for data_node in [summary,doctrine]:
  page.add_child(data_node)
  data_node.hide()
 if not match_tree:
  research.free()
  nation.free()
 page.add_child(sidebar)
 sidebar.draw.connect(draw_sidebar)
 sidebar.add_child(stage)
 make_inspector()
 page.add_child(strip)
 strip.draw.connect(draw_eras)
 page.add_child(scroll)
 scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_SHOW_ALWAYS
 scroll.vertical_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
 scroll.add_child(columns)
 columns.add_theme_constant_override("separation",0)
 scroll.get_h_scroll_bar().value_changed.connect(func(_v):update_navigation())
 scroll.get_h_scroll_bar().changed.connect(update_navigation)
 columns.sort_children.connect(update_navigation.call_deferred)
 page.add_child(empty)
 empty.text="No matching entries. Try another nation or reset the filters."
 empty.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
 empty.add_theme_color_override("font_color",INK)
 for section in SECTIONS:
  nav[section]=btn(Button.new(),section,jump.bind(section))
 btn(prev,"‹",move_page.bind(-1))
 btn(next,"›",move_page.bind(1))
 btn(unpin,"Unpin",release_pin)
 btn(locate,"Locate building",locate_site)
 if match_tree:
  btn(research,"Research guide",switch_mode.bind(true))
  btn(nation,"Nation",switch_mode.bind(false))
 page.resized.connect(arrange)
 arrange()
 show_nation(civ)

func arrange():
 var w=page.size.x
 var h=page.size.y
 if w<700 or h<400:return
 small=w<1150 or h<650
 var side=clampf(round(w*.235),238.,358.)
 var eras=72. if small else 89.
 var head=98.
 var foot=42.
 var right=w-14.
 var left=side+eras
 rect(picker,14,56,side-28,32)
 var x=side+12
 rect(close_btn,right-91,10,91,34)
 rect(reset,right-172,10,73,34)
 rect(filter_picker,right-354,10,174,34)
 rect(era_picker,right-502,10,140,34)
 rect(search,x,10,maxf(132.,right-510-x),34)
 var gap=(right-x+4.)/nav.size()
 var i=0
 for key in nav:
  var b=nav[key]
  b.add_theme_font_size_override("font_size",12 if gap<92 else 14)
  rect(b,x+i*gap,56,gap-4,32)
  i+=1
 rect(sidebar,0,head,side,h-head-foot)
 rect(strip,side,head,eras,h-head-foot)
 rect(scroll,left,head,w-left,h-head-foot)
 rect(empty,left,head+68,w-left,64)
 rect(prev,w-104,h-36,42,30)
 rect(next,w-56,h-36,42,30)
 rect(unpin,side-80,head+5,70,26)
 if match_tree:
  rect(research,12,h-36,side-107,30)
  rect(nation,side-89,h-36,77,30)
 arrange_inspector()
 band_count=1 if era_picker.selected>0 else 3
 var available=scroll.size.y-maxf(14.,scroll.get_h_scroll_bar().get_combined_minimum_size().y)
 band=available/band_count
 tile_h=clampf(floor((available/3.-30.)*.5),45.,105.)
 pitch=clampf(round(tile_h*1.37),92.,154.)
 var span=0.
 for col in groups:
  resize_group(col)
  span+=col.node.custom_minimum_size.x
 # A nation swap can rebuild the same width in one frame. Invalidate the
 # scroll range even when the HBox ends up at its previous size.
 columns.custom_minimum_size=Vector2(span,floor(available))
 scroll.queue_sort.call_deferred()
 page.queue_redraw()
 strip.queue_redraw()
 sidebar.queue_redraw()
 update_navigation.call_deferred()

func dismiss():
 if is_queued_for_deletion():return
 if match_tree and host.deck.tree_open:host.deck.toggle_tree()
 queue_free()

func switch_mode(to_research):
 match_tree=false
 queue_free()
 if to_research:host.deck.open_research_browser()
 else:host.deck.open_branch(host.deck.NATION)

func locate_site():
 # Revalidate the actual current own site, not a sticky cached id from
 # the last frame: a replay/seat change or demolition may invalidate it.
 sync_live()
 if not active_id or not live() or host.watch.on():return
 var row=host.units.get(active_id)
 if not row or not host.own(row) or float(row[7])<=0 or int(row[9])>0:return
 dismiss()
 host.deck.focus_id(active_id)

func reset_filters():
 search.text=""
 era_picker.select(0)
 filter_picker.select(0)
 refresh()

func show_nation(civ):
 selected_nation=clampi(civ,0,db.nations.size()-1)
 picker.select(selected_nation)
 var profile=db.get("doctrines",[])
 var national=profile[selected_nation] if selected_nation<profile.size() else {}
 doctrine.text=national.get("title",db.nations[selected_nation][0])
 doctrine.tooltip_text="\n".join(national.get("text",[]))
 art_cache.clear()
 rebuild_catalogue_keys()
 refresh()

func name_for(d,civ):
 return Deck.civic_center_label(d.get("k",""),d.names[civ] if d.has("names") and civ<d.names.size() else d.name)

func title(k):
 return name_for(db.types[k],selected_nation)

func spec(k):
 var d=db.types[k]
 return d.merged(d.get("national",{}).get(str(selected_nation),{}),true)

func is_unique(d):
 return db.types.get(d.get("line",""),d).has("only_for")

func offered(d,civ):
 if Deck.construction_retired(d.get("k","")):return false
 var base=db.types.get(d.get("line",""),d)
 return not base.has("only_for") or base.only_for.any(func(n):return int(n)==civ)

func matches_entry(d,site,civ):
 if not offered(d,civ) or d.get("transient",false):return false
 if era_picker.selected>0 and int(d.get("age",0))!=era_picker.selected-1:return false
 var tech=d.get("tech",false)
 var building=d.get("b",false)
 match filter_picker.selected:
  1:
   if tech or building:return false
  2:
   if not tech:return false
  3:
   if not is_unique(d):return false
  4:
   if not building:return false
 var kinds=[d.get("k",""),site.get("k","")]
 var aliases=" town centre civic center civic centre" if kinds.has("hq") or kinds.has("townCenter") else ""
 if kinds.has("hq"):aliases+=" capital headquarters"
 var full=(name_for(d,civ)+" "+d.name+" "+name_for(site,civ)+" "+d.get("desc","")+" "+d.get("category","")+aliases).to_lower()
 for word in search.text.to_lower().split(" ",false):
  if not full.contains(word):return false
 return true

func products(k):
 var out=spec(k).get("train",[]).duplicate()
 for key in ["ind","avi","invoker","prophet"]:
  if db.types.has(key) and db.types[key].get("facility","")==k and key not in out:out.append(key)
 return out

func refresh(keep_trail=false):
 if not db:return
 if not keep_trail:clear_trail()
 pinned=false
 hover_group=null
 selected_key=""
 selected_site=""
 stage.clear()
 detail_scroll.scroll_vertical=0
 unpin.hide()
 locate.hide()
 for child in columns.get_children():
  columns.remove_child(child)
  child.queue_free()
 groups.clear()
 jumps.clear()
 visible_keys.clear()
 scroll.get_h_scroll_bar().value=0
 scroll.scroll_horizontal=0
 var done={}
 for section in SECTIONS:
  for k in SECTIONS[section]:
   if not db.types.has(k):continue
   done[k]=true
   add_site(section,k)
 # Group non-production buildings by purpose without filling the display
 # with empty columns. Each one retains its real construction era.
 var facilities={}
 for k in db.types:
  var d=db.types[k]
  if not d.get("b",false) or done.has(k):continue
  if products(k):
   add_site("Buildings",k)
  elif matches_entry(d,d,selected_nation):
   var category=d.get("category","Other")
   if not facilities.has(category):facilities[category]=[]
   facilities[category].append(k)
 for group in facilities:add_group("Buildings","",facilities[group],group)
 summary.text="%d entries"%visible_keys.size()
 empty.visible=visible_keys.is_empty()
 scroll.visible=not empty.visible
 for key in nav:nav[key].disabled=not jumps.has(key)
 sync_live()
 arrange()

func add_site(section,k):
 var site=db.types[k]
 if not offered(site,selected_nation):return
 var keys=[]
 if matches_entry(site,site,selected_nation):keys.append(k)
 for child in products(k):
  if db.types.has(child) and matches_entry(db.types[child],site,selected_nation) and child not in keys:keys.append(child)
 if keys:add_group(section,k,keys,title(k))

func add_group(section,site,keys,caption):
 var node=Control.new()
 node.mouse_filter=Control.MOUSE_FILTER_PASS
 node.clip_contents=true
 var col={"node":node,"section":section,"keys":keys,"site":site,"caption":caption,"cells":{},"lanes":0,"parents":{}}
 if not jumps.has(section):jumps[section]=node
 groups.append(col)
 columns.add_child(node)
 node.draw.connect(draw_group.bind(col))
 node.gui_input.connect(point.bind(col))
 node.mouse_exited.connect(leave_group.bind(col))
 var slots={}
 var counts=[0,0,0]
 for k in keys:
  visible_keys.append(k)
  var d=db.types[k]
  var age=int(d.get("age",0))
  var parent=d.get("study","")
  if d.has("line"):
   var prior=d.line+"Tier2"
   parent=prior if age==2 and prior in keys else d.line
  if k=="avi":parent="ind"
  if parent not in keys:parent=site
  if k!=site and parent and parent in keys:col.parents[k]=parent
  if not site:
   slots[k]=counts[age]/2
   counts[age]+=1
   col.lanes=maxi(col.lanes,ceili(counts[age]*.5))
  elif k!=site:
   var index=slots.get(parent,-1)
   if index>=0:
    for key in slots:
     if slots[key]==index and int(db.types[key].age)==age:index=-1;break
   if index<0:
    index=col.lanes
    col.lanes+=1
   slots[k]=index
 col.lanes=maxi(col.lanes,1)
 col.slots=slots

func resize_group(col):
 var width=col.lanes*pitch+22.
 col.node.custom_minimum_size=Vector2(width,floor(band*band_count))
 col.cells.clear()
 var counts=[0,0,0]
 for k in col.keys:
  var age=int(db.types[k].get("age",0))
  var y=(0 if band_count==1 else age)*band
  var cx=width*.5 if k==col.site else 11.+(col.slots[k]+.5)*pitch
  var high=k==col.site
  if not col.site:
   high=counts[age]%2==0
   counts[age]+=1
  y+=band*.5+(-tile_h-8 if high else 8)
  col.cells[k]=Rect2(round(cx-pitch*.5+4),round(y),pitch-8,tile_h)
 col.node.queue_redraw()

func jump(key):
 if jumps.has(key):scroll.scroll_horizontal=int(jumps[key].position.x)

func move_page(dir):
 scroll.scroll_horizontal+=int(dir*maxf(pitch,scroll.size.x-pitch))

func update_navigation():
 var bar=scroll.get_h_scroll_bar()
 var limit=maxf(0.,columns.get_combined_minimum_size().x-scroll.size.x)
 prev.disabled=empty.visible or bar.value<=.5
 next.disabled=empty.visible or bar.value>=limit-.5
 var key=""
 for section in jumps:
  if jumps[section].position.x<=bar.value+16:key=section
 if key!=active_section:
  active_section=key
  for n in nav:
   nav[n].add_theme_stylebox_override("normal",style(Color("77532c"),GOLD) if n==key else style(Color("1d323a"),Color("50616a")))

func sync_live():
 validate_trail()
 var prior_built=built
 var prior_queued=queued
 var prior_tags=tags
 var context=live_context()
 var context_changed=context!=last_live_context
 last_live_context=context
 var era=int(host.state.era) if live() else -1
 built={}
 queued={}
 tags={}
 if live():
  # This modal needs only completed own facilities and queued studies.
  # The current row dictionary is authoritative, including same-tick
  # corrections; do not trust the last draw's cached selection rows.
  for u in host.units.values():
   if not host.own(u) or int(u[9])>0 or float(u[7])<=0 or not db.types.get(u[1],{}).get("b",false):continue
   var id=int(u[0])
   if not built.has(u[1]) or id<int(built[u[1]]):built[u[1]]=id
   for task in u[18]:
    if not queued.has(task[0]) or id<int(queued[task[0]]):queued[task[0]]=id
  for k in visible_keys:tags[k]=host.deck.tree_state(k,built,queued)
 if context_changed:
  art_cache.clear()
  refresh_preview()
 if context_changed or prior_tags!=tags or prior_built!=built or prior_queued!=queued:
  for col in groups:col.node.queue_redraw()
  sidebar.queue_redraw()
 if last_live_era!=era or context_changed:strip.queue_redraw()
 last_live_era=era
 refresh_details()

func _process(dt):
 if not host:return
 if opened_page=="game" and (host.page!="game" or host.over() or match_tree and not host.deck.tree_open):
  dismiss()
  return
 if host.page!="game":return
 live_clock+=dt
 # Seat changes or replay corrections can arrive at the same simulation
 # tick. The status panel is small; sync its live fields even when paused.
 if live_context()!=last_live_context or live_clock>.25:
  live_clock=0.
  sync_live()

func point(e,col):
 if not e is InputEventMouse:return
 var key=""
 for k in col.cells:
  if col.cells[k].has_point(e.position):
   key=k
   break
 if e is InputEventMouseMotion:
  if not pinned and drag_at==null:inspect(key,col)
 elif e is InputEventMouseButton and e.button_index==MOUSE_BUTTON_LEFT and e.pressed:
  if key=="" or pinned and key==selected_key and col==hover_group:
   release_pin()
   return
  clear_trail()
  pinned=true
  inspect(key,col)
  unpin.show()
  refresh_details()
  sidebar.queue_redraw()

func leave_group(col):
 if not pinned and hover_group==col:inspect("",null)

func release_pin():
 clear_trail()
 pinned=false
 unpin.hide()
 inspect("",null)

func inspect(k,col):
 if live_context()!=last_live_context:sync_live()
 if selected_key==k and hover_group==col:
  refresh_details()
  return
 if hover_group: hover_group.node.queue_redraw()
 selected_key=k
 hover_group=col
 selected_site=col.site if col else ""
 if col:col.node.queue_redraw()
 detail_scroll.scroll_vertical=0
 arrange_inspector()
 refresh_preview()
 refresh_details()
 sidebar.queue_redraw()

func refresh_preview():
 if selected_key and host:
  var d=db.types[selected_key]
  var role=d.get("line",selected_site if d.get("tech",false) else selected_key)
  stage.show_role(host.vis,role,selected_nation,int(host.session.seat) if live() else -1)
 else:stage.clear()

func _input(e):
 if live_context()!=last_live_context:sync_live()
 if e is InputEventKey and e.pressed:
  if e.keycode==KEY_ESCAPE or e.keycode==KEY_F2:
   get_viewport().set_input_as_handled()
   dismiss()
  elif e.keycode==KEY_F and (e.ctrl_pressed or e.meta_pressed) and not e.alt_pressed:
   get_viewport().set_input_as_handled()
   search.grab_focus()
   search.select_all()
  elif e.keycode==KEY_F5 and match_tree:
   get_viewport().set_input_as_handled()
   switch_mode(false)
  elif not search.has_focus() and e.keycode in [KEY_LEFT,KEY_RIGHT,KEY_HOME,KEY_END]:
   get_viewport().set_input_as_handled()
   match e.keycode:
    KEY_LEFT:scroll.scroll_horizontal-=int(pitch)
    KEY_RIGHT:scroll.scroll_horizontal+=int(pitch)
    KEY_HOME:scroll.scroll_horizontal=0
    KEY_END:scroll.scroll_horizontal=int(scroll.get_h_scroll_bar().max_value)
 if e is InputEventMouseButton:
  if e.button_index==MOUSE_BUTTON_MIDDLE:
   if e.pressed and scroll.get_global_rect().has_point(e.position):
    drag_at=e.position
    drag_scroll=scroll.scroll_horizontal
   elif not e.pressed:drag_at=null
  if e.pressed and e.button_index==MOUSE_BUTTON_RIGHT:
   get_viewport().set_input_as_handled()
   if pinned:release_pin()
   else:dismiss()
  if e.pressed and e.button_index in [MOUSE_BUTTON_WHEEL_DOWN,MOUSE_BUTTON_WHEEL_UP] and scroll.get_global_rect().has_point(e.position):
   get_viewport().set_input_as_handled()
   if not pinned:release_pin()
   scroll.scroll_horizontal+=roundi((1 if e.button_index==MOUSE_BUTTON_WHEEL_DOWN else -1)*pitch*1.6*(e.factor if e.factor>0 else 1.))
 if e is InputEventMouseMotion and drag_at!=null:
  scroll.scroll_horizontal=roundi(drag_scroll+drag_at.x-e.position.x)

func line(h,t,x,y,w,fs,c,align=HORIZONTAL_ALIGNMENT_LEFT,font=theme_font):
 var msg=str(t)
 var pts=fs
 while pts>10 and font.get_string_size(msg,HORIZONTAL_ALIGNMENT_LEFT,-1,pts).x>w:pts-=1
 h.draw_string(font,Vector2(x,y),msg,align,w,pts,c)

func mid(h,t,x,y,w,fs,c,font=theme_font):
 line(h,t,x,y,w,fs,c,HORIZONTAL_ALIGNMENT_CENTER,font)


func background():
 var h=page
 var w=h.size.x
 var ht=h.size.y
 h.draw_rect(Rect2(0,0,w,ht),DEEP)
 var chart=Rect2(0,98,w,ht-140)
 h.draw_rect(chart,PAPER)
 h.draw_texture_rect(noise,chart,true,Color(1.,.86,.63,.091))
 for y in [0,95,ht-43,ht-2]:h.draw_rect(Rect2(0,y,w,2),BORDER)
 mid(h,"Technology Tree",5,36,sidebar.size.x-10,27,GOLD,TITLE)
 var x=sidebar.size.x+16 if match_tree else 16
 line(h,"Scroll to browse    /    Click to pin    /    Ctrl+F to find",x,ht-16,w-x-238,14,SILT)
 mid(h,summary.text,w-227,ht-16,110,14,GOLD)

func draw_eras():
 var h=strip
 var w=h.size.x
 h.draw_rect(Rect2(Vector2.ZERO,h.size),Color("c3a87c"))
 h.draw_texture_rect(noise,Rect2(Vector2.ZERO,h.size),true,Color(1.,.83,.63,.11))
 for i in band_count:
  var age=i if band_count==3 else era_picker.selected-1
  var y=i*band
  var active=live() and int(host.state.era)==age
  h.draw_rect(Rect2(0,y,w,band),Color("694f3440") if not active else Color("edc06f95"))
  h.draw_rect(Rect2(0,y,w,2),BORDER)
  var center=Vector2(w*.5,y+band*.5-12)
  var points=PackedVector2Array()
  for v in [Vector2(-23,-22),Vector2(23,-22),Vector2(21,10),Vector2(0,25),Vector2(-21,10),Vector2(-23,-22)]:points.append(center+v)
  h.draw_colored_polygon(points,Color("263f44") if not active else Color("8b422b"))
  h.draw_polyline(points,Color("f5d299"),2.,true)
  mid(h,["I","II","III"][age],0,center.y+6,w,23,PALE,TITLE)
  mid(h,db.ages[age],3,center.y+46,w-6,15,INK,TITLE)
  if active and band>150:mid(h,"CURRENT",0,center.y+64,w,10,INK)
 h.draw_rect(Rect2(w-2,0,2,h.size.y),BORDER)

func art(k):
 if not host:return []
 var seat=int(host.session.seat) if live() else -1
 var scope=[selected_nation,seat]
 if art_scope!=scope:
  art_scope=scope
  art_cache.clear()
 if not art_cache.has(k):
  var d=db.types[k]
  var role=d.get("line",k)
  if not d.get("tech",false) or d.has("line"):
   var base=db.types[role]
   var key=role if db.catalog.has(role) else base.get("look",base.get("art",role))
   var m=host.vis.model_for(key,selected_nation,seat)
   if m and m.has("portrait"):
    art_cache[k]=host.deck.shared_tile(int(m.portrait),m.get("shared","shared"))
  if not art_cache.has(k):art_cache[k]=host.deck.art(k,selected_nation)
 return art_cache[k]

func picture(h,k,r):
 var a=art(k)
 if a:h.draw_texture_rect_region(a[0],r,a[1])

func category(d):
 if is_unique(d):return 3
 if d.get("b",false):return 0
 if d.get("tech",false):return 2
 return 1

func draw_group(col):
 var h=col.node
 var w=h.size.x
 for i in band_count:
  var y=i*band
  if i%2:h.draw_rect(Rect2(0,y,w,band),Color("85582812"))
  h.draw_line(Vector2(0,y),Vector2(w,y),Color("866039"),2.)
  h.draw_line(Vector2(0,y+3),Vector2(w,y+3),Color("ffefc9"),1.)
 h.draw_line(Vector2(0,0),Vector2(0,h.size.y),Color("745e4940"),1.)
 if col.site and col.site not in col.cells:
  mid(h,col.caption,5,22,w-10,15,INK,TITLE)
 var path={}
 if hover_group==col:
  var cursor=selected_key
  while col.parents.has(cursor) and not path.has(cursor):
   path[cursor]=true
   cursor=col.parents[cursor]
 for highlight in [false,true]:
  for k in col.parents:
   if highlight!=path.has(k):continue
   var parent=col.parents[k]
   var source=col.cells[parent]
   var dest=col.cells[k]
   var a=Vector2(source.get_center().x,source.end.y)
   var b=Vector2(dest.get_center().x,dest.position.y)
   var join=a.y+8.
   var points=PackedVector2Array([a,Vector2(a.x,join),Vector2(b.x,join),b])
   if b.y<a.y:continue
   if highlight:h.draw_polyline(points,Color("fff6d1"),6.,true)
   h.draw_polyline(points,Color("98350e") if highlight else Color("594532"),3. if highlight else 1.6,true)
   h.draw_circle(Vector2(b.x,join),2.6,Color("b58034") if highlight else Color("594532"))
 var scoped=live_fields_ready()
 for k in col.cells:
  tile(h,k,col.cells[k],hover_group==col and k==selected_key,scoped)

func tile(h,k,r,hot,scoped):
 var d=db.types[k]
 var shade=COLORS[category(d)]
 var state=tags.get(k,["",""])[0] if scoped else ""
 var blocked=state=="Unavailable"
 if blocked:shade=Color("676560")
 h.draw_rect(Rect2(r.position+Vector2(1,3),r.size),Color("51351a50"))
 h.draw_rect(r.grow(2 if hot else 1),Color("fff9cf") if hot else Color("4e3829"))
 h.draw_rect(r,shade)
 h.draw_rect(r.grow(-2),Color("ffffff42"),false,1.)
 if hot:h.draw_rect(r.grow(3),Color("a04915"),false,2.)
 var name=title(k).split(" · ")[0]
 if d.has("line"):name=title(d.line)
 var fs=14 if r.size.x>=116 else 12
 var two=tile_h>=60 and theme_font.get_string_size(name,HORIZONTAL_ALIGNMENT_LEFT,-1,fs).x>r.size.x-9 and " " in name
 var side=minf(r.size.x-10,r.size.y-(35 if two else 24))
 var p=r.get_center()
 var y=r.position.y+3
 var img=Rect2(p.x-side*.5,y,side,side)
 h.draw_rect(Rect2(r.position.x+3,y,r.size.x-6,side),Color("0b1924a0"))
 picture(h,k,img)
 if two:
  h.draw_multiline_string(theme_font,Vector2(r.position.x+4,img.end.y+12),name,HORIZONTAL_ALIGNMENT_CENTER,r.size.x-8,11,2,Color.WHITE,TextServer.BREAK_WORD_BOUND|TextServer.BREAK_ADAPTIVE)
 else:mid(h,name,r.position.x+4,img.end.y+15,r.size.x-8,fs,Color.WHITE)
 if d.has("line"):line(h,"III" if int(d.age)==2 else "II",r.position.x+5,y+12,22,12,GOLD)
 if state:
  var mark={"Built":"✓","Researched":"✓","Queued":"…","Locked":"◆","Unavailable":"×","Needs building":"–"}.get(state,"")
  if mark:
   h.draw_circle(Vector2(r.end.x-10,y+8),9,Color("772d23") if blocked else DEEP)
   mid(h,mark,r.end.x-19,y+13,18,13,PALE if state!="Researched" else Color("99ffac"))

func field(key,value,tint=PALE,plain=true):
 var body=detail_fields[key]
 var title_node=detail_headings[key]
 var shown=value!=""
 if body.visible!=(shown and plain):body.visible=shown and plain
 if title_node.visible!=shown:title_node.visible=shown
 if body.text!=value:body.text=value
 if body.get_theme_color("font_color")!=tint:body.add_theme_color_override("font_color",tint)

# Catalogue navigation has no gameplay action. Only civilian/economic
# roles and the existing civilian research fields gain clickable links.
func civilian_dependencies(k,d):
 return k in CIVILIAN_LINK_ROLES or d.get("category","")=="Economy" or (d.get("tech",false) and (d.has("program") or d.get("municipal",false) or d.get("freightResearch",false)))

func rebuild_catalogue_keys():
 catalogue_keys.clear()
 for k in db.types:
  var d=db.types[k]
  if not d.get("b",false) or not offered(d,selected_nation) or d.get("transient",false):continue
  catalogue_keys[k]=true
  for child in products(k):
   if db.types.has(child) and offered(db.types[child],selected_nation) and not db.types[child].get("transient",false):
    catalogue_keys[child]=true

func requirement_rows(d):
 var out=[]
 if int(d.get("age",0))>0:
  var age=int(d.age)
  out.append({"text":"Epoch · "+str(db.ages[age]),"key":"ind" if age==1 else "avi" if age==2 else ""})
 if d.get("facility","")!="" and db.types.has(d.facility):
  out.append({"text":"Producer · "+title(d.facility),"key":str(d.facility)})
 for req in [d.get("requires",""),d.get("study","")]:
  if req and db.types.has(req):out.append({"text":"Requires · "+title(req),"key":str(req)})
 return out

func style_dependency(b):
 b.alignment=HORIZONTAL_ALIGNMENT_LEFT
 b.clip_text=true
 b.text_overrun_behavior=TextServer.OVERRUN_TRIM_ELLIPSIS
 b.custom_minimum_size=Vector2(0,29)
 b.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 b.mouse_default_cursor_shape=Control.CURSOR_POINTING_HAND
 b.add_theme_font_override("font",SEMI)
 b.add_theme_font_size_override("font_size",12 if small else 14)
 b.add_theme_color_override("font_color",PALE)
 b.add_theme_color_override("font_hover_color",Color.WHITE)
 b.add_theme_stylebox_override("normal",style(Color("22363d"),Color("50616a")))
 b.add_theme_stylebox_override("hover",style(Color("34515a"),GOLD))
 b.add_theme_stylebox_override("pressed",style(Color("314a51"),GOLD))
 b.add_theme_stylebox_override("focus",style(Color.TRANSPARENT,GOLD))

func clear_dependency_rows():
 dependency_signature=[]
 dependency_buttons.clear()
 for child in dependency_list.get_children():
  dependency_list.remove_child(child)
  child.queue_free()
 dependency_list.hide()

func show_prerequisites(k,d):
 var items=requirement_rows(d)
 var text="\n".join(items.map(func(row):return row.text))
 var links=pinned and civilian_dependencies(k,d) and items.any(func(row):return row.key!=k and catalogue_keys.has(row.key))
 field("requires",text,PALE,not links)
 if not links:
  if dependency_list.visible:clear_dependency_rows()
  return
 var signature=[k,selected_nation,items]
 if dependency_signature==signature:return
 clear_dependency_rows()
 dependency_signature=signature
 dependency_list.show()
 for row in items:
  if row.key==k or not catalogue_keys.has(row.key):
   details_label(dependency_list,BODY,13 if small else 15,PALE).text=row.text
   continue
  var b=Button.new()
  dependency_list.add_child(b)
  style_dependency(b)
  b.text=row.text+"  ›"
  b.tooltip_text="Inspect "+title(row.key)+". Opens its catalogue card; Back restores your previous view."
  b.pressed.connect(follow_dependency.bind(row.key,k,selected_nation))
  dependency_buttons[row.key]=b

func current_trail_scope():
 return [str(host.page) if host else "catalogue",int(host.session.get("seat",-1)) if host and host.page=="game" else -1,selected_nation]

func clear_trail():
 trail.clear()
 travel_serial+=1
 trail_scope=current_trail_scope()
 update_back_entry()

func validate_trail():
 if trail_scope!=current_trail_scope():clear_trail()

func update_back_entry():
 back_entry.visible=not trail.is_empty()
 if trail.is_empty():return
 back_entry.text="‹  Back to "+title(trail.back().key)
 back_entry.tooltip_text="Restore "+title(trail.back().key)+", previous search, era, type and scroll."

func filters_differ(view):
 return search.text!=view.query or era_picker.selected!=view.era or filter_picker.selected!=view.kind

func group_for_entry(k,site=""):
 var fallback=null
 for col in groups:
  if k not in col.cells:continue
  if col.site==site:return col
  if fallback==null:fallback=col
 return fallback

func saved_view(target):
 return {"key":selected_key,"site":selected_site,"nation":selected_nation,"query":search.text,"era":era_picker.selected,"kind":filter_picker.selected,"x":scroll.scroll_horizontal,"y":detail_scroll.scroll_vertical,"target":target}

func pin_entry(k,col,restore_x=-1,restore_y=0):
 pinned=true
 inspect(k,col)
 unpin.show()
 update_back_entry()
 travel_serial+=1
 reveal_entry.call_deferred(k,col,travel_serial,restore_x,restore_y)

func reveal_entry(k,col,serial,restore_x,restore_y):
 # HBox may synchronously change after a filtered tree is expanded. Wait
 # for its real layout, then center the actual card, not just its branch.
 await get_tree().process_frame
 if not is_inside_tree() or serial!=travel_serial or not pinned or selected_key!=k or hover_group!=col or not col.cells.has(k):return
 var cell=col.cells[k]
 var at=col.node.position.x+cell.get_center().x
 scroll.scroll_horizontal=int(maxf(0.,at-scroll.size.x*.5)) if restore_x<0 else int(restore_x)
 detail_scroll.scroll_vertical=int(restore_y)
 update_navigation()

func follow_dependency(target,source,nation_id):
 validate_trail()
 if not pinned or selected_key!=source or selected_nation!=nation_id or target==source or not catalogue_keys.has(target) or not civilian_dependencies(source,spec(source)):return
 var view=saved_view(target)
 var preferred=target if db.types[target].get("b",false) else str(spec(target).get("facility",""))
 var col=group_for_entry(target,preferred)
 trail.append(view)
 if trail.size()>TRAIL_LIMIT:trail.pop_front()
 if col==null:
  search.text="";era_picker.select(0);filter_picker.select(0)
  refresh(true)
  col=group_for_entry(target,preferred)
 if col==null:
  return_to_entry()
  return
 pin_entry(target,col)
 back_entry.grab_focus()

func return_to_entry():
 validate_trail()
 if trail.is_empty():return
 var view=trail.pop_back()
 if view.nation!=selected_nation:return
 if filters_differ(view):
  search.text=view.query;era_picker.select(view.era);filter_picker.select(view.kind)
  refresh(true)
 var col=group_for_entry(view.key,view.site)
 if col==null:
  update_back_entry()
  return
 pin_entry(view.key,col,view.x,view.y)
 if dependency_buttons.has(view.target):dependency_buttons[view.target].grab_focus()
 elif back_entry.visible:back_entry.grab_focus()
 else:unpin.grab_focus()

func refresh_details():
 if not db or not is_instance_valid(detail_scroll):return
 active_id=0
 var scoped=live_fields_ready()
 var pending=watched_report_pending()
 var pending_note="Waiting for the followed player's report. Showing catalogue values only."
 if selected_key=="":
  locate.hide()
  clear_dependency_rows()
  field("overview",doctrine.tooltip_text if doctrine.tooltip_text!="" else "No additional national doctrine notes.")
  field("legend","Rust · Building\nBlue · Unit\nGreen · Research\nViolet · National exclusive"+("\n✓ Complete    ◆ Locked    × Unavailable" if scoped else ""))
  for key in ["context","cost","stats","requires","desc"]:field(key,"")
  if pending:field("context",pending_note)
  detail_footer.text="Hover a card to inspect its model"
  return
 field("overview","")
 field("legend","")
 var k=selected_key
 var d=spec(k)
 var state=tags.get(k,["",""]) if scoped else ["",""]
 var site=k if d.get("b",false) else selected_site
 if scoped and site:active_id=queued.get(k,built.get(site,0))
 # Keep the native button focus stable on a paused or unchanged snapshot.
 locate.visible=active_id!=0 and not host.watch.on()
 var status=str(state[0])
 var availability=title(site) if site and site!=k else d.get("category","Building")
 if status:availability+=" · "+status
 else:availability+=" · Catalogue reference"
 if pending:availability+="\n"+pending_note
 elif not scoped and host and host.page=="game":availability+="\nLive status is shown only for the followed nation."
 if state[1]:availability+="\n"+str(state[1])
 field("context",availability,GOLD if status in ["Queued","Locked","Unavailable","Needs building"] else PALE)
 var cost=d.get("prices",[])[selected_nation] if selected_nation<d.get("prices",[]).size() else d.get("cost",[])
 if scoped:cost=host.state.get("researchPrices",{}).get(k,cost)
 var values=[]
 for i in mini(db.res.size(),cost.size()):
  if cost[i]>0:values.append("%d %s"%[cost[i],db.res[i]])
 if not values:values.append("No resource cost")
 field("cost","  ·  ".join(values))
 var base=spec(d.get("line",k))
 var age=int(d.get("tier",d.get("age",0)))
 if base.has("tiers") and age<base.tiers.size() and base.tiers[age] is Dictionary:base=base.merged(base.tiers[age],true)
 var stats=["Time  ·  "+str(d.get("time",0))+" game s"]
 if not d.get("tech",false) and not d.get("b",false) and int(base.get("pop",0))>0:stats.append("Population  ·  "+str(int(base.pop)))
 for item in [["hp","Health"],["damage","Attack"],["range","Range"],["speed","Speed"],["vision","Sight"],["squad","Squad"]]:
  if base.get(item[0],0)>0:stats.append(item[1]+"  ·  "+str(snappedf(float(base[item[0]]),.01)))
 field("stats","\n".join(stats))
 show_prerequisites(k,d)
 var desc=str(d.get("desc",""))
 var effect=str(d.get("effect",""))
 if effect and not desc.contains(effect):desc="Effect · "+effect+("\n"+desc if desc else "")
 field("desc",desc)
 detail_footer.text=("Back restores prior filters" if pinned and not trail.is_empty() and filters_differ(trail.back()) else "Pinned · scroll details" if pinned else "Click card to pin & scroll")
 detail_footer.tooltip_text=("Rotating 3D model" if stage.active else "Illustration shown when a 3D model is unavailable")

func draw_sidebar():
 var h=sidebar
 var w=h.size.x
 var ht=h.size.y
 h.draw_rect(Rect2(0,0,w,ht),Color("16292e"))
 h.draw_rect(Rect2(6,3,w-12,ht-7),Color("876944"),false,1.)
 h.draw_line(Vector2(w-1,0),Vector2(w-1,ht),GOLD,2.)
 if not selected_key:
  if host and host.vis.textures.has("flags"):
   h.draw_texture_rect_region(host.vis.textures.flags,Rect2(17,17,47,47),Rect2(0,selected_nation*160,160,160))
  line(h,db.nations[selected_nation][0],72,36,w-90,22,PALE,HORIZONTAL_ALIGNMENT_LEFT,TITLE)
  line(h,doctrine.text,72,58,w-90,14,GOLD)
  h.draw_line(Vector2(19,76),Vector2(w-19,76),BORDER)
  return
 var k=selected_key
 var d=spec(k)
 var kind=["BUILDING","UNIT","RESEARCH","EXCLUSIVE"][category(d)]
 line(h,kind+"   /   "+str(db.ages[int(d.age)]),18,24,w-106,12,GOLD)
 line(h,title(k),18,53,w-36,22,PALE,HORIZONTAL_ALIGNMENT_LEFT,TITLE)
 var area=stage.get_rect()
 h.draw_rect(area,Color("0b1b22"))
 for j in 12:
  var x=area.position.x+area.size.x*j/12.
  h.draw_line(Vector2(x,area.position.y),Vector2(x,area.end.y),Color("26414b55"))
 for i in 8:
  var y=area.position.y+area.size.y*i/8.
  h.draw_line(Vector2(area.position.x,y),Vector2(area.end.x,y),Color("26414b55"))
 h.draw_rect(area,Color("536265"),false,1.)
 if not stage.active:
  var span=minf(area.size.y,area.size.x)
  picture(h,k,Rect2(area.get_center()-Vector2.ONE*span*.5,Vector2.ONE*span))
