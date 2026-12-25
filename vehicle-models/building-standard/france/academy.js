// French military academy (fr-academy), 4 × 4 tiles: the same plan as `academy`. Kept: the formal parade front with six round columns facing
// the sun, the lecture hall whose curved roof sweeps up behind it, the glazed link, the long classroom wing, the tall drill tower with its
// openings, balconies, davits and ropes, the flag over the entrance and the gun on its plinth.
// French: a royal military school in near-white ashlar. Channelled ground floor, tall casements with cornices and iron rails, giant pilasters, a
// square slate dome with a clock over the columns, ÉCOLE MILITAIRE on the frieze, stone dormers in low slate roofs, a slate mansard with chimney pots
// on the classroom wing and a standing-seam zinc roof on the hall. It is whiter, longer and more classical than the headquarters, with no stone tower.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const FX0=5, FX1=14, FZ0=-12, FZ1=21, FL=4.6, FB=1.2, FE=FB+3*FL;                 // parade front block: 3 tall floors on a stone plinth
const PZ0=-1.5, PZ1=10.5, PX=19.4, PE=FE+.2;                                     // portico: span on the facade, front line, entablature base
const PCOL=[-1,1.3,3.6,5.9,8.2,10.5].map(z=>z-.5+.5);                            // portico pillars (z)
const HX0=-20.5, HX1=4.6, HZ0=-1, HZ1=20.5, HL=8, HH=16.5;                       // lecture hall: curved roof from HL at +X up to HH at the back
const hy=x=>HL+(HH-HL)*Math.sin(Math.min(1,Math.max(0,(HX1-x)/(HX1-HX0)))*Math.PI/2);
const WX0=-21, WX1=9.4, WZ0=-21, WZ1=-12.6, WFL=3.8, WE=1.0+4*WFL;               // classroom wing: 4 floors
const KX0=-20.5, KX1=4.6, KZ0=-12.6, KZ1=-1, KE=8.4;                             // glazed link between hall and wing
const TX0=10.6, TX1=17.2, TZ0=-21, TZ1=-14.6, TE=33.5;                           // rappelling tower shaft
const TOP=[3.8,9.4,15,20.6,26.2];                                                // drill opening levels on the tower (bottom)
const ZC=(PZ0+PZ1)/2;                                                            // centre line of the parade front
const FW=[-9.4,-4.9,14.0,18.4], FP=[-11.5,-7.15,-2.75,11.75,16.2,20.5];          // front window and pilaster positions (z)
const A1=PE+2.75, A2=A1+2.5, A3=A2+3.2;                                           // stepped centre: tops of the entablature, first and second tier
const HWIN=[[-17.2,9.6],[-12.2,9.2],[-7.2,8.0],[-2.3,6.0]];                       // hall windows: centre x, height
const ZD=[[118,127,134],[109,118,126],[128,136,142],[102,111,119]];                 // weathered zinc
const roofs=C=>{ const g={mat:'slate'}; return {
  front:{x0:FX0,x1:FX1,z0:FZ0,z1:FZ1,y:FE+.3,h:2.9,run:1.35,over:.65,kind:'skirt',...g},
  wing:{x0:WX0,x1:WX1,z0:WZ0,z1:WZ1,y:WE,h:4.4,h1:3.3,run:1.15,over:.55,kind:'mansard',...g},
  tower:{kind:'tent',x:(TX0+TX1)/2,z:(TZ0+TZ1)/2,r:5.0,y:TE+3.6,h:3.4,n:4,fine:.8,s:.8,...g} }; };
// the hall roof: straight strips of seamed sheet following the curve, i from the low edge to the high one
const HN=7, hx=i=>HX1-(HX1-HX0)*i/HN, strip=(C,i,o={})=>{ const a=hx(i)+(i?0:1.2),b=hx(i+1)-(i===HN-1?.6:0),ya=hy(hx(i))-(i?0:.55)+.12,yb=hy(hx(i+1))+.12; return {kind:'lean',A:[a,ya,HZ1+.7],B:[a,ya,HZ0-.7],C:[b,yb,HZ0-.7],D:[b,yb,HZ1+.7],mat:'zinc',cols:ZD,band:0,s:i?.35:.8,th:4,tw:1.0,...o}; };
const PK=[[232,226,208],[223,216,197],[239,234,219],[214,206,188]];                    // near-white ashlar
const DOME=[13.0,3.35,5.3];                                                        // square dome: centre x, half width, height
// stone vase on a block
const vase=(H,L,x,y,z,k)=>{ const {at,cy,bb,THREE}=H,q=[230,222,202]; bb(L,x-.42*k,x+.42*k,y,y+.8*k,z-.42*k,z+.42*k,q); L.push([at(cy(.2*k,.3*k,.3*k,8),x,y+.95*k,z),q],[at(cy(.48*k,.24*k,.7*k,10),x,y+1.4*k,z),q],[at(new THREE.SphereGeometry(.34*k,8,6),x,y+1.85*k,z),q]); };
const DK=[52,60,66], LT=[255,226,160];

