// German refinery (de-refinery), 4 × 4 tiles: the same plan as `refinery`. Kept: the cluster of tall columns with ring platforms on the sunny side, the row of
// spherical gas tanks on legs, the pipe rack with fin-fan coolers (turning), the fired heater with two stacks, the lattice flare with its flame, the control house.
// German: a works of the Ruhr and the Rhine. The heater is a boiler house of red brick in a black steel grid with a ribbon of glass, two tall round clinker stacks
// and the yellow board RAFFINERIE; the control house has a glass corner without a post; black steel and yellow-black bands everywhere, copper caps on the columns.
{
// ---------- every number (metres) ----------
const COLS=[[12.4,-9.6,2.5,36],[17.2,-3.4,1.7,31],[7.2,-14.6,1.6,28],[16.8,-15.4,1.25,23]];   // columns: x, z, radius, height
const SPH=[[-5.8,13.4,4.2],[4.4,13.4,4.2],[14.6,13.4,4.2]], SL=3.6;                         // spheres: x, z, radius; leg height to the bottom
const RZ0=-1.2, RZ1=3.2, RX0=-19, RX1=19.2, TIERS=[5,7.6], RTOP=10.2;                        // pipe rack: depth, length, tiers
const FX0=-15.4, FX1=-4.6, FZ0=-17.6, FZ1=-8.4, FH=12, CVX=[-13.6,-6.4], CVZ=[-16,-10], CVH=18, STK=[[-12,-13],[-8,-13]], STH=33;   // heater
const FL=[-16.8,-5], FLH=42;                                                               // flare stack
const KX0=-19.4, KX1=-11, KZ0=8, KZ1=18.4, KH=7.4;                                            // control house

const YB=[[244,196,40],[34,36,40]], WHT=[[240,234,218],[232,226,209],[247,242,228],[236,230,214]], ALU=[214,218,218], GRT=[120,128,132];

// a distillation column: lapped insulation rings, skirt, ring platforms with rails, caged ladder, dome top
function column(H,[x,z,r,h],{upto=1,plats=1,burnt=0,top=1}={}){
  const {THREE,m,PI,GEO,mesh,bg,bb,shade,pick,add,cy,at,YEL,BURNT}=H, hh=h*upto, L=[], q=burnt?[96,92,88]:ALU;
  L.push([at(cy(r+.5,r+.5,.8,10),x,.4,z),[170,168,162]],[at(cy(r+.08,r+.25,3,16),x,1.8,z),[48,52,56]]); for(let i=0;i<14;i++){ const t=(i+.5)/14*2*PI; L.push([at(GEO(2*(r+.2)*Math.tan(PI/14),.9,.2),x+Math.sin(t)*(r+.17),3.0,z+Math.cos(t)*(r+.17),0,t,0),YB[i%2]]); }
  const n=Math.round((hh-3.3)/1.5), e=(hh-3.3)/n; for(let j=0;j<n;j++) L.push([at(cy(r,r,e-.1,16),x,3.3+(j+.5)*e,z),shade(j%5===4?[48,52,56]:q,.14)]);
  add(cy(r-.08,r-.08,hh-3.3,14),m.black,x,3.3+(hh-3.3)/2,z);
  if(upto>=1&&top){ const g=new THREE.SphereGeometry(r,16,6,0,2*PI,0,PI/2); g.scale(1,.55,1); L.push([at(cy(r+.12,r+.12,.5,16),x,h,z),[48,52,56]],[at(g.scale(1.08,1.5,1.08),x,h+.2,z),[122,156,132]]); L.push([bg([x,h+r*.5,z],[x,h+r*.5+1.4,z],.18,.18,6),[150,154,156]],[bg([x,h+r*.5+1.4,z],[x+1.4,h+r*.5+1.4,z],.1,.1,4),[150,154,156]]); }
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
  for(let j=j0;j<j1;j++) for(let i=0;i<n;i++){ if(skip&&skip(i,j)) continue; const o=(j%2)*.5; D.push([at(new THREE.SphereGeometry(r,3,2,(i+o)/n*2*PI,2*PI/n*.975,j/9*PI+.008,PI/9*.97),x,c,z),shade(burnt?pick(BURNT):pick(WHT),burnt?.3:.1)]); }
  if(D.length){ mesh(D); add(new THREE.SphereGeometry(r*.985,24,12,0,2*PI,j0/9*PI,(j1-j0)/9*PI),m.black,x,c,z); }
}
// a spherical tank of lapped white plates on eight legs, with a team band at the equator, a meridian stair and a top platform
function sphere(H,[x,z,r],{burnt=0,band=1,upto=1,legs=1,stair=1}={}){
  const {THREE,m,PI,GEO,mesh,bg,bb,shade,pick,add,cy,at,dome,YEL,merge,BURNT}=H, c=SL+r, L=[];
  if(upto>0) plates(H,x,c,z,r,0,Math.round(9*upto),burnt);
  if(legs){ for(let i=0;i<8;i++){ const t=i/8*2*PI+PI/8, lx=x+Math.sin(t)*r*.97, lz=z+Math.cos(t)*r*.97; L.push([at(cy(.3,.3,c,8),lx,c/2,lz),burnt?[70,66,62]:[48,52,56]],[at(GEO(1,.5,1),lx,.25,lz),[170,168,162]]);
      const u=(i+1)/8*2*PI+PI/8, mx=x+Math.sin(u)*r*.97, mz=z+Math.cos(u)*r*.97; L.push([bg([lx,.6,lz],[mx,c-r*.55,mz],.08,.08,4),[62,66,70]],[bg([mx,.6,mz],[lx,c-r*.55,lz],.08,.08,4),[62,66,70]]); } }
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
  const {mesh,bb,bg,shade,pick,STEEL,unit,GEO,at,cy,THREE,m}=H, L=[], P=[], C=burnt?[[84,70,62],[70,60,54]]:[[56,60,64],[48,52,56],[66,70,74]], top=RTOP*upto;
  for(let x=RX0;x<=RX1+.01;x+=(RX1-RX0)/7){ const s=sag?sag(x):1; if(s<=0) continue; [RZ0,RZ1].forEach(z=>bb(L,x-.22,x+.22,0,top*s,z-.22,z+.22,shade(pick(C),.2))); [RZ0,RZ1].forEach(z=>bb(L,x-.5,x+.5,0,.35,z-.5,z+.5,[170,168,162])); TIERS.concat([RTOP]).forEach(y=>{ if(y<=top*s) bb(L,x-.2,x+.2,y-.35,y,RZ0-.3,RZ1+.3,shade(pick(C),.2)); }); if(top*s>TIERS[0]) L.push([bg([x,.4,RZ0],[x,TIERS[0]-.4,RZ1],.08,.08,4),C[0]]); }
  if(upto>=1) TIERS.forEach(y=>[RZ0,RZ1].forEach(z=>{ const n=7; for(let i=0;i<n;i++){ const a=RX0+(RX1-RX0)*i/n, b=a+(RX1-RX0)/n; const s=sag?Math.min(sag(a),sag(b)):1; if(s<1) continue; bb(L,a,b,y-.32,y-.04,z-.15,z+.15,shade(pick(C),.15)); } }));
  if(pipes){ const PIPE=[[ALU,.42],[[196,200,200],.3],[[226,178,52],.24],[[72,104,80],.3],[ALU,.55],[[150,160,164],.22],[[204,208,208],.36],[[110,140,120],.26]];
    TIERS.slice(0,pipes).forEach((y,k)=>{ let z=RZ0+.4; PIPE.forEach(([q,r],i)=>{ if(z+r>RZ1-.2) return; const segs=7; for(let s=0;s<segs;s++){ const a=RX0-.4+(RX1-RX0+.8)*s/segs, b=a+(RX1-RX0+.8)/segs; const sg=sag?Math.min(sag(a+.1),sag(b-.1)):1; if(sg<1) continue; P.push([bg([a,y+r,z+r],[b-.05,y+r,z+r],r,r,10),shade(burnt?[70,66,62]:q,.06)]); } z+=2*r+.14; }); });
    if(pipes>1&&!burnt){ bb(P,RX0,RX1,RTOP+.05,RTOP+.25,RZ0+.2,RZ0+1.2,[140,146,150]); for(let x=RX0;x<RX1;x+=.8) bb(P,x,x+.1,RTOP+.25,RTOP+.4,RZ0+.2,RZ0+1.2,[110,116,120]); } }
  if(L.length) mesh(L); if(P.length) mesh(P);
  // fin-fan air coolers riding on top of the rack
  if(cool&&upto>=1&&!burnt){ for(let x=-2.2;x<12;x+=4.6){ const B=[]; bb(B,x-2.1,x+2.1,RTOP,RTOP+1.2,RZ0-.4,RZ1+.4,[150,156,160]); for(let k=0;k<9;k++) bb(B,x-2,x+2,RTOP+.15+k*.12,RTOP+.2+k*.12,RZ0-.3,RZ1+.3,[120,126,130]); bb(B,x-2.2,x+2.2,RTOP+1.2,RTOP+1.4,RZ0-.5,RZ1+.5,[96,104,110]); [RZ0+1,RZ1-1].forEach(z=>{ B.push([at(cy(.95,.95,.3,16),x,RTOP+1.55,z),[60,64,66]]); const Fn=[]; for(let k=0;k<4;k++) Fn.push([at(GEO(1.7,.08,.22),0,.2,0,0,k*Math.PI/4,0),[170,172,170]]); Fn.push([at(cy(.2,.2,.3,8),0,.25,0),[224,170,40]]); const g=H.group(x,RTOP+1.55,z); g.name='fan'; H.add(H.merge(Fn),m.any,0,0,0,g); }); mesh(B); } }
}
// lattice flare derrick with the riser inside, knock-out drum, burning tip
function flare(H,{upto=1,lit=1,burnt=0,bend=0}={}){
  const {THREE,m,PI,mesh,bg,bb,shade,add,cy,at,lattice,YEL}=H, [x,z]=FL, L=[], h=FLH*upto, q=null, w0=2.2, w1=.9;
  const lg=[[1,1],[1,-1],[-1,-1],[-1,1]], lvl=Math.round(h/4); lg.forEach(([a,b],k)=>{ for(let i=0;i<lvl;i++){ const y0=i*h/lvl, y1=(i+1)*h/lvl, wA=w0+(w1-w0)*y0/FLH, wB=w0+(w1-w0)*y1/FLH, [c,d]=lg[(k+1)%4], bn=y=>bend&&y>bend?(y-bend)*.35:0; L.push([bg([x+a*wA+bn(y0),y0,z+b*wA],[x+a*wB+bn(y1),y1,z+b*wB],.16,.16,4),shade(YB[(i>>1)%2],.1)],[bg([x+a*wA+bn(y0),y0,z+b*wA],[x+c*wB+bn(y1),y1,z+d*wB],.085,.085,4),shade(YB[(i>>1)%2],.12)]); } });
  L.push([bg([x,0,z],[x+(bend&&h>bend?(h-bend)*.35:0),h,z],.45,.45,10),burnt?[70,66,62]:[164,170,172]]);
  for(let y=10;y<h-2;y+=10){ const w=w0+(w1-w0)*y/FLH+.9; bb(L,x-w,x+w,y-.15,y,z-w,z+w,shade(GRT,.1)); [.6,1.1].forEach(dy=>[[1,1,1,-1],[1,-1,-1,-1],[-1,-1,-1,1],[-1,1,1,1]].forEach(([a,b,c,d])=>L.push([bg([x+a*w,y+dy,z+b*w],[x+c*w,y+dy,z+d*w],.05,.05,4),burnt?[90,80,60]:YEL]))); }
  for(let y=.6;y<h-1;y+=.5) bb(L,x+w0*.9-.4,x+w0*.9+.4,y,y+.07,z+.05,z+.15,[52,60,66]);
  if(upto>=1){ bb(L,x-1.3,x+1.3,h,h+.6,z-1.3,z+1.3,[90,96,100]); L.push([at(cy(.55,.7,2.4,12),x,h+1.8,z),burnt?[60,56,52]:[180,184,186]]); [0,PI/2,PI,1.5*PI].forEach(t=>L.push([bg([x+Math.sin(t)*.7,h+3,z+Math.cos(t)*.7],[x+Math.sin(t)*1.4,h+3.6,z+Math.cos(t)*1.4],.08,.08,4),[110,114,116]]));
    if(!burnt){ add(cy(w1+.45,w1+.45,1.3,12),m.team,x,h-3.4,z); add(cy(w1+.46,w1+.46,.6,12),m.signW,x,h-5,z); } }
  mesh(L);
  if(lit&&upto>=1&&!burnt){ const F=[]; [[0,1.6,4.2,0],[.5,1.0,3,.4],[-.4,.8,2.4,-.3]].forEach(([o,r,hh,t])=>{ const g=new THREE.ConeGeometry(r,hh,7); g.rotateZ(t*.3-.25); g.translate(x+o-.4,h+3+hh/2,z+o*.3); F.push(g); }); const fg=H.group(x-.4,h+3,z); fg.name='flame'; add(H.merge(F),m.flame,-(x-.4),-(h+3),-z,fg); const G=new THREE.ConeGeometry(.6,1.6,7); G.translate(x-.2,h+3.7,z); add(G,m.lamp,-(x-.4),-(h+3),-z,fg); }
  // knock-out drum at the base, on saddles
  const D=[]; D.push([at(cy(1.3,1.3,5.6,16),x+3.6,1.9,z+.8,PI/2),burnt?[80,76,72]:[206,210,210]]); [-1.6,1.6].forEach(o=>bb(D,x+2.8,x+4.4,0,1,z+.8+o-.3,z+.8+o+.3,[170,168,162])); D.push([bg([x+3.6,3.2,z+.8],[x+3.6,4.6,z+.8],.35,.35,8),[164,170,172]],[bg([x+3.6,4.6,z+.8],[x+.4,4.6,z+.8],.35,.35,8),[164,170,172]]); mesh(D);
}

registerBuilding({ id:'de-refinery', name:'German Refinery', role:'Refines crude from connected oil fields · 4 × 4 tiles', dist:112, ty:22, seed:47,
// in the game the flare burns: the flame on the derrick tip flickers lower and back up and leans in the wind, and the
// fin-fan coolers on the rack turn (their blades repeat every eighth of a turn).
anim:{ frames:8, fps:6, run(root,t){ const a=2*Math.PI*t, f=root.getObjectByName('flame');
  const k=(1-Math.cos(a))/2, j=(1-Math.cos(2*a))/2; f.scale.set(1-.08*j,1-.22*k-.08*j,1-.08*j); f.rotation.z=-.14*Math.sin(a/2)*Math.sin(a/2)*(1+.4*Math.sin(a));
  root.traverse(o=>{ if(o.name==='fan') o.rotation.y=-Math.PI/4*t; }); } },

build(H){
  const C=DE(H), {flip}=C, {THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,unit,mesh,GEO,block,flat,pipe,YEL,RED,tufts}=H, DK=C.STAHL, LT=[255,226,160], WH=[238,235,226], L=[], Q=[];
  rack(H); flare(H); COLS.forEach(c=>column(H,c)); SPH.forEach(s=>sphere(H,s));

  // ---------- column structure: a steel frame tying the columns together, with decks and a stair ----------
  { const S=[], xs=[9.6,14.8], zs=[-12.4,-6.6]; xs.forEach(x=>zs.forEach(z=>bb(S,x-.2,x+.2,0,30,z-.2,z+.2,C.STAHL))); [8,14.5,21,27.5].forEach((y,k)=>{ bb(S,xs[0],xs[1],y-.3,y,zs[0]-.15,zs[0]+.15,C.STAHL); bb(S,xs[0],xs[1],y-.3,y,zs[1]-.15,zs[1]+.15,C.STAHL); bb(S,xs[0]-.15,xs[0]+.15,y-.3,y,zs[0],zs[1],C.STAHL); bb(S,xs[1]-.15,xs[1]+.15,y-.3,y,zs[0],zs[1],C.STAHL); if(k<3) S.push([bg([xs[1],y,zs[1]],[xs[1],y+6.2,zs[0]],.09,.09,4),C.GELB]); });
    // overhead lines from the column tops down to the rack
    pipe(S,[[10.1,34.6,-9.6],[8.9,34.6,-9.6],[8.9,RTOP+.3,-9.6],[8.9,RTOP+.3,RZ0+.6]],.42,ALU); pipe(S,[[17.2,32.4,-3.4],[17.2,32.4,-2.2],[17.2,RTOP-.5,RZ0-.2]],.3,ALU); pipe(S,[[7.2,29,-14.6],[7.2,29,-12.4],[7.2,TIERS[1]+.6,-12.4],[7.2,TIERS[1]+.6,RZ0+.2]],.3,ALU); pipe(S,[[16.8,23.6,-15.4],[19,23.6,-15.4],[19,TIERS[0]+.5,RZ0+.4]],.24,[196,200,200]);
    // reboiler and reflux drums at the column feet
    S.push([at(cy(1,1,4.6,14),14.6,3.2,-4.2,0,0,PI/2),[206,210,210]],[at(cy(.9,.9,4,14),9.6,2.6,-5.4,0,0,PI/2),[206,210,210]]); [[12.6,-4.2],[16.6,-4.2],[7.9,-5.4],[11.3,-5.4]].forEach(([x,z])=>bb(S,x-.3,x+.3,0,2,z-.6,z+.6,[170,168,162]));
    mesh(S); }

  // ---------- fired heater: boiler house in brick and steel, glass ribbon, two clinker stacks ----------
  { const X=face('x',FX1), Z=face('z',FZ1), g=(x0,x1,z0,z1,y0,y1,nx,nz,ny,rb)=>{ block(x0+.05,x1-.05,z0+.05,z1-.05,y0,y1,m.slab); const cell=(i,j)=>rb.includes(j)?'g':'b'; [[face('x',x1),z0,z1,nz],[face('z',z1),x0,x1,nx],[flip(face('x',x0)),z0,z1,nz],[flip(face('z',z0)),x0,x1,nx]].forEach(([F,a,b,n])=>C.stahlfach(F,a,b,y0+.05,y1,{nx:n,ny,cell,warm:.22})); return flat(x0,x1,z0,z1,y1,{p:.6,o:.2}); };
    g(FX0,FX1,FZ0,FZ1,0,FH,4,4,4,[1,2]); g(CVX[0],CVX[1],CVZ[0],CVZ[1],FH,CVH,3,3,2,[1]); trim(X,FZ0,FZ1,FH+.05,.42); trim(Z,FX0,FX1,FH+.05,.42);
    C.hsign(C.off(X,.36),(FZ0+FZ1)/2,FH-1.45,'RAFFINERIE',{size:1.12,pad:.35}); STK.forEach(([x,z])=>C.schlot(x,z,STH,1.25,{}));
    pipe(L,[[FX1+.2,8.0,-9.4],[2,8.0,-9.4],[2,8.0,RZ0-.2],[2,TIERS[1]+.3,RZ0-.2]],.4,ALU); pipe(L,[[FX1+.2,2.2,-15],[0,2.2,-15],[0,2.2,RZ0-.4],[0,TIERS[0]+.3,RZ0-.4]],.32,C.GELB); }

  // ---------- control house: brick grid, glass corner without a post, white roof edge ----------
  { const X=face('x',KX1), Z=face('z',KZ1); block(KX0+.05,KX1-.05,KZ0+.05,KZ1-.05,0,KH,m.slab); const g1=C.glashaut(X,12.8,KZ1-.05,1.0,6.2,{w:1.1,floor:2.7,warm:.35}), g2=C.glashaut(Z,-15.6,KX1-.05,1.0,6.2,{w:1.1,floor:2.7,warm:.35}), hd=[-18.8,-17.0,0,3.0], cell=(i,j)=>j===1?'g':'b'; L.push([at(GEO(.22,5.4,.22),KX1+.08,3.6,KZ1+.08),DK]);
    C.stahlfach(X,KZ0,12.7,.05,KH,{nx:2,ny:3,cell,warm:.3}); C.stahlfach(Z,KX0,-15.7,.05,KH,{nx:2,ny:3,cell:(i,j)=>j===1&&i?'g':'b',holes:[hd]}); [[X,12.7,KZ1,g1],[Z,-15.7,KX1,g2]].forEach(([F,a,b,h])=>C.wall(F,a,b,.02,KH,'klinker',{cols:C.ZECHE,holes:[h]})); C.stahlfach(flip(face('x',KX0)),KZ0,KZ1,.05,KH,{nx:4,ny:3}); C.stahlfach(flip(face('z',KZ0)),KX0,KX1,.05,KH,{nx:3,ny:3});
    C.doors(Z,-17.9,1.4,2.7,{n:1,q:C.TANNE}); Z.bb(L,-19,-16.8,3.05,3.25,0,1.2,DK); Z.bb(Q,-18.4,-17.4,2.93,3.05,.1,1,LT); const y=flat(KX0,KX1,KZ0,KZ1,KH,{p:.6,o:.25}); trim(X,KZ0,KZ1+.2,KH+.1,.4); trim(Z,KX0,KX1+.2,KH+.1,.4); C.pvreihen(KX0+1,KX1-1,KZ0+.9,15,y,{step:2.0,d:1.4,w:1.1}); unit(-17.6,y,16.6,1.6,1,1.4);
    L.push([bg([-12.2,y,16.6],[-12.2,y+9,16.6],.1,.06,5),DK]); [3,5.6,8].forEach(h=>L.push([bg([-12.9,y+h,16.6],[-11.5,y+h,16.6],.05,.05,4),DK])); add(new THREE.SphereGeometry(.22,8,6),m.lamp,-12.2,y+9.1,16.6); }

  // ---------- connections: lines from the spheres up into the rack, a branch rack along the front, pumps below ----------
  { SPH.forEach(([x,z,r],k)=>{ pipe(L,[[x-1.4,1.6,z-r*.4],[x-1.4,1.6,7.2],[x-1.4,TIERS[0]-.6,7.2],[x-1.4,TIERS[0]-.6,RZ1+.4]],.28,[204,208,208]); pipe(L,[[x+1.2,SL+.5,z-1],[x+1.2,2.4,6.4],[x+1.2,2.4,RZ1+.6],[x+1.2,TIERS[0]-.4,RZ1+.6]],.22,[226,178,52]); });
    for(let x=-16;x<18;x+=4.2){ bb(L,x-.6,x+.6,0,.3,RZ0+.8,RZ1-.8,[170,168,162]); bb(L,x-.5,x+.1,.3,1.1,RZ0+1.2,RZ1-1.2,C.TANNE); L.push([at(cy(.35,.35,.8,10),x+.5,.7,(RZ0+RZ1)/2,0,0,PI/2),[90,96,100]]); L.push([bg([x+.9,.7,(RZ0+RZ1)/2],[x+.9,TIERS[0]-.4,(RZ0+RZ1)/2],.14,.14,6),[196,200,200]]); }
    // shell-and-tube exchangers stacked on a stand by the rack end
    { const x0=15.6,x1=20.2; [5.2,8.2].forEach(z=>{ [[x0+.3,z],[x1-.3,z]].forEach(([x,q])=>bb(L,x-.2,x+.2,0,4.6,q-.9,q+.9,C.STAHL)); bb(L,x0,x1,2.1,2.4,z-1,z+1,C.STAHL); [1.2,3.5].forEach(y=>{ L.push([at(cy(.85,.85,4.2,14),(x0+x1)/2-.2,y+.15,z,0,0,PI/2),[206,210,210]],[at(cy(.95,.95,.5,14),x1-.2,y+.15,z,0,0,PI/2),[160,166,170]],[at(new THREE.SphereGeometry(.85,12,6,0,2*PI,0,PI/2),x0-.1,y+.15,z,0,0,PI/2),[206,210,210]]); }); bb(L,x0,x1,4.6,4.8,z-1,z+1,C.STAHL); }); pipe(L,[[x1-.2,4.6,5.2],[x1-.2,6.2,5.2],[x1-.2,6.2,RZ1+.3],[x1-.6,TIERS[1]-.4,RZ1+.3]],.26,ALU); }
    // fire water hydrants and monitors, red, along the front
    [[-10.5,9],[9.5,8.8],[19.2,8.4]].forEach(([x,z])=>{ L.push([at(cy(.22,.26,1.4,8),x,.7,z),[206,52,40]],[at(cy(.3,.3,.2,8),x,1.45,z),[206,52,40]],[bg([x,1.6,z],[x+.6,2.1,z-.4],.08,.08,4),[206,52,40]]); }); }

  // ---------- finish: lamps on the rack and heater, a wind sock, little ground pads ----------
  { [RX0+5.4,RX0+16.2,RX0+27].forEach(x=>{ bb(L,x-.3,x+.3,RTOP+.6,RTOP+.9,RZ1+.1,RZ1+.8,DK); bb(Q,x-.25,x+.25,RTOP+.48,RTOP+.6,RZ1+.15,RZ1+.75,LT); bb(L,x-.06,x+.06,RTOP,RTOP+.9,RZ1+.1,RZ1+.25,DK); });
    L.push([bg([19.6,0,-19],[19.6,8,-19],.08,.06,5),[190,198,202]]); { const g=new THREE.ConeGeometry(.42,2.2,8); g.rotateZ(PI/2+.2); g.translate(18.5,7.7,-19); L.push([g,[236,120,40]]); }
    mesh(L); mesh(Q,m.sign); }
  tufts([[-19.6,6],[19.8,19],[-3,-19.6],[1.6,7.6],[-19.8,-8]]);
} });
}
