// Japanese gate (jp-gate, jp-gate-open) and gate in the light wall (jp-wall-gate, jp-wall-gate-open), 1 × 6 tiles: the same plan as `gate`.
// Kept: every model runs along Z from -14.4 to +14.4 with flush ends inside one tile of depth; the opening is exactly the middle four tiles (|z| < 9.6);
// the two end tiles are solid; heavy sliding leaves that run back into the piers when open; a structure across the opening; signal lamps; a flat apron;
// both faces alike.
// Japanese: a castle bridge gate: two leaning granite piers with a long white gallery across them under a silver tiled roof with an undulating gable and
// golden fish; the leaves are dark timber with iron straps. The light gate stands between white piers with tiled caps, its leaves are timber lattice.
{
const GL=14.4, OP=9.6, LL=9.6, LS=4.4, LY0=.42, LY1=5.9;    // half length, half opening, leaf length shut and run back, leaf bottom and top
const SY=6.2, GY=6.85, GE=9.75, GX=1.42;                     // gallery: top of the stone, floor, eave, half depth
const JZ1=12, JX=1.45, JH=6.6;                               // light gate: jamb pier 9.6 to 12, half depth, eave
const LIGHT={hb:1.15,ht:.62,y1:1.3,wt:.42,y2:4.75,rh:.5,ew:.95};   // light wall section (foot, white wall, coping), see `wall`
// ---- castle wall parts: THE SAME TEXT STANDS IN reinforced.js AND gate.js, change both together (metres) ----
// h: {hb half width at the foot, ht at the top of the stone, y1 top of the stone, wt half thickness of the white wall, y2 its top, rh ridge height above it, ew half width of the eave}
const HEAVY={hb:2.3,ht:1.45,y1:4.3,wt:.85,y2:6.1,rh:.85,ew:1.5};
const parts=H=>{ const C=JP(H), {THREE,m,bb,bg,at,GEO,shade,pick,PI,mesh,add,merge}=H, s={c:[],t:[],k:[],g:[]};
  const quad=(L,P,o,q)=>{ const g=new THREE.BufferGeometry(),c=[0,1,2].map(i=>(P[0][i]+P[1][i]+P[2][i]+P[3][i])/4),F=P.map(p=>[p[0]+o[0]*o[3],p[1]+o[1]*o[3],p[2]]),v=[],f=(a,b,d,r)=>{ const u=b.map((x,i)=>x-a[i]),w=d.map((x,i)=>x-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]]; n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0?v.push(...a,...d,...b):v.push(...a,...b,...d); }; f(F[0],F[1],F[2],o); f(F[0],F[2],F[3],o); for(let i=0;i<4;i++){ const j=(i+1)%4,r=[0,1,2].map(k=>(F[i][k]+F[j][k])/2-c[k]); f(P[i],P[j],F[j],r); f(P[i],F[j],F[i],r); } g.setAttribute('position',new THREE.Float32BufferAttribute(v,3)); g.computeVertexNormals(); L.push([g,q]); };
  // leaning faces of fitted stones along z on both sides; the joints wander inside the run and are square at its ends
  const stone=(z0,z1,h)=>{ const hw=y=>h.ht+(h.hb-h.ht)*Math.pow(1-y/h.y1,1.35), nr=Math.max(1,Math.round(h.y1/1.0)), nc=Math.max(1,Math.round((z1-z0)/1.2)), e=.16; for(const sd of [1,-1]) for(let j=0;j<nr;j++){ const od=j%2, n=nc+(od?1:0), Z=i=>i<=0?z0:i>=n?z1:z0+(i-(od?.5:0))*(z1-z0)/nc, zz=(i,t)=>i<=0||i>=n?Z(i):Z(i)+.17*Math.sin(i*4.1+j*2.7+t*2.2+sd), yy=(jj,i)=>jj<=0?0:jj>=nr?h.y1:jj*h.y1/nr+(i<=0||i>=n?0:.12*Math.sin(i*5.3+jj*3.1+sd));
      for(let i=0;i<n;i++){ const p=.03, a=[zz(i,0)+(i?p:0),zz(i+1,0)-(i<n-1?p:0),zz(i+1,1)-(i<n-1?p:0),zz(i,1)+(i?p:0)], y=[yy(j,i)+p*(j>0),yy(j,i+1)+p*(j>0),yy(j+1,i+1)-p,yy(j+1,i)-p]; quad(s.c,a.map((z,k)=>[sd*(hw(y[k])-e),y[k],z]),[sd,.18,0,e-.05+.09*Math.abs(Math.sin(i*2.3+j*1.7))],shade(pick(C.ISHI),.16)); } }
    { const g=new THREE.ExtrudeGeometry(new THREE.Shape([[-hw(0)+e,0],[hw(0)-e,0],[hw(h.y1*.4)-e,h.y1*.4],[h.ht-e,h.y1],[-h.ht+e,h.y1],[-hw(h.y1*.4)+e,h.y1*.4]].map(p=>new THREE.Vector2(...p))),{depth:z1-z0-.12,bevelEnabled:false}); g.translate(0,0,z0+.06); s.c.push([g,[58,56,52]]); }
    for(const [z,o] of [[z0,1],[z1,-1]]) for(let j=0;j<nr;j++){ const a=j*h.y1/nr,b=(j+1)*h.y1/nr,w=hw(b)-e; for(let i=0;i<3;i++) bb(s.c,-w+i*w*2/3+.03,-w+(i+1)*w*2/3-.03,a+.03,b-.03,Math.min(z,z+o*.06),Math.max(z,z+o*.06),shade(pick(C.ISHI),.14)); } };
  // white loopholed parapet with a tiled coping, both faces alike, ends flush
  const white=(z0,z1,h,{holes=1,ends=1}={})=>{ const n=Math.max(1,Math.round((z1-z0)/1.2)),w=(z1-z0)/n; bb(s.c,-h.wt+.06,h.wt-.06,h.y1,h.y2+h.rh*.4,z0+.05,z1-.05,[60,58,56]); for(const sd of [1,-1]){ const B=(l,a,b,y0,y1,p,q,c)=>bb(l,sd>0?a:-b,sd>0?b:-a,y0,y1,p,q,c), x=h.wt; for(let i=0;i<n;i++){ const a=z0+i*w,c=a+w/2; B(s.c,x-.08,x+.02,h.y1,h.y2,a+(i?.015:0),a+w-(i<n-1?.015:0),shade(pick(C.PLASTER),.07)); if(holes){ const r=i%2; B(s.c,x+.02,x+.07,h.y1+.62,h.y1+1.16,c-(r?.2:.13),c+(r?.2:.13),[28,28,30]); B(s.c,x+.02,x+.12,h.y1+1.16,h.y1+1.24,c-.27,c+.27,C.WHT); B(s.c,x+.02,x+.12,h.y1+.54,h.y1+.62,c-.27,c+.27,C.WHT); } }
      B(s.c,x-.05,x+.14,h.y1,h.y1+.2,z0,z1,shade(C.POST,.1)); B(s.c,x-.05,h.ew-.12,h.y2-.1,h.y2+.02,z0,z1,C.WHT); B(s.t,h.ew-.16,h.ew-.06,h.y2-.2,h.y2+.02,z0+.03,z1-.03);
      const k=Math.max(2,Math.round((z1-z0)/.6)),e=(z1-z0)/k,A=Math.atan2(h.rh,h.ew),l=Math.hypot(h.rh,h.ew)/3; for(let j=0;j<3;j++) for(let i=0;i<k;i++){ const f=(j+.5)/3; s.c.push([at(GEO(l+.12,.13,e-.04),sd*h.ew*(1-f),h.y2+.1+h.rh*f,z0+(i+.5)*e,0,0,-sd*(A-.09)),shade(pick(C.KAWARA),.16)]); if(i<k) s.c.push([at(GEO(l+.14,.12,.13),sd*h.ew*(1-f),h.y2+.2+h.rh*f,z0+(i+.5)*e+(i<k-1?e/2:0)-(i<k-1?0:.0),0,0,-sd*(A-.09)),shade(C.KAWARA[1],.12)]); } }
    const y=h.y2+h.rh; bb(s.c,-.26,.26,y+.05,y+.24,z0,z1,C.KAWARA[0]); bb(s.c,-.3,.3,y+.13,y+.18,z0,z1,C.WHT); bb(s.c,-.17,.17,y+.24,y+.42,z0,z1,C.KAWARA[1]);
    if(ends) for(const [z,o] of [[z0,1],[z1,-1]]) for(let j=0;j<2;j++) bb(s.c,-h.wt,h.wt,h.y1+j*(h.y2-h.y1)/2+.02,h.y1+(j+1)*(h.y2-h.y1)/2-.02,Math.min(z,z+o*.06),Math.max(z,z+o*.06),shade(C.PLASTER[0],.06)); };
  const mast=(z,y,h,x=0)=>{ const DK=[52,58,62]; s.c.push([bg([x,y,z],[x,y+h,z],.09,.07,8),DK]); bb(s.c,x-.62,x+.62,y+h-.08,y+h+.04,z-.06,z+.06,DK); for(const sd of [1,-1]){ bb(s.c,x+sd*.5-.18,x+sd*.5+.18,y+h-.36,y+h-.08,z-.24,z+.24,DK); s.g.push([at(GEO(.05,.22,.4),x+sd*.69,y+h-.24,z,0,0,sd*.5),[255,226,160]]); } };
  const flush=()=>{ if(s.c.length) mesh(s.c); if(s.t.length) mesh(s.t,m.team); if(s.k.length) mesh(s.k,m.black); if(s.g.length) mesh(s.g,m.sign); };
  return {C,s,stone,white,mast,flush}; };