registerBuilding({ id:'fr-academy', name:'French Military Academy', role:'Trains officers and elite infantry · 4 × 4 tiles', dist:114, ty:13, seed:79,

build(H){
  const C=FR(H), RF=roofs(C), {flip}=C, Wq=C.ST;
  const {STEEL,GLASS,WARM,THREE,add,extrude,root,m,PI,R,cy,at,bg,bb,shade,pick,face,trim,glaze,unit,mesh,GEO,block,flat,flag,YEL,c8,tufts}=H;
  const lamp=(L,Q,F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.85,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.12,.78,LT); };
  // one classical front: stone plinth, channelled ground floor, ashlar above, giant pilasters, cornice
  const front=(F,a,b,S,P,{skip=[],w=1.5}={})=>{ const W=[0,1,2].map(f=>S.map(s=>[s,FB+f*FL+2.35])), h=[2.6,3.0,2.5], hs=[...skip]; W.forEach((p,f)=>{ C.fenetres(F,p,w,h[f],{style:f===0?'plain':f===1?'corniche':'stone',rail:f===1?1:0,warm:.14}); hs.push(...C.holes(p,w,h[f])); });
    C.rustic(F,a,b,.02,FB,{cols:C.GRANIT,h:.6,holes:skip}); C.rustic(F,a,b,FB,FB+FL-.2,{cols:PK,d1:.24,h:.72,holes:hs}); C.stringcourse(F,a,b,FB+FL,{h:.45,d:.45}); C.wall(F,a+.02,b-.02,FB+FL+.05,FE-.05,'ashlar',{cols:PK,holes:hs}); C.pilasters(F,P,FB+FL+.1,FE-.75,{w:.85,d:.42}); C.cornice(F,a,b,FE+.2,{h:1.0,d:.6,bs:1.1}); };

  // ---------- parade front: three tall floors, two bays on each side of the columns ----------
  { const FX=face('x',FX1), FZ=face('z',FZ1), mid=[PZ0-.7,PZ1+.7,0,FE]; block(FX0,FX1,FZ0,FZ1,0,FE+.3,m.slab);
    front(FX,FZ0,FZ1,FW,FP,{skip:[mid]}); front(FZ,FX0,FX1,[7.4,11.6],[5.45,9.5,13.55]); C.wall(flip(face('x',FX0)),FZ0,FZ1,.05,FE,'ashlar',{cols:PK,}); C.wall(flip(face('z',FZ0)),FX0,FX1,.05,FE,'ashlar',{cols:PK,}); C.cornice(flip(face('z',FZ0)),FX0,FX1,FE+.2,{h:1,d:.6});
    const y=C.seamroof(RF.front).top; unit(8.6,y,-7.6,2.6,1.3,3.2,2); unit(8.6,y,16.4,2.4,1.2,2.6,1); [...FW].forEach(z=>C.lucarne(RF.front,'x+',z,{t:.05,w:1.5,h:2.0})); [7.4,11.6].forEach(x=>C.lucarne(RF.front,'z+',x,{t:.05,w:1.5,h:2.0})); }

  // ---------- portico: six round white columns, arched entrance behind, steps ----------
  { block(FX1,PX,PZ0-1.2,PZ1+1.2,0,FB,m.slab); C.rustic(face('x',PX),PZ0-1.1,PZ1+1.1,.02,FB,{cols:C.GRANIT,h:.6}); C.rustic(face('z',PZ1+1.2),FX1,PX,.02,FB,{cols:C.GRANIT,h:.6});
    { const S=[]; for(let i=0;i<4;i++) for(let j=0;j<6;j++) bb(S,PX,PX+.32*(4-i),0,FB*(i+1)/4,PZ0-.4+j*2.13+.01,PZ0-.4+(j+1)*2.13-.01,shade(C.STONE,.07)); for(let i=0;i<3;i++) for(let j=0;j<8;j++) bb(S,FX1+i*1.8+.02,FX1+(i+1)*1.8-.02,FB,FB+.04,PZ0-1.2+j*1.8+.02,PZ0-1.2+(j+1)*1.8-.02,shade(C.STONE,.12)); [PZ0-1.2,PZ1+1.2].forEach(z=>bb(S,PX-.2,PX+1.3,0,FB+.5,z-.35,z+.35,shade(C.STONE,.05))); mesh(S); }
    { const G=face('x',FX1), P=[1.15,ZC,ZC+3.35].map(z=>[z,FB+.1]); P[0][0]=ZC-3.35; C.archwins(G,P,2.3,10.6,{cols:PK,ring:[Wq,PK[1]],warm:.45,nx:3,ny:7}); C.wall(G,PZ0-.7,PZ1+.7,FB,FE,'ashlar',{cols:PK,holes:C.archholes(P,2.3,10.6)}); P.forEach(([z])=>C.portefen(G,z,1.9,3.2,{y0:FB+.05,q:C.PINE})); }
    const L=[],n=8,dh=(PE-FB-.8)/n; PCOL.forEach(z=>{ for(let j=0;j<n;j++){ const y0=FB+.4+j*dh, r=.7-j*.014; L.push([at(cy(r-.014,r,dh-.03,16),PX-1.0,y0+dh/2,z),shade(Wq,.07)]); } bb(L,PX-1.95,PX-.05,FB,FB+.4,z-.95,z+.95,C.STONE); L.push([at(cy(.98,.62,.7,12),PX-1.0,PE-.75,z),shade(Wq,.06)]); bb(L,PX-1.95,PX-.05,PE-.4,PE,z-.95,z+.95,Wq); }); mesh(L);
    // entablature with the name, cornice, balustrade
    const x1=PX+.1, Fp=face('x',x1), Fs=face('z',PZ1+1.3), Fb=flip(face('z',PZ0-1.3)), a=PZ0-1.3, b=PZ1+1.3; block(FX1-.2,x1,a,b,PE,A1-.1,m.slab);
    [[Fp,a,b],[Fs,FX1,x1],[Fb,FX1,x1]].forEach(([F,s0,s1])=>{ C.stringcourse(F,s0,s1,PE+.25,{h:.4,d:.25}); C.wall(F,s0+.02,s1-.02,PE+.3,A1-.7,'ashlar',{cols:PK,len:1.6,h:.7}); C.cornice(F,s0,s1,A1,{h:.8,d:.4,bs:.9,e1:F===Fp?1:0}); });
    C.hsign(face('x',x1+.05),ZC,PE+1.2,'ÉCOLE MILITAIRE',{size:.98,bg:C.SIGNBURG,pad:.35}); trim(face('x',x1+.42),a-.4,b+.4,A1-.22,.34); trim(face('z',b+.42),FX1,x1+.4,A1-.22,.34);
    block(FX0+1,x1+.4,a-.4,b+.4,A1-.12,A1,m.deck); C.balustrade(face('x',x1+.35),a,b,A1,{h:.95,step:2.9}); C.balustrade(face('z',b+.3),FX1+.6,x1+.3,A1,{h:.95,step:2.6});
    { const O=[]; [a+.3,b-.3].forEach(z=>vase(H,O,x1-.2,A1,z,1.25)); mesh(O); const Q=[]; PCOL.slice(0,-1).forEach(z=>bb(Q,PX-3.2,PX-2.4,PE-.1,PE,z+.9,z+1.4,LT)); mesh(Q,m.sign); } }

  // ---------- centre: an attic storey, a drum with a clock, a square slate dome ----------
  { const [xm,dr,dh]=DOME, T1=[7.4,PX-1.4,PZ0+1.0,PZ1-1.0], T2=[xm-dr,xm+dr,ZC-dr,ZC+dr];
    [[T1,A1,A2,3],[T2,A2,A3,0]].forEach(([[x0,x1,z0,z1],y0,y1,n])=>{ block(x0,x1,z0,z1,y0,y1,m.slab); [face('x',x1),face('z',z1),flip(face('x',x0)),flip(face('z',z0))].forEach((F,k)=>{ const [a,b]=k%2?[x0,x1]:[z0,z1], c=(a+b)/2; let hs=[]; if(n&&k<2){ const P=C.spread(a+.6,b-.6,3).map(s=>[s,(y0+y1)/2-.15]); C.ovale(F,P,1.0,1.2,{warm:.3}); hs=C.holes(P,.9,1.1); } else if(!n&&k===1){ const P=[[c,(y0+y1)/2-.25]]; C.fenetres(F,P,1.3,1.9,{style:'corniche',k:.7,warm:.3}); hs=C.holes(P,1.3,1.9); }
      C.wall(F,a+.02,b-.02,y0,y1-.4,'ashlar',{cols:PK,len:1.5,h:.66,holes:hs}); C.pilasters(F,n?[a+.35,b-.35]:[a+.4,b-.4],y0,y1-.5,{w:.7,d:.28}); C.cornice(F,a,b,y1,{h:.7,d:.45,bs:.8,e0:1,e1:1}); }); });
    C.horloge(face('x',T2[1]+.05),ZC,(A2+A3)/2-.05,1.15); trim(face('x',T2[1]+.42),T2[2]-.4,T2[3]+.4,A3-.2,.3); trim(face('z',T2[3]+.42),T2[0]-.4,T2[1]+.4,A3-.2,.3);
    C.cloche(xm,ZC,A3,dr,dh,{prof:'dome',fine:.85,epi:1}); [-1,1].forEach(e=>C.crest([xm+.7*e,A3+dh-.1,ZC-.7],[xm+.7*e,A3+dh-.1,ZC+.7],{h:.6,step:.45}));
    { const O=[]; [[T1[1]-.6,T1[3]-.6],[T1[1]-.6,T1[2]+.6],[T1[0]+.6,T1[3]-.6]].forEach(([x,z])=>vase(H,O,x,A2,z,1.0)); mesh(O); }
    flag(PX-2.2,PZ0+2.0,7.0,A2,.75); }

  // ---------- lecture hall: curved zinc roof sweeping up from behind the front, tall arched windows on the shaded face ----------
  { const n=12, P=[]; for(let i=0;i<=n;i++){ const x=HX1-(HX1-HX0)*i/n; P.push([x,hy(x)-.05]); } extrude([[HX0,0],[HX1,0],...P],HZ1-HZ0,m.slab,(HZ0+HZ1)/2,root,0);
    for(let i=0;i<HN;i++) C.seamroof(strip(C,i));
    const FZ=face('z',HZ1), top=x=>hy(x)-.25, hs=[]; HWIN.forEach(([x,h])=>{ const p=[[x,2.0]]; C.archwins(FZ,p,2.0,h,{cols:PK,ring:[Wq,PK[1]],warm:.2,nx:2,ny:Math.round(h/1.5)}); hs.push(...C.archholes(p,2.0,h)); });
    const D=[1.2,3.6,0,3.3]; C.wall(FZ,HX0+.02,HX1-.02,1.2,HH,'ashlar',{cols:PK,top,holes:[...hs,D]}); C.rustic(FZ,HX0,HX1,.02,1.2,{cols:C.GRANIT,h:.6,holes:[D]}); C.doors(FZ,2.4,2.0,2.9,{}); C.wall(flip(face('x',HX0)),HZ0,HZ1,.05,HH-.1,'ashlar',{cols:PK,}); C.wall(flip(face('z',HZ0)),HX0,HX1,.05,HH,'ashlar',{cols:PK,top});
    [HX0+.45,-14.7,-9.7,-4.7,.2].forEach(x=>C.pilasters(FZ,[x],1.2,top(x)-.5,{w:.85,d:.42}));
    // stone raking cornice under the curved edge
    { const L=[]; for(let i=0;i<HN;i++){ const a=hx(i),b=hx(i+1),k=3; for(let j=0;j<k;j++){ const xa=a+(b-a)*j/k,xb=a+(b-a)*(j+1)/k; FZ.bar(L,[xa,hy(a)+(hy(b)-hy(a))*j/k-.3],[xb+.03,hy(a)+(hy(b)-hy(a))*(j+1)/k-.3],.42,.55,shade(Wq,.06)); } } mesh(L); }
    trim(FZ,HX0,.9,1.45,.45);
    { const L=[],Q=[]; FZ.bb(L,.9,3.9,3.4,3.65,0,1.4,C.ZINC[3]); lamp(L,Q,FZ,-9.7+.9,5.0); lamp(L,Q,FZ,-14.7+.9,5.0); [[-13.5,4],[-13.5,14]].forEach(([x,z])=>{ bb(L,x-.8,x+.8,hy(x)-.6,hy(x)+1.3,z-.8,z+.8,[176,180,182]); bb(L,x-1.05,x+1.05,hy(x)+1.3,hy(x)+1.5,z-1.05,z+1.05,DK); }); mesh(L); mesh(Q,m.sign); }
    { const S=[]; for(let i=0;i<8;i++) for(let j=0;j<2;j++){ const x=-7.4-j*1.15,k=(hy(x+.1)-hy(x-.1))/.2; S.push([at(GEO(1.0,.2,1.5),x,hy(x)+.42,HZ0+2.6+i*2.1,0,0,Math.atan(k)),shade([70,104,118],.35)]); } mesh(S,m.pane); } }

  // ---------- glazed link between hall and wing ----------
  { block(KX0,KX1,KZ0,KZ1,0,KE,m.slab); const y=flat(KX0,KX1,KZ0,KZ1,KE,{p:.7}); const S=[]; for(let i=0;i<8;i++) for(let j=0;j<4;j++) bb(S,-14+i*1.6+.06,-14+(i+1)*1.6-.06,y,y+.5,-10.4+j*1.9+.06,-10.4+(j+1)*1.9-.06,shade([80,116,128],.35)); mesh(S,m.pane); { const L=[]; bb(L,-14.2,-1,y,y+.3,-10.6,-2.6,DK); mesh(L); }
    C.wall(face('x',KX1),KZ0,KZ1,.05,KE,'ashlar',{cols:PK,}); }

  // ---------- classroom wing: four floors of casements, slate mansard with dormers ----------
  { const FZ=face('z',WZ1), FX=face('x',WX1), Y=[0,1,2,3].map(f=>1.0+f*WFL+2.0), SX=C.spread(WX0+.4,WX1-.4,8), SZ=[-18.8,-14.8]; block(WX0,WX1,WZ0,WZ1,0,WE,m.slab);
    [[FZ,WX0,WX1,SX],[FX,WZ0,WZ1,SZ],[flip(face('z',WZ0)),WX0,WX1,SX],[flip(face('x',WX0)),WZ0,WZ1,SZ]].forEach(([F,a,b,S],k)=>{ const P=C.grid(S,Y),h=C.holes(P,1.45,2.35); C.fenetres(F,P,1.45,2.35,{style:'plain',warm:.15}); C.rustic(F,a,b,.02,1.0,{cols:C.GRANIT,h:.5}); C.wall(F,a+.02,b-.02,1.05,WE-.05,'ashlar',{cols:PK,holes:h}); C.stringcourse(F,a,b,1.0+WFL,{h:.35,d:.3}); C.cornice(F,a,b,WE-.1,{h:.75,d:.5,brackets:0}); const e=(b-a-.8)/S.length; C.pilasters(F,k%2?[a+.42,b-.42]:[a+.42,...[2,4,6].map(i=>a+.4+i*e),b-.42],1.0+WFL+.2,WE-.7,{w:.75,d:.34}); });
    C.seamroof(RF.wing); SX.forEach(s=>C.lucarne(RF.wing,'z+',s,{t:.06,w:1.5,h:2.1})); SZ.forEach(s=>C.lucarne(RF.wing,'x+',s,{t:.06,w:1.4,h:2.0})); [[-15.6,-17.6],[-4.6,-17.6]].forEach(([x,z])=>C.cheminee(x,z,WE+1.2,WE+6.4,{w:2.6,d:1.0,cols:PK})); C.downpipe(FZ,[-12,3],.1,WE-.8,{d:.4}); }

  // ---------- drill tower: white concrete panels, drill openings and balconies to the sun, davits and ropes, pointed slate roof ----------
  { const FX=face('x',TX1), FZ=face('z',TZ1); block(TX0,TX1,TZ0,TZ1,0,TE,m.slab);
    const OZ=[[-20.1,-18.3],[-17.4,-15.6]], hx=[]; TOP.forEach((y,k)=>OZ.forEach(([a,b],i)=>{ if((k+i)%2===0||k===4) hx.push([a,b,y,y+2.4]); })); const hz=TOP.map(y=>[12.8,14.8,y+.4,y+2.0]);
    C.panels(FX,TZ0,TZ1,.05,TE-.05,{cols:C.CONCRETE,w:3.2,h:2.8,holes:hx}); C.panels(FZ,TX0,TX1,.05,TE-.05,{cols:C.CONCRETE,w:3.3,h:2.8,holes:hz}); C.panels(flip(face('x',TX0)),TZ0,TZ1,.05,TE-.05,{cols:C.CONCRETE,w:3.2,h:2.8}); C.panels(flip(face('z',TZ0)),TX0,TX1,.05,TE-.05,{cols:C.CONCRETE,w:3.3,h:2.8});
    { const B=[],L=[]; hx.forEach(([a,b,y0,y1])=>{ FX.bb(B,a,b,y0,y1,-.6,.08,[14,14,16]); FX.bb(L,a-.12,b+.12,y0-.16,y0,0,.36,[188,186,180]); FX.bb(L,a-.12,b+.12,y1,y1+.14,0,.3,[188,186,180]); }); hz.forEach(([a,b,y0,y1])=>{ FZ.bb(B,a,b,y0,y1,-.3,.08,[14,16,18]); }); mesh(B); mesh(L);
      const P=[]; hz.forEach(([a,b,y0,y1])=>{ for(let i=0;i<2;i++) for(let j=0;j<2;j++) FZ.bb(P,a+i*(b-a)/2+.07,a+(i+1)*(b-a)/2-.07,y0+j*(y1-y0)/2+.07,y0+(j+1)*(y1-y0)/2-.07,.08,.15,shade(pick(R()<.2?WARM:GLASS),.4)); }); mesh(P,m.pane); }
    // balconies: grated decks on brackets with yellow rails
    { const L=[]; [TOP[1],TOP[3]].forEach(y=>{ const d0=0,d1=1.6; for(let i=0;i<5;i++) FX.bb(L,TZ0+.4+i*1.16+.03,TZ0+.4+(i+1)*1.16-.03,y-.2,y,d0,d1,shade([150,154,156],.2)); FX.bb(L,TZ0+.3,TZ1-.3,y-.45,y-.2,d0,d1,DK); [TZ0+.4,TZ1-.4].forEach(z=>L.push([bg([TX1,y-1.6,z],[TX1+d1-.1,y-.3,z],.08,.08,4),DK])); [.55,1.1].forEach(h=>{ FX.bb(L,TZ0+.4,TZ1-.4,y+h-.05,y+h+.05,d1-.1,d1,YEL); [TZ0+.4,TZ1-.4].forEach(z=>FX.bb(L,z-.05,z+.05,y+h-.05,y+h+.05,d0,d1,YEL)); }); for(let i=0;i<=4;i++) FX.bb(L,TZ0+.4+i*1.45-.05,TZ0+.4+i*1.45+.05,y,y+1.1,d1-.1,d1,YEL); }); mesh(L); }
    // roof deck: posts carry the slate roof, davit arms over the sun side, ropes to the ground
    const y=flat(TX0,TX1,TZ0,TZ1,TE,{p:1.1,o:.3}); trim(FX,TZ0,TZ1+.3,TE-.8,.5); trim(FZ,TX0-.3,TX1+.3,TE-.8,.5); [[FX,TZ0,TZ1],[FZ,TX0,TX1]].forEach(([F,a,b])=>[8.9,20.1].forEach(q=>C.stringcourse(F,a,b,q+.4,{h:.35,d:.3})));
    { const L=[],cx=(TX0+TX1)/2,cz=(TZ0+TZ1)/2; [[TX0+.35,TZ0+.35],[TX1-.35,TZ0+.35],[TX0+.35,TZ1-.35],[TX1-.35,TZ1-.35]].forEach(([x,z])=>bb(L,x-.25,x+.25,TE,TE+3.6,z-.25,z+.25,shade(Wq,.05))); [TZ0+.35,TZ1-.35].forEach(c=>bb(L,TX0+.1,TX1-.1,TE+3.2,TE+3.6,c-.2,c+.2,Wq)); [TX0+.35,TX1-.35].forEach(c=>bb(L,c-.2,c+.2,TE+3.2,TE+3.6,TZ0+.1,TZ1-.1,Wq)); mesh(L);
      C.seamroof({...RF.tower,band:0}); 
      const D=[]; [-19.6,-16.0].forEach(z=>{ D.push([bg([TX1-.6,y+1.4,z],[TX1+2.0,y+1.4,z],.12,.12,6),YEL],[bg([TX1-.2,y,z],[TX1+1.4,y+1.4,z],.08,.08,4),YEL]); c8(D,TX1+1.9,y+.9,z,.16,.5,DK); D.push([bg([TX1+1.9,y+1.0,z],[TX1+1.9,.15,z+.25],.035,.035,3),[40,38,36]]); }); D.push([bg([TX1+1.9,TOP[3]+1.2,-17.8],[TX1+1.9,.15,-17.5],.035,.035,3),[40,38,36]]); mesh(D);
      add(new THREE.SphereGeometry(.22,8,6),m.lamp,cx,TE+8.9,cz); mesh([[bg([cx,TE+6.8,cz],[cx,TE+8.8,cz],.09,.06,6),[196,204,208]]]); }
    // crash mats at the foot of the ropes, a tower door, lamp
    { const L=[],Q=[]; for(let i=0;i<3;i++) bb(L,TX1+.6,TX1+3.0,0,.45,TZ0+.5+i*1.95,TZ0+2.35+i*1.95,shade([96,108,70],.15)); C.doors(FZ,12.2,1.4,2.6,{n:1}); FZ.bb(L,11.0,13.4,3.0,3.2,0,1.2,DK); lamp(L,Q,FZ,14.8,3.4); mesh(L); mesh(Q,m.sign); } }

  // ---------- finish: downpipes, lamps, the gun on its plinth ----------
  { const L=[],Q=[],ST=C.STONE; C.downpipe(face('x',FX1),[FZ0+.25,FZ1-.25],.1,FE-.8);
    [PZ0-2.6].forEach(z=>{ bb(L,PX+.2,PX+1.0,0,1.4,z-.4,z+.4,ST); bb(L,PX+.3,PX+.9,1.4,2.3,z-.3,z+.3,C.GRANIT[0]); });
    { const gx=17.4,gz=15.2,OD=[86,98,70],y0=1.0; bb(L,gx-2.6,gx+2.6,0,y0,gz-1.7,gz+1.7,ST); bb(L,gx-2.75,gx+2.75,y0-.15,y0,gz-1.85,gz+1.85,[226,220,206]); [-1,1].forEach(o=>{ L.push([at(cy(.62,.62,.22,14),gx+.3,y0+.62,gz+o*1.05,PI/2),[40,40,38]],[at(cy(.3,.3,.3,10),gx+.3,y0+.62,gz+o*1.05,PI/2),OD]); L.push([bg([gx+.2,y0+.55,gz+o*.35],[gx-2.3,y0+.1,gz+o*1.1],.12,.12,4),OD]); }); bb(L,gx-.2,gx+.9,y0+.6,y0+1.2,gz-.6,gz+.6,OD); bb(L,gx+.7,gx+.8,y0+.6,y0+1.9,gz-1.0,gz+1.0,OD); L.push([bg([gx,y0+1.15,gz],[gx+2.4,y0+1.85,gz],.16,.13,10),OD],[bg([gx+2.3,y0+1.82,gz],[gx+2.6,y0+1.9,gz],.2,.2,10),[64,74,52]]); } [-7.15,16.2].forEach(z=>lamp(L,Q,face('x',FX1),z,FB+FL-.6)); mesh(L); mesh(Q,m.sign); }
  tufts([[-20.8,21],[18.6,-12.6],[16.6,20.4],[4.8,20.8]]);
},

// 1: slabs, granite plinth of the front, the tower's first lift of panels, stone on pallets
build1(H){
  const C=FR(H);
  const {m,block,steelframe,siteboard,mesh,bb,shade,pick,CONC,PRIMER,YEL,skin,face}=H, G=[[150,148,142],[162,160,154]];
  block(FX0,FX1,FZ0,FZ1,0,.6,m.slab); block(FX1,PX,PZ0-1.2,PZ1+1.2,0,.6,m.slab); block(HX0,HX1,HZ0,HZ1,0,.4,m.slab); block(WX0,WX1,WZ0,WZ1,0,.6,m.slab); block(KX0,KX1,KZ0,KZ1,0,.4,m.slab); block(TX0,TX1,TZ0,TZ1,0,4.4,m.slab); C.panels(face('x',TX1),TZ0,TZ1,.05,4.4,{cols:C.CONCRETE,w:3.2,h:2.2}); C.panels(face('z',TZ1),TX0,TX1,.05,4.4,{cols:C.CONCRETE,w:3.3,h:2.2});
  steelframe(FX0+.4,FX1-.4,FZ0+.4,FZ1-.4,FE,{nx:2,nz:8,floors:3,upto:.22,brace:0,cols:G}); steelframe(WX0+.4,WX1-.4,WZ0+.4,WZ1-.4,WE,{nx:7,nz:2,floors:4,upto:.16,brace:0,cols:G});
  const L=[]; for(let i=0;i<4;i++) for(let k=0;k<3;k++) bb(L,-2+i*2.2,-.2+i*2.2,.4+k*.4,.76+k*.4,6,7.8,shade(pick(PK),.1)); for(let i=0;i<6;i++) bb(L,-14,-6,.4+(i>>1)*.36,.72+(i>>1)*.36,10+(i%2)*.6,10.45+(i%2)*.6,shade(PRIMER[0],.3));
  // shuttering and rebar standing out of the tower's first lift
  for(let i=0;i<6;i++) for(let j=0;j<2;j++) bb(L,TX0+.4+i*1.1,TX0+.48+i*1.1,4.4,6.2,TZ0+.4+j*5.6,TZ0+.48+j*5.6,[120,84,60]); [[TX1+.1,TZ0],[TX1+.1,TZ1]].forEach(([x,z])=>bb(L,x,x+.12,0,4.6,z-.06,z+.06,YEL)); mesh(L); siteboard(18.6,15,0); C.rustic(face('x',FX1),FZ0,FZ1,.02,FB+.6,{cols:C.GRANIT,h:.6}); C.rustic(face('z',FZ1),FX0,FX1,.02,FB+.6,{cols:C.GRANIT,h:.6}); block(FX1-.5,FX1-.02,FZ0+.1,FZ1-.02,0,FB+.5,m.slab); block(FX0+.1,FX1-.1,FZ1-.5,FZ1-.02,0,FB+.5,m.slab); C.rustic(face('x',PX),PZ0-1.1,PZ1+1.1,.02,.7,{cols:C.GRANIT,h:.35});
},

// 2: the front block's frame and floors, stone columns rising, bare rafters over front and wing, hall ribs, tower rising in its jump form
build2(H){
  const C=FR(H), RF=roofs(C);
  const {m,face,block,steelframe,siteboard,scaffold,skin,mesh,bb,bg,shade,CONC,PRIMER,STEEL,extrude,root}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any}, G=[[150,148,142],[162,160,154]];
  block(FX0,FX1,FZ0,FZ1,0,.6,m.slab); block(FX1,PX,PZ0-1.2,PZ1+1.2,0,FB,m.slab); block(HX0,HX1,HZ0,HZ1,0,.4,m.slab); block(WX0,WX1,WZ0,WZ1,0,.6,m.slab); block(KX0,KX1,KZ0,KZ1,0,.4,m.slab);
  steelframe(FX0+.3,FX1-.3,FZ0+.3,FZ1-.3,FE,{nx:2,nz:8,floors:3,brace:0,cols:G}); for(let f=1;f<=3;f++) block(FX0+.2,FX1-.2,FZ0+.2,FZ1-.2,FB+f*FL-.45,FB+f*FL-.15,m.slab);
  steelframe(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,WE,{nx:7,nz:2,floors:4,brace:0,cols:G}); for(let f=1;f<=4;f++) block(WX0+.2,WX1-.2,WZ0+.2,WZ1-.2,1.0+f*WFL-.45,1.0+f*WFL-.15,m.slab);
  { const h=[[PZ0-.7,PZ1+.7,0,FE],...C.holes(FW.map(s=>[s,FB+2.35]),1.7,2.6)],K=[],F=face('x',FX1); block(FX1-.5,FX1-.02,FZ0+.1,PZ0-.8,.5,FB+FL-.2,m.slab); block(FX1-.5,FX1-.02,PZ1+.8,FZ1-.02,.5,FB+FL-.2,m.slab); block(FX0+.1,FX1-.1,FZ1-.5,FZ1-.02,.5,FB+FL-.2,m.slab); FW.forEach(s=>F.bb(K,s-.85,s+.85,FB+1.05,FB+3.65,0,.05,[18,18,18])); mesh(K); C.rustic(F,FZ0,FZ1,.02,FB,{cols:C.GRANIT,h:.6,holes:h.slice(0,1)}); C.rustic(F,FZ0,FZ1,FB,FB+FL-.2,{cols:PK,d1:.24,h:.72,holes:h}); C.rustic(face('z',FZ1),FX0,FX1,.02,FB+FL-.2,{cols:PK,d1:.24,h:.72}); }
  { const L=[],n=8,dh=(PE-FB-.8)/n; PCOL.forEach((z,i)=>{ const k=[8,8,6,5,3,2][i]; for(let j=0;j<k;j++) L.push([H.at(H.cy(.686-j*.014,.7-j*.014,dh-.03,16),PX-1.0,FB+.4+(j+.5)*dh,z),shade(C.ST,.07)]); bb(L,PX-1.95,PX-.05,FB,FB+.4,z-.95,z+.95,C.STONE); }); mesh(L); }
  C.roofframe({...RF.wing,part:.35}); C.roofframe({...RF.front,deck:0,wood:0});
  // hall: curved steel ribs over low walls
  { const L=[]; for(let i=0;i<6;i++){ const z=HZ0+.4+i*(HZ1-HZ0-.8)/5; for(let k=0;k<10;k++){ const xa=HX1-(HX1-HX0)*k/10,xb=HX1-(HX1-HX0)*(k+1)/10; L.push([bg([xa,hy(xa),z],[xb,hy(xb),z],.22,.22,4),PRIMER[k%2]]); } [HX0+.3,HX1-.3].forEach(x=>bb(L,x-.2,x+.2,0,hy(x),z-.2,z+.2,PRIMER[2])); } mesh(L); C.brick(face('z',HZ1),HX0+.1,HX1-.1,.05,3.0,{cols:C.GRANIT,len:1.3,h:.55}); block(HX0+.2,HX1-.2,HZ1-.5,HZ1-.02,0,2.9,m.slab); }
  // tower: shaft cast to two thirds, jump form and its platform on top
  { const T=TE*.62; block(TX0,TX1,TZ0,TZ1,0,T,m.slab); C.panels(face('x',TX1),TZ0,TZ1,.05,T,{cols:C.CONCRETE,w:3.2,h:2.8}); C.panels(face('z',TZ1),TX0,TX1,.05,T,{cols:C.CONCRETE,w:3.3,h:2.8}); const L=[]; bb(L,TX0-.4,TX1+.4,T,T+2.6,TZ0-.4,TZ1+.4,[60,56,50]); for(let i=0;i<6;i++){ bb(L,TX1+.4,TX1+.6,T+.05,T+2.55,TZ0-.5+i*1.1+.04,TZ0-.5+(i+1)*1.1-.04,shade([180,148,100],.2)); bb(L,TX0-.5+i*1.25+.04,TX0-.5+(i+1)*1.25-.04,T+.05,T+2.55,TZ1+.4,TZ1+.6,shade([180,148,100],.2)); } bb(L,TX0-1.0,TX1+1.0,T-.3,T,TZ0-1.0,TZ1+1.0,[150,154,156]); for(let i=0;i<6;i++) bb(L,TX0-1.0+i*1.7,TX0-.9+i*1.7,T,T+1.1,TZ1+.9,TZ1+1.0,[224,170,40]); mesh(L); }
  scaffold(face('x',FX1),FZ0+.2,PZ0-1,FE-1.5); siteboard(18.6,15,0);
},

