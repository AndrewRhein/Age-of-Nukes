// Japanese architect's house (jp-home-modern), 2 × 2 tiles: the same plan as `home-modern`.
// Kept: the ground floor box, the long upper box turned across it that hangs out toward the sun with one great opening, the tall stair tower, the roof
// terrace, the deck and court under the overhang, flat roofs.
// Japanese: fair-faced concrete with form-tie holes, a timber lattice in front of the great opening, the stair tower in charred boards, a slot court
// with bamboo and dark gravel where the pool was, paper-white light behind the lattice.
{
const GX0=-7.4, GX1=3, GZ0=-6, GZ1=6, GE=5.2;                  // ground floor box
const UX0=-4.5, UX1=9.7, UZ0=-8.1, UZ1=.6, UY=5.5, UE=11.0;   // upper box
const SX0=-7.3, SX1=-3.8, SZ0=1.6, SZ1=5.4, SE=14.5;            // stair tower
const DX1=10.2, DZ1=6.4;                                       // deck and court
const CAPC=[206,206,200];

registerBuilding({ id:'jp-home-modern', name:'Japanese Architect House', role:'Concrete house with a timber lattice and a bamboo court · 2 × 2 tiles', dist:52, ty:6.4, seed:94,

build(H){
  const C=JP(H), {flip}=C, {m,bb,shade,pick,face,mesh,block,trim}=H, L=[];
  // flat roof: grey slabs inside a thin concrete parapet
  const roof=(o,y,p=.5)=>{ const G=[], nx=Math.round((o.x1-o.x0-.6)/1.3), nz=Math.round((o.z1-o.z0-.6)/1.3), w=(o.x1-o.x0-.6)/nx, d=(o.z1-o.z0-.6)/nz; for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(G,o.x0+.3+i*w+.03,o.x0+.3+(i+1)*w-.03,y,y+.1,o.z0+.3+j*d+.03,o.z0+.3+(j+1)*d-.03,shade([142,144,142],.2)); mesh(G); [[o.x0,o.x1,o.z1-.3,o.z1],[o.x1-.3,o.x1,o.z0,o.z1],[o.x0,o.x1,o.z0,o.z0+.3],[o.x0,o.x0+.3,o.z0,o.z1]].forEach(([a,b,c,e])=>{ H.bx(a,b,y-.1,y+p,c,e,m.slab); bb(L,a-.1,b+.1,y+p,y+p+.12,c-.1,e+.1,CAPC); }); };
  const box=(o,y0,y1,kind,hs={})=>{ block(o.x0+.05,o.x1-.05,o.z0+.05,o.z1-.05,y0,y1,m.black); [[face('x',o.x1),o.z0,o.z1,hs.x],[face('z',o.z1),o.x0,o.x1,hs.z],[flip(face('x',o.x0)),o.z0,o.z1,hs.X],[flip(face('z',o.z0)),o.x0,o.x1,hs.Z]].forEach(([F,a,b,h])=>C.wall(F,a,b,y0+.02,y1,kind,{holes:h||[]})); };
  const G={x0:GX0,x1:GX1,z0:GZ0,z1:GZ1}, U={x0:UX0,x1:UX1,z0:UZ0,z1:UZ1}, S={x0:SX0,x1:SX1,z0:SZ0,z1:SZ1};
  // ---------- ground floor: long paper-white screens under the overhang, a slit to the side ----------
  { const FX=face('x',GX1), FZ=face('z',GZ1), n=H.R; box(G,0,GE,'conc',{x:[C.shoji(FX,-5.2,.6,.4,3.7,{n:5,kick:.08}),C.koshi(FX,2.0,4.2,.4,3.7,{step:.3,warm:.8})],z:[C.koshi(FZ,-2.6,2.0,1.1,3.9,{step:.3,warm:.7})],X:C.mado(flip(face('x',GX0)),[-3,0],[2.4],1.8,1.5),Z:C.mado(flip(face('z',GZ0)),[-4,-1],[2.4],1.8,1.5)}); roof(G,GE,.35); }
  // terrace on the ground floor roof: cedar boards, glass rail, one pine in a pot
  { for(let i=0;i<13;i++) bb(L,SX1+.2,GX1-.5,GE+.1,GE+.2,UZ1+.2+i*.4,UZ1+.56+i*.4,shade(pick(C.SUGI),.16)); const P=[]; for(let i=0;i<5;i++) bb(P,SX1+.2+i*1.3,SX1+1.44+i*1.3,GE+.6,GE+1.5,GZ1-.16,GZ1-.1,shade([176,206,204],.08)); for(let i=0;i<4;i++) bb(P,GX1-.16,GX1-.1,GE+.6,GE+1.5,UZ1+.3+i*1.3,UZ1+1.54+i*1.3,shade([176,206,204],.08)); mesh(P,m.pane); C.pot(1.7,GZ1-1.5); }
  // ---------- upper box: concrete tube with one great opening behind a timber lattice ----------
  { const FX=face('x',UX1), FZ=face('z',UZ1), a=UZ0+.75, b=UZ1-.75; box(U,UY,UE,'conc',{x:[[a,b,UY+.7,UE-.8]],z:[C.koshi(FZ,3.4,7.4,UY+1.3,UE-1.5,{step:.3,warm:.8}),...C.mado(FZ,[-.6],[8.2],2.2,1.7)],Z:C.mado(flip(face('z',UZ0)),[-2,2,6],[8.2],2.2,1.6)});
    C.shoji(FX,a,b,UY+.7,UE-.8,{n:5,kick:0}); const n=17; for(let i=0;i<=n;i++){ const s=a+(b-a)*i/n; FX.bb(L,s-.085,s+.085,UY+.6,UE-.7,.3,.62,shade(pick(C.SUGI),.14)); } [UY+.55,8.25,UE-.85].forEach(y=>FX.bb(L,a-.1,b+.1,y,y+.16,.2,.66,shade(C.SUGI[1],.1))); [[a-.3,a-.05],[b+.05,b+.3]].forEach(([p,q])=>FX.bb(L,p,q,UY+.4,UE-.5,0,.72,CAPC)); FX.bb(L,a-.3,b+.3,UE-.72,UE-.5,0,.72,CAPC); FX.bb(L,a-.3,b+.3,UY+.36,UY+.56,0,.72,CAPC);
    bb(L,UX0+7.6,UX1-.05,UY-.12,UY+.02,UZ0+.05,UZ1-.05,[150,150,146]); roof(U,UE); trim(FX,UZ0,UZ1,UE+.12,.26); trim(FZ,UX0,UX1,UE+.12,.26); C.acroof(-1.6,UE+.1,-5.4,3,{ax:'x',k:1.05}); C.watertank(5.2,UE,-5.2,{w:2.6,d:2,h:1.5,leg:.7}); { const S2=[]; for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(S2,2.0+i*1.5,3.4+i*1.5,UE+.3,UE+.42,-2.8+j*1.2,-1.7+j*1.2,shade([40,56,78],.3)); mesh(S2,m.pane); } }
  // one round column under the overhang
  L.push([H.at(H.cy(.3,.3,UY,12),7.6,UY/2,-6.6),shade(C.CONCJ[1],.05)]);
  // ---------- stair tower in charred boards with one tall lit slit ----------
  { const F=face('x',SX1), Z=face('z',SZ1), c=(SX0+SX1)/2; box(S,GE+.05,SE,'yaki',{x:[C.koshi(F,2.9,4.1,GE+3.4,SE-1.2,{step:.3,warm:1})],z:[C.koshi(Z,c-.55,c+.55,GE+1.0,SE-1.2,{step:.3,warm:1})]}); roof(S,SE,.3); trim(F,SZ0,SZ1,SE-.3,.24); trim(Z,SX0,SX1,SE-.3,.24); }
  // ---------- deck, slot court with bamboo between concrete walls ----------
  { for(let i=0;i<16;i++) bb(L,GX1+.1,DX1,.1,.3,-5.8+i*.4,-5.44+i*.4,shade(pick(C.SUGI),.16)); H.bx(GX1+.1,DX1,0,.1,-5.8,DZ1,m.dark); const Gv=[]; for(let i=0;i<13;i++) for(let j=0;j<9;j++) bb(Gv,GX1+.2+i*.46,GX1+.62+i*.46,.1,.16+H.R()*.06,1.0+j*.55,1.5+j*.55,shade([96,98,98],.2)); mesh(Gv);
    const o={x0:GX1+1.4,x1:DX1,z0:DZ1-.35,z1:DZ1}, q={x0:DX1-.35,x1:DX1,z0:2.9,z1:DZ1-.35}; box(o,0,2.5,'conc'); box(q,0,2.5,'conc'); [o,q].forEach(e=>bb(L,e.x0-.05,e.x1+.05,2.5,2.6,e.z0-.05,e.z1+.05,CAPC));
    [[4.8,4.9],[5.9,5.3],[7.0,4.7],[8.0,5.2],[8.1,3.7],[6.4,3.7]].forEach(([x,z],i)=>C.bamboo(x,z,5.4+(i%3)*.5)); for(let i=0;i<4;i++) L.push([H.at(H.cy(.42,.46,.16,9),4.0+(i%2)*.3,.2,1.4+i*1.1),shade(pick(C.ISHI),.14)]); }
  mesh(L);
}});
}
