extends RefCounted
# Durable local scenario writes. The caller owns validation and explicit
# overwrite consent. Never open the destination with a truncating mode.
# A verified same-directory stage protects existing bytes during writes; a
# verified backup permits recovery if a platform replacement fails.
static func _read(dir:DirAccess,folder:String,name:String,limit:int)->Dictionary:
 if dir.is_link(name) or dir.dir_exists(name):return {"ok":false,"error":"Destination is a link or directory."}
 if not dir.file_exists(name):return {"ok":true,"exists":false,"bytes":PackedByteArray()}
 var f=FileAccess.open(folder.path_join(name),FileAccess.READ)
 if not f:return {"ok":false,"error":"Cannot read existing file."}
 var length=f.get_length()
 if length>limit:f.close();return {"ok":false,"error":"Existing file exceeds the scenario size limit. Choose a different export location."}
 var bytes=f.get_buffer(length);var stable=f.get_length()==length;f.close()
 if not stable or bytes.size()!=length or dir.is_link(name):return {"ok":false,"error":"File changed while reading."}
 return {"ok":true,"exists":true,"bytes":bytes}

static func _matches(actual:Dictionary,expected:Dictionary)->bool:
 return actual.get("ok",false) and actual.get("exists",false)==expected.get("exists",false) and actual.get("bytes",PackedByteArray())==expected.get("bytes",PackedByteArray())

static func _remove_own(dir:DirAccess,name:String):
 if not name.is_empty() and not dir.is_link(name) and dir.file_exists(name):dir.remove(name)

static func _write_stage(dir:DirAccess,folder:String,name:String,bytes:PackedByteArray,limit:int,mode=0)->Dictionary:
 # Random sibling name, never a known user file or directory.
 if dir.is_link(name) or dir.dir_exists(name) or dir.file_exists(name):return {"ok":false,"created":false}
 var f=FileAccess.open(folder.path_join(name),FileAccess.WRITE)
 if not f:return {"ok":false,"created":false}
 if mode!=0 and FileAccess.set_unix_permissions(folder.path_join(name),mode)!=OK:f.close();return {"ok":false,"created":true}
 f.store_buffer(bytes);f.flush();var status=f.get_error();f.close()
 return {"created":true,"ok":status==OK and _matches(_read(dir,folder,name,limit),{"exists":true,"bytes":bytes})}

static func _fail(dir:DirAccess,folder:String,stage:String,backup:String,message:String,retain_backup=false)->Dictionary:
 _remove_own(dir,stage)
 if retain_backup and not backup.is_empty():
  return {"ok":false,"error":message+" Previous bytes retained at: "+folder.path_join(backup)}
 _remove_own(dir,backup)
 return {"ok":false,"error":message}

# A content-addressed local library must never replace a different file,
# even if a name conflict appears after the editor's first lookup.
static func available_exact(path:String,canonical:String,limit:int)->bool:
 var absolute=ProjectSettings.globalize_path(path);var folder=absolute.get_base_dir();var dir=DirAccess.open(folder)
 if dir==null:return false
 var actual=_read(dir,folder,absolute.get_file(),limit)
 return actual.get("ok",false) and (not actual.get("exists",false) or actual.get("bytes",PackedByteArray())==canonical.to_utf8_buffer())

