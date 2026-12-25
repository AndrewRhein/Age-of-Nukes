// Iranian university (ir-university), 4 × 4 tiles: the same plan as `university`. Kept: the tall clock tower over the library in the sunlit
// corner, the two lecture halls whose roofs step up like the seating inside them with clerestory glass in each riser, the atrium that joins them,
// the entrance to the sun and the paths over the small lawn.
// Iranian: the clock tower is a white gate tower of flared concrete ribs on four spread feet, with a deep tiled arch in every face and turquoise tile between
// the ribs; a turquoise dome with a white net over the atrium instead of the glass ridge; a tall tiled portal with the board دانشگاه (university);
// halls in buff brick with glazed diamonds and pointed windows, a travertine arcade, a library of deep pointed bays, a turquoise pool on the lawn.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const AX0=-20, AX1=-3, AZ0=-20, AZ1=4, AH0=10, ADH=2.4, AN=4;     // big lecture hall: rakes up toward -X
const BX0=-20, BX1=8, BZ0=7, BZ1=20, BH0=7, BDH=2.2, BN=3;        // small lecture hall: rakes up toward -Z
const AD=1.15, BW=BZ1-AD, BA=7;                                   // depth of the arcade, the wall behind it, its arches
const IX0=-3, IX1=13, IZ0=-11, IZ1=7, IE=9.5;    // atrium: box, roof
const LX0=-3, LX1=11.6, LZ0=-20, LZ1=-11, LH=19;                  // library block
const TCX=15.4, TCZ=-15.4, GT=39, SPIRE=55, GAH=16.5, GAU=.46, CKY=31, CKR=2.15;   // gate tower: middle, top, tip of the aerial, its arches (height, share of the face), clocks
const hw=y=>y<22?2.95+2.25*Math.pow(1-y/22,2.1):2.95+1.05*Math.pow((y-22)/(GT-22),1.6);       // half its width at a height
const PC=-1.9, PW=13, PH=16.2, PD=3.5;                            // tiled portal: middle, width, height, depth
const DMX=4.4, DMZ=-2, DMR=5.7, DMD=2.4;                          // dome over the atrium
const DK=[52,60,66], LT=[255,226,160], BRONZE=[28,150,140];
const aw=(AX1-AX0)/AN, bw=(BZ1-BZ0)/BN, FOY=[[17.0,3.6],[13.5,6.2],[9.2,8.2]];     // arches of the foyer: place, height
const AT=[0,1,2,3].map(i=>({x0:AX1-(i+1)*aw,x1:AX1-i*aw,z0:AZ0,z1:AZ1,h:AH0+i*ADH})), BT=[0,1,2].map(i=>({x0:BX0,x1:BX1,z0:BZ1-(i+1)*bw,z1:BZ1-i*bw,h:BH0+i*BDH}));
const ah=x=>AH0+ADH*Math.min(AN-1,Math.max(0,Math.floor((AX1-x)/aw))), bh=z=>BH0+BDH*Math.min(BN-1,Math.max(0,Math.floor((BZ1-z)/bw)));
const lib={x0:LX0,x1:LX1,z0:LZ0,z1:LZ1}, atr={x0:IX0,x1:IX1,z0:IZ0,z1:IZ1};
const RF={ a:AT.map((o,i)=>({kind:'flat',...o,y:o.h,over:.32,p:i===3?.8:.42,band:i===3||!i?1:0,bh:.34,ax:'z'})), b:BT.map((o,i)=>({kind:'flat',...o,y:o.h,over:.32,p:i===2?.8:.42,band:i===1?0:1,bh:.34,ax:'x'})),
  lib:{kind:'flat',...lib,y:LH,over:.6,p:.95,ax:'x',merlons:{w:1.6,h:1.15}}, atr:{kind:'flat',...atr,y:IE,over:.3,p:.8,ax:'z'} };

