// Headless viewer: runs a gallery page's own script (kit, light, check) on headless WebGL.
// xvfb-run -a node shot.cjs <index.html> <model.js> [--extra kit.js] [--out dir] [--views hero,top] [--id id] [--w 1000 --h 700] [--dist k] [--az --el]
const fs=require('fs'),path=require('path'),vm=require('vm');
const NM=require('path').resolve(__dirname,'../building-standard/bake/node_modules')+'/';
const {createCanvas}=require(NM+'canvas'),THREE=require(NM+'three'),{PNG}=require(NM+'pngjs'),createGL=require(NM+'gl');
const A=process.argv.slice(2),opt={},pos=[];
for(let i=0;i<A.length;i++)A[i].startsWith('--')?(opt[A[i].slice(2)]=opt[A[i].slice(2)]?[].concat(opt[A[i].slice(2)],A[++i]):A[++i]):pos.push(A[i]);
const [page,...models]=pos,OUT=opt.out||'renders',SS=2,W=+(opt.w||1000),H=+(opt.h||700);fs.mkdirSync(OUT,{recursive:true});
const html=fs.readFileSync(page,'utf8'),errs=[];
console.warn=()=>{};console.error=(...a)=>errs.push(a.map(x=>x&&x.stack||String(x)).join(' ').slice(0,600));
const gl=createGL(W*SS,H*SS,{preserveDrawingBuffer:true,antialias:true,alpha:true,premultipliedAlpha:true});if(!gl)throw Error('no WebGL: use xvfb-run');
const tex=gl.texImage2D.bind(gl);
gl.texImage2D=(...a)=>{if(a.length===6&&a[5]&&typeof a[5].getContext==='function'){const c=a[5],d=c.getContext('2d').getImageData(0,0,c.width,c.height);let px=new Uint8Array(d.data.buffer);
  if(flip){const o=new Uint8Array(px.length),r=c.width*4;for(let y=0;y<c.height;y++)o.set(px.subarray(y*r,y*r+r),(c.height-1-y)*r);px=o}
  return tex(a[0],a[1],a[2],c.width,c.height,0,a[3],a[4],px)}return tex(...a)};
let flip=false;const ps=gl.pixelStorei.bind(gl);gl.pixelStorei=(k,v)=>{if(k===gl.UNPACK_FLIP_Y_WEBGL||k===0x9240){flip=!!v;return ps(0x9240,0)}return ps(k,v)};
const resize=gl.getExtension('STACKGL_resize_drawingbuffer');
const el=()=>({style:{},dataset:{},clientWidth:W,clientHeight:H,classList:{add(){},remove(){}},addEventListener(){},removeEventListener(){},setAttribute(){},appendChild(){},remove(){},setPointerCapture(){},set innerHTML(v){},textContent:'',value:''});
const els={};let raf=null,main=null;
function canvasEl(){ // the renderer's canvas; all others are real 2D canvases
  let cw=1,ch=1;const c=el();c.getContext=()=>gl;Object.defineProperty(c,'width',{get:()=>cw,set:v=>{cw=v}});Object.defineProperty(c,'height',{get:()=>ch,set:v=>{ch=v;resize.resize(cw,ch)}});try{Object.defineProperty(gl,'canvas',{value:c,configurable:true})}catch(e){}return c}
