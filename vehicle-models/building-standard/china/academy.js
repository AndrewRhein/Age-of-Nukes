// Chinese military academy (cn-academy), 4 × 4 tiles: the same plan as `academy`. Kept: three-storey parade front with a tall six-column portico
// over wide steps, raised middle with the flag, lecture hall with the sweeping curved roof, glazed link, classroom wing, drill tower with
// openings, balconies and ropes, the display gun. Chinese: the portico is a great pavilion, red columns under a painted beam, the plaque 军校
// and a green tile roof with upturned corners; tiled eaves round the parade front and classroom wing, a pavilion roof on the drill tower,
// cream stone, red window frames, grey-green sheets on the hall, solar water heaters.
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
const STONE=[[222,204,168],[231,214,180],[212,193,157],[236,222,192]];

const RT=TE+3.6, AX=8.2, PY=PE+2.6;                                               // drill tower canopy eave, back of the portico pavilion, its eave
// every tiled roof, shared by all states
const roofs=C=>{ const g={cols:C.GREEN_TILE}; return {
  front:{x0:FX0,x1:FX1,z0:FZ0,z1:FZ1,y:FE+.3,h:1.6,run:1.6,over:.75,lift:.85,kind:'skirt',...g},
  hall:{x0:AX,x1:PX,z0:PZ0-1.2,z1:PZ1+1.2,y:PY,h:5.2,over:1.25,lift:1.3,tg:.38,ins:3.0,kind:'hipgable',ax:'z',...g},
  wing:{x0:WX0,x1:WX1,z0:WZ0,z1:WZ1,y:WE+.2,h:1.3,run:1.2,over:.7,lift:.75,kind:'skirt',...g},
  tower:{x0:TX0+.1,x1:TX1-.1,z0:TZ0+.1,z1:TZ1-.1,y:RT,h:2.9,over:1.1,lift:1.0,kind:'hip',ax:'x',tw:.95,th:.95,...g}}; };
const PIERS=[[236,224,198],[228,214,186]];
// grey-green cast on the sheets drawn by fn, to match the other Chinese industrial roofs
const tint=(H,fn,k=[.68,.84,.72])=>{ const n=H.root.children.length; fn(); H.root.children.slice(n).forEach(o=>{ const c=o.geometry&&o.geometry.attributes.color; if(c) for(let i=0;i<c.count;i++) c.setXYZ(i,c.getX(i)*k[0],c.getY(i)*k[1],c.getZ(i)*k[2]); }); };
// red column with its stone drum
const cols6=(C,top,zs=PCOL)=>C.pillars(zs.map(z=>[PX-1.0,z]),FB,top,.56);

