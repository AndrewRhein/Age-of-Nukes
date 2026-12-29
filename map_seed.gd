extends RefCounted
# Match seeds retain the original bridge random range (0 through 2^31-2).
const MAX_SEED=2147483646

static func parse(value)->int:
 if not value is String:return -1
 var s=value.strip_edges()
 if s.is_empty() or s.length()>10:return -1
 for c in s:
  if c<"0" or c>"9":return -1
 var n=int(s)
 return n if n<=MAX_SEED else -1

static func normalized(value)->String:
 var n=parse(value)
 return str(n) if n>=0 else ""
