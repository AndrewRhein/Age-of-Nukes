extends Control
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
 count_label=label(panel,"",13,MUTED)
 detail=ScrollContainer.new()
 panel.add_child(detail)
 detail.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
 content=VBoxContainer.new()
 content.size_flags_horizontal=Control.SIZE_EXPAND_FILL
 content.add_theme_constant_override("separation",8)
 detail.add_child(content)
 for pair in [["name",23,GOLD],["status",16,LIGHT],["requirements",15,LIGHT],["price",15,LIGHT],["duration",15,LIGHT],["effect",16,LIGHT],["progress",14,MUTED]]:
  var field=label(content,"",pair[1],pair[2],TITLE if pair[0]=="name" else FACE)
  field.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
  field.size_flags_horizontal=Control.SIZE_EXPAND_FILL
  field.mouse_filter=Control.MOUSE_FILTER_STOP
  fields[pair[0]]=field
 locate=button(panel,"Locate research site",locate_site)
 locate.tooltip_text="Select and center the completed own research building; never starts research."
 arrange()
 sync()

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
 node.focus_mode=Control.FOCUS_NONE
 node.mouse_default_cursor_shape=Control.CURSOR_POINTING_HAND
 node.add_theme_stylebox_override("normal",g.skin(Color("203542"),Color("516473")))
 node.add_theme_stylebox_override("hover",g.skin(Color("385468"),GOLD))
 node.add_theme_stylebox_override("pressed",g.skin(Color("142535"),GOLD))
 node.add_theme_stylebox_override("disabled",g.skin(Color("16242c"),Color("41505b")))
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
 put(categories,20,83,left,34)
 put(statuses,20,123,left,34)
 put(rows,20,163,left,h-218.)
 put(count_label,20,h-51,left,27)
 put(detail,dx,86,rw,h-152.)
 put(locate,dx,h-52,minf(rw,260.),36)

func _process(dt):
 if not valid():
  deck.close_research_browser()
  return
 if updated_size!=g.size:arrange();signature=[]
 elapsed+=dt
 if elapsed>=.15:elapsed=0.;sync()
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
func info(key,snap):
 var d=deck.spec(key)
 var site=str(d.get("facility",""))
 var st=deck.tree_state(key,snap[0],snap[2])
 var cost=deck.prices(d)
 var status=str(st[0])
 var reason=str(st[1])
 var rows_at:Array=snap[1].get(site,[])
 if status=="Available":
  if not rows_at.is_empty() and rows_at.all(func(u):return u[18].size()>=int(deck.db.queueLimit)):
   status="Queue full";reason="Every completed research site has a full queue."
  else:
   var missing=[]
   for i in cost.size():
    if int(cost[i])>int(g.state.stock[i]):missing.append("%d %s"%[int(cost[i])-int(g.state.stock[i]),deck.db.res[i]])
   if missing:status="Need supplies";reason="Need "+", ".join(missing)+"."
 var req=["Epoch: "+str(deck.db.ages[clampi(int(d.get("age",0)),0,deck.db.ages.size()-1)]),"Site: "+deck.tree_name(site)]
 if d.get("requires","")!="":req.append("Requires completed "+deck.tree_name(d.requires))
 if d.get("study","")!="":req.append("Previous research: "+deck.tree_name(d.study))
 if d.get("municipal",false) or d.get("freightResearch",false):req.append("Local Standard Solo/Watch; ordinary civilian economy only.")
 elif key=="avi":req.append("Previous epoch: 2000s")
 var parts=[]
 for i in cost.size():
  if int(cost[i])>0:parts.append("%d %s"%[int(cost[i]),deck.db.res[i]])
 var price=" · ".join(parts) if parts else "No resource cost"
 if g.state.get("researchPrices",{}).has(key):price+=" (live quoted price)"
 var progress=""
 if status=="Queued":
  var q=snap[3][key]
  progress="Paid · "+("In progress, %d s work left."%ceili(float(q[1])*.1) if int(q[0])==0 else "Queued in position %d; %d s work required."%[int(q[0])+1,ceili(float(q[1])*.1)])
 elif status=="Researched":progress="Completed in the current seat's research record."
 var effect=str(d.get("desc",""))
 # Era advances are broad game unlocks; describe their economic meaning
 # without copying unrelated equipment-specific text into this catalog.
 if key=="ind":effect="Advance the economy into the 2000s. Opens second-tier gathering research and additional buildings."
 elif key=="avi":effect="Advance into Modern Day. Opens final gathering upgrades and later infrastructure."
 if d.get("effect","")!="":effect=str(d.effect)+" — "+effect
 return {"name":deck.tree_name(key),"group":group_for(key,d),"status":status,"reason":reason,"requirements":"\n".join(req),"price":price,"time":float(d.get("time",0)),"effect":effect,"progress":progress,"site":site,"id":int(snap[2].get(key,snap[0].get(site,0)))}
