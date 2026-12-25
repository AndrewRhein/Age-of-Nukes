// Israeli barracks (il-camp), 4 × 4 tiles: the same plan as `camp`. Kept: the long five-storey dormitory with its rows of room windows and
// stair core with the chevrons, the four-storey second wing, the entrance in the corner, the mess hall with its roof rising to the sun, the
// two-door vehicle bay with a truck, the steel watch tower, the courtyard flag and the obstacle course.
// Israeli: a field base in sand render on a ground floor of rough golden stone, hooded concrete windows, white open galleries on the second
// wing, flat pale roofs with rows of solar water heaters, stone arches at the entrance and the mess hall with the board מחנה (camp), a
// sand-coloured tower with a white round-cornered cab under a camouflage net, concrete T-walls round its foot.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const FL=3.3, P0=1.0;                                                         // storey height, ground floor level
const AX0=-17.5, AX1=-7, AZ0=-16.5, AZ1=13.5, AE=P0+5*FL;                   // dorm A: 5 floors, long face to +X
const BX0=-7, BX1=7, BZ0=-16.5, BZ1=-7, BE=P0+4*FL;                         // dorm B: 4 floors, galleries to +Z
const LX0=-7, LX1=-2.7, LZ0=-7, LZ1=-1.5, LE=7.6, LD=1.2;                   // entrance: wall, depth of its arcade
const MX0=-2, MX1=10.5, MZ0=3.5, MZ1=15, MH0=6.4, MH1=9.6;                    // mess hall, roof rising to +X
const VX0=8, VX1=16.5, VZ0=-7.5, VZ1=2, VE=7.6, VR=9.2;                  // vehicle bay; VR = back of the open bay
const TX=12.6, TZ=-12.4, TC=21.5, TCH=3.4, TB=2.5, TT=1.75;                 // watch tower: centre, cab floor, cab height, leg spread at foot and top
const CORE=4.5, C0=CORE-1.5, C1=CORE+1.5, CY=AE+3.2;                         // stair core on dorm A's lit face
const DOOR1=[-6.4,-3.2], DOOR2=[-2.0,1.2];                              // vehicle doors on the bay's +X face
const WW=1.4, WT=1.75, wy=f=>P0+f*FL+1.72, GF=P0+FL;                     // windows; top of the stone ground floor
const DAZ=[-.4,8.3,11.2], DAZU=[-5.4,-2.9], DAZT=[-15.0,-12.2,-9.4], DBZ=[-14.6,-11.75,-8.9];   // window columns: dorm A lit face, over the entrance, over dorm B, dorm B lit face
const MK=(MH1-MH0)/(MX1-MX0), mtop=x=>MH0+(x-MX0)*MK, MC=(MZ0+MZ1)/2;    // slope of the mess hall roof
const A={x0:AX0,x1:AX1,z0:AZ0,z1:AZ1}, B={x0:BX0,x1:BX1,z0:BZ0,z1:BZ1}, core={x0:AX1-3,x1:AX1+.9,z0:C0,z1:C1}, ent={x0:LX0,x1:LX1+LD,z0:LZ0,z1:LZ1}, bay={x0:VX0,x1:VX1,z0:VZ0,z1:VZ1}, cab={x0:TX-2.2,x1:TX+2.2,z0:TZ-2.2,z1:TZ+2.2,r:.9};
const RF={ A:{kind:'flat',...A,y:AE,over:.4,p:.95,ax:'z'}, B:{kind:'flat',...B,y:BE,over:.35,p:.9}, core:{kind:'flat',...core,y:CY,over:.18,p:.4,band:0,t:1.6}, ent:{kind:'flat',...ent,y:LE,over:.35,p:.7}, bay:{kind:'flat',...bay,y:VE,over:.35,p:.75}, cab:{kind:'flat',...cab,y:TC+TCH,over:.75,p:.42,bh:.24,t:1.5},
  mess:{kind:'lean',A:[MX0-.7,MH0-.7*MK+.12,MZ1+.6],B:[MX0-.7,MH0-.7*MK+.12,MZ0-.6],C:[MX1+1.3,MH1+1.3*MK+.12,MZ0-.6],D:[MX1+1.3,MH1+1.3*MK+.12,MZ1+.6],band:0} };
const SN=[[230,205,160],[221,195,149],[237,214,173],[212,186,140]];                 // warm sand render
const DK=[52,60,66], LT=[255,226,160], Gv=[196,190,170], TSAND=[196,176,132], TS2=[176,156,114];
const all=(S,F)=>S.flatMap(s=>F.map(f=>[s,f])), five=[0,1,2,3,4], four=[0,1,2,3];

