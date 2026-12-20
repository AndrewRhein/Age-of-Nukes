// contact sheet: node sheet.js out.png view id1 id2 ...  (reads /home/user/kit/renders/<id>_<view>.png)
const fs=require('fs'),{PNG}=require('pngjs');
const [out,view,...ids]=process.argv.slice(2); const cols=Math.min(5,ids.length), rows=Math.ceil(ids.length/cols);
const cw=500,ch=350; const o=new PNG({width:cw*cols,height:ch*rows});
ids.forEach((id,i)=>{const p=PNG.sync.read(fs.readFileSync(`/home/user/kit/renders/${id}_${view}.png`));
 const ox=(i%cols)*cw, oy=Math.floor(i/cols)*ch;
 for(let y=0;y<ch;y++)for(let x=0;x<cw;x++){const s=((y*2)*p.width+(x*2))*4,d=((oy+y)*o.width+ox+x)*4;for(let j=0;j<4;j++)o.data[d+j]=p.data[s+j];}});
fs.writeFileSync(out,PNG.sync.write(o));