// ---- end of the shared text ----

// everything both gates share: apron, a leaf, signal lamps
const bits=(H,P)=>{ const {C,s}=P, {bb,at,shade,pick,THREE,PI}=H;
  const B=(l,sz,x0,x1,y0,y1,z0,z1,q)=>bb(l,x0,x1,y0,y1,Math.min(sz*z0,sz*z1),Math.max(sz*z0,sz*z1),q), B2=(l,sz,x0,x1,y0,y1,z0,z1,q)=>{ B(l,sz,x0,x1,y0,y1,z0,z1,q); B(l,sz,-x1,-x0,y0,y1,z0,z1,q); };
  const IR=[62,64,66];
  return { B, B2,
    apron(){ for(let i=0;i<14;i++) for(let j=0;j<3;j++) for(const x of [-1,1]){ const w=2*OP/14, a=x>0?.12+j*.68:-.12-(j+1)*.68; bb(s.c,a+.02,a+.66,0,.1,-OP+i*w+.03,-OP+(i+1)*w-.03,shade(pick(C.ISHI),.12)); } bb(s.c,-.1,.1,0,.12,-OP,OP,IR); },
    // sliding leaf of heavy planks with iron straps and studs, thin team strip under the top rail
    leaf(sz,a,len){ const b=a+len, n=Math.round(len/.48), w=len/n; for(let i=0;i<n;i++) B(s.c,sz,-.17,.17,LY0,LY1-.1,a+i*w+.015,a+(i+1)*w-.015,shade([104,72,48],.2)); for(const [y,h] of [[LY0,.34],[2.1,.26],[3.85,.26],[LY1-.36,.36]]) B2(s.c,sz,.17,.25,y,y+h,a+.02,b-.02,IR); for(const z of [a,b-.24]) B2(s.c,sz,.17,.27,LY0,LY1,z+.02,z+.22,IR); for(let i=0;i<n;i++) for(const y of [.59,2.23,3.98,LY1-.18]) B2(s.c,sz,.25,.32,y-.08,y+.08,a+(i+.5)*w-.08,a+(i+.5)*w+.08,[150,152,150]); B2(s.t,sz,.17,.24,LY1-.62,LY1-.46,a+.3,b-.3); for(const z of [a+.7,b-.7]) s.c.push([at(new THREE.CylinderGeometry(.2,.2,.18,12),0,.3,sz*z,0,0,PI/2),[40,42,44]]); },
    // lattice leaf of the light gate
    lattice(sz,a,len,side){ const x=side*.17,b=a+len,n=Math.round(len/.34); for(const [y,h] of [[LY0,.5],[2.3,.2],[4.35,.24]]) B(s.c,sz,x-.09,x+.09,y,y+h,a,b,shade(C.POST,.08)); for(const z of [a,b-.2]) B(s.c,sz,x-.1,x+.1,LY0,4.6,z,z+.2,shade(C.POST,.08)); for(let i=1;i<n;i++){ const z=a+i*len/n; B(s.c,sz,x-.055,x+.055,LY0+.5,4.35,z-.07,z+.07,shade(pick(C.SUGI),.16)); } for(const y of [LY0+.12,4.42]) for(const z of [a+.3,b-.5]) B(s.c,sz,x-.13,x+.13,y,y+.14,z-.1,z+.3,IR); B(s.t,sz,x-.11,x+.11,4.62,4.72,a+.1,b-.1); for(const z of [a+.5,b-.5]) s.c.push([at(new THREE.CylinderGeometry(.16,.16,.14,12),x,.26,sz*z,0,0,PI/2),[40,42,44]]); },
    // signal lamps on the pier beside the slot, dark slot with its guides
    slot(sz,open,xs,top){ B(s.k,sz,-.36,.36,.1,top,OP-.04,OP+.03); for(const x of [-.46,.46]) B(s.c,sz,x-.1,x+.1,.05,top+.15,OP-.1,OP+.04,shade(C.POST,.1)); B(s.c,sz,-.56,.56,top,top+.24,OP-.12,OP+.04,shade(C.POST,.1)); for(const x of [-xs,xs]){ B(s.c,sz,x-.2,x+.2,3.0,3.95,OP-.28,OP-.02,[44,48,52]); B(s.g,sz,x-.12,x+.12,3.56,3.8,OP-.32,OP-.26,open?[60,60,56]:[230,40,28]); B(s.g,sz,x-.12,x+.12,3.14,3.38,OP-.32,OP-.26,open?[60,230,90]:[52,60,56]); } } }; };

