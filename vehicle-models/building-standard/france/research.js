// French research institute (fr-research), 4 × 4 tiles: the same plan as `research`. Kept: the five-storey lab block with ribbon windows and
// its two-storey podium, the big test dome on a drum in the sun with the equipment hatch, the lattice antenna mast, the wind tunnel with its
// bell mouth along the front, the two cryogenic tanks and the test round on its rail.
// French: a modern public laboratory in white concrete, glass and steel. The sunny end wall is an all-glass front behind a white steel cage with a glazed
// moving stair climbing across it, coloured sun fins stand between the long windows, white curved ventilation funnels rise from the roof, the podium stands
// on round posts under the sign RECHERCHE, the dome is ribbed zinc on a cream stone drum with tall arched windows, like an old observatory, and the mast, tunnel and tanks are white with ochre bands.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const LX0=-22, LX1=-1.4, LZ0=-22, LZ1=-9, LE=22.4, FL=[0,5.2,9.6,14.0,18.4];   // lab tower: box, roof height, floor levels
const PZ1=-3.4, PE=9.4;                                                        // two-storey podium in front of the lab
const DX=10.4, DZ=-10.6, DR=9.2, DE=10.4, DS=.9;                               // test dome: centre, drum radius, drum height, dome squash
const MX=3.2, MZ=-19.2, MH=35, MW0=1.9, MW1=.55;                               // antenna mast: base, height, half widths
const TZ=11.2, TY=5.2;                                                         // wind tunnel axis
const TX=[-21.6,-16.6,-6.2,3.2,9.2,12.2];                                      // fan | diffuser | test section | contraction | settling | mouth
const TR=[3.9,3.9,2.7,2.7,4.6,4.6];

const W=[214,220,222], DK=[52,60,66], LT=[255,226,160], WHITE=[[226,230,230],[214,220,222],[236,238,236],[220,224,224]], DOMEC=[[160,170,176],[151,161,168],[170,179,184],[142,153,160],[165,174,180]];
const PCON=[[228,227,221],[220,219,213],[236,235,229],[213,212,206]], TUN=[[206,204,196],[197,195,187],[215,213,206],[189,187,180]], RD=[214,142,62], WT=[238,237,231];
const FIN=[[204,92,60],[226,178,74],[104,146,108],[238,237,231]], TUBE=[204,66,44], DRUM=[[224,214,190],[216,205,180],[231,222,200],[208,197,172]], COP=[112,164,146];   // sun fins and the floor of the moving stair
const rw=k=>k===9?RD:[206,212,214];                                          // mast sections
// small roofs in zinc, shared by all states
const RF={ core:{x0:LX0+2,x1:LX0+7,z0:LZ0+2,z1:LZ0+6,y:LE+3.6,h:1.1,over:.4,kind:'hip',mat:'zinc',s:.7,band:0},
  ctrl:{x0:TX[2]+.6,x1:TX[3]-2.4,z0:TZ-2.4,z1:TZ+2.6,y:TY+6.6,h:1.3,over:.45,kind:'hip',mat:'zinc',s:.8,band:1} };
const kitC=H=>H.frKit||(H.frKit=FR(H));
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});

