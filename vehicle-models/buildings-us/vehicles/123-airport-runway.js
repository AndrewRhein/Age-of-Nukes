// Airport: massive open arched hangar straight on the end of a raised runway. Aircraft roll or fly straight in and out along the X axis.
// Footprint 308 x 84 m (11:3, same shape as the game's airfield). Clear opening 70 m wide, about 41 m high at the centre, 80 m deep.
registerVehicle({ id:'airport-runway', zoom:.66, name:'Airport', nation:'United States', role:'Massive drive-through runway hangar, sized for every aircraft in the roster', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats, team} = K, PI = Math.PI, cos=Math.cos, sin=Math.sin;
  const X0=-153, XF=-70, XE=154, W=42, ZI=35, ZO=39.4, HW=40.4, G=2.2, WALL=27, RISE=21, TH=3.2;      // back, mouth, end, half lot, wall faces, roof half span, deck height, wall top, arch rise, roof thickness
  const R=(HW*HW+RISE*RISE)/(2*RISE), CY=WALL+RISE-R, A=Math.asin(HW/R);
  const C={tar:paint(0x2b2d30), tar2:paint(0x34373a), conc:paint(0xa9a69c), concL:paint(0xc4c0b4), concD:paint(0x7f7c74), wall:paint(0xa9bac0), wall2:paint(0x8698a0), rib:paint(0xd0d5d5), ribD:paint(0x9aa4a8),
    roofA:paint(0x363e46), roofB:paint(0x434c55), sky:M(0x7fb2c6,{roughness:.25,metalness:.2}), white:M(0xf4f2ea,{roughness:.8}), yel:M(0xf0b52a,{roughness:.7}), blk:paint(0x1d1f21),
    glass:M(0x1f5266,{roughness:.2,metalness:.3}), rust:paint(0x7b5a3c), grey:paint(0x7d8488), red:M(0xd23a28,{roughness:.6}),
    glow:M(0xfff0c4,{emissive:0xffe2a0,emissiveIntensity:.9}), amber:M(0xffc861,{emissive:0xffa92e,emissiveIntensity:.8}), green:M(0x6fe39a,{emissive:0x2fc56a,emissiveIntensity:.7}), hred:M(0xff6a55,{emissive:0xff3a22,emissiveIntensity:.7})};
  const cache={}, bx=(w,h,d,b=0)=>cache[[w.toFixed(3),h.toFixed(3),d.toFixed(3),b]]??=(b?box(w,h,d,b):new THREE.BoxGeometry(w,h,d));
  const B=(m,x0,x1,y0,y1,z0,z1,b=0,p)=>add(bx(x1-x0,y1-y0,z1-z0,b),m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,p);
  const Z=(s,a,b)=>[Math.min(s*a,s*b),Math.max(s*a,s*b)];
  const onArc=(m,x0,x1,a,r,len,th,b=0)=>{const o=add(bx(x1-x0,th,len,b),m,(x0+x1)/2,CY+r*cos(a),r*sin(a));o.rotation.x=a;return o;};
  const slabX=(pts,x0,x1,m)=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(-p[0],p[1])));const g=new THREE.ExtrudeGeometry(s,{depth:x1-x0,bevelEnabled:false});g.rotateY(PI/2);return add(g,m,x0,0,0);};
  const arc=(r,n,a=A)=>Array.from({length:n+1},(_,i)=>{const t=-a+2*a*i/n;return [r*sin(t),CY+r*cos(t)];}), ringPts=(r0,r1,n)=>[...arc(r1,n),...arc(r0,n).reverse()];
  const wedge=(m,x0,x1,pts,s)=>slabX(s>0?pts:pts.map(p=>[-p[0],p[1]]).reverse(),x0,x1,m);                      // profile in (z,y), mirrored to the other side

  // ===== thick raised deck: foundation, edge beam with panels, runway =====
  B(C.concD,-154,XE,0,1.7,-W+.5,W-.5); B(C.conc,-154,XE,1.4,2,-W,W);
  for(const s of [-1,1]) for(let i=0;i<44;i++){ const x=-153+i*7; B(i%2?C.conc:C.concL,x+.4,x+6.4,.15,1.35,...Z(s,W-.7,W-.15)); if(i%2) B(C.blk,x+2.6,x+4.2,.45,1.05,...Z(s,W-.3,W-.05)); }
  for(let i=0;i<12;i++) B(i%2?C.conc:C.concL,XE-.7,XE-.15,.15,1.35,-41+i*6.9,-34.7+i*6.9);
  const RW=36.5, n=18, L=(XE-1.6-XF)/n;
  for(let i=0;i<n;i++) for(const s of [-1,1]) B((i+(s>0))%2?C.tar:C.tar2, XF+i*L,XF+(i+1)*L-.06,1.9,G, ...Z(s,.02,RW));
  for(let i=0;i<9;i++) for(let j=0;j<7;j++) B((i+j)%2?C.concL:C.conc, X0+3+i*8.9,X0+3+(i+1)*8.9-.1,1.9,G,-ZI+j*10,-ZI+(j+1)*10-.1);
  for(const s of [-1,1]){
    for(let i=0;i<28;i++){ const x=XF+4+i*7.9; B(team,x,x+7.5,1.8,G+.35,...Z(s,37,38.8)); add(cyl(.5,.7,.7,8),C.blk,x+3.75,G+.1,s*40.4); add(new THREE.SphereGeometry(.5,8,6),C.amber,x+3.75,G+.65,s*40.4); }
    for(let i=0;i<20;i++) B(C.yel,X0+4+i*3.95,X0+6.4+i*3.95,G-.05,G+.12,...Z(s,33.2,33.8)); }
  B(team,XE-1.6,XE-.1,1.8,G+.35,-38.8,38.8); for(let i=0;i<19;i++) add(new THREE.SphereGeometry(.5,8,6),i%2?C.green:C.hred,XE-.8,G+.6,-34+i*3.78);
  const mark=(m,x0,x1,z0,z1)=>B(m,x0,x1,G-.05,G+.12,z0,z1);
  for(let x=X0+8;x<XE-14;x+=13.5){ const f=x<XF; mark(f?C.yel:C.white,x,x+8.5,f?-.45:-.7,f?.45:.7); }
  for(const x of [-54,2,58,122]) for(const s of [-1,1]) for(let k=0;k<3;k++){ const z=s*(13.5+k*4.1); mark(C.white,x,x+17,z-1.15,z+1.15); }
  for(let k=0;k<12;k++) mark(C.white,143.5,151.5,-27.6+k*5.02-1.3,-27.6+k*5.02+1.3);
  for(let k=0;k<3;k++) for(const s of [-1,1]) add(bx(10,.12,1.3),C.yel,XF+9+k*4.6,G+.1,s*3.4).rotation.y=s*.75;
  for(let i=0;i<30;i++){ const x=XF+10+((i*47)%205), z=-31+((i*31)%62); B(C.blk,x,x+4+i%6,G-.05,G+.08,z,z+.55); }

  // ===== walls: 4.4 m thick, stepped plinth, deep window bays, heavy raking buttresses =====
  const bays=8, BL=(XF-X0)/bays;
  for(const s of [-1,1]){
    B(C.concL,X0,XF,1.8,6,...Z(s,ZI-.3,41),.12); B(C.conc,X0,XF,6,7,...Z(s,ZI,40.3)); B(C.wall,X0,XF,6.8,WALL,...Z(s,ZI,ZO));
    for(let i=0;i<bays;i++){ const x=X0+i*BL;
      for(let k=0;k<7;k++) B(k%2?C.wall:C.wall2,x+1.9+k*1.05,x+2.65+k*1.05,7,13,...Z(s,ZO-.1,ZO+.35));
      B(C.rib,x+1.6,x+BL-1.6,13.4,22.8,...Z(s,ZO-.1,ZO+.55),.1); B(C.glass,x+2.1,x+BL-2.1,13.9,22.3,...Z(s,ZO+.3,ZO+.7));
      for(let k=1;k<5;k++) B(C.rib,x+2.1+k*(BL-4.2)/5-.1,x+2.1+k*(BL-4.2)/5+.1,13.9,22.3,...Z(s,ZO+.5,ZO+.85)); for(const y of [16.7,19.5]) B(C.rib,x+2.1,x+BL-2.1,y-.1,y+.1,...Z(s,ZO+.5,ZO+.85));
      B(C.wall2,x+1.5,x+BL-1.5,7.2,24,...Z(s,ZI-.25,ZI+.1)); B(C.sky,x+2.2,x+BL-2.2,14.2,22,...Z(s,ZI-.4,ZI));
    }
    for(let i=0;i<=bays;i++){ const x=Math.min(XF-1.3,Math.max(X0+1.3,X0+i*BL));                                            // buttress: wide foot, raking face, cap
      wedge(C.conc,x-1.3,x+1.3,[[ZI-.4,1.9],[42,1.9],[42,9],[40.9,WALL-.6],[ZI-.4,WALL-.6]],s); wedge(C.concL,x-1.55,x+1.55,[[ZO-.5,8.6],[42,8.6],[42,9.6],[ZO-.5,9.6]],s); B(C.concL,x-1.6,x+1.6,WALL-1,WALL+1.4,...Z(s,ZI-.4,41.6),.15); }
    for(let i=0;i<bays;i++) B(team,X0+i*BL+1.75,X0+(i+1)*BL-1.75,WALL-3.4,WALL-.4,...Z(s,ZO-.1,ZO+.95));                       // team band between the buttresses
    B(C.ribD,X0,XF,WALL-.5,WALL+1,...Z(s,ZI-.2,41.2),.1); B(C.grey,X0,XF,WALL+.9,WALL+1.7,...Z(s,39.6,41.5));
    for(const [i,k] of [[1,0],[4,0],[6,1],[2,1]]){ const x=X0+i*BL+3.2;
      if(k){ B(C.blk,x,x+4,2,8,...Z(s,40.5,41.3)); B(team,x+.35,x+3.65,2.1,7.6,...Z(s,40.9,41.5)); B(C.glow,x+1.4,x+2.6,8.4,8.9,...Z(s,ZO,41)); }
      else { B(C.grey,x-.6,x+5,7,11.2,...Z(s,ZO,41.8),.12); for(const d of [.8,3.6]){ const f=add(cyl(1.15,1.15,.12,16),C.blk,x+d,9.1,s*41.8); f.rotation.x=PI/2; } } }
    for(let k=0;k<4;k++) B(k%2?C.white:C.ribD,XF-20+k*1.1,XF-5+k*1.1,G,WALL-2,...Z(s,ZI-.32-k*.22,ZI-.1-k*.22));               // slid-open door leaves
  }

  // ===== roof: 3.2 m thick shell, deep steel arches, dark panels =====
  slabX(ringPts(R-TH,R-.3,32),X0,XF,C.wall2);
  const NA=14, dA=2*A/NA, NX=16, DX=(XF-X0)/NX;
  for(let i=0;i<NX;i++) for(let j=0;j<NA;j++){ const a=-A+(j+.5)*dA, x=X0+i*DX, front=i>=NX-2, light=(j===3||j===10)&&i%2===0&&!front;
    onArc(front?team:light?C.sky:(i+j)%2?C.roofA:C.roofB, x+.2,x+DX-.2,a,R-.05,R*dA-.35,.7); }
  for(let i=0;i<=NX;i++) for(let j=0;j<NA;j++){ const main=i%2===0, w=main?1.05:.28, a=-A+(j+.5)*dA; onArc(C.rib,Math.max(X0,X0+i*DX-w),Math.min(XF,X0+i*DX+w),a,R+(main?.7:.2),R*dA+(main?.32:.2),main?2.2:.9);
    if(main&&i&&i<NX) onArc(C.ribD,X0+i*DX-.45,X0+i*DX+.45,a,R+1.85,R*dA*.62,.3); }
  for(let j=1;j<NA;j++) onArc(j===NA/2?C.rib:C.ribD,X0,XF,-A+j*dA,R+(j===NA/2?.9:.25),j===NA/2?3.4:.5,j===NA/2?2:.8);
  for(let i=0;i<8;i++){ const x=X0+DX+i*2*DX; add(cyl(1.9,2.3,2.2,14),C.grey,x,CY+R+2.7,0); add(cyl(.7,2.8,1,14),C.rib,x,CY+R+4.2,0); }
  for(let i=1;i<bays;i++){ const x=X0+i*BL; for(let j=0;j<NA;j++) onArc(C.rib,x-.5,x+.5,-A+(j+.5)*dA,R-TH-.5,(R-TH)*dA*.99,1.2); for(const a of [-.42,-.14,.14,.42]) onArc(C.glow,x-1.8,x+1.8,a,R-TH-1.1,1.8,.35); }

  // ===== portal: 5 m deep arch on massive piers =====
  slabX(ringPts(R-TH-1,R+2.4,32),XF-1.5,XF+3,C.white); slabX(ringPts(R-TH+.1,R+1.4,32),XF+2.9,XF+3.5,team); slabX(ringPts(R-TH-1.3,R-TH-.8,32),XF-1.8,XF+3.3,C.ribD);
  for(let j=0;j<25;j++){ const a=-A*.95+2*A*.95*j/24; add(new THREE.SphereGeometry(.55,8,6),C.glow,XF+3.55,CY+(R-.9)*cos(a),(R-.9)*sin(a)); }
  for(const s of [-1,1]){ B(C.white,XF-1.5,XF+3,1.9,WALL+1.2,...Z(s,ZI+.2,41.9),.2); B(C.concL,XF-1.8,XF+3.6,1.9,5,...Z(s,ZI,42),.15);
    for(let k=0;k<7;k++) B(k%2?C.blk:C.yel,XF+2.9,XF+3.4,5.4+k*1.5,6.9+k*1.5,...Z(s,ZI+.6,41.5)); B(team,XF+2.9,XF+3.5,17,WALL+.6,...Z(s,ZI+.7,41.4)); add(new THREE.SphereGeometry(.7,10,8),C.hred,XF+1,WALL+1.9,s*41); }

  // ===== rear gable, 3 m thick =====
  slabX([[-HW,1.9],...arc(R-.4,32),[HW,1.9]],X0,X0+3,C.wall); slabX(ringPts(R-TH,R+1.9,32),X0-.6,X0+2.6,C.rib);
  const gz=z=>CY+Math.sqrt(R*R-z*z);
  B(C.concL,X0-.8,X0+.2,1.9,6,-40.5,40.5,.12); for(let z=-37.5;z<=37.6;z+=3.75) B(C.conc,X0-.9,X0+.2,1.9,Math.min(WALL-3.6,gz(z)-3),z-.8,z+.8,.1);
  for(let k=0;k<12;k++) B(team,X0-1,X0+.2,WALL-3.4,WALL-.6,-39.6+k*6.6,-39.6+(k+1)*6.6-.4);
  for(let k=-6;k<=6;k++){ const z=k*5.2, top=gz(Math.abs(z)+2.4)-TH-1.4; if(top<WALL+3) continue; B(C.rib,X0-.5,X0+.2,WALL+1,top,z-2.3,z+2.3,.08); B(C.glass,X0-.75,X0+.2,WALL+1.5,top-.5,z-1.9,z+1.9); for(let y=WALL+4.6;y<top-1.4;y+=3.2) B(C.rib,X0-.95,X0,y,y+.24,z-1.9,z+1.9); B(C.rib,X0-.95,X0,WALL+1.5,top-.5,z-.13,z+.13); }
  for(const z of [-20.6,20.6]){ B(C.blk,X0-1.05,X0+.2,2,14,z-6,z+6); for(let k=0;k<9;k++) B(k%2?C.rib:C.grey,X0-1.25,X0-.2,2.2+k*1.28,3.4+k*1.28,z-5.5,z+5.5); }
  B(C.blk,X0-1.05,X0+.2,2,6.4,-2,2); B(C.red,X0-1.25,X0,2.1,6,-1.6,1.6); B(team,X0-2,X0+.1,6.6,7.2,-3,3);
  // inside of the back wall
  for(let z=-33;z<=33.1;z+=3.3) B(C.wall2,X0+2.8,X0+3.5,G,Math.min(gz(z)-TH-1.5,42),z-.5,z+.5);
  B(team,X0+2.8,X0+3.8,19,23,-34.8,34.8); for(const y of [18.2,23]) B(C.white,X0+2.8,X0+3.7,y,y+.8,-34.8,34.8);
  for(let k=-5;k<=5;k++){ const z=k*6, top=gz(Math.abs(z)+2.5)-TH-3; if(top>28) B(C.sky,X0+2.8,X0+3.3,25.5,top,z-2.2,z+2.2); }
  for(let k=0;k<14;k++) if(Math.abs(k-6.5)>1) B(k%3?C.grey:C.red,X0+2.9,X0+4.9,G-.1,6,-33.4+k*4.95,-30.3+k*4.95,.06);

  // ===== mast with floodlights and sirens, windsock, approach lights =====
  { const x=XF+7.5,z=40; add(cyl(1.3,1.7,2,10),C.conc,x,2.8,z); add(cyl(.45,.75,54,10),C.rust,x,29,z); for(let y=5;y<52;y+=1.3) B(C.grey,x-1,x+1,y,y+.16,z-.1,z+.1);
    for(const y of [49,54]){ B(C.grey,x-3.8,x+3.8,y,y+.5,z-.3,z+.3); for(const d of [-3.2,-1.1,1.1,3.2]){ B(C.blk,x+d-.9,x+d+.9,y-1.8,y+.05,z-1.3,z+.4); B(C.glow,x+d-.72,x+d+.72,y-1.6,y-.15,z-1.45,z-1.25); } }
    for(const a of [0,PI/2,PI,1.5*PI]){ const h=add(cyl(1.3,.35,2,10),C.grey,x+cos(a)*1.3,44.6,z+sin(a)*1.3); h.rotation.set(0,-a,-PI/2,'YXZ'); } add(new THREE.SphereGeometry(.65,10,8),C.hred,x,56.5,z); }
  { const x=XF+7.5,z=-40; add(cyl(1,1.3,1.6,10),C.conc,x,2.7,z); add(cyl(.26,.4,20,8),C.white,x,12.5,z); add(cyl(1.1,1.1,.35,12),C.grey,x,22.4,z);
    [['r',1.7,1.5],['w',1.5,1.3],['r',1.3,1.1],['w',1.1,.9],['r',.9,.7]].forEach((q,i)=>{ add(cyl(q[2],q[1],2.5,12),q[0]==='r'?C.red:C.white,x+1.4+i*2.47,22.1-i*.26,z).rotation.z=-PI/2-.1; }); }
  for(const s of [-1,1]) for(let k=0;k<4;k++){ B(C.grey,98+k*3.2,100+k*3.2,1.9,4,s*40.4-.8,s*40.4+.8,.1); B(k<2?C.hred:C.glow,99.95+k*3.2,100.15+k*3.2,2.7,3.7,s*40.4-.55,s*40.4+.55); }
  for(const [name,x] of [['hangar_park',-110],['hangar_mouth',XF],['runway_end',XE-7]]) group(x,G,0).name=name;
}});