// 3: front block rendered with empty windows, columns up under a bare beam, attic and drum in rough stone under the bare ribs of the dome, hall roof half sheeted, wing under its roof, tower without its tent roof
build3(H){
  const C=FR(H), RF=roofs(C), {flip}=C, {m,face,block,siteboard,scaffold,flat,mesh,bb,bg,shade,at,cy,PRIMER,STEEL,extrude,root}=H;
  const dark=(F,P,w,h)=>{ const K=[]; P.forEach(([s,y])=>F.bb(K,s-w/2,s+w/2,y-h/2,y+h/2,0,.06,[18,18,18])); mesh(K); };
  block(FX0,FX1,FZ0,FZ1,0,FE+.3,m.slab); [[face('x',FX1),FZ0,FZ1,FW,FP,[[PZ0-.7,PZ1+.7,0,FE]]],[face('z',FZ1),FX0,FX1,[7.4,11.6],[5.45,9.5,13.55],[]]].forEach(([F,a,b,S,Pl,sk])=>{ const P=C.grid(S,[0,1,2].map(f=>FB+f*FL+2.35)),h=[...sk,...C.holes(P,1.7,2.7)]; dark(F,P,1.7,2.7); C.rustic(F,a,b,.02,FB,{cols:C.GRANIT,h:.6,holes:sk}); C.rustic(F,a,b,FB,FB+FL-.2,{cols:PK,d1:.24,h:.72,holes:h}); C.wall(F,a+.02,b-.02,FB+FL+.05,FE,'ashlar',{cols:PK,holes:h}); C.pilasters(F,Pl,FB+FL+.1,FE-.75,{w:.85,d:.42}); }); C.wall(flip(face('x',FX0)),FZ0,FZ1,.05,FE,'ashlar',{cols:PK,}); C.wall(flip(face('z',FZ0)),FX0,FX1,.05,FE,'ashlar',{cols:PK,});
  C.brick(face('x',FX1),PZ0-.7,PZ1+.7,FB,FE,{cols:C.GRANIT,len:1.3,h:.55,holes:[-3.35,0,3.35].map(o=>[ZC+o-1.15,ZC+o+1.15,FB,FB+9.6])}); [-3.35,0,3.35].forEach(o=>face('x',FX1).bx(ZC+o-1.15,ZC+o+1.15,FB,FB+9.6,-.1,.04,m.black)); C.seamroof(RF.front);
  block(FX1,PX,PZ0-1.2,PZ1+1.2,0,FB,m.slab); C.rustic(face('x',PX),PZ0-1.1,PZ1+1.1,.02,FB,{cols:C.GRANIT,h:.6});
  { const L=[],n=8,dh=(PE-FB-.8)/n; PCOL.forEach(z=>{ for(let j=0;j<n;j++) L.push([at(cy(.686-j*.014,.7-j*.014,dh-.03,16),PX-1.0,FB+.4+(j+.5)*dh,z),shade(C.ST,.07)]); bb(L,PX-1.95,PX-.05,FB,FB+.4,z-.95,z+.95,C.STONE); bb(L,PX-1.9,PX-.1,PE-.4,PE,z-.9,z+.9,C.WHITE); }); for(let i=0;i<7;i++) bb(L,FX1,PX+.1,PE+.5,PE+2.5,PZ0-1.2+i*2.2,PZ0-1.0+i*2.2,[176,120,70]); mesh(L); block(FX1-.2,PX+.1,PZ0-1.3,PZ1+1.3,PE,PE+.5,m.slab); block(FX0+2,PX-.6,PZ0-.8,PZ1+.8,PE+.4,A1-.1,m.slab); }
  { const x1=PX-1.4,z0=PZ0+1,z1=PZ1-1,[xm,dr,dh]=DOME; block(7.4,x1,z0,z1,A1-.1,A2,m.slab); block(xm-dr,xm+dr,ZC-dr,ZC+dr,A2-.1,A3,m.slab); [[face('x',x1),z0,z1,A1,A2],[face('z',z1),7.4,x1,A1,A2],[face('x',xm+dr),ZC-dr,ZC+dr,A2,A3],[face('z',ZC+dr),xm-dr,xm+dr,A2,A3]].forEach(([F,a,b,c,d])=>C.brick(F,a,b,c-.05,d,{cols:C.GRANIT,len:1.3,h:.55})); C.cloche(xm,ZC,A3,dr,dh,{prof:'dome',part:'frame'}); }
  scaffold(face('x',PX+.2),PZ0-1.4,PZ1+1.4,PE+2.2,.6);
  // hall: rendered wall with empty arches, low half of the curved roof sheeted, ribs above
  { const n=12,P=[]; for(let i=0;i<=n;i++){ const x=HX1-(HX1-HX0)*i/n; P.push([x,hy(x)-.05]); } extrude([[HX0,0],[HX1,0],...P],HZ1-HZ0,m.slab,(HZ0+HZ1)/2,root,0); const F=face('z',HZ1),hs=HWIN.map(([x,h])=>[x-1,x+1,2,2+h-.6]); hs.forEach(a=>F.bx(...a,-.1,.05,m.black)); C.wall(F,HX0,HX1,.05,HH,'ashlar',{cols:PK,top:x=>hy(x)-.25,holes:hs}); C.wall(flip(face('x',HX0)),HZ0,HZ1,.05,HH-.1,'ashlar',{cols:PK,});
    for(let i=0;i<4;i++) C.seamroof(strip(C,i)); const B=[]; for(let i=4;i<=HN;i++) bb(B,hx(i)-.15,hx(i)+.15,hy(hx(i))-.5,hy(hx(i))+.2,HZ0,HZ1,PRIMER[i%2]); mesh(B); for(let i=4;i<HN;i++) C.roofframe(strip(C,i)); }
  block(KX0,KX1,KZ0,KZ1,0,KE,m.slab); flat(KX0,KX1,KZ0,KZ1,KE,{p:.7});
  block(WX0,WX1,WZ0,WZ1,0,WE,m.slab); [[face('z',WZ1),WX0,WX1,C.spread(WX0+.4,WX1-.4,8)],[face('x',WX1),WZ0,WZ1,[-18.8,-14.8]],[flip(face('z',WZ0)),WX0,WX1,[]],[flip(face('x',WX0)),WZ0,WZ1,[]]].forEach(([F,a,b,S])=>{ const P=C.grid(S,[0,1,2,3].map(f=>1.0+f*WFL+2.0)); if(P.length) C.fenetres(F,P,1.45,2.35,{style:'plain',warm:0}); C.wall(F,a,b,.05,WE,'ashlar',{cols:PK,holes:C.holes(P,1.45,2.35)}); }); C.seamroof({...RF.wing,snow:0});
  { block(TX0,TX1,TZ0,TZ1,0,TE,m.slab); C.panels(face('x',TX1),TZ0,TZ1,.05,TE-.05,{cols:C.CONCRETE,w:3.2,h:2.8}); C.panels(face('z',TZ1),TX0,TX1,.05,TE-.05,{cols:C.CONCRETE,w:3.3,h:2.8}); flat(TX0,TX1,TZ0,TZ1,TE,{p:1.1,o:.3}); const B=[]; TOP.forEach(y=>[[-20.1,-18.3],[-17.4,-15.6]].forEach(([a,b])=>face('x',TX1).bb(B,a,b,y,y+2.4,0,.24,[14,14,16]))); mesh(B); const L=[]; [[TX0+.3,TZ0+.3],[TX1-.3,TZ0+.3],[TX0+.3,TZ1-.3],[TX1-.3,TZ1-.3]].forEach(([x,z])=>bb(L,x-.16,x+.16,TE,TE+3.75,z-.16,z+.16,STEEL[0])); mesh(L,m.beam); C.roofframe(RF.tower); }
  siteboard(18.6,15,0);
},

