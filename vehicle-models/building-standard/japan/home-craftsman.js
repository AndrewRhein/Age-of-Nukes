// Japanese country house (jp-home-craftsman), 2 × 2 tiles: the same plan as `home-craftsman`.
// Kept: a low broad house under one wide roof whose gable faces the sunny front, the porch under its own lower gable at the sunny corner, a dormer on
// the +Z slope, the kitchen behind, one small feature that rises over the roof.
// Japanese: a wide hipped gable roof of red-brown tiles with deep eaves, white plaster between dark posts, a long veranda with paper screens, a smoke
// vent on the ridge, a garden wall of fitted stones with a clipped pine.
{
const X0=-7.0, X1=5.6, Z0=-8.0, Z1=8.0, E=4.7, RH=5.4;        // main block, eaves, roof rise
const PX=9.8, PZ0=-7.6, PZ1=-.6, PE=4.0;                      // porch: front, ends, eaves
const KX0=-10.0, KZ0=-6.0, KZ1=1.8;                            // kitchen behind

registerBuilding({ id:'jp-home-craftsman', name:'Japanese Country House', role:'Low house with a red-brown tiled roof and a long veranda · 2 × 2 tiles', dist:52, ty:4.4, seed:977,

build(H){
  const C=JP(H), {flip}=C, {m,bb,shade,pick,face,mesh,block}=H, L=[], P=()=>shade(C.POST,.1), RF={cols:C.SEKI,eave:'wood',tw:.8,th:.7};
  const FX=face('x',X1), FZ=face('z',Z1), BK=flip(face('x',X0)), BN=flip(face('z',Z0));
  // ---------- one-storey body: posts, plaster, verandas on the two seen sides ----------
  block(X0+.05,X1-.05,Z0+.05,Z1-.05,0,E,m.black);
  { const a=C.engawa(FX,.2,7.6,{y:.7,h:2.7,d:1.7,n:6,roof:0}); C.wall(FX,Z0,Z1,.02,E,'timber',{nx:7,foot:.7,rails:[],holes:[a,C.shoji(FX,-5.6,-2.6,.6,3.2,{n:3,kick:.25})]}); const b=C.engawa(FZ,-2.6,X1-.3,{y:.7,h:2.7,d:1.2,n:6,roof:0}); C.wall(FZ,X0,X1,.02,E,'timber',{nx:6,foot:.7,rails:[],holes:[b,C.koshi(FZ,-6.0,-3.6,1.5,3.1,{step:.4})]}); C.wall(BK,Z0,Z1,.02,E,'timber',{nx:7,foot:.7,rails:[]}); C.wall(BN,X0,X1,.02,E,'timber',{nx:5,foot:.7,rails:[.5],holes:[-4,0,3.6].map(x=>C.koshi(BN,x-.9,x+.9,1.5,3.1))}); }
  C.tileroof({x0:X0,x1:X1,z0:Z0,z1:Z1,y:E,h:RH,over:1.6,kind:'irimoya',ax:'x',gable:'lattice',...RF}); C.koshiyane(-1.4,0,E+RH-.55,3.0,1.9,{h:1.25,ax:'x',cols:C.SEKI,tw:.56});
  C.chidori(face('z',5.4),1.8,E+2.0,4.6,2.0,{out:.5,len:3.2,cols:C.SEKI,tw:.6,th:.52,gable:'lattice',eave:'wood',drop:1.2});
  // ---------- porch under its own gable ----------
  { const c=(PZ0+PZ1)/2; for(let i=0;i<5;i++) for(let j=0;j<7;j++) bb(L,X1+i*.85+.02,X1+(i+1)*.85-.02,0,.35,PZ0+.3+j*.92+.02,PZ0+.3+(j+1)*.92-.02,shade(pick(C.ISHI),.13)); C.tileroof({x0:X1-1.5,x1:PX-.9,z0:PZ0+.6,z1:PZ1-.6,y:PE,h:2.5,over:.95,verge:1.0,kind:'gable',ax:'x',gable:'lattice',band:0,...RF,tw:.7,th:.62}); [PZ0+.9,PZ1-.9].forEach(z=>{ bb(L,PX-1.3,PX-.95,.3,PE,z-.18,z+.18,P()); bb(L,PX-1.5,PX-.75,0,.5,z-.38,z+.38,C.ISHI[2]); }); bb(L,PX-1.25,PX-1.0,PE-.6,PE-.2,PZ0+.6,PZ1-.6,P()); C.chochin(face('x',PX-1.0),[c],PE-1.1,{r:.32,h:.95,d:.1}); bb(L,PX-.1,PX+.45,0,.2,c-1.3,c+1.3,shade(C.ISHI[2],.08)); }
  // ---------- kitchen behind ----------
  { const F=flip(face('x',KX0)), Z=face('z',KZ1); block(KX0,X0,KZ0,KZ1,0,3.6,m.black); C.wall(F,KZ0,KZ1,.02,3.6,'yaki',{holes:[C.koshi(F,-4,-1.6,1.4,2.8)]}); C.wall(Z,KX0,X0,.02,3.6,'yaki',{}); C.wall(flip(face('z',KZ0)),KX0,X0,.02,3.6,'yaki',{}); C.hisashi(face('x',X0),KZ0-.4,KZ1+.4,3.5,-(X0-KX0+.5),{h:1.15,cols:C.SEKI,tw:.7,brackets:0}); }
  // ---------- garden: wall of fitted stones, pine, stepping stones ----------
  { C.ishigaki({x0:8.7,x1:9.35,z0:1.2,z1:9.2},0,1.35,{b:.12,k:.55}); C.ishigaki({x0:3.6,x1:8.7,z0:8.55,z1:9.2},0,1.35,{b:.12,k:.55}); [[8.6,9.45,1.1,9.3],[3.5,8.6,8.45,9.3]].forEach(([a,b,c,d])=>{ const al=b-a<d-c, n=Math.round((al?d-c:b-a)/1.1); for(let i=0;i<n;i++) al?bb(L,a,b,1.33,1.5,c+(d-c)*i/n+.02,c+(d-c)*(i+1)/n-.02,shade(C.ISHI[2],.1)):bb(L,a+(b-a)*i/n+.02,a+(b-a)*(i+1)/n-.02,1.33,1.5,c,d,shade(C.ISHI[2],.1)); }); C.niwaki(7.6,6.9,4.6,{k:1.1,dir:-1}); const G=[]; [[7.9,2.6],[7.7,4.0]].forEach(([x,z])=>H.bush(G,x,0,z,.5,.8,.4,4)); mesh(G,m.leaf); }
  mesh(L);
}});
}
