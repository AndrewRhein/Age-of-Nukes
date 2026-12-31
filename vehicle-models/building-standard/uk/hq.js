// British headquarters (gb-hq), 5 × 5 tiles, finished building only: the same plan as `hq`. Kept: tall command tower with a lit operations gallery and the
// antenna mast, four-storey staff wing with a raised pavilion, entrance hall in front of it, dishes and radome on the signals wing, vehicle wing with
// two bays, forecourt with the flag, path, booth and boom.
// British: a honey-stone perpendicular-Gothic ministry. Ribs and tall pointed windows over the whole front, pinnacles and battlements along the roofs,
// a gatehouse with two eight-sided turrets, and the great square clock tower with gilt dials and an iron-and-gilt spire that carries the mast.
{
const MX0=-23.3, MX1=-6, MZ0=-22.6, MZ1=22.6, MH=17.2;         // main staff wing
const FL=[[1.1,3.9],[5.7,9.3],[11.1,15.4]];                     // its window rows
const RX0=-6, RX1=8.5, RZ0=-22.6, RZ1=-10, RH=12.8;            // signals wing joining the tower
const GX0=-6, GX1=13, GZ0=11, GZ1=22.6, GH=9.0;                // vehicle wing
const TX=13, TZ=-16, TW=9, TS=26.6;                          // tower: middle, width, top of the shaft
const BX0=6.5, BX1=20, BZ0=-22.8, BZ1=-9, BH=6.0;              // tower plinth
const MTOP=62;                                                 // antenna mast
const VZ0=-7, VZ1=7, VX1=-5.1, VH=21.4;                        // raised pavilion
const EZ=5.2, EX=-1.4, EH=8.6;                                 // entrance hall
const FLX=12, FLZ=1.5;                                         // flag mast in the forecourt
const DOORS=[[12.5,16.2],[17.6,21.3]], DK=[52,60,66], LT=[255,226,160];
const main={x0:MX0,x1:MX1,z0:MZ0,z1:MZ1}, pav={x0:MX0+2.2,x1:VX1,z0:VZ0,z1:VZ1}, sig={x0:RX0,x1:RX1,z0:RZ0,z1:RZ1}, veh={x0:GX0,x1:GX1,z0:GZ0,z1:GZ1}, pli={x0:BX0,x1:BX1,z0:BZ0,z1:BZ1};

registerBuilding({ id:'gb-hq', name:'British Headquarters', role:'Commands the base, trains engineers · 5 × 5 tiles', dist:136, ty:20, seed:101,
// the flag in the forecourt flies, as in `hq`: the cloth is regenerated from the kit's flag formula with a travelling phase.
anim:{ frames:12, fps:6, run(root,ph){ const g=root.getObjectByName('flag'), e=g&&g.children[0]; if(!e) return;
  const x=FLX,z=FLZ+3.5,h=15,y0=.4,s=.8,nx=10,ny=4,P=[],ix=[], a=2*Math.PI*ph, amp=.32+.55*Math.sin(Math.PI*ph)**2;
  for(let i=0;i<=nx;i++) for(let j=0;j<=ny;j++){ const t=i/nx,w=Math.sin(t*6.5+j*.4-a)*amp*t*s; P.push([x+t*4.2*s+w*.3,y0+h-.4-j*.68*s-t*.4*s,z+w-t*1.4*s]); if(i<nx&&j<ny){ const q=i*(ny+1)+j,b=q+ny+1; ix.push(q,q+1,b+1,q,b+1,b, q,b+1,q+1,q,b,b+1); } }
  const pos=e.geometry.attributes.position; ix.forEach((k,n)=>pos.setXYZ(n,...P[k])); pos.needsUpdate=true; e.geometry.computeVertexNormals(); } },

build(H){
  const C=GB(H), {flip}=C, {THREE,add,m,cy,at,bg,bb,bx,shade,pick,face,hazard,shutter,unit,mesh,GEO,block,lattice,dome,dishAt,stairs,flag,BLU,c8,drum,tufts}=H, L=[],Q=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };

  // ---------- main staff wing: ribbed Gothic fronts, battlements, a steep slate roof behind them at each end ----------
  { block(MX0,MX1,MZ0,MZ1,0,MH,m.slab); const FX=face('x',MX1), FZ=face('z',MZ1);
    C.perp(FX,MZ0,VZ0,0,MH,{n:4,floors:FL}); C.perp(FX,VZ1,MZ1,0,MH,{n:4,floors:FL}); C.perp(FZ,MX0,MX1,0,MH,{n:5,floors:FL});
    C.perp(flip(face('x',MX0)),MZ0,MZ1,0,MH,{n:12,floors:FL,far:1}); C.perp(flip(face('z',MZ0)),MX0,MX1,0,MH,{n:5,floors:FL,far:1});
    C.leadroof(main,MH,{par:{w:1.2,g:.85,h:1.0}});
    [[8.6,20.8],[-20.8,-8.6]].forEach(([a,b],i)=>{ const o={x0:-20.4,x1:-9,z0:a,z1:b,y:MH+.3,h:5.4,over:.5,kind:'hip',ax:'z',mat:'welsh',band:0}; C.wall(face('x',-9),a,b,MH,MH+.4,'honey'); C.seamroof(o); if(i) return; [-17.6,-11.8].forEach(x=>C.chim(x,b-1.4,MH+1,MH+6.6,{w:2.6,d:.95,kind:'honey'})); });
    C.chim(-18.6,-9.4,MH+1,MH+7.4,{w:.95,d:2.6,kind:'honey'}); [-17.4,-10.4].forEach(z=>lampAt(FX,z,4.4)); }

  // ---------- central pavilion: gatehouse front with two turrets, a great window over the entrance ----------
  { block(pav.x0,VX1,VZ0,VZ1,0,VH,m.slab); const FX=face('x',VX1);
    C.perp(FX,VZ0+1.6,VZ1-1.6,0,VH,{n:3,floors:[[10.6,18.2]],lights:3,pin:2.6,warm:.3}); [face('z',VZ1),flip(face('z',VZ0))].forEach(F=>{ C.perp(F,pav.x0,VX1,MH,VH,{n:4,floors:[[MH+1.3,VH-1]],pin:0,ends:0,far:1}); C.wall(F,MX1,VX1,0,MH,'honey'); }); C.wall(flip(face('x',pav.x0)),VZ0,VZ1,MH,VH,'honey');
    const y=C.leadroof(pav,VH,{par:{w:1.2,g:.85,h:1.0}}); [VZ0+.6,VZ1-.6].forEach(z=>C.oct(VX1-.2,z,1.75,0,VH+4.2,{cap:'ogee',ch:5.4,band:1})); [VZ0+.8,VZ1-.8].forEach(z=>C.oct(pav.x0+.8,z,1.3,MH,VH+2.2,{cap:'ogee',ch:3.6,slits:0}));
    unit(-17.4,y,0,3.2,1.5,4.4,2); { const A=[]; for(let i=0;i<4;i++){ const z=-3.6+i*2.4; A.push([bg([-11,y,z],[-11,y+4+(i%2)*1.4,z],.07,.05,5),[70,74,76]],[at(GEO(.5,.4,.5),-11,y+.2,z),[90,94,96]]); } mesh(A); } }

  // ---------- entrance hall: three pointed arches, the name over them, battlements ----------
  { const o={x0:VX1,x1:EX,z0:-EZ,z1:EZ}, FX=face('x',EX); block(o.x0,o.x1,o.z0,o.z1,0,EH,m.slab); const G=[],K=[],B=[]; const A=[-3.2,0,3.2]; A.forEach((s,i)=>C.lights(K,G,B,FX,s-1.15,s+1.15,i===1?3.5:.9,5.3,i===1?3:3,{warm:.6,tr:0}));
    C.wall(FX,-EZ,EZ,0,EH,'honey',{holes:[...A.map((s,i)=>[s-1.2,s+1.2,i===1?0:.8,5.4])]}); C.doors(FX,0,2.2,3.1,{q:C.DGREEN,fr:C.PORT[1],y0:.3}); mesh(B,m.black); mesh(G,m.pane); mesh(K); [face('z',EZ),flip(face('z',-EZ))].forEach(F=>C.perp(F,VX1,EX,0,EH,{n:1,floors:[[1.2,5.2]],pin:0,ends:0}));
    [-4.85,-1.6,1.6,4.85].forEach(z=>{ const k=[]; for(let j=0;j<6;j++) FX.bb(k,z-.32,z+.32,j*1.42+.02,(j+1)*1.42-.02,0,.8,shade(pick(C.HONEY),.14)); mesh(k); C.pinnacle(EX+.35,z,EH,2.8,{r:.34}); });
    C.leadroof(o,EH,{par:{w:.95,g:.65,h:.8,band:1}}); C.hsign(face('x',EX+.72),0,6.85,'WAR OFFICE',{size:1.12,pad:.5}); H.stairs(face('x',EX),-2.6,2.6,0,2,.16,.7,C.PORT[1]); [-5.9,5.9].forEach(z=>lampAt(face('x',VX1),z,4.6)); }

  // ---------- signals wing: three storeys, big dish and radome on the lead roof ----------
  { block(RX0,RX1,RZ0,RZ1,0,RH,m.slab); const f=[[1.1,3.6],[5.2,8],[9.2,11.8]]; C.perp(face('z',RZ1),RX0,RX1-1,0,RH,{n:4,floors:f}); C.perp(flip(face('z',RZ0)),RX0,RX1,0,RH,{n:4,floors:f,far:1}); C.wall(face('x',RX1),RZ0,RZ1,BH,RH,'honey');
    const y=C.leadroof(sig,RH); dishAt(1.4,y+.1,-16.6,3.5,-1.9,-.75); block(-.2,3,-18.2,-15,y,y+1.3,m.steel); dome(-3,y+1.2,-19.4,1.9,{q:[[226,228,226],[214,218,218],[234,236,234]],n:14,rows:4}); add(cy(1.9,2,1.2,14),m.steel,-3,y+.6,-19.4); [-1,4.6].forEach(x=>lampAt(face('z',RZ1),x,4.2)); }

  // ---------- command tower: arcaded plinth, ribbed shaft, great dials, lit gallery, spire, mast ----------
  { block(BX0,BX1,BZ0,BZ1,0,BH,m.slab); C.perp(face('x',BX1),BZ0,BZ1,0,BH,{n:4,floors:[[1,4.7]],warm:.4,pin:2.4}); C.perp(face('z',BZ1),BX0,BX1,0,BH,{n:4,floors:[[1,4.7]],warm:.35,pin:2.4}); [flip(face('z',BZ0)),flip(face('x',BX0))].forEach((F,i)=>C.wall(F,i?BZ0:BX0,i?BZ1:BX1,0,BH,'honey'));
    C.leadroof(pli,BH,{par:{w:1,g:.7,h:.85}}); const tip=C.clocktower(TX,TZ,TW,{y0:BH,y1:TS,dial:3.4,clock:9.3,roof:8.4,lantern:2.4,spire:7.4});
    const A=[]; A.push([bg([TX,tip-1,TZ],[TX,MTOP,TZ],.16,.07,6),[214,220,222]]); [tip+1.4,tip+3].forEach((y,k)=>{ const r=1.9-k*.7; A.push([bg([TX-r,y,TZ],[TX+r,y,TZ],.08,.08,4),[200,204,206]],[bg([TX,y,TZ-r],[TX,y,TZ+r],.08,.08,4),[200,204,206]]); [[-r,0],[r,0],[0,-r],[0,r]].forEach(([a,b])=>A.push([bg([TX+a,y-.9,TZ+b],[TX+a,y+.7,TZ+b],.06,.06,5),[200,204,206]])); }); mesh(A); add(new THREE.SphereGeometry(.32,8,6),m.flame,TX,MTOP+.2,TZ); }

  // ---------- vehicle wing: two pointed bays on the sunlit end ----------
  { block(GX0,GX1,GZ0,GZ1,0,GH,m.slab); const FX=face('x',GX1), FZ=face('z',GZ1); DOORS.forEach(([a,b],i)=>{ const c=(a+b)/2,k=[],w=b-a; FX.bx(a,b,.05,4.6,-.02,.03,m.black); if(!i) shutter(FX,a+.05,b-.05,.1,4.4,C.DGREEN); else { shutter(FX,a+.05,b-.05,3.3,4.4,C.DGREEN); bx(GX1-.3,GX1-.1,.05,.2,a,b,m.inC); } for(let j=0;j<8;j++){ const p=t=>[a+w*t,4.4+1.5*Math.pow(1-Math.abs(2*t-1),.6)]; FX.bar(k,p(j/8),p((j+1)/8),.42,.6,shade(pick(C.PORT),.1)); } FX.bb(k,a,b,4.4,5.2,0,.12,[40,44,46]); mesh(k); hazard(FX,a-.42,a,0,4.4,0,.5,1); hazard(FX,b,b+.42,0,4.4,0,.5,1); });
    C.wall(FX,GZ0,GZ1,0,GH,'honey',{holes:DOORS.map(([a,b])=>[a-.1,b+.1,0,5.1])}); C.perp(FZ,GX0,GX1,0,GH,{n:5,floors:[[1.1,6.9]]}); C.wall(flip(face('z',GZ0)),GX0,GX1,0,GH,'honey'); [GZ0+.5,GZ1-.5].forEach(z=>C.oct(GX1-.1,z,1.05,0,GH+2.6,{cap:'ogee',ch:3.2,slits:0}));
    const y=C.leadroof(veh,GH); H.truck(GX1+1.4,19.45,0,[98,106,66],'tarp'); unit(-1.6,y,17,2.6,1.3,3.2,2); { const S=[]; for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(S,3+i*1.7,4.5+i*1.7,y,y+.6,14.8+j*1.9,16.5+j*1.9,shade([96,142,150],.3)); mesh(S,m.pane); }
    { const S=[]; for(let i=0;i<3;i++) for(let j=0;j<4;j++) bb(S,GX1+i*1.4+.03,GX1+(i+1)*1.4-.03,0,.12,12.2+j*2.4+.03,12.2+(j+1)*2.4-.03,shade([150,150,146],.2)); mesh(S); } }

  // ---------- forecourt: path, railings, flag mast, booth and boom ----------
  { const S=[]; for(let i=0;i<13;i++) for(let j=0;j<2;j++) bb(S,EX+1.8+i*1.5+.03,EX+1.8+(i+1)*1.5-.03,0,.1,-2.2+j*2.2+.03,-2.2+(j+1)*2.2-.03,shade([176,172,162],.16)); bb(S,FLX-1.1,FLX+1.1,0,.4,FLZ+2.4,FLZ+4.6,C.PORT[1]); bb(S,FLX-1.4,FLX+1.4,0,.2,FLZ+2.1,FLZ+4.9,C.PORT[3]); mesh(S);
    flag(FLX,FLZ+3.5,15,.4,.8); { const r=H.root, cloth=r.children[r.children.length-1], g=H.group(0,0,0); g.name='flag'; g.add(cloth); }
    C.railings(22.3,2.8,22.3,9.4,{h:1.7,step:.6}); C.railings(3,9.4,22.3,9.4,{h:1.7,step:.6}); [2.8,9.4].forEach(z=>{ const o={x0:21.8,x1:22.8,z0:z-.5,z1:z+.5}; C.box(o,0,2.3,'honey',{len:.6,h:.5}); C.pinnacle(22.3,z,2.3,1.6,{r:.4,gilt:0}); });
    C.oct(21.2,-5.2,1.5,0,3.0,{cap:'spire',ch:2.6,slits:0}); { const g=[]; face('x',21.2+1.4).bb(g,-5.7,-4.7,1.2,2.5,0,.12,H.WARM[0]); mesh(g,m.pane); } C.boom(21.2,-3.3,5.2,{ax:'z'}); C.kiosk(8.4,-7.2,{k:1.25}); }
  { const P=[]; drum(P,22,-8.2,[86,112,66]); drum(P,21,-7.8,BLU); mesh(P); }
  mesh(L); mesh(Q,m.sign);
  tufts([[-23.4,23.2],[23,22.4],[-6.6,-23],[6.5,10.4]]);
} });
}