registerBuilding({ id:'cn-academy', name:'Chinese Military Academy', role:'Trains officers and elite infantry · 4 × 4 tiles', dist:114, ty:13, seed:79,

build(H){
  const C=CN(H), RF=roofs(C), RD=C.RED[0];
  const {skin,CONC,CLAD,STEEL,GLASS,WARM,THREE,add,extrude,root,m,PI,R,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,posts,hazard,unit,mesh,GEO,block,flat,roof,ridge,pipe,flag,YEL,BLU,RED,c8,drum,tufts}=H;
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
  const stone={tw:1.6,th:1.1,cols:STONE,mt:m.any}, panels={tw:2.0,th:1.4,cols:C.RENDER,mt:m.any}, W=[214,220,222], DK=[52,60,66], LT=[255,226,160], BR=[196,158,82], ST=[234,224,200];
  const lamp=(L,Q,F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.85,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.12,.78,LT); };
  // tall window between stone piers: recessed panes in a dark steel frame, stone sill
  const tall=(F,S,Ys,w,h,warm=.16)=>{ const B=[],P=[],Q=[],holes=[]; S.forEach(s=>Ys.forEach(y=>{ F.bb(B,s-w/2,s+w/2,y,y+h,-.05,.04,[14,16,18]); const nx=2,ny=3; for(let i=0;i<nx;i++) for(let j=0;j<ny;j++) F.bb(P,s-w/2+i*w/nx+.07,s-w/2+(i+1)*w/nx-.07,y+j*h/ny+.07,y+(j+1)*h/ny-.07,.02,.09,shade(pick(R()<warm?WARM:GLASS),.4));
      F.bb(Q,s-w/2-.08,s+w/2+.08,y+h,y+h+.2,0,.3,shade(RD,.12)); [-1,1].forEach(o=>F.bb(Q,s+o*(w/2+.09)-.11,s+o*(w/2+.09)+.11,y,y+h,0,.28,shade(RD,.12))); F.bb(Q,s-w/2-.2,s+w/2+.2,y-.24,y,0,.4,ST); holes.push([s-w/2-.18,s+w/2+.18,y-.1,y+h+.15]); })); mesh(B); mesh(P,m.pane); mesh(Q); return holes; };

  // ---------- parade front: pale stone block, pier rhythm, tall windows ----------
  { const FX=face('x',FX1), FZ=face('z',FZ1); block(FX0,FX1,FZ0,FZ1,0,FE+.3,m.slab);
    const PS=[-10.5,-7.5,-4.5,13.5,16.5,19.5], ys=[0,1,2].map(f=>FB+f*FL+.9);
    const hx=tall(FX,PS,ys,1.9,2.8), hz=tall(FZ,[7.5,10.5],ys,1.9,2.8);
    skin(FX,FZ0+.1,FZ1-.1,FB,FE+.25,{...stone,holes:[...hx,[PZ0-.6,PZ1+.6,0,FE]]}); skin(FX,FZ0+.1,FZ1-.1,.05,FB,{...stone,tw:2.0,th:.6,cols:C.GRANITE,holes:[[PZ0-.6,PZ1+.6,0,FB+.1]]});
    skin(FZ,FX0+.1,FX1-.1,FB,FE+.25,{...stone,holes:hz}); skin(FZ,FX0+.1,FX1-.1,.05,FB,{...stone,tw:2.0,th:.6,cols:C.GRANITE});
    skin(flip(face('x',FX0)),FZ0+.1,FZ1-.1,.05,FE-.05,stone); skin(flip(face('z',FZ0)),FX0+.1,FX1-.1,.05,FE-.05,stone);
    // stone piers between the windows, string courses at each floor, a cornice
    { const L=[]; [FZ0+.3,-9,-6,-3,PZ0-.9,PZ1+.9,12,15,18,FZ1-.3].forEach(z=>FX.bb(L,z-.32,z+.32,FB,FE,0,.55,shade(pick(PIERS),.08))); [9,12].forEach(x=>FZ.bb(L,x-.32,x+.32,FB,FE,0,.55,shade(pick(PIERS),.08))); [FZ1-.3].forEach(z=>{});
      [FX,FZ].forEach((F,k)=>{ const a=k?FX0:FZ0,b=k?FX1+.6:FZ1+.6; for(let f=1;f<3;f++) F.bb(L,a,b,FB+f*FL-.2,FB+f*FL+.1,0,.62,ST); F.bb(L,a,b,FB-.2,FB,0,.7,ST); }); mesh(L); }
    const y=C.tileroof(RF.front).top;
    unit(9.0,y,-7.6,2.8,1.4,3.4,2); C.solarheater(9.6,y,16.2,{n:2,w:2.4}); }

  // ---------- portico: six red columns, painted beam and plaque, tiled pavilion roof, glass entrance hall behind, steps ----------
  { const F=face('x',PX); block(FX1,PX,PZ0-1.2,PZ1+1.2,0,FB,m.slab); skin(face('x',PX),PZ0-1.1,PZ1+1.1,.05,FB,{...stone,tw:2.0,th:.6,cols:C.GRANITE});
    { const S=[]; for(let i=0;i<4;i++) bb(S,PX,PX+.32*(4-i),0,FB*(i+1)/4,PZ0-.4,PZ1+.4,shade([196,190,176],.06)); [PZ0-1.2,PZ1+1.2].forEach(z=>bb(S,PX-.2,PX+1.3,0,FB+.5,z-.35,z+.35,shade(ST,.05))); mesh(S); }
    // entrance hall: a full-height glass wall recessed behind the pillars
    { const G=face('x',FX1); G.bx(PZ0-.6,PZ1+.6,FB,FE,-.3,0,m.black); glaze(G,PZ0-.4,PZ1+.4,FB+.1,FE-.3,10,6,{warm:.4,fr:0}); const L=[]; for(let i=0;i<=5;i++){ const z=PZ0-.4+i*(PZ1-PZ0+.8)/5; G.bb(L,z-.13,z+.13,FB,FE,.1,.34,shade(RD,.1)); } [FB+FL,FB+2*FL].forEach(yy=>G.bb(L,PZ0-.4,PZ1+.4,yy-.12,yy+.12,.1,.34,shade(RD,.1))); C.reddoors(G,4.5,2.8,3.4,{y0:FB}); mesh(L); }
    cols6(C,PE+.1);
    // painted beam along the column line and back to the wall, walls of the raised pavilion above it, soffit lamps
    const L=[],Fb=face('x',PX-1.45),za=PZ0-1.2,zb=PZ1+1.2,zc=(PZ0+PZ1)/2; C.painted(L,Fb,za+.3,zb-.3,PE,PE+1.0,0,.9); C.painted(L,Fb,za+.3,zb-.3,PE+1.35,PE+2.2,-.1,1.0); Fb.bb(L,za+.3,zb-.3,PE+1.0,PE+1.35,.2,.7,shade(RD,.1));
    [face('z',zb-.8),flip(face('z',za+.8))].forEach(F=>{ C.painted(L,F,FX1,PX-.6,PE,PE+1.0,-.4,.4); C.painted(L,F,FX1,PX-.6,PE+1.35,PE+2.2,-.4,.5); }); mesh(L);
    block(AX,PX-1.6,za,zb,FE,PY,m.slab); [[face('z',zb),AX,FX1],[flip(face('z',za)),AX,FX1],[flip(face('x',AX)),za,zb]].forEach(([F,a,b])=>skin(F,a+.05,b-.05,FE+.3,PY-.05,{...stone,tw:1.2,th:.9}));
    { const Q=[]; PCOL.slice(0,-1).forEach(z=>bb(Q,PX-3.2,PX-2.4,PE-.12,PE,z+.9,z+1.4,LT)); mesh(Q,m.sign); const T=[]; bb(T,FX1-.1,PX-1.2,PE,PE+.2,za+.2,zb-.2,[70,44,36]); mesh(T); }
    const top=C.tileroof({...RF.hall,brackets:1,beasts:1}).top;
    C.hsign(face('x',PX-.35),zc,PE-1.55,'军校',{size:2.5}); { const K=[]; [-1.9,1.9].forEach(o=>bb(K,PX-.6,PX-.1,PE-.4,PE+.3,zc+o-.1,zc+o+.1,C.DARKWOOD)); mesh(K); }
    flag((AX+PX)/2,zc,5.6,top-.3,.8); }

  // ---------- lecture hall: curved roof sweeping up from behind the front, glass fins on the shaded face ----------
  { const n=12, P=[]; for(let i=0;i<=n;i++){ const x=HX1-(HX1-HX0)*i/n; P.push([x,hy(x)]); }
    extrude([[HX0,0],[HX1,0],...P],HZ1-HZ0,m.slab,(HZ0+HZ1)/2,root,0);
    for(let i=0;i<n;i++){ const [xa,ya]=P[i],[xb,yb]=P[i+1],e=i===0?1.4:.35,l=Math.hypot(xa-xb,ya-yb),k=(l+e)/l, o=i===n-1?[xb-.6,yb+.05-(ya-yb)/(xa-xb)*.6*0,HZ0-.8]:[xb,yb+.05,HZ0-.8]; tint(H,()=>roof(o,[0,0,HZ1-HZ0+1.6],[(xa-xb)*k+(i===n-1?.6:0),(ya-yb)*k,0],m.sheetZ,1.4,1.7)); }
    // red verge board following the curve
    { const L=[],F=face('z',HZ1+.3); for(let i=0;i<n;i++) F.bar(L,[P[i+1][0],P[i+1][1]-.1],[P[i][0],P[i][1]-.1],.5,.4,shade(RD,.12)); mesh(L); }
    { const L=[]; for(let z=HZ0+1.0;z<HZ1;z+=3.4) for(let i=0;i<n;i++) L.push([bg([P[i][0]+(i?0:1.3),P[i][1]+.5-(i?0:.25),z],[P[i+1][0],P[i+1][1]+.5,z],.1,.1,4),[206,212,214]]); mesh(L); }
    const FZ=face('z',HZ1), top=x=>hy(x)-.1; skin(FZ,HX0+.1,HX1-.1,.05,HH,{top,tw:1.2,cols:C.GREYSHEET,holes:[[-17,-15.2,1.2,13],[-12,-10.2,1.2,15],[-7,-5.2,1.2,14],[-2,-.2,1.2,11.5]]});
    [[-17,-15.2,13],[-12,-10.2,15],[-7,-5.2,14],[-2,-.2,11.5]].forEach(([a,b,t])=>{ glaze(FZ,a,b,1.3,t-.1,2,Math.round(t/1.6),{warm:.18,fr:0}); const L=[]; FZ.bb(L,a-.3,a,0,top((a+b)/2)+.3,0,.9,ST); FZ.bb(L,b,b+.3,0,top((a+b)/2)+.3,0,.9,ST); mesh(L); });
    skin(flip(face('x',HX0)),HZ0+.1,HZ1-.1,.05,HH,{tw:1.2,cols:C.GREYSHEET}); trim(FZ,HX0,HX1,7.2,.5); { const L=[],Q=[]; FZ.bb(L,HX0,HX1,0,1.0,0,.4,[188,186,180]); FZ.bb(L,1.0,3.6,.05,3.1,0,.3,W); C.reddoors(FZ,2.3,2.2,2.8); C.pent(FZ,.4,4.2,3.4,1.5,{cols:C.GREEN_TILE,tw:.7}); lamp(L,Q,FZ,-8.6,5.0); lamp(L,Q,FZ,-13.6,5.0); mesh(L); mesh(Q,m.sign); }
    // crest of skylights and two vents along the roof, gutter on the low edge
    { const S=[]; for(let i=0;i<9;i++) for(let j=0;j<2;j++){ const x=-8.6-j*1.1; S.push([at(GEO(1.0,.16,1.6),x,hy(x)+.5,HZ0+1.6+i*2.1,0,0,0),shade([70,104,118],.35)]); } mesh(S,m.pane);
      const L=[]; pipe(L,[[HX1+1.3,HL-.2,HZ0-.8],[HX1+1.3,HL-.2,HZ1+.8]],.2,W); [[-14,4],[-14,14]].forEach(([x,z])=>{ bb(L,x-.9,x+.9,hy(x)+.1,hy(x)+1.3,z-.9,z+.9,[176,180,182]); bb(L,x-1.1,x+1.1,hy(x)+1.3,hy(x)+1.5,z-1.1,z+1.1,DK); }); mesh(L); } }

  // ---------- glazed link between hall and wing: low, with an atrium roof light ----------
  { block(KX0,KX1,KZ0,KZ1,0,KE,m.slab); const y=flat(KX0,KX1,KZ0,KZ1,KE,{p:.7}); const S=[]; for(let i=0;i<8;i++) for(let j=0;j<4;j++) bb(S,-14+i*1.6+.06,-14+(i+1)*1.6-.06,y,y+.5,-10.4+j*1.9+.06,-10.4+(j+1)*1.9-.06,shade([80,116,128],.35)); mesh(S,m.pane); { const L=[]; bb(L,-14.2,-1,y,y+.3,-10.6,-2.6,DK); mesh(L); }
    skin(face('x',KX1),KZ0+.1,KZ1-.1,.05,KE,{tw:1.2}); }

  // ---------- classroom wing: four floors, ribbon windows behind vertical sun fins ----------
  { const FZ=face('z',WZ1), FX=face('x',WX1); block(WX0,WX1,WZ0,WZ1,0,WE+.2,m.slab);
    for(let f=0;f<4;f++){ const y0=1.0+f*WFL+1.0; glaze(FZ,WX0+.6,WX1-.6,y0,y0+2.0,24,1,{warm:.18}); glaze(FX,WZ0+.6,WZ1-.6,y0,y0+2.0,6,1,{warm:.18}); }
    const holes=[0,1,2,3].map(f=>{ const y0=1.0+f*WFL+1.0; return [WX0+.4,WX1-.4,y0-.35,y0+2.35]; }), hx=[0,1,2,3].map(f=>{ const y0=1.0+f*WFL+1.0; return [WZ0+.4,WZ1-.4,y0-.35,y0+2.35]; });
    skin(FZ,WX0+.1,WX1-.1,0.05,WE+.15,{tw:1.6,th:1.2,cols:C.WHITEPANEL,mt:m.any,holes}); skin(FX,WZ0+.1,WZ1-.1,0.05,WE+.15,{tw:1.6,th:1.2,cols:C.WHITEPANEL,mt:m.any,holes:hx}); { const BZ=flip(face('z',WZ0)),BX=flip(face('x',WX0)); for(let f=0;f<4;f++){ const y0=1.0+f*WFL+1.0; glaze(BZ,WX0+.6,WX1-.6,y0,y0+2.0,24,1,{warm:.18}); glaze(BX,WZ0+.6,WZ1-.6,y0,y0+2.0,6,1,{warm:.18}); } skin(BZ,WX0+.1,WX1-.1,0.05,WE+.15,{tw:1.6,th:1.2,cols:C.WHITEPANEL,mt:m.any,holes}); skin(BX,WZ0+.1,WZ1-.1,0.05,WE+.15,{tw:1.6,th:1.2,cols:C.WHITEPANEL,mt:m.any,holes:hx}); }
    { const L=[]; for(let x=WX0+1.2;x<WX1-.6;x+=1.9) FZ.bb(L,x-.1,x+.1,1.2,WE-.4,0,.6,shade(RD,.12)); for(let z=WZ0+1.2;z<WZ1-.6;z+=1.9) FX.bb(L,z-.1,z+.1,1.2,WE-.4,0,.6,shade(RD,.12)); mesh(L); }
    const y=C.tileroof(RF.wing).top;
    unit(-3.6,y,-16.8,2.4,1.2,2.6,1); unit(4.6,y,-16.8,2.8,1.3,3.0,2); [-17.6,-13.6,-9.6].forEach(x=>C.solarheater(x,y,-16.8,{n:2,w:1.9})); }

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
    { const L=[],cx=(TX0+TX1)/2,cz=(TZ0+TZ1)/2; C.pillars([[TX0+.5,TZ0+.5],[TX1-.5,TZ0+.5],[TX0+.5,TZ1-.5],[TX1-.5,TZ1-.5]],y,RT,.26); [[TX0+.3,TX1-.3,TZ0+.3,TZ0+.3],[TX0+.3,TX1-.3,TZ1-.3,TZ1-.3]].forEach(([a,b,c])=>bb(L,a,b,y+3.0,y+3.4,c-.14,c+.14,shade(RD,.1))); mesh(L,m.beam);
      const tt=C.tileroof({...RF.tower,beasts:1}).top;
      const D=[]; [-19.6,-16.0].forEach(z=>{ D.push([bg([TX1-.6,y+1.4,z],[TX1+2.0,y+1.4,z],.12,.12,6),YEL],[bg([TX1-.2,y,z],[TX1+1.4,y+1.4,z],.08,.08,4),YEL]); c8(D,TX1+1.9,y+.9,z,.16,.5,DK); D.push([bg([TX1+1.9,y+1.0,z],[TX1+1.9,.15,z+.25],.035,.035,3),[40,38,36]]); }); D.push([bg([TX1+1.9,TOP[3]+1.2,-17.8],[TX1+1.9,.15,-17.5],.035,.035,3),[40,38,36]]); mesh(D);
      const M=[]; M.push([bg([cx-1.6,tt-2.2,cz],[cx-1.6,tt+2.6,cz],.1,.06,6),[196,204,208]]); mesh(M); add(new THREE.SphereGeometry(.22,8,6),m.lamp,cx-1.6,tt+2.7,cz); }
    // crash mats at the foot of the ropes, a tower door, lamps
    { const L=[],Q=[]; for(let i=0;i<3;i++) bb(L,TX1+.6,TX1+3.0,0,.45,TZ0+.5+i*1.95,TZ0+2.35+i*1.95,shade([96,108,70],.15)); C.reddoors(FZ,12.2,1.6,2.5); FZ.bb(L,11.0,13.4,3.0,3.2,0,1.2,DK); lamp(L,Q,FZ,14.8,3.4); mesh(L); mesh(Q,m.sign); } }

  // ---------- finish: downpipes, corner lamps, a pair of shell display plinths at the steps ----------
  { const L=[],Q=[]; [FZ0+.6,FZ1-.6].forEach(z=>pipe(L,[[FX1+.7,FE+.3,z],[FX1+.7,.2,z]],.13,W)); pipe(L,[[WX1+.3,WE-.2,WZ1-.3],[WX1+.3,.2,WZ1-.3]],.13,W); pipe(L,[[TX1+.3,TE-.2,TZ1-.3],[TX1+.3,.2,TZ1-.3]],.13,W);
    [PZ0-2.6].forEach(z=>{ bb(L,PX+.2,PX+1.0,0,1.4,z-.4,z+.4,ST); bb(L,PX+.3,PX+.9,1.4,2.3,z-.3,z+.3,[150,154,150]); });
    { const gx=17.4,gz=15.2,OD=[86,98,70],y0=1.0; bb(L,gx-2.6,gx+2.6,0,y0,gz-1.7,gz+1.7,ST); bb(L,gx-2.75,gx+2.75,y0-.15,y0,gz-1.85,gz+1.85,[226,220,206]); [-1,1].forEach(o=>{ L.push([at(cy(.62,.62,.22,14),gx+.3,y0+.62,gz+o*1.05,PI/2),[40,40,38]],[at(cy(.3,.3,.3,10),gx+.3,y0+.62,gz+o*1.05,PI/2),OD]); L.push([bg([gx+.2,y0+.55,gz+o*.35],[gx-2.3,y0+.1,gz+o*1.1],.12,.12,4),OD]); }); bb(L,gx-.2,gx+.9,y0+.6,y0+1.2,gz-.6,gz+.6,OD); bb(L,gx+.7,gx+.8,y0+.6,y0+1.9,gz-1.0,gz+1.0,OD); L.push([bg([gx,y0+1.15,gz],[gx+2.4,y0+1.85,gz],.16,.13,10),OD],[bg([gx+2.3,y0+1.82,gz],[gx+2.6,y0+1.9,gz],.2,.2,10),[64,74,52]]); } [-6,15].forEach(z=>lamp(L,Q,face('x',FX1),z,FB+FL-.6)); mesh(L); mesh(Q,m.sign); }
  tufts([[-20.8,21],[18.6,-12.6],[16.6,20.4],[4.8,20.8]]);
},