func matches(row):
 if category and int(row.group)!=category:return false
 if status_filter==1:return row.status=="Available"
 if status_filter==2:return not row.status in ["Available","Queued","Researched"]
 if status_filter==3:return row.status in ["Queued","Researched"]
 return true
func sync():
 if not valid():return
 # Followed faction can change even if the simulation tick has not advanced.
 deck.faction=int(g.session.players[int(g.session.seat)].civ)
 var snap=snapshot()
 var fresh={}
 for key in choices():fresh[key]=info(key,snap)
 var sig=[category,status_filter,int(g.session.seat),deck.faction,g.watch.on(),fresh]
 if sig==signature:return
 signature=sig
 entries=fresh
 context.text=("Watching: " if g.watch.on() else "Your research: ")+str(deck.db.nations[deck.faction][0])+" · "+str(deck.db.ages[int(g.state.era)])+" · Read only, select a row to inspect."
 var old=selected
 row_keys.clear()
 rows.clear()
 for key in entries:
  var row=entries[key]
  if not matches(row):continue
  row_keys.append(key)
  var i=rows.add_item(row.name+"  ·  "+row.status)
  rows.set_item_tooltip(i,row.name+"\n"+row.status+(" — "+row.reason if row.reason else "")+"\n"+row.price+" · "+str(row.time)+" s")
  rows.set_item_custom_fg_color(i,GOOD if row.status in ["Available","Researched"] else GOLD if row.status=="Queued" else MUTED)
 count_label.text="%d of %d research choices"%[row_keys.size(),entries.size()]
 selected=old if old in row_keys else str(row_keys[0]) if not row_keys.is_empty() else ""
 if selected:rows.select(row_keys.find(selected));rows.ensure_current_is_visible()
 show_details()
func on_row(i):
 if i>=0 and i<row_keys.size():selected=str(row_keys[i]);detail.scroll_vertical=0;show_details()
func show_details():
 if not entries.has(selected):
  for key in fields:fields[key].text=""
  fields.name.text="No matching research"
  fields.effect.text="Choose another category or status filter."
  locate.disabled=true
  locate.text="Locate research site"
  return
 var row=entries[selected]
 var text={"name":row.name,"status":row.status+(" — "+row.reason if row.reason else ""),"requirements":"Requirements\n"+row.requirements,"price":"Cost\n"+row.price,"duration":"Research time\n%s game seconds (before queue/waits)"%String.num(row.time,1),"effect":"Effect\n"+row.effect,"progress":row.progress}
 for key in fields:
  fields[key].text=text[key]
  fields[key].tooltip_text=text[key]
 fields.status.add_theme_color_override("font_color",GOOD if row.status in ["Available","Researched"] else GOLD if row.status=="Queued" else WARN)
 locate.disabled=g.watch.on() or int(row.id)==0
 locate.text="Locate queued research" if row.status=="Queued" else "Locate research site"
 locate.tooltip_text="Read-only while watching." if g.watch.on() else "Build the required research site first." if locate.disabled else "Select and center this completed own site. No research order is sent."
func locate_site():
 if not valid() or g.watch.on() or selected=="" or not selected in choices():return
 var row=info(selected,snapshot())
 var id=int(row.id)
 if id==0 or not g.units.has(id) or not g.own(g.units[id]) or g.units[id][9]:return
 deck.toggle_tree()
 deck.focus_id(id)
