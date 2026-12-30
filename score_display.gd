extends RefCounted
# The score strip is local presentation only. Display the two public totals
# actually received for a seat, never derive a score from units or the private
# spectator table and never reserve space for a missing snapshot response.
static func read(cfg:ConfigFile)->bool:
 var value=cfg.get_value("options","player_scores_visible",true)
 return value if value is bool else true

static func write(cfg:ConfigFile,visible:bool):
 cfg.set_value("options","player_scores_visible",visible)

static func total(value)->bool:
 return (value is int or value is float) and is_finite(float(value)) and absf(float(value))<9.0e18

static func received(raw,players,palette)->Array:
 var rows=[]
 if not raw is Array or not players is Array or not (palette is Array or palette is PackedColorArray):return rows
 for seat in mini(raw.size(),mini(players.size(),palette.size())):
  var score=raw[seat]
  var player=players[seat]
  if not (score is Array and score.size()==2 and total(score[0]) and total(score[1])):continue
  if not (player is Dictionary and player.get("name") is String and palette[seat] is Color):continue
  rows.append([seat,score[0],score[1]])
 return rows