const kit=H=>{
  const C=IR(H), {flip}=C, {THREE,m,PI,bb,bg,at,cy,GEO,add,shade,pick,face,mesh,block,glaze,R}=H;
  RF.lib.cols=C.TRAV; RF.b.forEach(r=>r.cols=C.TRAV); RF.lib.merlons.cols=C.TRAV; RF.atr.cols=C.TRAV;
  // stepped front of the big hall: one tall arch in every tread
  const frontA=(glass=1,{cols=C.JER,top=0}={})=>AT.forEach((o,i)=>{ const F=face('z',AZ1),c=(o.x0+o.x1)/2,h=o.h-4.2,P=[[c,2.4]]; C.archwins(F,P,2.4,h,{glass,warm:.22,ny:Math.round(h/1.5)}); C.wall(F,o.x0,o.x1,.02,.9,'base'); C.wall(F,o.x0,o.x1,.9,o.h-.25,'buff',{glaze:glass?1:0,holes:C.archholes(P,2.4,h)}); });
  const backs=()=>{ AT.forEach(o=>C.wall(flip(face('z',AZ0)),o.x0,o.x1,.02,o.h-.25,'stone',{k:1.3})); C.wall(flip(face('x',AX0)),AZ0,AZ1,.02,AT[3].h-.25,'stone',{k:1.3}); BT.forEach(o=>C.wall(flip(face('x',BX0)),o.z0,o.z1,.02,o.h-.25,'stone',{k:1.3})); C.wall(flip(face('z',BZ0)),BX0,BX1,.02,BT[2].h-.25,'stone',{k:1.3}); };
  // small hall: deep arcade on the long front, three arches that grow with the seating on the foyer end
  const blocksB=()=>BT.forEach((o,i)=>block(BX0,BX1,o.z0,i?o.z1:BW,0,o.h,m.slab));
  const frontB=(glass=1)=>{ const F=face('z',BW),X=face('x',BX1); block(BX0,BX1,BW,BZ1,0,.3,m.slab); C.arcade(F,BX0,BX1,BA,.3,BH0-.55,{d:AD,pier:.95,ah:5,cols:C.TRAV,back:glass?'glass':'dark',warm:.35}); C.wall(X,BW,BZ1,5.5,BH0-.25,'stone',{k:1}); C.wall(flip(face('x',BX0)),BW,BZ1,.3,BH0-.25,'stone',{k:1}); block(BX0,BX1,BW-.1,BZ1-.05,BH0-.4,BH0-.05,m.slab);
    FOY.forEach(([s,h],i)=>{ const P=[[s,.35]],w=i?2.7:2.0,o=BT[i],z1=i?o.z1:BW; C.archwins(X,P,w,h,{glass,warm:.35,sill:0,ny:Math.round(h/1.5)}); C.wall(X,o.z0,z1,.02,o.h-.25,'buff',{glaze:glass?1:0,holes:C.archholes(P,w,h)}); }); };
  // riser glass of the halls; glass 0 = dark strips
  const risers=(glass=1)=>{ const L=[]; AT.slice(0,3).forEach(o=>{ const F=face('x',o.x0); if(glass) glaze(F,AZ0+.5,AZ1-.5,o.h+.6,o.h+ADH-.32,18,1,{warm:.22,fr:0}); else F.bx(AZ0+.5,AZ1-.5,o.h+.6,o.h+ADH-.32,0,.06,m.black); F.bb(L,AZ0,AZ1,o.h+.3,o.h+.6,0,.4,C.WHITEB[1]); }); BT.slice(0,2).forEach(o=>{ const F=face('z',o.z0); if(glass) glaze(F,BX0+.5,BX1-.5,o.h+.6,o.h+BDH-.32,21,1,{warm:.22,fr:0}); else F.bx(BX0+.5,BX1-.5,o.h+.6,o.h+BDH-.32,0,.06,m.black); F.bb(L,BX0,BX1,o.h+.3,o.h+.6,0,.4,C.WHITEB[1]); }); mesh(L); };
  // library: grid of deep concrete cells above the atrium roof
  const library=(glass=1)=>{ block(LX0,LX1,LZ0,LZ1,0,LH,m.slab); const F=face('z',LZ1),B=flip(face('z',LZ0)),G=face('x',LX1); const e=C.eggcrate(F,LX0,LX1,11.6,LH-.35,{nx:7,ny:3,d:.6,t:.34,sill:0,glass,warm:.22}); C.wall(F,LX0,LX1,IE-1,11.6,'conc'); const g=C.eggcrate(B,LX0,LX1,4,LH-.35,{nx:7,ny:5,d:.5,t:.34,glass}); C.wall(B,LX0,LX1,.02,4,'conc'); C.wall(flip(face('x',LX0)),LZ0,LZ1,10,LH-.2,'conc'); };
  // atrium: a travertine hall with pointed glass to the shade, the dome over it, the tiled portal to the sun
  const atrium=(glass=1,{portal:pt={}}={})=>{ const FX=face('x',IX1),FZ=face('z',IZ1); block(IX0,IX1,IZ0,IZ1,0,IE,m.slab); const P=[[10.5,.6]],h=6.6; C.archwins(FZ,P,3.4,h,{glass,warm:.3,ny:4,nx:4}); C.wall(FZ,BX1,IX1,.02,IE,'trav',{holes:C.archholes(P,3.4,h)}); const hole=C.iwan(FX,PC,PW,PH,{d:PD,bk:1.1,yb:IE+.8,b:1.35,aw:7.8,ah:9.1,...pt}); C.wall(FX,IZ0,IZ1,.02,IE,'trav',{holes:[hole]}); if(glass) C.frieze(FZ,BX1,IX1,IE-.85,{h:1,d:.25}); };
  const dome=(o={})=>C.dome(DMX,DMZ,IE+.05,DMR,{drum:DMD,...o});
  // ---- the gate tower. A point of face f (0 +X, 1 +Z, 2 -X, 3 -Z): u = -1..1 across it, v up, k out of it
  const gmap=(f,x=TCX,z=TCZ,yo=0)=>(u,v,k)=>{ const w=hw(v),d=w+k,s=u*w+(Math.abs(u)>.97?Math.sign(u)*k:0); return f===0?[x+d,v-yo,z+s]:f===1?[x+s,v-yo,z+d]:f===2?[x-d,v-yo,z-s]:[x-s,v-yo,z-d]; };
  const RIB=[[-1,-.76],[-.62,-.46],[-.11,.11],[.46,.62],[.76,1]], FIELD=[[-.76,-.62],[-.46,-.11],[.11,.46],[.62,.76]], GH=C.headline('persian',2,GAH,6);
  // y0..y1 = the part drawn, raw = bare grey concrete, tiled = turquoise between the ribs, burnt, cut(f,u) = ragged top
  const gate=(y0=0,y1=GT,{x=TCX,z=TCZ,yo=0,raw=0,tiled=1,burnt=0,cut=null,open=1}={})=>{ const WC=[[242,238,228],[234,229,218],[248,245,237]], cols=burnt?C.soot(C.TRAV):raw?C.CONCS:WC, st=1.75, n=Math.max(1,Math.round((y1-y0)/st)), e=(y1-y0)/n, P=C.painter(), T=C.painter();
    for(let f=0;f<4;f++){ const M=gmap(f,x,z,yo), top=u=>cut?Math.min(y1,cut(f,u)):y1, inA=(u,v)=>Math.abs(u)<GAU&&v<GAH+2.2, put=(U,a,b,k1,q,A=P)=>A.plate(M,U[0],U[1],a+.02,b-.02,-.2,k1,q);
      for(let j=0;j<n;j++){ const a=y0+j*e; [...RIB.map(r=>[r,1]),...FIELD.map(r=>[r,0])].forEach(([r,rib])=>{ const c=(r[0]+r[1])/2,b=Math.min(a+e,top(c)); let p=a; if(inA(c,a)) p=Math.max(a,GAH+2.2); if(b-p<.12) return; const tq=!rib&&tiled&&!raw&&b>GAH; put(r,p,b,rib?.62:.02,tq?shade(burnt?C.K(pick(C.TURQ),.6):pick(C.TURQ),.14):shade(pick(cols),rib?.08:.12),tq?T:P); const m1=(r[0]+r[1])/2; P.poly([M(r[0],p,-.22),M(r[1],p,-.22),M(r[1],b,-.22),M(r[0],b,-.22)],[60,56,50],M(m1,(p+b)/2,-1.5)); }); }
      if(y0<GAH&&open){ const N=16,by=GAH+2.2, bk=(o,y)=>{ const w=hw(Math.min(y,GAH)),s=o*GAU*w,d=1.75; return f===0?[x+d,y-yo,z+s]:f===1?[x+s,y-yo,z+d]:f===2?[x-d,y-yo,z-s]:[x-s,y-yo,z-d]; }; const Yl=v=>Math.min(v,y1);
        // spandrel over the arch, tiled, and a white band closing it
        const mp=(a,v,k)=>M(a/3.4,v,k), polys=[]; for(let i=0;i<N;i++){ const o0=-1+2*i/N,o1=o0+2/N,u=GH.yy(o0),v=GH.yy(o1); if(Math.min(u,v)<y1){ polys.push([[o0*GAU*3.4,Yl(u)],[o1*GAU*3.4,Yl(v)],[o1*GAU*3.4,Yl(by-.5)],[o0*GAU*3.4,Yl(by-.5)]]); if(raw||burnt) P.plate(M,o0*GAU,o1*GAU,Yl(Math.min(u,v)),Yl(by),-.2,.2,shade(pick(cols),.1)); } }
        if(!raw&&!burnt&&y1>=by){ C.tiles(mp,{polys,box:[-GAU*3.4,GAU*3.4,GH.hr,by-.5]},{pat:'star',size:1.55,k:.26}); for(let i=0;i<4;i++) P.plate(M,-GAU+i*GAU/2,-GAU+(i+1)*GAU/2,by-.55,by+.02,-.2,.62,shade(WC[0],.05)); }
        // moulding along the arch, tiled reveal, lattice of tile on the back wall
        const pt=[]; for(let y=0;y<GH.hr-.1;y+=GH.hr/6) pt.push([-1,y]); for(let i=0;i<=N;i++) pt.push([-Math.cos(PI*i/N),GH.yy(-Math.cos(PI*i/N))]); for(let i=5;i>=0;i--) pt.push([1,i*GH.hr/6]); for(let i=0;i<pt.length-1;i++){ const [a,ya]=pt[i],[b,yb]=pt[i+1]; if(Math.max(ya,yb)>y1) continue; const cx=[0,GH.hr*.6], out=k=>[M(a*GAU,ya,k),M(b*GAU,yb,k)], [p,q]=out(.4), ref=M((a+b)/2*GAU*1.7,(ya+yb)/2+(Math.abs(a+b)<1.9?4:0),-.5); T.poly([p,q,bk(b,yb),bk(a,ya)],shade(burnt?C.K(C.TURQ[1],.45):raw?C.CONCS[1]:i%2?C.TURQ[2]:C.TURQ[0],.1),ref); if(!burnt){ const s=1.17,h=(o,y)=>Math.abs(o)>.99&&y<GH.hr?[o*GAU*s,y]:[o*GAU*s,GH.hr+(y-GH.hr)*1.13],[u0,v0]=h(a,ya),[u1,v1]=h(b,yb); P.poly([p,q,M(u1,v1,.72),M(u0,v0,.72)],shade(raw?C.CONCS[2]:C.CREAM[0],.06),M((a+b)/2*GAU,(ya+yb)/2,-2)); } }
        const F=[face('x',x+1.7),face('z',z+1.7),flip(face('x',x-1.7)),flip(face('z',z-1.7))][f], c=f%2?x:z, hb=Math.min(GAH,y1)-.1; if(!yo){ F.bx(c-2.55,c+2.55,0,burnt&&y1<GAH?2:hb,-.2,0,m.black); if(!raw&&!burnt){ C.tiles(C.fmap(F,0),[c-2.5,c+2.5,4.4,hb],{pat:'lattice',size:2.5}); H.glaze(F,c-1.6,c+1.6,.3,4,3,2,{warm:.5,fr:0}); } } } }
    P.done(m.any); T.done(C.TM()); const a=Math.max(y0,GAH+.3); if(y1-a>.4) block(x-2.5,x+2.5,z-2.5,z+2.5,a-yo,(cut?Math.min(y1,a+3):y1)-yo-.1,m.black); };
  const gcols=y=>{ const w=hw(y); return {x0:TCX-w,x1:TCX+w,z0:TCZ-w,z1:TCZ+w}; };
  const clockat=(F,c,y,r,{dead=0}={})=>{ const K=[],q=dead?[120,114,102]:[250,247,238],n=11,D=(L,rr,d0,d1,t)=>{ for(let i=0;i<n;i++){ const o=-rr+2*rr*(i+.5)/n,k=rr*Math.sqrt(1-(o/rr)**2); F.bb(L,c+o-rr/n-.01,c+o+rr/n+.01,y-k,y+k,d0,d1,t); } }; D(K,r+.34,.0,.42,dead?[30,80,76]:BRONZE); mesh(K); const W=[],T=[]; D(W,r,.42,.5,q); mesh(W,dead?m.any:m.sign); for(let i=0;i<12;i++){ const t=i/12*2*PI,u=[Math.sin(t),Math.cos(t)],l=i%3?.4:.7,w=i%3?.2:.3; F.bar(T,[c+u[0]*(r-.2),y+u[1]*(r-.2)],[c+u[0]*(r-.2-l),y+u[1]*(r-.2-l)],w,.58,[30,32,34]); } F.bar(T,[c-.1,y],[c+r*.42,y+r*.46],.26,.6,[30,32,34]); F.bar(T,[c+.1,y],[c-r*.7,y+r*.2],.2,.62,[30,32,34]); mesh(T); };
  // the two drums that carry four dials
  const CKD=hw(CKY)+1.05, clocks=(x=TCX,z=TCZ,y=CKY,{dead=0,dial=1}={})=>{ const q=dead?[90,84,72]:[240,236,226]; mesh([[at(cy(CKR+.5,CKR+.5,CKD*2,26),x,y,z,0,0,PI/2),q],[at(cy(CKR+.5,CKR+.5,CKD*2,26),x,y,z,PI/2),q]]); if(dial) [[face('x',x+CKD),z],[face('z',z+CKD),x],[flip(face('x',x-CKD)),z],[flip(face('z',z-CKD)),x]].forEach(([F,c])=>clockat(F,c,y,CKR,{dead})); };
  // the flat top: white slab, straw deck, the ribs end as a crown, a low tiled stage with the aerial
  const crown=()=>{ const o=gcols(GT),L=[],w=hw(GT); C.solid(o,GT,GT+.5,m.white,.75); C.friezering(o,GT-.75,{h:.95,g:.66,d:.12,size:.95}); C.teamband(o,GT+.75,{h:.5,g:.55}); C.solid(o,GT+.4,GT+1.05,m.slab,.5); C.paving(L,o,GT+1.05,GT+1.15,{t:1.7,cols:C.STRAW}); mesh(L); C.merlons(o,GT+1.05,{g:.62,w:1.7,h:1.35,cols:C.TRAV,d:.5}); C.box({x0:TCX-1.7,x1:TCX+1.7,z0:TCZ-1.7,z1:TCZ+1.7},GT+1,GT+3.6,'tile',{pat:'star',size:1.7,core:m.black}); block(TCX-2,TCX+2,TCZ-2,TCZ+2,GT+3.6,GT+3.95,m.white); };
  const slabs=(mt=m.slab)=>{ block(AX0,AX1,AZ0,AZ1,0,.5,mt); block(BX0,BX1,BZ0,BZ1,0,.4,mt); block(IX0,IX1,IZ0,IZ1,0,.3,mt); block(LX0,LX1,LZ0,LZ1,0,.5,mt); block(TCX-5,TCX+5,TCZ-5,TCZ+5,0,.4,mt); block(IX1,IX1+PD,PC-PW/2,PC+PW/2,0,.4,mt); };
  // sooty concrete panels over the flat top of a fallen piece
  const lid=(o,y,cols)=>{ const G=[]; C.paving(G,o,y,y+.16,{t:1.7,cols,v:.24}); mesh(G); };
  const inn=(o,g=.35)=>({x0:o.x0+g,x1:o.x1-g,z0:o.z0+g,z1:o.z1-g});
  return {C,flip,frontA,frontB,blocksB,backs,risers,library,atrium,dome,gate,clockat,clocks,crown,slabs,lid,inn};
};

