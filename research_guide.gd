extends Control
const Discovery=preload("res://research_discovery.gd")
const Nation=preload("res://nation.gd")
# Read-only catalog of actual civilian research and age advances. The graph
# remains the place to browse all production; this reference never orders work.
const GROUPS=["All civilian research","Age advances","Worker logistics","Food","Timber","Steel","Oil","Municipal Works","Freight Logistics"]
const FACE=preload("res://ui/OpenSans-Semibold.ttf")
const TITLE=preload("res://ui/LiberationSerif-Bold.ttf")
const GOLD=Color("edc889")
const LIGHT=Color("e4edea")
const MUTED=Color("a2b7bf")
const GOOD=Color("9cda98")
const WARN=Color("f1ae70")
var deck
var g
var category=0
var status_filter=0
var selected=""
var row_keys=[]
var entries={}
var signature=[]
var list_signature=[]
var related_signature=[]
var query=""
var search:LineEdit
var reset:Button
var progress_bar:ProgressBar
var related:VBoxContainer
var related_title:Label
var related_buttons={}
var related_jump:Button
var panel:Panel
var title:Label
var context:Label
var back:Button
var close_button:Button
var categories:OptionButton
var statuses:OptionButton
var rows:ItemList
var count_label:Label
var detail:ScrollContainer
var content:VBoxContainer
var fields={}
var locate:Button
var updated_size=Vector2.ZERO
var elapsed=1.
var scope_waiting=false
var last_report_context=[]
var held_list_scroll=0.
var held_detail_scroll=0

func _init(owner):
 deck=owner
 g=owner.g
 mouse_filter=Control.MOUSE_FILTER_STOP

func _ready():
 panel=Panel.new()
 add_child(panel)
 panel.mouse_filter=Control.MOUSE_FILTER_STOP
 panel.add_theme_stylebox_override("panel",g.skin(Color("10212cfb"),GOLD))
 title=label(panel,"Research guide",26,GOLD,TITLE)
 context=label(panel,"",14,MUTED)
 back=button(panel,"Back to tree",func():deck.close_research_browser())
 back.tooltip_text="Return to the full F2 technology graph without changing selection."
 close_button=button(panel,"Close · Esc",func():deck.toggle_tree())
 close_button.tooltip_text="Close the technology tree. No orders are issued."
 search=LineEdit.new()
 panel.add_child(search)
 search.placeholder_text="Search tech, effect, site, status…"
 search.clear_button_enabled=true
 search.max_length=120
 search.tooltip_text="Type words to filter the live guide. Ctrl+F focuses search; Enter focuses results. No orders."
 search.text_changed.connect(func(value):query=value;signature=[];sync())
 search.text_submitted.connect(func(_value):rows.grab_focus())
 categories=OptionButton.new()
 panel.add_child(categories)
 categories.fit_to_longest_item=false
 for i in GROUPS.size():
  if i==7 and not g.session.get("municipalWorks",false) or i==8 and not g.session.get("freightResearch",false):continue
  categories.add_item(GROUPS[i],i)
 categories.item_selected.connect(func(i):category=categories.get_item_id(i);signature=[];sync())
 categories.tooltip_text="Filter the research list by economic program or age advance."
 statuses=OptionButton.new()
 panel.add_child(statuses)
 statuses.fit_to_longest_item=false
 for s in ["All statuses","Available now","Not yet available","Queued / researched"]:statuses.add_item(s)
 statuses.item_selected.connect(func(i):status_filter=i;signature=[];sync())
 statuses.tooltip_text="Filter by the current followed seat's actual availability."
 rows=ItemList.new()
 panel.add_child(rows)
 rows.auto_height=false
 rows.add_theme_font_size_override("font_size",15)
 rows.add_theme_constant_override("v_separation",10)
 rows.item_selected.connect(on_row)
 rows.item_activated.connect(on_row)
 count_label=label(panel,"",13,MUTED)
 reset=button(panel,"Reset filters",func():reset_filters())
 reset.tooltip_text="Restore all programs and statuses, and clear search."
 detail=ScrollContainer.new()
 panel.add_child(detail)
 detail.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
 content=VBoxContainer.new()
 content.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 content.add_theme_constant_override("separation",8)
 detail.add_child(content)
 for pair in [["name",23,GOLD],["status",16,LIGHT],["requirements",15,LIGHT],["price",15,LIGHT],["affordability",14,MUTED],["duration",15,LIGHT],["effect",16,LIGHT],["progress",14,MUTED]]:
  var field=label(content,"",pair[1],pair[2],TITLE if pair[0]=="name" else FACE)
  field.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
  field.size_flags_horizontal=Control.SIZE_EXPAND_FILL
  field.mouse_filter=Control.MOUSE_FILTER_STOP
  fields[pair[0]]=field
 progress_bar=ProgressBar.new()
 content.add_child(progress_bar)
 progress_bar.max_value=1.
 progress_bar.step=0.
 progress_bar.custom_minimum_size=Vector2(0,20)
 progress_bar.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 progress_bar.add_theme_stylebox_override("background",g.skin(Color("10212c"),MUTED))
 progress_bar.add_theme_stylebox_override("fill",g.skin(Color("578957"),GOLD))
 progress_bar.hide()
 related_title=label(content,"Related research",17,GOLD,TITLE)
 related=VBoxContainer.new()
 content.add_child(related)
 related.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 related.add_theme_constant_override("separation",5)
 locate=button(panel,"Locate research site",locate_site)
 locate.tooltip_text="Select and center the completed own research building; never starts research."
 related_jump=button(panel,"Related research",focus_related)
 related_jump.tooltip_text="Scroll to prerequisites and related studies. Read-only navigation."
 arrange()
 sync()
 search.grab_focus.call_deferred()

