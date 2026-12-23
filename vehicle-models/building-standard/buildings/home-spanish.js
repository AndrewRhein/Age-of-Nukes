// Spanish Revival House (city style `home-spanish`), 2 × 2 tiles. Replaces B-093.
// Low and horizontal: a two-storey stucco block behind an arcaded loggia, a one-storey sala wing with a great
// arched window on the sunlit +X front, a square bell tower with arched belfry and a hipped clay roof on the sunny
// corner, a walled garden court with an arched gate and a tiled fountain. Clay barrel tiles, dark rafter tails,
// wrought iron, a round chimney. Fresh lime-white stucco, clean tiles.
{
// ---------- shared by every state (metres) ----------
const MX0=-8, MX1=-1.5, MZ0=-6, MZ1=7, ME=9.6, MR=2.2, MC=-4.75;     // main block, eaves, roof rise, ridge line (along z)
const WX1=8, WZ0=-6, WZ1=-1, WE=6.4, WR=1.9, WC=-3.5;                // sala wing, ridge along x
const TX0=4.6, TX1=8.4, TZ0=-9.8, TZ1=-6.0, TE=16.6, TR=2.8;          // bell tower and its hip roof rise
const LX1=1.7, LZ0=-1, LZ1=6.6, LE=4.7, LH=5.9;                       // loggia: front line, ends, low and high eaves
const GX=8.4, GZ=7.5, GH=1.75;                                          // garden wall line on +X and +Z, height
const ARCH=[.46,2.8,5.14], PIER=.55;                                  // loggia: the inner piers stand midway between these
const CHX=-5.3, CHZ=7.6, CHT=ME+MR+2.6;                                // round chimney on the +Z gable
const STUC=[[240,233,218],[234,226,208],[244,238,226],[230,222,204],[238,230,212]];
const CLAY=[[176,86,50],[160,76,44],[190,100,60],[148,70,42],[182,94,56],[168,82,48]];
const WOODD=[88,56,38], IRON=[38,36,34], OCHRE=[[206,160,70],[66,110,88],[214,196,150],[178,90,52]];
const LT=[255,222,150];

// ---------- shared tools ----------
const tools=H=>{ const {THREE,add,m,V,at,shade,pick,mesh,GEO,R,face,bx,bb,bg}=H;
  const bk=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:(L,a,b,w,d,q)=>F.bar(L,a,b,w,-d,q)});
  // stucco in small trowelled panels, each its own shade, trimmed round openings
  const course=(F,s0,s1,y0,y1,{len=1.3,h=.95,cols=STUC,holes=[],top=null,mt=m.any,d0=.03,d1=.12,gap=.035,v=.1}={})=>{ const L=[],rows=Math.max(1,Math.round((y1-y0)/h)),rh=(y1-y0)/rows;
    for(let j=0;j<rows;j++){ const c=y0+j*rh,d=c+rh; let a=s0-((j*5)%3)*len/3;
      while(a<s1-.02){ let b=a+len*(.8+R()*.4); if(s1-b<len*.3) b=s1; const A=Math.max(s0,a),B=Math.min(s1,b); a=b; const up=top?Math.min(d,top((A+B)/2)):d; if(up-c<.08||B-A<.08) continue;
        let P=[[A,B,c,up]]; for(const [p,q,u,w] of holes) P=P.flatMap(([A,B,C,D])=>p>=B||q<=A||u>=D||w<=C?[[A,B,C,D]]:[[A,Math.max(A,p),C,D],[Math.min(B,q),B,C,D],[Math.max(A,p),Math.min(B,q),C,Math.max(C,u)],[Math.max(A,p),Math.min(B,q),Math.min(D,w),D]]).filter(([A,B,C,D])=>B-A>.06&&D-C>.06);
        const t=shade(pick(cols),v); P.forEach(([p,q,u,w])=>F.bb(L,p+gap/2,q-gap/2,u+gap/2,w-gap/2,d0,d1+R()*.02,t)); } }
    mesh(L,mt); };
  // the head of an arched opening: stucco strips stepped down to the curve, a thin trim ring on the arc
  const archHead=(F,s,ys,w,{cols=STUC,d0=.03,d1=.12,ring=[220,212,196],glass=0}={})=>{ const L=[],r=w/2,n=Math.max(6,Math.round(w/.2)),e=w/n;
    for(let i=0;i<n;i++){ const u=-r+(i+.5)*e,ya=ys+Math.sqrt(Math.max(0,r*r-u*u)); F.bb(L,s+u-e/2+.01,s+u+e/2-.01,ya,ys+r+.04,d0,d1,shade(pick(cols),.08)); }
    mesh(L); const G=[]; for(let i=0;i<10;i++){ const a=Math.PI*i/10,b=Math.PI*(i+1)/10; F.bar(G,[s-Math.cos(a)*(r+.08),ys+Math.sin(a)*(r+.08)],[s-Math.cos(b)*(r+.08),ys+Math.sin(b)*(r+.08)],.2,d1+.04,shade(ring,.06)); } mesh(G);
    if(glass){ const P=[]; for(let i=0;i<n;i++){ const u=-r+(i+.5)*e,ya=ys+Math.sqrt(Math.max(0,r*r-u*u)); if(ya-ys>.1) F.bb(P,s+u-e/2+.02,s+u+e/2-.02,ys,ya-.02,.04,.1,shade(pick([[72,120,132],[92,142,150],[54,96,110]]),.3)); } mesh(P,m.pane); F.bx(s-r,s+r,ys,ys+.08,0,.14,m.black); } };
  // an arched window: deep reveal, small panes, dark wood frame, tiled sill
  const awin=(F,s,y0,w,h,{grille=0,warm=.15}={})=>{ const ys=y0+h-w/2; H.glaze(F,s-w/2,s+w/2,y0,ys,Math.max(1,Math.round(w/.55)),Math.max(1,Math.round((ys-y0)/.6)),{warm,fr:0,d:.02}); archHead(F,s,ys,w,{glass:1}); const L=[]; F.bb(L,s-w/2-.2,s+w/2+.2,y0-.18,y0,0,.32,shade(OCHRE[3],.1)); [-1,1].forEach(o=>F.bb(L,s+o*w/2-.07,s+o*w/2+.07,y0,ys,-.1,.06,WOODD));
    if(grille){ for(let i=1;i<grille+2;i++){ const u=s-w/2+i*w/(grille+2); F.bb(L,u-.04,u+.04,y0,ys+.1,.08,.16,IRON); } F.bb(L,s-w/2,s+w/2,y0+.9,y0+.98,.08,.16,IRON); }
    mesh(L); };
  // clay barrel tiles: half pipes laid in columns from the ridge down, pans between them; A,B along the eave, D above A
  const barrel=(A,B,C,D,{sp=.46,seg=.9,cols=CLAY,back=1}={})=>{ [A,B,C,D]=[A,B,C,D].map(p=>V(...p)); const L=[],P=[],sl=(A.distanceTo(D)+B.distanceTo(C))/2,rows=Math.max(1,Math.round(sl/seg)),h=sl/rows;
    for(let j=0;j<rows;j++){ const t=(j+.5)/rows,l=A.clone().lerp(D,t),r=B.clone().lerp(C,t),len=l.distanceTo(r); if(len<.2) continue; const e=r.clone().sub(l).normalize(),up=D.clone().lerp(C,.5).sub(A.clone().lerp(B,.5)).normalize(),n=new THREE.Vector3().crossVectors(up,e); if(n.y<0) n.negate(); const mid=l.clone().lerp(r,.5),k=Math.floor(len/2/sp);
      const M=new THREE.Matrix4().makeBasis(n,up,e); const flip=M.determinant()<0; if(flip) M.makeBasis(n,up,e.clone().negate());
      for(let i=-k;i<k;i++){ const P0=mid.clone().addScaledVector(e,(i+.5)*sp); const g=new THREE.CylinderGeometry(.155,.19,h+.16,7,1,true,0,Math.PI); g.applyMatrix4(new THREE.Matrix4().makeRotationZ(-.05)); g.applyMatrix4(M); g.translate(P0.x+n.x*.12,P0.y+n.y*.12,P0.z+n.z*.12); L.push([g,shade(pick(cols),.28)]);
        if(i<k-1){ const p2=P0.clone().addScaledVector(e,sp/2); const q=GEO(.3,.06,h+.1); q.applyMatrix4(new THREE.Matrix4().makeBasis(e,n,new THREE.Vector3().crossVectors(e,n))); q.translate(p2.x+n.x*.08,p2.y+n.y*.08,p2.z+n.z*.08); P.push([q,shade(pick(cols).map(x=>x*.72),.2)]); } } }
    mesh(L); mesh(P); if(back){ const p=[],n=new THREE.Vector3().crossVectors(B.clone().sub(A),D.clone().sub(A)).normalize(); if(n.y<0) n.negate(); const o=[A,B,C,D].map(q=>q.clone().addScaledVector(n,.03)); p.push(...o[0].toArray(),...o[1].toArray(),...o[2].toArray(),...o[0].toArray(),...o[2].toArray(),...o[3].toArray(),...o[0].toArray(),...o[2].toArray(),...o[1].toArray(),...o[0].toArray(),...o[3].toArray(),...o[2].toArray()); const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); add(g,m.black); } };
  const capRow=(a,b,r=.22)=>{ const A=V(...a),B=V(...b),n=Math.max(1,Math.round(A.distanceTo(B)/.8)),L=[]; for(let i=0;i<n;i++) L.push([bg(A.clone().lerp(B,i/n).toArray(),A.clone().lerp(B,(i+1.06)/n).toArray(),r,r*.85,8),shade(pick(CLAY),.25)]); mesh(L); };
  const gwall=(x0,x1,z0,z1,y,rise,ax,mt)=>{ if(ax==='z'){ const c=(x0+x1)/2; H.extrude([[x0,y],[x1,y],[c,y+rise]],z1-z0,mt,(z0+z1)/2,H.root,0); } else { const c=(z0+z1)/2,g=H.extrude([[z0,y],[z1,y],[c,y+rise]],x1-x0,mt,0,H.root,0); g.rotation.y=-Math.PI/2; g.position.x=(x0+x1)/2; } };
  // exposed rafter tails under an eave running along s at height y
  const tails=(F,s0,s1,y,{d=.7,step=.6,k=.7}={})=>{ const L=[]; for(let s=s0+.2;s<s1-.1;s+=step) F.bb(L,s-.08,s+.08,y-.3-d*k,y-.08-d*k,0,d,shade(WOODD,.12)); mesh(L); };
  return {bk,course,archHead,awin,barrel,capRow,gwall,tails};
};

