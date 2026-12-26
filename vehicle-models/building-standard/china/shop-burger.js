// Hotpot restaurant (cn-shop-burger), 4 × 4 tiles: the Chinese counterpart of the Drive-In Burger Restaurant on the same plan.
// Kept: a glass kitchen pavilion under one big roof at the back, two long striped carport canopies reaching forward with a lit menu post
// at every stall, and between them twin red legs lifting the house dish into the sky over a lit name board.
// Chinese: the dish is a giant copper hotpot with its chimney, two broths and food in it, the board says 火锅 (hotpot). The pavilion has a
// charcoal hip-and-gable tile roof over a red-columned porch, the striped canopies are pitched like market stalls and hung with lanterns.
{
// ---------- shared by every state (metres) ----------
const X0=-15, X1=-2.5, Z0=-8, Z1=8, EW=6.4;                         // kitchen pavilion walls
const RB=[-16.2,6.9], RF=[1.6,6.9], RZ=9.0;                          // upswept roof: back edge (x,y), front edge (x,y), half width
const roofY=x=>RB[1]+(x-RB[0])/(RF[0]-RB[0])*(RF[1]-RB[1]);
const CA=-12.6, CB=12.6, CW=3.2, CX0=-2.0, CX1=16.2, CV=6.7, CE=5.6; // canopies: spine z, half width, x span, valley and edge heights
const SP=[-.6,5.6,11.0,15.6], ST=[1.0,4.2,7.4,10.6,13.8];             // canopy posts (x), stall centres (x)
const PX=11.2, PZ=0, LH=13.2, BY=13.6, BR=2.9;                        // pylon: position, leg height, burger base, burger radius
const RED=[[160,44,33],[148,38,30],[170,52,40]], RDC=[124,34,27], CREAM=[[240,230,206],[232,222,198],[246,238,216]], MUS=[196,156,72], W=[246,244,238], DK=[44,48,52], LT=[255,226,160];
const TILE=[[236,234,225],[226,224,215],[243,241,233],[218,216,206]], CON=[[184,182,176],[174,172,166],[192,190,184],[168,166,160]];
const BUN=[[214,140,58],[204,130,50],[224,150,66]], BUNL=[[232,176,98],[226,168,88]];
// every tiled roof, shared by all states; PC are the porch columns under its front edge
const PORX=-1.2, PC=[-7.7,-2.6,2.6,7.7].map(z=>[PORX-.1,z]);
const roofs=CK=>({ main:{x0:X0,x1:PORX,z0:Z0,z1:Z1,y:6.9,h:4.0,over:.95,lift:1.0,flare:.25,tg:.45,kind:'hipgable',ax:'x',cols:CK.GREY_TILE,tw:.95,th:1.0} });
const clean=H=>{ const Z=[]; H.root.traverse(o=>{ if(o.isMesh&&!o.geometry.attributes.position.count) Z.push(o); }); Z.forEach(o=>o.parent.remove(o)); };
const FONT={B:['110','101','110','101','110'],E:['111','100','110','100','111'],G:['011','100','101','101','011'],R:['110','101','110','101','101'],S:['011','100','010','001','110'],U:['101','101','101','101','111'],
  O:['010','101','101','101','010'],P:['110','101','110','100','100'],N:['1001','1101','1011','1001','1001'],D:['110','101','101','101','110'],K:['101','110','100','110','101'],H:['101','101','111','101','101'],
  1:['010','110','010','010','111'],2:['110','001','010','100','111'],3:['110','001','010','001','110'],4:['101','101','111','001','001'],5:['111','100','110','001','110']};

const kit=H=>{ const {m,R,shade,pick,GEO,bb,at,add,merge,PI,GLASS,WARM,bg,cy,glaze,THREE,V}=H, mesh=(L,mt)=>L.length?H.mesh(L,mt):null;
  const flip=F=>({ax:F.ax,p:F.p,fl:1,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
  const cut=(P,holes)=>{ for(const [p,q,u,v] of holes) P=P.flatMap(([A,B,C,D])=>p>=B||q<=A||u>=D||v<=C?[[A,B,C,D]]:[[A,Math.max(A,p),C,D],[Math.min(B,q),B,C,D],[Math.max(A,p),Math.min(B,q),C,Math.max(C,u)],[Math.max(A,p),Math.min(B,q),Math.min(D,v),D]]).filter(([A,B,C,D])=>B-A>.07&&D-C>.07); return P; };
  const course=(F,s0,s1,y0,y1,{len=.6,h=.6,cols=TILE,holes=[],d0=.03,d1=.14,gap=.05,v=.1,mt=m.any,stag=0,jit=0,top=null}={})=>{ const L=[],rows=Math.max(1,Math.round((y1-y0)/h)),rh=(y1-y0)/rows;
    for(let j=0;j<rows;j++){ const c=y0+j*rh; let s=s0-(j%2)*stag*len; while(s<s1-.02){ const l=len*(1-jit/2+R()*jit),a=Math.max(s0,s),b=Math.min(s1,s+l); s+=l; if(b-a<.06) continue; const up=top?Math.min(c+rh,top((a+b)/2)):c+rh; if(up-c<.06) continue; const q=shade(pick(cols),v); cut([[a,b,c,up]],holes).forEach(([A,B,C,D])=>F.bb(L,A+gap/2,B-gap/2,C+gap/2,D-gap/2,d0,d1+(R()-.5)*.02,q)); } } mesh(L,mt); };
  const word=(F,str,c,y,p,{q=W,d0=.18,d1=.3,mt=m.sign}={})=>{ const dir=(F.ax==='x'?-1:1)*(F.fl?-1:1),ws=[...str].map(ch=>FONT[ch]?FONT[ch][0].length:2),tot=ws.reduce((a,b)=>a+b,0)+str.length-1,L=[]; let s=c-dir*tot*p/2;
    [...str].forEach((ch,k)=>{ const G=FONT[ch]; if(G) G.forEach((row,r)=>[...row].forEach((v,i)=>{ if(v!=='1') return; const a=s+dir*i*p,b=a+dir*p; F.bb(L,Math.min(a,b)+.015,Math.max(a,b)-.015,y+(4-r)*p+.015,y+(5-r)*p-.015,d0,d1,q); })); s+=dir*(ws[k]+1)*p; }); mesh(L,mt); };
  const tilesH=(x0,x1,z0,z1,y,{w=1.5,d=2.3,cols=CON,h=.08,v=.08,mt=m.any,gap=.06,skip=null}={})=>{ const L=[],nx=Math.max(1,Math.round((x1-x0)/w)),nz=Math.max(1,Math.round((z1-z0)/d)); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ const a=x0+i*(x1-x0)/nx,b=x0+(i+1)*(x1-x0)/nx,c=z0+j*(z1-z0)/nz,e=z0+(j+1)*(z1-z0)/nz; if(skip&&skip((a+b)/2,(c+e)/2)) continue; bb(L,a+gap/2,b-gap/2,y,y+h,c+gap/2,e-gap/2,shade(pick(cols),v)); } mesh(L,mt); };
  // small lapped panels on any plane; col(i,j) picks the palette per column, so stripes run up the slope
  const plane=(o,u,v,{w=1.1,h=.9,col=()=>CREAM,lift=.1,mt=m.any,back=1,sk=null}={})=>{ const O=V(...o),U=V(...u),D=V(...v),lu=U.length(),lv=D.length(),e=U.clone().normalize(),d=D.clone().normalize(),n=new THREE.Vector3().crossVectors(d,e); if(n.y<0) n.negate(); const B=new THREE.Vector3().crossVectors(e,n),M=new THREE.Matrix4().makeBasis(e,n,B),fl=B.dot(d)<0?-1:1,L=[],rows=Math.max(1,Math.round(lv/h)),nc=Math.max(1,Math.round(lu/w)),cw=lu/nc,rh=lv/rows;
    for(let j=0;j<rows;j++) for(let i=0;i<nc;i++){ if(sk&&sk(i,j,nc,rows)) continue; const g=GEO(cw-.08,.09,rh+.03); g.applyMatrix4(new THREE.Matrix4().makeRotationX(fl*.07)).applyMatrix4(M); const P=O.clone().addScaledVector(e,(i+.5)*cw).addScaledVector(d,(j+.5)*rh).addScaledVector(n,lift); g.translate(P.x,P.y,P.z); L.push([g,shade(pick(col(i,j)),.14)]); }
    mesh(L,mt); if(back){ const g=GEO(lu,.24,lv); g.applyMatrix4(M); const C=O.clone().addScaledVector(U,.5).addScaledVector(D,.5).addScaledVector(n,-.06); g.translate(C.x,C.y,C.z); add(g,m.black); } };
  const shopglass=(F,a,b,y0,y1,{n=null,warm=.2,tr=0,top=null}={})=>{ const k=n||Math.max(1,Math.round((b-a)/1.3)),w=(b-a)/k,L=[],Q=[],B=[]; for(let i=0;i<k;i++){ const s0=a+i*w,s1=s0+w,t=top?Math.min(y1,top((s0+s1)/2)):y1; F.bb(B,s0,s1,y0,t,-.02,.04,[14,16,18]); F.bb(Q,s0+.08,s1-.08,y0+.08,t-.08,.03,.09,shade(pick(R()<warm?WARM:GLASS),.4)); F.bb(L,s0-.06,s0+.06,y0,t,0,.18,W); } F.bb(L,b-.06,b+.06,y0,top?Math.min(y1,top(b)):y1,0,.18,W); F.bb(L,a-.06,b+.06,y0-.12,y0,0,.26,W); if(tr) F.bb(L,a,b,tr-.05,tr+.05,0,.16,W); mesh(B); mesh(Q,m.pane); mesh(L); };
  const lamp=(F,s,y)=>{ const L=[],Q=[]; F.bb(L,s-.3,s+.3,y,y+.5,0,.3,DK); F.bb(Q,s-.24,s+.24,y+.05,y+.42,.25,.35,LT); mesh(L); mesh(Q,m.sign); };
  // giant copper hotpot of small lapped plates: foot, bowl, rim, two broths with food in them, chimney, ring handles; upto trims it while it is built
  const COP=[[186,120,66],[172,106,56],[198,134,78],[180,114,60]], PROF=[[0,.52],[.3,.6],[.5,.5],[.75,.66],[1.15,.88],[1.65,1.0],[2.15,1.04],[2.4,1.12]];
  const burger=(x,y,z,r,{upto=9,burnt=0,par=H.root}={})=>{ const M2=(A,mt=m.any)=>A.length?add(merge(A),mt,0,0,0,par):null, q=c=>burnt?shade(c.map(a=>a*.42+8),.3):shade(c,.14), L=[], n=22, last=upto<3?5:PROF.length-1;
    for(let j=0;j<last;j++){ const [a,p]=PROF[j],[b,s]=PROF[j+1]; for(let i=0;i<n;i++) L.push([new THREE.LatheGeometry([new THREE.Vector2(p*r,a+.02),new THREE.Vector2(s*r,b-.02)],1,(i+(j%2)*.5)/n*2*PI,2*PI/n*.96).translate(x,y,z),q(pick(COP))]); if(a<2) L.push([at(cy(s*r-.12,p*r-.12,Math.min(b,1.95)-a,18),x,y+(a+Math.min(b,1.95))/2,z),[40,28,20]]); }
    if(upto<4){ M2(L); return; }
    const S=2.12, rr=r*.98; for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI; L.push([at(GEO(2*rr*1.16*Math.tan(PI/n)+.02,.22,.36),x+Math.sin(t)*r*1.09,y+2.42,z+Math.cos(t)*r*1.09,0,t,0),q([214,152,92])]); }
    // two broths, red and pale, split by a copper wall
    const Q=[]; for(let i=0;i<20;i++) Q.push([at(new THREE.CylinderGeometry(rr,rr,.1,2,1,false,i/20*2*PI+.01,2*PI/20-.02),x,y+S,z),burnt?shade([60,46,38],.2):shade(i<10?[190,52,30]:[232,210,160],.08)]); M2(Q,burnt?m.any:m.sign); L.push([at(GEO(.14,.36,2*rr),x,y+S+.08,z),q(COP[0])]);
    // food: greens, sliced meat, tofu, mushrooms
    for(let i=0;i<34;i++){ const t=i*2.4,d=r*(.38+.5*((i*7)%10)/10),X=x+Math.sin(t)*d,Z=z+Math.cos(t)*d,k=i%4; L.push([k===3?at(cy(.26,.2,.22,8),X,y+S+.14,Z):at(k===0?GEO(.7,.16,.4):k===1?GEO(.62,.12,.42):GEO(.4,.3,.4),X,y+S+.14,Z,.2*(i%3-1),t,.15),q([[92,150,58],[196,96,84],[244,238,220],[176,128,86]][k])]); }
    // chimney with a dark mouth, ring handles
    const C=[[2.0,.36],[2.6,.3],[3.2,.23],[3.8,.19],[4.3,.17]]; for(let j=0;j<4;j++) for(let i=0;i<10;i++) L.push([new THREE.LatheGeometry([new THREE.Vector2(C[j][1]*r,C[j][0]+.015),new THREE.Vector2(C[j+1][1]*r,C[j+1][0]-.015)],1,(i+(j%2)*.5)/10*2*PI,2*PI/10*.95).translate(x,y,z),q(pick(COP))]); L.push([at(cy(.13*r,.3*r,2.2,10),x,y+3.1,z),[30,22,18]],[at(cy(.2*r,.2*r,.16,12),x,y+4.34,z),q([214,152,92])]);
    [-1,1].forEach(o=>L.push([at(new THREE.TorusGeometry(.62,.13,6,14),x+o*r*.8,y+1.75,z-o*r*.8,0,PI/4,0),q([150,96,50])]));
    M2(L); };
  return {flip,cut,course,word,tilesH,plane,shopglass,lamp,burger};
};
const faces=H=>{ const {face}=H, K=kit(H); return {Xp:face('x',X1), Zp:face('z',Z1), Xn:K.flip(face('x',X0)), Zn:K.flip(face('z',Z0))}; };
const stripe=(i)=>i%2?RED:CREAM;

// ---- pieces shared between stages ----
// pavilion walls: red tile kick, cream tile piers, order windows on +X, glass on +Z, kitchen on the back
const pavilion=(H,{glassX=1,glassZ=1,clere=1}={})=>{ const {m,bb,mesh,shade,pick,trim,block}=H, CK=CN(H), K=kit(H), F=faces(H), L=[], Q=[];
  block(X0,X1,Z0,Z1,0,EW,m.black); H.extrude([[X0,EW-.1],[X1,EW-.1],[X1,roofY(X1)-.25],[X0,roofY(X0)-.25]],Z1-Z0,m.black,0,H.root,0);
  // +X: three order windows with sliding glass, menu boards above, tiled piers
  const OW=[[-6.6,-3.2],[-1.6,1.6],[3.2,6.6]];
  K.course(F.Xp,Z0,Z1,.05,1.1,{cols:RED,len:.45,h:.36,stag:.5,v:.12,holes:OW.map(([a,b])=>[a,b,.9,9])});
  K.course(F.Xp,Z0,Z1,1.1,EW,{holes:OW.map(([a,b])=>[a-.1,b+.1,.9,4.0])});
  OW.forEach(([a,b])=>{ if(glassX) K.shopglass(F.Xp,a,b,1.1,3.2,{n:2}); else F.Xp.bx(a,b,1.1,3.2,-.1,.02,m.black); F.Xp.bb(L,a-.2,b+.2,.95,1.1,0,.9,[200,200,196]); F.Xp.bb(L,a-.2,b+.2,1.0,1.1,.85,.95,MUS);
    // menu board: lit panel with rows of little pictures
    F.Xp.bb(L,a-.1,b+.1,3.3,4.6,0,.2,DK); F.Xp.bb(Q,a+.05,b-.05,3.4,4.5,.18,.24,[250,240,214]); for(let r=0;r<3;r++) for(let c=0;c<4;c++){ const s=a+.25+c*(b-a-.5)/4; F.Xp.bb(L,s,s+.35,3.55+r*.32,3.75+r*.32,.24,.28,[[200,60,44],[210,150,50],[110,160,60],[120,76,48]][(r+c)%4]); } });
  CK.latwin(F.Xp,Z0+.6,Z1-.6,4.85,6.1,{nx:12,ny:1,warm:.3});
  // +Z: tall counter glass, tile kick
  K.course(F.Zp,X0,X1,.05,1.1,{cols:RED,len:.45,h:.36,stag:.5,v:.12}); if(glassZ) CK.latwin(F.Zp,X0+1,X1-1,1.1,EW-1.0,{nx:9,ny:3,warm:.35}); else K.course(F.Zp,X0,X1,1.1,EW,{cols:[[170,168,162],[180,178,172]],len:1.2,h:1.2});
  if(glassZ) K.course(F.Zp,X0,X1,1.1,EW,{holes:[[X0+.9,X1-.9,1.0,EW-.9]]});
  // back and the far side: tile, kitchen door, delivery hatch, high vents
  K.course(F.Xn,Z0,Z1,.05,1.1,{cols:RED,len:.45,h:.36,stag:.5}); K.course(F.Xn,Z0,Z1,1.1,EW,{holes:[[-3.6,-2.0,0,3]]}); F.Xn.bb(L,-3.5,-2.1,.05,2.9,.02,.12,[86,96,100]); F.Xn.bb(L,-3.9,-1.7,3.1,3.3,0,1.0,DK);
  K.course(F.Zn,X0,X1,.05,1.1,{cols:RED,len:.45,h:.36,stag:.5}); K.course(F.Zn,X0,X1,1.1,EW,{holes:[[-12,-9.5,1.2,2.4]]}); F.Zn.bb(L,-12,-9.5,1.2,2.4,.02,.1,[180,182,180]); [-7,-5.5].forEach(s=>F.Zn.bb(L,s-.5,s+.5,4.0,4.7,.02,.18,[150,152,150]));
  // clerestory between wall top and roof: glass on the front, tile on the sides
  { [[F.Xp,Z0,Z1],[F.Zp,X0,X1]].forEach(([G,a,b])=>CK.painted(L,G,a,b,EW,6.85,0,.25)); [[F.Xn,Z0,Z1],[F.Zn,X0,X1]].forEach(([G,a,b])=>K.course(G,a,b,EW,6.9,{})); }
  [[X1,Z1],[X1,Z0],[X0,Z1],[X0,Z0]].forEach(([x,z])=>bb(L,x-.2,x+.2,0,6.9,z-.2,z+.2,RDC));
  mesh(L); if(Q.length) mesh(Q,m.sign);
};
// upswept roof: striped lapped panels rising to the front, white edge, soffit, kitchen stack
const porch=(H,h=6.85)=>CN(H).pillars(PC,.12,h,.3);
const pavRoof=(H,{part=1}={})=>{ const {bb,mesh,stack,face}=H, CK=CN(H), r=roofs(CK).main, L=[]; porch(H); CK.painted(L,face('x',PORX-.3),Z0,Z1,6.15,6.85,0,.45); [-7.8,7.8].forEach(z=>bb(L,X1,PORX,6.3,6.85,z-.15,z+.15,RDC));
  if(part>=1){ CK.tileroof(r); CK.hsign(face('x',PORX+.15),0,5.5,'火锅',{size:1.25}); CK.lanterns(face('x',PORX+.1),[-6.4,-4,4,6.4],5.0,{r:.42,d:.4}); stack(-12.4,4.2,11.4,.5,{y0:7.4,band:0,q:[200,204,206]}); bb(L,-13.2,-11.6,8.0,9.4,3.4,5.0,[150,152,150]); } else CK.roofframe({...r,part:.5});
  mesh(L);
};
// gull-wing carport over a row of stalls: posts on the spine, arms, striped panels, menu post per stall
const canopy=(H,c,{roofed=1,menus=1,posts=1}={})=>{ const {m,bb,mesh,shade,pick,bg,trim,face}=H, CK=CN(H), K=kit(H), L=[], Q=[];
  K.tilesH(CX0,CX1,c-CW-.2,c+CW+.2,0,{h:.12,w:3.2,d:1.6});
  // painted stall lines on both sides of the spine
  ST.forEach(x=>[-1,1].forEach(s=>{ bb(L,x-1.6,x-1.48,.12,.15,s>0?c+.8:c-CW,s>0?c+CW:c-.8,[236,236,230]); }));
  if(posts) SP.forEach(x=>{ bb(L,x-.18,x+.18,.12,CV,c-.18,c+.18,RED[0]); bb(L,x-.3,x+.3,.12,.5,c-.3,c+.3,[200,200,196]); [-1,1].forEach(s=>L.push([bg([x,CE-1.3,c],[x,CE-.1,c+s*(CW-.15)],.1,.1,4),RED[1]])); });
  if(roofed){ [-1,1].forEach(s=>{ const z0=c,z1=c+s*CW; K.plane([CX0,CV,z0],[CX1-CX0,0,0],[0,CE-CV,z1-z0],{w:1.2,h:1.07,col:i=>stripe(i),lift:.1}); });
    [-1,1].forEach(s=>{ for(let x=CX0+.2;x<CX1;x+=1.2) bb(L,x,Math.min(CX1,x+1.16),CE-.42,CE-.02,c+s*CW-.04,c+s*CW+.04,shade(stripe(Math.round((x-CX0)/1.2))[0],.08)); }); CK.lanterns(face('z',c+CW),ST,CE-1.05,{r:.36,d:.05});
    bb(L,CX0,CX1,CV-.35,CV,c-.25,c+.25,W); [-1,1].forEach(s=>L.push([bg([CX0,CE+.02,c+s*CW],[CX1,CE+.02,c+s*CW],.16,.16,4),W])); [-1,1].forEach(s=>L.push([bg([CX1+.02,CV+.02,c],[CX1+.02,CE+.02,c+s*CW],.16,.16,4),W]));
    trim(face('z',c+CW+.05),CX0+.3,CX1-.3,CE-.62,.12);
    ST.forEach(x=>[-1,1].forEach(s=>{ const y=CV+(CE-CV)*1.4/CW-.2; bb(Q,x-.35,x+.35,y-.06,y,c+s*1.4-.2,c+s*1.4+.2,LT); })); }
  if(menus) ST.forEach((x,k)=>[-1,1].forEach(s=>{ const z=c+s*.45; bb(L,x-.07,x+.07,.12,1.6,z-.07,z+.07,DK); bb(L,x-.5,x+.5,1.5,2.6,z-.12,z+.12,DK); bb(Q,x-.42,x+.42,1.6,2.5,z+s*.12-.02,z+s*.12+.02,[250,240,214]); bb(L,x-.55,x+.55,2.6,2.75,z-.18,z+.18,RED[0]); bb(L,x-.2,x+.2,1.15,1.4,z+s*.12,z+s*.2,[70,74,78]);
    for(let r=0;r<3;r++) bb(L,x-.3,x+.3,1.8+r*.22,1.9+r*.22,z+s*.14,z+s*.16,[[200,60,44],[210,150,50],[110,160,60]][r]); }));
  mesh(L); if(Q.length) mesh(Q,m.sign);
};
// pylon: two tapered red legs, letter board, the burger
const pylon=(H,{legs=1,board=1,burg=9}={})=>{ const {m,mesh,shade,pick,GEO,at,bg}=H, CK=CN(H), K=kit(H), L=[], T=[], Q=[], put=(A,mt)=>{ if(!A.length) return; const g=H.mesh(A,mt); g.position.set(PX,0,PZ); g.rotation.y=Math.PI/4; return g; }, B=(A,x0,x1,y0,y1,z0,z1,q)=>A.push([at(GEO(x1-x0,y1-y0,z1-z0),(x0+x1)/2,(y0+y1)/2,(z0+z1)/2),q]);
  // planter base of small tiles
  for(let i=0;i<8;i++) for(let j=0;j<3;j++){ B(L,-3+i*.75+.03,-3+(i+1)*.75-.03,j*.4,j*.4+.37,-1.2,-1.1,shade(pick(RED),.1)); B(L,-3+i*.75+.03,-3+(i+1)*.75-.03,j*.4,j*.4+.37,1.1,1.2,shade(pick(RED),.1)); } B(L,-3,3,0,1.2,-1.1,1.1,[40,40,40]); B(L,-3.1,3.1,1.2,1.35,-1.25,1.25,W);
  for(let i=0;i<14;i++) B(L,-2.7+i*.4,-2.4+i*.4,1.35,1.6+(i%3)*.12,-.9,.9,shade([80,140,52],.3));
  const H1=legs===1?LH:legs*LH; [-1.7,1.7].forEach(x=>{ const n=Math.round(H1/1.2); for(let k=0;k<n;k++){ const y=1.35+k*(H1-1.35)/n,t=1-y/LH*.4,w=.55*t; B(L,x-w,x+w,y+.03,y+(H1-1.35)/n-.03,-.42*t,.42*t,shade(pick(RED),.08)); } B(L,x-.12,x+.12,1.35,H1,-.2,.2,[30,30,30]); });
  if(board){ B(L,-2.9,2.9,8.4,10.6,-.35,.35,DK); for(let i=0;i<6;i++) B(Q,-2.75+i*.92+.03,-2.75+(i+1)*.92-.03,8.55,10.45,.33,.4,shade([172,40,30],.06)); CK.letters(T,{ax:'z',bb:(A,a,b,c,d,e,f,q)=>B(A,a,b,c,d,e,f,q)},0,9.5,'火锅',1.9,[246,214,120],{d0:.4,d1:.5});
    B(L,-3.0,3.0,10.6,10.8,-.4,.4,MUS); B(L,-3.0,3.0,8.2,8.4,-.4,.4,MUS); for(let i=0;i<12;i++) B(Q,-2.9+i*.5,-2.75+i*.5,10.66,10.74,.4,.44,LT);
    for(let i=0;i<4;i++) for(let j=0;j<6;j++) B(Q,-2.75+i*1.38+.03,-2.75+(i+1)*1.38-.03,8.55+j*.32+.02,8.55+(j+1)*.32-.02,-.4,-.33,shade(pick(CREAM),.06)); }
  if(legs===1){ B(L,-2.4,2.4,LH-.1,LH+.3,-.6,.6,RED[0]); B(L,-2.0,2.0,LH+.3,BY,-.5,.5,DK); }
  put(L); put(T,m.sign); put(Q,m.sign);
  if(board){ const g=put([[at(GEO(5.9,.12,.1),0,10.82,.36),[1,1,1]]],m.team); }
  if(burg>0) K.burger(PX,BY,PZ,BR,{upto:burg});
};

registerBuilding({ id:'cn-shop-burger', name:'Hotpot Restaurant', role:'Drive-in hotpot house under a giant copper pot · 4 × 4 tiles', dist:82, ty:6.5, seed:1181,

build(H){
  const {m,bb,mesh,shade,pick,face}=H, K=kit(H), F=faces(H), L=[];
  K.tilesH(X0-1,RF[0],Z0-1.2,Z1+1.2,0,{h:.12,w:1.5,d:1.5,cols:[[196,190,178],[186,180,168],[204,198,186]]});
  pavilion(H); pavRoof(H); canopy(H,CA); canopy(H,CB); pylon(H);
  // walk-up counter shelf and a lamp pair by the order windows; walk-in cooler box at the back corner
  { const Q=[]; [-8.2,8.2].forEach(z=>{ bb(L,X1+.05,X1+.25,2.2,4.0,z-.15,z+.15,DK); bb(Q,X1+.25,X1+.45,3.4,3.9,z-.12,z+.12,LT); }); mesh(Q,m.sign); }
  { const C=[[226,228,226],[216,218,216]],x0=-14.5,x1=-10,z0=-11.2; bb(L,x0,x1,0,3.6,z0,Z0,[40,40,40]); K.course(face('x',x1),z0,Z0,.05,3.6,{cols:C,len:1.1,h:1.2}); K.course(K.flip(face('z',z0)),x0,x1,.05,3.6,{cols:C,len:1.1,h:1.2}); K.course(K.flip(face('x',x0)),z0,Z0,.05,3.6,{cols:C,len:1.1,h:1.2}); bb(L,x0-.1,x1+.1,3.6,3.8,z0-.1,Z0,W); H.unit((x0+x1)/2,3.8,(z0+Z0)/2,1.6,.8,1.8,1); bb(L,x1,x1+.1,.1,2.6,-10.6,-9.2,[200,202,200]); }
  mesh(L);
},

// 1: slabs, first steel of the pavilion, canopy footings, pylon base, a crate of striped panels
build1(H){
  const {m,bb,mesh,shade,pick,steelframe,siteboard,PRIMER,block}=H, CK=CN(H), K=kit(H), L=[]; porch(H,1.9); [[-9,-2],[-6.6,-2],[-9,.4]].forEach(([x,z])=>{ bb(L,x-.95,x+.95,.45,.62,z-.9,z+.9,[176,140,90]); for(let j=0;j<3;j++) for(let i=0;i<4;i++) bb(L,x-.9+i*.46,x-.48+i*.46,.62+j*.36,.95+j*.36,z-.85,z+.85,shade(pick(CK.GREY_TILE),.22)); });
  block(X0-.4,X1+.4,Z0-.4,Z1+.4,0,.4,m.slab); K.tilesH(X0-.3,X1+.3,Z0-.3,Z1+.3,.4,{h:.05});
  steelframe(X0+.3,X1-.3,Z0+.3,Z1-.3,EW,{nx:3,nz:3,floors:1,upto:.32});
  [CA,CB].forEach(c=>{ K.tilesH(CX0,CX1,c-CW-.2,c+CW+.2,0,{h:.12,w:3.2,d:1.6}); SP.forEach(x=>{ bb(L,x-.5,x+.5,.12,.5,c-.5,c+.5,[150,150,146]); bb(L,x-.18,x+.18,.5,1.6,c-.18,c+.18,shade(PRIMER[0],.2)); }); });
  { const g=H.mesh([[H.at(H.GEO(6.2,1.0,2.4),0,.5,0),[150,150,146]]]); g.position.set(PX,0,PZ); g.rotation.y=Math.PI/4; }
  for(let k=0;k<6;k++) bb(L,4.0,8.6,k*.16,k*.16+.14,-3.4,-1.6,shade(stripe(k)[0],.08)); for(let k=0;k<4;k++) bb(L,4.0,9.4,k*.3,k*.3+.26,1.4,2.6,shade(PRIMER[k%3],.2));
  mesh(L); siteboard(2.6,-5.6,0);
},
// 2: pavilion frame with sloping rafters, canopy spines and arms, pylon legs half way, first tiles
build2(H){
  const {m,bb,mesh,shade,pick,bg,steelframe,siteboard,scaffold,PRIMER,block}=H, K=kit(H), F=faces(H), L=[];
  block(X0-.4,X1+.4,Z0-.4,Z1+.4,0,.4,m.slab);
  steelframe(X0+.3,X1-.3,Z0+.3,Z1-.3,EW,{nx:3,nz:3,floors:1});
  // rafters following the upswept roof, purlins across
  porch(H); CN(H).roofframe(roofs(CN(H)).main); [-7.8,7.8].forEach(z=>bb(L,X1,PORX,6.3,6.85,z-.15,z+.15,[196,150,92]));
  K.course(F.Xp,Z0,Z1,.4,1.1,{cols:RED,len:.45,h:.36,stag:.5}); K.course(F.Zp,X0,X1,.4,1.1,{cols:RED,len:.45,h:.36,stag:.5}); K.course(F.Xn,Z0,Z1,.4,2.6,{}); K.course(F.Zn,X0,X1,.4,2.6,{});
  scaffold(F.Zp,X0,X1,EW+1.8,.4);
  canopy(H,CA,{roofed:0,menus:0}); canopy(H,CB,{roofed:0,menus:0});
  [CA,CB].forEach(c=>{ [[CV,0],[CE,-CW+.15],[CE,CW-.15]].forEach(([y,o])=>L.push([bg([CX0,y,c+o],[CX1,y,c+o],.14,.14,4),shade([196,150,92],.2)])); for(let x=CX0+.3;x<CX1;x+=1.9) [-1,1].forEach(s=>L.push([bg([x,CV,c],[x,CE,c+s*(CW-.15)],.09,.09,4),shade([196,150,92],.2)])); });
  pylon(H,{legs:.55,board:0,burg:0});
  mesh(L); siteboard(2.6,-5.6,0);
},
// 3: pavilion closed, roof half striped, order glass missing; one canopy roofed; legs and board up, burger half stacked
build3(H){
  const {m,bb,mesh,shade,pick,siteboard,scaffold}=H, K=kit(H), F=faces(H), L=[];
  K.tilesH(X0-1,RF[0],Z0-1.2,Z1+1.2,0,{h:.12,w:1.5,d:1.5,cols:[[196,190,178],[186,180,168],[204,198,186]]});
  pavilion(H,{glassX:0,clere:0}); 

  pavRoof(H,{part:0}); scaffold(F.Zp,X0,X1,EW-.6,.4);
  canopy(H,CA); canopy(H,CB,{roofed:0,menus:0}); [[CV,0],[CE,-CW+.15],[CE,CW-.15]].forEach(([y,o])=>L.push([H.bg([CX0,y,CB+o],[CX1,y,CB+o],.14,.14,4),shade([196,150,92],.2)])); for(let x=CX0+.3;x<CX1;x+=1.9) [-1,1].forEach(s=>L.push([H.bg([x,CV,CB],[x,CE,CB+s*(CW-.15)],.09,.09,4),shade([196,150,92],.2)]));
  pylon(H,{burg:3});
  mesh(L); siteboard(2.6,-5.6,0);
},
// 1: burnt out: roof gone, pavilion walls ragged, one canopy down, a leg snapped and the burger on the ground
destroyed1(H){
  const {m,bb,mesh,shade,pick,at,GEO,bg,broken,rubble,scorch,BURNT,trim}=H, CK=CN(H), RF1=roofs(CK).main, K=kit(H), F=faces(H), L=[];
  scorch(X0-1,CX1,-16,16);
  broken(F.Xp,Z0,Z1,s=>s<0?5.0:3.0); broken(F.Zp,X0,X1,s=>s<-8?6.2:3.6); broken(K.flip(H.face('x',X0+.45)),Z0,Z1,s=>6.6); broken(K.flip(H.face('z',Z0+.45)),X0,X1,s=>5.6);
  trim(F.Zp,X0+.4,-9,EW-.6,.3);
  CK.brokenroof({...RF1,x1:-3.4,y:5.0,h:3.4,sag:1.6,keep:.5,drop:4.9}); CK.pillars([PC[0],PC[1]],.05,5.4,.3); CK.pillars([PC[3]],.05,2.6,.3); CK.tilefall(-3,1.4,-7,8,70,CK.GREY_TILE,.6);
  rubble(X0+.3,X1-.3,Z0+.3,Z1-.3,2.6,150,{ember:.08});
  // canopy A still standing but charred, canopy B folded down onto its stalls
  { K.tilesH(CX0,CX1,CA-CW-.2,CA+CW+.2,0,{h:.12,w:3.2,d:1.6,cols:[[120,116,110],[104,100,96]]}); SP.forEach(x=>bb(L,x-.18,x+.18,.12,CV,CA-.18,CA+.18,[70,60,56])); bb(L,CX0,CX1,CV-.35,CV,CA-.25,CA+.25,[60,56,54]);
    [-1,1].forEach(s=>K.plane([CX0+2,CV,CA],[CX1-CX0-4,0,0],[0,CE-CV,s*CW],{w:1.2,h:1.07,col:i=>i%3?BURNT:[[120,60,50]],lift:.1,sk:(i,j)=>(i*5+j*3)%7===0})); }
  { K.tilesH(CX0,CX1,CB-CW-.2,CB+CW+.2,0,{h:.12,w:3.2,d:1.6,cols:[[120,116,110],[104,100,96]]}); SP.forEach((x,k)=>bb(L,x-.18,x+.18,.12,k%2?2.2:3.6,CB-.18,CB+.18,[70,60,56]));
    [[-1,.12],[1,-.5]].forEach(([s,t])=>{ const g=GEO(CX1-CX0-1,.3,CW); g.rotateX(s*.5); g.rotateZ(t*.1); g.translate((CX0+CX1)/2,1.7,CB+s*CW/2); L.push([g,[54,50,48]]); for(let i=0;i<13;i++){ const p=GEO(1.15,.1,CW-.2); p.translate(CX0+1+i*1.25-(CX0+CX1)/2,.2,0); p.rotateX(s*.5); p.rotateZ(t*.1); p.translate((CX0+CX1)/2,1.7,CB+s*CW/2); L.push([p,i%2?shade([120,58,48],.2):shade(pick(BURNT),.2)]); } }); }
  // pylon: one leg bent over, board hanging, the burger rolled onto the grass in front
  { const Q=[], B=(x0,x1,y0,y1,z0,z1,q,rx=0,rz=0)=>Q.push([at(GEO(x1-x0,y1-y0,z1-z0),(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,rx,0,rz),q]);
    B(-3,3,0,1.35,-1.2,1.2,[70,60,56]); B(-2.25,-1.15,1.35,LH,-.4,.4,[96,50,44]); const g=GEO(1.0,5.6,.8); g.translate(0,2.8,0); g.rotateZ(-.8); g.translate(1.7,4.6,-.6); Q.push([g,[96,50,44]]); B(1.5,1.9,1.35,4.8,-.3,.3,[96,50,44]);
    const b=GEO(5.8,2.2,.7); b.rotateZ(-.55); b.translate(1.0,6.6,.6); Q.push([b,[50,46,44]]); const g2=H.mesh(Q); g2.position.set(PX,0,PZ); g2.rotation.y=Math.PI/4; }
  { const g=H.group(PX-1.4,3.05,PZ+4.4); g.rotation.set(.25,.6,1.3); K.burger(0,-1.4,0,BR,{upto:9,burnt:1,par:g}); }
  mesh(L);
},
// 2: low heap: the bun lies on the rubble, pylon leg stumps, posts of one canopy
destroyed2(H){
  const {m,bb,mesh,shade,pick,at,GEO,broken,rubble,scorch,BURNT,THREE,add}=H, CK=CN(H), RF1=roofs(CK).main, K=kit(H), F=faces(H), L=[]; CK.brokenroof({...RF1,x0:-13,x1:-5,z0:-6,z1:5,y:1.2,h:2.2,sag:1.2,keep:.45,drop:1.1}); CK.tilefall(X0,X1+3,Z0,Z1,130,CK.GREY_TILE,1.4);
  scorch(X0-1,CX1,-16,16);
  broken(K.flip(H.face('x',X0+.5)),Z0,Z1,s=>1.8); broken(K.flip(H.face('z',Z0+.5)),X0,X1,s=>1.6); broken(F.Xp,Z0,Z1,s=>1.0);
  rubble(X0+.2,X1-.2,Z0+.2,Z1-.2,1.9,190);
  [CA,CB].forEach((c,k)=>{ rubble(CX0,CX1,c-CW,c+CW,.9,70,{cols:[...BURNT,[120,60,50]]}); SP.forEach((x,i)=>bb(L,x-.18,x+.18,0,k?.8:1.2+(i%2)*.6,c-.18,c+.18,[70,60,56])); });
  { const Q=[]; Q.push([at(GEO(6,1.2,2.4),0,.6,0),[70,60,56]],[at(GEO(.9,2.4,.7),-1.7,1.8,0),[96,50,44]],[at(GEO(.9,1.6,.7),1.7,1.6,0),[96,50,44]]); const g=H.mesh(Q); g.position.set(PX,0,PZ); g.rotation.y=Math.PI/4; }
  // the scorched pot lying on its side beside the pylon
  { const g=H.group(PX-1.6,2.45,PZ+4.2); g.rotation.set(.15,.5,1.42); K.burger(0,-1.2,0,BR*.8,{burnt:1,par:g}); }
  mesh(L); clean(H);
}});
}
