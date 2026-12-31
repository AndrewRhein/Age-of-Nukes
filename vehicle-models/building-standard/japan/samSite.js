// Japanese air defence battery (jp-samSite), 3 × 3 tiles: the same plan as `samSite`. Kept: the raised firing platform with its side ramp, three splayed
// box launchers in their revetment bays, the phased-array radar on a tall mast (group `array`), the command shelter and the generator.
// Japanese: the platform is a castle terrace of fitted, leaning granite with a white loopholed parapet under silver tile copings; the command shelter is
// a white castle gallery with black boards, slit windows and a hipped gable roof; the radar stands on a red and white lattice mast; the launchers are
// white with grey-green canisters.
{
// ---------- the plan (metres) ----------
const PX0=-15.4, PX1=11.2, PZ0=-12.2, PZ1=12.2, PH=3.2;        // firing platform and its deck height
const RZ0=12.2, RZ1=16.4, RX0=-9.6, RXT=-3.6, RX1=11.6;          // side ramp: landing from RX0 to RXT, slope down to RX1
const LCH=[[1.2,-7.6,.34],[2.6,0,0],[1.2,7.6,-.34]];             // launchers: pivot x, z, yaw (splayed outward)
const EL=.84, CL=8.6, CS=1.22;                                   // canister elevation, length, cell size
const MX=-10.6, MZ=-3.2, MT=PH+12.4;                             // radar mast foot and top of the mast
const AY=-.42, AT=.38, AW=7.6, AH=7.8;                           // array: yaw (faces +X+Z), back tilt, width, height
const SX0=-14.6, SX1=-6.6, SZ0=4.4, SZ1=11.2, SE=PH+3.8;          // command shelter on the deck
const REV=[[-2.6,7.0,-11.4],[-2.6,7.0,-3.8],[-2.6,7.0,3.8],[-2.6,7.0,11.4]];   // revetment walls along X: x0,x1,z
const BACKW=[-3.4,-11.4,11.4];                                    // revetment back wall: x, z0, z1
const OD=[[104,112,90],[96,104,84],[112,120,96]], CAN=[[126,138,116],[118,130,108],[134,146,124]], DK=[52,60,66], LT=[255,226,160];
const PREC=[[176,176,170],[168,168,163],[184,184,178],[162,162,157]], WL=[[226,229,226],[218,222,219],[234,236,232]];
let C, flip;                                                 // the Japanese kit, set in build

registerBuilding({ id:'jp-samSite', name:'Japanese Air Defence Battery', role:'Long-range air defence · 3 × 3 tiles', dist:82, ty:9.5, seed:141,
// the engagement radar scans its sector: the array swings 40 degrees to one side of its rest bearing and back.
// One-sided on purpose: swinging the other way lifts the array's top corner and would shift every state's sprite.
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('array'); if(g) g.rotation.y-=.7*(1-Math.cos(2*Math.PI*t))/2; } },

build(H){
  C=JP(H); flip=C.flip; const {m,THREE,add,mesh,bb,bx,bg,shade,pick,face,trim,pipe,hazard,unit,drum,cont,YEL,RED,BLU,tufts,cy,at,GEO}=H;
  platform(H); ramp(H); deck(H);
  REV.forEach(([a,b,z])=>revet(H,a,b,z)); backwall(H);
  LCH.forEach(([x,z,y],i)=>launcher(H,x,z,y,{open:i===1?4:2}));
  radar(H); shelter(H); generator(H); cables(H);
  // reload canisters on a cradle on the ramp landing, drums by the shelter
  { const L=[]; for(let k=0;k<2;k++){ const z=13.6+k*1.3; bb(L,RX0+.6,RX0+.9,PH,PH+.6,z-.5,z+.5,YEL); bb(L,RXT-.9,RXT-.6,PH,PH+.6,z-.5,z+.5,YEL); for(let s=0;s<4;s++) bb(L,RX0+.4+s*1.45,RX0+1.8+s*1.45,PH+.6,PH+1.6,z-.48,z+.48,shade(pick(CAN),.12)); bb(L,RXT-.5,RXT-.3,PH+.65,PH+1.55,z-.4,z+.4,[60,66,70]); } mesh(L); }
  { const P=[]; drum(P,-6.0,10.6,OD[0],PH); drum(P,-5.0,11.0,RED,PH); drum(P,-5.6,9.6,OD[1],PH); mesh(P); }
  tufts([[12.6,-11.4],[-15.8,13.4],[13.2,10.6],[-4,-13.4],[12.4,1.4]]);
}});

