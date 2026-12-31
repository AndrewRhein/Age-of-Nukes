// Japanese town houses (jp-home-townhouses), 2 × 2 tiles: the same plan as `home-townhouses`.
// Kept: a row of three attached narrow houses, each its own colour and roof, the tallest at the near end; bays on the fronts, lower rear extensions,
// steps down to the street on the sunny front, party walls that stand up over the roofs.
// Japanese: a noodle shop with a timber lattice front under black tiles, a tea shop in white plaster with low barred upper windows under silver tiles,
// a tall house in charred boards under red-brown tiles; raised white fire gables with small roofs between them; shop curtains そば and 茶, lanterns.
{
const XF=5.7, XB=-7.2, XM=-3.0;                                               // front wall, rear wall, back of the tall part
const HS=[{z0:-9.9,z1:-3.35,E:10.9,el:5.4,h:3.3,roof:'KURO',wall:'sugi'},     // noodle shop
          {z0:-3.35,z1:3.3,E:12.2,el:6.4,h:3.4,roof:'KAWARA',wall:'plaster'},  // tea shop
          {z0:3.3,z1:9.9,E:15.1,el:8.6,h:3.6,roof:'SEKI',wall:'yaki'}];       // tall house
const G1=4.1, LT=[255,222,150];

registerBuilding({ id:'jp-home-townhouses', name:'Japanese Town Houses', role:'Row of three attached shop houses · 2 × 2 tiles', dist:56, ty:8.2, seed:951,

build(H){
  const C=JP(H), {flip}=C, {m,bb,shade,pick,face,mesh,block}=H, L=[], P=()=>shade(C.POST,.1), X=face('x',XF), BK=flip(face('x',XB)), BM=flip(face('x',XM));
  const rail=(F,a,b,y,d)=>{ F.bb(L,a,b,y-.2,y,0,d,shade(C.SUGI[1],.1)); [.45,.9].forEach(e=>F.bb(L,a,b,y+e,y+e+.1,d-.12,d,P())); const k=Math.round((b-a)/.4); for(let i=0;i<=k;i++) F.bb(L,a+(b-a)*i/k-.035,a+(b-a)*i/k+.035,y,y+.95,d-.1,d-.02,P()); };
  // ---------- the three bodies, their rear extensions, roofs ----------
  HS.forEach((h,i)=>{ const {z0,z1,E,el}=h, c=(z0+z1)/2, cols=C[h.roof], a=z0+.35, b=z1-.35; block(XM,XF-.05,z0+.02,z1-.02,0,E,m.black); block(XB+.05,XM,z0+.02,z1-.02,0,el,m.black);
    C.wall(BK,z0,z1,.02,el,h.wall,{holes:C.mado(BK,[c-1.6,c+1.6],[2.4],1.5,1.5)}); C.wall(BM,z0,z1,el,E,h.wall,{holes:C.mado(BM,[c-1.6,c+1.6],[E-2.0],1.4,1.4)}); C.acwall(BK,[c],[3.6]);
    C.hisashi(face('x',XM),z0+.1,z1-.1,el-.05,-(XM-XB+.5),{h:1.75,cols,tw:.7,th:.62,brackets:0});
    C.tileroof({x0:XM,x1:XF,z0,z1,y:E,h:h.h,over:.95,verge:i===1?0:.45,kind:'gable',ax:'z',cols,eave:'wood',gable:'white',tw:.72,th:.64});
    C.hisashi(X,a,b,G1+.75,1.5,{cols,h:.8,tw:.62,th:.56,band:0}); });
  // ---------- noodle shop: lattice below and above, dark curtain ----------
  { const h=HS[0], c=(h.z0+h.z1)/2, a=h.z0+.6, b=h.z1-.6; const hs=[C.koshi(X,a,c+.1,.6,3.3,{step:.34,warm:.8}),C.shoji(X,c+.5,b-.1,.2,3.0,{n:2,kick:.3}),C.koshi(X,a+.1,b-.1,6.1,8.3,{step:.34,warm:.6})]; C.wall(X,h.z0,h.z1,.02,h.E,'sugi',{holes:hs}); rail(X,a,b,5.75,.75); C.noren(X,c+1.5,2.6,3.35,{h:1.35,n:2,text:'そば',d:.6}); C.chochin(X,[c+.05],2.5,{r:.32,h:.95,d:.7}); }
  // ---------- tea shop: white plaster, low barred windows, wide open front with a light curtain ----------
  { const h=HS[1], c=(h.z0+h.z1)/2, a=h.z0+.7, b=h.z1-.7; const hs=[C.shoji(X,a,b,.35,3.1,{n:5,kick:.25}),...[c-1.75,c+1.75].map(s=>C.koshi(X,s-1.2,s+1.2,7.2,8.7,{step:.3,warm:.4,q:[214,212,204]}))]; C.wall(X,h.z0,h.z1,.02,h.E,'plaster',{holes:hs}); X.bb(L,h.z0+.3,h.z1-.3,6.55,6.8,0,.3,P()); X.bb(L,h.z0+.3,h.z1-.3,9.1,9.3,0,.3,P()); C.noren(X,c,4.2,3.3,{h:1.35,n:3,text:'',q:C.OCHRE,d:.6}); C.noren(X,c,1.5,3.3,{h:1.35,n:1,text:'茶',q:C.OCHRE,ink:[40,34,30],d:.68}); C.vsign(X,h.z1-1.1,8.9,'茶',{size:1.25,style:'wood',out:.0,d:.35}); }
  // ---------- tall house: charred boards, projecting lattice bay over two floors ----------
  { const h=HS[2], c=(h.z0+h.z1)/2, a=h.z0+.6, b=h.z1-.6, x=XF+.75, B=face('x',x), q0=c-1.9, q1=c+1.9; const hs=[C.koshi(X,a,c+.2,.6,3.2,{step:.34,warm:.6}),C.shoji(X,c+.7,b-.1,.2,3.0,{n:2,kick:.3}),[q0,q1,5.6,12.6]]; C.wall(X,h.z0,h.z1,.02,h.E,'yaki',{holes:hs}); block(XF-.1,x-.04,q0+.04,q1-.04,5.6,12.6,m.black);
    C.wall(B,q0,q1,5.6,12.6,'plaster',{holes:[C.shoji(B,q0+.35,q1-.35,6.4,8.5,{n:3,kick:.1}),C.shoji(B,q0+.35,q1-.35,9.7,11.8,{n:3,kick:.1})]}); [flip(face('z',q0)),face('z',q1)].forEach(G=>C.wall(G,XF,x,5.6,12.6,'plaster',{})); [6.1,9.4].forEach(y=>rail(B,q0,q1,y,.6)); [q0,q1-.25].forEach(s=>B.bb(L,s,s+.25,5.6,12.6,0,.2,P())); B.bb(L,q0-.1,q1+.1,5.4,5.65,-.7,.2,P());
    C.hisashi(X,q0-.3,q1+.3,13.4,1.6,{cols:C.SEKI,h:.75,tw:.56,th:.5,band:0}); C.chochin(X,[b+.05],2.6,{r:.3,h:.9,d:.7}); }
  // ---------- end walls ----------
  { const Z=face('z',HS[2].z1), N=flip(face('z',HS[0].z0)), h=[C.koshi(Z,.6,2.8,9.6,11.2,{step:.34}),C.koshi(Z,.6,2.8,5.8,7.4,{step:.34}),C.koshi(Z,-2.4,-.4,1.4,3.0,{step:.34})]; C.wall(Z,XM,XF,.02,12.0,'yaki',{holes:h}); C.wall(Z,XM,XF,12.0,HS[2].E,'plaster',{}); Z.bb(L,XM,XF,11.9,12.1,0,.26,P()); C.wall(Z,XB,XM,.02,HS[2].el,'yaki',{}); Z.bb(L,XB,XF,4.4,4.62,0,.26,C.WHT); C.wall(N,XM,XF,.02,HS[0].E,'sugi',{}); C.wall(N,XB,XM,.02,HS[0].el,'sugi',{}); 
    C.wall(flip(face('z',HS[2].z0)),XM,XF,HS[1].E,HS[2].E,'yaki',{}); C.wall(flip(face('z',HS[2].z0)),XB,XM,HS[1].el,HS[2].el,'yaki',{}); C.wall(flip(face('z',HS[1].z0)),XM,XF,HS[0].E,HS[1].E,'plaster',{}); C.wall(flip(face('z',HS[1].z0)),XB,XM,HS[0].el,HS[1].el,'plaster',{}); }
  // ---------- raised fire gables: white wing walls with their own small tiled roofs ----------
  [[HS[0].z0+.05,HS[0].E,'KURO'],[HS[0].z1,HS[1].E,'KAWARA'],[HS[1].z1,HS[1].E+.4,'KAWARA'],[HS[2].z1-.05,HS[2].E,'SEKI']].forEach(([z,E,r],i)=>{ const o={x0:XF-2.0,x1:XF+1.25,z0:z-.32,z1:z+.32}, y0=G1+1.4, y1=E+1.35; block(o.x0+.03,o.x1-.03,o.z0+.03,o.z1-.03,y0,y1,m.black); [[face('x',o.x1),o.z0,o.z1],[face('z',o.z1),o.x0,o.x1],[flip(face('z',o.z0)),o.x0,o.x1],[flip(face('x',o.x0)),o.z0,o.z1]].forEach(([F,a,b],k)=>C.wall(F,a,b,k===3?E:y0,y1,'plaster',{})); bb(L,o.x0-.02,o.x1+.1,y0-.18,y0+.04,o.z0-.1,o.z1+.1,P()); C.tileroof({...o,y:y1,h:.55,over:.36,verge:.25,kind:'gable',ax:'x',cols:C[r],tw:.46,th:.42,rs:.5,band:0,gable:'white'}); });
  // ---------- street: stone steps, benches, bamboo screens, pots ----------
  { HS.forEach((h,i)=>{ const c=(h.z0+h.z1)/2, n=5, w=(h.z1-h.z0-.6)/n; for(let k=0;k<n;k++) for(let j=0;j<2;j++) bb(L,XF+.05+j*1.1,XF+1.1+j*1.1,0,.24-j*.1,h.z0+.3+k*w+.03,h.z0+.3+(k+1)*w-.03,shade(pick(C.ISHI),.14)); }); C.pot(7.6,-3.4,{h:1.8}); C.pot(7.6,8.9,{h:2.0}); C.pot(7.6,3.2,{h:1.6}); for(let i=0;i<9;i++) bb(L,XF+.55+(i%2)*.05,XF+.72+(i%2)*.05,.2,1.5,-9.2+i*.3,-8.95+i*.3,shade(pick(C.SUGI),.16)); }
  mesh(L);
}});
}
