extends VBoxContainer
## Authored fixed team assignments only. No independent pairwise relationship edits.
signal team_requested(revision:int,seat:int,color:int,team:int)
const GOLD=Color("edc889")
const MUTED=Color("a2b7bf")
const LIGHT=Color("e4edea")
const ALLY=Color("a1d3a2")
const MATRIX_WIDTH=44
const MATRIX_HEIGHT=19
var snapshot:Array=[]
var map_key=""
var revision=-1
var locked=false
var matrix:ScrollContainer
var pickers:Dictionary={}
var rows:Dictionary={}
var cells:Dictionary={}
var title_label:Label
static func effective_team(seats:Array,map:String,i:int)->int:
 return int(i%2+1) if map=="team-islands" else int(seats[i].team)
static func relationship(seats:Array,map:String,a:int,b:int)->String:
 if a==b:return "Self"
 var team=effective_team(seats,map,a)
 return "Teammate" if team>0 and team==effective_team(seats,map,b) else "Separate"
static func team_name(team:int)->String:
 return "No team" if team==0 else "Team %d"%team
func attach_matrix(parent:Control):
 matrix=ScrollContainer.new()
 matrix.name="ScenarioTeamMatrix"
 matrix.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_AUTO
 matrix.vertical_scroll_mode=ScrollContainer.SCROLL_MODE_AUTO
 parent.add_child(matrix)
func label(parent:Control,value:String,color:Color=LIGHT,font_size:int=13)->Label:
 var l=Label.new()
 l.text=value;l.add_theme_color_override("font_color",color);l.add_theme_font_size_override("font_size",font_size)
 parent.add_child(l)
 return l
func clear_children(node:Control):
 for child in node.get_children():
  node.remove_child(child);child.queue_free()
func setup(seats:Array,map:String,rev:int,is_locked:bool,names:Array,colors:Array):
 if seats==snapshot and map==map_key and rev==revision and is_locked==locked:return
 snapshot=seats.duplicate(true);map_key=map;revision=rev;locked=is_locked
 clear_children(self);clear_children(matrix);pickers.clear();rows.clear();cells.clear()
 add_theme_constant_override("separation",5)
 var islands=map=="team-islands"
 title_label=label(self,"Fixed team assignments",GOLD,15)
 var intro=label(self,"Team Islands uses fixed alternating teams. Stored choices are kept for other maps." if islands else "Shared team 1–6 means teammates. No team means a separate player.",MUTED,12)
 intro.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 for team in range(7):
  var group=[]
  for i in snapshot.size():
   if effective_team(snapshot,map_key,i)==team:group.append(i)
  if group.is_empty():continue
  label(self,("Independent players" if team==0 else "Team %d"%team)+" · %d"%group.size(),GOLD,13)
  for i in group:
   var seat=snapshot[i]
   var row=HBoxContainer.new();row.add_theme_constant_override("separation",5);add_child(row);rows[i]=row
   var color_index=int(seat.color)
   var color_name=str(colors[color_index]) if color_index>=0 and color_index<colors.size() else "Unknown"
   var who=label(row,"P%d · %s · %s"%[i+1,"AI" if seat.bot else "Human",color_name],LIGHT,12)
   who.size_flags_horizontal=Control.SIZE_EXPAND_FILL;who.clip_text=true
   var civ=str(names[i]) if i<names.size() else str(seat.civ)
   who.tooltip_text="Seat %d · %s · %s"%[i+1,color_name,civ]
   var picker=OptionButton.new();picker.name="TeamSeat%d"%(i+1);picker.fit_to_longest_item=false;picker.clip_text=true;picker.custom_minimum_size=Vector2(109,28);row.add_child(picker)
   for t in range(7):picker.add_item(team_name(t),t)
   picker.select(int(seat.team));picker.disabled=islands or locked
   picker.tooltip_text="Stored: "+team_name(int(seat.team))+"; effective: "+team_name(team) if islands else "Assign only this seat's existing fixed team."
   picker.item_selected.connect(_picked.bind(rev,i,color_index,picker))
   pickers[i]=picker
 if islands:
  var stored_note=label(self,"Disabled selectors show stored choices; group headings show effective teams.",MUTED,12)
  stored_note.autowrap_mode=TextServer.AUTOWRAP_WORD_SMART
 _build_matrix()
func _picked(index:int,rev:int,i:int,color:int,picker:OptionButton):
 if rev!=revision or locked or map_key=="team-islands" or i<0 or i>=snapshot.size() or pickers.get(i)!=picker or int(snapshot[i].color)!=color or index<0 or index>=7:return
 var team=picker.get_item_id(index)
 if team!=int(snapshot[i].team):team_requested.emit(rev,i,color,team)
func _build_matrix():
 var content=VBoxContainer.new();content.add_theme_constant_override("separation",2);matrix.add_child(content)
 var legend=label(content,"Relationships · S = self · T = teammate · – = separate",GOLD,13)
 legend.tooltip_text="Derived from the existing fixed map/team assignments. No independent pairwise changes."
 var grid=GridContainer.new();grid.columns=snapshot.size()+1;grid.add_theme_constant_override("h_separation",3);grid.add_theme_constant_override("v_separation",1);content.add_child(grid)
 _cell(grid,"",MUTED)
 for i in snapshot.size():_cell(grid,"P%d"%(i+1),LIGHT)
 for i in snapshot.size():
  _cell(grid,"P%d"%(i+1),LIGHT)
  for j in snapshot.size():
   var rel=relationship(snapshot,map_key,i,j)
   var fill=Color("5f4a2e") if rel=="Self" else Color("294b39") if rel=="Teammate" else Color("1a303b")
   var cell=_cell(grid,"S" if rel=="Self" else "T" if rel=="Teammate" else "–",ALLY if rel=="Teammate" else MUTED if rel=="Separate" else GOLD,fill)
   cell.tooltip_text="P%d / P%d: %s"%[i+1,j+1,rel]
   cell.name="Relationship%d_%d"%[i+1,j+1]
   cells[Vector2i(i,j)]=cell
func _cell(parent:Control,value:String,color:Color,fill:Color=Color("263d48"))->Label:
 var tile=PanelContainer.new();parent.add_child(tile)
 var style=StyleBoxFlat.new();style.bg_color=fill
 style.set_content_margin_all(0.);style.set_corner_radius_all(2)
 tile.add_theme_stylebox_override("panel",style)
 var l=label(tile,value,color,13)
 l.custom_minimum_size=Vector2(MATRIX_WIDTH,MATRIX_HEIGHT)
 l.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
 l.vertical_alignment=VERTICAL_ALIGNMENT_CENTER
 l.mouse_filter=Control.MOUSE_FILTER_STOP
 return l