// white parapet along s0..s1 at the edge of F: plaster both sides, square loopholes, silver tile coping; y = foot, h = height under the coping
function parapet(H,F,s0,s1,y,h,cols=C.KAWARA){ const {mesh,shade,pick,m}=H, L=[], n=Math.max(1,Math.round((s1-s0)/1.5)), w=(s1-s0)/n; F.bx(s0+.05,s1-.05,y,y+h,-.5,-.06,m.black);
  for(let i=0;i<n;i++){ const a=s0+i*w; F.bb(L,a+.02,a+w-.02,y,y+h-.02,-.08,.04,shade(pick(C.PLASTER),.08)); F.bb(L,a+.02,a+w-.02,y,y+h-.02,-.58,-.48,shade(pick(C.PLASTER),.08)); if(h>.8) F.bb(L,a+w/2-.17,a+w/2+.17,y+h*.36,y+h*.36+.38,.03,.1,[30,30,32]); }
  const k=Math.max(2,Math.round((s1-s0)/.62)), e=(s1-s0)/k; for(let i=0;i<k;i++){ const a=s0+i*e; F.bb(L,a+.03,a+e-.03,y+h,y+h+.2,-.78,.24,shade(pick(cols),.14)); F.bb(L,a+.03,a+e-.03,y+h+.2,y+h+.4,-.5,-.04,shade(pick(cols),.14)); } F.bb(L,s0,s1,y+h+.4,y+h+.54,-.4,-.14,cols[0]); F.bb(L,s0,s1,y+h-.08,y+h,-.62,.1,C.WHT); mesh(L); }

function platform(H){ const {m,bx,bb,mesh,face,trim,shade}=H, FX=face('x',PX1), FZ=face('z',PZ1), BX=flip(face('x',PX0)), BZ=flip(face('z',PZ0)), e=.45; bx(PX0+e,PX1-e,0,PH-.1,PZ0+e,PZ1-e,m.slab); C.ishigaki({x0:PX0+e,x1:PX1-e,z0:PZ0+e,z1:PZ1-e},0,PH-.08,{b:.17,sori:1.3,k:1.05});
  const p=.1; [[FX,PZ0+.2,PZ1-.2],[FZ,PX0+.2,RX0-.1],[FZ,RXT+.2,PX1-.2],[BX,PZ0+.2,PZ1-.2],[BZ,PX0+.2,PX1-.2]].forEach(([F,a,b])=>parapet(H,F,a,b,PH,1.15)); trim(FX,PZ0+.5,PZ1-.5,PH-.12,.26); trim(FZ,PX0+.5,RX0-.2,PH-.12,.26);
  const L=[],Q=[]; [[PX1+.05,PZ0+.4],[PX1+.05,PZ1-.1],[PX0+.3,PZ1-.1]].forEach(([x,z])=>{ for(let k=0;k<4;k++) L.push([H.bg([x,PH+k*1.4,z],[x,PH+(k+1)*1.4,z],.12,.11,6),k%2?C.ORANGE:[238,236,228]]); bb(L,x-.5,x+.5,PH+5.5,PH+5.8,z-.3,z+.3,DK); bb(Q,x-.42,x+.42,PH+5.38,PH+5.5,z-.24,z+.24,LT); }); mesh(L); mesh(Q,m.sign); }

