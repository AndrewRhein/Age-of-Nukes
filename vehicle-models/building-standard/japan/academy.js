// Japanese officer school (jp-academy), 4 × 4 tiles: the same plan as `academy`. Kept: the parade front with a tall six-posted portico and steps to
// the sun, the lecture hall whose curved roof sweeps up behind it, the low link, the four-storey classroom wing, the tall drill tower with its
// openings, balconies, davits and ropes, the flag over the entrance and the gun on its plinth.
// Japanese: the front is a great timber hall in cedar on a granite foot, a black hipped gable roof with lattice gables on it, and a wide undulating
// gable on dark timber posts over the steps with the board 士官学校 (officer school); the hall roof is a sweep of black tiles; classrooms in
// fair-faced concrete behind a thin tiled eave; the drill tower in concrete with a red and white top under a tiled hat.
{
const PI=Math.PI, FX0=5, FX1=14, FZ0=-12, FZ1=21, FL=4.6, FB=1.2, FE=FB+3*FL;   // parade front block: 3 tall floors on a granite foot
const PZ0=-1.5, PZ1=10.5, PX=19.4, ZC=(PZ0+PZ1)/2, PY=12.7;                      // portico: span on the facade, front line, centre, eave
const PCOL=[-1,1.3,3.6,5.9,8.2,10.5].map(z=>z-.25);                              // portico posts (z)
const HX0=-20.5, HX1=4.6, HZ0=-1, HZ1=20.5, HL=8, HH=16.5;                       // lecture hall: curved roof from HL at +X up to HH at the back
const hy=x=>HL+(HH-HL)*Math.sin(Math.min(1,Math.max(0,(HX1-x)/(HX1-HX0)))*PI/2);
const WX0=-21, WX1=9.4, WZ0=-21, WZ1=-12.6, WFL=3.8, WE=1.0+4*WFL;               // classroom wing: 4 floors
const KX0=-20.5, KX1=4.6, KZ0=-12.6, KZ1=-1, KE=8.4;                             // link between hall and wing
const TX0=10.6, TX1=17.2, TZ0=-21, TZ1=-14.6, TE=33.5;                           // drill tower shaft
const TOP=[3.8,9.4,15,20.6,26.2], DK=[52,60,66], LT=[255,226,160], OD=[104,114,76];

registerBuilding({ id:'jp-academy', name:'Japanese Officer School', role:'Trains officers and elite infantry · 4 × 4 tiles', dist:114, ty:13, seed:79,

build(H){
  const C=JP(H), {flip}=C, {m,cy,at,bg,bb,shade,pick,face,trim,glaze,mesh,block,flat,flag,add,THREE,YEL,c8,tufts}=H, L=[],Q=[], KU=C.KURO;
  const lamp=(F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.85,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.12,.78,LT); };

  // ---------- parade front: cedar walls between dark posts, white upper storey, black hipped gable roof ----------
  { block(FX0,FX1,FZ0,FZ1,0,FE,m.black); const FX=face('x',FX1), FZ=face('z',FZ1), mid=[PZ0-1.2,PZ1+1.2,0,PY+.2], S=[-9.9,-5.4,14.1,18.6];
    const walls=(F,a,b,W,skip=[])=>{ const hs=[...skip]; W.forEach(s=>{ hs.push(C.koshi(F,s-1.35,s+1.35,FB+.8,FB+3.5,{warm:.3,step:.5}),C.koshi(F,s-1.35,s+1.35,FB+FL+.8,FB+FL+3.5,{warm:.4,step:.5})); }); const up=W.length?C.mado(F,W,[FB+2*FL+2.1],2.5,1.8,{warm:.25,q:C.POST}):[]; C.wall(F,a,b,.02,FB,'stone',{holes:skip}); C.wall(F,a,b,FB,FB+2*FL,'sugi',{holes:hs}); C.wall(F,a,b,FB+2*FL,FE,'timber',{nx:Math.round((b-a)/3),foot:0,rails:[],holes:[...up,...skip]});
      const seg=skip.length?[[a,skip[0][0]],[skip[0][1],b]]:[[a,b]]; seg.forEach(([p,q])=>[FB+FL,FB+2*FL].forEach((y,i)=>{ F.bb(L,p,q,y-.2,y+.2,0,.5,i?C.WHT:shade(C.POST,.1)); })); if(!skip.length) return; [a+.25,-7.6,16.4,b-.25].forEach(s=>F.bb(L,s-.2,s+.2,FB,FB+2*FL,0,.42,shade(C.POST,.1))); };
    walls(FX,FZ0,FZ1,S,[mid]); walls(FZ,FX0,FX1,[7.3,11.7]); walls(flip(face('x',FX0)),FZ0,FZ1,[]); walls(flip(face('z',FZ0)),FX0,FX1,[]);
    C.tileroof({x0:FX0,x1:FX1,z0:FZ0,z1:FZ1,y:FE,h:4.7,over:1.1,kind:'irimoya',ax:'z',cols:KU,gable:'lattice',eave:'wood',tw:.92,th:.82}); [-12.4,15].forEach(z=>z>0&&lamp(FX,16.4,FB+4.1)); }

  // ---------- portico: six dark posts on a granite terrace, wide undulating gable, the board, lit paper screens behind ----------
  { const z0=PZ0-1.2, z1=PZ1+1.2, X=PX-1.0, F=face('x',PX), G=face('x',FX1), S=[]; block(FX1,PX,z0,z1,0,FB,m.slab); C.wall(F,z0,z1,.02,FB,'stone',{}); [face('z',z1),flip(face('z',z0))].forEach(E=>C.wall(E,FX1,PX,.02,FB,'stone',{}));
    for(let i=0;i<4;i++) for(let j=0;j<7;j++) bb(S,PX,PX+.32*(4-i),0,FB*(i+1)/4,PZ0-.4+j*1.83+.02,PZ0-.4+(j+1)*1.83-.02,shade(C.ISHI[2],.1)); for(let i=0;i<4;i++) for(let j=0;j<8;j++) bb(S,FX1+i*1.34+.03,FX1+(i+1)*1.34-.03,FB,FB+.08,z0+j*1.8+.03,z0+(j+1)*1.8-.03,shade(pick(C.ISHI),.1)); mesh(S);
    const d=C.shoji(G,PZ0,PZ1,FB+.4,FB+3.9,{n:8,kick:.25}), u=C.koshi(G,PZ0,PZ1,FB+FL+.5,FB+FL+4,{warm:.8,step:.6}); C.wall(G,z0,z1,FB,PY+.2,'sugi',{holes:[d,u]}); G.bb(L,z0,z1,FB+FL-.2,FB+FL+.2,0,.5,shade(C.POST,.1));
    PCOL.forEach(z=>{ L.push([at(cy(.46,.5,PY-FB-.5,12),X,(PY+FB+.4)/2,z),shade(C.POST,.1)]); bb(L,X-.75,X+.75,FB,FB+.45,z-.75,z+.75,shade(C.ISHI[2],.08)); bb(L,X-.62,X+.62,PY-.75,PY-.35,z-.95,z+.95,shade(C.POST,.1)); bb(L,FX1,X,PY-1.0,PY-.6,z-.2,z+.2,shade(C.POST,.1)); });
    bb(L,X-.35,X+.35,PY-.4,PY+.1,z0+.2,z1-.2,shade(C.POST,.1)); bb(L,X-.25,X+.25,PY-3.5,PY-3.0,z0+.7,z1-.7,shade(C.POST,.1)); C.hsign(face('x',X+.45),ZC,PY-1.6,'士官学校',{size:2.2,style:'white'});
    C.karahafu(face('x',FX1),PZ0-1.9,PZ1+1.9,PY,4.1,{d:PX-FX1+.5,back:2.2,k:1.35,cols:KU}); flag(FX1+1.2,ZC,7.4,PY+3.8,.8); }

  // ---------- lecture hall: a sweep of black tiles rising to the back, cedar wall with tall lattice slots ----------
  { const n=5, xs=[...Array(n+1)].map((_,i)=>HX1-(HX1-HX0)*i/n), pts=[...Array(13)].map((_,i)=>{ const x=HX1-(HX1-HX0)*i/12; return [x,hy(x)-.1]; }); H.extrude([[HX0,0],[HX1,0],...pts],HZ1-HZ0-.1,m.black,(HZ0+HZ1)/2,H.root,0);
    for(let i=0;i<n;i++){ const xa=xs[i]+(i?.35:1),xb=xs[i+1], ya=hy(xs[i])+(i?0:-.45), yb=hy(xb); C.hisashi(face('x',xb),HZ0-.7,HZ1+.8,ya+.05,xa-xb,{h:yb-ya+.05,cols:KU,tw:.92,th:.82,brackets:0,eave:i?'wood':'white'}); }
    const FZ=face('z',HZ1), top=x=>hy(x)-.12, W=[[-17.8,12.6],[-12.8,12],[-7.8,10.6],[-2.8,8.4]], hs=W.map(([c,t])=>C.koshi(FZ,c-1.3,c+1.3,1.7,t,{warm:.3,step:.52})); const dr=[.6,4.2,0,3.4]; C.wall(FZ,HX0,HX1,.02,1.1,'stone',{holes:[dr]}); C.wall(FZ,HX0,HX1,1.1,HH,'sugi',{top,holes:[...hs,dr]}); [HX0+.25,-15.3,-10.3,-5.3,-.3].forEach(s=>FZ.bb(L,s-.22,s+.22,1.1,top(s+.2)-.1,0,.5,shade(C.POST,.1)));
    for(let i=0;i<12;i++) FZ.bar(L,[pts[i][0],pts[i][1]-.35],[pts[i+1][0],pts[i+1][1]-.35],.6,.62,C.WHT); trim(FZ,HX0,HX1,6.9,.42); FZ.bb(L,.8,4.0,.05,3.3,.02,.2,shade(C.POST,.1)); C.shoji(FZ,1.1,3.7,.3,3.1,{n:2,kick:.3}); C.hisashi(FZ,.1,4.6,3.5,1.4,{cols:KU});
    C.wall(flip(face('x',HX0)),HZ0,HZ1,.02,HH-.1,'sugi',{}); C.wall(flip(face('z',HZ0)),HX0,HX1,KE-.2,HH,'sugi',{top}); FZ.bb(L,HX0-.3,HX0+.2,0,HH+.2,0,.5,C.WHT);
    // smoke-vent dormers on the slope, ridge at the top edge
    [3.5,9.8,16].forEach(z=>C.koshiyane(-13.6,z,hy(-13.6)+.1,3.4,2.4,{h:1.0,ax:'z',cols:KU})); for(let i=0;i<14;i++) bb(L,HX0-.35,HX0+.35,HH,HH+.75,HZ0-.7+i*1.64+.02,HZ0-.7+(i+1)*1.64-.02,i%2?KU[0]:shade(KU[1],.1)); }

  // ---------- link: low concrete box with an atrium light ----------
  { block(KX0,KX1,KZ0,KZ1,0,KE,m.slab); const y=flat(KX0,KX1,KZ0,KZ1,KE,{p:.7}), S=[]; for(let i=0;i<8;i++) for(let j=0;j<4;j++) bb(S,-14+i*1.6+.06,-14+(i+1)*1.6-.06,y,y+.5,-10.4+j*1.9+.06,-10.4+(j+1)*1.9-.06,shade([80,116,128],.35)); mesh(S,m.pane); bb(L,-14.2,-1,y,y+.3,-10.6,-2.6,DK); C.wall(flip(face('x',KX0)),KZ0,KZ1,.02,KE,'conc',{}); }

  // ---------- classroom wing: fair-faced concrete, ribbon windows, thin tiled eave, tanks and air conditioners ----------
  { const o={x0:WX0,x1:WX1,z0:WZ0,z1:WZ1}, ys=[0,1,2,3].map(f=>1+f*WFL+2.0); block(WX0,WX1,WZ0,WZ1,0,WE,m.slab); [[face('z',WZ1),WX0,WX1,9],[face('x',WX1),WZ0,WZ1,2],[flip(face('z',WZ0)),WX0,WX1,9],[flip(face('x',WX0)),WZ0,WZ1,2]].forEach(([F,a,b,n])=>{ const S=C.spread(a,b,n),w=(b-a)/n-.7,hs=C.mado(F,S,ys,w,1.9,{warm:.2}); C.wall(F,a,b,.02,WE,'conc',{holes:hs}); [1,2,3].forEach(f=>F.bb(L,a,b+.1,1+f*WFL-.12,1+f*WFL+.16,0,.55,shade(C.CONCJ[2],.05))); });
    const y=C.tileroof({...o,x0:WX0+.6,x1:WX1,y:WE,h:.85,run:.8,over:.85,kind:'skirt',cols:KU,tw:.85,th:.68}).top; C.watertank(-17.6,y,-17,{w:3.2,d:2.6,h:2.1,leg:1.7}); C.watertank(-13.4,y,-17,{w:3.2,d:2.6,h:2.1,leg:1.7}); C.acroof(-3.6,y,-15.6,6,{ax:'x',k:1.5}); C.acroof(-3.6,y,-18.8,6,{ax:'x',k:1.5}); }

  // ---------- drill tower: concrete shaft, openings and balconies to the sun, red and white top, tiled hat ----------
  { const FX=face('x',TX1), FZ=face('z',TZ1), OZ=[[-20.1,-18.3],[-17.4,-15.6]], hx=[], hz=TOP.map(y=>[12.8,14.8,y+.4,y+2]); block(TX0,TX1,TZ0,TZ1,0,TE,m.slab); TOP.forEach((y,k)=>OZ.forEach(([a,b],i)=>{ if((k+i)%2===0||k===4) hx.push([a,b,y,y+2.4]); }));
    const RB=TE-4.6; [[FX,TZ0,TZ1,hx],[FZ,TX0,TX1,hz],[flip(face('x',TX0)),TZ0,TZ1,[]],[flip(face('z',TZ0)),TX0,TX1,[]]].forEach(([F,a,b,hs])=>{ C.wall(F,a,b,.02,RB,'conc',{holes:hs}); for(let r=0;r<4;r++) for(let i=0;i<5;i++) F.bb(L,a+(b-a)*i/5+.02,a+(b-a)*(i+1)/5-.02,RB+r*1.15+.03,RB+(r+1)*1.15-.03,0,.26,shade(r%2?[238,236,228]:C.ORANGE,.1)); });
    const B=[]; hx.forEach(([a,b,y0,y1])=>{ FX.bb(B,a,b,y0,y1,-.6,.02,[14,14,16]); [[y0-.16,y0],[y1,y1+.14]].forEach(([p,q])=>FX.bb(L,a-.12,b+.12,p,q,0,.36,C.WHT)); }); mesh(B); C.mado(FZ,[13.8],TOP.map(y=>y+1.2),2,1.6,{warm:.3});
    [TOP[1],TOP[3]].forEach(y=>{ for(let i=0;i<5;i++) FX.bb(L,TZ0+.4+i*1.16+.03,TZ0+.4+(i+1)*1.16-.03,y-.2,y,0,1.6,shade([150,154,156],.2)); FX.bb(L,TZ0+.3,TZ1-.3,y-.45,y-.2,0,1.6,DK); [TZ0+.4,TZ1-.4].forEach(z=>L.push([bg([TX1,y-1.6,z],[TX1+1.5,y-.3,z],.08,.08,4),DK])); [.55,1.1].forEach(h=>{ FX.bb(L,TZ0+.4,TZ1-.4,y+h-.05,y+h+.05,1.5,1.6,YEL); [TZ0+.4,TZ1-.4].forEach(z=>FX.bb(L,z-.05,z+.05,y+h-.05,y+h+.05,0,1.6,YEL)); }); for(let i=0;i<=4;i++) FX.bb(L,TZ0+.4+i*1.45-.05,TZ0+.4+i*1.45+.05,y,y+1.1,1.5,1.6,YEL); });
    const y=flat(TX0,TX1,TZ0,TZ1,TE,{p:1.0,o:.3}), cx=(TX0+TX1)/2, cz=(TZ0+TZ1)/2; trim(FX,TZ0,TZ1+.3,RB-.45,.5); trim(FZ,TX0-.3,TX1+.3,RB-.45,.5); [[TX0+.4,TZ0+.4],[TX1-.4,TZ0+.4],[TX0+.4,TZ1-.4],[TX1-.4,TZ1-.4]].forEach(([x,z])=>bb(L,x-.22,x+.22,y,y+3.5,z-.22,z+.22,shade(C.POST,.1))); block(TX0+.2,TX1-.2,TZ0+.2,TZ1-.2,y+3.1,y+3.5,m.dark);
    C.tileroof({x0:TX0+.2,x1:TX1-.2,z0:TZ0+.2,z1:TZ1-.2,y:y+3.5,h:2.7,over:.85,kind:'irimoya',ax:'x',cols:KU,gable:'white',eave:'wood',tw:.72,th:.64,band:0});
    [-19.6,-16].forEach(z=>{ L.push([bg([TX1-.6,y+1.4,z],[TX1+2,y+1.4,z],.12,.12,6),YEL],[bg([TX1-.2,y,z],[TX1+1.4,y+1.4,z],.08,.08,4),YEL]); c8(L,TX1+1.9,y+.9,z,.16,.5,DK); L.push([bg([TX1+1.9,y+1,z],[TX1+1.9,.15,z+.25],.035,.035,3),[40,38,36]]); }); L.push([bg([TX1+1.9,TOP[3]+1.2,-17.8],[TX1+1.9,.15,-17.5],.035,.035,3),[40,38,36]]);
    for(let k=0;k<4;k++) L.push([bg([cx,y+6+k*1.0,cz],[cx,y+7+k*1.0,cz],.12-.02*k,.1-.02*k,6),k%2?[236,234,226]:C.ORANGE]); add(new THREE.SphereGeometry(.24,8,6),m.lamp,cx,y+10.1,cz);
    for(let i=0;i<3;i++) bb(L,TX1+.6,TX1+3,0,.45,TZ0+.5+i*1.95,TZ0+2.35+i*1.95,shade([96,108,70],.15)); FZ.bb(L,11.4,13,.05,2.8,.15,.4,shade(C.POST,.1)); C.hisashi(FZ,11,13.4,2.9,1.2,{cols:KU,tw:.55,th:.5}); lamp(FZ,14.8,3.4); }

  // ---------- gun on its granite plinth, finish ----------
  { const gx=17.4,gz=15.2,y0=1; bb(L,gx-2.6,gx+2.6,0,y0,gz-1.7,gz+1.7,C.ISHI[1]); bb(L,gx-2.75,gx+2.75,y0-.15,y0,gz-1.85,gz+1.85,C.ISHI[2]); [-1,1].forEach(o=>{ L.push([at(cy(.62,.62,.22,14),gx+.3,y0+.62,gz+o*1.05,PI/2),[40,40,38]],[at(cy(.3,.3,.3,10),gx+.3,y0+.62,gz+o*1.05,PI/2),OD]); L.push([bg([gx+.2,y0+.55,gz+o*.35],[gx-2.3,y0+.1,gz+o*1.1],.12,.12,4),OD]); }); bb(L,gx-.2,gx+.9,y0+.6,y0+1.2,gz-.6,gz+.6,OD); bb(L,gx+.7,gx+.8,y0+.6,y0+1.9,gz-1,gz+1,OD); L.push([bg([gx,y0+1.15,gz],[gx+2.4,y0+1.85,gz],.16,.13,10),OD],[bg([gx+2.3,y0+1.82,gz],[gx+2.6,y0+1.9,gz],.2,.2,10),[64,74,52]]); }
  mesh(L); mesh(Q,m.sign); tufts([[-20.8,21],[18.6,-12.6],[16.6,20.4],[4.8,20.8]]);
}});
}
