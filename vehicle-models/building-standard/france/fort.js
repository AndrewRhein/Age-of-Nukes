// French fortress (fr-fort), 5 x 5 tiles, finished building only: the same plan as `fort`. Kept: battered plinth, thick curtain walls with a walk and gun ports,
// four round corner towers with rapid guns, the twin-drum gatehouse on the sunny +X side, the stepped citadel with the main gun (`turret`), two radar faces, signals aerials.
// French: a Vauban foot of sloped brick with stone ribs and a stone cordon, and a Loire chateau on it: pale limestone towers with corbelled galleries under steep slate cones,
// white dormers in slate mansards, tall chimneys with pots and iron cresting.
{
const P0=22.4, PH=4.4;                                        // plinth: half width, height
const W=20.7, WT=4.6, WH=13.4;                                // curtain wall: outer half width, thickness, walk height
const BC=17.6, BR=5.5, RUN=13.6;                              // corner towers: middle, radius; half length of a wall run
const GZ=3.9, GY=7.2, GD=4.1, GX=17.4, GW=11.5;               // gate half width and height, gatehouse drum radius and middle, half width it takes
const C1=[-13.2,8.6,-10.6,10.6], C2=[-11.2,4.2,-7.8,7.8], TOP1=22.4, TOP2=29.2;  // citadel tiers: x0,x1,z0,z1 and roof heights
const CORN=[[BC,BC],[BC,-BC],[-BC,BC],[-BC,-BC]];
const DK=[52,60,66], LT=[255,226,160], ST=[104,113,116], BLK=[14,16,18];
const TUF=[[230,218,190],[222,209,180],[238,227,202],[214,201,172],[233,221,195]], WHT=[240,232,212], OD=[[86,94,70],[78,86,62],[97,104,80]], SL=[[72,80,92],[63,71,83],[82,90,102],[56,63,74],[76,85,95]], ZN=[150,158,163];

registerBuilding({ id:'fr-fort', name:'French Fortress', role:'Vauban foot and Loire chateau, holds 12 infantry · 5 × 5 tiles', dist:138, ty:15, seed:733,
build(H){
  const C=FR(H), {m,mesh,bb,bx,block,add,at,cy,GEO,bg,shade,pick,face,trim,THREE}=H, stone={cols:TUF,len:1.8,h:.75};
  // ---------- Vauban foot: sloped brick between stone ribs, a round stone cordon on top ----------
  runs(H,C,P0-1.5).forEach(({F,i})=>{ const L=[]; (i?[[-P0,P0]]:[[-P0,-GZ-.8],[GZ+.8,P0]]).forEach(([a,b])=>{ F.bx(a+1.5,b-(b===P0?1.5:0),0,PH-.2,-4.6,.1,m.deck); const n=Math.round((b-a)/1.45),rib=Math.max(1,Math.round((b-a)/7.4));
    for(let j=0;j<6;j++){ const y=j*PH/6,e=(b-a)/n,d=1.5-j*.215; for(let k=0;k<n;k++){ const o=(j%2)*e*.5,s0=Math.max(a+.3+j*.14,a+k*e-o),s1=Math.min(b-.3-j*.14,a+(k+1)*e-o+(k===n-1?o:0)); if(s1-s0>.25) wedge(L,F,s0+.04,s1-.04,y+.03,y+PH/6-.03,d,d-.19,shade(pick(C.NBRICK),.18)); } for(let k=0;k<=rib;k++){ const s=Math.min(b-2,Math.max(a+2,a+(b-a)*k/rib)),w=j%2?.95:.62; wedge(L,F,s-w,s+w,y+.02,y+PH/6-.02,d+.2,d+.01,shade(pick(TUF),.08)); } }
    const c=Math.round((b-a)/2); for(let k=0;k<c;k++){ F.bb(L,a+.9+k*(b-a-1.8)/c+.03,a+.9+(k+1)*(b-a-1.8)/c-.03,PH-.05,PH+.45,-1.1,.6,shade(WHT,.06)); } }); mesh(L); });
  block(-W+WT,W-WT,-W+WT,W-WT,0,.1,m.slab); paving(H,-16,16,-16,16,.1,14,14,[164,154,132]);
  // ---------- curtain walls: brick fields in a stone frame, corbelled stone parapet ----------
  runs(H,C,W).forEach(({F,i,seg})=>seg.forEach(([a,b])=>{ const len=b-a,n=Math.max(1,Math.round(len/5.4)),e=len/n,P=[...Array(n)].map((_,k)=>a+(k+.5)*e),hs=i?P.map(s=>[s-.95,s+.95,7.5,9.0]):[],L=[],Q=[];
    F.bx(a,b,PH-.2,WH,-WT,0,m.slab); C.brick(F,a,b,PH,WH-1.7,{cols:C.NBRICK,len:1.3,h:.55,holes:hs}); C.brick(F,a,b,WH-1.7,WH,stone); if(i>1) C.brick(face(F.ax,F.p+WT),a,b,.1,WH,stone); C.stringcourse(F,a,b,PH+.8,{h:.5,d:.3,q:WHT});
    hs.forEach(([c,d,u,v])=>{ F.bx(c,d,u,v,-.4,.02,m.black); F.bb(L,c-.6,d+.6,v,v+.6,0,.6,WHT); F.bb(L,c-.5,d+.5,u-.35,u,0,.5,WHT); [c-.5,d].forEach(s=>F.bb(L,s,s+.5,u,v,0,.42,WHT)); });
    for(let k=1;k<n;k++){ const s=a+k*e; for(let j=0;j<8;j++){ const w=j%2?.95:.7; wedge(L,F,s-w,s+w,PH+j*.85+.03,PH+(j+1)*.85-.03,1.2-j*.12,1.08-j*.12,shade(pick(TUF),.09)); } F.bb(L,s-.4,s+.4,11.5,11.75,0,1.1,DK); F.bb(Q,s-.32,s+.32,11.38,11.5,.2,1,LT); }
    if(i<2) trim(F,a+.15,b-.15,WH-1.55,.3); const c=Math.round(len/2.3),w=len/c; for(let k=0;k<c*2;k++) F.bb(L,a+k*w/2+.14,a+(k+1)*w/2-.14,WH-1.0,WH-.1,.05,.75,shade(WHT,.1)); for(let k=0;k<c;k++){ const s=a+k*w; F.bb(L,s+.02,s+w-.02,WH-.1,WH+.8,.05,.85,shade(pick(TUF),.08)); F.bb(L,s+.34,s+w-.34,WH+.8,WH+1.9,.05,.85,shade(pick(TUF),.08)); F.bb(L,s+.26,s+w-.26,WH+1.9,WH+2.1,-.03,.95,WHT); }
    const k=Math.round(len/2); for(let j=0;j<k;j++) [0,1].forEach(v=>F.bb(L,a+j*len/k+.04,a+(j+1)*len/k-.04,WH,WH+.12,-WT+v*2+.04,-WT+v*2+1.96,shade([164,154,132],.14))); [.6,1.15].forEach(y=>F.bb(L,a,b,WH+y,WH+y+.08,-WT+.1,-WT+.18,ST)); mesh(L); if(Q.length) mesh(Q,m.sign); }));
  // ---------- round corner towers: limestone drum, corbelled gallery with windows, steep slate cone with dormers ----------
  CORN.forEach(([x,z])=>{ footring(H,C,x,z,BR+1.15,BR+.6); drum(H,x,z,BR+.05,BR,PH+.4,17.6,TUF,{len:1.8,h:.75,bands:[11],bcols:[WHT]}); const L=[];
    [[8.0,.2],[14.2,.6]].forEach(([y,o])=>{ around(H,L,x,z,BR+.06,8,y,1.5,2.7,.3,WHT,{a0:o}); around(H,L,x,z,BR+.14,8,y,.85,2.0,.3,BLK,{a0:o}); around(H,L,x,z,BR+.2,8,y+1.45,1.8,.32,.7,WHT,{a0:o}); });
    add(cy(BR+.35,BR+.35,.44,32),m.team,x,16.5,z); around(H,L,x,z,BR+.5,22,17.7,.6,1.5,1.2,WHT); add(cy(BR+1.15,BR+.7,.6,28),m.black,x,18.3,z); mesh(L);
    drum(H,x,z,6.7,6.7,18.4,21.9,TUF,{len:1.8,h:.72,bands:[18.6],bcols:[WHT]}); const M=[]; around(H,M,x,z,6.72,14,20.35,1.45,1.9,.3,WHT); around(H,M,x,z,6.8,14,20.35,.95,1.45,.3,[72,118,130],{v:.4}); mesh(M);
    cone(H,x,z,7.3,21.9,13.2,[.06,.785,1.51],1); C.epi(x,34.9,z,1.5,C.ZINC[2]); rapid(H,x,z,18.4,OD,4.4); });
  // ---------- gatehouse: two drums with cones, stone portal with drawbridge slots, gable roof and sign ----------
  [-1,1].forEach(s=>{ const z=s*(GZ+GD-.3),x=GX,L=[]; footring(H,C,x,z,GD+.95,GD+.5); drum(H,x,z,GD+.03,GD,PH+.4,18.4,TUF,{len:1.7,h:.75,bands:[11.2],bcols:[WHT]});
    [8.4,14.4].forEach(y=>{ around(H,L,x,z,GD+.06,6,y,1.45,2.6,.3,WHT,{a0:.5}); around(H,L,x,z,GD+.14,6,y,.8,1.9,.3,BLK,{a0:.5}); }); around(H,L,x,z,GD+.25,16,18.1,.5,1.1,.8,WHT); mesh(L); add(cy(GD+.3,GD+.3,.42,28),m.team,x,17.1,z); drum(H,x,z,GD+.55,GD+.55,18.6,20.2,TUF,{len:1.7,h:.8}); cone(H,x,z,GD+.95,20.2,9.0,[1.57],.8); C.epi(x,29,z,1.1,C.ZINC[2]); });
  { const x=GX,F=face('x',x+1.6),G=face('x',x-1.2),y0=GY+.5,y1=16.6,L=[],Q=[]; bx(x-5,x-1.4,0,y0,-GZ,GZ,m.black); bx(x-5,x+1.6,y0,y1,-GZ,GZ,m.slab); C.brick(F,-GZ,GZ,y0,y1,stone); C.stringcourse(F,-GZ,GZ,y0-.1,{h:.8,d:1.2,q:WHT}); C.cornice(F,-GZ,GZ,y1,{h:.9,d:.7});
    [-GZ,GZ-.7].forEach(s=>F.bb(L,s,s+.7,0,y0,-3,1.0,WHT)); [-2.7,2.0].forEach(s=>{ F.bb(L,s-.2,s+.9,11.9,15.4,0,.25,WHT); F.bb(L,s+.1,s+.6,12.1,15.2,.2,.32,BLK); }); L.push([at(cy(1.35,1.35,.4,24),F.p+.1,13.7,0,0,0,Math.PI/2),WHT]); mesh(L.splice(0)); C.horloge(face('x',F.p+.2),0,13.7,1.1); C.hsign(F,0,10,'FORT',{size:1.7});
    C.seamroof({x0:x-5,x1:x+1.6,z0:-GZ,z1:GZ,y:y1,h:6.4,over:.35,kind:'hip',ax:'z',mat:'slate',band:0}); C.lucarne({x0:x-5,x1:x+1.6,z0:-GZ,z1:GZ,y:y1,h:6.4,over:.35,kind:'hip',ax:'z',mat:'slate'},'x+',0,{t:.08,w:2.1,h:2.9,top:'gable'});
    [[-GZ+.7,-.06],[.06,GZ-.7]].forEach(([a,b])=>{ G.bb(L,a,b,.1,GY,0,.25,[84,58,40]); for(let i=0;i<6;i++) G.bb(L,a+i*(b-a)/6+.05,a+(i+1)*(b-a)/6-.05,.3,GY-.2,.25,.45,shade([104,72,48],.2)); [1.1,3.5,GY-1.1].forEach(y=>G.bb(L,a,b,y,y+.36,.25,.6,[52,54,56])); });
    [-2.2,2.2].forEach(s=>{ F.bb(L,s-.4,s+.4,y0-.95,y0-.55,.2,1.1,DK); F.bb(Q,s-.3,s+.3,y0-1.05,y0-.95,.3,1.0,LT); }); mesh(L); mesh(Q,m.sign); }
  // ---------- lower citadel: limestone palace under a slate skirt with white dormers ----------
  { const [x0,x1,z0,z1]=C1,e=TOP1-4.2; bx(x0,x1,0,e,z0,z1,m.slab); boxsides(H,C,C1).forEach(([F,a,b],k)=>{ const S=C.spread(a+.8,b-.8,5),V=C.grid(S,[5.6,10.2,14.9]).filter(([s,y])=>k||Math.abs(s)>2.6||y>8),d=k?[]:[[-2.2,2.2,0,5.2]];
      if(k<2){ C.fenetres(F,V,1.6,3.0,{style:'corniche',warm:.16}); } C.brick(F,a,b,.1,e-.9,{...stone,holes:k<2?[...C.holes(V,1.6,3.0),...d]:[]}); if(k<2){ C.stringcourse(F,a,b,12.6,{h:.4,d:.35,q:WHT}); C.chaine(F,[a+.6,b-.6],.1,e-1,{w:1.3,q:WHT}); } C.cornice(F,a,b,e-.05,{h:1.0,d:.6}); });
    { const F=face('x',x1); H.shutter(F,-2.2,2.2,.1,5,[96,104,84]); const L=[]; F.bb(L,-3.4,3.4,5.2,5.7,0,2.2,WHT); mesh(L); }
    C.seamroof({x0,x1,z0,z1,y:e,h:4.2,run:1.4,over:.5,kind:'skirt',mat:'slate',crest:0,dormers:{n:[4,4],w:1.7,h:2.6,top:'round'}}); paving(H,x0+1.6,x1-1.6,z0+1.6,z1-1.6,TOP1,8,8,[140,142,142]); radars(H,TOP1,WHT);
    [-9.6,-1].forEach(x=>C.cheminee(x,9,TOP1-.4,TOP1+5.4,{w:2.4,d:1,cols:C.NBRICK})); }
  // ---------- upper citadel: smaller storey with big windows, slate skirt with cresting round the main gun ----------
  { const [u0,u1,w0,w1]=C2,e=TOP2-3.0; bx(u0,u1,TOP1-.3,e,w0,w1,m.slab); boxsides(H,C,C2).forEach(([F,a,b],k)=>{ const V=C.spread(a+.8,b-.8,4).map(s=>[s,TOP1+1.75]); if(k<2) C.fenetres(F,V,1.7,2.3,{style:'stone',warm:.3}); C.brick(F,a,b,TOP1,e-.6,{...stone,holes:k<2?C.holes(V,1.7,2.3):[]}); C.cornice(F,a,b,e-.05,{h:.8,d:.55}); });
    C.seamroof({x0:u0,x1:u1,z0:w0,z1:w1,y:e,h:3.0,run:1.0,over:.45,kind:'skirt',mat:'slate',crest:.7,dormers:{n:[3,3],w:1.6,h:2.1,top:'round'}}); paving(H,u0+1.2,u1-1.2,w0+1.2,w1-1.2,TOP2,6,6,[146,148,148]); gun(H,TOP2,OD); }
  // ---------- stair turret with its own cone where the mast stood, aerials beside it, two chimneys ----------
  { const x=-8.0,z=-4.6,y=TOP2-3,L=[]; drum(H,x,z,2.2,2.2,y,37.2,TUF,{len:1.3,h:.72,bands:[33.2],bcols:[WHT]}); [31.3,35.2].forEach((v,i)=>{ around(H,L,x,z,2.24,6,v,1.05,2.3,.3,WHT,{a0:.4+i*.5}); around(H,L,x,z,2.32,6,v,.6,1.7,.3,[72,118,130],{a0:.4+i*.5,v:.4}); }); add(cy(2.5,2.3,.5,20),m.slab,x,37.3,z); mesh(L); cone(H,x,z,2.9,37.4,7.2,[],.6); C.epi(x,44.2,z,1,C.ZINC[2]); add(cy(2.42,2.42,.42,24),m.team,x,36.7,z);
    C.cheminee(-9.4,1.4,TOP2-1.5,TOP2+4.6,{w:1.0,d:2.6,cols:C.NBRICK}); C.cheminee(-2.6,-6.4,TOP2-1.5,TOP2+4.6,{w:2.6,d:1.0,cols:C.NBRICK});
    const A=[]; [[-9.6,4.6,40],[-9.6,6.0,37]].forEach(([p,q,t])=>{ bb(A,p-.35,p+.35,TOP2,TOP2+.6,q-.35,q+.35,ST); A.push([bg([p,TOP2+.5,q],[p,t,q],.13,.07,5),[214,218,218]]); [t-3,t-5].forEach(v=>bb(A,p-.7,p+.7,v,v+.12,q-.06,q+.06,ST)); }); mesh(A); add(new THREE.SphereGeometry(.24,8,6),m.lamp,-9.6,40,4.6); }
  apron(H,[196,186,162]); H.tufts([[P0+.7,-15],[P0+.6,14.6],[-9,P0+.6],[9,P0+.6],[-P0-.4,5],[3,-P0-.4],[P0+.5,18],[17,P0+.5]]);
}});

// Round brick foot with stone ribs and cordon.
function footring(H,C,x,z,r0,r1){ drum(H,x,z,r0,r1,0,PH,C.NBRICK,{h:PH/6,len:1.45}); const L=[]; for(let j=0;j<6;j++) around(H,L,x,z,r0+(r1-r0)*(j+.5)/6,8,(j+.5)*PH/6,j%2?1.7:1.15,PH/6-.05,.55,WHT,{v:.08}); H.mesh(L); H.mesh([[H.at(H.cy(r1+.25,r1+.25,.45,28),x,PH+.2,z),WHT]]); }
// Steep slate cone, eave radius r, with a slight kick at the foot, zinc eave ring and white dormers at the angles dorm (0 = +Z).
function cone(H,x,z,r,y,h,dorm,k){ const {THREE,at,GEO,shade,pick,mesh,add,cy,m}=H,L=[],prof=t=>t<.12?r-(r*.16)*(t/.12):r*.84*(1-(t-.12)/.88),nj=Math.round(h/.72); add(cy(.05,r*.84-.15,h*.88,24),m.black,x,y+h*.56,z); add(cy(r*.84-.1,r-.12,h*.12,24),m.black,x,y+h*.06,z); L.push([at(cy(r+.05,r-.15,.32,32),x,y+.05,z),ZN]);
  for(let j=0;j<nj;j++){ const y0=y+h*j/nj,ra=prof(j/nj),rb=prof((j+1)/nj),rm=(ra+rb)/2,n=Math.max(5,Math.round(6.2832*rm/(1.05*(.6+.4*k)))),w=2*Math.max(rm,.12)*Math.tan(Math.PI/n),l=Math.hypot(h/nj,ra-rb)+.12,tl=Math.atan2(ra-rb,h/nj); for(let i=0;i<n;i++){ const a=(i+(j%2)/2)/n*6.2832; L.push([at(at(GEO(w-.05,l,.14),0,0,0,-tl),x+Math.sin(a)*rm,y0+h/nj/2+.05,z+Math.cos(a)*rm,0,a,0),shade(pick(SL),.2)]); } }
  dorm.forEach(a=>{ const s=.85+.35*k,Y=y+h*.12,R=r*.8,P=(g,u,v,d,rx=0)=>at(at(g,u*s,v*s,d,rx),x+Math.sin(a)*R,Y,z+Math.cos(a)*R,0,a,0); L.push([P(GEO(2.1*s,2.4*s,r*.42),0,1.2,-r*.12),shade(pick(TUF),.05)],[P(GEO(1.2*s,1.7*s,.2),0,1.15,r*.1),[72,118,130]],[P(GEO(.14,1.7*s,.26),0,1.15,r*.1),WHT],[P(GEO(2.5*s,.28,r*.46),0,2.4,-r*.1),WHT]); const g=new THREE.ConeGeometry(1.75*s,2.3*s,4,1,false,Math.PI/4); L.push([P(g,0,3.6,-r*.06),shade(SL[0],.1)],[P(cy(.05,.12,1*s,5),0,5.0,-r*.06),ZN]); }); mesh(L); }
// ---------- parts shared with the other national forts ----------
const boxsides=(H,C,[x0,x1,z0,z1])=>[[H.face('x',x1),z0,z1],[H.face('z',z1),x0,x1],[C.flip(H.face('x',x0)),z0,z1],[C.flip(H.face('z',z0)),x0,x1]];
const runs=(H,C,p)=>boxsides(H,C,[-p,p,-p,p]).map(([F],i)=>({F,i,seg:i===0?[[-RUN,-GW],[GW,RUN]]:[[-RUN,RUN]]}));
// A block against face F whose outer side leans in from depth d0 at the bottom to d1 at the top.
function wedge(L,F,s0,s1,y0,y1,d0,d1,q){ const n=L.length,d=Math.max(d0,d1); F.bb(L,s0,s1,y0,y1,0,d,q); const g=L[n][0],P=g.attributes.position,i=F.ax==='x'?'X':'Z',o=F.sg||1; for(let k=0;k<P.count;k++) if(Math.abs(P['get'+i](k)-F.p)>d-.01) P['set'+i](k,F.p+o*(P.getY(k)>(y0+y1)/2?d1:d0)); g.computeVertexNormals(); }
// Round masonry in lapped courses, radius r0 at the foot to r1 at the top. bands: heights of courses in another colour.
function drum(H,x,z,r0,r1,y0,y1,cols,{len=1.35,h=.62,t=.34,gap=.07,v=.2,bands=[],bcols=cols,core=1}={}){ const {at,GEO,shade,pick,mesh,add,cy,m}=H,L=[],nj=Math.max(1,Math.round((y1-y0)/h)),e=(y1-y0)/nj,B=new Set(bands.map(b=>Math.round((b-y0)/e-.5))),tilt=Math.atan((r0-r1)/(y1-y0)); if(core) add(cy(r1-t*.55,r0-t*.55,y1-y0-.06,26),m.black,x,(y0+y1)/2,z);
  for(let j=0;j<nj;j++){ const r=r0+(r1-r0)*(j+.5)/nj,n=Math.max(8,Math.round(6.2832*r/len)),w=2*r*Math.tan(Math.PI/n),b=B.has(j); for(let i=0;i<n;i++){ const a=(i+(j%2)/2)/n*6.2832,R=r-t/2+(b?.12:0)+H.R()*.04; L.push([at(at(GEO(w-gap,e-gap,t),0,0,0,-tilt),x+Math.sin(a)*R,y0+(j+.5)*e,z+Math.cos(a)*R,0,a,0),shade(pick(b?bcols:cols),v)]); } } mesh(L,m.any); }
// n blocks w x h x d in a circle, middle of the block at radius r.
function around(H,L,x,z,r,n,y,w,h,d,q,{a0=0,v=.12}={}){ for(let i=0;i<n;i++){ const a=a0+i/n*6.2832; L.push([H.at(H.GEO(w,h,d),x+Math.sin(a)*r,y,z+Math.cos(a)*r,0,a,0),H.shade(q,v)]); } }
// Main gun: the group and its tubes keep the measurements of `fort`.
function gun(H,r,OD){ const {THREE,m,at,cy,bb,bg,group,merge,add}=H,g=group(0,r+.1,1.2),L=[]; g.name='turret'; g.rotation.y=-.5; g.scale.setScalar(1.42); L.push([at(cy(1.75,1.95,.5,22),0,.25,0),ST],[at(cy(1.5,1.5,.2,22),0,.55,0),[70,78,80]]);
  const hull=(p,z,q)=>{ const s=new THREE.Shape(p.map(a=>new THREE.Vector2(...a))),e=new THREE.ExtrudeGeometry(s,{depth:2*z,bevelEnabled:false}); e.translate(0,0,-z); L.push([e.toNonIndexed(),q]); };
  hull([[-1.9,.6],[1.3,.6],[1.66,1.05],[1.5,1.5],[.5,2.05],[-1.6,2.05],[-1.9,1.6]],1.05,OD[2]); hull([[-1.7,.62],[.9,.62],[1.2,1.05],[.9,1.45],[.2,1.85],[-1.5,1.85]],1.42,OD[0]);
  bb(L,-1.3,-.3,2.05,2.35,-.75,.25,OD[1]); bb(L,.0,.5,2.05,2.6,.35,.85,[92,100,102]); bb(L,.5,.56,2.15,2.5,.42,.78,[40,66,78]); L.push([at(cy(.34,.34,.14,12),-.8,2.4,-.25),OD[2]]); for(let i=0;i<4;i++) bb(L,-1.55+i*.5,-1.2+i*.5,1.0,1.5,1.42,1.52,OD[i%3]); L.push([bg([-1.5,2.05,.8],[-1.5,4.2,.8],.035,.02,4),DK]);
  [-.35,.35].forEach(q=>{ L.push([at(cy(.13,.16,4.4,12),3.95,1.2,q,0,0,-Math.PI/2),[74,80,80]],[at(cy(.2,.2,.7,12),5.85,1.2,q,0,0,-Math.PI/2),[58,63,64]],[at(cy(.19,.19,.9,12),2.5,1.2,q,0,0,-Math.PI/2),OD[1]]); }); add(merge(L),m.any,0,0,0,g); }
// Two canted phased radar faces on the front corners of the lower roof.
function radars(H,y,frame){ const {m,at,GEO,bb,shade,group,merge,add}=H; [[C1[1]-2.7,C1[3]-3,.62],[C1[1]-2.7,C1[2]+3,-.62]].forEach(([x,z,t])=>{ const g=group(x,y,z),L=[]; g.rotation.y=-t; bb(L,-1.6,.9,0,1.0,-1.9,1.9,shade(ST,.1)); bb(L,-1.4,.3,1.0,4.6,-1.8,1.8,shade(frame,.1)); const p=[[at(GEO(.2,4.4,3.8),0,0,0),[126,134,136]]]; for(let i=0;i<6;i++) for(let j=0;j<6;j++) p.push([at(GEO(.12,.6,.55),.14,-1.75+i*.7,-1.45+j*.58),shade([58,70,78],.3)]); p.forEach(([q,c])=>L.push([at(q,.75,3.1,0,0,0,.2),c])); add(merge(L),m.any,0,0,0,g); }); }
// Twin rapid gun on a corner tower, pointing out from the corner, middle at radius p.
function rapid(H,x,z,y,OD,p=0){ const {at,cy,GEO,bg,mesh}=H,L=[],a=Math.atan2(z,x),R=(u,q,r)=>[x+Math.cos(a)*(u+p)-Math.sin(a)*r,y+q,z+Math.sin(a)*(u+p)+Math.cos(a)*r]; L.push([at(cy(.8,1.0,.8,12),...R(0,.4,0)),ST],[at(GEO(1.7,1.15,1.6),...R(-.1,1.3,0),0,-a,0),OD[0]],[at(GEO(.45,.85,1.25),...R(.95,1.25,0),0,-a,0),OD[1]]); [-.32,.32].forEach(o=>L.push([bg(R(1,1.35,o),R(3.2,1.7,o),.14,.12,7),[62,68,70]])); mesh(L); }
// Threshold slabs, crash barrier and lifting arm at the gate.
function apron(H,q){ const {bb,mesh,shade}=H,L=[]; for(let i=0;i<4;i++) for(let j=0;j<4;j++) bb(L,17.5+i*1.25+.04,18.75+i*1.25-.04,0,.16,-3.3+j*1.65+.04,-1.65+j*1.65-.04,shade(q,.14)); for(let i=0;i<8;i++) bb(L,22.0,22.2,1.05,1.25,-3.3+i*.8,-2.5+i*.8,i%2?[200,40,30]:[236,236,230]); bb(L,21.8,22.4,0,1.35,-3.9,-3.3,q); bb(L,21.9,22.3,0,1.05,3.1,3.4,q); mesh(L); }
function paving(H,x0,x1,z0,z1,y,n,k,q){ const L=[]; for(let i=0;i<n;i++) for(let j=0;j<k;j++) H.bb(L,x0+(x1-x0)*i/n+.04,x0+(x1-x0)*(i+1)/n-.04,y,y+.12,z0+(z1-z0)*j/k+.04,z0+(z1-z0)*(j+1)/k-.04,H.shade(q,.16)); H.mesh(L); }
}
