extends RefCounted
# A common local extraction rate for all seats. Normal is the old opening.
const OPTIONS=[50,100,150,200]
const NAMES=["Slow · 50%","Normal · 100%","Fast · 150%","Very fast · 200%"]
const NORMAL=100

static func normalized(value)->int:
 if value is int and value in OPTIONS:return value
 # Shared setup JSON represents whole numbers as floats on some versions.
 if value is float and is_finite(value) and value==floorf(value) and int(value) in OPTIONS:return int(value)
 return NORMAL