func label(parent,text,n,color,font=FACE):
 var node=Label.new()
 node.text=text
 node.add_theme_font_override("font",font)
 node.add_theme_font_size_override("font_size",n)
 node.add_theme_color_override("font_color",color)
 parent.add_child(node)
 return node
func button(parent,text,fn):
 var node=Button.new()
 node.text=text
 node.clip_text=true
 node.focus_mode=Control.FOCUS_ALL
 node.mouse_default_cursor_shape=Control.CURSOR_POINTING_HAND
 node.add_theme_stylebox_override("normal",g.skin(Color("203542"),Color("516473")))
 node.add_theme_stylebox_override("hover",g.skin(Color("385468"),GOLD))
 node.add_theme_stylebox_override("pressed",g.skin(Color("142535"),GOLD))
 node.add_theme_stylebox_override("disabled",g.skin(Color("16242c"),Color("41505b")))
 node.add_theme_stylebox_override("focus",g.skin(Color(0,0,0,0),GOLD))
 parent.add_child(node)
 node.pressed.connect(fn)
 return node
func put(n,x,y,w,h):
 n.position=Vector2(x,y)
 n.size=Vector2(w,h)
func arrange():
 updated_size=g.size
 size=g.size
 var w=minf(g.size.x-32.,1190.)
 var h=minf(g.size.y-24.,760.)
 put(panel,(g.size.x-w)*.5,(g.size.y-h)*.5,w,h)
 var left=clampf(w*.38,320.,424.)
 var dx=left+36.
 var rw=w-dx-20.
 put(title,20,8,left+150,39)
 put(back,w-280,12,136,34)
 put(close_button,w-136,12,116,34)
 put(context,20,51,w-40,24)
 put(search,20,83,left,34)
 put(categories,20,123,left,34)
 put(statuses,20,163,left,34)
 put(rows,20,203,left,h-258.)
 put(count_label,20,h-51,left-130,27)
 put(reset,20+left-128,h-52,128,36)
 put(detail,dx,86,rw,h-152.)
 var locate_width=minf(rw*.56,260.)
 put(locate,dx,h-52,locate_width,36)
 put(related_jump,dx+locate_width+10,h-52,minf(rw-locate_width-10,158.),36)
 search.focus_neighbor_bottom=search.get_path_to(categories)
 categories.focus_neighbor_top=categories.get_path_to(search)
 categories.focus_neighbor_bottom=categories.get_path_to(statuses)
 statuses.focus_neighbor_top=statuses.get_path_to(categories)
 statuses.focus_neighbor_bottom=statuses.get_path_to(rows)
 rows.focus_neighbor_top=rows.get_path_to(statuses)
 rows.focus_neighbor_bottom=rows.get_path_to(reset)
 reset.focus_neighbor_top=reset.get_path_to(rows)
 rows.focus_neighbor_right=rows.get_path_to(locate)
 locate.focus_neighbor_left=locate.get_path_to(rows)
 locate.focus_neighbor_right=locate.get_path_to(related_jump)
 related_jump.focus_neighbor_left=related_jump.get_path_to(locate)