registerBuilding({ id:'ir-university', name:'Iranian University', role:'Researches new technology · 4 × 4 tiles', dist:116, ty:17, seed:211,

build(H){
  const K=kit(H), {C}=K, {THREE,add,m,at,bg,bb,shade,pick,face,mesh,GEO,block,stairs,unit,tufts}=H, L=[], Q=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.85,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.12,.78,LT); };

  // ---------- big lecture hall: golden stone, flat pale treads with glass in every riser, a long row of water heaters on the top one ----------
  { AT.forEach((o,i)=>{ block(o.x0,o.x1,AZ0,AZ1,0,o.h,m.slab); C.seamroof(RF.a[i]); }); K.frontA(); K.backs(); C.evapcoolers(AX0+2.1,-12.6,AT[3].h+.14,{n:4,k:1.4}); C.watertanks(AX0+2,-1.2,AT[3].h+.14,{n:2,k:1.3}); C.evapcoolers(AX1-1.9,-14.6,AT[0].h+.14,{n:2,k:1.3}); C.evapcoolers(-9.3,-3.2,AT[1].h+.14,{n:2,k:1.3}); }

  // ---------- small lecture hall: arcade, foyer arches, water heaters on the top tread ----------
  { K.blocksB(); BT.forEach((o,i)=>C.seamroof(RF.b[i])); K.frontB(); C.skydome(-16.6,BZ0+2.15,BT[2].h+.2,1.7,{cols:'brick'}); C.skydome(-11.6,BZ0+2.15,BT[2].h+.2,1.7,{cols:'brick'}); C.evapcoolers(3.6,BZ0+1.9,BT[2].h+.14,{n:2,ax:'x',k:1.4}); C.evapcoolers(-4,BZ0+1.9,BT[2].h+.14,{n:2,ax:'x',k:1.4}); C.doors(face('x',BX1),13.5,1.9,2.8,{y0:.35}); stairs(face('x',BX1),12,15,0,2,.17,.6,C.JERP[1]); [11.35,15.6].forEach(z=>lampAt(face('x',BX1),z,4.0)); }
  K.risers();

  // ---------- library, atrium with the dome, tiled portal ----------
  { K.library(); const y=C.seamroof(RF.lib).top; C.evapcoolers(1.6,-13.4,y,{n:3,ax:'x',k:1.4}); C.watertanks(8.4,-13.6,y,{n:2,ax:'x',k:1.3}); unit(.2,y,-17.4,2.8,1.4,2.8,1); C.aerials(4.4,-18.8,y,{n:2,h:4,ax:'x'}); }
  K.atrium(1,{portal:{team:1,merlons:1}}); C.seamroof(RF.atr); K.dome(); C.hsign(face('x',IX1+PD+.1),PC,12.25,'دانشگاه',{size:2.1,pad:.42}); stairs(face('x',IX1+PD),PC-5,PC+5,0,2,.2,.6,C.TRAV[1]); [PC-5.4,PC+5.4].forEach(z=>lampAt(face('x',IX1+PD+.1),z,4.6));

  // ---------- gate tower with the clocks ----------
  { K.gate(); K.clocks(); K.crown(); const y=GT+3.9; L.push([bg([TCX,y,TCZ],[TCX,SPIRE,TCZ],.24,.07,8),[226,228,226]]); [y+3.4,y+6,y+8.2].forEach((h,k)=>{ const r=1.3-k*.3; [[1,0],[0,1]].forEach(([a,b])=>L.push([bg([TCX-a*r,h,TCZ-b*r],[TCX+a*r,h,TCZ+b*r],.06,.06,4),[190,196,198]])); }); add(new THREE.SphereGeometry(.28,8,6),m.flame,TCX,SPIRE+.2,TCZ); }

  // ---------- quad: paths, lamps, a pool, a cypress and a pomegranate ----------
  { const S=[], path=(x0,x1,z0,z1)=>{ const nx=Math.max(1,Math.round((x1-x0)/1.5)),nz=Math.max(1,Math.round((z1-z0)/1.5)); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(S,x0+i*(x1-x0)/nx+.03,x0+(i+1)*(x1-x0)/nx-.03,0,.1,z0+j*(z1-z0)/nz+.03,z0+(j+1)*(z1-z0)/nz-.03,shade(pick(C.TRAV),.14)); };
    path(IX1+PD+1.3,20.4,PC-2.6,PC+2.6); path(BX1+1.3,17.4,12.0,15.0); path(17.4,20.4,PC+2.6,15.0); [[BX1+1.3,17.2,11.75]].forEach(([a,b,z])=>bb(S,a,b,0,.3,z-.15,z+.15,C.JERP[0])); mesh(S);
    [[19.0,16.8],[19.2,-8.2]].forEach(([x,z])=>{ add(bg([x,0,z],[x,4.4,z],.1,.07,6),m.dark); add(GEO(.7,.22,.7),m.dark,x,4.5,z); add(GEO(.5,.1,.5),m.lamp,x,4.36,z); }); C.pool(10.4,15.8,8.4,11.2,{h:.45}); C.planter(18.6,7.2-.4,{kind:'cypress',plant:6.4,w:1.5}); C.planter(10.6,17.4,{w:1.6}); C.planter(15.4,17.4,{w:1.6}); }
  mesh(L); mesh(Q,m.sign); tufts([[19.6,19.6],[-20,20.8],[20.2,-20.6],[17.2,10.6]]);
},

