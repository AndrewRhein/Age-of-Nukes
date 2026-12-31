// Draws one soldier's sheet: a row per pose, a column per direction. This is the
// slowest part of the bake, so a sheet whose figures, size and light are the same
// as last time is kept (bake_cache.mjs), whatever else changed around it.
import {createRequire} from 'node:module'
import {photo} from './photo.mjs'
import {raster} from './raster.mjs'
import {remember} from './bake_cache.mjs'
const {PNG}=createRequire(new URL('../vehicle-models/tools/package.json',import.meta.url))('pngjs')
const draws={photo,raster}
// `look` is the last argument of the drawing function. `border` names a sheet
// whose figures must stay clear of the edges of their tiles.
export function drawSheet(kind,frames,{n,dirs,frame,look,border=''}){
 const figures=frames.flatMap(parts=>Object.entries(parts).flatMap(([part,m])=>[part,...['vertices','indices','paint',...m.ids?['ids']:[]].map(k=>Float64Array.from(m[k]))]))
 // Meshes with drawn textures carry more than those three lists.
 if(frames.some(parts=>Object.values(parts).some(m=>m.tex||m.uv)))throw Error('A textured figure cannot be kept by its outline alone')
 return remember('sheet',['tools/sheets.mjs','tools/'+kind+'.mjs'],[JSON.stringify([kind,frames.map(f=>Object.keys(f)),n,dirs,frame,look,border]),...figures],()=>{
  const sheet=new PNG({width:n*dirs,height:n*frames.length})
  for(const [i,parts] of frames.entries())for(let j=0;j<dirs;j++)draws[kind](sheet,i*dirs+j,n,parts,{},j*Math.PI*2/dirs,frame,look)
  if(border){
   let clipped=0
   for(let y=0;y<sheet.height;y++)for(let x=0;x<sheet.width;x++){
    if(x%n!==0&&y%n!==0&&x%n!==n-1&&y%n!==n-1)continue
    if(sheet.data[(x+y*sheet.width)*4+3])clipped++
   }
   if(clipped)throw Error('Infantry frames touch atlas edges: '+border+' '+clipped)
  }
  return PNG.sync.write(sheet)
 })
}