// ---------- roofs, shared by the finished house and the stages ----------
const roofs={
  main:(T,{f=1,b=1}={})=>{ const o=.7,hw=(MX1-MX0)/2,k=MR/hw,y0=ME-o*k; if(f) T.barrel([MX1+o,y0,MZ1+.6],[MX1+o,y0,MZ0-.6],[MC,ME+MR,MZ0-.6],[MC,ME+MR,MZ1+.6]); if(b) T.barrel([MX0-o,y0,MZ0-.6],[MX0-o,y0,MZ1+.6],[MC,ME+MR,MZ1+.6],[MC,ME+MR,MZ0-.6]); if(f&&b) T.capRow([MC,ME+MR+.2,MZ0-.6],[MC,ME+MR+.2,MZ1+.6]); },
  wing:(T,{f=1,b=1}={})=>{ const o=.6,hw=(WZ1-WZ0)/2,k=WR/hw,y0=WE-o*k; if(f) T.barrel([WX1+.6,y0,WZ1+o],[MX1-.2,y0,WZ1+o],[MX1-.2,WE+WR,WC],[WX1+.6,WE+WR,WC]); if(b) T.barrel([MX1-.2,y0,WZ0-o],[WX1+.6,y0,WZ0-o],[WX1+.6,WE+WR,WC],[MX1-.2,WE+WR,WC]); if(f&&b) T.capRow([MX1-.2,WE+WR+.2,WC],[WX1+.6,WE+WR+.2,WC]); },
  loggia:T=>{ T.barrel([LX1+.4,LE-.05,LZ1+.4],[LX1+.4,LE-.05,LZ0+.2],[MX1,LH,LZ0+.2],[MX1,LH,LZ1+.4]); },
  tower:T=>{ const o=.6,c=[(TX0+TX1)/2,TE+TR,(TZ0+TZ1)/2],y=TE-.25,a=[TX0-o,y,TZ0-o],b=[TX1+o,y,TZ0-o],d=[TX1+o,y,TZ1+o],e=[TX0-o,y,TZ1+o]; [[d,b],[e,d],[a,e],[b,a]].forEach(([p,q])=>T.barrel(p,q,c,c,{sp:.42,seg:.75})); [a,b,d,e].forEach(p=>T.capRow([p[0],p[1]+.15,p[2]],[c[0],c[1]+.12,c[2]],.18)); }
};