function kit(H){
  const {THREE,PI,GEO,at,bg,bb,mesh,shade,pick,c8,m}=H;
  const rail=(L,pts,y,q=H.YEL,h=1.1)=>{ for(let i=0;i<pts.length-1;i++){ const [a,b]=[pts[i],pts[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.6)); [h*.5,h].forEach(k=>L.push([bg([a[0],y+k,a[1]],[b[0],y+k,b[1]],.055,.055,4),q])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([bg([x,y,z],[x,y+h,z],.055,.055,4),q]); } } };
  // lapped plate tube along X from x0 (radius r0) to x1 (radius r1)
  const tube=(L,x0,x1,r0,r1,cols,{yc=TY,zc=TZ,n=20,seg=1.7,core=1}={})=>{ const k=Math.max(1,Math.round(Math.abs(x1-x0)/seg)); for(let j=0;j<k;j++){ const a=x0+(x1-x0)*j/k,b=x0+(x1-x0)*(j+1)/k,r=r0+(r1-r0)*(j+.5)/k,sl=Math.atan2(r1-r0,x1-x0); for(let i=0;i<n;i++){ const t=(i+(j%2)/2)/n*2*PI,g=GEO(Math.abs(b-a)/Math.cos(sl)-.08,.22,2*r*Math.tan(PI/n)-.06); g.rotateZ(sl); g.translate(0,r,0); g.rotateX(t); g.translate((a+b)/2,yc,zc); L.push([g,shade(pick(cols),.2)]); } }
    if(core) H.add(H.bg([x0,yc,zc],[x1,yc,zc],r0-.12,r1-.12,n),m.black); };
  const hoop=(L,x,r,q=W,{yc=TY,zc=TZ}={})=>L.push([at(H.cy(r,r,.3,24),x,yc,zc,0,0,PI/2),shade(q,.06)]);
  // band of dome panels between angles th0 and th1 from the top
  const domeBand=(L,r,th0,th1,rows,n,cols,{x=DX,y=DE,z=DZ,sy=DS,skip=()=>false}={})=>{ for(let j=0;j<rows;j++) for(let i=0;i<n;i++){ if(skip(i,j)) continue; const a=th0+(th1-th0)*j/rows; L.push([at(new THREE.SphereGeometry(r,2,2,(i+(j%2)/2)/n*2*PI,2*PI/n*.93,a+.012,(th1-th0)/rows*.9).scale(1,sy,1),x,y,z),shade(pick(cols),.25)]); } };
  // drum of upright concrete panels, rows of 1.6 m
  const drum=(L,r,y0,y1,cols,{n=26,skip=()=>false,x=DX,z=DZ}={})=>{ const rows=Math.max(1,Math.round((y1-y0)/1.6)),e=(y1-y0)/rows; for(let j=0;j<rows;j++) for(let i=0;i<n;i++){ if(skip(i,j)) continue; const t=(i+(j%2)/2)/n*2*PI; L.push([at(GEO(2*r*Math.tan(PI/n)-.07,e-.07,.3),x+Math.sin(t)*r,y0+(j+.5)*e,z+Math.cos(t)*r,0,t,0),shade(pick(cols),.18)]); } };
  // tapered square lattice tower
  const tower=(L,x,z,y0,h,w0,w1,qq,{top=1}={})=>{ const n=Math.max(1,Math.round(h/3.2)),C=[[1,1],[1,-1],[-1,-1],[-1,1]]; for(let k=0;k<n;k++){ const q=typeof qq==='function'?qq(k):qq; const a=y0+h*k/n,b=y0+h*(k+1)/n,wa=w0+(w1-w0)*k/n,wb=w0+(w1-w0)*(k+1)/n; C.forEach(([i,j],c)=>{ const [i2,j2]=C[(c+1)%4]; L.push([bg([x+i*wa,a,z+j*wa],[x+i*wb,b,z+j*wb],.15,.15,4),q],[bg([x+i*wa,a,z+j*wa],[x+i2*wb,b,z+j2*wb],.07,.07,4),q],[bg([x+i2*wa,a,z+j2*wa],[x+i*wb,b,z+j*wb],.07,.07,4),q]); if(k<n-1||top) L.push([bg([x+i*wb,b,z+j*wb],[x+i2*wb,b,z+j2*wb],.08,.08,4),q]); }); } };
  const C=kitC(H), pan=(F,a,b,y0,y1,holes=[],o={})=>C.wall(F,a,b,y0,y1,PCON,{tw:2.2,th:1.3,holes});
  // the glass end wall: panes between white floor bands, a cage of round posts and cross braces, and a glazed moving stair climbing across it.
  // top = finished height (build3 stops lower), tube 0 leaves the stair off
  const cage=(F,a,b,y0,y1,{tube=1,glass=1,top=y1}={})=>{ const {glaze,R}=H, lv=[y0,...FL.filter(f=>f>y0+1&&f<y1-1),y1].filter(y=>y<=top+.1), G=C.off(F,1.05), L=[], n=4, S=[...Array(n+1)].map((_,i)=>a+.45+(b-a-.9)*i/n);
    for(let k=0;k<lv.length-1;k++){ if(glass) glaze(F,a+.35,b-.35,lv[k]+.35,lv[k+1]-.35,10,3,{warm:.16,fr:0}); } lv.forEach((y,k)=>{ for(let i=0;i<8;i++) F.bb(L,a+(b-a)*i/8+.01,a+(b-a)*(i+1)/8-.01,y-.34,y+.34,0,k?.95:.7,shade(WT,.06)); if(k) F.bb(L,a+.1,b-.1,y-.12,y+.12,.95,1.2,shade(WT,.05)); });
    S.forEach(s=>F.bb(L,s-.17,s+.17,y0,lv[lv.length-1],.9,1.22,shade(WT,.05))); for(let k=0;k<lv.length-1;k++) for(let i=0;i<n;i++){ G.bar(L,[S[i],lv[k]],[S[i+1],lv[k+1]],.11,.1,[214,216,212]); G.bar(L,[S[i+1],lv[k]],[S[i],lv[k+1]],.11,.09,[206,208,204]); } mesh(L);
    if(tube){ const A=[b-.9,y0+.2],B=[a+1.4,y1-2.4],P=C.P3,p=(t,y,d)=>P(F,A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t+y,d),T=[],Q=[],N=11; C.beam(T,p(-.04,-.1,1.95),p(1.04,-.1,1.95),1.5,.3,TUBE); C.beam(T,p(-.04,.28,2.72),p(1.04,.28,2.72),.12,.7,TUBE); for(let i=0;i<=N;i++){ const t=i/N,q=[[1.2,0],[1.2,1.35],[1.55,1.95],[2.35,1.95],[2.7,1.35],[2.7,0]]; for(let k=0;k<5;k++) C.beam(T,p(t,q[k][1],q[k][0]),p(t,q[k+1][1],q[k+1][0]),.17,.17,shade(WT,.04)); if(i<N){ const u=(i+.08)/N,v=(i+.92)/N; C.beam(Q,p(u,1.93,1.95),p(v,1.93,1.95),.8,.08,shade(pick(H.GLASS),.3)); C.beam(Q,p(u,1.0,2.68),p(v,1.0,2.68),.07,.7,shade(R()<.2?pick(H.WARM):pick(H.GLASS),.3)); C.beam(Q,p(u,1.66,2.53),p(v,1.66,2.53),.4,.4,shade(pick(H.GLASS),.3)); } } mesh(T); mesh(Q,m.pane); } };
  // tall arched windows between the pilasters of the drum; glass 0 leaves dark openings
  const arcade=(L,glass=1)=>{ const G=[],r=DR+.16; for(let i=0;i<20;i++){ if(i>3&&i<7) continue; const t=i/20*2*PI,put=(A,w,h,d,u,y,dd,q,rz=0)=>{ const g=GEO(w,h,d); if(rz) g.rotateZ(rz); g.translate(u,y,dd); g.rotateY(t); g.translate(DX+Math.sin(t)*r,0,DZ+Math.cos(t)*r); A.push([g,q]); },k=()=>shade(C.ST,.06),y0=1.7,y1=6.1,w=1.5; put(L,w,y1-y0,.12,0,(y0+y1)/2,.05,[20,22,24]); [-.5,0,.5].forEach(o=>put(L,w*.33,Math.sqrt(1-(Math.abs(o)*1.33)**2)*w/2,.12,o,y1+Math.sqrt(1-(Math.abs(o)*1.33)**2)*w/4,.05,[20,22,24]));
      if(glass) for(let a=0;a<2;a++) for(let j=0;j<4;j++) put(G,.62,.98,.06,(a-.5)*.72,y0+.55+j*1.08,.14,shade(H.R()<.18?pick(H.WARM):pick(H.GLASS),.35)); [-1,1].forEach(e=>[0,1,2,3,4].forEach(j=>put(L,.3,.84,.34,e*.9,y0+.44+j*.88,.1,k()))); put(L,2.3,.28,.5,0,y0-.12,.14,k()); for(let j=0;j<6;j++){ const a=(j+.5)*PI/6; put(L,.3,.5,.36,Math.cos(a)*.9,y1+Math.sin(a)*.9,.1,k(),a); } put(L,.34,.55,.5,0,y1+1.0,.12,k()); } if(G.length) mesh(G,m.pane); };
  // white ventilation funnel: a pipe with a bent neck and a wide mouth turned to the sun
  const funnel=(x,z,y,h,rr=.6,turn=PI/4)=>{ const L=[],q=()=>shade(WT,.07),n=6,Rb=rr*1.7,dx=Math.cos(turn),dz=Math.sin(turn); for(let i=0;i<3;i++) L.push([at(H.cy(rr,rr,h/3-.05,16),x,y+(i+.5)*h/3,z),q()]); L.push([at(H.cy(rr+.18,rr+.18,.35,16),x,y+.2,z),RD]); const p=t=>[x+dx*(Rb-Rb*Math.cos(t)),y+h+Rb*Math.sin(t),z+dz*(Rb-Rb*Math.cos(t))]; for(let i=0;i<n;i++) L.push([bg(p(i/n*PI/2-.04),p((i+1)/n*PI/2+.04),rr,rr,16),q()]);
    const c=y+h+Rb,o=t=>[x+dx*(Rb+t),c,z+dz*(Rb+t)]; L.push([bg(o(0),o(.9),rr,rr*1.55,16),q()],[bg(o(.86),o(1.02),rr*1.62,rr*1.62,16),q()],[bg(o(.98),o(1.05),rr*1.36,rr*1.36,16),[40,46,50]]); mesh(L); };
  // white pilasters round the drum; skipT = angles left free
  const pil=(L,r,y0,y1,q=WT,skip=()=>false)=>{ for(let i=0;i<20;i++){ if(skip(i)) continue; const t=(i+.5)/20*2*PI, put=(w,h,d,y,c)=>L.push([at(GEO(w,h,d),DX+Math.sin(t)*r,y,DZ+Math.cos(t)*r,0,t,0),shade(c,.06)]); const n=Math.max(1,Math.round((y1-y0-1.2)/1.7)); for(let j=0;j<n;j++) put(.9,(y1-y0-1.2)/n-.05,.85,y0+.7+(j+.5)*(y1-y0-1.2)/n,q); put(1.25,.7,1.15,y0+.35,q.map(v=>v*.9)); put(1.2,.5,1.1,y1-.25,q); } };
  return {rail,tube,hoop,domeBand,drum,tower,C,pan,cage,arcade,funnel,pil};
}

