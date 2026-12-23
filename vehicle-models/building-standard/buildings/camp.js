// Barracks (game id `camp`), 3 × 3 tiles. Houses and trains infantry.
// Shape comes from the job: a tall dormitory slab with long rows of room windows on the sunlit side,
// a lower second dormitory wing, a glazed entrance lobby with a canopy, a mono-pitch mess hall,
// a vehicle bay, and a steel watch tower with a glazed cab as the skyline feature. Obstacle course by the mess hall.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const FL=3.3, P0=1.0;                                                         // storey height, ground floor level
const AX0=-17.5, AX1=-7, AZ0=-16.5, AZ1=13.5, AE=P0+5*FL;                   // dorm A: 5 floors, long face to +X
const BX0=-7, BX1=7, BZ0=-16.5, BZ1=-7, BE=P0+4*FL;                         // dorm B: 4 floors, face to +Z
const LX0=-7, LX1=-1.5, LZ0=-7, LZ1=-1.5, LE=7.6;                           // entrance lobby, two storeys of glass
const MX0=-2, MX1=10.5, MZ0=3.5, MZ1=15, MH0=6.4, MH1=9.6;                    // mess hall, roof rising to +X
const VX0=8, VX1=16.5, VZ0=-7.5, VZ1=2, VE=7.6, VR=9.2;                  // vehicle bay; VR = back of the open bay
const TX=12.6, TZ=-12.4, TC=21.5, TCH=3.4, TB=2.5, TT=1.75;                 // watch tower: centre, cab floor, cab height, leg spread at foot and top
const CORE=4.5;                                                             // stair core on dorm A's lit face (z)
const DOOR1=[-6.4,-3.2], DOOR2=[-2.0,1.2];                              // vehicle doors on the bay's +X face
const wy=f=>P0+f*FL+1.75;                                                    // window centre of floor f
const DAZ=[-5.5,-3,-.5,2,7,9.5,12], DAZT=[-15.5,-13,-10.5,-8.2];            // dorm A window columns (lower part, top floor over dorm B)
const DBX=[-5.6,-3.2,-.6,1.8,4.4], DBZ=[-15,-12.5,-10,-8.2];                 // dorm B window columns (+Z face, +X face)