const kit=H=>{
  const C=IL(H), {flip}=C, {m,bb,bg,shade,pick,face,mesh,block,at,GEO}=H;
  // one front: rough golden stone on the ground floor, sand render above, a concrete slab edge at every floor, hooded windows from a list of [s, floor]
  const front=(F,s0,s1,top,P,{holes=[],n=5,warm=.14,glass=1,far=0,upto=top}={})=>{ const W=P.map(([s,f])=>[s,wy(f)]).filter(([,y])=>y+WT/2<upto), lo=W.filter(([,y])=>y<GF), up=W.filter(([,y])=>y>GF), hs=[...holes,...C.holes(W,WW,WT)];
    if(glass){ C.windows(F,lo,WW,WT,{style:'stone',k:.8,warm}); C.windows(F,up,WW,WT,{style:far?'plain':'deep',k:.9,q:C.BETON[2],warm}); } else { const K=[]; W.forEach(([s,y])=>F.bb(K,s-WW/2,s+WW/2,y-WT/2,y+WT/2,-.05,.05,[16,16,16])); if(K.length) mesh(K); }
    C.wall(F,s0,s1,.02,Math.min(GF-.15,upto),'stone',{k:.95,holes:hs}); if(upto>GF) C.wall(F,s0,s1,GF+.15,upto-.02,'sand',{cols:SN,holes:hs}); const L=[]; for(let f=1;f<n;f++) if(P0+f*FL<upto) for(let s=s0,k=0;s<s1-.1;s+=2.5,k++){ const a=s+.01,b=Math.min(s1,s+2.5)-.01; if(holes.some(([p,q,u,v])=>b>p&&a<q&&P0+f*FL>u&&P0+f*FL<v)) continue; F.bb(L,a,b,P0+f*FL-.17,P0+f*FL+.17,0,f===1?.42:.3,shade(C.BETON[k%3],.07)); } if(L.length) mesh(L); };
  // stair core in pale concrete with a tall window, its housing above the roof and the three chevrons
  const stair=(done=1)=>{ const F=face('x',core.x1), h=done?C.thermo(F,CORE,P0+2.9,AE-1.7,{w:1.35,d:.42,warm:.22}):[CORE-.8,CORE+.8,P0+2.9,AE-1.5]; if(!done) F.bx(h[0],h[1],h[2],h[3],-.02,.05,m.black); block(core.x0,core.x1,C0,C1,0,CY,m.slab); C.box(core,.02,CY,'conc',{core:0,len:1.5,h:1.65,hx:[h,[CORE-.95,CORE+.95,0,2.9]]});
    { const L=[]; F.bb(L,CORE-.95,CORE+.95,0,2.85,0,.2,C.WHT); F.bb(L,CORE-.7,CORE+.7,.05,2.6,.1,.28,C.GREENDK); mesh(L); C.brow(F,CORE-1.4,CORE+1.4,3.0,{d:1.3,cols:C.BETON}); }
    if(done){ const E=[],K=[]; F.bb(E,C0+.12,C1-.12,AE-.9,AE+2.7,.05,.3,[46,50,48]); mesh(E); for(let i=0;i<3;i++){ const yy=AE-.4+i*.95; F.bar(K,[CORE-1.1,yy+.8],[CORE,yy],.34,.44,H.YEL); F.bar(K,[CORE,yy],[CORE+1.1,yy+.8],.34,.44,H.YEL); } mesh(K); } };
  // entrance: two tall stone arches
  const entrance=(done=1)=>{ block(LX0,LX1,LZ0,LZ1,0,LE,m.slab); const F=face('x',LX1),G=face('z',LZ1); C.arcade(F,LZ0,LZ1,2,.3,LE-.3,{d:LD,pier:.85,ah:5.2,back:done?'glass':'dark',warm:.5}); block(LX1,LX1+LD+.4,LZ0+.1,LZ1+.1,0,.3,m.slab); const P=[[-5.1,1.1]]; C.archwins(G,P,1.7,4.6,{glass:done,warm:.3,ny:3}); C.wall(G,LX0,LX1+LD,.02,LE,'stone',{k:.95,holes:C.archholes(P,1.7,4.6)}); H.stairs(face('x',LX1+LD+.3),LZ0+.8,LZ1-.8,0,1,.18,.5,C.JERP[1]); };
  // mess hall walls: stone, tall arches to the sun, concrete frame under the roof
  const MA=[5.1,13.4].map(s=>[s,.9]), MD=[[MC,.25]], messfront=(glass=1)=>{ const FX=face('x',MX1),FZ=face('z',MZ1); H.extrude([[MX0,0],[MX1,0],[MX1,MH1],[MX0,MH0]],MZ1-MZ0,m.slab,(MZ0+MZ1)/2,H.root,0); C.archwins(FX,MA,2.0,4.9,{glass,warm:.3,ny:3}); C.archwins(FX,MD,3.3,5.0,{glass,warm:.4,nx:3,ny:2,sill:0}); C.wall(FX,MZ0,MZ1,.02,6.2,'stone',{k:.95,holes:[...C.archholes(MA,2.0,4.9),...C.archholes(MD,3.3,5.0)]}); C.wall(FX,MZ0,MZ1,6.45,MH1-.05,'conc',{len:1.9}); C.stringcourse(FX,MZ0,MZ1,6.32,{h:.3,d:.4});
    const P=[[-.3,4.4],[2.4,4.4],[8.6,4.7]], hs=[...C.holes(P,1.5,1.7),[4.9,7.1,0,3.0]]; if(glass){ C.windows(FZ,P,1.5,1.7,{style:'stone',k:.8,warm:.3}); C.doors(FZ,6,1.8,2.7,{n:1}); C.brow(FZ,4.6,7.4,3.1,{d:1.3,cols:C.BETON}); } else hs.forEach(h=>FZ.bx(h[0],h[1],Math.max(.05,h[2]),h[3],-.05,.05,m.black)); C.wall(FZ,MX0,MX1,.02,MH1-.05,'stone',{k:.95,holes:hs,top:x=>mtop(x)-.08}); C.wall(flip(face('z',MZ0)),MX0,MX1,.02,MH1-.05,'stone',{k:.95,top:x=>mtop(x)-.08}); C.wall(flip(face('x',MX0)),MZ0,MZ1,.02,MH0-.05,'stone',{k:.95}); };
  // the bay round its two doors
  const DH=[DOOR1,DOOR2].map(([a,b])=>[a-.7,b+.7,0,5.6]), baywalls=(done=1)=>{ const FX=face('x',VX1),FZ=face('z',VZ1), P=[[14.0,4.6],[11.2,4.6]], hz=[...C.holes(P,1.5,1.6),[8.3,10.3,0,2.95]]; C.wall(FX,VZ0,VZ1,.02,1.5,'stone',{k:.95,holes:DH}); C.wall(FX,VZ0,VZ1,1.5,VE,'conc',{len:1.8,holes:DH}); if(done){ C.windows(FZ,P,1.5,1.6,{style:'deep',k:.9,q:C.BETON[2],warm:.2}); C.doors(FZ,9.3,1.5,2.6,{n:1}); } else hz.forEach(h=>FZ.bx(h[0],h[1],Math.max(.05,h[2]),h[3],-.05,.05,m.black)); C.wall(FZ,VX0,VX1,.02,1.5,'stone',{k:.95,holes:hz}); C.wall(FZ,VX0,VX1,1.5,VE,'conc',{len:1.8,holes:hz}); [flip(face('x',VX0)),flip(face('z',VZ0))].forEach((F,i)=>C.wall(F,i?VX0:VZ0,i?VX1:VZ1,.02,VE,'conc',{})); };
  // tower legs, bracing and stairs; upto 0..1 of the cab height
  const legs=(upto=1,{stairs=1,q=TSAND,q2=TS2}={})=>{ const L=[],K=[[1,1],[1,-1],[-1,-1],[-1,1]],leg=(i,j,t)=>[TX+i*(TB+(TT-TB)*t),TC*t,TZ+j*(TB+(TT-TB)*t)]; K.forEach(([i,j],e)=>{ L.push([bg(leg(i,j,0),leg(i,j,upto),.25,.22,8),q]); bb(L,TX+i*TB-.55,TX+i*TB+.55,0,.5,TZ+j*TB-.55,TZ+j*TB+.55,[190,184,168]); const [p,r]=K[(e+1)%4]; for(let k=0;k<4;k++){ if((k+1)/4>upto+.01) break; L.push([bg(leg(i,j,k/4),leg(p,r,(k+1)/4),.09,.09,4),q2],[bg(leg(p,r,k/4),leg(i,j,(k+1)/4),.09,.09,4),q2]); if(k) L.push([bg(leg(i,j,k/4),leg(p,r,k/4),.12,.12,4),q]); } });
    if(stairs){ const n=8,h=TC/n,G=[206,202,188]; for(let f=0;f<n;f++){ const x=TX+(f%2?.55:-.55),a=f%2?TZ+1.1:TZ-1.1,b=-a+2*TZ; for(let k=0;k<8;k++) L.push([at(GEO(.9,.08,.36),x,f*h+(k+.5)*h/8,a+(b-a)*(k+.5)/8),G]); L.push([at(GEO(2.0,.12,.9),TX,(f+1)*h,b+(b>a?.45:-.45)),G],[bg([x+(f%2?.45:-.45),f*h+1,a],[x+(f%2?.45:-.45),(f+1)*h+1,b],.04,.04,4),H.YEL],[bg([TX,(f+1)*h,b+(b>a?.9:-.9)],[TX,(f+1)*h-h,b+(b>a?.9:-.9)],.06,.06,4),G]); } } mesh(L); };
  const deck=()=>{ const D=[],Y0=TC; for(let i=0;i<6;i++) for(let j=0;j<6;j++) bb(D,TX-3.3+i*1.1+.03,TX-2.2+i*1.1-.03,Y0-.35,Y0,TZ-3.3+j*1.1+.03,TZ-2.2+j*1.1-.03,shade([206,198,176],.16)); bb(D,TX-3.4,TX+3.4,Y0-.6,Y0-.35,TZ-3.4,TZ+3.4,TS2); mesh(D); };
  const course=()=>{ const L=[],WD=[[186,140,88],[168,124,76],[200,156,100]]; [3.6,7.0].forEach(z=>L.push([bg([16.0,0,z],[16.0,3.6,z],.14,.14,6),Gv])); for(let i=0;i<7;i++) bb(L,15.85,16.05,.2+i*.48,.64+i*.48,3.7,6.9,shade(pick(WD),.2)); bb(L,16.05,17.0,2.3,2.45,3.6,7.0,Gv); [3.6,7.0].forEach(z=>L.push([bg([16.95,0,z],[16.95,2.4,z],.08,.08,4),Gv]));
    [8.6,13.8].forEach(z=>[13.6,16.6].forEach(x=>L.push([bg([x,0,z],[x,4.4,z],.14,.14,6),Gv]))); [13.6,16.6].forEach(x=>L.push([bg([x,4.4,8.6],[x,4.4,13.8],.13,.13,6),Gv])); [8.6,13.8].forEach(z=>L.push([bg([13.6,4.4,z],[16.6,4.4,z],.13,.13,6),Gv])); for(let i=0;i<=6;i++) L.push([bg([15.1,4.3,8.8+i*.82],[15.1,.2,8.8+i*.82],.05,.05,3),[170,146,98]]); for(let j=0;j<6;j++) L.push([bg([15.1,.5+j*.7,8.8],[15.1,.5+j*.7,13.6],.05,.05,3),[170,146,98]]); mesh(L); };
  const slabs=()=>{ [A,B].forEach(o=>block(o.x0,o.x1,o.z0,o.z1,0,.6,m.slab)); block(MX0,MX1,MZ0,MZ1,0,.4,m.slab); block(VX0,VX1,VZ0,VZ1,0,.4,m.slab); block(LX0,LX1+LD,LZ0,LZ1,0,.5,m.slab); };
  const twalls=(o={})=>{ C.twall(16.75,-15.8,16.75,-8.4,{h:3.0,...o}); C.twall(9.2,-15.9,15.6,-15.9,{h:3.0,...o}); };
  return {C,flip,front,stair,entrance,messfront,baywalls,legs,deck,course,slabs,twalls,DH};
};

