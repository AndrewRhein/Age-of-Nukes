// Military academy (game id `academy`), 4 × 4 tiles. Trains officers and elite infantry.
// Shape comes from the job: a formal parade front in pale stone with a tall square-pillared portico facing the sun,
// a lecture hall whose curved roof sweeps up behind it, a classroom wing with ribbon windows,
// and a tall concrete rappelling tower with drill openings, balconies and ropes as the skyline feature.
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
const STONE=[[216,210,194],[206,200,184],[224,218,204],[198,192,176],[212,206,190]];

registerBuilding({ id:'academy', name:'Military Academy', role:'Trains officers and elite infantry · 4 × 4 tiles', dist:114, ty:13, seed:79,

build(H){
  const {skin,CONC,CLAD,STEEL,GLASS,WARM,THREE,add,extrude,root,m,PI,R,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,posts,hazard,unit,mesh,GEO,block,flat,roof,ridge,pipe,flag,YEL,BLU,RED,c8,drum,tufts}=H;
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
  const stone={tw:1.6,th:1.1,cols:STONE,mt:m.any}, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any}, W=[214,220,222], DK=[52,60,66], LT=[255,226,160], BR=[196,158,82], ST=[226,220,206];
  const lamp=(L,Q,F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.85,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.12,.78,LT); };
  // tall window between stone piers: recessed panes in a dark steel frame, stone sill
  const tall=(F,S,Ys,w,h,warm=.16)=>{ const B=[],P=[],Q=[],holes=[]; S.forEach(s=>Ys.forEach(y=>{ F.bb(B,s-w/2,s+w/2,y,y+h,-.05,.04,[14,16,18]); const nx=2,ny=3; for(let i=0;i<nx;i++) for(let j=0;j<ny;j++) F.bb(P,s-w/2+i*w/nx+.07,s-w/2+(i+1)*w/nx-.07,y+j*h/ny+.07,y+(j+1)*h/ny-.07,.02,.09,shade(pick(R()<warm?WARM:GLASS),.4));
      F.bb(Q,s-w/2-.08,s+w/2+.08,y+h,y+h+.14,0,.2,DK); F.bb(Q,s-w/2-.2,s+w/2+.2,y-.24,y,0,.4,ST); holes.push([s-w/2-.1,s+w/2+.1,y-.1,y+h+.1]); })); mesh(B); mesh(P,m.pane); mesh(Q); return holes; };

  // ---------- parade front: pale stone block, pier rhythm, tall windows ----------
  { const FX=face('x',FX1), FZ=face('z',FZ1); block(FX0,FX1,FZ0,FZ1,0,FE,m.slab);
    const PS=[-10.5,-7.5,-4.5,13.5,16.5,19.5], ys=[0,1,2].map(f=>FB+f*FL+.9);
    const hx=tall(FX,PS,ys,1.9,2.8), hz=tall(FZ,[7.5,10.5],ys,1.9,2.8);
    skin(FX,FZ0+.1,FZ1-.1,FB,FE-.05,{...stone,holes:[...hx,[PZ0-.6,PZ1+.6,0,FE]]}); skin(FX,FZ0+.1,FZ1-.1,.05,FB,{...stone,tw:2.0,th:.6,cols:STONE.map(q=>q.map(a=>a*.86)),holes:[[PZ0-.6,PZ1+.6,0,FB+.1]]});
    skin(FZ,FX0+.1,FX1-.1,FB,FE-.05,{...stone,holes:hz}); skin(FZ,FX0+.1,FX1-.1,.05,FB,{...stone,tw:2.0,th:.6,cols:STONE.map(q=>q.map(a=>a*.86))});
    skin(flip(face('x',FX0)),FZ0+.1,FZ1-.1,.05,FE-.05,stone); skin(flip(face('z',FZ0)),FX0+.1,FX1-.1,.05,FE-.05,stone);
    // stone piers between the windows, string courses at each floor, a cornice
    { const L=[]; [FZ0+.3,-9,-6,-3,PZ0-.9,PZ1+.9,12,15,18,FZ1-.3].forEach(z=>FX.bb(L,z-.32,z+.32,FB,FE,0,.55,shade(pick(STONE),.08))); [9,12].forEach(x=>FZ.bb(L,x-.32,x+.32,FB,FE,0,.55,shade(pick(STONE),.08))); [FZ1-.3].forEach(z=>{});
      [FX,FZ].forEach((F,k)=>{ const a=k?FX0:FZ0,b=k?FX1+.6:FZ1+.6; for(let f=1;f<3;f++) F.bb(L,a,b,FB+f*FL-.2,FB+f*FL+.1,0,.62,ST); F.bb(L,a,b,FB-.2,FB,0,.7,ST); F.bb(L,a-.3,b+.3,FE-.1,FE+.35,0,.95,ST); F.bb(L,a-.3,b+.3,FE+.35,FE+.55,0,.75,[188,182,166]); }); mesh(L); }
    const y=flat(FX0,FX1,FZ0,FZ1,FE+.5,{p:1.1,o:.5,mt:m.slab}); trim(FX,FZ0,FZ1+.5,FE+1.0,.6); trim(FZ,FX0,FX1+.5,FE+1.0,.6);
    unit(8.4,y,-8,3.0,1.4,3.6,2); unit(8.2,y,16.6,2.6,1.3,2.8,1); { const S=[]; for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(S,6.6+j*1.3,7.7+j*1.3,y,y+.4,-2+i*1.4,-.9+i*1.4,shade([86,122,134],.3)); mesh(S,m.pane); }
    }

  // ---------- portico: six square stone pillars, deep entablature, glass entrance hall behind, steps ----------
  { const F=face('x',PX); block(FX1,PX,PZ0-1.2,PZ1+1.2,0,FB,m.slab); skin(face('x',PX),PZ0-1.1,PZ1+1.1,.05,FB,{...stone,tw:2.0,th:.6,cols:STONE.map(q=>q.map(a=>a*.86))});
    { const S=[]; for(let i=0;i<4;i++) bb(S,PX,PX+.32*(4-i),0,FB*(i+1)/4,PZ0-.4,PZ1+.4,shade([196,190,176],.06)); [PZ0-1.2,PZ1+1.2].forEach(z=>bb(S,PX-.2,PX+1.3,0,FB+.5,z-.35,z+.35,shade(ST,.05))); mesh(S); }
    // entrance hall: a full-height glass wall recessed behind the pillars
    { const G=face('x',FX1); G.bx(PZ0-.6,PZ1+.6,FB,FE,-.3,0,m.black); glaze(G,PZ0-.4,PZ1+.4,FB+.1,FE-.3,10,6,{warm:.4,fr:0}); const L=[]; for(let i=0;i<=5;i++){ const z=PZ0-.4+i*(PZ1-PZ0+.8)/5; G.bb(L,z-.09,z+.09,FB,FE,.1,.32,DK); } [FB+FL,FB+2*FL].forEach(yy=>G.bb(L,PZ0-.4,PZ1+.4,yy-.12,yy+.12,.1,.34,DK)); G.bb(L,3.2,5.8,FB,FB+3.0,.12,.3,[40,46,50]); [3.9,5.1].forEach(z=>G.bb(L,z-.5,z+.5,FB+.05,FB+2.8,.2,.36,[98,140,150])); mesh(L); }
    const L=[],n=Math.round((PE-FB-.8)/1.3),dh=(PE-FB-.8)/n; PCOL.forEach(z=>{ for(let j=0;j<n;j++){ const y0=FB+.4+j*dh, r=.72-j*.012; L.push([at(cy(r-.01,r,dh-.06,16),PX-1.0,y0+dh/2,z),shade(pick(STONE),.12)]); } bb(L,PX-1.95,PX-.05,FB,FB+.4,z-.95,z+.95,ST); bb(L,PX-1.9,PX-.1,PE-.4,PE,z-.9,z+.9,ST); L.push([at(cy(.82,.62,.35,16),PX-1.0,PE-.58,z),ST]); });
    mesh(L);
    // entablature: stone bands, team trim, a brass crest, soffit lamps
    { const E=[],x0=FX1-.2,x1=PX+.15; for(let i=0;i<Math.round((PZ1-PZ0+2.6)/1.6);i++) bb(E,x1-.35,x1,PE+.3,PE+1.4,PZ0-1.3+i*1.6+.03,PZ0-1.3+(i+1)*1.6-.03,shade(pick(STONE),.1)); bb(E,x0,x1-.3,PE,PE+2.2,PZ0-1.3,PZ1+1.3,shade(ST,.02)); bb(E,x0,x1+.2,PE,PE+.3,PZ0-1.4,PZ1+1.4,[200,194,178]); bb(E,x0,x1+.35,PE+2.2,PE+2.55,PZ0-1.5,PZ1+1.5,[226,220,206]); bb(E,x0,x1+.2,PE+2.55,PE+2.75,PZ0-1.4,PZ1+1.4,[188,182,166]);
      [face('z',PZ1+1.3),flip(face('z',PZ0-1.3))].forEach(f=>{ for(let i=0;i<4;i++) f.bb(E,x0+i*1.3,x0+(i+1)*1.3-.06,PE+.3,PE+2.2,0,.3,shade(pick(STONE),.1)); }); mesh(E);
      trim(face('x',x1),PZ0-1.2,PZ1+1.2,PE+1.85,.3); trim(face('z',PZ1+1.3),x0,x1,PE+1.85,.3);
      const C=[],zc=(PZ0+PZ1)/2; [[0,0,1.4,1.2],[-.2,-.5,1.0,.6],[-.45,-.9,.5,.2]].forEach(([_,y0,w])=>bb(C,x1,x1+.18,PE+.5+.9+y0*1.0,PE+.5+1.2+y0*1.0+.2,zc-w/2,zc+w/2,BR)); [-1,1].forEach(o=>{ for(let k=0;k<3;k++) bb(C,x1,x1+.16,PE+.6+k*.3,PE+.85+k*.3,zc+o*(1.0+k*.25)-.12,zc+o*(1.0+k*.25)+.12,BR); }); mesh(C,m.sign);
      const Q=[]; PCOL.slice(0,-1).forEach((z,i)=>bb(Q,PX-3.2,PX-2.4,PE-.1,PE,z+.9,z+1.4,LT)); mesh(Q,m.sign); }
    // stone attic roof over the portico, a raised attic over the middle bays carrying the crest and the colours
    const ya=flat(FX1,PX+.1,PZ0-1.3,PZ1+1.3,PE+2.75,{p:.5,o:.2,mt:m.slab}); { const A=face('x',PX-.6),za=PZ0+2.2,zb=PZ1-2.2; block(FX1-1,PX-.6,za,zb,ya,ya+2.4,m.slab); skin(A,za+.05,zb-.05,ya,ya+2.35,{...stone,tw:1.2,th:.8}); skin(face('z',zb),FX1-1,PX-.6,ya,ya+2.35,{...stone,tw:1.2,th:.8}); const T=[]; A.bb(T,za-.15,zb+.15,ya+2.35,ya+2.65,0,.4,ST); mesh(T); flat(FX1-1,PX-.6,za,zb,ya+2.6,{p:.3,o:.15});
      const C=[],zc=(PZ0+PZ1)/2,yc=ya+1.2; A.bb(C,zc-.9,zc+.9,yc-.9,yc+.9,.05,.2,[34,38,42]); [[0,.6,1.2],[0,.1,.8],[0,-.4,.4]].forEach(([_,y,w])=>A.bb(C,zc-w/2,zc+w/2,yc+y-.15,yc+y+.15,.2,.32,BR)); [-1,1].forEach(o=>{ for(let k=0;k<3;k++) A.bb(C,zc+o*(1.2+k*.5)-.15,zc+o*(1.2+k*.5)+.15,yc-.6+k*.45,yc-.25+k*.45,.05,.25,BR); }); mesh(C,m.sign); flag(PX-3.4,zc,7.5,ya+2.6,.8); } }

  // ---------- lecture hall: curved roof sweeping up from behind the front, glass fins on the shaded face ----------
  { const n=12, P=[]; for(let i=0;i<=n;i++){ const x=HX1-(HX1-HX0)*i/n; P.push([x,hy(x)]); }
    extrude([[HX0,0],[HX1,0],...P],HZ1-HZ0,m.slab,(HZ0+HZ1)/2,root,0);
    for(let i=0;i<n;i++){ const [xa,ya]=P[i],[xb,yb]=P[i+1],e=i===0?1.4:.35,l=Math.hypot(xa-xb,ya-yb),k=(l+e)/l, o=i===n-1?[xb-.6,yb+.05-(ya-yb)/(xa-xb)*.6*0,HZ0-.8]:[xb,yb+.05,HZ0-.8]; roof(o,[0,0,HZ1-HZ0+1.6],[(xa-xb)*k+(i===n-1?.6:0),(ya-yb)*k,0],m.sheetZ,1.4,1.7); }
    { const L=[]; for(let z=HZ0+1.0;z<HZ1;z+=3.4) for(let i=0;i<n;i++) L.push([bg([P[i][0]+(i?0:1.3),P[i][1]+.5-(i?0:.25),z],[P[i+1][0],P[i+1][1]+.5,z],.1,.1,4),[206,212,214]]); mesh(L); }
    const FZ=face('z',HZ1), top=x=>hy(x)-.1; skin(FZ,HX0+.1,HX1-.1,.05,HH,{top,tw:1.2,holes:[[-17,-15.2,1.2,13],[-12,-10.2,1.2,15],[-7,-5.2,1.2,14],[-2,-.2,1.2,11.5]]});
    [[-17,-15.2,13],[-12,-10.2,15],[-7,-5.2,14],[-2,-.2,11.5]].forEach(([a,b,t])=>{ glaze(FZ,a,b,1.3,t-.1,2,Math.round(t/1.6),{warm:.18,fr:0}); const L=[]; FZ.bb(L,a-.3,a,0,top((a+b)/2)+.3,0,.9,ST); FZ.bb(L,b,b+.3,0,top((a+b)/2)+.3,0,.9,ST); mesh(L); });
    skin(flip(face('x',HX0)),HZ0+.1,HZ1-.1,.05,HH,{tw:1.2}); trim(FZ,HX0,HX1,7.2,.5); { const L=[],Q=[]; FZ.bb(L,HX0,HX1,0,1.0,0,.4,[188,186,180]); FZ.bb(L,1.0,3.6,.05,3.1,0,.3,W); FZ.bb(L,1.2,3.4,.1,2.9,.15,.4,[44,98,150]); FZ.bb(L,.6,4.0,3.3,3.55,0,1.4,DK); lamp(L,Q,FZ,-8.6,5.0); lamp(L,Q,FZ,-13.6,5.0); mesh(L); mesh(Q,m.sign); }
    // crest of skylights and two vents along the roof, gutter on the low edge
    { const S=[]; for(let i=0;i<9;i++) for(let j=0;j<2;j++){ const x=-8.6-j*1.1; S.push([at(GEO(1.0,.16,1.6),x,hy(x)+.5,HZ0+1.6+i*2.1,0,0,0),shade([70,104,118],.35)]); } mesh(S,m.pane);
      const L=[]; pipe(L,[[HX1+1.3,HL-.2,HZ0-.8],[HX1+1.3,HL-.2,HZ1+.8]],.2,W); [[-14,4],[-14,14]].forEach(([x,z])=>{ bb(L,x-.9,x+.9,hy(x)+.1,hy(x)+1.3,z-.9,z+.9,[176,180,182]); bb(L,x-1.1,x+1.1,hy(x)+1.3,hy(x)+1.5,z-1.1,z+1.1,DK); }); mesh(L); } }

  // ---------- glazed link between hall and wing: low, with an atrium roof light ----------
  { block(KX0,KX1,KZ0,KZ1,0,KE,m.slab); const y=flat(KX0,KX1,KZ0,KZ1,KE,{p:.7}); const S=[]; for(let i=0;i<8;i++) for(let j=0;j<4;j++) bb(S,-14+i*1.6+.06,-14+(i+1)*1.6-.06,y,y+.5,-10.4+j*1.9+.06,-10.4+(j+1)*1.9-.06,shade([80,116,128],.35)); mesh(S,m.pane); { const L=[]; bb(L,-14.2,-1,y,y+.3,-10.6,-2.6,DK); mesh(L); }
    skin(face('x',KX1),KZ0+.1,KZ1-.1,.05,KE,{tw:1.2}); }

  // ---------- classroom wing: four floors, ribbon windows behind vertical sun fins ----------
  { const FZ=face('z',WZ1), FX=face('x',WX1); block(WX0,WX1,WZ0,WZ1,0,WE,m.slab);
    for(let f=0;f<4;f++){ const y0=1.0+f*WFL+1.0; glaze(FZ,WX0+.6,WX1-.6,y0,y0+2.0,24,1,{warm:.18}); glaze(FX,WZ0+.6,WZ1-.6,y0,y0+2.0,6,1,{warm:.18}); }
    const holes=[0,1,2,3].map(f=>{ const y0=1.0+f*WFL+1.0; return [WX0+.4,WX1-.4,y0-.35,y0+2.35]; }), hx=[0,1,2,3].map(f=>{ const y0=1.0+f*WFL+1.0; return [WZ0+.4,WZ1-.4,y0-.35,y0+2.35]; });
    skin(FZ,WX0+.1,WX1-.1,.05,WE-.05,{tw:1.2,holes}); skin(FX,WZ0+.1,WZ1-.1,.05,WE-.05,{tw:1.2,holes:hx}); { const BZ=flip(face('z',WZ0)),BX=flip(face('x',WX0)); for(let f=0;f<4;f++){ const y0=1.0+f*WFL+1.0; glaze(BZ,WX0+.6,WX1-.6,y0,y0+2.0,24,1,{warm:.18}); glaze(BX,WZ0+.6,WZ1-.6,y0,y0+2.0,6,1,{warm:.18}); } skin(BZ,WX0+.1,WX1-.1,.05,WE-.05,{tw:1.2,holes}); skin(BX,WZ0+.1,WZ1-.1,.05,WE-.05,{tw:1.2,holes:hx}); }
    { const L=[]; for(let x=WX0+1.2;x<WX1-.6;x+=1.9) FZ.bb(L,x-.09,x+.09,1.2,WE-.4,0,.75,W); for(let z=WZ0+1.2;z<WZ1-.6;z+=1.9) FX.bb(L,z-.09,z+.09,1.2,WE-.4,0,.75,W); mesh(L); }
    const y=flat(WX0,WX1,WZ0,WZ1,WE,{p:.9}); trim(FZ,WX0,WX1+.35,WE+.45,.5); trim(FX,WZ0-.35,WZ1+.35,WE+.45,.5);
    unit(-15,y,-17,3.0,1.4,3.6,2); unit(-4,y,-17.4,2.4,1.2,2.6,1); unit(3.8,y,-16.6,2.6,1.3,3.0,2);
    { const S=[],L=[]; for(let r=0;r<2;r++) for(let i=0;i<10;i++) for(let k=0;k<2;k++) S.push([at(GEO(1.0,.12,.96),-19.6+i*1.1,y+.55+k*.42,-19.8+r*3.4+k*1.0,.42,0,0),shade([36,52,78],.6)]); mesh(S,m.pane); for(let r=0;r<2;r++) [-20,-8.6].forEach(x=>bb(L,x-.1,x+.1,y,y+.9,-20.3+r*3.4,-18.3+r*3.4,STEEL[1])); mesh(L,m.beam); } }

  // ---------- rappelling tower: concrete shaft, drill openings and balconies to the sun, davits and ropes ----------
  { const FX=face('x',TX1), FZ=face('z',TZ1); block(TX0,TX1,TZ0,TZ1,0,TE,m.slab);
    const OZ=[[-20.1,-18.3],[-17.4,-15.6]], hx=[]; TOP.forEach((y,k)=>OZ.forEach(([a,b],i)=>{ if((k+i)%2===0||k===4) hx.push([a,b,y,y+2.4]); })); const hz=TOP.map(y=>[12.8,14.8,y+.4,y+2.0]);
    skin(FX,TZ0+.1,TZ1-.1,.05,TE-.05,{...panels,holes:hx}); skin(FZ,TX0+.1,TX1-.1,.05,TE-.05,{...panels,holes:hz}); skin(flip(face('x',TX0)),TZ0+.1,TZ1-.1,.05,TE-.05,panels); skin(flip(face('z',TZ0)),TX0+.1,TX1-.1,.05,TE-.05,panels);
    { const B=[],L=[]; hx.forEach(([a,b,y0,y1])=>{ FX.bb(B,a,b,y0,y1,-.6,.02,[14,14,16]); FX.bb(L,a-.12,b+.12,y0-.16,y0,0,.36,[188,186,180]); FX.bb(L,a-.12,b+.12,y1,y1+.14,0,.3,[188,186,180]); }); hz.forEach(([a,b,y0,y1])=>{ FZ.bb(B,a,b,y0,y1,-.3,.02,[14,16,18]); }); mesh(B); mesh(L);
      const P=[]; hz.forEach(([a,b,y0,y1])=>{ for(let i=0;i<2;i++) for(let j=0;j<2;j++) FZ.bb(P,a+i*(b-a)/2+.07,a+(i+1)*(b-a)/2-.07,y0+j*(y1-y0)/2+.07,y0+(j+1)*(y1-y0)/2-.07,.02,.09,shade(pick(R()<.2?WARM:GLASS),.4)); }); mesh(P,m.pane); }
    // balconies: grated decks on brackets with yellow rails
    { const L=[]; [TOP[1],TOP[3]].forEach(y=>{ const d0=0,d1=1.6; for(let i=0;i<5;i++) FX.bb(L,TZ0+.4+i*1.16+.03,TZ0+.4+(i+1)*1.16-.03,y-.2,y,d0,d1,shade([150,154,156],.2)); FX.bb(L,TZ0+.3,TZ1-.3,y-.45,y-.2,d0,d1,DK); [TZ0+.4,TZ1-.4].forEach(z=>L.push([bg([TX1,y-1.6,z],[TX1+d1-.1,y-.3,z],.08,.08,4),DK])); [.55,1.1].forEach(h=>{ FX.bb(L,TZ0+.4,TZ1-.4,y+h-.05,y+h+.05,d1-.1,d1,YEL); [TZ0+.4,TZ1-.4].forEach(z=>FX.bb(L,z-.05,z+.05,y+h-.05,y+h+.05,d0,d1,YEL)); }); for(let i=0;i<=4;i++) FX.bb(L,TZ0+.4+i*1.45-.05,TZ0+.4+i*1.45+.05,y,y+1.1,d1-.1,d1,YEL); }); mesh(L); }
    // roof deck: open steel frame with a sheet canopy, davit arms over the sun side, ropes to the ground
    const y=flat(TX0,TX1,TZ0,TZ1,TE,{p:1.1,o:.3}); trim(FX,TZ0,TZ1+.3,TE-.8,.5); trim(FZ,TX0-.3,TX1+.3,TE-.8,.5);
    { const L=[],cx=(TX0+TX1)/2,cz=(TZ0+TZ1)/2; [[TX0+.3,TZ0+.3],[TX1-.3,TZ0+.3],[TX0+.3,TZ1-.3],[TX1-.3,TZ1-.3]].forEach(([x,z])=>bb(L,x-.16,x+.16,y,y+3.4,z-.16,z+.16,STEEL[0])); [[TX0+.3,TX1-.3,TZ0+.3,TZ0+.3],[TX0+.3,TX1-.3,TZ1-.3,TZ1-.3]].forEach(([a,b,c])=>bb(L,a,b,y+3.2,y+3.5,c-.14,c+.14,STEEL[1])); mesh(L,m.beam);
      [1,-1].forEach(sg=>roof([TX0-.5,y+4.6,cz],[TX1-TX0+1.0,0,0],[0,-1.1,sg*(TZ1-TZ0)/2+sg*.6],m.sheetX,1.2,1.6)); ridge([TX0-.6,y+4.85,cz],[TX1+.6,y+4.85,cz]); { const g=extrude([[TZ0+.3,y+3.5],[TZ1-.3,y+3.5],[cz,y+4.5]],TX1-TX0-.6,m.slab,0,root,0); g.rotation.y=-PI/2; g.position.x=cx; }
      const D=[]; [-19.6,-16.0].forEach(z=>{ D.push([bg([TX1-.6,y+1.4,z],[TX1+2.0,y+1.4,z],.12,.12,6),YEL],[bg([TX1-.2,y,z],[TX1+1.4,y+1.4,z],.08,.08,4),YEL]); c8(D,TX1+1.9,y+.9,z,.16,.5,DK); D.push([bg([TX1+1.9,y+1.0,z],[TX1+1.9,.15,z+.25],.035,.035,3),[40,38,36]]); }); D.push([bg([TX1+1.9,TOP[3]+1.2,-17.8],[TX1+1.9,.15,-17.5],.035,.035,3),[40,38,36]]); mesh(D);
      const M=[]; M.push([bg([cx,y+4.8,cz],[cx,y+9.5,cz],.1,.06,6),[196,204,208]]); mesh(M); add(new THREE.SphereGeometry(.22,8,6),m.lamp,cx,y+9.6,cz); }
    // crash mats at the foot of the ropes, a tower door, lamps
    { const L=[],Q=[]; for(let i=0;i<3;i++) bb(L,TX1+.6,TX1+3.0,0,.45,TZ0+.5+i*1.95,TZ0+2.35+i*1.95,shade([96,108,70],.15)); FZ.bb(L,11.4,13.0,.05,2.8,0,.3,W); FZ.bb(L,11.6,12.8,.1,2.6,.15,.38,[150,156,152]); FZ.bb(L,11.0,13.4,3.0,3.2,0,1.2,DK); lamp(L,Q,FZ,14.8,3.4); mesh(L); mesh(Q,m.sign); } }

  // ---------- finish: downpipes, corner lamps, a pair of shell display plinths at the steps ----------
  { const L=[],Q=[]; [FZ0+.6,FZ1-.6].forEach(z=>pipe(L,[[FX1+.7,FE+.3,z],[FX1+.7,.2,z]],.13,W)); pipe(L,[[WX1+.3,WE-.2,WZ1-.3],[WX1+.3,.2,WZ1-.3]],.13,W); pipe(L,[[TX1+.3,TE-.2,TZ1-.3],[TX1+.3,.2,TZ1-.3]],.13,W);
    [PZ0-2.6].forEach(z=>{ bb(L,PX+.2,PX+1.0,0,1.4,z-.4,z+.4,ST); bb(L,PX+.3,PX+.9,1.4,2.3,z-.3,z+.3,[150,154,150]); });
    { const gx=17.4,gz=15.2,OD=[86,98,70],y0=1.0; bb(L,gx-2.6,gx+2.6,0,y0,gz-1.7,gz+1.7,ST); bb(L,gx-2.75,gx+2.75,y0-.15,y0,gz-1.85,gz+1.85,[226,220,206]); [-1,1].forEach(o=>{ L.push([at(cy(.62,.62,.22,14),gx+.3,y0+.62,gz+o*1.05,PI/2),[40,40,38]],[at(cy(.3,.3,.3,10),gx+.3,y0+.62,gz+o*1.05,PI/2),OD]); L.push([bg([gx+.2,y0+.55,gz+o*.35],[gx-2.3,y0+.1,gz+o*1.1],.12,.12,4),OD]); }); bb(L,gx-.2,gx+.9,y0+.6,y0+1.2,gz-.6,gz+.6,OD); bb(L,gx+.7,gx+.8,y0+.6,y0+1.9,gz-1.0,gz+1.0,OD); L.push([bg([gx,y0+1.15,gz],[gx+2.4,y0+1.85,gz],.16,.13,10),OD],[bg([gx+2.3,y0+1.82,gz],[gx+2.6,y0+1.9,gz],.2,.2,10),[64,74,52]]); } [-6,15].forEach(z=>lamp(L,Q,face('x',FX1),z,FB+FL-.6)); mesh(L); mesh(Q,m.sign); }
  tufts([[-20.8,21],[18.6,-12.6],[16.6,20.4],[4.8,20.8]]);
},