registerBuilding({ id:'camp', name:'Barracks', role:'Trains standard infantry · 3 × 3 tiles', dist:92, ty:10, seed:78,
// the courtyard flag flies: ripples run out along the cloth and swell in a gust, then settle back to the built pose.
// The cloth is regenerated from the kit's own flag formula (flag(2.6,-4.4,13.5,0,.8)) with a travelling phase.
anim:{ frames:12, fps:6, run(root,ph){ const g=root.getObjectByName('flag'), e=g&&g.children[0]; if(!e) return;
  const x=2.6,z=-4.4,h=13.5,y0=0,s=.8,nx=10,ny=4,P=[],ix=[], a=2*Math.PI*ph, amp=.32+.55*Math.sin(Math.PI*ph)**2;
  for(let i=0;i<=nx;i++) for(let j=0;j<=ny;j++){ const t=i/nx,w=Math.sin(t*6.5+j*.4-a)*amp*t*s; P.push([x+t*4.2*s+w*.3,y0+h-.4-j*.68*s-t*.4*s,z+w-t*1.4*s]); if(i<nx&&j<ny){ const q=i*(ny+1)+j,b=q+ny+1; ix.push(q,q+1,b+1,q,b+1,b, q,b+1,q+1,q,b,b+1); } }
  const pos=e.geometry.attributes.position; ix.forEach((k,n)=>pos.setXYZ(n,...P[k])); pos.needsUpdate=true; e.geometry.computeVertexNormals(); } },

build(H){
  const {skin,CONC,CLAD,STEEL,GLASS,WARM,THREE,add,extrude,root,m,PI,R,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,posts,hazard,shutter,unit,mesh,GEO,block,flat,roof,pipe,stack,flag,truck,YEL,BLU,RED,c8,drum,tufts}=H;
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar}), panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  const W=[214,220,222], DK=[52,60,66], LT=[255,226,160], OLV=[[118,128,98],[128,138,106],[108,118,90],[136,146,114]], KH=[[178,172,154],[190,184,166],[166,160,144],[198,192,174]];
  // punched room windows: recessed panes, pale head, sill and jambs. Returns the holes for skin()
  const punch=(F,S,Ys,w=1.5,h=1.6,warm=.14)=>{ const B=[],P=[],Q=[],holes=[]; S.forEach(s=>Ys.forEach(y=>{ F.bb(B,s-w/2,s+w/2,y-h/2,y+h/2,-.05,.04,[14,16,18]);
      for(let i=0;i<2;i++) for(let j=0;j<2;j++) F.bb(P,s-w/2+i*w/2+.07,s-w/2+(i+1)*w/2-.07,y-h/2+j*h/2+.07,y-h/2+(j+1)*h/2-.07,.02,.09,shade(pick(R()<warm?WARM:GLASS),.4));
      F.bb(Q,s-w/2-.14,s+w/2+.14,y+h/2,y+h/2+.18,0,.3,W); F.bb(Q,s-w/2-.22,s+w/2+.22,y-h/2-.2,y-h/2,0,.42,W); [-1,1].forEach(o=>F.bb(Q,s+o*(w/2+.07)-.07,s+o*(w/2+.07)+.07,y-h/2,y+h/2,0,.26,W)); holes.push([s-w/2-.12,s+w/2+.12,y-h/2-.12,y+h/2+.12]); }));
    mesh(B); mesh(P,m.pane); mesh(Q); return holes; };
  const floorlines=(F,s0,s1,n,d=.3)=>{ const L=[]; for(let f=1;f<=n;f++) F.bb(L,s0,s1,P0+f*FL-.14,P0+f*FL+.1,0,d,[200,198,192]); F.bb(L,s0,s1,P0-.1,P0+.14,0,d+.06,[188,186,180]); mesh(L); };
  const lamp=(L,Q,F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.85,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.12,.78,LT); };

  // ---------- dorm A: tall slab, concrete panels, five rows of room windows facing the sun ----------
  { const FX=face('x',AX1), FZ=face('z',AZ1); block(AX0,AX1,AZ0,AZ1,0,AE,m.slab); const pA={...panels,cols:KH};
    const lower=[0,1,2,3,4].map(wy), up=[2,3,4].map(wy);
    const h1=punch(FX,DAZ.filter(z=>z>-1.6),lower), h2=punch(FX,DAZ.filter(z=>z<-1.6),up), h3=punch(FX,DAZT,[wy(4)]);
    skin(FX,AZ0+.1,AZ1-.1,P0,AE-.05,{...pA,holes:[...h1,...h2,...h3,[CORE-1.6,CORE+1.6,0,AE+3]]}); skin(FX,AZ0+.1,AZ1-.1,.05,P0,{...pA,tw:1.6,th:1.0,cols:KH.map(q=>q.map(a=>a*.9)),holes:[[CORE-1.6,CORE+1.6,0,9]]});
    floorlines(FX,-1.4,AZ1,4); { const L=[]; FX.bb(L,AZ0,-7,P0+4*FL-.14,P0+4*FL+.1,0,.3,[200,198,192]); mesh(L); }
    const hz=punch(FZ,[-10.6,-8.6],[0,1,2,3,4].map(wy)); skin(FZ,AX0+.1,AX1-.1,P0,AE-.05,{...pA,holes:hz}); skin(FZ,AX0+.1,AX1-.1,.05,P0,{...pA,tw:1.6,th:1.0,cols:KH.map(q=>q.map(a=>a*.9))}); floorlines(FZ,AX0,AX1,4);
    { const BX=flip(face('x',AX0)),BZ=flip(face('z',AZ0)),hb=punch(BX,[-14,-11.5,-9,-6.5,-4,-1.5,1,3.5,6,8.5,11],[0,1,2,3,4].map(wy)),hn=punch(BZ,[-15.5,-13,-10.5,-8.5],[0,1,2,3,4].map(wy)); skin(BX,AZ0+.1,AZ1-.1,.05,AE-.05,{...pA,holes:hb}); skin(BZ,AX0+.1,AX1-.1,.05,AE-.05,{...pA,holes:hn}); floorlines(BX,AZ0,AZ1,4); }
    const y=flat(AX0,AX1,AZ0,AZ1,AE,{p:.95}); trim(FX,AZ0,AZ1+.35,AE+.48,.5); trim(FZ,AX0-.35,AX1+.35,AE+.48,.5);
    // stair core: olive sheets, full-height glazing strip, housing above the roof
    { const c0=CORE-1.5,c1=CORE+1.5,x1=AX1+.9; block(AX1,x1,c0,c1,0,AE+3.2,m.slab); const F=face('x',x1),S=face('z',c1); glaze(F,CORE-.7,CORE+.7,P0+1,AE-1.4,2,8,{warm:.2,fr:0}); skin(F,c0+.05,c1-.05,P0,AE+3.1,{cols:OLV,tw:.75,holes:[[CORE-.8,CORE+.8,P0+.9,AE-1.3],[c0,c1,AE-.9,AE+2.8]]});
      { const E=[],C=[]; F.bb(E,c0+.1,c1-.1,AE-.9,AE+2.8,0,.22,[34,38,42]); F.bb(E,c0,c1,AE+2.8,AE+3.0,0,.32,W); F.bb(E,c0,c1,AE-1.1,AE-.9,0,.32,W); mesh(E); for(let i=0;i<3;i++){ const yy=AE-.4+i*.95; F.bar(C,[CORE-1.15,yy+.8],[CORE,yy],.34,.36,YEL); F.bar(C,[CORE,yy],[CORE+1.15,yy+.8],.34,.36,YEL); } mesh(C); } skin(S,AX1,x1,.05,AE+3.1,{cols:OLV,tw:.45}); skin(flip(face('z',c0)),AX1,x1,.05,AE+3.1,{cols:OLV,tw:.45});
      block(AX1-3,AX1,c0,c1,AE,AE+3.2,m.slab); skin(flip(face('z',c0)),AX1-3,AX1,AE,AE+3.1,{cols:OLV}); skin(S,AX1-3,AX1,AE,AE+3.1,{cols:OLV}); flat(AX1-3,x1,c0,c1,AE+3.2,{p:.4,o:.15});
      const L=[]; F.bb(L,CORE-.9,CORE+.9,0,2.8,0,.2,W); F.bb(L,CORE-.7,CORE+.7,.05,2.6,.1,.28,[44,98,150]); F.bb(L,CORE-1.3,CORE+1.3,2.95,3.15,0,1.3,DK); mesh(L); }
    // roof plant, solar rows, radio mast
    unit(-12.4,y,-12.6,3.0,1.4,3.6,2); unit(-12.4,y,9.6,2.6,1.3,2.8,1); unit(-10,y,-4,2.2,1.1,2.2,1);
    { const S=[],L=[]; for(let r=0;r<3;r++) for(let i=0;i<9;i++) for(let k=0;k<2;k++){ const x=-16.4+r*3.1+k*1.0,z=-1.6+i*1.08; S.push([at(GEO(.92,.12,.96),x+.5,y+.55+k*.42,z,0,0,.42),shade([36,52,78],.6)]); } mesh(S,m.pane); for(let r=0;r<3;r++) [-1.9,8.0].forEach(z=>bb(L,-16.3+r*3.1,-14.1+r*3.1,y,y+.5,z-.1,z+.1,STEEL[1])); mesh(L,m.beam); }
    { const L=[],x=-15.6,z=-15; L.push([bg([x,y,z],[x,y+9,z],.13,.08,6),[196,204,208]]); [3,5.5,7.8].forEach(h=>L.push([bg([x-.9,y+h,z],[x+.9,y+h,z],.05,.05,4),[60,66,70]])); [[1,1],[-1,1],[1,-1]].forEach(([a,b])=>L.push([bg([x,y+6,z],[x+a*2.4,y,z+b*2.4],.03,.03,3),[60,60,60]])); mesh(L); add(new THREE.SphereGeometry(.22,8,6),m.lamp,x,y+9.1,z); }
    // fire escape down the shaded end: steel flights and landings with doors
    { const L=[],G=[176,182,186],s0=-16.6,s1=-12.6,d0=.3,d1=1.6; for(let f=1;f<5;f++){ const yy=P0+f*FL; FZ.bb(L,s0,s1,yy-.14,yy,d0,d1,G); FZ.bb(L,s0-.05,s1+.05,yy+1.05,yy+1.15,d1-.08,d1,YEL); [s0,s1].forEach(s=>FZ.bb(L,s-.05,s+.05,yy,yy+1.1,d1-.08,d1,YEL)); FZ.bb(L,s0+.4,s0+1.4,yy,yy+2.3,0,.25,[44,98,150]);
        const a=f%2?s1:s0+.8,b=f%2?s0+.8:s1; for(let k=0;k<9;k++){ const t=k/9,ss=a+(b-a)*t,ys=yy-FL+t*FL; FZ.bb(L,Math.min(ss,ss+(b-a)/9)-.02,Math.max(ss,ss+(b-a)/9)+.02,ys,ys+.1,d0+.2,d1-.2,G); } FZ.bar(L,[a,yy-FL+1.0],[b,yy+1.0],.08,.08,YEL); }
      [s0,s1].forEach(s=>FZ.bb(L,s-.08,s+.08,0,AE-FL+1.2,d1-.12,d1+.04,DK)); mesh(L); } }

  // ---------- dorm B: four floors, light metal sheets ----------
  { const FZ=face('z',BZ1), FX=face('x',BX1); block(BX0,BX1,BZ0,BZ1,0,BE,m.slab);
    const hz=[...punch(FZ,DBX.filter(x=>x>-1.4),[0,1,2,3].map(wy)),...punch(FZ,DBX.filter(x=>x<-1.4),[2,3].map(wy))], hx=punch(FX,DBZ,[0,1,2,3].map(wy));
    skin(FZ,BX0+.1,BX1-.1,P0,BE-.05,{holes:hz,tw:1.2}); skin(FZ,BX0+.1,BX1-.1,.05,P0,{...panels,tw:1.6,th:1.0}); skin(FX,BZ0+.1,BZ1-.1,P0,BE-.05,{holes:hx,tw:1.2}); skin(FX,BZ0+.1,BZ1-.1,.05,P0,{...panels,tw:1.6,th:1.0}); { const BZ=flip(face('z',BZ0)),hb=punch(BZ,[-5,-2.5,0,2.5,5],[0,1,2,3].map(wy)); skin(BZ,BX0+.1,BX1-.1,P0,BE-.05,{tw:1.2,holes:hb}); skin(BZ,BX0+.1,BX1-.1,.05,P0,{...panels,tw:1.6,th:1.0}); }
    floorlines(FZ,-1.5,BX1,3); { const L=[]; FZ.bb(L,BX0,BX1,P0+2*FL-.14,P0+2*FL+.1,0,.3,[200,198,192]); FZ.bb(L,BX0,BX1,P0+3*FL-.14,P0+3*FL+.1,0,.3,[200,198,192]); mesh(L); } floorlines(FX,BZ0,BZ1,3);
    const y=flat(BX0,BX1,BZ0,BZ1,BE,{p:.9}); trim(FZ,BX0,BX1+.35,BE+.45,.5); trim(FX,BZ0-.35,BZ1+.35,BE+.45,.5); posts(FZ,[BX1-.25],0,BE,.24,.4);
    unit(3.2,y,-12.6,2.8,1.3,3.2,2); unit(-2.6,y,-13.4,2.2,1.1,2.2,1);
    { const S=[],L=[]; for(let i=0;i<7;i++) for(let k=0;k<2;k++) S.push([at(GEO(.96,.12,1.0),-5.6+i*1.12,y+.55+k*.42,-10.4+k*1.0,.42,0,0),shade([36,52,78],.6)]); mesh(S,m.pane); [-6.1,1.9].forEach(x=>bb(L,x-.1,x+.1,y,y+.9,-10.9,-8.9,STEEL[1])); bb(L,-6.2,2.0,y,y+.3,-10.95,-10.75,STEEL[1]); mesh(L,m.beam); } }

  // ---------- entrance lobby: two storeys of glass in the corner, canopy, rank chevrons ----------
  { const FX=face('x',LX1), FZ=face('z',LZ1); block(LX0,LX1,LZ0,LZ1,0,LE,m.black);
    glaze(FX,LZ0+.3,LZ1-.3,.3,LE-.6,5,4,{warm:.3,fr:0}); glaze(FZ,LX0+.3,LX1-.3,.3,LE-.6,5,4,{warm:.25,fr:0}); posts(FX,[LZ0+.15,(LZ0+LZ1)/2,LZ1-.15],0,LE,.15,.4); posts(FZ,[LX0+.15,(LX0+LX1)/2,LX1-.15],0,LE,.15,.4);
    { const L=[]; [FX,FZ].forEach((F,k)=>{ const a=k?LX0:LZ0,b=k?LX1:LZ1; F.bb(L,a,b,3.55,3.8,0,.4,STEEL[1]); }); mesh(L,m.beam); }
    flat(LX0,LX1,LZ0,LZ1,LE,{p:.7}); trim(FX,LZ0,LZ1+.35,LE+.35,.45);
    // canopy over the doors, on two slim posts, with steps
    { const c0=-6.3,c1=-2.4,x2=3.2,L=[],Q=[]; bb(L,LX1,x2,3.7,4.05,c0,c1,[206,210,212]); bb(L,LX1,x2+.1,4.05,4.25,c0-.1,c1+.1,DK); [c0+.25,c1-.25].forEach(z=>bb(L,x2-.5,x2-.25,0,3.7,z-.12,z+.12,W)); for(let i=0;i<3;i++) bb(L,LX1,x2+.4-i*.6,0,.2+i*.18,c0-.4,c1+.4,shade([186,184,178],.08));
      [-4.9,-3.8].forEach(z=>FX.bb(L,z-.5,z+.5,.75,3.0,.1,.22,[90,130,142])); FX.bb(L,-5.5,-3.2,3.0,3.2,0,.3,DK); for(let i=0;i<3;i++) bb(Q,x2-1.5+i*1.0,x2-.8+i*1.0,3.75,3.8,c0+.5,c1-.5,LT); mesh(L); mesh(Q,m.sign); trim(face('x',x2+.1),c0-.1,c1+.1,4.15,.2);
      // rank sign: three yellow chevrons on a dark board above the canopy
      const S=[],zc=(LZ0+LZ1)/2; FX.bb(S,zc-1.5,zc+1.5,4.6,7.0,0,.24,[34,38,42]); mesh(S); const C=[]; for(let i=0;i<3;i++){ const yy=5.0+i*.6; FX.bar(C,[zc-1.0,yy+.55],[zc,yy],.24,.34,YEL); FX.bar(C,[zc,yy],[zc+1.0,yy+.55],.24,.34,YEL); } mesh(C); } }

  // ---------- mess hall: mono-pitch roof rising to the sun, glass front, kitchen on the shaded end ----------
  { const FX=face('x',MX1), FZ=face('z',MZ1), k=(MH1-MH0)/(MX1-MX0), top=x=>MH0+(x-MX0)*k; extrude([[MX0,0],[MX1,0],[MX1,MH1],[MX0,MH0]],MZ1-MZ0,m.slab,(MZ0+MZ1)/2,root,0);
    roof([MX1+1.5,MH1+.05+1.5*k,MZ0-.7],[0,0,MZ1-MZ0+1.4],[-(MX1-MX0+2.2),-(MX1-MX0+2.2)*k,0],m.sheetZ,1.4,1.8);
    glaze(FX,MZ0+.7,MZ1-.7,1.0,MH1-1.2,13,3,{warm:.22}); { const L=[]; FX.bb(L,MZ0,MZ1,0,1.0,0,.35,[176,174,168]); mesh(L); } skin(FX,MZ0+.1,MZ1-.1,MH1-1.0,MH1-.05,{tw:1.2});
    posts(FX,[MZ0+.3,MZ0+4.3,(MZ0+MZ1)/2+2,MZ1-.3],0,MH1,.2,.45); trim(FX,MZ0,MZ1,MH1-.55,.5);
    // double doors with a small canopy, team trim on the canopy edge
    { const zc=(MZ0+MZ1)/2-1,L=[],Q=[]; FX.bb(L,zc-1.4,zc+1.4,.05,3.1,0,.3,W); [-.65,.65].forEach(o=>FX.bb(L,zc+o-.6,zc+o+.6,.1,2.9,.2,.4,[96,140,150])); FX.bb(L,zc-2.2,zc+2.2,3.3,3.55,0,2.0,DK); FX.bb(L,zc-1.8,zc+1.8,0,.22,0,1.8,[188,186,180]); lamp(L,Q,FX,zc-2.6,4.0); lamp(L,Q,FX,zc+2.6,4.0); mesh(L); mesh(Q,m.sign); }
    // shaded end: kitchen door, louvres, high window band
    const hz=[[MX0+1.2,MX1-1.2,4.0,5.4],[6.2,8.4,0,3.0],[1.0,3.6,1.6,3.4]]; skin(FZ,MX0+.1,MX1-.1,.05,MH1-.05,{top:x=>top(x)-.05,holes:hz,tw:1.2}); glaze(FZ,MX0+1.2,MX1-1.2,4.1,5.3,10,1,{warm:.35}); trim(FZ,MX0,MX1,3.6,.45);
    { const L=[]; FZ.bb(L,6.2,8.4,.05,2.9,0,.2,W); FZ.bb(L,6.4,8.2,.1,2.8,.1,.3,[150,156,152]); FZ.bb(L,5.8,8.8,3.05,3.3,0,1.4,DK); for(let i=0;i<6;i++) FZ.bb(L,1.0,3.6,1.7+i*.28,1.84+i*.28,.05,.32,[112,120,124]); FZ.bb(L,1.0,3.6,1.6,3.4,0,.04,[20,20,20]); mesh(L); }
    skin(flip(face('z',MZ0)),MX0+.1,MX1-.1,.05,MH1-.05,{top:x=>top(x)-.05,tw:1.2}); skin(flip(face('x',MX0)),MZ0+.1,MZ1-.1,.05,MH0-.05,{tw:1.2});
    // fascia on the high eave, kitchen flues and roof units, skylight cells
    { const L=[]; bb(L,MX1+1.35,MX1+1.6,MH1-.3+1.5*k,MH1+.35+1.5*k,MZ0-.75,MZ1+.75,W); [MZ0+.4,MZ1-.4].forEach(z=>pipe(L,[[MX1+1.45,MH1+1.6*k-.3,z],[MX1+.4,MH1-.6,z],[MX1+.4,.2,z]],.12,W)); mesh(L);
      const S=[],q=Math.atan(k); for(let i=0;i<3;i++) for(let j=0;j<6;j++) S.push([at(GEO(1.0,.14,.8),MX0+3+i*1.15,top(MX0+3+i*1.15)+.45,MZ0+3+j*1.0+(j>2?3.4:0),0,0,q),shade([70,104,118],.35)]); mesh(S,m.pane); }
    [[0.6,12.4,7.2],[2.2,12.4,7.6]].forEach(([x,z,h])=>stack(x,z,h+2.5,.45,{y0:top(x)-.2,band:0,q:[196,200,202]})); unit(6.6,top(6.6)+.1,6.2,2.4,1.2,2.4,1); { const L=[]; bb(L,5.3,7.9,top(5.3)-.2,top(6.6)+.15,4.9,7.5,[150,150,146]); mesh(L); } }

  // ---------- vehicle bay: two doors to the sun, one open with a truck inside ----------
  { const FX=face('x',VX1), FZ=face('z',VZ1); block(VX0,VR,VZ0,VZ1,0,VE,m.slab); block(VR,VX1,VZ0,VZ1,VE-1.4,VE,m.slab);
    block(VR,VX1,VZ0,DOOR1[1]+.6,0,VE,m.slab); block(VR,VX1,DOOR1[1]+.6,DOOR2[0]-.6,0,VE,m.slab); block(VR,VX1,DOOR2[1]+.6,VZ1,0,VE,m.slab);
    block(VR,VR+.2,DOOR2[0],DOOR2[1],0,VE-1.4,m.inC); block(VR,VX1,DOOR2[0]-.6,DOOR2[1]+.6,0,.12,m.inC); { const L=[]; for(let i=0;i<3;i++) bb(L,VR+.6+i*1.4,VR+1.0+i*1.4,VE-1.6,VE-1.4,DOOR2[0]+.3,DOOR2[1]-.3,[255,236,190]); mesh(L,m.sign); }
    shutter(FX,DOOR1[0],DOOR1[1],.1,4.9,[150,158,150]); shutter(FX,DOOR2[0],DOOR2[1],4.0,4.9,[150,158,150]); [DOOR1,DOOR2].forEach(([a,b])=>{ hazard(FX,a-.6,a,0,5.0,0,.6,1); hazard(FX,b,b+.6,0,5.0,0,.6,1); FX.bx(a-.8,b+.8,4.9,5.5,0,.9,m.steel); });
    skin(FX,VZ0+.1,VZ1-.1,1.0,VE-.05,{holes:[[DOOR1[0]-.7,DOOR1[1]+.7,0,5.6],[DOOR2[0]-.7,DOOR2[1]+.7,0,5.6]],tw:1.2}); skin(FX,VZ0+.1,VZ1-.1,.05,1.0,{...panels,tw:1.6,th:1.0,holes:[[DOOR1[0]-.7,DOOR1[1]+.7,0,5.6],[DOOR2[0]-.7,DOOR2[1]+.7,0,5.6]]});
    skin(FZ,VX0+.1,VX1-.1,1.0,VE-.05,{holes:[[9.4,14.6,4.6,6.4],[8.4,10.4,0,2.9]],tw:1.2}); skin(FZ,VX0+.1,VX1-.1,.05,1.0,{...panels,tw:1.6,th:1.0,holes:[[8.4,10.4,0,2.9]]}); glaze(FZ,9.4,14.6,4.7,6.3,5,1,{warm:.2});
    { const L=[],Q=[]; FZ.bb(L,8.6,10.2,.05,2.7,0,.3,W); FZ.bb(L,8.75,10.05,.1,2.55,.15,.38,[44,98,150]); FZ.bb(L,8.2,10.6,2.9,3.1,0,1.2,DK); lamp(L,Q,FZ,12.2,3.6); lamp(L,Q,FX,(DOOR1[1]+DOOR2[0])/2,5.9); FX.bb(L,DOOR1[0],DOOR1[0]+1.8,5.9,7.0,.1,.22,[34,38,42]); FX.bb(Q,DOOR1[0]+.3,DOOR1[0]+.7,6.1,6.8,.22,.28,[240,244,244]); FX.bb(Q,DOOR1[0]+1.0,DOOR1[0]+1.5,6.1,6.8,.22,.28,[240,244,244]); mesh(L); mesh(Q,m.sign); }
    const y=flat(VX0,VX1,VZ0,VZ1,VE,{p:.7}); trim(FX,VZ0,VZ1+.35,VE+.35,.45); trim(FZ,VX0,VX1+.35,VE+.35,.45); unit(10.4,y,-4.6,2.4,1.2,2.6,1); { const S=[]; for(let i=0;i<2;i++) for(let j=0;j<4;j++) bb(S,13.2+i*1.3,14.3+i*1.3,y,y+.35,-5.6+j*1.6,-4.4+j*1.6,shade([86,122,134],.3)); mesh(S,m.pane); }
    { const L=[]; for(let i=0;i<9;i++) bb(L,VX1,VX1+.9,0,.12,DOOR2[0]-.4+i*.45,DOOR2[0]-.4+i*.45+.38,shade([150,146,136],.3)); mesh(L); }
    truck(12.3,(DOOR2[0]+DOOR2[1])/2,0,[96,106,72],'tarp'); }

  // ---------- watch tower: four steel legs, switchback stairs, glazed cab with a walkway ----------
  { const L=[],G=STEEL[0],leg=(i,j,t)=>[TX+i*(TB+(TT-TB)*t),TC*t,TZ+j*(TB+(TT-TB)*t)], C=[[1,1],[1,-1],[-1,-1],[-1,1]];
    C.forEach(([i,j])=>{ L.push([bg(leg(i,j,0),leg(i,j,1),.22,.2,8),G]); bb(L,TX+i*TB-.55,TX+i*TB+.55,0,.5,TZ+j*TB-.55,TZ+j*TB+.55,[176,174,168]); });
    const lv=[0,.25,.5,.75,1]; for(let k=0;k<4;k++) for(let e=0;e<4;e++){ const [i,j]=C[e],[p,q]=C[(e+1)%4]; L.push([bg(leg(i,j,lv[k]),leg(p,q,lv[k+1]),.08,.08,4),STEEL[1]],[bg(leg(p,q,lv[k]),leg(i,j,lv[k+1]),.08,.08,4),STEEL[1]]); if(k) L.push([bg(leg(i,j,lv[k]),leg(p,q,lv[k]),.11,.11,4),G]); }
    mesh(L,m.beam);
    // switchback stair inside the legs, landings at each turn
    { const S=[],Gv=[176,182,186],n=8,h=TC/n; for(let f=0;f<n;f++){ const x=TX+(f%2?.55:-.55),a=f%2?TZ+1.1:TZ-1.1,b=-a+2*TZ; for(let k=0;k<8;k++){ const z=a+(b-a)*(k+.5)/8; S.push([at(GEO(.9,.08,.36),x,f*h+(k+.5)*h/8,z),Gv]); } S.push([at(GEO(2.0,.12,.9),TX,(f+1)*h,b+(b>a?.45:-.45)),Gv]); S.push([bg([x+(f%2?.45:-.45),f*h+1,a],[x+(f%2?.45:-.45),(f+1)*h+1,b],.04,.04,4),YEL]); S.push([bg([TX,(f+1)*h,b+(b>a?.9:-.9)],[TX,(f+1)*h-h,b+(b>a?.9:-.9)],.06,.06,4),Gv]); } mesh(S); }
    // cab: walkway deck, wainscot, glass all round, roof with overhang
    { const D=[],Y0=TC; for(let i=0;i<6;i++) for(let j=0;j<6;j++) bb(D,TX-3.3+i*1.1+.03,TX-2.2+i*1.1-.03,Y0-.35,Y0,TZ-3.3+j*1.1+.03,TZ-2.2+j*1.1-.03,shade([150,154,156],.25)); bb(D,TX-3.4,TX+3.4,Y0-.6,Y0-.35,TZ-3.4,TZ+3.4,DK); mesh(D); block(TX-2.2,TX+2.2,TZ-2.2,TZ+2.2,Y0,Y0+TCH,m.black);
      const c=TX,e=TZ,F=[face('x',c+2.2),face('z',e+2.2),flip(face('x',c-2.2)),flip(face('z',e-2.2))]; F.forEach((f,k)=>{ const s0=k%2?c-2.2:e-2.2,s1=k%2?c+2.2:e+2.2; skin(f,s0+.05,s1-.05,Y0,Y0+1.1,{tw:.9,th:1.1}); glaze(f,s0+.1,s1-.1,Y0+1.2,Y0+TCH-.25,4,1,{warm:.25,fr:0}); const P=[]; f.bb(P,s0-.05,s1+.05,Y0+1.05,Y0+1.25,0,.3,W); [s0+.05,s1-.15].forEach(s=>f.bb(P,s,s+.1,Y0,Y0+TCH,0,.25,DK)); mesh(P); });
      const Rf=[]; bb(Rf,c-2.5,c+2.5,Y0+TCH,Y0+TCH+.3,e-2.5,e+2.5,DK); mesh(Rf); [face('x',c+2.5),face('z',e+2.5)].forEach((f,k)=>trim(f,(k?c:e)-2.5,(k?c:e)+2.5,Y0+TCH+.15,.2));
      [1,-1].forEach(sg=>roof([c-3.0,Y0+TCH+1.25,e],[6.0,0,0],[0,-.95,sg*3.1],m.sheetX,1.2,1.6)); H.ridge([c-3.1,Y0+TCH+1.5,e],[c+3.1,Y0+TCH+1.5,e]); { const g=extrude([[e-2.5,Y0+TCH+.3],[e+2.5,Y0+TCH+.3],[e,Y0+TCH+1.2]],5.0,m.slab,0,root,0); g.rotation.y=-PI/2; g.position.x=c; }
      { const T=[]; face('x',c+2.5).bb(T,e-2.4,e+2.4,Y0+TCH+.3,Y0+TCH+.45,0,.2,W); mesh(T); }
      const Rl=[]; [[-3.3,3.3,3.3,3.3],[3.3,3.3,-3.3,3.3],[-3.3,3.3,-3.3,-3.3],[-3.3,-3.3,-3.3,3.3]].forEach(([a,b,p,q])=>{ [.55,1.1].forEach(h=>Rl.push([bg([c+a,Y0+h,e+p],[c+b,Y0+h,e+q],.05,.05,4),YEL])); for(let t=0;t<=3;t++) Rl.push([bg([c+a+(b-a)*t/3,Y0,e+p+(q-p)*t/3],[c+a+(b-a)*t/3,Y0+1.1,e+p+(q-p)*t/3],.05,.05,4),YEL]); }); mesh(Rl);
      // searchlight, siren, radio mast with a warning light
      const yr=Y0+TCH+1.4,Q=[]; c8(Q,c+3.0,Y0,e+3.0,.3,1.2,DK); Q.push([at(cy(.4,.5,.8,12),c+3.0,Y0+1.6,e+3.0,PI/2,0,0),[60,66,70]]); Q.push([at(cy(.25,.4,.5,10),c+1.4,yr+.15,e),[200,204,206]]); Q.push([bg([c-1.6,yr,e],[c-1.6,yr+5.5,e],.1,.06,6),[196,204,208]]); [1.6,3.2].forEach(h=>Q.push([bg([c-2.2,yr+h,e],[c-1.0,yr+h,e],.04,.04,4),DK])); mesh(Q); add(cy(.36,.36,.12,12),m.lamp,c+3.0,Y0+1.6,e+3.44).rotation.x=PI/2; add(new THREE.SphereGeometry(.2,8,6),m.lamp,c-1.6,yr+5.6,e); } }

  // ---------- courtyard flag and obstacle course on the sunny side of the mess hall ----------
  flag(2.6,-4.4,13.5,0,.8); { const r=H.root, cloth=r.children[r.children.length-1], g=H.group(0,0,0); g.name='flag'; g.add(cloth); }
  { const L=[],Gv=[176,182,186],WD=[[186,140,88],[168,124,76],[200,156,100]];
    // climbing wall: timber boards between steel posts, a platform behind
    [3.6,7.0].forEach(z=>L.push([bg([16.0,0,z],[16.0,3.6,z],.14,.14,6),Gv])); for(let i=0;i<7;i++) bb(L,15.85,16.05,.2+i*.48,.64+i*.48,3.7,6.9,shade(pick(WD),.2)); bb(L,16.05,17.0,2.3,2.45,3.6,7.0,Gv); [3.6,7.0].forEach(z=>L.push([bg([16.95,0,z],[16.95,2.4,z],.08,.08,4),Gv]));
    // cargo net frame
    [8.6,13.8].forEach(z=>[13.4,16.6].forEach(x=>L.push([bg([x,0,z],[x,4.4,z],.13,.13,6),Gv]))); [13.4,16.6].forEach(x=>L.push([bg([x,4.4,8.6],[x,4.4,13.8],.12,.12,6),Gv])); [8.6,13.8].forEach(z=>L.push([bg([13.4,4.4,z],[16.6,4.4,z],.12,.12,6),Gv]));
    for(let i=0;i<=6;i++) L.push([bg([15.0,4.3,8.8+i*.82],[15.0,.2,8.8+i*.82],.04,.04,3),[150,130,90]]); for(let j=0;j<6;j++) L.push([bg([15.0,.5+j*.7,8.8],[15.0,.5+j*.7,13.6],.04,.04,3),[150,130,90]]);
    // monkey bars and a balance beam
    [[12.3,4.2],[12.3,7.2]].forEach(([x,z])=>[x,x+1.3].forEach(xx=>L.push([bg([xx,0,z],[xx,2.6,z],.08,.08,4),Gv]))); [12.3,13.6].forEach(x=>L.push([bg([x,2.6,4.2],[x,2.6,7.2],.07,.07,4),Gv])); for(let i=0;i<7;i++) L.push([bg([12.3,2.6,4.4+i*.44],[13.6,2.6,4.4+i*.44],.04,.04,4),YEL]);
    bb(L,11.9,12.2,.6,.82,8.4,14.2,shade(WD[0],.2)); [8.6,11.3,14.0].forEach(z=>bb(L,11.95,12.15,0,.6,z-.1,z+.1,Gv));
    mesh(L); }

  // ---------- finish: downpipes, lamps, corner trims ----------
  { const L=[],Q=[]; pipe(L,[[AX1+.3,AE-.2,-1.4],[AX1+.3,.2,-1.4]],.13,W); pipe(L,[[AX1+.3,AE-.2,AZ1-.3],[AX1+.3,.2,AZ1-.3]],.13,W); pipe(L,[[BX1+.3,BE-.2,BZ1+.3],[BX1+.3,.2,BZ1+.3]],.13,W); pipe(L,[[VX1+.3,VE,VZ1-.3],[VX1+.3,.2,VZ1-.3]],.13,W);
    [[face('x',AX1),[-1.6,AZ1-.2]],[face('z',AZ1),[AX0+.2,AX1-.2]],[face('z',BZ1),[BX1-.2]]].forEach(([F,S])=>S.forEach(s=>F.bb(L,s-.18,s+.18,P0,F.ax==='x'?AE:F.p===BZ1?BE:AE,.32,.52,W)));
    [-5.5,9.5].forEach(z=>lamp(L,Q,face('x',AX1),z,P0+FL-.5)); mesh(L); mesh(Q,m.sign);
    const P=[]; drum(P,13.4,VZ1+.8,[86,112,66]); drum(P,14.8,VZ1+.8,[86,112,66]); drum(P,14.1,VZ1+2.0,RED); mesh(P); }
  tufts([[-1.2,1.6],[5.6,-5.6],[16.6,-8.8],[11.6,15.2],[-6.6,14.4]]);
},