registerBuilding({ id:'home-spanish', name:'Spanish Revival House', role:'Stucco home with a bell tower, loggia and clay tile roofs · 2 × 2 tiles', dist:54, ty:6.4, seed:93,

build(H){
  const {THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,mesh,GEO,block,bush,glaze,R}=H, T=tools(H), {bk,course,archHead,awin,barrel,capRow,gwall,tails}=T, L=[], Q=[];
  // ---------- main block: two storeys, side gable roof, upper windows with iron balconets over the loggia ----------
  block(MX0,MX1,MZ0,MZ1,0,ME,m.slab); gwall(MX0,MX1,MZ0,MZ1,ME,MR,'z',m.slab);
  const MF=face('x',MX1), MZf=face('z',MZ1), MB=bk(face('x',MX0)), MN=bk(face('z',MZ0));
  const up=[.2,2.8,5.4], upH=up.map(z=>[z-.7,z+.7,6.6,9.0]);
  course(MF,MZ0,MZ1,0,ME,{holes:[[LZ0,LZ1,0,LH-.1],...upH,[WZ0,WZ1,0,WE+WR]]}); up.forEach(z=>{ awin(MF,z,6.7,1.3,2.3,{warm:.2}); const B=[]; MF.bb(B,z-.9,z+.9,6.55,6.68,0,.75,IRON); [-.9,.9].forEach(o=>MF.bb(B,z+o-.04,z+o+.04,6.68,7.6,.05,.75,IRON)); MF.bb(B,z-.9,z+.9,7.55,7.65,.65,.75,IRON); for(let i=1;i<9;i++) MF.bb(B,z-.9+i*.2-.025,z-.9+i*.2+.025,6.68,7.6,.68,.72,IRON); [-.6,.6].forEach(o=>MF.bb(B,z+o-.12,z+o+.12,6.2,6.55,0,.6,WOODD)); mesh(B); });
  course(MZf,MX0,MX1,0,ME,{holes:[[-6,-4.6,0,ME+.2],[-3.8,-2.5,2.0,4.6],[-3.8,-2.5,6.4,8.6]]}); course(MZf,MX0+.5,MX1-.5,ME,ME+MR,{top:x=>ME+MR*(1-Math.abs(x-MC)/((MX1-MX0)/2))-.1}); awin(MZf,-3.15,2.1,1.1,2.4); awin(MZf,-3.15,6.5,1.1,2.0,{grille:2});
  course(MB,MZ0,MZ1,0,ME,{holes:[[-3.6,-2.2,6.6,8.8],[1.6,3,6.6,8.8],[1.6,3,2,4.4]]}); [[-2.9,6.7],[2.3,6.7],[2.3,2.1]].forEach(([z,y])=>awin(MB,z,y,1.2,2.1)); course(MN,MX0,MX1,0,ME,{}); course(MN,MX0+.5,MX1-.5,ME,ME+MR,{top:x=>ME+MR*(1-Math.abs(x-MC)/((MX1-MX0)/2))-.1});
  tails(MF,MZ0,MZ1,ME,{d:.7}); tails(bk(face('x',MX0)),MZ0,MZ1,ME,{d:.7});
  // ---------- sala wing: tall single room, great arched window in the sunlit gable ----------
  block(MX1,WX1,WZ0,WZ1,0,WE,m.slab); gwall(MX1,WX1,WZ0,WZ1,WE,WR,'x',m.slab);
  const SF=face('x',WX1), SZ=face('z',WZ1), SN=bk(face('z',WZ0));
  course(SF,WZ0,WZ1,0,WE,{holes:[[WC-1.5,WC+1.5,.9,WE-.4]]}); course(SF,WZ0+.4,WZ1-.4,WE,WE+WR,{top:z=>WE+WR*(1-Math.abs(z-WC)/2.5)-.1,holes:[[WC-.4,WC+.4,WE+.4,WE+1.2]]});
  { const w=3.0,y0=.95,ys=WE-.4-w/2; H.glaze(SF,WC-w/2,WC+w/2,y0,ys,5,4,{warm:.2,fr:0,d:.02}); archHead(SF,WC,ys,w,{glass:1}); const B=[]; SF.bb(B,WC-w/2-.3,WC+w/2+.3,.62,.95,0,.4,shade(OCHRE[3],.08)); for(let i=0;i<7;i++) SF.bb(B,WC-1.3+i*.43-.03,WC-1.3+i*.43+.03,.95,2.6,.1,.18,IRON); SF.bb(B,WC-1.45,WC+1.45,2.55,2.65,.1,.18,IRON); SF.bb(B,WC-1.45,WC+1.45,1.2,1.28,.1,.18,IRON); mesh(B);
    // decorative tile vent in the gable: a small grid of ochre and green tiles
    const V=[]; for(let i=0;i<3;i++) for(let j=0;j<2;j++) SF.bb(V,WC-.36+i*.25,WC-.14+i*.25,WE+.45+j*.38,WE+.8+j*.38,.05,.16,OCHRE[(i+j)%2]); mesh(V); }
  course(SZ,MX1,WX1,0,WE,{holes:[[3.2,4.4,1.6,4.2],[-.4,1.4,0,3.4]]}); awin(SZ,3.8,1.6,1.1,2.5,{grille:2}); course(SN,MX1,TX0,0,WE,{holes:[[1,2.2,1.6,4.2]]}); awin(SN,1.6,1.6,1.1,2.4);
  tails(SZ,MX1,WX1+.5,WE,{d:.55,k:.76}); tails(bk(face('z',WZ0)),MX1,TX0,WE,{d:.55,k:.76});
  // front door from the court into the sala: heavy plank door, tiled surround, lantern
  { const s=.5,w=1.5,h=2.9,ys=h-w/2; SZ.bx(s-w/2,s+w/2,0,h,-.25,0,m.black); const B=[]; for(let i=0;i<5;i++) SZ.bb(B,s-w/2+i*w/5+.02,s-w/2+(i+1)*w/5-.02,.05,ys,-.2,-.06,shade(WOODD,.15)); SZ.bb(B,s-w/2,s+w/2,1.2,1.32,-.08,-.02,IRON); SZ.bb(B,s-w/2,s+w/2,2.0,2.12,-.08,-.02,IRON); mesh(B); archHead(SZ,s,ys,w,{cols:[WOODD]});
    const V=[]; for(let i=0;i<10;i++){ const a=PI*i/9,u=s-Math.cos(a)*(w/2+.32),y=ys+Math.sin(a)*(w/2+.32); SZ.bb(V,u-.15,u+.15,y-.15,y+.15,.12,.2,OCHRE[i%3]); } [0,1,2,3,4].forEach(k=>{ [-1,1].forEach(o=>SZ.bb(V,s+o*(w/2+.32)-.15,s+o*(w/2+.32)+.15,.3+k*.4,.6+k*.4,.12,.2,OCHRE[(k+1)%3])); }); mesh(V);
    SZ.bb(L,s+w/2+.75,s+w/2+.85,2.9,3.3,0,.5,IRON); SZ.bb(Q,s+w/2+.64,s+w/2+.96,2.4,2.9,.36,.64,LT); SZ.bb(L,s+w/2+.6,s+w/2+1.0,2.9,3.0,.32,.68,IRON); }
  // ---------- bell tower on the sunny corner ----------
  { const bel=13.2, bw=1.7, cw=(TX1-TX0-bw)/2; block(TX0,TX1,TZ0,TZ1,0,bel-.2,m.slab); [[TX0,TX0+cw],[TX1-cw,TX1]].forEach(([a,b])=>[[TZ0,TZ0+cw],[TZ1-cw,TZ1]].forEach(([c,d])=>block(a,b,c,d,bel-.2,TE,m.slab))); block(TX0,TX1,TZ0,TZ1,TE-.62,TE,m.slab); bx(TX0+.2,TX1-.2,bel-.2,bel-.1,TZ0+.2,TZ1-.2,m.dark);
    const F=[face('x',TX1),face('z',TZ1),bk(face('x',TX0)),bk(face('z',TZ0))], c=[(TZ0+TZ1)/2,(TX0+TX1)/2,(TZ0+TZ1)/2,(TX0+TX1)/2], sp=[[TZ0,TZ1],[TX0,TX1],[TZ0,TZ1],[TX0,TX1]];
    F.forEach((f,i)=>{ const [a,b]=sp[i],h=[[c[i]-bw/2,c[i]+bw/2,bel-.1,TE-.6]]; if(i===0) h.push([c[i]-.4,c[i]+.4,7.2,8.8],[c[i]-.4,c[i]+.4,3.0,4.6]); if(i===1) h.push([c[i]-.4,c[i]+.4,9.6,11.2]); course(f,a,b,i===1?WE:0,TE,{holes:h}); archHead(f,c[i],TE-.6-bw/2,bw,{d0:-cw,d1:.14}); const B=[]; f.bb(B,c[i]-bw/2-.25,c[i]+bw/2+.25,bel-.22,bel,0,.4,shade(STUC[0],.05)); for(let k=1;k<5;k++) f.bb(B,c[i]-bw/2+k*bw/5-.03,c[i]-bw/2+k*bw/5+.03,bel,bel+.8,.0,.1,IRON); f.bb(B,c[i]-bw/2,c[i]+bw/2,bel+.75,bel+.82,0,.1,IRON); mesh(B); });
    awin(F[0],c[0],7.2,.8,1.6); awin(F[0],c[0],3.0,.8,1.6); { const B=[],f=F[0],z=c[0]; f.bb(B,z-1.0,z+1.0,7.0,7.15,0,.9,WOODD); [-.7,0,.7].forEach(o=>f.bb(B,z+o-.1,z+o+.1,6.5,7.0,0,.8-Math.abs(o)*.2,WOODD)); [-1,1].forEach(o=>f.bb(B,z+o-.04,z+o+.04,7.15,8.1,.05,.9,IRON)); f.bb(B,z-1.0,z+1.0,8.0,8.1,.8,.9,IRON); for(let i=1;i<10;i++) f.bb(B,z-1+i*.2-.025,z-1+i*.2+.025,7.15,8.0,.82,.86,IRON); mesh(B); } awin(F[1],c[1],9.6,.8,1.6);
    // bell inside the belfry, cornice, team band just below the belfry sill
    add(new THREE.CylinderGeometry(.35,.75,1.1,12),m.yel,(TX0+TX1)/2,bel+1.2,(TZ0+TZ1)/2); add(cy(.1,.1,.5,6),m.dark,(TX0+TX1)/2,bel+2.0,(TZ0+TZ1)/2); bx(TX0+.3,TX1-.3,bel+2.2,bel+2.35,(TZ0+TZ1)/2-.15,(TZ0+TZ1)/2+.15,m.dark);
    const B=[],C=[]; F.forEach((f,i)=>{ const [a,b]=sp[i]; f.bb(C,a-.3,b+.3,TE-.3,TE+.05,0,.45,shade(STUC[2],.05)); f.bb(C,a-.15,b+.15,TE-.6,TE-.3,0,.28,shade(STUC[1],.05)); for(let s=a+.1;s<b-.2;s+=.95) f.bb(B,s+.05,Math.min(b,s+.95)-.05,bel-.75,bel-.48,.02,.16,[255,255,255]); }); mesh(C); mesh(B,m.team);
    roofs.tower(T); L.push([bg([(TX0+TX1)/2,TE+TR,(TZ0+TZ1)/2],[(TX0+TX1)/2,TE+TR+1.4,(TZ0+TZ1)/2],.06,.04,6),IRON],[bg([(TX0+TX1)/2-.7,TE+TR+1.15,(TZ0+TZ1)/2],[(TX0+TX1)/2+.5,TE+TR+1.15,(TZ0+TZ1)/2],.04,.04,4),IRON],[at(new THREE.ConeGeometry(.12,.35,6),(TX0+TX1)/2+.6,TE+TR+1.15,(TZ0+TZ1)/2,0,0,-PI/2),IRON],[at(GEO(.04,.3,.36),(TX0+TX1)/2-.65,TE+TR+1.2,(TZ0+TZ1)/2),IRON],[at(new THREE.SphereGeometry(.16,8,6),(TX0+TX1)/2,TE+TR+.15,(TZ0+TZ1)/2),[200,170,80]]); }
  // ---------- loggia: four arches on square piers, tiled shed roof, team band on the beam ----------
  { const F=face('x',LX1),h=3.6,w=ARCH[1]-ARCH[0]-PIER, ys=h-w/2+.2; bx(MX1,LX1,0,.25,LZ0,LZ1,m.slab); for(let i=0;i<12;i++) for(let j=0;j<4;j++) bb(L,MX1+.05+j*.8,MX1+.8+j*.8,.25,.3,LZ0+.05+i*.63,LZ0+.63+i*.63,shade(pick([[178,96,62],[168,88,56],[186,104,70]]),.15));
    const piers=[LZ0+.3,...ARCH.slice(0,-1).map((z,i)=>(z+ARCH[i+1])/2),LZ1-.3]; piers.forEach(z=>{ bx(LX1-.8,LX1,0,LE,z-PIER/2,z+PIER/2,m.slab); [face('x',LX1),face('z',z+PIER/2),bk(face('z',z-PIER/2))].forEach(f=>course(f,f.ax==='x'?z-PIER/2:LX1-.8,f.ax==='x'?z+PIER/2:LX1,0,LE,{len:.6,h:.9})); });
     const cs=piers.slice(0,-1).map((z,i)=>(z+piers[i+1])/2), ww=piers[1]-piers[0]-PIER; const yc=LE-.25; bx(LX1-.8,LX1,yc,LE,LZ0,LZ1,m.slab); course(F,LZ0,LZ1,yc,LE,{len:1.1,h:.5}); cs.forEach(z=>archHead(F,z,yc-ww/2,ww,{d0:-.78}));
    const B=[]; for(let z=LZ0;z<LZ1-.1;z+=.95) F.bb(B,z+.05,Math.min(LZ1,z+.95)-.05,LE-.35,LE-.1,.12,.2,[255,255,255]); mesh(B,m.team); F.bb(L,LZ0-.1,LZ1+.1,LE-.1,LE+.1,0,.3,shade(STUC[0],.05)); tails(F,LZ0,LZ1,LE+.2,{d:.4,step:.55,k:.35}); roofs.loggia(T);
    // inside the loggia: lit back wall, a lantern, a door to the hall
    const LF=face('x',MX1); LF.bx(.8,2.4,0,3.2,0,.1,m.black); const D=[]; for(let i=0;i<4;i++) LF.bb(D,.85+i*.38,1.2+i*.38,.05,3.1,.05,.18,shade(WOODD,.15)); mesh(D); bb(Q,MX1+1.4,MX1+1.7,LE-1.2,LE-.7,2.6,2.9,LT); bb(L,MX1+1.45,MX1+1.65,LE-.7,LE-.2,2.7,2.8,IRON); }
  // ---------- roofs, chimney ----------
  roofs.main(T); roofs.wing(T);
  { const x=CHX,z=CHZ,w=.85,d=.55,z0=MZ1-.2,z1=z+d; bx(x-w,x+w,0,CHT,z0,z1,m.slab); [face('z',z1),face('x',x+w),bk(face('x',x-w))].forEach(f=>course(f,f.ax==='z'?x-w:z0,f.ax==='z'?x+w:z1,0,CHT,{len:.85,h:.9,holes:f.ax==='z'?[[x-.35,x+.35,CHT-1.0,CHT-.25]]:[[z1-.75,z1-.25,CHT-1.0,CHT-.25]]})); bk(face('z',z0)).bx(x-w,x+w,ME+MR*.2,CHT,0,.12,m.slab); course(bk(face('z',z0)),x-w,x+w,ME+MR*.4,CHT,{len:.85,h:.9});
    face('z',z1).bx(x-.35,x+.35,CHT-1.0,CHT-.25,-.4,0,m.black); face('x',x+w).bx(z1-.75,z1-.25,CHT-1.0,CHT-.25,-.4,0,m.black); bb(L,x-w-.15,x+w+.15,CHT,CHT+.18,z0-.15,z1+.15,shade(STUC[2],.04)); barrel([x-w-.2,CHT+.18,z1+.25],[x+w+.2,CHT+.18,z1+.25],[x+w+.2,CHT+.62,(z0+z1)/2],[x-w-.2,CHT+.62,(z0+z1)/2],{sp:.4,seg:.5}); barrel([x+w+.2,CHT+.18,z0-.25],[x-w-.2,CHT+.18,z0-.25],[x-w-.2,CHT+.62,(z0+z1)/2],[x+w+.2,CHT+.62,(z0+z1)/2],{sp:.4,seg:.5}); capRow([x-w-.2,CHT+.75,(z0+z1)/2],[x+w+.2,CHT+.75,(z0+z1)/2],.16); }
  // ---------- walled court: low stucco wall with a tile cap, arched gate, fountain, clipped shrubs ----------
  { const XW=face('x',GX), ZW=face('z',GZ), gate=[2.9,4.9]; bx(GX-.4,GX,0,GH,WZ1,GZ,m.slab); bx(MX1,GX,0,GH,GZ-.4,GZ,m.slab);
    course(XW,WZ1,GZ,0,GH,{holes:[[gate[0],gate[1],0,GH+1]],len:1.2,h:.75}); course(ZW,MX1,GX,0,GH,{len:1.2,h:.75}); course(bk(face('x',GX-.4)),WZ1,GZ,0,GH,{len:1.2,h:.75,holes:[[gate[0],gate[1],0,GH+1]]});
    [[gate[0]-.5,gate[0]],[gate[1],gate[1]+.5]].forEach(([a,b])=>{ bx(GX-.5,GX+.1,0,3.6,a,b,m.slab); course(XW,a,b,0,3.6,{len:.5,h:.6,d1:.2}); }); bx(GX-.5,GX+.1,3.0,3.6,gate[0]-.5,gate[1]+.5,m.slab); course(XW,gate[0]-.5,gate[1]+.5,3.0,3.6,{len:.6,h:.6,d1:.2}); archHead(XW,(gate[0]+gate[1])/2,3.0-1.0,2.0,{d1:.2});
    barrel([GX+.4,3.6,gate[1]+.7],[GX+.4,3.6,gate[0]-.7],[GX-.25,3.95,gate[0]-.7],[GX-.25,3.95,gate[1]+.7],{sp:.4,seg:.5}); barrel([GX-.8,3.6,gate[0]-.7],[GX-.8,3.6,gate[1]+.7],[GX-.25,3.95,gate[1]+.7],[GX-.25,3.95,gate[0]-.7],{sp:.4,seg:.5});
    const G=[]; for(let i=0;i<7;i++) XW.bb(G,gate[0]+.08+i*.28,gate[0]+.2+i*.28,.05,2.4,-.25,-.15,IRON); XW.bb(G,gate[0],gate[1],1.2,1.28,-.25,-.15,IRON); XW.bb(G,gate[0],gate[1],2.3,2.4,-.25,-.15,IRON); mesh(G);
    capRow([GX-.2,GH+.15,WZ1],[GX-.2,GH+.15,gate[0]-.5]); capRow([GX-.2,GH+.15,gate[1]+.5],[GX-.2,GH+.15,GZ]); capRow([MX1,GH+.15,GZ-.2],[GX,GH+.15,GZ-.2]);
    // fountain: octagonal basin with tile rim, a bowl on a column
    const fx=4.8,fz=2.2,FB=[]; for(let i=0;i<8;i++){ const a=i/8*2*PI,b=(i+1)/8*2*PI,r=1.35,mx=fx+Math.cos((a+b)/2)*r,mz=fz+Math.sin((a+b)/2)*r; FB.push([at(GEO(1.1,.7,.3),mx,.35,mz,0,-(a+b)/2+PI/2,0),shade(STUC[1],.05)],[at(GEO(1.12,.14,.42),mx,.74,mz,0,-(a+b)/2+PI/2,0),OCHRE[i%2]]); } mesh(FB); add(cy(1.2,1.2,.5,8),m.pane,fx,.4,fz); add(cy(.2,.25,1.6,8),m.white,fx,.8,fz); add(cy(.7,.3,.35,10),m.white,fx,1.7,fz); add(cy(.55,.55,.1,10),m.pane,fx,1.85,fz);
    const S=[]; [[2.6,6.6],[7.4,6.6],[7.4,.0]].forEach(([x,z])=>bush(S,x,0,z,.6,1.4,.6,10)); for(let z=-.6;z<1.6;z+=.6) bush(S,GX+.6,0,z,.3,.8,.25,2); mesh(S,m.leaf); }
  // downpipes in copper, lamps
  
  mesh(L); mesh(Q,m.sign);
},

// 1: slab and footings, the first block courses, a tile pallet, timber for the formwork
build1(H){
  const {m,bb,bx,shade,pick,mesh,face,block,siteboard}=H, T=tools(H), L=[], CMU=[[178,176,170],[166,164,158],[188,186,180]];
  block(MX0,MX1,MZ0,MZ1,0,.4,m.slab); block(MX1,WX1,WZ0,WZ1,0,.4,m.slab); block(TX0,TX1,TZ0,TZ1,0,.4,m.slab); block(MX1,LX1,LZ0,LZ1,0,.25,m.slab);
  const blk={len:.8,h:.4,cols:CMU,gap:.05,v:.15,d0:-.1,d1:.08};
  T.course(face('x',MX1),MZ0,MZ1,.4,1.6,{...blk,holes:[[LZ0,LZ1,0,9]]}); T.course(face('x',MX1),LZ0,LZ1,.4,.8,blk); T.course(face('z',WZ1),MX1,WX1,.4,1.2,blk); T.course(face('x',WX1),WZ0,WZ1,.4,2.0,{...blk,holes:[[WC-1.5,WC+1.5,.9,9]]}); T.course(face('z',MZ1),MX0,MX1,.4,1.2,blk);
  [face('x',TX1),face('z',TZ1)].forEach(f=>T.course(f,f.ax==='x'?TZ0:TX0,f.ax==='x'?TZ1:TX1,.4,2.4,blk));
  for(let k=0;k<4;k++) for(let i=0;i<3;i++) bb(L,4+i*.85,4.8+i*.85,.4+k*.42,.8+k*.42,3,4.6,shade(pick(CMU),.15)); bb(L,3.8,6.6,0,.16,2.8,4.8,[180,134,80]);
  for(let k=0;k<5;k++) for(let i=0;i<5;i++) bb(L,4.0+i*.42,4.38+i*.42,.16+k*.22,.36+k*.22,-.2,1.0,shade(pick(CLAY),.2)); bb(L,3.8,6.2,0,.16,-.4,1.2,[180,134,80]);
  for(let k=0;k<3;k++) for(let i=0;i<4;i++) bb(L,-6+i*.4,-5.65+i*.4,.4+k*.25,.62+k*.25,-4,2,shade([196,150,92],.2));
  mesh(L); siteboard(GX-.6,5.6,0);
},
// 2: block walls at full height on the main block, arch centring in the loggia, the tower half up, roof timbers
build2(H){
  const {m,bb,bx,shade,pick,mesh,face,block,siteboard,scaffold,bg}=H, T=tools(H), L=[], CMU=[[178,176,170],[166,164,158],[188,186,180]], blk={len:.8,h:.4,cols:CMU,gap:.05,v:.15,d0:-.1,d1:.08}, W=()=>shade(pick([[196,150,92],[180,134,80],[208,164,106]]),.2);
  block(MX0,MX1,MZ0,MZ1,0,.4,m.slab); block(MX1,WX1,WZ0,WZ1,0,.4,m.slab); block(MX1,LX1,LZ0,LZ1,0,.25,m.slab);
  bx(MX0+.1,MX1-.1,0,ME-.2,MZ0+.1,MZ1-.1,m.dark); T.course(face('x',MX1),MZ0,MZ1,.4,ME,{...blk,holes:[[LZ0+.6,LZ1-.6,.4,4.2],[.2-.7,.2+.7,6.6,9],[2.1,3.5,6.6,9],[4.7,6.1,6.6,9],[WZ0,WZ1,0,6]]}); T.course(face('z',MZ1),MX0,MX1,.4,ME,{...blk,holes:[[-3.8,-2.5,2,4.6],[-3.8,-2.5,6.4,8.6]]}); T.course(bk2(face('x',MX0)),MZ0,MZ1,.4,ME,blk);
  bx(MX1,WX1-.1,0,WE-1.6,WZ0+.1,WZ1-.1,m.dark); T.course(face('x',WX1),WZ0,WZ1,.4,WE-1.6,{...blk,holes:[[WC-1.5,WC+1.5,.9,9]]}); T.course(face('z',WZ1),MX1,WX1,.4,WE-1.6,{...blk,holes:[[-.4,1.4,0,3.4],[3.2,4.4,1.6,4.2]]});
  // tower: block to mid height with a slab
  bx(TX0,TX1,0,8.4,TZ0,TZ1,m.dark); [face('x',TX1),face('z',TZ1)].forEach(f=>T.course(f,f.ax==='x'?TZ0:TX0,f.ax==='x'?TZ1:TX1,.4,8.4,{...blk,holes:f.ax==='x'?[[-8.3,-7.5,3,4.6]]:[]})); bb(L,TX0-.1,TX1+.1,8.4,8.6,TZ0-.1,TZ1+.1,[170,168,162]);
  // loggia: piers up, timber centring under each arch
  const piers=[LZ0+.3,...ARCH.slice(0,-1).map((z,i)=>(z+ARCH[i+1])/2),LZ1-.3]; piers.forEach(z=>{ bx(LX1-.8,LX1,.25,3.2,z-PIER/2,z+PIER/2,m.dark); T.course(face('x',LX1),z-PIER/2,z+PIER/2,.25,3.2,{...blk,len:.55}); }); piers.slice(0,-1).forEach((z,i)=>{ const c=(z+piers[i+1])/2,r=(piers[i+1]-z-PIER)/2; for(let k=0;k<8;k++){ const a=Math.PI*k/8,b=Math.PI*(k+1)/8; L.push([bg([LX1-.4,3.2+Math.sin(a)*r,c-Math.cos(a)*r],[LX1-.4,3.2+Math.sin(b)*r,c-Math.cos(b)*r],.12,.12,4),W()]); } L.push([bg([LX1-.4,.25,c],[LX1-.4,3.2+r,c],.09,.09,4),W()]); });
  // roof timbers on the main block
  for(let z=MZ0-.4;z<=MZ1+.5;z+=.9) [MX0-.5,MX1+.5].forEach(x=>L.push([bg([x,ME-.3,z],[MC,ME+MR,z],.1,.1,4),W()])); L.push([bg([MC,ME+MR,MZ0-.4],[MC,ME+MR,MZ1+.5],.13,.13,4),W()]);
  mesh(L); scaffold(face('z',MZ1+.1),MX0,MX1,ME-1,.4); siteboard(GX-.6,5.6,0);
  function bk2(F){ return T.bk(F); }
},
// 3: stucco on, main roof tiled, the wing roof battened with a few rows on, tower roof missing, court wall not built
build3(H){
  const {m,bb,bx,shade,pick,mesh,face,block,siteboard,scaffold,bg}=H, T=tools(H), {bk,course,awin,tails,gwall}=T, L=[], W=()=>shade(pick([[196,150,92],[180,134,80],[208,164,106]]),.2), CMU=[[178,176,170],[166,164,158],[188,186,180]];
  block(MX0,MX1,MZ0,MZ1,0,ME,m.slab); gwall(MX0,MX1,MZ0,MZ1,ME,MR,'z',m.slab); course(face('x',MX1),MZ0,MZ1,0,ME,{holes:[[LZ0,LZ1,0,LH-.1],[-.5,.9,6.6,9],[2.1,3.5,6.6,9],[4.7,6.1,6.6,9],[WZ0,WZ1,0,9]]}); [.2,2.8,5.4].forEach(z=>awin(face('x',MX1),z,6.7,1.3,2.3)); course(face('z',MZ1),MX0,MX1,0,ME,{holes:[[-3.8,-2.5,2,4.6],[-3.8,-2.5,6.4,8.6]]}); awin(face('z',MZ1),-3.15,2.1,1.1,2.4); course(face('z',MZ1),MX0+.5,MX1-.5,ME,ME+MR,{top:x=>ME+MR*(1-Math.abs(x-MC)/((MX1-MX0)/2))-.1});
  roofs.main(T); tails(face('x',MX1),MZ0,MZ1,ME,{d:.7});
  block(MX1,WX1,WZ0,WZ1,0,WE,m.slab); gwall(MX1,WX1,WZ0,WZ1,WE,WR,'x',m.slab); course(face('x',WX1),WZ0,WZ1,0,WE,{holes:[[WC-1.5,WC+1.5,.9,WE-.4]]}); face('x',WX1).bx(WC-1.5,WC+1.5,.9,WE-.4,-.4,0,m.black); course(face('z',WZ1),MX1,4.2,0,WE,{holes:[[-.4,1.4,0,3.4],[3.2,4.4,1.6,4.2]]}); T.course(face('z',WZ1),4.2,WX1,0,WE,{len:.8,h:.4,cols:CMU,gap:.05,v:.15,d0:-.1,d1:.08});
  { const o=.6,hw=(WZ1-WZ0)/2,k=WR/hw,y0=WE-o*k; for(let i=0;i<5;i++){ const t=i/4; L.push([bg([MX1,y0+(WE+WR-y0)*t,WZ1+o-(WZ1+o-WC)*t],[WX1+.6,y0+(WE+WR-y0)*t,WZ1+o-(WZ1+o-WC)*t],.07,.07,4),W()]); } for(let x=MX1;x<=WX1+.6;x+=.9) L.push([bg([x,y0,WZ1+o],[x,WE+WR,WC],.09,.09,4),W()]); T.barrel([WX1+.6,y0,WZ1+o],[MX1-.2,y0,WZ1+o],[MX1-.2,y0+(WE+WR-y0)*.35,WZ1+o-(WZ1+o-WC)*.35],[WX1+.6,y0+(WE+WR-y0)*.35,WZ1+o-(WZ1+o-WC)*.35]); roofs.wing(T,{f:0}); }
  // tower: stuccoed to the belfry, belfry openings framed, no roof yet
  block(TX0,TX1,TZ0,TZ1,0,TE-.6,m.slab); [face('x',TX1),face('z',TZ1)].forEach((f,i)=>{ const a=i?TX0:TZ0,b=i?TX1:TZ1,c=(a+b)/2; course(f,a,b,i?WE:0,TE-.6,{holes:[[c-.85,c+.85,13.1,TE-.6]]}); f.bx(c-.85,c+.85,13.1,TE-.6,-.6,0,m.black); }); for(let x=TX0;x<=TX1;x+=.6) L.push([bg([x,TE-.6,TZ0],[x,TE-.6,TZ1],.08,.08,4),W()]);
  // loggia: piers and arches done, roof not yet
  bx(MX1,LX1,0,.25,LZ0,LZ1,m.slab); const piers=[LZ0+.3,...ARCH.slice(0,-1).map((z,i)=>(z+ARCH[i+1])/2),LZ1-.3]; piers.forEach(z=>{ bx(LX1-.8,LX1,0,LE,z-PIER/2,z+PIER/2,m.slab); course(face('x',LX1),z-PIER/2,z+PIER/2,0,LE,{len:.6,h:.9}); }); const w=piers[1]-piers[0]-PIER; bx(LX1-.8,LX1,LE-.15-w/2-.1+w/2,LE,LZ0,LZ1,m.slab); piers.slice(0,-1).forEach((z,i)=>T.archHead(face('x',LX1),(z+piers[i+1])/2,LE-.25-w/2,w));
  for(let z=LZ0+.2;z<=LZ1;z+=.9) L.push([bg([LX1+.3,LE,z],[MX1,LH,z],.08,.08,4),W()]);
  mesh(L); scaffold(face('x',TX1+.1),TZ0,TZ1,TE-1.2,.4); siteboard(GX-.6,5.6,0);
},
// 1: roofs burnt off, stucco blackened and broken, the tower stands with its belfry smashed, loggia arches half down
destroyed1(H){
  const {m,bb,bx,mesh,face,rubble,scorch,bg,cy,at,add,block,shade,pick,J,R}=H, T=tools(H), L=[], SOOT=[[150,144,134],[140,134,124],[158,152,142]];
  // charred stucco: grimy lime low down, smoke-black toward the ragged tops, little shade noise so it never reads as a checkerboard
  const LO=[[176,168,154],[168,160,146],[182,174,160]], HI=[[78,74,70],[70,66,62],[84,80,76]];
  const tone=f=>{ const a=pick(LO),b=pick(HI),q=Math.min(1,Math.max(0,f)); return shade(a.map((v,i)=>v+(b[i]-v)*q),.05); };
  const broken=(F,s0,s1,hf,{w=1.0,t=.45,top=7}={})=>{ const P=[],n=Math.max(1,Math.round((s1-s0)/w)),e=(s1-s0)/n; for(let i=0;i<n;i++){ const a=s0+i*e,h1=Math.max(.3,hf(a+e/2)+J(.7)); for(let y=0;y<h1-.02;y+=.95) P.push([y,Math.min(h1,y+.95),a]); }
    P.forEach(([y0,y1,a])=>F.bb(L,a+.02,a+e-.02,y0+.02,y1,-t,.02+R()*.02,tone((y0+y1)/2/top))); };
  const hole=(F,s0,s1,y0,y1,top)=>{ F.bb(L,s0,s1,y0,Math.min(y1,top),.04,.07,shade([22,20,18],.15)); F.bb(L,s0-.1,s1+.1,Math.min(y1,top),Math.min(y1+.8,top),.04,.06,shade([44,40,36],.2)); };   // burnt-out window and the soot it licked up the wall
  scorch(MX0,GX,TZ0,GZ-.5);
  block(MX0,MX1,MZ0,MZ1,0,.4,m.dark); block(MX1,WX1,WZ0,WZ1,0,.4,m.dark);
  broken(face('x',MX1+.12),MZ0,MZ1,s=>s<1?8.8-Math.abs(s)*.3:6.6+Math.sin(s*1.4)*1.6,{cols:SOOT,w:1.0}); broken(face('z',MZ1+.12),MX0,MX1,s=>9.4-Math.abs(s-MC)*.7,{cols:SOOT,w:1.0}); broken(face('x',MX0+.4),MZ0,MZ1,s=>7.8+Math.cos(s)*1.3,{cols:SOOT,w:1.0}); broken(face('z',MZ0+.4),MX0,MX1,s=>8.6,{cols:SOOT,w:1.0});
  broken(face('x',WX1+.12),WZ0,WZ1,s=>Math.abs(s-WC)<1.4?.9:4.6+Math.abs(s-WC)*.4,{cols:SOOT,w:.9}); broken(face('z',WZ1+.12),MX1,WX1,s=>3.4+Math.sin(s)*1.2,{cols:SOOT,w:.9});
  [.2,2.8].forEach(z=>hole(face('x',MX1+.12),z-.6,z+.6,6.7,8.7,8.2)); hole(face('x',MX1+.12),5.0,5.8,6.7,8.7,7.4); hole(face('z',MZ1+.12),-3.7,-2.6,2.1,4.4,9); hole(face('z',MZ1+.12),-3.7,-2.6,6.5,8.4,8.6); hole(face('z',WZ1+.12),3.25,4.35,1.6,4.0,3.6);
  [[-2.9,6.7],[2.3,6.7],[2.3,2.1]].forEach(([z,y])=>hole(T.bk(face('x',MX0-.05)),z-.6,z+.6,y,y+2,y>5?7.6:9));
  // tower: standing to the belfry floor, a corner of the belfry left, the bell on the ground
  { const F=[face('x',TX1+.12),face('z',TZ1+.12),face('x',TX0+.4),face('z',TZ0+.4)]; bx(TX0+.2,TX1-.2,0,12.6,TZ0+.2,TZ1-.2,m.dark); broken(F[0],TZ0,TZ1,s=>13.2+(s-TZ0)*.9,{cols:SOOT,w:.9}); broken(F[1],TX0,TX1,s=>12.4+(TX1-s)*.4,{cols:SOOT,w:.9}); broken(F[2],TZ0,TZ1,s=>12.8,{cols:SOOT,w:.9}); broken(F[3],TX0,TX1,s=>13.6-Math.abs(s-6.5),{cols:SOOT,w:.9});
    const b=add(new H.THREE.CylinderGeometry(.35,.75,1.1,12),m.dark,TX1+1.1,.55,TZ1+1.8); b.rotation.z=1.2; hole(F[0],-8.3,-7.5,7.2,8.8,13); hole(F[0],-8.3,-7.5,3.0,4.6,13); hole(F[1],6.1,6.9,9.6,11.2,12); }
  // loggia: two piers and one arch left, the rest down
  { const piers=[LZ0+.3,...ARCH.slice(0,-1).map((z,i)=>(z+ARCH[i+1])/2),LZ1-.3]; bx(MX1,LX1,0,.25,LZ0,LZ1,m.dark); piers.forEach((z,i)=>{ const h=i<2?LE:i===2?2.2:1.0; bx(LX1-.8,LX1,0,h,z-PIER/2,z+PIER/2,m.slab); T.course(face('x',LX1),z-PIER/2,z+PIER/2,0,h,{len:.6,h:.9,cols:SOOT}); }); const w=piers[1]-piers[0]-PIER; bx(LX1-.8,LX1,LE-.6,LE,piers[0],piers[1],m.slab); T.archHead(face('x',LX1),(piers[0]+piers[1])/2,LE-.25-w/2,w,{cols:SOOT,ring:[120,112,100]});
    const B=[]; for(let z=piers[0];z<piers[1]-.1;z+=.95) bb(B,LX1+.12,LX1+.2,LE-.35,LE-.1,z+.05,Math.min(piers[1],z+.95)-.05,[255,255,255]); mesh(B,m.team); }
  // court wall still mostly standing, charred beams in the rooms
  bx(GX-.4,GX,0,GH,WZ1,2.6,m.slab); T.course(face('x',GX),WZ1,2.6,0,GH,{len:1.2,h:.75,cols:SOOT}); bx(1,GX,0,1.4,GZ-.4,GZ,m.slab); T.course(face('z',GZ),1,GX,0,1.4,{len:1.2,h:.75,cols:SOOT,top:x=>1.6-(x-1)*.05});
  [[-4,-1],[0,1],[4,-1]].forEach(([z,s])=>L.push([bg([MX0+.6,6.6,z],[MX1-1,1.2,z+s*1.2],.14,.14,4),[40,34,30]])); [0,2.5,5].forEach(x=>L.push([bg([x,WE-1.4,WZ0+.6],[x+.4,1.0,WZ1-.8],.13,.13,4),[40,34,30]]));
  mesh(L); rubble(MX0+.4,MX1-.4,MZ0+.4,MZ1-.4,3.6,170,{ember:.07,cols:[...SOOT,[176,86,50],[150,76,44]]}); rubble(MX1,WX1-.3,WZ0+.3,WZ1-.3,2.2,90,{ember:.05,cols:[...SOOT,[176,86,50],[160,76,44]]});
},
// 2: low heap of stucco and broken clay tile, the tower stump and one loggia arch remain
destroyed2(H){
  const {m,bb,bx,mesh,face,rubble,scorch,bg,add,block,shade,pick,J}=H, T=tools(H), L=[], SOOT=[[176,168,154],[166,158,146],[182,174,160]],
    broken=(F,s0,s1,hf)=>{ const n=Math.max(1,Math.round((s1-s0)/1.0)),e=(s1-s0)/n; for(let i=0;i<n;i++){ const a=s0+i*e,h1=Math.max(.3,hf(a+e/2)+J(.5)); for(let y=0;y<h1-.02;y+=.95) F.bb(L,a+.02,a+e-.02,y+.02,Math.min(h1,y+.95),-.45,.03,shade(y>1.2?[120,114,106]:[170,162,150],.06)); } }, HEAP={cols:[...SOOT,[92,88,82],[80,76,72],[150,76,44],[128,66,40],[160,82,50]]};
  scorch(MX0,GX,TZ0,GZ-.5); block(MX0,MX1,MZ0,MZ1,0,.4,m.dark); block(MX1,WX1,WZ0,WZ1,0,.4,m.dark);
  bx(TX0+.2,TX1-.2,0,2.4,TZ0+.2,TZ1-.2,m.dark); broken(face('x',TX1+.12),TZ0,TZ1,s=>2.4+(s-TZ0)*.2,{cols:SOOT}); broken(face('z',TZ1+.12),TX0,TX1,s=>2.6-(s-TX0)*.3,{cols:SOOT});
  { const piers=[LZ0+.3,...ARCH.slice(0,-1).map((z,i)=>(z+ARCH[i+1])/2)]; bx(LX1-.8,LX1,0,2.4,piers[0]-PIER/2,piers[0]+PIER/2,m.slab); T.course(face('x',LX1),piers[0]-PIER/2,piers[0]+PIER/2,0,2.4,{len:.6,h:.8,cols:SOOT}); }
  broken(face('x',MX0+.4),MZ0,MZ1,s=>1.8+Math.sin(s)*.5,{cols:SOOT}); broken(face('x',GX),WZ1,2,s=>1.1,{cols:SOOT});
  const b=add(new H.THREE.CylinderGeometry(.35,.75,1.1,12),m.dark,TX1+1.0,.55,TZ1+1.6); b.rotation.z=1.25;
  mesh(L); rubble(MX0+.2,MX1+.3,MZ0+.2,MZ1-.2,2.6,260,HEAP); rubble(MX1,WX1,WZ0,WZ1,1.6,120,HEAP);
}});
}