// 1: slabs, piers of the arcade, first courses of brick, the four feet of the gate tower, first columns, bricks and tiles on site
build1(H){
  const K=kit(H), {C}=K, {m,block,face,siteboard,mesh,bb,shade,pick,YEL}=H, L=[], raw=(F,a,b,h)=>{ C.wall(F,a,b,.02,Math.min(h,.9),'base'); if(h>.9) C.wall(F,a,b,.9,h,'buff',{cols:C.RAW}); }; K.slabs();
  K.gate(0,5.2,{raw:1}); AT.forEach((o,i)=>C.cframe(K.inn(o),[o.h],{y0:.5,nx:1,nz:5,upto:.2+i*.04,slabs:0,props:0})); C.cframe(K.inn(lib),[4.6],{y0:.5,upto:.6});
  { const e=(BX1-BX0-.95)/BA; for(let i=0;i<=BA;i++){ const a=BX0+i*e,n=[3,3,2,3,2,1,1,1][i]; for(let j=0;j<n;j++) bb(L,a+.02,a+.93,.4+j*.8,1.17+j*.8,BW,BZ1-.05,shade(pick(C.TRAV),.14)); } } raw(face('x',BX1),BZ0,BW,2.2); block(BX1-.6,BX1-.02,BZ0,BW,.3,2.1,m.slab); raw(face('z',AZ1),AX0,AX1,2.2); block(AX0,AX1,AZ1-.6,AZ1-.02,.4,2.1,m.slab);
  [-1,1].forEach(e=>{ const a=e<0?PC-PW/2:PC+4.1,b=e<0?PC-4.1:PC+PW/2; block(IX1,IX1+PD-.05,a+.05,b-.05,.4,2.9,m.black); C.wall(face('x',IX1+PD),a,b,.4,3,'buff',{cols:C.RAW}); C.wall(face('z',b),IX1,IX1+PD,.4,3,'buff',{cols:C.RAW}); });
  for(let k=0;k<3;k++) for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(L,-1+i*1.5,.4+i*1.5,.3+k*.6,.86+k*.6,-1+j*1.3,.2+j*1.3,shade(pick(C.RAW),.14)); for(let k=0;k<3;k++) for(let i=0;i<4;i++) bb(L,6.6+i*.9,7.4+i*.9,.3+k*.4,.66+k*.4,1,3,shade(pick(i%2?C.TURQ:C.TEAL),.14)); for(let k=0;k<4;k++) for(let i=0;i<7;i++) bb(L,7+i*.24,7.1+i*.24,.4+k*.2,.52+k*.2,-9,-2,shade(C.REBAR,.3)); [-7.5,-3.5].forEach(z=>bb(L,6.8,8.9,0.25,.4,z-.15,z+.15,[150,116,74]));
  [[BX1-.3,BZ1-1.4],[IX1+PD,PC+PW/2]].forEach(([x,z])=>bb(L,x-.12,x+.12,.4,3.4,z-.12,z+.12,YEL)); mesh(L); siteboard(18.6,8.6,0);
},