// side ramp up to the deck along the +Z wall: landing, sloped precast slabs, side wall, kerbs and rails
function ramp(H,{burnt=0,low=0}={}){ const {m,bx,bb,mesh,shade,pick,face,skin,extrude,root,broken,CONC,BURNT,YEL,hazard,THREE}=H, cols=burnt?BURNT:CONC, k=PH/(RX1-RXT), hgt=x=>x<=RXT?PH:Math.max(0,PH-(x-RXT)*k);
  const F=face('z',RZ1);
  extrude([[RX0,0],[RXT,0],[RX1,0],[RXT,PH-.2],[RX0,PH-.2]],RZ1-RZ0,burnt?m.rub:m.slab,(RZ0+RZ1)/2,root,0);
  skin(F,RX0+.1,RX1-.2,.05,PH,{tw:1.7,th:.85,cols:C.ISHI.slice(0,4),mt:m.any,top:x=>hgt(x)-.05});
  skin(flip(face('x',RX0)),RZ0+.05,RZ1-.1,.05,PH-.1,{tw:1.7,th:.85,cols:C.ISHI.slice(0,4),mt:m.any});
  // running surface: precast slabs following the slope, with grip strips
  { const L=[],ang=Math.atan(k),n=Math.round((RX1-RXT)/Math.cos(ang)/2.0); for(let i=0;i<n;i++){ const t0=i/n,t1=(i+1)/n,x0=RXT+(RX1-RXT)*t0,x1=RXT+(RX1-RXT)*t1,xc=(x0+x1)/2,yc=PH-(xc-RXT)*k; for(let j=0;j<2;j++){ const z=RZ0+.35+j*(RZ1-RZ0-.6)/2; L.push([H.at(new THREE.BoxGeometry((x1-x0)/Math.cos(ang)-.08,.22,(RZ1-RZ0-.6)/2-.08),xc,yc-.05,z+(RZ1-RZ0-.6)/4,0,0,-ang),shade(pick(burnt?BURNT:PREC),.12)]); } }
    for(let i=0;i<Math.round((RXT-RX0)/2.1);i++) for(let j=0;j<2;j++) bb(L,RX0+i*2.1+.04,RX0+(i+1)*2.1-.04,PH-.2,PH+.02,RZ0+.3+j*(RZ1-RZ0-.6)/2+.04,RZ0+.3+(j+1)*(RZ1-RZ0-.6)/2-.04,shade(pick(burnt?BURNT:PREC),.12)); mesh(L); }
  if(burnt) return;
  // kerb with hazard edge and rail on the open side
  { const L=[],n=Math.round((RX1-RXT)/.7),ang=Math.atan(k); for(let i=0;i<n;i++){ const x0=RXT+(RX1-RXT)*i/n,x1=RXT+(RX1-RXT)*(i+1)/n,xc=(x0+x1)/2; L.push([H.at(new THREE.BoxGeometry((x1-x0)/Math.cos(ang),.36,.4),xc,hgt(xc)+.12,RZ1-.2,0,0,-ang),i%2?[26,24,20]:YEL]); }
    const pts=[[RX0+.3,PH],[RXT,PH],[RX1-.6,hgt(RX1-.6)]]; for(let i=0;i<2;i++){ const [a,ya]=pts[i],[b,yb]=pts[i+1]; [.6,1.15].forEach(h=>L.push([H.bg([a,ya+h,RZ1-.2],[b,yb+h,RZ1-.2],.06,.06,4),YEL])); const nn=Math.max(1,Math.round((b-a)/1.8)); for(let q=0;q<=nn;q++){ const x=a+(b-a)*q/nn,y=ya+(yb-ya)*q/nn; L.push([H.bg([x,y,RZ1-.2],[x,y+1.15,RZ1-.2],.06,.06,4),YEL]); } } mesh(L); } }

