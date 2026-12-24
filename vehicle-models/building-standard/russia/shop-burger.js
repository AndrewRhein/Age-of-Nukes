// Blini House (`ru-shop-burger`), 4 × 4 tiles. Counterpart of buildings/shop-burger.js.
// Same plan: a kitchen pavilion at the back, two striped canopies of drive-in stalls reaching to the sun, the giant dish on a
// two-legged pylon between them. Russian version: a fairground blini house. Red board walls with white carved frames, a steep red
// tin roof with a carved gable to the front, gabled striped canopies on turned posts, and a stack of pancakes with butter and honey.
{
// ---------- shared by every state (metres) ----------
const X0=-15, X1=-2.5, Z0=-8, Z1=8, EW=5.4;                         // kitchen pavilion walls
const RB=[-16.2,6.0], RF=[1.6,9.8], RZ=9.6;                          // apron edge at the back and front, half width
const RFP=C=>({x0:X0,x1:X1,z0:Z0,z1:Z1,y:EW,h:5.2,over:RW,kind:'gable',ax:'x',cols:TIN,tw:.95,th:2.4,snow:1,trim:WHB[0]});   // pavilion roof, gable to the sun
const roofT=z=>EW+5.2*(1-Math.abs(z)/(Z1+RW));                         // underside of the roof across the gable
const CA=-12.6, CB=12.6, CW=3.2, CX0=-2.0, CX1=16.2, CV=6.7, CE=4.7; // canopies: spine z, half width, x span, ridge and eave heights
const SP=[-.6,5.6,11.0,15.6], ST=[1.0,4.2,7.4,10.6,13.8];             // canopy posts (x), stall centres (x)
const PX=11.2, PZ=0, LH=13.2, BY=13.6, BR=2.9;                        // pylon: position, leg height, burger base, burger radius
const RW=.75;                                                         // eave of the pavilion
const TIN=[[156,42,35],[142,36,31],[168,49,40],[131,32,28]], WHB=[[236,232,220],[228,223,210],[243,239,228]], REDB=[[186,50,38],[172,43,33],[198,58,44],[162,38,30]];
const PCK=[[222,156,72],[208,138,58],[232,172,88]], PCE=[[244,208,138],[238,198,124]];
const RED=[[196,54,42],[184,46,36],[206,64,50]], CREAM=[[240,230,206],[232,222,198],[246,238,216]], MUS=[228,170,48], W=[246,244,238], DK=[44,48,52], LT=[255,226,160];
const TILE=[[228,222,206],[238,233,218],[219,212,195],[233,226,210]], CON=[[184,182,176],[174,172,166],[192,190,184],[168,166,160]];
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
  // giant stack of pancakes on a plate: thin wavy layers, butter on top, honey running down. upto = layers done (9 all, with butter)
  const blini=(x,y,z,r,{upto=9,burnt=0,par=H.root}={})=>{ const L=[],n=22,q=(c,v=.1)=>burnt?shade(c.map(a=>a*.42),.3):shade(c,v), sm=A=>A.length?add(merge(A),m.any,0,0,0,par):null;
    // plate: white with a red and blue rim
    L.push([at(new THREE.CylinderGeometry(r*.7,r*.55,.3,24),x,y+.15,z),q([226,226,220])]); for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI; [[.9,.3,.66,[240,240,234]],[1.2,.5,.36,i%2?[196,54,42]:[240,240,234]]].forEach(([k,h,d,c])=>L.push([at(GEO(2*r*(k+.05)*Math.tan(PI/n)-.02,.14,d+.12),x+Math.sin(t)*r*k,y+h,z+Math.cos(t)*r*k,-.32,t,0),q(c)])); }
    add(cy(r*.84,r*.7,.2,20),m.black,x,y+.35,z,par);
    let y1=y+.46; const hh=.37, off=k=>[Math.sin(k*2.4)*.13,Math.cos(k*1.9)*.13], w=(k,t)=>Math.sin(t*3+k*1.7)*.05;
    for(let k=0;k<upto;k++){ const rr=r*(1-.012*k)*(k%2?.965:1), [ox,oz]=off(k); add(cy(rr-.3,rr-.3,hh-.03,18),m.black,x+ox,y1+hh/2,z+oz,par);
      for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI, e=2*rr*Math.tan(PI/n), sx=x+ox+Math.sin(t)*rr, sz=z+oz+Math.cos(t)*rr, yy=y1+w(k,t); L.push([at(GEO(e+.02,hh*.52,.46),sx-Math.sin(t)*.2,yy+hh*.27,sz-Math.cos(t)*.2,0,t,0),q(pick(PCE))],[at(GEO(e+.05,hh*.4,.6),sx-Math.sin(t)*.24,yy+hh*.72,sz-Math.cos(t)*.24,.12,t,0),q(pick(PCK),.16)]); }
      y1+=hh; }
    { const [ox,oz]=off(upto-1), cx=x+ox, cz=z+oz, rr=r*(1-.012*(upto-1))*((upto-1)%2?.965:1);
      // browned top face in lapped wedges and rings, darker toward the middle
      [[.0,.34],[.34,.66],[.66,1]].forEach(([a,b],k)=>{ const kn=k?14+k*4:8; for(let i=0;i<kn;i++){ const t=(i+.5+k*.3)/kn*2*PI,mid=(a+b)/2*rr; L.push([at(GEO(2*b*rr*Math.tan(PI/kn),.12,(b-a)*rr+.06),cx+Math.sin(t)*mid,y1+.05+(2-k)*.015,cz+Math.cos(t)*mid,0,t,0),q(k===1?[[196,120,48],[208,134,58]][i%2]:pick(PCK),.12)]); } });
      // honey: a pool and tongues running over the edge
      if(upto>=9){
      for(let i=0;i<10;i++){ const t=i/10*2*PI,k=.42+(i%3)*.07; L.push([at(GEO(1.05,.1,rr*k),cx+Math.sin(t)*rr*k/2,y1+.15,cz+Math.cos(t)*rr*k/2,0,t,0),q([246,170,34],.06)]); }
      [[.35,1.5],[.95,2.2],[1.65,1.2],[2.5,1.7],[3.6,1.4],[4.7,1.9],[5.6,1.3]].forEach(([t,h])=>{ const e=rr*.98; L.push([at(GEO(.62,.12,rr*.66),cx+Math.sin(t)*rr*.68,y1+.16,cz+Math.cos(t)*rr*.68,0,t,0),q([246,170,34],.06)]); const nn=Math.round(h/.4); for(let j=0;j<nn;j++) L.push([at(GEO(.62-j*.07,.42,.22),cx+Math.sin(t)*(e+.22),y1+.02-j*.4,cz+Math.cos(t)*(e+.22),0,t,0),q([244,162,28],.08)]); });
      // butter: a thick pale block of small pieces, one corner melting
      for(let i=0;i<3;i++) for(let j=0;j<2;j++) for(let k=0;k<3;k++){ const g=GEO(.62,.4,.62); g.translate((i-1)*.64,y1+.42+j*.41,(k-1)*.64); g.applyMatrix4(new THREE.Matrix4().makeRotationY(.5)); g.translate(cx,0,cz); L.push([g,q(j?[255,238,150]:[252,226,120],.05)]); }
      L.push([at(GEO(2.5,.12,2.2),cx+.15,y1+.2,cz+.15,0,.8,0),q([255,232,130])]); } }
    sm(L); };
  const C=RU(H); return {C,flip,cut,course,word,tilesH,plane,shopglass,lamp,blini};
};
const faces=H=>{ const {face}=H, K=kit(H); return {Xp:face('x',X1), Zp:face('z',Z1), Xn:K.flip(face('x',X0)), Zn:K.flip(face('z',Z0))}; };
const stripe=(i)=>i%2?RED:CREAM;

