// Maritime militia trawler, 55 m: steel hull with heavy rub rails, high flared bow, tall house forward of midships,
// rows of lamp booms folded upright along the working deck, two water cannons on the wheelhouse roof.
// WATER CANNON NOZZLES (x, y, z) from the model origin (keel y = 0): (15.6, 17.75, +-2.35)
registerVehicle({ id:'cn-militia', name:'Militia Trawler', nation:'China', role:'Reinforced steel trawler, blocks and rams, two water cannons', naval:true, draft:3.6,
build(K){
  const { THREE, root, mats, M, paint, add, box, cyl, extrude, plate, group } = K, PI = Math.PI;
  const team=mats.team, steel=mats.steel, glass=mats.glass, hullM=paint(0xb9bfb4), hullD=paint(0x3a4440), bottom=paint(0x74382a), white=paint(0xe2e1d8), cream=paint(0xc6ccbc), green=paint(0x9fb8a2), greenD=paint(0x6f8c78), deckM=paint(0x6d8574), deckR=paint(0x74483a), grey=paint(0x8d9593),
    black=M(0x17181a), rail=M(0x2a2c2b,{roughness:.9}), rust=M(0x8a4a26), rustD=M(0x64331a), orange=M(0xc8662f), yellow=M(0xb99a45), rope=M(0xb3a27a), netB=M(0x3c5148), netG=M(0x33564a), bulb=M(0xe6e2d2,{roughness:.25}), redL=M(0xc0281d), greenL=M(0x23904a), foam=M(0xe3e0d6);
  let sd=23; const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const lerp=(a,b,t)=>a+(b-a)*t, cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), both=f=>[1,-1].forEach(f), V=p=>new THREE.Vector3(...p);
  const marks=group(0,0,0), hull=group(0,0,0), house=group(0,0,0), booms=group(0,0,0), fit=group(0,0,0); hull.name='hull'; house.name='house';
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
  const xs=y=>ramp(y,[[0,-20],[1.6,-22],[3.0,-26.2],[4.2,-27],[7.4,-27.4]]), xb=y=>ramp(y,[[0,19.5],[1.4,21.6],[3.6,22.6],[5.6,24.9],[7.4,27.2]]);
  const sheer=(x,y)=>{ const k=cl((y-3.6)/2); return k*(3.7*Math.pow(cl((x-3)/24),1.75)+.5*Math.pow(cl((-x-12)/15),1.6)); };
  const W=(t,y)=>{ const base=4.35*ramp(y,[[0,.12],[.6,.45],[1.5,.78],[2.6,.94],[3.6,.98],[5.6,1],[7.4,1.02]]), ts=ramp(y,[[0,.36],[3,.24],[7.4,.12]]), e=ramp(y,[[0,.05],[2,.14],[3,.6],[4.2,.86],[7.4,.92]]), tb=ramp(y,[[0,.42],[3.6,.6],[5.6,.66],[7.4,.7]]), p=ramp(y,[[0,1.35],[3.6,1.7],[5.6,2.0],[7.4,2.3]]);
    const a=cl((ts-t)/ts), u=cl((t-tb)/(1-tb)); return base*(1-(1-e)*a*a)*(1-Math.pow(u,p)); };
  const hw=(x,y)=>Math.max(0,W(cl((x-xs(y))/(xb(y)-xs(y))),y));
  const NS=44, SS=[]; for(let i=0;i<=NS;i++) SS.push(.5-.5*Math.cos(PI*Math.pow(i/NS,.92)));
  const hp=(s,y,d,o=0)=>{ const x=lerp(xs(y),xb(y),s); return [x,y+sheer(x,y),d*Math.max(.02,hw(x,y)+o)]; };
  function band(y0,y1,mat,{off=0,th=0,s0=0,s1=1}={}){ const o=[], S=SS.map(q=>lerp(s0,s1,q)), P=(s,y,d,e=0)=>hp(s,y,d,off-e);
    for(let i=0;i<NS;i++) both(d=>{ const [a,b]=d>0?[S[i],S[i+1]]:[S[i+1],S[i]]; Q(o,P(a,y0,d),P(b,y0,d),P(b,y1,d),P(a,y1,d)); if(th||off>0){ const t=th||off+.03; Q(o,P(a,y1,d),P(b,y1,d),P(b,y1,d,t),P(a,y1,d,t)); if(th) Q(o,P(b,y0,d,t),P(a,y0,d,t),P(a,y1,d,t),P(b,y1,d,t)); else Q(o,P(a,y0,d,t),P(b,y0,d,t),P(b,y0,d),P(a,y0,d)); } });
    if(s0===0){ const a=P(0,y0,-1),b=P(0,y0,1),c=P(0,y1,1),e=P(0,y1,-1); Q(o,a,b,c,e); if(th){ const k=q=>[q[0]+th,q[1],q[2]]; Q(o,k(b),k(a),k(e),k(c)); Q(o,e,c,k(c),k(e)); } }
    { const a=P(s1,y0,1),b=P(s1,y0,-1),c=P(s1,y1,-1),e=P(s1,y1,1); Q(o,a,b,c,e); } return add(geo(o),mat,0,0,0,hull); }
  const DK=5.6, RAIL=6.75;
  { const L=[0,.6,1.5,2.6,3.6,4.25]; for(let i=1;i<L.length;i++) band(L[i-1],L[i],bottom); }
  band(4.25,DK,hullM); band(DK,6.3,hullM,{th:.12}); band(6.3,6.5,team,{th:.12,off:.006}); band(6.5,RAIL,green,{th:.12}); band(RAIL,RAIL+.12,hullD,{off:.08,th:.32}); band(4.2,4.27,white,{off:.02});
  // reinforced rub rails: three heavy half-round belts with a doubled strake between them
  [[5.45,5.75,.26],[4.75,4.98,.2],[4.3,4.5,.16]].forEach(([a,b,o])=>band(a,b,rail,{off:o})); band(4.98,5.45,hullD,{off:.05});
  { const o=[],oD=[]; for(let i=0;i<NS;i++){ const a=SS[i],b=SS[i+1]; Q(o,hp(a,0,-1),hp(b,0,-1),hp(b,0,1),hp(a,0,1)); Q(oD,hp(a,DK,1,-.05),hp(b,DK,1,-.05),hp(b,DK,-1,-.05),hp(a,DK,-1,-.05)); } add(geo(o),bottom,0,0,0,hull); add(geo(oD),deckM,0,0,0,hull); }
  const dy=x=>DK+sheer(x,DK), ry=x=>RAIL+sheer(x,RAIL), on=(x,y,s,o=0)=>[x,y+sheer(x,y),s*(hw(x,y)+o)];
  // transom plate with the belts carried round, name-free, two scuppers
  { const q=(y,z,o=.05)=>[xs(y)-o,y+sheer(-27,y),z], w=y=>hw(xs(y)+.02,y)+.02, pl=(a,b,m,o,e=0)=>slab([q(a,-w(a)-e,o),q(a,w(a)+e,o),q(b,w(b)+e,o),q(b,-w(b)-e,o)],.03,m,hull); pl(4.27,6.3,hullM,.05); pl(5.45,5.75,rail,.2,.2); pl(4.75,4.98,rail,.16,.16); pl(4.98,5.45,hullD,.07,.03); both(d=>B(-27.42,-27.2,6.0,6.2,d*2-.4,d*2+.4,black,hull,0)); }
  // stem bar doubled for ramming, keel, skeg, rudder, propeller
  chain([[19.6,.1,0],[21.6,1.4,0],[22.65,3.6,0],[24.95,5.6+sheer(24.9,5.6),0],[26.3,6.6+sheer(26.3,6.6),0]],.22,rail,hull,8); B(-20,19.6,-.0,.4,-.16,.16,bottom,hull,.02); B(-25.4,-23.4,.5,3.6,-.12,.12,bottom,hull,.04); B(-24.6,-19,.1,.42,-.14,.14,bottom,hull,.02); add(cyl(.3,.55,2.2,12),bottom,-20.6,1.75,0,hull).rotation.z=PI/2;
  { const g=group(-22.0,1.75,0,hull); const h=add(cyl(.12,.3,.7,12),mats.brass,-.1,0,0,g); h.rotation.z=PI/2; for(let i=0;i<4;i++){ const q=group(0,0,0,g); q.rotation.x=i*PI/2+.4; add(box(.08,1.15,.75,.02),mats.brass,0,.75,0,q).rotation.y=.6; } }
  const patch=(s,x,y1,y0,w,m,k=.6,o=.012)=>slab([on(x-w,y1,s,o),on(x+w,y1,s,o),on(x+w*k,y0,s,o),on(x-w*k,y0,s,o)],.006,m,hull);
  const GL={ '0':[[0,0,0,1],[0,1,.55,1],[.55,1,.55,0],[.55,0,0,0]],'1':[[.3,0,.3,1]],'2':[[0,1,.55,1],[.55,1,.55,.5],[.55,.5,0,.5],[0,.5,0,0],[0,0,.55,0]],'6':[[.55,1,0,1],[0,1,0,0],[0,0,.55,0],[.55,0,.55,.5],[.55,.5,0,.5]],'8':[[0,0,0,1],[0,1,.55,1],[.55,1,.55,0],[.55,0,0,0],[0,.5,.55,.5]],
    yu:[[.06,.95,.18,.84],[0,.68,.13,.58],[.02,.1,.2,.42],[.52,1,.3,.72],[.5,.9,.78,.9],[.78,.9,.68,.74],[.36,.72,.94,.72],[.36,.72,.36,.26],[.94,.72,.94,.26],[.36,.49,.94,.49],[.36,.26,.94,.26],[.65,.72,.65,.26],[.26,.08,1,.08]] };
  function write(s,chars,x,y,h,w,adv){ const n=chars.length; chars.forEach((c,i)=>GL[c].forEach(q=>{ const f=(u,v)=>{ const ox=i*adv+u*h; return on(s>0?x+ox:x+n*adv-ox,y+v*h,s,.06); }; rod(f(q[0],q[1]),f(q[2],q[3]),w/2,hullD,marks,4); })); }
  both(s=>{ write(s,['0','8','1','2','6'],16.2,5.84,.44,.075,.5);
    // upright fender frames between the belts, tyres amidships, scuppers with rust
    for(let i=0;i<21;i++){ const x=-25.4+i*2.1, a=on(x,4.4,s,.16), b=on(x,5.6,s,.24); rod(a,b,.09,rail,hull,6); }
    [-22.5,-19,-15.5,-12,-8.5,-5,-1.5,2,5.5].forEach(x=>{ const p=on(x,4.95,s,.34); add(new THREE.TorusGeometry(.5,.2,8,20),black,p[0],p[1],p[2],hull); both(d=>rod([x+d*.2,p[1]+.55,p[2]],on(x+d*.2,RAIL,s,.12),.03,rope,hull,5)); });
    for(let i=0;i<13;i++){ const x=-25+i*2.9, p=on(x,5.9,s,0); BZ(s,x-.36,x+.36,p[1]-.08,p[1]+.1,Math.abs(p[2])-.05,Math.abs(p[2])+.016,black,hull,0); patch(s,x+.1,5.44,4.99-rnd()*.1,.16,rust,.6,.062); if(i%2) patch(s,x-.2,4.74,4.52,.12,rustD,.6,.02); }
    for(let i=0;i<14;i++){ const x=-25+i*3.2+rnd(); patch(s,x,4.24,3.75+rnd()*.2,.3+rnd()*.5,rustD,.6,.02); }
    // anchor in a recessed hawse on the flare
    { const p=on(21.2,5.95,s,.02), q=on(21.0,5.2,s,.24), h=add(cyl(.42,.42,.24,18),steel,...p,hull); h.rotation.x=PI/2-s*.35; h.rotation.z=-s*.5; rod(p,q,.1,black,hull,8); both(d=>rod(q,on(21.0+d*.7,5.5,s,.2),.13,black,hull,8,.05)); patch(s,21.1,5.1,4.5,.24,rust); }
    // bulwark stays, bitts
    for(let i=0;i<34;i++){ const x=-25.5+i*1.25, z=hw(x,DK)-.12; if(z<1||x>16) continue; extrude([[x-.03,dy(x)-.02],[x+.03,dy(x)-.02],[x+.03,ry(x)-.05],[x-.03,ry(x)-.05]],.3,green,s*(z-.1),hull,0); }
    [-25.4,-3,4.4].forEach(x=>{ const z=hw(x,DK)-.75, y=dy(x); both(d=>{ add(cyl(.16,.16,.75,12),black,x+d*.36,y+.36,s*z,hull); add(cyl(.21,.21,.07,12),black,x+d*.36,y+.74,s*z,hull); }); BZ(s,x-.7,x+.7,y-.02,y+.08,z-.26,z+.26,black,hull,0); }); });

  // ---------- raised forecastle: windlass, breakwater, rails, stores hatch ----------
  const FX=16.6, yF=x=>ry(x)-.1; { const o=[], n=16; for(let i=0;i<n;i++){ const a=lerp(FX,26.7,i/n), b=lerp(FX,26.7,(i+1)/n), za=Math.max(.05,hw(a,RAIL)-.12), zb=Math.max(.05,hw(b,RAIL)-.12); Q(o,[a,yF(a),za],[b,yF(b),zb],[b,yF(b),-zb],[a,yF(a),-za]); } const z=hw(FX,DK)-.1; Q(o,[FX,dy(FX)-.05,-z],[FX,dy(FX)-.05,z],[FX,yF(FX),z],[FX,yF(FX),-z]); add(geo(o),deckM,0,0,0,hull); }
  { const y=yF(21); B(20.1,21.9,y-.2,y+.2,-1.3,1.3,black,hull,.04); zc(.42,1.6,21,y+.8,0,rust,hull); both(s=>{ B(20.6,21.4,y+.1,y+1.3,s*.95-.1,s*.95+.1,greenD,hull,.04); zc(.3,.5,21,y+.8,s*1.35,steel,hull); zc(.42,.07,21,y+.8,s*1.64,steel,hull); chain([[21.3,y+1.05,s*.4],[22.6,yF(22.6)+.1,s*.8],[23.3,yF(23.3)-.05,s*1.0]],.07,black,hull,6);
      const top=[],mid=[],low=[]; [16.9,18.2,19.5,20.8,22.1,23.3,24.4,25.4,26.2].forEach(x=>{ const yy=ry(x)+.1, z=s*(hw(x,RAIL)-.1); rod([x,yy,z],[x,yy+1.05,z],.04,white,hull,6); top.push([x,yy+1.05,z]); mid.push([x,yy+.7,z]); low.push([x,yy+.36,z]); }); chain(top,.045,white,hull); chain(mid,.028,white,hull); chain(low,.028,white,hull); if(s>0) rod(top[8],[top[8][0],top[8][1],-top[8][2]],.045,white,hull); });
    slab([[19.2,yF(19.2)-.05,-2.9],[18.4,yF(18.6)-.05,0],[18.5,yF(18.6)+.75,0],[19.3,yF(19.2)+.75,-2.9]],.04,green,hull); slab([[18.4,yF(18.6)-.05,0],[19.2,yF(19.2)-.05,2.9],[19.3,yF(19.2)+.75,2.9],[18.5,yF(18.6)+.75,0]],.04,green,hull);
    B(23.6,24.9,yF(24.2)-.15,yF(24.2)+.35,-.6,.6,team,hull,.04); [[17.6,1.8],[17.6,-1.8]].forEach(([x,z])=>{ for(let i=0;i<5;i++){ const t=add(new THREE.TorusGeometry(.6-i*.05,.07,6,20),rope,x,yF(x)+.07+i*.11,z,hull); t.rotation.x=PI/2; } });
    rod([25.6,yF(25.6)-.1,0],[25.8,yF(25.6)+3.2,0],.07,white,hull,10,.045); add(cyl(.12,.12,.25,10),bulb,25.8,yF(25.6)+3.3,0,hull); }

  // ---------- house: two decks across the hull, boat deck, raked wheelhouse, forward of midships ----------
  const X1=15.6, X0=3.4, D0=5.55, D1=8.65, D2=11.4, D3=14.2;
  B(X0,X1,D0,D1,-3.55,3.55,white,house,.08); B(X0-.02,X1+.02,D0,D0+.7,-3.57,3.57,greenD,house,.02); B(X0-1.6,X1+.3,D1-.05,D1+.12,-4.25,4.25,cream,house,.03); B(X0-1.64,X1+.34,D1-.0,D1+.07,-4.29,4.29,greenD,house,0);
  B(X0+1.4,X1-.6,D1+.1,D2,-2.95,2.95,white,house,.08); B(X0+.6,X1-.1,D2-.05,D2+.12,-3.6,3.6,cream,house,.03); B(X0+.56,X1-.06,D2,D2+.07,-3.64,3.64,greenD,house,0);
  const win=(s,x,y,z,w=.6,h=.62)=>{ BZ(s,x-w/2-.07,x+w/2+.07,y-h/2-.07,y+h/2+.07,z-.02,z+.03,black,house,0); BZ(s,x-w/2,x+w/2,y-h/2,y+h/2,z,z+.055,glass,house,0); };
  both(s=>{ [4.6,6.2,9.4,11,12.6,14.2].forEach(x=>{ const t=add(new THREE.TorusGeometry(.32,.055,6,20),mats.brass,x,7.5,s*3.56,house); zc(.31,.05,x,7.5,s*3.555,glass,house,20); BZ(s,x-.05,x+.07,6.6-rnd()*.3,7.12,3.54,3.562,rust,house,0); });
    BZ(s,7.3,8.3,D0+.75,8.2,3.53,3.61,greenD,house,.02); BZ(s,7.6,8.0,7.35,7.9,3.6,3.63,glass,house,0); [6,7.6,9.2,10.8,12.4,14].forEach(x=>win(s,x,10.35,2.95)); BZ(s,4.86,5.0,D1+.2,11,0,0,greenD,house,0);
    // side deck posts, boat deck rails, life rings, lockers
    [2.1,X0+1.6,7,10.4,13.6].forEach(x=>rod([x,dy(x)-.05,s*Math.min(4.15,hw(x,DK)-.25)],[x,D1,s*4.12],.08,white,house,8));
    const P=[2,3.7,5.4,7.1,8.8,10.5,12.2,13.9,15.6]; P.forEach(x=>rod([x,D1+.1,s*4.15],[x,D1+1.2,s*4.15],.04,white,house,6)); [.45,.82,1.2].forEach(h=>rod([2,D1+h,s*4.15],[15.6,D1+h,s*4.15],h>1?.045:.028,white,house,6)); [.45,.82,1.2].forEach(h=>rod([2,D1+h,0],[2,D1+h,s*4.15],h>1?.045:.028,white,house,6)); [1.4,2.8].forEach(z=>rod([2,D1+.1,s*z],[2,D1+1.2,s*z],.04,white,house,6)); [.45,.82,1.2].forEach(h=>rod([15.6,D1+h,s*3],[15.6,D1+h,s*4.15],h>1?.045:.028,white,house,6));
    const P2=[4.3,5.9,7.5,8.6]; P2.forEach(x=>rod([x,D2+.1,s*3.5],[x,D2+1.15,s*3.5],.04,white,house,6)); [.45,.8,1.15].forEach(h=>{ rod([4.3,D2+h,s*3.5],[8.6,D2+h,s*3.5],h>1?.045:.028,white,house,6); rod([4.3,D2+h,0],[4.3,D2+h,s*3.5],h>1?.045:.028,white,house,6); });
    [5.2,12.9].forEach(x=>{ const t=add(new THREE.TorusGeometry(.38,.1,8,22),orange,x,D1+.75,s*4.24,house); for(let i=0;i<4;i++){ const a=i*PI/2+PI/4; add(box(.14,.23,.23,0),foam,x+Math.cos(a)*.38,D1+.75+Math.sin(a)*.38,s*4.24,house).rotation.z=a; } });
    // rescue boat in davits (starboard) and raft canisters (port)
    if(s>0){ const b=group(4.4,D1+1.25,3.35,house); add(new THREE.SphereGeometry(1,20,12),orange,0,0,0,b).scale.set(1.9,.55,.62); add(box(2.6,.12,.9,.03),grey,0,.32,0,b); add(box(.6,.5,.6,.06),foam,-.5,.55,0,b); both(d=>{ rod([4.4+d*1.2,D1+.1,2.5],[4.4+d*1.2,D1+2.9,2.7],.09,white,house,10); rod([4.4+d*1.2,D1+2.9,2.7],[4.4+d*1.2,D1+3.0,3.6],.08,white,house,10); rod([4.4+d*1.2,D1+3.0,3.5],[4.4+d*1.2,D1+1.6,3.4],.025,black,house,5); }); }
    else [2.9,4.3].forEach(x=>{ const c=add(cyl(.45,.45,1.2,20),foam,x,D1+.7,-3.4,house); c.rotation.z=PI/2; both(d=>{ add(cyl(.46,.46,.06,20),black,x+d*.35,D1+.7,-3.4,house).rotation.z=PI/2; B(x+d*.35-.05,x+d*.35+.05,D1+.1,D1+.5,-3.8,-3.0,steel,house,0); }); }); });
  // front face: windows over the foredeck, door aft, stairs
  [-2.4,-1.2,0,1.2,2.4].forEach(z=>{ B(X1-.62,X1-.55,9.95,10.75,z-.42,z+.42,black,house,0); B(X1-.6,X1-.53,10.02,10.68,z-.35,z+.35,glass,house,0); }); [-2.2,-.7,.7,2.2].forEach(z=>{ B(X1-.02,X1+.04,7.1,7.8,z-.36,z+.36,black,house,0); B(X1,X1+.06,7.16,7.74,z-.3,z+.3,glass,house,0); });
  B(X0-.06,X0+.03,D0+.72,8.1,-.5,.5,greenD,house,.02); B(X0+1.34,X0+1.42,D1+.15,D1+2.3,-.5,.5,greenD,house,.02); both(s=>{ [1.7,2.7].forEach(z=>{ B(X0+1.34,X0+1.42,9.95,10.7,s*z-.36,s*z+.36,black,house,0); B(X0+1.32,X0+1.42,10.02,10.63,s*z-.29,s*z+.29,glass,house,0); }); });
  const stairs=(a,b,w)=>{ both(d=>rod([a[0],a[1],a[2]+d*w],[b[0],b[1],b[2]+d*w],.06,steel,house,6)); for(let i=1;i<10;i++){ const t=i/10,x=lerp(a[0],b[0],t),y=lerp(a[1],b[1],t); B(x-.14,x+.14,y-.025,y+.025,a[2]-w,a[2]+w,steel,house,0); } both(d=>rod([a[0],a[1]+1,a[2]+d*w],[b[0],b[1]+1,b[2]+d*w],.035,white,house,6)); both(d=>[.05,.95].forEach(t=>rod([lerp(a[0],b[0],t),lerp(a[1],b[1],t),a[2]+d*w],[lerp(a[0],b[0],t),lerp(a[1],b[1],t)+1,a[2]+d*w],.03,white,house,6))); }; stairs([.0,dy(0),-2.6],[1.9,D1+.1,-2.6],.45); stairs([2.7,D1+.1,1.5],[4.1,D2+.1,1.5],.4);
  // wheelhouse: raked windows all round
  extrude([[8.9,D2],[14.3,D2],[14.3,D2+1.15],[14.85,D3-.1],[8.9,D3-.1]],5.5,white,0,house,.08); extrude([[8.5,D3-.14],[15.3,D3-.14],[15.4,D3+.1],[8.5,D3+.14]],6.2,cream,0,house,.03); B(9.4,11.4,D3+.1,D3+.2,-1.3,1.3,team,house,.02);
  { const a=D2+1.25,b=D3-.3,xf=y=>14.34+.55*(y-D2-1.15)/(D3-.1-D2-1.15); slab([[xf(a)+.03,a,-2.62],[xf(a)+.03,a,2.62],[xf(b)+.03,b,2.62],[xf(b)+.03,b,-2.62]],.03,black,house); for(let i=0;i<7;i++){ const z=-2.22+i*.74; slab([[xf(a+.07)+.07,a+.07,z-.32],[xf(a+.07)+.07,a+.07,z+.32],[xf(b-.07)+.07,b-.07,z+.32],[xf(b-.07)+.07,b-.07,z-.32]],.03,glass,house); if(i%3===0) rod([xf(a)+.13,a+.05,z-.1],[xf(a+.8)+.13,a+.8,z+.16],.018,black,house,4); } B(14.28,14.37,D2+.55,D2+.8,-2.7,2.7,team,house,0); }
  both(s=>{ [10.6,11.7,12.8,13.8].forEach(x=>win(s,x,D2+1.85,2.75,.9,.95)); BZ(s,9.2,9.95,D2+.12,D3-.35,2.73,2.83,greenD,house,.02); BZ(s,9.4,9.75,D2+1.5,D3-.6,2.82,2.85,glass,house,0); BZ(s,12.4,13.1,D3+.1,D3+.45,2.9,3.0,black,house,0); add(cyl(.13,.13,.28,12),s>0?greenL:redL,12.75,D3+.28,s*3.1,house); BZ(s,12.6,12.9,D3+.08,D3+.16,2.95,3.25,steel,house,0); });

  // ---------- two water cannons on raised platforms over the wheelhouse ----------
  both(s=>{ const x=13.7,z=s*2.35,y=D3+.12; add(cyl(.62,.7,.16,24),greenD,x,y+.06,z,fit); add(cyl(.3,.38,.9,18),orange,x,y+.55,z,fit); add(cyl(.44,.44,.12,20),steel,x,y+1.02,z,fit); for(let i=0;i<8;i++){ const a=i*PI/4; add(cyl(.05,.05,.1,6),steel,x+Math.cos(a)*.52,y+.16,z+Math.sin(a)*.52,fit); }
    // curved elbow, twin waterways, long tapered barrel raised 12 degrees
    both(d=>{ const t=add(new THREE.TorusGeometry(.34,.13,10,14,PI*.95),orange,x-.05,y+1.35,z+d*.0,fit); t.rotation.y=d*1.2; }); add(new THREE.SphereGeometry(.34,18,12),orange,x,y+1.42,z,fit); const a=[x+.1,y+1.45,z], b=[x+1.75,y+1.78,z]; rod(a,b,.24,orange,fit,18,.15); rod([x+1.7,y+1.77,z],[x+1.9,y+1.81,z],.2,steel,fit,18,.17); rod([x+1.9,y+1.81,z],[x+1.92,y+1.814,z],.12,black,fit,14); rod([x+.7,y+1.57,z],[x+.86,y+1.6,z],.26,steel,fit,18); zc(.1,.9,x-.02,y+1.42,z,steel,fit,14); const w=add(new THREE.TorusGeometry(.26,.035,6,20),black,x,y+1.42,z+s*.5,fit);
    rod([x-.4,y,z],[x-.4,y+1.3,z],.05,steel,fit,8); rod([x-.4,y+1.3,z],[x-.1,y+1.38,z],.05,steel,fit,8); rod([x-.3,D3+.2,z],[9.6,D3+.2,z],.09,orange,fit,10); [10.2,11.4,12.6].forEach(q=>add(cyl(.13,.13,.12,12),steel,q,D3+.2,z,fit).rotation.z=PI/2);
    [12.9,14.9].forEach(q=>rod([q,D3+.05,s*3.05],[q,D3+1.0,s*3.05],.035,white,fit,6)); rod([12.9,D3+1,s*3.05],[14.9,D3+1,s*3.05],.04,white,fit,6); });
  // mast: braced tube tower with two radars, domes, aerials, searchlights
  { const x=9.6,y=D3+.1; both(s=>{ rod([x-.7,y,s*.9],[x,y+4.2,s*.25],.1,white,fit,8); rod([x+.9,y,s*.9],[x+.1,y+4.2,s*.25],.1,white,fit,8); [1,2.1,3.2].forEach(h=>{ const k=h/4.2,z=.9-.65*k; rod([x-.7*(1-k),y+h,s*z],[x+.9*(1-k)+.1*k,y+h,s*z],.045,white,fit,6); }); }); [1,2.1,3.2].forEach(h=>{ const k=h/4.2,z=.9-.65*k; rod([x-.7*(1-k),y+h,-z],[x-.7*(1-k),y+h,z],.045,white,fit,6); rod([x+.9*(1-k)+.1*k,y+h,-z],[x+.9*(1-k)+.1*k,y+h,z],.045,white,fit,6); });
    B(x-.4,x+1.3,y+2.55,y+2.64,-.55,.55,grey,fit,0); add(cyl(.2,.26,.34,14),grey,x+.85,y+2.8,0,fit); add(box(.2,.18,2.5,.03),foam,x+.85,y+3.06,0,fit); B(x-.35,x+.6,y+4.15,y+4.24,-.4,.4,grey,fit,0); add(cyl(.16,.2,.3,14),grey,x+.3,y+4.4,0,fit); add(box(.16,.14,1.7,.03),foam,x+.3,y+4.62,0,fit); rod([x-.1,y+4.2,0],[x-.1,y+7,0],.08,white,fit,8,.04); rod([x-.1,y+5.6,-1.6],[x-.1,y+5.6,1.6],.045,white,fit,6); both(s=>{ rod([x-.1,y+5.6,s*1.5],[x-.1,y+7.6,s*1.5],.02,black,fit,4); rod([8.8,D3+.1,s*2.6],[8.6,D3+5,s*2.7],.025,black,fit,4); add(cyl(.1,.1,.2,10),bulb,x-.1,y+5.48,s*.8,fit); }); add(cyl(.1,.1,.24,10),redL,x-.1,y+7.05,0,fit);
    add(cyl(.36,.42,.3,16),grey,11.9,D3+.2,0,fit); add(new THREE.SphereGeometry(.6,20,12),foam,11.9,D3+.75,0,fit); both(s=>{ add(cyl(.05,.05,.4,8),steel,14.9,D3+.28,s*.9,fit); const l=add(cyl(.24,.2,.34,16),grey,14.95,D3+.6,s*.9,fit); l.rotation.z=-PI/2; add(cyl(.21,.21,.03,16),bulb,15.13,D3+.6,s*.9,fit).rotation.z=PI/2; }); }
  // funnel and engine casing abaft the bridge
  extrude([[5.0,D2+.1],[7.6,D2+.1],[7.3,D2+3.0],[5.0,D2+3.4]],1.9,greenD,0,house,.12); extrude([[4.97,D2+1.9],[7.5,D2+1.9],[7.42,D2+2.4],[4.97,D2+2.5]],1.98,white,0,house,.01); both(s=>{ rod([5.7,D2+3,s*.45],[5.3,D2+4.1,s*.45],.17,black,house,14); for(let i=0;i<5;i++) BZ(s,5.3,6.8,D2+.5+i*.2,D2+.58+i*.2,.94,.99,black,house,0); });

  // ---------- working deck aft: hatches, trawl winch, crates, net bins, stern gantry ----------
  both(s=>{ for(let i=0;i<9;i++){ const z=s*(.4+i*.42); for(let x=-25;x<0;x+=5){ if(z*s<hw(x,DK)-.3&&z*s<hw(x+5,DK)-.3) slab([[x,dy(x)+.01,z-.025],[x+4.85,dy(x+4.85)+.01,z-.025],[x+4.85,dy(x+4.85)+.01,z+.025],[x,dy(x)+.01,z+.025]],.012,greenD,marks); } } });
  [[-4.6,1.5,1.5],[-9.2,1.7,1.6]].forEach(([x,a,b])=>{ const y=dy(x); B(x-a,x+a,y-.1,y+.75,-b,b,white,fit,.03); B(x-a-.1,x+a+.1,y+.72,y+.9,-b-.1,b+.1,deckR,fit,.03); for(let i=-2;i<=2;i++) B(x+i*a*.42-.05,x+i*a*.42+.05,y+.9,y+.98,-b,b,rustD,fit,0); both(s=>both(d=>B(x+d*a*.8-.15,x+d*a*.8+.15,y+.9,y+1.0,s*b*.8-.06,s*b*.8+.06,steel,fit,0))); });
  { const x=-1.1,y=dy(x)+1.1; both(s=>{ zc(.62,1.5,x,y,s*1.0,netB,fit,22); for(let i=0;i<8;i++) add(new THREE.TorusGeometry(.63,.06,5,22),i%2?rustD:steel,x,y,s*(.35+i*.19),fit); [.22,1.8].forEach(z=>zc(1.0,.08,x,y,s*z,greenD,fit,26)); B(x-.55,x+.55,y-1.1,y+.3,s*2.05-.09,s*2.05+.09,grey,fit,.04); zc(.3,.5,x,y,s*2.4,steel,fit); }); B(x-1,x+1,y-1.14,y-.9,-2.3,2.3,grey,fit,.02); B(x+.7,x+1.5,y-1,y-.1,-.6,.6,grey,fit,.05); }
  const lumpG=new THREE.IcosahedronGeometry(1,5); { const p=lumpG.attributes.position; for(let i=0;i<p.count;i++){ const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.05*Math.sin(x*9+z*4)+.05*Math.sin(y*8+x*5)+.02*Math.sin(x*31+y*17); p.setXYZ(i,x*k,y*k,z*k); } lumpG.computeVertexNormals(); }
  [[-13.6,.9,1.5,1.0,1.1],[-14.4,-.9,1.3,.9,1.2],[-15.4,.4,1.2,.8,1.2]].forEach(([x,z,a,b,c],i)=>{ const o=add(lumpG,i%2?netB:netG,x,dy(x)+.35,z,fit); o.scale.set(a,b,c); }); for(let i=0;i<18;i++){ const a=i*.75; add(new THREE.SphereGeometry(.2,10,7),i%4===2?yellow:orange,-14.4+Math.cos(a)*(1.1+.05*i),dy(-14)+1.0-.03*i,Math.sin(a)*(.9+.05*i),fit); }
  [[-6.9,2.9,3],[-6.9,-2.9,2],[-11.6,2.9,2],[-11.6,-2.9,3],[-17.6,2.4,2],[-17.6,-2.4,2]].forEach(([x,z,n])=>{ for(let j=0;j<2;j++) for(let k=0;k<n;k++){ const y=dy(x)+k*.5, q=x+j*1.05; B(q-.48,q+.48,y,y+.44,z-.36,z+.36,greenD,fit,.02); B(q-.42,q+.42,y+.42,y+.47,z-.3,z+.3,black,fit,0); both(d=>B(q-.36,q+.36,y+.16,y+.26,z+d*.365-.01,z+d*.365+.01,black,fit,0)); } });
  // stern gantry with hanging blocks
  { const x=-23.6,y=dy(x),h=6.4; both(s=>{ rod([x-.6,y-.05,s*3.1],[x,y+h,s*2.6],.2,yellow,fit,12); rod([x+1.8,y-.05,s*3.1],[x+.1,y+h-1.4,s*2.72],.13,yellow,fit,10); rod([x-.3,y+2.8,s*2.9],[x+1.0,y+2.8,s*2.95],.07,yellow,fit,8); rod([x,y+h-.2,s*1.3],[x,y+h-1.4,s*1.3],.03,black,fit,5); B(x-.14,x+.14,y+h-2.0,y+h-1.35,s*1.3-.12,s*1.3+.12,steel,fit,.02); zc(.24,.12,x,y+h-1.7,s*1.3,black,fit); }); rod([x,y+h,-2.8],[x,y+h,2.8],.2,yellow,fit,12); B(x-.35,x+.35,y+h+.15,y+h+.22,-2.6,2.6,grey,fit,0); add(cyl(.12,.12,.25,10),bulb,x,y+h+.34,0,fit); both(s=>rod([x,y+h,s*2.4],[6.0,D2+3.2,s*.4],.025,black,fit,4)); }

  // ---------- rows of lamp booms, hinged at the rail and folded upright, nine a side ----------
  const capG=cyl(.11,.15,.2,10), bulbG=new THREE.SphereGeometry(.19,12,9); bulbG.scale(1,1.4,1);
  both(s=>{ const n=9, xs0=i=>-20.6+i*2.45, tip=[]; for(let i=0;i<n;i++){ const x=xs0(i), z0=hw(x,RAIL)-.05, a=[x,ry(x)+.12,s*z0], L=5.9, th=.2, b=[x+.25,a[1]+L*Math.cos(th),s*(z0-L*Math.sin(th))], P=(t,o=0,q=0)=>[lerp(a[0],b[0],t)+o,lerp(a[1],b[1],t),lerp(a[2],b[2],t)+s*q];
      B(x-.3,x+.3,ry(x)-.12,ry(x)+.18,a[2]-.18,a[2]+.18,steel,booms,.03); zc(.07,.5,x,ry(x)+.2,a[2],steel,booms,10);
      rod(P(0),P(1),.075,white,booms,8,.05); rod(P(.05,0,.38),P(.94,0,.24),.045,white,booms,6); for(let k=0;k<8;k++){ rod(P(.05+k*.111,0,k%2?0:.37-.015*k),P(.05+(k+1)*.111,0,k%2?.36-.015*k:0),.028,white,booms,5); }
      // lamps along the outer chord
      for(let k=0;k<6;k++){ const p=P(.2+k*.145,0,.5); add(capG,grey,p[0],p[1]+.12,p[2],booms); add(bulbG,bulb,p[0],p[1]-.14,p[2],booms); }
      tip.push(P(.86)); }
    chain(tip,.03,black,booms,5); rod(tip[n-1],[2.2,D1+1.2,s*4.1],.03,black,booms,5); rod(tip[0],[-23.3,dy(-23)+5.4,s*2.7],.03,black,booms,5); });

  // fuse a group's small repeated parts into one mesh per paint and stretch of hull
  function fuse(g,cell){ g.updateMatrixWorld(true); const inv=g.matrixWorld.clone().invert(), by=new Map(), kill=[], c=new THREE.Vector3(); const walk=o=>{ if(o.isMesh){ new THREE.Box3().setFromObject(o).getCenter(c); const k=o.material.uuid+'|'+Math.floor(c.x/cell)+'|'+(c.z>0?1:0), q=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld)); if(!by.has(k)) by.set(k,[o.material,[]]); by.get(k)[1].push(q.attributes.position.array); kill.push(o); } o.children.forEach(walk); }; g.children.forEach(walk);
    kill.forEach(m=>m.parent.remove(m)); by.forEach(([mat,l])=>{ const pos=[]; l.forEach(a=>{ for(let i=0;i<a.length;i++) pos.push(a[i]); }); add(geo(pos),mat,0,0,0,g); }); }
  fuse(booms,1.225); fuse(marks,9);
}});
