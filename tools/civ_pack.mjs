// Packs baked and imported civs for the installed game: one zip per civ and the
// list of them. A zip holds pictures, models and plain data, never code.
//   node tools/civ_pack.mjs <folder>      after tools/bake.mjs and Godot's import
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import {createHash} from 'node:crypto'
import {civs} from '../engine/civs.mjs'
const out=process.argv[2]
if(!out)throw Error('Where to? node tools/civ_pack.mjs <folder>')
fs.mkdirSync(out,{recursive:true})
const sorted=folder=>fs.readdirSync(folder,{recursive:true}).map(f=>folder+'/'+f.replaceAll(path.sep,'/')).sort()
// The same files always give the same zip: no dates, and in order of name.
export function zip(files){
 const parts=[],table=[];let at=0
 for(const [name,data] of files){
  const small=zlib.deflateRawSync(data,{level:9}),packed=small.length<data.length*.97,body=packed?small:data,title=Buffer.from(name),h=Buffer.alloc(46)
  h.writeUInt32LE(0x02014b50,0);h.writeUInt16LE(20,4);h.writeUInt16LE(20,6);h.writeUInt16LE(0x800,8);h.writeUInt16LE(packed?8:0,10);h.writeUInt16LE(0x21,14)
  h.writeUInt32LE(zlib.crc32(data),16);h.writeUInt32LE(body.length,20);h.writeUInt32LE(data.length,24);h.writeUInt16LE(title.length,28);h.writeUInt32LE(at,42)
  const local=Buffer.alloc(30);local.writeUInt32LE(0x04034b50,0);h.copy(local,4,6,32)
  parts.push(local,title,body);table.push(h,title);at+=30+title.length+body.length
 }
 const list=Buffer.concat(table),end=Buffer.alloc(22)
 end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10);end.writeUInt32LE(list.length,12);end.writeUInt32LE(at,16)
 return Buffer.concat([...parts,list,end])
}
const art=sorted('art'),data=sorted('data'),index=[]
// Whose file it is. The longest name counts: "west" must not get what is "west-coast"'s.
const names=civs.map(c=>c.key).sort((a,b)=>b.length-a.length)
const owner=f=>names.find(k=>new RegExp('(^|[-_/])civ-'+k+'[-./]').test(f))
for(const {key,...civ} of civs){
 const files=[['civs/'+key+'/civ.json',Buffer.from(JSON.stringify(civ))]]
 for(const f of data.filter(f=>owner(f)===key))files.push([f,fs.readFileSync(f)])
 for(const f of art.filter(f=>f.endsWith('.import')&&owner(f)===key)){
  const made=fs.readFileSync(f,'utf8').match(/^dest_files=(\[.*\])$/m)
  if(!made)throw Error(f+' was not imported')
  // Godot gives every import a random id. Without it, art that did not change
  // makes the same file again and nobody has to download it twice.
  files.push([f,Buffer.from(fs.readFileSync(f,'utf8').replace(/^uid=.*\n/m,''))],...JSON.parse(made[1]).map(p=>p.replace('res://','')).map(p=>[p,fs.readFileSync(p)]))
 }
 if(!['data/civ-'+key+'.json','data/meshes-civ-'+key+'.bin','art/flag-civ-'+key+'.png.import'].every(n=>files.some(([f])=>f===n)))throw Error(key+' is not finished: bake and import first')
 const all=zip(files),sha256=createHash('sha256').update(all).digest('hex'),file=key+'.'+sha256.slice(0,12)+'.zip'
 fs.writeFileSync(path.join(out,file),all)
 index.push({name:civ.name,file,sha256})
 console.log(`${civ.name}: ${files.length} files, ${(all.length/1e6).toFixed(1)} MB`)
}
fs.writeFileSync(path.join(out,'index.json'),JSON.stringify(index))
