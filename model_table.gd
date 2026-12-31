extends ColorRect
# A window over the roster. Only visible cells own popup menus, and the
# role and default columns stay in place while scrolling across nations.
const ROW=43
const TOP=143
var g
var plan
var search
var filter
var status
var undo_button
var previous
var table
var down
var across
var roles=[]
var rows=0
var cols=0
var cells={}

func open(game):
 g=game
 plan=g.vis.assignments
 color=Color("0c171f")
 search=own(g.edit("",24,72,226,64,36))
 search.placeholder_text="Find a role or model"
 search.text_changed.connect(func(_q):filter_rows())
 filter=own(g.choice(["All roles","Units","Buildings"],0,260,72,137,func(_i):filter_rows(),36))
 status=own(g.label("",411,72,200,36,14,g.FADE))
 undo_button=own(g.button("Undo",0,22,83,36,undo))
 undo_button.disabled=true
 own(g.button("Import",0,22,92,36,choose_file)).name="Import"
 own(g.button("Back",0,22,86,36,g.home,true)).name="Back"
 var title=own(g.label("Model Assignments",24,12,325,36,25,g.GOLD))
 title.add_theme_font_override("font",g.SERIF)
 own(g.label("Local appearance only   /   Changes save automatically",24,45,410,20,13,g.FADE))
 own(g.button("Use defaults for all",0,72,175,36,share_all)).name="Share"
 own(g.button("Originals",0,72,99,36,reset_all)).name="Reset"
 table=Control.new()
 add_child(table)
 table.mouse_filter=Control.MOUSE_FILTER_PASS
 down=VScrollBar.new()
 across=HScrollBar.new()
 for bar in [down,across]:
  add_child(bar)
  bar.step=1
  bar.value_changed.connect(func(_v):draw_rows())
 filter_rows()
 layout()

func own(n):
 n.reparent(self,false)
 return n

func layout():
 size=g.size
 get_node("Back").position.x=size.x-110
 get_node("Import").position.x=size.x-212
 undo_button.position.x=size.x-305
 get_node("Share").position.x=size.x-308
 get_node("Reset").position.x=size.x-123
 status.size.x=maxf(0,size.x-727)
 table.move_to_front()
 table.position=Vector2(0,111)
 table.size=Vector2(size.x,size.y-150)
 rows=maxi(1,floori((size.y-TOP-46)/ROW))
 cols=clampi(floori((size.x-452)/177),1,plan.keys.size())
 down.position=Vector2(size.x-34,TOP)
 down.size=Vector2(18,rows*ROW)
 across.position=Vector2(431,size.y-33)
 across.size=Vector2(size.x-475,18)
 for pair in [[down,roles.size(),rows],[across,plan.keys.size(),cols]]:
  var bar=pair[0]
  bar.set_block_signals(true)
  bar.max_value=maxi(pair[1],pair[2])
  bar.page=pair[2]
  bar.value=minf(bar.value,bar.max_value-bar.page)
  bar.visible=pair[1]>pair[2]
  bar.set_block_signals(false)
 down.move_to_front()
 across.move_to_front()
 draw_rows()

func filter_rows():
 roles.clear()
 var query=search.text.strip_edges().to_lower()
 for k in plan.choices:
  var d=g.db.types[k]
  if filter.selected==1 and d.get("b",false) or filter.selected==2 and not d.get("b",false):continue
  if query and not query in (d.name+" "+k).to_lower() and not plan.choices[k].values().any(func(m):return query in m.label.to_lower()):continue
  roles.append(k)
 down.value=0
 if rows:layout()

func _gui_input(e):
 if e is InputEventMouseButton and e.pressed:
  var bar=across if e.shift_pressed else down
  if e.button_index==MOUSE_BUTTON_WHEEL_UP:bar.value-=2
  elif e.button_index==MOUSE_BUTTON_WHEEL_DOWN:bar.value+=2

func header(txt,x,w,c):
 var n=g.label(txt,x,1,w,28,14,c)
 n.reparent(table,false)
 n.tooltip_text=txt