// ---- pieces shared between stages ----
// pavilion walls: red tile kick, cream tile piers, order windows on +X, glass on +Z, kitchen on the back
const pavilion=(H,{glassX=1,glassZ=1,clere=1}={})=>{ const {m,bb,mesh,shade,pick,trim,block}=H, K=kit(H), C=K.C, F=faces(H), L=[], Q=[];
  block(X0,X1,Z0,Z1,0,EW,m.black);
  // +X: three order windows with sliding glass and carved white frames, menu boards above
  const OW=[[-6.6,-3.2],[-1.6,1.6],[3.2,6.6]];
  K.course(F.Xp,Z0,Z1,.05,1.1,{cols:[[150,146,138],[140,136,129],[160,155,147]],len:.8,h:.52,stag:.5,v:.12});
  C.boards(F.Xp,Z0,Z1,1.1,EW,{cols:REDB,w:.42,holes:OW.map(([a,b])=>[a-.1,b+.1,.9,4.7])});
  OW.forEach(([a,b])=>{ if(glassX) K.shopglass(F.Xp,a,b,1.1,3.2,{n:2}); else F.Xp.bx(a,b,1.1,3.2,-.1,.02,m.black); F.Xp.bb(L,a-.2,b+.2,.95,1.1,0,.9,WHB[0]); F.Xp.bb(L,a-.2,b+.2,1.0,1.1,.85,.95,MUS);
    [a-.3,b].forEach(s=>F.Xp.bb(L,s,s+.3,.9,4.75,0,.3,WHB[1])); C.lace(F.Xp,a-.3,b+.3,.98,{h:.5});
    F.Xp.bb(L,a-.1,b+.1,3.3,4.6,0,.2,DK); F.Xp.bb(Q,a+.05,b-.05,3.4,4.5,.18,.24,[250,240,214]); for(let r=0;r<3;r++) for(let c=0;c<4;c++){ const s=a+.25+c*(b-a-.5)/4; F.Xp.bb(L,s,s+.35,3.55+r*.32,3.75+r*.32,.24,.28,[[200,60,44],[210,150,50],[230,176,90],[120,76,48]][(r+c)%4]); }
    // carved head over each window: stepped white board with a red middle
    [[.45,4.72,4.95],[-.35,4.95,5.13],[-.95,5.13,5.3]].forEach(([e,y0,y1])=>F.Xp.bb(L,a-e,b+e,y0,y1,0,.36,WHB[0])); });
  // +Z: three wide windows with carved frames between red boards
  K.course(F.Zp,X0,X1,.05,1.1,{cols:[[150,146,138],[140,136,129],[160,155,147]],len:.8,h:.52,stag:.5,v:.12});
  const zw=C.spread(X0+.3,X1-.3,4).map(s=>[s,2.95]);
  if(glassZ){ C.windows(F.Zp,zw,1.75,2.3,{style:'carved',warm:.3,k:.95}); C.boards(F.Zp,X0,X1,1.1,EW,{cols:REDB,w:.42,holes:C.holes(zw,1.75,2.3)}); } else C.boards(F.Zp,X0,X1,1.1,EW,{cols:C.WOOD,w:.42});
  // back and the far side: red boards, kitchen door, delivery hatch, high vents
  K.course(F.Xn,Z0,Z1,.05,1.1,{cols:[[150,146,138],[140,136,129],[160,155,147]],len:.8,h:.52,stag:.5}); C.windows(F.Xn,[[2.0,3.1],[5.4,3.1]],1.5,2.0,{style:'carved',warm:.1,k:.85}); C.boards(F.Xn,Z0,Z1,1.1,EW,{cols:REDB,w:.42,holes:[[-3.6,-2.0,0,3],...C.holes([[2.0,3.1],[5.4,3.1]],1.5,2.0)]}); F.Xn.bb(L,-3.5,-2.1,.05,2.9,.02,.2,[104,62,40]); F.Xn.bb(L,-3.9,-1.7,3.1,3.3,0,1.0,DK);
  K.course(F.Zn,X0,X1,.05,1.1,{cols:[[150,146,138],[140,136,129],[160,155,147]],len:.8,h:.52,stag:.5}); C.boards(F.Zn,X0,X1,1.1,EW,{cols:REDB,w:.42,holes:[[-12,-9.5,1.2,2.4]]}); F.Zn.bb(L,-12,-9.5,1.2,2.4,.02,.1,[180,182,180]); [-7,-5.5].forEach(s=>F.Zn.bb(L,s-.5,s+.5,4.0,4.7,.02,.18,[150,152,150]));
  [[X1,Z1],[X1,Z0],[X0,Z1],[X0,Z0]].forEach(([x,z])=>{ for(let j=0;j<5;j++) bb(L,x-.3,x+.3,j*EW/5+.03,(j+1)*EW/5-.03,z-.3,z+.3,shade(WHB[j%3],.05)); });
  mesh(L); if(Q.length) mesh(Q,m.sign);
};
// pavilion roof: steep red tin, white carved barge boards, БЛИНЫ and a carved sun in the front gable, brick chimney
const pavRoof=(H,{part=1}={})=>{ const {m,bb,mesh,shade,pick,face,at,GEO}=H, K=kit(H), C=K.C, L=[], o=RFP(C);
  if(part<1){ C.roofframe({...o,part:.5}); return; }
  C.seamroof({...o,gable:'boards',gcols:WHB,carved:1});
  // front gable: lace along the eave line, the sign, and a half sun of white and yellow rays above it
  const X=face('x',X1+.12); C.lace(X,Z0+.3,Z1-.3,EW+.42,{h:.7,q:[196,54,42]}); C.hsign(X,0,EW+1.5,'БЛИНЫ',{size:1.3,pad:.45,bg:RED[1]});
  for(let i=0;i<9;i++){ const t=(i+.5)/9*Math.PI,g=GEO(.16,.85,.34-(i%2)*.06); g.translate(0,.8,0); g.rotateX(Math.PI/2-t); g.translate(X1+.3,EW+2.95,0); L.push([g,i%2?MUS:RED[0]]); }
  [-12.2,-5.4].forEach(x=>C.dormer(o,'z+',x,{t:.2,w:1.7,h:2.0,cheek:REDB})); C.dormer(o,'z-',-12.4,{t:.2,w:1.7,h:2.0,cheek:REDB});
  C.chimney(-8.8,3.4,roofT(3.4)-.6,EW+6.6,{w:1.4,d:1.4}); H.unit(-8,roofT(-4.6)+.1,-4.2,2.0,1.0,2.0,1); bb(L,-9,-7,roofT(-3.2)-1.6,roofT(-3.2)-.4,-5.2,-3.2,[70,74,78]);
  mesh(L);
};
// gabled carport over a row of stalls: turned posts, striped slopes, lace, a carved gable to the sun, menu post per stall
const canopy=(H,c,{roofed=1,menus=1,posts=1}={})=>{ const {m,bb,mesh,shade,pick,bg,trim,face}=H, K=kit(H), L=[], Q=[];
  K.tilesH(CX0,CX1,c-CW-.2,c+CW+.2,0,{h:.12,w:3.2,d:1.6});
  // painted stall lines on both sides of the spine
  ST.forEach(x=>[-1,1].forEach(s=>{ bb(L,x-1.6,x-1.48,.12,.15,s>0?c+.8:c-CW,s>0?c+CW:c-.8,[236,236,230]); }));
  if(posts) K.C.turnedposts(SP.flatMap(x=>[[x,c-CW+.35],[x,c+CW-.35]]),.12,CE-.1,.26); if(posts) SP.forEach(x=>{ [-1,1].forEach(s=>bb(L,x-.4,x+.4,.12,.5,c+s*(CW-.35)-.4,c+s*(CW-.35)+.4,RED[0])); bb(L,x-.12,x+.12,CE-.3,CE-.05,c-CW+.3,c+CW-.3,WHB[1]); });
  if(roofed){ [-1,1].forEach(s=>{ K.plane([CX0,CV,c],[CX1-CX0,0,0],[0,CE-CV,s*CW],{w:1.2,h:1.0,col:i=>stripe(i),lift:.1}); });
    L.push([bg([CX0,CV+.22,c],[CX1,CV+.22,c],.2,.2,6),W]);
    [-1,1].forEach(s=>{ const F=s>0?face('z',c+CW-.05):K.C.flip(face('z',c-CW+.05)); K.C.lace(F,CX0,CX1,CE-.02,{h:.62}); });
    // carved gable facing the sun: white boards, red sun rays, barge boards and a peak post
    { const X=face('x',CX1-.3); K.C.boards(X,c-CW+.3,c+CW-.3,CE,CV,{cols:WHB,vert:1,w:.4,top:z=>CV-(CV-CE)*Math.abs(z-c)/CW-.1}); for(let i=0;i<5;i++){ const t=(i+.5)/5*Math.PI,g=H.GEO(.12,.75,.3); g.translate(0,.75,0); g.rotateX(Math.PI/2-t); g.translate(CX1-.08,CE+.18,c); L.push([g,i%2?MUS:RED[0]]); }
      [-1,1].forEach(s=>{ for(let i=0;i<7;i++){ const a=i/7,b=(i+1)/7,f=t=>[CX1+.02,CV+.1-(CV-CE)*t,c+s*CW*t]; K.C.beam(L,f(a),f(b),.18,.42,WHB[i%3]); K.C.beam(L,[CX1+.02,f((a+b)/2)[1]-.18,f((a+b)/2)[2]],[CX1+.02,f((a+b)/2)[1]-.5,f((a+b)/2)[2]],.16,.24,WHB[1]); } }); bb(L,CX1-.12,CX1+.16,CV-.5,CV+.85,c-.14,c+.14,W); L.push([H.at(new H.THREE.SphereGeometry(.24,8,6),CX1+.02,CV+1.0,c),MUS]); K.C.lace(X,c-CW+.3,c+CW-.3,CE+.1,{h:.55}); }
    trim(face('z',c+CW+.08),CX0+.3,CX1-.3,CE+.12,.24);
    ST.forEach(x=>[-1,1].forEach(s=>bb(Q,x-.35,x+.35,CE-.12,CE-.02,c+s*1.4-.2,c+s*1.4+.2,LT))); ST.forEach(x=>bb(L,x-.06,x+.06,CE-.05,CV-.75,c-.9,c+.9,WHB[1])); }
  if(menus) ST.forEach((x,k)=>[-1,1].forEach(s=>{ const z=c+s*.45; bb(L,x-.07,x+.07,.12,1.6,z-.07,z+.07,DK); bb(L,x-.5,x+.5,1.5,2.6,z-.12,z+.12,DK); bb(Q,x-.42,x+.42,1.6,2.5,z+s*.12-.02,z+s*.12+.02,[250,240,214]); bb(L,x-.55,x+.55,2.6,2.75,z-.18,z+.18,RED[0]); bb(L,x-.2,x+.2,1.15,1.4,z+s*.12,z+s*.2,[70,74,78]);
    for(let r=0;r<3;r++) bb(L,x-.3,x+.3,1.8+r*.22,1.9+r*.22,z+s*.14,z+s*.16,[[200,60,44],[210,150,50],[110,160,60]][r]); }));
  mesh(L); if(Q.length) mesh(Q,m.sign);
};
// pylon: two turned red and white legs, letter board with a lace edge, the pancakes
const pylon=(H,{legs=1,board=1,burg=9}={})=>{ const {m,mesh,shade,pick,GEO,at,bg}=H, K=kit(H), L=[], T=[], Q=[], put=(A,mt)=>{ if(!A.length) return; const g=H.mesh(A,mt); g.position.set(PX,0,PZ); g.rotation.y=Math.PI/4; return g; }, B=(A,x0,x1,y0,y1,z0,z1,q)=>A.push([at(GEO(x1-x0,y1-y0,z1-z0),(x0+x1)/2,(y0+y1)/2,(z0+z1)/2),q]);
  // planter base of small tiles
  for(let i=0;i<8;i++) for(let j=0;j<3;j++){ B(L,-3+i*.75+.03,-3+(i+1)*.75-.03,j*.4,j*.4+.37,-1.2,-1.1,shade(pick(RED),.1)); B(L,-3+i*.75+.03,-3+(i+1)*.75-.03,j*.4,j*.4+.37,1.1,1.2,shade(pick(RED),.1)); } B(L,-3,3,0,1.2,-1.1,1.1,[40,40,40]); B(L,-3.1,3.1,1.2,1.35,-1.25,1.25,W);
  for(let i=0;i<14;i++) B(L,-2.7+i*.4,-2.4+i*.4,1.35,1.6+(i%3)*.12,-.9,.9,shade([80,140,52],.3));
  const H1=legs===1?LH:legs*LH; [-1.7,1.7].forEach(x=>{ const n=Math.round(H1/.8); for(let k=0;k<n;k++){ const y=1.35+k*(H1-1.35)/n; if(board&&y>7.2&&y<10.7) continue; const w=k%4===3?.66:k%4===1?.4:.5; B(L,x-w,x+w,y+.02,y+(H1-1.35)/n-.02,-w*.85,w*.85,shade(k%4===3?WHB[1]:pick(RED),.08)); } B(L,x-.12,x+.12,1.35,H1,-.2,.2,[30,30,30]); });
  if(board){ B(L,-2.9,2.9,8.4,10.6,-.35,.35,DK); for(let i=0;i<6;i++) B(Q,-2.75+i*.92+.03,-2.75+(i+1)*.92-.03,8.55,10.45,.33,.4,shade(pick(CREAM),.06)); K.C.letters(T,H.face('z',0),0,9.5,'БЛИНЫ',1.06,RED[0],{d0:.4,d1:.54,weight:.2});
    B(L,-3.0,3.0,10.6,10.8,-.4,.4,MUS); B(L,-3.0,3.0,8.2,8.4,-.4,.4,MUS); for(let i=0;i<12;i++) B(Q,-2.9+i*.5,-2.75+i*.5,10.66,10.74,.4,.44,LT);
    for(let i=0;i<4;i++) for(let j=0;j<6;j++) B(Q,-2.75+i*1.38+.03,-2.75+(i+1)*1.38-.03,8.55+j*.32+.02,8.55+(j+1)*.32-.02,-.4,-.33,shade(pick(CREAM),.06)); }
  if(board){ for(let i=0;i<10;i++){ const a=-2.95+i*.59; B(L,a+.02,a+.57,7.75,8.2,.12,.3,WHB[1]); B(L,a+.14,a+.45,7.5,7.75,.12,.3,WHB[0]); } }
  if(legs===1){ B(L,-2.4,2.4,LH-.1,LH+.3,-.6,.6,RED[0]); B(L,-2.0,2.0,LH+.3,BY,-.5,.5,DK); }
  put(L); put(T); put(Q,m.sign);
  if(board){ const g=put([[at(GEO(5.9,.12,.1),0,10.82,.36),[1,1,1]]],m.team); }
  if(burg>0) K.blini(PX,BY,PZ,BR,{upto:burg});
};

