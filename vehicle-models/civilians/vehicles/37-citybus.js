registerVehicle({ id:'citybus', nation:'United States', name:'City Bus', role:'Low-floor 12 m transit bus with rooftop air conditioning', build(K){
  // ---------- local helpers ----------
  const {THREE, mats, M, paint, lin, add, box, cyl, extrude, plate, frustum, group, root} = K;
  const T = mats.team, PI = Math.PI;
  const mir = f => { f(1); f(-1); };
  const chrome = M(0xc9ced0,{roughness:0.35,metalness:0.25}), alu = M(0xa4abae,{roughness:0.5,metalness:0.15});
  const black = M(0x1c1e20,{roughness:0.75}), under = M(0x24272a), seamM = M(0x3a3d3f);
  const headL = M(0xfff6dc,{roughness:0.3,emissive:lin(0x6b6450)}), tailL = M(0xc81d16,{roughness:0.4,emissive:lin(0x4a0805)}), amber = M(0xf39a12,{roughness:0.4,emissive:lin(0x5a3000)});
  const glass = M(0x1d4358,{roughness:0.3}), glassHi = M(0x3d7590,{roughness:0.3});
  // piecewise-linear table lookup, x ascending
  const tbl = (t,x) => { if(x<=t[0][0]) return t[0][1]; for(let i=1;i<t.length;i++) if(x<=t[i][0]){ const a=t[i-1],b=t[i]; return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]); } return t[t.length-1][1]; };
  function mesh3(pos, mat, parent=root){
    let v=0; for(let i=0;i<pos.length;i+=9){ const [a,b,c,d,e,f,g,h,k]=pos.slice(i,i+9); v+=a*(e*k-f*h)-b*(d*k-f*g)+c*(d*h-e*g); }
    if(v<0) for(let i=0;i<pos.length;i+=9) for(let q=0;q<3;q++){ const s=pos[i+3+q]; pos[i+3+q]=pos[i+6+q]; pos[i+6+q]=s; }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.computeVertexNormals();
    const n=pos.length/3, uv=new Float32Array(n*2); for(let i=0;i<n;i++){ uv[i*2]=pos[i*3]+pos[i*3+2]*0.7; uv[i*2+1]=pos[i*3+1]+pos[i*3+2]*0.7; }
    g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); return add(g,mat,0,0,0,parent);
  }
  // body shell from cross-sections: each ring is the right half [x,y,z] listed bottom to top, mirrored to the left
  function loft(rings, mat, parent=root){
    const R=rings.map(r=>r.concat(r.slice().reverse().map(p=>[p[0],p[1],-p[2]]))), m=R[0].length, pos=[];
    const t=(a,b,c)=>pos.push(...a,...b,...c);
    for(let i=0;i<R.length-1;i++) for(let j=0;j<m;j++){ const k=(j+1)%m,A=R[i][j],B=R[i][k],C=R[i+1][k],D=R[i+1][j]; if(j<m/2){ t(A,B,C); t(A,C,D); } else { t(A,B,D); t(B,C,D); } }
    const cap=(r,f)=>{ const c=[0,1,2].map(q=>r.reduce((s,p)=>s+p[q],0)/m); for(let j=0;j<m;j++){ const k=(j+1)%m; f?t(c,r[k],r[j]):t(c,r[j],r[k]); } };
    cap(R[0],true); cap(R[R.length-1],false); return mesh3(pos,mat,parent);
  }
  // flat panel through 3D points, thickness +-t about its plane (half sunk into the surface it lies on)
  function panel(pts, t, mat, parent=root){
    const n=[0,0,0], L=pts.length; for(let i=0;i<L;i++){ const a=pts[i],b=pts[(i+1)%L]; n[0]+=(a[1]-b[1])*(a[2]+b[2]); n[1]+=(a[2]-b[2])*(a[0]+b[0]); n[2]+=(a[0]-b[0])*(a[1]+b[1]); }
    const l=Math.hypot(...n)||1, o=n.map(v=>v/l*t), A=pts.map(p=>p.map((v,i)=>v+o[i])), B=pts.map(p=>p.map((v,i)=>v-o[i])), pos=[];
    for(let i=1;i<L-1;i++){ pos.push(...A[0],...A[i],...A[i+1]); pos.push(...B[0],...B[i+1],...B[i]); }
    for(let i=0;i<L;i++){ const j=(i+1)%L; pos.push(...A[i],...B[i],...B[j]); pos.push(...A[i],...B[j],...A[j]); }
    return mesh3(pos,mat,parent);
  }
  function rod(a, b, r, mat, seg=6, parent=root){
    const p=new THREE.Vector3(...a), q=new THREE.Vector3(...b), d=q.clone().sub(p), m=add(new THREE.CylinderGeometry(r,r,d.length(),seg),mat,0,0,0,parent);
    m.position.copy(p).add(q).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()); return m;
  }
  const line = (pts, r, mat, seg=4, parent=root) => { for(let i=0;i<pts.length-1;i++) rod(pts[i],pts[i+1],r,mat,seg,parent); };
  const B = (w,h,d,mat,x,y,z,parent=root,bev=0.02) => add(box(w,h,d,bev),mat,x,y,z,parent);
  const cz = (r,w,mat,x,y,z,seg=12,parent=root) => { const m=add(cyl(r,r,w,seg),mat,x,y,z,parent); m.rotation.x=PI/2; return m; };
  const cx = (r,w,mat,x,y,z,seg=12,parent=root) => { const m=add(cyl(r,r,w,seg),mat,x,y,z,parent); m.rotation.z=PI/2; return m; };
  // half-ring arch in the side plane
  function arch(x, y, r1, r2, a0, a1, d, mat, z){
    const s=new THREE.Shape(), N=12; for(let i=0;i<=N;i++){ const a=a0+(a1-a0)*i/N; s[i?'lineTo':'moveTo'](x+Math.cos(a)*r2,y+Math.sin(a)*r2); } for(let i=N;i>=0;i--){ const a=a0+(a1-a0)*i/N; s.lineTo(x+Math.cos(a)*r1,y+Math.sin(a)*r1); }
    const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}); g.translate(0,0,-d/2); return add(g,mat,0,0,z);
  }
  // lettering on a thin plate; face: 'R','L','F','B' (right, left, front, back)
  function label(txt, w, h, bg, fg, x, y, z, face, size=0.72, parent=root){
    const cv=document.createElement('canvas'); cv.height=128; cv.width=Math.max(32,Math.min(2048,Math.round(128*w/h)));
    const g=cv.getContext('2d'); if(bg){ g.fillStyle=bg; g.fillRect(0,0,cv.width,128); } g.fillStyle=fg; g.textAlign='center'; g.textBaseline='middle'; g.font='900 '+Math.round(128*size)+'px Arial, sans-serif'; g.fillText(txt,cv.width/2,68,cv.width*0.94);
    const t=new THREE.CanvasTexture(cv); t.encoding=THREE.sRGBEncoding; t.anisotropy=8;
    const m=add(bg?new THREE.BoxGeometry(w,h,0.02):new THREE.PlaneGeometry(w,h).translate(0,0,0.012),new THREE.MeshStandardMaterial(Object.assign({map:t,roughness:0.7},bg?{}:{transparent:true,alphaTest:0.4})),x,y,z,parent);
    m.rotation.y={R:0,L:PI,F:PI/2,B:-PI/2}[face]; return m;
  }
  // wheel in its own group, tread blocks, rim, spokes, nuts. outer face looks away from the centreline
  function wheel(n, x, z, o){
    const {r,w,spokes=6,rimM=alu,rimR=0.62,dual=0,treads=20,cap=chrome}=o, s=Math.sign(z), g=group(x,r,z); g.name='wheel_'+n;
    const tyre=zz=>{
      const pr=[[r*rimR,-w/2],[r*0.9,-w/2],[r*0.965,-w*0.38],[r*0.965,w*0.38],[r*0.9,w/2],[r*rimR,w/2]].map(p=>new THREE.Vector2(...p));
      const lg=new THREE.LatheGeometry(pr,24); lg.rotateX(PI/2); add(lg,mats.rubber,0,0,zz,g);
      for(let i=0;i<treads;i++) for(const q of [0,1]){ const a=(i+q/2)/treads*PI*2, h=r*0.06, b=add(new THREE.BoxGeometry(r*0.2,h,w*0.42),mats.pad,Math.sin(a)*(r-h/2),-Math.cos(a)*(r-h/2),zz+(q?-1:1)*w*0.23,g); b.rotation.z=a; }
      cz(r*(rimR+0.02),w*0.7,under,0,0,zz,20,g);
    };
    tyre(0); if(dual) tyre(-s*dual);
    const f=s*w*0.36; const rg=add(new THREE.TorusGeometry(r*(rimR-0.02),r*0.045,6,24),rimM,0,0,s*w*0.46,g);
    for(let i=0;i<spokes;i++){ const a=(i+0.5)/spokes*PI*2, b=add(box(r*(rimR-0.08),r*(o.sw||0.16),w*0.12,0.01),rimM,Math.cos(a)*r*rimR*0.5,Math.sin(a)*r*rimR*0.5,f+s*w*0.04,g); b.rotation.z=a; }
    cz(r*0.21,w*0.2,rimM,0,0,f+s*w*0.04,12,g); cz(r*0.1,w*0.14,cap,0,0,f+s*w*0.15,8,g);
    for(let i=0;i<5;i++){ const a=i/5*PI*2+0.3; cz(r*0.026,w*0.08,chrome,Math.cos(a)*r*0.155,Math.sin(a)*r*0.155,f+s*w*0.16,6,g); }
    return g;
  }
  // body bottom line that lifts over the wheel arches, plus the x stations it needs
  const archY = (x,sill,A) => A.reduce((y,a)=>{ const d=a.R*a.R-(x-a.x)**2; return d>0?Math.max(y,a.y+Math.sqrt(d)):y; },sill);
  const archXs = (sill,A) => A.flatMap(a=>{ const e=Math.sqrt(a.R*a.R-(sill-a.y)**2), l=[]; for(let i=0;i<=10;i++) l.push(a.x+e*Math.cos(PI*i/10)); return l; });
  const uniq = xs => [...xs].sort((a,b)=>a-b).filter((x,i,l)=>!i||x-l[i-1]>0.012);
  const W = paint(0xeceff0), grey = M(0xb9c0c3), dkg = M(0x4a5054,{roughness:0.7}), roofW = M(0xdfe3e4);
  const r=0.5, FX=3.35, RX=-2.80, S=0.34, Z=1.275, A=[{x:FX,y:r,R:0.62},{x:RX,y:r,R:0.62}];
  // ---------- body ----------
  const prof=[[S,1.22],[0.52,Z],[2.72,Z],[2.90,1.20],[2.99,1.02],[3.02,0]];
  const fx=y=>6.02-0.055*Math.max(0,y-1.0)-0.10*Math.max(0,y-2.45), rx=y=>-6.0+0.03*Math.max(0,y-1.0);
  const ring=x=>prof.map(([y,z],i)=>[x,i<2?Math.max(y,archY(x,S,A)):y,z]);
  loft([prof.map(([y,z])=>[rx(y),y,z*0.94]),...uniq([-5.80,-4.5,0,1.5,5.55,...archXs(S,A).filter(x=>A.some(a=>Math.abs(x-a.x)<a.R-0.02)),...A.flatMap(a=>[a.x-a.R-0.001,a.x-a.R+0.0125,a.x+a.R-0.0125,a.x+a.R+0.001])]).map(ring),prof.map(([y,z])=>[5.86-0.03*Math.max(0,y-1),y,z*0.965]),prof.map(([y,z])=>[fx(y),y,z*0.86])],W);
  // ---------- flanks ----------
  mir(s=>{
    const z=s*(Z+0.004), arc=(X,R)=>{ const l=[]; for(let i=0;i<=12;i++){ const q=PI*i/12; const p=[X+Math.cos(q)*R,r+Math.sin(q)*R]; if(p[1]>0.70) l.push(p); } return l; };
    // team band: sweeps up over the whole tail
    extrude([[5.55,1.17],[-4.20,1.17],[-4.86,2.72],[-5.80,2.72],[-5.80,0.54],[-3.72,0.54],[-3.64,0.70],...arc(RX,0.66).reverse(),...arc(FX,0.66).reverse(),[5.55,0.70]].map(p=>p),0.03,T,z,root,0.004);
    // glass ribbon
    extrude([[5.50,1.23],[-4.10,1.23],[-4.68,2.60],[5.50,2.60]],0.03,black,z,root,0.004);
    const bays=s>0?[[4.02,3.02],[2.98,2.00],[1.96,0.98],[0.94,-0.04],[-1.50,-2.78],[-2.82,-4.04]]:[[4.02,2.88],[2.84,1.70],[1.66,0.52],[0.48,-0.66],[-0.70,-1.84],[-1.88,-3.02],[-3.06,-4.04]];
    bays.forEach(([a,b],i)=>{ const x=(a+b)/2,w=a-b-0.07; B(w,0.80,0.03,glass,x,1.70,z+s*0.012,root,0.012); B(w,0.32,0.03,glass,x,2.32,z+s*0.012,root,0.01); B(w+0.02,0.025,0.03,dkg,x,2.13,z+s*0.018,root,0.004);
      panel([[x-0.12,1.32,z+s*0.030],[x+0.22,2.09,z+s*0.030],[x+0.40,2.09,z+s*0.030],[x+0.06,1.32,z+s*0.030]],0.003,glassHi); if(i%2) B(0.07,0.03,0.03,alu,x,2.20,z+s*0.025,root,0.004); });
    panel([[-4.11,1.32,z+s*0.016],[-4.11,2.48,z+s*0.016],[-4.56,2.48,z+s*0.016]],0.012,glass);
    // wheel arches, skirts, lamps
    for(const X of [FX,RX]) arch(X,r,0.61,0.68,-0.2,PI+0.2,0.07,black,s*1.255);
    B(1.9,0.05,0.04,black,5.55-1.0-0.02+0.05,0.44,s*1.255,root,0.008); B(4.75,0.05,0.04,black,0.27,0.44,s*1.255,root,0.008); B(2.2,0.05,0.04,black,-4.68,0.44,s*1.255,root,0.008);
    for(const x of [2.2,1.2,-3.9]) line([[x,0.50,z],[x,0.68,z]],0.008,seamM); 
    for(const x of [5.62,1.3,-1.75]) B(0.12,0.05,0.04,amber,x,0.60,z,root,0.008); B(0.12,0.05,0.04,tailL,-5.6,0.60,z+s*0.012,root,0.008);
    for(const x of [5.0,1.6,-1.6,-4.4]) B(0.11,0.045,0.04,x<-4?tailL:amber,x,2.80,s*1.245,root,0.008);
    // rabbit-ear mirrors
    line([[5.70,2.80,s*1.12],[6.10,2.86,s*1.34],[6.26,2.70,s*1.42]],0.032,black,6); B(0.15,0.50,0.27,black,6.27,2.42,s*1.43,root,0.035); B(0.02,0.27,0.21,glassHi,6.19,2.50,s*1.43,root,0.004); B(0.02,0.11,0.21,glassHi,6.19,2.28,s*1.43,root,0.004);
    // rear flank intake louvres
    B(0.72,0.50,0.03,black,-5.30,1.02,z+s*0.014,root,0.01); for(let i=0;i<5;i++) B(0.66,0.03,0.03,dkg,-5.30,0.84+i*0.09,z+s*0.028,root,0.004);
  });
  label('CITY BUS',1.55,0.34,null,'#ffffff',1.3,0.935,1.297,'R',0.95); label('CITY BUS',1.55,0.34,null,'#ffffff',0.2,0.935,-1.297,'L',0.95);
  label('42',0.72,0.52,null,'#ffffff',-5.28,2.10,1.297,'R',1.0); label('42',0.72,0.52,null,'#ffffff',-5.28,2.10,-1.297,'L',1.0);
  label('42 DOWNTOWN',1.10,0.20,'#0c0d0d','#ffb020',3.5,2.44,1.306,'R',0.8);
  // driver's window
  B(1.16,1.06,0.03,glass,4.72,1.83,-1.292,root,0.015); B(0.03,1.06,0.03,black,4.72,1.83,-1.300,root,0.004); panel([[4.80,1.34,-1.31],[5.0,2.33,-1.31],[5.16,2.33,-1.31],[4.96,1.34,-1.31]],0.003,glassHi);
  // ---------- doors, right: double leaves ----------
  for(const [nm,x0,w] of [['door_front',4.77,1.26],['door_rear',-0.77,1.32]]){ const d=group(x0,0.40,Z+0.012); d.name=nm; B(w,2.22,0.04,black,0,1.11,0,d,0.02);
    for(const q of [1,-1]){ const x=q*w*0.24; B(w*0.44,2.08,0.045,dkg,x,1.10,0.006,d,0.015); B(w*0.44-0.10,1.90,0.045,glass,x,1.12,0.014,d,0.015); rod([q*0.10,0.72,0.055],[q*0.10,1.45,0.055],0.016,M(0xf2c12e),6,d); for(const y of [0.72,1.45]) rod([q*0.10,y,0.02],[q*0.10,y,0.055],0.014,alu,6,d); panel([[x-0.10,0.95,0.041],[x+0.06,1.95,0.041],[x+0.15,1.95,0.041],[x-0.01,0.95,0.041]],0.003,glassHi,d); }
    B(0.03,2.08,0.03,mats.rubber,0,1.10,0.025,d,0.004); B(w,0.05,0.14,M(0xf2c12e),0,-0.005,-0.05,d,0.008); B(0.30,0.05,0.05,amber,0,2.26,0.0,d,0.01);
  }
  // ---------- front ----------
  const F=(y,z,o=0)=>[fx(y)+o,y,z];
  panel([F(1.18,1.06),F(2.45,1.06),F(2.45,-1.06),F(1.18,-1.06)],0.02,black); panel([F(2.45,1.05),F(2.86,0.98),F(2.86,-0.98),F(2.45,-1.05)],0.02,black);
  mir(s=>{ panel([F(1.25,s*0.025),F(1.25,s*1.00),F(2.40,s*1.00),F(2.40,s*0.025)],0.032,glass); panel([F(1.25,s*0.48),F(2.40,s*0.74),F(2.40,s*0.90),F(1.25,s*0.64)],0.036,glassHi); line([F(1.16,s*0.18,0.03),F(1.32,s*0.70,0.05),F(1.95,s*0.62,0.05)],0.015,black);
    panel([[-5.80,0.54,s*1.277],[-5.80,2.70,s*1.277],[-5.95,2.70,s*1.204],[-5.99,1.0,s*1.202],[-5.99,0.54,s*1.202]],0.014,T);
    panel([[5.56,0.70,s*1.277],[5.56,1.17,s*1.277],[5.86,1.17,s*1.233],[5.86,0.70,s*1.233]],0.013,T); panel([[5.86,0.93,s*1.233],[5.86,1.17,s*1.233],[6.01,1.17,s*1.10],[6.02,0.93,s*1.10]],0.013,T);
    // glass wraps round the corner posts
    panel([[5.62,1.25,s*1.268],[5.62,2.40,s*1.268],[5.82,2.40,s*1.236],[5.84,1.25,s*1.236]],0.012,black);
    B(0.10,0.24,0.44,black,6.00,0.80,s*0.84,root,0.03); cx(0.085,0.06,headL,6.05,0.82,s*0.92,12); cx(0.085,0.06,headL,6.05,0.82,s*0.72,12); B(0.04,0.035,0.38,amber,6.05,0.705,s*0.83,root,0.006); });
  { const m=label('42 DOWNTOWN',1.80,0.31,'#0c0d0d','#ffb020',fx(2.66)+0.018,2.66,0,'F',0.85); m.rotation.set(0,PI/2,0,'YXZ'); m.rotation.x=-0.153; }
  B(0.05,0.36,1.24,T,6.02,0.97,0,root,0.015); mir(s=>panel([[6.03,1.15,s*0.60],[6.03,1.15,s*1.07],[6.03,0.95,s*1.07],[6.03,0.95,s*0.60]],0.02,T));
  B(0.20,0.26,2.24,dkg,6.02,0.50,0,root,0.05); mir(s=>{ const m=B(0.42,0.26,0.14,dkg,5.87,0.50,s*1.17,root,0.04); m.rotation.y=s*0.55; B(0.05,0.08,0.18,headL,6.12,0.50,s*0.88,root,0.01); }); label('T-4217',0.36,0.15,'#f2f0e6','#24354c',6.125,0.50,0,'F',0.68);
  // folding bike rack, stowed upright on the nose; hinge at the group origin
  const bk=group(6.16,0.50,0); bk.name='bike_rack'; mir(s=>{ rod([-0.10,0,s*0.40],[0.04,0,s*0.40],0.035,black,6,bk); rod([0.03,0,s*0.40],[0.05,0.66,s*0.40],0.022,alu,6,bk); rod([0.10,0.62,s*0.52],[0.10,0.30,s*0.70],0.018,alu,6,bk); });
  for(const y of [0.10,0.34,0.62]) rod([0.05,y,-0.86],[0.05,y,0.86],0.022,alu,6,bk); for(const q of [1,-1]) for(const y of [0.10,0.34]) rod([0.05,y,q*0.86],[0.05,y+0.16,q*0.94],0.022,alu,6,bk); for(const z of [-0.62,-0.2,0.2,0.62]) rod([0.05,0.10,z],[0.05,0.62,z],0.014,alu,6,bk);
  mir(s=>rod([0.05,0.62,s*0.52],[0.10,0.62,s*0.52],0.018,alu,6,bk)); rod([0.10,0.30,-0.70],[0.10,0.30,0.70],0.014,black,6,bk); rod([0.05,0.34,0],[0.11,0.29,0],0.02,black,6,bk);
  // ---------- tail ----------
  panel([[-6.005,0.72,1.18],[-6.005,1.0,1.18],[-5.955,2.70,1.18],[-5.955,2.70,-1.18],[-6.005,1.0,-1.18],[-6.005,0.72,-1.18]],0.025,T);
  B(0.05,0.92,1.62,black,-6.02,1.24,0,root,0.02); for(let i=0;i<9;i++){ const m=B(0.05,0.045,1.52,dkg,-6.045,0.86+i*0.095,0,root,0.006); m.rotation.z=0.4; } B(0.06,0.88,0.05,black,-6.05,1.24,0,root,0.01); for(const z of [-0.70,0.70]) B(0.05,0.10,0.07,alu,-6.055,1.24,z,root,0.008);
  B(0.05,0.62,1.76,black,-5.995,2.18,0,root,0.02); B(0.05,0.52,1.64,glass,-6.008,2.18,0,root,0.02); panel([[-6.036,1.93,-0.30],[-6.036,2.43,-0.05],[-6.036,2.43,0.15],[-6.036,1.93,-0.10]],0.003,glassHi); label('42',0.46,0.25,'#0c0d0d','#ffb020',-6.035,2.27,0.55,'B',0.95);
  mir(s=>{ B(0.05,0.92,0.22,black,-6.02,1.28,s*1.02,root,0.02); cx(0.085,0.05,tailL,-6.045,1.60,s*1.02,12); cx(0.085,0.05,tailL,-6.045,1.39,s*1.02,12); cx(0.085,0.05,amber,-6.045,1.18,s*1.02,12); cx(0.07,0.05,headL,-6.045,0.98,s*1.02,12); B(0.05,0.06,0.20,tailL,-5.96,2.78,s*0.9,root,0.01); });
  B(0.05,0.06,0.42,tailL,-5.96,2.79,0,root,0.01); B(0.20,0.28,2.30,dkg,-6.02,0.55,0,root,0.05); label('T-4217',0.36,0.15,'#f2f0e6','#24354c',-6.13,0.56,0,'B',0.68);
  // ---------- roof: AC packs, fairings, hatch ----------
  const fan=(x,y,z,q)=>{ add(cyl(q,q,0.05,16),black,x,y,z); const t=add(new THREE.TorusGeometry(q,0.022,6,18),grey,x,y+0.03,z); t.rotation.x=PI/2; for(let i=0;i<3;i++){ const b=B(q*1.8,0.015,q*0.24,dkg,x,y+0.03,z,root,0); b.rotation.y=i*PI/3; } add(cyl(q*0.25,q*0.25,0.05,8),grey,x,y+0.03,z); for(const k of [0.62]){ const t2=add(new THREE.TorusGeometry(q*k,0.010,4,14),grey,x,y+0.045,z); t2.rotation.x=PI/2; } };
  const pod=(x,L,w,h,n)=>{ const o=(e,k)=>[[x-L/2+e,-w/2+k],[x+L/2-e,-w/2+k],[x+L/2-e,w/2-k],[x-L/2+e,w/2-k]]; B(L+0.08,0.06,w+0.08,dkg,x,3.03,0,root,0.01); frustum(o(0,0),o(0.16,0.10),3.04,3.04+h,roofW);
    for(let i=0;i<n;i++) mir(s=>fan(x-L/2+(i+0.5)*(L/n)*0.94+L*0.03,3.055+h,s*w*0.24,Math.min(0.27,L/n*0.36)));
    mir(s=>{ for(let i=0;i<7;i++) B(0.06,h*0.55,0.04,black,x-L*0.36+i*L*0.12,3.04+h*0.45,s*(w/2-0.035),root,0.006); }); };
  pod(2.55,2.35,1.62,0.27,3); pod(-3.95,2.0,1.62,0.27,2);
  B(2.10,0.18,1.50,dkg,-1.05,3.09,0,root,0.05); for(let i=0;i<4;i++) B(0.46,0.05,1.40,grey,-1.05-0.78+i*0.52,3.19,0,root,0.012); for(let i=0;i<4;i++) mir(s=>B(0.08,0.02,0.10,black,-1.05-0.78+i*0.52,3.22,s*0.55,root,0.003));
  mir(s=>{ panel([[5.30,3.012,s*0.92],[-5.60,3.012,s*0.92],[-5.60,2.945,s*1.12],[5.30,2.945,s*1.12]],0.02,T); rod([1.35,3.07,s*0.62],[0.02,3.07,s*0.62],0.03,grey,6); rod([-2.12,3.07,s*0.62],[-2.95,3.07,s*0.62],0.03,grey,6); });
  B(0.70,0.06,0.70,grey,0.62,3.05,0,root,0.015); B(0.56,0.05,0.56,dkg,0.62,3.09,0,root,0.015);
  B(1.0,0.02,1.1,T,4.62,3.03,0,root,0.004); B(0.26,0.10,0.16,black,5.46,3.06,0,root,0.03); add(cyl(0.012,0.012,0.34,5),black,4.0,3.18,0.55); add(cyl(0.05,0.06,0.05,8),black,4.0,3.03,0.55); { const m=label('42',1.0,0.86,null,'#ffffff',4.62,3.034,0,'R',1.0); m.rotation.set(-PI/2,0,0); } 
  add(cyl(0.07,0.07,0.22,8),alu,-5.45,3.08,-0.6); add(cyl(0.05,0.05,0.24,8),black,-5.45,3.09,-0.6); B(0.44,0.10,0.8,grey,-5.45,3.05,0.25,root,0.03);
  // ---------- running gear ----------
  B(4.6,0.22,2.2,under,0.27,0.40,0); B(1.7,0.22,2.1,under,4.95,0.42,0); B(2.1,0.24,2.0,under,-4.70,0.44,0); for(const X of [FX,RX]){ B(1.15,0.6,1.1,under,X,0.92,0); rod([X,r,-0.95],[X,r,0.95],0.08,black,8); }
  mir(s=>{ B(0.03,0.36,0.42,mats.rubber,RX-0.72,0.38,s*0.98,root,0.006); B(0.03,0.34,0.32,mats.rubber,FX-0.71,0.38,s*1.04,root,0.006); });
  const wo={r,w:0.29,spokes:8,sw:0.14,rimM:alu,cap:black,treads:22};
  wheel(1,FX,1.08,wo); wheel(2,FX,-1.08,wo); wheel(3,RX,1.08,{...wo,dual:0.32}); wheel(4,RX,-1.08,{...wo,dual:0.32});
}});
