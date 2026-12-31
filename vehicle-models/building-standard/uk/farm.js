// British barn (gb-farm), 3 × 3 tiles, finished building only: the same plan as `farm`. Kept: a row of three round stores on the sunny side, the tall elevator
// leg with spouts to every store and its blinking lights, the dryer behind it, the barn with a raised nave over two aisles, X-braced doors, bales, fuel tank.
// British: a Kent hop farm. The stores are red-brick oast houses with clay-tile cones and white tilted cowls, the dryer a slimmer fourth kiln, the barn is
// black weatherboard on a red-brick foot under steep clay-tile roofs, the leg is painted dark green with a white boarded head house.
{
const BX0=-19, BX1=4, BZ0=-3, BZ1=15;                 // machine barn
const NZ0=2.5, NZ1=9.5, NC=(NZ0+NZ1)/2;               // raised centre nave between the two aisles
const EA=7.6, ES=10.4, EN=12.8, RN=2.4, OV=.8;        // aisle eaves, aisle roof at the nave wall, nave eaves, nave rise, overhang
const BIX=13.4, BIZ=[-13.6,-4.3,5.0], BR=4.4, BH=24, CE=BH*.44, CT=BH*.82;   // oast houses: middle, radius, tip of the cowl, eave and head of the cone
const LX=6.6, LZ=8.2, LH=33, LW=1.2;                  // bucket elevator leg: lattice tower centre, head height, half width
const KZ=[9.55,10.45];                                // leg casings stand on the +Z face of the tower
const DX=2.2, DZ=-15.4, DR=2.5, DH=26.5;              // fourth kiln behind the leg
const W=[232,230,222], DK=[52,60,66], LT=[255,226,160], BK=[[42,40,39],[34,32,32],[51,48,46],[38,37,38]], GN=[[36,82,62],[30,72,54],[44,92,70]];

registerBuilding({ id:'gb-farm', name:'British Barn', role:'Grows, dries and stores grain · 3 × 3 tiles', dist:100, ty:12, seed:47,
// the warning lights on the elevator head house blink slowly
anim:{ frames:8, fps:6, run(root,t){ const dark=Math.round(t*8)%8>=5; root.traverse(o=>{ if(o.name==='beaconOn') o.visible=!dark; if(o.name==='beaconOff') o.visible=dark; }); } },

build(H){
  const C=GB(H), {flip}=C, {THREE,add,extrude,root,m,PI,cy,at,bg,bb,shade,pick,face,trim,hazard,shutter,mesh,GEO,block,lattice,pipe,YEL,tufts}=H;
  const xw=(pts,mt)=>{ const g=extrude(pts,BX1-BX0-.4,mt,0,root,0); g.rotation.y=-PI/2; g.position.x=(BX0+BX1)/2; };

  // ---------- barn: black boards on a brick foot, tall nave between two aisles, clay-tile roofs ----------
  { block(BX0+.1,BX1-.1,BZ0+.1,BZ1-.1,0,EA,m.slab); block(BX0+.1,BX1-.1,NZ0+.1,NZ1-.1,EA,EN,m.slab); xw([[BZ0+.1,EA],[NZ0,EA],[NZ0,ES]],m.black); xw([[NZ1,EA],[BZ1-.1,EA],[NZ1,ES]],m.black); xw([[NZ0,EN],[NZ1,EN],[NC,EN+RN]],m.black);
    const FZ=face('z',BZ1), FX=face('x',BX1), NF=face('z',NZ1), BF=1.2, y=k=>EA-(ES-EA)*OV/k, ya=y(BZ1-NZ1), yb=y(NZ0-BZ0), RH=RN+1.1;
    const SD=[-11.4,-4.2], MD=[-2.4,2.8], DH1=6.2, ND=[NZ0+.9,NZ1-.9], tf=z=>z<NZ0?EA+(ES-EA)*(z-BZ0)/(NZ0-BZ0):z>NZ1?EA+(ES-EA)*(BZ1-z)/(BZ1-NZ1):EN+RH*(1-Math.abs(z-NC)/((NZ1-NZ0)/2+OV))-.2;
    const front=(F,a,b,y1,{hs=[],P=[],w=1.35,h=1.8,top,y0=0}={})=>{ if(P.length) C.sash(F,P,w,h,{head:'plain',nx:3,ny:3,warm:.3}); const q=[...hs,...C.holes(P,w,h)]; if(!y0){ C.wall(F,a,b,.02,BF,'red',{holes:q}); const L=[]; F.bb(L,a,b,BF-.02,BF+.16,0,.3,W); hs.forEach(([p,r])=>F.bb(L,p,r,BF-.03,BF+.17,0,.02,W)); mesh(L); } C.boards(F,a,b,y0||BF+.16,y1,{cols:BK,w:.46,len:3.6,holes:q,top,vert:top?1:0}); };
    front(FZ,BX0+.1,BX1-.1,EA-.1,{hs:[[SD[0],SD[1],0,DH1+.2],[MD[0]-.6,MD[1]+.6,0,DH1+.7],[-18.1,-16.3,0,3.05]],P:[[-14.9,4.4],[-12.9,4.4]]});
    front(FX,BZ0+.1,BZ1-.1,EN+RH,{top:z=>tf(z)-.35,hs:[[ND[0]-.6,ND[1]+.6,0,6.9]],P:[[-.6,4.4],[12.4,4.4],[NC-.95,10.6],[NC+.95,10.6]]}); front(flip(face('x',BX0)),BZ0+.1,BZ1-.1,EN+RH,{top:z=>tf(z)-.35}); front(flip(face('z',BZ0)),BX0+.1,BX1-.1,EA-.1);
    const CW=[-16.4,-11.6,-6.8,-2].map(s=>[s,11.75]); front(NF,BX0+.1,BX1-.1,EN,{y0:ES-.1,P:CW,w:1.7,h:1.15}); front(flip(face('z',NZ0)),BX0+.1,BX1-.1,EN,{y0:ES-.1});
    const X0=BX0-OV,X1=BX1+OV,T={mat:'clay',s:.7}; C.seamroof({...T,kind:'lean',A:[X0,ya+.1,BZ1+OV],B:[X1,ya+.1,BZ1+OV],C:[X1,ES+.1,NZ1],D:[X0,ES+.1,NZ1],band:0}); C.seamroof({...T,kind:'lean',A:[X1,yb+.1,BZ0-OV],B:[X0,yb+.1,BZ0-OV],C:[X0,ES+.1,NZ0],D:[X1,ES+.1,NZ0],band:0}); C.seamroof({...T,kind:'gable',ax:'x',x0:BX0,x1:BX1,z0:NZ0,z1:NZ1,y:EN,h:RH,over:OV,band:0});
    C.teamline(FZ,BX0,BX1,EA-.62,{h:.42,d:.4}); C.teamline(FX,BZ0,BZ1,7.35,{h:.42,d:.4});
    // green braced doors, green shutters
const xdoor=(F,a,b,h)=>{ F.bx(a,b,.05,h,0,.1,m.black); const L=[],c=(a+b)/2,P=GN; for(let i=0;i<Math.round((b-a)/.9);i++){ const w=(b-a)/Math.round((b-a)/.9); F.bb(L,a+i*w+.04,a+(i+1)*w-.04,.1,h-.05,.08,.22,shade(pick(P),.18)); } [[a,c],[c,b]].forEach(([p,q])=>{ F.bb(L,p,q,.1,.38,.2,.36,W); F.bb(L,p,q,h-.4,h-.05,.2,.36,W); F.bb(L,p,p+.3,.1,h,.2,.36,W); F.bb(L,q-.3,q,.1,h,.2,.36,W); F.bar(L,[p+.2,.4],[q-.2,h-.4],.22,.34,W); F.bar(L,[p+.2,h-.4],[q-.2,.4],.22,.34,W); }); F.bb(L,a-.6,b+.6,h+.05,h+.45,0,.6,DK); mesh(L); };
    xdoor(FZ,SD[0],SD[1],DH1); [[FZ,...MD,DH1+.1],[FX,...ND,6.3]].forEach(([F,a,b,h])=>{ shutter(F,a,b,.1,h,GN[0]); hazard(F,a-.6,a,0,h+.1,0,.55,1); hazard(F,b,b+.6,0,h+.1,0,.55,1); F.bx(a-.8,b+.8,h+.1,h+.6,0,.9,m.steel); });
    { const L=[],Q=[]; FZ.bb(L,-18.1,-16.3,.1,3.05,0,.3,W); FZ.bb(L,-17.9,-16.5,.15,2.85,.15,.4,GN[1]); FZ.bb(L,-17.65,-16.75,1.8,2.6,.36,.44,[128,186,200]); FZ.bb(L,-18.3,-16.1,0,.2,0,1.1,[190,190,184]);
      [[FZ,-7.8,6.75],[FZ,.2,7.0],[FX,NC,7.1]].forEach(([F,s,y])=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); });
      // white corner boards, gutters, downpipes, bargeboards on the stepped gable
      [BX0+.1,BX1-.1].forEach(x=>FZ.bb(L,x-.2,x+.2,BF,EA-.15,.05,.34,W)); [BZ0+.1,NZ0,NZ1,BZ1-.1].forEach(z=>FX.bb(L,z-.2,z+.2,BF,tf(z)-.2,.05,.34,W)); [BX0-.3,-12.1,-3.3].forEach(x=>pipe(L,[[x,ya-.1,BZ1+OV],[x,ya-.6,BZ1+.4],[x,.15,BZ1+.4]],.13,W));
      const VG=(a,b)=>L.push([bg([BX1+OV+.1,a[1]+.16,a[0]],[BX1+OV+.1,b[1]+.16,b[0]],.22,.22,4),W]), e=NZ1-NC+OV; VG([BZ0-OV,yb],[NZ0,ES]); VG([BZ1+OV,ya],[NZ1,ES]); VG([NC-e,EN],[NC,EN+RH]); VG([NC+e,EN],[NC,EN+RH]);
      mesh(L); mesh(Q,m.sign); } }

  // ---------- oast houses: arched stoke hole and window in the brick drum ----------
  const kiln=(x,z,r,h)=>{ C.oast(x,z,r,h,{turn:.75}); const o={ring:C.PORT,cols:C.RED,warm:.3,rw:.24}; C.archwins(face('x',x+r+.05),[[z,.15]],1.7,2.7,{...o,glass:0,sill:0}); C.archwins(face('z',z+r+.05),[[x,4.6]],1.6,2.4,o); C.archwins(face('x',x+r+.05),[[z,5.2]],1.6,2.4,o); const L=[]; L.push([at(cy(r+.14,r+.14,.34,40),x,3.75,z),C.PORT[1]]); for(let i=0;i<5;i++) bb(L,x+r+.12,x+r+.3,.15,2.55,z-.8+i*.32+.02,z-.8+(i+1)*.32-.02,shade(GN[i%3],.1)); mesh(L); };
  BIZ.forEach(z=>kiln(BIX,z,BR,BH)); kiln(DX,DZ,DR,DH);

  // ---------- bucket elevator leg in dark green, boarded head house, spouts to every kiln ----------
{ const L=[],GQ=GN[2];
    lattice(L,[LX,0,LZ],[LX,LH,LZ],[1,0,0],[0,0,1],LW,GQ,.14); bb(L,LX-1.7,LX+1.7,0,.35,LZ-1.7,LZ+1.7,[160,158,152]);
    // casings from the boot to the head
    KZ.forEach(z=>{ bb(L,LX-.34,LX+.34,1.8,LH,z-.27,z+.27,GN[0]); for(let y=4;y<LH;y+=2.4) bb(L,LX-.42,LX+.42,y,y+.16,z-.35,z+.35,GN[1]); }); bb(L,LX-1.3,LX+1.3,0,2.2,LZ+1.0,LZ+2.9,GN[0]); bb(L,LX-1.4,LX+1.4,2.2,2.4,LZ+.9,LZ+3.0,DK);
    // landings with rails, ladder up the sunny side
    [11,21,30].forEach(y=>{ bb(L,LX-1.7,LX+1.7,y-.2,y,LZ-1.7,LZ+1.7,[120,126,130]); [[LX-1.7,LZ-1.7,LX+1.7,LZ-1.7],[LX+1.7,LZ-1.7,LX+1.7,LZ+1.7],[LX-1.7,LZ-1.7,LX-1.7,LZ+1.7]].forEach(([a,b,c,d])=>{ L.push([bg([a,y+1.05,b],[c,y+1.05,d],.05,.05,4),YEL],[bg([a,y+.55,b],[c,y+.55,d],.05,.05,4),YEL]); }); });
    for(let y=.6;y<LH;y+=.5) bb(L,LX+LW+.12,LX+LW+.2,y,y+.07,LZ-.35,LZ+.35,DK); [-.38,.38].forEach(o=>bb(L,LX+LW+.12,LX+LW+.22,.3,LH,LZ+o-.04,LZ+o+.04,DK));
    // head house: white boards under a clay hip
    { const o={x0:LX-1.6,x1:LX+1.6,z0:LZ-1.4,z1:LZ+2.6}; block(o.x0,o.x1,o.z0,o.z1,LH,LH+2.6,m.slab); C.faces(o).forEach(([F,a,b],i)=>{ C.boards(F,a,b,LH,LH+2.6,{cols:C.STUC,w:.42,holes:i<2?[[(a+b)/2-.5,(a+b)/2+.5,LH+.5,LH+1.5]]:[]}); if(i<2){ F.bb(L,(a+b)/2-.5,(a+b)/2+.5,LH+.5,LH+1.5,0,.12,GN[1]); C.teamline(F,a,b,LH+2.05,{h:.34,d:.3}); } }); C.seamroof({...o,y:LH+2.6,h:1.9,over:.3,mat:'clay',fine:.8,band:0,s:.6}); }
    L.push([at(cy(.85,.85,1.3,14),LX,LH-4.2,LZ),W],[at(new THREE.ConeGeometry(.85,1.0,14).rotateX(PI),LX,LH-5.35,LZ),GN[2]]); bb(L,LX-.3,LX+.3,LH-3.6,LH,LZ+.8,LZ+1.4,GN[0]);
    BIZ.forEach(z=>{ pipe(L,[[LX+.4,LH-5.6,LZ],[BIX-1.7,CE+5.4,z+.5]],.2,W); bb(L,BIX-2.6,BIX-1.2,CE+4.6,CE+5.6,z-.1,z+1.1,W); }); pipe(L,[[LX-.2,LH-5.6,LZ-.4],[DX+.6,19,DZ+1]],.2,W); bb(L,DX,DX+1.2,18,19.2,DZ+.4,DZ+1.6,W);
// dump pit with grate in front of the boot
    bb(L,LX-2.2,LX+2.6,0,.25,LZ+2.9,LZ+6.2,[156,154,148]); for(let i=0;i<9;i++) bb(L,LX-1.8+i*.48,LX-1.62+i*.48,.25,.32,LZ+3.2,LZ+5.9,[40,42,44]); hazard(face('z',LZ+6.2),LX-2.2,LX+2.6,.05,.3,0,.12,0);
    // unload conveyor from the bin bases along the yard to the boot
    pipe(L,[[BIX-BR-.4,1.0,BIZ[0]],[8.6,1.0,BIZ[0]],[8.6,1.0,LZ+1.9],[LX+1.3,1.0,LZ+1.9]],.3,GN[2]); BIZ.slice(0,2).forEach(z=>bb(L,8.2,9.0,0,.75,z-.3,z+.3,[150,148,142])); bb(L,8.2,9.0,0,.75,-9.2,-8.6,[150,148,142]); bb(L,8.2,9.0,0,.75,.2,.8,[150,148,142]);
    mesh(L);
[[LX-1.8,LZ-1.6],[LX+1.8,LZ+2.8]].forEach(([x,z])=>{ add(new THREE.SphereGeometry(.24,8,6),m.lamp,x,LH+2.85,z).name='beaconOn'; const d=add(new THREE.SphereGeometry(.24,8,6),m.dark,x,LH+2.85,z); d.name='beaconOff'; d.visible=false; }); }

// ---------- props: round hay bales, fuel tank ----------
  { const L=[];
    // round hay bales: net-wrapped, stacked against the barn front
    const HB=[[206,176,104],[194,162,92],[214,186,116]]; const bale=(x,y,z)=>{ const q=shade(pick(HB),.2); L.length=0; L.push([at(cy(.88,.88,1.3,16),x,y+.88,z,0,0,PI/2),q],[at(cy(.8,.8,1.34,16),x,y+.88,z,0,0,PI/2),q.map(a=>a*.82)]); [-.4,0,.4].forEach(o=>L.push([at(cy(.9,.9,.06,16),x+o,y+.88,z,0,0,PI/2),q.map(a=>a*.72)])); mesh(L); };
    [[-17.6,16.8],[-17.6,18.6],[-14.6,16.8]].forEach(([x,z])=>bale(x,0,z)); [[-16.2,16.8],[-16.2,18.6],[-13.2,16.8],[-13.2,18.6],[-14.6,18.6]].forEach(([x,z])=>bale(x,0,z)); [[-16.9,17.7],[-14,17.7]].forEach(([x,z])=>bale(x,1.6,z));
    // diesel tank on a bund at the far end
    const T=[]; bb(T,-20,-17.6,0,.5,4.6,9.4,[160,158,152]); T.push([at(cy(.95,.95,3.6,16),-18.8,1.6,7,PI/2),GN[1]]); [-1.2,1.2].forEach(o=>bb(T,-19.4,-18.2,.5,.9,7+o-.2,7+o+.2,DK)); mesh(T); }
  tufts([[-19.6,12.4],[4.8,15.6],[18.6,-8.8],[-2,-18.6],[11.8,17.6]]);
} });
}