const gateModel=(H,open)=>{ const P=parts(H), {C,s}=P, {flip}=C, K=bits(H,P), {face,bb,shade,pick,block,m}=H, G={hb:2.17,ht:1.62,y1:SY};
  K.apron();
  for(const sz of [1,-1]){ P.stone(sz>0?OP:-GL,sz>0?GL:-OP,G); K.slot(sz,open,1.15,LY1+.1); open?K.leaf(sz,OP+.12,LS):K.leaf(sz,0,LL); for(const x of [-1,1]) for(let i=0;i<5;i++) K.B(s.c,sz,x>0?1.62:-2.02,x>0?2.02:-1.62,.1+i*.44,.1+(i+1)*.44-.02,OP-.1,OP-.01,i%2?[26,24,22]:[226,170,38]);
    const z0=OP+.25,z1=GL-.72; K.B(s.c,sz,-GX-.1,GX+.1,SY,GY,OP-.35,GL-.1,shade(C.POST,.1)); }
  // the gallery: beams under the floor, black boards, white wall with barred windows, tiled roof with a bow over the gate
  const Z=13.45, o={x0:-GX,x1:GX,z0:-Z,z1:Z}; for(const x of [-1.25,0,1.25]) bb(s.c,x-.2,x+.2,GY-.55,GY,-OP,OP,shade(C.POST,.1)); for(let i=0;i<13;i++){ const z=-9+i*1.5; bb(s.c,-GX-.25,GX+.25,GY-.2,GY+.02,z-.14,z+.14,shade(C.POST,.12)); }
  block(o.x0+.05,o.x1-.05,o.z0+.05,o.z1-.05,GY,GE,m.black);
  [face('x',GX),flip(face('x',-GX))].forEach(F=>{ const S=[-12.4,-10.6,-7.6,-5.1,5.1,7.6,10.6,12.4]; C.castlewall(F,-Z,Z,GY,GE,{boards:.3,win:0,holes:C.slits(F,S,8.45,{w:1.15,h:.8})}); C.karahafu(F,-3.6,3.6,GE-.3,1.75,{d:.45,back:1.2,k:.78,front:'white',band:0}); [-3.3,3.3].forEach(z=>F.bb(s.c,z-.16,z+.16,GY,GE-.2,0,.4,shade(C.POST,.1))); const h=C.koshi(F,-2.2,2.2,GY+.9,GY+2.0,{step:.42,warm:.8}); });
  [face('z',Z),flip(face('z',-Z))].forEach(F=>C.castlewall(F,-GX,GX,GY,GE,{boards:.3,win:0,holes:C.slits(F,[0],8.45,{w:1,h:.8})}));
  C.tileroof({...o,y:GE,h:2.35,over:.62,kind:'irimoya',ax:'z',gable:'white',gold:.8,tw:.72,th:.62});
  P.flush(); };