// 1: slabs poured, first columns and the tower footings, panels and steel on site
build1(H){
  const {m,block,steelframe,siteboard,mesh,bb,bg,shade,pick,PRIMER,CONC,YEL,STEEL}=H; const G=[[150,148,142],[162,160,154]];
  block(AX0,AX1,AZ0,AZ1,0,.6,m.slab); block(BX0,BX1,BZ0,BZ1,0,.6,m.slab); block(MX0,MX1,MZ0,MZ1,0,.4,m.slab); block(VX0,VX1,VZ0,VZ1,0,.4,m.slab); block(LX0,LX1,LZ0,LZ1,0,.6,m.slab);
  steelframe(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,AE,{nx:3,nz:7,floors:5,upto:.2,brace:0,cols:G}); steelframe(BX0+.4,BX1-.4,BZ0+.4,BZ1-.4,BE,{nx:4,nz:2,floors:4,upto:.12,brace:0,cols:G});
  const L=[]; [[1,1],[1,-1],[-1,-1],[-1,1]].forEach(([i,j])=>{ bb(L,TX+i*TB-.6,TX+i*TB+.6,0,.6,TZ+j*TB-.6,TZ+j*TB+.6,[176,174,168]); L.push([bg([TX+i*TB,.5,TZ+j*TB],[TX+i*(TB-.12),3.2,TZ+j*(TB-.12)],.22,.2,8),STEEL[0]]); });
  for(let k=0;k<5;k++) for(let i=0;i<3;i++) bb(L,2+i*2.45,4.3+i*2.45,.05+k*.32,.33+k*.32,6,7.5,shade(pick(CONC),.15)); for(let i=0;i<6;i++) bb(L,4,11,.4+(i>>1)*.36,.72+(i>>1)*.36,9+(i%2)*.6,9.45+(i%2)*.6,shade(PRIMER[0],.3));
  for(let i=0;i<8;i++) L.push([bg([8.5,.5,12.5+i*.25],[15.5,.5,12.5+i*.25],.05,.05,4),[120,84,60]]); [[MX1-.3,MZ0+.3],[MX1-.3,MZ1-.3],[VX1-.3,VZ0+.3],[VX1-.3,VZ1-.3]].forEach(([x,z])=>bb(L,x-.12,x+.12,.4,1.8,z-.12,z+.12,YEL)); mesh(L); siteboard(16.6,4.5,0);
},

