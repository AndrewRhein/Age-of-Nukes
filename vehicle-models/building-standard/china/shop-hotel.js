// Chinese garden hotel (cn-shop-hotel), 4 × 4 tiles: the counterpart of the Roadside Hotel on the same plan.
// Kept: a three-storey and a two-storey room wing in an L round the pool court, rooms opening onto open galleries, steel stairs, the
// steep-roofed lobby with its glass gable at the front, the tall lit pylon with an arrow at the sunlit back corner.
// Chinese: white render over grey brick, charcoal tile eaves round both flat roofs and a tiled roof pavilion crowning the corner, red
// gallery columns and doors, a hip-and-gable lobby hall with a tiled porch and lanterns, 宾馆 (hotel) signs and 前台 (reception).
{
// ---------- shared by every state (metres) ----------
const FL=3.2, GD=1.8;                                                    // storey height, gallery depth
const AX0=-16, AX1=-7, AZ0=-16, AZ1=12, AN=3, AE=AN*FL;                  // wing A (three storeys), gallery on +X
const BX0=-7, BX1=11, BZ0=-16, BZ1=-8, BN=2, BE=BN*FL;                   // wing B (two storeys), gallery on +Z
const RA=[-4.2,-.2,3.8,7.8,11.8].map(z=>z-2.2), RB=[-3.2,.8,4.8,8.8].map(x=>x+.2);   // room bay centres: wing A (z), wing B (x)
const LX0=8.2, LX1=16.0, LZ0=3.4, LZ1=13.4, LW=1.0, LR=8.6;               // A-frame lobby: plan, wall height, ridge height (ridge runs along z)
const PL=[-3.4,1.8,1.0,12.0];                                           // pool x0,x1,z0,z1
const SX=13.6, SZ=-13.3, SH=20.4;                                        // pylon sign
const CMU=[[236,234,225],[226,224,215],[243,241,233],[218,216,206]], RDC=[124,34,27], BRS=[196,156,72], ROOF=[[92,74,62],[104,84,70],[84,68,58],[112,92,76]];
const DOORS=[[146,42,32],[128,36,28],[156,58,40]], W=[246,244,238], DK=[44,48,52], LT=[255,226,160], CON=[[188,186,180],[178,176,170],[196,194,188]];
const FIELD=[[122,127,127],[110,115,116],[134,138,137],[100,105,107],[128,130,126]];
const FONT={H:['101','101','111','101','101'],O:['010','101','101','101','010'],T:['111','010','010','010','010'],E:['111','100','110','100','111'],L:['100','100','100','100','111'],
  V:['101','101','101','101','010'],A:['010','101','111','101','101'],C:['011','100','100','100','011'],N:['1001','1101','1011','1001','1001'],Y:['101','101','010','010','010'],P:['110','101','110','100','100'],F:['111','100','110','100','100'],I:['111','010','010','010','111'],
  1:['010','110','010','010','111'],2:['110','001','010','100','111'],3:['110','001','010','001','110']};

// every tiled roof, shared by all states
const CWX0=-14.7, CWX1=-8.7, CWZ0=-14.7, CWZ1=-8.3, CWY=AE+4.0;                // roof pavilion where the wings meet
const roofs=CK=>{ const g={cols:CK.GREY_TILE}; return {
  A:{x0:AX0,x1:AX1+GD,z0:AZ0,z1:AZ1,y:AE,h:1.15,run:1.3,over:.42,lift:.8,flare:.15,kind:'skirt',tw:.85,th:.85,...g},
  B:{x0:BX0,x1:BX1+.1,z0:BZ0,z1:BZ1+GD,y:BE,h:1.15,run:1.3,over:.6,lift:.7,flare:.15,kind:'skirt',tw:.85,th:.85,...g},
  crown:{x0:CWX0,x1:CWX1,z0:CWZ0,z1:CWZ1,y:CWY,h:2.7,over:1.0,lift:.9,flare:.25,tg:.45,kind:'hipgable',ax:'x',tw:.85,th:.9,...g},
  lobby:{x0:LX0+.4,x1:LX1-.6,z0:LZ0,z1:LZ1,y:3.9,h:4.6,over:.8,lift:.85,flare:.2,tg:.34,ins:1.7,kind:'hipgable',ax:'z',tw:.8,th:.85,gable:[[124,34,27],[112,30,25]],...g},
  porch:{x0:(LX0+LX1)/2-2.3,x1:(LX0+LX1)/2+2.1,z0:LZ1,z1:LZ1+1.7,y:2.85,h:.8,over:.4,lift:.4,flare:.12,kind:'hip',ax:'x',ins:1.1,tw:.62,th:.6,...g},
  cap:{x0:-2.7,x1:2.7,z0:-.5,z1:.5,y:SH-2.3,h:.85,over:.35,lift:.45,flare:.15,kind:'hip',ax:'x',ins:1.0,band:0,tw:.65,th:.6,...g}}; };
const turned=(H,x,z,ry,fn)=>{ const n=H.root.children.length; fn(); H.root.children.slice(n).forEach(g=>{ g.position.set(x,0,z); g.rotation.y=ry; }); };
const clean=H=>{ const Z=[]; H.root.traverse(o=>{ if(o.isMesh&&!o.geometry.attributes.position.count) Z.push(o); }); Z.forEach(o=>o.parent.remove(o)); };
const crown=(H,{part=1}={})=>{ const CK=CN(H), K=kit(H), r=roofs(CK).crown, X=H.face('x',CWX1), Z=H.face('z',CWZ1), y=AE+1.1, w=[y+.7,CWY-1.0]; H.block(CWX0+.05,CWX1-.05,CWZ0+.05,CWZ1-.05,y-.3,CWY,H.m.slab);
  [[X,CWZ0,CWZ1],[Z,CWX0,CWX1]].forEach(([F,a,b])=>{ K.course(F,a,b,y,CWY,{holes:[[a+.7,b-.7,w[0]-.1,w[1]+.1]]}); if(part===1) CK.latwin(F,a+.8,b-.8,w[0],w[1],{ny:1}); else F.bx(a+.8,b-.8,w[0],w[1],0,.05,H.m.black); }); [K.flip(H.face('x',CWX0)),K.flip(H.face('z',CWZ0))].forEach((F,i)=>K.course(F,i?CWX0:CWZ0,i?CWX1:CWZ1,y,CWY,{}));
  part===1?CK.tileroof(r):CK.roofframe({...r,part:.45}); };
const kit=(H,par=H.root)=>{ const {m,R,shade,pick,GEO,bb,at,add,merge,PI,GLASS,WARM,bg,cy,THREE,V}=H, mesh=(L,mt=m.any)=>L.length?add(merge(L),mt,0,0,0,par):null;
  const flip=F=>({ax:F.ax,p:F.p,fl:1,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});
  const cut=(P,holes)=>{ for(const [p,q,u,v] of holes) P=P.flatMap(([A,B,C,D])=>p>=B||q<=A||u>=D||v<=C?[[A,B,C,D]]:[[A,Math.max(A,p),C,D],[Math.min(B,q),B,C,D],[Math.max(A,p),Math.min(B,q),C,Math.max(C,u)],[Math.max(A,p),Math.min(B,q),Math.min(D,v),D]]).filter(([A,B,C,D])=>B-A>.07&&D-C>.07); return P; };
  const course=(F,s0,s1,y0,y1,{len=1.2,h=.6,cols=CMU,holes=[],d0=.03,d1=.14,gap=.06,v=.1,mt=m.any,stag=.5,jit=0,top=null}={})=>{ const L=[],rows=Math.max(1,Math.round((y1-y0)/h)),rh=(y1-y0)/rows;
    for(let j=0;j<rows;j++){ const c=y0+j*rh; let s=s0-(j%2)*stag*len; while(s<s1-.02){ const l=len*(1-jit/2+R()*jit),a=Math.max(s0,s),b=Math.min(s1,s+l); s+=l; if(b-a<.06) continue; const up=top?Math.min(c+rh,top((a+b)/2)):c+rh; if(up-c<.06) continue; const q=shade(pick(cols),v); cut([[a,b,c,up]],holes).forEach(([A,B,C,D])=>F.bb(L,A+gap/2,B-gap/2,C+gap/2,D-gap/2,d0,d1+(R()-.5)*.02,q)); } } mesh(L,mt); };
  const field=(F,s0,s1,y0,y1,o={})=>course(F,s0,s1,y0,y1,{len:.7,h:.34,cols:FIELD,v:.2,jit:.6,stag:.4,...o});
  const tilesH=(x0,x1,z0,z1,y,{w=1.2,d=1.2,cols=CON,h=.08,v=.08,gap=.06,skip=null}={})=>{ const L=[],nx=Math.max(1,Math.round((x1-x0)/w)),nz=Math.max(1,Math.round((z1-z0)/d)); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ const a=x0+i*(x1-x0)/nx,b=x0+(i+1)*(x1-x0)/nx,c=z0+j*(z1-z0)/nz,e=z0+(j+1)*(z1-z0)/nz; if(skip&&skip((a+b)/2,(c+e)/2)) continue; bb(L,a+gap/2,b-gap/2,y,y+h,c+gap/2,e-gap/2,shade(pick(cols),v)); } mesh(L); };
  const word=(F,str,c,y,p,{q=W,d0=.16,d1=.28,mt=m.sign}={})=>{ const dir=(F.ax==='x'?-1:1)*(F.fl?-1:1),ws=[...str].map(ch=>FONT[ch]?FONT[ch][0].length:2),tot=ws.reduce((a,b)=>a+b,0)+str.length-1,L=[]; let s=c-dir*tot*p/2;
    [...str].forEach((ch,k)=>{ const G=FONT[ch]; if(G) G.forEach((row,r)=>[...row].forEach((v,i)=>{ if(v!=='1') return; const a=s+dir*i*p,b=a+dir*p; F.bb(L,Math.min(a,b)+.015,Math.max(a,b)-.015,y+(4-r)*p+.015,y+(5-r)*p-.015,d0,d1,q); })); s+=dir*(ws[k]+1)*p; }); mesh(L,mt); };
  // one guest room bay on a gallery face: coloured door, window, the through-wall air unit under it, a lamp, a number
  const room=(F,s,y,k,{glass=1,door=1}={})=>{ const L=[],Q=[],B=[]; const ds=s-1.0, ws=s+.7;
    F.bb(B,ds-.5,ds+.5,y+.05,y+2.25,-.04,.04,[14,16,18]); if(door){ F.bb(L,ds-.45,ds+.45,y+.05,y+2.2,.02,.1,shade(DOORS[k%3],.06)); F.bb(L,ds+.25,ds+.35,y+1.0,y+1.15,.1,.16,[200,190,150]); }
    F.bb(L,ds-.6,ds+.6,y+2.25,y+2.4,0,.16,W); [-.6,.5].forEach(o=>F.bb(L,ds+o,ds+o+.1,y,y+2.25,0,.16,W));
    F.bb(B,ws-.95,ws+.95,y+1.1,y+2.4,-.04,.04,[14,16,18]); if(glass) for(let i=0;i<2;i++) F.bb(Q,ws-.95+i*.95+.07,ws-.95+(i+1)*.95-.07,y+1.17,y+2.33,.03,.09,shade(pick(R()<.2?WARM:GLASS),.4));
    [-.95,-.475,0,.475,.95].forEach(o=>F.bb(L,ws+o-.045,ws+o+.045,y+1.1,y+2.4,.05,.16,RDC)); F.bb(L,ws-.95,ws+.95,y+1.98,y+2.06,.05,.16,RDC); F.bb(L,ws-1.05,ws+1.05,y+1.0,y+1.1,0,.24,W); F.bb(L,ws-1.05,ws+1.05,y+2.4,y+2.5,0,.16,W); F.bb(L,ws-.95,ws+.95,y+2.32,y+2.48,.1,.14,shade(DOORS[k%3],.06));
    F.bb(L,ws-.55,ws+.55,y+.35,y+.95,0,.3,[214,214,210]); for(let i=0;i<4;i++) F.bb(L,ws-.48,ws+.48,y+.42+i*.13,y+.48+i*.13,.3,.33,[150,150,146]);
    F.bb(L,ds+.62,ds+.86,y+1.95,y+2.2,0,.15,DK); F.bb(Q,ds+.66,ds+.82,y+1.98,y+2.16,.12,.18,LT); F.bb(L,ds-.2,ds+.2,y+2.48,y+2.7,0,.1,[236,232,222]);
    mesh(B); mesh(L); if(Q.length) mesh(Q,m.pane); return [[ds-.7,ds+.7,y,y+2.45],[ws-1.1,ws+1.1,y+.3,y+2.55]]; };
  // pipe rail with pickets along a gallery edge
  const rail=(L,a,b,y,{h=1.05,step=.18}={})=>{ const A=V(...a),B=V(...b),n=Math.max(2,Math.round(A.distanceTo(B)/step)); L.push([bg([a[0],y+h,a[2]],[b[0],y+h,b[2]],.05,.05,5),W],[bg([a[0],y+.12,a[2]],[b[0],y+.12,b[2]],.035,.035,4),W]); for(let i=0;i<=n;i++){ const p=A.clone().lerp(B,i/n); L.push([GEO(.035,h-.12,.035).translate(p.x,y+.12+(h-.12)/2,p.z),W]); } };
  // shingles: small lapped pieces on any sloped plane, one brown family (same args as the kit's roof)
  const slope=(o,u,v,{w=.95,h=.62,cols=ROOF}={})=>{ const O=V(...o),U=V(...u),D=V(...v),lu=U.length(),lv=D.length(),e=U.clone().normalize(),d=D.clone().normalize(),n=new THREE.Vector3().crossVectors(d,e); if(n.y<0) n.negate(); const Bv=new THREE.Vector3().crossVectors(e,n),M=new THREE.Matrix4().makeBasis(e,n,Bv),fl=Bv.dot(d)<0?-1:1,L=[],rows=Math.max(1,Math.round(lv/h)),nc=Math.max(1,Math.round(lu/w)),cw=lu/nc,rh=lv/rows;
    for(let j=0;j<rows;j++) for(let i=-(j%2);i<nc;i++){ const a=Math.max(0,(i+(j%2)*.5)*cw),b=Math.min(lu,(i+1+(j%2)*.5)*cw); if(b-a<.12) continue; const g=GEO(b-a-.07,.1,rh+.1); g.applyMatrix4(new THREE.Matrix4().makeRotationX(fl*.1)).applyMatrix4(M); const P=O.clone().addScaledVector(e,(a+b)/2).addScaledVector(d,(j+.5)*rh).addScaledVector(n,.14); g.translate(P.x,P.y,P.z); L.push([g,shade(pick(cols),.18)]); }
    mesh(L); const g=GEO(lu,.24,lv); g.applyMatrix4(M); const C=O.clone().addScaledVector(U,.5).addScaledVector(D,.5).addScaledVector(n,-.04); g.translate(C.x,C.y,C.z); add(g,m.black,0,0,0,par); };
  return {flip,cut,course,field,tilesH,word,room,rail,mesh,slope};
};
const faces=H=>{ const {face}=H, K=kit(H); return {AXp:face('x',AX1), AXn:K.flip(face('x',AX0)), AZp:face('z',AZ1), BZp:face('z',BZ1), BZn:K.flip(face('z',BZ0)), BXp:face('x',BX1)}; };

