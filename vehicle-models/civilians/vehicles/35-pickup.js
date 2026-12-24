registerVehicle({ id:'pickup', nation:'United States', name:'Work Pickup', role:'Full-size crew-cab truck with tool boxes and ladder rack', build(K){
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
  const W = paint(0xe9e7df), diam = M(0xaeb5b8,{roughness:0.45,metalness:0.2}), orange = M(0xf07c1a), rackM = M(0x2b2f32,{roughness:0.6});
  const wr=0.43, FX=1.95, RX=-1.80, A=[{x:FX,y:wr,R:0.55},{x:RX,y:wr,R:0.55}], SILL=0.52;
  // ---------- front end and cab lower body ----------
  const hoodY=[[-0.95,1.27],[1.2,1.27],[1.5,1.31],[2.5,1.27],[2.72,1.22],[2.84,1.12]], wid=[[-0.95,1],[2.35,1],[2.72,0.975],[2.84,0.93]];
  loft(uniq([-0.95,-0.4,0.2,0.8,1.2,1.5,2.5,2.72,2.84,...archXs(SILL,[A[0]])]).map(x=>{ const y=archY(x,SILL,[A[0]]),h=tbl(hoodY,x),k=tbl(wid,x); return [[x,y,0.95*k],[x,Math.max(y,0.70),k],[x,h-0.09,k],[x,h-0.01,0.95*k],[x,h+0.02,0.78*k],[x,h+0.045,0]]; }),W);
  // hood power bulge + team stripes
  loft([1.28,1.55,2.45,2.66].map((x,i)=>{ const h=tbl(hoodY,x)+0.03; return [[x,h-0.05,0.56],[x,h+[0.01,0.05,0.05,0.0][i],0.47],[x,h+[0.02,0.06,0.06,0.01][i],0]]; }),W);
for(const [a,b] of [[[1.29,1.336],[1.55,1.401]],[[1.55,1.401],[2.45,1.364]],[[2.45,1.364],[2.655,1.279]]]) panel([[...a,0.30],[...b,0.30],[...b,-0.30],[...a,-0.30]],0.012,T);
  mir(s=>{ B(0.42,0.03,0.11,black,1.95,1.365,s*0.40,root,0.01); line([[1.25,1.325,s*0.72],[2.60,1.29,s*0.72]],0.008,seamM); });
  // ---------- cab ----------
  const zs=y=>0.945-0.2*(y-1.26)/0.7;
  const roof=[[-0.93,1.30],[-0.82,1.88],[-0.70,1.94],[-0.2,1.965],[0.30,1.95],[0.52,1.88],[1.22,1.29]];
  loft(roof.map(([x,h],i)=>{ const c=(i>1&&i<5)?0.025:0; return [[x,1.22,zs(1.22)],[x,h-0.04,zs(h-0.04)],[x,h,zs(h)-0.05],[x,h+c,0]]; }),W);
  const wsP=(t,z)=>[1.22-0.70*t,1.29+0.59*t,z];
  panel([wsP(0.08,0.86),wsP(0.95,0.71),wsP(0.95,-0.71),wsP(0.08,-0.86)],0.012,black);
  panel([wsP(0.13,0.82),wsP(0.90,0.68),wsP(0.90,-0.68),wsP(0.13,-0.82)],0.02,glass);
  panel([wsP(0.30,0.55),wsP(0.88,0.30),wsP(0.88,0.12),wsP(0.30,0.36)],0.024,glassHi);
  const rwP=(t,z)=>[-0.93+0.11*t,1.30+0.58*t,z];
  panel([rwP(0.12,0.76),rwP(0.9,0.66),rwP(0.9,-0.66),rwP(0.12,-0.76)],0.018,glass);
  mir(s=>rod([-0.935,1.36,s*0.22],[-0.84,1.83,s*0.20],0.014,black));
  mir(s=>{
    const P=(a,t,m)=>panel(a.map(([x,y])=>[x,y,s*(zs(y)+0.002)]),t,m);
    P([[1.02,1.29],[0.50,1.855],[0.06,1.885],[0.06,1.29]],0.010,black); P([[-0.02,1.29],[-0.02,1.885],[-0.70,1.86],[-0.79,1.29]],0.010,black);
    P([[0.93,1.325],[0.47,1.825],[0.09,1.85],[0.09,1.325]],0.018,glass); P([[-0.05,1.325],[-0.05,1.85],[-0.67,1.83],[-0.75,1.325]],0.018,glass);
    P([[0.62,1.33],[0.36,1.82],[0.26,1.825],[0.48,1.33]],0.022,glassHi); P([[-0.24,1.33],[-0.30,1.84],[-0.40,1.835],[-0.36,1.33]],0.022,glassHi);
    // doors: cut lines, handles, mouldings
    const z=s*1.002; line([[1.10,1.20,z],[1.10,0.62,z],[0.03,0.58,z],[0.03,1.24,z]],0.010,seamM); line([[0.03,0.58,z],[-0.84,0.58,z],[-0.84,1.24,z]],0.010,seamM);
    for(const x of [0.20,-0.68]){ B(0.20,0.075,0.02,black,x,1.215,s*0.99,root,0.008); B(0.18,0.04,0.045,chrome,x,1.215,s*1.005,root,0.008); }
    B(1.05,0.07,0.03,black,0.57,0.75,s*1.0,root,0.01); B(0.84,0.07,0.03,black,-0.41,0.75,s*1.0,root,0.01);
    // team stripe down the whole flank with a forward sweep
    panel([[2.44,1.035,z],[2.70,1.125,s*0.985],[-0.94,1.17,z],[-0.94,1.035,z]],0.012,T);
    // step tube and brackets
    rod([1.30,0.40,s*0.98],[-1.12,0.40,s*0.98],0.055,black,8); for(const x of [1.25,-1.07]) rod([x,0.40,s*0.98],[x,0.52,s*0.80],0.05,black,6);
    for(const x of [0.55,-0.42]) B(0.5,0.02,0.12,alu,x,0.455,s*0.98,root,0.005); for(const x of [0.9,0,-0.8]) rod([x,0.40,s*0.96],[x,0.54,s*0.72],0.028,black);
    // towing mirrors
    rod([0.86,1.42,s*0.90],[0.86,1.42,s*1.12],0.022,black); rod([0.86,1.34,s*0.93],[0.86,1.34,s*1.12],0.022,black);
    B(0.11,0.32,0.20,black,0.86,1.44,s*1.17); B(0.02,0.18,0.155,glassHi,0.80,1.50,s*1.17,root,0.004); B(0.02,0.07,0.155,glassHi,0.80,1.34,s*1.17,root,0.004); B(0.03,0.04,0.12,amber,0.915,1.55,s*1.17,root,0.005);
    // wheel arches
    arch(FX,wr,0.54,0.63,0.02,PI-0.02,0.12,black,s*0.985); arch(RX,wr,0.54,0.63,0.02,PI-0.02,0.12,black,s*0.985);
    for(const X of [FX,RX]) for(let i=0;i<7;i++){ const a=0.35+i*0.4; cz(0.014,0.02,alu,X+Math.cos(a)*0.585,wr+Math.sin(a)*0.585,s*1.05,6); }
    if(s<0) cz(0.085,0.02,black,-1.12,0.93,s*1.0,12); // filler
    line([[1.18,1.335,s*0.80],[1.10,1.38,s*0.45],[1.13,1.36,s*0.05]],0.014,black); // wiper
    rod([1.12,1.36,s*0.70],[0.82,1.63,s*0.32],0.010,black);
  });
  // roof: team stripe and clearance lamps
  panel([[0.30,1.976,0.36],[0.30,1.976,-0.36],[-0.2,1.992,-0.36],[-0.2,1.992,0.36]],0.012,T); panel([[-0.2,1.992,0.36],[-0.2,1.992,-0.36],[-0.70,1.967,-0.36],[-0.70,1.967,0.36]],0.012,T);
  for(const z of [-0.52,-0.26,0,0.26,0.52]) B(0.09,0.05,0.09,amber,0.40,1.95,z,root,0.012);
  rod([1.25,1.30,0.84],[1.05,2.05,0.88],0.008,black);
  // ---------- nose: grille, lamps, bumper ----------
  B(0.12,0.50,1.94,black,2.80,0.90,0,root,0.03); B(0.10,0.46,1.16,chrome,2.86,0.95,0,root,0.03); B(0.06,0.36,1.04,black,2.90,0.95,0);
  for(let i=0;i<3;i++) B(0.05,0.045,1.04,chrome,2.925,0.84+i*0.11,0,root,0.01); for(let i=-4;i<=4;i++) B(0.03,0.36,0.018,alu,2.915,0.95,i*0.115,root,0);
  B(0.05,0.14,0.26,T,2.945,0.95,0,root,0.02);
  mir(s=>{
    B(0.12,0.34,0.35,chrome,2.83,0.97,s*0.78,root,0.03); B(0.05,0.12,0.29,headL,2.895,1.05,s*0.78); B(0.05,0.10,0.29,headL,2.895,0.92,s*0.78); B(0.10,0.05,0.31,amber,2.875,0.835,s*0.79,root,0.01); B(0.14,0.24,0.03,amber,2.70,1.00,s*0.97,root,0.01);
    B(0.22,0.26,0.36,chrome,2.86,0.60,s*0.83,root,0.05); B(0.03,0.09,0.17,headL,2.975,0.61,s*0.80,root,0.01); B(0.18,0.05,0.05,mats.red,2.99,0.52,s*0.50,root,0.01); B(0.05,0.10,0.05,mats.red,3.05,0.55,s*0.50,root,0.01);
  });
  B(0.24,0.26,1.40,chrome,2.88,0.60,0,root,0.05); B(0.04,0.11,0.72,black,3.0,0.60,0,root,0.01); B(0.16,0.12,1.6,black,2.80,0.43,0); label('WORK 35',0.34,0.15,'#f2f0e6','#24354c',3.025,0.62,0,'F',0.6);
  // ---------- cargo bed ----------
  B(1.98,0.10,1.74,black,-1.92,0.78,0); for(let i=-5;i<=5;i++) B(1.90,0.025,0.06,under,-1.90,0.835,i*0.15,root,0.005);
  mir(s=>{
    const a=[]; for(let i=0;i<=10;i++){ const q=PI*i/10; a.push([RX+Math.cos(q)*0.55,wr+Math.sin(q)*0.55]); }
    extrude([[-0.985,SILL],...a.filter(p=>p[1]>SILL+0.02),[-2.90,SILL+0.08],[-2.90,1.29],[-0.985,1.29]],0.13,W,s*0.935,root,0.03);
    B(1.93,0.045,0.17,black,-1.94,1.30,s*0.92,root,0.01); B(0.92,0.24,0.20,W,RX,0.94,s*0.78,root,0.05);
    panel([[-0.99,1.035,s*1.002],[-0.99,1.17,s*1.002],[-2.89,1.17,s*1.002],[-2.89,1.035,s*1.002]],0.012,T);
    // tail lamps
    B(0.07,0.44,0.15,tailL,-2.91,1.03,s*0.925); B(0.08,0.10,0.155,headL,-2.915,0.99,s*0.925,root,0.01); B(0.12,0.40,0.02,tailL,-2.83,1.03,s*1.0,root,0.005);
    // side tool boxes on the rails
    const bx=-2.13,bz=s*0.86; B(1.42,0.34,0.32,W,bx,1.49,bz,root,0.03); B(1.46,0.04,0.36,diam,bx,1.675,bz,root,0.01);
    for(const x of [-0.47,0,0.47]){ B(0.43,0.25,0.02,W,bx+x,1.48,bz+s*0.165,root,0.006); line([[bx+x-0.22,1.35,bz+s*0.162],[bx+x-0.22,1.61,bz+s*0.162],[bx+x+0.22,1.61,bz+s*0.162],[bx+x+0.22,1.35,bz+s*0.162],[bx+x-0.22,1.35,bz+s*0.162]],0.008,seamM); B(0.10,0.06,0.03,chrome,bx+x,1.54,bz+s*0.18,root,0.008); for(const q of [-0.14,0.14]) B(0.06,0.03,0.03,black,bx+x+q,1.37,bz+s*0.175,root,0.004); }
    B(1.42,0.05,0.012,T,bx,1.42,bz+s*0.178,root,0);
  });
  B(0.08,0.52,1.80,W,-1.02,1.04,0);
  // tailgate, hinged along its lower edge
  const tg=group(-2.87,0.80,0); tg.name='tailgate';
  B(0.10,0.50,1.70,W,0,0.25,0,tg,0.03); B(0.12,0.04,1.70,black,0,0.50,0,tg,0.01); B(0.03,0.135,1.66,T,-0.05,0.305,0,tg,0.005); B(0.03,0.09,0.34,black,-0.066,0.42,0,tg,0.01); B(0.03,0.04,0.22,chrome,-0.08,0.42,0,tg,0.008);
  line([[-0.052,0.05,-0.74],[-0.052,0.20,-0.74],[-0.052,0.20,0.74],[-0.052,0.05,0.74],[-0.052,0.05,-0.74]],0.010,seamM,4,tg); mir(s=>rod([0,0.0,s*0.80],[0,0.0,s*0.90],0.03,black,8,tg));
  // cross-bed tool chest in tread plate
  B(0.46,0.42,1.42,diam,-1.29,1.14,0,root,0.03); for(const s of [1,-1]){ B(0.52,0.05,0.78,alu,-1.29,1.375,s*0.40,root,0.015); for(let i=0;i<4;i++) for(let j=0;j<6;j++){ const m=B(0.05,0.012,0.016,chrome,-1.47+i*0.12,1.402,s*(0.09+j*0.125),root,0); m.rotation.y=(i+j)%2?0.8:-0.8; } B(0.03,0.09,0.14,black,-1.545,1.33,s*0.40,root,0.008); B(0.02,0.04,0.06,chrome,-1.56,1.33,s*0.40,root,0.004); }
  // ---------- ladder rack ----------
  mir(s=>{
    for(const x of [-1.12,-2.80]){ rod([x,1.32,s*0.93],[x,2.16,s*0.80],0.035,rackM,8); B(0.18,0.04,0.17,rackM,x,1.335,s*0.92,root,0.008); }
    rod([-2.88,2.17,s*0.80],[0.62,2.17,s*0.80],0.038,rackM,8); rod([-1.12,1.80,s*0.855],[-0.72,2.16,s*0.80],0.025,rackM); rod([-2.80,1.86,s*0.845],[-2.42,2.16,s*0.80],0.025,rackM);
    rod([0.62,2.17,s*0.80],[0.72,2.27,s*0.80],0.034,rackM);
  });
  for(const x of [-2.80,-1.95,-1.12,-0.25,0.60]) rod([x,2.17,-0.82],[x,2.17,0.82],0.032,rackM,8);
  const ld=group(-1.15,2.245,-0.42); ld.name='ladder'; mir(s=>{ B(3.7,0.09,0.035,orange,0,0,s*0.23,ld,0.008); B(3.3,0.08,0.03,alu,0.1,0.075,s*0.185,ld,0.008); for(const e of [-1.88,1.88]) B(0.08,0.10,0.055,black,e,0,s*0.23,ld,0.01); });
  for(let i=0;i<12;i++) rod([-1.7+i*0.31,0.0,-0.22],[-1.7+i*0.31,0.0,0.22],0.017,alu,6,ld); for(let i=0;i<10;i++) rod([-1.42+i*0.31,0.08,-0.18],[-1.42+i*0.31,0.08,0.18],0.015,alu,6,ld);
  for(const x of [-1.65,0.85]) B(0.05,0.03,0.50,mats.red,x,0.125,0,ld,0.005);
  mir(s=>{ for(const x of [-1.65,0.85]) B(0.05,0.18,0.02,mats.red,x,0.04,s*0.255,ld,0.004); });
  // ---------- running gear ----------
  mir(s=>{ B(5.5,0.13,0.09,under,0.0,0.62,s*0.42); B(0.03,0.30,0.30,mats.rubber,-2.40,0.42,s*0.84,root,0.005); rod([RX+0.55,0.55,s*0.55],[RX-0.62,0.55,s*0.55],0.035,black); rod([FX-0.1,0.45,s*0.55],[FX-0.1,0.95,s*0.52],0.05,mats.red,8); });
  B(1.6,0.34,1.45,under,0.1,0.60,0); B(0.95,0.5,1.0,under,FX,0.82,0); B(0.9,0.22,0.9,under,2.35,0.62,0);
  for(const x of [FX,RX]){ rod([x,wr,-0.86],[x,wr,0.86],0.055,black,8); add(new THREE.SphereGeometry(0.16,10,7),black,x,wr,0); } rod([RX,wr,0],[0.2,0.52,0],0.04,alu,8);
  B(0.9,0.22,0.36,black,-1.0,0.60,-0.62); rod([0.6,0.44,0.52],[-1.05,0.44,0.52],0.04,alu,8); cx(0.10,0.6,alu,-1.05,0.46,0.52,10); line([[-1.35,0.46,0.52],[-2.35,0.52,0.60],[-2.98,0.46,0.66]],0.04,alu,8);
  B(0.24,0.18,1.96,chrome,-3.02,0.62,0,root,0.04); B(0.22,0.02,1.3,black,-3.03,0.715,0,root,0.004); B(0.24,0.10,0.10,black,-3.08,0.50,0); rod([-3.16,0.55,0],[-3.16,0.63,0],0.02,alu); add(new THREE.SphereGeometry(0.04,8,6),chrome,-3.16,0.65,0); B(0.3,0.2,1.1,under,-2.84,0.60,0);
  label('35-0417',0.32,0.15,'#f2f0e6','#24354c',-3.145,0.62,0.34,'B',0.6);
  wheel(1,FX,0.86,{r:wr,w:0.29}); wheel(2,FX,-0.86,{r:wr,w:0.29}); wheel(3,RX,0.86,{r:wr,w:0.29}); wheel(4,RX,-0.86,{r:wr,w:0.29});
}});