// 1: slabs, the tower's first lift of shuttering, stone on pallets
build1(H){
  const C=CN(H), {m,block,steelframe,siteboard,mesh,bb,shade,pick,PRIMER,YEL,skin,face}=H, CONC=C.RENDER, G=[[150,148,142],[162,160,154]];
  block(FX0,FX1,FZ0,FZ1,0,.6,m.slab); block(FX1,PX,PZ0-1.2,PZ1+1.2,0,.6,m.slab); block(HX0,HX1,HZ0,HZ1,0,.4,m.slab); block(WX0,WX1,WZ0,WZ1,0,.6,m.slab); block(KX0,KX1,KZ0,KZ1,0,.4,m.slab); block(TX0,TX1,TZ0,TZ1,0,4.4,m.slab); skin(face('x',TX1),TZ0+.1,TZ1-.1,.05,4.4,{tw:2.3,th:1.5,cols:CONC,mt:m.any}); skin(face('z',TZ1),TX0+.1,TX1-.1,.05,4.4,{tw:2.3,th:1.5,cols:CONC,mt:m.any});
  steelframe(FX0+.4,FX1-.4,FZ0+.4,FZ1-.4,FE,{nx:2,nz:8,floors:3,upto:.22,brace:0,cols:G}); steelframe(WX0+.4,WX1-.4,WZ0+.4,WZ1-.4,WE,{nx:7,nz:2,floors:4,upto:.16,brace:0,cols:G});
  const L=[]; for(let i=0;i<4;i++) for(let k=0;k<3;k++) bb(L,-2+i*2.2,-.2+i*2.2,.4+k*.4,.76+k*.4,6,7.8,shade(pick(STONE),.1)); for(let i=0;i<6;i++) bb(L,-14,-6,.4+(i>>1)*.36,.72+(i>>1)*.36,10+(i%2)*.6,10.45+(i%2)*.6,shade(PRIMER[0],.3));
  // red columns for the portico and pallets of roof tile waiting
  for(let i=0;i<5;i++) L.push([H.at(H.cy(.5,.5,8,10),16.6+(i>2?i-2.5:i)*1.05-.4,1.1+(i>2)*.9,4.5,Math.PI/2),shade(C.RED[0],.15)]); for(let q=0;q<3;q++) for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(L,-17+i*.5,-16.55+i*.5,.4+j*.42,.78+j*.42,2+q*2.4,4+q*2.4,shade(pick(C.GREEN_TILE),.25));
  // shuttering and rebar standing out of the tower's first lift
  for(let i=0;i<6;i++) for(let j=0;j<2;j++) bb(L,TX0+.4+i*1.1,TX0+.48+i*1.1,4.4,6.2,TZ0+.4+j*5.6,TZ0+.48+j*5.6,[120,84,60]); [[TX1+.1,TZ0],[TX1+.1,TZ1]].forEach(([x,z])=>bb(L,x,x+.12,0,4.6,z-.06,z+.06,YEL)); mesh(L); siteboard(18.6,15,0);
},

