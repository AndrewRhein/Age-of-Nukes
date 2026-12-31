// Japanese courtyard house (jp-home-spanish), 2 × 2 tiles: the same plan as `home-spanish`.
// Kept: the two-storey block with its ridge along the lot, the one-storey hall running to the sunny front, the square tower on the sunny corner, the
// open gallery along the court, the walled garden with its gate and water in the middle.
// Japanese: white plaster over a black-and-white net wall under silver tiles; the tower is a white storehouse tower with heavy shutters; a timber
// veranda with paper screens; a tiled garden wall with a roofed gate; a pond with stones and a clipped pine.
{
const X0=-7.7, X1=-1.5, Z0=-5.7, Z1=6.6, E=9.2;              // main block, eaves
const WX1=7.7, WZ0=-5.6, WZ1=-1.1, WE=5.4;                    // hall wing toward +X
const TX0=4.4, TX1=7.9, TZ0=-9.5, TZ1=-6.0, TE=16.4;          // storehouse tower
const GX=8.3, GZ=7.75, GH=2.0;                                 // garden wall lines, height

registerBuilding({ id:'jp-home-spanish', name:'Japanese Courtyard House', role:'White house round a pond garden with a storehouse tower · 2 × 2 tiles', dist:54, ty:6.4, seed:93,

build(H){
  const C=JP(H), {flip}=C, {m,at,cy,bb,shade,pick,face,mesh,block}=H, L=[], P=()=>shade(C.POST,.1), RF={tw:.78,th:.68};
  const FX=face('x',X1), FZ=face('z',Z1), BK=flip(face('x',X0)), BN=flip(face('z',Z0));
  const nw=(F,a,b,y,top,hs=[],p=1.3)=>{ C.namako(F,a,b,.02,y,{p,w:.2,holes:hs}); C.wall(F,a,b,y,top,'plaster',{holes:hs}); F.bb(L,a,b,y-.06,y+.16,0,.32,C.WHT); };
  // ---------- main block: net wall below, white plaster above, barred windows under the eaves ----------
  block(X0+.05,X1-.05,Z0+.05,Z1-.05,0,E,m.black);
  { const h=[-3.6,-.2,2.6,5.2].map(z=>C.koshi(FX,z-.95,z+.95,6.3,7.75,{step:.36,warm:.7})), g=C.engawa(FX,-.7,Z1-.2,{y:.7,h:2.7,d:2.3,rh:1.15,n:6}); C.wall(FX,Z0,Z1,.02,5.2,'timber',{nx:5,foot:.7,rails:[],holes:[g]}); C.wall(FX,Z0,Z1,5.2,E,'plaster',{holes:h}); }
  { const h=[-6.2,-3.0].map(x=>C.kurawin(FZ,x,6.6,{w:1.05,h:1.3})), d=C.koshi(FZ,-5.6,-3.6,1.2,2.8,{step:.4}); nw(FZ,X0,X1,3.9,E,[...h,d]); nw(BK,Z0,Z1,3.9,E,[-3.5,0,3.5].map(z=>C.kurawin(BK,z,6.4))); nw(BN,X0,X1,3.9,E); }
  C.tileroof({x0:X0,x1:X1,z0:Z0,z1:Z1,y:E,h:2.7,over:.95,verge:.7,kind:'gable',ax:'z',gable:'white',...RF});
  // ---------- hall wing: timber and paper to the sun and the court ----------
  { const F=face('x',WX1), Z=face('z',WZ1); block(X1,WX1-.05,WZ0+.05,WZ1-.05,0,WE,m.black); C.wall(F,WZ0,WZ1,.02,WE,'timber',{nx:2,foot:.7,rails:[],holes:[C.shoji(F,WZ0+.6,WZ1-.6,.8,3.6,{n:3})]}); C.wall(Z,X1,WX1,.02,WE,'timber',{nx:4,foot:.7,rails:[],holes:[C.shoji(Z,1.6,6.8,.8,3.6,{n:4})]}); C.wall(flip(face('z',WZ0)),X1,TX0,.02,WE,'plaster',{}); C.tileroof({x0:X1-1,x1:WX1,z0:WZ0,z1:WZ1,y:WE,h:2.5,over:.85,kind:'irimoya',ax:'x',gable:'lattice',eave:'wood',band:0,...RF,tw:.7}); }
  // ---------- storehouse tower: tall net wall, shuttered windows, small tiled roof ----------
  { const o={x0:TX0,x1:TX1,z0:TZ0,z1:TZ1}, cx=(TX0+TX1)/2, cz=(TZ0+TZ1)/2; block(TX0+.05,TX1-.05,TZ0+.05,TZ1-.05,0,TE,m.black); [[face('x',TX1),TZ0,TZ1,cz],[face('z',TZ1),TX0,TX1,cx],[flip(face('x',TX0)),TZ0,TZ1,cz],[flip(face('z',TZ0)),TX0,TX1,cx]].forEach(([F,a,b,c],i)=>{ const h=[C.kurawin(F,c,14.0,{w:1.2,h:1.4})]; if(i!==1) h.push(C.kurawin(F,c,9.9,{w:1.0,h:1.2})); if(!i) h.push(C.kuradoor(F,c,0,{w:1.4,h:2.5})); nw(F,a,b,7.2,TE,h,1.17); [11.7,12.05].forEach(y=>F.bb(L,a,b,y,y+.16,0,.28,shade(C.POST,.1))); });
    C.tileroof({...o,y:TE,h:2.1,over:.75,verge:.6,kind:'gable',ax:'z',gable:'white',...RF,tw:.62,th:.56}); }
  // ---------- walled garden: tiled wall, roofed gate, pond, pine, stepping stones ----------
  C.dobei(GX-.3,WZ1+.5,GX-.3,2.2,GH,{foot:.5}); C.dobei(GX-.3,5.6,GX-.3,GZ,GH,{foot:.5}); C.dobei(X1+.1,GZ-.05,GX-.1,GZ-.05,GH,{foot:.5}); C.mon(face('x',GX-1.1),3.9,2.1,2.7,{d:1.5,band:0});
  { const W=[], cx=4.4, cz=3.0; for(let i=0;i<9;i++) for(let j=0;j<7;j++){ const x=-1.8+i*.4,z=-1.4+j*.4; if((x+.2)**2/3.2+(z+.2)**2/1.9<1) bb(W,cx+x+.01,cx+x+.39,.06,.14,cz+z+.01,cz+z+.39,shade([74,132,140],.18)); } mesh(W,m.pane); for(let i=0;i<15;i++){ const a=i/15*6.283; L.push([at(H.GEO(.7+.2*Math.sin(i*3),.42+.16*Math.sin(i*5),.55),cx+Math.cos(a)*1.95,.18,cz+Math.sin(a)*1.55,0,-a+.3,0),shade(pick(C.ISHI),.16)]); } for(let i=0;i<4;i++) L.push([at(cy(.36,.4,.12,9),1.1+i*.1,.06,.4+i*1.5),shade(pick(C.ISHI),.14)]); }
  C.niwaki(5.4,5.7,4.0,{k:1.05,dir:-1}); { const G=[]; [[2.4,6.4],[7.0,.4],[2.2,.0]].forEach(([x,z])=>H.bush(G,x,0,z,.45,.8,.4,4)); mesh(G,m.leaf); }
  mesh(L);
}});
}