func draw_rows():
 if not rows:return
 for node in table.get_children():
  table.remove_child(node)
  node.queue_free()
 cells.clear()
 var width=floorf((size.x-473)/cols)
 header("UNIT / BUILDING",24,184,g.FADE)
 header("DEFAULT",214,209,g.GOLD)
 for j in cols:header(g.db.nations[int(across.value)+j][0],435+j*width,width-5,g.LIGHT)
 var start=int(down.value)
 var end=mini(start+rows,roles.size())
 status.text="%d–%d of %d   ·   Teal follows Default"%[start+1,end,roles.size()] if roles else "No matching roles"
 if not roles:
  var empty=g.label("No matching roles",24,34,300,36,15,g.FADE)
  empty.reparent(table,false)
 for i in range(start,end):
  var k=roles[i]
  var d=g.db.types[k]
  var y=TOP-111+(i-start)*ROW
  var role=g.label(d.name,24,y,146,36,14,g.LIGHT)
  role.reparent(table,false)
  role.tooltip_text=d.name+"   /   "+k
  var use=g.button("All",171,y,40,36,share_one.bind(k))
  use.reparent(table,false)
  use.tooltip_text="Use this row's default for every civilization"
  cells[k]={}
  picker(k,-1,214,y,212)
  for j in cols:picker(k,int(across.value)+j,431+j*width,y,width-5)

func picker(k,civ,x,y,w):
 var options=plan.choices[k]
 var keys=options.keys()
 var token=plan.get_cell(k,civ)
 var labels=options.values().map(func(m):return m.label)
 if civ>=0:
  keys.push_front("")
  labels.push_front("Default · "+options[plan.get_cell(k,-1)].label)
 var n=g.choice(labels,keys.find(token),x,y,w,func(i):change(k,civ,keys[i]),36)
 n.reparent(table,false)
 n.focus_mode=Control.FOCUS_ALL
 n.mouse_filter=Control.MOUSE_FILTER_PASS
 n.add_theme_font_size_override("font_size",14)
 n.add_theme_color_override("font_color",g.GOLD if civ<0 else g.LIGHT if token else Color("88caba"))
 n.tooltip_text=labels[n.selected]
 if civ>=0 and not token:n.text="Default · "+options[plan.get_cell(k,-1)].label.get_slice(" · ",1)
 cells[k][civ]=n

func commit(before):
 if before==plan.edits:return
 previous=before
 undo_button.disabled=false
 plan.refresh()
 g.vis.sync_study()
 g.save_profile()
 draw_rows()

func change(k,civ,token):
 var before=plan.edits.duplicate(true)
 plan.put(k,civ,token)
 commit(before)

func share_one(k):
 var before=plan.edits.duplicate(true)
 plan.share(k,plan.keys.size())
 commit(before)

func share_all():
 var before=plan.edits.duplicate(true)
 for k in plan.choices:plan.share(k,plan.keys.size())
 commit(before)

func reset_all():
 var before=plan.edits
 plan.edits={}
 commit(before)

func undo():
 if previous==null:return
 plan.edits=previous
 previous=null
 undo_button.disabled=true
 plan.refresh()
 g.vis.sync_study()
 g.save_profile()
 draw_rows()

func choose_file():
 var file=FileDialog.new()
 file.file_mode=FileDialog.FILE_MODE_OPEN_FILE
 file.access=FileDialog.ACCESS_FILESYSTEM
 file.filters=PackedStringArray(["*.json ; Model assignments"])
 add_child(file)
 file.file_selected.connect(import_file)
 file.visibility_changed.connect(func():if not file.visible:file.queue_free())
 file.popup_centered_ratio(.75)

func import_file(path):
 var file=FileAccess.open(path,FileAccess.READ)
 var before=plan.edits.duplicate(true)
 if not file or file.get_length()>1048576 or not plan.import_plan(JSON.parse_string(file.get_as_text())):
  var alert=AcceptDialog.new()
  add_child(alert)
  alert.dialog_text="Unrecognized plan or unavailable model. No changes made."
  alert.confirmed.connect(alert.queue_free)
  alert.popup_centered()
  return
 commit(before)
 status.text="Imported model assignments"
