registerVehicle({
  id:'bulldozer', nation:'United States', name:'Bulldozer', role:'Clears ground with a wide blade and rear ripper',
  build(K){
    const {THREE, root, mats, M, paint, team, add, box, cyl, extrude, plate, frustum, group} = K;
    const {steel, dark, rubber, track, glass, lamp, red} = mats;
    const chrome = M(0xc4cacf,{roughness:.3}), amber = M(0xf08a18,{roughness:.4}), iron = M(0x55595a,{roughness:.6}), black = M(0x1c1d1e);
    const V = (x,y,z=0) => new THREE.Vector3(x,y,z), PI = Math.PI;
    const both = f => [-1,1].forEach(f);
    // round rod and flat bar between two points
    const rod = (a,b,r,mat,par=root,seg=8) => { const A=V(...a),B=V(...b),d=B.clone().sub(A); const m=add(cyl(r,r,d.length(),seg),mat,(A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2,par); m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize()); return m; };
    const bar = (a,b,h,w,mat,par=root) => { const A=V(...a),B=V(...b),d=B.clone().sub(A),l=d.length(); d.normalize(); const z0=Math.abs(d.z)>.95?V(1,0,0):V(0,0,1), y=z0.cross(d).normalize(), z=d.clone().cross(y); const m=add(box(l,h,w,.03),mat,(A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2,par); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d,y,z)); return m; };
    const rail = (pts,r,mat,par=root) => { for(let i=1;i<pts.length;i++) rod(pts[i-1],pts[i],r,mat,par,6); };
    const cz = (r,h,mat,x,y,z,par=root,seg=14,r2=r) => { const m=add(cyl(r,r2,h,seg),mat,x,y,z,par); m.rotation.x=PI/2; return m; };
    const cx = (r,h,mat,x,y,z,par=root,seg=14,r2=r) => { const m=add(cyl(r,r2,h,seg),mat,x,y,z,par); m.rotation.z=-PI/2; return m; };
    const bx = (w,h,d,mat,x,y,z,par=root,bev=.03) => add(box(w,h,d,bev),mat,x,y,z,par);
    // hydraulic cylinder: barrel, chrome rod, collar and two eyes
    const ram = (a,b,r,mat,par,f=.58) => { const A=V(...a),B=V(...b),m=A.clone().lerp(B,f),g=group(0,0,0,par); rod(a,m.toArray(),r,mat,g,10); rod(m.toArray(),b,r*.55,chrome,g,8); rod(A.clone().lerp(B,f-.03).toArray(),A.clone().lerp(B,f+.01).toArray(),r*1.2,black,g,10); for(const p of [A,B]) cz(r*1.15,r*2.3,steel,p.x,p.y,p.z,g,10); return g; };
    const inGroup = (from,p,to) => { root.updateMatrixWorld(true); return to.worldToLocal(from.localToWorld(V(...p))).toArray(); };
    // yellow/black style hazard panels
    const hazard = (c1,c2) => { const cv=document.createElement('canvas'); cv.width=256; cv.height=64; const g=cv.getContext('2d'); g.fillStyle=c1; g.fillRect(0,0,256,64); g.fillStyle=c2; for(let i=-1;i<5;i++){ g.beginPath(); g.moveTo(i*64,64); g.lineTo(i*64+32,64); g.lineTo(i*64+96,0); g.lineTo(i*64+64,0); g.fill(); } const t=new THREE.CanvasTexture(cv); t.encoding=THREE.sRGBEncoding; return M(0xffffff,{map:t}); };
    const lampBox = (x,y,z,par,s=.16) => { bx(s*.6,s,s*1.25,black,x,y,z,par); bx(.04,s*.72,s*.95,lamp,x+s*.3,y,z,par,0); };
    // endless track round any set of circles [x,y,r]; pitch-spaced shoes with grousers and links
    const belt = (circles,z,width,pitch,par,gr=.05) => {
      const P=[]; circles.forEach(([x,y,r])=>{ for(let i=0;i<120;i++) P.push([x+r*Math.cos(i*PI/60),y+r*Math.sin(i*PI/60)]); });
      P.sort((a,b)=>a[0]-b[0]||a[1]-b[1]); const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
      const half=q=>{ const h=[]; for(const p of q){ while(h.length>1&&cr(h[h.length-2],h[h.length-1],p)<=1e-9) h.pop(); h.push(p); } h.pop(); return h; };
      const H=half(P).concat(half(P.slice().reverse())); H.push(H[0]);
      const L=[0]; for(let i=1;i<H.length;i++) L.push(L[i-1]+Math.hypot(H[i][0]-H[i-1][0],H[i][1]-H[i-1][1]));
      const T=L[L.length-1], n=Math.round(T/pitch), pt=s=>{ s=(s+T)%T; let i=1; while(L[i]<s) i++; const f=(s-L[i-1])/(L[i]-L[i-1]); return [H[i-1][0]+f*(H[i][0]-H[i-1][0]),H[i-1][1]+f*(H[i][1]-H[i-1][1])]; };
      const gS=box(T/n*.95,.05,width,.01), gG=box(.045,gr,width*.98,0), gL=box(T/n*.8,.09,width*.34,0);
      for(let k=0;k<n;k++){ const s=k*T/n, a=pt(s-T/n/2), b=pt(s+T/n/2), g=group((a[0]+b[0])/2,(a[1]+b[1])/2,z,par); g.rotation.z=Math.atan2(b[1]-a[1],b[0]-a[0]);
        add(gS,iron,0,-.025,0,g); add(gG,track,-T/n*.28,-.05-gr/2+.002,0,g); add(gL,black,0,.04,0,g); }
    };
    const och=paint(0xd68f0e), ochD=paint(0xaa6f0a), char=paint(0x34373a), hz=hazard('#d68f0e','#1b1b1b'), seat=paint(0x4a3a2c);
    // ---------- high-drive tracks ----------
    both(s=>{
      const z=s*1.22, g=group(0,0,0); g.name=s<0?'track_left':'track_right';
      belt([[1.6,.55,.43],[-1.65,.55,.43],[-.6,1.42,.46]],z,.62,.22,g,.07);
      bx(2.9,.34,.36,och,0,.6,z,g,.05); bx(1.6,.24,.3,och,.2,.82,z,g,.05);
      extrude([[-1.0,.7],[.1,.7],[-.3,1.42],[-.85,1.42]],.2,char,z-s*.05,g);
      for(let i=0;i<8;i++){ cz(.15,.42,steel,-1.12+i*.32,.35,z,g,10); cz(.07,.5,iron,-1.12+i*.32,.35,z,g,8); }
      for(const x of [1.6,-1.65]){ cz(.34,.3,steel,x,.55,z,g,18); cz(.24,.42,och,x,.55,z,g,16); cz(.1,.54,steel,x,.55,z,g,10); }
      cz(.36,.3,steel,-.6,1.42,z,g,18); cz(.28,.5,och,-.6,1.42,z,g,18); cz(.16,.62,steel,-.6,1.42,z,g,14);
      for(let i=0;i<16;i++){ const a=i*PI/8, t=bx(.1,.1,.14,steel,-.6+.39*Math.cos(a),1.42+.39*Math.sin(a),z,g,0); t.rotation.z=a; }
      for(let i=0;i<9;i++){ const a=i*PI/4.5; cz(.028,.55,chrome,-.6+.22*Math.cos(a),1.42+.22*Math.sin(a),z,g,6); }
    });
    // ---------- hull, engine hood ----------
    bx(3.6,.75,1.5,char,-.05,.95,0,root,.08); cz(.24,1.9,char,-.6,1.42,0); cz(.16,2.2,char,.2,.72,0);
    extrude([[-.1,1.25],[2.15,1.1],[2.2,1.98],[-.1,2.2]],1.2,och,0,root,.07);
    extrude([[.2,2.2],[1.75,2.05],[1.75,2.13],[.2,2.28]],.66,team,0,root,.01);
    bx(.12,.95,1.24,char,2.2,1.52,0); bx(.05,.74,1.0,black,2.27,1.54,0,root,0); for(let i=0;i<9;i++) bx(.05,.7,.035,iron,2.3,1.54,-.44+i*.11,root,0); bx(.06,.06,1.02,iron,2.31,1.54,0,root,0);
    both(s=>{ bx(.9,.5,.04,black,1.5,1.62,s*.6,root,0); for(let i=0;i<6;i++) bx(.88,.03,.05,iron,1.5,1.42+i*.08,s*.62,root,0); bx(.7,.6,.04,ochD,.55,1.68,s*.6,root,.01); bx(.14,.05,.05,steel,.8,1.7,s*.625,root,0); both(q=>bx(.06,.09,.05,steel,.25,1.68+q*.2,s*.62,root,0));
      // fenders over the sprockets, steps and grab rails
      bx(1.55,.08,.86,och,-.72,2.15,s*1.12,root,.02); bx(1.3,.03,.6,black,-.72,2.2,s*1.2,root,0); for(let i=0;i<6;i++) bx(.03,.02,.56,iron,-1.27+i*.22,2.215,s*1.2,root,0); bx(1.55,.5,.1,char,-.72,1.93,s*.78,root,.02);
      rail([[.05,2.17,s*1.5],[.05,2.75,s*1.5],[-1.45,2.75,s*1.5],[-1.45,2.17,s*1.5]],.027,black); rod([-.7,2.17,s*1.5],[-.7,2.75,s*1.5],.027,black);
      bx(.3,.05,.34,steel,.3,1.82,s*.76,root,.01); bx(.05,.34,.1,steel,.18,1.98,s*.74,root,.01); });
    // stacks and air cleaner
    add(cyl(.12,.12,.45,12),iron,1.3,2.28,.22); add(cyl(.07,.07,.7,10),black,1.3,2.8,.22); add(cyl(.074,.074,.2,10),chrome,1.3,2.85,.22); const tip=add(cyl(.065,.065,.2,10),black,1.25,3.2,.22); tip.rotation.z=.6;
    add(cyl(.06,.06,.4,10),steel,.95,2.3,-.25); add(cyl(.15,.15,.24,14),black,.95,2.55,-.25); add(cyl(.19,.19,.06,14),iron,.95,2.69,-.25);
    // fuel tank behind the operator
    bx(.62,1.05,1.7,och,-1.75,1.85,0,root,.08); add(cyl(.1,.1,.08,12),steel,-1.75,2.4,.5); bx(.05,.22,1.45,team,-2.07,2.12,0,root,.01); bx(.05,.16,1.4,hz,-2.07,1.78,0,root,0); both(s=>bx(.05,.12,.2,red,-2.07,1.52,s*.65));
    // ---------- open operator station under a roll cage ----------
    bx(1.35,.12,1.5,char,-.75,2.12,0,root,.02);
    bx(.5,.14,.54,seat,-.95,2.42,0); bx(.14,.62,.54,seat,-1.2,2.72,0); bx(.12,.2,.34,seat,-1.21,3.08,0); bx(.36,.25,.36,black,-.95,2.27,0); both(s=>bx(.42,.08,.1,black,-.95,2.62,s*.33)); both(s=>bx(.3,.45,.09,char,-.95,2.38,s*.36));
    bx(.26,.6,1.1,char,-.17,2.45,0); bx(.05,.24,.7,black,-.31,2.62,0,root,0); for(let i=0;i<4;i++) bx(.02,.08,.09,lamp,-.34,2.64,-.24+i*.16,root,0);
    both(s=>{ rod([-.5,2.15,s*.28],[-.62,2.72,s*.28],.02,steel); add(cyl(.045,.045,.09,8),red,-.63,2.75,s*.28); });
    both(s=>{ const z=s*.84; bar([.12,2.18,z],[-.02,3.52,z],.13,.12,black); bar([-1.55,2.18,z],[-1.5,3.52,z],.16,.14,black); bar([-1.5,3.46,z],[0,3.46,z],.12,.12,black);
      bar([-1.52,2.82,z],[.05,2.82,z],.06,.06,black); bar([-1.5,2.86,z],[-.75,3.44,z],.05,.05,black); bar([.03,2.86,z],[-.75,3.44,z],.05,.05,black);
      bar([-.02,3.25,z],[-.32,3.46,z],.08,.1,black); lampBox(.2,3.44,s*.6,root,.17); const r=group(-1.68,3.42,s*.6); r.rotation.y=PI; lampBox(0,0,0,r,.17);
      rod([-.02,3.3,s*.88],[.1,3.3,s*1.12],.018,black); bx(.05,.3,.2,black,.1,3.18,s*1.14); bx(.02,.25,.15,chrome,.07,3.18,s*1.14,root,0); });
    bar([-1.52,3.46,-.84],[-1.52,3.46,.84],.12,.12,black); bar([-.02,3.46,-.84],[-.02,3.46,.84],.12,.12,black);
    for(let i=0;i<7;i++) rod([-1.55,2.3,-.6+i*.2],[-1.52,3.45,-.6+i*.2],.018,iron); for(let i=0;i<3;i++) rod([-1.54,2.6+i*.28,-.82],[-1.54,2.6+i*.28,.82],.018,iron);
    bx(2.0,.12,2.0,team,-.72,3.58,0,root,.05); bx(1.2,.06,1.1,black,-.8,3.66,0,root,.02); both(s=>bx(1.8,.05,.1,och,-.72,3.65,s*.86,root,.01));
    add(cyl(.09,.1,.15,12),amber,-1.45,3.72,-.7); add(cyl(.12,.12,.05,12),black,-1.45,3.65,-.7);
    // ---------- blade ----------
    const D=group(.2,.72,0); D.name='blade'; const o=([x,y])=>[x-.2,y-.72];
    // front face shell + coloured top band, in a flat centre and two angled wings
    const panel=(L,par,zc,x0)=>{ const f=([x,y])=>{ const q=o([x,y]); return [q[0]-x0,q[1]]; };
      const pr=[[3.18,.12],[2.94,.42],[2.84,.85],[2.92,1.3],[3.16,1.68],[3.04,1.74],[2.76,1.36],[2.68,.85],[2.78,.32],[3.06,.08]];
      extrude(pr.map(f),L,och,zc,par,.015);
      extrude([[2.975,1.36],[3.17,1.66],[3.14,1.68],[2.94,1.38]].map(([x,y])=>f([x+.012,y])),L-.03,team,zc,par,0);
      extrude([[3.24,.05],[2.97,.41],[2.94,.38],[3.18,.05]].map(f),L-.02,chrome,zc,par,0);
      const n=Math.round(L/.26); for(let i=0;i<n;i++){ const a=f([3.09,.3]); const b=add(cyl(.028,.028,.04,6),steel,a[0],a[1],zc-L/2+(i+.5)*L/n,par); b.rotation.z=-.93; }
      bar([...f([2.66,.42]),zc-L/2+.02],[...f([2.66,.42]),zc+L/2-.02],.16,.14,ochD,par); bar([...f([2.68,1.3]),zc-L/2+.02],[...f([2.68,1.3]),zc+L/2-.02],.14,.12,ochD,par); };
    panel(3.0,D,0,0);
    for(const z of [-1.2,-.4,.4,1.2]) bx(.14,.95,.08,ochD,2.46,.14,z,D,.01);
    both(s=>{ const w=group(2.6,0,s*1.47,D); w.rotation.y=s*.38; panel(.78,w,s*.39,2.6); bx(.52,1.62,.07,char,.16,.17,s*.78,w,.01); bx(.12,.2,.12,chrome,.42,-.56,s*.76,w,.01);
      // push arms outside the tracks, tilt brace, lift ram
      const z=s*1.66; bar([-.2,-.04,z],[2.0,-.2,z],.26,.16,och,D); bar([1.95,-.2,z],[2.55,-.22,s*1.5],.26,.16,och,D); cz(.17,.2,steel,-.2,-.04,z,D); 
      ram([1.2,.02,z],[2.52,.55,s*1.42],.07,ochD,D); 
      ram([1.55,1.72,s*.72],[2.78,1.0,s*.72],.08,ochD,root,.6); bx(.3,.3,.2,char,1.55,1.72,s*.68); bx(.16,.24,.2,char,2.4,.28,s*.72,D,.01);
      cz(.12,.6,steel,0,.68,s*1.42); });
    // ---------- ripper ----------
    const R=group(-1.95,.95,0); R.name='ripper'; bx(.2,.9,1.2,char,-1.95,1.05,0);
    both(s=>{ bar([0,-.12,s*.45],[-.95,-.12,s*.45],.14,.12,ochD,R); ram([0,.35,s*.45],[-.95,.12,s*.45],.075,ochD,R); cz(.09,.2,steel,0,-.12,s*.45,R); });
    bx(.34,.42,1.9,och,-1.05,0,0,R,.05); bx(.04,.2,1.8,team,-1.222,.02,0,R,.01);
    [-.72,0,.72].forEach(z=>{ bx(.42,.5,.24,char,-1.05,0,z,R,.02); extrude([[-1.16,.42],[-.94,.42],[-.94,-.35],[-.84,-.55],[-.68,-.72],[-.88,-.68],[-1.08,-.5],[-1.16,-.3]],.11,steel,z,R,.015); extrude([[-1.0,-.58],[-.84,-.48],[-.6,-.78]],.15,chrome,z,R,.01); cz(.045,.3,chrome,-1.05,.12,z,R,8); });
  }
});