// 2: concrete skeletons step up under the halls, the arcade stands with empty arches, the portal in raw brick, wooden ribs of the dome, the gate tower half way with its yellow form
build2(H){
  const K=kit(H), {C}=K, {m,block,face,siteboard,scaffold,mesh,bb,shade}=H, L=[]; K.slabs();
  AT.forEach((o,i)=>{ C.cframe(K.inn(o),[5,o.h-.35],{y0:.5,nx:1,nz:5,props:0,slabs:0}); C.roofframe({...RF.a[i],part:i<2?.4:0,prop:3}); }); BT.forEach((o,i)=>{ if(i) C.cframe(K.inn(o),[o.h-.35],{y0:.4,nx:7,nz:1,slabs:0,props:0}); C.roofframe({...RF.b[i],part:i?0:.45,prop:2.6}); });
  block(BX0,BX1,BW-.5,BW,.3,BH0-.6,m.slab); K.frontB(0); block(BX1-.5,BX1-.02,BZ0,BW,.3,4.2,m.slab);
  { const F=face('z',AZ1),P=AT.map(o=>[(o.x0+o.x1)/2,2.4]); block(AX0,AX1,AZ1-.5,AZ1-.02,.4,5.2,m.black); C.wall(F,AX0,AX1,.02,5.4,'buff',{cols:C.RAW,holes:P.map(([s])=>[s-1.2,s+1.2,2.4,6])}); }
  C.cframe(K.inn(lib),[4.6,9.2,13.8],{y0:.5}); C.cframe(K.inn(lib),[LH-.4],{y0:13.8,slabs:0,props:0}); C.roofframe({...RF.lib,part:.3}); C.eggcrate(face('z',LZ1),LX0,LX1,11.6,15,{nx:6,ny:1,d:.6,glass:0,cols:C.TRAV,tile:0});
  C.cframe(K.inn(atr),[IE-.3],{y0:.3,nx:3,nz:3,slabs:0,props:0}); C.roofframe({...RF.atr,part:1,prop:1}); K.dome({part:'frame',share:.3}); C.iwan(face('x',IX1),PC,PW,PH,{d:PD,bk:1.1,yb:IE+.8,b:1.35,aw:7.8,ah:9.1,part:'frame'});
  K.gate(0,22.6,{raw:1}); { const w=hw(23)+.75; bb(L,TCX-w,TCX+w,22.7,25.4,TCZ-w,TCZ+w,[222,160,38]); for(let i=0;i<6;i++){ const e=2*w/6,a=-w+i*e; bb(L,TCX+w,TCX+w+.2,22.8,25.3,TCZ+a+.05,TCZ+a+e-.05,shade([180,148,100],.2)); bb(L,TCX+a+.05,TCX+a+e-.05,22.8,25.3,TCZ+w,TCZ+w+.2,shade([180,148,100],.2)); } bb(L,TCX-w-.7,TCX+w+.7,22.2,22.7,TCZ-w-.7,TCZ+w+.7,[60,64,66]); for(let i=0;i<8;i++) [-1,1].forEach(s=>{ bb(L,TCX-2.6+i*.74,TCX-2.5+i*.74,25.4,26.8,TCZ+s*2.6-.05,TCZ+s*2.6+.05,C.REBAR); }); }
  mesh(L); scaffold(face('x',BX1),BZ0+.3,BW-.3,8.4); siteboard(18.6,9.4,0);
},