// ---- pieces shared between stages ----
// a room wing: block walls with room bays facing the gallery, small bath windows behind; upto in storeys
const wingA=(H,{upto=AN,rooms=AN}={})=>{ const {m,bb,mesh,shade,pick,trim,block}=H, K=kit(H), F=faces(H), L=[]; const E=upto*FL;
  block(AX0,AX1,AZ0,AZ1,0,E,m.black);
  for(let f=0;f<upto;f++){ const y=f*FL+(f?0:.3), holes=[]; if(f<rooms) RA.forEach((z,k)=>holes.push(...K.room(F.AXp,z,y,k+f))); K.course(F.AXp,BZ1+GD,AZ1,f*FL+(f?0:.3),(f+1)*FL,{holes});
    // back: small bath windows in pairs, stone base
    const bh=[]; for(let z=AZ0+2;z<AZ1-1;z+=4){ bh.push([z-.4,z+.4,f*FL+1.8,f*FL+2.5]); F.AXn.bb(L,z-.4,z+.4,f*FL+1.8,f*FL+2.5,-.02,.04,shade(pick(H.GLASS),.3)); F.AXn.bb(L,z-.5,z+.5,f*FL+1.7,f*FL+1.8,0,.2,W); }
    K.course(F.AXn,AZ0,AZ1,f*FL+(f?0:.3),(f+1)*FL,{holes:bh}); }
  K.field(F.AXp,BZ1+GD,AZ1,0,.3); K.field(F.AXn,AZ0,AZ1,0,.3); K.course(F.AXp,AZ0,BZ1+GD,BE,E,{});
  { const N=K.flip(H.face('z',AZ0)), nh=[]; for(let f=0;f<upto;f++) [-13.6,-9.6].forEach(x=>{ nh.push([x-.4,x+.4,f*FL+1.8,f*FL+2.5]); N.bb(L,x-.4,x+.4,f*FL+1.8,f*FL+2.5,-.02,.04,shade(pick(H.GLASS),.3)); N.bb(L,x-.5,x+.5,f*FL+1.7,f*FL+1.8,0,.2,W); }); K.field(N,AX0,AX1,0,.3); K.course(N,AX0,AX1,.3,E,{holes:nh}); }
  // street end: blank block wall with a tall stone panel and a stair beside it
  K.field(F.AZp,AX0,AX1,0,Math.min(E,AE),{holes:[[-13.5,-9.5,1.2,E-.8]]}); K.course(F.AZp,-13.5,-9.5,1.2,E-.8);
  if(upto>=AN) CN(H).vsign(F.AZp,-11.5,8.3,'宾馆',{size:2.65});
  mesh(L);
};
const wingB=(H,{upto=BN,rooms=BN}={})=>{ const {m,bb,mesh,shade,pick,block}=H, K=kit(H), F=faces(H), L=[]; const E=upto*FL;
  block(BX0,BX1,BZ0,BZ1,0,E,m.black);
  for(let f=0;f<upto;f++){ const y=f*FL+(f?0:.3), holes=[]; if(f<rooms) RB.forEach((x,k)=>holes.push(...K.room(F.BZp,x,y,k+f+1))); K.course(F.BZp,AX1+GD,BX1,y,(f+1)*FL,{holes});
    const bh=[]; for(let x=BX0+1.5;x<BX1-1;x+=4){ bh.push([x-.4,x+.4,f*FL+1.8,f*FL+2.5]); F.BZn.bb(L,x-.4,x+.4,f*FL+1.8,f*FL+2.5,-.02,.04,shade(pick(H.GLASS),.3)); F.BZn.bb(L,x-.5,x+.5,f*FL+1.7,f*FL+1.8,0,.2,W); }
    K.course(F.BZn,BX0,BX1,y,(f+1)*FL,{holes:bh}); K.course(F.BXp,BZ0,BZ1,y,(f+1)*FL,{holes:f===0?[[-13,-11,0,2.4]]:[]}); }
  K.field(F.BZp,AX1+GD,BX1,0,.3); K.field(F.BZn,BX0,BX1,0,.3); K.field(F.BXp,BZ0,BZ1,0,.3,{holes:[[-13,-11,0,2.4]]});
  // service door on the end: housekeeping, ice and vending
  F.BXp.bb(L,-12.9,-11.1,.05,2.35,.02,.1,[200,202,200]); F.BXp.bb(L,-13.2,-10.8,2.45,2.65,0,.9,DK); if(upto>=BN) CN(H).hsign(F.BXp,-12,3.5,'茶',{size:1.0});
  mesh(L);
};
// galleries: slab per upper floor, edge beam, columns to the roof, rails; walk at ground level; part rails
const galleries=(H,{floorsA=AN,floorsB=BN,rails=1,cols=1}={})=>{ const {m,bb,mesh,shade,pick,bg}=H, CK0=CN(H), K=kit(H), L=[], S=[];
  const gx0=AX1, gx1=AX1+GD, gz0=BZ1, gz1=BZ1+GD;
  K.tilesH(gx0,gx1,gz0,AZ1,0,{h:.3,w:1.8,d:1.2}); K.tilesH(gx1,BX1,gz0,gz1,0,{h:.3,w:1.2,d:1.8});
  for(let f=1;f<Math.max(floorsA,floorsB);f++){ const y=f*FL;
    if(f<floorsA){ bb(S,gx0,gx1,y-.25,y,gz0,AZ1,[196,194,188]); CK0.painted(L,H.face('x',gx1),gz0,AZ1,y-.42,y+.02,-.12,.08); }
    if(f<floorsB){ bb(S,gx1,BX1,y-.25,y,gz0,gz1,[196,194,188]); CK0.painted(L,H.face('z',gz1),gx1,BX1,y-.42,y+.02,-.12,.08); }
    if(rails&&(rails===1||f<rails)){ if(f<floorsA) K.rail(L,[gx1-.06,0,gz1],[gx1-.06,0,AZ1],y); if(f<floorsB) K.rail(L,[gx1,0,gz1-.06],[BX1,0,gz1-.06],y); } }
  // roof eaves over the top galleries
  bb(S,gx0,gx1+.1,AE-.2,AE,gz0,AZ1+.1,[196,194,188]); bb(S,gx1,BX1+.1,BE-.2,BE,gz0,gz1+.1,[196,194,188]);
  if(cols){ const CK=CN(H),A=[],B=[]; for(let z=gz1;z<=AZ1+.01;z+=4) A.push([gx1-.1,Math.min(z,AZ1-.15)]); for(let x=gx1+4;x<=BX1+.01;x+=4) B.push([Math.min(x,BX1-.15),gz1-.1]); CK.pillars(A,.3,AE-.15,.17); CK.pillars(B,.3,BE-.15,.17); }
  mesh(S); mesh(L);
};
// tiled eave round a flat roof
const eave=(H,w,part=1)=>{ const CK=CN(H), K=kit(H), r=roofs(CK)[w], d=part<1?CK.roofframe({...r,part}):CK.tileroof(r); K.tilesH(d.x0-.2,d.x1+.2,d.z0-.2,d.z1+.2,d.top,{cols:[[96,98,100],[106,108,110],[88,90,92]],w:1.4,d:1.4}); };
// open steel stair against a wall end, flight per storey
const stair=(H,x,z,ax,n,{flights=n}={})=>{ const {bb,mesh,bg}=H, K=kit(H), L=[];
  for(let f=0;f<flights;f++){ const y0=f*FL,y1=(f+1)*FL, k=12; for(let i=0;i<k;i++){ const t=i/k; ax==='z'? bb(L,x-.6,x+.6,y0+t*FL,y0+t*FL+.06,z+t*3.0,z+t*3.0+.28,[150,150,146]) : bb(L,x+t*3.0,x+t*3.0+.28,y0+t*FL,y0+t*FL+.06,z-.6,z+.6,[150,150,146]); }
    [-.65,.65].forEach(o=>ax==='z'? L.push([bg([x+o,y0,z],[x+o,y1,z+3.0],.07,.07,4),[70,74,78]]) : L.push([bg([x,y0,z+o],[x+3.0,y1,z+o],.07,.07,4),[70,74,78]]));
    ax==='z'? K.rail(L,[x+.68,0,z],[x+.68,0,z+3.0],y0+.3,{h:1.0,step:.35}) : K.rail(L,[x,0,z+.68],[x+3.0,0,z+.68],y0+.3,{h:1.0,step:.35});
    ax==='z'? bb(L,x-.7,x+.7,y1-.15,y1,z+3.0,z+4.2,[170,170,166]) : bb(L,x+3.0,x+4.2,y1-.15,y1,z-.7,z+.7,[170,170,166]);
    [-.6,.6].forEach(o=>ax==='z'? bb(L,x+o-.08,x+o+.08,0,y1,z+4.0,z+4.16,[70,74,78]) : bb(L,x+4.0,x+4.16,0,y1,z+o-.08,z+o+.08,[70,74,78])); }
  mesh(L); };