// 2: both dorm frames up with their floor slabs, mess hall and bay frames, tower legs to the top, scaffold on the lit face
build2(H){
  const {m,face,block,steelframe,siteboard,scaffold,skin,mesh,bb,CONC,PRIMER,extrude,root}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any}, G=[[150,148,142],[162,160,154]];
  block(AX0,AX1,AZ0,AZ1,0,.6,m.slab); block(BX0,BX1,BZ0,BZ1,0,.6,m.slab); block(MX0,MX1,MZ0,MZ1,0,.4,m.slab); block(VX0,VX1,VZ0,VZ1,0,.4,m.slab); block(LX0,LX1,LZ0,LZ1,0,.6,m.slab);
  steelframe(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,AE,{nx:3,nz:7,floors:5,brace:0,cols:G}); steelframe(BX0+.3,BX1-.3,BZ0+.3,BZ1-.3,BE,{nx:4,nz:2,floors:4,brace:0,cols:G}); steelframe(LX0+.2,LX1-.2,LZ0+.2,LZ1-.2,LE,{nx:2,nz:2,floors:2,brace:0,cols:G});
  for(let f=1;f<=5;f++) block(AX0+.2,AX1-.2,AZ0+.2,AZ1-.2,P0+f*FL-.45,P0+f*FL-.15,m.slab); for(let f=1;f<=4;f++) block(BX0+.2,BX1-.2,BZ0+.2,BZ1-.2,P0+f*FL-.45,P0+f*FL-.15,m.slab);
  skin(face('x',AX1),-1.4,AZ1-.1,.6,P0+FL,panels); skin(face('z',AZ1),AX0+.1,AX1-.1,.6,P0+2*FL,panels); skin(face('z',BZ1),BX0+.1,BX1-.1,.6,P0+FL,panels);
  // mess hall: sloping primer portal frames; vehicle bay frame
  { const L=[],k=(MH1-MH0)/(MX1-MX0); for(let i=0;i<5;i++){ const z=MZ0+.3+i*(MZ1-MZ0-.6)/4; bb(L,MX0+.1,MX0+.5,.4,MH0,z-.2,z+.2,PRIMER[0]); bb(L,MX1-.5,MX1-.1,.4,MH1,z-.2,z+.2,PRIMER[1]); L.push([H.bg([MX0+.1,MH0-.2,z],[MX1-.1,MH1-.2,z],.25,.25,4),PRIMER[2]]); } [MZ0+.3,MZ1-.3].forEach(z=>bb(L,MX0+.1,MX1-.1,MH0-.4,MH0-.1,z-.15,z+.15,PRIMER[0])); mesh(L); }
  steelframe(VX0+.3,VX1-.3,VZ0+.3,VZ1-.3,VE,{nx:2,nz:2,floors:1,cols:PRIMER});
  const L=[]; towerFrame(H,L,1); mesh(L,m.beam); scaffold(face('x',AX1),-1.4,AZ1,AE-2); siteboard(16.6,4.5,0);
},

