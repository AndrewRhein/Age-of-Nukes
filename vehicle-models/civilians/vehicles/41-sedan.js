registerVehicle({ id:'sedan', nation:'United States', name:'Family Sedan', role:'Everyday four-door car with a team-colour roof stripe', build(K){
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
  const P = paint(0xb3bcc4), skirt = M(0x25282b);
  const r=0.34, FX=1.42, RX=-1.40, S=0.37, A=[{x:FX,y:r,R:0.405},{x:RX,y:r,R:0.405}];
  // ---------- lower body ----------
  const ht=[[-2.43,0.86],[-2.34,0.96],[-1.70,1.00],[-0.4,0.96],[1.02,0.945],[1.90,0.875],[2.28,0.795],[2.42,0.715]];
  const wd=[[-2.43,0.84],[-2.25,0.94],[-1.90,1],[1.75,1],[2.18,0.93],[2.42,0.80]];
  loft(uniq([...ht.map(p=>p[0]),...wd.map(p=>p[0]),...archXs(S,A)]).map(x=>{ const k=tbl(wd,x),h=tbl(ht,x),y=archY(x,S,A); return [[x,y,0.885*k],[x,Math.max(y,0.52),0.925*k],[x,Math.max(y,Math.min(0.74,h-0.09)),0.93*k],[x,h-0.055,0.89*k],[x,h-0.005,0.79*k],[x,h+0.015,0.45*k],[x,h+0.02,0]]; }),P);
  // ---------- cabin ----------
  const zs=y=>0.845-0.42*(y-0.93);
  const roof=[[-1.80,0.98],[-0.98,1.45],[-0.72,1.495],[-0.30,1.515],[0.02,1.50],[0.28,1.45],[1.16,0.955]];
  loft(roof.map(([x,h],i)=>{ const c=i>1&&i<5?0.018:0; return [[x,0.90,zs(0.90)],[x,h-0.035,zs(h-0.035)],[x,h,zs(h)-0.05],[x,h+c,0]]; }),P);
  const ws=(t,z)=>[1.16-0.88*t,0.955+0.495*t,z], rw=(t,z)=>[-1.80+0.82*t,0.98+0.47*t,z];
  panel([ws(0.03,0.77),ws(0.97,0.595),ws(0.97,-0.595),ws(0.03,-0.77)],0.008,black); panel([ws(0.09,0.73),ws(0.93,0.57),ws(0.93,-0.57),ws(0.09,-0.73)],0.014,glass);
  panel([ws(0.12,0.52),ws(0.91,0.36),ws(0.91,0.22),ws(0.12,0.36)],0.017,glassHi);
  panel([rw(0.10,0.73),rw(0.97,0.585),rw(0.97,-0.585),rw(0.10,-0.73)],0.008,black); panel([rw(0.15,0.69),rw(0.92,0.56),rw(0.92,-0.56),rw(0.15,-0.69)],0.014,glass); panel([rw(0.18,-0.30),rw(0.90,-0.16),rw(0.90,-0.04),rw(0.18,-0.18)],0.017,glassHi);
  mir(s=>{
    const W=(a,t,m)=>panel(a.map(([x,y])=>[x,y,s*(zs(y)+0.001)]),t,m);
    W([[0.98,0.985],[0.24,1.40],[-0.22,1.44],[-0.80,1.415],[-1.12,1.275],[-1.42,1.04],[-1.42,0.985]],0.007,black);
    W([[0.66,1.005],[0.66,1.135],[0.23,1.38],[-0.24,1.415],[-0.24,1.005]],0.013,glass); W([[-0.31,1.005],[-0.31,1.415],[-0.78,1.393],[-1.00,1.30],[-1.00,1.005]],0.013,glass); W([[-1.04,1.005],[-1.04,1.28],[-1.12,1.245],[-1.36,1.035],[-1.36,1.005]],0.012,glass); W([[0.71,1.005],[0.71,1.105],[0.89,1.005]],0.012,glass);
    W([[0.28,1.01],[0.02,1.38],[-0.07,1.385],[0.16,1.01]],0.016,glassHi); W([[-0.52,1.01],[-0.66,1.38],[-0.74,1.375],[-0.62,1.01]],0.016,glassHi);
    line([[0.92,0.982,s*0.832],[-1.44,0.982,s*0.832]],0.011,chrome,5);
    // doors: cut lines, flush handles, sill, team pinstripe
    const z=s*0.932; line([[0.96,0.87,s*0.90],[0.97,0.72,z],[0.90,0.44,s*0.915],[-0.27,0.44,s*0.915],[-0.27,0.72,z],[-0.27,0.90,s*0.888]],0.007,seamM); line([[-0.27,0.44,s*0.915],[-0.93,0.44,s*0.915],[-1.0,0.76,z],[-1.12,0.91,s*0.885]],0.007,seamM);
    for(const x of [-0.10,-0.86]){ B(0.19,0.035,0.035,chrome,x,0.835,s*0.918,root,0.008); }
    panel([[0.92,0.66,s*0.934],[0.92,0.735,s*0.934],[-0.94,0.735,s*0.934],[-0.94,0.66,s*0.934]],0.008,T);
    B(1.98,0.16,0.10,skirt,0.01,0.31,s*0.865,root,0.025); B(1.90,0.02,0.03,chrome,0.01,0.392,s*0.905,root,0.004);
    for(const X of [FX,RX]) arch(X,r,0.395,0.425,0.10,PI-0.10,0.03,skirt,s*0.925);
    // mirrors
    rod([0.70,0.97,s*0.83],[0.72,1.00,s*0.95],0.022,black); B(0.13,0.13,0.21,P,0.73,1.045,s*1.00,root,0.035); B(0.02,0.095,0.17,glassHi,0.66,1.045,s*1.00,root,0.004); B(0.03,0.02,0.14,amber,0.795,1.03,s*1.01,root,0.004);
    // swept head and tail lamps wrapping the corners
    B(0.05,0.105,0.26,black,2.41,0.585,s*0.60,root,0.012); B(0.05,0.045,0.23,headL,2.422,0.60,s*0.60,root,0.008); let m=B(0.34,0.105,0.04,black,2.27,0.60,s*0.805,root,0.01); m.rotation.y=s*0.44; m=B(0.29,0.045,0.05,headL,2.272,0.615,s*0.806,root,0.01); m.rotation.y=s*0.44; m=B(0.24,0.022,0.05,amber,2.25,0.57,s*0.814,root,0.004); m.rotation.y=s*0.44;
    cx(0.045,0.04,headL,2.425,0.445,s*0.62,10); B(0.04,0.13,0.18,black,2.41,0.445,s*0.62,root,0.01);
    B(0.05,0.10,0.34,tailL,-2.425,0.775,s*0.58,root,0.012); m=B(0.26,0.10,0.045,tailL,-2.33,0.775,s*0.818,root,0.012); m.rotation.y=-s*0.46; B(0.055,0.035,0.13,headL,-2.43,0.765,s*0.47,root,0.006); B(0.04,0.045,0.20,tailL,-2.425,0.50,s*0.62,root,0.008);
    line([[-1.66,1.012,s*0.70],[-2.30,0.975,s*0.67],[-2.42,0.87,s*0.63]],0.006,seamM); line([[1.20,0.945,s*0.66],[1.90,0.885,s*0.64],[2.24,0.812,s*0.60]],0.006,seamM); line([[1.86,0.89,s*0.38],[1.20,0.945,s*0.42]],0.008,seamM);
    cx(0.045,0.10,chrome,-2.40,0.30,s*0.56,10); cx(0.032,0.105,black,-2.402,0.30,s*0.56,10);
    rod([1.14,0.985,s*0.24+0.16],[1.03,1.045,s*0.24-0.24],0.008,black);
  });
  // ---------- team stripe: hood, roof and trunk ----------
  const st=(a,b,za,zb,ya,yb,m=T,t=0.008)=>panel([[a,ya,za],[b,yb,zb],[b,yb,-zb],[a,ya,-za]],t,m);
  const hy=x=>tbl(ht,x)+0.019; for(const [a,b] of [[1.19,1.90],[1.90,2.28],[2.28,2.41]]) st(a,b,0.25,0.25,hy(a),hy(b)); for(const [a,b] of [[-2.42,-2.34],[-2.34,-1.80]]) st(a,b,0.25,0.25,hy(a),hy(b));
  const R=[[-0.98,1.45],[-0.72,1.509],[-0.30,1.529],[0.02,1.514],[0.27,1.455]]; for(let i=0;i<4;i++) st(R[i][0],R[i+1][0],0.33,0.33,R[i][1]+0.003,R[i+1][1]+0.003,T,0.010);
  extrude([[-1.02,1.46],[-0.80,1.46],[-0.84,1.50],[-1.0,1.545],[-1.03,1.535]].map(([x,y])=>[x+0.10,y+0.038]),0.05,black,0,root,0.01);
  // ---------- nose and tail ----------
  B(0.06,0.13,0.90,black,2.405,0.575,0,root,0.015); for(let i=0;i<3;i++) B(0.03,0.014,0.84,chrome,2.435,0.54+i*0.036,0,root,0.003); B(0.025,0.07,0.12,chrome,2.445,0.577,0,root,0.01); B(0.06,0.11,1.0,black,2.40,0.425,0,root,0.015); for(let i=-4;i<=4;i++) B(0.03,0.09,0.012,seamM,2.43,0.425,i*0.10,root,0); label('AGE 41',0.30,0.13,'#f2f0e6','#24354c',2.45,0.435,0,'F',0.66);
  plate([[2.40,0.62],[2.40,-0.62],[2.15,-0.83],[1.84,-0.87],[1.84,0.87],[2.15,0.83]],0.21,0.40,skirt); B(0.05,0.02,1.20,chrome,2.385,0.26,0,root,0.004);
  plate([[-2.41,0.68],[-2.41,-0.68],[-2.2,-0.82],[-1.82,-0.87],[-1.82,0.87],[-2.2,0.82]],0.24,0.42,skirt); for(let i=-2;i<=2;i++) B(0.14,0.12,0.02,black,-2.40,0.29,i*0.14,root,0.004);
  B(0.04,0.025,0.86,tailL,-2.44,0.79,0,root,0.005); B(0.04,0.15,0.50,skirt,-2.425,0.655,0,root,0.01); label('AGE 41',0.32,0.13,'#f2f0e6','#24354c',-2.45,0.655,0,'B',0.66); B(0.10,0.025,1.30,P,-2.36,0.985,0,root,0.008); B(0.104,0.029,0.50,T,-2.36,0.985,0,root,0.008); B(0.03,0.025,0.30,tailL,-1.02,1.445,0,root,0.005);
  line([[1.14,0.98,0],[1.10,1.0,0]],0.01,black);
  // fuel flap, underbody
  line([[-1.62,0.74,0.930],[-1.62,0.86,0.905],[-1.78,0.86,0.905],[-1.78,0.74,0.930],[-1.62,0.74,0.930]],0.006,seamM);
  B(1.95,0.14,1.62,under,0.01,0.31,0); for(const X of [FX,RX]){ B(0.80,0.42,1.10,under,X,0.55,0); rod([X,r,-0.72],[X,r,0.72],0.04,black,8); } rod([0.8,0.22,0.12],[-1.75,0.22,0.12],0.03,alu,8); cx(0.08,0.45,alu,-0.4,0.23,0.12,10); B(0.42,0.12,0.9,alu,-2.02,0.26,0,root,0.03);
  const wo={r,w:0.21,spokes:10,sw:0.11,rimR:0.70,rimM:M(0xd2d6d8,{roughness:0.4,metalness:0.2}),treads:24};
  wheel(1,FX,0.80,wo); wheel(2,FX,-0.80,wo); wheel(3,RX,0.80,wo); wheel(4,RX,-0.80,wo);
}});