// deck: precast slabs in slightly different shades, joints, painted bay lines; upto lays only part of it
function deck(H,{upto=1,burnt=0}={}){ const {mesh,bb,shade,pick,BURNT,m,bx}=H, L=[], n=Math.round((PX1-PX0)/2.3), k=Math.round((PZ1-PZ0)/2.3), w=(PX1-PX0)/n, d=(PZ1-PZ0)/k;
  if(upto>=1) bx(PX0+.05,PX1-.05,PH-.12,PH-.02,PZ0+.05,PZ1-.05,m.black);
  for(let i=0;i<n;i++) for(let j=0;j<k;j++){ if(i/n>upto) continue; bb(L,PX0+i*w+.06,PX0+(i+1)*w-.06,PH-.1,PH+.06+H.R()*.03,PZ0+j*d+.06,PZ0+(j+1)*d-.06,shade(pick(burnt?BURNT:PREC),.14)); }
  mesh(L); if(burnt||upto<1) return;
  const Y=[]; LCH.forEach(([x,z])=>{ [[-2.8,2.8,-2.2,-2.0],[-2.8,2.8,2.0,2.2],[2.6,2.8,-2.2,2.2]].forEach(([a,b,c,e])=>bb(Y,x+a,x+b,PH+.06,PH+.1,z+c,z+e,[226,180,50])); }); mesh(Y); }

// revetment walls in dressed granite: each segment its own shade, wide foot, tapering stem, lifting eyes on top
function revet(H,x0,x1,z,{h=1,burnt=0,ragged=0}={}){ const {mesh,bb,shade,pick,BURNT,R}=H, L=[], n=Math.max(1,Math.round((x1-x0)/1.55)), w=(x1-x0)/n, top=PH+2.4*h;
  for(let i=0;i<n;i++){ const a=x0+i*w+.05,b=a+w-.1, t=ragged?PH+.4+R()*2.0*(i%3?1:.4):top, q=shade(pick(C.ISHI),.16); bb(L,a,b,PH,PH+.45,z-.75,z+.75,q); bb(L,a,b,PH+.45,Math.min(t,PH+1.3),z-.36,z+.36,q); if(t>PH+1.3) bb(L,a,b,PH+1.3,t,z-.26,z+.26,q); if(!ragged&&h===1) bb(L,(a+b)/2-.12,(a+b)/2+.12,t,t+.16,z-.06,z+.06,[70,74,76]); }
  mesh(L); }
function backwall(H,{burnt=0}={}){ const {mesh,bb,shade,pick,BURNT,R}=H, L=[], [x,z0,z1]=BACKW, n=Math.round((z1-z0)/1.55), w=(z1-z0)/n;
  for(let i=0;i<n;i++){ const a=z0+i*w+.05,b=a+w-.1, t=burnt?PH+1+R()*1.8:PH+2.8, q=shade(pick(C.ISHI),.16); bb(L,x-.75,x+.75,PH,PH+.45,a,b,q); bb(L,x-.36,x+.36,PH+.45,Math.min(t,PH+1.3),a,b,q); if(t>PH+1.3) bb(L,x-.26,x+.26,PH+1.3,t,a,b,q); }
  mesh(L); }