// 3: dorms closed in except the top floor of A, mess hall half glazed and half roofed, bay doors not hung, tower cab framed but not glazed
build3(H){
  const {m,face,block,steelframe,siteboard,scaffold,skin,glaze,posts,flat,roof,mesh,bb,trim,CONC,extrude,root}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any}, flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)});
  const top4=P0+4*FL;
  block(AX0,AX1,AZ0,AZ1,0,top4,m.slab); steelframe(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,AE,{nx:3,nz:7,floors:5,brace:0,cols:[[150,148,142],[162,160,154]]}); block(AX0+.2,AX1-.2,AZ0+.2,AZ1-.2,AE-.3,AE,m.slab);
  skin(face('x',AX1),AZ0+.1,AZ1-.1,.05,top4,panels); skin(face('z',AZ1),AX0+.1,AX1-.1,.05,top4,panels); skin(flip(face('x',AX0)),AZ0+.1,AZ1-.1,.05,AE,panels); skin(flip(face('z',AZ0)),AX0+.1,AX1-.1,.05,AE,panels);
  { const B=[]; for(let f=0;f<4;f++) DAZ.forEach(z=>face('x',AX1).bb(B,z-.75,z+.75,wy(f)-.8,wy(f)+.8,.05,.2,[14,16,18])); for(let f=0;f<4;f++) [-10.6,-8.6].forEach(x=>face('z',AZ1).bb(B,x-.75,x+.75,wy(f)-.8,wy(f)+.8,.05,.2,[14,16,18])); mesh(B); }
  scaffold(face('x',AX1),-6,AZ1,AE-1.5);
  block(BX0,BX1,BZ0,BZ1,0,BE,m.slab); skin(face('z',BZ1),BX0+.1,BX1-.1,.05,BE-.05,{tw:1.2}); skin(face('x',BX1),BZ0+.1,BZ1-.1,.05,BE-.05,{tw:1.2}); flat(BX0,BX1,BZ0,BZ1,BE,{p:.9}); trim(face('z',BZ1),BX0,BX1+.35,BE+.45,.5);
  { const B=[]; for(let f=0;f<4;f++){ DBX.forEach(x=>face('z',BZ1).bb(B,x-.75,x+.75,wy(f)-.8,wy(f)+.8,.05,.2,[14,16,18])); DBZ.forEach(z=>face('x',BX1).bb(B,z-.75,z+.75,wy(f)-.8,wy(f)+.8,.05,.2,[14,16,18])); } mesh(B); }
  // lobby: frame up, glass in on the lit face only
  block(LX0+.2,LX1-.4,LZ0+.2,LZ1-.4,0,LE-.3,m.inC); steelframe(LX0,LX1,LZ0,LZ1,LE,{nx:2,nz:2,floors:2,brace:0,cols:[[120,126,130]]}); glaze(face('x',LX1),LZ0+.3,LZ1-.3,.3,LE-.6,5,4,{warm:.3,fr:0});
  // mess hall: walls up, front glazed on one half, roof sheeted on the low half only, purlins showing over the rest
  { const k=(MH1-MH0)/(MX1-MX0), FX=face('x',MX1); extrude([[MX0,0],[MX1-.6,0],[MX1-.6,MH1-.3],[MX0,MH0]],MZ1-MZ0,m.inC,(MZ0+MZ1)/2,root,0); skin(face('z',MZ1),MX0+.1,MX1-.1,.05,MH1-.05,{top:x=>MH0+(x-MX0)*k-.05,tw:1.2});
    glaze(FX,MZ0+.7,9.0,1.0,MH1-1.2,6,3,{warm:.22}); posts(FX,[MZ0+.3,MZ0+4.3,9.3,12.3,MZ1-.3],0,MH1,.2,.45); { const L=[]; FX.bb(L,MZ0,MZ1,0,1.0,0,.35,[176,174,168]); FX.bb(L,MZ0,MZ1,MH1-.6,MH1,0,.4,[168,84,52]); mesh(L); }
    roof([4.5,MH0+6.5*k+.05,MZ0-.7],[0,0,MZ1-MZ0+1.4],[-7.2,-7.2*k,0],m.sheetZ,1.4,1.8); const L=[]; for(let i=0;i<5;i++){ const x=5.2+i*1.3; bb(L,x-.12,x+.12,MH0+(x-MX0)*k,MH0+(x-MX0)*k+.3,MZ0,MZ1,[168,84,52]); } mesh(L); }
  // vehicle bay closed, doors not yet hung
  block(VX0,VX1-.8,VZ0,VZ1,0,VE,m.slab); block(VX1-.8,VX1,VZ0,VZ1,4.9,VE,m.slab); [[VZ0,DOOR1[0]],[DOOR1[1],DOOR2[0]],[DOOR2[1],VZ1]].forEach(([a,b])=>block(VX1-.8,VX1,a,b,0,4.9,m.slab));
  skin(face('x',VX1),VZ0+.1,VZ1-.1,.05,VE-.05,{holes:[[DOOR1[0],DOOR1[1],0,4.9],[DOOR2[0],DOOR2[1],0,4.9]],tw:1.2}); skin(face('z',VZ1),VX0+.1,VX1-.1,.05,VE-.05,{tw:1.2}); flat(VX0,VX1,VZ0,VZ1,VE,{p:.7}); [DOOR1,DOOR2].forEach(([a,b])=>block(VX1-.85,VX1-.8,a,b,0,4.9,m.inC));
  // tower: legs and bracing done, cab floor, wainscot and posts, no glass or roof
  { const L=[]; towerFrame(H,L,1); [[1,1],[1,-1],[-1,-1],[-1,1]].forEach(([i,j])=>bb(L,TX+i*2.2-.12,TX+i*2.2+.12,TC,TC+TCH,TZ+j*2.2-.12,TZ+j*2.2+.12,[60,66,70])); bb(L,TX-3.4,TX+3.4,TC-.6,TC,TZ-3.4,TZ+3.4,[150,154,156]); bb(L,TX-2.3,TX+2.3,TC+TCH-.2,TC+TCH,TZ-2.3,TZ+2.3,[60,66,70]); mesh(L,m.beam);
    block(TX-2.2,TX+2.2,TZ-2.2,TZ+2.2,TC,TC+1.1,m.inC); [face('x',TX+2.2),face('z',TZ+2.2)].forEach((f,k)=>skin(f,(k?TX:TZ)-2.15,(k?TX:TZ)+2.15,TC,TC+1.1,{tw:.9,th:1.1})); }
  siteboard(16.6,4.5,0);
},