// 1: slabs, the tower's first lift of shuttering, stone on pallets
build1(H){
  const {m,block,steelframe,siteboard,mesh,bb,shade,pick,CONC,PRIMER,YEL,skin,face}=H, G=[[150,148,142],[162,160,154]];
  block(FX0,FX1,FZ0,FZ1,0,.6,m.slab); block(FX1,PX,PZ0-1.2,PZ1+1.2,0,.6,m.slab); block(HX0,HX1,HZ0,HZ1,0,.4,m.slab); block(WX0,WX1,WZ0,WZ1,0,.6,m.slab); block(KX0,KX1,KZ0,KZ1,0,.4,m.slab); block(TX0,TX1,TZ0,TZ1,0,4.4,m.slab); skin(face('x',TX1),TZ0+.1,TZ1-.1,.05,4.4,{tw:2.3,th:1.5,cols:CONC,mt:m.any}); skin(face('z',TZ1),TX0+.1,TX1-.1,.05,4.4,{tw:2.3,th:1.5,cols:CONC,mt:m.any});
  steelframe(FX0+.4,FX1-.4,FZ0+.4,FZ1-.4,FE,{nx:2,nz:8,floors:3,upto:.22,brace:0,cols:G}); steelframe(WX0+.4,WX1-.4,WZ0+.4,WZ1-.4,WE,{nx:7,nz:2,floors:4,upto:.16,brace:0,cols:G});
  const L=[]; for(let i=0;i<4;i++) for(let k=0;k<3;k++) bb(L,-2+i*2.2,-.2+i*2.2,.4+k*.4,.76+k*.4,6,7.8,shade(pick(STONE),.1)); for(let i=0;i<6;i++) bb(L,-14,-6,.4+(i>>1)*.36,.72+(i>>1)*.36,10+(i%2)*.6,10.45+(i%2)*.6,shade(PRIMER[0],.3));
  // shuttering and rebar standing out of the tower's first lift
  for(let i=0;i<6;i++) for(let j=0;j<2;j++) bb(L,TX0+.4+i*1.1,TX0+.48+i*1.1,4.4,6.2,TZ0+.4+j*5.6,TZ0+.48+j*5.6,[120,84,60]); [[TX1+.1,TZ0],[TX1+.1,TZ1]].forEach(([x,z])=>bb(L,x,x+.12,0,4.6,z-.06,z+.06,YEL)); mesh(L); siteboard(18.6,15,0);
},