// the 2 × 2 canister box: four canisters with ribs, front covers (some blown open to show the missile noses), rear hatches
function canisters(H,x,y,z,el,yaw,{open=2,burnt=0,roll=0,par=null}={}){ const {group,add,merge,bb,shade,pick,m,THREE,BURNT,YEL}=H, g=group(x,y,z,par||H.root); g.rotation.set(roll,yaw,0); const e=group(0,0,0,g); e.rotation.z=el; const L=[],N=[],B=[],cols=burnt?BURNT:CAN;
  const s=CS, hw=s+.08;
  bb(L,.3,CL-.3,.2,2*s-.2,-hw+.3,hw-.3,burnt?[40,38,36]:[60,66,62]); bb(L,.05,.35,-.12,2*s+.12,-hw-.12,hw+.12,burnt?[60,58,54]:[84,96,78]); bb(L,CL-.25,CL+.05,-.12,2*s+.12,-hw-.12,hw+.12,burnt?[60,58,54]:[84,96,78]);
  for(let r=0;r<2;r++) for(let c=0;c<2;c++){ const y0=r*s+.04,y1=y0+s-.08,z0=-hw+c*(s+.08)+.12,z1=z0+s-.08; for(let k=0;k<4;k++) bb(L,.1+k*CL/4+.04,.1+(k+1)*CL/4-.06,y0,y1,z0-.08,z1+.08,shade(pick(cols),.1));
    for(let k=1;k<4;k++) bb(L,.1+k*CL/4-.1,.1+k*CL/4+.06,y0-.05,y1+.05,z0-.12,z1+.12,burnt?[50,48,46]:[92,104,86]);
    const isOpen=(r*2+c)<open; if(isOpen&&!burnt){ bb(B,CL+.1,CL+.16,y0+.06,y1-.06,z0+.06,z1-.06,[20,20,20]); N.push([H.at(new THREE.ConeGeometry(.44,1.3,12),CL+.68,(y0+y1)/2,(z0+z1)/2,0,0,-PI2),[236,236,230]]); N.push([H.at(new THREE.CylinderGeometry(.45,.45,.2,12),CL+.08,(y0+y1)/2,(z0+z1)/2,0,0,-PI2),[60,90,60]]); }
    else bb(L,CL+.1,CL+.26,y0,y1,z0-.04,z1+.04,burnt?[44,42,40]:C.ORANGE); }
  [-1,1].forEach(o=>bb(L,.6,CL-.6,-.3,-.1,o*(hw-.2)-.12,o*(hw-.2)+.12,burnt?[56,54,50]:[70,76,80]));
  add(merge(L),m.any,0,0,0,e); if(N.length) add(merge(N),m.any,0,0,0,e); if(B.length) add(merge(B),m.black,0,0,0,e); return g; }
const PI2=Math.PI/2;

// a launcher on its base: outrigger jacks, power cabinet, turntable, trunnions and raising ram, canister box on top
function launcher(H,x,z,yaw,{el=EL,open=2,burnt=0,split=0}={}){ const {group,add,merge,bb,shade,pick,m,THREE,BURNT,YEL,cy}=H, g=group(x,PH+.05,z); g.rotation.y=yaw; const L=[],Q=[],c=burnt?[72,70,66]:null;
  bb(L,-2.2,2.0,0,.9,-1.35,1.35,c||WL[0]); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>{ bb(L,a*1.7-.15,a*1.7+.15,.1,.7,b*1.35,b*1.35+b*.7,c||[150,156,156]); bb(L,a*1.7-.3,a*1.7+.3,0,.12,b*2.0-.3,b*2.0+.3,c||[60,62,60]); });
  bb(L,-2.3,-1.0,.9,2.2,-1.2,1.2,c||WL[2]); for(let i=0;i<4;i++) bb(L,-2.36,-2.3,1.1+i*.25,1.2+i*.25,-.9,.9,c||[40,44,40]); bb(L,-1.0,1.4,.9,1.25,-1.1,1.1,c||WL[1]);
  L.push([H.at(new THREE.CylinderGeometry(1.0,1.1,.4,16),.2,1.45,0),c||[150,156,156]]);
  [-1,1].forEach(o=>bb(L,-.4,.4,1.6,2.6,o*1.16-.14,o*1.16+.14,c||WL[2]));
  if(!burnt) [[-1,-1],[1,-1]].forEach(([a,b])=>bb(Q,-2.36,-2.3,1.9,2.05,b*.4-.15,b*.4+.15,[255,200,90]));
  add(merge(L),m.any,0,0,0,g); if(Q.length) add(merge(Q),m.sign,0,0,0,g);
  // raising ram from the base to the canister underside
  const px=-.2,py=2.6, ex=Math.cos(el),ey=Math.sin(el); { const A=[1.2,1.25,0],Bp=[px+ex*3.2-ey*(-.3),py+ey*3.2+ex*(-.3),0]; add(H.bg(A,Bp,.18,.14,8),burnt?m.rub:m.steel,0,0,0,g); }
  canisters(H,px,py,0,el,0,{open,burnt,par:g});
  if(split){ const s=group(4.0,.4,1.6,g); add(new THREE.BoxGeometry(2.6,.3,1.0),m.rub,0,0,0,s).rotation.set(.3,.4,.2); }
  return g; }