registerBuilding({ id:'il-camp', name:'Israeli Barracks', role:'Trains standard infantry · 4 × 4 tiles', dist:92, ty:10, seed:78,
// the courtyard flag flies: ripples run out along the cloth and swell in a gust, then settle back to the built pose.
// The cloth is regenerated from the kit's own flag formula (flag(2.6,-4.4,13.5,0,.8)) with a travelling phase.
anim:{ frames:12, fps:6, run(root,ph){ const g=root.getObjectByName('flag'), e=g&&g.children[0]; if(!e) return;
  const x=2.6,z=-4.4,h=13.5,y0=0,s=.8,nx=10,ny=4,P=[],ix=[], a=2*Math.PI*ph, amp=.32+.55*Math.sin(Math.PI*ph)**2;
  for(let i=0;i<=nx;i++) for(let j=0;j<=ny;j++){ const t=i/nx,w=Math.sin(t*6.5+j*.4-a)*amp*t*s; P.push([x+t*4.2*s+w*.3,y0+h-.4-j*.68*s-t*.4*s,z+w-t*1.4*s]); if(i<nx&&j<ny){ const q=i*(ny+1)+j,b=q+ny+1; ix.push(q,q+1,b+1,q,b+1,b, q,b+1,q+1,q,b,b+1); } }
  const pos=e.geometry.attributes.position; ix.forEach((k,n)=>pos.setXYZ(n,...P[k])); pos.needsUpdate=true; e.geometry.computeVertexNormals(); } },

build(H){
  const K=kit(H), {C,flip}=K, {THREE,add,m,PI,cy,at,bg,bb,shade,face,trim,hazard,shutter,unit,mesh,GEO,block,stack,flag,truck,YEL,RED,c8,drum,tufts}=H, L=[], Q=[];
  const lamp=(F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.85,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.12,.78,LT); };

  // ---------- dorm A: five floors, stone foot and sand walls, water heaters on the roof ----------
  { const FX=face('x',AX1), FZ=face('z',AZ1); block(AX0,AX1,AZ0,AZ1,0,AE,m.slab);
    K.front(FX,AZ0,AZ1,AE,[...all(DAZ,five),...all(DAZU,[2,3,4]),...all(DAZT,[4])],{holes:[[C0,C1,0,AE+1]]}); K.front(FZ,AX0,AX1,AE,all([-10.7,-8.5],five)); K.front(flip(face('x',AX0)),AZ0,AZ1,AE,all(C.spread(AZ0+1,AZ1-1,9),five),{far:1}); K.front(flip(face('z',AZ0)),AX0,AX1,AE,all([-15,-12.2,-9.4],five),{far:1}); K.stair();
    const y=C.seamroof(RF.A).top; C.solar(-9.3,-3.6,y,{n:4,k:1.3}); C.solar(-9.3,10.2,y,{n:2,k:1.3}); C.solar(-13.4,-3.6,y,{n:4,k:1.3}); C.solar(-13.4,8.8,y,{n:3,k:1.3}); C.coolers(-16.2,2.6,y,{n:4,k:1.2}); C.coolers(-9.6,-14.4,y,{n:2,k:1.2}); unit(-13.2,y,-13.4,2.8,1.3,3.2,2); C.seamroof(RF.core);
    { const x=-15.9,z=-15; L.push([bg([x,y,z],[x,y+9,z],.13,.08,6),[196,204,208]]); [3,5.5,7.8].forEach(h=>L.push([bg([x-.9,y+h,z],[x+.9,y+h,z],.05,.05,4),[60,66,70]])); add(new THREE.SphereGeometry(.22,8,6),m.lamp,x,y+9.1,z); }
    // fire escape down the shaded end: steel flights and landings with doors
    { const G=[196,192,178],s0=-16.6,s1=-12.6,d0=.3,d1=1.5; for(let f=1;f<5;f++){ const yy=P0+f*FL; FZ.bb(L,s0,s1,yy-.14,yy,d0,d1,G); FZ.bb(L,s0-.05,s1+.05,yy+1.05,yy+1.15,d1-.08,d1,YEL); [s0,s1].forEach(s=>FZ.bb(L,s-.05,s+.05,yy,yy+1.1,d1-.08,d1,YEL)); FZ.bb(L,s0+.4,s0+1.4,yy,yy+2.3,0,.25,C.GREENDK);
        const a=f%2?s1:s0+.8,b=f%2?s0+.8:s1; for(let k=0;k<9;k++){ const t=k/9,ss=a+(b-a)*t,ys=yy-FL+t*FL; FZ.bb(L,Math.min(ss,ss+(b-a)/9)-.02,Math.max(ss,ss+(b-a)/9)+.02,ys,ys+.1,d0+.2,d1-.2,G); } FZ.bar(L,[a,yy-FL+1.0],[b,yy+1.0],.08,.08,YEL); }
      [s0,s1].forEach(s=>FZ.bb(L,s-.08,s+.08,0,AE-FL+1.2,d1-.12,d1+.04,DK)); } }

  // ---------- dorm B: white open galleries over the courtyard ----------
  { const FZ=face('z',BZ1), FX=face('x',BX1), hs=[]; block(BX0,BX1,BZ0,BZ1,0,BE,m.slab); [1,2,3].forEach(f=>hs.push(C.ribbon(FZ,f<2?-1.2:BX0+.3,BX1+.1,P0+f*FL,{d:1.15,h:1.0,r:[0,.9],glass:2.3,warm:.25,canopy:f===3?1:0}))); K.front(FZ,BX0,BX1,BE,all([.4,2.9,5.4],[0]),{n:0,holes:hs}); K.front(FX,BZ0,BZ1,BE,all(DBZ,four),{n:4}); K.front(flip(face('z',BZ0)),BX0,BX1,BE,all([-5,-2.5,0,2.5,5],four),{n:4,far:1});
    const y=C.seamroof(RF.B).top; C.solar(5,-11.8,y,{n:3,k:1.3}); C.solar(1.2,-11.8,y,{n:3,k:1.3}); C.coolers(-2.4,-11.8,y,{n:4,k:1.2}); unit(-5.2,y,-13.4,2.0,1.1,2.2,1); }

  // ---------- entrance in the corner: two golden arches ----------
  { K.entrance(); const y=C.seamroof(RF.ent).top; C.coolers(-4.6,-4.2,y,{n:2,k:1.1}); }

  // ---------- mess hall: pale roof rising to the sun, stone arches, the name board ----------
  { K.messfront(); const FX=face('x',MX1); C.seamroof({...RF.mess,cols:C.WHITEB}); { const SF=face('x',MX1+1.0); C.hsign(SF,MC,8.15,'מחנה',{size:1.3,pad:.7}); const S=[]; [MC-2.6,MC+2.6].forEach(z=>{ bb(S,MX1+.1,MX1+1.05,9.3,9.5,z-.1,z+.1,DK); bb(S,MX1+.1,MX1+1.05,7.0,7.2,z-.1,z+.1,DK); }); mesh(S); } [-.75,.75].forEach(o=>FX.bb(L,MC+o-.68,MC+o+.68,.25,2.9,.1,.3,C.GREENDK)); FX.bb(L,MC-1.5,MC+1.5,2.9,3.1,0,.4,C.WHT); FX.bb(L,MC-2.2,MC+2.2,0,.25,0,1.3,C.JERP[1]); lamp(FX,7.05,4.6); lamp(FX,11.45,4.6); lamp(face('z',MZ1),3.9,3.6);
    const x2=MX1+1.3,y2=mtop(x2); for(let i=0;i<9;i++) bb(L,x2-.06,x2+.2,y2-.42,y2+.3,MZ0-.6+i*1.411+.02,MZ0-.6+(i+1)*1.411-.02,shade(C.WHITEB[1],.06)); trim(face('x',x2+.2),MZ0-.55,MZ1+.55,y2-.06,.34);
    { const S=[],q=Math.atan(MK); for(let i=0;i<2;i++) for(let j=0;j<7;j++) S.push([at(GEO(1.5,.16,1.15),4.8+i*1.75,mtop(4.8+i*1.75)+.46,5.3+j*1.3,0,0,q),shade([26,32,38],.4)]); mesh(S,m.any); const R2=[]; [4.7,13.9].forEach(z=>bb(R2,4.0,4.2,mtop(4)+.1,mtop(4)+.5,z-.1,z+.1,DK)); mesh(R2); }
    [[.6,12.6],[2.2,12.6]].forEach(([x,z])=>stack(x,z,mtop(x)+3.2,.45,{y0:mtop(x)-.2,band:0,q:[222,218,204]})); C.coolers(.8,6.2,mtop(1.4)+.1,{n:2,k:1.2}); }

  // ---------- vehicle bay: two doors to the sun, one open with a truck inside ----------
  { const FX=face('x',VX1); block(VX0,VR,VZ0,VZ1,0,VE,m.slab); block(VR,VX1,VZ0,VZ1,VE-1.4,VE,m.slab); block(VR,VX1,VZ0,DOOR1[1]+.6,0,VE,m.slab); block(VR,VX1,DOOR1[1]+.6,DOOR2[0]-.6,0,VE,m.slab); block(VR,VX1,DOOR2[1]+.6,VZ1,0,VE,m.slab);
    block(VR,VR+.2,DOOR2[0],DOOR2[1],0,VE-1.4,m.inC); block(VR,VX1,DOOR2[0]-.6,DOOR2[1]+.6,0,.12,m.inC); { const S=[]; for(let i=0;i<3;i++) bb(S,VR+.6+i*1.4,VR+1.0+i*1.4,VE-1.6,VE-1.4,DOOR2[0]+.3,DOOR2[1]-.3,[255,236,190]); mesh(S,m.sign); }
    shutter(FX,DOOR1[0],DOOR1[1],.1,4.9,[176,164,130]); shutter(FX,DOOR2[0],DOOR2[1],4.0,4.9,[176,164,130]); [DOOR1,DOOR2].forEach(([a,b])=>{ hazard(FX,a-.6,a,0,5.0,0,.6,1); hazard(FX,b,b+.6,0,5.0,0,.6,1); FX.bx(a-.8,b+.8,4.9,5.5,0,.9,m.white); }); K.baywalls(); lamp(face('z',VZ1),12.6,3.3); lamp(FX,(DOOR1[1]+DOOR2[0])/2,6.0);
    const y=C.seamroof(RF.bay).top; C.solar(14.3,-3.2,y,{n:3,k:1.25}); C.coolers(10.6,-4.4,y,{n:3,k:1.2}); for(let i=0;i<9;i++) bb(L,VX1,VX1+.9,0,.12,DOOR2[0]-.4+i*.45,DOOR2[0]-.4+i*.45+.38,shade([176,168,150],.2)); truck(12.3,(DOOR2[0]+DOOR2[1])/2,0,[150,142,112],'tarp'); }

  // ---------- watch tower: sand steel, white cab with round corners, camouflage net, T-walls ----------
  { K.legs(); K.deck(); const c=TX,e=TZ,Y0=TC; C.solid(cab,Y0,Y0+TCH,m.black,-.02); C.box(cab,Y0,Y0+1.2,'white',{core:0,len:1.1,h:.6}); C.glassband(cab,Y0+1.25,Y0+TCH-.45,{rows:1,w:.95,core:0,warm:.25,post:2}); C.ring(cab,Y0+1.2,{h:.2,d:.3,q:C.WHITEB[2]}); C.ring(cab,Y0+TCH-.35,{h:.24,d:.3,q:C.WHITEB[2]}); const yr=C.seamroof(RF.cab).top; C.net(c-2.7,c+2.7,e-2.7,e+2.7,yr+.75,{h:.7,step:2.7,y0:yr,t:.6,skirt:.7});
    const Rl=[]; [[-3.3,3.3,3.3,3.3],[3.3,3.3,-3.3,3.3],[-3.3,3.3,-3.3,-3.3],[-3.3,-3.3,-3.3,3.3]].forEach(([a,b,p,q])=>{ [.55,1.1].forEach(h=>Rl.push([bg([c+a,Y0+h,e+p],[c+b,Y0+h,e+q],.05,.05,4),YEL])); for(let t=0;t<=3;t++) Rl.push([bg([c+a+(b-a)*t/3,Y0,e+p+(q-p)*t/3],[c+a+(b-a)*t/3,Y0+1.1,e+p+(q-p)*t/3],.05,.05,4),YEL]); }); mesh(Rl);
    c8(L,c+3.0,Y0,e+3.0,.3,1.2,DK); L.push([at(cy(.4,.5,.8,12),c+3.0,Y0+1.6,e+3.0,PI/2,0,0),[60,66,70]]); L.push([bg([c-1.6,yr-.2,e],[c-1.6,yr+6.6,e],.1,.06,6),[196,204,208]]); [3.2,4.8].forEach(h=>L.push([bg([c-2.2,yr+h,e],[c-1.0,yr+h,e],.04,.04,4),DK])); add(cy(.36,.36,.12,12),m.lamp,c+3.0,Y0+1.6,e+3.44).rotation.x=PI/2; add(new THREE.SphereGeometry(.2,8,6),m.lamp,c-1.6,yr+6.7,e); K.twalls(); }

  // ---------- courtyard flag and obstacle course ----------
  flag(2.6,-4.4,13.5,0,.8); { const r=H.root, cloth=r.children[r.children.length-1], g=H.group(0,0,0); g.name='flag'; g.add(cloth); }
  K.course(); C.downpipe(face('x',AX1),[AZ1-.45,-1.75],.1,AE-1); C.downpipe(face('z',VZ1),[VX1-.35],.1,VE-.7); lamp(face('x',AX1),1.4,P0+FL-.6); lamp(face('x',AX1),9.75,P0+FL-.6); mesh(L); mesh(Q,m.sign);
  { const P=[]; drum(P,13.4,VZ1+.8,[150,142,112]); drum(P,14.8,VZ1+.8,[150,142,112]); drum(P,14.1,VZ1+2.0,RED); mesh(P); }
  tufts([[-1.2,1.6],[5.6,-5.6],[17,-7.4],[11.8,15.4],[-6.6,14.4]]);
},

// 1: slabs, first courses of golden stone, concrete columns with starter bars, tower footings, stone and bars on site
build1(H){
  const K=kit(H), {C}=K, {m,block,face,siteboard,mesh,bb,bg,shade,pick,YEL}=H; K.slabs();
  C.cframe({x0:AX0+.4,x1:AX1-.4,z0:AZ0+.4,z1:AZ1-.4},[AE],{y0:.6,nx:3,nz:7,upto:.16}); C.cframe({x0:BX0+.4,x1:BX1-.4,z0:BZ0+.4,z1:BZ1-.4},[BE],{y0:.6,nx:4,nz:2,upto:.13});
  const w=(F,a,b,h)=>C.wall(F,a,b,.02,h,'stone',{k:.95}); w(face('x',AX1),-1.4,AZ1,1.4); block(AX1-.6,AX1-.02,-1.3,AZ1-.05,.5,1.35,m.slab); w(face('z',AZ1),AX0,AX1,2.1); block(AX0+.1,AX1-.05,AZ1-.6,AZ1-.02,.5,2.05,m.slab); w(face('x',MX1),MZ0,MZ1,.9); block(MX1-.6,MX1-.02,MZ0+.05,MZ1-.05,.3,.85,m.slab); w(face('z',MZ1),MX0,MX1,.9); block(MX0+.05,MX1-.05,MZ1-.6,MZ1-.02,.3,.85,m.slab);
  K.legs(.15,{stairs:0}); const L=[]; for(let k=0;k<3;k++) for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(L,1.0+i*1.5,2.3+i*1.5,.4+k*.62,.96+k*.62,6+j*1.3,7.15+j*1.3,shade(pick(C.JER),.14)); for(let k=0;k<3;k++) for(let i=0;i<8;i++) bb(L,1+k*.05,8.6,.42+k*.2,.52+k*.2,10.4+i*.26,10.5+i*.26,shade(C.REBAR,.3)); for(let i=0;i<6;i++) bb(L,13,16.6,.05+(i>>1)*.3,.33+(i>>1)*.3,8.6+(i%2)*1.7,10.2+(i%2)*1.7,shade(pick(C.WOOD),.2));
  [[MX1-.3,MZ0+.3],[VX1-.3,VZ0+.3],[VX1-.3,VZ1-.3]].forEach(([x,z])=>bb(L,x-.12,x+.12,.4,1.8,z-.12,z+.12,YEL)); mesh(L); siteboard(16.4,4.8,0);
},

// 2: concrete skeletons of both dorms, stone climbing the ground floor, first sand panels, sloped beams of the mess hall, tower legs to the top
build2(H){
  const K=kit(H), {C}=K, {m,face,block,siteboard,scaffold,mesh,bb,shade,pick}=H, inn=(o,g=.3)=>({x0:o.x0+g,x1:o.x1-g,z0:o.z0+g,z1:o.z1-g}), fl=n=>[...Array(n)].map((_,f)=>P0+(f+1)*FL); K.slabs();
  C.cframe(inn(A),fl(5).slice(0,3),{y0:.6,nx:3,nz:8}); C.cframe(inn(A),[fl(5)[3],AE-.4],{y0:P0+3*FL,nx:3,nz:8,slabs:0,props:0}); C.roofframe({...RF.A,part:.35}); C.cframe(inn(B),fl(4).slice(0,3),{y0:.6,nx:4,nz:2}); C.cframe(inn(B),[BE-.4],{y0:P0+3*FL,nx:4,nz:2,slabs:0,props:0}); C.roofframe(RF.B); C.cframe(inn(ent),[3.9,LE],{y0:.4,nx:2,nz:2}); C.cframe(inn(core,.15),[CY],{y0:.6,nx:1,nz:1,slabs:0,props:0});
  block(AX1-.6,AX1-.02,-1.4,AZ1-.05,.5,GF-.3,m.slab); block(AX0+.1,AX1-.05,AZ1-.6,AZ1-.02,.5,P0+2*FL-.2,m.slab); block(BX0+.1,BX1-.05,BZ1-.6,BZ1-.02,.5,GF-.3,m.slab); block(BX1-.6,BX1-.02,BZ0+.05,BZ1-.05,.5,GF-.3,m.slab);
  K.front(face('x',AX1),-1.5,AZ1,AE,all(DAZ,[0]),{upto:GF-.1,glass:0}); K.front(face('z',AZ1),AX0,AX1,AE,all([-14.6,-11.4,-8.6],[0,1]),{upto:P0+2*FL,glass:0}); K.front(face('z',BZ1),BX0,BX1,BE,all([.4,2.9,5.4],[0]),{upto:GF-.1,glass:0}); K.front(face('x',BX1),BZ0,BZ1,BE,all(DBZ,[0]),{upto:GF-.1,glass:0});
  { const L=[],q=()=>shade(pick(C.BETON),.1); for(let i=0;i<5;i++){ const z=MZ0+.3+i*(MZ1-MZ0-.6)/4; bb(L,MX0+.05,MX0+.6,.4,MH0,z-.27,z+.27,q()); bb(L,MX1-.6,MX1-.05,.4,MH1,z-.27,z+.27,q()); C.beam(L,[MX0+.1,MH0-.2,z],[MX1-.1,MH1-.2,z],.5,.5,q()); } [[MX0+.3,MH0],[MX1-.3,MH1]].forEach(([x,y])=>bb(L,x-.25,x+.25,y-.5,y-.05,MZ0+.1,MZ1-.1,q())); mesh(L); C.wall(face('x',MX1),MZ0,MZ1,.02,2.4,'stone',{k:.95,holes:[[MC-1.6,MC+1.6,0,3],[4.1,6.1,.9,3],[12.4,14.4,.9,3]]}); block(MX1-.6,MX1-.05,MZ0+.1,MC-1.7,.3,.9,m.slab); C.roofframe({...RF.mess,part:.3}); }
  C.cframe(inn(bay),[VE-.3],{y0:.4,nx:2,nz:2,slabs:0,props:0}); C.roofframe(RF.bay); K.legs(); K.deck(); scaffold(face('x',AX1),-1.2,AZ1,AE-2,1.0); siteboard(16.4,4.8,0);
},

// 3: dorms rendered except the top floors at the sunny end in bare block, galleries without glass, mess hall half roofed, cab as posts and slab, no heaters, name or net
build3(H){
  const K=kit(H), {C,flip}=K, {m,face,block,siteboard,scaffold,mesh,bb,shade,pick}=H, U=P0+3*FL;
  block(AX0,AX1,AZ0,AZ1,0,AE,m.slab); { const F=face('x',AX1); K.front(F,AZ0,C0,AE,[...all([-.4],five),...all(DAZU,[2,3,4]),...all(DAZT,[4])]); K.front(F,C1,AZ1,AE,all([8.3,11.2],five),{upto:U}); K.front(face('z',AZ1),AX0,AX1,AE,all([-14.6,-10.7,-8.5],five),{upto:U}); const P=C.grid([8.3,11.2],[wy(3),wy(4)]),R=C.grid([-14.6,-10.7,-8.5],[wy(3),wy(4)]),o={len:1.1,h:.55}, G=[]; C.wall(F,C1,AZ1,U,AE,C.BLOCK.map(q=>C.K(q,1.35)),{...o,holes:C.holes(P,WW,WT)}); C.wall(face('z',AZ1),AX0,AX1,U,AE,C.BLOCK.map(q=>C.K(q,1.35)),{...o,holes:C.holes(R,WW,WT)}); P.forEach(([s,y])=>F.bb(G,s-.7,s+.7,y-.9,y+.9,0,.05,[16,16,16])); R.forEach(([s,y])=>face('z',AZ1).bb(G,s-.7,s+.7,y-.9,y+.9,0,.05,[16,16,16])); mesh(G); }
  C.wall(flip(face('x',AX0)),AZ0,AZ1,.02,AE,'sand',{cols:SN}); C.wall(flip(face('z',AZ0)),AX0,AX1,.02,AE,'sand',{cols:SN}); K.stair(0); C.roofframe({...RF.A,part:.6}); C.roofframe({...RF.core,part:.4,prop:.5}); scaffold(face('x',AX1),C1+.3,AZ1,AE-1.5);
  block(BX0,BX1,BZ0,BZ1,0,BE,m.slab); { const F=face('z',BZ1),hs=[]; [1,2,3].forEach(f=>hs.push(C.ribbon(F,f<2?-1.2:BX0+.3,BX1+.1,P0+f*FL,{d:1.15,h:1.0,r:[0,.9],glass:0,slot:1}))); hs.forEach(h=>F.bx(h[0],h[1],h[2],h[2]+2.35,-.05,.05,m.black)); hs.forEach(h=>h[3]=h[2]+2.35); K.front(F,BX0,BX1,BE,all([.4,2.9,5.4],[0]),{n:0,holes:hs}); K.front(face('x',BX1),BZ0,BZ1,BE,all(DBZ,four),{n:4}); C.wall(flip(face('z',BZ0)),BX0,BX1,.02,BE,'sand',{cols:SN}); } C.seamroof(RF.B);
  K.entrance(0); C.roofframe({...RF.ent,part:.4,prop:.6}); K.messfront(0); C.roofframe({...RF.mess,cols:C.WHITEB,part:.55});
  block(VX0,VX1-.8,VZ0,VZ1,0,VE,m.slab); block(VX1-.8,VX1,VZ0,VZ1,4.9,VE,m.slab); [[VZ0,DOOR1[0]],[DOOR1[1],DOOR2[0]],[DOOR2[1],VZ1]].forEach(([a,b])=>block(VX1-.8,VX1,a,b,0,4.9,m.slab)); [DOOR1,DOOR2].forEach(([a,b])=>{ block(VX1-.85,VX1-.8,a,b,0,4.9,m.inC); face('x',VX1).bx(a-.8,b+.8,4.9,5.5,0,.5,m.white); }); K.baywalls(0); C.seamroof(RF.bay);
  K.legs(); K.deck(); { const L=[]; C.segs(cab,-.25,2).forEach(s=>bb(L,s.a[0]-.14,s.a[0]+.14,TC,TC+TCH-.3,s.a[1]-.14,s.a[1]+.14,shade(pick(C.BETON),.1))); mesh(L); C.box(cab,TC,TC+1.2,'white',{len:1.1,h:.6}); C.roofframe({...RF.cab,part:.5,prop:.5}); } siteboard(16.4,4.8,0);
},

// hit hard: roof slabs down in pieces, sand walls torn to the block with empty hooded windows, golden arches still standing, the tower snapped with its cab in the bay
destroyed1(H){
  const K=kit(H), {C}=K, {m,face,block,broken,rubble,scorch,trim,mesh,bb,bg,shade,pick}=H, BB=C.soot(C.BETON), BS=C.soot(C.JER), RING=[[150,130,96],[128,110,82]], HP={cols:[...BB,...BS,...C.soot(C.SAND)]};
  scorch(AX0,VX1,AZ0,MZ1); K.slabs(); C.cframe({x0:AX0+.5,x1:AX1-.5,z0:AZ0+.5,z1:AZ1-.5},[P0+FL,P0+2*FL,13],{y0:.6,nx:3,nz:7,slabs:0,props:0,upto:.99});
  const hA=s=>s<-1?15.2-Math.abs(s+9)*.15:s<6?12.4-Math.abs(s-3)*.4:s<9?8.4:14.6-Math.abs(s-12)*.8, hAz=s=>14.4-Math.abs(s+14)*.6, hB=s=>11.8-Math.abs(s-1)*.45, hBx=s=>11.6-Math.abs(s+12)*.4;
  // stone below, sand above, one torn outline; black windows in sooty hoods
  const torn=(F,a,b,hf,S,n,f0=0)=>{ const P=S.flatMap(s=>[...Array(n).keys()].filter(f=>f>=f0&&wy(f)+1.3<hf(s)).map(f=>[s,wy(f)])),h=C.holes(P,WW,WT),G=[],W=[]; C.brokenwall(F,a,b,s=>Math.min(GF-.1,hf(s)),{kind:'stone',holes:h,t:.55}); C.brokenwall(F,a,b,hf,{kind:SN.map(q=>C.K(q,.95)),y0:GF,holes:h,t:.55,keep:.85}); P.forEach(([s,y])=>{ const q=()=>shade(pick(BB),.2); F.bb(G,s-.7,s+.7,y-.9,y+.9,-.3,.05,[14,13,12]); [-1,1].forEach(e=>F.bb(W,s+e*.8-.1,s+e*.8+.1,y-1,y+1,0,.5,q())); F.bb(W,s-.9,s+.9,y+.9,y+1.1,0,.5,q()); F.bb(W,s-.9,s+.9,y-1.1,y-.9,0,.5,q()); }); if(G.length){ mesh(G); mesh(W); } };
  torn(face('x',AX1),AZ0,AZ1,hA,DAZ,5); torn(face('z',AZ1),AX0,AX1,hAz,[-14.6,-10.7,-8.5],5); broken(face('x',AX0+.5),AZ0,AZ1,s=>15.4-Math.abs(s)*.12,{cols:BB}); broken(face('z',AZ0+.5),AX0,AX1,s=>15,{cols:BB}); torn(face('z',BZ1),BX0,BX1,hB,[.4,2.9,5.4],4); torn(face('x',BX1),BZ0,BZ1,hBx,DBZ,4); broken(face('z',BZ0+.5),BX0,BX1,s=>11.6,{cols:BB});
  { const L=[]; [1,2,3].forEach(f=>{ for(let i=0;i<3;i++) for(let j=0;j<7;j++){ if((i*3+j*5+f)%4===0) continue; bb(L,AX0+.6+i*3.2,AX0+3.6+i*3.2,P0+f*FL-.4,P0+f*FL-.1,AZ0+.8+j*4.1,AZ0+4.6+j*4.1,shade([110,104,94],.25)); } }); [1,2].forEach(f=>{ for(let i=0;i<4-f;i++) face('z',BZ1).bb(L,-1+i*2.1,.95+i*2.1,P0+f*FL-.2,P0+f*FL+.9,.9,1.1,shade(pick(C.soot(C.WHITEB)),.15)); face('z',BZ1).bb(L,-1.1,7-f*2,P0+f*FL-.25,P0+f*FL,0,1.1,shade([120,114,104],.2)); }); mesh(L); }
  C.brokenroof({...RF.A,y:AE-2.6,keep:.5,drop:6}); C.brokenroof({...RF.B,y:BE-2.4,keep:.45,drop:5}); C.solar(-10.4,-5,AE-2.4,{n:3,k:1.3,burnt:1});
  // stair core stands as a torn concrete shaft
  C.brokenwall(face('x',core.x1),C0,C1,s=>16-Math.abs(s-3.4)*1.1,{kind:'conc',holes:[[CORE-.8,CORE+.8,4,12]]}); block(core.x0+.3,core.x1-.1,C0+.1,C1-.1,.4,13.4,m.dark);
  { C.arcade(face('x',LX1),LZ0,LZ1,2,.3,6.2,{d:LD,pier:.85,ah:5.2,back:'dark',cols:BS,ring:RING}); block(LX1-.6,LX1,LZ0+.1,LZ1-.1,.3,5.6,m.dark); rubble(LX0,LX1,LZ0,LZ1,3,40,HP); }
  { const F=face('x',MX1),h=[...C.archholes([[5.1,.9]],2,4.9),...C.archholes([[MC,.25]],3.3,5)]; C.archwins(F,[[5.1,.9]],2,4.9,{glass:0,cols:BS,ring:RING}); C.archwins(F,[[MC,.25]],3.3,5,{glass:0,cols:BS,ring:RING,sill:0}); C.brokenwall(F,MZ0,MZ1,s=>s<11.6?7.6-Math.abs(s-7)*.25:3.4,{kind:'stone',holes:h}); block(MX1-.5,MX1-.05,MZ0+.1,11,.3,5.2,m.dark); C.brokenwall(face('z',MZ1),MX0,MX1,s=>4.4+Math.sin(s)*.9,{kind:'stone'}); C.brokenroof({kind:'lean',A:[MX0,3.6,MZ1],B:[MX0,3.6,MZ0],C:[MX1-.4,6.4,MZ0],D:[MX1-.4,6.4,MZ1],cols:C.WHITEB,keep:.45}); }
  C.brokenwall(face('x',VX1),VZ0,VZ1,s=>s<-3?5.6:2.2,{kind:'conc',holes:[[DOOR1[0],DOOR1[1],0,4.6]]}); C.brokenwall(face('z',VZ1),VX0,VX1,s=>s<10?4.6:2.4,{kind:'conc'}); trim(face('x',AX1+.12),-14.4,-8,13.4,.3);
  // tower: legs snapped near half height, the top folded across the bay, white cab on its side, rags of net
  { const L=[],KN=[[1,1],[1,-1],[-1,-1],[-1,1]],leg=(i,j,t)=>[TX+i*(TB+(TT-TB)*t),TC*t,TZ+j*(TB+(TT-TB)*t)],q=[112,100,78],q2=[96,86,68]; KN.forEach(([i,j],e)=>{ L.push([bg(leg(i,j,0),leg(i,j,j<0?.5:.36),.24,.22,8),q]); bb(L,TX+i*TB-.55,TX+i*TB+.55,0,.5,TZ+j*TB-.55,TZ+j*TB+.55,[120,116,110]); const [p,r]=KN[(e+1)%4]; L.push([bg(leg(i,j,0),leg(p,r,.25),.09,.09,4),q2],[bg(leg(p,r,0),leg(i,j,.25),.09,.09,4),q2]); });
    const P=[TX,TC*.42,TZ+1],E=[TX+.6,2.2,TZ+10.6]; KN.forEach(([i,j])=>L.push([bg([P[0]+i*1.9,P[1]+j*.9,P[2]],[E[0]+i*1.7,E[1]+j*1.2,E[2]],.22,.2,8),q])); for(let k=0;k<5;k++){ const t=k/5,p=[0,1,2].map(a=>P[a]+(E[a]-P[a])*t); L.push([bg([p[0]-1.9,p[1]-.9,p[2]],[p[0]+1.9,p[1]+.9,p[2]+1.6],.09,.09,4),q2]); } mesh(L);
    const n0=H.root.children.length,o={x0:-2.2,x1:2.2,z0:-2.2,z1:2.2,r:.9}; C.solid({...o},.1,3.2,m.dark,-.1); C.box(o,0,1.3,'white',{core:0,len:1.1,h:.6,cols:C.soot(C.WHITEB)}); C.ring(o,2.9,{h:.4,d:.4,q:[150,146,136]}); C.flatbroken({...o,y:3.4,over:.7,keep:.95,p:.4,drop:0}); const g=H.group(TX+.4,2.3,TZ+13.4); H.root.children.slice(n0).filter(k=>k!==g).forEach(k=>g.add(k)); g.rotation.set(1.05,.3,.25,'YXZ'); const S=[]; bb(S,TX-1.8,TX+2.6,0,1.9,TZ+12,TZ+15,[92,86,76]); mesh(S); C.net(9.6,16.6,3.2,8.4,.5,{h:.4,step:3.4,part:'broken'}); }
  K.twalls({burnt:1});
  rubble(AX0+.6,AX1-.6,AZ0+.6,AZ1-.6,4.2,220,{ember:.1,...HP}); rubble(BX0+.5,BX1-.5,BZ0+.5,BZ1-.5,3.2,120,{ember:.1,...HP}); rubble(MX0+.5,MX1-.5,MZ0+.5,MZ1-.5,2.4,120,{ember:.1,...HP}); rubble(VX0+.5,VX1-.5,VZ0+.5,VZ1-.5,2.2,80,HP);
},

// low heap of sand render and golden stone; the stair core stub, one arch, two bent tower legs and the T-walls show where it stood
destroyed2(H){
  const K=kit(H), {C}=K, {m,face,block,broken,rubble,scorch,mesh,bb,bg}=H, BB=C.soot(C.BETON), BS=C.soot(C.JER), HP={cols:[...BB,...BS,...C.soot(C.SAND),[214,184,128],[206,190,156],[196,190,176]]};
  scorch(AX0,VX1,AZ0,MZ1); [[AX0,AX1,AZ0,AZ1],[BX0,BX1,BZ0,BZ1],[MX0,MX1,MZ0,MZ1],[VX0,VX1,VZ0,VZ1]].forEach(([a,b,c,d])=>block(a,b,c,d,0,.25,m.rub));
  broken(face('x',AX0+.5),AZ0,AZ1,s=>2.4,{cols:BB}); broken(face('z',AZ0+.5),AX0,BX1,s=>2.2,{cols:BB}); C.brokenwall(face('x',AX1),AZ0,AZ1,s=>1.7,{kind:'stone'}); C.brokenwall(face('z',AZ1),AX0,AX1,s=>2,{kind:'stone'}); C.brokenwall(face('z',BZ1),BX0,BX1,s=>1.5,{kind:'stone'}); C.brokenwall(face('z',MZ1),MX0,MX1,s=>1.3,{kind:'stone'});
  C.arcade(face('x',MX1-1),MC-2,MC+2,1,.2,4.2,{d:.9,pier:.7,ah:3.9,back:'dark',cols:BS,ring:[[150,130,96],[128,110,82]]}); block(MX1-1.4,MX1-1,MC-1.9,MC+1.9,0,3.9,m.dark);
  rubble(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,3.4,300,HP); rubble(BX0+.3,BX1-.3,BZ0+.3,BZ1-.3,2.4,160,HP); rubble(MX0+.3,MX1-1.4,MZ0+.3,MZ1-.3,1.8,150,HP); rubble(VX0+.3,VX1-.3,VZ0+.3,VZ1-.3,1.6,110,HP);
  C.brokenwall(face('x',AX1+.9),C0,C1,s=>4.8,{kind:'conc',t:.8}); const L=[],q=[112,100,78]; [[1,1],[1,-1],[-1,-1],[-1,1]].forEach(([i,j],k)=>{ bb(L,TX+i*TB-.55,TX+i*TB+.55,0,.5,TZ+j*TB-.55,TZ+j*TB+.55,[110,106,100]); if(k<2) L.push([bg([TX+i*TB,.4,TZ+j*TB],[TX+i*TB-.4,4.2,TZ+j*TB+1.4],.22,.2,8),q],[bg([TX+i*TB-.4,4.2,TZ+j*TB+1.4],[TX+i*TB+.6,4.6,TZ+j*TB+3.6],.2,.18,8),q]); });
  L.push([bg([TX-1.6,.6,TZ+4],[TX+.4,1.0,TZ+13],.2,.2,8),q],[bg([TX+1.6,.6,TZ+4],[TX+2.6,.9,TZ+13],.2,.2,8),q]); mesh(L); C.flatbroken({x0:TX-2,x1:TX+2.6,z0:TZ+11.8,z1:TZ+16,r:.9,y:1.2,over:.5,keep:.85,p:.4,drop:1.2}); K.twalls({burnt:1,gone:.6,h:2.4});
}});
}