// 2: the front block's frame and floors, portico pillars standing, hall walls and roof ribs, wing frame, tower rising in its jump form
build2(H){
  const {m,face,block,steelframe,siteboard,scaffold,skin,mesh,bb,bg,shade,CONC,PRIMER,STEEL,extrude,root}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any}, G=[[150,148,142],[162,160,154]];
  block(FX0,FX1,FZ0,FZ1,0,.6,m.slab); block(FX1,PX,PZ0-1.2,PZ1+1.2,0,FB,m.slab); block(HX0,HX1,HZ0,HZ1,0,.4,m.slab); block(WX0,WX1,WZ0,WZ1,0,.6,m.slab); block(KX0,KX1,KZ0,KZ1,0,.4,m.slab);
  steelframe(FX0+.3,FX1-.3,FZ0+.3,FZ1-.3,FE,{nx:2,nz:8,floors:3,brace:0,cols:G}); for(let f=1;f<=3;f++) block(FX0+.2,FX1-.2,FZ0+.2,FZ1-.2,FB+f*FL-.45,FB+f*FL-.15,m.slab);
  steelframe(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,WE,{nx:7,nz:2,floors:4,brace:0,cols:G}); for(let f=1;f<=4;f++) block(WX0+.2,WX1-.2,WZ0+.2,WZ1-.2,1.0+f*WFL-.45,1.0+f*WFL-.15,m.slab);
  skin(face('x',FX1),FZ0+.1,FZ1-.1,.6,FB+FL,{tw:1.6,th:1.1,cols:STONE,mt:m.any,holes:[[PZ0-.6,PZ1+.6,0,FE]]});
  { const L=[]; PCOL.forEach(z=>bb(L,PX-1.7,PX-.3,FB,FB+7.4,z-.7,z+.7,[196,192,182])); PCOL.forEach(z=>bb(L,PX-1.8,PX-.2,FB+7.4,FB+8.4,z-.8,z+.8,[176,120,70])); mesh(L); }
  // hall: curved steel ribs over low walls
  { const L=[]; for(let i=0;i<6;i++){ const z=HZ0+.4+i*(HZ1-HZ0-.8)/5; for(let k=0;k<10;k++){ const xa=HX1-(HX1-HX0)*k/10,xb=HX1-(HX1-HX0)*(k+1)/10; L.push([bg([xa,hy(xa),z],[xb,hy(xb),z],.22,.22,4),PRIMER[k%2]]); } [HX0+.3,HX1-.3].forEach(x=>bb(L,x-.2,x+.2,0,hy(x),z-.2,z+.2,PRIMER[2])); } mesh(L); skin(face('z',HZ1),HX0+.1,HX1-.1,.05,3.0,{tw:1.2}); }
  // tower: shaft cast to two thirds, jump form and its platform on top
  { const T=TE*.62; block(TX0,TX1,TZ0,TZ1,0,T,m.slab); skin(face('x',TX1),TZ0+.1,TZ1-.1,.05,T,panels); skin(face('z',TZ1),TX0+.1,TX1-.1,.05,T,panels); const L=[]; bb(L,TX0-.4,TX1+.4,T,T+2.6,TZ0-.4,TZ1+.4,[60,56,50]); for(let i=0;i<6;i++){ bb(L,TX1+.4,TX1+.6,T+.05,T+2.55,TZ0-.5+i*1.1+.04,TZ0-.5+(i+1)*1.1-.04,shade([180,148,100],.2)); bb(L,TX0-.5+i*1.25+.04,TX0-.5+(i+1)*1.25-.04,T+.05,T+2.55,TZ1+.4,TZ1+.6,shade([180,148,100],.2)); } bb(L,TX0-1.0,TX1+1.0,T-.3,T,TZ0-1.0,TZ1+1.0,[150,154,156]); for(let i=0;i<6;i++) bb(L,TX0-1.0+i*1.7,TX0-.9+i*1.7,T,T+1.1,TZ1+.9,TZ1+1.0,[224,170,40]); mesh(L); }
  scaffold(face('x',FX1),FZ0+.2,PZ0-1,FE-1.5); siteboard(18.6,15,0);
},