registerBuilding({ id:'fr-research', name:'French Research Institute', role:'Researches military technology · 4 × 4 tiles', dist:118, ty:13, seed:89,

build(H){
  const {skin,CONC,CLAD,THREE,add,root,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,STEEL,glaze,posts,hazard,shutter,unit,mesh,GEO,block,flat,pipe,YEL,RED,BLU,c8,drum:drm,tufts,stack,silo,dome,dishAt,stairs}=H;
  const {rail,tube,hoop,domeBand,drum,tower,C,pan,cage,arcade,funnel,pil}=kit(H), panels={tw:2.3,th:1.5,cols:PCON,mt:m.any}, white={cols:PCON,tw:1.5,th:1.5,mt:m.any};

  // ---------- lab tower: five storeys of ribbon windows with coloured sun fins, glass end wall, funnels on the roof ----------
  { const FX=face('x',LX1), FZ=face('z',LZ1);
    block(LX0,LX1,LZ0,LZ1,0,LE,m.slab); const y=flat(LX0,LX1,LZ0,LZ1,LE,{p:1.0});
    const rib=FL.slice(1).map(f=>[f+1.1,f+3.4]);
    { const rs=rib.filter(r=>r[0]>PE), s0=LX0, s1=LX1; pan(FZ,s0,s1,PE,LE,rs.map(([a,b])=>[s0+.9,s1-.9,a,b])); rs.forEach(([a,b])=>{ glaze(FZ,s0+1,s1-1,a,b,14,1,{warm:.14}); const L=[]; FZ.bb(L,s0+.5,s1-.5,b,b+.35,0,.75,WT); FZ.bb(L,s0+.5,s1-.5,a-.32,a,0,.55,WT); for(let i=1;i<4;i++) FZ.bb(L,s0+i*(s1-s0)/4-.28,s0+i*(s1-s0)/4+.28,a,b,0,.42,WT); for(let i=0;i<16;i++) if(i%4) FZ.bb(L,s0+i*(s1-s0)/16-.09,s0+i*(s1-s0)/16+.09,a,b,.1,.72,shade(FIN[(i*5+Math.round(a*3))%4],.08)); mesh(L); }); }
    cage(FX,LZ0+.3,LZ1-.3,PE+.3,LE-.3);
    pan(flip(face('x',LX0)),LZ0,LZ1,0,LE); pan(flip(face('z',LZ0)),LX0,LX1,0,LE);
    { const L=[]; [LX0+.35,LX1-.35].forEach(s=>{ for(let k=0;k<6;k++) FZ.bb(L,s-.4,s+.4,PE+k*13/6+.02,PE+(k+1)*13/6-.02,0,.5,shade(WT,.06)); }); [LZ0+.3,LZ1-.3].forEach(s=>{ for(let k=0;k<10;k++) FX.bb(L,s-.32,s+.32,k*2.24+.02,(k+1)*2.24-.02,0,.44,shade(WT,.06)); }); mesh(L); } trim(FZ,LX0,LX1+.3,LE+.5,.6); trim(FX,LZ0,LZ1+.3,LE+.5,.6);
    // lower floors on the sun side, behind the podium line
    pan(FX,LZ0,LZ1,0,PE,[[LZ0+.7,LZ1-.7,6.3,8.5],[LZ0+.7,LZ1-.7,1.4,3.6]]); glaze(FX,LZ0+.8,LZ1-.8,6.3,8.5,10,1,{warm:.2}); glaze(FX,LZ0+.8,LZ1-.8,1.4,3.6,10,1,{warm:.25});
    // roof: stair core, fume exhaust stacks in a row, air handlers, duct
    const R=[]; bb(R,LX0+2,LX0+7,y,LE+3.6,LZ0+2,LZ0+6,[196,192,182]); mesh(R); skin(face('x',LX0+7),LZ0+2.05,LZ0+5.95,y+.05,y+3.3,{...white,tw:1.2}); skin(face('z',LZ0+6),LX0+2.05,LX0+6.95,y+.05,y+3.3,{...white,tw:1.0,holes:[[LX0+3.2,LX0+4.6,0,y+2.6]]}); bx(LX0+3.3,LX0+4.5,y,y+2.5,LZ0+6,LZ0+6.15,m.dark); C.seamroof(RF.core);
    [-13.6,-10.6,-7.6].forEach((x,i)=>funnel(x,LZ0+3.6,y,3.6+(i%2)*.8,.72));
    unit(-14.4,y,-13.2,3.0,1.6,3.6,2); unit(-7.4,y,-13.2,3.0,1.6,3.6,2); { const D=[]; bb(D,-17.8,-3.2,y+.3,y+1.3,-16.4,-15.4,[176,184,188]); for(let i=0;i<8;i++) bb(D,-17.6+i*1.8,-17.3+i*1.8,y,y+.3,-16.5,-15.3,DK); mesh(D); }
    const Q=[]; rail(Q,[[LX0+.3,LZ1-.35],[LX1-.35,LZ1-.35],[LX1-.35,LZ0+.3]],y+1.0,[206,212,214]); mesh(Q); }

  // ---------- podium: two storeys in front, glazed lobby and entrance canopy ----------
  { const FX=face('x',LX1), FZ=face('z',PZ1);
    block(LX0,LX1,LZ1,PZ1,0,PE,m.slab); const y=flat(LX0,LX1,LZ1,PZ1,PE,{p:.8});
    C.wall(FZ,LX0,LX1,0,1.6,C.CONCRETE,{tw:2.2,th:.8,holes:[[-14,-7.6,0,8]]}); pan(FZ,LX0,LX1,1.6,PE,[[LX0+.7,-14.4,5.9,8.2],[-7.2,LX1-.7,5.9,8.2],[-14,-7.6,0,8.2],[LX0+.7,-14.4,2.6,4.6],[-7.2,LX1-.7,2.6,4.6]],{h:2.6});
    [[LX0+.8,-14.6],[-7.0,LX1-.8]].forEach(([a,b])=>{ glaze(FZ,a,b,5.9,8.2,Math.round((b-a)/1.3),1,{warm:.2}); glaze(FZ,a,b,2.6,4.6,Math.round((b-a)/1.3),1,{warm:.25}); });
    glaze(FZ,-13.8,-7.8,.1,8.1,5,4,{warm:.3}); pan(FX,LZ1,PZ1,0,PE,[[LZ1+.7,PZ1-.7,5.9,8.2],[LZ1+.7,PZ1-.7,2.6,4.6]],{w:2.8}); glaze(FX,LZ1+.8,PZ1-.8,5.9,8.2,4,1,{warm:.2}); glaze(FX,LZ1+.8,PZ1-.8,2.6,4.6,4,1,{warm:.2});
    C.pilasters(FZ,[LX0+.55,-14.55,-7.05,LX1-.55],0,PE-.1,{w:.8,d:.6,cap:0,base:0,q:WT}); { const L=[]; [[LX0+1.2,-15.1],[-6.4,LX1-1.2]].forEach(([a,b])=>[[2.3,2.6],[4.6,4.9],[5.6,5.9],[8.2,8.5]].forEach(([c,d])=>FZ.bb(L,a,b,c,d,0,.4,WT))); mesh(L); } trim(FZ,LX0,LX1+.3,PE+.4,.55); trim(FX,LZ1,PZ1+.3,PE+.4,.55);
    const L=[],Q=[]; FZ.bb(L,-15.0,-6.6,8.4,8.75,0,3.2,W); [-14.4,-10.8,-7.2].forEach(s=>L.push([at(cy(.2,.2,8.4,12),s,4.2,PZ1+2.8),WT])); [-12.6,-9.0].forEach(s=>FZ.bb(Q,s-.6,s+.6,8.3,8.4,.4,2.8,LT)); FZ.bb(L,-15.0,-6.6,0,.18,0,3.4,[190,190,184]);
    // name board on the podium roof edge
    C.hsign(face('z',PZ1+.5),-11.2,PE+1.5,'RECHERCHE',{size:1.45,pad:.45,bg:C.SIGNGREEN});
    [LX0+.6,LX1-.6].forEach(x=>pipe(L,[[x,PE,PZ1+.45],[x,.2,PZ1+.45]],.13,W)); mesh(L); mesh(Q,m.sign);
    unit(-18.6,y,-6.0,2.6,1.2,2.8,1); unit(-4.6,y,-6.2,2.2,1.1,2.2,1); }

  // ---------- test dome: white concrete drum, ribbed zinc dome, equipment hatch to the sun, glazed link ----------
  { const L=[]; drum(L,DR,0,DE,DRUM,{n:26}); arcade(L); pil(L,DR+.25,0,DE-1.35,C.ST,i=>i===4||i===5); mesh(L); add(cy(DR-.1,DR-.1,DE,26),m.slab,DX,DE/2,DZ);
    dome(DX,DE,DZ,DR+.15,{q:DOMEC,n:44,rows:10,sy:DS});
    // meridian ribs and two stiffener rings in white, so the dome reads as a framed metal shell, not a heap of blocks
    { const B=[],P=(a,t,r)=>[DX+Math.sin(t)*Math.cos(a)*r,DE+Math.cos(t)*r*DS,DZ+Math.sin(t)*Math.sin(a)*r]; for(let i=0;i<16;i++){ const a=i/16*2*PI; for(let k=0;k<8;k++){ const t0=.2+k/8*(PI/2-.2),t1=.2+(k+1)/8*(PI/2-.2); B.push([bg(P(a,t0,DR+.32),P(a,t1,DR+.32),.13,.13,4),shade([232,236,238],.05)]); } }
      [.62,1.08].forEach(t=>{ for(let i=0;i<48;i++){ const a0=i/48*2*PI,a1=(i+1)/48*2*PI; B.push([bg(P(a0,t,DR+.3),P(a1,t,DR+.3),.11,.11,4),shade(W,.05)]); } }); mesh(B); }
    // ring beam with the team band, crane rail and top vent
    const R=[]; for(let i=0;i<40;i++){ const t=i/40*2*PI; R.push([at(GEO(2*(DR+.45)*Math.tan(PI/40)-.03,.7,.4),DX+Math.sin(t)*(DR+.25),DE-.1,DZ+Math.cos(t)*(DR+.25),0,t,0),shade(W,.06)]); } mesh(R);
    const T=[]; for(let i=0;i<40;i++){ const t=i/40*2*PI; T.push(at(GEO(2*(DR+.5)*Math.tan(PI/40)-.12,.45,.2),DX+Math.sin(t)*(DR+.5),DE-1.1,DZ+Math.cos(t)*(DR+.5),0,t,0)); } add(H.merge(T),m.team);
    { const C=[]; c8(C,DX,DE+DR*DS-.3,DZ,1.6,.9,[196,202,204],16); c8(C,DX,DE+DR*DS+.6,DZ,1.9,.2,DK,16); for(let i=0;i<8;i++){ const t=i/8*2*PI; C.push([at(GEO(.5,.6,.2),DX+Math.sin(t)*1.7,DE+DR*DS+.3,DZ+Math.cos(t)*1.7,0,t,0),[60,66,70]]); }
    { const ty=DE+DR*DS+.8; C.push([at(cy(.75,.9,1.1,14),DX,ty+.5,DZ),COP],[at(cy(1.05,1.05,.16,14),DX,ty+1.1,DZ),COP.map(v=>v*.85)],[bg([DX,ty+1.1,DZ],[DX,ty+4.2,DZ],.09,.05,6),[200,206,208]]); [1.9,2.7].forEach(h=>C.push([bg([DX-.7,ty+h,DZ+.7],[DX+.7,ty+h,DZ-.7],.05,.05,4),[200,206,208]])); } mesh(C); }
    // ladder over the dome to the top vent
    { const S=[]; for(let i=0;i<14;i++){ const a=.12+i/14*1.35,b=a+1.35/14; const p=(v,o)=>[DX+Math.sin(v)*(DR+.25)*Math.cos(.55)+o*.4*Math.sin(.55),DE+Math.cos(v)*(DR+.25)*DS,DZ+Math.sin(v)*(DR+.25)*Math.sin(.55)-o*.4*Math.cos(.55)]; [-1,1].forEach(o=>S.push([bg(p(a,o),p(b,o),.05,.05,4),DK])); S.push([bg(p(a,-1),p(a,1),.04,.04,4),DK]); } mesh(S); }
    // equipment hatch on the sunlit side: concrete box, big shutter, hazard frame
    const x0=DX+DR-1.6,x1=21.6,z0=DZ-2.8,z1=DZ+2.8,FX=face('x',x1),FZ=face('z',z1);
    block(x0,x1,z0,z1,0,7.6,m.slab); skin(FX,z0+.1,z1-.1,.05,7.55,{...panels,holes:[[z0+.8,z1-.8,0,5.4]]}); skin(FZ,x0+.1,x1-.1,.05,7.55,{...panels}); C.seamroof({kind:'skirt',x0,x1:x1-.05,z0,z1,y:7.6,h:.7,run:1.1,over:.35,mat:'zinc',s:.6,band:0});
    shutter(FX,z0+.8,z1-.8,.1,5.2,[86,118,100]); hazard(FX,z0+.3,z0+.8,0,5.4,0,.5,1); hazard(FX,z1-.8,z1-.3,0,5.4,0,.5,1); trim(FX,z0,z1+.3,6.4,.4); trim(FZ,x0,x1+.3,6.4,.4);
    const D=[],Q=[]; FX.bb(D,DZ-.4,DZ+.4,6.1,6.35,0,.85,DK); FX.bb(Q,DZ-.32,DZ+.32,6.0,6.1,.1,.8,LT); FX.bb(D,z0+.2,z1-.2,0,.12,0,1.4,[176,174,168]);
    // radiation trefoil-free hazard board: plain yellow square with a black dot
    FZ.bb(D,x1-2.8,x1-1.2,3.2,4.8,.1,.25,[226,176,40]); FZ.bb(D,x1-2.2,x1-1.8,3.8,4.2,.25,.32,[30,30,30]); mesh(D); mesh(Q,m.sign);
    // glazed link bridge from the lab to the drum at the second floor
    { const lz0=-13.8,lz1=-10.2,lx0=LX1,lx1=DX-DR+.6; bx(lx0,lx1,5.0,5.5,lz0,lz1,m.slab); bx(lx0,lx1,9.0,9.4,lz0,lz1,m.steel); glaze(face('z',lz1),lx0+.1,lx1-.1,5.5,9.0,3,2,{warm:.3}); glaze(flip(face('z',lz0)),lx0+.1,lx1-.1,5.5,9.0,3,2,{warm:.3}); bx(lx0+.6,lx0+1.1,0,5.0,lz0+.4,lz0+.9,m.steel); } }

  // ---------- antenna mast: tapered white lattice with dishes, panels, platforms and the team band ----------
  { const L=[]; tower(L,MX,MZ,0,MH,MW0,MW1,rw); [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([i,j])=>bb(L,MX+i*MW0-.6,MX+i*MW0+.6,0,.5,MZ+j*MW0-.6,MZ+j*MW0+.6,[170,168,162]));
    [12,22,31].forEach((y,k)=>{ const w=MW0+(MW1-MW0)*y/MH+.9; bb(L,MX-w,MX+w,y,y+.15,MZ-w,MZ+w,[150,156,158]); rail(L,[[MX-w,MZ+w],[MX+w,MZ+w],[MX+w,MZ-w]],y+.15,YEL,.9); });
    [[26,0],[26,PI/2],[26,PI],[28.6,PI/4],[28.6,-PI/4]].forEach(([y,a])=>{ const w=MW0+(MW1-MW0)*y/MH+.2; bb(L,MX+Math.cos(a)*w-.35,MX+Math.cos(a)*w+.35,y,y+2.4,MZ+Math.sin(a)*w-.35,MZ+Math.sin(a)*w+.35,[230,230,226]); });
    L.push([bg([MX,MH,MZ],[MX,MH+5.5,MZ],.12,.06,6),WT]); [[.35,.35,3],[-.35,.35,2.4]].forEach(([a,b,h])=>L.push([bg([MX+a,MH,MZ+b],[MX+a,MH+h,MZ+b],.04,.03,4),DK]));
    for(let y=.6;y<MH;y+=.55){ const w=MW0+(MW1-MW0)*y/MH; bb(L,MX+w+.05,MX+w+.12,y,y+.07,MZ-.25,MZ+.25,DK); } mesh(L);
    dishAt(MX+MW0*.9+1.0,13.6,MZ+MW0*.9+1.0,1.7,PI/4,.95); dishAt(MX+1.2,23.2,MZ+1.2,1.2,PI/4+.5,1.05);
    { const T=[]; for(let i=0;i<4;i++){ const w=MW0+(MW1-MW0)*(MH-3)/MH+.08,a=i*PI/2; T.push(at(GEO(2*w,1.1,.14),MX+Math.cos(a)*w,MH-3,MZ+Math.sin(a)*w,0,-a+PI/2,0)); } add(H.merge(T),m.team); }
    add(new THREE.SphereGeometry(.3,8,6),m.lamp,MX,MH+5.6,MZ); add(new THREE.SphereGeometry(.22,8,6),m.lamp,MX,22.3,MZ+MW1+.6); }

  // ---------- wind tunnel: fan housing, diffuser, glazed test section with control room, contraction, bell mouth ----------
  { const L=[],PAL=TUN;
    tube(L,TX[0],TX[1],TR[0],TR[1],PAL); tube(L,TX[1],TX[2],TR[1],TR[2],PAL); tube(L,TX[3],TX[4],TR[3],TR[4],PAL); tube(L,TX[4],TX[5],TR[4],TR[5],PAL);
    [TX[0]+.2,TX[1],TX[1]+5,TX[2],TX[3],TX[4],TX[5]-1.4].forEach((x,k)=>{ const r=x<=TX[1]?TR[0]:x<=TX[2]?TR[1]+(TR[2]-TR[1])*(x-TX[1])/(TX[2]-TX[1]):x<=TX[4]?TR[3]+(TR[4]-TR[3])*(x-TX[3])/(TX[4]-TX[3]):TR[4]; hoop(L,x,r+.2); });
    mesh(L);
    // bell mouth lip and honeycomb at the inlet, facing the sun
    { const g=new THREE.TorusGeometry(TR[5]+.25,.55,10,32); g.rotateY(PI/2); add(g,m.plateG,TX[5]+.2,TY,TZ); const G=[]; for(let i=-4;i<=4;i++){ const h=Math.sqrt(Math.max(0,TR[5]**2-(i*.95)**2)); G.push([bg([TX[5],TY-h,TZ+i*.95],[TX[5],TY+h,TZ+i*.95],.06,.06,4),[60,66,70]]); G.push([bg([TX[5],TY+i*.95,TZ-h],[TX[5],TY+i*.95,TZ+h],.06,.06,4),[60,66,70]]); } mesh(G); add(at(cy(TR[5]-.1,TR[5]-.1,.3,24),0,0,0,0,0,PI/2),m.dark,TX[5]-.25,TY,TZ); }
    // exhaust fan on the shaded end: blades behind a grille
    { const F=[]; F.push([at(cy(1.0,1.0,1.4,14),TX[0]+.4,TY,TZ,0,0,PI/2),[60,64,66]]); for(let i=0;i<7;i++){ const g=GEO(.12,TR[0]-.8,.9); g.translate(0,(TR[0]-.8)/2+.6,0); g.rotateY(.5); g.rotateX(i/7*2*PI); g.translate(TX[0]-.3,TY,TZ); F.push([g,[150,156,158]]); } mesh(F); }
    // test section: square box with observation windows, control room on top, stairs up
    { const x0=TX[2],x1=TX[3],z0=TZ-3.0,z1=TZ+3.0,y0=TY-3.0,y1=TY+3.0,FZ=face('z',z1); block(x0,x1,z0,z1,y0,y1,m.slab); skin(FZ,x0+.1,x1-.1,y0+.05,y1-.05,{...white,holes:[[x0+.8,x1-.8,TY-1.1,TY+1.4]]}); glaze(FZ,x0+.9,x1-.9,TY-1.0,TY+1.3,6,1,{warm:.45}); skin(face('x',x1),z0+.1,z1-.1,y0+.05,y1-.05,{...white}); trim(FZ,x0,x1,y1-.4,.4);
      [x0+.8,x1-.8].forEach(x=>{ bx(x-.6,x+.6,0,y0,z0+.6,z1-.6,m.slab); });
      const c0=x0+.6,c1=x1-2.4,cz0=z0+.6,cz1=z1-.4,cy1=y1+3.6; block(c0,c1,cz0,cz1,y1,cy1,m.slab); glaze(face('z',cz1),c0+.2,c1-.2,y1+.9,cy1-.5,6,1,{warm:.4}); skin(face('z',cz1),c0+.05,c1-.05,y1+.05,y1+.9,{...white,tw:1.2}); skin(face('x',c1),cz0+.05,cz1-.05,y1+.05,cy1-.05,{...white,tw:1.2}); C.seamroof(RF.ctrl);
      const S=[]; rail(S,[[c1,cz1+.2],[x1-.2,cz1+.2],[x1-.2,z0+.5]],y1); mesh(S); const Lg=[]; for(let yy=.4;yy<y1;yy+=.5) bb(Lg,x1+.3,x1+.42,yy,yy+.08,z0+.7,z0+1.5,DK); [z0+.65,z0+1.5].forEach(z=>bb(Lg,x1+.3,x1+.42,0,y1+1.1,z,z+.08,DK)); mesh(Lg); }
    // saddles under the tube
    { const S=[]; [TX[0]+1.6,TX[1]-1.6,TX[1]+4.8,TX[4]-.6,TX[5]-1.2].forEach(x=>{ const r=x<TX[1]?TR[0]:x<TX[2]?TR[1]+(TR[2]-TR[1])*(x-TX[1])/(TX[2]-TX[1]):TR[4]; bb(S,x-.6,x+.6,0,TY-r+.6,TZ-r*.7,TZ+r*.7,shade(pick(CONC),.1)); bb(S,x-.8,x+.8,0,.3,TZ-r*.8,TZ+r*.8,[170,168,162]); }); mesh(S); }
    // cable trays and a walkway along the top of the diffuser
    { const S=[]; rail(S,[[TX[1]+.5,TZ+.8],[TX[2]-.4,TZ+.8]],TY+TR[1]-.2,YEL,.9); bb(S,TX[1]+.5,TX[2]-.4,TY+TR[2]+.3,TY+TR[2]+.45,TZ-.7,TZ+.7,[150,154,156]); for(let x=TX[1]+1;x<TX[2]-.5;x+=2.4) bb(S,x,x+.15,TY+TR[2]-.5,TY+TR[2]+.3,TZ-.1,TZ+.1,DK); mesh(S); } }

  // ---------- cryogenic tanks and a test round on its cradle by the hatch ----------
  { [3.4,7.6].forEach(z=>{ silo(18.6,z,1.5,9.4,{rows:5,n:14,q:[236,235,229]}); const B=[]; [2.4,8.3].forEach(yy=>B.push([at(cy(1.66,1.66,.75,18),18.6,yy,z),RD])); mesh(B); });
    const P=[]; for(let i=0;i<5;i++) bb(P,14.6+i*.5,14.75+i*.5,.3,3.0,2.4,8.6,[176,184,188]); bb(P,14.4,17.0,0,.3,2.2,8.8,[170,168,162]); bb(P,14.4,17.0,3.0,3.2,2.2,8.8,DK); pipe(P,[[17.1,2.0,5.5],[18.6,2.0,5.5]],.12,[200,206,208]);
    // missile test article on a cradle, the kind of thing this place develops
    const mz=14.6; bb(P,12.4,21.0,0,.5,mz-1.1,mz+1.1,[86,112,66]); for(let i=0;i<7;i++) bb(P,12.5+i*1.22,13.1+i*1.22,.5,.56,mz+1.0,mz+1.1,i%2?[30,30,30]:[226,170,40]); bb(P,13.3,14.3,.5,1.3,mz-.8,mz+.8,DK);
    P.push([bg([17.2,.5,mz-.5],[17.9,2.0,mz-.5],.16,.16,6),[150,156,158]],[bg([17.2,.5,mz+.5],[17.9,2.0,mz+.5],.16,.16,6),[150,156,158]]);
    { const M=[]; M.push([GEO(8.6,.3,1.2).translate(3.0,-.05,0),[60,66,70]]); [-.7,.7].forEach(o=>M.push([GEO(8.4,.2,.14).translate(3.0,.2,o),[200,204,206]]));
      M.push([bg([-1.0,1.05,0],[6.2,1.05,0],.78,.78,14),[238,237,231]],[bg([6.2,1.05,0],[8.0,1.05,0],.78,.08,14),[64,74,80]],[bg([-1.3,1.05,0],[-1.0,1.05,0],.6,.7,14),DK]);
      for(let i=0;i<4;i++){ const a=i*PI/2+PI/4; M.push([at(GEO(1.4,.08,.9),-.4,1.05+Math.sin(a)*1.1,Math.cos(a)*1.1,a,0,0),[64,74,80]]); } M.push([at(cy(.82,.82,.3,14),2.6,1.05,0,0,0,PI/2),[40,44,46]]);
      const g=mesh(M); g.position.set(13.8,1.35,mz); g.rotation.z=.3; }
    [[6.2,4.4,BLU],[7.0,5.4,RED],[5.6,5.6,BLU]].forEach(q=>drm(P,...q)); for(let i=0;i<6;i++) c8(P,-.4+(i%3)*.6,0,4.2+(i>>1>0?.6:0)*(i>>1),.24,1.6,[60,110,70],10); mesh(P); }
  tufts([[-21.6,6],[21.6,-21.4],[1.4,21],[21.6,14],[-2,-21.6],[-21.6,21]]);
},

// 1: lab footing and first columns, dome base slab with the first ring of drum panels, tunnel saddles, mast footings
build1(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,mesh,bb,shade,c8,PRIMER,YEL,PI,add,cy}=H, panels={tw:2.3,th:1.5,cols:PCON,mt:m.any}, {drum}=kit(H);
  block(LX0,LX1,LZ0,PZ1,0,.5,m.slab); skin(face('z',PZ1),LX0+.1,LX1-.1,.05,.5,panels); steelframe(LX0+.5,LX1-.5,LZ0+.5,LZ1-.5,LE,{nx:4,nz:3,floors:5,upto:.13});
  add(cy(DR+.4,DR+.4,.5,32),m.slab,DX,.25,DZ); { const L=[]; drum(L,DR,.5,2.1,PCON,{skip:(i)=>i>17}); mesh(L); }
  const L=[]; [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([i,j])=>bb(L,MX+i*MW0-.6,MX+i*MW0+.6,0,.5,MZ+j*MW0-.6,MZ+j*MW0+.6,[170,168,162]));
  [TX[0]+1.6,TX[1]-1.6,TX[1]+4.8,TX[4]-.6,TX[5]-1.2].forEach(x=>bb(L,x-.8,x+.8,0,.3,TZ-3,TZ+3,[170,168,162])); [TX[2]+.8,TX[3]-.8].forEach(x=>bb(L,x-.6,x+.6,0,1.6,TZ-2.4,TZ+2.4,shade(CONC[0],.1)));
  for(let k=0;k<5;k++) bb(L,-2,8,.1+k*.34,.42+k*.34,1.2+(k%2)*.3,1.8+(k%2)*.3,shade(PRIMER[k%3],.25)); for(let i=0;i<8;i++) bb(L,4+(i%4)*1.7,5.5+(i%4)*1.7,0,.5+(i>>2)*.5,4.4,6.8,shade([190,188,180],.12)); mesh(L);
  siteboard(15.4,17.4,0);
},

// 2: lab frame to the roof with floors and scaffold, drum half up, tunnel frames on the saddles, mast part way
build2(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,scaffold,mesh,bb,bg,shade,PRIMER,PI,add,cy}=H, panels={tw:2.3,th:1.5,cols:PCON,mt:m.any}, {drum,tower,C,pan}=kit(H);
  block(LX0,LX1,LZ0,PZ1,0,.5,m.slab); steelframe(LX0+.5,LX1-.5,LZ0+.5,LZ1-.5,LE,{nx:4,nz:3,floors:5}); steelframe(LX0+.5,LX1-.5,LZ1+.2,PZ1-.5,PE,{nx:4,nz:1,floors:2,brace:0});
  FL.slice(1).forEach(y=>block(LX0+.4,LX1-.4,LZ0+.4,LZ1-.4,y-.3,y,m.deck)); block(LX0+.4,LX1-.4,LZ1,PZ1-.4,4.4,4.7,m.deck); scaffold(face('z',PZ1),LX0+.6,-8,PE+.4,.3);
  C.wall(face('z',PZ1),LX0,LX1,0,1.6,C.CONCRETE,{tw:2.2,th:.8}); pan(face('x',LX1),LZ0,LZ1,.3,FL[1]); pan(face('z',LZ1),LX0,LX1,PE,FL[3]-.4);
  add(cy(DR+.4,DR+.4,.5,32),m.slab,DX,.25,DZ); add(cy(DR-.1,DR-.1,6.0,26),m.slab,DX,3.2,DZ); { const L=[]; drum(L,DR,.5,6.9,PCON,{skip:(i,j)=>j>2&&i>12}); mesh(L); }
  const L=[]; tower(L,MX,MZ,0,18,MW0,MW0+(MW1-MW0)*18/MH,PRIMER[0],{top:1}); [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([i,j])=>bb(L,MX+i*MW0-.6,MX+i*MW0+.6,0,.5,MZ+j*MW0-.6,MZ+j*MW0+.6,[170,168,162]));
  // tunnel: saddles and hoop frames waiting for their plates
  [TX[0]+1.6,TX[1]-1.6,TX[1]+4.8,TX[4]-.6,TX[5]-1.2].forEach(x=>{ const r=x<TX[1]?TR[0]:x<TX[2]?TR[1]+(TR[2]-TR[1])*(x-TX[1])/(TX[2]-TX[1]):TR[4]; bb(L,x-.6,x+.6,0,TY-r+.6,TZ-r*.7,TZ+r*.7,shade(CONC[1],.1)); for(let i=0;i<16;i++){ const a=i/16*2*PI,b=(i+1)/16*2*PI; L.push([bg([x,TY+Math.cos(a)*r,TZ+Math.sin(a)*r],[x,TY+Math.cos(b)*r,TZ+Math.sin(b)*r],.14,.14,4),shade(PRIMER[1],.1)]); } });
  [TX[2]+.8,TX[3]-.8].forEach(x=>bb(L,x-.6,x+.6,0,TY-3,TZ-2.4,TZ+2.4,shade(CONC[0],.1))); mesh(L); steelframe(TX[2],TX[3],TZ-3,TZ+3,TY+3,{nx:2,nz:1,floors:1,brace:0}); C.roofframe({...RF.ctrl,y:TY+3,wood:0});
  siteboard(15.4,17.4,0);
},