// 2: the front block's frame and floors, portico pillars standing, hall walls and roof ribs, wing frame, tower rising in its jump form
build2(H){
  const {m,face,block,steelframe,siteboard,scaffold,skin,mesh,bb,bg,shade,PRIMER,STEEL,extrude,root}=H, C=CN(H), RF=roofs(C), panels={tw:2.0,th:1.4,cols:C.RENDER,mt:m.any}, G=[[150,148,142],[162,160,154]];
  block(FX0,FX1,FZ0,FZ1,0,.6,m.slab); block(FX1,PX,PZ0-1.2,PZ1+1.2,0,FB,m.slab); block(HX0,HX1,HZ0,HZ1,0,.4,m.slab); block(WX0,WX1,WZ0,WZ1,0,.6,m.slab); block(KX0,KX1,KZ0,KZ1,0,.4,m.slab);
  steelframe(FX0+.3,FX1-.3,FZ0+.3,FZ1-.3,FE,{nx:2,nz:8,floors:3,brace:0,cols:G}); for(let f=1;f<=3;f++) block(FX0+.2,FX1-.2,FZ0+.2,FZ1-.2,FB+f*FL-.45,FB+f*FL-.15,m.slab);
  steelframe(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,WE,{nx:7,nz:2,floors:4,brace:0,cols:G}); for(let f=1;f<=4;f++) block(WX0+.2,WX1-.2,WZ0+.2,WZ1-.2,1.0+f*WFL-.45,1.0+f*WFL-.15,m.slab);
  skin(face('x',FX1),FZ0+.1,FZ1-.1,.6,FB+FL,{tw:1.6,th:1.1,cols:STONE,mt:m.any,holes:[[PZ0-.6,PZ1+.6,0,FE]]});
  // red columns up, the carpentry of the pavilion roof on them, bare eaves round the front and the wing
  cols6(C,PE+.1); { const L=[],q=()=>shade([196,150,92],.2); bb(L,PX-1.4,PX-.6,PE,PY+.1,PZ0-.9,PZ1+.9,q()); [PZ0-.9,PZ1+.9].forEach(z=>bb(L,AX,PX-.6,PE+1.4,PY+.1,z-.3,z+.3,q())); [[AX+.3,PZ0-.9],[AX+.3,PZ1+.9]].forEach(([x,z])=>bb(L,x-.3,x+.3,FE-.3,PY+.1,z-.3,z+.3,q())); mesh(L); }
  { const L=[],q=()=>shade(PRIMER[0],.2); [[FX0,FX1,FZ0,FZ1,FE],[WX0,WX1,WZ0,WZ1,WE]].forEach(([a,b,c,d,y])=>{ [a+.3,b-.3].forEach(x=>bb(L,x-.25,x+.25,y-.2,y+.3,c+.1,d-.1,q())); [c+.3,d-.3].forEach(z=>bb(L,a+.1,b-.1,y-.2,y+.3,z-.25,z+.25,q())); }); mesh(L); }
  C.roofframe(RF.hall); C.roofframe({...RF.front,deck:0}); C.roofframe({...RF.wing,deck:0});
  // hall: curved steel ribs over low walls
  { const L=[]; for(let i=0;i<6;i++){ const z=HZ0+.4+i*(HZ1-HZ0-.8)/5; for(let k=0;k<10;k++){ const xa=HX1-(HX1-HX0)*k/10,xb=HX1-(HX1-HX0)*(k+1)/10; L.push([bg([xa,hy(xa),z],[xb,hy(xb),z],.22,.22,4),PRIMER[k%2]]); } [HX0+.3,HX1-.3].forEach(x=>bb(L,x-.2,x+.2,0,hy(x),z-.2,z+.2,PRIMER[2])); } mesh(L); skin(face('z',HZ1),HX0+.1,HX1-.1,.05,3.0,{tw:1.2,cols:C.GREYSHEET}); }
  // tower: shaft cast to two thirds, jump form and its platform on top
  { const T=TE*.62; block(TX0,TX1,TZ0,TZ1,0,T,m.slab); skin(face('x',TX1),TZ0+.1,TZ1-.1,.05,T,panels); skin(face('z',TZ1),TX0+.1,TX1-.1,.05,T,panels); const L=[]; bb(L,TX0-.4,TX1+.4,T,T+2.6,TZ0-.4,TZ1+.4,[60,56,50]); for(let i=0;i<6;i++){ bb(L,TX1+.4,TX1+.6,T+.05,T+2.55,TZ0-.5+i*1.1+.04,TZ0-.5+(i+1)*1.1-.04,shade([180,148,100],.2)); bb(L,TX0-.5+i*1.25+.04,TX0-.5+(i+1)*1.25-.04,T+.05,T+2.55,TZ1+.4,TZ1+.6,shade([180,148,100],.2)); } bb(L,TX0-1.0,TX1+1.0,T-.3,T,TZ0-1.0,TZ1+1.0,[150,154,156]); for(let i=0;i<6;i++) bb(L,TX0-1.0+i*1.7,TX0-.9+i*1.7,T,T+1.1,TZ1+.9,TZ1+1.0,[224,170,40]); mesh(L); }
  scaffold(face('x',FX1),FZ0+.2,PZ0-1,FE-1.5); siteboard(18.6,15,0);
},