// 3: front block and portico closed in, entablature not yet clad, hall roof half sheeted, wing glazed, tower shaft topped out without its roof
build3(H){
  const {m,face,block,steelframe,siteboard,scaffold,skin,glaze,flat,roof,mesh,bb,bg,trim,CONC,PRIMER,STEEL,extrude,root}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any}, stone={tw:1.6,th:1.1,cols:STONE,mt:m.any};
  block(FX0,FX1,FZ0,FZ1,0,FE,m.slab); skin(face('x',FX1),FZ0+.1,FZ1-.1,.05,FE-.05,{...stone,holes:[[PZ0-.6,PZ1+.6,0,FE]]}); skin(face('z',FZ1),FX0+.1,FX1-.1,.05,FE-.05,stone); face('x',FX1).bx(PZ0-.6,PZ1+.6,FB,FE,-.3,0,m.inC);
  { const B=[]; [-10.5,-7.5,-4.5,13.5,16.5,19.5].forEach(z=>[0,1,2].forEach(f=>face('x',FX1).bb(B,z-.95,z+.95,FB+f*FL+.9,FB+f*FL+3.7,.05,.15,[14,16,18]))); mesh(B); } flat(FX0,FX1,FZ0,FZ1,FE+.5,{p:1.1,o:.5});
  block(FX1,PX,PZ0-1.2,PZ1+1.2,0,FB,m.slab); { const L=[]; PCOL.forEach(z=>{ for(let j=0;j<9;j++) bb(L,PX-1.7,PX-.3,FB+j*1.47+.03,FB+j*1.47+1.44,z-.7,z+.7,[208,202,186]); }); bb(L,FX1-.2,PX+.15,PE,PE+.6,PZ0-1.3,PZ1+1.3,[176,120,70]); for(let i=0;i<7;i++) bb(L,FX1,PX+.1,PE+.6,PE+2.6,PZ0-1.2+i*2.2,PZ0-1.0+i*2.2,[176,120,70]); mesh(L); }
  scaffold(face('x',PX+.2),PZ0-1.4,PZ1+1.4,PE+2.2,.6);
  // hall: walls and the low half of the curved roof
  { const n=12,P=[]; for(let i=0;i<=n;i++){ const x=HX1-(HX1-HX0)*i/n; P.push([x,hy(x)]); } extrude([[HX0,0],[HX1,0],...P],HZ1-HZ0,m.slab,(HZ0+HZ1)/2,root,0); skin(face('z',HZ1),HX0+.1,HX1-.1,.05,HH,{top:x=>hy(x)-.1,tw:1.2});
    for(let i=0;i<6;i++){ const [xa,ya]=P[i],[xb,yb]=P[i+1],e=i===0?1.4:.35,l=Math.hypot(xa-xb,ya-yb),k=(l+e)/l; roof([xb,yb+.05,HZ0-.8],[0,0,HZ1-HZ0+1.6],[(xa-xb)*k,(ya-yb)*k,0],m.sheetZ,1.4,1.7); }
    const L=[]; for(let k=6;k<12;k++){ const [xa,ya]=P[k],[xb,yb]=P[k+1]; for(let j=0;j<6;j++){ const z=HZ0+.5+j*(HZ1-HZ0-1)/5; L.push([bg([xa,ya+.2,z],[xb,yb+.2,z],.18,.18,4),PRIMER[j%2]]); } } for(let k=6;k<=12;k+=2){ const [x,y]=P[k]; bb(L,x-.12,x+.12,y+.1,y+.4,HZ0,HZ1,PRIMER[2]); } mesh(L); }
  block(KX0,KX1,KZ0,KZ1,0,KE,m.slab); flat(KX0,KX1,KZ0,KZ1,KE,{p:.7});
  block(WX0,WX1,WZ0,WZ1,0,WE,m.slab); for(let f=0;f<4;f++){ const y0=1.0+f*WFL+1.0; glaze(face('z',WZ1),WX0+.6,WX1-.6,y0,y0+2.0,24,1,{warm:.1}); glaze(face('x',WX1),WZ0+.6,WZ1-.6,y0,y0+2.0,6,1,{warm:.1}); } flat(WX0,WX1,WZ0,WZ1,WE,{p:.9});
  { block(TX0,TX1,TZ0,TZ1,0,TE,m.slab); skin(face('x',TX1),TZ0+.1,TZ1-.1,.05,TE-.05,panels); skin(face('z',TZ1),TX0+.1,TX1-.1,.05,TE-.05,panels); flat(TX0,TX1,TZ0,TZ1,TE,{p:1.1,o:.3}); const B=[]; TOP.forEach(y=>[[-20.1,-18.3],[-17.4,-15.6]].forEach(([a,b])=>face('x',TX1).bb(B,a,b,y,y+2.4,0,.08,[14,14,16]))); mesh(B); const L=[]; [[TX0+.3,TZ0+.3],[TX1-.3,TZ0+.3],[TX0+.3,TZ1-.3],[TX1-.3,TZ1-.3]].forEach(([x,z])=>bb(L,x-.16,x+.16,TE,TE+3.4,z-.16,z+.16,STEEL[0])); mesh(L,m.beam); }
  siteboard(18.6,15,0);
},