// pool: coping, tiled shell, water, ladders, diving board, low fence
const pool=(H,{water=1,deck=1}={})=>{ const {m,bb,mesh,shade,pick}=H, K=kit(H), L=[], Q=[], [x0,x1,z0,z1]=PL;
  if(deck) K.tilesH(x0-1.5,x1+1.5,z0-1.5,z1+1.5,0,{h:.12,w:1.2,d:1.2,skip:(x,z)=>x>x0&&x<x1&&z>z0&&z<z1});
  [[x0-.4,x1+.4,z0-.4,z0],[x0-.4,x1+.4,z1,z1+.4],[x0-.4,x0,z0,z1],[x1,x1+.4,z0,z1]].forEach(([a,b,c,d])=>bb(L,a,b,0,.25,c,d,[236,232,222]));
  bb(L,x0,x1,0,.05,z0,z1,[96,170,168]); for(let i=0;i<5;i++) bb(L,x0+.02,x1-.02,.05+i*.0,.08,z0+.3+i*2,z0+.5+i*2,[60,120,124]);
  if(water){ for(let i=0;i<6;i++) for(let j=0;j<10;j++) bb(Q,x0+i*(x1-x0)/6+.02,x0+(i+1)*(x1-x0)/6-.02,.12,.18,z0+j*(z1-z0)/10+.02,z0+(j+1)*(z1-z0)/10-.02,shade(pick([[110,206,196],[124,214,204],[100,196,188]]),.05)); }
  [[x1-.1,z0+.8],[x0+.1,z1-1.2]].forEach(([x,z])=>[-.3,.3].forEach(o=>{ bb(L,x-.04,x+.04,.2,1.2,z+o-.04,z+o+.04,[214,216,214]); }));
  bb(L,(x0+x1)/2-.35,(x0+x1)/2+.35,.25,.6,z1+.4,z1+1.4,[200,200,196]); bb(L,(x0+x1)/2-.3,(x0+x1)/2+.3,.6,.72,z1-1.2,z1+1.4,[236,232,222]);
  // low pipe fence round the deck
  const r=[]; [[x0-1.5,z0-1.5,x1+1.5,z0-1.5],[x1+1.5,z0-1.5,x1+1.5,z1+1.5],[x0-1.5,z1+1.5,x1+1.5,z1+1.5]].forEach(([a,b,c,d])=>K.rail(r,[a,0,b],[c,0,d],.12,{h:1.0,step:.5})); K.mesh(r);
  mesh(L); if(Q.length) mesh(Q,m.pane);
};
// A-frame lobby: fieldstone base walls, steep shingled roof to near the ground, glass gable to the street
const lobby=(H,{roofed=1,gable=1}={})=>{ const {m,bb,mesh,shade,pick,face,block}=H, CK=CN(H), RF=roofs(CK), K=kit(H), L=[], r=RF.lobby, xc=(r.x0+r.x1)/2, X=face('x',r.x1), Z=face('z',r.z1);
  bb(L,LX0,LX1,0,.3,LZ0-.2,LZ1+2.1,[176,172,164]); block(r.x0+.05,r.x1-.05,r.z0+.05,r.z1-.05,.3,r.y,m.black);
  [[X,r.z0,r.z1],[K.flip(face('x',r.x0)),r.z0,r.z1],[K.flip(face('z',r.z0)),r.x0,r.x1],[Z,r.x0,r.x1]].forEach(([F,a,b])=>K.field(F,a,b,.3,1.1));
  [[X,r.z0,r.z1,8],[Z,r.x0,r.x1,6]].forEach(([F,a,b,n])=>{ if(gable) CK.latwin(F,a+.2,b-.2,1.1,3.5,{nx:n,ny:1,warm:.45}); else F.bx(a+.2,b-.2,1.1,3.5,-.05,.03,m.dark); F.bb(L,a,b,3.5,3.95,0,.25,RDC); }); K.course(K.flip(face('x',r.x0)),r.z0,r.z1,1.1,r.y,{}); K.course(K.flip(face('z',r.z0)),r.x0,r.x1,1.1,r.y,{});
  CK.pillars([[r.x1-.1,r.z1-.1],[r.x1-.1,r.z0+.1],[r.x0+.1,r.z1-.1],[r.x1-.05,(r.z0+r.z1)/2]],.3,r.y-.05,.24); const P=RF.porch; CK.pillars([[P.x0+.2,P.z1-.2],[P.x1-.2,P.z1-.2]],.3,P.y,.18);
  if(roofed>=1){ CK.tileroof(r); CK.tileroof({...P,band:0}); CK.painted(L,face('z',P.z1-.3),P.x0,P.x1,P.y-.75,P.y-.05,0,.2); CK.reddoors(Z,xc,2.0,2.1,{y0:.3}); CK.lanterns(face('z',P.z1-.1),[P.x0+.3,P.x1-.3],1.75,{r:.32,d:.5}); }
  else { CK.roofframe({...r,part:roofed}); CK.roofframe(P); }
  mesh(L);
};
// pylon: one tall column carrying a wide HOTEL board with a star on top, and a bent arrow with bulbs pointing at the office
const pylon=(H,{part=2}={})=>{ const {m,mesh,shade,pick,GEO,at,bg,PI}=H, CK=CN(H), L=[], T=[], Q=[], put=(A,mt)=>{ if(!A.length) return; const g=H.mesh(A,mt); g.position.set(SX,0,SZ); g.rotation.y=Math.PI/4; return g; }, B=(A,x0,x1,y0,y1,z0,z1,q)=>A.push([at(GEO(x1-x0,y1-y0,z1-z0),(x0+x1)/2,(y0+y1)/2,(z0+z1)/2),q]);
  const MU=[[132,38,30],[118,34,27],[144,44,34]], BY0=SH-6.2, BY1=SH-2.6;
  B(L,-1.6,1.6,0,.8,-1.4,1.4,[176,172,164]); const top=part>=1?BY0+.4:9;
  for(let y=.8;y<top;y+=1.2) B(L,-.5,.5,y+.03,Math.min(top,y+1.2)-.03,-.5,.5,shade(pick(MU),.06));
  if(part>=1){ B(L,-2.9,2.9,BY0,BY1,-.45,.45,DK); B(L,-2.95,2.95,BY0-.3,BY0,-.5,.5,BRS); B(L,-2.95,2.95,BY1,BY1+.3,-.5,.5,BRS); }
  if(part>=2){ for(let i=0;i<5;i++) for(let j=0;j<3;j++){ B(Q,-2.8+i*1.12+.03,-2.8+(i+1)*1.12-.03,BY0+.05+j*1.15+.03,BY0+.05+(j+1)*1.15-.03,.4,.48,shade([168,40,30],.05)); B(L,-2.8+i*1.12+.03,-2.8+(i+1)*1.12-.03,BY0+.05+j*1.15+.03,BY0+.05+(j+1)*1.15-.03,-.48,-.4,shade(pick(MU),.06)); }
    CK.letters(T,{ax:'z',bb:(A,a,b,c,d,e,f,q)=>B(A,a,b,c,d,e,f,q)},0,(BY0+BY1)/2,'宾馆',2.5,[246,214,120],{d0:.48,d1:.6});
    // chaser bulbs in three phases, each lit (chaseOn<p>) and dull (chaseOff<p>, hidden); the animation darkens one phase at a time
    const C={on:[[],[],[]],off:[[],[],[]]}, cb=(p,...a)=>{ B(C.on[p],...a,LT); B(C.off[p],...a,[118,104,82]); };
    for(let i=0;i<14;i++) cb(i%3,-2.8+i*.42,-2.65+i*.42,BY1+.32,BY1+.42,.3,.5);

    // bent arrow: shaft along the column, head pointing down to the office, a row of bulbs
    B(L,-2.4,-1.6,3.2,BY0-.6,.5,.8,[186,48,36]); B(L,-2.4,.5,BY0-1.4,BY0-.6,.5,.8,[186,48,36]); for(let k=0;k<4;k++) B(L,-2.0-(4-k)*.32,-2.0+(4-k)*.32,3.2-k*.35-.35,3.2-k*.35,.5,.8,[186,48,36]); for(let i=0;i<8;i++) cb((300-i)%3,-2.1,-1.9,4.0+i*.75,4.25+i*.75,.8,.86); [0,1,2].forEach(p=>{ const a=put(C.on[p],m.sign), b=put(C.off[p],m.any); a.name='chaseOn'+p; b.name='chaseOff'+p; b.visible=false; });
    B(L,.55,2.75,4.0,5.2,-.4,.4,DK); CK.letters(Q,{ax:'z',bb:(A,a,b,c,d,e,f,q)=>B(A,a,b,c,d,e,f,q)},1.65,4.6,'前台',.86,[246,226,170],{d0:.4,d1:.47}); B(L,1.55,1.75,.8,4.0,-.1,.1,DK); }
  if(part>=1) turned(H,SX,SZ,Math.PI/4,()=>part>=2?CK.tileroof(roofs(CK).cap):CK.roofframe(roofs(CK).cap));
  put(L); put(T,m.sign); put(Q,m.sign); if(part>=2) put([[at(GEO(5.8,.16,.12),0,BY0-.15,.52),[1,1,1]]],m.team);
};

