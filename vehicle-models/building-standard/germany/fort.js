// German fortress (de-fort), 5 × 5 tiles: the same plan as `fort`. Kept: battered plinth right round the lot, thick curtain walls with a walk, four round
// corner towers, the twin-drum gatehouse on the sunny +X side, the stepped citadel in the middle with the main gun on its roof (group `turret`) and the mast.
// German: a castle on the Rhine kept in service. Brown rubble walls with battlements, towers of different height under tall slate cones, two of them with a
// timbered gallery, a cream keep with red sandstone corners, slate roof with dormers and a stepped gable to the gate, the board BURG over a timbered bridge room.
{
// ---------- every number (metres) ----------
const P0=22.4, PH=4.4;                                        // plinth: half width, height
const W=20.7, WT=4.6, WH=13.4;                                // curtain wall: outer half width, thickness, walk height
const BC=17.6, BR=5.3;                                        // corner towers: centre, radius
const TOW=[{x:BC,z:BC,h:15.6,c:9.6},{x:BC,z:-BC,h:19.4,c:11.6,g:1},{x:-BC,z:BC,h:19.4,c:11.6,g:1},{x:-BC,z:-BC,h:21.4,c:12}];   // height of the shaft, of the cone; g = timbered gallery
const GZ=3.9, GY=7.2, GD=4.0, GX=17.4, GTH=18.2, DZ=GZ+GD-.3; // gate: half width, height, drum radius, centre, height
const KX0=-13.2, KX1=8.6, KZ=10.6, KE=17.6, KT=22.4;          // keep: plan, eave, deck round the upper block
const UX0=-11.2, UX1=4.2, UZ=7.8, UT=29.2;                    // upper block, its gun deck
const MX=-8.6, MZ=-4.6, MH=43;                                // signals mast
const RUN=BC-BR*.72, GW=GZ+GD*2-.6;                           // half length of a wall run; what the gatehouse takes out of the +X run
const RUB=[[158,140,118],[146,128,107],[172,154,130],[136,119,100],[164,150,132]], FOOT=[[128,116,102],[118,106,92],[138,126,112]];
const DK=[52,56,60], LT=[255,226,160], CAMO=[[84,96,68],[106,74,52],[48,50,50]];

registerBuilding({ id:'de-fort', name:'German Fortress', role:'Hardened citadel, holds 12 infantry · 5 × 5 tiles', dist:138, ty:15, seed:733,

build(H){
  const C=DE(H), {flip,facet}=C, S=C.SAND, Q=C.QUADER;
  const {THREE,m,PI,mesh,bb,bx,bg,add,at,GEO,cy,shade,pick,face,group,merge,trim,glaze,lattice,hazard,shutter,tufts}=H;
  const L=[], N=[], lamp=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,1,DK); F.bb(N,s-.32,s+.32,y-.12,y,.12,.9,LT); };
  const sides=(x0,x1,z0,z1)=>[[face('x',x1),z0,z1],[face('z',z1),x0,x1],[flip(face('x',x0)),z0,z1],[flip(face('z',z0)),x0,x1]];
  // block whose outer side leans in from d0 at its foot to d1 at its top
  const wedge=(L,F,s0,s1,y0,y1,d0,d1,q)=>{ F.bb(L,s0,s1,y0,y1,0,d0,q); const g=L[L.length-1][0],P=g.attributes.position,i=F.ax==='x'?'X':'Z',o=F.sg||1; for(let k=0;k<P.count;k++) if(Math.abs(P['get'+i](k)-F.p)>d0-.01) P['set'+i](k,F.p+o*(P.getY(k)>(y0+y1)/2?d1:d0)); g.computeVertexNormals(); };

  // ---------- plinth: battered rubble in four courses, sandstone ledge ----------
  { const I=P0-1.5; sides(-I,I,-I,I).forEach(([F],k)=>(k?[[-P0,P0]]:[[-P0,-GZ-.8],[GZ+.8,P0]]).forEach(([a,b])=>{ F.bx(a+(a===-P0?1.5:0),b-(b===P0?1.5:0),0,PH-.2,-4.6,.1,m.deck); const n=Math.round((b-a)/1.7),e=(b-a)/n,r=5; for(let j=0;j<r;j++) for(let i=-1;i<n;i++){ const s=a+(i+(j%2)*.5)*e,s0=Math.max(a+.15+j*.2,s),s1=Math.min(b-.15-j*.2,s+e); if(s1-s0>.3) wedge(L,F,s0+.04,s1-.04,j*PH/r+.03,(j+1)*PH/r-.03,1.5-j*.25+H.R()*.08,1.27-j*.25,shade(pick(j?RUB:FOOT),.26)); }
    const c=Math.round((b-a)/2.1); for(let i=0;i<c;i++) F.bb(L,a+.9+i*(b-a-1.8)/c+.03,a+.9+(i+1)*(b-a-1.8)/c-.03,PH-.05,PH+.22,-1.1,.42,shade(Q[3],.12)); })); }

  // ---------- curtain walls: rubble, arrow slits in red sandstone, two buttresses a side, frieze and battlements, paved walk ----------
  sides(-W,W,-W,W).forEach(([F],i)=>(i?[[-RUN,RUN]]:[[-RUN,-GW],[GW,RUN]]).forEach(([a,b])=>{ const l=b-a,n=Math.max(1,Math.round(l/4.4)),P=C.spread(a,b,n), hs=P.map(s=>[s-.5,s+.5,7.2,9.6]);
    F.bx(a,b,PH-.2,WH,-WT,0,m.deck); C.wall(F,a,b,PH,WH,'tuff',{cols:RUB,holes:hs,len:1.5,h:.72}); hs.forEach(([c,d,u,v])=>{ F.bx(c,d,u,v,-.3,.03,m.black); F.bb(L,c-.3,d+.3,v,v+.35,0,.4,S[2]); F.bb(L,c-.3,d+.3,u-.3,u,0,.4,S[2]); [c-.3,d].forEach(s=>F.bb(L,s,s+.3,u,v,0,.34,shade(S[0],.1))); });
    if(n>2) for(let k=1;k<n;k+=2){ const s=a+l*k/n; for(let j=0;j<6;j++) wedge(L,F,s-.8,s+.8,PH+j*1.0+.03,PH+j+.97,1.5-j*.23,1.27-j*.23,shade(pick(Q),.2)); }
    if(i<2) trim(F,a+.1,b-.1,WH-1.75,.3); C.bogenfries(F,a,b,WH+.05,{h:1.05,w:1.3,d:.55,q:Q[3]}); C.zinnen(C.off(F,.4),a,b,WH+.05,{w:1.35,h:1.55,t:.7,cols:RUB,cap:Q[2]});
    const k=Math.round(l/2.2); for(let q=0;q<k;q++) for(let j=0;j<2;j++) F.bb(L,a+q*l/k+.04,a+(q+1)*l/k-.04,WH,WH+.12,-WT+j*WT/2+.04,-WT+(j+1)*WT/2-.04,shade(Q[3],.2)); [.6,1.1].forEach(y=>F.bb(L,a,b,WH+y,WH+y+.09,-WT+.1,-WT+.19,C.EICHE)); for(let q=0;q<=k;q++) F.bb(L,a+q*l/k-.07,a+q*l/k+.07,WH,WH+1.2,-WT+.08,-WT+.22,C.EICHE); }));

  // ---------- corner towers: two open crowns with a cone behind the battlements, two timbered galleries ----------
  TOW.forEach(({x,z,h,c,g},i)=>{ const o=Math.atan2(z,x), r2=6.45;
    C.rundturm(x,z,BR+.9,0,PH,{cols:FOOT,h:.88,len:1.6,taper:.94}); const sl=[]; [-1.05,0,1.05].forEach((d,k)=>[8.4,h-3.4].forEach((y,j)=>{ if(y<h-2) sl.push([o+d+(j?.5:0),y,.8,2]); })); C.rundturm(x,z,BR,PH-.1,h,{cols:RUB,h:.75,len:1.5,slits:sl});
    { const R=[]; C.ringbox(R,x,z,PH+.1,BR,{h:.4,d:.6,n:24,q:Q[3]}); C.ringbox(R,x,z,h-5.6,BR-.04,{h:.4,d:.3,n:24,q:S[1]}); mesh(R); }
    C.kragsteine(x,z,h-1.1,h+.6,BR,r2,{n:22,q:S[2]});
    if(g){ const n=12,w=r2*Math.tan(PI/n),y0=h+.6,y1=h+4.4; add(cy(r2-.02,r2-.02,y1-y0,n).rotateY(PI/2-PI/n),m.black,x,(y0+y1)/2,z); for(let k=0;k<n;k++){ const f=facet(x,z,r2,k*2*PI/n); C.fachwerk(f,-w,w,y0,y0+1.9,{step:1.7,w:.3,pat:['x']}); glaze(f,-w+.15,w-.15,y0+2.05,y1-.3,3,1,{warm:.3,fr:0}); [[-w-.04,-w+.2],[w-.2,w+.04]].forEach(([a,b])=>f.bb(L,a,b,y0,y1,0,.34,shade(C.EICHE,.15))); f.bb(L,-w-.05,w+.05,y0+1.85,y0+2.08,0,.42,shade(C.HOLZ[1],.1)); f.bb(L,-w-.05,w+.05,y0-.2,y0+.12,0,.45,shade(C.HOLZ[2],.1)); f.bb(L,-w-.05,w+.05,y1-.3,y1,0,.36,shade(C.HOLZ[1],.1)); }
      C.kegel(x,z,y1+.2,7.05,c,{mat:'schiefer',n:26,flare:.13}); }
    else { const y=h+.6,n=20,A=[]; add(cy(r2-.1,r2-.1,.3,24),m.deck,x,y,z); C.ringbox(A,x,z,y+.4,r2-.55,{h:.8,d:.6,n,q:RUB[0],v:.3}); C.ringbox(A,x,z,y+1.35,r2-.55,{h:1.1,d:.6,n,every:2,q:RUB[2],v:.2}); C.ringbox(A,x,z,y+2,r2-.65,{h:.2,d:.8,n,every:2,q:Q[2],w:1.05}); mesh(A); C.rundturm(x,z,4.3,y,y+3.6,{cols:C.PUTZ,h:.9,len:1.4,slits:[-.8,0,.8,PI].map(d=>[o+d,y+2.2,.8,1.4])}); C.kegel(x,z,y+3.8,5.0,c,{mat:'schiefer',n:22}); }
    });

  // ---------- gatehouse: two drums under slate cones, deep arch, timbered room over the passage with the board ----------
  [-1,1].forEach(s=>{ const z=s*DZ; C.rundturm(GX,z,GD+.8,0,PH,{cols:FOOT,h:.88,len:1.5,taper:.94}); C.rundturm(GX,z,GD,PH-.1,GTH,{cols:Q,h:.8,len:1.45,slits:[-.35,.55,1.3].flatMap((a,k)=>[[a*1,8,.6,1.8],[a+.25,12.2,.8,1.8]])}); C.kragsteine(GX,z,GTH-.8,GTH,GD,GD+.45,{n:18,q:S[2]}); const B=[]; C.ringbox(B,GX,z,GTH-1.75,GD,{h:.5,d:.28,n:20,q:[1,1,1],gap:.12}); mesh(B.map(e=>e[0]),m.team); C.kegel(GX,z,GTH+.25,GD+.85,s>0?6.6:9.2,{mat:'schiefer',n:20,band:0,ball:.9}); });
  { const x1=GX+1.6, F=face('x',x1), y0=GY+.6, fy=12.7, y1=16.4; bx(x1-6.6,x1-3,0,y0,-GZ,GZ,m.black); bx(x1-6.6,x1,y0,y1,-GZ,GZ,m.deck);
    C.archwins(F,[[0,0]],6.6,GY,{cols:Q,ring:[S[2],S[0]],rw:.8,rd:.7,glass:0,nx:4}); [-1,1].forEach(e=>{ const a=e>0?3.3:-4.1; for(let j=0;j<5;j++) F.bb(L,a,a+.8,j*.78+.02,j*.78+.76,-2.6,.75,shade(pick(S),.14)); });
    { const G=face('x',x1-.05); for(let i=0;i<11;i++) G.bb(L,-3.2+i*.58+.03,-3.2+(i+1)*.58-.03,.15,Math.min(3.8+Math.sqrt(Math.max(0,3.25**2-(-2.9+i*.58)**2)),GY-.3),.1,.3,shade(pick(C.HOLZ),.2)); [1,3.1,5].forEach(y=>G.bb(L,-3.1+(y>4?.5:0),3.1-(y>4?.5:0),y,y+.3,.3,.42,DK)); G.bb(L,-.1,.1,.15,6.9,.28,.44,DK); }
    C.wall(F,-GZ,GZ,GY,fy,'quader',{k:.9}); C.vorkragung(F,-GZ,GZ,fy,.4,{step:.8}); const F2=C.off(F,.45), P=[-2.5,0,2.5].map(s=>[s,14.9]); F.bx(-GZ,GZ,fy,y1,-1,.42,m.black); C.fachwerk(F2,-GZ,GZ,fy+.25,y1,{step:1.7,w:.24,holes:C.holes(P,1.2,1.5)}); C.fenster(F2,P,1.2,1.5,{rahmen:'holz',warm:.4}); C.hsign(F,-.3,10.4,'BURG',{size:1.5,art:'dunkel',pad:.35});
    C.seamroof({kind:'gable',mat:'schiefer',x0:x1-6.4,x1:x1+.45,z0:-GZ-.6,z1:GZ+.6,y:y1,h:3.6,over:.2,ax:'z',gable:0,overl:0,verge:0}); hazard(F,-4.1,-3.35,0,2.6,.76,.86,1); hazard(F,3.35,4.1,0,2.6,.76,.86,1); lamp(F,-2.9,GY+.9); lamp(F,2.9,GY+.9); }
  for(let i=0;i<4;i++) for(let j=0;j<5;j++) bb(L,18.4+i*1+.04,19.4+i-.04,0,.16,-3.2+j*1.28+.04,-3.2+(j+1)*1.28-.04,shade(pick(Q),.2)); for(let i=0;i<8;i++) bb(L,22.0,22.2,1.05,1.25,-3.3+i*.8,-2.5+i*.8,i%2?[200,40,30]:[236,236,230]); bb(L,21.8,22.4,0,1.35,-3.9,-3.3,S[1]); bb(L,21.9,22.3,0,1,3.1,3.4,S[1]);

  // ---------- keep: cream render on a rubble foot, sandstone corners, slate skirt with dormers ----------
  { const hi=11.2, y2=14.9, o={kind:'skirt',mat:'schiefer',x0:KX0,x1:KX1,z0:-KZ,z1:KZ,y:KE,h:KT-KE,run:2.0,over:.7}; bx(KX0,KX1,0,KE,-KZ,KZ,m.deck);
    sides(KX0,KX1,-KZ,KZ).forEach(([F,a,b],k)=>{ const P=C.spread(a+1,b-1,k%2?6:6).filter(s=>k||Math.abs(s)>5).map(s=>[s,y2]); C.fenster(F,P,1.4,2.2,{rahmen:'sand',style:'stone',warm:.3}); C.wall(F,a,b,0,hi-3,'tuff',{cols:RUB,holes:k?[]:[[-3,3,0,6]]}); C.wall(F,a,b,hi-3,KE,'putz',{holes:C.holes(P,1.4,2.2)}); C.stringcourse(F,a,b,hi-3,{h:.4,d:.4,q:S[1]}); if(k<2) trim(F,a,b,KE-.9,.36); });
    [[KX1,KZ,1,1],[KX1,-KZ,1,-1],[KX0,KZ,-1,1],[KX0,-KZ,-1,-1]].forEach(([x,z,i,j])=>C.quoins(x,z,hi-2.8,KE-.4,i,j,{h:.85,l:1.5,q:S[2]}));
    const y=C.seamroof(o).top; C.gauben(o,'z+',[-10,-6.4,-2.8,.8,4.4],{t:.14,w:1.7,h:1.2}); C.gauben(o,'x+',[-8.2,8.2],{t:.14,w:1.7,h:1.2}); C.gauben(o,'z-',[-8,-3,2],{t:.14,w:1.7,h:1.2});
    // hall behind the gate with a stepped gable, foot on the keep wall
    const F=face('x',KX1), a=5.0; bx(KX1-6,KX1-.05,KE-1,KE+2.6,-a+.05,a-.05,m.slab); C.wall(F,-a,a,8.2,KE+2.6,'putz',{holes:C.holes([[-2.6,15.6],[0,15.6],[2.6,15.6]],1.5,2.8)}); C.fenster(F,[[-2.6,15.6],[0,15.6],[2.6,15.6]],1.5,2.8,{rahmen:'sand',style:'stone',warm:.4}); [face('z',a),flip(face('z',-a))].forEach(G=>C.wall(G,KX1-5,KX1,KE,KE+2.6,'putz',{})); C.quoins(KX1,a,KE-.5,KE+2.4,1,1,{h:.8,l:1.3,q:S[2]}); C.quoins(KX1,-a,KE-.5,KE+2.4,1,-1,{h:.8,l:1.3,q:S[2]});
    C.seamroof({kind:'gable',mat:'schiefer',x0:UX1-.2,x1:KX1-.8,z0:-a,z1:a,y:KE+2.6,h:5.2,over:.4,ax:'x',gable:0,overl:0,verge:0,band:0}); C.giebel(F,-a,a,KE+2.6,KE+11.2,{n:4,cols:C.KALK,ncols:S,cap:S[2],bands:[],win:1.5,t:.8}); trim(F,-a,a,KE+2.6,.4);
    // upper block: rubble tower with a battlemented gun deck
    bx(UX0,UX1,KT-2,UT,-UZ,UZ,m.deck); sides(UX0,UX1,-UZ,UZ).forEach(([F,a,b],k)=>{ const P=C.spread(a+.8,b-.8,5).map(s=>[s,y+2.9]); if(k){ C.fenster(F,P,1.3,2,{rahmen:'sand',style:'stone',warm:.35}); } C.wall(F,a,b,y-.6,UT,'quader',{holes:k?C.holes(P,1.3,2):[]}); if(k<2) trim(F,a,b,UT-1.55,.36); C.bogenfries(F,a,b,UT+.05,{h:1.0,w:1.2,d:.5,q:S[2]}); C.zinnen(C.off(F,.35),a-.35,b+.35,UT+.05,{w:1.2,h:1.35,t:.6,cols:Q,cap:S[1]}); });
    for(let i=0;i<7;i++) for(let j=0;j<7;j++) bb(L,UX0+.1+i*2.17+.04,UX0+.1+(i+1)*2.17-.04,UT,UT+.12,-UZ+.1+j*2.2+.04,-UZ+.1+(j+1)*2.2-.04,shade(Q[3],.2));
    { const F=face('x',KX1); shutter(F,-2.2,2.2,.1,5,C.MOOS); hazard(F,-2.9,-2.2,0,5.2,0,.6,1); hazard(F,2.2,2.9,0,5.2,0,.6,1); }
    // oriel with a cone on the keep's near corner
    { const x=KX1-.2,z=KZ-.2; C.kragsteine(x,z,KE-5.4,KE-3.4,.9,1.75,{n:12,q:S[2]}); C.rundturm(x,z,1.75,KE-3.4,KE+1.6,{cols:C.PUTZ,h:.85,len:1.1,slits:[[.1,KE-.9,.7,1.8],[1.4,KE-.9,.7,1.8]]}); C.kegel(x,z,KE+1.8,2.35,5.6,{mat:'schiefer',n:14,fine:.85,ball:.7,band:0}); } C.schornstein(KX0+2.2,KZ-3.0,KE+2,KT+4,{w:1.3,d:1.8,mat:'schiefer'}); }

  // ---------- main turret on the gun deck (group and tubes measured by tools/kit.mjs) ----------
  { const g=group(.0,UT+.2,1.2); g.name='turret'; g.rotation.y=-.5; g.scale.setScalar(1.42); const L=[], ST=[96,102,98]; L.push([at(cy(1.75,1.95,.5,22),0,.25,0),ST],[at(cy(1.5,1.5,.2,22),0,.55,0),[70,78,80]]);
    const hull=(p,z,q)=>{ const s=new THREE.Shape(p.map(a=>new THREE.Vector2(...a))),e=new THREE.ExtrudeGeometry(s,{depth:2*z,bevelEnabled:false}); e.translate(0,0,-z); L.push([e.toNonIndexed(),q]); };
    hull([[-1.9,.6],[1.3,.6],[1.66,1.05],[1.5,1.5],[.5,2.05],[-1.6,2.05],[-1.9,1.6]],1.05,CAMO[0]); hull([[-1.7,.62],[.9,.62],[1.2,1.05],[.9,1.45],[.2,1.85],[-1.5,1.85]],1.42,CAMO[0]);
    bb(L,-1.3,-.3,2.05,2.35,-.75,.25,CAMO[1]); bb(L,.0,.5,2.05,2.6,.35,.85,[92,100,102]); bb(L,.5,.56,2.15,2.5,.42,.78,[40,66,78]); L.push([at(cy(.34,.34,.14,12),-.8,2.4,-.25),CAMO[2]]); for(let i=0;i<4;i++) bb(L,-1.55+i*.5,-1.2+i*.5,.8,1.6,1.42,1.5,CAMO[(i+1)%3]); bb(L,-1.0,.0,2.05,2.09,-1.0,.9,CAMO[1]); L.push([bg([-1.5,2.05,.8],[-1.5,4.2,.8],.035,.02,4),DK]);
    [-.35,.35].forEach(q=>{ L.push([at(cy(.13,.16,4.4,12),3.95,1.2,q,0,0,-PI/2),[74,80,74]],[at(cy(.2,.2,.7,12),5.85,1.2,q,0,0,-PI/2),[50,54,52]],[at(cy(.19,.19,.9,12),2.5,1.2,q,0,0,-PI/2),CAMO[1]]); }); add(merge(L),m.any,0,0,0,g); }
  // ---------- signals mast ----------
  { const r=UT+.12; bb(L,MX-1.3,MX+1.3,r,r+.7,MZ-1.3,MZ+1.3,S[1]); lattice(L,[MX,r+.7,MZ],[MX,MH,MZ],[1,0,0],[0,0,1],.62,[208,214,216],.12); [MH-2.6,MH-6].forEach(h=>[[.95,0],[-.95,0],[0,.95],[0,-.95]].forEach(([a,b])=>bb(L,MX+a-.18,MX+a+.18,h,h+2,MZ+b-.18,MZ+b+.18,[232,234,232]))); bb(L,MX-2.4,MX+2.4,MH-7.4,MH-7.2,MZ-.08,MZ+.08,DK); L.push([bg([MX,MH,MZ],[MX,MH+2.6,MZ],.08,.04,4),DK]); add(GEO(1.5,.9,1.5),m.team,MX,MH-3.6,MZ); add(new THREE.SphereGeometry(.26,8,6),m.lamp,MX,MH+2.7,MZ); }
  mesh(L); mesh(N,m.sign);
  tufts([[P0+.7,-15],[P0+.6,14.6],[-9,P0+.6],[9,P0+.6],[-P0-.4,5],[3,-P0-.4],[P0+.5,18],[17,P0+.5]]);
} });
}