func _process(dt):
 if not valid():
  deck.close_research_browser()
  return
 if updated_size!=g.size:arrange();signature=[]
 # Follow can change the seat at the same simulation tick while mounted.
 # Clear old fields immediately, then resume when the actual tag matches.
 if report_context()!=last_report_context:
  elapsed=0.
  sync()
  return
 if scope_waiting:return
 elapsed+=dt
 if elapsed>=.15:elapsed=0.;sync()
# Main gives this modal first refusal before global chat/build/group shortcuts.
func global_key(e):
 if not valid():return false
 if report_context()!=last_report_context or not Nation.ready(deck):sync()
 if e is InputEventKey and e.pressed and not e.echo:
  if e.keycode in [KEY_ESCAPE,KEY_F2]:deck.toggle_tree();return true
  if e.keycode==KEY_F5:deck.toggle_nation();return true
  if e.keycode==KEY_F11:
   g.get_window().mode=Window.MODE_WINDOWED if g.get_window().mode==Window.MODE_FULLSCREEN else Window.MODE_FULLSCREEN
   return true
  if e.keycode==KEY_F9:g.toggle_monitor();return true
  if e.keycode==KEY_F and (e.ctrl_pressed or e.meta_pressed) and not e.alt_pressed:
   search.grab_focus();search.select_all();return true
 if e is InputEventJoypadButton and e.pressed:
  if e.button_index==JOY_BUTTON_B or e.is_action_pressed("ui_cancel"):deck.toggle_tree();return true
  # Explicit gamepad list movement keeps read-only row selection reliable
  # even when a controller backend does not dispatch ItemList actions.
  if rows.has_focus() and not row_keys.is_empty() and e.button_index in [JOY_BUTTON_DPAD_UP,JOY_BUTTON_DPAD_DOWN]:
   var step=-1 if e.button_index==JOY_BUTTON_DPAD_UP else 1
   var index=clampi(row_keys.find(selected)+step,0,row_keys.size()-1)
   rows.select(index);on_row(index);rows.ensure_current_is_visible();return true
 return false
func remaining_key(e):
 if global_key(e):return
 # Enter not consumed by a native focused control must not open chat.
 if e is InputEventKey and e.pressed and e.keycode in [KEY_ENTER,KEY_KP_ENTER]:rows.grab_focus()
func reset_filters(refresh=true):
 category=0;status_filter=0;query=""
 search.text="";categories.select(0);statuses.select(0);signature=[]
 if refresh:sync()
func navigate(key):
 if not valid():return
 if report_context()!=last_report_context or not Nation.ready(deck):sync();return
 if not entries.has(key) or not key in choices():return
 reset_filters(false);selected=key;detail.scroll_vertical=0
 sync();rows.grab_focus();rows.ensure_current_is_visible()
func valid():
 return deck.tree_open and g.page=="game" and not g.state.is_empty() and not g.state.get("dead",false) and int(g.state.get("win",-1))==-1 and not g.showing_menu and not g.chatting and g.results_tab<0 and g.desk.page=="" and not g.watch.clean()

func group_for(key,d):
 if key in ["ind","avi"]:return 1
 if key=="tools":return 2
 if d.get("municipal",false):return 7 if g.session.get("municipalWorks",false) else -1
 if d.get("freightResearch",false):return 8 if g.session.get("freightResearch",false) else -1
 var r=int(d.get("resource",-1))
 return r+3 if d.has("program") and r>=0 and r<=3 else -1
func choices():
 var list=[]
 for k in deck.db.types:
  var d=deck.db.types[k]
  var group=group_for(k,d)
  if group<0 or not d.get("tech",false):continue
  list.append(k)
 list.sort_custom(func(a,b):
  var da=deck.db.types[a]
  var db=deck.db.types[b]
  var ga=group_for(a,da)
  var gb=group_for(b,db)
  return ga<gb if ga!=gb else int(da.get("age",0))<int(db.get("age",0)) if da.get("age",0)!=db.get("age",0) else str(a)<str(b))
 return list

# All availability and price data come from the followed seat's snapshot,
# not from the previous selection, last tick, or illustrative base prices.
func snapshot():
 var sites={}
 var candidates={}
 var queued={}
 var tasks={}
 for u in g.units.values():
  if not g.own(u) or int(u[9])>0 or float(u[7])<=0:continue
  var k=str(u[1])
  if not deck.db.types.get(k,{}).get("b",false):continue
  if not candidates.has(k):candidates[k]=[]
  candidates[k].append(u)
  if not sites.has(k) or int(u[0])<int(sites[k]):sites[k]=int(u[0])
  for i in u[18].size():
   var task=u[18][i]
   var key=str(task[0])
   if not queued.has(key) or int(u[0])<int(queued[key]):
    queued[key]=int(u[0])
    tasks[key]=[i,int(task[1])]
 return [sites,candidates,queued,tasks]