// 1: hit hard: roofs gone, front block burnt out behind a few standing pillars, hall ribs bare, tower split with its top fallen
destroyed1(H){
  const {m,face,block,broken,rubble,scorch,steelframe,trim,mesh,bb,bg,shade,pick,BURNT,PRIMER}=H, flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}), BC=[[84,70,62],[70,60,54]], SB=[[150,144,132],[126,120,110],[108,104,96],[90,86,80]];
  scorch(WX0,PX,WZ0,FZ1); [[FX0,FX1,FZ0,FZ1],[HX0,HX1,HZ0,HZ1],[WX0,WX1,WZ0,WZ1],[KX0,KX1,KZ0,KZ1]].forEach(([a,b,c,d])=>block(a,b,c,d,0,.5,m.slab)); block(FX1,PX,PZ0-1.2,PZ1+1.2,0,FB,m.slab);
  broken(face('x',FX1),FZ0,FZ1,s=>s>PZ0-.6&&s<PZ1+.6?2:s<0?11.5-Math.abs(s+6)*.6:10.5-Math.abs(s-16)*.5,{cols:SB}); broken(face('z',FZ1),FX0,FX1,s=>8.5-Math.abs(s-9)*.6,{cols:SB}); broken(flip(face('x',FX0)),FZ0,FZ1,s=>12,{cols:SB}); broken(flip(face('z',FZ0)),FX0,FX1,s=>9,{cols:SB});
  { const B=[]; [-10.5,-7.5,-4.5].forEach(z=>[0,1].forEach(f=>face('x',FX1).bb(B,z-.95,z+.95,FB+f*FL+.9,FB+f*FL+3.7,0,.06,[16,14,12]))); [16.5].forEach(z=>[0].forEach(f=>face('x',FX1).bb(B,z-.95,z+.95,FB+f*FL+.9,FB+f*FL+3.7,0,.06,[16,14,12]))); mesh(B); }
  // three pillars still stand, one has fallen across the steps, a slab of entablature on the ground
  { const L=[]; PCOL.forEach((z,i)=>{ const h=[13.2,0,11,0,14.4,6][i]; for(let j=0;j*1.47<h;j++) bb(L,PX-1.7,PX-.3,FB+j*1.47+.03,FB+Math.min(h,j*1.47+1.44),z-.7,z+.7,shade(pick(SB),.15)); });
    L.push([bg([PX-1.0,FB+.7,PCOL[1]],[PX-1.6,FB+.7,PCOL[1]+9.2],.7,.7,4),[150,144,132]],[bg([PX-.8,FB+.7,PCOL[3]-.4],[PX+1.2,.7,PCOL[3]-6.4],.7,.7,4),[136,130,120]]); bb(L,FX1+.2,PX-.4,FB,FB+1.6,PCOL[2]-.6,PCOL[3]+.4,[118,112,104]); mesh(L); }
  trim(face('x',FX1),FZ0+.2,-6,8.2,.3);
  // hall: low walls, bent ribs left over the rows of seats
  broken(face('z',HZ1),HX0,HX1,s=>Math.min(hy(s)-1,5+Math.sin(s*.6)*2)); broken(flip(face('x',HX0)),HZ0,HZ1,s=>13-Math.abs(s-10)*.4);
  { const L=[]; for(let i=1;i<5;i++){ const z=HZ0+.4+i*(HZ1-HZ0-.8)/5; for(let k=0;k<6+i%2*2;k++){ const xa=HX1-(HX1-HX0)*(k+3)/12,xb=HX1-(HX1-HX0)*(k+4)/12; L.push([bg([xa,hy(xa)*.72,z],[xb,hy(xb)*.72-(k>4?1.2:0),z],.22,.22,4),BC[k%2]]); } bb(L,HX0+.1,HX0+.5,0,hy(HX0)*.72,z-.2,z+.2,BC[0]); } for(let r=0;r<6;r++) bb(L,HX1-4-r*2.2,HX1-2.6-r*2.2,0,.4+r*.45,HZ0+2,HZ1-2,shade([90,86,80],.2)); mesh(L); }
  broken(face('z',WZ1),WX0,WX1,s=>12-Math.abs(s+6)*.25,{cols:BURNT}); broken(face('x',WX1),WZ0,WZ1,s=>10); broken(flip(face('z',WZ0)),WX0,WX1,s=>13); broken(face('x',KX1),KZ0,KZ1,s=>4);
  steelframe(WX0+.5,WX1-.5,WZ0+.5,WZ1-.5,WE,{nx:7,nz:2,floors:4,upto:.75,brace:0,cols:BC});
  // tower: shaft broken off at mid height, the top section lying along the back of the wing
  { const T=TE*.56; broken(face('x',TX1),TZ0,TZ1,s=>T-Math.abs(s+17.8)*.8,{t:.5}); broken(face('z',TZ1),TX0,TX1,s=>T-2-Math.abs(s-14)*.6,{t:.5}); broken(flip(face('x',TX0)),TZ0,TZ1,s=>T-1); broken(flip(face('z',TZ0)),TX0,TX1,s=>T-3);
    block(TX0+.5,TX1-.5,TZ0+.5,TZ1-.5,0,T-4,m.rub); const L=[]; bb(L,-6,8.6,0,5.6,-20.8,-15.6,[118,114,108]); for(let i=0;i<9;i++) bb(L,-6+i*1.6+.05,-6+(i+1)*1.6-.05,5.6,5.8,-20.6,-15.8,shade(pick(SB),.2)); [-18.8,-17.4].forEach(z=>L.push([bg([-5,5.8,z],[-5.6,7.6,z+.3],.1,.1,4),[150,120,40]])); mesh(L); }
  rubble(FX0+.5,FX1-.5,FZ0+.5,FZ1-.5,3.6,170,{ember:.1,cols:[...SB,[200,192,176]]}); rubble(HX0+.5,HX1-.5,HZ0+.5,HZ1-.5,3.2,200,{ember:.1}); rubble(WX0+.5,WX1-.5,WZ0+.5,WZ1-.5,3.4,170,{ember:.1}); rubble(KX0+.5,KX1-.5,KZ0+.5,KZ1-.5,2.4,80);
},