// engagement radar: guard room at the foot, red and white lattice mast, turntable and a tilted phased-array face toward +X+Z
function radar(H){ const {group,add,merge,bb,bx,bg,mesh,shade,pick,m,THREE,face}=H, cells=1, o={x0:MX-2.7,x1:MX+2.7,z0:MZ-2.5,z1:MZ+2.5}, y1=PH+3.2; bx(o.x0,o.x1,PH,y1,o.z0,o.z1,m.black);
  { const F=face('x',o.x1), Z=face('z',o.z1), d=C.shoji(F,MZ-.9,MZ+.9,PH+.1,PH+2.3,{n:2}), h=C.koshi(Z,MX-1.6,MX+1.6,PH+1.1,PH+2.2,{step:.4,warm:.6}); C.wall(F,o.z0,o.z1,PH,y1,'timber',{nx:2,foot:.7,rails:[],holes:[d]}); C.wall(Z,o.x0,o.x1,PH,y1,'timber',{nx:2,foot:.7,rails:[],holes:[h]}); C.wall(flip(face('x',o.x0)),o.z0,o.z1,PH,y1,'plaster',{}); C.wall(flip(face('z',o.z0)),o.x0,o.x1,PH,y1,'plaster',{}); C.tileroof({...o,y:y1,h:.9,run:.95,over:.7,kind:'skirt',tw:.66,th:.56,band:0}); }
  C.redmast(MX,MZ,y1+.1,MT-.1,1.75,1.15,{n:6,bow:1.3,r:.2,stripes:1}); { const L=[]; for(let k=0;k<7;k++) bb(L,MX-.5,MX+.5,y1+k*1.3+.03,y1+(k+1)*1.3-.03,MZ-.5,MZ+.5,shade(C.TILEW[0],.08)); mesh(L); } add(new THREE.BoxGeometry(2.75,.7,2.75),m.team,MX,MT-.9,MZ);
  { const L=[]; bb(L,MX-2,MX+2,MT,MT+.35,MZ-2,MZ+2,[206,210,210]); for(let i=0;i<8;i++){ const t=i/8*Math.PI*2,u=t+Math.PI/4; L.push([bg([MX+Math.cos(t)*1.95,MT+.35,MZ+Math.sin(t)*1.95],[MX+Math.cos(t)*1.95,MT+1.4,MZ+Math.sin(t)*1.95],.05,.05,4),WL[0]],[bg([MX+Math.cos(t)*1.95,MT+1.35,MZ+Math.sin(t)*1.95],[MX+Math.cos(u)*1.95,MT+1.35,MZ+Math.sin(u)*1.95],.05,.05,4),WL[0]]); } mesh(L); }
  // turntable, then the array: frame, tilted face of small radiating tiles, back housing, IFF bar on top
  add(new THREE.CylinderGeometry(1.2,1.4,.8,16),m.dark,MX,MT+.75,MZ);
  const g=group(MX,MT+1.15,MZ); g.name='array'; g.rotation.y=AY; const t=group(0,0,0,g); t.rotation.z=AT; const L=[],CE=[],B=[];
  bb(L,-.4,.4,0,1.2,-1.2,1.2,[150,156,156]); bb(L,-1.9,-.1,.6,AH-.4,-AW/2+.4,AW/2-.4,WL[1]); for(let i=0;i<5;i++) bb(L,-1.96,-1.9,1.2+i*1.3,1.9+i*1.3,-AW/2+.6,AW/2-.6,[150,156,156]);
  bb(B,-.1,.08,.3,AH,-AW/2,AW/2,[20,20,20]);
  bb(L,-.15,.36,0,.3,-AW/2-.18,AW/2+.18,WL[0]); bb(L,-.15,.36,AH,AH+.3,-AW/2-.18,AW/2+.18,WL[0]); [-1,1].forEach(o=>bb(L,-.15,.36,0,AH+.3,o*(AW/2)-.18,o*(AW/2)+.18,WL[0]));
  const nx=12,ny=12,cw=AW/nx,ch=(AH-.3)/ny; for(let i=0;i<nx;i++) for(let j=0;j<ny;j++){ if(cells<1&&(j/ny>cells||(i+j)%4===0&&j/ny>cells-.25)) continue; bb(CE,.08,.22,.3+j*ch+.06,.3+(j+1)*ch-.06,-AW/2+i*cw+.06,-AW/2+(i+1)*cw-.06,shade(pick(i%4===0||j%4===0?WL:[[150,160,142],[142,152,134],[158,168,150]]),.1)); }
  if(cells>=1){ bb(L,-.3,.3,AH+.3,AH+.6,-1.4,1.4,[150,156,156]); bb(L,-.1,.2,AH+.6,AH+1.4,-2.4,2.4,[200,204,200]); for(let i=0;i<8;i++) bb(L,.2,.3,AH+.7,AH+1.3,-2.3+i*.6,-2.0+i*.6,[60,66,62]); }
  add(merge(L),m.any,0,0,0,t); if(CE.length) add(merge(CE),m.any,0,0,0,t); add(merge(B),m.black,0,0,0,t);
  if(cells>=1){ add(new THREE.SphereGeometry(.28,8,6),m.lamp,MX+1.9,MT+1.6,MZ-1.9); } }

