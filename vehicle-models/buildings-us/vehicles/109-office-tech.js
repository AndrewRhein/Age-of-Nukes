registerVehicle({ id:'office-tech', name:'Tech Campus Offices', nation:'United States', role:'Large office: stacked colour boxes, roof terraces and a solar canopy', build(K){
  const {THREE, add, box, group, paint, M, mats, cyl} = K;
  // ---------- materials ----------
  const coral=paint(0xe4572e), yellow=paint(0xf2b632), teal=paint(0x1fa396), white=paint(0xf1eee6), timber=paint(0xb97a43), timber2=paint(0xa3683a),
    deck=paint(0xc99a66), conc=paint(0xcfc9bc), char=paint(0x3a3f43), roofG=paint(0xdedace), sedum=paint(0x6f9a3c), sedum2=paint(0x8fb24a), soil=paint(0x8b8478),
    metal=paint(0xb9bec0), core=M(0x18323f,{roughness:.4}), glassA=M(0x2b6680,{roughness:.3}), glassB=M(0x1f4f66,{roughness:.3}), glassC=M(0x3f8299,{roughness:.3}),
    lit=M(0xffdf9c,{emissive:0x5a3c10}), rail=M(0xbfe3ea,{roughness:.2,transparent:true,opacity:.42}), cell=M(0x14264f,{roughness:.25,metalness:.2}), cell2=M(0x1b3266,{roughness:.25,metalness:.2});
  let sd=11; const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const cache={}, bx=(w,h,d,b=.03)=>{ const k=[w,h,d,b].map(v=>v.toFixed(3)).join(); return cache[k]||(cache[k]=box(w,h,d,b)); };
  const put=(w,h,d,m,x,y,z,p,b)=>add(bx(w,h,d,b),m,x,y,z,p);
  const between=(x0,x1,y0,y1,z0,z1,m,b)=>put(x1-x0,y1-y0,z1-z0,m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,undefined,b);
  // ---------- massing: [x0,x1,y0,y1,z0,z1] ----------
  const S={
    A:{b:[-15.5,15.5,.3,8.9,-15.5,15.5],n:2,mat:conc,style:'base'},
    B1:{b:[-4,17.6,8.9,17.5,-17.6,1.5],n:2,mat:coral,style:'panel',rail:1},
    B2:{b:[-17.6,-4,8.9,17.5,-16.8,17.6],n:2,mat:white,style:'fin',rail:1},
    B3:{b:[-4,16.8,8.9,13.2,1.5,17],n:1,mat:yellow,style:'panel',rail:1},
    C1:{b:[-16.9,1.5,17.5,26.1,-16.2,-1],n:2,mat:teal,style:'panel',rail:0},
    C2:{b:[-15.6,-2.5,17.5,21.8,-1,14],n:1,mat:timber,style:'fin',rail:1}
  };
  const solids=Object.values(S);
  const inside=(x,y,z,me)=>solids.some(s=>s!==me&&x>s.b[0]-.05&&x<s.b[1]+.05&&y>s.b[2]-.02&&y<s.b[3]+.02&&z>s.b[4]-.05&&z<s.b[5]+.05);
  const T=.55, IN=.5;                              // slab thickness, facade recess
  between(-18,18,0,.3,-18,18,conc,.05);            // pad
  // a wall of one box: local x along, y up from box base, z outward (0 = slab edge)
  function faces(s,fn){
    const [x0,x1,y0,y1,z0,z1]=s.b, cx=(x0+x1)/2, cz=(z0+z1)/2;
    [[x1,cz,Math.PI/2,z1-z0,'F'],[x0,cz,-Math.PI/2,z1-z0,'R'],[cx,z1,0,x1-x0,'P'],[cx,z0,Math.PI,x1-x0,'N']].forEach(([X,Z,r,L,id])=>{
      const g=group(X,y0,Z); g.rotation.y=r; const c=Math.cos(r), n=Math.sin(r);
      const at=(w,h,d,m,x,y,z,b)=>{ const q=z+.4, wx=X+c*x+n*q, wz=Z-n*x+c*q; if(inside(wx,y0+y,wz,s)) return null; return put(w,h,d,m,x,y,z,g,b); };
      fn(at,L,y1-y0,id,g);
    });
  }
  const panes=[glassA,glassA,glassB,glassC,glassA,glassB,lit];
  solids.forEach(s=>{
    const [x0,x1,y0,y1,z0,z1]=s.b, H=y1-y0, fh=H/s.n;
    between(x0+IN,x1-IN,y0+.02,y1-.1,z0+IN,z1-IN,core,0);
    between(x0,x1,y1-T,y1,z0,z1,s.mat);                                    // roof tray
    if(s!==S.A){ between(x0,x1,y0,y0+T,z0,z1,s.mat); }                     // floor tray
    else between(x0-.25,x1+.25,.3,.75,z0-.25,z1+.25,char);
    faces(s,(at,L,H,id,g)=>{
      const lo=s===S.A?.45:T;
      for(const e of [-1,1]) at(.7,H-lo-T+.04,.7,s.mat,e*(L/2-.36),(lo+H-T)/2,-.37);     // corner posts
      const bays=Math.round((L-1.4)/2.1), bw=(L-1.4)/bays;
      for(let f=0;f<s.n;f++){
        const yb=f===0?lo:f*fh+.22, yt=f===s.n-1?H-T:(f+1)*fh-.22, h=yt-yb, ym=(yb+yt)/2;
        for(let i=0;i<bays;i++){
          const x=-L/2+.7+bw*(i+.5), pm=panes[(rnd()*panes.length)|0];
          if(s.style==='panel'){
            const solid=(i*3+f*2+(id==='P'?1:0))%5<2;
            if(solid){ at(bw-.06,h,.34,s.mat,x,ym,-.33);                       // solid colour panel with a slot window
              at(.5,h*.62,.1,white,x,ym,-.12); at(.32,h*.62-.2,.1,pm,x,ym,-.08); }
            else { at(bw-.16,h-.1,.1,pm,x,ym,-.46); at(.1,h,.2,white,x-bw/2+.05,ym,-.38,0); at(.1,h,.2,white,x+bw/2-.05,ym,-.38,0);
              at(bw-.2,.1,.16,white,x,yb+h*.7,-.38,0); at(bw-.1,.14,.42,white,x,yb+.08,-.26,0); }
          } else if(s.style==='fin'){
            at(bw-.1,h-.1,.1,pm,x,ym,-.46); at(bw-.1,.09,.14,char,x,yb+h*.72,-.4,0);
          } else {
            at(bw-.14,h-.1,.12,pm,x,ym,-.45); at(.12,h,.26,char,x-bw/2,ym,-.36,0); at(bw-.1,.1,.16,char,x,yb+h*.55,-.38,0);
            if(f===0) at(bw-.1,.5,.2,char,x,yb+.27,-.36,0);
          }
        }
        if(f>0) for(let i=0;i<bays;i++) at(bw,.44,.4,s.style==='fin'?white:s.mat,-L/2+.7+bw*(i+.5),f*fh,-.3,.02);   // floor spandrel
      }
      if(s.style==='fin'){ const nf=Math.round((L-1.4)/.95); for(let i=0;i<=nf;i++) for(let f=0;f<s.n;f++){ const a=f?f*fh:T-.03, b=f===s.n-1?H-T+.03:(f+1)*fh; at(.2,b-a,.62,s.mat===white?(i%4===3?timber:white):i%2?timber:timber2,-L/2+.7+(L-1.4)*i/nf,(a+b)/2,-.33,0); } }
      if(s===S.A){ const nf=Math.round((L-1.4)/1.4); for(let i=0;i<=nf;i++) at(.24,3.6,.7,i%2?timber:timber2,-L/2+.7+(L-1.4)*i/nf,6.2,-.1,0); }
      // team band on the upper tray of the middle boxes and the canopy box
      if(s!==S.A&&s!==S.C2){ const n=Math.round(L/2.2), w=L/n; for(let i=0;i<n;i++) at(w-.12,.62,.12,mats.team,-L/2+w*(i+.5),H-.33,.06,.02); }
      if(s.rail){ const n=Math.round((L-.4)/1.7), w=(L-.4)/n;
        for(let i=0;i<n;i++){ const x=-L/2+.2+w*(i+.5); g.updateMatrixWorld(); const p=g.localToWorld(new THREE.Vector3(x,0,-.5));
          if(inside(p.x,y1+.4,p.z,s)||(s===S.B1&&id==='P'&&p.x>6&&p.x<13.5)) continue;   // gap where the steps arrive
          put(w-.12,.9,.05,rail,x,H+.5,-.2,g,0); put(w,.07,.1,metal,x,H+.98,-.2,g,0); put(.08,1,.08,metal,x-w/2,H+.48,-.2,g,0); } }
    });
  });
  // ---------- roof surfaces ----------
  const top=(x0,x1,z0,z1,y,m,h=.08)=>between(x0,x1,y-.02,y+h,z0,z1,m,.02);
  const planter=(x0,x1,z0,z1,y,alt)=>{ top(x0,x1,z0,z1,y,soil,.42); between(x0+.16,x1-.16,y+.3,y+.58,z0+.16,z1-.16,alt?sedum2:sedum,.08);
    const n=Math.max(1,Math.round((x1-x0)*(z1-z0)/5)); for(let i=0;i<n;i++) put(.7+rnd()*.7,.24,.6+rnd()*.6,rnd()>.5?sedum:sedum2,x0+.8+rnd()*(x1-x0-1.6),y+.66,z0+.7+rnd()*(z1-z0-1.4),undefined,.08); };
  const boards=(x0,x1,z0,z1,y,alongX)=>{ const n=Math.round((alongX?z1-z0:x1-x0)/.75); for(let i=0;i<n;i++){ const a=i/n, b=(i+1)/n;
    alongX?top(x0,x1,z0+(z1-z0)*a+.03,z0+(z1-z0)*b-.03,y,i%2?deck:timber,.12):top(x0+(x1-x0)*a+.03,x0+(x1-x0)*b-.03,z0,z1,y,i%2?deck:timber,.12); } };
  // coral roof terrace
  boards(6.2,16.9,-16.9,.9,17.5,true);
  planter(2.2,5.6,-16.7,-9.4,17.5); planter(2.2,5.6,-8.6,-1.8,17.5,1);
  // yellow roof terrace with stadium steps climbing to the coral roof
  boards(5,16.1,2.2,16.3,13.2,false);
  planter(-3.3,4.2,11.2,16.2,13.2); planter(-3.3,.2,2.6,10.4,13.2,1);
  for(let i=0;i<9;i++){ const z0=1.4, z1=9.4-i*.88, y0=13.25+i*.475; between(6.2,13.4,y0,y0+.475,z0,z1,i%2?timber:deck,.02);
    if(i%2===0) for(const x of [7.4,9.9]) put(1.2,.1,.5,i%4?coral:teal,x,y0+.52,z1-.42,undefined,.03); }
  for(let i=0;i<18;i++) between(11.6,13,13.25+i*.2375,13.25+(i+1)*.2375+.02,1.45,9.42-i*.44+.03,white,0);   // human-size stair flight
  for(const x of [6.1,13.5]) for(let i=0;i<9;i++){ put(.08,1.05,.08,metal,x,13.7+i*.475+.45,9.1-i*.88); if(i<8){ const r=put(.09,.08,1.01,metal,x,14.68+i*.475+.24,8.66-i*.88,undefined,0); r.rotation.x=Math.atan2(.475,.88); }
    between(x-.06,x+.06,13.2,13.8+i*.475,8.6-i*.88,9.4-i*.88,coral,0); }
  // white roof strip
  top(-17,-4.6,14.6,17,17.5,roofG); planter(-16.6,-9.8,14.9,16.9,17.5); boards(-9.2,-4.8,14.6,17,17.5,true);
  top(-17,-16,-.8,14.4,17.5,roofG); top(-2.2,1.4,-.7,1,17.5,roofG);
  // timber box roof: green roof, big team panels, skylights
  top(-15.1,-3,-.6,13.5,21.8,roofG);
  for(let i=0;i<3;i++){ const z=1.6+i*4.3; between(-14.4,-9.4,21.85,22.12,z-1.65,z+1.65,mats.team,.06);
    for(let j=0;j<2;j++){ const x=-7.7+j*3; put(2.3,.5,2.9,white,x,22.05,z); put(1.95,.16,2.5,glassC,x,22.34,z); put(.1,.08,2.5,white,x,22.44,z,undefined,0); put(1.95,.08,.1,white,x,22.44,z,undefined,0); } }
  // teal roof under the canopy: plant room and units
  top(-16.4,1,-15.7,-1.5,26.1,roofG);
  for(const e of [-16.6,1.2]) between(e-.15,e+.15,26,26.6,-16,-1.2,teal); for(const z of [-15.9,-1.3]) between(-16.4,1,26,26.6,z-.15,z+.15,teal);
  const fan=cyl(.5,.5,.12,14), hub=cyl(.12,.12,.16,8);
  for(let i=0;i<5;i++){ const x=-14+i*3; put(2.1,.9,1.5,metal,x,26.6,-4); for(const d of [-.5,.5]){ add(fan,mats.dark,x+d,27.1,-4); add(hub,white,x+d,27.13,-4); } for(let k=0;k<4;k++) put(1.7,.06,.06,char,x,26.4+k*.16,-3.24,undefined,0); }
  // ---------- solar canopy ----------
  { const W=23.4, D=17.6, cg=group(-6,29.05,-8.8); const tilt=.15; cg.rotation.x=tilt;
    for(const e of [-1,1]){ put(W+.5,.75,.4,mats.team,0,0,e*(D/2+.05),cg); put(.4,.75,D+.5,mats.team,e*(W/2+.05),0,0,cg); }
    const nx=10, nz=6, pw=W/nx, pd=D/nz;
    for(let i=0;i<=nx;i++) put(.16,.34,D-.1,white,-W/2+i*pw,-.02,0,cg,0);
    for(let j=0;j<=nz;j++) put(W-.1,.24,.16,white,0,-.06,-D/2+j*pd,cg,0);
    for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ const x=-W/2+(i+.5)*pw, z=-D/2+(j+.5)*pd;
      if((i===2||i===7)&&j>0&&j<5) { put(pw-.2,.1,pd-.2,glassC,x,.08,z,cg,0); continue; }
      put(pw-.2,.12,pd-.2,(i+j)%2?cell:cell2,x,.1,z,cg,0);
      put(.05,.06,pd-.2,metal,x,.165,z,cg,0); for(const d of [-.25,.25]) put(pw-.2,.06,.05,metal,x,.165,z+d*pd,cg,0); }
    const col=(x,z,y0)=>{ const y1=29.05-(z+8.8)*Math.tan(tilt)-.1; add(cyl(.17,.17,y1-y0,10),white,x,(y0+y1)/2,z); put(.7,.12,.7,char,x,y0+.06,z);
      for(const e of [-1,1]){ const s=put(.12,1.9,.12,white,x+e*.62,y1-.72,z,undefined,0); s.rotation.z=-e*.76; } };
    for(const z of [-16.0,-8.6,-1.35]){ for(const x of [-16.4,-10.6,-4.8]) col(x,z,26.1); col(4.1,z,17.95); }
  }
  // ---------- giant code sign </> on the coral roof edge ----------
  { const g=group(12.4,17.6,-4.6); g.rotation.y=Math.PI/4; g.scale.setScalar(1.08);
    const bar=(x,y,l,a)=>{ const m=put(.75,l,.6,white,x,y,0,g,.05); m.rotation.z=a; const t=put(.42,l-.3,.1,mats.team,x,y,.32,g,.02); t.rotation.z=a; };
    const Y=3.05; for(const e of [-1,1]){ bar(e*4.1,Y+.95,2.9,e*.86); bar(e*4.1,Y-.95,2.9,-e*.86); }
    bar(0,Y,5.1,-.3);
    put(12,.22,.3,char,0,.55,-.05,g); put(12,.16,.2,char,0,2.1,-.42,g);
    for(const x of [-5.4,-3.4,-.9,.9,3.4,5.4]){ put(.16,2.3,.16,char,x,1.15,-.42,g); const s=put(.12,2.5,.12,char,x,1.05,-1.1,g,0); s.rotation.x=.6; }
  }
  // ---------- front entrance portal ----------
  { const g=group(15.5,.3,1.5); g.rotation.y=Math.PI/2; const W=9;
    for(const e of [-1,1]) put(.9,7.6,2.3,mats.team,e*(W/2-.45),3.8,.85,g); put(W,.9,2.3,mats.team,0,7.6,.85,g);
    put(W-1.8,7,.3,core,0,3.6,.5,g);
    for(let i=0;i<5;i++) for(let j=0;j<2;j++) put(1.3,j?2.1:1.5,.12,[glassC,glassA][(i+j)%2],-2.9+i*1.45,j?6:3.95,.7,g);
    for(let i=0;i<6;i++) put(.12,7.1,.3,white,-3.6+i*1.44,3.6,.75,g,0);
    for(const x of [-1.45,0,1.45]){ put(1.24,2.6,.14,glassC,x,1.45,.75,g); for(const e of [-1,1]) put(.09,2.6,.2,metal,x+e*.6,1.4,.8,g,0); put(.06,1,.12,metal,x+.4,1.4,.88,g,0); }
    for(const x of [-2.9,2.9]) put(1.3,2.8,.12,glassA,x,1.5,.72,g);
    put(7.2,.28,2.2,white,0,3.05,1.35,g); for(let i=0;i<5;i++) put(.4,.08,.4,lit,-2.9+i*1.45,2.9,1.6,g,0);
    put(8.2,.14,2.3,char,0,.07,1.25,g);
  }
  // ---------- rear service side, side doors, downpipes, underside lights ----------
  for(const z of [-9,-4.2,4.2]){ between(-15.75,-15.35,.7,4.1,z-1.9,z+1.9,char); between(-15.86,-15.7,.72,3.8,z-1.6,z+1.6,white); for(let k=0;k<6;k++) between(-15.93,-15.8,1.1+k*.45,1.16+k*.45,z-1.55,z+1.55,metal,0); between(-17.1,-15.5,4.15,4.35,z-2,z+2,yellow); }
  for(const e of [-1,1]) for(const x of [-9,7]){ const z=e*15.5; put(2.4,3,.5,yellow,x,1.95,z); put(1.8,2.6,.62,glassC,x,1.85,z); put(.1,2.6,.7,char,x,1.85,z,undefined,0); put(3,.18,1.7,yellow,x,3.55,z+e*.7); }
  for(const [x,z] of [[16.4,-16.4],[16.2,15.9],[-16.6,16.6],[-16.6,-16]]) add(cyl(.32,.32,8.62,12),white,x,4.6,z);    // slim corner columns
  for(const z of [-13,-9,-5,6,10,14]) put(.6,.1,.6,lit,16.4,8.86,z);
}});