// 3: halls faced with dark window openings and half roofed, dome closed in bare brick up to its last ring, portal tiled half way up, gate tower at full height in bare concrete with empty clock drums
build3(H){
  const K=kit(H), {C}=K, {m,block,face,siteboard,scaffold}=H;
  AT.forEach((o,i)=>{ block(o.x0,o.x1,AZ0,AZ1,0,o.h,m.slab); i<2?C.seamroof({...RF.a[i],band:0}):C.roofframe({...RF.a[i],part:i===2?.6:.2,prop:.4}); }); K.frontA(0); K.backs(); K.blocksB(); BT.forEach((o,i)=>i<2?C.seamroof(RF.b[i]):C.roofframe({...RF.b[i],part:.4,prop:.4})); K.frontB(0); K.risers(0);
  K.library(0); C.seamroof({...RF.lib,merlons:0}); K.atrium(0,{portal:{tiled:.55}}); C.seamroof({...RF.atr,band:0}); K.dome({part:'frame',share:.72});
  K.gate(0,GT,{raw:1}); K.clocks(TCX,TCZ,CKY,{dial:0}); { const w=hw(GT); C.solid({x0:TCX-w,x1:TCX+w,z0:TCZ-w,z1:TCZ+w},GT,GT+.5,m.slab,.75); } scaffold(face('z',TCZ+5),TCX-3.6,TCX+3.6,GT-12,.4); scaffold(face('x',IX1+PD),PC+3.4,PC+PW/2,PH-2,.4); siteboard(18.6,9.4,0);
},