// 3: lab clad but the top floor, drum done, dome half panelled on its ribs, tunnel plated without the mouth, mast topped out
build3(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,scaffold,mesh,bb,bg,shade,PRIMER,PI,add,cy,glaze,flat,trim,posts}=H, panels={tw:2.3,th:1.5,cols:PCON,mt:m.any}, white={cols:PCON,tw:1.5,th:1.5,mt:m.any}, {drum,tower,domeBand,tube,hoop,C,pan,cage,arcade,funnel,pil}=kit(H);
  // lab: four floors closed, top floor still frame, scaffold up the sun side
  block(LX0,LX1,LZ0,LZ1,0,FL[4],m.slab); block(LX0,LX1,LZ1,PZ1,0,PE,m.slab); flat(LX0,LX1,LZ1,PZ1,PE,{p:.8}); steelframe(LX0+.3,LX1-.3,LZ0+.3,LZ1-.3,LE,{nx:4,nz:3,floors:5,brace:0}); block(LX0+.4,LX1-.4,LZ0+.4,LZ1-.4,LE-.3,LE,m.deck);
  const FX=face('x',LX1),FZ=face('z',LZ1),PZ=face('z',PZ1),rib=FL.slice(1).map(f=>[f+1.1,f+3.4]).filter(r=>r[0]>PE&&r[0]<FL[4]);
  pan(FZ,LX0,LX1,PE,FL[4],rib.map(([a,b])=>[LX0+.9,LX1-.9,a,b])); rib.forEach(([a,b])=>glaze(FZ,LX0+1,LX1-1,a,b,14,1,{warm:.1})); cage(FX,LZ0+.3,LZ1-.3,PE+.3,LE-.3,{tube:0,top:FL[4]});
  pan(FX,LZ0,LZ1,0,PE); C.wall(PZ,LX0,LX1,0,1.6,C.CONCRETE,{tw:2.2,th:.8,holes:[[-14,-7.6,0,8.2]]}); pan(PZ,LX0,LX1,1.6,PE,[[-14,-7.6,0,8.2]],{h:2.6}); pan(flip(face('x',LX0)),LZ0,LZ1,0,FL[4]); C.pilasters(PZ,[LX0+.55,-14.55,-7.05,LX1-.55],0,PE-.1,{w:.8,d:.6,cap:0,base:0,q:WT}); glaze(PZ,-13.8,-7.8,.1,8.1,5,4,{warm:.1}); trim(PZ,LX0,LX1+.3,PE+.4,.55); scaffold(FX,LZ0+.4,PZ1-.4,LE-1,.4);
  // dome: drum finished, lower rows of panels on, upper ribs bare
  { const L=[]; drum(L,DR,0,DE,DRUM); arcade(L,0); pil(L,DR+.25,0,DE-1.35,C.ST,i=>i===4||i===5); domeBand(L,DR+.15,PI/2*.5,PI/2,4,28,DOMEC); for(let i=0;i<14;i++){ const a=i/14*2*PI; for(let k=0;k<6;k++){ const t0=k/6*PI/4,t1=(k+1)/6*PI/4,p=t=>[DX+Math.sin(t)*Math.cos(a)*(DR+.1),DE+Math.cos(t)*(DR+.1)*DS,DZ+Math.sin(t)*Math.sin(a)*(DR+.1)]; L.push([bg(p(t0),p(t1),.12,.12,4),shade(PRIMER[0],.1)]); } } mesh(L); add(cy(DR-.1,DR-.1,DE,26),m.slab,DX,DE/2,DZ); }
  // tunnel: fan, diffuser and test section plated; contraction and mouth still hoops
  { const L=[],PAL=TUN; tube(L,TX[0],TX[1],TR[0],TR[1],PAL); tube(L,TX[1],TX[2],TR[1],TR[2],PAL); [TX[3],TX[3]+2,TX[3]+4,TX[4],TX[5]-1.4].forEach(x=>{ const r=x<=TX[4]?TR[3]+(TR[4]-TR[3])*(x-TX[3])/(TX[4]-TX[3]):TR[4]; for(let i=0;i<16;i++){ const a=i/16*2*PI,b=(i+1)/16*2*PI; L.push([bg([x,TY+Math.cos(a)*r,TZ+Math.sin(a)*r],[x,TY+Math.cos(b)*r,TZ+Math.sin(b)*r],.14,.14,4),shade(PRIMER[1],.1)]); } });
    [TX[0]+1.6,TX[1]-1.6,TX[1]+4.8,TX[4]-.6,TX[5]-1.2].forEach(x=>{ const r=x<TX[1]?TR[0]:x<TX[2]?TR[1]+(TR[2]-TR[1])*(x-TX[1])/(TX[2]-TX[1]):TR[4]; bb(L,x-.6,x+.6,0,TY-r+.6,TZ-r*.7,TZ+r*.7,shade(CONC[1],.1)); }); [-1,1].forEach(o=>L.push([bg([TX[3],TY+o*2.6,TZ],[TX[5]-1.4,TY+o*4.6,TZ],.12,.12,4),shade(PRIMER[2],.1)]));
    mesh(L); block(TX[2],TX[3],TZ-3,TZ+3,TY-3,TY+3,m.slab); skin(face('z',TZ+3),TX[2]+.1,TX[3]-.1,TY-2.95,TY+2.95,{...white}); steelframe(RF.ctrl.x0+.2,RF.ctrl.x1-.2,RF.ctrl.z0+.2,RF.ctrl.z1-.2,RF.ctrl.y,{nx:2,nz:1,floors:1,brace:0}); C.roofframe({...RF.ctrl,wood:0}); [TX[2]+.8,TX[3]-.8].forEach(x=>H.bx(x-.6,x+.6,0,TY-3,TZ-2.4,TZ+2.4,m.slab)); }
  { const L=[]; tower(L,MX,MZ,0,MH,MW0,MW1,rw); [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([i,j])=>bb(L,MX+i*MW0-.6,MX+i*MW0+.6,0,.5,MZ+j*MW0-.6,MZ+j*MW0+.6,[170,168,162])); mesh(L); }
  siteboard(15.4,17.4,0);
},