// 1: hit hard: roofs gone, dorm walls ragged and burnt with empty window holes, the watch tower snapped, its top across the vehicle bay
destroyed1(H){
  const {m,face,block,broken,rubble,scorch,steelframe,trim,mesh,bb,bg,shade,pick,roof}=H, flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}), BC=[[84,70,62],[70,60,54]];
  scorch(AX0,VX1,AZ0,MZ1); block(AX0,AX1,AZ0,AZ1,0,.6,m.slab); block(BX0,BX1,BZ0,BZ1,0,.6,m.slab); block(MX0,MX1,MZ0,MZ1,0,.4,m.slab); block(VX0,VX1,VZ0,VZ1,0,.4,m.slab);
  steelframe(AX0+.5,AX1-.5,AZ0+.5,AZ1-.5,AE,{nx:3,nz:7,floors:5,upto:.62,brace:0,cols:BC});
  // ragged walls, then black holes where the room windows were, below each wall's broken top
  const hA=s=>s<-4?13.5:s<5?11.5-Math.abs(s)*.4:s<8.6?6.2:13-Math.abs(s-11)*1.2, hAz=s=>10-Math.abs(s+12)*.5, hB=s=>8.2-Math.abs(s-1)*.45, hBx=s=>8.4-Math.abs(s+12)*.4;
  broken(face('x',AX1),AZ0,AZ1,hA); broken(face('z',AZ1),AX0,AX1,hAz); broken(flip(face('x',AX0)),AZ0,AZ1,s=>12.5-Math.abs(s)*.15); broken(flip(face('z',AZ0)),AX0,AX1,s=>12);
  broken(face('z',BZ1),BX0,BX1,hB); broken(face('x',BX1),BZ0,BZ1,hBx); broken(flip(face('z',BZ0)),BX0,BX1,s=>8);
  { const B=[],hole=(F,S,hf,n)=>S.forEach(s=>{ for(let f=0;f<n;f++) if(wy(f)+1.4<hf(s)) F.bb(B,s-.75,s+.75,wy(f)-.8,wy(f)+.8,0,.06,[16,14,12]); }); hole(face('x',AX1),DAZ.filter(z=>z>-1.6),hA,5); hole(face('z',AZ1),[-10.6,-8.6],hAz,5); hole(face('z',BZ1),DBX,hB,4); hole(face('x',BX1),DBZ,hBx,4); mesh(B); }
  broken(face('x',MX1),MZ0,MZ1,s=>s<8?4.2:1.6); broken(face('z',MZ1),MX0,MX1,s=>3.8+Math.sin(s)*1.2); broken(face('x',VX1),VZ0,VZ1,s=>s<-3?5.2:2.4); broken(face('z',VZ1),VX0,VX1,s=>4.4);
  trim(face('x',AX1),-16.4,-6,10.8,.3);
  // the tower: legs snapped near half height, the top section folded across the bay, cab lying on its side in the wreck
  { const L=[],C=[[1,1],[1,-1],[-1,-1],[-1,1]],leg=(i,j,t)=>[TX+i*(TB+(TT-TB)*t),TC*t,TZ+j*(TB+(TT-TB)*t)]; C.forEach(([i,j],e)=>{ const h=j<0?.5:.36; L.push([bg(leg(i,j,0),leg(i,j,h),.22,.2,8),[84,82,78]]); bb(L,TX+i*TB-.55,TX+i*TB+.55,0,.5,TZ+j*TB-.55,TZ+j*TB+.55,[120,116,110]); const [p,q]=C[(e+1)%4]; L.push([bg(leg(i,j,0),leg(p,q,.25),.08,.08,4),[78,74,70]],[bg(leg(p,q,0),leg(i,j,.25),.08,.08,4),[78,74,70]]); });
    const A=[TX,TC*.42,TZ+1],Bp=[TX+.6,2.2,TZ+10.6]; [[1,1],[1,-1],[-1,-1],[-1,1]].forEach(([i,j])=>L.push([bg([A[0]+i*1.9,A[1]+j*.9,A[2]],[Bp[0]+i*1.7,Bp[1]+j*1.2,Bp[2]],.2,.18,8),[90,86,80]])); for(let k=0;k<5;k++){ const t=k/5,P=[A[0]+(Bp[0]-A[0])*t,A[1]+(Bp[1]-A[1])*t,A[2]+(Bp[2]-A[2])*t]; L.push([bg([P[0]-1.9,P[1]-.9,P[2]],[P[0]+1.9,P[1]+.9,P[2]+1.6],.08,.08,4),[78,74,70]]); }
    mesh(L,m.beam); const cz=TZ+12.6; block(TX-1.6,TX+2.8,cz-2,cz+2,.4,4.2,m.dark); const D=[]; bb(D,TX-2.0,TX+3.2,.4,.8,cz-2.4,cz+2.4,[70,68,64]); for(let i=0;i<4;i++) bb(D,TX+2.8,TX+2.95,1.0,3.4,cz-1.8+i*.95,cz-1.0+i*.95,shade([44,56,60],.3)); mesh(D); roof([TX-2.2,4.6,cz-2.6],[0,0,5.2],[5.4,-.9,0],m.sheetZ,1.2,1.6); }
  rubble(AX0+.6,AX1-.6,AZ0+.6,AZ1-.6,4.2,220,{ember:.1}); rubble(BX0+.5,BX1-.5,BZ0+.5,BZ1-.5,3.2,120,{ember:.1}); rubble(MX0+.5,MX1-.5,MZ0+.5,MZ1-.5,2.4,120,{ember:.1}); rubble(VX0+.5,VX1-.5,VZ0+.5,VZ1-.5,2.2,80);
},