global.window=global;global.THREE=THREE;global.devicePixelRatio=SS;global.innerWidth=W;global.innerHeight=H;
global.document={createElement:()=>{const c=createCanvas(1,1);c.style={};return c},createElementNS:()=>main??=canvasEl(),getElementById:i=>els[i]??=el(),querySelectorAll:()=>[],documentElement:el(),body:el()};
global.matchMedia=()=>({matches:true});global.addEventListener=()=>{};global.ResizeObserver=class{constructor(f){this.f=f}observe(){}};
global.location={hash:'',search:''};global.history={replaceState(){}};global.requestAnimationFrame=f=>{raf=f};
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).filter(s=>s.includes('window.KIT'));
vm.runInThisContext(scripts[0].replace(/mapSize\.set\(4096, 4096\)/,'mapSize.set(2048, 2048)'),{filename:'viewer'});
for(const f of [].concat(opt.extra||[],models))try{vm.runInThisContext(fs.readFileSync(f,'utf8'),{filename:f})}catch(e){errs.push(f+': '+(e.stack||e).split('\n').slice(0,4).join(' | '))}
const VIEWS={hero:[.72,.55],front:[1.75,.18],rear:[-2.3,.45],top:[.72,1.45],low:[-.9,.08],game:[.7854,.5236],close:[.7854,.5236,.5],left:[-.3,.45],back:[3.93,.5236]};
const B=!!global.registerBuilding,ids=opt.id?[].concat(opt.id):VEHICLES.filter(v=>!v.id.includes('--')).map(v=>v.id);
const shot=file=>{raf();const n=main.width,m=main.height,px=new Uint8Array(n*m*4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,n,m,gl.RGBA,gl.UNSIGNED_BYTE,px);
 const o=new PNG({width:W,height:H}),bg=B?[104,128,72]:[42,54,46];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const s=[0,0,0,0];for(let j=0;j<SS;j++)for(let i=0;i<SS;i++){const p=((m-1-Math.min(m-1,Math.floor((y+(j+.5)/SS)*m/H)))*n+Math.min(n-1,Math.floor((x+(i+.5)/SS)*n/W)))*4;for(let k=0;k<4;k++)s[k]+=px[p+k]}const q=(y*W+x)*4,a=s[3]/(255*SS*SS);for(let k=0;k<3;k++)o.data[q+k]=Math.min(255,s[k]/(SS*SS)+bg[k]*(1-a));o.data[q+3]=255}
 fs.writeFileSync(file,PNG.sync.write(o))};
if(!VEHICLES.length){console.log(JSON.stringify({errors:errs}));process.exit(1)}
window.__noMerge=true;__startViewer();
const bounds=()=>{const r=__check();if(B){const X=new THREE.Box3(),b=new THREE.Box3();__root().traverse(o=>{if(o.isMesh&&o.name!=='terrain')X.union(b.setFromObject(o))});const s=X.getSize(new THREE.Vector3());delete r.size;r.footprint=[s.x,s.z].map(v=>+v.toFixed(1));r.height=+s.y.toFixed(1)}r.floating=r.floating.length>25?[...r.floating.slice(0,25),'... '+r.floating.length+' in all']:r.floating;return r};
const views=(opt.views||(B?'game,close,left,back':'hero,front,rear,top,low')).split(',').filter(Boolean);
for(const id of ids){
 __show(id);const res={id,...bounds()},d0=B?VEHICLES.find(v=>v.id===id).view.dist:__home().dist;
 for(const v of views){const [a,e,k=1]=VIEWS[v]||[+opt.az,+opt.el];__view(a,e,d0*k*(+(opt.dist||1)));shot(`${OUT}/${id}_${v}.png`)}
 if(opt.az&&!opt.views){__view(+opt.az,+opt.el,d0*(+(opt.dist||1)));shot(`${OUT}/${id}_custom.png`)}
 if(B&&!opt.nostages){res.stages={};for(const st of BUILDING_STAGES){const sid=id+'--'+st;if(!VEHICLES.some(v=>v.id===sid)){res.stages[st]='MISSING';continue}
  __show(sid);__view(.7854,.5236,d0*(+(opt.dist||1)));shot(`${OUT}/${id}_${st}.png`);const a=res.stages[st]=bounds();if(Math.max(...a.footprint)>Math.max(...res.footprint)+.1)a.warning='sticks out past the finished building'}}
 res.errors=errs;console.log(JSON.stringify(res));
}
process.exit(0);