// 1: hit: lab gutted with floors showing, dome cracked open, mast folded over, tunnel broken at the test section
destroyed1(H){
  const {m,block,face,broken,rubble,scorch,mesh,bb,bg,shade,pick,c8,BURNT,trim,PI,add,cy}=H, {drum,tower,domeBand,tube,C,pil}=kit(H), BC=[[96,92,88],[78,74,70],[112,108,102],[66,62,58]];
  scorch(-22,21.6,-21.8,16);
  // lab: ragged walls, burnt floor slabs sticking out, one corner still at full height
  block(LX0,LX1,LZ0,PZ1,0,.5,m.deck); broken(face('z',PZ1),LX0,LX1,s=>7.4-Math.abs(s+11)*.35); { const hf=s=>s<-14?18.6-(s+22)*.7+Math.sin(s*2)*.7:s<-9?10.4:6.2; broken(face('x',LX1),LZ0,PZ1,hf,{w:1.3}); const L=[],G=face('x',LX1+1.0),q=()=>shade([150,148,142],.25); [LZ0+.75,LZ0+3.8,LZ0+6.9,LZ0+10].forEach((s,i)=>G.bb(L,s-.17,s+.17,.5,[18.4,16.2,11.4,7.6][i],-.16,.16,q())); [[9.6,LZ0+.4,LZ0+8.2],[14,LZ0+.4,LZ0+4.6]].forEach(([y,c,d])=>G.bb(L,c,d,y-.3,y+.3,-1,.1,q())); [[LZ0+.75,9.6,LZ0+3.8,14],[LZ0+3.8,9.6,LZ0+.75,14],[LZ0+3.8,9.6,LZ0+5.6,12.2]].forEach(([c,y,d,z])=>G.bar(L,[c,y],[d,z],.12,.14,q())); C.beam(L,[LX1+1.9,9.4,LZ0+4.6],[LX1+2.3,.6,LZ1+1.4],1.5,.3,TUBE.map(v=>v*.6)); for(let i=0;i<6;i++){ const t=i/6,x=LX1+1.9+.4*t,y=9.4-8.8*t,z=LZ0+4.6+9.8*t; [-.75,.75].forEach(o=>L.push([bg([x+o,y,z],[x+o*.8,y+1.3,z+.3],.08,.08,4),q()])); } mesh(L); } broken(face('x',LX0+.5),LZ0,PZ1,s=>(s<-9?13.5:7)+Math.sin(s*.8)*2.6+Math.sin(s*2.1)*1.2,{w:1.3}); broken(face('z',LZ0+.5),LX0,LX1,s=>15.5+Math.sin(s*.6)*3.2+Math.sin(s*1.7)*1.4-(s>-6?5:0),{w:1.3}); broken(face('z',LZ1),LX0,LX1,s=>13-Math.abs(s+9)*.6,{w:1.3});
  { const L=[]; [5.2,9.6,14.0].forEach((y,k)=>{ for(let i=0;i<6;i++){ const x0=LX0+.6+i*3.3; if(H.R()<.3+k*.15) continue; bb(L,x0,x0+3.1,y-.3,y,LZ0+.6,LZ1-.4-(k*2.4),shade(pick(BC),.25)); } }); mesh(L); }
  trim(face('x',LX1),LZ0+1,LZ0+5,14.6,.4); rubble(LX0+.6,LX1-.6,LZ0+.6,PZ1-.6,4.0,190,{ember:.1});
  // dome: drum ragged, lower panels hang on, the crown is gone and the ring beam shows
  { const L=[]; drum(L,DR,0,DE,BC,{skip:(i,j)=>j>3&&(i>8&&i<16)||H.R()<.06*j}); pil(L,DR,0,DE-1.4,[128,124,118],i=>i%4===1||i===4||i===5); domeBand(L,DR+.15,PI/2*.3,PI/2,5,28,[[132,138,142],[112,118,122],[96,100,102],[146,152,156]],{skip:(i,j)=>(i>2&&i<12&&j<4)||(i>5&&i<9)||H.R()<.15}); for(let i=0;i<10;i++){ const a=i/10*2*PI+.3,p=t=>[DX+Math.sin(t)*Math.cos(a)*(DR+.1),DE+Math.cos(t)*(DR+.1)*DS-(t<.6?1.5:0),DZ+Math.sin(t)*Math.sin(a)*(DR+.1)]; if(i%3) L.push([bg(p(PI/2*.55),p(.4),.14,.14,4),[84,74,66]]); } mesh(L); add(cy(DR-.4,DR-.4,4.0,26),m.dark,DX,2.0,DZ); }
  rubble(DX-DR+1,DX+DR-1,DZ-DR+1,DZ+DR-1,3.6,140,{ember:.12});
  // hatch block burnt, shutter blown in
  block(DX+DR-1.6,21.6,DZ-2.8,DZ+2.8,0,4.4,m.dark); broken(face('x',21.6),DZ-2.8,DZ+2.8,s=>Math.abs(s-DZ)<1.8?0:6.6);
  // mast: lower section standing, the top folded down across the back
  { const L=[]; tower(L,MX,MZ,0,16,MW0,MW0+(MW1-MW0)*16/MH,k=>k%4?[150,146,138]:[134,98,58],{top:0}); [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([i,j])=>bb(L,MX+i*MW0-.6,MX+i*MW0+.6,0,.5,MZ+j*MW0-.6,MZ+j*MW0+.6,[120,116,110])); const C=[[1,1],[1,-1],[-1,-1],[-1,1]],w=1.2; for(let k=0;k<5;k++){ const a=[MX+k*3.6,16-k*2.8,MZ+k*.6],b=[MX+(k+1)*3.6,16-(k+1)*2.8,MZ+(k+1)*.6]; C.forEach(([i,j])=>L.push([bg([a[0],a[1]+i*w*.6,a[2]+j*w],[b[0],b[1]+i*w*.6,b[2]+j*w],.13,.13,4),k%3?[150,146,138]:[134,98,58]])); L.push([bg([a[0],a[1]-w*.6,a[2]-w],[b[0],b[1]+w*.6,b[2]+w],.07,.07,4),[112,108,104]]); } mesh(L); }
  { // the name board lies on the podium wreck, sooty
    const n0=H.root.children.length; C.hsign(face('z',0),0,0,'RECHERCHE',{size:.95,pad:.35,bg:[28,48,40],q:[150,144,128],frame:[120,114,102]}); const k=H.root.children.slice(n0), g=H.group(-7.6,1.5,PZ1+1.0); g.rotation.set(-.5,.1,.14); k.forEach(o=>g.add(o)); }
  C.sheetfall(TX[2]-2,TX[3]+2,TZ-4,TZ+4,10,C.ZINC); C.sheetfall(DX-4,DX+9,DZ+DR,DZ+DR+3,10,C.ZINC);
  // tunnel: fan and diffuser burnt in place, test section gone, contraction dropped nose-down
  { const L=[]; const BT=TUN.map(q=>q.map(v=>v*.56+10)).concat(BC); tube(L,TX[0],TX[1],TR[0],TR[1],BT,{core:0}); tube(L,TX[1],TX[2]-2.5,TR[1],TR[2]+.3,BT,{core:0}); mesh(L); add(H.bg([TX[0],TY,TZ],[TX[2]-2.5,TY,TZ],TR[0]-.3,TR[2],20),m.dark);
    const D=[]; [TX[0]+1.6,TX[1]-1.6,TX[1]+4.8].forEach(x=>bb(D,x-.6,x+.6,0,TY-TR[1]+.6,TZ-2.6,TZ+2.6,shade(BC[0],.1))); D.push([bg([TX[3]+.4,1.8,TZ+.4],[TX[5]-.6,3.2,TZ-.6],2.4,3.6,18),[92,88,84]]); bb(D,TX[2],TX[3],0,1.2,TZ-2.6,TZ+2.6,[84,80,76]); mesh(D); }
  rubble(TX[2]-1,TX[3]+1,TZ-3.2,TZ+3.2,2.4,60,{ember:.12});
},

