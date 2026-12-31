// Japanese 1960s house (jp-home-midcentury), 2 × 2 tiles: the same plan as `home-midcentury`.
// Kept: the long low house under a butterfly roof whose V faces the sunny front, wide glass with glass up to the roof line, the flat bedroom wing and
// the open carport on +Z, the screen of pierced blocks at the door, one upright slab that cuts through the roof.
// Japanese: white ceramic tile and brown cedar, a slab in brown tile, the thin dark roof over a silver tiled lower eave, sliding aluminium windows, cream pierced blocks, a
// cream water tank, white air conditioners, bedding on a frosted balcony rail, a concrete utility pole with its transformer.
{
const X0=-5.8, X1=3.9, Z0=-7.8, Z1=3.8, FL=.4, ZC=-2, YV=5.7, KR=.3, OV=1.0;   // main block, floor, valley line, valley height, roof slope, overhang
const WX0=-5.8, WX1=-1.2, WZ1=10.6, WE=4.4, CX1=4.6, CY=3.5;                    // bedroom wing, carport
const SX=[-2.2,5.6], SZ=[-6.6,-5.6], ST=9.4;                                    // upright slab
const roofY=z=>YV+Math.abs(z-ZC)*KR;

registerBuilding({ id:'jp-home-midcentury', name:'Japanese 1960s House', role:'White-tiled house with a butterfly roof and carport · 2 × 2 tiles', dist:52, ty:3.8, seed:987,

build(H){
  const C=JP(H), {flip}=C, {m,at,bg,bb,bx,shade,pick,face,mesh,block,GEO}=H, L=[], FX=face('x',X1), FZ=face('z',Z1), BK=flip(face('x',X0)), BN=flip(face('z',Z0));
  bx(X0-.2,CX1+.2,0,FL,Z0-.2,WZ1+.3,m.slab); { const S=[]; for(let z=4;z<WZ1;z+=1.15) for(let x=WX1;x<CX1;x+=1.15) bb(S,x+.02,Math.min(CX1+.2,x+1.15)-.02,FL,FL+.05,z+.02,Math.min(WZ1+.3,z+1.15)-.02,shade(pick(C.CONCJ),.1)); mesh(S); }
  // ---------- main block: cedar and glass to the street, white tile elsewhere ----------
  { const g=H.extrude([[Z0+.1,FL],[Z1-.1,FL],[Z1-.1,roofY(Z1)-.1],[ZC,YV-.1],[Z0+.1,roofY(Z0)-.1]],X1-X0-.2,m.black,0,H.root,0); g.rotation.y=-Math.PI/2; g.position.x=(X0+X1)/2; }
  { const up=z=>roofY(z)-.05, hs=[...C.mado(FX,[-4.0,-1.3],[2.05],2.5,2.8,{warm:.3}),C.koshi(FX,1.0,2.6,.5,3.1,{step:.34,warm:.8}),...C.mado(FX,[-6.6,-3.6,-.4,2.4],[4.95],1.9,1.0,{warm:.3})]; C.wall(FX,Z0,Z1,FL,3.75,'sugi',{holes:hs}); C.wall(FX,Z0,Z1,3.75,9,'tile',{holes:hs,top:up}); C.wall(BK,Z0,Z1,FL,9,'tile',{top:up,holes:C.mado(BK,[-5.6,-2,1.6],[2.2],2.0,1.8)}); C.wall(BN,X0,X1,FL,roofY(Z0)-.05,'tile',{holes:C.mado(BN,[-4,2.6],[2.4],1.6,1.4)}); C.wall(FZ,X0,X1,FL,roofY(Z1)-.05,'tile',{holes:C.mado(FZ,[-3.6,-.9,1.8],[5.95],2.0,.9,{warm:.4})}); C.acwall(BK,[-3.8],[4.3]); }
  C.hisashi(FX,-5.4,Z1+.1,4.15,1.45,{h:.75,tw:.62,th:.56,band:0}); C.hisashi(FX,Z0-.1,-6.7,4.15,1.45,{h:.75,tw:.62,th:.56,band:0});
  // ---------- butterfly roof: two thin dark planes of small sheets, white edge, team strip on the front ----------
  { const xa=X0-OV, xb=X1+OV, zA=Z0-OV, zB=Z1+OV, a=Math.atan(KR), T=[]; [[zA,ZC,-1],[ZC,zB,1]].forEach(([p,q,s])=>{ const n=Math.round((q-p)/1.0), w=(q-p)/n, k=9, u=(xb-xa)/k; for(let i=0;i<n;i++) for(let j=0;j<k;j++){ const z=p+(i+.5)*w; L.push([at(GEO(u-.05,.14,w/Math.cos(a)+.06),xa+(j+.5)*u,roofY(z)+.16+(j%2)*.02,z,-s*a,0,0),shade(pick(C.DARKP),.14)]); if(j%1===0&&i%1===0&&j<k) L.push([at(GEO(.08,.14,w/Math.cos(a)),xa+j*u,roofY(z)+.26,z,-s*a,0,0),shade(C.DARKP[2],.1)]); }
      [xa,xb].forEach(x=>{ for(let i=0;i<n;i++){ const z=p+(i+.5)*w; L.push([at(GEO(.16,.36,w/Math.cos(a)-.03),x,roofY(z)+.08,z,-s*a,0,0),C.WHT]); if(x===xb) T.push(at(GEO(.08,.15,w/Math.cos(a)-.14),x+.11,roofY(z)+.06,z,-s*a,0,0)); } }); }); [zA,zB].forEach(z=>bb(L,xa,xb,roofY(z)-.1,roofY(z)+.32,z-.1,z+.1,C.WHT)); H.add(H.merge(T),m.team);
    for(let z=Z0+.5;z<Z1;z+=1.6) bb(L,X1,xb-.15,roofY(z)-.36,roofY(z)-.02,z-.1,z+.1,shade(C.POST,.1)); bb(L,xa,xb,YV+.2,YV+.34,ZC-.25,ZC+.25,[150,156,156]); }
  // ---------- upright slab in brown tile with the bath flue, water tank on the wing ----------
  { const [a,b]=SX,[z0,z1]=SZ,o={x0:a,x1:b,z0,z1}; C.wallbox(o,0,ST,'tilebrown',{}); bb(L,a-.1,b+.1,ST,ST+.16,z0-.1,z1+.1,C.WHT); H.trim(face('z',z1),a,b,ST-.35,.24); H.trim(face('x',b),z0,z1,ST-.35,.24); L.push([at(H.cy(.2,.2,1.0,10),-1.2,ST+.6,-6.1),[176,182,184]],[at(H.cy(.36,.36,.12,10),-1.2,ST+1.1,-6.1),[150,156,158]]); }
  // ---------- pierced block screen in cream ----------
  { const x=X1+1.75, F=face('x',x), z0=.6, z1=3.6; F.bx(z0,z1,FL,2.7,-.12,-.08,m.black); for(let i=0;i<7;i++) for(let j=0;j<5;j++){ const a=z0+i*(z1-z0)/7, y=FL+j*.46, q=shade(pick(C.TILEC),.08), w=(z1-z0)/7; F.bb(L,a+.02,a+w-.02,y+.02,y+.1,-.24,.02,q); F.bb(L,a+.02,a+w-.02,y+.36,y+.44,-.24,.02,q); F.bb(L,a+.02,a+.1,y+.1,y+.36,-.24,.02,q); F.bb(L,a+w-.1,a+w-.02,y+.1,y+.36,-.24,.02,q); F.bb(L,a+w/2-.05,a+w/2+.05,y+.1,y+.36,-.22,.0,q); } F.bb(L,z0-.06,z1+.06,2.7,2.84,-.3,.08,C.WHT); }
  // ---------- bedroom wing: white tile, frosted balcony rail with bedding, silver eave, tank and air conditioners ----------
  { const o={x0:WX0,x1:WX1,z0:Z1,z1:WZ1}, Z=face('z',WZ1), S=face('x',WX1); block(o.x0+.05,o.x1-.05,o.z0,o.z1-.05,FL,WE,m.black); const h=C.balconies(Z,WX0+.3,WX1-.3,[FL+.15],{fl:3.2,div:4,d:.85,futon:1,ac:0}); C.wall(Z,WX0,WX1,FL,WE,'tile',{holes:h}); C.wall(S,Z1,WZ1,FL,WE,'sugi',{holes:C.mado(S,[5.6,8.8],[2.3],1.7,1.4)}); C.wall(flip(face('x',WX0)),Z1,WZ1,FL,WE,'tile',{holes:C.mado(flip(face('x',WX0)),[7.4],[2.4],2.2,1.4)}); const y=C.tileroof({x0:WX0,x1:WX1,z0:Z1+.95,z1:WZ1,y:WE,h:.7,run:.7,over:.7,kind:'skirt',tw:.62,th:.54}).top; C.watertank(-3.5,y,6.7,{w:2.2,d:1.8,h:1.5,leg:.9}); C.acroof(-3.4,y,9.3,2,{ax:'x',k:1.0}); }
  // ---------- carport: thin flat roof on slim posts ----------
  { const z0=Z1+.2, z1=WZ1+.3, x0=WX1+.75; for(let i=0;i<4;i++) for(let j=0;j<6;j++) bb(L,x0+i*(CX1+.3-x0)/4+.02,x0+(i+1)*(CX1+.3-x0)/4-.02,CY,CY+.2,z0+.9+j*(z1-z0-.9)/6+.02,z0+.9+(j+1)*(z1-z0-.9)/6-.02,shade(pick(C.DARKP),.12)); bb(L,CX1+.26,CX1+.42,CY-.1,CY+.3,z0+.85,z1,C.WHT); bb(L,x0,CX1+.42,CY-.1,CY+.3,z1-.04,z1+.12,C.WHT); [5.4,7.9,10.4].forEach(z=>L.push([bg([CX1,FL,z],[CX1,CY,z],.09,.09,8),C.WHT])); for(let i=0;i<3;i++) bb(L,WX1+.1,WX1+.7,FL,FL+.35+i*.0,5.0+i*.7,5.6+i*.7,shade(pick(C.SUGI),.14)); }
  C.denchu(6.6,-7.6,9.6,{}); { const G=[]; for(let i=0;i<6;i++) H.bush(G,X1+1.0,0,-5.2+i*.75,.42,.8,.35,3); mesh(G,m.leaf); } mesh(L);
}});
}