// hit: treads fallen into the halls, half of the arcade and the tall arches still standing, the dome burst, half the portal down, the gate tower snapped above its arches with the clocks on the lawn
destroyed1(H){
  const K=kit(H), {C,flip}=K, {m,face,block,rubble,scorch,mesh,bb,bg,shade,pick,at,cy,PI}=H, BS=C.soot(C.TRAV), HP={cols:C.HEAP}, L=[], w={glass:0,burnt:1};
  scorch(AX0,20,AZ0,BZ1); K.slabs(m.deck);
  AT.forEach((o,i)=>{ const F=face('z',AZ1),c=(o.x0+o.x1)/2,h=o.h-4.2,P=[[c,2.4]],t=o.h-1.2-[1.2,3.4,.6,0][i]; if(t>2.4+h+.2){ C.archwins(F,P,2.4,h,w); C.brokenwall(F,o.x0,o.x1,s=>t,{t:.6,holes:C.archholes(P,2.4,h)}); } else C.brokenwall(F,o.x0,o.x1,s=>t-Math.abs(s-c)*1.2,{t:.6,holes:[[c-1.2,c+1.2,2.4,20]]}); C.brokenwall(face('z',AZ0+.6),o.x0,o.x1,s=>o.h-1,{t:.6}); C.brokenroof({...RF.a[i],y:o.h-2-(i===1?2:0),keep:.44,drop:8}); C.cframe({x0:o.x0+.5,x1:o.x1-.3,z0:AZ0+.8,z1:AZ1-1},[o.h-2.6],{y0:.4,nx:1,nz:4,slabs:0,props:0}); }); C.brokenwall(face('x',AX0+.6),AZ0,AZ1,s=>14.6-Math.abs(s+8)*.12,{t:.6});
  // arcade: five arches stand
  { const e=(BX1-BX0-.95)/BA; block(BX0,BX0+5*e+.9,BW-.6,BW,.3,5.6,m.dark); C.arcade(face('z',BW),BX0,BX0+5*e+.95,5,.3,6.1,{d:AD,pier:.95,ah:5,back:'dark',cols:BS,burnt:1}); [6,7].forEach((i,k)=>{ const a=BX0+i*e; for(let j=0;j<[4,2][k];j++) bb(L,a+.02,a+.93,.32+j*.8,1.08+j*.8,BW,BZ1,shade(pick(BS),.2)); }); C.teamline(face('z',BZ1),BX0+.6,BX0+3.8,5.9,{d:.2}); }
  C.brokenwall(face('x',BX1),BZ0,BW,s=>s>15?2.6:9.4-Math.abs(s-9)*.6,{t:.6,holes:C.archholes([[13.5,.35]],2.7,6.2)}); C.archwins(face('x',BX1),[[9.2,.35]],2.4,5.2,{...w,sill:0}); C.brokenwall(face('x',BX0+.6),BZ0,BW,s=>8.6,{t:.6}); C.brokenwall(face('z',BZ0+.4),BX0,IX0,s=>9.6,{t:.5}); BT.slice(1).forEach((o,i)=>C.brokenroof({...RF.b[i+1],y:o.h-2.4,keep:.42,drop:6}));
  // library bays with gaps; atrium with the open dome behind the half portal
  block(LX0+.3,LX1-.3,LZ0+.5,LZ1-.4,.4,11,m.dark); C.eggcrate(face('z',LZ1),LX0,LX1,11.6,LH-.8,{nx:6,ny:2,d:.6,glass:0,cols:BS,gone:.36}); C.brokenwall(face('z',LZ1),LX0,LX1,s=>12.5,{kind:'conc',t:.5}); C.brokenwall(face('z',LZ0+.6),LX0,LX1,s=>17,{kind:'conc',t:.6}); C.brokenroof({...RF.lib,y:LH-2.6,keep:.42,drop:8});
  block(IX0+.5,IX1-.5,IZ0+.5,IZ1-.6,.3,IE-1.6,m.dark); C.brokenwall(face('z',IZ1),BX1,IX1,s=>8.4-Math.abs(s-9)*.6,{kind:'trav',t:.5,holes:C.archholes([[10.5,.6]],3.4,6.6)}); C.brokenwall(face('x',IX1),IZ0,IZ1,s=>8.6,{kind:'trav',t:.5}); C.dome(DMX,DMZ,IE-1.6,DMR,{drum:DMD,part:'broken'}); C.iwan(face('x',IX1),PC,PW,PH,{d:PD,bk:1.1,yb:IE-1,b:1.35,aw:7.8,ah:9.1,part:'broken'});
  // gate tower: feet and arches stand, torn above them; the clock stage lies on the lawn
  K.gate(0,27,{burnt:1,cut:(f,u)=>[21.5,24.5,26,24][f]+3*Math.sin(u*4+f*1.7)+1.2*Math.sin(u*13)}); H.add(cy(2.3,2.3,6,12),m.dark,TCX,19.6,TCZ);
  C.lay(()=>{ K.gate(26,36.5,{x:0,z:0,yo:31,burnt:1,open:0}); K.clocks(0,0,0,{dead:1}); H.frustum([[-3.2,-3.2],[3.2,-3.2],[3.2,3.2],[-3.2,3.2]],[[3.2,3.2],[3.2,-3.2],[-3.2,-3.2],[-3.2,3.2]],-.1,.1,m.dark); },[14.2,3.6,12.2],[.2,.5,1.0],.92);
  L.push([bg([9.8,.4,18.6],[17.4,.9,19.4],.2,.06,6),[170,172,170]]); mesh(L); C.evapcoolers(-17.4,-11,AT[3].h-2,{n:2,k:1.35,burnt:1}); C.sherds(IX1,20,-8,8,56,{h:.6,k:1.5});
  rubble(AX0+.5,AX1-.5,AZ0+.5,AZ1-.5,5,220,{ember:.1,...HP}); rubble(BX0+.4,BX1-.4,BZ0+.4,BW-.4,3.2,170,{ember:.08,...HP}); rubble(BX1,19,8,18,1.6,70,HP); rubble(TCX-4,TCX+4,TCZ-4,TCZ+4,3,60,HP);
},