static func write_exact(path:String,canonical:String,digest:String,limit:int,replace_existing=true)->Dictionary:
 var bytes=canonical.to_utf8_buffer()
 if bytes.is_empty() or bytes.size()>limit or canonical.sha256_text()!=digest:return {"ok":false,"error":"Exact validated scenario bytes are unavailable."}
 var absolute=ProjectSettings.globalize_path(path)
 var folder=absolute.get_base_dir();var name=absolute.get_file()
 var dir=DirAccess.open(folder)
 if dir==null or name.is_empty() or name in [".",".."]:return {"ok":false,"error":"Cannot open the destination directory."}
 var prior=_read(dir,folder,name,limit)
 if not prior.ok:return prior
 var desired={"exists":true,"bytes":bytes}
 # Same canonical bytes: no write, backup or timestamp change.
 if _matches(prior,desired) and FileAccess.get_sha256(absolute)==digest:return {"ok":true}
 var previous=bool(prior.exists)
 if previous and not replace_existing:return {"ok":false,"error":"Local scenario filename conflict; choose Export JSON to replace a file explicitly."}
 var mode=0;var prior_hash=""
 if previous:
  # Preserve normal write-access behavior. READ_WRITE does not truncate;
  # on a protected file do not bypass that protection through a rename.
  var old=FileAccess.open(absolute,FileAccess.READ_WRITE)
  if not old:return {"ok":false,"error":"Existing file is not writable. Choose another export location."}
  old.close()
  prior_hash=FileAccess.get_sha256(absolute)
  if prior_hash.is_empty():return {"ok":false,"error":"Could not verify the existing file digest."}
  if OS.get_name()!="Windows":mode=FileAccess.get_unix_permissions(absolute)
 var nonce=Crypto.new().generate_random_bytes(16).hex_encode()
 var stage=".aon-scenario-"+nonce+".stage";var backup=".aon-scenario-"+nonce+".backup" if previous else ""
 for candidate in [stage,backup]:
  if not candidate.is_empty() and (dir.is_link(candidate) or dir.file_exists(candidate) or dir.dir_exists(candidate)):return {"ok":false,"error":"Temporary file name conflict. Retry export."}
 var staged=_write_stage(dir,folder,stage,bytes,limit,mode)
 if not staged.ok or FileAccess.get_sha256(folder.path_join(stage))!=digest:
  return _fail(dir,folder,stage if staged.created else "","","Scenario staging failed verification; the destination was not replaced.")
 if previous:
  var backed=_write_stage(dir,folder,backup,prior.bytes,limit,mode)
  if not backed.ok or FileAccess.get_sha256(folder.path_join(backup))!=prior_hash:return _fail(dir,folder,stage,backup if backed.created else "","Could not verify a backup; the destination was not replaced.")
 # Recheck after all fallible writes. Do not replace a changed, newly-created,
 # linked, or directory destination. If it changed externally, leave a
 # verified copy of the prior bytes for explicit user recovery.
 if not _matches(_read(dir,folder,name,limit),prior) or previous and FileAccess.get_sha256(absolute)!=prior_hash:
  return _fail(dir,folder,stage,backup,"Destination changed before replacement; it was not overwritten.",previous)
 var replacement=dir.rename(stage,name)
 var actual=_read(dir,folder,name,limit)
 if _matches(actual,desired) and FileAccess.get_sha256(absolute)==digest:
  _remove_own(dir,stage);_remove_own(dir,backup)
  var retained=not backup.is_empty() and (dir.file_exists(backup) or dir.is_link(backup))
  return {"ok":true,"warning":"Previous backup retained at: "+folder.path_join(backup) if retained else ""}
 if _matches(actual,prior):return _fail(dir,folder,stage,backup,"Replacement failed ("+error_string(replacement)+"); the previous destination is unchanged.")
 # Only restore to a definitely absent destination. Unknown/new bytes may
 # belong to another writer; never overwrite them during automatic rollback.
 if previous and actual.get("ok",false) and not actual.get("exists",false) and not dir.is_link(name) and not dir.dir_exists(name):
  # Restore from another verified stage; the sole backup never moves until
  # the original destination is independently verified again.
  _remove_own(dir,stage)
  var recovery=_write_stage(dir,folder,stage,prior.bytes,limit,mode)
  if recovery.ok and FileAccess.get_sha256(folder.path_join(stage))==prior_hash and _matches(_read(dir,folder,name,limit),{"exists":false,"bytes":PackedByteArray()}):
   if dir.rename(stage,name)==OK and _matches(_read(dir,folder,name,limit),prior) and FileAccess.get_sha256(absolute)==prior_hash:
    return _fail(dir,folder,stage,backup,"Replacement failed; the previous file was restored.")
  if not recovery.created:stage=""
 # The verified backup is intentionally retained if the destination is no
 # longer known to contain its original bytes. A process crash may likewise
 # leave a recognizable stage/backup sibling; neither is a library JSON.
 return _fail(dir,folder,stage,backup,"Replacement could not be verified.",previous)
