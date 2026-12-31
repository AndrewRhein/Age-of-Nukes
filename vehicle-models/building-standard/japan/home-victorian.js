// Japanese hot-spring inn (jp-home-victorian), 2 × 2 tiles: the same plan as `home-victorian`.
// Kept: the steep front gable to the sun, the cross wing with its own gable on +Z, the tall corner turret with a pointed roof on the sunny corner, the
// porch that wraps round two sides, the low kitchen lean-to behind.
// Japanese: three storeys of brown cedar under black tiles, glazed verandas with lit paper screens and railings on two floors, a square turret with a
// lantern storey and a pyramid roof, an undulating porch gable, the board 旅館 (inn).
{
const X0=-5.7, X1=5.6, Z0=-4.9, Z1=4.8, PL=.7, F2=4.0, F3=7.1, E=10.2;       // main block, veranda floor, storeys, eaves
const BX0=-4.9, BX1=1.5, BZ1=9.7;                                            // cross wing on +Z
const TX=5.3, TZ=-5.35, TA=2.05, TE=14.6;                                     // turret: centre, half width, eave
const PX=8.3, KX0=-9.5, KZ0=-3.6, KZ1=3.2, LT=[255,222,150];                 // porch front, kitchen lean-to

registerBuilding({ id:'jp-home-victorian', name:'Japanese Hot-spring Inn', role:'Timber inn with a lantern turret and glazed verandas · 2 × 2 tiles', dist:54, ty:7.6, seed:92,

build(H){
  const C=JP(H), {flip}=C, {m,bb,bg,shade,pick,face,mesh,block}=H, L=[], P=()=>shade(C.POST,.1), BLK={cols:C.KURO,eave:'wood',tw:.76,th:.66};
  const FX=face('x',X1), FZ=face('z',Z1), WX=face('x',BX1), WZ=face('z',BZ1), BK=flip(face('x',X0)), BN=flip(face('z',Z0));
  // one storey of glazed veranda: lit paper screens, floor edge, railing, posts; returns its hole
  const gal=(F,a,b,y,{d=.85,h=2.35}={})=>{ const n=Math.max(2,Math.round((b-a)/1.15)), q=C.shoji(F,a,b,y+.05,y+h,{n,kick:.16}); F.bb(L,a-.15,b+.15,y-.22,y+.02,0,d,shade(C.SUGI[1],.1)); [.42,.82].forEach(e=>F.bb(L,a-.15,b+.15,y+e,y+e+.1,d-.12,d,P())); const k=Math.round((b-a)/.42); for(let i=0;i<=k;i++) F.bb(L,a+(b-a)*i/k-.035,a+(b-a)*i/k+.035,y,y+.85,d-.1,d-.02,P()); const c=Math.max(1,Math.round((b-a)/2.6)); for(let i=0;i<=c;i++){ const s=a+(b-a)*i/c; F.bb(L,s-.1,s+.1,y,y+h+.35,d-.18,d+.02,P()); } return q; };
  // ---------- main block and cross wing ----------
  block(X0+.05,X1-.05,Z0+.05,Z1-.05,0,E,m.black); block(BX0+.05,BX1-.05,Z1,BZ1-.05,0,E-.6,m.black);
  { const g=C.shoji(FX,-1.2,1.2,PL,3.1,{n:2,kick:.25}), h=[g,C.koshi(FX,2.0,4.3,1.1,3.1,{step:.4,warm:.7}),gal(FX,-2.4,4.4,F2+.3),gal(FX,-2.4,4.4,F3+.3)]; C.wall(FX,Z0,Z1,.02,E,'sugi',{holes:h}); }
  { const h=[gal(FZ,BX1+.5,X1-.2,F2+.3,{d:.6}),gal(FZ,BX1+.5,X1-.2,F3+.3,{d:.6}),C.koshi(FZ,2.3,4.9,1.1,3.1,{step:.4,warm:.7})]; C.wall(FZ,BX1,X1,.02,E,'sugi',{holes:h}); C.wall(FZ,X0,BX0,.02,E,'sugi',{}); }
  C.wall(BK,Z0,Z1,.02,E,'sugi',{holes:C.mado(BK,[-3,0,3],[5.6,8.7],1.5,1.4,{q:C.POST})}); C.wall(BN,X0,X1,.02,E,'sugi',{holes:C.mado(BN,[-4,-1,2],[2.3,5.6,8.7],1.5,1.4,{q:C.POST})});
  { const h=[gal(WZ,BX0+.5,BX1-.5,F2+.1),gal(WZ,BX0+.5,BX1-.5,F3-.1,{h:2.0}),C.koshi(WZ,BX0+.9,BX1-.9,1.0,3.0,{step:.42,warm:.5})]; C.wall(WZ,BX0,BX1,.02,E-.6,'sugi',{holes:h}); C.wall(WX,Z1,BZ1,.02,E-.6,'sugi',{holes:[C.shoji(WX,Z1+1,BZ1-.8,F3,F3+1.9,{n:2,kick:.16})]}); C.wall(flip(face('x',BX0)),Z1,BZ1,.02,E-.6,'sugi',{}); }
  C.tileroof({x0:BX0,x1:BX1,z0:1,z1:BZ1,y:E-.6,h:3.9,over:.95,kind:'irimoya',ax:'z',gable:'lattice',band:0,...BLK});
  C.tileroof({x0:X0,x1:X1,z0:Z0,z1:Z1,y:E,h:5.0,over:1.05,kind:'irimoya',ax:'x',gable:'lattice',...BLK});
  // ---------- corner turret: cedar shaft, thin eave, lantern storey, pyramid roof ----------
  { const o={x0:TX-TA,x1:TX+TA,z0:TZ-TA,z1:TZ+TA}, fs=[[face('x',o.x1),TZ],[face('z',o.z1),TX],[flip(face('x',o.x0)),TZ],[flip(face('z',o.z0)),TX]]; block(o.x0+.05,o.x1-.05,o.z0+.05,o.z1-.05,0,TE,m.black);
    fs.forEach(([F,c],i)=>{ const h=i%3?[]:[2.2,5.6,8.9].map(y=>C.koshi(F,c-1.15,c+1.15,y-.7,y+.8,{step:.38,warm:.7})); C.wall(F,c-TA,c+TA,.02,11.2,'sugi',{holes:h}); C.wall(F,c-TA,c+TA,11.2,TE,'timber',{nx:2,foot:0,rails:[],holes:[C.shoji(F,c-1.55,c+1.55,12.0,13.75,{n:3,kick:.05})]}); });
    C.tileroof({...o,y:11.2,h:.75,run:.3,over:.75,kind:'skirt',band:0,deck:0,cols:C.KURO,eave:'wood',tw:.6,th:.5}); C.tileroof({...o,y:TE,h:4.9,over:.85,kind:'hip',cols:C.KURO,eave:'wood',tw:.62,th:.6}); }
  // ---------- porch round two sides: tiled lean-to on posts, undulating gable, board, lanterns ----------
  { const y=4.0,d=PX-X1; block(X1,PX,-2.9,Z1+1.2,0,PL-.25,m.slab); for(let i=0;i<9;i++) for(let j=0;j<4;j++) bb(L,X1+j*.68+.02,X1+(j+1)*.68-.02,PL-.25,PL-.1,-2.9+i*.99+.02,-2.9+(i+1)*.99-.02,shade(pick(C.SUGI),.14));
    C.hisashi(FX,-2.9,Z1+.9,y+.05,d-.3,{cols:C.KURO,h:.95,tw:.66,band:1}); C.hisashi(FZ,BX1+.1,X1+.4,y+.05,1.9,{cols:C.KURO,h:.85,tw:.62}); C.karahafu(FX,-2.7,2.7,y-.15,2.0,{d:d+.15,back:.4,k:.75,cols:C.KURO,band:0}); [-2.5,2.5,Z1+.6].forEach(z=>{ bb(L,PX-.55,PX-.2,PL-.2,y-.1,z-.17,z+.17,P()); bb(L,PX-.68,PX-.08,0,PL,z-.3,z+.3,C.ISHI[2]); }); bb(L,PX-.5,PX-.25,y-.65,y-.3,-2.5,Z1+.6,P());
    C.hsign(face('x',PX-.1),0,y-.45,'旅館',{size:1.45,style:'wood',d:.25}); C.chochin(face('x',PX-.3),[-2.0,2.0],2.35,{r:.3,h:.85,d:.4}); [[.35,.3],[.75,.15]].forEach(([e,h])=>bb(L,PX,PX+e,0,h,-1.5,1.5,shade(C.ISHI[2],.1))); }
  // ---------- kitchen lean-to, garden ----------
  { block(KX0,X0,KZ0,KZ1,0,4.7,m.black); const F=flip(face('x',KX0)); C.wall(F,KZ0,KZ1,.02,4.7,'yaki',{}); C.wall(face('z',KZ1),KX0,X0,.02,4.7,'yaki',{holes:[C.koshi(face('z',KZ1),-8.3,-6.4,1.4,3.0,{step:.4})]}); C.wall(flip(face('z',KZ0)),KX0,X0,.02,4.7,'yaki',{}); C.tileroof({x0:KX0+.4,x1:X0+3,z0:KZ0,z1:KZ1,y:4.7,h:2.1,over:.6,kind:'gable',ax:'x',gable:'white',band:0,...BLK,tw:.66}); }
  C.niwaki(3.9,8.0,3.4,{k:.95}); { const G=[]; [[6.2,6.9],[7.4,6.6],[5.2,9.2]].forEach(([x,z])=>H.bush(G,x,0,z,.5,.8,.4,4)); mesh(G,m.leaf); } mesh(L);
}});
}