// 3: front block and portico closed in, entablature not yet clad, hall roof half sheeted, wing glazed, tower shaft topped out without its roof
build3(H){
  const {m,face,block,steelframe,siteboard,scaffold,skin,glaze,flat,roof,mesh,bb,bg,shade,trim,PRIMER,STEEL,extrude,root}=H, C=CN(H), RF=roofs(C), panels={tw:2.0,th:1.4,cols:C.RENDER,mt:m.any}, stone={tw:1.6,th:1.1,cols:STONE,mt:m.any};
  block(FX0,FX1,FZ0,FZ1,0,FE+.3,m.slab); skin(face('x',FX1),FZ0+.1,FZ1-.1,.05,FE+.25,{...stone,holes:[[PZ0-.6,PZ1+.6,0,FE]]}); skin(face('z',FZ1),FX0+.1,FX1-.1,.05,FE+.25,stone); face('x',FX1).bx(PZ0-.6,PZ1+.6,FB,FE,-.3,0,m.inC);
  { const B=[]; [-10.5,-7.5,-4.5,13.5,16.5,19.5].forEach(z=>[0,1,2].forEach(f=>face('x',FX1).bb(B,z-.95,z+.95,FB+f*FL+.9,FB+f*FL+3.7,.05,.3,[14,16,18]))); mesh(B); } C.tileroof(RF.front);
  block(FX1,PX,PZ0-1.2,PZ1+1.2,0,FB,m.slab); cols6(C,PE+.1); block(AX,PX-1.6,PZ0-1.2,PZ1+1.2,FE,PY,m.slab); skin(face('z',PZ1+1.2),AX+.05,FX1,FE+.3,PY-.05,{...stone,tw:1.2,th:.9});
  { const L=[]; bb(L,PX-1.45,PX-.55,PE,PY+.05,PZ0-.9,PZ1+.9,shade([196,150,92],.2)); mesh(L); } C.roofframe({...RF.hall,part:.5});
  scaffold(face('x',PX-.2),PZ0-1.2,PZ1+1.2,PE-.6,.35);
  // hall: walls and the low half of the curved roof
  { const n=12,P=[]; for(let i=0;i<=n;i++){ const x=HX1-(HX1-HX0)*i/n; P.push([x,hy(x)]); } extrude([[HX0,0],[HX1,0],...P],HZ1-HZ0,m.slab,(HZ0+HZ1)/2,root,0); skin(face('z',HZ1),HX0+.1,HX1-.1,.05,HH,{top:x=>hy(x)-.1,tw:1.2,cols:C.GREYSHEET});
    for(let i=0;i<6;i++){ const [xa,ya]=P[i],[xb,yb]=P[i+1],e=i===0?1.4:.35,l=Math.hypot(xa-xb,ya-yb),k=(l+e)/l; tint(H,()=>roof([xb,yb+.05,HZ0-.8],[0,0,HZ1-HZ0+1.6],[(xa-xb)*k,(ya-yb)*k,0],m.sheetZ,1.4,1.7)); }
    const L=[]; for(let k=6;k<12;k++){ const [xa,ya]=P[k],[xb,yb]=P[k+1]; for(let j=0;j<6;j++){ const z=HZ0+.5+j*(HZ1-HZ0-1)/5; L.push([bg([xa,ya+.2,z],[xb,yb+.2,z],.18,.18,4),PRIMER[j%2]]); } } for(let k=6;k<=12;k+=2){ const [x,y]=P[k]; bb(L,x-.12,x+.12,y+.1,y+.4,HZ0,HZ1,PRIMER[2]); } mesh(L); }
  block(KX0,KX1,KZ0,KZ1,0,KE,m.slab); flat(KX0,KX1,KZ0,KZ1,KE,{p:.7});
  block(WX0,WX1,WZ0,WZ1,0,WE+.2,m.slab); { const o={tw:1.6,th:1.2,cols:C.WHITEPANEL,mt:m.any}, hh=(a,b)=>[0,1,2,3].map(f=>[a+.4,b-.4,1.65+f*WFL,4.35+f*WFL]); skin(face('z',WZ1),WX0+.1,WX1-.1,.05,WE+.15,{...o,holes:hh(WX0,WX1)}); skin(face('x',WX1),WZ0+.1,WZ1-.1,.05,WE+.15,{...o,holes:hh(WZ0,WZ1)}); } for(let f=0;f<4;f++){ const y0=1.0+f*WFL+1.0; glaze(face('z',WZ1),WX0+.6,WX1-.6,y0,y0+2.0,24,1,{warm:.1}); glaze(face('x',WX1),WZ0+.6,WZ1-.6,y0,y0+2.0,6,1,{warm:.1}); } C.tileroof({...RF.wing});
  { block(TX0,TX1,TZ0,TZ1,0,TE,m.slab); skin(face('x',TX1),TZ0+.1,TZ1-.1,.05,TE-.05,panels); skin(face('z',TZ1),TX0+.1,TX1-.1,.05,TE-.05,panels); flat(TX0,TX1,TZ0,TZ1,TE,{p:1.1,o:.3}); const B=[]; TOP.forEach(y=>[[-20.1,-18.3],[-17.4,-15.6]].forEach(([a,b])=>face('x',TX1).bb(B,a,b,y,y+2.4,0,.3,[14,14,16]))); mesh(B); const L=[]; C.pillars([[TX0+.5,TZ0+.5],[TX1-.5,TZ0+.5],[TX0+.5,TZ1-.5],[TX1-.5,TZ1-.5]],TE+.1,RT,.26); C.roofframe(RF.tower); }
  siteboard(18.6,15,0);
},

