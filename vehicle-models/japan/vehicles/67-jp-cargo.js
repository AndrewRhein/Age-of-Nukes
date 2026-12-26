// Japanese coastal container feeder, about 120 m: dark blue hull, covered bow, white house aft with one more bay behind the
// funnel, no cranes, enclosed lifeboats in side davits.
// Groups: cargo (every container and its lashing rods; hide it to see the bare hatch covers), hatch_1..12, bridge, radar_1, radar_2, propeller_1, rudder.
registerVehicle({ id:'jp-cargo', name:'Container Ship', nation:'Japan', role:'Feeder ship that carries stacked containers between ports', naval:true, draft:4.6,
build(K){
  const { THREE, root, add, box, cyl, extrude, plate, frustum, group, M, paint, mats } = K, PI=Math.PI;
  const T=mats.team, steel=mats.steel, dark=mats.dark, glass=mats.glass, red=paint(0x27466c), redL=paint(0x335680), boot=paint(0x74372c), white=paint(0xeef0ee), cream=paint(0xe6e7e3), deckM=paint(0x6f4a40), hatchM=paint(0x7d5a4e), grey=paint(0x8f9693), rust=M(0x7c4224), black=M(0x17181a), orange=paint(0xd9622a), yellow=paint(0xcfa23a), pale=M(0xdedacb), lampR=M(0xb5261b), lampG=M(0x25904a), rope=M(0xc4b083), bronze=M(0xa8803a,{roughness:.5});
  const lerp=(a,b,t)=>a+(b-a)*t, cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), both=f=>[1,-1].forEach(f), V=p=>new THREE.Vector3(...p);
  const hull=group(0,0,0); hull.name='hull';
  const cargo=group(0,0,0); cargo.name='cargo';
  const house=group(0,0,0); house.name='house';
  // ---------- helpers ----------
  const geo=pos=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); const uv=[]; for(let i=0;i<pos.length;i+=3) uv.push(pos[i]+pos[i+2]*.7,pos[i+1]+pos[i+2]*.7); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.computeVertexNormals(); return g; };
  const join=list=>{ const pos=[]; list.forEach(([g,x=0,y=0,z=0])=>{ const p=(g.index?g.toNonIndexed():g).attributes.position; for(let i=0;i<p.count;i++) pos.push(p.getX(i)+x,p.getY(i)+y,p.getZ(i)+z); }); return geo(pos); };
  const BX=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
  const B=(x0,x1,y0,y1,z0,z1,mat,par=root,bev=.04)=>add(box(Math.abs(x1-x0),Math.abs(y1-y0),Math.abs(z1-z0),bev),mat,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,par);
  const BZ=(s,x0,x1,y0,y1,z0,z1,m,p,b)=>B(x0,x1,y0,y1,s*z0,s*z1,m,p,b);
  const rod=(a,b,r,mat,par=root,seg=6,r2=r)=>{ const A=V(a),D=V(b).sub(A),m=add(cyl(r2,r,D.length(),seg),mat,0,0,0,par); m.position.copy(A).addScaledVector(D,.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),D.normalize()); return m; };
  const zc=(r,l,x,y,z,mat,par=root,seg=14)=>{ const m=add(cyl(r,r,l,seg),mat,x,y,z,par); m.rotation.x=PI/2; return m; };
  const Q=(o,a,b,c,d)=>o.push(...a,...b,...c,...a,...c,...d);
  const slab=(p,t,mat,par)=>{ const v=p.map(V), n=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize().multiplyScalar(t), A=v.map(q=>q.clone().sub(n).toArray()), U=v.map(q=>q.clone().add(n).toArray()), N=p.length, o=[];
    for(let i=0;i<N;i++){ const j=(i+1)%N; Q(o,A[i],A[j],U[j],U[i]); } for(let i=1;i<N-1;i++) o.push(...A[0],...A[i+1],...A[i],...U[0],...U[i],...U[i+1]); return add(geo(o),mat,0,0,0,par); };
  // ---------- hull form ----------
  const DK=9.4, FC=12.4, BW=14.0;
  const ramp=(y,k)=>{ if(y<=k[0][0]) return k[0][1]; for(let i=1;i<k.length;i++) if(y<=k[i][0]) return lerp(k[i-1][1],k[i][1],(y-k[i-1][0])/(k[i][0]-k[i-1][0])); return k[k.length-1][1]; };
  const xs=y=>ramp(y,[[0,-55],[2.8,-56],[5.2,-67.0],[7,-67.6],[20,-67.8]]), xb=y=>ramp(y,[[0,43.5],[1.2,44.6],[4.6,45],[9.4,47.6],[12.4,50.2],[14,51.6]]);
  const W=(t,y)=>{ const base=9.8*ramp(y,[[0,.72],[.5,.88],[1.3,.97],[2.2,1],[20,1]]), ts=ramp(y,[[0,.36],[2.8,.32],[5.2,.17],[9,.12]]), e=ramp(y,[[0,.05],[2.8,.08],[5.2,.66],[9,.88]]), tb=ramp(y,[[0,.62],[4.6,.68],[9.4,.78],[14,.82]]), p=ramp(y,[[0,1.5],[4.6,1.75],[9.4,2.3],[14,2.7]]);
    const a=cl((ts-t)/ts), u=cl((t-tb)/(1-tb)); return base*(1-(1-e)*a*a)*(1-Math.pow(u,p)); };
  const hw=(x,y)=>Math.max(0,W(cl((x-xs(y))/(xb(y)-xs(y))),y));
  const hp=(s,y,d,o,x0,x1)=>{ const x=lerp(x0===undefined?xs(y):x0,x1===undefined?xb(y):x1,s); return [x,y,d*Math.max(0,hw(x,y)+o)]; };
  function band(y0,y1,mat,{x0,x1,off=0,th=0,n=36}={}){ const o=[],S=[]; for(let i=0;i<=n;i++) S.push(.5-.5*Math.cos(PI*i/n)); const P=(s,y,d,e=0)=>hp(s,y,d,off-e,x0,x1);
    for(let i=0;i<n;i++) both(d=>{ const [a,b]=d>0?[S[i],S[i+1]]:[S[i+1],S[i]]; Q(o,P(a,y0,d),P(b,y0,d),P(b,y1,d),P(a,y1,d)); if(th||off>0){ const t=th||off+.05; Q(o,P(a,y1,d),P(b,y1,d),P(b,y1,d,t),P(a,y1,d,t)); if(th) Q(o,P(b,y0,d,t),P(a,y0,d,t),P(a,y1,d,t),P(b,y1,d,t)); else Q(o,P(a,y0,d,t),P(b,y0,d,t),P(b,y0,d),P(a,y0,d)); } });
    for(const [s,f] of [[0,-1],[1,1]]) if(!th||P(s,y1,1)[2]<1) Q(o,P(s,y0,f),P(s,y0,-f),P(s,y1,-f),P(s,y1,f)); else both(d=>{ const a=P(s,y0,d),b=P(s,y0,d,th),c=P(s,y1,d,th),e=P(s,y1,d); d*f>0?Q(o,a,b,c,e):Q(o,b,a,e,c); });
    return add(geo(o),mat,0,0,0,hull); }
  function deck(y,mat,{x0,x1,down}={}){ const o=[],n=36; for(let i=0;i<n;i++){ const a=.5-.5*Math.cos(PI*i/n),b=.5-.5*Math.cos(PI*(i+1)/n),P=(s,d)=>hp(s,y,d,0,x0,x1); down?Q(o,P(a,-1),P(b,-1),P(b,1),P(a,1)):Q(o,P(a,1),P(b,1),P(b,-1),P(a,-1)); } return add(geo(o),mat,0,0,0,hull); }
  { const L=[0,.5,1.3,2.2,2.8,3.7,4.3]; for(let i=1;i<L.length;i++) band(L[i-1],L[i],boot); } band(4.3,5.2,boot); band(5.2,7,red); band(7,8.3,red); band(8.3,DK,white); band(7.86,8.30,T,{off:.05}); band(5.12,5.24,white,{off:.02});
  deck(0,boot,{down:true}); deck(DK,deckM,{x1:47}); band(DK,FC,red,{x0:39.2}); deck(FC,deckM,{x0:39.2}); band(FC,BW,white,{x0:40.6,th:.2}); band(BW-.02,BW+.16,white,{x0:40.5,off:.06,th:.34}); band(DK-.02,DK+.24,steel,{x1:39.2,off:.05,th:.3});
  // covered bow: weather deck over the mooring gear, carried on posts, with its own rail
  deck(BW+.16,deckM,{x0:45.2}); band(BW+.02,BW+.17,white,{x0:45.2,off:.02});
  { const a=[45.2,46.6,48,49.3,50.4], y=BW+.16; both(s=>{ const p=a.map(x=>[x,y+1.0,s*Math.max(.15,hw(x,BW)-.25)]); p.forEach(q=>rod([q[0],y-.05,q[2]],q,.045,white,hull,5)); for(const h of [0,.45]) for(let i=1;i<p.length;i++) rod([p[i-1][0],p[i-1][1]-h,p[i-1][2]],[p[i][0],p[i][1]-h,p[i][2]],.04,white,hull,5); [1.2,3.6,5.6].forEach(z=>rod([45.3,FC,s*z],[45.3,y,s*z],.12,white,hull,8)); }); B(45.1,45.3,y-.35,y+.02,-hw(45.2,BW)+.1,hw(45.2,BW)-.1,white,hull,.02); B(46.4,47.7,y-.04,y+.4,-.65,.65,T,hull,.04); both(s=>{ add(cyl(.22,.22,.7,14),white,46.4,y+.3,s*2.6,hull); add(cyl(.34,.34,.16,14),white,46.4,y+.7,s*2.6,hull); B(48.0,48.6,y-.02,y+.12,s*1.1-.3,s*1.1+.3,steel,hull,.02); }); }
  { const z=hw(39.2,DK)-.15; B(39.02,39.24,DK,FC,-z,z,white,hull,0); both(s=>{ B(38.93,39.05,DK+.15,DK+2.1,s*4.6-.45,s*4.6+.45,hatchM,hull,.02); rod([38.9,DK,s*6-.3],[38.9,FC+1,s*6-.3],.05,steel,hull); rod([38.9,DK,s*6+.3],[38.9,FC+1,s*6+.3],.05,steel,hull); for(let i=0;i<8;i++) B(38.87,38.93,DK+.35+i*.36,DK+.4+i*.36,s*6-.3,s*6+.3,steel,hull,0); }); }
  // bulb, propeller, rudder, thruster tunnel
  { const b=add(new THREE.SphereGeometry(1,20,14),boot,44.6,2.35,0,hull); b.scale.set(5.6,2.25,1.9); }
  const pr=group(-56.6,2.3,0); pr.name='propeller_1'; { const h=add(cyl(.3,.45,1.3,14),bronze,0,0,0,pr); h.rotation.z=PI/2; for(let i=0;i<4;i++){ const g=group(0,0,0,pr); g.rotation.x=i*PI/2+.3; const m=add(box(.2,1.75,1.15,.05),bronze,0,1.15,0,g); m.rotation.y=.6; } } { const m=add(cyl(.42,.55,2,12),steel,-55.2,2.3,0,hull); m.rotation.z=PI/2; }
  const rd=group(-59.4,0,0); rd.name='rudder'; extrude([[-1.7,.3],[1.0,.3],[1.2,5.3],[-1.6,5.3]],.42,boot,0,rd,.1);
  both(s=>{ // ---------- side details ----------
    zc(.85,.14,36.5,2.6,s*(hw(36.5,2.6)-.02),black,hull,20); { const t=add(new THREE.TorusGeometry(.5,.05,6,18),white,39.6,6.3,s*(hw(39.6,6.3)+.03),hull); } 
    for(const x of [-52,-8,34]) for(let i=0;i<5;i++) B(x-.22,x+.22,4.7+i*.5,4.8+i*.5,s*(hw(x,4.8+i*.5)+.0)-.03,s*(hw(x,4.8+i*.5)+.0)+.03,white,hull,0);
    zc(.75,.04,1.5,4.75,s*9.8,white,hull,24); zc(.66,.05,1.5,4.75,s*9.8,black,hull,24); B(.4,2.6,4.7,4.8,s*9.8-.035,s*9.8+.035,white,hull,0);
    for(let i=0;i<14;i++){ const x=-61+i*7.3, z=hw(x,8.8); B(x-.4,x+.4,8.75,9.05,s*z-.04,s*z+.04,black,hull,0); const h=.8+(i*37%10)*.12; B(x-.12,x+.16,7.95-h,8.0,s*(z)-.02,s*z+.02,rust,hull,0); }
    for(let i=0;i<17;i++){ const x=-52+i*5.2; rod([x,5.3,s*(hw(x,5.3)-.02)],[x,7.8,s*(hw(x,7.8)-.02)],.05,red,hull,4); }
    // anchor in a shallow recess on the flare
    const ax=43.2, y=9.3, za=hw(ax,y), a=group(ax,y,s*za,hull); a.rotation.set(s*Math.atan2(hw(ax,10.4)-hw(ax,8.2),2.2),s*Math.atan2(hw(ax-1,y)-hw(ax+1,y),2),0); zc(.7,.2,0,.9,s*.06,steel,a,18); add(box(.28,2.3,.24,.03),black,0,-.1,s*.26,a); both(k=>{ const f=add(box(.32,1.5,.28,.03),black,k*.5,-1.0,s*.28,a); f.rotation.z=k*.85; const g=add(box(.6,.6,.2,.02),black,k*1.0,-.55,s*.3,a); g.rotation.z=-k*.8; }); add(box(.7,.5,.36,.03),black,0,-1.35,s*.26,a); B(ax-.25,ax+.25,5.6,7.9,s*(hw(ax,7)-.12),s*(hw(ax,7)+.12),rust,hull,0);
    // main deck rail
    const xsR=[]; for(let x=-67.2;x<=38.9;x+=2.21) xsR.push(x); xsR.forEach(x=>rod([x,DK+.2,s*(hw(x,DK)-.15)],[x,DK+1.35,s*(hw(x,DK)-.15)],.045,white,hull,5)); for(let i=0;i+4<xsR.length+3;i+=4){ const p=xsR[i], q=xsR[Math.min(i+4,xsR.length-1)]; if(q>p) [.55,.88,1.35].forEach(h=>rod([p,DK+h,s*(hw(p,DK)-.15)],[q,DK+h,s*(hw(q,DK)-.15)],h>1?.05:.035,white,hull,5)); }
  });
  for(const h of [.55,.88,1.35]) rod([-67.6,DK+h,-hw(-67.2,DK)+.2],[-67.6,DK+h,hw(-67.2,DK)-.2],.045,white,hull,5); for(let i=-4;i<=4;i++) rod([-67.6,DK+.1,i*1.8],[-67.6,DK+1.35,i*1.8],.045,white,hull,5);

  // ---------- hatch covers, coamings, lashing bridges ----------
  // bays: centre x, rows across, tiers per row
  const CW=2.44, PZ=2.54, CH=2.6, HY=DK+1.95;
  const bays=[[-25.2,7,[4,5,5,5,5,5,4],1],[-11.2,7,[5,5,4,5,5,4,5],0],[2.8,7,[4,4,5,4,4,5,4],2],[16.8,7,[4,4,4,3,4,4,3],0],[30.8,5,[3,3,3,2,3],1],[-57.6,5,[3,4,3,4,3],1]];
  bays.forEach(([cx,n,h,tw],bi)=>{ const w=n*PZ/2-.05, wi=Math.min(w-.7,6.9);
    B(cx-6.3,cx+6.3,DK-.05,DK+1.5,-wi,wi,redL,hull,.05); both(s=>{ for(let i=0;i<8;i++) B(cx-5.6+i*1.6-.07,cx-5.6+i*1.6+.07,DK,DK+1.45,s*(wi+.2)-.22,s*(wi+.2)+.22,red,hull,0); });
    both(k=>{ const cxh=cx+k*3.12, id=bi*2+(k>0?2:1);
      const hc=group(cxh,HY,0); hc.name='hatch_'+id;
      add(box(6.1,.42,2*w,.05),hatchM,0,-.22,0,hc); const rib=[]; for(let i=-1;i<=1;i++) rib.push([BX(.06,.03,2*w-.3),i*1.5,.0,0]); rib.push([BX(6.0,.03,.06),0,0,w*.33],[BX(6.0,.03,.06),0,0,-w*.33]); add(join(rib),grey,0,0,0,hc);
      const st=[]; for(let r=0;r<=n;r++) for(const e of [2.85,-2.85]) st.push([BX(.22,.09,.2),e,.03,(r-n/2)*PZ*.985]); add(join(st),yellow,0,0,0,hc);
      const cl2=[]; for(let i=0;i<4;i++) for(const s of [1,-1]) cl2.push([BX(.14,.26,.16),-2.4+i*1.6,-.42,s*(w-.06)]); add(join(cl2),steel,0,0,0,hc); });
    // outboard pedestals that carry the wing stacks
    if(n===7) both(s=>[-6,-.1,6].forEach(d=>{ B(cx+d-.18,cx+d+.18,DK,HY-.4,s*8.0,s*8.35,red,hull,.02); }));
    // lashing bridge at the after end of the bay
    const lx=cx-6.98, H=n===7?6.6:4.2; for(let r=0;r<=n;r++){ const z=(r-n/2)*PZ*.985; B(lx-.12,lx+.12,DK,DK+H,z-.1,z+.1,hatchM,hull,0); if(r%2===0&&r<n) rod([lx,DK+.4,z],[lx,DK+H-.2,z+PZ*.985],.06,hatchM,hull,5); } [1.9+2.6,H].forEach(h=>{ if(h>H) return; B(lx-.42,lx+.42,DK+h-.08,DK+h,-w,w,grey,hull,0); both(e=>{ rod([lx+e*.4,DK+h+1,-w],[lx+e*.4,DK+h+1,w],.035,white,hull,5); for(let r=0;r<=n;r++) rod([lx+e*.4,DK+h-.03,(r-n/2)*PZ*.985],[lx+e*.4,DK+h+1,(r-n/2)*PZ*.985],.035,white,hull,4); }); }); });

  // ---------- containers ----------
  const cols=[0x7e3b33,0x4c6a84,0xa9a695,0x8f9698,0x6c4852,0x66716f,0x55694f,0xdcdcd4,0x3a4e66,0x9a5a3f].map(c=>paint(c));
  function conGeo(L){ const n=Math.round(L/.85),p=L-.3,st=p/n,zo=CW/2-.04,zi=CW/2-.13,a=[],b=[]; for(let i=0;i<n;i++){ const x=-p/2+i*st; a.push([x,zo],[x+st*.34,zo],[x+st*.5,zi],[x+st*.84,zi]); } a.push([p/2,zo]); a.forEach(q=>b.unshift([q[0],-q[1]]));
    const S=new THREE.Shape([...a,...b].map(q=>new THREE.Vector2(q[0],-q[1]))), g=new THREE.ExtrudeGeometry(S,{depth:CH-.16,bevelEnabled:false}); g.rotateX(-PI/2); g.translate(0,.06,0); const F=[[g]];
    both(i=>{ both(k=>F.push([BX(.18,CH-.02,.18),i*(L/2-.09),CH/2,k*(CW/2-.09)])); [.09,CH-.08].forEach(y=>F.push([BX(.14,.16,CW-.2),i*(L/2-.07),y,0])); }); both(k=>[.09,CH-.08].forEach(y=>F.push([BX(L-.2,.15,.12),0,y,k*(CW/2-.06)])));
    const R=[]; for(let i=0;i<n;i++) R.push([BX(st*.5,.06,CW-.32),-p/2+(i+.5)*st,CH-.05,0]); const D=[]; [-.85,-.36,.36,.85].forEach(z=>D.push([BX(.07,CH-.24,.06),-L/2-.0,CH/2,z])); [-.6,.6].forEach(z=>D.push([BX(.08,.07,.48),-L/2-.03,1.05,z]));
    return {body:join(F),roof:join(R),door:join(D),solid:BX(L-.1,CH-.03,CW-.06)}; }
  const G40=conGeo(12.19), G20=conGeo(6.02);
  let sd=77; const rn=()=>(sd=(sd*16807)%2147483647)/2147483647; let last=-1; const pick=()=>{ let c; do c=Math.floor(rn()*cols.length)%cols.length; while(c===last); last=c; return cols[c]; };
  // generic painted strokes: three katakana letters ("gull")
  const GL=[[[.05,.72,.95,.72],[.95,.72,.86,.05],[.86,.05,.66,.12],[.46,1,.40,.55],[.40,.55,.06,0]],[[.15,.92,.85,.92],[.05,.55,.95,.55],[.43,.92,.43,.12],[.43,.12,.9,.10]],[[.84,1,.55,.40],[.55,.40,.08,0],[.2,.72,.9,.16]]];
  function strokes(h,w,adv){ const l=[]; GL.forEach((c,i)=>c.forEach(q=>{ const ax=(i-1)*adv+(q[0]-.5)*h,bx=(i-1)*adv+(q[2]-.5)*h,ay=q[1]*h,by=q[3]*h,d=Math.hypot(bx-ax,by-ay)+w*.7,g=BX(d,w,.05); g.rotateZ(Math.atan2(by-ay,bx-ax)); l.push([g,(ax+bx)/2,(ay+by)/2,0]); })); return join(l); }
  const txt=strokes(1.3,.13,1.7);
  bays.forEach(([cx,n,h,tw])=>{ for(let c=0;c<n;c++){ const z=(c-(n-1)/2)*PZ, edge=c===0||c===n-1, sg=c?1:-1, nb=edge?0:Math.min(h[c-1],h[c+1]);
      for(let t=0;t<h[c];t++){ const y=HY+.06+t*(CH+.02), top=t===h[c]-1, seen=edge||top||t>=nb, twenty=(c*3+t*2+tw)%5===0, parts=twenty?[[G20,-3.08,6.02],[G20,3.08,6.02]]:[[G40,0,12.19]];
        parts.forEach(([G,dx,L])=>{ const m=pick(); add(seen?G.body:G.solid,m,cx+dx,seen?y:y+CH/2,z,cargo); if(top) add(G.roof,m,cx+dx,y,z,cargo); if(dx<=0) add(G.door,pale,cx+dx,y,z,cargo);
          if(edge&&rn()>.55){ if(L>7&&rn()>.45){ const q=add(txt,m===cols[7]||m===cols[2]?cols[4]:pale,cx+dx+(rn()-.5)*5,y+.65,z+sg*(CW/2-.03),cargo); if(sg<0) q.rotation.y=PI; } else B(cx+dx-L*.38,cx+dx-L*.38+1.5,y+1.95,y+2.2,z+sg*(CW/2-.05),z+sg*(CW/2-.01),pale,cargo,0); } });
        if(edge&&t) both(i=>B(cx+i*5.98-.1,cx+i*5.98+.1,y-.05,y+.05,z+sg*(CW/2-.12)-.1,z+sg*(CW/2-.12)+.1,steel,cargo,0)); }
      // crossed lashing rods on the after face
      if(h[c]>1) both(k=>rod([cx-6.16,HY+.05,z+k*1.05],[cx-6.16,HY+CH*1.9,z-k*1.05],.03,steel,cargo,4)); } });

  // ---------- house: tall narrow block right aft ----------
  const X0=-44.6, X1=-34.4, ZH=6.6, dh=2.7, nd=6, by=DK+2.9;
  B(-46.6,X1+.6,DK,DK+2.8,-7.6,7.6,cream,house,.08); B(-46.8,X1+.8,DK+2.75,DK+2.92,-8.0,8.0,deckM,house,.02);
  const win=(x,y,z,ax)=>{ if(ax) { B(x-.04,x+.05,y-.48,y+.48,z-.4,z+.4,grey,house,0); B(x-.02,x+.08,y-.4,y+.4,z-.32,z+.32,glass,house,0); } };
  for(let d=0;d<nd;d++){ const y=by+d*dh; B(X0,X1,y,y+dh,-ZH,ZH,cream,house,.05); B(X0-1.5,X1+.12,y+dh-.12,y+dh+.03,-ZH-1.1,ZH+1.1,d===nd-1?grey:white,house,.02);
    for(let i=0;i<8;i++) win(X1,y+1.45,-5.4+i*1.54,1);
    both(s=>{ for(let i=0;i<5;i++){ const x=X0+1.6+i*1.75; if(i===(d%2?4:0)){ BZ(s,x-.45,x+.45,y+.12,y+2.1,ZH-.02,ZH+.07,hatchM,house,.02); BZ(s,x-.16,x+.16,y+1.4,y+1.75,ZH+.05,ZH+.09,glass,house,0); } else { BZ(s,x-.42,x+.42,y+.95,y+1.9,ZH-.04,ZH+.05,grey,house,0); BZ(s,x-.34,x+.34,y+1.03,y+1.82,ZH-.02,ZH+.08,glass,house,0); } }
      // walkway rail and stanchions
      const zr=ZH+1.02, y1=y+.02; if(d>0){ [.5,1.05].forEach(h=>{ rod([X0-1.4,y1+h,s*zr],[X1,y1+h,s*zr],.04,white,house,5); rod([X0-1.4,y1+h,s*zr],[X0-1.4,y1+h,s*2.6],.04,white,house,5); }); for(let i=0;i<=6;i++) rod([lerp(X0-1.4,X1,i/6),y1-.05,s*zr],[lerp(X0-1.4,X1,i/6),y1+1.05,s*zr],.04,white,house,5); [2.6,4.6].forEach(z=>rod([X0-1.4,y1-.05,s*z],[X0-1.4,y1+1.05,s*z],.04,white,house,5)); }
      [X0-1.3,-39.5].forEach(x=>rod([x,y,s*(ZH+.95)],[x,y+dh-.1,s*(ZH+.95)],.07,white,house,6));
      // outside stair on the after face, zigzag
      if(s>0&&d<nd){ const f=d%2?1:-1, a=[X0-.7,y+.05,f*2.0], b=[X0-.7,y+dh,-f*2.0]; both(k=>rod([a[0]+k*.4,a[1],a[2]],[b[0]+k*.4,b[1],b[2]],.06,steel,house,5)); const tr=[]; for(let i=1;i<10;i++) tr.push([BX(.8,.05,.26),a[0],lerp(a[1],b[1],i/10),lerp(a[2],b[2],i/10)]); add(join(tr),steel,0,0,0,house); }
      for(let i=0;i<2;i++) B(X0-.04,X0+.02,y+1.0,y+1.8,s*(4+i*1.5)-.35,s*(4+i*1.5)+.35,glass,house,0);
      if((d*7+(s>0?2:0))%3===0) BZ(s,-37+d*.3,-36.7+d*.3,y-.02,y+1.0,ZH-.02,ZH+.02,rust,house,0); }); }
  both(s=>{ B(X1-.02,X1+.1,by+.3,by+nd*dh-.4,s*6.2-.18,s*6.2+.18,T,house,.01); for(let i=0;i<7;i++){ const x=-45.8+i*1.75; if(i===3) BZ(s,x-.5,x+.5,DK+.15,DK+2.2,7.58,7.68,hatchM,house,.02); else { zc(.32,.08,x,DK+1.6,s*7.6,grey,house,18); zc(.25,.1,x,DK+1.6,s*7.61,glass,house,18); } } });
  // bridge with full-width enclosed wings, windows raked outward
  const wy=by+nd*dh;
  const br=group(-37.6,wy,0); br.name='bridge';
  B(-3.6,4.0,0,.22,-9.1,9.1,white,br,.03); frustum([[-3.3,-6.3],[3.4,-6.3],[3.4,6.3],[-3.3,6.3]],[[-3.3,-6.3],[3.4,-6.3],[3.4,6.3],[-3.3,6.3]],.2,1.25,cream,br); frustum([[-3.2,-6.2],[3.3,-6.2],[3.3,6.2],[-3.2,6.2]],[[-3.2,-6.4],[3.95,-6.4],[3.95,6.4],[-3.2,6.4]],1.25,2.55,glass,br);
  for(let i=0;i<=11;i++){ const z=-6.2+i*12.4/11; rod([3.36,1.22,z],[4.0,2.58,z*1.032],.075,cream,br,5); } both(s=>{ for(let i=0;i<5;i++) rod([-3.1+i*1.6,1.22,s*6.24],[-3.1+i*1.72,2.58,s*6.44],.08,cream,br,5);
    B(.6,3.7,.2,1.35,s*9.02-.08,s*9.02+.08,cream,br,.02); B(3.55,3.72,.2,1.35,s*6.3,s*9.08,cream,br,.02); B(3.5,3.77,1.33,1.45,s*6.3,s*9.12,T,br,.01); [.5,.95,1.25].forEach(h=>{ rod([-3.4,.2+h,s*9.0],[.6,.2+h,s*9.0],.04,white,br,5); rod([-3.4,.2+h,s*6.4],[-3.4,.2+h,s*9.0],.04,white,br,5); }); [-3.4,-2,-.7].forEach(x=>rod([x,.15,s*9.0],[x,1.45,s*9.0],.04,white,br,5)); rod([2.6,.1,s*8.8],[2.6,-2.4,s*6.5],.14,cream,br,8); rod([-2.4,.1,s*8.8],[-2.4,-2.4,s*6.5],.14,cream,br,8);
    B(1.6,2.2,1.3,2.0,s*9.02-.14,s*9.02+.2,black,br,.02); add(cyl(.13,.13,.34,10),s>0?lampG:lampR,1.95,1.66,s*9.18,br); add(cyl(.1,.14,.95,10),steel,2.7,.68,s*8.2,br); add(box(.4,.3,.5,.03),grey,2.7,1.25,s*8.2,br); });
  B(-3.7,4.3,2.55,2.95,-6.8,6.8,white,br,.05); B(-3.2,3.8,2.93,3.05,-6.3,6.3,T,br,.03);
  [.45,.95].forEach(h=>{ rod([4.1,2.95+h,-6.6],[4.1,2.95+h,6.6],.035,white,br,5); both(s=>rod([-3.5,2.95+h,s*6.6],[4.1,2.95+h,s*6.6],.035,white,br,5)); }); for(let i=0;i<=6;i++) rod([4.1,2.9,-6.6+i*2.2],[4.1,3.9,-6.6+i*2.2],.035,white,br,5); both(s=>{ for(let i=0;i<4;i++) rod([-3.5+i*1.9,2.9,s*6.6],[-3.5+i*1.9,3.9,s*6.6],.035,white,br,5); });
  // lattice-free signal mast, radars, domes, aerials
  frustum([[-1.2,-.7],[.2,-.7],[.2,.7],[-1.2,.7]],[[-.8,-.3],[-.1,-.3],[-.1,.3],[-.8,.3]],3.0,9.4,white,br); B(-.2,1.6,5.4,5.54,-1.1,1.1,grey,br,.02); B(-.2,1.3,7.6,7.72,-.8,.8,grey,br,.02); add(cyl(.2,.24,.5,12),grey,.95,5.78,0,br); add(cyl(.17,.2,.4,12),grey,.8,7.9,0,br);
  const r1=group(.95,6.15,0,br); r1.name='radar_1'; add(box(.36,.3,3.7,.05),white,0,0,0,r1); add(box(.05,.14,3.5,0),lampR,.2,0,0,r1);
  const r2=group(.8,8.22,0,br); r2.name='radar_2'; add(box(.3,.26,2.4,.05),white,0,0,0,r2);
  B(-.55,-.4,8.9,9.05,-2.6,2.6,white,br,.02); both(s=>{ rod([-.48,9,s*2.4],[-.48,10.6,s*2.4],.035,black,br,5); rod([-.48,9,s*1.3],[-.48,10.1,s*1.3],.035,black,br,5); rod([-2.9,2.95,s*5.6],[-3.0,7.2,s*5.7],.035,black,br,5); }); rod([-.45,9.3,0],[-.45,11.2,0],.07,white,br,8); add(cyl(.12,.12,.3,10),lampR,-.45,11.2,0,br);
  [[-2.4,3.8,.8],[-2.4,-3.9,.62],[1.8,4.4,.42],[1.8,-4.4,.42]].forEach(([x,z,r])=>{ add(cyl(r*.5,r*.6,.5,14),grey,x,3.2,z,br); add(new THREE.SphereGeometry(r,18,12),white,x,3.4+r*.85,z,br); });
  { const h=add(cyl(.2,.08,.8,14),mats.brass,1.2,3.65,-2.2,br); h.rotation.z=-PI/2; rod([1,2.95,-2.2],[1,3.65,-2.2],.05,steel,br); [-1.8,1.8].forEach(z=>{ rod([3.2,2.95,z],[3.2,3.6,z],.05,steel,br); const l=add(cyl(.24,.24,.35,16),grey,3.2,3.7,z,br); l.rotation.z=PI/2; const q=add(cyl(.21,.21,.03,16),mats.lamp,3.39,3.7,z,br); q.rotation.z=PI/2; }); }
  // funnel right behind the house: casing, team band, louvres, uptakes
  const fs=(a,b,z,c=.7)=>[[a,-z+c],[a+c,-z],[b-c,-z],[b,-z+c],[b,z-c],[b-c,z],[a+c,z],[a,z-c]];
  frustum(fs(-49.0,-45.6,3.0),fs(-48.6,-45.75,2.5),DK,27.6,white,house); frustum(fs(-48.75,-45.6,2.72),fs(-48.68,-45.62,2.62),23.6,25.2,T,house); frustum(fs(-48.72,-45.6,2.66),fs(-48.72,-45.6,2.66),26.6,27.8,black,house); [[-47.9,-1],[-47.9,1],[-46.7,-.6],[-46.7,.6],[-47.3,0]].forEach(([x,z],i)=>rod([x,27.4,z],[x-.15,28.8+(i%2)*.4,z],.24,steel,house,12));
  both(s=>{ for(let i=0;i<7;i++) BZ(s,-48,-46.4,16+i*.4,16.18+i*.4,2.55,2.83,black,house,0); }); [15,20.6,25.9].forEach(y=>{ B(-46.2,X0+.1,y,y+.12,-1,1,grey,house,0); both(s=>rod([-46.2,y+1.05,s*1],[X0,y+1.05,s*1],.04,white,house,5)); both(s=>rod([-45.4,y,s],[-45.4,y+1.05,s],.04,white,house,5)); });
  // enclosed lifeboats hanging in gravity davits, one each side of the house
  both(s=>{ const a=group(-39.6,16.2,s*9.0,house); a.name=s>0?'lifeboat_1':'lifeboat_2'; const b=add(new THREE.SphereGeometry(1,20,14),orange,0,0,0,a); b.scale.set(3.3,1.0,1.12); const c=add(new THREE.SphereGeometry(1,20,14),orange,-.1,.62,0,a); c.scale.set(2.5,.72,.92); add(box(6.3,.12,2.28,.02),black,0,.06,0,a); add(box(.9,.5,.9,.1),orange,-1.5,1.25,0,a); add(box(.6,.22,.94,0),glass,-1.42,1.3,0,a); both(k=>{ add(box(.55,.3,.06,0),glass,.7+k*.75,.72,s*.86,a); add(box(.14,.5,.14,0),steel,k*2.35,1.15,0,a); rod([k*2.35,1.3,0],[k*2.35,2.7,0],.035,black,a,4);
      rod([k*2.35,-1.6,-s*1.35],[k*2.35,2.2,-s*1.35],.15,white,a,8); rod([k*2.35,2.1,-s*1.35],[k*2.35,2.85,-s*.75],.14,white,a,8); rod([k*2.35,2.85,-s*.75],[k*2.35,2.75,s*.15],.13,white,a,8); add(box(.5,.35,.6,.03),grey,k*2.35,-1.5,-s*1.3,a); rod([k*2.35,-1.6,-s*1.3],[k*2.35,-1.6,-s*2.4],.12,white,a,6); }); rod([-2.35,2.0,-s*1.35],[2.35,2.0,-s*1.35],.09,white,a,6); });
  { const g=group(-47.4,DK+2.2,5.8,house); g.name='rescueboat'; const b=add(new THREE.SphereGeometry(1,16,10),orange,0,0,0,g); b.scale.set(2,.5,.8); add(box(1.2,.4,.7,.05),grey,-.3,.4,0,g); add(box(2.6,.12,.9,0),steel,0,-.5,0,g); both(k=>rod([k*1,-2.2,0],[k*1,-.45,0],.1,steel,g,8)); rod([1.9,-2.2,.2],[1.9,2.4,.2],.18,white,g,10); rod([1.9,2.3,.2],[0,2.9,.2],.12,white,g,8); rod([0,2.9,.2],[0,.4,0],.03,black,g,4); }

  // ---------- mooring decks, breakwater, foremast ----------
  const winch=(x,y,z)=>{ B(x-.85,x+.85,y,y+.2,z-1.5,z+1.5,steel,hull,.02); zc(.45,1.2,x,y+.8,z-.3,rope,hull,16); [-.95,.35].forEach(d=>zc(.72,.1,x,y+.8,z+d,hatchM,hull,18)); B(x-.45,x+.45,y+.15,y+1.15,z+.6,z+1.2,hatchM,hull,.04); zc(.28,.4,x,y+.8,z-1.25,steel,hull,14); };
  const bitt=(x,y,z)=>{ B(x-.75,x+.75,y,y+.12,z-.32,z+.32,black,hull,0); both(k=>{ add(cyl(.2,.2,.8,12),black,x+k*.42,y+.45,z,hull); add(cyl(.27,.27,.1,12),black,x+k*.42,y+.85,z,hull); }); };
  both(s=>{ winch(43.6,FC,s*2.6); bitt(41.2,FC,s*6.0); bitt(46.6,FC,s*2.9); B(45.0,45.6,FC,FC+.5,s*1.2-.35,s*1.2+.35,steel,hull,.03); rod([44.4,FC+.8,s*2.0],[45.3,FC+.4,s*1.25],.09,black,hull,6); bitt(-66.6,DK,s*2.8); bitt(-66.3,DK,s*7.0); bitt(-50.0,DK,s*8.4); bitt(-31.9,DK,s*8.9); bitt(37.6,DK,s*6.9);
    add(cyl(.3,.3,1.0,14),white,41.6,FC+.5,s*4.2,hull); const c=add(cyl(.42,.42,.5,14),white,41.75,FC+1.1,s*4.2,hull); c.rotation.z=PI/2;
    slab([[40.2,FC-.02,s*.02],[39.5,FC-.02,s*6.9],[39.5,FC+2.3,s*6.7],[40.4,FC+2.6,s*.02]],.09,white,hull); [1.6,3.4,5.2].forEach(z=>extrude([[40.15-z*.1,FC],[41.2-z*.1,FC],[40.25-z*.1,FC+2.1]],.1,white,s*z,hull,0));
    for(let i=0;i<3;i++){ const t=add(new THREE.TorusGeometry(.5-i*.05,.07,6,18),rope,42.0,FC+.07+i*.1,s*1.6,hull); t.rotation.x=PI/2; } });
  rod([42.3,FC,0],[42.3,FC+8,0],.32,white,hull,14,.18); both(s=>rod([42.3,FC+5.4,0],[40.7,FC,s*2.6],.08,white,hull,8)); B(42.1,43.1,FC+5.6,FC+5.72,-.7,.7,grey,hull,0); B(42.2,42.4,FC+6.8,FC+6.95,-1.4,1.4,white,hull,0); both(s=>B(42.2,42.6,FC+6.45,FC+6.82,s*1.15-.2,s*1.15+.2,pale,hull,.02)); add(cyl(.14,.14,.35,10),pale,42.3,FC+8.1,0,hull); for(let i=0;i<13;i++) B(41.9,42.08,FC+.5+i*.4,FC+.55+i*.4,-.22,.22,steel,hull,0); rod([50.6,BW+.1,0],[50.9,BW+3.6,0],.07,white,hull,8);
  // name in strokes on both bows and the transom
  const nm=strokes(1.35,.16,1.75), on=(x,y,s)=>[x,y,s*(hw(x,y)+.03)];
  both(s=>GL.forEach((c,i)=>c.forEach(q=>{ const f=(u,v)=>on(36.2+s*((i-1)*1.9+(u-.5)*1.5),5.75+v*1.5,s); rod(f(q[0],q[1]),f(q[2],q[3]),.09,white,hull,4); })));
  { const m=add(nm,white,-67.60,6.35,0,hull); m.rotation.y=-PI/2; }
  root.children.forEach(o=>{ o.position.x+=8; });   // hull centred on the origin
}});
