registerVehicle({ id:'schoolbus', nation:'United States', name:'School Bus', role:'Long-nose yellow bus with swing-out stop arm and flashing lights', build(K){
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
  const Y = paint(0xf7ab0a), Yp = M(0xf7ab0a), white = M(0xeeece4), redM = M(0xd0201a,{roughness:0.5});
  const redF = M(0xe8231a,{roughness:0.35,emissive:lin(0x8a0f08)}), ambF = M(0xff9d0a,{roughness:0.35,emissive:lin(0x8a4300)});
  const r=0.5, FX=4.12, RX=-2.55, S=0.58, AF={x:FX,y:r,R:0.63}, AR={x:RX,y:r,R:0.64};
  // ---------- passenger body ----------
  const prof=[[S,1.17],[0.72,1.2],[2.50,1.2],[2.74,1.13],[2.91,0.92],[3.02,0.52],[3.05,0]];
  const fpx=y=>3.52-0.15*(y-0.55);                       // raked front plane
  const ring=(x,k=1)=>prof.map(([y,z],i)=>[x,i<2?Math.max(y,archY(x,S,[AR])+(i?0.0:0)):y,z*k]);
  loft([...uniq([-5.12,-4,-1,1,2.6,...archXs(S,[AR])]).map(x=>ring(x)),prof.map(([y,z])=>[fpx(y),y,z*0.985])],Y);
  B(0.12,2.05,2.2,Y,-5.14,1.62,0,root,0.05); 
  // roof bows, eave drip rails
  for(const x of [-4.9,-3.5,-2.1,-0.7,0.7,2.1]) loft([x-0.03,x+0.03].map(q=>prof.slice(2).map(([y,z])=>[q,y+0.018,z+0.012])),Yp);
  mir(s=>{ B(8.1,0.04,0.05,black,-1.02,2.535,s*1.205,root,0.008); });
  // team stripe down the roof, split by the hatches
  const roofS=(a,b)=>{ mir(s=>panel([[a,3.058,0],[b,3.058,0],[b,3.037,s*0.36],[a,3.037,s*0.36]],0.014,T)); };
  roofS(2.85,1.62); roofS(0.62,-2.42); roofS(-3.42,-5.05);
  for(const x of [1.12,-2.92]){ B(0.74,0.07,0.74,white,x,3.08,0,root,0.02); B(0.62,0.05,0.62,M(0xd9d6cc),x,3.13,0,root,0.015); for(const s of [1,-1]) B(0.10,0.03,0.06,black,x+s*0.3,3.15,0.2,root,0.005); }
  { const n=label('27',0.95,0.62,null,'#17191a',0,0,0,'R',0.98); n.position.set(1.40,2.968,0.72); n.rotation.set(-PI/2+0.265,0,0); const q=label('27',0.95,0.62,null,'#17191a',0,0,0,'R',0.98); q.position.set(-4.2,2.968,0.72); q.rotation.set(-PI/2+0.265,0,0); }
  add(cyl(0.05,0.08,0.10,10),black,-4.55,3.09,0); add(cyl(0.055,0.06,0.09,10),white,-4.55,3.17,0);   // strobe
  // ---------- sides ----------
  mir(s=>{
    const z=s*1.205, X1=s>0?2.12:2.12, front=s>0?2.16:3.30;
    // windows: 10 bays, split sash
    for(let i=0;i<10;i++){ const x=1.76-i*0.71; B(0.66,0.74,0.03,black,x,2.10,z,root,0.015); B(0.57,0.35,0.03,glass,x,1.915,z+s*0.008,root,0.008); B(0.57,0.25,0.03,glass,x,2.285,z+s*0.012,root,0.008); B(0.60,0.03,0.045,alu,x,2.115,z+s*0.012,root,0.004); panel([[x+0.02,1.76,z+s*0.024],[x+0.14,2.08,z+s*0.024],[x+0.22,2.08,z+s*0.024],[x+0.10,1.76,z+s*0.024]],0.004,glassHi); }
    // rub rails + team band between the upper two
    for(const y of [1.68,1.40]) B(front+5.14,0.055,0.05,black,(front-5.14)/2,y,z,root,0.01);
    B(front+5.10,0.225,0.02,T,(front-5.10)/2,1.54,z,root,0.004);
    const ra=RX+0.70, rb=RX-0.70; for(const y of [1.02,0.70]){ B(front-ra,0.055,0.05,black,(front+ra)/2,y,z,root,0.01); B(rb+5.14,0.055,0.05,black,(rb-5.14)/2,y,z,root,0.01); }
    label('SCHOOL BUS',2.5,0.30,null,'#17191a',s>0?0.55:0.35,1.21,s*1.207,s>0?'R':'L',0.98);
    label('27',0.42,0.27,null,'#17191a',-4.65,1.21,s*1.207,s>0?'R':'L',0.98);
    // skirt doors and latches
    for(const x of [1.45,0.2,-0.95]){ line([[x-0.42,0.64,z],[x-0.42,0.99,z],[x+0.42,0.99,z],[x+0.42,0.64,z]],0.009,seamM); B(0.10,0.05,0.03,black,x,0.87,z,root,0.006); }
    arch(RX,r,0.63,0.71,0.13,PI-0.13,0.08,black,s*1.19);
    // marker lamps and reflectors
    for(const x of [2.0,-1.35]) B(0.12,0.05,0.04,ambF,x,2.62,s*1.17,root,0.008); B(0.12,0.05,0.04,redF,-4.95,2.62,s*1.17,root,0.008); B(0.12,0.07,0.03,ambF,1.9,0.86,z,root,0.006); B(0.12,0.07,0.03,redF,-4.95,0.86,z,root,0.006);
    // flat and convex side mirrors on a tube bracket
    const mz=s*1.52, mx=3.62; line([[3.28,2.30,s*1.16],[mx,2.30,mz],[mx,1.50,mz],[3.36,1.62,s*1.16]],0.022,black,6);
    B(0.07,0.44,0.26,black,mx-0.01,2.07,mz,root,0.02); B(0.02,0.38,0.21,glassHi,mx-0.05,2.07,mz,root,0.004); B(0.07,0.24,0.26,black,mx-0.01,1.67,mz,root,0.02); B(0.02,0.19,0.21,glassHi,mx-0.05,1.67,mz,root,0.004);
    // cross-view mirrors on the fenders
    line([[4.55,1.40,s*0.92],[4.86,1.78,s*1.10],[5.12,1.80,s*1.14]],0.02,black,6); line([[4.98,1.32,s*0.84],[5.12,1.80,s*1.14]],0.016,black,6); const m=add(new THREE.SphereGeometry(0.15,10,8),black,5.14,1.84,s*1.14); m.scale.set(0.8,1.15,0.9); const g=add(new THREE.SphereGeometry(0.13,10,8),glassHi,5.10,1.84,s*1.14); g.scale.set(0.8,1.12,0.9);
  });
  // driver's window, left
  B(0.80,0.78,0.03,black,2.82,2.08,-1.20,root,0.015); B(0.33,0.66,0.03,glass,3.01,2.08,-1.21,root,0.01); B(0.33,0.66,0.03,glass,2.63,2.08,-1.21,root,0.01);
  // ---------- service door, right: two folding leaves ----------
  const door=group(3.10,0.62,1.20); door.name='door'; B(0.92,1.90,0.05,black,-0.44,0.94,0,door,0.02);
  for(const x of [-0.23,-0.65]){ B(0.39,1.80,0.05,Y,x,0.94,0.02,door,0.02); B(0.27,0.88,0.05,glass,x,1.32,0.03,door,0.015); B(0.27,0.60,0.05,glass,x,0.44,0.03,door,0.015); panel([[x-0.08,0.92,0.058],[x+0.02,1.70,0.058],[x+0.09,1.70,0.058],[x-0.01,0.92,0.058]],0.004,glassHi,door); }
  B(0.025,1.84,0.03,mats.rubber,-0.44,0.94,0.045,door,0.004); rod([-0.36,0.75,0.075],[-0.36,1.15,0.075],0.014,chrome,6,door); B(0.92,0.05,0.20,black,2.66,0.56,1.12);
  // ---------- windshield end ----------
  const F=(y,z,o=0)=>[fpx(y)+o,y,z];
  panel([F(1.72,1.10),F(2.47,1.10),F(2.47,-1.10),F(1.72,-1.10)],0.015,black);
  mir(s=>{ panel([F(1.79,s*0.05),F(1.79,s*1.03),F(2.41,s*1.03),F(2.41,s*0.05)],0.026,glass); panel([F(1.79,s*0.55),F(2.41,s*0.75),F(2.41,s*0.88),F(1.79,s*0.68)],0.031,glassHi); line([F(1.74,s*0.25,0.03),F(1.86,s*0.62,0.04),F(2.28,s*0.42,0.04)],0.013,black); });
  const sg=(txt,w,h,y,o)=>{ const m=label(txt,w,h,null,'#17191a',fpx(y)+o,y,0,'F',0.98); m.rotation.set(0,0,0); m.rotation.order='YXZ'; m.rotation.y=PI/2; m.rotation.x=-0.149; };
  sg('SCHOOL BUS',1.10,0.24,2.71,0.02);
  // overhead flashers: red outside, amber inside
  const flash=(x,y,d,tilt)=>{ mir(s=>{ B(0.06,0.25,0.52,black,x,y,s*0.83,root,0.02); }); for(const [nm,mt,zz] of [['flash_red',redF,0.96],['flash_amber',ambF,0.70]]){ const g=group(x,y,0); g.name=nm+(d>0?'_front':'_rear'); mir(s=>{ cx(0.112,0.09,black,d*0.03,0,s*zz,14,g); cx(0.092,0.12,mt,d*0.035,0,s*zz,14,g); B(0.13,0.02,0.20,black,d*0.08,0.118,s*zz,g,0.004); }); } };
  flash(fpx(2.70)+0.02,2.70,1); flash(-5.20,2.70,-1);
  for(const z of [-0.24,0,0.24]) B(0.10,0.05,0.08,ambF,3.14,2.99,z,root,0.012);
  // ---------- long hood ----------
  const hw=[[3.3,1.12],[4.75,1.12],[5.02,1.03],[5.10,0.96]], ht=[[3.3,1.66],[4.7,1.56],[5.02,1.50],[5.10,1.42]];
  loft(uniq([3.3,3.44,4.75,5.02,5.10,...archXs(S,[AF])]).map(x=>{ const w=tbl(hw,x),h=tbl(ht,x),y=archY(x,S,[AF]); return [[x,y,w-0.04],[x,Math.max(y,0.75),w],[x,1.22,w],[x,1.33,w-0.08],[x,h-0.12,w-0.28],[x,h-0.02,w-0.42],[x,h+0.03,0]]; }),Y);
  mir(s=>{
for(const [a,b] of [[3.62,4.70],[4.70,4.97]]){ const h=x=>tbl(ht,x)+0.034; panel([[a,h(a),0],[b,h(b),0],[b,h(b)-0.024,s*0.32],[a,h(a)-0.023,s*0.32]],0.014,T); }
    arch(FX,r,0.62,0.72,0.13,PI-0.13,0.12,black,s*1.10); B(1.0,0.055,0.04,black,3.9-0.2,1.27,s*1.115,root,0.008); 

    line([[3.60,1.60,s*0.56],[4.92,1.49,s*0.52]],0.010,seamM); B(0.09,0.15,0.04,black,3.62,1.42,s*0.98,root,0.01); 
    B(0.10,0.26,0.36,black,5.09,1.13,s*0.76,root,0.02); cx(0.115,0.06,headL,5.14,1.15,s*0.78,14); B(0.05,0.20,0.09,ambF,5.13,1.14,s*0.63,root,0.01); 
    B(0.05,0.05,0.10,ambF,4.62,1.45,s*0.85,root,0.01);
  });
  B(0.10,0.62,1.02,chrome,5.10,1.11,0,root,0.03); B(0.06,0.52,0.92,black,5.14,1.11,0,root,0.02); for(let i=0;i<6;i++) B(0.04,0.03,0.92,chrome,5.165,0.90+i*0.085,0,root,0.005); B(0.04,0.52,0.06,chrome,5.17,1.11,0,root,0.006);
  B(0.24,0.30,2.30,black,5.20,0.66,0,root,0.05); mir(s=>{ const m=B(0.30,0.30,0.14,black,5.09,0.66,s*1.12,root,0.04); m.rotation.y=s*0.5; B(0.06,0.08,0.06,mats.red,5.33,0.62,s*0.45,root,0.01); }); label('27-SB',0.36,0.16,'#f2f0e6','#24354c',5.33,0.68,0,'F',0.7);
  // crossing arm folded along the bumper
  const ca=group(5.34,0.83,1.02); ca.name='crossing_arm'; B(0.10,0.16,0.10,black,0,-0.03,0,ca,0.02); rod([0.02,0.03,0],[0.02,0.03,-1.95],0.022,Yp,6,ca); rod([0.02,-0.05,0],[0.02,-0.05,-1.95],0.022,Yp,6,ca); for(let i=1;i<6;i++) B(0.03,0.10,0.03,black,0.02,-0.01,-i*0.38,ca,0.004); 
  // ---------- stop arm, swung out on the left; hinge at the group origin ----------
  const sa=group(2.30,1.54,-1.23); sa.name='stop_arm'; B(0.16,0.34,0.08,black,0,0,0,sa,0.02); add(cyl(0.03,0.03,0.42,8),alu,0,0,-0.05,sa); for(const y of [0.10,-0.10]) B(0.05,0.05,0.36,white,0,y,-0.20,sa,0.008);
  const oct=(q,w,m)=>{ const g=cyl(q,q,w,8); g.rotateY(PI/8); g.rotateZ(PI/2); return add(g,m,0,0,-0.66,sa); }; oct(0.37,0.035,white); oct(0.335,0.05,redM);
  label('STOP',0.52,0.21,'#d0201a','#ffffff',0.022,0,-0.66,'F',0.98,sa); label('STOP',0.52,0.21,'#d0201a','#ffffff',-0.022,0,-0.66,'B',0.98,sa); for(const y of [0.22,-0.22]) cx(0.055,0.10,redF,0,y,-0.66,10,sa);
  // ---------- rear ----------
  const X=-5.205;
  B(0.04,1.78,0.92,black,X,1.62,0,root,0.015); const ed=group(X-0.02,0.76,-0.42); ed.name='emergency_door'; B(0.05,1.68,0.84,Y,0,0.85,0.42,ed,0.02); B(0.05,0.62,0.66,black,-0.012,1.30,0.42,ed,0.02); B(0.05,0.54,0.58,glass,-0.02,1.30,0.42,ed,0.015); B(0.05,0.36,0.58,black,-0.012,0.52,0.42,ed,0.02); B(0.05,0.29,0.51,glass,-0.02,0.52,0.42,ed,0.01); B(0.06,0.05,0.22,mats.red,-0.05,0.83,0.62,ed,0.008); for(const y of [0.15,0.85,1.55]) B(0.05,0.12,0.06,black,-0.02,y,0,ed,0.01);
  panel([[X-0.066,1.84,-0.1],[X-0.066,2.30,0.08],[X-0.066,2.30,0.20],[X-0.066,1.84,0.02]],0.004,glassHi);
  { const m=label('SCHOOL BUS',1.02,0.23,null,'#17191a',X-0.005,2.71,0,'B',0.98); } 
  mir(s=>{
    B(0.04,0.66,0.52,black,X,2.10,s*0.78,root,0.02); B(0.04,0.56,0.42,glass,X-0.012,2.10,s*0.78,root,0.015);
    for(const y of [1.68,1.40]) B(0.05,0.05,0.62,black,X,y,s*0.78,root,0.01); B(0.03,0.225,0.60,T,X,1.54,s*0.78,root,0.004);
    B(0.05,0.36,0.34,black,X,1.15,s*0.86,root,0.02); cx(0.105,0.05,redF,X-0.03,1.21,s*0.92,12); cx(0.075,0.05,ambF,X-0.03,1.07,s*0.76,12); cx(0.045,0.05,headL,X-0.03,1.05,s*0.95,10);
    B(0.10,0.28,0.10,Y,X+0.03,0.80,s*0.95); B(0.16,0.03,0.30,black,X-0.05,0.90,s*0.70,root,0.005);
  });
  B(0.22,0.26,2.36,black,-5.24,0.64,0,root,0.05); label('BUS 0427',0.40,0.16,'#f2f0e6','#24354c',-5.36,0.66,0.62,'B',0.62); for(const z of [-0.2,0,0.2]) B(0.05,0.05,0.09,redF,-5.12,3.00,z,root,0.01);
  // ---------- running gear ----------
  mir(s=>{ B(10.0,0.20,0.10,under,0,0.66,s*0.45); B(0.03,0.42,0.52,mats.rubber,RX-0.78,0.42,s*0.88,root,0.006); B(0.03,0.32,0.30,mats.rubber,FX-0.70,0.46,s*0.96,root,0.006); });
  B(5.9,0.30,2.0,under,-0.1+0.4,0.72,0); B(1.9,0.30,2.0,under,-4.1,0.72,0); B(1.3,0.6,1.1,under,FX,0.95,0); B(1.5,0.8,1.0,under,RX,1.0,0);
  B(1.2,0.36,0.52,black,0.2,0.44,0.72,root,0.05); for(const x of [-0.2,0.6]) B(0.05,0.40,0.56,alu,x,0.44,0.72,root,0.008); B(0.7,0.30,0.5,black,1.3,0.46,-0.78,root,0.03);
  for(const x of [FX,RX]) rod([x,r,-0.9],[x,r,0.9],0.075,black,8); add(new THREE.SphereGeometry(0.22,10,7),black,RX,r,0); rod([RX,r,0],[2.6,0.55,0],0.05,alu,8); rod([1.6,0.42,-0.2],[-5.3,0.42,-0.62],0.05,alu,8); cx(0.13,1.0,alu,0.2,0.42,-0.30,10);
  const wo={r,w:0.29,spokes:5,sw:0.22,rimM:white,cap:black,treads:22};
  wheel(1,FX,0.97,wo); wheel(2,FX,-0.97,wo); wheel(3,RX,1.0,{...wo,dual:0.32}); wheel(4,RX,-1.0,{...wo,dual:0.32});
}});