registerBuilding({ id:'jp-gate', name:'Japanese Castle Gate', role:'Lets friendly units through the wall · 1 × 6 tiles', dist:46, ty:4.6, seed:46,
build(H){ gateModel(H,false); }});
registerBuilding({ id:'jp-gate-open', name:'Japanese Castle Gate (open)', role:'Gate with the leaves run back into the piers · 1 × 6 tiles', dist:46, ty:4.6, seed:46,
build(H){ gateModel(H,true); }});

// light gate: white piers on granite with tiled caps, telescopic lattice leaves, a piece of the light wall to the tile edge
const wallGateModel=(H,open)=>{ const P=parts(H), {C,s}=P, {flip}=C, K=bits(H,P), {face,shade,block,m}=H;
  K.apron(); for(const sz of [1,-1]){ const zz=(a,b)=>sz>0?[a,b]:[-b,-a], [z0,z1]=zz(OP+.12,JZ1), o={x0:-JX,x1:JX,z0,z1};
    P.white(...zz(JZ1,GL),LIGHT); P.stone(...zz(JZ1,GL),LIGHT); P.stone(...zz(OP,JZ1),{hb:1.9,ht:JX+.12,y1:1.7}); block(-JX+.05,JX-.05,z0+.05,z1-.05,1.6,JH,m.black);
    [face('x',JX),flip(face('x',-JX))].forEach(F=>C.castlewall(F,z0,z1,1.7,JH,{boards:.3,win:0,holes:C.slits(F,[(z0+z1)/2],4.5,{w:1.1,h:1})})); [face('z',z1),flip(face('z',z0))].forEach(F=>C.castlewall(F,-JX,JX,1.7,JH,{boards:.3,win:0}));
    C.tileroof({...o,y:JH,h:1.15,over:.42,kind:'hip',tw:.56,th:.5,rs:.5}); K.slot(sz,open,.95,4.95); K.B(s.c,sz,-.1,.1,4.95,5.1,OP-.3,OP,[60,62,64]);
    if(open){ K.lattice(sz,OP+.05,2.2,1); K.lattice(sz,OP+.05,2.2,-1); } else { K.lattice(sz,.03,5,sz); K.lattice(sz,4.7,5,-sz); } }
  P.flush(); };

registerBuilding({ id:'jp-wall-gate', name:'Japanese Gate in a White Wall', role:'Gate set in a light wall run · 1 × 6 tiles', dist:48, ty:3.8, seed:54,
build(H){ wallGateModel(H,false); }});
registerBuilding({ id:'jp-wall-gate-open', name:'Japanese Gate in a White Wall (open)', role:'Light gate with the leaves run back into the piers · 1 × 6 tiles', dist:48, ty:3.8, seed:54,
build(H){ wallGateModel(H,true); }});
}
