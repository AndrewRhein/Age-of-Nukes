// Writes art/grain.png, the noise the hull paint in real.gdshaderinc reads.
// Red is plain value noise over 64 cells, green four octaves of it over 32,
// and both repeat without a seam. Working the same noise out for every pixel
// of every vehicle used to be the largest cost of a big battle.
//   node tools/grain.mjs
import fs from 'node:fs'
import {createRequire} from 'node:module'
const {PNG}=createRequire(new URL('../vehicle-models/tools/package.json',import.meta.url))('pngjs')
const S=1024,png=new PNG({width:S,height:S})
const fract=x=>x-Math.floor(x)
const hash=(x,y)=>{let a=fract(x*123.34),b=fract(y*456.21);const d=a*(a+45.32)+b*(b+45.32);a+=d;b+=d;return fract(a*b)}
const noise=(x,y,n)=>{
 const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j
 u=u*u*(3-2*u);v=v*v*(3-2*v)
 const h=(a,b)=>hash((a%n+n)%n,(b%n+n)%n)
 return (h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v
}
for(let y=0;y<S;y++)for(let x=0;x<S;x++){
 const a=(x+.5)/S,b=(y+.5)/S,o=(y*S+x)*4,p=a*32,q=b*32
 const sum=noise(p,q,32)*.5+noise(p*2+7,q*2+7,64)*.27+noise(p*4+3,q*4+3,128)*.15+noise(p*8,q*8,256)*.08
 png.data[o]=Math.round(noise(a*64,b*64,64)*255)
 png.data[o+1]=Math.round(sum*255)
 png.data[o+2]=0;png.data[o+3]=255
}
fs.writeFileSync('art/grain.png',PNG.sync.write(png))
