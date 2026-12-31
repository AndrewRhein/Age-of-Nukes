// British castle (gb-fort), 5 × 5 tiles, finished building only: the same plan as `fort`. Kept: sloped plinth, thick curtain walls with a walk, four fat corner
// towers, the twin-drum gatehouse on the sunny +X side, the stepped citadel in the middle with the main gun (`turret`), two radar faces and the signals mast.
// British: a Norman castle. Grey rubble walls with battlements and slits, round towers, a pointed gate with a portcullis, and a white square keep with round-headed
// windows, flat buttresses and four corner turrets under lead caps.
{
const P0=22.4, PH=4.2, W=20.6, WT=4.4, WH=13.2;                     // plinth: half width, height; curtain wall: outer half width, thickness, walk
const BC=17.6, BR=6.45, BH=19.4, RUN=14.2, GW=11.2;                 // corner towers: middle, foot radius, walk; half length of a wall run, part the gatehouse takes
const GF=20.1, GD=1.4, GR=4.1, GTH=20.8, GAP=7.8;                   // gatehouse: wall plane, depth, drum radius and height, gap
const K={x0:-13.0,x1:8.4,z0:-10.4,z1:10.4}, KH=23.2, KT=6.2;        // white keep, its wall walk, turrets above it
const U={x0:-9.0,x1:4.6,z0:-6.6,z1:6.6}, UH=29.0;                   // upper tower with the gun
const MX=-6.6, MZ=-4.2, MH=43;                                      // signals mast
const DK=[52,60,66], LT=[255,226,160], ST=[104,113,116], OD=[[52,78,58],[45,69,51],[60,88,66]];

registerBuilding({ id:'gb-fort', name:'British Castle', role:'Norman keep and curtain walls, holds 12 infantry · 5 × 5 tiles', dist:138, ty:15, seed:733,
build(H){
  const C=GB(H), {flip}=C, {THREE,m,mesh,bb,bg,at,cy,GEO,shade,pick,add,merge,group,face,block,lattice}=H;
  const top=(x,z,r,y)=>C.surf(C.ringmap(x,z,r,.2,y+.22,y+.75),j=>[20,14,7][j],3,{cols:C.LEAD.map(q=>C.K(q,.86)),mid:()=>[x,y-4,z],t:.1});   // lead sheets on a tower
  // ---------- battered plinth and curtain walls ----------
  const S=[[face('x',W),'E'],[face('z',W),'S'],[flip(face('x',-W)),'W'],[flip(face('z',-W)),'N']];
  S.forEach(([F,id])=>{ const sg=F.sg||1, pt=(s,y,p)=>F.ax==='x'?[sg*p,y,s]:[s,y,sg*p], seg=id==='E'?[[-RUN,-GW],[GW,RUN]]:[[-RUN,RUN]];
    seg.forEach(([a,b])=>{ C.surf(C.quadmap(pt(a,0,P0),pt(b,0,P0),pt(b,PH,W+.15),pt(a,PH,W+.15)),Math.max(1,Math.round((b-a)/1.5)),5,{cols:C.CASTLE,stag:1,v:.24,mid:p=>pt(0,p[1]-2,12)});
      const L=[]; F.bb(L,a,b,PH-.1,PH+.28,0,.42,shade(C.PORT[3],.08)); C.curtain(F,a,b,WH,{t:WT,slits:id==='E'?0:4.75,y0:PH,band:id==='E'||id==='S'});
      const n=id==='E'?0:Math.round((b-a)/9.5); for(let i=1;i<n;i++) C.wall(F,a+(b-a)*i/n-.9,a+(b-a)*i/n+.9,PH,WH-1.4,'castle',{len:.95,d0:.1,d1:.85});
      const k=Math.max(1,Math.round((b-a)/1.7)); for(let i=0;i<k;i++) for(let j=0;j<2;j++) F.bb(L,a+(b-a)*i/k+.03,a+(b-a)*(i+1)/k-.03,WH,WH+.12,-WT+j*1.9+.03,-WT+(j+1)*1.9-.03,shade([128,126,119],.16)); mesh(L); }); });
  { const L=[]; block(-16,16,-16,16,0,.1,m.slab); for(let i=0;i<16;i++) for(let j=0;j<16;j++) bb(L,-16+i*2+.04,-14+i*2-.04,.1,.2+H.R()*.05,-16+j*2+.04,-14+j*2-.04,shade([150,144,130],.2)); mesh(L); }
  // ---------- four corner towers ----------
  [[BC,BC],[BC,-BC],[-BC,BC],[-BC,-BC]].forEach(([x,z])=>{ C.ringwall(x,z,BR+.55,BR+.05,0,PH,{kind:'castle'}); mesh([[at(cy(BR+.12,BR+.3,.4,28),x,PH,z),shade(C.PORT[3],.05)]]); C.drum(x,z,BR,BH,{y0:PH,slits:3,band:1,w:1.5}); top(x,z,BR*.92-.3,BH); });
  // ---------- gatehouse ----------
  { const F=face('x',GF); block(W-WT-3,GF,-7.6,7.6,0,15.4,m.slab); [face('z',7.6),flip(face('z',-7.6))].forEach(G=>C.wall(G,W-WT-3,GF,WH,15.4,'castle')); C.wall(flip(face('x',W-WT-3)),-7.6,7.6,0,15.4,'castle'); C.battlement(flip(face('x',W-WT-3)),-7.6,7.6,15.4,{kind:'castle',cap:C.PORT[3]});
    C.gatetowers(F,0,{w:GAP,h:15.4,r:GR,th:GTH,d:GD,ah:10.2}); [-1,1].forEach(e=>top(GF+GD-GR*.35,e*(GAP/2+GR*.92),GR*.92-.3,GTH)); const L=[],Q=[],G=face('x',GF+GD); [-2.05,2.05].forEach(s=>{ G.bb(L,s-.3,s+.3,11.6,11.95,0,.9,DK); G.bb(Q,s-.24,s+.24,11.35,11.6,.3,.8,LT); }); for(let k=0;k<3;k++) G.bb(L,-1.7+k*1.4,-1.1+k*1.4,12.7,14.0,.05,.2,[20,22,24]);
    for(let i=0;i<5;i++) for(let j=0;j<4;j++) bb(L,GF+GD-1+i*.85+.03,GF+GD-.15+i*.85-.03,0,.2,-2.9+j*1.45+.03,-1.45+j*1.45-.03,shade([146,138,122],.18)); mesh(L); mesh(Q,m.sign); }
  // ---------- the white keep ----------
  C.keep(K,KH,{kind:'portland',th:KT,tr:2.25,caps:0,holes:[[-1.8,1.8,0,6.4]]});
  [K.x0+1.8,K.x1-1.8].forEach(x=>[K.z0+1.8,K.z1-1.8].forEach(z=>{ const y=KH+KT; C.surf(C.ringmap(x,z,2.75,.1,y+.15,y+4.3,{n:4}),j=>4*(j<2?3:j<4?2:1),5,{cols:C.LEAD,mid:p=>[x,p[1]-2,z],t:.12}); mesh([[at(cy(.07,.16,1.5,6),x,y+4.9,z),C.GILTB]]); }));
  { const F=face('x',K.x1),L=[],B=[]; F.bb(B,-1.8,1.8,0,6.4,0,.05,[8,8,8]); for(let i=0;i<8;i++) F.bb(L,-1.35+i*.34,-1.05+i*.34,.1,5.2,.05,.25,shade([84,62,42],.2)); mesh(B,m.black); mesh(L); }
  C.box(U,KH,UH,'portland'); { const P=(a,b)=>C.spread(a+1.2,b-1.2,3).map(s=>[s,KH+3.5]); C.faces(U).forEach(([F,a,b])=>C.archwins(F,P(a,b),1.2,1.9,{cols:C.PORT,ring:[C.PORT[3],C.PORT[1]],nx:2,rw:.3,warm:.3})); }
  const r=C.leadroof(U,UH,{par:{kind:'portland',cap:C.PORT[3],w:1.25,g:.85}});
  // two radar faces on the walk of the keep, in front of the upper tower
  [-4.4,4.4].forEach(z=>{ const g=group(6.0,KH,z),L=[]; g.rotation.y=z>0?-.4:.4; bb(L,-1.1,.7,0,1.2,-1.7,1.7,shade(ST,.1)); bb(L,-.9,.2,1.2,4.6,-1.6,1.6,shade(C.PANELW[0],.1)); for(let i=0;i<5;i++) for(let j=0;j<5;j++) bb(L,.2,.36,1.45+i*.62,1.98+i*.62,-1.45+j*.59,-.94+j*.59,shade([58,70,78],.3)); add(merge(L),m.any,0,0,0,g); });
  // ---------- main gun: the group and its tubes keep the measurements of `fort` ----------
  mesh([[at(cy(3.1,3.3,.9,8),0,r+.35,1.2),shade(C.PORT[3],.05)]]);
  { const g=group(0,r+.8,1.2); g.name='turret'; g.rotation.y=-.5; g.scale.setScalar(1.42); const L=[]; L.push([at(cy(1.75,1.95,.5,22),0,.25,0),ST],[at(cy(1.5,1.5,.2,22),0,.55,0),[70,78,80]]);
    const hull=(p,z,q)=>{ const s=new THREE.Shape(p.map(a=>new THREE.Vector2(...a))),e=new THREE.ExtrudeGeometry(s,{depth:2*z,bevelEnabled:false}); e.translate(0,0,-z); L.push([e.toNonIndexed(),q]); };
    hull([[-1.9,.6],[1.3,.6],[1.66,1.05],[1.5,1.5],[.5,2.05],[-1.6,2.05],[-1.9,1.6]],1.05,OD[2]); hull([[-1.7,.62],[.9,.62],[1.2,1.05],[.9,1.45],[.2,1.85],[-1.5,1.85]],1.42,OD[0]);
    bb(L,-1.3,-.3,2.05,2.35,-.75,.25,OD[1]); bb(L,.0,.5,2.05,2.6,.35,.85,[92,100,102]); bb(L,.5,.56,2.15,2.5,.42,.78,[40,66,78]); L.push([at(cy(.34,.34,.14,12),-.8,2.4,-.25),[60,84,64]]); for(let i=0;i<4;i++) bb(L,-1.55+i*.5,-1.2+i*.5,1.0,1.5,1.42,1.52,OD[i%3]); L.push([bg([-1.5,2.05,.8],[-1.5,4.2,.8],.035,.02,4),DK]);
    [-.35,.35].forEach(q=>{ L.push([at(cy(.13,.16,4.4,12),3.95,1.2,q,0,0,-Math.PI/2),[44,50,48]],[at(cy(.2,.2,.7,12),5.85,1.2,q,0,0,-Math.PI/2),[34,38,38]],[at(cy(.19,.19,.9,12),2.5,1.2,q,0,0,-Math.PI/2),[60,84,64]]); }); add(merge(L),m.any,0,0,0,g); }
  // ---------- signals mast ----------
  { const L=[]; bb(L,MX-1.2,MX+1.2,r-.1,r+.7,MZ-1.2,MZ+1.2,C.PORT[3]); lattice(L,[MX,r+.7,MZ],[MX,MH,MZ],[1,0,0],[0,0,1],.62,[226,230,224],.12); [MH-2.6,MH-6].forEach(h=>[[.95,0],[-.95,0],[0,.95],[0,-.95]].forEach(([a,b])=>bb(L,MX+a-.18,MX+a+.18,h,h+2,MZ+b-.18,MZ+b+.18,[232,234,232]))); L.push([bg([MX,MH,MZ],[MX,MH+2.6,MZ],.08,.04,4),DK]); mesh(L); add(new THREE.BoxGeometry(1.5,.9,1.5),m.team,MX,MH-3.6,MZ); add(new THREE.SphereGeometry(.26,8,6),m.lamp,MX,MH+2.7,MZ); }
  H.tufts([[P0+.7,-12.6],[P0+.6,12.4],[-9,P0+.6],[9,P0+.6],[-P0-.4,5],[3,-P0-.4]]);
} });
}
