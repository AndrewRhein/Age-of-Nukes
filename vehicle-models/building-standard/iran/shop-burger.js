// Iranian kebab house (ir-shop-burger), 4 × 4 tiles: the counterpart of the Drive-In Burger Restaurant on the same plan.
// Kept: the kitchen pavilion at the back with its three order windows under a red and cream striped roof that reaches out to the sun, two long striped canopies
// on both sides, and between them a two-legged pylon that lifts the dish itself as a giant figure over its name board.
// Iranian: every striped roof is a pointed vault, the kitchen is red earth and turquoise tile with deep pointed order windows and a turquoise dome over the ovens,
// carpeted seats stand under the canopies, and the figure is a charcoal grill with two giant skewers: minced kebab and saffron chicken with grilled tomatoes. Board: کباب (kebab).
{
// ---------- shared by every state (metres) ----------
const PI=Math.PI, X0=-15, X1=-2.5, Z0=-8.7, Z1=8.7, EW=6.6;           // kitchen pavilion
const VX0=-7.4, VX1=2.2, VW=(Z1-Z0)/3, VH=4.5;                         // three striped vaults: from, to, width, rise
const CA=-12.75, CB=12.75, CW=3.25, CX0=-2.0, CX1=16.2, CE=4.6, CH=3.7; // canopies: middle z, half width, x span, eave height, rise
const SP=[-1.4,4.3,9.9,15.6], CT=[[-.3,3.6],[5.3,9.0],[10.8,14.6]];     // frames, seats
const PX=10.7, PZ=0, LH=12.4;                                          // pylon: position, leg height
const DM=[-11.3,1.4,3.5], CHM=[[-13.6,-7.2],[-13.6,-4.4],10.6];           // dome over the ovens, two square chimneys
const OW=[-5.6,0,5.6];                                                 // order windows on +X
const REDS=[[186,38,40],[172,30,34],[200,50,48]], LT=[255,226,160], MEAT=[[128,66,30],[112,56,26],[146,80,38],[102,48,22]], CHAR=[[48,28,18],[60,36,22]], SAF=[[240,166,34],[228,146,28],[248,184,56],[222,132,30]], TOM=[[212,46,34],[198,38,30],[224,64,44]], STEEL=[206,210,212];
const pav={x0:X0,x1:X1,z0:Z0,z1:Z1}, flatb={x0:X0,x1:VX0+.2,z0:Z0,z1:Z1}, RFP={kind:'flat',...flatb,y:EW,over:.24,p:.8,t:1.8,bh:.34,merlons:{w:1.2,h:.95}}, COOL={x0:-14.5,x1:-9.8,z0:-12.2,z1:Z0};

const kit=H=>{ const C=IR(H), {THREE,m,shade,pick,mesh,at,GEO,cy,face,bb,bg,block,R}=H, {flip}=C, CRM=[C.CREAM[0],C.CREAM[1],C.CREAM[2]];
  const stand=(fn,x,y,z,ry=0,rx=0,rz=0,k=1)=>C.lay(fn,[x,y,z],[rx,ry,rz],k);
  // pointed cloth or tile vault along x, middle c, half width w, springing y, rise h. (u = x, v = 0..1 over the arch, k = out)
  const vmap=(c,w,y,h)=>{ const hd=C.headline('point',2*w,h,h*.985),pt=v=>{ const o=-Math.cos(PI*v)*w; return [y+hd.yy(o),c+o]; }; return (u,v,k)=>{ const [a,b]=pt(v),p=pt(Math.max(0,v-.01)),q=pt(Math.min(1,v+.01)),l=Math.hypot(q[0]-p[0],q[1]-p[1])||1; return [u,a+(q[1]-p[1])/l*k,b-(q[0]-p[0])/l*k]; }; };
  const striped=(x0,x1,c,w,y,h,{n=9,k=12,cols=[REDS,CRM],v=.1,on=null,hem=.5}={})=>{ const M=vmap(c,w,y,h),P=C.painter(),L=[],e=(x1-x0)/n; for(let i=0;i<n;i++){ for(let j=0;j<k;j++){ if(on&&!on(i,j)) continue; const a=x0+i*e+.02,b=a+e-.04,q=shade(pick(cols[i%2]),v); P.plate(M,a,b,j/k+.003,(j+1)/k-.003,-.1,.05,q); P.poly([M(a,j/k,-.11),M(b,j/k,-.11),M(b,(j+1)/k,-.11),M(a,(j+1)/k,-.11)],C.K(q,.5),M((a+b)/2,(j+.5)/k,1)); } if(hem&&!on) [-1,1].forEach(s=>bb(L,x0+i*e+.02,x0+(i+1)*e-.02,y-hem,y+.04,c+s*w-.07,c+s*w+.07,shade(pick(cols[i%2]),.06))); } P.done(); if(L.length) mesh(L); };
  // moulded arch at the open end of a vault
  const lip=(x,c,w,y,h,{q=C.CREAM[0],q2=C.TURQ[1]}={})=>{ const M=vmap(c,w,y,h),L=[]; for(let j=0;j<16;j++){ L.push([bg(M(x,j/16,-.02),M(x,(j+1)/16,-.02),.17,.17,6),q]); if(q2) L.push([bg(M(x+.06,j/16,-.36),M(x+.06,(j+1)/16,-.36),.12,.12,6),q2]); } mesh(L); };
  const post=(L,x,z,y0,y1,r=.17,c)=>{ const q=()=>shade(c||C.WALNUT[2],.08); bb(L,x-r*1.9,x+r*1.9,y0,y0+.45,z-r*1.9,z+r*1.9,shade(c||C.TURQ[1],.06)); L.push([at(cy(r*.8,r*1.15,y1-y0-.9,8),x,(y0+.45+y1-.45)/2,z),q()]); bb(L,x-r*1.8,x+r*1.8,y1-.45,y1-.22,z-r*1.8,z+r*1.8,q()); bb(L,x-r*2.6,x+r*2.6,y1-.22,y1,z-r*2.6,z+r*2.6,q()); };
  const F={x:face('x',X1),z:face('z',Z1),b:flip(face('x',X0)),n:flip(face('z',Z0))}, OP=OW.map(s=>[s,.05]), WZ=[[-12.6,2.4],[-9.4,2.4],[-5.4,1.4]], WB=[[-5.6,2.4],[.6,2.4],[5.4,2.4]], WN=[[-7,2.4],[-4.4,2.4]], WS=[1.7,3.2], hz=[...C.archholes(WZ.slice(0,2),...WS),...C.archholes([WZ[2]],3.2,4.3)];
  // red earth walls on a foot of turquoise tile
  const walls=(h=EW,{raw=0,glass=1}={})=>{ C.solid(pav,0,h,m.black,-.05); const k=raw?{cols:C.RAW,k:.8}:{k:.85},hx=C.archholes(OP,4.0,5.4); [[F.x,Z0,Z1,hx],[F.z,X0,X1,hz],[F.b,Z0,Z1,C.archholes(WB,...WS)],[F.n,X0,X1,C.archholes(WN,...WS)]].forEach(([f,a,b,q])=>{ C.wall(f,a,b,.02,1.2,C.TURQ,{len:.6,h:.4,gap:.05,holes:q}); if(h>1.3) C.wall(f,a,b,1.2,h,raw?'buff':'redmud',{...k,holes:q}); }); if(h<EW) return; const o={glass:raw?0:glass,warm:.4,...(raw?{tile:0,ring:C.RAW}:{})};
    C.archwins(F.x,OP,4.0,5.4,{...o,nx:4,ny:2,sill:0,rw:.4,rd:.5}); C.archwins(F.z,WZ.slice(0,2),...WS,o); C.archwins(F.z,[WZ[2]],3.2,4.3,{...o,nx:3}); C.archwins(F.b,WB,...WS,o); C.archwins(F.n,WN,...WS,o); };
  // wall between the vaults and the wall top: tiled fields under each arch
  const gables=({tile=1}={})=>{ for(let i=0;i<3;i++){ const c=Z0+VW*(i+.5),hd=C.headline('point',VW,VH,VH*.985),P=[]; for(let j=0;j<12;j++){ const a=-VW/2+VW*j/12+.02,b=a+VW/12-.02; P.push([[c+a,EW],[c+b,EW],[c+b,EW+Math.max(.05,hd.yy(b)-.12)],[c+a,EW+Math.max(.05,hd.yy(a)-.12)]]); } [[X1,1],[VX0+.25,-1]].forEach(([x,e])=>{ const G=e>0?face('x',x):flip(face('x',x)),L=[]; for(let j=0;j<12;j++){ const a=-VW/2+VW*j/12,b=a+VW/12; F.x&&G.bb(L,c+a,c+b,EW-.02,EW+Math.max(.05,Math.min(hd.yy(a),hd.yy(b))-.14),-.3,0,shade(pick(C.RAW),.12)); } mesh(L); if(tile) C.tiles(C.fmap(G,.03),{polys:P,box:[c-VW/2,c+VW/2,EW,EW+VH]},{pat:e>0?'white':'star',size:1.7}); }); } };
  const vaults=(o={})=>{ for(let i=0;i<3;i++){ const c=Z0+VW*(i+.5); striped(VX0,VX1,c,VW/2,EW,VH,{n:7,k:14,hem:0,...o}); if(!o.on) lip(VX1,c,VW/2,EW,VH); } };
  const porch=(beam=1)=>{ const L=[]; for(let i=0;i<=3;i++){ const z=Math.min(Z1-.3,Math.max(Z0+.3,Z0+i*VW)); post(L,VX1-.5,z,.12,EW,.24); } if(beam) for(let i=0;i<=3;i++){ const z=Z0+i*VW; bb(L,VX0,VX1,EW-.25,EW+.12,z-.2,z+.2,shade(C.CREAM[1],.05)); } mesh(L); };
  const paving=(o,cols=C.BASE)=>{ const D=[]; C.paving(D,o,0,.12,{t:1.6,cols}); mesh(D); }, apron=cols=>paving({x0:X0-.8,x1:VX1+.6,z0:Z0-.4,z1:Z1+.4},cols);
  // canopy: walnut posts and pointed hoops, striped cloth, seats with carpets
  const canopy=(c,{cloth=1,seats=1,hoops=1,...o}={})=>{ const L=[],M=vmap(c,CW,CE,CH); paving({x0:CX0,x1:CX1,z0:c-CW-.2,z1:c+CW+.2},o.pave); if(hoops){ SP.forEach(x=>{ [-1,1].forEach(s=>post(L,x,c+s*(CW-.2),.12,CE-.05,.16)); for(let k=0;k<10;k++) L.push([bg(M(x,k/10,-.2),M(x,(k+1)/10,-.2),.1,.1,6),C.WALNUT[2]]); }); [-1,1].forEach(s=>L.push([bg([CX0,CE-.05,c+s*(CW-.15)],[CX1,CE-.05,c+s*(CW-.15)],.12,.12,6),C.WALNUT[1]])); }
    if(cloth){ striped(CX0,CX1,c,CW,CE,CH,{n:13,k:12,...o}); lip(CX0,c,CW,CE,CH,{q2:null}); lip(CX1,c,CW,CE,CH); C.teamline(face('z',c+CW+.06),CX0+.2,CX1-.2,CE-.72,{h:.28,d:.1}); }
    if(seats) CT.forEach(([a,b],i)=>{ const g=pick2(i),z0=c-1.7,z1=c+1.7; bb(L,a,b,.12,.75,z0,z1,C.WALNUT[1]); bb(L,a+.05,b-.05,.75,.88,z0+.05,z1-.05,g[0]); bb(L,a+.5,b-.5,.88,.93,z0+.5,z1-.5,C.CREAM[0]); bb(L,a+.75,b-.75,.93,.97,z0+.75,z1-.75,g[1]); [[a+.1,a+.55,z0+.1,z1-.1],[a+.55,b-.1,z0+.1,z0+.5]].forEach(v=>bb(L,v[0],v[1],.88,1.35,v[2],v[3],g[2])); L.push([at(cy(.62,.5,.14,14),(a+b)/2,1.02,c),[222,164,56]],[at(cy(.2,.14,.42,9),(a+b)/2,1.25,c),[236,190,92]]); bb(L,a,b,.2,.7,z1,z1+.05,g[0]); }); if(L.length) mesh(L); };
  const pick2=i=>[[C.CARP[0],C.TEAL[0],C.OCHRE[0]],[C.TEAL[0],C.CARP[0],C.CREAM[1]],[C.OCHRE[1],C.CARP[1],C.TURQ[1]]][i%3];
  // lump of food in small faces
  const blob=(L,x,y,z,rx,ry,rz,cols,{n=10,k=6,v=.16,b=0,spots=0}={})=>{ for(let j=0;j<k;j++) for(let i=0;i<n;i++) L.push([new THREE.SphereGeometry(1,2,2,(i+(j%2)*.5)/n*2*PI,2*PI/n*.98,PI*j/k+.01,PI/k*.98).scale(rx*(.97+R()*.06),ry,rz).translate(x,y,z),shade(b?C.K(pick(cols),b):R()<spots?pick(CHAR):pick(cols),b?.3:v)]); L.push([new THREE.SphereGeometry(.94,10,7).scale(rx,ry,rz).translate(x,y,z),[52,28,14]]); };
  // giant skewers along x at the origin, 12 m long. kind 0 minced kebab, 1 saffron chicken. b = burnt (brightness), n = pieces kept
  const skewer=(kind,{b=0,food=1}={})=>{ const L=[],q=c=>b?C.K(c,.5):c; bb(L,-4.9,5.0,-.12,.12,-.2,.2,q(STEEL)); L.push([at(new THREE.ConeGeometry(.24,1.0,4),5.45,0,0,0,0,-PI/2),q(STEEL)],[bg([-6.3,0,0],[-4.8,0,0],.3,.24,9),q(C.WALNUT[2])],[at(cy(.36,.36,.2,10),-4.8,0,0,0,0,PI/2),q([222,164,56])],[at(cy(.36,.36,.2,10),-6.3,0,0,0,0,PI/2),q([222,164,56])]);
    if(food){ if(!kind){ [-3.75,4.0].forEach(x=>{ blob(L,x,0,0,.95,1.05,1.05,TOM,{b,spots:.1}); }); const n=7; for(let i=0;i<n;i++) blob(L,-2.3+i*.79,0,0,.62,1.02+.08*(i%2),1.1,MEAT,{n:9,k:5,b,spots:.16}); if(!b) for(let i=0;i<n;i++) L.push([at(GEO(.16,.1,1.3),-2.05+i*.79,.98,0,0,.5,0),CHAR[0]]); }
      else [[-3.7,1],[-2.25,0],[-1.2,2],[-.15,0],[1.3,1],[2.75,0],[3.95,2]].forEach(([x,t],i)=>{ if(t===2) blob(L,x,0,0,.32,.95,.95,[[96,146,58],[78,128,48],[118,166,74]],{n:8,b}); else if(t===1) blob(L,x,0,0,.8,.98,.98,TOM,{b,spots:.1}); else blob(L,x,0,0,.88,1.05,1.05,SAF,{n:9,b,spots:.16}); }); }
    mesh(L); };
  // charcoal grill on top of the pylon with the two skewers over it
  const grill=({coals=1,b=0,food=[1,1]}={})=>{ const L=[],Q=[],q=c=>b?C.K(c,.45):c; for(let i=0;i<8;i++) [-1.25,1.1].forEach(z=>bb(L,-4+i+.01,-3+i-.01,.3,1.75,z,z+.15,shade(q(i%2?[176,96,52]:[190,108,60]),.08))); [-4,3.85].forEach(x=>bb(L,x,x+.15,.3,1.75,-1.1,1.1,q([176,96,52]))); bb(L,-4,4,.2,.4,-1.25,1.25,q([120,70,44])); bb(L,-3.85,3.85,.4,1.3,-1.1,1.1,[40,34,32]); [[-4.1,4.1,1.7,1.9,-1.35,-1.1],[-4.1,4.1,1.7,1.9,1.1,1.35]].forEach(v=>bb(L,...v,q([226,172,64]))); [-3.2,3.2].forEach(x=>[-.9,.9].forEach(z=>bb(L,x-.15,x+.15,-.2,.3,z-.15,z+.15,q([60,56,52])))); if(coals) for(let i=0;i<60;i++) (R()<.6?Q:L).push([at(GEO(.42,.3,.42),-3.6+R()*7.2,1.35+R()*.25,-.85+R()*1.7,R(),R(),R()),R()<.5?[255,96,30]:R()<.6?[255,150,50]:[70,40,32]]); mesh(L); if(Q.length) mesh(Q,m.sign);
    if(food[0]) stand(()=>skewer(0,{b}),.1,2.75,.55,.0,0,.0); if(food[1]) stand(()=>skewer(1,{b}),.0,4.55,-.5,.0,0,.13); };
  const pylon=({legs=1,board=1,food=[1,1],top=1}={})=>{ stand(()=>{ const f=face('z',0),L=[]; C.solid({x0:-3,x1:3,z0:-1.2,z1:1.2},0,1.2,m.black,-.1); [[face('z',1.2),-3,3],[flip(face('z',-1.2)),-3,3],[face('x',3),-1.2,1.2],[flip(face('x',-3)),-1.2,1.2]].forEach(([G,a,b])=>C.tile(G,a,b,0,1.2,{pat:'chain',size:1.2,ny:1})); bb(L,-3.15,3.15,1.2,1.4,-1.35,1.35,C.CREAM[0]); const h=LH*legs; [-1.8,1.8].forEach(x=>{ const n=Math.round((h-1.4)/.8); for(let k=0;k<n;k++) bb(L,x-.45,x+.45,1.4+k*(h-1.4)/n+.01,1.4+(k+1)*(h-1.4)/n-.01,-.45,.45,shade(pick(legs<1?C.RAW:Math.floor(k/2)%2?C.TURQ:C.CREAM),.08)); }); if(legs===1){ bb(L,-3.2,3.2,LH-.1,LH+.25,-1.0,1.0,C.CREAM[1]); bb(L,-2.9,2.9,LH-.35,LH-.1,-.8,.8,C.TURQ[1]); }
      if(board){ bb(L,-3.2,3.2,8.0,11.2,-.3,.08,C.TEAL[0]); C.hsign(f,0,9.6,'کباب',{size:1.85,pad:.45}); C.teamline(C.off(f,.3),-2.2,2.2,7.35,{h:.36,d:.25}); [-1.8,1.8].forEach(x=>bb(L,x-.5,x+.5,7.0,7.7,-.5,.5,C.CREAM[0])); } mesh(L); if(top) stand(()=>grill({food}),0,LH+.25,0,0,0,0,1.16); },PX,0,PZ,PI/4); };
  const chim=(h=CHM[2],b=0)=>[0,1].forEach(i=>{ const [x,z]=CHM[i],L=[]; C.box({x0:x-.7,x1:x+.7,z0:z-.7,z1:z+.7},EW-.4,h,'buff',{k:.7,...(b?{cols:C.soot(C.BUFF)}:{})}); bb(L,x-.95,x+.95,h,h+.3,z-.95,z+.95,C.CREAM[1]); bb(L,x-.5,x+.5,h+.3,h+.75,z-.5,z+.5,[40,34,30]); bb(L,x-.8,x+.8,h+.75,h+.95,z-.8,z+.8,C.TURQ[1]); mesh(L); });
  return {C,stand,F,vmap,striped,lip,post,walls,gables,vaults,porch,paving,apron,canopy,blob,skewer,grill,pylon,chim,WZ,WB,WN,WS,OP,hz}; };

registerBuilding({ id:'ir-shop-burger', name:'Iranian Kebab House', role:'Kebab house under two giant skewers on a charcoal grill · 4 × 4 tiles', dist:82, ty:6.5, seed:1181,

build(H){
  const K=kit(H), {C,F}=K, {m,bb,mesh,shade,pick,face}=H, L=[], Q=[]; K.apron(); K.walls(); K.gables(); K.vaults(); K.porch();
  // order windows: counters with brass bowls, piles of flat bread, lamps
  OW.forEach((s,i)=>{ F.x.bb(L,s-1.95,s+1.95,.05,1.25,.05,.75,shade(C.WALNUT[1],.06)); F.x.bb(L,s-2.1,s+2.1,1.25,1.42,.0,.95,C.TRAV[0]); [-1.3,-.4,.5,1.4].forEach((o,k)=>F.x.bb(L,s+o-.3,s+o+.3,1.42,1.62+((k+i)%2)*.3,.3,.8,shade([[232,190,124],[222,164,56],[226,178,110],[212,46,34]][(k+i)%4],.1))); F.x.bb(Q,s-.25,s+.25,4.0,4.5,.5,.9,LT); });
  C.friezering({...pav,x1:VX0+.2},EW-.75,{h:.85,g:.06}); C.frieze(F.z,VX0+.3,X1,EW-.75,{h:.85,d:.22});
  { const y=C.seamroof(RFP).top; C.dome(DM[0],DM[1],y,DM[2],{drum:1.9}); C.evapcoolers(-9.6,-5.6,y,{n:2,k:1.25}); C.evapcoolers(-11.2,6.9,y,{n:2,ax:'x',k:1.2}); K.chim(); }
  { C.box(COOL,0,3.8,'buff',{k:.8,hZ:[]}); C.flatroof({...COOL,z1:Z0-.3,y:3.8,p:.35,over:.12,band:0,t:1.6}); C.watertanks(-12.2,-10.4,3.9,{n:2,ax:'x',k:1.05}); }
  K.canopy(CA); K.canopy(CB); K.pylon(); [-2.3,2.3].forEach(o=>C.planter(PX-3.6+o*.5+1.0,o*2.0,{w:1.2})); mesh(L); mesh(Q,m.sign);
},

// 1: slabs, turquoise tile foot of the kitchen, footings of the posts, base of the pylon, bricks and rolls of cloth
build1(H){
  const K=kit(H), {C,F}=K, {m,bb,mesh,shade,pick,siteboard}=H, L=[]; C.solid(pav,0,.35,m.slab,.2); C.paving(L,pav,.3,.42,{t:1.9,cols:C.CONCS,g:.2}); [[F.x,Z0,Z1],[F.z,X0,X1],[F.b,Z0,Z1],[F.n,X0,X1]].forEach(([f,a,b],i)=>{ const h=i===0?OW.map(s=>[s-2,s+2,0,3]):[]; let p=a; for(const [u,v] of [...h,[b,b]]){ f.bx(p+.05,u-.05,.3,1.1,-.4,-.02,m.slab); p=v; } C.wall(f,a,b,.3,1.2,C.TURQ,{len:.6,h:.4,holes:h}); if(i) C.wall(f,a,b-(i===1?5:0),1.2,1.8+i*.3,'buff',{cols:C.RAW,k:.8}); if(i) f.bx(a+.05,b-.05-(i===1?5:0),1.1,1.7+i*.3,-.4,-.02,m.slab); });
  [CA,CB].forEach(c=>{ K.canopy(c,{cloth:0,seats:0,hoops:0}); SP.forEach(x=>[-1,1].forEach(s=>{ bb(L,x-.3,x+.3,.12,.57,c+s*(CW-.2)-.3,c+s*(CW-.2)+.3,C.TURQ[1]); bb(L,x-.13,x+.13,.57,1.6,c+s*(CW-.2)-.13,c+s*(CW-.2)+.13,C.WALNUT[2]); })); }); for(let k=0;k<5;k++) bb(L,4.6,8.6,k*.18,k*.18+.16,-3.6,-1.8,shade(pick(k%2?REDS:C.CREAM),.08)); for(let k=0;k<3;k++) for(let i=0;i<4;i++) bb(L,4.6+i*1.0,5.5+i*1.0,k*.42,k*.42+.4,2.4,3.6,shade(pick(C.RAW),.1));
  K.stand(()=>{ const M=[]; bb(M,-3,3,0,1.2,-1.2,1.2,C.CONCS[1]); [-1.8,1.8].forEach(x=>bb(M,x-.45,x+.45,1.2,2.4,-.45,.45,C.RAW[2])); mesh(M); },PX,0,PZ,PI/4); mesh(L); siteboard(3.6,0,0);
},

// 2: raw brick kitchen up to the springing, timber hoops of all the vaults, ribs of the dome, pylon half way
build2(H){
  const K=kit(H), {C,F}=K, {m,bb,bg,mesh,shade,pick,siteboard,scaffold}=H, L=[], w=()=>shade(pick(C.WOOD),.18); C.solid(pav,0,.35,m.slab,.2); K.walls(EW,{raw:1}); C.roofframe({...RFP,merlons:0,ax:'z',part:.5,prop:.3}); C.dome(DM[0],DM[1],EW+.1,DM[2],{drum:1.9,part:'frame',share:.3}); K.chim(9.2); K.porch();
  const hoop=(x,c,w2,y,h)=>{ const M=K.vmap(c,w2,y,h); for(let k=0;k<10;k++) L.push([bg(M(x,k/10,-.1),M(x,(k+1)/10,-.1),.13,.13,5),w()]); }; for(let i=0;i<3;i++){ const c=Z0+VW*(i+.5),M=K.vmap(c,VW/2,EW,VH); for(let j=0;j<=5;j++) hoop(VX0+(VX1-VX0)*j/5,c,VW/2,EW,VH); [.2,.35,.5,.65,.8].forEach(t=>L.push([bg(M(VX0,t,.05),M(VX1,t,.05),.08,.08,4),w()])); }
  K.canopy(CA,{cloth:0,seats:0}); K.canopy(CB,{cloth:0,seats:0}); K.pylon({legs:.6,board:0,top:0}); mesh(L); scaffold(F.z,X0+.2,VX0,EW-.4,.4); siteboard(3.9,0,0);
},

// 3: red earth plaster on, half the stripes laid, one canopy covered, dome in bare brick, board up, the grill still without skewers
build3(H){
  const K=kit(H), {C,F}=K, {siteboard,scaffold,face,bg,mesh,shade,pick}=H, L=[]; K.apron(); K.walls(EW,{glass:0}); K.gables({tile:0}); K.porch(); K.vaults({on:(i,j)=>i<4||(i<6&&j<5)}); for(let i=0;i<3;i++){ const c=Z0+VW*(i+.5),M=K.vmap(c,VW/2,EW,VH); [.6,.8,1].forEach(t=>{ const x=VX0+(VX1-VX0)*t; for(let k=0;k<10;k++) L.push([bg(M(x,k/10,-.18),M(x,(k+1)/10,-.18),.12,.12,5),shade(pick(C.WOOD),.18)]); }); } mesh(L);
  C.roofframe({...RFP,merlons:0,ax:'z',part:.8,prop:.3}); C.dome(DM[0],DM[1],EW+.1,DM[2],{drum:1.9,cols:C.RAW,pattern:0,fin:0}); K.chim(9.2); C.box(COOL,0,3.8,'buff',{k:.8}); C.roofframe({...COOL,kind:'flat',z1:Z0-.3,y:3.8,p:.25,over:.12,part:.6,prop:.3}); K.canopy(CA); K.canopy(CB,{cloth:0,seats:0}); K.pylon({food:[0,0]}); scaffold(face('z',PZ+3.0),PX-3,PX+3,LH,.2); siteboard(3.9,0,0);
},

// burnt out: dome split, red walls ragged, vaults in rags on their hoops, one canopy crushed, the grill fallen off its pylon and the skewers on the grass
destroyed1(H){
  const K=kit(H), {C,F}=K, {m,bb,bg,mesh,shade,pick,face,rubble,scorch,at,GEO,J}=H, L=[], HP={cols:[...C.HEAP,...C.soot(C.REDMUD)]}, bc=[REDS.map(q=>C.K(q,.5)),C.soot(C.CREAM)], pv=[[126,116,98],[112,102,86]], rag=(i,j)=>Math.sin(i*2.1+j*1.7)+Math.sin(i*.9-j)>.15;
  scorch(X0,CX1,-15.5,15.5); K.apron(pv); C.solid(pav,0,.4,m.rub); [[F.x,Z0,Z1,s=>s<1?6.2:4.4-Math.abs(s-5)*.1,C.archholes(K.OP,4.0,5.4)],[F.z,X0,X1,s=>s<-8?6.4:4.6+Math.sin(s)*.5,K.hz],[F.b,Z0,Z1,s=>6+Math.sin(s)*.5,C.archholes(K.WB,...K.WS)],[F.n,X0,X1,s=>5.8-Math.max(0,s+9)*.2,C.archholes(K.WN,...K.WS)]].forEach(([f,a,b,h,q])=>C.brokenwall(f,a,b,h,{kind:'redmud',cols:C.soot(C.REDMUD),holes:q})); C.archwins(F.x,K.OP.slice(0,2),4.0,5.4,{glass:0,burnt:1,sill:0,rw:.4}); C.archwins(F.z,[K.WZ[0]],...K.WS,{glass:0,burnt:1});
  C.brokenroof({...RFP,y:EW-1.2,keep:.5,drop:4}); C.dome(DM[0],DM[1],EW-1.2,DM[2],{drum:1.9,part:'broken'}); K.chim(9.0,1); K.porch(0); for(let i=0;i<2;i++){ const c=Z0+VW*(i+.5),M=K.vmap(c,VW/2,EW,VH); K.striped(VX0,VX1,c,VW/2,EW-.1,VH,{n:7,k:12,cols:bc,v:.25,on:(a,j)=>rag(a+i*3,j)&&(a<4||j<4),hem:0}); [0,.5,1].forEach(t=>{ for(let k=0;k<(t===1?6:10);k++) L.push([bg(M(VX0+(VX1-VX0)*t,k/10,-.2),M(VX0+(VX1-VX0)*t,(k+1)/10,-.2),.12,.12,5),[62,46,36]]); }); }
  K.canopy(CA,{cloth:0,seats:0,pave:pv}); K.striped(CX0,CX1,CA,CW,CE,CH,{n:13,k:12,cols:bc,v:.25,on:rag,hem:0});
  K.paving({x0:CX0,x1:CX1,z0:CB-CW-.2,z1:CB+CW+.2},pv); SP.forEach((x,i)=>[-1,1].forEach(s=>L.push([bg([x,.1,CB+s*(CW-.2)],[x+J(.8),i%2?1.8:2.8,CB+s*(CW-.6)],.16,.14,7),[70,50,38]]))); { const M=[]; for(let i=0;i<13;i++) for(let j=0;j<5;j++){ if((i*5+j*3)%7===0) continue; const t=(j-2)/2.4; M.push([at(GEO(1.36,.12,1.35),CX0+.85+i*1.37,1.9-Math.abs(t)*1.3+Math.sin(i*.8)*.35,CB+t*CW*.96,t*.75,0,Math.cos(i*.8)*.2),shade(pick(bc[i%2]),.25)]); } mesh(M); }
  K.stand(()=>{ const M=[],T=[]; C.solid({x0:-3,x1:3,z0:-1.2,z1:1.2},0,1.2,m.dark,-.05); C.tile(face('z',1.2),-3,3,0,1.2,{pat:'chain',size:1.2,ny:1,burnt:1}); for(let k=0;k<10;k++) bb(M,-2.25,-1.35,1.2+k*.85,2.03+k*.85,-.45,.45,shade(pick(C.soot(k%4<2?C.CREAM:C.TURQ)),.15)); M.push([bg([1.8,1.2,0],[1.8,4.2,0],.5,.46,4),[116,90,66]],[bg([1.8,4.2,0],[4.0,1.0,-1.6],.46,.42,4),[104,80,60]]); bb(T,-2.3,-1.3,7.2,7.55,-.5,.5,[1,1,1]); mesh(M); mesh(T,m.team); },PX,0,PZ,PI/4); K.stand(()=>{ C.hsign(face('z',0),0,0,'کباب',{size:1.7,bg:[20,52,54],q:[150,142,126],frame:[110,104,90],pad:.45}); const M=[]; bb(M,-3,3,-1.5,1.5,-.25,.05,[44,40,36]); mesh(M); },PX-3.4,1.4,PZ-4.0,.95,-.95,.08);
  K.stand(()=>K.grill({coals:1,b:1,food:[0,0]}),PX-.6,.9,PZ+3.0,.4,.5,.12); K.stand(()=>K.skewer(0,{b:.62}),PX-4.2,1.0,PZ+4.8,.35,0,.03); K.stand(()=>K.skewer(1,{b:.7}),PX-3.0,1.1,PZ+7.6,.1,0,.02); mesh(L); rubble(X0+.3,X1-.3,Z0+.3,Z1-.3,2.6,150,{ember:.08,...HP}); C.sherds(X0+1,X1,-4,6,40,{h:2});
},

// low heap of red earth and brick on its turquoise foot, stubs of the canopies, a scale of the dome, the skewers still lying in front
destroyed2(H){
  const K=kit(H), {C,F}=K, {m,bb,mesh,shade,pick,rubble,scorch,at,cy}=H, L=[], HP={cols:[...C.HEAP,...C.soot(C.REDMUD),...C.REDMUD.map(q=>C.K(q,.8))]}; scorch(X0,CX1,-15.5,15.5); C.solid(pav,0,.35,m.rub);
  [[F.x,Z0,Z1,s=>1.6+Math.sin(s*1.3)],[F.z,X0,X1,s=>1.6+Math.sin(s)*.8],[F.b,Z0,Z1,s=>2.2-Math.abs(s)*.1],[F.n,X0,X1,s=>2]].forEach(([f,a,b,h],i)=>{ C.brokenwall(f,a,b,h,{kind:'redmud',cols:C.soot(C.REDMUD)}); if(i<2) C.wall(f,a,b,0,.8,C.soot(C.TURQ),{len:.6,h:.4,holes:[[a+4,a+6,0,1],[b-3,b-2,0,1]],d1:.2}); }); rubble(X0+.2,X1-.2,Z0+.2,Z1-.2,2.6,280,HP); C.lay(()=>C.dome(0,0,0,DM[2],{drum:.5,part:'broken'}),[DM[0]+1,.6,DM[1]],[.3,.2,-.35]); C.sherds(X0+2,X1+2,-6,6,60,{h:1.6});
  [CA,CB].forEach((c,k)=>{ rubble(CX0,CX1-.4,c-CW+.6,c+CW-.6,.9,90,{cols:[...REDS.map(q=>C.K(q,.5)),...C.soot(C.CREAM),...C.soot(C.WALNUT)]}); SP.forEach((x,i)=>[-1,1].forEach(s=>L.push([at(cy(.16,.2,.9+(i+k)%3*.4,8),x,.45+(i+k)%3*.2,c+s*(CW-.2)),[84,58,42]]))); });
  K.stand(()=>{ const M=[]; bb(M,-3,3,0,1.1,-1.2,1.2,[96,84,68]); [[-1.8,2.6],[1.8,1.4]].forEach(([x,h])=>bb(M,x-.45,x+.45,1.1,1.1+h,-.45,.45,[116,92,68])); mesh(M); },PX,0,PZ,PI/4); K.stand(()=>K.skewer(0,{b:.42}),PX-4.2,.95,PZ+4.6,.35,0,.03); K.stand(()=>K.skewer(1,{b:.42,food:0}),PX-2.8,.4,PZ+7.2,.1); K.stand(()=>K.grill({coals:0,b:1,food:[0,0]}),PX-1.2,.5,PZ-4.4,.7,.6,.1); mesh(L);
}});
}
