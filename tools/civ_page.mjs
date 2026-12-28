// A web page with a picture of everything a custom civ brings, made from its baked
// art, for its author to look at without starting the game (node tools/civ.mjs look).
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {types} from '../engine/sim.mjs'
import {civs} from '../engine/civs.mjs'
const {createCanvas,Image}=createRequire(new URL('../vehicle-models/tools/package.json',import.meta.url))('@napi-rs/canvas')
const load=f=>{const im=new Image();im.src=fs.readFileSync(f);return im}
const safe=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])
export function page(key){
 const civ=civs.find(c=>c.key===key),{catalog}=JSON.parse(fs.readFileSync('data/civ-'+key+'.json','utf8'))
 const own=Object.keys(catalog).length,atlas=own?load('art/shared-civ-'+key+'.png'):null
 const cut=(im,x,y,w,h,W,H)=>{const c=createCanvas(W,H),g=c.getContext('2d');g.drawImage(im,x,y,w,h,0,0,W,H);return 'data:image/webp;base64,'+c.toBuffer('image/webp',88).toString('base64')}
 const side=256,groups={People:[],Vehicles:[],Buildings:[]}
 for(const [k,e] of Object.entries(catalog)){
  const d=types[k];if(!d||e.portrait===undefined)continue
  let extra=''
  if(d.b&&e.texture){const im=load('art/buildings/'+e.texture.replace(/^b:/,'')+'.png');extra=`<img class=stages src="${cut(im,0,0,im.width,im.height,900,150)}" alt="Construction and ruins">`}
  groups[d.b?'Buildings':d.category==='Infantry'||k==='worker'?'People':'Vehicles'].push(`<figure${extra?' class=wide':''}><img src="${cut(atlas,e.portrait%16*side,Math.floor(e.portrait/16)*side,side,side,side,side)}" alt="">${extra}<figcaption>${safe(civ.names?.[k]||d.name)}<small>${k}</small></figcaption></figure>`)
 }
 const html=`<!DOCTYPE html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width"><title>${safe(civ.name)}</title><style>body{background:#5f6d45;color:#fff;font:16px system-ui,sans-serif;margin:2rem}h1{margin:0}h2{margin:2rem 0 .5rem}div{display:flex;flex-wrap:wrap;gap:12px}figure{margin:0;background:#0002;border-radius:8px;padding:8px;text-align:center;width:180px}figure.wide{width:560px;display:grid;grid-template-columns:150px 1fr;align-items:center}img{width:100%}figcaption{grid-column:1/-1}small{display:block;opacity:.7}</style><h1>${safe(civ.name)}</h1><p>${safe(civ.title||'')}</p>${Object.entries(groups).filter(g=>g[1].length).map(([t,l])=>`<h2>${t}</h2><div>${l.join('')}</div>`).join('')||'<p>No art of its own yet.</p>'}</html>`
 fs.mkdirSync('civ-pages',{recursive:true})
 fs.writeFileSync('civ-pages/'+key+'.html',html)
 return 'civ-pages/'+key+'.html'
}