// 1: hit hard: roofs gone, front block burnt out behind a few standing pillars, hall ribs bare, tower split with its top fallen
destroyed1(H){
  const {m,face,block,broken,rubble,scorch,steelframe,trim,mesh,bb,bg,shade,pick,BURNT,PRIMER}=H, flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}), BC=[[84,70,62],[70,60,54]], C=CN(H), RF=roofs(C), RB=[[106,34,27],[92,32,26],[80,34,28]], SB=[[132,122,102],[114,104,88],[140,130,110],[92,86,76],[78,72,64]];
  scorch(WX0,PX,WZ0,FZ1); [[FX0,FX1,FZ0,FZ1],[HX0,HX1,HZ0,HZ1],[WX0,WX1,WZ0,WZ1],[KX0,KX1,KZ0,KZ1]].forEach(([a,b,c,d])=>block(a,b,c,d,0,.5,m.slab)); block(FX1,PX,PZ0-1.2,PZ1+1.2,0,FB,m.slab);
  broken(face('x',FX1),FZ0,FZ1,s=>s>PZ0-.6&&s<PZ1+.6?2:s<0?11.5-Math.abs(s+6)*.6:10.5-Math.abs(s-16)*.5,{cols:SB}); broken(face('z',FZ1),FX0,FX1,s=>8.5-Math.abs(s-9)*.6,{cols:SB}); broken(flip(face('x',FX0)),FZ0,FZ1,s=>12,{cols:SB}); broken(flip(face('z',FZ0)),FX0,FX1,s=>9,{cols:SB});
  { const B=[]; [-10.5,-7.5,-4.5].forEach(z=>[0,1].forEach(f=>face('x',FX1).bb(B,z-.95,z+.95,FB+f*FL+.9,FB+f*FL+3.7,0,.06,[16,14,12]))); [16.5].forEach(z=>[0].forEach(f=>face('x',FX1).bb(B,z-.95,z+.95,FB+f*FL+.9,FB+f*FL+3.7,0,.06,[16,14,12]))); mesh(B); }
  // the pavilion roof sags on the columns that are left, eaves torn off the front and the wing, tiles down the steps
  C.brokenroof({...RF.hall,y:14.4,h:4.6,sag:1.7,keep:.46,drop:13.5}); C.brokenroof({...RF.front,z0:PZ1+1.5,y:10.4,h:1.5,sag:.4,keep:.36,drop:10}); C.brokenroof({...RF.wing,y:12,sag:.4,keep:.34,drop:11.6}); C.tilefall(FX1,PX+1.2,PZ0-7,PZ0-1,50,C.GREEN_TILE); C.tilefall(FX1,PX,PZ1+1.4,FZ1-1,50,C.GREEN_TILE);
  // three columns still stand, one has fallen across the steps, a slab of entablature on the ground
  { const L=[]; PCOL.forEach((z,i)=>{ const h=[13.2,0,11,0,14.4,6][i]; if(h) L.push([bg([PX-1,FB,z],[PX-1,FB+h,z],.54,.54,12),shade(pick(RB),.15)]); bb(L,PX-1.9,PX-.1,FB,FB+.3,z-.9,z+.9,[120,116,108]); });
    L.push([bg([PX-1.0,FB+.7,PCOL[1]],[PX-1.6,FB+.7,PCOL[1]+9.2],.54,.54,12),RB[0]],[bg([PX-.8,FB+.7,PCOL[3]-.4],[PX+1.0,.7,PCOL[3]-6.4],.54,.54,12),RB[1]]); bb(L,FX1+.2,PX-.4,FB,FB+1.6,PCOL[2]-.6,PCOL[3]+.4,[118,112,104]); mesh(L); }
  trim(face('x',FX1),FZ0+.2,-6,8.2,.3);
  // hall: low walls, bent ribs left over the rows of seats
  broken(face('z',HZ1),HX0,HX1,s=>Math.min(hy(s)-1,5+Math.sin(s*.6)*2)); broken(flip(face('x',HX0)),HZ0,HZ1,s=>13-Math.abs(s-10)*.4);
  { const L=[]; for(let i=1;i<5;i++){ const z=HZ0+.4+i*(HZ1-HZ0-.8)/5; for(let k=0;k<6+i%2*2;k++){ const xa=HX1-(HX1-HX0)*(k+3)/12,xb=HX1-(HX1-HX0)*(k+4)/12; L.push([bg([xa,hy(xa)*.72,z],[xb,hy(xb)*.72-(k>4?1.2:0),z],.22,.22,4),BC[k%2]]); } bb(L,HX0+.1,HX0+.5,0,hy(HX0)*.72,z-.2,z+.2,BC[0]); } for(let r=0;r<6;r++) bb(L,HX1-4-r*2.2,HX1-2.6-r*2.2,0,.4+r*.45,HZ0+2,HZ1-2,shade([90,86,80],.2)); mesh(L); }
  broken(face('z',WZ1),WX0,WX1,s=>12-Math.abs(s+6)*.25,{cols:BURNT}); broken(face('x',WX1),WZ0,WZ1,s=>10); broken(flip(face('z',WZ0)),WX0,WX1,s=>13); broken(face('x',KX1),KZ0,KZ1,s=>4);
  steelframe(WX0+.5,WX1-.5,WZ0+.5,WZ1-.5,WE,{nx:7,nz:2,floors:4,upto:.75,brace:0,cols:BC});
  // tower: shaft broken off at mid height, the top section lying along the back of the wing
  { const T=TE*.56; broken(face('x',TX1),TZ0,TZ1,s=>T-Math.abs(s+17.8)*.8,{t:.5}); broken(face('z',TZ1),TX0,TX1,s=>T-2-Math.abs(s-14)*.6,{t:.5}); broken(flip(face('x',TX0)),TZ0,TZ1,s=>T-1); broken(flip(face('z',TZ0)),TX0,TX1,s=>T-3);
    block(TX0+.5,TX1-.5,TZ0+.5,TZ1-.5,0,T-4,m.rub); C.brokenroof({x0:-9.5,x1:-4.5,z0:-20.2,z1:-15.4,y:4.8,h:2.4,over:.9,lift:.9,kind:'hip',cols:C.GREEN_TILE,tw:.95,th:.95,keep:.6,sag:.5,drop:4.6}); const L=[]; bb(L,-6,8.6,0,5.6,-20.8,-15.6,[118,114,108]); for(let i=0;i<9;i++) bb(L,-6+i*1.6+.05,-6+(i+1)*1.6-.05,5.6,5.8,-20.6,-15.8,shade(pick(SB),.2)); [-18.8,-17.4].forEach(z=>L.push([bg([-5,5.8,z],[-5.6,7.6,z+.3],.1,.1,4),[150,120,40]])); mesh(L); }
  rubble(FX0+.5,FX1-.5,FZ0+.5,FZ1-.5,3.6,170,{ember:.1,cols:[...SB,[200,192,176]]}); rubble(HX0+.5,HX1-.5,HZ0+.5,HZ1-.5,3.2,200,{ember:.1}); rubble(WX0+.5,WX1-.5,WZ0+.5,WZ1-.5,3.4,170,{ember:.1}); rubble(KX0+.5,KX1-.5,KZ0+.5,KZ1-.5,2.4,80);
},