// 2: low heap; the stair core stub, two bent tower legs and the cab's sheet roof show where it stood
destroyed2(H){
  const {m,face,block,broken,rubble,scorch,mesh,bb,bg,roof}=H, flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)});
  scorch(AX0,VX1,AZ0,MZ1); [[AX0,AX1,AZ0,AZ1],[BX0,BX1,BZ0,BZ1],[MX0,MX1,MZ0,MZ1],[VX0,VX1,VZ0,VZ1]].forEach(([a,b,c,d])=>block(a,b,c,d,0,.25,m.rub));
  broken(flip(face('x',AX0)),AZ0,AZ1,s=>2.4); broken(flip(face('z',AZ0)),AX0,BX1,s=>2.2); broken(face('x',AX1),AZ0,AZ1,s=>1.3); broken(face('z',AZ1),AX0,AX1,s=>1.6); broken(face('z',BZ1),BX0,BX1,s=>1.1);
  rubble(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,3.4,320); rubble(BX0+.3,BX1-.3,BZ0+.3,BZ1-.3,2.4,170); rubble(MX0+.3,MX1-.3,MZ0+.3,MZ1-.3,1.8,170); rubble(VX0+.3,VX1-.3,VZ0+.3,VZ1-.3,1.6,120);
  const L=[]; bb(L,AX1,AX1+.9,0,4.6,CORE-1.5,CORE+1.5,[96,92,88]); bb(L,AX1-2,AX1,0,3.4,CORE-1.5,CORE-1.1,[84,80,76]);
  [[1,1],[1,-1],[-1,-1],[-1,1]].forEach(([i,j],k)=>{ bb(L,TX+i*TB-.55,TX+i*TB+.55,0,.5,TZ+j*TB-.55,TZ+j*TB+.55,[110,106,100]); if(k<2) L.push([bg([TX+i*TB,.4,TZ+j*TB],[TX+i*TB-.4,4.2,TZ+j*TB+1.4],.22,.2,8),[84,80,74]],[bg([TX+i*TB-.4,4.2,TZ+j*TB+1.4],[TX+i*TB+.6,4.6,TZ+j*TB+3.6],.2,.18,8),[84,80,74]]); });
  L.push([bg([TX-1.6,.6,TZ+4],[TX+.4,1.0,TZ+13],.2,.2,8),[90,86,80]],[bg([TX+1.6,.6,TZ+4],[TX+2.6,.9,TZ+13],.2,.2,8),[90,86,80]]); mesh(L,m.beam);
  roof([TX-2.2,1.5,TZ+11.4],[0,0,5.2],[5.4,-.9,0],m.sheetZ,1.2,1.6);
}});

// watch tower legs and bracing, shared by the construction stages; upto 0..1 of the cab height
function towerFrame(H,L,upto){ const {bg,bb,STEEL}=H, C=[[1,1],[1,-1],[-1,-1],[-1,1]], leg=(i,j,t)=>[TX+i*(TB+(TT-TB)*t),TC*t,TZ+j*(TB+(TT-TB)*t)];
  C.forEach(([i,j],e)=>{ L.push([bg(leg(i,j,0),leg(i,j,upto),.22,.2,8),STEEL[0]]); bb(L,TX+i*TB-.55,TX+i*TB+.55,0,.5,TZ+j*TB-.55,TZ+j*TB+.55,[176,174,168]); const [p,q]=C[(e+1)%4];
    for(let k=0;k<4;k++){ if((k+1)/4>upto+.01) break; L.push([bg(leg(i,j,k/4),leg(p,q,(k+1)/4),.08,.08,4),STEEL[1]],[bg(leg(p,q,k/4),leg(i,j,(k+1)/4),.08,.08,4),STEEL[1]]); if(k) L.push([bg(leg(i,j,k/4),leg(p,q,k/4),.11,.11,4),STEEL[0]]); } }); }
}
