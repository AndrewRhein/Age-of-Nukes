extends SceneTree
const Display=preload("res://health_display.gd")
const Deck=preload("res://command.gd")
class Field extends "res://main.gd":
 var saves=0
 var drawn=[]
 func _ready():pass
 func _process(_dt):pass
 func save_profile():saves+=1
 func box(x,y,w,h,c):drawn.append([Rect2(x,y,w,h),c])

class Ink:
 var drawn=[]
 func draw_rect(r,c,_fill=true,_width=-1.):drawn.append([r,c])
class Art:
 var textures={}
class Game:
 var hud=Ink.new()
 var vis=Art.new()
 var db={}
 var high_contrast_health=false

var failures=0
func check(ok,why):
 if not ok:
  printerr(why)
  failures+=1

func luminance(c:Color)->float:
 var linear=c.srgb_to_linear()
 return .2126*linear.r+.7152*linear.g+.0722*linear.b

func _init():run.call_deferred()

func run():
 var cfg=ConfigFile.new()
 check(not Display.read(cfg),"Old profiles must default to classic")
 cfg.set_value("options","high_contrast_health","junk")
 check(not Display.read(cfg),"Invalid old preference must default to classic")
 for on in [false,true]:
  Display.write(cfg,on)
  var loaded=ConfigFile.new()
  check(loaded.parse(cfg.encode_to_text())==OK and Display.read(loaded)==on,"Preference did not round-trip")
 check((luminance(Display.FILL)+.05)/(luminance(Display.EMPTY)+.05)>7.,"Alternate palette lacks luminance contrast")
 check(Display.should_draw_field_bar(true,false),"Selected local unit lost its health bar")
 check(Display.should_draw_field_bar(true,true),"Selected enemy in a crowd batch lost its health bar")
 check(not Display.should_draw_field_bar(false,true),"Hover-only crowd unit exposed a health bar")
 var global_setting=ProjectSettings.get_setting("shader_globals/high_contrast_health")
 check(global_setting!=null and global_setting.type=="bool" and not global_setting.value,"Shader must default to classic")
 var game=Field.new()
 for child in [game.world,game.camera,game.ui,game.lens,game.dash,game.chart,game.hud]:game.add_child(child)
 root.add_child(game)
 if is_instance_valid(game.civ_files):game.civ_files.free()
 game.options_ui()
 var choices=game.ui.get_children().filter(func(c):return c is OptionButton and c.get_item_text(0)=="Classic")
 check(choices.size()==1,"Health bar preference missing from options")
 if choices.size()!=1:quit(1);return
 var choice=choices[0]
 check(choice.selected==0 and choice.get_item_text(1)=="High contrast","Health options mislabeled")
 check(game.ui.get_children().all(func(c):return c.position.y>=game.size.y*.5-256 and c.position.y+c.size.y<=game.size.y*.5+256),"Options row escaped panel")
 var untouched=game.profile.duplicate(true)
 var stub=Game.new()
 var deck=Deck.new(stub)
 for on in [true,false]:
  choice.select(int(on))
  choice.item_selected.emit(int(on))
  check(game.high_contrast_health==on and game.profile==untouched,"Local setting changed match defaults")
  game.drawn.clear()
  game.field_health_bar(Vector2(100,100),32,20,.5,Color.BLUE)
  check(game.drawn.size()==4,"Field bar or seat tab missing")
  var height=4 if on else 2
  check(game.drawn[1][0].size==Vector2(32,height) and game.drawn[2][0].size==Vector2(16,height),"Health bar geometry or share changed")
  check(game.drawn[1][0].end.y==78 and game.drawn[1][1]==Display.field_empty(on) and game.drawn[2][1]==Display.field_fill(on),"Palette or upward alignment incorrect")
  check(game.drawn[3][1]==Color.BLUE,"Seat identity tint changed")
  game.drawn.clear()
  game.field_health_bar(Vector2(100,100),32,20,1.5)
  check(game.drawn.size()==3 and game.drawn[2][0].size.x==32,"Full bar overflow or local seat tab")
  stub.high_contrast_health=on
  stub.hud.drawn.clear()
  deck.health_bar(Rect2(0,0,42,8),.5,Color.BROWN,Color.GREEN)
  check(stub.hud.drawn[1][1]==(Display.EMPTY if on else Color.BROWN),"Panel empty track incorrect")
  check(stub.hud.drawn[2][1]==(Display.FILL if on else Color.GREEN) and stub.hud.drawn[2][0].size.x==20,"Panel fill or share incorrect")
  stub.hud.drawn.clear()
  deck.bar(Rect2(0,0,42,8),.5,Color.BROWN,Color.GREEN)
  check(stub.hud.drawn[1][1]==Color.BROWN and stub.hud.drawn[2][1]==Color.GREEN,"Health setting must not change progress or resource bars")
 check(game.saves==2,"UI selection failed to save")
 game.queue_free()
 await process_frame
 if not failures:print("Pass: persistent health display, contrast ratio, thicker field and consistent panel bars, no change to seats or match defaults")
 quit(int(failures>0))