// 2: low heap; the stump of the tower and two broken pillars on the steps remain
destroyed2(H){
  const {m,face,block,broken,rubble,scorch,mesh,bb,bg,shade,pick}=H, flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}), SB=[[150,144,132],[126,120,110],[108,104,96]];
  scorch(WX0,PX,WZ0,FZ1); [[FX0,FX1,FZ0,FZ1],[HX0,HX1,HZ0,HZ1],[WX0,WX1,WZ0,WZ1],[KX0,KX1,KZ0,KZ1]].forEach(([a,b,c,d])=>block(a,b,c,d,0,.2,m.rub)); block(FX1,PX,PZ0-1.2,PZ1+1.2,0,FB,m.dark);
  broken(flip(face('x',WX0)),WZ0,HZ1,s=>2.2); broken(flip(face('z',WZ0)),WX0,WX1,s=>2.4); broken(face('x',FX1),FZ0,FZ1,s=>s>PZ0-.6&&s<PZ1+.6?.6:1.6,{cols:SB}); broken(face('z',HZ1),HX0,HX1,s=>1.4);
  rubble(FX0+.3,FX1-.3,FZ0+.3,FZ1-.3,3.4,420,{cols:[...SB,[180,174,160]]}); rubble(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,3.2,520); rubble(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,3.4,380); rubble(KX0+.3,KX1-.3,KZ0+.3,KZ1-.3,2.2,200);
  const L=[]; block(TX0,TX1,TZ0,TZ1,0,.4,m.rub); rubble(TX0+.2,TX1-.2,TZ0+.2,TZ1-.2,4.6,70); broken(face('x',TX1),TZ0,TZ1,s=>6.4-Math.abs(s+17.8)*.6,{t:.5}); broken(face('z',TZ1),TX0,TX1,s=>5.2-Math.abs(s-14)*.4,{t:.5}); broken(flip(face('x',TX0)),TZ0,TZ1,s=>6.0,{t:.5}); broken(flip(face('z',TZ0)),TX0,TX1,s=>6.6,{t:.5});
  [[PCOL[0],4.4],[PCOL[4],3.2]].forEach(([z,h])=>{ for(let j=0;j*1.47<h;j++) bb(L,PX-1.7,PX-.3,FB+j*1.47+.03,FB+Math.min(h,j*1.47+1.44),z-.7,z+.7,shade(pick(SB),.15)); }); L.push([bg([PX-1.0,FB+.7,PCOL[1]],[PX-1.6,FB+.7,PCOL[1]+8.2],.7,.7,4),[150,144,132]]); mesh(L);
}});
}
