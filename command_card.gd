extends RefCounted
# Presentation-only helpers for the existing field actions. Labels never
# replace the command key, or infer a game effect from an icon or art asset.
const Manual=preload("res://field_manual.gd")
const CAPTIONS={
 "homebase":"HQ","idle":"Idle","workers":"Workers","army":"Army","production":"Projects","clear":"Clear","center":"Center","map":"Map",
 "hq":"HQ","home":"House","flats":"Apts","office":"Office","farm":"Barn","field":"Field","lumber":"Lumber","mine":"Mining","market":"Market","townCenter":"Town","university":"Study","oil":"Oil","refinery":"Refinery","dock":"Dock","port":"Port","airport":"Airport","runway":"Runway","power":"Power","hospital":"Hospital","road":"Road","bridge":"Bridge","worker":"Worker","trade":"Truck","cargo":"Cargo","fishing":"Fishing",
 "rally":"Rally","stop":"Stop","vision":"Sight","fish":"Fish","demolition":"Remove","repeatWorkers":"Repeat","buildPriority":"Priority","communityWorkday":"Workday",
 "districtHousing":"Housing","districtExchange":"Exchange","districtCancel":"Cancel","annexFood":"Food","annexTimber":"Timber","annexSteel":"Steel","annexCancel":"Cancel",
 "civicRelief":"Relief","civicSettlers":"Invite","civicRenewal":"Renew","sanctuaryCharter":"Charter","sanctuaryCancel":"Cancel","sanctuaryArchive":"Archive","sanctuaryArchiveCancel":"Cancel","invoker":"Invoker","invokerHush":"Hush","invokerStone":"Stone","invokerTide":"Tide","invokerMend":"Mend","invokerCancel":"Cancel",
 "tools":"Tools","agricultureII":"Farm II","agricultureIII":"Farm III","forestryII":"Wood II","forestryIII":"Wood III","miningII":"Steel II","miningIII":"Steel III","tradeRoute":"Freight",
 "lock":"Lock","unlock":"Unlock","unload":"Unload","engineering":"Build","orders":"Orders"
}
static func caption(key,font,width)->String:
 var label=str(CAPTIONS.get(key,""))
 return label if Manual.measure(label,width,font,10) else ""

# Layout text as independently styled logical sections, never cut a resource
# value, unavailable reason or keyboard chord to fit a fixed-height tooltip.
# Current shipped text fits at the supported 1024x600 desktop minimum.
static func layout(viewport:Vector2,top:float,mouse:Vector2,title:String,sections:Array,title_font:Font,body_font:Font,bold_font:Font)->Dictionary:
 var width=minf(484.,viewport.x-16.)
 var inner=width-32.
 var rows=[]
 var y=12.
 for line in Manual.wrap_words(title,inner,title_font,18):
  rows.append({"text":line,"font":title_font,"size":18,"tone":"title","baseline":y+title_font.get_ascent(18)})
  y+=ceilf(title_font.get_height(18))+2.
 y+=6.
 for section in sections:
  if str(section.text).is_empty():continue
  var bold=section.get("bold",false)
  var font=bold_font if bold else body_font
  var fs=int(section.get("size",14))
  for line in Manual.wrap_words(section.text,inner,font,fs):
   rows.append({"text":line,"font":font,"size":fs,"tone":section.get("tone","body"),"baseline":y+font.get_ascent(fs)})
   y+=ceilf(font.get_height(fs))+2.
  y+=5.
 var height=y+7.
 var x=clampf(mouse.x-85.,8.,viewport.x-width-8.)
 # For a top bar control place immediately underneath; otherwise stay above
 # the command pane. Clamp to viewport in both dimensions.
 var target=37. if mouse.y<32. else top-height-7.
 var py=clampf(target,5.,maxf(5.,viewport.y-height-5.))
 return {"rect":Rect2(x,py,width,height),"rows":rows,"width":inner}
