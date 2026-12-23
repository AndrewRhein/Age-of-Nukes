// Headquarters (game id `hq`), 5 × 5 tiles. The base's command centre and its most important building.
// Shape comes from the job: a tall concrete command tower with a glazed operations floor and an antenna mast,
// a long four-storey staff wing with a columned entrance facing a forecourt with the flag, a lower signals wing
// with dishes on its roof joining the tower, and a vehicle wing closing the forecourt on the shaded side.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const MX0=-24, MX1=-6, MZ0=-23, MZ1=23, MH=17.6;              // main staff wing
const MF=[0,4.4,8.8,13.2];                                     // its floor levels
const RX0=-6, RX1=8.5, RZ0=-23, RZ1=-10, RH=13.2;              // signals wing joining the tower
const GX0=-6, GX1=13, GZ0=11, GZ1=23, GH=9.2;                  // vehicle wing
const TX0=8.5, TX1=17.5, TZ0=-20.5, TZ1=-11.5, TS=31;          // tower shaft
const BX0=6.5, BX1=20, BZ0=-23, BZ1=-9;                        // tower plinth
const BH=6.2;
const OX0=6, OX1=20, OZ0=-23, OZ1=-9, OY0=33, OY1=39.6;        // operations floor
const KX0=10, KX1=16, KZ0=-19, KZ1=-13, KH=43.4;               // equipment house on the tower roof
const MAX=13, MAZ=-16, MTOP=62;                                // antenna mast
const VZ0=-7, VZ1=7, VX1=-5.1, VH=22;                          // raised central pavilion of the main wing
const EZ0=-5, EZ1=5, EX=-2.2, EH=8.8;                          // entrance hall in front of the main wing
const FLX=12, FLZ=1.5;                                         // flag mast in the forecourt

const DK=[52,60,66], LT=[255,226,160], WT=[214,220,222];
const CONC2=[[176,174,168],[188,186,180],[166,165,160],[196,194,188]];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});