// 2: low heap; the stump of the tower and two broken pillars on the steps remain
destroyed2(H){
  const {m,face,block,broken,rubble,scorch,mesh,bb,bg,shade,pick}=H, flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}), C=CN(H), SB=[[132,122,102],[114,104,88],[92,86,76]];
  scorch(WX0,PX,WZ0,FZ1); [[FX0,FX1,FZ0,FZ1],[HX0,HX1,HZ0,HZ1],[WX0,WX1,WZ0,WZ1],[KX0,KX1,KZ0,KZ1]].forEach(([a,b,c,d])=>block(a,b,c,d,0,.2,m.rub)); block(FX1,PX,PZ0-1.2,PZ1+1.2,0,FB,m.dark);
  broken(flip(face('x',WX0)),WZ0,HZ1,s=>2.2); broken(flip(face('z',WZ0)),WX0,WX1,s=>2.4); broken(face('x',FX1),FZ0,FZ1,s=>s>PZ0-.6&&s<PZ1+.6?.6:1.6,{cols:SB}); broken(face('z',HZ1),HX0,HX1,s=>1.4);
  rubble(FX0+.3,FX1-.3,FZ0+.3,FZ1-.3,3.4,420,{cols:[...SB,[180,174,160]]}); rubble(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,3.2,520); rubble(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,3.4,380); rubble(KX0+.3,KX1-.3,KZ0+.3,KZ1-.3,2.2,200);
  const L=[]; block(TX0,TX1,TZ0,TZ1,0,.4,m.rub); rubble(TX0+.2,TX1-.2,TZ0+.2,TZ1-.2,4.6,70); broken(face('x',TX1),TZ0,TZ1,s=>6.4-Math.abs(s+17.8)*.6,{t:.5}); broken(face('z',TZ1),TX0,TX1,s=>5.2-Math.abs(s-14)*.4,{t:.5}); broken(flip(face('x',TX0)),TZ0,TZ1,s=>6.0,{t:.5}); broken(flip(face('z',TZ0)),TX0,TX1,s=>6.6,{t:.5});
  [[PCOL[0],4.4],[PCOL[4],3.2]].forEach(([z,h])=>{ L.push([bg([PX-1,FB,z],[PX-1,FB+h,z],.54,.54,12),shade([100,34,27],.15)]); }); L.push([bg([PX-1.0,FB+.6,PCOL[1]],[PX-1.6,FB+.6,PCOL[1]+8.2],.54,.54,12),[106,36,28]]); mesh(L);
  // a corner of the pavilion roof lies on the heap
  C.brokenroof({x0:6,x1:14,z0:0,z1:10,y:2.0,h:3.0,over:1.0,lift:1,kind:'hipgable',ax:'z',cols:C.GREEN_TILE,keep:.52,sag:1.2,drop:2}); C.tilefall(FX0,FX1,-11,-1,60,C.GREEN_TILE,2); C.tilefall(FX1,PX,PZ1,FZ1,40,C.GREEN_TILE); C.tilefall(WX0+2,WX1,WZ0+1,WZ1,80,C.GREEN_TILE,2);
}});
}
