extends RefCounted
# Original presentation palettes for existing impact signals. These are
# deliberately artistic, not estimates of effect size, force or damage.
# Every style uses the same existing particle count, timing and scale.
const EARTH={
 "flash":Color(1.,.88,.59), "shape":2, "first":1, "second":2,
 "fire":Color(1.,.96,.81), "after":Color(.94,.81,.58,.92),
 "dust":Color(.66,.56,.40,.75), "smoke":Color(.38,.34,.28,.6), "debris":Color(.22,.18,.13,.95),
 "hud_dust":Color(1.,.91,.74), "hud_smoke":Color(.91,.84,.72),
 "ring":Color(1.,.80,.51), "ray":Color(1.,.83,.46)
}
const CINDER={
 "flash":Color(1.,.60,.24), "shape":0, "first":1, "second":1,
 "fire":Color(1.,.86,.63), "after":Color(1.,.68,.41,.92),
 "dust":Color(.68,.43,.26,.75), "smoke":Color(.30,.23,.22,.6), "debris":Color(.27,.15,.10,.95),
 "hud_dust":Color(1.,.76,.55), "hud_smoke":Color(.78,.65,.61),
 "ring":Color(1.,.65,.36), "ray":Color(1.,.65,.26)
}
const PEARL={
 "flash":Color(.74,.93,1.), "shape":4, "first":0, "second":2,
 "fire":Color(.66,.86,1.), "after":Color(.52,.73,1.,.92),
 "dust":Color(.65,.70,.75,.75), "smoke":Color(.28,.35,.43,.6), "debris":Color(.54,.62,.72,.95),
 "hud_dust":Color(.83,.93,1.), "hud_smoke":Color(.67,.80,.94),
 "ring":Color(.64,.86,1.), "ray":Color(.82,.95,1.)
}

# Interpret only the already received game presentation category. No
# event is created, reclassified or given a different gameplay meaning.
static func for_event(key):
 match key:
  "bomber","heavyBomber":return CINDER
  "mlrs","dongfeng","missileSub":return PEARL
  _:return EARTH

static func for_casualty(style,definition):
 if style=="wreck":return CINDER
 if definition.get("air",false) or definition.get("sea",false):return PEARL
 return EARTH

static func tint(color:Color,alpha:float)->Color:
 return Color(color.r,color.g,color.b,alpha)
