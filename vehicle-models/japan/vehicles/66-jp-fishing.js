// Japanese coastal fishing boat, about 19 m: white glass-fibre hull with blue trim, high flared bow, small wheelhouse aft of midships,
// line hauler and net on the foredeck, steadying sail (spanker) on the stern mast.
// Groups: hull, house, net (the heaped net with its floats), hauler, sail, radar_1, propeller_1, hatch_1..3.
registerVehicle({ id:'jp-fishing', name:'Coastal Fishing Boat', nation:'Japan', role:'Coastal boat with a line hauler and nets, brings in fish', naval:true, draft:1.25,
build(K){
  const { THREE, root, mats, M, paint, add, box, cyl, extrude, plate, group } = K, PI = Math.PI;
  const team=mats.team, steel=mats.steel, glass=mats.glass, white=paint(0xf1f2ef), hullW=paint(0xeef0ee), blue=paint(0x2c5788), blueD=paint(0x1f3d60), bottom=paint(0x7a3a30), cream=paint(0xdfe0d8), deckM=paint(0x6c8783), deckD=paint(0x506a68), grey=paint(0x959b9d), alu=M(0xb9bec0,{roughness:.4,metalness:.3}),
    black=M(0x17181a), rust=M(0x8a5a3a), orange=M(0xd96a2c), yellow=M(0xcfa53a), rope=M(0xc9b27a), ropeB=M(0x3f6a86), netG=M(0x2f5f50), netB=M(0x34506a), bulb=M(0xf3efdf,{roughness:.25}), redL=M(0xc0281d), greenL=M(0x23904a), foam=M(0xe9e6dc), fishA=M(0xb3bfc4,{roughness:.45}), crateB=M(0x3d6a96), crateG=M(0x7c8a86), sailM=paint(0xd8cfb4,{side:THREE.DoubleSide}), tarp=paint(0x3c6a8c);
  let sd=41; const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const lerp=(a,b,t)=>a+(b-a)*t, cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), both=f=>[1,-1].forEach(f), V=p=>new THREE.Vector3(...p);
  const hull=group(0,0,0); hull.name='hull';
  const house=group(0,0,0); house.name='house';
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
  // ---------- hull form: level y is the height amidships, sheer lifts it toward the bow ----------
  const ramp=(y,k)=>{ for(let i=1;i<k.length;i++) if(y<=k[i][0]) return lerp(k[i-1][1],k[i][1],cl((y-k[i-1][0])/(k[i][0]-k[i-1][0]))); return k[k.length-1][1]; };
  const xs=y=>ramp(y,[[0,-7.0],[.35,-8.5],[1.25,-8.95],[2.1,-9.1],[2.85,-9.2]]), xb=y=>ramp(y,[[0,5.2],[.5,6.5],[1.25,7.35],[2.1,8.45],[2.85,9.75]]);
  const sheer=(x,y)=>{ const k=cl((y-1.0)/1.1); return k*(1.95*Math.pow(cl((x+1.5)/11),2.3)+.12*Math.pow(cl((-x-4)/5),1.6)); };
  const W=(t,y)=>{ const base=2.28*ramp(y,[[0,.06],[.2,.34],[.55,.74],[.85,.89],[1.25,.95],[2.1,1],[2.85,1.03]]), ts=ramp(y,[[0,.3],[1.25,.22],[2.85,.16]]), e=ramp(y,[[0,.3],[.5,.62],[1.25,.84],[2.85,.92]]), tb=ramp(y,[[0,.22],[1.25,.42],[2.1,.52],[2.85,.60]]), p=ramp(y,[[0,1.25],[1.25,1.55],[2.1,2.05],[2.85,2.6]]);
    const a=cl((ts-t)/ts), u=cl((t-tb)/(1-tb)); return base*(1-(1-e)*a*a)*(1-Math.pow(u,p)); };
  const hw=(x,y)=>Math.max(0,W(cl((x-xs(y))/(xb(y)-xs(y))),y));
  const NS=34, SS=[]; for(let i=0;i<=NS;i++) SS.push(.5-.5*Math.cos(PI*Math.pow(i/NS,.92)));
  const hp=(s,y,d,o=0)=>{ const x=lerp(xs(y),xb(y),s); return [x,y+sheer(x,y),d*Math.max(.02,hw(x,y)+o)]; };
  function band(y0,y1,mat,{off=0,th=0,s0=0,s1=1}={}){ const o=[], S=SS.map(q=>lerp(s0,s1,q)), P=(s,y,d,e=0)=>hp(s,y,d,off-e);
    for(let i=0;i<NS;i++) both(d=>{ const [a,b]=d>0?[S[i],S[i+1]]:[S[i+1],S[i]]; Q(o,P(a,y0,d),P(b,y0,d),P(b,y1,d),P(a,y1,d)); if(th||off>0){ const t=th||off+.03; Q(o,P(a,y1,d),P(b,y1,d),P(b,y1,d,t),P(a,y1,d,t)); if(th) Q(o,P(b,y0,d,t),P(a,y0,d,t),P(a,y1,d,t),P(b,y1,d,t)); else Q(o,P(a,y0,d,t),P(b,y0,d,t),P(b,y0,d),P(a,y0,d)); } });
    if(s0===0){ const a=P(0,y0,-1),b=P(0,y0,1),c=P(0,y1,1),e=P(0,y1,-1); Q(o,a,b,c,e); if(th){ const k=q=>[q[0]+th,q[1],q[2]]; Q(o,k(b),k(a),k(e),k(c)); Q(o,e,c,k(c),k(e)); } }
    { const a=P(s1,y0,1),b=P(s1,y0,-1),c=P(s1,y1,-1),e=P(s1,y1,1); Q(o,a,b,c,e); } return add(geo(o),mat,0,0,0,hull); }
  const DK=2.1, RAIL=2.85;
  { const L=[0,.2,.55,.85,1.2]; for(let i=1;i<L.length;i++) band(L[i-1],L[i],bottom); }
  band(1.2,1.42,blue); band(1.42,1.78,hullW); band(1.78,DK,hullW); band(DK,2.36,hullW,{th:.08}); band(2.36,2.50,team,{th:.08,off:.004}); band(2.50,RAIL,hullW,{th:.08}); band(RAIL,RAIL+.07,blue,{off:.045,th:.19}); band(1.90,2.02,blue,{off:.07}); band(1.92,2.0,black,{off:.085}); band(.98,1.06,bottom,{off:.10,s0:.1,s1:.93});
  { const o=[],oD=[]; for(let i=0;i<NS;i++){ const a=SS[i],b=SS[i+1]; Q(o,hp(a,0,-1),hp(b,0,-1),hp(b,0,1),hp(a,0,1)); Q(oD,hp(a,DK,1,-.04),hp(b,DK,1,-.04),hp(b,DK,-1,-.04),hp(a,DK,-1,-.04)); } add(geo(o),bottom,0,0,0,hull); add(geo(oD),deckM,0,0,0,hull); }
  const dy=x=>DK+sheer(x,DK), ry=x=>RAIL+sheer(x,RAIL);
  // stem, keel, stern gear
  chain([[5.2,.06,0],[6.5,.5,0],[7.35,1.3,0]],.06,bottom,hull,8); chain([[7.35,1.3,0],[8.45,2.1+sheer(8.45,2.1),0],[9.77,RAIL+sheer(9.75,RAIL),0]],.055,hullW,hull,8); B(-7.4,5.3,0,.16,-.07,.07,bottom,hull,.01);
  B(-8.75,-8.1,.12,1.15,-.04,.04,bottom,hull,.015); rod([-8.4,1.0,0],[-8.4,1.6,0],.05,steel,hull); B(-8.5,-7.2,.03,.12,-.05,.05,bottom,hull,.01); rod([-5.9,.62,0],[-7.7,.52,0],.055,steel,hull,10); add(cyl(.11,.17,.6,12),bottom,-6.6,.58,0,hull).rotation.z=PI/2;
  const pr=group(-7.72,.52,0,hull); pr.name='propeller_1';
  { const h=add(cyl(.035,.09,.22,12),mats.brass,-.03,0,0,pr); h.rotation.z=PI/2; const bl=box(.03,.33,.24,.008); for(let i=0;i<4;i++){ const g=group(0,0,0,pr); g.rotation.x=i*PI/2+.4; const m=add(bl,mats.brass,0,.22,0,g); m.rotation.y=.6; } }

  // ---------- hull sides: number, freeing ports, fenders, anchor ----------
  const on=(x,y,s,o=0)=>[x,y+sheer(x,y),s*(hw(x,y)+o)];
  const GL={ '0':[[0,0,0,1],[0,1,.55,1],[.55,1,.55,0],[.55,0,0,0]],'2':[[0,1,.55,1],[.55,1,.55,.5],[.55,.5,0,.5],[0,.5,0,0],[0,0,.55,0]],'3':[[0,1,.55,1],[.55,1,.55,0],[.55,0,0,0],[.1,.5,.55,.5]],'7':[[0,1,.55,1],[.55,1,.25,0]],'-':[[.05,.5,.5,.5]],'5':[[.55,1,0,1],[0,1,0,.5],[0,.5,.55,.5],[.55,.5,.55,0],[.55,0,0,0]],
    a:[[.05,.72,.95,.72],[.95,.72,.86,.05],[.86,.05,.66,.12],[.46,1,.40,.55],[.40,.55,.06,0]], b:[[.15,.92,.85,.92],[.05,.55,.95,.55],[.43,.92,.43,.12],[.43,.12,.9,.10]], c:[[.84,1,.55,.40],[.55,.40,.08,0],[.2,.72,.9,.16]] };
  const write=(s,chars,x,y,h,w,adv,m)=>chars.forEach((c,i)=>GL[c].forEach(q=>{ const n=chars.length, f=(u,v)=>{ const ox=i*adv+u*h; return on(s>0?x+ox:x+n*adv-ox,y+v*h,s,.012); }; rod(f(q[0],q[1]),f(q[2],q[3]),w/2,m,hull,4); }));
  both(s=>{ write(s,['a','b','c'],5.55,1.50,.36,.05,.44,blueD); write(s,['3','-','2','0','7','5'],-5.6,1.50,.26,.04,.26,blueD);
    [-7.6,-5.8,-3.9,-2.0,-.1,1.8,3.7].forEach((x,i)=>{ const p=on(x,2.19,s,0); BZ(s,x-.16,x+.16,p[1]-.045,p[1]+.045,Math.abs(p[2])-.03,Math.abs(p[2])+.008,black,hull,0); const q=on(x+.05,1.86,s,.004), r=on(x+.05,1.62-rnd()*.12,s,.004); rod(q,r,.018,rust,hull,4); });
    // cylinder fenders on short lines
    [-6.4,-3.2,.6].forEach((x,i)=>{ const p=on(x,1.72,s,.16); add(cyl(.11,.11,.5,14),i===1?orange:foam,p[0],p[1],p[2],hull); both(k=>add(new THREE.SphereGeometry(.11,12,8),i===1?orange:foam,p[0],p[1]+k*.25,p[2],hull)); rod([p[0],p[1]+.3,p[2]],on(x,RAIL+.06,s,.03),.012,rope,hull,5); });
    // bulwark stays, mooring bitts
    for(let i=0;i<21;i++){ const x=-8.6+i*.78, z=hw(x,DK)-.08; if(z<.5) continue; extrude([[x-.018,dy(x)-.02],[x+.018,dy(x)-.02],[x+.018,ry(x)-.03],[x-.018,ry(x)-.03]],.11,white,s*(z-.02),hull,0); }
    [-8.4,-.8,5.0].forEach(x=>{ const z=hw(x,DK)-.30, y=dy(x); BZ(s,x-.22,x+.22,y-.02,y+.04,z-.09,z+.09,alu,hull,0); both(d=>{ add(cyl(.045,.045,.30,12),alu,x+d*.11,y+.16,s*z,hull); add(cyl(.062,.062,.03,12),alu,x+d*.11,y+.31,s*z,hull); }); });
    // bow rail
    const top=[],mid=[]; [3.9,4.9,5.8,6.7,7.5,8.2,8.8,9.25].forEach(x=>{ const y=ry(x)+.05, z=s*Math.max(.12,hw(x,RAIL)-.04); rod([x,y,z],[x-.03,y+.46,z],.017,alu,hull,6); top.push([x-.03,y+.46,z]); mid.push([x-.015,y+.24,z]); }); chain(top,.02,alu,hull); chain(mid,.012,alu,hull); if(s>0) rod(top[7],[top[7][0],top[7][1],-top[7][2]],.02,alu,hull);
  });
  // non-slip strips on the deck
  for(let i=-6;i<=6;i++){ const z=i*.30; for(let x=-.9;x<4.6;x+=1.4) if(Math.abs(z)<hw(x+1.4,DK)-.2) slab([[x,dy(x)+.004,z-.012],[x+1.33,dy(x+1.33)+.004,z-.012],[x+1.33,dy(x+1.33)+.004,z+.012],[x,dy(x)+.004,z+.012]],.007,deckD,hull); }

  // ---------- raised foredeck, anchor on a bow roller, capstan ----------
  const FX=5.6, yF=x=>ry(x)-.16;
  { const o=[], n=12; for(let i=0;i<n;i++){ const a=lerp(FX,9.5,i/n), b=lerp(FX,9.5,(i+1)/n), za=Math.max(.03,hw(a,RAIL)-.08), zb=Math.max(.03,hw(b,RAIL)-.08); Q(o,[a,yF(a),za],[b,yF(b),zb],[b,yF(b),-zb],[a,yF(a),-za]); }
    const z=hw(FX,DK)-.06; Q(o,[FX,dy(FX)-.05,-z],[FX,dy(FX)-.05,z],[FX,yF(FX),z],[FX,yF(FX),-z]); add(geo(o),deckM,0,0,0,hull); B(FX-.04,FX+.02,dy(FX),yF(FX)+.03,-z+.02,z-.02,white,hull,0); B(FX-.07,FX-.03,dy(FX)+.05,yF(FX)-.06,-.30,.30,blue,hull,.01); B(FX-.09,FX-.06,dy(FX)+.28,dy(FX)+.32,.16,.24,steel,hull,0);
    B(9.0,10.05,yF(9.4)+.10,yF(9.4)+.17,-.11,.11,alu,hull,.01); both(s=>B(9.55,10.12,yF(9.4)+.10,yF(9.4)+.32,s*.11-.012,s*.11+.012,alu,hull,0)); zc(.07,.2,9.98,yF(9.4)+.20,0,black,hull,14);
    const ay=yF(9.4)+.30; rod([8.7,ay-.03,0],[10.1,ay,0],.032,steel,hull,8); both(s=>{ const f=slab([[10.10,ay+.03,s*.02],[9.62,ay-.02,s*.26],[9.80,ay-.02,s*.10]],.018,steel,hull); }); zc(.028,.5,9.98,ay-.0,0,steel,hull,8);
    const cx=7.25, y=yF(7.25); B(cx-.24,cx+.24,y-.06,y+.16,-.22,.22,blue,hull,.02); add(cyl(.10,.13,.30,16),alu,cx,y+.30,0,hull); add(cyl(.15,.15,.04,16),alu,cx,y+.46,0,hull); chain([[cx+.1,y+.30,0],[8.0,yF(8.0)+.06,0],[8.75,ay-.03,0]],.02,rope,hull,5);
    for(let i=0;i<4;i++){ const t=add(new THREE.TorusGeometry(.22-i*.02,.026,6,18),i%2?ropeB:rope,6.35,yF(6.35)+.02+i*.045,.75,hull); t.rotation.x=PI/2; } for(let i=0;i<3;i++){ const t=add(new THREE.TorusGeometry(.20-i*.02,.026,6,18),rope,6.3,yF(6.3)+.02+i*.045,-.78,hull); t.rotation.x=PI/2; }
    B(6.55,7.0,yF(6.8)-.05,yF(6.8)+.10,.22,.70,team,hull,.02); both(k=>{ const y2=yF(8.1); add(cyl(.05,.05,.26,12),alu,8.1,y2+.12,k*.28,hull); add(cyl(.066,.066,.03,12),alu,8.1,y2+.26,k*.28,hull); }); }

  // ---------- fish hatches, sorting table, crates, line hauler ----------
  const h1=group(-.05,2.13,0,hull); h1.name='hatch_1';
  const h2=group(1.75,2.18,0,hull); h2.name='hatch_2';
  const h3=group(3.45,2.33,0,hull); h3.name='hatch_3';
  [[-.05,2.13,h1,.72,.85],[1.75,2.18,h2,.72,.85],[3.45,2.33,h3,.55,.75]].forEach(([x,y,g,a,b],n)=>{ B(x-a,x+a,y-.15,y+.24,-b,b,white,hull,.02); add(box(2*a+.10,.08,2*b+.10,.02),n===1?tarp:cream,0,.27,0,g); [-1,1].forEach(i=>add(box(.04,.03,2*b,0),n===1?blueD:grey,i*a*.5,.32,0,g)); both(s=>add(box(.13,.05,.04,0),steel,0,.33,s*b*.72,g)); });
  const hauler=group(3.0,3.15,1.72,hull); hauler.name='hauler';                                  // V-drum line hauler on the starboard rail
  { add(box(.36,.08,.36,.01),alu,0,-.42,-.12,hauler); add(cyl(.10,.13,.42,14),blue,0,-.20,-.12,hauler); add(box(.30,.34,.24,.03),blue,0,.12,-.12,hauler); const d=(r1,r2,l,z,m)=>{ const c=add(cyl(r1,r2,l,22),m,0,.16,z,hauler); c.rotation.x=PI/2; }; d(.27,.10,.10,.10,alu); d(.10,.27,.10,.20,alu); d(.045,.045,.36,.10,steel); d(.09,.09,.04,.27,black); rod([.05,.30,-.1],[.32,.52,.05],.022,alu,hauler,8); { const c=add(cyl(.06,.06,.12,14),black,.33,.53,.10,hauler); c.rotation.x=PI/2; } rod([0,-.3,-.2],[-.35,-.78,-.4],.016,black,hauler,6); both(k=>rod([k*.14,-.44,-.12],[k*.14,-1.0,-.18],.035,alu,hauler,8)); }
  B(2.2,2.95,dy(2.5)+.55,dy(2.5)+.60,1.0,1.55,alu,hull,.01); both(a=>both(b=>rod([2.57+a*.33,dy(2.5)-.02,1.27+b*.24],[2.57+a*.33,dy(2.5)+.56,1.27+b*.24],.018,alu,hull,6)));          // baiting table
  const fishG=new THREE.SphereGeometry(1,7,5);
  [[.75,1.55,3,crateB],[.75,-1.60,3,crateB],[-.62,1.60,2,crateG],[-.0,1.60,2,crateB],[2.6,-1.55,2,crateG]].forEach(([x,z,n,m])=>{ const y0=dy(x); for(let k=0;k<n;k++){ const y=y0+k*.23; B(x-.28,x+.28,y,y+.035,z-.18,z+.18,m,hull,0); both(d=>{ B(x-.28,x+.28,y,y+.21,z+d*.17-.013,z+d*.17+.013,m,hull,0); B(x+d*.27-.013,x+d*.27+.013,y,y+.21,z-.18,z+.18,m,hull,0); }); }
    const y=y0+n*.23-.045; B(x-.26,x+.26,y-.12,y-.03,z-.16,z+.16,foam,hull,0); for(let i=0;i<6;i++){ const f=add(fishG,fishA,x-.15+rnd()*.30,y-.01,z-.07+rnd()*.14,hull); f.scale.set(.13,.032,.045); f.rotation.y=rnd()*3; } });

  // ---------- deckhouse and wheelhouse ----------
  const D0=2.06, D1=3.05, D2=4.95, XA=-6.3, XF=-1.15;
  B(XA,XF,D0,D1,-1.38,1.38,white,house,.05); B(XA-.02,XF+.02,D0,D0+.20,-1.395,1.395,blue,house,.01); B(XA-.06,XF+.08,D1-.02,D1+.05,-1.46,1.46,cream,house,.02); B(XA-.07,XF+.09,D1-.0,D1+.03,-1.47,1.47,blue,house,0);
  both(s=>{ [-5.6,-4.7].forEach(x=>{ add(new THREE.TorusGeometry(.14,.022,6,18),alu,x,2.68,s*1.385,house); zc(.135,.03,x,2.68,s*1.38,glass,house,18); }); BZ(s,-2.55,-1.55,2.52,2.84,1.37,1.39,black,house,0); BZ(s,-2.5,-1.6,2.56,2.80,1.375,1.40,glass,house,0); });
  [-.75,.75].forEach(z=>{ B(XF-.01,XF+.015,2.50,2.84,z-.36,z+.36,black,house,0); B(XF,XF+.025,2.54,2.80,z-.32,z+.32,glass,house,0); });
  // wheelhouse: raked front, big windows, roof with a visor
  extrude([[-4.55,D1],[-1.75,D1],[-1.72,D1+.72],[-1.95,D2],[-4.55,D2]],2.36,white,0,house,.05); extrude([[-4.85,D2-.03],[-1.45,D2-.03],[-1.42,D2+.06],[-1.6,D2+.11],[-4.85,D2+.12]],2.74,cream,0,house,.02); B(-4.6,-2.1,D2+.10,D2+.145,-1.08,1.08,team,house,.015); extrude([[-4.86,D2-.0],[-1.43,D2-.0],[-1.41,D2+.05],[-4.86,D2+.05]],2.76,blue,0,house,0);
  { const a=D1+.80, b=D2-.12, xf=y=>-1.72-.23*(y-D1-.72)/(D2-D1-.72); slab([[xf(a)+.060,a,-1.10],[xf(a)+.060,a,1.10],[xf(b)+.060,b,1.10],[xf(b)+.060,b,-1.10]],.015,black,house); [-.73,0,.73].forEach((z,i)=>{ slab([[xf(a+.04)+.078,a+.04,z-.33],[xf(a+.04)+.078,a+.04,z+.33],[xf(b-.04)+.078,b-.04,z+.33],[xf(b-.04)+.078,b-.04,z-.33]],.014,glass,house); if(i!==1) rod([xf(a)+.105,a+.02,z-.05],[xf(a+.5)+.105,a+.5,z+.12],.009,black,house,4); });
  }
  both(s=>{ BZ(s,-3.05,-1.98,D1+.82,D2-.16,1.17,1.192,black,house,0); [[-3.01,-2.54],[-2.49,-2.03]].forEach(q=>BZ(s,q[0],q[1],D1+.86,D2-.20,1.175,1.20,glass,house,0)); BZ(s,-4.05,-3.30,D1+.05,D2-.14,1.17,1.215,cream,house,.01); BZ(s,-3.92,-3.43,D1+.90,D2-.28,1.205,1.225,glass,house,0); BZ(s,-3.40,-3.34,D1+.72,D1+.86,1.21,1.26,steel,house,0); BZ(s,-3.25,-1.80,D1+.42,D1+.56,1.17,1.195,blue,house,0);
    BZ(s,-2.45,-2.05,D2+.10,D2+.28,1.18,1.23,black,house,0); add(cyl(.05,.05,.12,12),s>0?greenL:redL,-2.25,D2+.19,s*1.275,house); BZ(s,-2.33,-2.17,D2+.10,D2+.13,1.2,1.33,steel,house,0);
    // handrail on the side deck, life ring
    chain([[-5.9,D1+.05,s*1.40],[-5.9,D1+.55,s*1.40],[-4.65,D1+.55,s*1.40],[-4.65,D1+.05,s*1.40]],.016,alu,house); rod([-4.4,4.55,s*1.23],[-1.9,4.55,s*1.215],.012,alu,house,5); });
  { const t=add(new THREE.TorusGeometry(.21,.055,8,20),orange,-5.25,D1+.33,1.44,house); for(let i=0;i<4;i++){ const a=i*PI/2+PI/4, m=add(box(.08,.12,.13,0),foam,-5.25+Math.cos(a)*.21,D1+.33+Math.sin(a)*.21,1.44,house); m.rotation.z=a; } }
  // engine casing, exhaust, liferaft canister, vents, gas bottles
  B(-6.1,-4.75,D1+.03,D1+.62,-.80,.80,white,house,.04); B(-6.05,-5.0,D1+.60,D1+.66,-.70,.70,cream,house,.02); both(s=>{ for(let i=0;i<5;i++) BZ(s,-5.95,-5.35,D1+.16+i*.08,D1+.195+i*.08,.79,.81,black,house,0); }); rod([-5.65,D1+.6,-.45],[-5.65,D1+2.0,-.45],.09,alu,house,16); rod([-5.65,D1+1.95,-.45],[-5.82,D1+2.25,-.45],.085,black,house,14); [.95,1.55].forEach(h=>add(cyl(.105,.105,.04,16),steel,-5.65,D1+h,-.45,house));
  { const c=add(cyl(.21,.21,.72,18),foam,-5.5,D1+.90,.32,house); c.rotation.z=PI/2; [-5.72,-5.28].forEach(x=>{ add(cyl(.216,.216,.03,18),black,x,D1+.90,.32,house).rotation.z=PI/2; B(x-.025,x+.025,D1+.63,D1+.75,.12,.52,steel,house,0); }); }
  both(s=>{ const x=-4.95; rod([x,D1+.03,s*1.12],[x,D1+.50,s*1.12],.07,alu,house,12); const c=add(cyl(.11,.13,.14,14),alu,x,D1+.54,s*1.12,house); });
  // roof mast: radar, aerials, horn, searchlight, satellite domes
  { const x=-3.9,y=D2+.10; both(s=>{ rod([x-.25,y,s*.36],[x,y+1.55,s*.10],.032,alu,house,8); rod([x+.35,y,s*.36],[x+.05,y+1.55,s*.10],.032,alu,house,8); }); [.5,1.0].forEach(h=>{ const k=h/1.55,z=.36-.26*k; both(e=>rod([x+(e<0?-.25*(1-k):.35*(1-k)+.05*k),y+h,-z],[x+(e<0?-.25*(1-k):.35*(1-k)+.05*k),y+h,z],.016,alu,house,6)); });
    B(x-.18,x+.50,y+1.0,y+1.035,-.22,.22,alu,house,0); add(cyl(.13,.15,.15,16),foam,x+.28,y+1.11,0,house); rod([x,y+1.5,0],[x,y+2.75,0],.032,alu,house,8,.02); rod([x,y+2.0,-.75],[x,y+2.0,.75],.018,alu,house,6); both(s=>{ rod([x,y+2.0,s*.72],[x,y+3.1,s*.72],.009,black,house,4); add(cyl(.045,.045,.09,10),bulb,x,y+1.94,s*.38,house); rod([-4.7,D2+.08,s*1.2],[-4.78,D2+2.5,s*1.24],.010,black,house,4); add(cyl(.025,.035,.10,8),grey,-4.7,D2+.15,s*1.2,house); }); add(cyl(.045,.045,.10,10),redL,x,y+2.80,0,house); add(cyl(.045,.045,.10,10),bulb,x+.05,y+2.4,0,house);
    [[-2.6,.75,.17],[-3.0,-.72,.13]].forEach(([a,z,r])=>{ add(cyl(r*.7,r*.8,.10,14),grey,a,D2+.18,z,house); add(new THREE.SphereGeometry(r,16,10),foam,a,D2+.24+r*.6,z,house); });
    { const h=add(cyl(.075,.025,.30,14),mats.brass,-1.75,D2+.24,.15,house); h.rotation.z=-PI/2; B(-1.86,-1.80,D2+.09,D2+.23,.12,.18,steel,house,0); }
    rod([-1.85,D2+.09,-.55],[-1.85,D2+.32,-.55],.026,steel,house,8); { const l=add(cyl(.12,.12,.18,16),grey,-1.85,D2+.42,-.55,house); l.rotation.z=PI/2; add(cyl(.105,.105,.02,16),bulb,-1.75,D2+.42,-.55,house).rotation.z=PI/2; }
    both(s=>{ B(-1.58,-1.44,D2+.08,D2+.20,s*.95-.12,s*.95+.12,black,house,.01); B(-1.45,-1.43,D2+.10,D2+.18,s*.95-.10,s*.95+.10,bulb,house,0); }); }
  const rd=group(-3.62,6.26,0,house); rd.name='radar_1'; add(box(.10,.08,1.05,.02),foam,0,0,0,rd); add(box(.015,.04,.96,0),blue,.055,0,0,rd);

  // ---------- after deck: awning on a tube frame, stern mast with the steadying sail ----------
  { const y=4.35; both(s=>{ [-8.4,-6.55].forEach(x=>rod([x,dy(x)-.03,s*1.55],[x,y,s*1.40],.025,alu,house,8)); rod([-8.4,y,s*1.40],[-4.85,y+.02,s*1.32],.022,alu,house,6); rod([-8.4,3.35,s*1.49],[-6.55,3.35,s*1.49],.016,alu,house,6); }); const o=[], n=8, f=t=>[1.42*Math.cos(t),y+.03+.16*Math.sin(t)]; for(let i=0;i<n;i++){ const a=f(PI*i/n), b=f(PI*(i+1)/n); Q(o,[-8.45,a[1],a[0]],[-6.35,a[1],a[0]],[-6.35,b[1],b[0]],[-8.45,b[1],b[0]]); Q(o,[-8.45,b[1]-.025,b[0]],[-6.35,b[1]-.025,b[0]],[-6.35,a[1]-.025,a[0]],[-8.45,a[1]-.025,a[0]]); } add(geo(o),tarp,0,0,0,house); [-8.42,-7.4,-6.38].forEach(x=>{ const p=[]; for(let i=0;i<=n;i++){ const q=f(PI*i/n); p.push([x,q[1]-.02,q[0]]); } chain(p,.016,alu,house,5); }); }
  B(-7.35,-6.75,dy(-7)-.02,dy(-7)+.62,-1.35,-.65,cream,house,.04); B(-7.37,-6.73,dy(-7)+.58,dy(-7)+.68,-1.37,-.63,blue,house,.02);                      // ice box
  const sail=group(-8.72,2.2,0,hull); sail.name='sail';
  { rod([0,-.1,0],[-.10,6.3,0],.062,alu,sail,14,.035); add(cyl(.10,.12,.16,14),alu,0,-.02,0,sail); both(s=>{ const p=(x,y)=>[-.03+x,y,s*(.05+Math.abs(x)*.30)], lx=y=>-.016*y;                                              // two leaves set in a shallow V
      const T0=6.0, B0=2.35, leaf=(y0,y1,m)=>{ const w=y=>lerp(1.62,.42,(y-B0)/(T0-B0)); slab([p(lx(y0)-.05,y0),p(lx(y0)-w(y0),y0+.10*(1-(y0-B0)/4)),p(lx(y1)-w(y1),y1+.10*(1-(y1-B0)/4)),p(lx(y1)-.05,y1)],.012,m,sail); }; leaf(B0,2.95,sailM); leaf(2.95,3.55,team); leaf(3.55,4.4,sailM); leaf(4.4,5.2,sailM); leaf(5.2,T0,sailM);
      rod(p(0,B0-.06),p(-1.72,B0+.04),.026,alu,sail,8); [3.55,4.4,5.2].forEach(y=>{ const w=lerp(1.62,.42,(y-B0)/(T0-B0)); rod(p(-.05,y),p(-w-.06,y+.09*(1-(y-B0)/4)),.012,cream,sail,5); }); rod(p(-1.68,B0+.05),[-.10,6.2,0],.009,black,sail,4); for(let i=0;i<8;i++) add(new THREE.TorusGeometry(.055,.009,5,12),rope,-.016*(B0+.2+i*.45),B0+.2+i*.45,0,sail).rotation.x=PI/2; rod(p(-1.6,B0+.02),[.30,.55,s*1.45],.009,rope,sail,4); }); rod([-.09,6.15,0],[1.5,2.55,0],.010,black,sail,4); add(cyl(.04,.04,.09,10),bulb,-.10,6.34,0,sail); }

  // ---------- foremast with a short derrick and work lights ----------
  const mx=4.55, my=dy(4.55);
  rod([mx,my-.05,0],[mx-.12,7.3,0],.075,alu,hull,14,.045); both(s=>rod([mx-.75,my-.03,s*.95],[mx-.06,5.35,0],.030,alu,hull,8)); rod([mx-.09,6.35,-.62],[mx-.09,6.35,.62],.024,alu,hull,8); both(s=>{ B(mx-.20,mx-.06,6.18,6.34,s*.5-.13,s*.5+.13,black,hull,.01); B(mx-.215,mx-.195,6.20,6.32,s*.5-.11,s*.5+.11,bulb,hull,0); }); add(cyl(.045,.045,.10,10),bulb,mx-.12,7.35,0,hull);
  { const a=[mx-.12,my+.75,0], b=[2.35,5.75,0]; rod(a,b,.045,white,hull,12,.032); rod([mx-.11,6.95,0],b,.010,black,hull,4); rod(b,[2.35,4.35,0],.009,black,hull,4); B(2.30,2.40,4.15,4.36,-.04,.04,yellow,hull,.008); const t=add(new THREE.TorusGeometry(.055,.014,6,12,4.4),steel,2.35,4.10,0,hull); t.rotation.z=2.6; for(let i=0;i<6;i++) B(mx-.17,mx-.08,my+.45+i*.38,my+.475+i*.38,-.12,.12,alu,hull,0); }
  rod([mx-.12,7.2,0],[9.2,ry(9.2)+.50,0],.009,black,hull,4); rod([mx-.12,7.2,0],[-3.9,D2+2.7,0],.009,black,hull,4);
  // stowed marker poles with flags along the port rail
  for(let i=0;i<4;i++){ const z=-1.62-i*.05; rod([-.9,dy(-.9)+.62+i*.05,z],[3.9,3.35+i*.07,z+.06],.014,i%2?orange:cream,hull,5); } [.4,2.9].forEach(x=>{ const y=dy(x); rod([x,y-.02,-1.70],[x,y+.80,-1.70],.018,alu,hull,6); });

  // ---------- the net: a heap on the port foredeck and one aft, floats, coiled longline tubs ----------
  { const fishG2=new THREE.IcosahedronGeometry(1,6), p=fishG2.attributes.position; for(let i=0;i<p.count;i++){ const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.05*Math.sin(x*9+z*4)+.05*Math.sin(y*8+x*5)+.022*Math.sin(x*31+y*17)*Math.sin(z*29-y*13); p.setXYZ(i,x*k,y*k,z*k); } fishG2.computeVertexNormals();
    const lump=(x,y,z,a,b,c,m)=>{ const o=add(fishG2,m,x,y,z,net); o.scale.set(a,b,c); o.rotation.y=rnd()*3; }, fl=new THREE.SphereGeometry(.085,10,7), bd=dy(4.3);
    [[4.75,.18,-1.0,.48,.34,.36],[4.35,.15,-1.15,.45,.28,.33],[4.95,.22,1.0,.42,.36,.34],[4.55,.16,1.15,.36,.26,.30]].forEach(([x,y,z,a,b,c],i)=>lump(x,bd+y,z,a,b,c,i%2?netB:netG)); [[-8.1,.26,.45,.42,.36,.62],[-7.75,.24,-.15,.45,.32,.48]].forEach(([x,y,z,a,b,c],i)=>lump(x,dy(-8)+y,z,a,b,c,i?netG:netB));
    [[4.65,-1.05],[4.85,1.03]].forEach(([x,z])=>{ for(let i=0;i<11;i++){ const a=i*.9, r=.14+.02*i; add(fl,i%4===2?yellow:orange,x+Math.cos(a)*r,bd+.50-.022*i,z+Math.sin(a)*r,net); } for(let i=0;i<2;i++){ const t=add(new THREE.TorusGeometry(.30+i*.05,.014,5,22),rope,x,bd+.40-i*.09,z,net); t.rotation.x=PI/2+.12; } });
    for(let i=0;i<10;i++) add(fl,i%4===1?yellow:orange,-8.05+.12*Math.sin(i*2),dy(-8)+.60-.10*Math.abs(i/9-.45),-.15+i*.12,net);
    [[-.72,-1.62],[-.15,-1.62]].forEach(([x,z],k)=>{ const y=dy(x); add(cyl(.25,.20,.30,20),k?crateB:orange,x,y+.15,z,net); add(cyl(.225,.225,.02,20),black,x,y+.295,z,net); for(let i=0;i<4;i++){ const t=add(new THREE.TorusGeometry(.19-i*.035,.022,5,20),ropeB,x,y+.31+i*.012,z,net); t.rotation.x=PI/2; } });
    [[-6.75,1.05],[-6.45,1.12]].forEach(([x,z],i)=>{ const y=dy(x); add(new THREE.SphereGeometry(.23,16,12),i?orange:yellow,x,y+.21,z+i*.0,net); add(cyl(.05,.06,.10,10),black,x,y+.46,z,net); }); }
  // fuse a group's small repeated parts into one mesh per material
  function fuse(g,skip=()=>false){ g.updateMatrixWorld(true); const inv=g.matrixWorld.clone().invert(), by=new Map(), kill=[]; g.children.slice().forEach(m=>{ if(!m.isMesh||skip(m)) return; const q=(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,m.matrixWorld)), a=q.attributes.position.array; if(!by.has(m.material)) by.set(m.material,[]); by.get(m.material).push(a); kill.push(m); });
    kill.forEach(m=>g.remove(m)); by.forEach((l,mat)=>{ const pos=[]; l.forEach(a=>{ for(let i=0;i<a.length;i++) pos.push(a[i]); }); add(geo(pos),mat,0,0,0,g); }); }
  fuse(net);
}});
