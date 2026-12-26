// Chinese steel fishing trawler, about 19 m: high flared bow, house aft, long working deck lit by rows of lamp bulbs.
// Groups: hull, house, lights, net (the heaped net with its floats), winch, radar_1, propeller_1, hatch_1, hatch_2.
registerVehicle({ id:'cn-fishing', name:'Fishing Trawler', nation:'China', role:'Steel trawler with rows of fish lamps, brings in fish', naval:true, draft:1.9,
build(K){
  const { THREE, root, mats, M, paint, add, box, cyl, extrude, plate, group } = K, PI = Math.PI;
  const team=mats.team, steel=mats.steel, glass=mats.glass, hullM=paint(0x4a857b), hullD=paint(0x2c524d), bottom=paint(0x7c3127), white=paint(0xe6e4da), cream=paint(0xcfcbbb), deckM=paint(0x5c7468), deckR=paint(0x7d4a39), grey=paint(0x8d9593),
    black=M(0x17181a), rust=M(0x8a4a26), rustD=M(0x64331a), orange=M(0xe0702a), yellow=M(0xd9b03c), rope=M(0xc9b27a), netG=M(0x2f5f50), netB=M(0x3c5148), bulb=M(0xf3efdf,{roughness:.25}), redL=M(0xc0281d), greenL=M(0x23904a), foam=M(0xe9e6dc), fishA=M(0xb3bfc4,{roughness:.45}), crate=M(0x4f7f78), teak=M(0x8a6a48);
  let sd=23; const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const lerp=(a,b,t)=>a+(b-a)*t, cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), both=f=>[1,-1].forEach(f), V=p=>new THREE.Vector3(...p);
  const marks=group(0,0,0); marks.name='marks';
  const hull=group(0,0,0); hull.name='hull';
  const house=group(0,0,0); house.name='house';
  const lights=group(0,0,0); lights.name='lights';
  const net=group(0,0,0); net.name='net';
  // ---------- helpers ----------
  const B=(x0,x1,y0,y1,z0,z1,mat,par,bev=0.02)=>add(box(Math.abs(x1-x0),Math.abs(y1-y0),Math.abs(z1-z0),bev),mat,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,par);
  const BZ=(s,x0,x1,y0,y1,z0,z1,m,p,b)=>B(x0,x1,y0,y1,s*z0,s*z1,m,p,b);
  const rod=(a,b,r,mat,par,seg=8,r2=r)=>{ const A=V(a),D=V(b).sub(A),m=add(cyl(r2,r,D.length(),seg),mat,0,0,0,par); m.position.copy(A).addScaledVector(D,.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),D.normalize()); return m; };
  const chain=(p,r,mat,par,seg=6)=>{ for(let i=1;i<p.length;i++) rod(p[i-1],p[i],r,mat,par,seg); };
  const zc=(r,l,x,y,z,mat,par,seg=16)=>{ const m=add(cyl(r,r,l,seg),mat,x,y,z,par); m.rotation.x=PI/2; return m; };
  const geo=pos=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); const uv=[]; for(let i=0;i<pos.length;i+=3) uv.push(pos[i]+pos[i+2]*.7,pos[i+1]+pos[i+2]*.7); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.computeVertexNormals(); return g; };
  const Q=(o,a,b,c,d)=>o.push(...a,...b,...c,...a,...c,...d);
  const slab=(p,t,mat,par)=>{ const v=p.map(V), n=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize().multiplyScalar(t), A=v.map(q=>q.clone().sub(n).toArray()), T=v.map(q=>q.clone().add(n).toArray()), N=p.length, o=[];
    for(let i=0;i<N;i++){ const j=(i+1)%N; Q(o,A[i],A[j],T[j],T[i]); } for(let i=1;i<N-1;i++) o.push(...A[0],...A[i+1],...A[i],...T[0],...T[i],...T[i+1]); return add(geo(o),mat,0,0,0,par); };
  // ---------- hull form: level y is the height amidships, sheer lifts it toward bow and stern ----------
  const ramp=(y,k)=>{ for(let i=1;i<k.length;i++) if(y<=k[i][0]) return lerp(k[i-1][1],k[i][1],cl((y-k[i-1][0])/(k[i][0]-k[i-1][0]))); return k[k.length-1][1]; };
  const xs=y=>ramp(y,[[0,-6.4],[.9,-6.9],[1.5,-8.9],[2.2,-9.2],[3.7,-9.3]]), xb=y=>ramp(y,[[0,6.2],[.9,7.3],[1.9,7.9],[2.9,8.75],[3.7,9.5]]);
  const sheer=(x,y)=>{ const k=cl((y-1.9)/1.0); return k*(1.75*Math.pow(cl((x+.5)/9.6),2.1)+.3*Math.pow(cl((-x-3)/6),1.6)); };
  const W=(t,y)=>{ const base=2.72*ramp(y,[[0,.1],[.25,.38],[.7,.7],[1.2,.87],[1.9,.95],[2.9,1],[3.7,1.02]]), ts=ramp(y,[[0,.4],[1.5,.28],[3.7,.16]]), e=ramp(y,[[0,.05],[1,.12],[1.5,.55],[2.2,.8],[3.7,.88]]), tb=ramp(y,[[0,.32],[1.9,.5],[2.9,.55],[3.7,.58]]), p=ramp(y,[[0,1.3],[1.9,1.75],[2.9,2.05],[3.7,2.25]]);
    const a=cl((ts-t)/ts), u=cl((t-tb)/(1-tb)); return base*(1-(1-e)*a*a)*(1-Math.pow(u,p)); };
  const hw=(x,y)=>Math.max(0,W(cl((x-xs(y))/(xb(y)-xs(y))),y));
  const NS=34, SS=[]; for(let i=0;i<=NS;i++) SS.push(.5-.5*Math.cos(PI*Math.pow(i/NS,.92)));
  const hp=(s,y,d,o=0)=>{ const x=lerp(xs(y),xb(y),s); return [x,y+sheer(x,y),d*Math.max(.02,hw(x,y)+o)]; };
  function band(y0,y1,mat,{off=0,th=0,s0=0,s1=1}={}){ const o=[], S=SS.map(q=>lerp(s0,s1,q)), P=(s,y,d,e=0)=>hp(s,y,d,off-e);
    for(let i=0;i<NS;i++) both(d=>{ const [a,b]=d>0?[S[i],S[i+1]]:[S[i+1],S[i]]; Q(o,P(a,y0,d),P(b,y0,d),P(b,y1,d),P(a,y1,d)); if(th||off>0){ const t=th||off+.03; Q(o,P(a,y1,d),P(b,y1,d),P(b,y1,d,t),P(a,y1,d,t)); if(th) Q(o,P(b,y0,d,t),P(a,y0,d,t),P(a,y1,d,t),P(b,y1,d,t)); else Q(o,P(a,y0,d,t),P(b,y0,d,t),P(b,y0,d),P(a,y0,d)); } });
    if(s0===0){ const a=P(0,y0,-1),b=P(0,y0,1),c=P(0,y1,1),e=P(0,y1,-1); Q(o,a,b,c,e); if(th){ const k=q=>[q[0]+th,q[1],q[2]]; Q(o,k(b),k(a),k(e),k(c)); Q(o,e,c,k(c),k(e)); } }
    { const a=P(s1,y0,1),b=P(s1,y0,-1),c=P(s1,y1,-1),e=P(s1,y1,1); Q(o,a,b,c,e); } return add(geo(o),mat,0,0,0,hull); }
  const DK=2.9, RAIL=3.7;
  { const L=[0,.25,.7,1.2,1.62]; for(let i=1;i<L.length;i++) band(L[i-1],L[i],bottom); }
  band(1.62,1.98,hullD); band(1.98,2.45,hullM); band(2.45,DK,hullM); band(DK,3.36,hullM,{th:.09}); band(3.36,3.5,team,{th:.09,off:.004}); band(3.5,RAIL,white,{th:.09}); band(RAIL,RAIL+.07,cream,{off:.05,th:.2}); band(2.78,2.9,hullD,{off:.07}); band(1.94,2.0,white,{off:.012});
  { const o=[],oD=[]; for(let i=0;i<NS;i++){ const a=SS[i],b=SS[i+1]; Q(o,hp(a,0,-1),hp(b,0,-1),hp(b,0,1),hp(a,0,1)); Q(oD,hp(a,DK,1,-.05),hp(b,DK,1,-.05),hp(b,DK,-1,-.05),hp(a,DK,-1,-.05)); } add(geo(o),bottom,0,0,0,hull); add(geo(oD),deckM,0,0,0,hull); }
  const dy=x=>DK+sheer(x,DK), ry=x=>RAIL+sheer(x,RAIL);
  B(-6.6,6.3,0,.22,-.08,.08,bottom,hull,.01); chain([[6.2,.05,0],[7.3,.9,0],[7.9,1.9,0],[8.75,2.9+1.7,0],[9.52,5.4,0]],.075,bottom,hull,8); chain([[7.98,2.05,0],[8.78,4.62,0],[9.54,5.46,0]],.085,hullM,hull,8);
  // stern gear
  B(-8.9,-8.05,.18,1.55,-.05,.05,bottom,hull,.02); rod([-8.45,1.4,0],[-8.45,2.3,0],.07,steel,hull); B(-8.6,-6.2,.04,.16,-.06,.06,bottom,hull,.01); rod([-5.8,.78,0],[-7.45,.78,0],.09,steel,hull,10); add(cyl(.15,.24,.8,12),bottom,-6.75,.78,0,hull).rotation.z=PI/2;
  const pr=group(-7.5,.78,0,hull); pr.name='propeller_1';
  { const h=add(cyl(.05,.12,.3,12),mats.brass,-.05,0,0,pr); h.rotation.z=PI/2; const bl=box(.04,.5,.32,.01); for(let i=0;i<4;i++){ const g=group(0,0,0,pr); g.rotation.x=i*PI/2+.4; const m=add(bl,mats.brass,0,.33,0,g); m.rotation.y=.6; } }

  // ---------- hull side: fenders, scuppers, rust, number, anchor ----------
  const on=(x,y,s,o=0)=>[x,y+sheer(x,y),s*(hw(x,y)+o)];
  const patch=(s,x,y1,y0,w,m,k=.6,o=.012)=>slab([on(x-w,y1,s,o),on(x+w,y1,s,o),on(x+w*k,y0,s,o),on(x-w*k,y0,s,o)],.006,m,hull);
  const GL={ '0':[[0,0,0,1],[0,1,.55,1],[.55,1,.55,0],[.55,0,0,0]],'1':[[.3,0,.3,1]],'2':[[0,1,.55,1],[.55,1,.55,.5],[.55,.5,0,.5],[0,.5,0,0],[0,0,.55,0]],'6':[[.55,1,0,1],[0,1,0,0],[0,0,.55,0],[.55,0,.55,.5],[.55,.5,0,.5]],'8':[[0,0,0,1],[0,1,.55,1],[.55,1,.55,0],[.55,0,0,0],[0,.5,.55,.5]],
    yu:[[.06,.95,.18,.84],[0,.68,.13,.58],[.02,.1,.2,.42],[.52,1,.3,.72],[.5,.9,.78,.9],[.78,.9,.68,.74],[.36,.72,.94,.72],[.36,.72,.36,.26],[.94,.72,.94,.26],[.36,.49,.94,.49],[.36,.26,.94,.26],[.65,.72,.65,.26],[.26,.08,1,.08]] };
  function write(s,chars,x,y,h,w,adv){ chars.forEach((c,i)=>GL[c].forEach(q=>{ const n=chars.length, f=(u,v)=>{ const ox=(i*adv+u*h); return on(s>0?x+ox:x+n*adv-ox,y+v*h,s,.03); }; rod(f(q[0],q[1]),f(q[2],q[3]),w/2,white,marks,4); })); }
  both(s=>{ write(s,['yu','0','2','6','1','8'],2.95,2.14,.48,.06,.53);
    [-7.6,-5.6,-3.6,-1.6,.4,2.4].forEach((x,i)=>{ const y=2.42, p=on(x,y,s,.1); const t=add(new THREE.TorusGeometry(.27,.1,8,18),black,p[0],p[1],p[2],hull); both(d=>{ const q=on(x+d*.09,RAIL,s,.05); rod([x+d*.09,p[1]+.3,p[2]],q,.014,rope,hull,5); }); });
    [-8.2,-6.6,-4.6,-2.6,-.6,1.4,3.4].forEach((x,i)=>{ const p=on(x,3.03,s,0); BZ(s,x-.18,x+.18,p[1]-.05,p[1]+.06,Math.abs(p[2])-.03,Math.abs(p[2])+.008,black,hull,0); patch(s,x+.06,2.76,2.35-rnd()*.3,.09,rust); patch(s,x-.1,2.76,2.45-rnd()*.2,.04,rustD); });
    for(let i=0;i<11;i++){ const x=-8.5+i*1.4+rnd()*.4; patch(s,x,2.0,1.72+rnd()*.1,.15+rnd()*.2,rustD,.6,.01); }
    // frames of the hollow-plated topsides showing through
    for(let i=0;i<14;i++){ const x=-8.6+i*1.15; rod(on(x,2.05,s,-.012),on(x,2.76,s,-.012),.02,hullM,hull,4); }
    // anchor in its hawse on the flare
    const ax=7.0, p=on(ax,2.72,s,.03), q=on(ax-.06,2.3,s,.09); const h=add(cyl(.17,.17,.12,16),steel,p[0],p[1],p[2],hull); h.rotation.x=PI/2-s*.35; h.rotation.z=-s*.5; rod(p,q,.04,black,hull,6); both(d=>{ const e=on(ax-.06+d*.27,2.42,s,.07); rod(q,e,.05,black,hull,6,.02); }); patch(s,ax,2.28,1.98,.1,rust);
    // bulwark stays, mooring bitts, fairleads
    for(let i=0;i<14;i++){ const x=-1.2+i*.62, z=hw(x,DK)-.1; if(z<.5) continue; extrude([[x-.02,dy(x)-.02],[x+.02,dy(x)-.02],[x+.02,ry(x)-.05],[x-.02,ry(x)-.05]],.12,white,s*(z-.03),hull,0); }
    [-8.6,-.9,5.6].forEach(x=>{ const z=hw(x,DK)-.45, y=dy(x); both(d=>{ add(cyl(.065,.065,.42,12),black,x+d*.15,y+.2,s*z,hull); add(cyl(.09,.09,.04,12),black,x+d*.15,y+.4,s*z,hull); }); BZ(s,x-.3,x+.3,y-.02,y+.04,z-.12,z+.12,black,hull,0); });
    // bow rail in tube on the bulwark
    const top=[],mid=[]; [3.6,4.6,5.6,6.5,7.3,8.0,8.6,9.05].forEach(x=>{ const y=ry(x)+.05, z=s*(hw(Math.min(x,9.3),RAIL)-.05); rod([x,y,z],[x,y+.52,z],.02,white,hull,6); top.push([x,y+.52,z]); mid.push([x,y+.27,z]); }); chain(top,.023,white,hull); chain(mid,.014,white,hull); if(s>0) rod(top[7],[top[7][0],top[7][1],-top[7][2]],.023,white,hull);
  });
  // tiled sheathing line on the deck and drainage planks
  for(let i=-8;i<=8;i++){ const z=i*.27; for(let x=-1.6;x<4.4;x+=1.5){ if(Math.abs(z)<hw(x+1.5,DK)-.2) slab([[x,dy(x)+.004,z-.012],[x+1.44,dy(x+1.44)+.004,z-.012],[x+1.44,dy(x+1.44)+.004,z+.012],[x,dy(x)+.004,z+.012]],.008,hullD,marks); } }

  // ---------- whaleback forecastle with windlass ----------
  const FX=5.0; { const o=[], n=12, yF=x=>ry(x)-.12; for(let i=0;i<n;i++){ const a=lerp(FX,9.25,i/n), b=lerp(FX,9.25,(i+1)/n), za=Math.max(.03,hw(a,RAIL)-.1), zb=Math.max(.03,hw(b,RAIL)-.1); Q(o,[a,yF(a),za],[b,yF(b),zb],[b,yF(b),-zb],[a,yF(a),-za]); }
    const z=hw(FX,DK)-.08; Q(o,[FX,dy(FX)-.05,-z],[FX,dy(FX)-.05,z],[FX,yF(FX),z],[FX,yF(FX),-z]); add(geo(o),deckM,0,0,0,hull);
    B(FX-.05,FX+.02,dy(FX),yF(FX)+.03,-z+.02,z-.02,white,hull,0); B(FX-.09,FX-.03,dy(FX)+.03,yF(FX)-.04,.35,.95,deckR,hull,.01); B(FX-.1,FX-.08,dy(FX)+.25,dy(FX)+.31,.42,.5,steel,hull,0);
    const y=yF(6.7); B(6.25,6.95,y-.1,y+.12,-.5,.5,black,hull,.02); zc(.17,.62,6.6,y+.34,0,rust,hull); both(s=>{ B(6.42,6.78,y+.08,y+.56,s*.36-.04,s*.36+.04,hullD,hull,.02); zc(.12,.2,6.6,y+.34,s*.52,steel,hull,14); zc(.17,.03,6.6,y+.34,s*.63,steel,hull,14); chain([[6.7,y+.45,s*.15],[7.2,yF(7.2)+.05,s*.32],[7.45,yF(7.45)-.02,s*.4]],.028,black,hull,5); });
    for(let i=0;i<4;i++){ const t=add(new THREE.TorusGeometry(.24-i*.02,.032,6,18),rope,5.6,yF(5.6)+.03+i*.05,1.0,hull); t.rotation.x=PI/2; } for(let i=0;i<3;i++){ const t=add(new THREE.TorusGeometry(.2-i*.02,.03,6,18),rope,5.55,yF(5.6)+.03+i*.05,-1.0,hull); t.rotation.x=PI/2; }
    B(7.75,8.15,yF(7.95)-.05,yF(7.95)+.14,-.22,.22,team,hull,.02); // stores hatch
    rod([8.95,yF(8.95)-.05,0],[9.0,yF(8.95)+1.35,0],.03,white,hull,8); add(cyl(.06,.06,.12,10),bulb,9.0,yF(8.95)+1.4,0,hull); }

  // ---------- fish hatches, winch, sorting table, crates ----------
  const hy=dy(0);
  const h1=group(1.05,3.0,0,hull); h1.name='hatch_1';
  const h2=group(3.1,3.2,0,hull); h2.name='hatch_2';
  [[1.05,3.0,h1,.95,.95],[3.1,3.2,h2,.7,.8]].forEach(([x,y,g,a,b])=>{ B(x-a,x+a,y-.2,y+.32,-b,b,white,hull,.02); add(box(2*a+.12,.1,2*b+.12,.02),deckR,0,.36,0,g); for(let i=-1;i<=1;i++) add(box(.05,.05,2*b,0),rustD,i*a*.6,.43,0,g); both(s=>{ add(box(.14,.06,.05,0),steel,a*.7,.43,s*b*.7,g); add(box(.14,.06,.05,0),steel,-a*.7,.43,s*b*.7,g); }); });
  const winch=group(-.75,3.4,0,hull); winch.name='winch';
  both(s=>{ zc(.26,.6,0,0,s*.42,netB,winch,18); for(let i=0;i<7;i++) add(new THREE.TorusGeometry(.265,.028,5,18),i%2?rustD:steel,0,0,s*(.18+i*.08),winch); [.1,.76].forEach(z=>zc(.42,.04,0,0,s*z,hullD,winch,20)); add(box(.42,.72,.07,.02),grey,0,-.15,s*.86,winch); zc(.13,.22,0,0,s*1.02,steel,winch,14); zc(.18,.03,0,0,s*1.13,steel,winch,14); }); zc(.05,2.2,0,0,0,black,winch,8); add(box(.8,.08,1.9,.01),grey,0,-.48,0,winch); add(box(.36,.4,.4,.03),grey,.42,-.26,-.55,winch);
  const fishG=new THREE.SphereGeometry(1,7,5);
  [[2.1,1.55,3,crate],[2.1,-1.6,2,crate],[-.05,1.75,2,yellow],[2.75,1.55,2,crate],[-.05,-1.75,3,crate],[.6,-1.75,1,yellow]].forEach(([x,z,n,m])=>{ const y0=dy(x)+.0; for(let k=0;k<n;k++){ const y=y0+k*.26; B(x-.29,x+.29,y,y+.04,z-.2,z+.2,m,hull,0); both(d=>{ B(x-.29,x+.29,y,y+.24,z+d*.19-.015,z+d*.19+.015,m,hull,0); B(x+d*.28-.015,x+d*.28+.015,y,y+.24,z-.2,z+.2,m,hull,0); B(x-.2,x+.2,y+.09,y+.13,z+d*.207-.004,z+d*.207+.004,black,hull,0); }); }
    const y=y0+n*.26-.05; B(x-.27,x+.27,y-.14,y-.03,z-.18,z+.18,foam,hull,0); for(let i=0;i<6;i++){ const f=add(fishG,fishA,x-.16+rnd()*.32,y-.01,z-.08+rnd()*.16,hull); f.scale.set(.14,.035,.05); f.rotation.y=rnd()*3; } });

  // ---------- house aft ----------
  const D0=2.86, D1=5.15, D2=7.35;
  B(-7.9,-1.75,D0,D1,-1.95,1.95,white,house,.05); B(-7.92,-1.73,D0,D0+.34,-1.965,1.965,hullD,house,.01); B(-8.75,-1.35,D1-.03,D1+.08,-2.5,2.5,cream,house,.02); B(-8.77,-1.33,D1-.0,D1+.05,-2.515,2.515,hullD,house,0);
  both(s=>{ [-8.55,-7.0,-5.4,-3.8,-2.2].forEach(x=>rod([x,dy(x)-.05,s*Math.min(2.38,hw(x,DK)-.12)],[x,D1,s*2.38],.04,white,house,8));
    [-7.2,-6.2,-5.2,-4.2].forEach(x=>{ add(new THREE.TorusGeometry(.18,.03,6,18),mats.brass,x,4.2,s*1.955,house); zc(.17,.03,x,4.2,s*1.95,glass,house,18); BZ(s,x-.03,x+.05,3.7-rnd()*.2,3.98,1.94,1.957,rust,house,0); });
    BZ(s,-3.4,-2.72,D0+.38,4.75,1.94,1.99,hullD,house,.01); BZ(s,-3.22,-2.9,4.05,4.5,1.985,2.0,glass,house,0); BZ(s,-3.32,-3.26,3.8,3.88,1.99,2.05,steel,house,0);
    // life ring
    { const t=add(new THREE.TorusGeometry(.25,.065,8,20),orange,-2.25,4.1,s*2.01,house); for(let i=0;i<4;i++){ const a=i*PI/2+PI/4; const m=add(box(.09,.15,.15,0),foam,-2.25+Math.cos(a)*.25,4.1+Math.sin(a)*.25,s*2.01,house); m.rotation.z=a; } }
    // boat deck rail
    const P=[-8.65,-7.6,-6.5,-5.4,-4.3]; P.forEach(x=>rod([x,D1+.05,s*2.42],[x,D1+.95,s*2.42],.02,white,house,6)); [.35,.65,.95].forEach(h=>rod([-8.65,D1+h,s*2.42],[-4.3,D1+h,s*2.42],h>.9?.022:.013,white,house,6)); [.35,.65,.95].forEach(h=>rod([-8.65,D1+h,0],[-8.65,D1+h,s*2.42],h>.9?.022:.013,white,house,6)); [.8,1.6].forEach(z=>rod([-8.65,D1+.05,s*z],[-8.65,D1+.95,s*z],.02,white,house,6));
    // floats strung along the rail
    for(let i=0;i<7;i++){ const x=-8.3+i*.55; add(new THREE.SphereGeometry(.17,12,8),i%3===1?yellow:orange,x,D1+.42,s*2.6,house); rod([x,D1+.55,s*2.57],[x,D1+.95,s*2.42],.01,rope,house,4); }
  });
  // front of the main house: windows, door, floodlights
  [-1.2,-.4].forEach(z=>{ B(-1.76,-1.71,3.95,4.6,z-.3,z+.3,black,house,0); B(-1.73,-1.695,4.0,4.55,z-.25,z+.25,glass,house,0); B(-1.75,-1.712,3.6,3.95,z-.03,z+.04,rust,house,0); }); B(-1.76,-1.69,D0+.38,4.75,.55,1.2,hullD,house,.01); B(-1.7,-1.68,4.1,4.5,.72,1.03,glass,house,0); B(-1.72,-1.63,3.8,3.86,.6,.68,steel,house,0);
  B(-7.96,-7.88,D0+.38,4.75,-.35,.35,hullD,house,.01);
  // wheelhouse: raked front windows, wide view
  extrude([[-4.9,D1],[-1.95,D1],[-1.95,D1+.95],[-1.62,D2],[-4.9,D2]],3.3,white,0,house,.05); extrude([[-5.1,D2-.05],[-1.3,D2-.05],[-1.25,D2+.09],[-5.1,D2+.11]],3.75,cream,0,house,.02); B(-4.85,-1.75,D2+.08,D2+.15,-1.5,1.5,team,house,.02);
  { const xf=y=>-1.93+.33*(y-D1-.95)/(D2-D1-.95), a=D1+1.03, b=D2-.14; slab([[xf(a)+.02,a,-1.56],[xf(a)+.02,a,1.56],[xf(b)+.02,b,1.56],[xf(b)+.02,b,-1.56]],.02,black,house);
    for(let i=0;i<5;i++){ const z=-1.24+i*.62; slab([[xf(a+.05)+.04,a+.05,z-.27],[xf(a+.05)+.04,a+.05,z+.27],[xf(b-.05)+.04,b-.05,z+.27],[xf(b-.05)+.04,b-.05,z-.27]],.02,glass,house); if(i%2===0) rod([xf(a)+.08,a+.04,z-.08],[xf(a+.55)+.08,a+.55,z+.12],.01,black,house,4); }
    B(-1.97,-1.88,D1+.5,D1+.68,-1.6,1.6,team,house,0); [-1,0,1].forEach(z=>B(-1.93,-1.905,D1+.12,D1+.45,z-.04,z+.05,rust,house,0)); }
  both(s=>{ BZ(s,-3.6,-2.1,D1+1.0,D2-.16,1.63,1.66,black,house,0); [[-3.55,-2.9],[-2.8,-2.15]].forEach(q=>BZ(s,q[0],q[1],D1+1.05,D2-.21,1.64,1.675,glass,house,0)); BZ(s,-4.65,-3.95,D1+.12,D2-.2,1.63,1.69,hullD,house,.01); BZ(s,-4.5,-4.1,D1+1.1,D2-.35,1.68,1.7,glass,house,0); BZ(s,-3.9,-2.0,D1+.5,D1+.68,1.62,1.655,team,house,0);
    BZ(s,-2.9,-2.4,D2+.1,D2+.34,1.72,1.78,black,house,0); add(cyl(.065,.065,.15,12),s>0?greenL:redL,-2.65,D2+.22,s*1.84,house); BZ(s,-2.75,-2.55,D2+.1,D2+.15,1.75,1.93,steel,house,0); });
  // after cabin and casing, funnel, raft, tanks
  B(-7.6,-4.85,D1+.05,D1+1.75,-1.35,1.35,white,house,.04); B(-7.75,-4.9,D1+1.74,D1+1.84,-1.5,1.5,deckM,house,.02); both(s=>[-7.0,-6.0].forEach(x=>{ BZ(s,x-.3,x+.3,D1+.85,D1+1.35,1.34,1.37,black,house,0); BZ(s,x-.26,x+.26,D1+.89,D1+1.31,1.35,1.385,glass,house,0); }));
  extrude([[-7.35,D1+1.8],[-6.15,D1+1.8],[-6.3,D1+3.1],[-7.35,D1+3.3]],.95,hullD,0,house,.08); extrude([[-7.36,D1+2.45],[-6.21,D1+2.45],[-6.25,D1+2.75],[-7.36,D1+2.78]],.99,team,0,house,.01); [-.2,.2].forEach(z=>{ rod([-6.95,D1+3.1,z],[-7.15,D1+3.75,z],.085,black,house,12); }); both(s=>{ for(let i=0;i<4;i++) BZ(s,-7.1,-6.45,D1+1.98+i*.1,D1+2.02+i*.1,.46,.49,black,house,0); });
  { const c=add(cyl(.27,.27,.95,18),foam,-5.5,D1+2.2,.9,house); c.rotation.z=PI/2; [-5.8,-5.2].forEach(x=>{ const o=add(cyl(.277,.277,.04,18),black,x,D1+2.2,.9,house); o.rotation.z=PI/2; B(x-.03,x+.03,D1+1.82,D1+2.05,.68,1.12,steel,house,0); }); }
  B(-5.8,-5.15,D1+1.82,D1+2.3,-1.25,-.6,grey,house,.03); { const c=add(cyl(.3,.3,.75,18),foam,-8.15,D1+.45,1.5,house); add(cyl(.31,.31,.05,18),hullD,-8.15,D1+.8,1.5,house); }
  // stairs up from the working deck, port side
  { const a=[-.55,dy(-.6),-1.95], b=[-1.42,D1+.05,-1.95]; both(d=>rod([a[0],a[1],a[2]+d*.27],[b[0],b[1],b[2]+d*.27],.03,steel,house,6)); for(let i=1;i<8;i++){ const t=i/8; B(lerp(a[0],b[0],t)-.09,lerp(a[0],b[0],t)+.09,lerp(a[1],b[1],t)-.015,lerp(a[1],b[1],t)+.015,-2.22,-1.68,steel,house,0); } }
  // radar mast on the wheelhouse roof
  { const x=-3.9,y=D2+.08; both(s=>{ rod([x-.35,y,s*.45],[x,y+2.6,s*.12],.045,white,house,8); rod([x+.45,y,s*.45],[x+.05,y+2.6,s*.12],.045,white,house,8); [.6,1.3,2.0].forEach(h=>{ const k=h/2.6; rod([x-.35*(1-k),y+h,s*(.45-.33*k)],[x+.45*(1-k)+.05*k,y+h,s*(.45-.33*k)],.022,white,house,6); }); }); [.6,1.3,2.0].forEach(h=>{ const k=h/2.6,z=.45-.33*k; rod([x-.35*(1-k),y+h,-z],[x-.35*(1-k),y+h,z],.022,white,house,6); rod([x+.45*(1-k)+.05*k,y+h,-z],[x+.45*(1-k)+.05*k,y+h,z],.022,white,house,6); });
    B(x-.25,x+.65,y+1.55,y+1.6,-.3,.3,grey,house,0); add(cyl(.12,.15,.2,14),grey,x+.42,y+1.7,0,house); rod([x,y+2.55,0],[x,y+4.0,0],.045,white,house,8,.025); rod([x,y+3.1,-.9],[x,y+3.1,.9],.025,white,house,6); both(s=>{ rod([x,y+3.1,s*.85],[x,y+4.3,s*.85],.01,black,house,4); add(cyl(.05,.05,.1,10),bulb,x,y+3.02,s*.45,house); }); add(cyl(.05,.05,.12,10),redL,x,y+4.03,0,house); add(cyl(.05,.05,.12,10),bulb,x+.06,y+3.5,0,house); rod([x,y+3.5,0],[x+.06,y+3.5,0],.02,white,house,5);
    const rd=group(-3.48,9.27,0,house); rd.name='radar_1'; add(box(.12,.1,1.3,.02),foam,0,0,0,rd); add(box(.02,.05,1.2,0),redL,.065,0,0,rd);
    [[-2.4,.7,.2],[-2.6,-.75,.15]].forEach(([a,z,r])=>{ add(cyl(r*.7,r*.8,.12,14),grey,a,D2+.2,z,house); add(new THREE.SphereGeometry(r,16,10),foam,a,D2+.28+r*.6,z,house); }); both(s=>{ rod([-4.7,D2+.1,s*1.4],[-4.8,D2+2.6,s*1.45],.012,black,house,4); add(cyl(.03,.04,.12,8),grey,-4.7,D2+.18,s*1.4,house); });
    { const h=add(cyl(.09,.03,.36,14),mats.brass,-1.65,D2+.26,0,house); h.rotation.z=-PI/2; B(-1.8,-1.72,D2+.1,D2+.24,-.04,.04,steel,house,0); }
    const sl=add(cyl(.13,.13,.2,16),grey,-1.75,D2+.42,-1.0,house); sl.rotation.z=PI/2; add(cyl(.115,.115,.02,16),bulb,-1.64,D2+.42,-1.0,house).rotation.z=PI/2; rod([-1.75,D2+.1,-1.0],[-1.75,D2+.32,-1.0],.03,steel,house,8); }

  // ---------- foremast, derrick and raised outrigger poles ----------
  const mx=4.35, my=dy(4.35);
  rod([mx,my-.05,0],[mx,9.6,0],.12,white,hull,14,.075); both(s=>{ rod([mx+.1,my-.02,s*1.45],[mx,7.0,0],.05,white,hull,8); }); rod([mx,7.6,-1.0],[mx,7.6,1.0],.04,white,hull,8); add(cyl(.05,.05,.12,10),bulb,mx,9.67,0,hull); B(mx+.08,mx+.4,8.55,8.6,-.18,.18,grey,hull,0); add(cyl(.09,.11,.16,12),grey,mx+.24,8.68,0,hull); for(let i=0;i<9;i++) B(mx-.2,mx-.08,my+.5+i*.4,my+.53+i*.4,-.16,.16,steel,hull,0);
  { const a=[mx-.12,my+1.0,0], b=[.4,7.5,0]; rod(a,b,.07,yellow,hull,12,.05); rod([mx,9.2,0],b,.014,black,hull,4); rod(b,[.4,5.4,0],.012,black,hull,4); B(.33,.47,5.1,5.42,-.05,.05,yellow,hull,.01); const t=add(new THREE.TorusGeometry(.08,.02,6,12,4.4),steel,.4,5.03,0,hull); t.rotation.z=2.6; }
  both(s=>{ const a=[mx+.35,ry(mx+.35)-.1,s*(hw(mx+.35,RAIL)-.12)], b=[mx+.1,9.3,s*2.75]; rod(a,b,.06,yellow,hull,10,.035); add(cyl(.09,.09,.22,12),steel,...a,hull); rod([mx,9.2,0],b,.012,black,hull,4); rod(b,[b[0],7.9,b[2]],.01,black,hull,4); add(box(.09,.16,.05,.01),steel,b[0],7.85,b[2],hull); });
  rod([mx,9.4,0],[9.0,6.55,0],.012,black,hull,4); rod([mx,9.45,0],[-3.9,D2+3.0,0],.012,black,hull,4);

  // ---------- rows of fish lamps on tube frames, both sides ----------
  const capG=cyl(.055,.075,.1,12), bulbG=new THREE.SphereGeometry(.095,12,9), hookG=cyl(.012,.012,.12,5); bulbG.scale(1,1.45,1);
  const lamp=(x,y,z)=>{ add(hookG,black,x,y-.05,z,lights); add(capG,grey,x,y-.14,z,lights); add(bulbG,bulb,x,y-.29,z,lights); };
  both(s=>{ const LX=[-1.2,.6,2.4,4.2], z0=x=>s*(hw(x,RAIL)-.08), z1=s*2.18, H=6.55;
    LX.forEach(x=>{ rod([x,ry(x)-.05,z0(x)],[x,H,z1],.035,white,lights,8); rod([x,H,z1],[x,H,s*1.5],.025,white,lights,6); });
    rod([-1.75,H,z1],[4.6,H,z1],.03,white,lights,8); rod([-1.75,H,s*1.62],[4.6,H,s*1.62],.024,white,lights,6); rod([-1.75,H-.75,s*2.24],[4.6,H-.75,s*2.24],.02,white,lights,6);
    for(let i=0;i<14;i++){ const x=-1.45+i*.45; lamp(x,H-.02,z1); if(i%1===0) lamp(x+.1,H-.02,s*1.62); }
    // continues aft along the edge of the bridge roof
    rod([-5.0,D2-.02,s*1.98],[-1.35,D2-.02,s*1.98],.024,white,lights,6); [-4.9,-3.2,-1.5].forEach(x=>rod([x,D2,s*1.8],[x,D2-.02,s*1.99],.02,white,lights,6)); for(let i=0;i<8;i++) lamp(-4.8+i*.47,D2-.03,s*1.98);
    chain([[-1.35,D2-.02,s*1.98],[-1.55,H+.05,z1]],.016,black,lights,5);
    // ballast boxes for the lamps on the boat deck
    BZ(s,-3.6,-2.2,D1+.07,D1+.42,1.72,2.05,grey,lights,.02); for(let i=0;i<5;i++) BZ(s,-3.5+i*.28,-3.32+i*.28,D1+.14,D1+.34,2.04,2.06,black,lights,0);
  });
  rod([4.6,6.55,-2.18],[4.6,6.55,2.18],.028,white,lights,8); for(let i=0;i<7;i++) if(i!==3) lamp(4.6,6.53,-1.35+i*.45);

  // ---------- the net: a heap on the foredeck rack with strings of floats, plus stacked floats ----------
  { const cx=-.05; // low heap built from overlapping flattened lumps, laced with rope
    const lump=(x,y,z,a,b,c,m)=>{ const o=add(fishG2,m,x,y,z,net); o.scale.set(a,b,c); o.rotation.y=rnd()*3; return o; }; var fishG2=new THREE.IcosahedronGeometry(1,6);
    const p=fishG2.attributes.position; for(let i=0;i<p.count;i++){ const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.05*Math.sin(x*9+z*4)+.05*Math.sin(y*8+x*5)+.022*Math.sin(x*31+y*17)*Math.sin(z*29-y*13); p.setXYZ(i,x*k,y*k,z*k); } fishG2.computeVertexNormals();
    const base=dy(4.0); [[3.95,.2,1.35,.5,.42,.42],[4.4,.25,-1.35,.5,.45,.4],[4.15,.2,-1.5,.65,.35,.35],[3.7,.18,1.45,.45,.3,.38],[-8.35,.35,0,.5,.5,1.2],[-8.4,.7,-.4,.4,.35,.7],[-8.4,.65,.55,.38,.3,.6]].forEach(([x,y,z,a,b,c],i)=>lump(x,(x<0?dy(-8.4):base)+y,z,a,b,c,i%2?netB:netG));
    [[3.95,1.35],[4.2,-1.45]].forEach(([x,z])=>{ for(let i=0;i<12;i++){ const a=i*.9, r=.18+.02*i; add(new THREE.SphereGeometry(.1,10,7),i%4===2?yellow:orange,x+Math.cos(a)*r*1.1,base+.6-.022*i,z+Math.sin(a)*r,net); } for(let i=0;i<3;i++){ const t=add(new THREE.TorusGeometry(.36+i*.05,.016,5,22),rope,x,base+.5-i*.08,z,net); t.rotation.x=PI/2+.12*(i-1); } });
    for(let i=0;i<14;i++){ const z=-1.05+i*.16; add(new THREE.SphereGeometry(.1,10,7),i%4===1?yellow:orange,-8.35+.12*Math.sin(i*2),dy(-8.4)+.95+.06*Math.cos(i*1.7)-.05*Math.abs(z),z,net); }
    // stacked trawl floats in a tube crate beside the house front
    const fx=-1.1, fz=.95, fy=dy(-1.1); both(a=>both(b=>rod([fx+a*.42,fy,fz+b*.42+.35],[fx+a*.42,fy+.95,fz+b*.42+.35],.02,steel,net,6))); [.3,.62,.95].forEach(h=>{ both(a=>{ rod([fx+a*.42,fy+h,fz-.07],[fx+a*.42,fy+h,fz+.77],.014,steel,net,5); rod([fx-.42,fy+h,fz+.35+a*.42],[fx+.42,fy+h,fz+.35+a*.42],.014,steel,net,5); }); });
    for(let l=0;l<5;l++) for(let i=0;i<3;i++) for(let j=0;j<3;j++) if(l<4||(i+j)%2) add(ballG(),(i*2+j+l)%4===0?yellow:orange,fx-.26+i*.26+(l%2)*.04,fy+.14+l*.23,fz+.09+j*.26,net); }
  // fuse a group's small repeated parts into one mesh per material
  function fuse(g,skip=()=>false){ g.updateMatrixWorld(true); const inv=g.matrixWorld.clone().invert(), by=new Map(), kill=[]; g.children.slice().forEach(m=>{ if(!m.isMesh||skip(m)) return; const q=(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld)), a=q.attributes.position.array; if(!by.has(m.material)) by.set(m.material,[]); by.get(m.material).push(a); kill.push(m); });
    kill.forEach(m=>g.remove(m)); by.forEach((l,mat)=>{ const pos=[]; l.forEach(a=>{ for(let i=0;i<a.length;i++) pos.push(a[i]); }); add(geo(pos),mat,0,0,0,g); }); }
  fuse(lights); fuse(net); fuse(marks);
  function ballG(){ return ballG.g||(ballG.g=new THREE.SphereGeometry(.135,12,8)); }
}});
