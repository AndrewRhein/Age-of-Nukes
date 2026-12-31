// Japanese merchant house (jp-home-colonial), 2 × 2 tiles: the Japanese counterpart of the Colonial House on the same plan.
// Kept: a symmetrical two-storey main house with its long roof to the sun, a tall feature over each end of the ridge, three small gables in a row on
// the front slope, a projecting porch with posts in the middle of the front, a lower one-storey wing on +Z.
// Japanese: silver tile roofs, white plaster between dark posts, a veranda with paper screens and lattice windows, an entrance porch with an
// undulating gable and a dark red shop curtain, two small smoke-vent roofs on the ridge where the chimneys stood, a white storehouse with a
// black-and-white net wall as the wing, one clipped pine.
{
const X0=-5.5, X1=5.4, Z0=-7.9, Z1=7.9, PL=.75, F2=5.3, E=10.0, RH=4.5;       // main house: box, floor, upper floor, eaves, roof rise
const WX0=-4.6, WX1=2.4, WZ1=12.0, WE=5.0;                                    // storehouse wing on +Z
const PX=8.4, PZ=2.7, PE=4.3;                                                 // porch: post line, half width, eaves
const LT=[255,222,150];

registerBuilding({ id:'jp-home-colonial', name:'Japanese Merchant House', role:'Timber house with a tiled roof and a white storehouse · 2 × 2 tiles', dist:56, ty:7.2, seed:91,

build(H){
  const C=JP(H), {flip}=C, {m,at,cy,bg,bb,shade,pick,face,mesh,block}=H, L=[],Q=[];
  const FX=face('x',X1), FZ=face('z',Z1), BX=flip(face('x',X0)), BZ=flip(face('z',Z0));
  // ---------- main house ----------
  block(X0+.05,X1-.05,Z0+.05,Z1-.05,0,E,m.black);
  // ground floor: a veranda with paper screens left and right of the porch, tiled lean-to over it
  const g1=C.engawa(FX,-7.7,-PZ-.35,{y:PL,h:2.75,d:1.75,rh:.95,n:4}), g2=C.engawa(FX,PZ+.35,7.7,{y:PL,h:2.75,d:1.75,rh:.95,n:4}); C.wall(FX,Z0,Z1,.02,F2,'timber',{nx:8,foot:.8,rails:[],holes:[g1,g2,[-1.5,1.5,0,PE]]});
  // upper floor: low lattice windows in white plaster, dark posts
  { const h=[-5.6,-2.8,0,2.8,5.6].map(z=>C.koshi(FX,z-.98,z+.98,7.35,9.2,{step:.4,warm:.6})); C.wall(FX,Z0,Z1,F2,E,'timber',{nx:5,foot:0,rails:[.33],holes:h}); FX.bb(L,Z0,Z1,F2-.14,F2+.2,0,.42,shade(C.POST,.1)); }
  { const h=[-5.6,-2.8,0,2.8,5.6].map(z=>C.koshi(BX,z-.9,z+.9,7.35,9.1,{step:.45})), h2=[-5.6,-2.8,2.8,5.6].map(z=>C.koshi(BX,z-.9,z+.9,1.8,3.8,{step:.45})), d=[-1,1,0,3.2]; h2.push(d); BX.bb(L,-1,1,.05,3.1,.05,.2,shade(C.SUGI[1],.1)); C.wall(BX,Z0,Z1,.02,F2,'timber',{nx:8,foot:.8,rails:[.45],holes:h2}); C.wall(BX,Z0,Z1,F2,E,'timber',{nx:8,foot:0,rails:[.33],holes:h}); C.acwall(BX,[4.2],[4.3]); }
  // gable ends: charred cedar boards below, plaster and posts above
  { const h=[-2.7,2.7].map(x=>C.koshi(FZ,x-.75,x+.75,7.35,9.1,{step:.42})), hb=[-2.7,2.7].map(x=>C.koshi(BZ,x-.75,x+.75,7.35,9.1,{step:.42})), hg=[-2.7,2.7].map(x=>C.koshi(BZ,x-.75,x+.75,2.0,4.0,{step:.42})); C.wall(FZ,X0,X1,.02,F2,'yaki',{holes:[[WX0,WX1,0,WE]]}); C.wall(FZ,X0,X1,F2,E,'timber',{nx:4,foot:0,rails:[.33],holes:[...h,[WX0+1.2,WX1-1.2,F2,F2+1.7]]}); C.wall(BZ,X0,X1,.02,F2,'yaki',{holes:hg}); C.wall(BZ,X0,X1,F2,E,'timber',{nx:4,foot:0,rails:[.33],holes:hb}); }
  // ---------- the long tiled roof, three small gables on its sunny slope, two smoke-vent roofs on the ridge ----------
  C.tileroof({x0:X0,x1:X1,z0:Z0,z1:Z1,y:E,h:RH,over:1.05,verge:.75,kind:'gable',ax:'z',tw:.78,th:.7,eave:'wood',gable:'white'});
  [-4.5,0,4.5].forEach(z=>C.chidori(face('x',3.6),z,E+1.7,3.1,1.7,{out:.5,len:3.4,tw:.56,th:.5,gable:'lattice',drop:1.2}));
  [-5.35,5.35].forEach(z=>C.koshiyane((X0+X1)/2,z,E+RH-.5,1.9,2.9,{h:2.3,tw:.56}));
  // ---------- porch: four posts, undulating tiled gable, curtain, lanterns, stone steps ----------
  { block(X1,PX+.2,-PZ,PZ,0,.4,m.slab); const F=face('x',X1), hole=C.koshi(face('x',X1+.1),-1.4,1.4,.55,3.0,{step:.38,warm:.9}); C.karahafu(F,-PZ-.5,PZ+.5,PE,1.75,{d:PX-X1+.5,back:.4,k:.72}); [-PZ+.1,PZ-.1].forEach(z=>[PX-.1,X1+.35].forEach(x=>{ bb(L,x-.19,x+.19,.3,PE,z-.19,z+.19,shade(C.POST,.1)); bb(L,x-.32,x+.32,0,.45,z-.32,z+.32,C.ISHI[2]); })); bb(L,PX-.24,PX+.04,PE-.75,PE-.35,-PZ,PZ,shade(C.POST,.1));
    C.noren(face('x',PX-.3),0,4.3,PE-.75,{h:1.35,n:4,text:'千代田屋',d:.1}); C.chochin(face('x',PX-.1),[-PZ-.35,PZ+.35],PE-1.55,{r:.34,h:.95,d:.35});
    for(let i=0;i<4;i++) for(let j=0;j<6;j++) bb(L,X1+.05+i*.8,X1+.8+i*.8,.36,.46,-PZ+j*.9+.03,-PZ+(j+1)*.9-.03,shade(pick(C.ISHI),.12)); [[.35,.24],[.75,.12]].forEach(([d,h])=>bb(L,PX+.1,PX+.1+d,0,h,-1.7,1.7,shade(C.ISHI[2],.1))); }
  // ---------- storehouse wing: white plaster, net wall, heavy shutters ----------
  { const o={x0:WX0,x1:WX1,z0:Z1+.05,z1:WZ1}; C.kura(o,0,WE,{ax:'z',rh:2.4,net:.46,p:1.3,over:.55,tw:.68,wins:0,hx:[]}); C.kurawin(face('z',WZ1),(WX0+WX1)/2,3.65,{w:1.15,h:1.25}); { const F=face('x',WX1); C.kuradoor(F,10.05,0,{w:1.35,h:2.5}); C.chochin(F,[11.75],3.3,{r:.26,h:.75,d:.5}); } }
  // ---------- gutters, garden ----------
  [Z0+.25,Z1-.25].forEach(z=>L.push([bg([X1+.4,F2+.9,z],[X1+.4,E-.2,z],.09,.09,6),[110,80,60]]));
  C.niwaki(7.2,-7.0,3.7,{k:.95}); { const G=[]; for(let z=4.1;z<8;z+=.6) H.bush(G,X1+2.4,0,z,.5,.8,.35,3); mesh(G,m.leaf); for(let i=0;i<4;i++) L.push([at(cy(.42,.46,.14,9),PX+.0,.07,3.5+i*1.1),shade(pick(C.ISHI),.14)]); }
  mesh(L); if(Q.length) mesh(Q,m.sign);
}});
}