// hit hard: roofs burnt to the rafters, white front torn behind a few standing columns, the slate dome down on the ground in front of it, hall ribs bare, tower split with its top fallen
destroyed1(H){
  const C=FR(H), RF=roofs(C), {flip}=C, RB=C.burn(PK);
  const {at,cy,PI,m,face,block,broken,rubble,scorch,steelframe,trim,mesh,bb,bg,shade,pick,BURNT,PRIMER}=H, BC=[[84,70,62],[70,60,54]], SB=[[150,144,132],[126,120,110],[108,104,96],[90,86,80]];
  scorch(WX0,PX,WZ0,FZ1); [[FX0,FX1,FZ0,FZ1],[HX0,HX1,HZ0,HZ1],[WX0,WX1,WZ0,WZ1],[KX0,KX1,KZ0,KZ1]].forEach(([a,b,c,d])=>block(a,b,c,d,0,.5,m.slab)); block(FX1,PX,PZ0-1.2,PZ1+1.2,0,FB,m.slab);
  const hf=s=>s>PZ0-.6&&s<PZ1+.6?3.4:s<0?13.4-Math.abs(s+6)*.5:12.4-Math.abs(s-16)*.5, hz=s=>11-Math.abs(s-9)*.5, o={kind:'ashlar',t:.6};
  C.brokenwall(face('x',FX1),FZ0,FZ1,hf,o); C.brokenwall(face('z',FZ1),FX0,FX1,hz,o); C.brokenwall(face('x',FX0+.6),FZ0,FZ1,s=>s>0&&s<9?9:13.6,o); C.brokenwall(face('z',FZ0+.6),FX0,FX1,s=>12,o);
  [[face('x',FX1),FZ0,PZ0-1],[face('x',FX1),PZ1+1,FZ1],[face('z',FZ1),FX0,FX1]].forEach(([F,a,b])=>C.rustic(F,a,b,.02,3.8,{cols:C.burn(PK),h:.72}));
  { const B=[],W=[],hole=(F,S,Y,h,hh,w)=>S.forEach(s=>Y.forEach(y=>{ if(hh(s)<y+h+.6) return; const q=()=>shade([182,174,160],.2); F.bb(B,s-w/2,s+w/2,y,y+h,.05,.4,[18,16,14]); [-1,1].forEach(e=>F.bb(W,s+e*(w/2+.15)-.15,s+e*(w/2+.15)+.15,y-.1,y+h+.1,.05,.5,q())); F.bb(W,s-w/2-.35,s+w/2+.35,y+h,y+h+.3,.05,.55,q()); F.bb(W,s-w/2-.3,s+w/2+.3,y-.25,y,.05,.55,q()); })); const Y=[0,1].map(f=>FB+f*FL+1.0); hole(face('x',FX1),FW,Y,2.7,hf,1.7); hole(face('z',FZ1),[7.4,11.6],Y,2.7,hz,1.6);
    hole(face('z',WZ1),C.spread(WX0+.4,WX1-.4,8),[0,1,2].map(f=>1+f*WFL+.95),2.1,s=>13-Math.abs(s+6)*.12,1.7); mesh(B); mesh(W); C.pilasters(face('x',FX1),[-11.5,-7.15,20.5],FB+FL,10.6,{w:.85,d:.5,cap:0,q:[172,164,150]}); }
  C.brokenroof({...RF.front,y:FE-1.6,keep:.4,drop:4});
  // columns: three still stand, one has fallen across the steps, a slab of entablature on the ground
  { const L=[],n=8,dh=(PE-FB-.8)/n; PCOL.forEach((z,i)=>{ const h=[8,1,6,1,8,3][i]; for(let j=0;j<h;j++) L.push([at(cy(.686-j*.014,.7-j*.014,dh-.03,14),PX-1.0,FB+.4+(j+.5)*dh,z),shade([184,178,166],.2)]); bb(L,PX-1.95,PX-.05,FB,FB+.4,z-.95,z+.95,[150,144,134]); });
    [[[PX-1.0,FB+.7,PCOL[1]+1],[PX-1.6,FB+.7,PCOL[1]+9.2]],[[PX+.6,FB+.75,PCOL[3]-.4],[PX+.7,.75,PCOL[3]-6.4]]].forEach(([a,b])=>{ for(let i=0;i<5;i++){ const f=t=>a.map((v,k)=>v+(b[k]-v)*t); L.push([bg(f(i/5),f((i+.95)/5),.66,.66,12),shade([176,170,158],.2)]); } });
    for(let i=0;i<4;i++) bb(L,FX1+.2,PX-.4,FB,FB+1.8,PCOL[2]-.6+i*.85,PCOL[2]+.2+i*.85,shade([176,170,158],.2)); mesh(L);
    { const r=H.root,n0=r.children.length; C.cloche(0,0,0,DOME[1]-.2,DOME[2],{prof:'dome',part:'broken'}); const k=r.children.slice(n0), g=H.group(15.9,2.5,14.9); g.rotation.set(.3,.35,-.28); k.forEach(o=>g.add(o)); } }
  trim(face('x',FX1+.35),FZ0+.6,-7.8,9.8,.3);
  // hall: torn walls, bent ribs and torn sheets over the rows of seats
  C.brokenwall(face('z',HZ1),HX0,HX1,s=>Math.min(hy(s)-1.4,7+Math.sin(s*.6)*2.4),o); C.brokenwall(face('x',HX0+.6),HZ0,HZ1,s=>13-Math.abs(s-10)*.4,o);
  { const L=[]; for(let i=1;i<5;i++){ const z=HZ0+.4+i*(HZ1-HZ0-.8)/5; for(let k=0;k<6+i%2*2;k++){ const xa=HX1-(HX1-HX0)*(k+3)/12,xb=HX1-(HX1-HX0)*(k+4)/12; L.push([bg([xa,hy(xa)*.72,z],[xb,hy(xb)*.72-(k>4?1.2:0),z],.22,.22,4),BC[k%2]]); } bb(L,HX0+.1,HX0+.5,0,hy(HX0)*.72,z-.2,z+.2,BC[0]); } for(let r=0;r<6;r++) bb(L,HX1-4-r*2.2,HX1-2.6-r*2.2,0,.4+r*.45,HZ0+2,HZ1-2,shade([90,86,80],.2)); mesh(L); }
  for(let i=0;i<HN;i+=1) if(i!==3) { const q=strip(C,i),dn=p=>[p[0],Math.max(1.2,p[1]*.78),p[2]*.97+.3]; C.brokenroof({...q,A:dn(q.A),B:dn(q.B),C:dn(q.C),D:dn(q.D),keep:i<2?.55:.3,drop:1}); }
  C.brokenwall(face('z',HZ0+.6),HX0,HX1,s=>hy(s)*.74,o);
  C.brokenwall(face('z',WZ1),WX0,WX1,s=>13-Math.abs(s+6)*.12,o); C.brokenwall(face('x',WX1),WZ0,WZ1,s=>11,o); C.brokenwall(face('z',WZ0+.6),WX0,WX1,s=>13.6,o); C.brokenwall(face('x',WX0+.6),WZ0,WZ1,s=>12.6,o); C.brokenwall(face('x',KX1),KZ0,KZ1,s=>4,o); C.brokenroof({...RF.wing,y:WE-2.4,keep:.42,drop:4}); C.cheminee(-15.6,-17.6,6,WE+3,{w:2.6,d:1.0,cols:PK,burnt:1}); C.cheminee(-4.6,-17.6,6,WE-1,{w:2.6,d:1.0,cols:PK,burnt:2});
  steelframe(WX0+.5,WX1-.5,WZ0+.5,WZ1-.5,WE,{nx:7,nz:2,floors:4,upto:.75,brace:0,cols:BC});
  // tower: shaft broken off at mid height, the top section lying along the back of the wing
  { const T=TE*.56, P=C.burn(C.CONCRETE); broken(face('x',TX1),TZ0,TZ1,s=>T-Math.abs(s+17.8)*.8,{t:.5,cols:P}); broken(face('z',TZ1),TX0,TX1,s=>T-2-Math.abs(s-14)*.6,{t:.5,cols:P}); broken(flip(face('x',TX0)),TZ0,TZ1,s=>T-1); broken(flip(face('z',TZ0)),TX0,TX1,s=>T-3);
    { const K=[]; [[-20.1,-18.3,TOP[0]],[-17.4,-15.6,TOP[1]],[-20.1,-18.3,TOP[2]]].forEach(([a,b,y])=>face('x',TX1).bb(K,a,b,y,Math.min(y+2.4,T-4),0,.2,[14,14,16])); mesh(K); }
    block(TX0+.5,TX1-.5,TZ0+.5,TZ1-.5,0,T-4,m.rub); const L=[]; bb(L,-6,8.6,0,5.6,-20.8,-15.6,[118,114,108]); for(let i=0;i<9;i++) bb(L,-6+i*1.6+.05,-6+(i+1)*1.6-.05,5.6,5.8,-20.6,-15.8,shade(pick(SB),.2)); [-18.8,-17.4].forEach(z=>L.push([bg([-5,5.8,z],[-5.6,7.6,z+.3],.1,.1,4),[150,120,40]])); mesh(L);
    C.brokenroof({kind:'tent',x:-10.6,z:-18,r:4.4,y:WE-1.0,h:2.8,n:4,mat:'slate',keep:.7,drop:3}); }
  C.tilefall(FX1+.6,PX+.6,12.6,20,26,'slate'); C.tilefall(FX1+.6,PX,-11,-3.4,26,'slate');
  rubble(FX0+.5,FX1-.5,FZ0+.5,FZ1-.5,3.6,170,{ember:.1,cols:[...SB,[200,192,176]]}); rubble(HX0+.5,HX1-.5,HZ0+.5,HZ1-.5,3.2,200,{ember:.1}); rubble(WX0+.5,WX1-.5,WZ0+.5,WZ1-.5,3.4,170,{ember:.1}); rubble(KX0+.5,KX1-.5,KZ0+.5,KZ1-.5,2.4,80);
},