func queue_work(u):
 var ticks=0.
 for task in u[18]:ticks+=maxf(0.,float(task[1]))
 return ticks
func info(key,snap):
 var d=deck.spec(key)
 var site=str(d.get("facility",""))
 var st=deck.tree_state(key,snap[0],snap[2])
 var cost=deck.prices(d)
 var status=str(st[0])
 var reason=str(st[1])
 var rows_at:Array=snap[1].get(site,[])
 var missing=[]
 for i in cost.size():
  if int(cost[i])>int(g.state.stock[i]):missing.append("%d %s"%[int(cost[i])-int(g.state.stock[i]),deck.db.res[i]])
 if status=="Available":
  if not rows_at.is_empty() and rows_at.all(func(u):return u[18].size()>=int(deck.db.queueLimit)):
   status="Queue full";reason="Every completed research site has a full queue."
  elif missing and not g.state.get("god",false):status="Need supplies";reason="Need "+", ".join(missing)+"."
 var age=clampi(int(d.get("age",0)),0,deck.db.ages.size()-1)
 var req=["Epoch: "+str(deck.db.ages[age])+" — "+("Met" if int(g.state.era)>=age else "Missing"),"Site: "+deck.tree_name(site)+" — "+("Met" if snap[0].has(site) else "Missing")]
 if d.get("requires","")!="":req.append("Requires completed "+deck.tree_name(d.requires)+" — "+("Met" if snap[0].has(d.requires) else "Missing"))
 if d.get("study","")!="":req.append("Previous research: "+deck.tree_name(d.study)+" — "+("Met" if g.state.tech.has(d.study) else "Queued" if snap[2].has(d.study) else "Missing"))
 if d.get("municipal",false) or d.get("freightResearch",false):req.append("Local Standard Solo/Watch; ordinary civilian economy only.")
 elif key=="avi":req.append("Previous epoch: 2000s — "+("Met" if int(g.state.era)>=1 else "Missing"))
 var parts=[]
 for i in cost.size():
  if int(cost[i])>0:parts.append("%d %s"%[int(cost[i]),deck.db.res[i]])
 var price=" · ".join(parts) if parts else "No resource cost"
 if g.state.get("researchPrices",{}).has(key):price+=" (live quoted price)"
 var progress=""
 var share=-1.
 var affordable=missing.is_empty() or g.state.get("god",false)
 var funding="God active: a new ordinary queue has no charge." if g.state.get("god",false) else "Current quote: affordable" if affordable else "Short: "+", ".join(missing)
 if status=="Queued":
  var q=snap[3][key]
  progress="Queued order · "+("In progress, %d s work left."%ceili(float(q[1])*.1) if int(q[0])==0 else "Queued in position %d; %d s work required."%[int(q[0])+1,ceili(float(q[1])*.1)])
  share=clampf(1.-float(q[1])/maxf(1.,float(d.get("time",0))*10.),0.,1.) if int(q[0])==0 else 0.
  funding="Already queued; no new payment required.";affordable=true
 elif status=="Researched":
  progress="Completed in the current seat's research record."
  share=1.;funding="Research completed; no new purchase required.";affordable=true
 var effect=str(d.get("desc",""))
 # Era advances are broad game unlocks; describe their economic meaning
 # without copying unrelated equipment-specific text into this catalog.
 if key=="ind":effect="Advance the economy into the 2000s. Opens second-tier gathering research and additional buildings."
 elif key=="avi":effect="Advance into Modern Day. Opens final gathering upgrades and later infrastructure."
 if d.get("effect","")!="":effect=str(d.effect)+" — "+effect
 var site_id=int(snap[0].get(site,0))
 if not rows_at.is_empty():
  rows_at=rows_at.duplicate()
  rows_at.sort_custom(func(a,b):
   var af=a[18].size()>=int(deck.db.queueLimit);var bf=b[18].size()>=int(deck.db.queueLimit)
   if af!=bf:return not af
   var aw=queue_work(a);var bw=queue_work(b)
   return aw<bw if aw!=bw else int(a[0])<int(b[0]))
  site_id=int(rows_at[0][0])
 var group=group_for(key,d)
 var search_text=" ".join([str(key),deck.tree_name(key),GROUPS[group],status,reason," ".join(req),price,effect,funding,progress])
 return {"name":deck.tree_name(key),"group":group,"status":status,"reason":reason,"requirements":"\n".join(req),"price":price,"time":float(d.get("time",0)),"effect":effect,"progress":progress,"share":share,"affordability":funding,"affordable":affordable,"search":search_text,"site":site,"id":int(snap[2].get(key,site_id))}