// 2: low heap: the drum ring and the tunnel's bell mouth still say what stood here
destroyed2(H){
  const {m,block,face,broken,rubble,scorch,mesh,bb,bg,shade,c8,PI,add,THREE}=H, {drum,C,pil}=kit(H), BC=[[96,92,88],[78,74,70],[112,108,102]];
  scorch(-22,21.6,-21.8,16); block(LX0,LX1,LZ0,PZ1,0,.4,m.deck); rubble(LX0+.3,LX1-.3,LZ0+.3,PZ1-.3,4.2,260); broken(face('z',LZ0+.5),LX0,LX1,()=>3.0); broken(face('x',LX0+.5),LZ0,PZ1,()=>2.6);
  { const L=[]; drum(L,DR,0,2.6,BC,{skip:(i,j)=>j>0&&(i%5===2||i%7===4)}); mesh(L); } rubble(DX-DR+.6,DX+DR-.6,DZ-DR+.6,DZ+DR-.6,3.2,170);
  { const g=new THREE.TorusGeometry(TR[5]+.25,.55,10,32); g.rotateX(PI/2-.12); add(g,m.dark,TX[4]+1,.75,TZ+1); }
  C.sheetfall(LX0+1,LX1-1,LZ0+1,PZ1-1,26,C.ZINC,3.4); C.sheetfall(DX-7,DX+7,DZ-7,DZ+7,30,DOMEC,3.0); { const L=[]; for(let i=0;i<80;i++) L.push([H.at(H.GEO(.46,.12,.46),LX1-3+H.R()*4.4,.5+H.R()*1.6,LZ0+1+H.R()*11,H.J(.7),H.R()*6,H.J(.7)),shade([[96,132,138],[150,70,50],[196,194,186],[110,140,142]][i%4],.2)]); mesh(L); }
  rubble(TX[0],TX[3],TZ-3,TZ+3,1.8,110); const L=[]; [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([i,j])=>bb(L,MX+i*MW0-.6,MX+i*MW0+.6,0,.5,MZ+j*MW0-.6,MZ+j*MW0+.6,[110,106,100])); L.push([bg([MX,.5,MZ],[MX+9,1.2,MZ+2.4],.8,.4,4),[104,100,96]]); mesh(L);
}});
}