registerBuilding({ id:'cn-shop-hotel', name:'Chinese Garden Hotel', role:'Hotel with galleries, pool and lobby · 4 × 4 tiles', dist:88, ty:8, seed:1201,
// the pylon's bulbs chase: along the top of the HOTEL board and down the arrow to the office, one in three dark at a time
anim:{ frames:12, fps:6, run(root,t){ const f=Math.round(t*12)%3; root.traverse(o=>{ const r=/^chase(On|Off)(\d)$/.exec(o.name); if(r){ const off=+r[2]===f; o.visible=r[1]==='On'?!off:off; } }); } },

build(H){
  const {m,bb,mesh,shade,trim,unit}=H, K=kit(H), F=faces(H);
  wingA(H); wingB(H); galleries(H); eave(H,'A'); eave(H,'B'); crown(H); const CK=CN(H);
  stair(H,AX1+GD-.9,AZ1,'z',AN-1); stair(H,BX1,BZ1+GD-.9,'x',BN-1);
  unit(-11.6,AE+1.2,-4.2,2.4,1.2,2.4,2); CK.solarheater(-10.8,AE+1.2,2.2,{n:3,w:2.1}); CK.solarheater(6.6,BE+1.2,-11,{n:3,w:2.0}); unit(2,BE+1.2,-12,2.2,1.0,2.2,1);
  { const L=[]; RA.forEach(z=>[-13.6,-7.6].forEach(x=>{ L.push([H.at(H.cy(.16,.16,.7,8),x,AE+1.5,z),[176,178,176]]); bb(L,x-.25,x+.25,AE+1.85,AE+1.95,z-.25,z+.25,DK); }));
    RB.forEach(x=>[-13.8].forEach(z=>{ L.push([H.at(H.cy(.16,.16,.7,8),x,BE+1.5,z),[176,178,176]]); bb(L,x-.25,x+.25,BE+1.85,BE+1.95,z-.25,z+.25,DK); }));
    bb(L,-12.6,-11.4,AE+1.15,AE+1.6,8.2,9.4,[200,200,196]); bb(L,-12.7,-11.3,AE+1.6,AE+1.7,8.1,9.5,DK); 
    mesh(L); }
  pool(H); lobby(H); pylon(H);
},

// 1: slabs, first block courses, pool dug, pallets of block, pylon footing
build1(H){
  const {m,bb,mesh,shade,pick,siteboard,block}=H, K=kit(H), F=faces(H), L=[];
  block(AX0,AX1+GD,AZ0,AZ1,0,.3,m.slab); block(AX1+GD,BX1,BZ0,BZ1+GD,0,.3,m.slab); K.tilesH(AX0,AX1+GD,AZ0,AZ1,.3,{w:2.3,d:1.5,h:.05}); K.tilesH(AX1+GD,BX1,BZ0,BZ1+GD,.3,{w:2.3,d:1.5,h:.05});
  K.course(F.AXp,BZ1+GD,AZ1,.3,1.5,{holes:RA.map(z=>[z-1.7,z-.3,0,9])}); K.course(F.AXn,AZ0,AZ1,.3,1.5); K.course(F.BZp,AX1+GD,BX1,.3,1.5,{holes:RB.map(x=>[x-1.7,x-.3,0,9])}); K.course(F.BZn,BX0,BX1,.3,1.5); K.course(F.AZp,AX0,AX1,.3,1.5); K.course(F.BXp,BZ0,BZ1,.3,1.5);
  { const [x0,x1,z0,z1]=PL; bb(L,x0-.6,x1+.6,0,.1,z0-.6,z1+.6,[96,84,70]); bb(L,x0,x1,.02,.12,z0,z1,[50,44,38]); for(let i=0;i<6;i++) bb(L,x1+1.2,x1+2.2,0,.3+i*.15,z0+i*1.5,z0+i*1.5+1.2,[120,104,86]); }
  for(let k=0;k<4;k++) for(let i=0;i<3;i++) bb(L,6+i*1.25,7.1+i*1.25,k*.42,k*.42+.4,-3,-1.8,shade(pick(CMU),.08)); for(let i=0;i<3;i++) bb(L,6+i*1.25,7.1+i*1.25,0,.12,-3.1,-1.7,[176,132,80]);
  { const g=H.mesh([[H.at(H.GEO(3.2,.8,2.8),0,.4,0),[150,150,146]]]); g.position.set(SX,0,SZ); g.rotation.y=Math.PI/4; }
  { const CK=CN(H); [[13.4,1.5],[13.4,3.7]].forEach(([x,z])=>{ bb(L,x-.95,x+.95,0,.18,z-.9,z+.9,[176,140,90]); for(let j=0;j<3;j++) for(let i=0;i<4;i++) bb(L,x-.9+i*.46,x-.48+i*.46,.18+j*.36,.51+j*.36,z-.85,z+.85,shade(pick(CK.GREY_TILE),.22)); }); }
  mesh(L); siteboard(9,6,0);
},
// 2: wing A two storeys of block, wing B one, gallery slabs and posts, pool shell poured, lobby A-frame rafters
build2(H){
  const {m,bb,mesh,shade,pick,siteboard,scaffold,block,bg}=H, K=kit(H), F=faces(H), L=[];
  block(AX1+GD,BX1,BZ1,BZ1+GD,0,.3,m.slab);
  wingA(H,{upto:2,rooms:0}); wingB(H,{upto:1,rooms:0}); galleries(H,{floorsA:3,floorsB:1,rails:0});
  H.block(AX0+.1,AX1-.1,AZ0+.1,AZ1-.1,2*FL,2*FL+.12,m.deck); H.block(BX0,BX1-.1,BZ0+.1,BZ1-.1,FL,FL+.12,m.deck);
  [AX0,AX1].forEach(x=>[AZ0,AZ1].forEach(z=>bb(L,x-.2,x+.2,2*FL,AE,z-.2,z+.2,[168,84,52]))); bb(L,AX0,AX1,AE-.3,AE,AZ1-.2,AZ1+.2,[168,84,52]); bb(L,AX0,AX1,AE-.3,AE,AZ0-.2,AZ0+.2,[168,84,52]);
  scaffold(F.AZp,AX0,AX1,AE-.5,.4);
  { const [x0,x1,z0,z1]=PL; bb(L,x0-.4,x1+.4,0,.25,z0-.4,z1+.4,[190,188,182]); bb(L,x0,x1,.02,.27,z0,z1,[150,150,146]); }
  // roof carpentry: eave frames on the wings, the lobby hall on its columns
  const CK=CN(H), RF=roofs(CK); CK.roofframe({...RF.A,deck:0}); [AX1,BX1].forEach(x=>bb(L,x-.2,x+.2,x===BX1?FL:2*FL,BE,BZ0,BZ0+.4,[168,84,52])); bb(L,BX1-.2,BX1+.2,FL,BE,BZ1+GD-.4,BZ1+GD,[168,84,52]); bb(L,AX1,BX1,BE-.3,BE,BZ0,BZ0+.3,[168,84,52]); CK.roofframe({...RF.B,deck:0});
  bb(L,LX0,LX1,0,.3,LZ0,LZ1,[176,172,164]); { const r=RF.lobby; CK.pillars([[r.x1-.1,r.z1-.1],[r.x1-.1,r.z0+.1],[r.x0+.1,r.z1-.1],[r.x0+.1,r.z0+.1],[r.x1-.05,(r.z0+r.z1)/2]],.3,r.y-.05,.24); CK.roofframe(r); }
  pylon(H,{part:0});
  mesh(L); siteboard(9,6,0);
},
// 3: wings up to the roof, mansard part shingled, top gallery rails missing, lobby half roofed, pool tiled but dry
build3(H){
  const {m,bb,mesh,shade,pick,siteboard,scaffold,bg}=H, K=kit(H), F=faces(H), L=[];
  wingA(H,{rooms:2}); wingB(H); galleries(H,{rails:2});
  { const y=2*FL; RA.forEach(z=>{ F.AXp.bx(z-1.7,z+1.8,y+.05,y+2.5,-.05,.05,m.black); }); }
  eave(H,'A',.5); eave(H,'B'); crown(H,{part:.5});
  scaffold(F.AXp,BZ1+GD+.5,AZ1-.5,AE-.4,GD+.3); stair(H,BX1,BZ1+GD-.9,'x',BN-1);
  pool(H,{water:0}); lobby(H,{roofed:.45,gable:0});
  pylon(H,{part:1});
  mesh(L); siteboard(6.6,6,0); clean(H);
},
// 1: fire through the wings: top floor and mansard gone, gallery slabs dropped at one end, lobby roof fallen in, sign bent
destroyed1(H){
  const {m,bb,mesh,shade,pick,at,GEO,bg,broken,rubble,scorch,BURNT,trim,PI}=H, CK=CN(H), RF=roofs(CK), K=kit(H), F=faces(H), L=[];
  scorch(AX0,LX1,AZ0,AZ1+2);
  broken(F.AXp,BZ1+GD,AZ1,s=>s>4?4.6:7.4-Math.abs(s+1)*.2); broken(K.flip(H.face('x',AX0+.45)),AZ0,AZ1,s=>8.2-Math.abs(s)*.15); broken(F.AZp,AX0,AX1,s=>5.6); broken(K.flip(H.face('z',AZ0+.45)),AX0,BX1,s=>s<AX1?7.0:5.2);
  broken(F.BZp,AX1+GD,BX1,s=>s>4?2.6:4.4); broken(F.BXp,BZ0,BZ1,s=>3.4);
  trim(F.AZp,AX0+.3,AX1-.3,4.6,.3);
  rubble(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,2.6,160,{ember:.08}); rubble(AX1,BX1-.3,BZ0+.3,BZ1-.3,1.8,90);
  CK.brokenroof({...RF.A,z0:-15.4,z1:-2,y:6.4,h:1.1,sag:.7,keep:.5,drop:6}); CK.brokenroof({...RF.A,x1:-7,z0:0,z1:11.4,y:4.4,h:1.1,sag:.9,keep:.5,drop:4}); CK.brokenroof({...RF.B,x0:-4,x1:10.4,z0:-15.4,y:3.9,h:1.0,sag:.7,keep:.45,drop:3.6}); CK.brokenroof({...RF.crown,x0:-14.4,x1:-9.4,z0:-14,z1:-9,y:7.4,h:2.4,sag:.8,keep:.6,drop:7}); CK.tilefall(AX1+GD,BX1,BZ1+GD,-2,60,CK.GREY_TILE);
  // the first-floor gallery still stands at the far end and hangs down to the court at the near end
  { const gx0=AX1,gx1=AX1+GD,y=FL; bb(L,gx0,gx1,y-.25,y,BZ1,2,[110,106,100]); for(let z=BZ1+GD;z<=2;z+=4) bb(L,gx1-.14,gx1+.06,.3,y,z-.12,z+.12,[90,86,82]);
    const g=GEO(GD,.25,10.5); g.rotateX(-.3); g.translate((gx0+gx1)/2,y-1.5,7.2); L.push([g,[100,96,90]]); for(let i=0;i<14;i++){ const p=GEO(.05,1.0,.05); p.translate(gx1-.06,.5,-5.2+i*.75); p.rotateX(-.3); p.translate(0,y-1.4,7.2); L.push([p,[86,84,80]]); } }
  { const gy=FL; bb(L,AX1+GD,BX1-4,gy-.25,gy,BZ1,BZ1+GD,[110,106,100]); }
  // lobby: stone walls, A-frame roof slid down into a heap of shingles
  { const xc=(LX0+LX1)/2; [[H.face('x',LX1),LZ0,LZ1],[K.flip(H.face('x',LX0)),LZ0,LZ1]].forEach(([G,a,b])=>K.field(G,a,b,0,2.0,{cols:FIELD.map(c=>c.map(v=>v*.6))})); bb(L,LX0+.3,LX1-.3,0,LW+.3,LZ0,LZ1,[46,42,40]);
    CK.brokenroof({...RF.lobby,y:2.0,h:3.6,sag:1.1,keep:.6,drop:1.9}); CK.pillars([[RF.lobby.x1-.1,RF.lobby.z1-.1]],0,3.2,.24); CK.tilefall(LX0,LX1,LZ1,LZ1+2,30,CK.GREY_TILE); }
  { const [x0,x1,z0,z1]=PL; [[x0-.4,x1+.4,z0-.4,z0],[x0-.4,x1+.4,z1,z1+.4],[x0-.4,x0,z0,z1],[x1,x1+.4,z0,z1]].forEach(([a,b,c,d])=>bb(L,a,b,0,.25,c,d,[150,146,138])); bb(L,x0,x1,0,.06,z0,z1,[70,80,78]); rubble(x0,x1,z0,z1,.6,26); }
  // pylon bent over at mid-height, star on the ground
  { const Q=[],B=(x0,x1,y0,y1,z0,z1,q)=>Q.push([at(GEO(x1-x0,y1-y0,z1-z0),(x0+x1)/2,(y0+y1)/2,(z0+z1)/2),q]); B(-1.6,1.6,0,.8,-1.4,1.4,[120,116,110]); B(-.5,.5,.8,9.5,-.5,.5,[96,38,30]);
    const g=GEO(1.0,7,1.0); g.translate(0,3.5,0); g.rotateZ(1.05); g.translate(0,9.3,0); Q.push([g,[96,38,30]]); const b=GEO(2.6,6,.4); b.translate(0,3.3,.75); b.rotateZ(1.05); b.translate(0,9.3,0); Q.push([b,[60,56,52]]);
    for(let k=0;k<5;k++) Q.push([at(GEO(.3,1.8,.2),-4.0+Math.sin(k)*.6,.3,-1.2+Math.cos(k)*.6,PI/2,0,k*1.2),[120,100,60]]); const g2=H.mesh(Q); g2.position.set(SX,0,SZ); g2.rotation.y=Math.PI/4; }
  mesh(L);
},
// 2: low heap: the empty pool basin and the stumps of the gallery posts and the pylon show what it was
destroyed2(H){
  const {m,bb,mesh,shade,pick,at,GEO,broken,rubble,scorch,BURNT}=H, CK=CN(H), RF=roofs(CK), K=kit(H), F=faces(H), L=[]; CK.tilefall(AX0,AX1+GD,AZ0,AZ1,130,CK.GREY_TILE,1.5); CK.tilefall(AX1+GD,BX1,BZ0,BZ1+GD,60,CK.GREY_TILE,1.0); CK.brokenroof({...RF.lobby,x0:9.4,x1:14.4,z0:5,z1:11,y:1.0,h:2.2,sag:.9,keep:.6,drop:.9});
  scorch(AX0,LX1,AZ0,AZ1+2);
  broken(K.flip(H.face('x',AX0+.5)),AZ0,AZ1,s=>2.0); broken(K.flip(H.face('z',AZ0+.5)),AX0,BX1,s=>1.6); broken(F.AXp,BZ1+GD,AZ1,s=>1.2); broken(F.BZp,AX1+GD,BX1,s=>.9);
  rubble(AX0+.2,AX1+GD,AZ0+.2,AZ1-.2,2.0,220); rubble(AX1+GD,BX1-.2,BZ0+.2,BZ1+GD,1.4,110); rubble(LX0,LX1,LZ0,LZ1,1.2,70,{cols:[...BURNT,[92,74,62]]});
  for(let z=BZ1+GD;z<=AZ1;z+=4) bb(L,AX1+GD-.14,AX1+GD+.06,0,.8+(z%3+3)%3*.3,z-.12,z+.12,[90,86,82]);
  { const [x0,x1,z0,z1]=PL; [[x0-.4,x1+.4,z0-.4,z0],[x0-.4,x1+.4,z1,z1+.4],[x0-.4,x0,z0,z1],[x1,x1+.4,z0,z1]].forEach(([a,b,c,d])=>bb(L,a,b,0,.25,c,d,[150,146,138])); bb(L,x0,x1,0,.06,z0,z1,[60,68,66]); rubble(x0,x1,z0,z1,.5,20); }
  { const Q=[]; Q.push([at(GEO(3.2,.8,2.8),0,.4,0),[120,116,110]],[at(GEO(1,2.4,1),0,2.0,0),[96,38,30]],[at(GEO(5,.5,2.6),-3.0,.3,-1.0,0,.2,0),[60,56,52]]); const g=H.mesh(Q); g.position.set(SX,0,SZ); g.rotation.y=Math.PI/4; }
  mesh(L);
}});
}
