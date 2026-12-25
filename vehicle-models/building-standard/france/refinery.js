// French refinery (fr-refinery), 4 × 4 tiles: the same plan as `refinery`. Kept: the cluster of distillation columns with ring platforms, three gas
// spheres on legs along the front, the two-tier pipe rack with fin-fan coolers, the fired heater with two stacks, the lattice flare as the tallest
// feature, the control house in the front corner.
// French: a grey-green iron flare, white columns and spheres with a soft green belt, the heater cased in orange brick with cream bands and riveted
// lattice corners under two round brick stacks with cream rings, the board RAFFINERIE on the pipe rack, and a cream stone control house with a slate
// roof, stone dormers and a chimney with clay pots.
{
const FK=H=>{ const C=FR(H),bw=C.brokenwall; return {...C, rustic:(F,a,b,c,d,o={})=>C.wall(F,a,b,c,d,'refend',{len:1.9,h:.55,gap:.09,holes:o.holes||[]}), brick:(F,a,b,c,d,o={})=>C.wall(F,a,b,c,d,'ashlar',{len:1.5,h:.6,gap:.04,...o,bands:[]}), nbrick:(F,a,b,c,d,o={})=>C.wall(F,a,b,c,d,'nbrick',o), brokenwall:(F,a,b,f,o={})=>bw(F,a,b,f,{kind:'ashlar',...o}) }; };
// Shared by every state, so nothing shifts between them. Units are metres.
const COLS=[[12.4,-9.6,2.5,36],[17.2,-3.4,1.7,31],[7.2,-14.6,1.6,28],[16.8,-15.4,1.25,23]];   // columns: x, z, radius, height
const SPH=[[-5.8,13.4,4.2],[4.4,13.4,4.2],[14.6,13.4,4.2]], SL=3.6;                         // spheres: x, z, radius; leg height to the bottom
const RZ0=-1.2, RZ1=3.2, RX0=-19, RX1=19.2, TIERS=[5,7.6], RTOP=10.2;                        // pipe rack: depth, length, tiers
const FX0=-15.4, FX1=-4.6, FZ0=-17.6, FZ1=-8.4, FH=12, CVX=[-13.6,-6.4], CVZ=[-16,-10], CVH=18, STK=[[-12,-13],[-8,-13]], STH=33;   // heater
const FL=[-16.8,-5], FLH=42;                                                               // flare stack
const KX0=-19.4, KX1=-11, KZ0=8, KZ1=18.4, KH=5.75;                                            // control house

const WHT=[[226,228,226],[216,219,218],[234,235,233],[220,223,222]], ALU=[214,218,218], GRT=[120,128,132], RD=[112,150,130], RW=[232,226,210], BL=[150,178,162], FRM=[[88,112,103],[78,100,93]];
const HB=[4.7,8.8,11.2], ZC=[[132,142,148],[121,131,138],[142,152,157],[113,123,130]];      // cream courses of the heater casing, zinc of its upper box
const KB=[], KROOF=C=>({x0:KX0,x1:KX1,z0:KZ0,z1:KZ1,y:KH,h:3.2,run:1.0,over:.6,kind:'skirt',mat:'slate',fine:.8});   // control house roof
// stone walls of the control house up to height h; win 0 leaves the openings bare
const house=(H,C,{h=KH,win=1}={})=>{ const {face,block,m}=H, X=face('x',KX1), Z=face('z',KZ1), PX=C.spread(KZ0+.5,KZ1-.5,3).map(s=>[s,3.2]), PZ=C.spread(KX0+.4,KX1-.4,3).map(s=>[s,3.2]).filter((_,i)=>i!==1), dz=(KX0+KX1)/2, hz=C.holes(PZ,1.35,2.4).concat([[dz-1,dz+1,0,2.75]]), o={bands:KB}, bk={len:1.8,h:.6,bands:KB};
  if(h>=KH) block(KX0,KX1,KZ0,KZ1,0,h,m.slab); C.rustic(X,KZ0,KZ1,.02,1.2,{d1:.28}); C.rustic(Z,KX0,KX1,.02,1.2,{d1:.28,holes:[[dz-1,dz+1,0,1.3]]}); C.brick(X,KZ0,KZ1,1.2,h-.05,{...o,holes:C.holes(PX,1.35,2.4)}); C.brick(Z,KX0,KX1,1.2,h-.05,{...o,holes:hz}); C.brick(C.flip(face('x',KX0)),KZ0,KZ1,.1,h-.05,bk); C.brick(C.flip(face('z',KZ0)),KX0,KX1,.1,h-.05,bk);
  if(win){ C.fenetres(X,PX,1.35,2.4,{style:'stone',k:.85,warm:.2}); C.fenetres(Z,PZ,1.35,2.4,{style:'stone',k:.85,warm:.2}); C.doors(Z,dz,1.7,2.55,{q:C.PINE}); C.cornice(X,KZ0,KZ1,KH-.05,{h:.6,d:.45,bs:.8}); C.cornice(Z,KX0,KX1,KH-.05,{h:.6,d:.45,bs:.8}); C.quoins(KX1,KZ1,1.2,KH-.7,1,1); } };


// a distillation column: lapped insulation rings, skirt, ring platforms with rails, caged ladder, dome top
function column(H,[x,z,r,h],{upto=1,plats=1,burnt=0,top=1}={}){
  const {THREE,m,PI,GEO,mesh,bg,bb,shade,pick,add,cy,at,YEL,BURNT,R}=H, wb=f=>f>.77&&f<.91, hh=h*upto, L=[], q=burnt?[96,92,88]:ALU;
  L.push([at(cy(r+.5,r+.5,.8,10),x,.4,z),[170,168,162]],[at(cy(r+.08,r+.25,3,16),x,1.8,z),burnt?[70,66,62]:[104,112,118]]);
  const n=Math.round((hh-3.3)/1.5), e=(hh-3.3)/n; for(let j=0;j<n;j++) L.push([at(cy(r,r,e-.1,16),x,3.3+(j+.5)*e,z),shade(wb((3.3+(j+.5)*e)/h)?(burnt?(R()<.5?[86,98,88]:pick(BURNT)):r>2||r===1.6?RD:BL):burnt?pick(BURNT):q,.14)]);
  add(cy(r-.08,r-.08,hh-3.3,14),m.black,x,3.3+(hh-3.3)/2,z);
  if(upto>=1&&top){ const g=new THREE.SphereGeometry(r,16,6,0,2*PI,0,PI/2); g.scale(1,.55,1); L.push([at(g,x,h,z),shade(q,.1)]); L.push([bg([x,h+r*.5,z],[x,h+r*.5+1.4,z],.18,.18,6),[150,154,156]],[bg([x,h+r*.5+1.4,z],[x+1.4,h+r*.5+1.4,z],.1,.1,4),[150,154,156]]); }
  // ring platforms facing the sun and the front, with rails
  if(plats){ const P=[]; for(let y=9;y<hh-2;y+=6.5){ const a0=-.3,a1=PI*1.15, k=10; for(let i=0;i<k;i++){ const t=a0+(a1-a0)*(i+.5)/k, w=(a1-a0)/k*(r+.9); P.push([at(GEO(w+.05,.16,1.5),x+Math.sin(t+PI/2)*(r+.75),y,z+Math.cos(t+PI/2)*(r+.75),0,t+PI/2,0),shade(GRT,.15)]);
      const u=t-(a1-a0)/k/2, v=t+(a1-a0)/k/2, R2=r+1.45, p=k2=>[x+Math.sin(k2+PI/2)*R2,0,z+Math.cos(k2+PI/2)*R2]; [.6,1.1].forEach(dy=>{ const A=p(u),B=p(v); A[1]=B[1]=y+dy; P.push([bg(A,B,.05,.05,4),burnt?[90,80,60]:YEL]); }); const A=p(u); P.push([bg([A[0],y,A[2]],[A[0],y+1.1,A[2]],.05,.05,4),burnt?[90,80,60]:YEL]); }
      P.push([bg([x+Math.sin(PI/2-.3)*(r+.4),y-.1,z+Math.cos(PI/2-.3)*(r+.4)],[x+Math.sin(PI/2-.3)*(r+.4),y-1.4,z+Math.cos(PI/2-.3)*(r+.4)],.08,.08,4),[84,90,94]]); }
    // caged ladder on the sun side
    const lx=x+r+.35; for(let y=3.6;y<hh-1;y+=.5) P.push([at(GEO(.12,.07,.8),lx,y,z),[52,60,66]]); [-.4,.4].forEach(o=>P.push([bg([lx,3.4,z+o],[lx,hh-1,z+o],.05,.05,4),[52,60,66]])); for(let y=6;y<hh-1;y+=1.4) P.push([at(GEO(.08,.08,1.3),lx+.7,y,z),[52,60,66]]); mesh(P); }
  mesh(L);
}
// sphere plates: rows j0..j1 counted from the top (9 rows pole to pole), tight joints, little shade change
function plates(H,x,c,z,r,j0,j1,burnt,skip){
  const {THREE,m,PI,mesh,shade,pick,at,add,BURNT}=H, D=[], n=18;
  for(let j=j0;j<j1;j++) for(let i=0;i<n;i++){ if(skip&&skip(i,j)) continue; const o=(j%2)*.5; D.push([at(new THREE.SphereGeometry(r,3,2,(i+o)/n*2*PI,2*PI/n*.975,j/9*PI+.008,PI/9*.97),x,c,z),shade(burnt?pick(BURNT):j===3?RD:pick(WHT),burnt?.3:.1)]); }
  if(D.length){ mesh(D); add(new THREE.SphereGeometry(r*.985,24,12,0,2*PI,j0/9*PI,(j1-j0)/9*PI),m.black,x,c,z); }
}
// a spherical tank of lapped white plates on eight legs, with a team band at the equator, a meridian stair and a top platform
function sphere(H,[x,z,r],{burnt=0,band=1,upto=1,legs=1,stair=1}={}){
  const {THREE,m,PI,GEO,mesh,bg,bb,shade,pick,add,cy,at,dome,YEL,merge,BURNT}=H, c=SL+r, L=[];
  if(upto>0) plates(H,x,c,z,r,0,Math.round(9*upto),burnt);
  if(legs){ for(let i=0;i<8;i++){ const t=i/8*2*PI+PI/8, lx=x+Math.sin(t)*r*.97, lz=z+Math.cos(t)*r*.97; L.push([at(cy(.3,.3,c,8),lx,c/2,lz),burnt?[70,66,62]:[200,202,200]],[at(GEO(1,.5,1),lx,.25,lz),[170,168,162]]);
      const u=(i+1)/8*2*PI+PI/8, mx=x+Math.sin(u)*r*.97, mz=z+Math.cos(u)*r*.97; L.push([bg([lx,.6,lz],[mx,c-r*.55,mz],.07,.07,4),[150,154,156]],[bg([mx,.6,mz],[lx,c-r*.55,lz],.07,.07,4),[150,154,156]]); } }
  if(band&&!burnt&&upto>=1){ const T=[]; for(let i=0;i<24;i++){ const t=(i+.5)/24*2*PI; T.push(at(GEO(2*(r+.08)*Math.tan(PI/24)-.1,.45,.14),x+Math.sin(t)*(r+.06),c,z+Math.cos(t)*(r+.06),0,t,0)); } add(merge(T),m.team); }
  if(stair&&upto>=1){ // stair up a meridian on the sun side, landing and rails on top
    const ph=PI/2-.15; for(let k=0;k<22;k++){ const a=(k/22)*1.32+.12, sx=x+Math.sin(a)*(r+.35)*Math.cos(.35), sz=z+Math.sin(a)*(r+.35)*Math.sin(.35)*-1, sy=c+Math.cos(a)*(r+.35); L.push([at(GEO(.9,.08,.6),sx,sy,sz,0,-.35,0),[110,118,122]]); }
    const S=[]; for(let k=0;k<=12;k++){ const a=(k/12)*1.38+.1; S.push([x+Math.sin(a)*(r+1),c+Math.cos(a)*(r+1)+.9,z-Math.sin(a)*(r+1)*.34]); } for(let k=0;k<12;k++) L.push([bg(S[k],S[k+1],.05,.05,4),burnt?[90,80,60]:YEL]);
    L.push([at(cy(1.4,1.4,.16,10),x,c+r+.1,z),shade(GRT,.1)]); for(let i=0;i<10;i++){ const t=i/10*2*PI,u=(i+1)/10*2*PI; L.push([bg([x+Math.sin(t)*1.4,c+r+1.1,z+Math.cos(t)*1.4],[x+Math.sin(u)*1.4,c+r+1.1,z+Math.cos(u)*1.4],.05,.05,4),burnt?[90,80,60]:YEL],[bg([x+Math.sin(t)*1.4,c+r+.1,z+Math.cos(t)*1.4],[x+Math.sin(t)*1.4,c+r+1.1,z+Math.cos(t)*1.4],.05,.05,4),burnt?[90,80,60]:YEL]); }
    L.push([at(GEO(.5,.6,.5),x,c+r+.5,z),[160,164,166]]); }
  if(L.length) mesh(L);
}
// the pipe rack: steel bents, tiers of pipes, cable tray; pipes:0 leaves it bare
function rack(H,{pipes=2,upto=1,cool=1,burnt=0,sag=null}={}){
  const {mesh,bb,bg,shade,pick,STEEL,unit,GEO,at,cy,THREE,m}=H, L=[], P=[], C=burnt?[[84,70,62],[70,60,54]]:[[92,102,110],[78,88,96],[108,118,126]], top=RTOP*upto;
  for(let x=RX0;x<=RX1+.01;x+=(RX1-RX0)/7){ const s=sag?sag(x):1; if(s<=0) continue; [RZ0,RZ1].forEach(z=>bb(L,x-.22,x+.22,0,top*s,z-.22,z+.22,shade(pick(C),.2))); [RZ0,RZ1].forEach(z=>bb(L,x-.5,x+.5,0,.35,z-.5,z+.5,[170,168,162])); TIERS.concat([RTOP]).forEach(y=>{ if(y<=top*s) bb(L,x-.2,x+.2,y-.35,y,RZ0-.3,RZ1+.3,shade(pick(C),.2)); }); if(top*s>TIERS[0]) L.push([bg([x,.4,RZ0],[x,TIERS[0]-.4,RZ1],.08,.08,4),C[0]]); }
  if(upto>=1) TIERS.forEach(y=>[RZ0,RZ1].forEach(z=>{ const n=7; for(let i=0;i<n;i++){ const a=RX0+(RX1-RX0)*i/n, b=a+(RX1-RX0)/n; const s=sag?Math.min(sag(a),sag(b)):1; if(s<1) continue; bb(L,a,b,y-.32,y-.04,z-.15,z+.15,shade(pick(C),.15)); } }));
  if(pipes){ const PIPE=[[ALU,.42],[RD,.3],[[196,200,200],.24],[ALU,.3],[ALU,.55],[BL,.22],[[204,208,208],.36],[[110,140,120],.26]];
    TIERS.slice(0,pipes).forEach((y,k)=>{ let z=RZ0+.4; PIPE.forEach(([q,r],i)=>{ if(z+r>RZ1-.2) return; const segs=7; for(let s=0;s<segs;s++){ const a=RX0-.4+(RX1-RX0+.8)*s/segs, b=a+(RX1-RX0+.8)/segs; const sg=sag?Math.min(sag(a+.1),sag(b-.1)):1; if(sg<1) continue; P.push([bg([a,y+r,z+r],[b-.05,y+r,z+r],r,r,10),shade(burnt?[70,66,62]:q,.06)]); } z+=2*r+.14; }); });
    if(pipes>1&&!burnt){ bb(P,RX0,RX1,RTOP+.05,RTOP+.25,RZ0+.2,RZ0+1.2,[140,146,150]); for(let x=RX0;x<RX1;x+=.8) bb(P,x,x+.1,RTOP+.25,RTOP+.4,RZ0+.2,RZ0+1.2,[110,116,120]); } }
  if(L.length) mesh(L); if(P.length) mesh(P);
  // fin-fan air coolers riding on top of the rack
  if(cool&&upto>=1&&!burnt){ for(let x=-2.2;x<12;x+=4.6){ const B=[]; bb(B,x-2.1,x+2.1,RTOP,RTOP+1.2,RZ0-.4,RZ1+.4,[150,156,160]); for(let k=0;k<9;k++) bb(B,x-2,x+2,RTOP+.15+k*.12,RTOP+.2+k*.12,RZ0-.3,RZ1+.3,[120,126,130]); bb(B,x-2.2,x+2.2,RTOP+1.2,RTOP+1.4,RZ0-.5,RZ1+.5,[96,104,110]); [RZ0+1,RZ1-1].forEach(z=>{ B.push([at(cy(.95,.95,.3,16),x,RTOP+1.55,z),[60,64,66]]); const Fn=[]; for(let k=0;k<4;k++) Fn.push([at(GEO(1.7,.08,.22),0,.2,0,0,k*Math.PI/4,0),[170,172,170]]); Fn.push([at(cy(.2,.2,.3,8),0,.25,0),[224,170,40]]); const g=H.group(x,RTOP+1.55,z); g.name='fan'; H.add(H.merge(Fn),m.any,0,0,0,g); }); mesh(B); } }
}
// lattice flare derrick with the riser inside, knock-out drum, burning tip
function flare(H,{upto=1,lit=1,burnt=0,bend=0}={}){
  const {THREE,m,PI,mesh,bg,bb,shade,add,cy,at,lattice,YEL}=H, [x,z]=FL, L=[], h=FLH*upto, q=burnt?[96,92,88]:[206,210,210], w0=2.2, w1=.9;
  const lg=[[1,1],[1,-1],[-1,-1],[-1,1]], lvl=Math.round(h/4); lg.forEach(([a,b],k)=>{ for(let i=0;i<lvl;i++){ const y0=i*h/lvl, y1=(i+1)*h/lvl, wA=w0+(w1-w0)*y0/FLH, wB=w0+(w1-w0)*y1/FLH, [c,d]=lg[(k+1)%4], bn=y=>bend&&y>bend?(y-bend)*.35:0, qq=burnt?[96,98,92]:i>=lvl-2?RW:FRM[i%2]; L.push([bg([x+a*wA+bn(y0),y0,z+b*wA],[x+a*wB+bn(y1),y1,z+b*wB],.16,.16,4),shade(qq,.1)],[bg([x+a*wA+bn(y0),y0,z+b*wA],[x+c*wB+bn(y1),y1,z+d*wB],.08,.08,4),shade(qq,.12)]); } });
  { const bnr=v=>bend&&v>bend?(v-bend)*.35:0; for(let i=0;i<lvl;i++){ const a=i*h/lvl,b=(i+1)*h/lvl; L.push([bg([x+bnr(a),a,z],[x+bnr(b),b-.05,z],.45,.45,10),shade(burnt?[110,104,97]:i>=lvl-2?(i%2?RD:RW):[176,184,182],.1)]); } }
  for(let y=10;y<h-2;y+=10){ const w=w0+(w1-w0)*y/FLH+.9; bb(L,x-w,x+w,y-.15,y,z-w,z+w,shade(GRT,.1)); [.6,1.1].forEach(dy=>[[1,1,1,-1],[1,-1,-1,-1],[-1,-1,-1,1],[-1,1,1,1]].forEach(([a,b,c,d])=>L.push([bg([x+a*w,y+dy,z+b*w],[x+c*w,y+dy,z+d*w],.05,.05,4),burnt?[90,80,60]:YEL]))); }
  for(let y=.6;y<h-1;y+=.5) bb(L,x+w0*.9-.4,x+w0*.9+.4,y,y+.07,z+.05,z+.15,[52,60,66]);
  if(upto>=1){ bb(L,x-1.3,x+1.3,h,h+.6,z-1.3,z+1.3,[90,96,100]); L.push([at(cy(.55,.7,2.4,12),x,h+1.8,z),burnt?[60,56,52]:[180,184,186]]); [0,PI/2,PI,1.5*PI].forEach(t=>L.push([bg([x+Math.sin(t)*.7,h+3,z+Math.cos(t)*.7],[x+Math.sin(t)*1.4,h+3.6,z+Math.cos(t)*1.4],.08,.08,4),[110,114,116]]));
    if(!burnt){ add(cy(w1+.45,w1+.45,1.3,12),m.team,x,h-3.4,z); add(cy(w1+.46,w1+.46,.6,12),m.signW,x,h-5,z); } }
  mesh(L);
  if(lit&&upto>=1&&!burnt){ const F=[]; [[0,1.6,4.2,0],[.5,1.0,3,.4],[-.4,.8,2.4,-.3]].forEach(([o,r,hh,t])=>{ const g=new THREE.ConeGeometry(r,hh,7); g.rotateZ(t*.3-.25); g.translate(x+o-.4,h+3+hh/2,z+o*.3); F.push(g); }); const fg=H.group(x-.4,h+3,z); fg.name='flame'; add(H.merge(F),m.flame,-(x-.4),-(h+3),-z,fg); const G=new THREE.ConeGeometry(.6,1.6,7); G.translate(x-.2,h+3.7,z); add(G,m.lamp,-(x-.4),-(h+3),-z,fg); }
  // knock-out drum at the base, on saddles
  const D=[]; D.push([at(cy(1.3,1.3,5.6,16),x+3.6,1.9,z+.8,PI/2),burnt?[80,76,72]:[206,210,210]]); [-1.6,1.6].forEach(o=>bb(D,x+2.8,x+4.4,0,1,z+.8+o-.3,z+.8+o+.3,[170,168,162])); D.push([bg([x+3.6,3.2,z+.8],[x+3.6,4.6,z+.8],.35,.35,8),[164,170,172]],[bg([x+3.6,4.6,z+.8],[x+.4,4.6,z+.8],.35,.35,8),[164,170,172]]); mesh(D);
}

registerBuilding({ id:'fr-refinery', name:'French Refinery', role:'Refines crude from connected oil fields · 4 × 4 tiles', dist:112, ty:22, seed:47,
// in the game the flare burns: the flame on the derrick tip flickers lower and back up and leans in the wind, and the
// fin-fan coolers on the rack turn (their blades repeat every eighth of a turn).
anim:{ frames:8, fps:6, run(root,t){ const a=2*Math.PI*t, f=root.getObjectByName('flame');
  const k=(1-Math.cos(a))/2, j=(1-Math.cos(2*a))/2; f.scale.set(1-.08*j,1-.22*k-.08*j,1-.08*j); f.rotation.z=-.14*Math.sin(a/2)*Math.sin(a/2)*(1+.4*Math.sin(a));
  root.traverse(o=>{ if(o.name==='fan') o.rotation.y=-Math.PI/4*t; }); } },

build(H){
  const C=FK(H), {skin,CONC,CLAD,STEEL,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,posts,unit,mesh,GEO,block,flat,pipe,stack,YEL,BLU,RED,c8,tufts,merge}=H;
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}), panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  const W=[214,220,222], DK=[52,60,66], LT=[255,226,160], L=[], Q=[];

  rack(H); flare(H); COLS.forEach(c=>column(H,c)); SPH.forEach(s=>sphere(H,s));

  // ---------- column structure: a steel frame tying the columns together, with decks and a stair ----------
  { const S=[], xs=[9.6,14.8], zs=[-12.4,-6.6]; xs.forEach(x=>zs.forEach(z=>bb(S,x-.2,x+.2,0,30,z-.2,z+.2,STEEL[1]))); [8,14.5,21,27.5].forEach((y,k)=>{ bb(S,xs[0],xs[1],y-.3,y,zs[0]-.15,zs[0]+.15,STEEL[0]); bb(S,xs[0],xs[1],y-.3,y,zs[1]-.15,zs[1]+.15,STEEL[0]); bb(S,xs[0]-.15,xs[0]+.15,y-.3,y,zs[0],zs[1],STEEL[0]); bb(S,xs[1]-.15,xs[1]+.15,y-.3,y,zs[0],zs[1],STEEL[0]); if(k<3) S.push([bg([xs[1],y,zs[1]],[xs[1],y+6.2,zs[0]],.09,.09,4),STEEL[2]]); });
    // overhead lines from the column tops down to the rack
    pipe(S,[[10.1,34.6,-9.6],[8.9,34.6,-9.6],[8.9,RTOP+.3,-9.6],[8.9,RTOP+.3,RZ0+.6]],.42,ALU); pipe(S,[[17.2,32.4,-3.4],[17.2,32.4,-2.2],[17.2,RTOP-.5,RZ0-.2]],.3,ALU); pipe(S,[[7.2,29,-14.6],[7.2,29,-12],[5.4,29,-12],[5.4,TIERS[1]+.4,RZ0+.2]],.3,ALU); pipe(S,[[16.8,23.6,-15.4],[19,23.6,-15.4],[19,TIERS[0]+.5,RZ0+.4]],.24,[196,200,200]);
    // reboiler and reflux drums at the column feet
    S.push([at(cy(1,1,4.6,14),14.6,3.2,-4.2,0,0,PI/2),[206,210,210]],[at(cy(.9,.9,4,14),9.6,2.6,-5.4,0,0,PI/2),[206,210,210]]); [[12.6,-4.2],[16.6,-4.2],[7.9,-5.4],[11.3,-5.4]].forEach(([x,z])=>bb(S,x-.3,x+.3,0,2,z-.6,z+.6,[170,168,162]));
    mesh(S); }

  // ---------- fired heater: steel box with peep doors and burners, convection section, two stacks ----------
  { const X=face('x',FX1), Z=face('z',FZ1);
    block(FX0,FX1,FZ0,FZ1,0,FH,m.slab); bx(FX0-.3,FX1+.3,0,1.6,FZ0-.3,FZ1+.3,m.slab); [[X,FZ0,FZ1],[Z,FX0,FX1],[C.flip(face('x',FX0)),FZ0,FZ1],[C.flip(face('z',FZ0)),FX0,FX1]].forEach(([F,a,b])=>C.nbrick(F,a+.02,b-.02,1.6,FH-.1,{bands:HB})); [[X,FZ0,FZ1],[Z,FX0,FX1]].forEach(([F,a,b])=>[a+.5,b-.5].forEach(s=>C.treillis(F,s-.45,s+.45,1.7,FH-.7,{step:.95,w:.14,d:.42})));
    const B=[]; [3.6,7.6].forEach(y=>{ for(let s=FZ0+1;s<FZ1-.6;s+=1.8) X.bb(B,s,s+.5,y,y+.5,.15,.35,[60,64,66]); for(let s=FX0+1;s<FX1-.6;s+=1.8) Z.bb(B,s,s+.5,y,y+.5,.15,.35,[60,64,66]); }); [[X,FZ0,FZ1],[Z,FX0,FX1]].forEach(([F,a,b])=>{ F.bb(B,a,b,5.2,5.4,0,1.4,shade(GRT,.1)); [.6,1.1].forEach(h=>F.bb(B,a,b,5.4+h,5.5+h,1.3,1.4,YEL)); for(let s=a+.3;s<b;s+=2) F.bb(B,s,s+.08,5.4,6.5,1.3,1.4,YEL); });
    for(let x=FX0+1.2;x<FX1-.6;x+=1.8) for(let z=FZ0+1.2;z<FZ1-.6;z+=2.2) B.push([at(cy(.3,.35,1.2,8),x,.6,z),[90,96,100]]); mesh(B);
    trim(X,FZ0,FZ1,FH-.5,.5); trim(Z,FX0,FX1,FH-.5,.5);
    // transition hood and convection box
    bx(FX0,FX1,FH,FH+.4,FZ0,FZ1,m.deck); block(CVX[0],CVX[1],CVZ[0],CVZ[1],FH,CVH,m.slab); skin(face('x',CVX[1]),CVZ[0]+.1,CVZ[1]-.1,FH+.4,CVH-.1,{cols:ZC,tw:1.1}); skin(face('z',CVZ[1]),CVX[0]+.1,CVX[1]-.1,FH+.4,CVH-.1,{cols:ZC,tw:1.1});
    flat(CVX[0],CVX[1],CVZ[0],CVZ[1],CVH,{p:.5,o:.2}); STK.forEach(([x,z])=>C.bstack(x,z,STH,1.4,{y0:CVH,band:0,taper:.78,rings:[.3,.6]}));
    const P=[]; [.6,1.1].forEach(h=>{ P.push([bg([FX0,FH+.4+h,FZ1-.3],[FX1,FH+.4+h,FZ1-.3],.05,.05,4),YEL],[bg([FX1-.3,FH+.4+h,FZ0],[FX1-.3,FH+.4+h,FZ1],.05,.05,4),YEL]); }); for(let y=1.8;y<FH;y+=.5) P.push([at(GEO(.8,.07,.12),FX1+.4,y,FZ1-1.6),[52,60,66]]); mesh(P);
    pipe(L,[[FX1+.2,9,-12],[2,9,-12],[2,9,RZ0-.2],[2,TIERS[1]+.3,RZ0-.2]],.4,ALU); pipe(L,[[FX1+.2,3,-15],[0,3,-15],[0,3,RZ0-.4],[0,TIERS[0]+.3,RZ0-.4]],.32,[196,200,200]); }

  // ---------- control house: cream stone, slate roof with stone dormers; the plant's name on the pipe rack ----------
  { const Z=face('z',KZ1), dz=(KX0+KX1)/2; house(H,C); const RF=KROOF(C), y=C.seamroof(RF).top; [-2.6,2.6].forEach(o=>C.lucarne(RF,'x+',(KZ0+KZ1)/2+o,{t:.1,w:1.4,h:1.9})); C.lucarne(RF,'z+',dz,{t:.1,w:1.4,h:1.9}); C.cheminee(-18,10,y-.6,y+2.2,{w:.8,d:1.9});
    { const F=face('z',RZ1+.55),B=[]; C.hsign(F,-12.3,RTOP+1.75,'RAFFINERIE',{size:1.55,pad:.45}); [-18,-14.2,-10.4,-6.6].forEach(s=>{ F.bb(B,s-.14,s+.14,RTOP-.3,RTOP+3.1,-.32,.02,DK); B.push([bg([s,RTOP,RZ1-1.8],[s,RTOP+2.8,RZ1+.3],.1,.1,4),DK]); }); mesh(B); }
    Z.bb(L,dz-1.4,dz+1.4,3.0,3.2,0,1.3,DK); Z.bb(Q,dz-.5,dz+.5,2.88,3.0,.1,1.0,LT); unit(-16.7,y,11.2,1.8,.9,2.2); unit(-14.4,y,14.8,1.5,.8,1.5);
    L.push([bg([-17.3,y,16.4],[-17.3,y+8,16.4],.1,.06,5),[190,198,202]]); [3,5.2,7.2].forEach(h=>L.push([bg([-18,y+h,16.4],[-16.6,y+h,16.4],.05,.05,4),[190,198,202]])); add(new THREE.SphereGeometry(.22,8,6),m.lamp,-17.3,y+8.1,16.4); C.downpipe(Z,[KX0+.3],0,KH); C.downpipe(face('x',KX1),[KZ1-.3],0,KH); }

  // ---------- connections: lines from the spheres up into the rack, a branch rack along the front, pumps below ----------
  { SPH.forEach(([x,z,r],k)=>{ pipe(L,[[x-1.4,1.6,z-r*.4],[x-1.4,1.6,7.2],[x-1.4,TIERS[0]-.6,7.2],[x-1.4,TIERS[0]-.6,RZ1+.4]],.28,[204,208,208]); pipe(L,[[x+1.2,SL+.5,z-1],[x+1.2,2.4,6.4],[x+1.2,2.4,RZ1+.6],[x+1.2,TIERS[0]-.4,RZ1+.6]],.22,BL); });
    for(let x=-16;x<18;x+=4.2){ bb(L,x-.6,x+.6,0,.3,RZ0+.8,RZ1-.8,[170,168,162]); bb(L,x-.5,x+.1,.3,1.1,RZ0+1.2,RZ1-1.2,[44,96,150]); L.push([at(cy(.35,.35,.8,10),x+.5,.7,(RZ0+RZ1)/2,0,0,PI/2),[90,96,100]]); L.push([bg([x+.9,.7,(RZ0+RZ1)/2],[x+.9,TIERS[0]-.4,(RZ0+RZ1)/2],.14,.14,6),[196,200,200]]); }
    // shell-and-tube exchangers stacked on a stand by the rack end
    { const x0=15.6,x1=20.2; [5.2,8.2].forEach(z=>{ [[x0+.3,z],[x1-.3,z]].forEach(([x,q])=>bb(L,x-.2,x+.2,0,4.6,q-.9,q+.9,STEEL[1])); bb(L,x0,x1,2.1,2.4,z-1,z+1,STEEL[0]); [1.2,3.5].forEach(y=>{ L.push([at(cy(.85,.85,4.2,14),(x0+x1)/2-.2,y+.15,z,0,0,PI/2),[206,210,210]],[at(cy(.95,.95,.5,14),x1-.2,y+.15,z,0,0,PI/2),[160,166,170]],[at(new THREE.SphereGeometry(.85,12,6,0,2*PI,0,PI/2),x0-.1,y+.15,z,0,0,PI/2),[206,210,210]]); }); bb(L,x0,x1,4.6,4.8,z-1,z+1,STEEL[0]); }); pipe(L,[[x1-.2,4.6,5.2],[x1-.2,6.2,5.2],[x1-.2,6.2,RZ1+.3],[x1-.6,TIERS[1]-.4,RZ1+.3]],.26,ALU); }
    // fire water hydrants and monitors, red, along the front
    [[-10.5,9],[9.5,8.8],[19.2,8.4]].forEach(([x,z])=>{ L.push([at(cy(.22,.26,1.4,8),x,.7,z),[206,52,40]],[at(cy(.3,.3,.2,8),x,1.45,z),[206,52,40]],[bg([x,1.6,z],[x+.6,2.1,z-.4],.08,.08,4),[206,52,40]]); }); }

  // ---------- finish: lamps on the rack and heater, a wind sock, little ground pads ----------
  { [RX0+16.2,RX0+27].forEach(x=>{ bb(L,x-.3,x+.3,RTOP+.6,RTOP+.9,RZ1+.1,RZ1+.8,DK); bb(Q,x-.25,x+.25,RTOP+.48,RTOP+.6,RZ1+.15,RZ1+.75,LT); bb(L,x-.06,x+.06,RTOP,RTOP+.9,RZ1+.1,RZ1+.25,DK); });
    L.push([bg([19.6,0,-19],[19.6,8,-19],.08,.06,5),[190,198,202]]); { const g=new THREE.ConeGeometry(.42,2.2,8); g.rotateZ(PI/2+.2); g.translate(18.5,7.7,-19); L.push([g,[236,120,40]]); }
    mesh(L); mesh(Q,m.sign); }
  tufts([[-19.6,6],[19.8,19],[-3,-19.6],[1.6,7.6],[-19.8,-8]]);
},

// 1: foundations: sphere footings, column pads and skirts, heater slab, rack footings with the first bents; pipe on site
build1(H){
  const {m,block,bx,steelframe,siteboard,mesh,bb,bg,shade,pick,cy,at,CONC,PRIMER,YEL}=H; const L=[];
  SPH.forEach(([x,z,r])=>{ for(let i=0;i<8;i++){ const t=i/8*2*Math.PI+Math.PI/8; bb(L,x+Math.sin(t)*r*.97-.5,x+Math.sin(t)*r*.97+.5,0,.5,z+Math.cos(t)*r*.97-.5,z+Math.cos(t)*r*.97+.5,[170,168,162]); bb(L,x+Math.sin(t)*r*.97-.3,x+Math.sin(t)*r*.97+.3,.5,2.4,z+Math.cos(t)*r*.97-.3,z+Math.cos(t)*r*.97+.3,shade(PRIMER[0],.2)); } });
  COLS.forEach(([x,z,r])=>{ L.push([at(cy(r+.5,r+.5,.8,10),x,.4,z),[170,168,162]],[at(cy(r+.08,r+.25,3,16),x,1.8,z),[104,112,118]]); });
  block(FX0-.3,FX1+.3,FZ0-.3,FZ1+.3,0,1.6,m.slab); block(KX0,KX1,KZ0,KZ1,0,.5,m.slab); bx(FL[0]-2.6,FL[0]+2.6,0,.6,FL[1]-2.6,FL[1]+2.6,m.slab);
  rack(H,{pipes:0,upto:.55,cool:0,sag:x=>x<-3?1:0});
  for(let k=0;k<4;k++) for(let j=0;j<4-k;j++) L.push([bg([4,.4+k*.6,6.4+j*.62+k*.31],[14,.4+k*.6,6.4+j*.62+k*.31],.3,.3,8),shade([196,200,200],.1)]);
  for(let k=0;k<3;k++) for(let i=0;i<4-(k>1);i++) for(let j=0;j<3;j++) bb(L,-18.6+k*2.6+(i%2)*.95,-17.75+k*2.6+(i%2)*.95,.5+(i>>1)*.5,.95+(i>>1)*.5,12.4+j*.8,13.1+j*.8,shade([206,128,90],.25));
  for(let i=0;i<6;i++) bb(L,-8,-2,.1+(i>>1)*.4,.45+(i>>1)*.4,5.4+(i%2)*.7,5.9+(i%2)*.7,shade(PRIMER[0],.3)); mesh(L); siteboard(19.2,6.4,0);
},

// 2: rack steel up and bare, main column standing two thirds with a crawler crane, spheres on legs with the lower plates, flare half up, heater frame
build2(H){
  const C=FK(H), {m,block,bx,face,skin,steelframe,siteboard,scaffold,lattice,mesh,bb,bg,shade,pick,PI,CONC,YEL,THREE,dome,at}=H; const L=[];
  rack(H,{pipes:0,cool:0}); column(H,COLS[0],{upto:.62,plats:1}); column(H,COLS[1],{upto:.4,plats:0}); flare(H,{upto:.45,lit:0});
  SPH.forEach((s,k)=>{ sphere(H,s,{upto:0,band:0,stair:0}); const [x,z,r]=s; plates(H,x,SL+r,z,r,k===0?3:5,9,0); });
  block(FX0-.3,FX1+.3,FZ0-.3,FZ1+.3,0,1.6,m.slab); steelframe(FX0,FX1,FZ0,FZ1,FH,{nx:3,nz:2,floors:2}); block(KX0,KX1,KZ0,KZ1,0,.5,m.slab); house(H,C,{h:3.4,win:0}); steelframe(KX0+.3,KX1-.3,KZ0+.3,KZ1-.3,KH,{nx:3,nz:3,floors:1,brace:0}); C.roofframe(KROOF(C));
  // crawler crane lifting the next column section
  { const X=4,Z=-8; bb(L,X-2.6,X+2.6,0,1,Z-2.4,Z-1.2,[44,44,44]); bb(L,X-2.6,X+2.6,0,1,Z+1.2,Z+2.4,[44,44,44]); bb(L,X-2,X+2,1,3.2,Z-1.8,Z+1.8,YEL); bb(L,X-2.6,X-1,1.6,3.6,Z-1.6,Z+1.6,[60,64,66]); lattice(L,[X+1,3,Z],[X+8.4,34,Z],[0,0,1],[1,0,0],.45,[222,160,38],.1); L.push([bg([X+8.4,34,Z],[X+8.4,30,Z],.05,.05,4),[40,40,40]]); L.push([at(new THREE.CylinderGeometry(2.5,2.5,3.6,16),X+8.4,28,Z),[206,210,210]]); }
  mesh(L); siteboard(19.2,6.4,0);
},

// 3: piping going on, columns up without their top platforms, spheres plated but one open at the top, flare up without its tip, heater clad without stacks
build3(H){
  const C=FK(H), {m,block,bx,face,skin,glaze,trim,steelframe,siteboard,scaffold,mesh,bb,bg,shade,pick,PI,CONC,stack,flat,THREE,at}=H; const panels={tw:2.3,th:1.5,cols:CONC,mt:m.any}, L=[];
  rack(H,{pipes:1,cool:0}); COLS.forEach((c,k)=>column(H,c,{top:k>0,upto:k?1:.9})); flare(H,{upto:.92,lit:0});
  SPH.forEach((s,k)=>{ if(k!==1) sphere(H,s,{band:0}); else { sphere(H,s,{upto:0,band:0,stair:0}); const [x,z,r]=s, c=SL+r; plates(H,x,c,z,r,2,9,0); scaffold(face('x',x+r+.2),z-3,z+3,c+2,.2); } });
  block(FX0,FX1,FZ0,FZ1,0,FH,m.slab); bx(FX0-.3,FX1+.3,0,1.6,FZ0-.3,FZ1+.3,m.slab); C.nbrick(face('x',FX1),FZ0+.02,FZ1-.02,1.6,FH-.1,{bands:HB}); C.nbrick(face('z',FZ1),FX0+.02,-9,1.6,FH-.1,{bands:HB,top:s=>FH-.1-Math.max(0,s+11)*1.8}); steelframe(FX0,FX1,FZ0,FZ1,FH,{nx:3,nz:2,floors:2,brace:0});
  block(CVX[0],CVX[1],CVZ[0],CVZ[1],FH,CVH-3,m.black); steelframe(CVX[0],CVX[1],CVZ[0],CVZ[1],CVH,{nx:2,nz:1,floors:2,brace:0,y0:FH}); bx(FX0,FX1,FH,FH+.4,FZ0,FZ1,m.deck); skin(face('x',CVX[1]),CVZ[0]+.1,CVZ[1]-.1,FH+.4,CVH-3,{cols:ZC,tw:1.1}); skin(face('z',CVZ[1]),CVX[0]+.1,CVX[1]-.1,FH+.4,CVH-3,{cols:ZC,tw:1.1});
  house(H,C); C.roofframe({...KROOF(C),part:.5}); bx(KX0+.4,KX1-.4,KH-.1,KH+.1,KZ0+.4,KZ1-.4,m.deck);
  siteboard(19.2,6.4,0);
},

// 1: hit hard: main column snapped with its top lying across the rack, one sphere burst open, flare bent, rack sagging, heater gutted
destroyed1(H){
  const C=FK(H), {m,block,bx,face,broken,rubble,scorch,steelframe,trim,mesh,bb,bg,shade,pick,PI,BURNT,THREE,stack,at}=H; const L=[];
  scorch(-20,20,-20,19); scorch(-8,20,-18,18);
  rack(H,{pipes:2,cool:0,burnt:1,sag:x=>x>2&&x<9?0:1}); column(H,COLS[0],{upto:.55,burnt:1,plats:0}); column(H,COLS[1],{burnt:1,top:1}); column(H,COLS[2],{burnt:1,upto:.7,plats:0}); column(H,COLS[3],{burnt:1});
  // the top of the main column lies across the broken rack
  { const n=10, A=[12.4,24,-9.6], B=[1.2,1.2,6]; for(let i=0;i<n;i++){ const p=A.map((a,k)=>a+(B[k]-a)*i/n), q=A.map((a,k)=>a+(B[k]-a)*(i+.92)/n); L.push([bg(p,q,2.5,2.5,16),shade(pick(BURNT),.3)]); } }
  SPH.forEach((s,k)=>{ if(k===1){ sphere(H,s,{upto:0,band:0,stair:0,burnt:1}); const [x,z,r]=s, c=SL+r; plates(H,x,c,z,r,5,9,1,(i,j)=>j===5&&i%3===0); rubble(x-4,x+4,z-4,z+4,2,40,{ember:.1}); } else sphere(H,s,{burnt:1,band:0,stair:k===2}); });
  flare(H,{burnt:1,lit:0,upto:.7,bend:24});
  block(FX0-.3,FX1+.3,FZ0-.3,FZ1+.3,0,1.6,m.slab); [[face('x',FX1),FZ0,FZ1,s=>8.6-Math.abs(s+13)*.6],[face('z',FZ1),FX0,FX1,s=>7.4-Math.abs(s+10)*.4],[face('x',FX0+.4),FZ0,FZ1,s=>10],[face('z',FZ0+.4),FX0,FX1,s=>11]].forEach(([F,a,b,f])=>C.brokenwall(F,a,b,f,{kind:'nbrick',bands:HB})); C.bstack(STK[0][0],STK[0][1],23,1.4,{part:'broken'}); rubble(FX0+.4,FX1-.4,FZ0+.4,FZ1-.4,3,80,{ember:.1});
  block(KX0,KX1,KZ0,KZ1,0,.5,m.slab); { const w=C.spread(KZ0+.5,KZ1-.5,3).map(s=>[s,3.2]), v=C.spread(KX0+.4,KX1-.4,3).map(s=>[s,3.2]); C.brokenwall(face('x',KX1),KZ0,KZ1,s=>5.6-Math.abs(s-11)*.36,{bands:KB,holes:C.holes(w,1.35,2.4)}); C.brokenwall(face('z',KZ1),KX0,KX1,s=>5.4-Math.max(0,s+15)*.6,{bands:KB,holes:C.holes(v,1.35,2.4).concat([[-16.2,-14.2,0,2.75]])}); C.brokenwall(face('x',KX0+.5),KZ0,KZ1,s=>5.2,{}); C.brokenroof({...KROOF(C),y:KH-1.2,drop:3}); }
  rubble(KX0+.3,KX1-.3,KZ0+.3,KZ1-.3,2,40);
  rubble(-2,12,-6,8,2.6,120,{ember:.12}); mesh(L);
},

// 2: low heap; the bowl of one sphere on its leg stubs and the foot of the main column are what is left
destroyed2(H){
  const C=FK(H), {m,block,bx,face,broken,rubble,scorch,mesh,bb,bg,shade,pick,PI,BURNT,THREE,cy,at}=H; const L=[];
  scorch(-20,20,-20,19); scorch(-8,20,-18,18);
  { const [x,z,r]=SPH[2], c=r+.6; plates(H,x,c,z,r,6,9,1,(i,j)=>j===6&&i%4===1); for(let i=0;i<8;i++){ const t=i/8*2*PI+PI/8; bb(L,x+Math.sin(t)*r*.97-.3,x+Math.sin(t)*r*.97+.3,0,1.2+(i%3)*.6,z+Math.cos(t)*r*.97-.3,z+Math.cos(t)*r*.97+.3,[70,66,62]); } }
  [[12.4,-9.6,2.5,6],[17.2,-3.4,1.7,3.6],[7.2,-14.6,1.6,4.4]].forEach(([x,z,r,h])=>{ L.push([at(cy(r+.5,r+.5,.8,10),x,.4,z),[110,106,100]]); for(let y=.8;y<h;y+=1.5) L.push([at(cy(r,r,1.4,16),x,y+.7,z),shade(pick(BURNT),.3)]); });
  L.push([bg([12,1.6,-6],[2,1.4,4],2.2,2.2,14),[84,80,76]]); L.push([bg([FL[0],0,FL[1]],[FL[0]+7,1.2,FL[1]+12],.6,.6,6),[96,92,88]]);
  block(FX0-.3,FX1+.3,FZ0-.3,FZ1+.3,0,1.2,m.deck); block(KX0,KX1,KZ0,KZ1,0,.4,m.deck); C.brokenwall(face('x',FX0+.4),FZ0,FZ1,s=>3,{kind:'nbrick'}); C.brokenwall(face('z',FZ1),FX0,FX1,s=>1.6+Math.abs(Math.sin(s))*1.2,{kind:'nbrick'}); C.bstack(STK[0][0],STK[0][1],5.4,1.4,{part:'broken'}); C.brokenwall(face('z',KZ1),KX0,KX1,s=>1.7,{}); C.brokenwall(face('x',KX1),KZ0,KZ1,s=>1.3,{}); C.tilefall(KX0+1,KX1-1,KZ0+1,KZ1-1,44,'slate',1.5);
  rubble(-19,19,RZ0-3,RZ1+3,2.6,260); rubble(FX0,FX1,FZ0,FZ1,3.4,120); rubble(-10,19,4,19,2.2,180); rubble(4,19,-19,-2,2.8,160); rubble(KX0,KX1,KZ0,KZ1,1.6,60);
  mesh(L);
}});
}