registerBuilding({ id:'hq', name:'Headquarters', role:'Commands the base, trains engineers · 5 × 5 tiles', dist:136, ty:20, seed:101,
// the flag in the forecourt flies: ripples run out along the cloth and swell in a gust, then settle back to the built pose.
// The cloth is regenerated from the kit's own flag formula (flag(FLX,FLZ+3.5,15,.4,.8)) with a travelling phase.
anim:{ frames:12, fps:6, run(root,ph){ const g=root.getObjectByName('flag'), e=g&&g.children[0]; if(!e) return;
  const x=FLX,z=FLZ+3.5,h=15,y0=.4,s=.8,nx=10,ny=4,P=[],ix=[], a=2*Math.PI*ph, amp=.32+.55*Math.sin(Math.PI*ph)**2;
  for(let i=0;i<=nx;i++) for(let j=0;j<=ny;j++){ const t=i/nx,w=Math.sin(t*6.5+j*.4-a)*amp*t*s; P.push([x+t*4.2*s+w*.3,y0+h-.4-j*.68*s-t*.4*s,z+w-t*1.4*s]); if(i<nx&&j<ny){ const q=i*(ny+1)+j,b=q+ny+1; ix.push(q,q+1,b+1,q,b+1,b, q,b+1,q+1,q,b,b+1); } }
  const pos=e.geometry.attributes.position; ix.forEach((k,n)=>pos.setXYZ(n,...P[k])); pos.needsUpdate=true; e.geometry.computeVertexNormals(); } },

build(H){
  const {skin,CONC,CLAD,STEEL,THREE,add,extrude,frustum,m,PI,V,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,posts,hazard,shutter,unit,mesh,GEO,block,flat,pipe,lattice,dome,dishAt,bigdoor,stairs,flag,YEL,BLU,RED,c8,drum,cont,tufts,barrier}=H;
  const conc={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  const L=[],Q=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };
  // a staff floor: glazed ribbon over a sill, the rest lapped sheets; ground floor in concrete panels
  const floors=(F,s0,s1,lv,top,{y0=0,holes=[],ground=1}={})=>{ const hs=[...holes]; lv.forEach((y,k)=>{ if(y<y0-.1) return; if(k===0&&!ground) return; const segs=[[s0+.7,s1-.7]]; holes.forEach(([a,b,c,d])=>{ if(c<y+3.5&&d>y+1.4) { const n=[]; segs.forEach(([p,q])=>{ if(b<=p||a>=q) n.push([p,q]); else { if(a-p>1.2) n.push([p,a-.3]); if(q-b>1.2) n.push([b+.3,q]); } }); segs.length=0; segs.push(...n); } }); segs.forEach(([a,b])=>{ glaze(F,a,b,y+1.4,y+3.5,Math.max(1,Math.round((b-a)/1.3)),1,{warm:.14}); hs.push([a,b,y+1.1,y+3.8]); }); });
    const g=lv[1]; if(ground) skin(F,s0+.05,s1-.05,Math.max(y0,0)+.05,g,{...conc,holes:hs}); skin(F,s0+.05,s1-.05,Math.max(g,y0),top-.05,{...conc,cols:CONC2,holes:hs}); };

  // ---------- main staff wing ----------
  { block(MX0,MX1,MZ0,MZ1,0,MH,m.slab); const FX=face('x',MX1), FZ=face('z',MZ1), BXf=flip(face('x',MX0)), BZf=flip(face('z',MZ0));
    floors(FX,MZ0,MZ1,MF,MH,{holes:[[VZ0,VZ1,0,MH]]}); floors(FZ,MX0,MX1,MF,MH); floors(BXf,MZ0,MZ1,MF,MH); floors(BZf,MX0,MX1,MF,MH);
    // concrete pilasters every bay on the forecourt face, floor bands
    for(let z=MZ0+.3;z<=MZ1-.2;z+=4.6){ if(z>VZ0-1&&z<VZ1+1) continue; FX.bb(L,z-.35,z+.35,0,MH,0,.75,shade(pick(CONC),.12)); }
    for(let x=MX0+.3;x<=MX1;x+=4.5) FZ.bb(L,x-.35,x+.35,0,MH,0,.7,shade(pick(CONC),.12));
    MF.slice(1).forEach(y=>{ FX.bb(L,MZ0,MZ1,y-.15,y+.15,0,.6,[150,152,150]); FZ.bb(L,MX0,MX1,y-.15,y+.15,0,.6,[150,152,150]); });
    const y=flat(MX0,MX1,MZ0,MZ1,MH,{p:1.0,o:.35}); trim(FX,MZ0-.35,MZ1+.35,MH+.5,.45); trim(FZ,MX0-.35,MX1+.35,MH+.5,.45);
    // roof: antenna rack, two dishes, units, rails, ladder hatch
    unit(-19.5,y,-18,3.2,1.5,4.4,2); unit(-19.5,y,-11.6,3.2,1.5,4.4,2); unit(-11,y,17.5,2.6,1.3,3.0); unit(-19,y,17,2.6,1.3,3.0);
    dishAt(-12.2,y+.1,-17.4,2.4,-2.0,-.7); dishAt(-11.8,y+.1,-11.2,1.8,-2.2,-.6);
    { const A=[]; for(let i=0;i<5;i++){ const z=10+i*2.2; A.push([bg([-19,y,z],[-19,y+4.2+(i%3)*1.2,z],.06,.04,5),[70,74,76]],[at(GEO(.5,.4,.5),-19,y+.2,z),[90,94,96]]); } A.push([bg([-19,y+2,10],[-19,y+2,18.8],.05,.05,4),[70,74,76]]); mesh(A); }
    { const S=[]; for(let i=0;i<5;i++) for(let j=0;j<2;j++) bb(S,-14.6+j*1.5,-13.4+j*1.5,y,y+.6,9+i*1.9,10.6+i*1.9,shade([96,142,150],.3)); mesh(S,m.pane); }
    // downpipes, corner trims, lamps
    [MZ0+.6,-12,8.4,MZ1-.6].forEach(z=>pipe(L,[[MX1+.45,MH,z],[MX1+.45,.2,z]],.13,WT)); [MX0+.6,-15].forEach(x=>pipe(L,[[x,MH,MZ1+.45],[x,.2,MZ1+.45]],.13,WT));
    FX.bb(L,MZ1-.2,MZ1+.25,0,MH,0,.35,WT); [-16,-10.5,10.5,16].forEach(z=>lampAt(FX,z,3.6)); [-17,-11].forEach(x=>lampAt(FZ,x,3.6));
    // staff door on the shaded end
    { const F=FZ,s=-13.8; F.bb(L,s-1,s+1,0,2.9,0,.3,WT); F.bb(L,s-.8,s+.8,.1,2.7,.2,.42,[44,98,150]); F.bb(L,s-1.4,s+1.4,3.0,3.25,0,1.4,DK); }
  }

  // ---------- central pavilion: one storey higher, projecting, star emblem over the entrance ----------
  { block(MX0,VX1,VZ0,VZ1,0,VH,m.slab); const FX=face('x',VX1), Fa=face('z',VZ1), Fb=flip(face('z',VZ0)), Bk=flip(face('x',MX0));
    const ent=[EZ0-.6,EZ1+.6,0,EH+.4], emb=[-3.4,3.4,13.4,21.4], lv=[...MF,17.6];
    floors(FX,VZ0,VZ1,lv,VH,{holes:[ent,emb]}); [Fa,Fb].forEach(F=>floors(F,MX0,VX1,lv,VH,{y0:17.6,ground:0})); [Fa,Fb].forEach(F=>F.bb(L,MX1,VX1,0,MH,0,.12,shade(pick(CONC),.1))); floors(Bk,VZ0,VZ1,[0,17.6],VH,{ground:0,y0:17.6});
    [VZ0+.3,VZ1-.3].forEach(z=>FX.bb(L,z-.45,z+.45,0,VH,0,.8,shade(pick(CONC),.1)));
    lv.slice(1).forEach(y=>FX.bb(L,VZ0,VZ1,y-.15,y+.15,0,.6,[150,152,150]));
    const c=0,yc=17.4; FX.bx(c-2.9,c+2.9,yc-2.9,yc+2.9,0,.3,m.black); FX.bb(L,c-3.2,c+3.2,yc-3.2,yc-2.9,0,.45,WT); FX.bb(L,c-3.2,c+3.2,yc+2.9,yc+3.2,0,.45,WT); [-3.2,2.9].forEach(o=>FX.bb(L,c+o,c+o+.3,yc-3.2,yc+3.2,0,.45,WT));
    { const P=[]; for(let i=0;i<10;i++){ const t=i/10*2*PI, r=i%2?1.0:2.4; P.push([Math.sin(t)*r,yc+Math.cos(t)*r]); } const g=extrude(P,.25,m.signW,0,H.root,.02); g.rotation.y=PI/2; g.position.set(VX1+.38,0,c); }
    const y=flat(MX0,VX1,VZ0,VZ1,VH,{p:1.1,o:.35}); trim(FX,VZ0-.35,VZ1+.35,VH+.55,.45); trim(Fa,MX0,VX1+.35,VH+.55,.45);
    unit(-18,y,0,3.4,1.6,5.0,2); { const A=[]; for(let i=0;i<4;i++){ const z=-5+i*3.3; A.push([bg([-9,y,z],[-9,y+4.4+(i%2)*1.4,z],.06,.04,5),[70,74,76]],[at(GEO(.5,.4,.5),-9,y+.2,z),[90,94,96]]); } mesh(A); }
    pipe(L,[[VX1+.45,VH,VZ1-.6],[VX1+.45,.2,VZ1-.6]],.13,WT); }

  // ---------- entrance hall and portico ----------
  { block(VX1,EX,EZ0,EZ1,0,EH,m.slab); const FX=face('x',EX), FZ=face('z',EZ1);
    glaze(FX,EZ0+.3,EZ1-.3,.3,EH-1.1,8,3,{warm:.35,fr:0}); glaze(FZ,VX1+.3,EX-.3,.3,EH-1.1,2,3,{warm:.3,fr:0}); glaze(flip(face('z',EZ0)),VX1+.3,EX-.3,.3,EH-1.1,2,3,{warm:.3,fr:0});
    FX.bb(L,EZ0,EZ1,EH-1.1,EH,0,.3,WT); posts(FX,[EZ0+.2,-2.4,0,2.4,EZ1-.2],0,EH-1,.14,.3);
    // portico: canopy on four columns, steps up to the doors
    const px=EX+4.4; bx(EX,px+.4,EH-.2,EH+.5,EZ0-1,EZ1+1,m.slab); const Fp=face('x',px+.4); Fp.bb(L,EZ0-1.1,EZ1+1.1,EH-.3,EH+.7,0,.3,WT); trim(Fp,EZ0-1,EZ1+1,EH+.2,.4);
    { const C=[]; [EZ0-.4,-1.7,1.7,EZ1+.4].forEach(z=>{ C.push([at(cy(.38,.42,EH-.2,12),px-.3,(EH-.2)/2,z),shade([210,206,196],.1)],[at(GEO(1.0,.3,1.0),px-.3,.15,z),[176,172,164]]); }); mesh(C); }
    stairs(FX,EZ0-.8,EZ1+.8,0,3,.16,.7,[184,180,170]); [-2.6,2.6].forEach(z=>bx(EX+.3,px-.9,EH-.35,EH-.2,z-.25,z+.25,m.lamp));
    const y=flat(VX1,EX,EZ0,EZ1,EH,{p:.5,o:.2}); }

  // ---------- signals wing: three storeys of cladding, big dish and radome on the roof ----------
  { block(RX0,RX1,RZ0,RZ1,0,RH,m.slab); const FZ=face('z',RZ1), BZf=flip(face('z',RZ0));
    floors(FZ,RX0,RX1,MF.slice(0,3),RH); floors(BZf,RX0,RX1,MF.slice(0,3),RH);
    for(let x=RX0+3.6;x<RX1-1;x+=3.6) FZ.bb(L,x-.3,x+.3,0,RH,0,.65,shade(pick(CONC),.12));
    MF.slice(1,3).forEach(y=>FZ.bb(L,RX0,RX1,y-.15,y+.15,0,.6,[150,152,150]));
    const y=flat(RX0,RX1,RZ0,RZ1,RH,{p:1.0,o:.35}); trim(FZ,RX0-.35,RX1,RH+.5,.45);
    dishAt(0,y+.1,-17.2,3.6,-1.9,-.75); { const S=[]; bb(S,-1.6,1.6,y,y+1.3,-18.8,-15.6,[150,152,150]); mesh(S); }
    dome(5.4,y+1.2,-19.6,2.0,{q:[[226,228,226],[214,218,218],[234,236,234]],n:14,rows:4}); add(cy(2.0,2.1,1.2,14),m.steel,5.4,y+.6,-19.6);
    unit(-3.4,y,-12.6,2.4,1.2,2.6); pipe(L,[[-4.6,RH,RZ1+.45],[-4.6,.2,RZ1+.45]],.13,WT); [-1,5].forEach(x=>lampAt(FZ,x,3.6));
    // cable tray from the dish down to the tower
    { const C=[]; bb(C,1.6,RX1,y+.5,y+.8,-17.6,-17.0,[150,154,156]); mesh(C); } }

  // ---------- command tower: plinth, concrete shaft with slot windows, glazed operations floor, mast ----------
  { // plinth: concrete lobby with a glazed front on the sunlit side
    block(BX0,BX1,BZ0,BZ1,0,BH,m.slab); const PX=face('x',BX1), PZ=face('z',BZ1);
    glaze(PX,-20.6,-11.4,.3,BH-1.4,7,2,{warm:.35}); PX.bb(L,-21,-11,BH-1.2,BH-.9,0,1.6,WT); skin(PX,BZ0+.05,BZ1-.05,.05,BH-.05,{...conc,holes:[[-21,-11,0,BH-.8]]});
    glaze(PZ,BX0+1.4,BX1-1.4,1.4,3.6,8,1,{warm:.2}); skin(PZ,BX0+.05,BX1-.05,.05,BH-.05,{...conc,holes:[[BX0+1.4,BX1-1.4,1.1,3.9]]}); skin(flip(face('z',BZ0)),BX0+.05,BX1-.05,.05,BH-.05,conc);
    flat(BX0,BX1,BZ0,BZ1,BH,{p:.8,o:.3}); trim(PX,BZ0-.3,BZ1+.3,BH+.4,.4); trim(PZ,BX0,BX1+.3,BH+.4,.4); lampAt(PX,-10,4.6); lampAt(PX,-22,4.6);
    // shaft
    block(TX0,TX1,TZ0,TZ1,BH,TS+2,m.slab); const SX=face('x',TX1), SZ=face('z',TZ1), SXb=flip(face('x',TX0)), SZb=flip(face('z',TZ0));
    const slots=(F,a,b)=>{ const c=(a+b)/2, hs=[]; [c-3,c,c+3].forEach((s,k)=>{ const w=k===1?1.6:.9; glaze(F,s-w/2,s+w/2,BH+1.2,TS-1,k===1?2:1,Math.round((TS-BH-2.2)/2.1),{warm:.18,fr:0}); hs.push([s-w/2-.25,s+w/2+.25,BH+1,TS-.8]); F.bb(L,s-w/2-.25,s+w/2+.25,BH+.8,BH+1.0,0,.55,WT); }); skin(F,a+.05,b-.05,BH+.05,TS+1.95,{...conc,holes:hs}); };
    slots(SX,TZ0,TZ1); slots(SZ,TX0,TX1); slots(SXb,TZ0,TZ1); slots(SZb,TX0,TX1);
    [[TX1,TZ1],[TX1,TZ0],[TX0,TZ1]].forEach(([x,z])=>bb(L,x-.25,x+.25,BH,TS+2,z-.25,z+.25,WT));
    // tapered soffit up to the operations floor
    frustum([[TX0,TZ0],[TX1,TZ0],[TX1,TZ1],[TX0,TZ1]],[[OX0,OZ0],[OX1,OZ0],[OX1,OZ1],[OX0,OZ1]],TS+2,OY0,m.slab);
    { const S=[]; for(let i=0;i<4;i++){ const a=i*PI/2; for(let k=0;k<6;k++){ } } }
    // operations floor: two glazed tiers, deep sun fascia, gallery with rail
    block(OX0+.6,OX1-.6,OZ0+.6,OZ1-.6,OY0,OY1,m.black); block(OX0,OX1,OZ0,OZ1,OY0-.2,OY0+.4,m.slab);
    const OF=[face('x',OX1-.6),face('z',OZ1-.6),flip(face('x',OX0+.6)),flip(face('z',OZ0+.6))];
    OF.forEach((F,k)=>{ const [a,b]=k%2?[OX0+.6,OX1-.6]:[OZ0+.6,OZ1-.6]; glaze(F,a+.1,b-.1,OY0+.5,OY0+3.9,10,2,{warm:.3,fr:0}); glaze(F,a+.6,b-.6,OY0+4.6,OY1-.6,9,1,{warm:.12,fr:0}); F.bb(L,a,b,OY0+3.9,OY0+4.6,0,.8,[60,66,70]); posts(F,[a+.2,(a+b)/2,b-.2],OY0+.4,OY1,.18,.36); });
    block(OX0-.3,OX1+.3,OZ0-.3,OZ1+.3,OY1,OY1+.9,m.slab); { const F=face('x',OX1+.3), G=face('z',OZ1+.3); skin(F,OZ0-.3,OZ1+.3,OY1+.05,OY1+.88,{tw:1.4,th:.9,cols:[[226,230,230],[214,220,222],[236,238,238]]}); skin(G,OX0-.3,OX1+.3,OY1+.05,OY1+.88,{tw:1.4,th:.9,cols:[[226,230,230],[214,220,222],[236,238,238]]}); trim(F,OZ0-.3,OZ1+.3,OY1+.45,.35); trim(G,OX0-.3,OX1+.3,OY1+.45,.35); }
    { const R=[]; const rail=(pts,y)=>{ for(let i=0;i<pts.length-1;i++){ const [a,b]=[pts[i],pts[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.6)); [.6,1.1].forEach(h=>R.push([bg([a[0],y+h,a[1]],[b[0],y+h,b[1]],.05,.05,4),[196,204,208]])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; R.push([bg([x,y,z],[x,y+1.1,z],.05,.05,4),[196,204,208]]); } } }; rail([[OX0,OZ1],[OX1,OZ1],[OX1,OZ0]],OY0+.4); rail([[OX0-.2,OZ1+.2],[OX1+.2,OZ1+.2],[OX1+.2,OZ0-.2],[OX0-.2,OZ0-.2],[OX0-.2,OZ1+.2]],OY1+.9); mesh(R); }
    // equipment house, whips, radome, dish
    const ry=OY1+.9; block(KX0,KX1,KZ0,KZ1,ry,KH,m.slab); skin(face('x',KX1),KZ0+.05,KZ1-.05,ry,KH-.05,{holes:[[-17.2,-14.8,ry,ry+2.6]]}); skin(face('z',KZ1),KX0+.05,KX1-.05,ry,KH-.05,{}); face('x',KX1).bb(L,-17.1,-14.9,ry,ry+2.5,.05,.2,[44,98,150]); flat(KX0,KX1,KZ0,KZ1,KH,{p:.4,o:.15});
    unit(8.4,ry,-11.2,2.2,1.1,2.4); dome(17.6,ry+1.1,-21,1.5,{q:[[230,232,230],[218,222,222]],n:12,rows:3}); add(cy(1.5,1.55,1.1,12),m.steel,17.6,ry+.55,-21); dishAt(8.6,ry+.1,-20.8,1.6,-2.1,-.5);
    [[OX1-.2,OZ1-.2],[OX0+.2,OZ1-.2],[OX1-.2,OZ0+.2]].forEach(([x,z])=>add(bg([x,ry,z],[x,ry+5.5,z],.07,.04,5),m.steel));
    // lattice mast with cross-arms, team band and a warning light
    { const A=[]; lattice(A,[MAX,KH,MAZ],[MAX,MTOP-4,MAZ],[1,0,0],[0,0,1],.65,[214,220,222],.11); A.push([bg([MAX,MTOP-4,MAZ],[MAX,MTOP,MAZ],.14,.08,6),[214,220,222]]);
      [50,55.5].forEach((y,k)=>{ A.push([bg([MAX-2.6+k,y,MAZ],[MAX+2.6-k,y,MAZ],.08,.08,4),[200,204,206]],[bg([MAX,y,MAZ-2.6+k],[MAX,y,MAZ+2.6-k],.08,.08,4),[200,204,206]]); [[-2.6+k,0],[2.6-k,0],[0,-2.6+k],[0,2.6-k]].forEach(([a,b])=>A.push([bg([MAX+a,y-1.6,MAZ+b],[MAX+a,y+.4,MAZ+b],.06,.06,5),[200,204,206]])); });
      [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([a,b])=>A.push([bg([MAX+a*.65,KH+.1,MAZ+b*.65],[MAX+a*2.4,KH+.1,MAZ+b*2.4],.05,.05,4),[140,144,146]]));
      mesh(A); bx(MAX-.78,MAX+.78,47,47.6,MAZ-.78,MAZ+.78,m.team); add(new THREE.SphereGeometry(.32,8,6),m.flame,MAX,MTOP+.2,MAZ); add(new THREE.SphereGeometry(.24,8,6),m.flame,MAX,52.6,MAZ+.7); }
    // caged ladder up the shaft's sunlit face
    for(let y=BH+.5;y<OY0-.2;y+=.55) SX.bb(L,-13.8,-13.0,y,y+.09,.3,.42,DK); [-13.85,-12.99].forEach(s=>SX.bb(L,s,s+.1,BH,OY0-.2,.28,.44,DK)); [12,18,24,30].forEach(y=>SX.bb(L,-14.1,-12.7,y,y+.12,.2,1.0,YEL));
  }

  // ---------- vehicle wing: two bays on the sunlit end, offices above ----------
  { block(GX0,GX1,GZ0,GZ1,0,GH,m.slab); const FX=face('x',GX1), FZ=face('z',GZ1);
    bigdoor(FX,12.6,16.4,4.4,[168,176,170]); { const a=17.6,b=21.4,h=4.4; FX.bx(a,b,.05,h,-.6,.05,m.black); FX.bx(a,b,h-.9,h,0,.3,m.dark); hazard(FX,a-.6,a,0,h+.1,0,.6,1); hazard(FX,b,b+.6,0,h+.1,0,.6,1); FX.bx(a-.9,b+.9,h,h+.65,0,.95,m.steel); bx(GX1-6,GX1-.2,.05,.2,a+.2,b-.2,m.inC); }
    H.truck(GX1+1.6,19.5,0,[98,106,66],'tarp'); glaze(FX,GZ0+.8,GZ1-.8,6.0,8.0,9,1,{warm:.15});
    skin(FX,GZ0+.05,GZ1-.05,.05,GH-.05,{...conc,holes:[[11.9,22.1,0,5.2],[GZ0+.8,GZ1-.8,5.7,8.3]]});
    floors(FZ,GX0,GX1,[0,4.6],GH); trim(FX,GZ0-.3,GZ1+.3,GH+.45,.4); trim(FZ,GX0,GX1+.3,GH+.45,.4); const y=flat(GX0,GX1,GZ0,GZ1,GH,{p:.9,o:.3});
    unit(-1,y,17,2.6,1.3,3.2,2); unit(5,y,17,2.6,1.3,3.2,2); for(let x=GX0+.5;x<GX1;x+=4.7) FZ.bb(L,x-.3,x+.3,0,GH,0,.6,shade(pick(CONC),.1));
    pipe(L,[[GX1+.4,GH,GZ1-.5],[GX1+.4,.2,GZ1-.5]],.13,WT); lampAt(FZ,8,3.8); lampAt(FZ,0,3.8);
    // apron slabs in front of the doors
    { const S=[]; for(let i=0;i<3;i++) for(let j=0;j<4;j++) bb(S,GX1+i*1.4+.03,GX1+(i+1)*1.4-.03,0,.12,12.2+j*2.5+.03,12.2+(j+1)*2.5-.03,shade([150,150,146],.2)); mesh(S); } }

  // ---------- forecourt: path, flag mast, gate booth and barrier ----------
  { const S=[]; for(let i=0;i<12;i++) for(let j=0;j<2;j++) bb(S,EX+4.6+i*1.5+.03,EX+4.6+(i+1)*1.5-.03,0,.1,-2.2+j*2.2+.03,-2.2+(j+1)*2.2-.03,shade([170,168,160],.18));
    // low kerbs round two lawns, bollards
    [[-9,-3.2],[3.4,9.6]].forEach(([a,b])=>{ bb(S,EX+5,22.4,0,.3,a,a+.25,[176,174,166]); bb(S,EX+5,22.4,0,.3,b-.25,b,[176,174,166]); });
    for(let x=EX+6;x<22;x+=3) [-2.6,2.6].forEach(z=>{ c8(S,x,0,z,.16,.9,[60,64,66]); c8(S,x,.85,z,.2,.1,[230,180,60]); });
    // flag mast base
    bb(S,FLX-1.1,FLX+1.1,0,.4,FLZ+2.4,FLZ+4.6,[176,172,164]); mesh(S); flag(FLX,FLZ+3.5,15,.4,.8); { const r=H.root, cloth=r.children[r.children.length-1], g=H.group(0,0,0); g.name='flag'; g.add(cloth); }
    // guard booth with a boom across the path at the forecourt mouth
    { const x=21.6,z=-4.6; block(x-1.4,x+1.4,z-1.3,z+1.3,0,2.9,m.slab); glaze(face('x',x+1.4),z-1.1,z+1.1,1.1,2.5,2,1,{warm:.5}); glaze(face('z',z+1.3),x-1.2,x+1.2,1.1,2.5,2,1,{warm:.5}); bx(x-1.7,x+1.7,2.9,3.2,z-1.6,z+1.6,m.slab); trim(face('x',x+1.7),z-1.6,z+1.6,3.05,.2);
      [[22.6,6.2],[22.6,9.4],[22.6,-9.6]].forEach(([a,b])=>barrier(a,b,0)); const B=[]; bb(B,x-.3,x+.3,0,1.1,z+1.6,z+2.2,[60,64,66]); for(let i=0;i<8;i++) bb(B,x-.08,x+.08,.95,1.12,z+2.2+i*.7,z+2.9+i*.7,i%2?[230,230,226]:[196,40,34]); mesh(B); } }

  // ---------- generator and fuel by the tower ----------
  { const P=[]; drum(P,22.6,-8.4,[86,112,66]); drum(P,23.0,-7.0,[86,112,66]); drum(P,21.6,-9.2,BLU); mesh(P); }
  mesh(L); mesh(Q,m.sign);
  tufts([[-24,23.6],[23,23],[23.4,-23],[-6.6,-23.6],[6.5,10.4]]);
},

// 1: slabs, the tower's concrete core starting, first wing columns, steel and panels on site
build1(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,mesh,bb,shade,pick,PRIMER,YEL}=H, conc={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  block(MX0,MX1,MZ0,MZ1,0,.5,m.slab); block(RX0,RX1,RZ0,RZ1,0,.5,m.slab); block(BX0,BX1,BZ0,BZ1,0,.5,m.slab); block(GX0,GX1,GZ0,GZ1,0,.5,m.slab);
  block(TX0+1,TX1-1,TZ0+1,TZ1-1,.5,8.4,m.slab); skin(face('x',TX1-1),TZ0+1.05,TZ1-1.05,.5,8.4,conc); skin(face('z',TZ1-1),TX0+1.05,TX1-1.05,.5,8.4,conc);
  { const L=[]; bb(L,TX0+.6,TX1-.6,8.4,9.2,TZ0+.6,TZ1-.6,[222,160,38]); for(let i=0;i<4;i++) bb(L,TX0+.6+i*2.3,TX0+.75+i*2.3,8.4,9.2,TZ1-.7,TZ1-.5,[60,60,60]); mesh(L); }
  steelframe(MX0+.4,MX1-.4,MZ0+.4,MZ1-.4,MH,{nx:4,nz:8,floors:4,upto:.32}); steelframe(GX0+.4,GX1-.4,GZ0+.4,GZ1-.4,GH,{nx:4,nz:2,floors:2,upto:.4});
  const L=[]; for(let i=0;i<8;i++) bb(L,0,8,.1+(i>>1)*.4,.45+(i>>1)*.4,-4+(i%2)*.6,-3.55+(i%2)*.6,shade(PRIMER[0],.3)); for(let k=0;k<5;k++) bb(L,6,12,.1+k*.3,.36+k*.3,3,6,shade(pick(CONC),.1));
  [[MX1-.2,MZ1-.2],[RX1,RZ1],[GX1,GZ0]].forEach(([x,z])=>bb(L,x-.12,x+.12,.5,1.9,z-.12,z+.12,YEL)); mesh(L); siteboard(20.6,2,0);
},

// 2: tower core up with its climbing form, every wing framed, crane over the forecourt, first panels
build2(H){
  const {m,block,face,skin,CONC,CLAD,siteboard,steelframe,scaffold,mesh,bb,bg,shade,pick,lattice,glaze,add,cy}=H, conc={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  block(MX0,MX1,MZ0,MZ1,0,.5,m.slab); block(RX0,RX1,RZ0,RZ1,0,.5,m.slab); block(BX0,BX1,BZ0,BZ1,0,.5,m.slab); block(GX0,GX1,GZ0,GZ1,0,.5,m.slab);
  // tower core to near full height, yellow climbing formwork on top
  block(TX0+1,TX1-1,TZ0+1,TZ1-1,.5,27,m.slab); skin(face('x',TX1-1),TZ0+1.05,TZ1-1.05,.5,27,conc); skin(face('z',TZ1-1),TX0+1.05,TX1-1.05,.5,27,conc);
  { const L=[]; bb(L,TX0+.4,TX1-.4,27,30.2,TZ0+.4,TZ1-.4,[222,160,38]); bb(L,TX0+.2,TX1-.2,26.6,27,TZ0+.2,TZ1-.2,[60,64,66]); for(let i=0;i<5;i++) [TZ0+.3,TZ1-.3].forEach(z=>bb(L,TX0+.4+i*1.95,TX0+.6+i*1.95,27,30.4,z-.12,z+.12,[60,60,60])); mesh(L); }
  // wing frames, floors, first concrete panels
  steelframe(MX0+.4,MX1-.4,MZ0+.4,MZ1-.4,MH,{nx:4,nz:8,floors:4}); steelframe(MX0+.4,VX1-.3,VZ0,VZ1,VH,{nx:4,nz:2,floors:5,brace:0}); steelframe(RX0+.3,RX1-.3,RZ0+.3,RZ1-.3,RH,{nx:3,nz:3,floors:3}); steelframe(GX0+.4,GX1-.4,GZ0+.4,GZ1-.4,GH,{nx:4,nz:2,floors:2}); steelframe(BX0+.3,BX1-.3,BZ0+.3,BZ1-.3,BH,{nx:3,nz:3,floors:1});
  MF.slice(1).forEach(y=>block(MX0+.4,MX1-.4,MZ0+.4,MZ1-.4,y-.3,y,m.deck)); block(RX0+.3,RX1-.3,RZ0+.3,RZ1-.3,4.1,4.4,m.deck);
  skin(face('x',MX1),MZ0+.05,MZ1-.05,.05,4.4,{...conc,holes:[[EZ0-.6,EZ1+.6,0,4.4]]}); skin(face('z',MZ1),MX0+.05,MX1-.05,.05,4.4,conc);
  scaffold(face('z',GZ1),GX0+.3,GX1-.3,GH-1);
  // tower crane standing in the forecourt corner
  { const C=[],X=1.5,Z=-6.5,top=36; lattice(C,[X,0,Z],[X,top,Z],[1,0,0],[0,0,1],.8,[222,160,38],.13); lattice(C,[X-5,top+1,Z],[X+18,top+1,Z],[0,1,0],[0,0,1],.6,[222,160,38],.11); bb(C,X-1.5,X+1.5,0,.7,Z-1.5,Z+1.5,[140,138,130]); bb(C,X-5.6,X-3.4,top-.6,top+1.6,Z-1,Z+1,[176,174,166]); bb(C,X+.6,X+2,top-1.6,top+.2,Z-1.6,Z-.4,[222,160,38]);
    const hx=X+14.5; C.push([bg([hx,top+.4,Z],[hx,20,Z],.06,.06,4),[40,40,40]]); for(let k=0;k<4;k++) bb(C,hx-2.2,hx+2.2,18.6+k*.35,18.9+k*.35,Z-.5,Z+.5,shade([168,84,52],.2)); mesh(C); add(cy(.25,.25,.4,8),m.team,X,top+2.1,Z); add(cy(.12,.12,.6,6),m.steel,X,top+1.6,Z); }
  siteboard(20.6,2,0);
},

// 3: wings closed in but the forecourt face of the main wing still open under scaffold, operations floor framed, no mast yet
build3(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,scaffold,glaze,mesh,bb,bg,shade,pick,flat,trim,frustum,unit,dishAt}=H, conc={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  // main wing: shell closed, the forecourt face half clad with scaffold
  block(MX0,MX1-.6,MZ0,MZ1,0,MH,m.slab); block(MX1-.6,MX1,MZ0,MZ1,0,MH,m.black); steelframe(MX1-1,MX1-.2,MZ0+.2,MZ1-.2,MH,{nx:1,nz:8,floors:4,brace:0});
  const FX=face('x',MX1), FZ=face('z',MZ1); skin(FX,MZ0+.05,2,.05,MH-.05,{...conc,holes:[[EZ0-.6,2,0,EH+.4]]}); MF.slice(1).forEach(y=>glaze(FX,MZ0+.7,EZ0-1,y+1.4,y+3.5,13,1,{warm:.05}));
  skin(FZ,MX0+.05,MX1-.05,.05,MH-.05,{holes:MF.slice(1).map(y=>[MX0+.7,MX1-.7,y+1.1,y+3.8])}); MF.slice(1).forEach(y=>glaze(FZ,MX0+.7,MX1-.7,y+1.4,y+3.5,13,1,{warm:.05}));
  scaffold(FX,VZ1,MZ1-.4,MH-1); flat(MX0,MX1,MZ0,MZ1,MH,{p:1.0,o:.35}); trim(FZ,MX0,MX1+.35,MH+.5,.45);
  // pavilion shell up, entrance opening dark, emblem not yet fitted
  block(MX0,VX1,VZ0,VZ1,0,VH,m.slab); { const F=face('x',VX1); skin(F,VZ0+.05,VZ1-.05,.05,VH-.05,{...conc,holes:[[EZ0-.6,EZ1+.6,0,EH+.4],[-3.4,3.4,13.4,21.4]]}); F.bx(EZ0-.6,EZ1+.6,.05,EH+.4,-.1,.05,m.black); F.bx(-3.4,3.4,13.4,21.4,-.1,.05,m.black); [4.4,8.8].forEach(y=>glaze(F,VZ0+.7,EZ0-1,y+1.4,y+3.5,1,1,{warm:.05})); skin(face('z',VZ1),MX0+.05,VX1-.05,MH,VH-.05,conc); flat(MX0,VX1,VZ0,VZ1,VH,{p:1.1,o:.35}); }
  // signals wing closed, roof bare
  block(RX0,RX1,RZ0,RZ1,0,RH,m.slab); skin(face('z',RZ1),RX0+.05,RX1-.05,.05,RH-.05,{holes:MF.slice(1,3).map(y=>[RX0+.7,RX1-.7,y+1.1,y+3.8])}); MF.slice(1,3).forEach(y=>glaze(face('z',RZ1),RX0+.7,RX1-.7,y+1.4,y+3.5,10,1,{warm:.05})); flat(RX0,RX1,RZ0,RZ1,RH,{p:1.0,o:.35});
  // vehicle wing done but doors not yet fitted
  block(GX0,GX1,GZ0,GZ1,0,GH,m.slab); skin(face('x',GX1),GZ0+.05,GZ1-.05,.05,GH-.05,{...conc,holes:[[12.4,16.6,0,4.6],[17.4,21.6,0,4.6]]}); [[12.4,16.6],[17.4,21.6]].forEach(([a,b])=>face('x',GX1).bx(a,b,.05,4.6,-.1,.05,m.black)); skin(face('z',GZ1),GX0+.05,GX1-.05,.05,GH-.05,conc); flat(GX0,GX1,GZ0,GZ1,GH,{p:.9,o:.3});
  // tower: shaft clad, plinth done, operations floor slab and posts, no glass
  block(BX0,BX1,BZ0,BZ1,0,BH,m.slab); skin(face('x',BX1),BZ0+.05,BZ1-.05,.05,BH-.05,conc); skin(face('z',BZ1),BX0+.05,BX1-.05,.05,BH-.05,conc); flat(BX0,BX1,BZ0,BZ1,BH,{p:.8,o:.3});
  block(TX0,TX1,TZ0,TZ1,BH,TS+2,m.slab); [face('x',TX1),face('z',TZ1)].forEach((F,k)=>{ const [a,b]=k?[TX0,TX1]:[TZ0,TZ1],c=(a+b)/2; skin(F,a+.05,b-.05,BH+.05,TS+1.95,{...conc,holes:[[c-.8,c+.8,BH+1,TS-.8]]}); glaze(F,c-.8,c+.8,BH+1.2,TS-1,2,12,{warm:.1,fr:0}); });
  frustum([[TX0,TZ0],[TX1,TZ0],[TX1,TZ1],[TX0,TZ1]],[[OX0,OZ0],[OX1,OZ0],[OX1,OZ1],[OX0,OZ1]],TS+2,OY0,m.slab); block(OX0,OX1,OZ0,OZ1,OY0-.2,OY0+.4,m.slab);
  { const L=[]; [[OX0+.4,OZ0+.4],[OX1-.4,OZ0+.4],[OX1-.4,OZ1-.4],[OX0+.4,OZ1-.4],[13,OZ1-.4],[OX1-.4,-16]].forEach(([x,z])=>bb(L,x-.2,x+.2,OY0+.4,OY1,z-.2,z+.2,shade([168,84,52],.2))); for(let i=0;i<6;i++) for(let j=0;j<6;j++) bb(L,OX0+i*(OX1-OX0)/6+.03,OX0+(i+1)*(OX1-OX0)/6-.03,OY1-.4,OY1,OZ0+j*(OZ1-OZ0)/6+.03,OZ0+(j+1)*(OZ1-OZ0)/6-.03,shade([150,148,142],.12)); mesh(L); }
  { const L=[]; for(let i=0;i<5;i++) bb(L,OX0+1+i*2.6,OX0+3.2+i*2.6,OY0+.4,OY0+.7,OZ0+1,OZ0+3,shade([196,204,206],.1)); mesh(L,m.pane); }
  siteboard(20.6,2,0);
},

// 1: hit: staff wing roof gone and walls torn, tower shaft snapped below the operations floor, mast down across the signals wing
destroyed1(H){
  const {m,block,face,broken,rubble,scorch,steelframe,mesh,bb,bg,shade,pick,BURNT,trim,lattice,dishAt,add}=H;
  scorch(MX0,23,MZ0,MZ1);
  const BC=[[124,122,118],[108,106,102],[136,134,128],[98,96,92]];
  // staff wing: ragged burnt shell, floors showing
  broken(face('x',MX1),MZ0,MZ1,s=>s>EZ0&&s<EZ1?3:s<0?13-Math.abs(s+12)*.45:15-Math.abs(s-14)*.5,{cols:BC,t:.6}); broken(face('z',MZ1),MX0,MX1,s=>12-Math.abs(s+15)*.4,{cols:BC,t:.6});
  { const R=[]; const rib=(F,s0,s1,hf)=>{ for(let q=s0+.7;q<s1-1.3;q+=1.3){ const h=hf(q+.65)-1.4; MF.forEach(y=>{ if(y+3.5<h) F.bb(R,q,q+1.2,y+1.4,y+3.5,.04,.12,shade([34,32,30],.3)); }); } };
    rib(face('x',MX1),MZ0,MZ1,s=>s>EZ0-1&&s<EZ1+1?0:s<0?13-Math.abs(s+12)*.45:15-Math.abs(s-14)*.5); rib(face('z',MZ1),MX0,MX1,s=>12-Math.abs(s+15)*.4); mesh(R); }
  broken(face('x',MX0+.6),MZ0,MZ1,s=>15-Math.abs(s)*.15,{cols:BC}); broken(face('z',MZ0+.6),MX0,MX1,s=>16,{cols:BC});
  const L=[]; [4.4,8.8].forEach((y,k)=>{ for(let i=0;i<4;i++) for(let j=0;j<10;j++){ if((i*3+j*7+k)%5===0||j>8-k*3) continue; L.push([H.at(H.GEO(4,.35,4.4),MX0+2.6+i*4.1,y-.2+H.J(.5),MZ0+2.6+j*4.5,H.J(.12),0,H.J(.12)),shade([96,92,88],.25)]); } }); for(let i=0;i<6;i++) L.push([bg([MX0+2+i*2.8,8.8,MZ0+3+i*6],[MX0+3+i*2.8,12+(i%2)*2,MZ0+5+i*6],.16,.16,4),[84,70,62]]);
  // signals wing gutted, the dish face down on the roof
  block(RX0,RX1,RZ0,RZ1,0,.5,m.slab); broken(face('z',RZ1),RX0,RX1,s=>9-Math.abs(s-1)*.5,{cols:BC}); broken(face('z',RZ0+.6),RX0,RX1,s=>11.5,{cols:BC}); broken(face('x',RX0+.6),RZ0,RZ1,s=>10,{cols:BC});
  // tower: shaft standing to 24 m, broken top, soffit chunk hanging, mast lying across the signals wing
  block(TX0,TX1,TZ0,TZ1,0,26,m.dark); broken(face('x',TX1),TZ0,TZ1,s=>32-Math.abs(s+15)*.9,{cols:BC,t:.5}); broken(face('z',TZ1),TX0,TX1,s=>30-Math.abs(s-14)*.9,{cols:BC,t:.5}); broken(face('x',TX0+.5),TZ0,TZ1,s=>33,{cols:BC}); broken(face('z',TZ0+.5),TX0,TX1,s=>34,{cols:BC});
  // a piece of the operations floor still hanging off the back of the shaft, glazing burnt out
  { const g=H.group(12,31.5,-19); g.rotation.set(-.35,0,.3); const P=[]; for(let i=0;i<5;i++) for(let j=0;j<3;j++) if((i+j)%4) P.push([H.at(H.GEO(2.5,.5,2.5),-5+i*2.6,0,-1+j*2.6),shade([110,108,104],.2)]); for(let i=0;i<5;i++) P.push([H.at(H.GEO(.25,3.2,.25),-5+i*2.6,1.8,4.2),[60,60,60]]); P.push([H.at(H.GEO(13,.6,.5),0,3.5,4.2),[150,150,146]]); add(H.merge(P),m.any,0,0,0,g); }
  block(BX0,BX1,BZ0,BZ1,0,.5,m.slab); broken(face('x',BX1),BZ0,BZ1,s=>4.6-Math.abs(s+16)*.2,{cols:BC}); broken(face('z',BZ1),BX0,BX1,s=>3.8,{cols:BC});
  lattice(L,[15,27,-11],[6.5,.7,5],[1,0,0].map(v=>v),[0,0,1],.6,[176,178,176],.12);
  // vehicle wing: burnt, one door frame still standing
  block(GX0,GX1,GZ0,GZ1,0,.5,m.slab); broken(face('x',GX1),GZ0,GZ1,s=>s>12&&s<17?5.2:7-Math.abs(s-19)*.4,{cols:BC}); broken(face('z',GZ1),GX0,GX1,s=>6.4-Math.abs(s-4)*.4,{cols:BC}); broken(face('z',GZ0+.6),GX0,GX1,s=>7.8,{cols:BC});
  // portico columns, one toppled
  [[EX+4.1,EZ0-.4,EH-.2],[EX+4.1,-1.7,5.4],[EX+4.1,1.7,7.1]].forEach(([x,z,h])=>L.push([bg([x,0,z],[x,h,z],.4,.4,10),[190,186,178]])); L.push([bg([EX+4.6,.4,EZ1+.4],[EX+11,.4,EZ1+2.5],.4,.4,10),[170,166,158]]);
  // flag mast bent
  L.push([bg([FLX,0,FLZ+3.5],[FLX,7,FLZ+3.5],.13,.13,8),[200,204,206]],[bg([FLX,7,FLZ+3.5],[FLX+5,8.6,FLZ+5.6],.12,.12,8),[200,204,206]]);
  mesh(L); trim(face('x',TX1),-14,-12,18,.3);
  rubble(MX0+.5,MX1-.5,MZ0+.5,MZ1-.5,6,260,{ember:.1}); rubble(RX0,RX1,RZ0,RZ1,3.6,110,{ember:.08}); rubble(BX0,BX1+1,BZ0,BZ1+1,3,110,{ember:.1}); rubble(GX0+.4,GX1-.4,GZ0+.4,GZ1-.4,3,90);
},

// 2: low heap; the tower stump and the fallen mast still mark the place
destroyed2(H){
  const {m,block,face,broken,rubble,scorch,mesh,bb,bg,lattice}=H;
  scorch(MX0,23,MZ0,MZ1);
  broken(face('x',MX0+.6),MZ0,MZ1,s=>3.4-Math.abs(s)*.06); broken(face('z',MZ0+.6),MX0,RX1,s=>3.2); broken(face('x',TX1),TZ0,TZ1,s=>10-Math.abs(s+16)*.8,{t:.6}); broken(face('z',TZ1),TX0,TX1,s=>9-Math.abs(s-13)*.6,{t:.6}); block(TX0+.5,TX1-.5,TZ0+.5,TZ1-.5,0,6,m.dark);
  rubble(MX0+.3,MX1-.3,MZ0+.3,MZ1-.3,3.6,320); rubble(RX0,BX1,RZ0,BZ1,4.2,200); rubble(GX0,GX1,GZ0,GZ1,2.4,120); rubble(MX1,EX+4.5,EZ0-1,EZ1+1,1.6,40);
  const L=[]; lattice(L,[11,1.4,-8],[-2,1.6,8],[0,1,0],[1,0,1].map(v=>v*.707),.6,[120,120,116],.11); L.push([bg([EX+4.6,.4,EZ1+.4],[EX+10,.4,EZ1+3],.4,.4,10),[150,146,140]]); mesh(L);
}});
}