registerBuilding({ id:'ru-shop-burger', name:'Blini House', role:'Russian drive-in under a giant stack of pancakes · 4 × 4 tiles', dist:82, ty:6.5, seed:1181,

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
  const {m,bb,mesh,shade,pick,steelframe,siteboard,PRIMER,block}=H, K=kit(H), L=[];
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
  // rafters of the steep roof
  K.C.roofframe({...RFP(K.C),step:1.7});
  K.course(F.Xp,Z0,Z1,.4,1.1,{cols:[[150,146,138],[140,136,129]],len:.8,h:.36,stag:.5}); K.course(F.Zp,X0,X1,.4,1.1,{cols:[[150,146,138],[140,136,129]],len:.8,h:.36,stag:.5}); K.C.boards(F.Xn,Z0,Z1,.4,2.6,{cols:REDB}); K.C.boards(F.Zn,X0,X1,.4,2.6,{cols:REDB}); K.C.boards(F.Xp,Z0,Z1,1.1,2.0,{cols:REDB,holes:[[-6.6,-3.2,0,3],[-1.6,1.6,0,3],[3.2,6.6,0,3]]});
  scaffold(F.Zp,X0,X1,EW,.9);
  canopy(H,CA,{roofed:0,menus:0}); canopy(H,CB,{roofed:0,menus:0});
  [CA,CB].forEach(c=>{ L.push([bg([CX0,CV,c],[CX1,CV,c],.16,.16,4),K.C.WOOD[0]]); [-1,1].forEach(s=>L.push([bg([CX0,CE,c+s*(CW-.35)],[CX1,CE,c+s*(CW-.35)],.14,.14,4),K.C.WOOD[1]])); for(let x=CX0+.1;x<=CX1;x+=1.8) [-1,1].forEach(s=>L.push([bg([x,CV,c],[x,CE-.15,c+s*CW],.1,.1,4),K.C.WOOD[2]])); });
  pylon(H,{legs:.55,board:0,burg:0});
  mesh(L); siteboard(2.6,-5.6,0);
},
// 3: pavilion closed, roof half striped, order glass missing; one canopy roofed; legs and board up, pancakes half stacked
build3(H){
  const {m,bb,mesh,shade,pick,siteboard,scaffold}=H, K=kit(H), F=faces(H), L=[];
  K.tilesH(X0-1,RF[0],Z0-1.2,Z1+1.2,0,{h:.12,w:1.5,d:1.5,cols:[[196,190,178],[186,180,168],[204,198,186]]});
  pavilion(H,{glassX:0});
  pavRoof(H,{part:0}); scaffold(F.Xp,-Z1+.5,Z1-.5,EW+.4,1.2);
  canopy(H,CA); canopy(H,CB,{roofed:0,menus:0}); { const c=CB,W2=K.C.WOOD; L.push([H.bg([CX0,CV,c],[CX1,CV,c],.16,.16,4),W2[0]]); [-1,1].forEach(s=>L.push([H.bg([CX0,CE,c+s*(CW-.35)],[CX1,CE,c+s*(CW-.35)],.14,.14,4),W2[1]])); for(let x=CX0+.1;x<=CX1;x+=1.8) [-1,1].forEach(s=>L.push([H.bg([x,CV,c],[x,CE-.15,c+s*CW],.1,.1,4),W2[2]])); }
  pylon(H,{burg:4}); { const Q=[]; scaffold(H.face('z',PZ+3.6),PX-3,PX+3,BY-.6,.2); }
  mesh(L); siteboard(2.6,-5.6,0);
},
// 1: burnt out: roof gone, pavilion walls ragged, one canopy down, a leg snapped and the pancakes on the ground
destroyed1(H){
  const {m,bb,mesh,shade,pick,at,GEO,bg,broken,rubble,scorch,BURNT,trim}=H, K=kit(H), F=faces(H), L=[];
  scorch(X0-1,CX1,-16,16);
  { const C=K.C; C.brokenlogs(F.Xp,Z0,Z1,s=>s<0?5.2:3.0,{boards:REDB,holes:[[-6.6,-3.2,1.1,3.4],[-1.6,1.6,1.1,3.4]]}); C.brokenlogs(F.Zp,X0,X1,s=>s<-8?5.6:3.6,{boards:REDB,holes:C.holes(C.spread(X0+.3,X1-.3,4).map(s=>[s,2.95]),1.75,2.3)}); C.brokenlogs(K.flip(H.face('x',X0+.45)),Z0,Z1,s=>5.6,{boards:REDB}); C.brokenlogs(K.flip(H.face('z',Z0+.45)),X0,X1,s=>5.2,{boards:REDB});
    [-6.6,-3.5].forEach(s=>F.Xp.bb(L,s-.15,s+.15,.9,4.2,0,.3,[150,142,130])); C.brokenroof({...RFP(C),y:EW-1.3,keep:.4,drop:2.4}); C.chimney(-8.8,3.4,0,9.6,{w:1.4,d:1.4,burnt:2}); C.sheetfall(X0,X1+2,Z0,Z1,18,TIN,1.2); }
  rubble(X0+.3,X1-.3,Z0+.3,Z1-.3,2.6,150,{ember:.08});
  // canopy A still standing but charred, canopy B folded down onto its stalls
  { K.tilesH(CX0,CX1,CA-CW-.2,CA+CW+.2,0,{h:.12,w:3.2,d:1.6,cols:[[120,116,110],[104,100,96]]}); K.C.turnedposts(SP.flatMap(x=>[[x,CA-CW+.35],[x,CA+CW-.35]]),.12,CE,.26,{q:[96,88,80]}); bb(L,CX0,CX1,CV-.35,CV,CA-.15,CA+.15,[60,56,54]);
    [-1,1].forEach(s=>K.plane([CX0+2,CV,CA],[CX1-CX0-4,0,0],[0,CE-CV,s*CW],{w:1.2,h:1.07,col:i=>i%3?BURNT:[[120,60,50],[150,140,124]],lift:.1,sk:(i,j)=>(i*5+j*3)%7===0})); }
  { K.tilesH(CX0,CX1,CB-CW-.2,CB+CW+.2,0,{h:.12,w:3.2,d:1.6,cols:[[120,116,110],[104,100,96]]}); SP.forEach((x,k)=>bb(L,x-.18,x+.18,.12,k%2?2.2:3.6,CB-.18,CB+.18,[70,60,56]));
    [[-1,.12],[1,-.5]].forEach(([s,t])=>{ const g=GEO(CX1-CX0-1,.3,CW); g.rotateX(s*.5); g.rotateZ(t*.1); g.translate((CX0+CX1)/2,1.7,CB+s*CW/2); L.push([g,[54,50,48]]); for(let i=0;i<13;i++){ const p=GEO(1.15,.1,CW-.2); p.translate(CX0+1+i*1.25-(CX0+CX1)/2,.2,0); p.rotateX(s*.5); p.rotateZ(t*.1); p.translate((CX0+CX1)/2,1.7,CB+s*CW/2); L.push([p,i%2?shade([120,58,48],.2):shade(pick(BURNT),.2)]); } }); }
  // pylon: one leg bent over, board hanging, the pancakes slid onto the grass in front
  { const Q=[], B=(x0,x1,y0,y1,z0,z1,q,rx=0,rz=0)=>Q.push([at(GEO(x1-x0,y1-y0,z1-z0),(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,rx,0,rz),q]);
    B(-3,3,0,1.35,-1.2,1.2,[70,60,56]); B(-2.25,-1.15,1.35,LH,-.4,.4,[96,50,44]); const g=GEO(1.0,5.6,.8); g.translate(0,2.8,0); g.rotateZ(-.8); g.translate(1.7,4.6,-.6); Q.push([g,[96,50,44]]); B(1.5,1.9,1.35,4.8,-.3,.3,[96,50,44]);
    const b=GEO(5.8,2.2,.7); b.rotateZ(-.55); b.translate(1.0,6.6,.6); Q.push([b,[50,46,44]]); const g2=H.mesh(Q); g2.position.set(PX,0,PZ); g2.rotation.y=Math.PI/4; }
  { const g=H.group(PX-1.4,BR*.98+.35,PZ+4.4); g.rotation.set(1.0,.7,0); K.blini(0,-2.2,0,BR,{upto:9,burnt:1,par:g}); }
  mesh(L);
},
// 2: low heap: a few charred pancakes lie on the rubble, pylon leg stumps, posts of one canopy
destroyed2(H){
  const {m,bb,mesh,shade,pick,at,GEO,broken,rubble,scorch,BURNT,THREE,add}=H, K=kit(H), F=faces(H), L=[];
  scorch(X0-1,CX1,-16,16);
  broken(K.flip(H.face('x',X0+.5)),Z0,Z1,s=>1.8); broken(K.flip(H.face('z',Z0+.5)),X0,X1,s=>1.6); broken(F.Xp,Z0,Z1,s=>1.0);
  rubble(X0+.2,X1-.2,Z0+.2,Z1-.2,1.9,190);
  [CA,CB].forEach((c,k)=>{ rubble(CX0,CX1,c-CW,c+CW,.9,70,{cols:[...BURNT,[120,60,50]]}); SP.forEach((x,i)=>bb(L,x-.18,x+.18,0,k?.8:1.2+(i%2)*.6,c-.18,c+.18,[70,60,56])); });
  { const Q=[]; Q.push([at(GEO(6,1.2,2.4),0,.6,0),[70,60,56]],[at(GEO(.9,2.4,.7),-1.7,1.8,0),[96,50,44]],[at(GEO(.9,1.6,.7),1.7,1.6,0),[96,50,44]]); const g=H.mesh(Q); g.position.set(PX,0,PZ); g.rotation.y=Math.PI/4; }
  // the last charred layers lying askew beside the pylon
  { const g=H.group(PX-1.2,.9,PZ+4.2); g.rotation.set(.2,.4,.08); K.blini(0,-.6,0,BR*.95,{upto:4,burnt:1,par:g}); }
  mesh(L);
}});
}
