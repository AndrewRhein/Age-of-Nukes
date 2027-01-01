// Bakes one or more shared vehicles without the whole bake and draws them from
// several sides: node tools/view_unit.mjs walker char2c [--out=/tmp/units] [--stride]
// Writes only to the out folder.
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {types} from '../engine/sim.mjs'
import {drawUnits} from './kit.mjs'
const {PNG}=createRequire(new URL('../vehicle-models/tools/package.json',import.meta.url))('pngjs')
const args=process.argv.slice(2),keys=args.filter(a=>!a.startsWith('--')),out=args.find(a=>a.startsWith('--out='))?.slice(6)||'/tmp/units'
fs.mkdirSync(out,{recursive:true})
const list=[],catalog={},{mounts}=drawUnits(keys,types,catalog,m=>list.push(m)-1)
const S=440,views=[[.7,.55],[2.5,.55],[0,.12],[Math.PI/2,.12],[.7,1.5]]
for(const k of keys){
 const m=catalog[k],png=new PNG({width:S*views.length,height:S}),parts=m.frames[0]
 // Legs at full spread, as visuals.gd stride() poses them.
 if(args.includes('--stride'))parts.forEach(([i],j)=>{
  const a={legL:.42,legR:-.42}[m.keys[j]];if(!a)return
  const v=list[i].vertices;for(let q=0;q<v.length;q+=3){const x=v[q],y=v[q+2];v[q]=x*Math.cos(a)-y*Math.sin(a);v[q+2]=x*Math.sin(a)+y*Math.cos(a)}
 })
 let R=0
 for(const [i,...o] of parts)for(const j of list[i].indices)R=Math.max(R,Math.hypot(list[i].vertices[3*j]+o[0],list[i].vertices[3*j+1]+o[2]),list[i].vertices[3*j+2]+o[1])
 views.forEach(([yaw,pitch],n)=>{
  const z=new Float32Array(S*S).fill(-1e9),c=Math.cos(yaw),s=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),f=S*.46/R
  for(let y=0;y<S;y++)for(let x=0;x<S;x++)png.data.set([150,155,140,255],4*(y*S*views.length+n*S+x))
  for(const [i,...o] of parts){
   const g=list[i],v=g.vertices
   for(let t=0;t<g.indices.length;t+=3){
    const w=[0,1,2].map(j=>{const q=3*g.indices[t+j];return [v[q]+o[0],v[q+2]+o[1],v[q+1]+o[2]]})
    const e=w[1].map((a,j)=>a-w[0][j]),h=w[2].map((a,j)=>a-w[0][j]),N=[e[1]*h[2]-e[2]*h[1],e[2]*h[0]-e[0]*h[2],e[0]*h[1]-e[1]*h[0]],L=Math.hypot(...N)||1
    const light=.5+.5*Math.max(0,(N[0]*.35+N[1]*.8+N[2]*.5)/L)
    const p=w.map(([x,y,d])=>{const a=-x*s+d*c,b=x*c+d*s;return [S/2+a*f,S*.62-((y-R*.3)*cp-b*sp)*f,b*cp+y*sp]})
    const [A,B,C]=p,det=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]);if(Math.abs(det)<1e-6)continue
    const paint=g.paint[t/3],rgb=paint<0?[31,94,240]:[paint>>16&255,paint>>8&255,paint&255]
    for(let y=Math.max(0,Math.ceil(Math.min(A[1],B[1],C[1])));y<=Math.min(S-1,Math.max(A[1],B[1],C[1]));y++)for(let x=Math.max(0,Math.ceil(Math.min(A[0],B[0],C[0])));x<=Math.min(S-1,Math.max(A[0],B[0],C[0]));x++){
     const u=((x-A[0])*(C[1]-A[1])-(y-A[1])*(C[0]-A[0]))/det,q=((B[0]-A[0])*(y-A[1])-(B[1]-A[1])*(x-A[0]))/det
     if(u<0||q<0||u+q>1)continue
     const d=A[2]+u*(B[2]-A[2])+q*(C[2]-A[2]),at=y*S+x
     if(d<=z[at])continue
     z[at]=d;png.data.set([...rgb.map(a=>Math.min(255,a*light*1.15)),255],4*(y*S*views.length+n*S+x))
    }
   }
  }
 })
 fs.writeFileSync(out+'/'+k+'.png',PNG.sync.write(png))
 console.log(k,'parts',m.keys.join('/'),'radius',R.toFixed(2),'tip',m.tip,'mount',mounts[k])
}