// low heap of brick and tile; the four feet of the gate tower, two arches of the arcade, a piece of the dome and a clock remain
destroyed2(H){
  const K=kit(H), {C}=K, {m,face,block,rubble,scorch,mesh,bb,shade,pick}=H, BS=C.soot(C.TRAV), HP={cols:C.HEAP}, L=[];
  scorch(AX0,20,AZ0,BZ1); K.slabs(m.deck); C.brokenwall(face('x',AX0+.6),AZ0,BZ1,s=>2.4+1.4*Math.sin(s*.4),{t:.6}); C.brokenwall(face('z',AZ0+.6),AX0,10,s=>2.4+1.4*Math.sin(s*.5),{t:.6}); C.brokenwall(face('z',AZ1),AX0,AX1,s=>1.8+1.2*Math.sin(s*.8),{t:.6}); C.brokenwall(face('x',BX1),BZ0,BW,s=>1.4+Math.sin(s),{t:.6});
  K.gate(0,9.5,{burnt:1,cut:(f,u)=>6.6+2.4*Math.sin(u*5+f*2.1)}); rubble(TCX-4,TCX+4,TCZ-4,TCZ+4,4.4,90,HP);
  { const e=(BX1-BX0-.95)/BA; block(BX0+e,BX0+3*e+.9,BW-.5,BW,.3,5,m.dark); C.arcade(face('z',BW),BX0+e,BX0+3*e+.95,2,.3,5.6,{d:AD,pier:.95,ah:5,back:'dark',cols:BS,burnt:1}); [0,4,5,6].forEach(i=>{ const a=BX0+i*e; for(let j=0;j<1+i%3;j++) bb(L,a+.02,a+.93,.32+j*.8,1.08+j*.8,BW,BZ1-.05,shade(pick(BS),.2)); }); mesh(L); }
  { const F=face('x',IX1+PD); block(IX1,IX1+PD-.1,PC-PW/2+.1,PC-4.2,0,5.2,m.dark); C.brokenwall(F,PC-PW/2,PC-4,s=>6.4-Math.abs(s+7)*.8,{kind:'tile',pat:'chain',t:.6}); C.brokenwall(face('z',PC-4),IX1,IX1+PD,s=>5.4,{t:.6}); }
  rubble(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,3.8,300,HP); rubble(BX0,BX1,BZ0,BW,2.8,210,HP); rubble(LX0,LX1,LZ0,LZ1,3.4,150,HP); rubble(IX0,IX1,IZ0,IZ1,2.4,140,HP);
  C.lay(()=>C.dome(0,0,0,4.8,{drum:0,part:'broken',core:0}),[5,2.2,-1.4],[.4,.3,-.4],.82); C.sherds(-2,18,-9,8,90,{h:2,k:1.6});
  C.lay(()=>{ H.mesh([[H.at(H.cy(2.7,2.7,1.2,24),0,0,0),[120,112,96]]]); const M=[],n=11,r=2.3; for(let i=0;i<n;i++){ const o=-r+2*r*(i+.5)/n,k=r*Math.sqrt(1-(o/r)**2); bb(M,o-r/n,o+r/n,.6,.72,-k,k,[188,182,166]); } for(let i=0;i<12;i++){ const t=i/12*6.283; bb(M,Math.sin(t)*1.85-.14,Math.sin(t)*1.85+.14,.7,.8,Math.cos(t)*1.85-.14,Math.cos(t)*1.85+.14,[34,34,34]); } mesh(M); },[14.6,1.7,11.6],[.3,.4,-.16]);
}});
}
