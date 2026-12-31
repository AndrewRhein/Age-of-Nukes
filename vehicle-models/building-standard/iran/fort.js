// Iranian fortress (ir-fort), 5 x 5 tiles, finished building only: the same plan as `fort`. Kept: battered plinth, thick curtain walls with a walk and gun ports,
// four round corner towers with rapid guns, the twin-tower gatehouse on the sunny +X side, the stepped citadel with the main gun (`turret`), two radar faces, signals mast.
// Iranian: a mud-brick citadel like Arg-e Bam. Earth walls that lean inwards, tapered round towers with a second ring on top, stepped battlements, a turquoise tile band,
// a tiled portal with the board ارگ (citadel), rows of deep pointed bays in pale stone, a turquoise dome and a wind tower.
{
const P0=22.4, PH=4.4;                                        // plinth: half width, height
const W=20.7, WT=4.6, WH=13.4;                                // curtain wall: outer half width, thickness, walk height
const BC=17.6, BR=5.5, RUN=13.6;                              // corner towers: middle, radius; half length of a wall run
const GZ=3.9, GY=7.2, GD=4.1, GX=17.4, GW=11.5;               // gate half width and height, gatehouse drum radius and middle, half width it takes
const C1=[-13.2,8.6,-10.6,10.6], C2=[-11.2,4.2,-7.8,7.8], TOP1=22.4, TOP2=29.2;  // citadel tiers: x0,x1,z0,z1 and roof heights
const CORN=[[BC,BC],[BC,-BC],[-BC,BC],[-BC,-BC]];
const DK=[52,60,66], LT=[255,226,160], ST=[104,113,116], BLK=[14,16,18];
const OD=[[196,168,112],[184,156,102],[208,180,124]];

registerBuilding({ id:'ir-fort', name:'Iranian Fortress', role:'Mud-brick citadel, holds 12 infantry · 5 × 5 tiles', dist:138, ty:15, seed:733,
build(H){
  const C=IR(H), {m,mesh,bb,bx,block,add,at,cy,GEO,bg,shade,pick,face,THREE}=H, PI=Math.PI;
  // ---------- foot of big sand blocks, leaning earth walls with pointed niches, tile band and stepped merlons ----------
  runs(H,C,P0-1.5).forEach(({F,i})=>{ const L=[]; (i?[[-P0,P0]]:[[-P0,-GZ-.8],[GZ+.8,P0]]).forEach(([a,b])=>{ F.bx(a+1.5,b-(b===P0?1.5:0),0,PH-.2,-4.6,.1,m.deck); const n=Math.round((b-a)/2.2);
    for(let j=0;j<4;j++) for(let k=0;k<n;k++){ const e=(b-a)/n,o=(j%2)*e*.5,s0=Math.max(a+.3+j*.2,a+k*e-o),s1=Math.min(b-.3-j*.2,a+(k+1)*e-o+(k===n-1?o:0)); if(s1-s0>.25) wedge(L,F,s0+.04,s1-.04,j*1.1+.03,(j+1)*1.1-.04,1.5-j*.32,1.5-(j+1)*.32+.03,shade(pick(C.BASE),.14)); }
    for(let k=0;k<n;k++) F.bb(L,a+.9+k*(b-a-1.8)/n+.02,a+.9+(k+1)*(b-a-1.8)/n-.02,PH-.05,PH+.3,-1.1,.5,shade(C.BASE[2],.06)); }); mesh(L); });
  block(-W+WT,W-WT,-W+WT,W-WT,0,.1,m.slab); paving(H,-16,16,-16,16,.1,14,14,[178,154,112]);
  runs(H,C,W).forEach(({F,i,seg})=>seg.forEach(([a,b])=>{ const len=b-a,n=Math.max(1,Math.round(len/4.6)),e=len/n,P=i?[...Array(n)].map((_,k)=>[a+(k+.5)*e,6.4]):[],L=[],Q=[];
    F.bx(a,b,PH-.2,WH,-WT,0,m.slab); if(P.length) C.archwins(F,P,2.0,3.3,{fill:'dark',tile:i<3?1:0}); C.wall(F,a,b,PH,WH-.1,'mud',{holes:C.archholes(P,2.0,3.3)}); if(i>1) C.wall(face(F.ax,F.p+WT),a,b,.1,WH,'mud');
    for(let k=1;k<n;k++) for(let j=0;j<7;j++) wedge(L,F,a+k*e-.75+j*.03,a+k*e+.75-j*.03,PH+j*.8,PH+(j+1)*.8+.01,1.4-j*.18,1.22-j*.18,shade(pick(C.MUD),.06));
    if(i<2){ C.frieze(F,a,b,WH-1.35,{h:1.15,d:.2,size:1.15}); C.teamline(F,a,b,WH-2.35,{h:.32,d:.16}); } C.merlons(F,a,b,WH-.05,{w:1.8,h:1.75,d:.8,cols:C.MUD});
    const k=Math.round(len/2); for(let j=0;j<k;j++) [0,1].forEach(v=>F.bb(L,a+j*len/k+.03,a+(j+1)*len/k-.03,WH,WH+.12,-WT+v*2+.03,-WT+v*2+1.97,shade(C.STRAW[0],.12))); mesh(L); }));
  // ---------- tapered round corner towers, a smaller ring on the deck with the rapid gun ----------
  CORN.forEach(([x,z])=>{ drum(H,x,z,BR+1.4,BR+.95,0,PH,C.BASE,{h:1.1,len:1.9}); C.roundtower(x,z,BR+.75,20.0,{y0:PH-.1,kind:'mud',taper:.86,merlons:0,slits:0}); const r=y=>(BR+.75)*(1-.14*(y-PH)/(20-PH)),L=[];
    [[8.6,.2],[13.2,.6]].forEach(([y,o])=>arches(H,C,L,x,z,r(y)+.05,8,y,1.5,3.0,o)); mesh(L); tilering(H,C,x,z,r(17.6)+.14,16.8,18.3); C.teamring(x,z,r(15.9)+.2,15.9,{h:.42});
    add(cy(BR+.55,BR-.1,1.0,28),m.black,x,20.2,z); drum(H,x,z,BR+.25,BR+.75,19.5,20.7,C.MUD,{h:1.2,len:1.5,gap:.02,v:.08}); C.merlonring(x,z,BR+.75,20.6,{w:1.8,h:1.75,d:.7,cols:C.MUD}); mesh([[at(cy(BR+.1,BR+.1,.2,28),x,20.65,z),C.STRAW[1]]]);
    C.roundtower(x,z,3.7,24.0,{y0:20.6,kind:'mud',taper:.94,merlons:0,slits:0}); tilering(H,C,x,z,3.7,22.6,23.6); C.merlonring(x,z,3.65,23.95,{w:1.4,h:1.25,d:.5,cols:C.MUD}); mesh([[at(cy(3.2,3.2,.2,24),x,24,z),C.STRAW[1]]]); rapid(H,x,z,24.1,OD); });
  // ---------- gatehouse: two tapered towers and a tiled portal between them ----------
  [-1,1].forEach(s=>{ const z=s*(GZ+GD-.1),x=GX-.2,L=[]; drum(H,x,z,GD+.9,GD+.6,0,PH,C.BASE,{h:1.1,len:1.7}); C.roundtower(x,z,GD+.45,18.4,{y0:PH-.1,kind:'mud',taper:.86,merlons:0,slits:0}); arches(H,C,L,x,z,GD+.32,6,8.2,1.4,2.8,.5); arches(H,C,L,x,z,GD+.1,6,12.6,1.3,2.6,1.05); mesh(L);
    tilering(H,C,x,z,GD+.08,15.8,17.1); C.teamring(x,z,GD+.3,15.0,{h:.4}); drum(H,x,z,GD,GD+.4,18.0,19.1,C.MUD,{h:1.1,len:1.4,gap:.02,v:.08}); C.merlonring(x,z,GD+.4,19.0,{w:1.6,h:1.5,d:.6,cols:C.MUD}); mesh([[at(cy(GD-.1,GD-.1,.2,24),x,19.1,z),C.STRAW[1]]]); });
  { const F=face('x',19.0); bx(13,17.6,8,17.4,-GZ,GZ,m.slab); bx(13,15.6,0,8,-GZ,GZ,m.black); C.iwan(F,0,8.0,21.4,{d:1.6,bk:2.6,yb:17.4,b:.95,aw:5.0,ah:10.6,door:1,merlons:1}); C.hsign(face("x",20.72),0,15.6,'ارگ',{size:2.3}); }
  // ---------- lower citadel: earth walls, two floors of pointed bays in pale stone, tile band, merlons ----------
  { const [x0,x1,z0,z1]=C1; bx(x0,x1,0,TOP1,z0,z1,m.slab); boxsides(H,C,C1).forEach(([F,a,b],k)=>{ const A=k<2?C.spread(a+.6,b-.6,5).filter(s=>k||Math.abs(s)>3).map(s=>[s,1]):[],d=k?[]:[[-2.4,2.4,0,5.6]]; if(k<2){ C.archwins(F,A,2.3,4.6,{warm:.25}); const g=C.eggcrate(F,a+.6,b-.6,9.2,18.6,{nx:6,ny:2,d:.7,cols:C.TRAV}); } C.wall(F,a,b,.1,k<2?9.2:TOP1,'buff',{glaze:0,holes:[...C.archholes(A,2.3,4.6),...d]}); if(k<2){ C.wall(F,a,b,18.6,TOP1,'buff'); C.frieze(F,a,b,20.0,{h:1.5,d:.55,size:1.5}); C.teamline(F,a,b,21.3,{h:.34,d:.4}); [a+.3,b-.3].forEach(s=>C.wall(F,s-.3,s+.3,9.2,18.6,'trav',{})); } C.merlons(F,a-.3,b+.3,TOP1-.1,{w:1.7,h:1.4,d:.6}); });
    { const F=face('x',x1); H.shutter(F,-2.4,2.4,.1,5.4,C.TEAL[0]); const L=[]; F.bb(L,-3.4,3.4,5.6,6.1,0,2.2,C.CREAM[1]); mesh(L); }
    paving(H,x0+.5,x1-.5,z0+.5,z1-.5,TOP1,9,9,C.STRAW[0]); radars(H,TOP1,C.TRAV[1]); C.badgir(-9.4,9.0,TOP1+9.4,{w:2.7,y0:TOP1,kind:'mud'}); }
  // ---------- upper citadel: buff brick with glazed diamonds and pointed windows round the main gun ----------
  { const [u0,u1,w0,w1]=C2; bx(u0,u1,TOP1-.3,TOP2,w0,w1,m.slab); boxsides(H,C,C2).forEach(([F,a,b],k)=>{ const P=k<2?C.spread(a+.6,b-.6,5).map(s=>[s,TOP1+1.2]):[]; C.archwins(F,P,1.8,3.1,{warm:.35}); C.wall(F,a,b,TOP1,TOP2,'trav',{holes:C.archholes(P,1.8,3.1)}); if(k<2){ C.frieze(F,a,b,TOP2-1.4,{h:1.2,d:.25,size:1.2}); C.teamline(F,a,b,TOP2-.35,{h:.32,d:.25}); } C.merlons(F,a-.2,b+.2,TOP2,{w:1.6,h:1.35,d:.55,cols:C.TRAV}); });
    paving(H,u0+.4,u1-.4,w0+.4,w1-.4,TOP2,6,6,C.STRAW[1]); gun(H,TOP2,OD); }
  // ---------- turquoise dome, signals mast behind it ----------
  C.dome(-7.6,-4.3,TOP2,3.0,{drum:2.4});
  { const x=-10.0,z=6.4,L=[],h=42.6; bb(L,x-.8,x+.8,TOP2,TOP2+.6,z-.8,z+.8,C.CREAM[1]); H.lattice(L,[x,TOP2+.6,z],[x,h,z],[1,0,0],[0,0,1],.55,[214,220,222],.12); [h-2.6,h-6].forEach(v=>[[.9,0],[-.9,0],[0,.9],[0,-.9]].forEach(([p,q])=>bb(L,x+p-.17,x+p+.17,v,v+2,z+q-.17,z+q+.17,[232,234,232]))); L.push([bg([x,h,z],[x,h+2.6,z],.08,.04,4),DK]); mesh(L); add(new THREE.BoxGeometry(1.4,.9,1.4),m.team,x,h-3.6,z); add(new THREE.SphereGeometry(.26,8,6),m.lamp,x,h+2.7,z); }
  apron(H,C.BASE[0]); H.tufts([[P0+.7,-15],[P0+.6,14.6],[-9,P0+.6],[9,P0+.6],[-P0-.4,5],[3,-P0-.4],[P0+.5,18],[17,P0+.5]]);
}});

// Dark pointed slits in cream frames round a tower, y = middle; and a band of tile between cream hoops.
function arches(H,C,L,x,z,r,n,y,w,h,a0){ for(let i=0;i<n;i++){ const a=a0+i/n*6.2832,P=(g,v,d)=>H.at(g,x+Math.sin(a)*(r+d),y+v,z+Math.cos(a)*(r+d),0,a,0),pt=(k,q,d)=>{ const u=w*k/2,t=h*k**.5,s=new H.THREE.Shape([[-u,-t/2],[u,-t/2],[u,t*.18],[u*.62,t*.36],[0,t/2],[-u*.62,t*.36],[-u,t*.18]].map(p=>new H.THREE.Vector2(...p))); const g=new H.THREE.ExtrudeGeometry(s,{depth:.3,bevelEnabled:false}); g.translate(0,0,-.15); L.push([P(g.index?g.toNonIndexed():g,0,d),q]); }; pt(1,C.CREAM[1],0); pt(.8,C.TURQ[1],.05); pt(.52,BLK,.1); } }
function tilering(H,C,x,z,r,y0,y1){ H.add(H.cy(r,r,y1-y0,28),H.m.black,x,(y0+y1)/2,z); C.tiles(C.cylmap(x,z,r+.03),[0,6.2832*(r+.03),y0,y1],{pat:'chain',size:y1-y0,ny:1}); const L=[]; [y0,y1].forEach(y=>C.hoop(L,x,z,y,.22,r+.2,C.CREAM[0],.5)); H.mesh(L); }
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
