// Russian fortress (ru-fort), 5 x 5 tiles, finished building only: the same plan as `fort`. Kept: battered plinth, thick curtain walls with a walk and gun ports,
// four round corner towers with rapid guns, the twin-drum gatehouse on the sunny +X side, the stepped citadel with the main gun (`turret`), two radar faces, signals aerials.
// Russian: a kremlin. Red brick on a white stone foot, swallow-tail battlements on everything, green tent roofs with gold stars on the towers, a clock tower with
// a red star where the mast stood, and a yellow and white palace block under a green tin roof.
{
const P0=22.4, PH=4.4;                                        // plinth: half width, height
const W=20.7, WT=4.6, WH=13.4;                                // curtain wall: outer half width, thickness, walk height
const BC=17.6, BR=5.5, RUN=13.6;                              // corner towers: middle, radius; half length of a wall run
const GZ=3.9, GY=7.2, GD=4.1, GX=17.4, GW=11.5;               // gate half width and height, gatehouse drum radius and middle, half width it takes
const C1=[-13.2,8.6,-10.6,10.6], C2=[-11.2,4.2,-7.8,7.8], TOP1=22.4, TOP2=29.2;  // citadel tiers: x0,x1,z0,z1 and roof heights
const CORN=[[BC,BC],[BC,-BC],[-BC,BC],[-BC,-BC]];
const DK=[52,60,66], LT=[255,226,160], ST=[104,113,116], BLK=[14,16,18];
const RED=[[164,74,54],[152,66,48],[174,83,61],[142,60,45],[168,78,57]], OD=[[74,98,74],[66,88,67],[82,107,82]], WH1=[226,219,202], STAR=[204,34,30];

registerBuilding({ id:'ru-fort', name:'Russian Fortress', role:'Kremlin citadel, holds 12 infantry · 5 × 5 tiles', dist:138, ty:15, seed:733,
build(H){
  const C=RU(H), {m,mesh,bb,bx,block,add,at,cy,GEO,bg,shade,pick,face,trim,THREE}=H, FX=face('x',0);
  // ---------- white stone foot and brick curtain walls ----------
  runs(H,C,P0-1.5).forEach(({F,i})=>{ const L=[]; (i?[[-P0,P0]]:[[-P0,-GZ-.8],[GZ+.8,P0]]).forEach(([a,b])=>{ F.bx(a+1.5,b-(b===P0?1.5:0),0,PH-.2,-4.6,.1,m.deck); const n=Math.round((b-a)/2.1);
    for(let j=0;j<4;j++) for(let k=0;k<n;k++){ const e=(b-a)/n,o=(j%2)*e*.5,s0=Math.max(a+.3+j*.2,a+k*e-o),s1=Math.min(b-.3-j*.2,a+(k+1)*e-o+(k===n-1?o:0)); if(s1-s0>.25) wedge(L,F,s0+.04,s1-.04,j*1.1+.03,(j+1)*1.1-.04,1.5-j*.32,1.5-(j+1)*.32+.03,shade(pick(C.PALE),.16)); }
    for(let k=0;k<n;k++) F.bb(L,a+.9+k*(b-a-1.8)/n+.03,a+.9+(k+1)*(b-a-1.8)/n-.03,PH-.05,PH+.35,-1.1,.55,shade(WH1,.06)); }); mesh(L); });
  block(-W+WT,W-WT,-W+WT,W-WT,0,.1,m.slab); paving(H,-16,16,-16,16,.1,14,14,[150,146,136]);
  runs(H,C,W).forEach(({F,i,seg})=>seg.forEach(([a,b])=>{ const len=b-a,n=Math.max(1,Math.round(len/5.4)),e=len/n,P=[...Array(n)].map((_,k)=>a+(k+.5)*e),hs=i?P.map(s=>[s-.95,s+.95,7.6,9.1]):[],L=[],Q=[];
    F.bx(a,b,PH-.2,WH,-WT,0,m.slab); C.brick(F,a,b,PH,WH-.05,{cols:RED,len:1.35,h:.6,holes:hs}); if(i>1) C.brick(face(F.ax,F.p+WT),a,b,.1,WH,{cols:RED,len:1.35,h:.6});
    hs.forEach(([c,d,u,v])=>{ F.bx(c,d,u,v,-.4,.02,m.black); F.bb(L,c-.4,d+.4,v,v+.5,0,.6,WH1); F.bb(L,c-.4,d+.4,u-.35,u,0,.5,WH1); [c-.4,d].forEach(s=>F.bb(L,s,s+.4,u,v,0,.42,WH1)); });
    for(let k=1;k<n;k++){ const s=a+k*e; for(let j=0;j<8;j++) wedge(L,F,s-.7,s+.7,PH+j*.82+.03,PH+(j+1)*.82-.03,1.3-j*.12,1.18-j*.12,shade(pick(RED),.16)); wedge(L,F,s-.85,s+.85,PH+6.56,PH+7.0,.62,.15,WH1); F.bb(L,s-.4,s+.4,11.9,12.15,0,1.1,DK); F.bb(Q,s-.32,s+.32,11.78,11.9,.2,1,LT); }
    C.stringcourse(F,a,b,WH-1.0,{h:.4,d:.42,q:WH1}); if(i<2) trim(F,a+.15,b-.15,WH-1.65,.3); const c=Math.round(len/2.35); tails(H,F,a,b,WH-.1,c,.55); for(let k=0;k<c*2;k++) F.bb(L,a+k*len/c/2+.12,a+(k+1)*len/c/2-.12,WH-.82,WH-.12,.03,.5,shade(pick(RED),.12));
    const k=Math.round(len/2); for(let j=0;j<k;j++) [0,1].forEach(v=>F.bb(L,a+j*len/k+.04,a+(j+1)*len/k-.04,WH,WH+.12,-WT+v*2+.04,-WT+v*2+1.96,shade([150,140,126],.16))); [.6,1.15].forEach(y=>F.bb(L,a,b,WH+y,WH+y+.08,-WT+.1,-WT+.18,ST)); mesh(L); if(Q.length) mesh(Q,m.sign); }));
  // ---------- round corner towers under tent roofs ----------
  CORN.forEach(([x,z],i)=>{ drum(H,x,z,BR+1.15,BR+.7,0,PH,C.PALE,{h:1.1,len:1.9}); drum(H,x,z,BR+.05,BR,PH,17.4,RED,{bands:[PH+.3,11],bcols:[WH1]}); const L=[];
    [[8.0,.2],[14.0,.6]].forEach(([y,o])=>{ around(H,L,x,z,BR+.06,8,y,1.45,2.7,.3,WH1,{a0:o}); around(H,L,x,z,BR+.14,8,y,.72,1.9,.3,BLK,{a0:o}); around(H,L,x,z,BR+.2,8,y+1.45,1.8,.32,.7,WH1,{a0:o}); });
    add(cy(BR+.4,BR+.4,.44,32),m.team,x,16.35,z); around(H,L,x,z,BR+.55,18,17.5,.7,1.5,1.3,WH1); add(cy(BR+1.2,BR+.7,.7,28),m.black,x,18.2,z); mesh(L);
    drum(H,x,z,6.75,6.75,18.2,20.6,RED,{bands:[18.4,20.4],bcols:[WH1],h:.6}); add(cy(6.4,6.4,.2,28),m.deck,x,20.55,z); tailring(H,x,z,6.75,20.6,14);
    drum(H,x,z,4.2,4.2,20.6,25.2,RED,{h:.6,bands:[25]  ,bcols:[WH1]}); const M=[]; around(H,M,x,z,4.25,8,23.1,1.5,2.7,.3,WH1); around(H,M,x,z,4.33,8,23.1,.9,2.1,.3,[72,118,130],{v:.35}); mesh(M);
    C.seamroof({kind:'tent',x,z,r:4.9,y:25.2,h:9.4,n:8,cols:C.GREEN,finial:'ball',fs:1.5,snow:0,band:0,tw:.95,th:1.7}); rapid(H,x,z,20.65,OD,4.6); });
  // ---------- gatehouse: two drums, white portal, red star, checkpoint sign ----------
  [-1,1].forEach(s=>{ const z=s*(GZ+GD-.3),x=GX,L=[]; drum(H,x,z,GD+.95,GD+.55,0,PH,C.PALE,{h:1.1,len:1.7}); drum(H,x,z,GD+.03,GD,PH,18.6,RED,{bands:[PH+.3,11.4],bcols:[WH1]});
    [8.4,14.6].forEach(y=>{ around(H,L,x,z,GD+.06,6,y,1.4,2.6,.3,WH1,{a0:.5}); around(H,L,x,z,GD+.14,6,y,.7,1.8,.3,BLK,{a0:.5}); }); around(H,L,x,z,GD+.3,14,18.5,.65,1.2,.9,WH1); mesh(L); add(cy(GD+.3,GD+.3,.42,28),m.team,x,17.3,z); add(cy(GD+.6,GD+.6,.3,26),m.deck,x,19.05,z); tailring(H,x,z,GD+.75,19.1,10);
    drum(H,x,z,2.9,2.9,19.1,21.6,RED,{h:.6}); C.seamroof({kind:'tent',x,z,r:3.6,y:21.6,h:7,n:8,cols:C.GREEN,finial:'ball',fs:1.6,snow:0,band:0,tw:.9,th:1.6}); });
  { const x=GX,F=face('x',x+1.6),G=face('x',x-1.2),y0=GY+.5,y1=17.2,L=[],Q=[]; bx(x-5,x-1.4,0,y0,-GZ,GZ,m.black); bx(x-5,x+1.6,y0,y1,-GZ,GZ,m.slab); C.brick(F,-GZ,GZ,y0,y1,{cols:RED,len:1.35,h:.6}); C.stringcourse(F,-GZ,GZ,y0-.1,{h:.8,d:1.2,q:WH1}); C.stringcourse(F,-GZ,GZ,y1-.2,{h:.5,d:.7,q:WH1}); tails(H,F,-GZ,GZ,y1,4,.6);
    [-GZ,GZ-.7].forEach(s=>F.bb(L,s,s+.7,0,y0,-3,1.0,WH1)); L.push([at(cy(2.0,2.0,.3,28),F.p+.25,14.5,0,0,0,Math.PI/2),WH1]); C.star(F,0,14.5,1.75,{q:STAR,d:.42}); C.hsign(F,0,10.4,'КПП',{size:1.7});
    [[-GZ+.7,-.06],[.06,GZ-.7]].forEach(([a,b])=>{ G.bb(L,a,b,.1,GY,0,.25,OD[0]); for(let i=0;i<6;i++) G.bb(L,a+i*(b-a)/6+.05,a+(i+1)*(b-a)/6-.05,.3,GY-.2,.25,.45,shade(pick(OD),.15)); [1.1,3.5,GY-1.1].forEach(y=>G.bb(L,a,b,y,y+.4,.25,.6,[46,58,50])); });
    [-2.2,2.2].forEach(s=>{ F.bb(L,s-.4,s+.4,y0-.95,y0-.55,.2,1.1,DK); F.bb(Q,s-.3,s+.3,y0-1.05,y0-.95,.3,1.0,LT); }); mesh(L); mesh(Q,m.sign); }
  // ---------- lower citadel: a yellow palace block with white pilasters under a green tin roof ----------
  { const [x0,x1,z0,z1]=C1,e=TOP1-2.2; bx(x0,x1,0,e,z0,z1,m.slab); boxsides(H,C,C1).forEach(([F,a,b],k)=>{ const n=k%2?5:5,S=C.spread(a+.6,b-.6,n),P=C.grid(S,[6.2,11.4,16.6]),d=k?[]:[[-2.2,2.2,0,5.2]],V=P.filter(([s,y])=>k||Math.abs(s)>2.6||y>8);
      if(k<2){ C.windows(F,V,1.7,3.0,{style:'class',warm:.16,k:.8}); C.wall(F,a,b,1,e-.9,'yellow',{holes:[...C.holes(V,1.7,3.0),...d]}); const q=[a+.5,...S.slice(0,-1).map((s,i)=>(s+S[i+1])/2),b-.5]; C.pilasters(F,k?q:q.filter(s=>Math.abs(s)>2.8||1),d.length?5.6:1,e-1,{w:.8,d:.4}); } else C.wall(F,a,b,1,e-.9,'yellow'); C.cornice(F,a,b,e-.02,{h:1.1,d:.7}); });
    { const F=face('x',x1); H.shutter(F,-2.2,2.2,.1,5,[74,98,74]); const L=[]; F.bb(L,-3.4,3.4,5.2,5.7,0,2.2,WH1); mesh(L); }
    C.seamroof({x0,x1,z0,z1,y:e,h:2.2,run:1.7,over:.7,kind:'skirt',cols:C.GREEN,snow:0}); paving(H,x0+1.8,x1-1.8,z0+1.8,z1-1.8,TOP1,8,8,[134,134,130]); radars(H,TOP1,WH1); }
  // ---------- upper citadel: brick keep with white arched windows round the main gun ----------
  { const [u0,u1,w0,w1]=C2; bx(u0,u1,TOP1-.3,TOP2,w0,w1,m.slab); boxsides(H,C,C2).forEach(([F,a,b],k)=>{ const P=C.spread(a+1,b-1,4).map(s=>[s,TOP1+2]); if(k<2) C.archwins(F,P,1.9,3.4,{cols:RED,ring:[WH1,[214,206,188]],rw:.5,nx:2,warm:.3}); C.brick(F,a,b,TOP1,TOP2,{cols:RED,len:1.35,h:.6,holes:k<2?C.archholes(P,1.9,3.4):[]}); C.stringcourse(F,a-.3,b+.3,TOP2-.35,{h:.5,d:.55,q:WH1}); if(k<2) trim(F,a,b,TOP2-.95,.3); [a+.45,b-.45].forEach(s=>{ const L=[]; for(let j=0;j<8;j++) F.bb(L,s-(j%2?.45:.7),s+(j%2?.45:.7),TOP1+j*.76+.03,TOP1+(j+1)*.76-.03,0,.3,shade(WH1,.08)); mesh(L); }); tails(H,F,a,b,TOP2,6,.35); });
    bx(u0+.2,u1-.2,TOP2-.1,TOP2+.02,w0+.2,w1-.2,m.deck); paving(H,u0+.5,u1-.5,w0+.5,w1-.5,TOP2,6,6,[140,136,128]); gun(H,TOP2,OD); }
  // ---------- clock tower with the red star, aerials on its shoulder ----------
  { const x=-8.7,z=-5.3,h=2.15,y=TOP2+.1,T=[x-h,x+h,z-h,z+h],y1=37.4,L=[]; bx(x-h,x+h,y,y1,z-h,z+h,m.slab); boxsides(H,C,T).forEach(([F,a,b],k)=>{ C.brick(F,a,b,y,y1,{cols:RED,len:1.1,h:.55}); [a+.3,b-.3].forEach(s=>F.bb(L,s-.32,s+.32,y,y1,0,.3,shade(WH1,.06))); C.cornice(F,a,b,y1+.05,{h:.9,d:.6}); if(k<2){ const M=[],c=(a+b)/2,Y=34.6,ax=k?[Math.PI/2,0,0]:[0,0,Math.PI/2],p=q=>k?[c,Y,F.p+q]:[F.p+q,Y,c]; M.push([at(cy(1.62,1.62,.3,24),...p(.2),...ax),[196,160,74]],[at(cy(1.38,1.38,.36,24),...p(.24),...ax),[24,28,30]]); for(let i=0;i<12;i++){ const t=i/12*6.283; F.bb(M,c+Math.sin(t)*1.1-.1,c+Math.sin(t)*1.1+.1,Y+Math.cos(t)*1.1-.1,Y+Math.cos(t)*1.1+.1,.3,.5,[240,214,140]); } F.bb(M,c-.09,c+.09,Y,Y+.95,.4,.56,[244,226,170]); F.bb(M,c-(k?0:.7),c+(k?.7:0),Y-.09,Y+.09,.4,.56,[244,226,170]); mesh(M); } }); mesh(L);
    const M=[]; [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([i,j])=>{ M.push([at(GEO(.75,1.3,.75),x+i*(h-.1),y1+.6,z+j*(h-.1)),WH1],[at(new THREE.ConeGeometry(.5,1.3,4,1,false,Math.PI/4),x+i*(h-.1),y1+1.9,z+j*(h-.1)),C.GREEN[2]]); }); mesh(M);
    C.seamroof({kind:'tent',x,z,r:2.5,y:y1+.05,h:7,n:8,cols:C.GREEN,finial:0,snow:0,band:0,tw:.7,th:1.3}); mesh([[at(cy(.12,.28,.9,8),x,y1+7.2,z),C.GOLD]]); C.star3(x,y1+8.6,z,1.35,{q:STAR}); add(cy(.42,.42,.5,12),m.team,x,y1+6.2,z);
    const A=[]; [[-10.4,-1.6,39.5],[-9.4,-.4,37]].forEach(([p,q,t])=>{ bb(A,p-.35,p+.35,TOP2,TOP2+.6,q-.35,q+.35,ST); A.push([bg([p,TOP2+.5,q],[p,t,q],.13,.07,5),[214,218,218]]); [t-3,t-5].forEach(v=>bb(A,p-.7,p+.7,v,v+.12,q-.06,q+.06,ST)); }); mesh(A); }
  apron(H,[176,170,156]); H.tufts([[P0+.7,-15],[P0+.6,14.6],[-9,P0+.6],[9,P0+.6],[-P0-.4,5],[3,-P0-.4],[P0+.5,18],[17,P0+.5]]);
}});

// Swallow-tail merlon w wide, h high, notch n deep: brick with a pale capping, moved by the matrix-like place(geometry).
function tail(H,L,w,h,n,t,place){ const {THREE,shade,pick}=H,ex=(p,d,q)=>{ const e=new THREE.ExtrudeGeometry(new THREE.Shape(p.map(a=>new THREE.Vector2(...a))),{depth:d,bevelEnabled:false}); e.translate(-w/2,0,-d/2); L.push([place(e.index?e.toNonIndexed():e),q]); }, c=.34; ex([[0,0],[w,0],[w,h-c],[w/2,h-n-c],[0,h-c]],t,shade(pick(RED),.12)); ex([[-.06,h-c],[w/2,h-n-c],[w+.06,h-c],[w+.06,h],[w/2,h-n],[-.06,h]],t+.2,WH1); }
function tails(H,F,a,b,y,n,d){ const L=[],e=(b-a)/n,s=F.sg||1; for(let i=0;i<n;i++){ const c=a+(i+.5)*e; tail(H,L,Math.min(1.75,e*.72),2.6,.95,.7,g=>F.ax==='x'?H.at(g,F.p+s*(d-.35),y,c,0,Math.PI/2,0):H.at(g,c,y,F.p+s*(d-.35))); F.bb(L,a+i*e+.02,a+(i+1)*e-.02,y,y+.75,d-.65,d-.05,H.shade(H.pick(RED),.12)); } H.mesh(L); }
function tailring(H,x,z,r,y,n){ const L=[]; for(let i=0;i<n;i++){ const a=(i+.5)/n*6.2832; tail(H,L,Math.min(1.8,4.6*r/n),2.6,.95,.7,g=>H.at(g,x+Math.sin(a)*(r-.35),y,z+Math.cos(a)*(r-.35),0,a,0)); } H.mesh(L); }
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