// command shelter: low castle gallery, black boards under white plaster, slit windows, hipped gable roof
function shelter(H){ const {m,bx,mesh,bg,face}=H, o={x0:SX0+.1,x1:SX1,z0:SZ0,z1:SZ1-.4}, FX=face('x',o.x1), FZ=face('z',o.z1), y1=SE-.2; bx(o.x0,o.x1,PH,y1,o.z0,o.z1,m.black); const d=C.irondoors(FX,SZ0+1.7,1.2,2.3,{y0:PH}), hx=C.slits(FX,[SZ0+3.9,SZ0+5.3],PH+2.4,{w:.9,h:1}), hz=C.slits(FZ,[SX0+1.6,SX0+4,SX0+6.4],PH+2.4,{w:1,h:1});
  [[FX,o.z0,o.z1,[d,...hx]],[FZ,o.x0,o.x1,hz],[flip(face('x',o.x0)),o.z0,o.z1,[]],[flip(face('z',o.z0)),o.x0,o.x1,[]]].forEach(([F,a,b,hs])=>{ C.wall(F,a,b,PH,PH+1.5,'yaki',{holes:hs}); C.wall(F,a,b,PH+1.5,y1,'plaster',{holes:hs}); });
  C.tileroof({...o,y:y1,h:2.7,over:.8,kind:'irimoya',ax:'x',gable:'lattice',tw:.78,th:.68}); const L=[], x=SX1-3.2, z=(SZ0+SZ1)/2-.2; for(let k=0;k<4;k++) L.push([bg([x,y1+2.6+k*1.3,z],[x,y1+3.9+k*1.3,z],.1-.015*k,.09-.015*k,5),k%2?[238,236,228]:C.ORANGE]); mesh(L); }

// generator set: white container with a red and white exhaust, fuel tank beside it
function generator(H){ const {cont,mesh,bb}=H; cont(-11.2,PH+.05,-9.9,[222,225,221],0); const L=[]; C.rwstack(-9.4,-10.3,PH+6,.3,{y0:PH+2.8,bands:3,bh:1,team:0}); bb(L,-14.6,-13.9,PH+.05,PH+2.3,-11.2,-8.6,[206,210,210]); bb(L,-14.6,-13.9,PH+2.3,PH+2.45,-11.2,-8.6,[142,48,40]); mesh(L); }

// cable trays from the radar shelter to each launcher
function cables(H){ const {mesh,bb}=H, L=[]; LCH.forEach(([x,z])=>{ bb(L,MX+2.8,x-2.4,PH+.06,PH+.22,z-.12-.0,z+.12,[40,44,46]); }); bb(L,MX+2.8,MX+3.1,PH+.06,PH+.22,LCH[0][1],LCH[2][1],[40,44,46]); mesh(L); }
}