func matches(row):
 if category and int(row.group)!=category:return false
 if not Discovery.matches(row.search,query):return false
 if status_filter==1:return row.status=="Available"
 if status_filter==2:return not row.status in ["Available","Queued","Researched"]
 if status_filter==3:return row.status in ["Queued","Researched"]
 return true
func report_context():
 return [int(g.session.seat),g.session.get("watch",false),Nation.ready(deck)]

func wait_for_report():
 context.text="Watching: "+str(deck.db.nations[deck.faction][0])+" · Waiting for matching research report"
 if scope_waiting:return
 scope_waiting=true
 held_list_scroll=rows.get_v_scroll_bar().value
 held_detail_scroll=detail.scroll_vertical
 var focused=get_viewport().gui_get_focus_owner()
 var restore_focus=focused==locate or focused==related_jump or focused in related_buttons.values()
 # Keep query, filters and chosen key. Remove every previous live row,
 # quote, progress tooltip and link until its report is verified.
 signature=[]
 list_signature=[]
 row_keys=[]
 entries={}
 rows.clear()
 for key in fields:
  fields[key].text=""
  fields[key].tooltip_text=""
 fields.name.text="Waiting for research report"
 fields.effect.text="The previous player's research is hidden until the matching report arrives."
 progress_bar.hide()
 progress_bar.tooltip_text=""
 show_related("")
 count_label.text="Waiting for report"
 locate.disabled=true
 locate.text="Locate research site"
 locate.tooltip_text="Waiting for the followed player's research report."
 if restore_focus:rows.grab_focus()

func sync():
 if not valid():return
 # Followed faction can change even if the simulation tick has not advanced.
 deck.faction=int(g.session.players[int(g.session.seat)].civ)
 last_report_context=report_context()
 if not Nation.ready(deck):
  wait_for_report()
  return
 var resumed=scope_waiting
 scope_waiting=false
 var snap=snapshot()
 var fresh={}
 for key in choices():fresh[key]=info(key,snap)
 var sig=[category,status_filter,query,int(g.session.seat),deck.faction,g.watch.on(),fresh]
 if sig==signature:return
 signature=sig
 entries=fresh
 context.text=("Watching: " if g.watch.on() else "Your research: ")+str(deck.db.nations[deck.faction][0])+" · "+str(deck.db.ages[int(g.state.era)])+" · Read only, select a row to inspect."
 var old=selected
 var next_keys=[]
 var next_signature=[]
 for key in entries:
  var row=entries[key]
  if not matches(row):continue
  next_keys.append(key)
  next_signature.append([key,row.name,row.status,row.reason,row.price,row.time])
 var changed=next_signature!=list_signature
 if changed:
  var same_keys=next_keys==row_keys
  var prior_scroll=rows.get_v_scroll_bar().value
  var prior_signature=list_signature
  list_signature=next_signature
  row_keys=next_keys
  if not same_keys:rows.clear()
  for index in row_keys.size():
   if same_keys and prior_signature[index]==next_signature[index]:continue
   var row=entries[row_keys[index]]
   var text=row.name+"  ·  "+row.status
   var i=index
   if same_keys:rows.set_item_text(i,text)
   else:i=rows.add_item(text)
   rows.set_item_tooltip(i,row.name+"\n"+row.status+(" — "+row.reason if row.reason else "")+"\n"+row.price+" · "+str(row.time)+" s")
   rows.set_item_custom_fg_color(i,GOOD if row.status in ["Available","Researched"] else GOLD if row.status=="Queued" else MUTED)
  selected=old if old in row_keys else str(row_keys[0]) if not row_keys.is_empty() else ""
  if selected and not rows.is_selected(row_keys.find(selected)):rows.select(row_keys.find(selected))
  if old==selected and selected:
   if not same_keys:rows.get_v_scroll_bar().value=prior_scroll
  elif selected:rows.ensure_current_is_visible();detail.scroll_vertical=0
 else:
  selected=old if old in row_keys else str(row_keys[0]) if not row_keys.is_empty() else ""
  if selected and not rows.is_selected(row_keys.find(selected)):rows.select(row_keys.find(selected));rows.ensure_current_is_visible()
 count_label.text="%d of %d research choices"%[row_keys.size(),entries.size()]
 show_details()
 if resumed and old==selected and selected:
  restore_scope_scroll.call_deferred([selected,query,category,status_filter,last_report_context],held_list_scroll,held_detail_scroll)