// low heap of white stone, slates and zinc; the stump of the tower, two broken columns and the burnt cap of the dome remain
destroyed2(H){
  const C=FR(H), RB=C.burn(PK), HP={cols:[...RB,[190,182,164],[200,194,180],[120,126,130],[84,80,76]]};
  const {m,face,block,broken,rubble,scorch,mesh,bb,bg,shade,pick}=H, flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}), SB=[[150,144,132],[126,120,110],[108,104,96]];
  scorch(WX0,PX,WZ0,FZ1); [[FX0,FX1,FZ0,FZ1],[HX0,HX1,HZ0,HZ1],[WX0,WX1,WZ0,WZ1],[KX0,KX1,KZ0,KZ1]].forEach(([a,b,c,d])=>block(a,b,c,d,0,.2,m.rub)); block(FX1,PX,PZ0-1.2,PZ1+1.2,0,FB,m.dark);
  broken(flip(face('x',WX0)),WZ0,HZ1,s=>2.2,{cols:RB}); broken(flip(face('z',WZ0)),WX0,WX1,s=>2.4,{cols:RB}); C.brokenwall(face('x',FX1),FZ0,FZ1,s=>s>PZ0-.6&&s<PZ1+.6?.6:2.0,{kind:'ashlar'}); C.brokenwall(face('z',HZ1),HX0,HX1,s=>1.7,{kind:'ashlar'}); C.rustic(face('x',FX1),FZ0,PZ0-1,.02,1.2,{cols:C.burn(C.GRANIT),h:.6});
  rubble(FX0+.3,FX1-.3,FZ0+.3,FZ1-.3,3.4,360,HP); rubble(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,3.2,440,HP); rubble(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,3.4,320,HP); rubble(KX0+.3,KX1-.3,KZ0+.3,KZ1-.3,2.2,160,HP);
  C.sheetfall(HX0+2,HX1-2,HZ0+2,HZ1-2,70,C.ZINC,2.4); C.tilefall(WX0+2,WX1-2,WZ0+1,WZ1-1,90,'slate',2.6); C.tilefall(FX0+1,FX1-1,FZ0+2,FZ1-2,70,'slate',2.6);
  const L=[]; block(TX0,TX1,TZ0,TZ1,0,.4,m.rub); rubble(TX0+.2,TX1-.2,TZ0+.2,TZ1-.2,4.6,70); broken(face('x',TX1),TZ0,TZ1,s=>6.4-Math.abs(s+17.8)*.6,{t:.5}); broken(face('z',TZ1),TX0,TX1,s=>5.2-Math.abs(s-14)*.4,{t:.5}); broken(flip(face('x',TX0)),TZ0,TZ1,s=>6.0,{t:.5}); broken(flip(face('z',TZ0)),TX0,TX1,s=>6.6,{t:.5});
  [[PCOL[0],3],[PCOL[4],2]].forEach(([z,h])=>{ for(let j=0;j<h;j++) L.push([H.at(H.cy(.68,.7,1.6,14),PX-1.0,FB+.8+j*1.63,z),shade([184,178,166],.2)]); }); for(let i=0;i<5;i++) L.push([bg([PX-1.0-i*.1,FB+.7,PCOL[1]+i*1.6],[PX-1.1-i*.1,FB+.7,PCOL[1]+1.5+i*1.6],.66,.66,12),shade([176,170,158],.2)]); mesh(L);
  { const r0=H.root,n0=r0.children.length; C.cloche(0,0,0,3.0,3.6,{prof:'dome',part:'broken'}); const k=r0.children.slice(n0), g=H.group(11.6,1.4,ZC+1); g.rotation.set(.18,.3,-.22); k.forEach(o=>g.add(o)); }
}});
}
