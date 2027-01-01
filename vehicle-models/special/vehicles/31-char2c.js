// Char 2C: French breakthrough tank of 1921, 10.3 m long and 69 t. Tracks wrap the full height of the long hull, a tall
// tapered 75 mm turret stands forward, a small machine-gun turret aft, and two big silencers lie on the deck between.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'char2c', nation:'France', name:'Char 2C', role:'French super-heavy landship (1921)', build(K){
  const {THREE, add, box, extrude, frustum, group, paint, camo, M, mats} = K, HP=Math.PI/2, PI=Math.PI;
  const C=camo(['#7d8155','#a8925c','#6b573b'],{scale:.55,seed:5}), G=paint(0x797d54), STEEL=M(0x454844,{roughness:.6}), LINK=M(0x4b473e,{roughness:.7,metalness:.3}), DARK=M(0x242521), GAP=M(0x141510), RUST=M(0x574233), LAMP=mats.lamp, TEAM=mats.team;
  const put=(g,m,x,y,z,p,rx=0,ry=0,rz=0)=>{ const o=add(g,m,x,y,z,p); o.rotation.set(rx,ry,rz); return o; };
  const cy=(a,b,h,s=16)=>new THREE.CylinderGeometry(a,b,h,s);
  const ring=(r,n)=>Array.from({length:n},(_,i)=>[Math.cos(i/n*2*PI)*r,Math.sin(i/n*2*PI)*r]);
  // one fused mesh from many copies of a box: rivets and links stay cheap
  function fuse(list,mat,p){ const P=[],N=[],U=[]; for(const [g,x,y,z,rz=0] of list){ const q=g.toNonIndexed(); q.applyMatrix4(new THREE.Matrix4().makeRotationZ(rz).setPosition(x,y,z)); P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); U.push(...q.attributes.uv.array); }
    const g=new THREE.BufferGeometry(); [['position',P,3],['normal',N,3],['uv',U,2]].forEach(([k,a,n])=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n))); return add(g,mat,0,0,0,p); }
  // ---------- hull between the tracks ----------
  extrude([[-4.9,.95],[-4.3,.45],[3.9,.45],[5.0,1.25],[5.0,1.75],[3.7,2.25],[-3.9,2.25],[-4.95,1.7]],1.9,C,0,undefined,.03);
  extrude([[-3.7,2.2],[3.3,2.2],[3.0,2.5],[-3.5,2.5]],1.84,C,0,undefined,.03);
  // ---------- tracks: the run climbs to the bow and falls to the stern ----------
  const loop=[[-4.35,.1],[3.5,.1],[4.55,.62],[5.08,1.25],[5.02,1.72],[4.6,2.02],[3.4,2.14],[-3.6,2.0],[-4.6,1.78],[-5.02,1.4],[-4.95,.75]];
  const inner=loop.map(([x,y])=>[x*.982,1.08+(y-1.08)*.9]);
  const step=.26, link=new THREE.BoxGeometry(.2,.1,.5), grouser=new THREE.BoxGeometry(.07,.17,.5), rivet=new THREE.BoxGeometry(.06,.06,.05);
  [-1,1].forEach(sd=>{ const z=sd*1.24, links=[];
    extrude(inner,.46,DARK,z,undefined,0);
    for(let i=0;i<loop.length;i++){ const a=loop[i],b=loop[(i+1)%loop.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/step)),t=Math.atan2(b[1]-a[1],b[0]-a[0]); for(let k=0;k<n;k++){ const u=(k+.5)/n,x=a[0]+(b[0]-a[0])*u,y=a[1]+(b[1]-a[1])*u; links.push([link,x,y,z,t],[grouser,x,y,z,t]); } }
    fuse(links,LINK);
    // outer skirt: long plate with access doors, mud chutes and rivet rows
    extrude([[-4.5,.62],[3.6,.62],[4.55,1.15],[4.6,1.6],[3.3,1.9],[-3.7,1.78],[-4.55,1.5]],.1,C,sd*1.52,undefined,.02);
    const r=[]; for(let x=-4.3;x<3.7;x+=.3)r.push([rivet,x,.72,sd*1.58],[rivet,x,1.66,sd*1.58]); fuse(r,G);
    add(box(7.6,.19,.12),TEAM,-.4,1.48,sd*1.57);
    [-3.4,-2.1,-.8,.5,1.8,3.1].forEach((x,i)=>{ add(box(.06,1.0,.05),G,x-.62,1.14,sd*1.58); add(box(.62,.34,.05),i%2?GAP:G,x,1.05,sd*1.58); if(i%2)add(box(.66,.06,.1),G,x,1.24,sd*1.59); });
    // small road wheels show under the skirt
    for(let x=-4.0;x<3.6;x+=.42)put(cy(.2,.2,.3,10),STEEL,x,.36,z+sd*.12,undefined,HP);
    // side machine gun in its ball
    put(cy(.26,.3,.24,14),G,2.3,2.28,sd*.98,undefined,HP); put(cy(.05,.05,.6,8),DARK,2.5,2.28,sd*1.3,undefined,HP,0,-.5);
  });
  // bow: driver's block with slits, hull machine gun, lamps, tow eyes
  frustum([[4.1,-.62],[4.1,.62],[2.9,.7],[2.9,-.7]],[[3.7,-.52],[3.7,.52],[2.9,.6],[2.9,-.6]],2.05,2.78,C); [-.28,.28].forEach(z=>{ put(box(.06,.09,.34),GAP,3.93,2.52,z,undefined,0,0,.5); });
  put(cy(.24,.28,.2,14),G,4.7,1.98,0,undefined,0,0,-1.1); put(cy(.05,.05,.7,8),DARK,5.05,2.08,0,undefined,0,0,-1.35);
  [-.72,.72].forEach(z=>{ put(cy(.14,.14,.16,12),LAMP,4.75,2.02,z,undefined,0,0,HP); add(box(.3,.26,.14),STEEL,5.05,1.35,z); add(box(.3,.26,.14),STEEL,-4.95,1.2,z); }); add(box(.12,.2,1.2),TEAM,5.02,1.6,0);
  // ---------- engine deck ----------
  const deck=2.5;
  [-.52,.52].forEach(z=>{ put(cy(.24,.24,2.3,14),RUST,-.9,deck+.22,z,undefined,0,0,HP); [-1.9,-.9,.1].forEach(x=>put(cy(.27,.27,.08,14),STEEL,x,deck+.22,z,undefined,0,0,HP)); put(cy(.1,.1,.7,10),DARK,-2.3,deck+.24,z,undefined,0,0,HP); });
  add(box(1.9,.1,.5),G,-.9,deck+.04,0); for(let i=0;i<7;i++)add(box(.12,.06,.44),GAP,-1.65+i*.25,deck+.1,0);
  extrude([[-4.85,1.72],[-3.9,2.28],[-3.9,2.34],[-4.9,1.78]],1.5,G,0,undefined,0); [-.4,0,.4].forEach(z=>put(box(.7,.05,.26),GAP,-4.38,2.06,z,undefined,0,0,.53));
  // rear machine-gun turret, fixed facing aft
  { const R=group(-3.0,deck,0); frustum(ring(.68,14),ring(.52,14),0,.66,C,R); put(cy(.3,.34,.22,14),G,0,.74,0,R); add(box(.3,.3,.34),STEEL,-.6,.34,0,R); put(cy(.06,.06,.6,8),DARK,-.95,.34,0,R,0,0,HP); [-1,1].forEach(s=>add(box(.5,.14,.05),TEAM,0,.36,s*.6,R)); }
  // tow cable and tools
  rodLine([[2.2,2.55,.84],[.6,2.55,.86],[-2.0,2.55,.86]]); function rodLine(p){ add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(v=>new THREE.Vector3(...v))),12,.04,6),DARK); }
  // ---------- main turret ----------
  const T=group(1.55,2.5,0);
  put(cy(1.02,1.06,.16,24),STEEL,0,.06,0,T); frustum(ring(.98,18),ring(.74,18),.12,1.12,C,T); put(cy(.74,.76,.06,18),G,0,1.14,0,T);
  frustum([[-.5,-.5],[-.5,.5],[-1.35,.42],[-1.35,-.42]],[[-.5,-.45],[-.5,.45],[-1.2,.36],[-1.2,-.36]],.35,.95,C,T);
  put(cy(.33,.36,.34,16),G,-.15,1.32,0,T); for(let i=0;i<8;i++){ const a=i/8*2*PI; put(box(.05,.16,.1),GAP,-.15+Math.cos(a)*.345,1.34,Math.sin(a)*.345,T,0,-a,0); } put(cy(.38,.34,.08,16),STEEL,-.15,1.52,0,T);
  [-1,1].forEach(s=>{ const b=put(box(1.0,.2,.05),TEAM,-.1,.55,s*.885,T,-s*.24); });
  put(cy(.13,.16,.12,10),STEEL,.3,1.2,-.35,T);
  // ---------- 75 mm gun ----------
  const GN=group(.8,.6,0,T);
  put(cy(.34,.34,.66,16),G,.02,0,0,GN,HP); add(box(.4,.5,.5),C,.18,0,0,GN); put(cy(.15,.19,.7,14),STEEL,.65,0,0,GN,0,0,-HP); put(cy(.1,.12,1.5,14),STEEL,1.5,0,0,GN,0,0,-HP); put(cy(.13,.13,.18,14),DARK,2.25,0,0,GN,0,0,-HP); put(cy(.09,.09,.8,10),STEEL,.7,-.22,0,GN,0,0,-HP);
}});
