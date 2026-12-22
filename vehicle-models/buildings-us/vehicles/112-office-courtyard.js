registerVehicle({ id:'office-courtyard', name:'Courtyard Office', nation:'United States', role:'Large office: square ring block around a glass-domed central court', build(K){
  const {THREE, add, box, cyl, paint, M, mats, team} = K;
  const PI=Math.PI, T=PI*2;
  // ---- materials
  const pad=paint(0xaaa69c), joint=paint(0x8a877e), terra=paint(0xb9603a), terraD=paint(0x94482a), terraL=paint(0xcf7c50), metal=paint(0x34383c), metalL=paint(0x4d5358),
        pale=paint(0xd6cfc0), deck=paint(0x8f8d86), paver=paint(0xb5b0a4), sedum=paint(0x6d8447), sedumD=paint(0x566d3a), unit=paint(0xc3c6c3),
        g1=M(0x1d5068,{roughness:.3}), g2=M(0x2b7189,{roughness:.3}), g3=M(0x4b95a8,{roughness:.3}), warm=M(0xf0ca7c,{roughness:.6}),
        d1=M(0x6fbccb,{roughness:.25}), d2=M(0x8fd2dc,{roughness:.25}), d3=M(0x56a5b9,{roughness:.25}), dark=mats.dark, steel=mats.steel, lamp=mats.lamp;
  const gl=[g1,g2,g1,g3,g1,g2,g2], dg=[d1,d2,d1,d3,d2];
  // ---- helpers: local +X faces outward
  const put=(g,m,r,y,a,along=0)=>{ const c=Math.cos(a), s=Math.sin(a), o=add(g,m, r*c-along*s, y, r*s+along*c); o.rotation.y=-a; return o; };
  const face=(k,g,m,out,y,along)=>put(g,m,out,y,k*PI/2,along);
  const ring=(ri,ro,y0,y1,mat,seg=72)=>add(new THREE.LatheGeometry([[ri,y0],[ro,y0],[ro,y1],[ri,y1],[ri,y0]].map(p=>new THREE.Vector2(p[0],p[1])),seg),mat);
  const blk=(x0,x1,y0,y1,z0,z1,m)=>add(box(x1-x0,y1-y0,z1-z0,.03),m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
  const H=16.5, NB=14, bw=2.36, G=4.6, F=3.6, NF=7, Y1=G+F*NF, CUT=4.72, CY=G+F*4, CX=10.6;   // Y1=29.8, cut-out top 19.0

  // ================= PAD + RING BLOCK =================
  add(box(36,.3,36,.05),pad,0,.15,0);
  for(let k=0;k<4;k++) for(let i=-4;i<=4;i++) face(k,box(1.05,.04,.08,0),joint,17.4,.33,i*3.9);
  blk(-H,CX,.3,Y1,-H,H,metal);                       // body behind the entrance recess
  for(const s of [-1,1]) blk(CX,H,.3,Y1,s>0?CUT:-H,s>0?H:-CUT,metal);
  blk(CX,H,CY,Y1,-CUT,CUT,metal);

  // ================= FACADES =================
  // projecting dark metal bay boxes: [first bay, bays wide, first floor, floors high]
  const boxes=[ [[1,3,1,2],[10,3,3,3],[5,4,5,2]], [[1,2,3,3],[5,4,1,2],[10,3,4,2]], [[1,3,4,2],[6,3,1,3],[11,2,3,3]], [[2,3,1,3],[7,2,4,2],[11,2,2,3]] ];
  const gPan=box(.34,F-.34,.86,.05), gSlim=box(.3,F-.34,.2,.03), gWin=box(.12,F-.5,1.36,0), gTr=box(.16,.09,1.3,0), gSill=box(.3,.12,1.36,0), gGroove=box(.08,.07,.8,0), gLine=box(.26,.3,NB*bw,.03);
  const gGl=box(.12,3.3,1.9,0), gGm=box(.18,3.3,.09,0), gPier=box(.6,4.2,.42,.05), gGt=box(.2,.1,1.9,0);
  for(let k=0;k<4;k++){
    const inBox=(i,f)=>boxes[k].some(b=>i>=b[0]&&i<b[0]+b[1]&&f>=b[2]&&f<b[2]+b[3]);
    const inCut=(i,f)=>k===0&&i>=5&&i<=8&&f<4;
    // ground floor: dark piers and shop-height glazing, service shutters at the rear
    for(let i=0;i<=NB;i++){ const z=(i-NB/2)*bw; if(k===0&&Math.abs(z)<CUT-.1) continue; face(k,gPier,pale,H+.12,2.4,z); }
    for(let i=0;i<NB;i++){
      const z=(i-NB/2+.5)*bw; if(inCut(i,0)) continue;
      if(k===2&&(i===3||i===4||i===10)){ face(k,box(.14,3.3,1.9,0),metalL,H+.06,2.0,z); for(let j=0;j<7;j++) face(k,box(.1,.07,1.85,0),unit,H+.16,.6+j*.44,z); }
      else { face(k,gGl,(i*3+k)%5===1?warm:gl[(i*2+k)%7],H+.05,2.35,z); face(k,gGm,metalL,H+.09,2.35,z); face(k,gGt,metalL,H+.1,3.1,z); }
      face(k,box(.3,.4,1.94,.03),terraD,H+.08,.5,z);
    }
    // floors
    for(let f=0;f<NF;f++){
      const y=G+f*F;
      if(k===0&&f<4&&f>0) for(const s of [-1,1]) face(k,box(.26,.3,NB*bw/2-CUT,.03),metalL,H+.1,y,s*(NB*bw/2+CUT)/2);
      else if(f>0) face(k,gLine,metalL,H+.1,y,0);
      for(let i=0;i<NB;i++){
        if(inCut(i,f)||inBox(i,f)) continue;
        const z=(i-NB/2+.5)*bw, s=(i+f)%2?1:-1, yc=y+F/2, m=(i*5+f*3+k)%7<2?terraL:terra;
        face(k,gPan,m,H+.12,yc,z+s*.72); face(k,gSlim,terraD,H+.1,yc,z-s*1.05);
        for(const h of [-.85,.25]) face(k,gGroove,terraD,H+.29,yc+h,z+s*.72);
        face(k,gWin,(i*7+f*4+k*3+i*f)%13===5?warm:gl[(i*5+f*3+k)%7],H+.05,yc,z-s*.3);
        face(k,gTr,metalL,H+.09,yc+.6,z-s*.3); face(k,gSill,pale,H+.13,y+.24,z-s*.3);
      }
    }
    // projecting metal boxes
    for(const [i0,w,f0,h] of boxes[k]){
      const z=(i0+w/2-NB/2)*bw, W=w*bw-.1, y=G+f0*F+.1, hh=h*F-.2, yc=y+hh/2, t=.26;
      for(const s of [-1,1]) { face(k,box(1.0,hh,t,.04),metal,H+.45,yc,z+s*(W-t)/2); face(k,box(1.0,t,W,.04),metal,H+.45,yc+s*(hh-t)/2,z); }
      face(k,box(.3,hh-.2,W-.2,0),g2,H+.3,yc,z);
      for(let j=1;j<w*2;j++) face(k,box(.14,hh-.3,.1,0),metalL,H+.5,yc,z-W/2+j*W/(w*2));
      for(let f=1;f<h;f++) face(k,box(.3,.45,W-.3,.02),terraL,H+.55,G+(f0+f)*F,z);
      for(let f=0;f<h;f++){ face(k,box(.13,.09,W-.3,0),metalL,H+.5,G+(f0+f)*F+2.4,z); face(k,box(.06,1.1,W/(w*2)-.1,0),(f+w)%2?warm:g3,H+.45,G+(f0+f)*F+1.7,z-W/2+(f+1.5)*W/(w*2)); }
    }
    // team band over the ground floor and at the roof edge
    if(k===0) for(const s of [-1,1]) face(k,box(.75,.55,NB*bw/2-CUT+.1,.05),team,H+.25,G-.05,s*(NB*bw/2+CUT+.1)/2);
    else face(k,box(.75,.55,NB*bw+.6,.05),team,H+.25,G-.05,0);
    face(k,box(.5,1.0,33.5,.04),team,H,Y1+.45,0); face(k,box(.95,.2,34.3,.05),metal,H+.1,Y1+1.02,0);
    face(k,box(.45,.34,33.7,.04),metalL,H+.1,Y1-.08,0);
  }
  // corner posts
  for(const sx of [-1,1]) for(const sz of [-1,1]) add(box(.62,Y1-.3,.62,.06),metal,sx*(H+.03),(Y1+.3)/2,sz*(H+.03));

  // ================= TALL ENTRANCE CUT-OUT =================
  {
    const h=CY-.3, yc=.3+h/2, d=H-CX;
    // bright surround
    for(const s of [-1,1]) add(box(1.1,h+.3,.6,.06),pale,H+.3,yc+.1,s*(CUT+.02));
    add(box(1.1,.7,CUT*2+.64,.06),pale,H+.3,CY+.1,0);
    // back curtain wall
    add(box(.14,h,CUT*2,0),g2,CX+.05,yc,0);
    for(let i=0;i<=8;i++) add(box(.3,h,.14,0),metalL,CX+.18,yc,(i-4)*CUT*2/8*.985);
    for(let j=1;j<10;j++) add(box(.22,.12,CUT*2,0),metalL,CX+.15,.3+j*h/10,0);
    for(let j=2;j<10;j++) for(let i=0;i<8;i++) if((i*3+j*5)%7<2) add(box(.08,h/10-.2,1.0,0),(i+j)%3?warm:g3,CX+.12,.3+(j+.5)*h/10,(i-3.5)*CUT*2/8*.985);
    // terracotta fins on side walls, slatted ceiling with lights
    for(const s of [-1,1]){ add(box(d,h,.1,0),terraD,CX+d/2,yc,s*(CUT-.04)); for(let i=0;i<9;i++) add(box(.3,h,.32,.04),terraL,CX+.7+i*.62,yc,s*(CUT-.18)); }
    add(box(d,.12,CUT*2,0),terraD,CX+d/2,CY-.05,0);
    for(let i=0;i<12;i++) add(box(d-.3,.25,.16,0),i%4===1?lamp:terraL,CX+d/2,CY-.2,(i-5.5)*.76);
    // two slender columns, steps, doors and team canopy
    for(const s of [-1,1]){ add(cyl(.32,.32,h,16),pale,H-.5,yc,s*2.4); add(cyl(.5,.55,.5,16),metal,H-.5,.6,s*2.4); }
    add(box(d+1.0,.16,CUT*2-.5,.03),paver,CX+d/2+.5,.38,0); add(box(d,.14,CUT*2-.5,.03),pale,CX+d/2,.52,0);
    add(box(2.4,.35,6.6,.05),team,CX+1.25,3.75,0); add(box(2.5,.12,6.8,.03),metal,CX+1.25,3.97,0);
    for(const z of [-2.2,0,2.2]){ for(const s of [-1,1]){ add(box(.12,2.5,.85,0),warm,CX+.36,1.8,z+s*.46); add(box(.08,.9,.06,0),lamp,CX+.46,1.75,z+s*.12); add(box(.2,2.6,.1,0),metal,CX+.38,1.85,z+s*.95); } add(box(.2,.14,2.0,0),metal,CX+.38,3.15,z); }
  }

  // ================= ROOF =================
  const RD=9.0;
  add(box(33.2,.2,33.2,.02),deck,0,Y1+.05,0);
  const ry=Y1+.15;
  for(let k=0;k<4;k++){
    for(let i=0;i<20;i++) face(k,box(1.0,.07,1.5,.02),i%2?paver:pale,15.4,ry+.03,(i-9.5)*1.62);     // perimeter walk
    // strip skylights over the middle of each wing
    for(let i=0;i<5;i++){ const z=(i-2)*2.5; face(k,box(1.7,.4,2.0,.05),metal,12.6,ry+.2,z); face(k,box(1.45,.14,1.75,.02),d1,12.6,ry+.44,z); face(k,box(1.5,.08,.09,0),pale,12.6,ry+.53,z); }
  }
  // two planted corners
  for(const s of [-1,1]){
    const x=s*12.75, z=-s*12.75;
    add(box(5.3,.35,5.3,.05),terraD,x,ry+.17,z);
    for(let i=0;i<3;i++) for(let j=0;j<3;j++) add(box(1.55,.2,1.55,.04),(i+j)%2?sedum:sedumD,x+(i-1)*1.68,ry+.42,z+(j-1)*1.68);
  }
  // two plant-room corners with louvres and fans
  for(const s of [-1,1]){
    const x=s*12.8, z=s*12.8, w=5.2, h=2.5;
    add(box(w,h,w,.05),metal,x,ry+h/2,z); add(box(w+.35,.2,w+.35,.04),metalL,x,ry+h+.05,z);
    for(let k=0;k<4;k++){ const a=k*PI/2,c=Math.cos(a),n=Math.sin(a); for(let j=0;j<6;j++) for(const q of [-1.4,1.4]){ const o=add(box(.12,.12,2.4,0),terraL,x+c*(w/2+.03)-n*q,ry+.45+j*.32,z+n*(w/2+.03)+c*q); o.rotation.y=-a; } }
    for(const i of [-1,1]) for(const j of [-1,1]){ add(cyl(1.05,1.15,.55,20),unit,x+i*1.4,ry+h+.4,z+j*1.4); add(cyl(.88,.88,.08,20),dark,x+i*1.4,ry+h+.7,z+j*1.4); for(const r of [0,PI/2]) add(box(1.7,.05,.13,0),unit,x+i*1.4,ry+h+.76,z+j*1.4).rotation.y=r+.4; }
  }
  // ---- square court: raised rim around a flat glazed roof, with the dome in the middle
  add(box(19.2,.3,19.2,.02),g2,0,ry+.1,0);
  for(let k=0;k<4;k++){ face(k,box(.55,.95,20.2,.05),terra,9.8,ry+.45,0); face(k,box(.75,.16,20.5,.04),metal,9.8,ry+1.0,0); }
  for(let i=-6;i<=6;i++){ add(box(.12,.12,19.2,0),pale,i*1.5,ry+.3,0); add(box(19.2,.1,.12,0),pale,0,ry+.3,i*1.5); }
  const D0=ry, D1=ry+1.2;
  ring(.5,RD+.1,D0-.05,D1,metal); ring(RD-.4,RD+.45,D0-.05,D0+.3,pale); ring(RD-.4,RD+.42,D1-.6,D1+.02,team); ring(RD-.7,RD+.6,D1,D1+.22,pale);
  const NA=24, NR=5, rise=4.2, y0=D1+.2, r0=RD-.1;
  const P=(j,a)=>{ const e=j/NR*PI/2*.93, r=r0*Math.cos(e), y=y0+rise*Math.sin(e); return [r*Math.cos(a),y,r*Math.sin(a)]; };
  for(let j=0;j<NR;j++) for(let i=0;i<NA;i++){
    const a=i*T/NA, b=(i+1)*T/NA, A=P(j,a), B=P(j,b), C=P(j+1,b), E=P(j+1,a), g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute([...A,...C,...B,...A,...E,...C],3)); g.computeVertexNormals();
    add(g,dg[(i*3+j*2+((i*j)%3))%5],0,0,0);
  }
  const X=new THREE.Vector3(1,0,0);
  const bar=(p,q,w,m)=>{ const u=new THREE.Vector3(...p), v=new THREE.Vector3(...q), d=v.clone().sub(u), o=add(box(d.length()+.06,w,w,0),m,(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2); o.quaternion.setFromUnitVectors(X,d.normalize()); };
  for(let i=0;i<NA;i++){ const a=i*T/NA; for(let j=0;j<NR;j++) bar(P(j,a),P(j+1,a),i%3?.14:.34,i%3?pale:metal); for(let j=1;j<NR;j++) bar(P(j,a),P(j,a+T/NA),.13,pale); }
  for(const s of [-1,1]) bar([CX+.1,6.0,s*2.9],[CX+2.2,4.0,s*2.9],.12,metal);   // canopy stays
  const top=P(NR,0); ring(.02,top[0]+.25,top[1]-.12,top[1]+.18,metal,24); add(cyl(.55,.75,.22,24),team,0,top[1]+.26,0);
}});