func restore_scope_scroll(context_key,list_scroll,detail_offset):
 if not valid() or not Nation.ready(deck) or context_key!=[selected,query,category,status_filter,report_context()]:return
 rows.get_v_scroll_bar().value=list_scroll
 detail.scroll_vertical=detail_offset
func on_row(i):
 if not valid():return
 if report_context()!=last_report_context or not Nation.ready(deck):sync();return
 if i>=0 and i<row_keys.size():
  var next=str(row_keys[i])
  if selected!=next:detail.scroll_vertical=0
  selected=next;show_details()
func show_details():
 if not valid():return
 if report_context()!=last_report_context or not Nation.ready(deck):sync();return
 if not entries.has(selected):
  for key in fields:fields[key].text=""
  fields.name.text="No matching research"
  fields.effect.text="Try other search words, or reset filters."
  progress_bar.hide();show_related("")
  locate.disabled=true
  locate.text="Locate research site"
  return
 var row=entries[selected]
 var text={"name":row.name,"status":row.status+(" — "+row.reason if row.reason else ""),"requirements":"Requirements\n"+row.requirements,"price":"Cost\n"+row.price,"affordability":row.affordability,"duration":"Research time\n%s game seconds (before queue/waits)"%String.num(row.time,1),"effect":"Effect\n"+row.effect,"progress":row.progress}
 for key in fields:
  fields[key].text=text[key]
  fields[key].tooltip_text=text[key]
 fields.status.add_theme_color_override("font_color",GOOD if row.status in ["Available","Researched"] else GOLD if row.status=="Queued" else WARN)
 fields.affordability.add_theme_color_override("font_color",GOOD if row.affordable else WARN)
 progress_bar.visible=float(row.share)>=0.
 if progress_bar.visible:progress_bar.value=row.share;progress_bar.tooltip_text=row.progress
 show_related(selected)
 locate.disabled=g.watch.on() or int(row.id)==0
 locate.text="Locate queued research" if row.status=="Queued" else "Locate research site"
 locate.tooltip_text="Read-only while watching." if g.watch.on() else "Build the required research site first." if locate.disabled else "Select and center this completed own site. No research order is sent."
func show_related(key):
 var links=[]
 if entries.has(key):
  var groups={}
  for k in entries:groups[k]=entries[k].group
  for link in Discovery.links(key,entries.keys(),deck.db.types,groups):links.append([link[0],link[1],entries[link[0]].name,entries[link[0]].status])
 related_title.visible=not links.is_empty()
 related_jump.disabled=links.is_empty()
 related_jump.text="Related (%d)"%links.size()
 if links==related_signature:return
 var old_signature=related_signature
 related_signature=links
 var same_keys=old_signature.size()==links.size()
 if same_keys:
  for i in links.size():
   if old_signature[i][0]!=links[i][0]:same_keys=false;break
 if same_keys:
  for link in links:related_buttons[link[0]].text="%s · %s · %s"%[link[1],link[2],link[3]]
  return
 var focused=get_viewport().gui_get_focus_owner()
 var focus_key=""
 for k in related_buttons:
  if related_buttons[k]==focused:focus_key=k
 for child in related.get_children():related.remove_child(child);child.queue_free()
 related_buttons.clear()
 for link in links:
  var target=link[0]
  var b=button(related,"%s · %s · %s"%[link[1],link[2],link[3]],func():navigate(target))
  b.custom_minimum_size=Vector2(0,32);b.size_flags_horizontal=Control.SIZE_EXPAND_FILL
  b.tooltip_text="Inspect "+str(link[2])+". Read-only navigation; no research order."
  related_buttons[target]=b
 if related_buttons.has(focus_key):related_buttons[focus_key].grab_focus()
func focus_related():
 if not valid():return
 if report_context()!=last_report_context or not Nation.ready(deck):sync();return
 if related_buttons.is_empty():return
 var first=related_buttons.values()[0]
 first.grab_focus()
 detail.ensure_control_visible(first)
func locate_site():
 if not valid() or g.watch.on() or selected=="" or not selected in choices():return
 var row=info(selected,snapshot())
 var id=int(row.id)
 if id==0 or not g.units.has(id) or not g.own(g.units[id]) or g.units[id][9]:return
 deck.toggle_tree()
 deck.focus_id(id)
