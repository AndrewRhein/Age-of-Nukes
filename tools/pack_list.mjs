// What is inside a packed game: a fingerprint for the whole and for each part of
// it, from the checksums Godot stores per file. Two builds with the same
// fingerprint hold the same files, byte for byte.
//
//   node tools/pack_list.mjs "Age of Nukes.pck"          fingerprints
//   node tools/pack_list.mjs "Age of Nukes.pck" files    every file as well
import fs from 'node:fs'
import {createHash} from 'node:crypto'
const [,,file,all]=process.argv,fd=fs.openSync(file)
const at=(n,from)=>{const b=Buffer.alloc(n);if(fs.readSync(fd,b,0,n,from)<n)throw Error('The pack is cut short');return b}
const head=at(112,0)
if(head.toString('latin1',0,4)!=='GDPC')throw Error('Not a Godot pack: '+file)
const version=head.readUInt32LE(4)
if(version<2||version>4)throw Error('Unknown pack version '+version)
let from=version>2?Number(head.readBigUInt64LE(32)):96
const size=fs.fstatSync(fd).size,table=at(size-from>2**26&&version===2?2**26:size-from,from)
let p=0
const count=table.readUInt32LE(p);p+=4
const files=[]
for(let i=0;i<count;i++){
 const n=table.readUInt32LE(p);p+=4
 const name=table.toString('utf8',p,p+n).replace(/\0+$/,'');p+=n
 p+=8
 const bytes=Number(table.readBigUInt64LE(p));p+=8
 files.push([name.replace('res://',''),bytes,table.toString('hex',p,p+16)]);p+=20
}
files.sort((a,b)=>a[0]<b[0]?-1:1)
const print=list=>createHash('sha256').update(JSON.stringify(list)).digest('hex').slice(0,16)
// Godot writes the packed main scene with a new random id on every export, even of
// an untouched project. It holds one node and the name of main.gd.
const steady=files.filter(f=>!/^\.godot\/exported\/.*-main\.scn$/.test(f[0]))
const parts={}
for(const f of steady)(parts[f[0].includes('/')?f[0].split('/').slice(0,2).join('/').replace(/^(?!\.godot).*?\/.*/,m=>m.split('/')[0]):'scripts and scenes']??=[]).push(f)
for(const [name,list] of Object.entries(parts))console.log('Contents of '+name+': '+print(list)+' ('+list.length+' files, '+(list.reduce((n,f)=>n+f[1],0)/1e6).toFixed(1)+' MB)')
console.log('Contents of the whole pack: '+print(steady)+' ('+steady.length+' files)')
if(all)for(const f of files)console.log(f[2]+' '+f[1]+' '+f[0])
