// Warehouse Lofts (city style `flats-loft`), 4 × 4 tiles. Housing.
// Shape comes from the type: a long six-storey brick warehouse with deep arched steel windows between brick piers,
// converted to lofts. The old boiler house on the sunlit side is now the lobby, its round brick chimney kept as the
// landmark. New parts are plain steel and glass: bolted-on balconies and a glass penthouse on the roof deck.
{
// ---------- shared by every state (metres) ----------
const MX0=-14, MX1=10, MZ0=-20, MZ1=20;          // warehouse block
const G0=5.2, FH=4.2, NF=5, ME=G0+NF*FH;          // tall ground floor, five loft floors, roof level
const FLR=Array.from({length:NF},(_,i)=>G0+i*FH); // loft floor levels
const AX0=MX1, AX1=20, AZ0=-6, AZ1=12, AE=15, AR=4.2;   // boiler house: box, eaves, roof rise (ridge along x)
const AZC=(AZ0+AZ1)/2;
const CX=16, CZ=-11.6, CB=7.4, CH=46, CR0=1.75, CR1=1.2;  // chimney: centre, plinth top, top, base and top radius
const PX0=-9.6, PX1=4.4, PZ0=-13, PZ1=6.6, PE=ME+.6+4.4;     // glass penthouse on the roof deck

const BRICK=[[132,64,46],[122,58,42],[142,72,52],[114,56,42],[136,70,50]];
const BURNTB=[[110,80,70],[92,70,62],[124,92,80],[80,64,58]];
const PALE=[[204,196,180],[192,184,168],[214,206,192]];
const IRON=[42,46,50], DK=[52,60,66], LT=[255,226,160], WOOD=[[160,124,88],[146,112,80],[172,134,96]];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
const bays=(s0,s1,w)=>{ const n=Math.max(1,Math.round((s1-s0)/w)),e=(s1-s0)/n; return Array.from({length:n},(_,i)=>s0+(i+.5)*e); };
const PT=(F,s,y,d)=>F.ax==='x'?[F.p+d,y,s]:[s,y,F.p+d];

function kit(H){
  const {skin,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,mesh,GEO}=H;
  const brick={tw:1.2,th:1.0,cols:BRICK,mt:m.any};
  const L=[],Q=[],I=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.3,s+.3,y,y+.28,0,.7,DK); F.bb(Q,s-.24,s+.24,y-.14,y,.1,.64,LT); };
  // segmental arched steel window: small panes, a brick arch with a pale keystone, stone sill
  const arch=(F,s,y,w,h,rise,{warm=.14,nx=4,ny=3}={})=>{ glaze(F,s-w/2,s+w/2,y,y+h,nx,ny,{warm,fr:0}); glaze(F,s-w*.45,s+w*.45,y+h,y+h+rise*.55,nx,1,{warm:warm*.5,fr:0}); glaze(F,s-w*.3,s+w*.3,y+h+rise*.55,y+h+rise,Math.max(1,nx-2),1,{warm:0,fr:0});
    const c=w/2+.1,R=(c*c+rise*rise)/(2*rise),yc=y+h+rise-R,a0=Math.asin(c/R),n=9; for(let i=0;i<n;i++){ const t0=-a0+2*a0*i/n,t1=-a0+2*a0*(i+1)/n,r=R+.32,P=t=>[s+Math.sin(t)*r,yc+Math.cos(t)*r]; F.bar(L,P(t0+.012),P(t1-.012),.62,i===4?.42:.3,i===4?shade(PALE[0],.08):shade([104,50,38],.15)); }
    F.bb(L,s-w/2-.3,s+w/2+.3,y-.28,y,0,.42,shade(PALE[1],.08)); };
  const archHole=(s,y,w,h,rise)=>[s-w/2-.2,s+w/2+.2,y-.3,y+h+rise+.65];
  // brick pier running up the wall, laid as small lapped blocks
  const pier=(F,s,y0,y1,w=.9,d=.5)=>{ for(let y=y0,i=0;y<y1-.1;y+=.95,i++) F.bb(L,s-w/2+(i%2)*.04,s+w/2-(i%2)*.04,y,Math.min(y1,y+.92),0,d,shade(pick(BRICK),.2)); };
  // corbelled brick cornice, team band under it, parapet with a dark metal coping
  const cornice=(F,s0,s1,y,team=1)=>{ if(team) trim(F,s0+.4,s1-.4,y-1.1,.62); [[0,.3,.55],[.3,.6,.75],[.6,.9,.95]].forEach(([a,b,d])=>F.bb(L,s0-d+.4,s1+d-.4,y+a,y+b,0,d,shade(pick(BRICK),.12))); for(let s=s0+.3;s<s1-.3;s+=.7) F.bb(L,s,s+.35,y-.4,y,0,.5,shade([104,50,38],.12));
    skin(F,s0-.5,s1+.5,y+.9,y+1.9,{...brick,th:1.0}); F.bb(L,s0-.6,s1+.6,y+1.9,y+2.12,-.3,.3,[70,76,80]); };
  // a facade of the warehouse: piers, arched loft windows, arched shopfronts in the ground floor
  const facade=(F,s0,s1,yTop,{bw=5.2,gw=1,from=0,skip=[],to=NF}={})=>{ const B=bays(s0+.5,s1-.5,bw), holes=[], w=Math.min(3.2,(s1-s0)/B.length-1.6);
    FLR.slice(0,to).forEach(y=>{ if(y<from-.1) return; B.forEach(s=>{ if(skip.some(([a,b,c,d])=>s>a&&s<b&&y+2>c&&y+2<d)) return; arch(F,s,y+.9,w,2.4,.6); holes.push(archHole(s,y+.9,w,2.4,.6)); }); });
    if(gw&&from<G0) B.forEach(s=>{ if(skip.some(([a,b,c,d])=>s>a&&s<b&&2<d)) return; arch(F,s,.45,w+.3,3.2,.8,{warm:.3,nx:4,ny:3}); holes.push(archHole(s,.45,w+.3,3.2,.8)); });
    skip.forEach(q=>holes.push(q)); skin(F,s0+.05,s1-.05,Math.max(.05,from),yTop-.05,{...brick,holes});
    const P=[s0+.3,...B.slice(1).map((s,i)=>(s+B[i])/2),s1-.3]; P.forEach(s=>pier(F,s,Math.max(0,from),yTop-.2,.9,.42));
    if(from<1) F.bb(L,s0-.1,s1+.1,0,.6,0,.5,shade([150,148,142],.1)); if(from<G0) F.bb(L,s0,s1,G0-.15,G0+.2,0,.56,shade(PALE[0],.08)); };
  // bolted-on steel balcony with a timber deck
  const balcony=(F,s,y,w=3.4,d=1.5)=>{ F.bb(I,s-w/2,s+w/2,y-.24,y,.1,d,IRON); for(let k=0;k<5;k++) F.bb(L,s-w/2+.05,s+w/2-.05,y,y+.06,.15+k*(d-.2)/5,.1+(k+1)*(d-.2)/5,shade(pick(WOOD),.2));
    F.bb(I,s-w/2,s+w/2,y+1.04,y+1.12,d-.08,d,IRON); F.bb(I,s-w/2,s+w/2,y+.12,y+.18,d-.06,d,IRON); [s-w/2,s+w/2].forEach(q=>{ F.bb(I,q-.05,q+.05,y+1.04,y+1.12,.1,d,IRON); F.bb(I,q-.05,q+.05,y,y+1.12,d-.08,d,IRON); });
    for(let q=s-w/2+.3;q<s+w/2-.1;q+=.3) F.bb(I,q-.025,q+.025,y+.1,y+1.05,d-.05,d-.01,IRON); [s-w/2+.2,s+w/2-.2].forEach(q=>I.push([bg(PT(F,q,y+2.4,.1),PT(F,q,y,d-.1),.04,.04,4),IRON])); };
  // round brick chimney, tapered, small lapped blocks
  const chimney=(y0,y1,{cap=1,band=1,top=y1,rag=0,cols=BRICK}={})=>{ const C=[],n=18,r=y=>CR0+(CR1-CR0)*(y-CB)/(CH-CB); for(let y=y0,j=0;y<Math.min(top,y1)-.05;y+=1.0,j++){ const yy=Math.min(top,y+1.0),rr=r(y+.5); for(let i=0;i<n;i++){ if(rag&&y>top-rag*(.5+.5*Math.sin(i*1.9))) continue; const t=(i+(j%2)/2)/n*2*PI; C.push([at(GEO(2*rr*Math.tan(PI/n)-.06,yy-y-.06,.26),CX+Math.sin(t)*rr,(y+yy)/2,CZ+Math.cos(t)*rr,0,t,0),shade(pick(cols),.24)]); } } mesh(C);
    add(new THREE.CylinderGeometry(r(Math.min(top,y1))-.05,r(y0)-.05,Math.min(top,y1)-y0-rag,16),m.black,CX,(y0+Math.min(top,y1)-rag)/2,CZ);
    const S=[]; for(let y=y0+3;y<Math.min(top,y1)-1-rag;y+=5.5) S.push([at(cy(r(y)+.18,r(y)+.18,.16,20),CX,y,CZ),[54,58,62]]); if(S.length) mesh(S);
    if(cap){ const E=[]; [[0,.5,.2],[.5,1.0,.36],[1.0,1.4,.2]].forEach(([a,b,o])=>E.push([at(cy(CR1+o,CR1+o,b-a,20),CX,CH+(a+b)/2,CZ),shade([96,52,40],.1)])); E.push([at(cy(CR1+.28,CR1+.28,.18,20),CX,CH+1.5,CZ),[70,76,80]]); mesh(E); add(cy(CR1-.2,CR1-.2,.2,16),m.black,CX,CH+1.5,CZ);
      add(cy(r(CH-3)+.06,r(CH-3)+.06,1.1,20),m.team,CX,CH-3,CZ); add(cy(r(CH-4.6)+.06,r(CH-4.6)+.06,.5,20),m.signW,CX,CH-4.6,CZ); add(bg([CX+CR1+.3,CH-1,CZ],[CX+CR1+.3,CH+4.2,CZ],.05,.05,4),m.steel); }
    if(band){ const R=[]; for(let y=CB+.4;y<Math.min(top,y1)-.4;y+=.5){ const rr=r(y)+.4; R.push([at(GEO(.7,.07,.1),CX+rr*.707,y,CZ+rr*.707,0,PI/4,0),IRON]); } [-.32,.32].forEach(o=>R.push([bg([CX+(r(CB)+.4)*.707+o*.707,CB,CZ+(r(CB)+.4)*.707-o*.707],[CX+(r(Math.min(top,y1))+.4)*.707+o*.707,Math.min(top,y1),CZ+(r(Math.min(top,y1))+.4)*.707-o*.707],.04,.04,4),IRON])); mesh(R); } };
  // block letters on a dark board
  const FONT={L:['100','100','100','100','111'],O:['111','101','101','101','111'],F:['111','100','110','100','100'],T:['111','010','010','010','010'],S:['111','100','111','001','111']};
  const letters=(F,word,c,y,k)=>{ const G=[],w=word.length*4*k-k,dr=F.ax==='x'?-1:1; F.bx(c-w/2-.5,c+w/2+.5,y-.5,y+5*k+.5,.05,.25,m.black); [...word].forEach((ch,i)=>FONT[ch].forEach((row,j)=>[...row].forEach((b,q)=>{ if(b==='1') F.bb(G,c+dr*(-w/2+(i*4+q+.5)*k)-k/2+.03,c+dr*(-w/2+(i*4+q+.5)*k)+k/2-.03,y+(4-j)*k+.03,y+(5-j)*k-.03,.25,.36,[236,230,214]); }))); mesh(G,m.sign); };
  const flush=()=>{ if(L.length) mesh(L); if(Q.length) mesh(Q,m.sign); if(I.length) mesh(I); L.length=Q.length=I.length=0; };
  return {brick,L,Q,I,lampAt,arch,archHole,pier,cornice,facade,balcony,chimney,letters,flush};
}

registerBuilding({ id:'flats-loft', name:'Warehouse Lofts', role:'Houses citizens · 4 × 4 tiles', dist:114, ty:18, seed:211,

build(H){
  const {skin,CONC,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,mesh,GEO,block,pipe,unit,bush,tufts,stairs,gable,posts}=H;
  const {brick,L,Q,I,lampAt,arch,archHole,pier,cornice,facade,balcony,chimney,letters,flush}=kit(H);

  // ---------- the warehouse ----------
  { block(MX0,MX1,MZ0,MZ1,0,ME,m.slab); const FX=face('x',MX1),FZ=face('z',MZ1),BX=flip(face('x',MX0)),BZ=flip(face('z',MZ0));
    facade(FX,MZ0,MZ1,ME,{bw:5.2}); facade(FZ,MX0,MX1,ME,{bw:4.8,skip:[[-3,1.4,0,3.9]]}); facade(BX,MZ0,MZ1,ME,{bw:5.2,gw:0}); facade(BZ,MX0,MX1,ME,{bw:4.8});
    [[FX,MZ0,MZ1],[FZ,MX0,MX1]].forEach(([F,a,b])=>cornice(F,a,b,ME)); [[BX,MZ0,MZ1],[BZ,MX0,MX1]].forEach(([F,a,b])=>cornice(F,a,b,ME,0));
    // street door on the +Z end: steel canopy over glass doors
    { FZ.bx(-2.8,1.2,.1,3.6,0,.12,m.black); glaze(FZ,-2.6,1.0,.15,3.4,3,2,{warm:.5,fr:0}); FZ.bb(I,-3.4,1.8,3.9,4.15,0,1.4,IRON); [-3.2,1.6].forEach(x=>I.push([bg([x,6.2,MZ1],[x,4.1,MZ1+1.3],.04,.04,4),IRON])); lampAt(FZ,-3.6,3.2); lampAt(FZ,2.0,3.2); stairs(FZ,-3,1.4,0,2,.14,.45,[170,168,162]); }
    // balconies: two stacks on the street end, the free parts of the long side
    FLR.slice(1).forEach(y=>{ [-11.6,7.6].forEach(s=>balcony(FZ,s,y)); }); const B=bays(MZ0+.5,MZ1-.5,5.2); FLR.slice(1).forEach(y=>B.forEach(s=>{ if(s<AZ0-1||s>AZ1+1||y>AE+1) balcony(FX,s,y); }));
    // roof: timber deck, planters, plunge pool, the glass penthouse
    const y=ME+.6; bx(MX0,MX1,ME-.2,y,MZ0,MZ1,m.deck);
    { const D=[]; for(let x=MX0+.8;x<MX1-1.6;x+=1.3) for(let z=MZ0+.8;z<MZ1-1.6;z+=1.5){ if(x>PX0-.4&&x<PX1&&z>PZ0-.6&&z<PZ1) continue; if(x>-3.4&&x<4.2&&z>11.6&&z<17.6) continue; bb(D,x,x+1.24,y,y+.14,z,z+1.44,shade(pick(WOOD),.2)); } mesh(D);
      // pool with a pale stone rim
      bb(L,-3.6,4.4,y,y+.5,11.4,17.8,shade(PALE[1],.06)); const W=[]; for(let i=0;i<5;i++) for(let j=0;j<4;j++) bb(W,-3.2+i*1.5,-1.76+i*1.5,y+.5,y+.56,11.8+j*1.47,13.2+j*1.47,shade([96,170,178],.15)); mesh(W,m.pane);
      const P=[]; [[MX0+.9,MX0+1.8,MZ0+2,MZ1-2],[MX1-1.8,MX1-.9,MZ0+2,AZ0],[MX1-1.8,MX1-.9,AZ1,MZ1-2]].forEach(([a,b,c,d])=>bb(P,a,b,y,y+.8,c,d,shade([70,76,80],.1))); mesh(P); const G=[]; bush(G,MX0+1.35,y+.9,0,.5,.4,38,40); bush(G,MX1-1.35,y+.9,(MZ0+2+AZ0)/2,.5,.4,AZ0-MZ0-2,14); bush(G,MX1-1.35,y+.9,(AZ1+MZ1-2)/2,.5,.4,MZ1-2-AZ1,14); mesh(G,m.leaf); }
    // penthouse: glass box on slim black posts, deep dark roof plate, solar cells on top
    { const FX2=face('x',PX1),FZ2=face('z',PZ1),B2=flip(face('x',PX0)),C2=flip(face('z',PZ0)); block(PX0+.3,PX1-.3,PZ0+.3,PZ1-.3,y,PE-.2,m.inW);
      [[FX2,PZ0,PZ1],[FZ2,PX0,PX1],[B2,PZ0,PZ1],[C2,PX0,PX1]].forEach(([F,a,b])=>{ glaze(F,a+.2,b-.2,y+.15,PE-.4,Math.round((b-a)/1.35),2,{warm:.25,fr:0}); const S=[]; for(let s=a;s<=b+.01;s+=(b-a)/Math.round((b-a)/2.7)) F.bb(S,s-.1,s+.1,y,PE-.2,0,.3,IRON); mesh(S); });
      { const R=[],ov=1.2; for(let x=PX0-ov;x<PX1+ov-.1;x+=1.5) for(let z=PZ0-ov;z<PZ1+ov-.1;z+=1.5) bb(R,x+.03,Math.min(PX1+ov,x+1.5)-.03,PE-.2,PE+.25,z+.03,Math.min(PZ1+ov,z+1.5)-.03,shade([98,104,110],.2)); mesh(R); bx(PX0-ov,PX1+ov,PE-.35,PE-.2,PZ0-ov,PZ1+ov,m.black); FX2.bb(L,PZ0-ov,PZ1+ov,PE-.3,PE+.32,ov-.05,ov+.1,[214,218,218]); FZ2.bb(L,PX0-ov,PX1+ov,PE-.3,PE+.32,ov-.05,ov+.1,[214,218,218]);
        const S=[]; for(let i=0;i<4;i++) for(let j=0;j<6;j++) bb(S,PX0+1+i*1.7,PX0+2.6+i*1.7,PE+.35,PE+.5,PZ0+2+j*1.5,PZ0+3.4+j*1.5,shade([40,58,90],.25)); mesh(S,m.pane); trim(FX2,PZ0-ov,PZ1+ov,PE+.02,ov+.15); trim(FZ2,PX0-ov,PX1+ov,PE+.02,ov+.15); } }
    // stair bulkhead with the old hoist beam, two units
    { const x0=-13,x1=-8.4,z0=12,z1=17.6,h=4.4; block(x0,x1,z0,z1,y,y+h,m.slab); skin(face('x',x1),z0+.05,z1-.05,y,y+h,{...brick,holes:[[z0+1,z0+2.6,y,y+2.6]]}); skin(face('z',z1),x0+.05,x1-.05,y,y+h,brick); face('x',x1).bb(L,z0+1.1,z0+2.5,y,y+2.5,0,.16,[64,70,74]); bb(L,x0-.3,x1+.3,y+h,y+h+.35,z0-.3,z1+.3,[70,76,80]); bb(I,x1-.4,x1+2.2,y+h-.6,y+h-.2,z1-1,z1-.6,IRON); }
    unit(-12,y,-12,2.4,1.1,2.6,1); unit(7,y,-17.4,2.6,1.2,2.8,2); }

  // ---------- boiler house, now the lobby: gable roof, tall arched windows, the sign ----------
  { block(AX0,AX1,AZ0,AZ1,0,AE,m.slab); const FX=face('x',AX1),FZ=face('z',AZ1),BZ=flip(face('z',AZ0));
    // big arched window over the entrance, two smaller ones either side
    arch(FX,AZC,4.6,4.6,7.4,1.2,{warm:.25,nx:5,ny:5}); [AZ0+2.6,AZ1-2.6].forEach(s=>{ arch(FX,s,5.4,2.4,6.2,.6,{nx:2,ny:4}); });
    const hx=[archHole(AZC,4.6,4.6,7.4,1.2),...[AZ0+2.6,AZ1-2.6].map(s=>archHole(s,5.4,2.4,6.2,.6)),[AZC-2.4,AZC+2.4,0,3.9]];
    skin(FX,AZ0+.05,AZ1-.05,.05,AE-.05,{...brick,holes:hx}); skin(FX,AZ0+.05,AZ1-.05,AE,AE+AR,{...brick,top:z=>AE+AR*(1-Math.abs(z-AZC)/((AZ1-AZ0)/2))-.15}); [AZ0+.3,AZ0+5.2,AZ1-5.2,AZ1-.3].forEach(s=>pier(FX,s,0,AE,.9,.5));
    letters(FX,'LOFTS',AZC,AE+.35,.3);
    // glass doors under a steel canopy
    FX.bx(AZC-2.2,AZC+2.2,.1,3.7,0,.12,m.black); glaze(FX,AZC-2.0,AZC+2.0,.15,3.5,4,2,{warm:.5,fr:0}); FX.bb(I,AZC-3.4,AZC+3.4,3.9,4.2,0,3.0,IRON); for(let s=AZC-3.3;s<AZC+3.3;s+=.66) FX.bb(L,s,s+.6,4.2,4.26,.2,2.9,[130,180,186]); [AZC-3.2,AZC+3.2].forEach(s=>I.push([bg(PT(FX,s,7.4,0),PT(FX,s,4.2,2.9),.05,.05,4),IRON])); lampAt(FX,AZC-3,3.0); lampAt(FX,AZC+3,3.0); stairs(FX,AZC-2.4,AZC+2.4,0,2,.14,.45,[170,168,162]);
    [3.6,8.6].forEach(y=>arch(FZ,AX0+2.6,y,2.4,3.2,.6)); [3.6,8.6].forEach(y=>arch(FZ,AX1-2.6,y,2.4,3.2,.6)); skin(FZ,AX0+.05,AX1-.05,.05,AE-.05,{...brick,holes:[3.6,8.6].flatMap(y=>[archHole(AX0+2.6,y,2.4,3.2,.6),archHole(AX1-2.6,y,2.4,3.2,.6)])}); [AX0+.3,(AX0+AX1)/2,AX1-.3].forEach(s=>pier(FZ,s,0,AE,.9,.5));
    skin(BZ,AX0+.05,AX1-.05,.05,AE-.05,brick); [AX0+.3,AX1-.3].forEach(s=>pier(BZ,s,0,AE,.9,.5));
    trim(FZ,AX0,AX1+.3,AE-.9,.56); FZ.bb(L,AX0,AX1+.3,AE-.3,AE+.1,0,.8,shade(pick(BRICK),.1)); BZ.bb(L,AX0,AX1+.3,AE-.3,AE+.1,0,.8,shade(pick(BRICK),.1));
    gable(AX0,AX1,AZ0,AZ1,AE,AR,'x',m.dark,{ov:.7});
    // flue from the boiler house to the chimney
    pipe(I,[[AX0+6,AE-2.2,AZ0],[AX0+6,AE-2.2,CZ+2.4],[CX,AE-2.2,CZ+2.4]],.5,[84,90,94]);
    pipe(L,[[AX1+.3,AE,AZ0+.3],[AX1+.3,.3,AZ0+.3]],.14,[74,80,84]); pipe(L,[[AX1+.3,AE,AZ1-.3],[AX1+.3,.3,AZ1-.3]],.14,[74,80,84]); }

  // ---------- the chimney: brick plinth, tapered shaft, team band near the top ----------
  { const x0=CX-2.2,x1=CX+2.2,z0=CZ-2.2,z1=CZ+2.2; block(x0,x1,z0,z1,0,CB,m.slab); [face('x',x1),face('z',z1),flip(face('x',x0)),flip(face('z',z0))].forEach((F,k)=>{ const a=F.ax==='x'?z0:x0,b=F.ax==='x'?z1:x1; skin(F,a+.05,b-.05,.05,CB-.05,{...brick,tw:1.1}); F.bb(L,a-.2,b+.2,CB-.6,CB,0,.4,shade(PALE[0],.08)); F.bb(L,a-.1,b+.1,0,.6,0,.3,shade([150,148,142],.1)); });
    face('x',x1).bx(CZ-.6,CZ+.6,.3,2.2,.05,.18,m.dark); bb(L,x0-.3,x1+.3,CB,CB+.4,z0-.3,z1+.3,shade(PALE[1],.08)); chimney(CB+.4,CH); }

  tufts([[AX1+.6,AZ0-1],[MX1+.6,MZ1-.6],[AX1+.5,AZ1+.6],[-13,21.6],[CX+2.8,CZ+2.6]]);
  flush();
},

// 1: slabs, the first steel and brick piers, the chimney plinth begun, brick on pallets
build1(H){
  const {m,block,face,skin,steelframe,siteboard,mesh,bb,shade,pick,PRIMER,YEL}=H, {brick,pier,flush}=kit(H);
  block(MX0,MX1,MZ0,MZ1,0,.5,m.slab); block(AX0,AX1,AZ0,AZ1,0,.4,m.slab); block(CX-2.2,CX+2.2,CZ-2.2,CZ+2.2,0,.5,m.slab);
  steelframe(MX0+.4,MX1-.4,MZ0+.4,MZ1-.4,ME,{nx:4,nz:8,floors:6,upto:.2}); steelframe(AX0+.4,AX1-.6,AZ0+.4,AZ1-.4,AE,{nx:2,nz:3,floors:3,upto:.25});
  // chimney plinth half laid
  { const x0=CX-2.2,x1=CX+2.2,z0=CZ-2.2,z1=CZ+2.2; block(x0,x1,z0,z1,.5,3.2,m.slab); skin(face('x',x1),z0+.05,z1-.05,.5,3.2,{...brick,tw:1.1}); skin(face('z',z1),x0+.05,x1-.05,.5,3.2,{...brick,tw:1.1}); }
  // street-end piers started
  const FZ=face('z',MZ1); [-13.7,-9.2,-4.4,.4,5.2,9.7].forEach(s=>pier(FZ,s,.5,3.4,.9,.42));
  const P=[]; [[13,-1],[13,1.6],[16,-1],[2,-17.6]].forEach(([x,z])=>{ bb(P,x-1,x+1,0,.18,z-1,z+1,[170,130,82]); for(let i=0;i<4;i++) for(let j=0;j<4;j++) bb(P,x-.95+i*.48,x-.5+i*.48,.18,1.25,z-.95+j*.48,z-.5+j*.48,shade(pick(BRICK),.2)); });
  for(let k=0;k<6;k++) bb(P,11.4,19,.0+(k>>1)*.42,.4+(k>>1)*.42,6+(k%2)*.7,6.45+(k%2)*.7,shade(pick(PRIMER),.2)); mesh(P);
  siteboard(18.6,9.6); flush();
},
// 2: the warehouse frame floor by floor, boiler house frame, chimney half way up, crane through the middle
build2(H){
  const {m,block,face,skin,steelframe,siteboard,scaffold,mesh,bb,bg,shade,pick,lattice,add,cy,YEL}=H, {brick,pier,facade,flush}=kit(H);
  block(MX0,MX1,MZ0,MZ1,0,.5,m.slab); block(AX0,AX1,AZ0,AZ1,0,.4,m.slab);
  steelframe(MX0+.4,MX1-.4,MZ0+.4,MZ1-.4,ME,{nx:4,nz:8,floors:6}); [G0,...FLR.slice(1),ME].forEach((y,k)=>{ if(k<5) H.bx(MX0+.5,MX1-.5,y-.42,y-.12,MZ0+.5,MZ1-.5,m.deck); });
  steelframe(AX0+.4,AX1-.6,AZ0+.4,AZ1-.4,AE,{nx:2,nz:3,floors:3});
  // brick going on at the street end, ground floor of the long side
  block(MX0,MX1,MZ1-.6,MZ1,.5,FLR[1],m.slab); facade(face('z',MZ1),MX0,MX1,FLR[1],{bw:4.8,skip:[[-3,1.4,0,3.9]],to:1});
  block(MX1-.6,MX1,MZ0,MZ1,.5,G0,m.slab); skin(face('x',MX1),MZ0+.05,MZ1-.05,.5,G0,{...brick}); 
  scaffold(face('z',MZ1),MX0+.3,MX1-.3,FLR[3],.3); scaffold(face('x',MX1),AZ1+.6,MZ1-.3,FLR[2],.3);
  // chimney: plinth done, shaft half up, a work ring at the top
  { const {chimney}=kit(H), x0=CX-2.2,x1=CX+2.2,z0=CZ-2.2,z1=CZ+2.2; block(x0,x1,z0,z1,0,CB,m.slab); [face('x',x1),face('z',z1)].forEach(F=>{ const a=F.ax==='x'?z0:x0,b=F.ax==='x'?z1:x1; skin(F,a+.05,b-.05,.05,CB-.05,{...brick,tw:1.1}); }); chimney(CB,CH,{cap:0,band:0,top:27});
    const R=[]; for(let i=0;i<16;i++){ const t=i/16*2*Math.PI; R.push([H.at(H.GEO(1.1,.12,.9),CX+Math.sin(t)*1.95,26.2,CZ+Math.cos(t)*1.95,0,t,0),[196,150,92]]); R.push([bg([CX+Math.sin(t)*2.3,26.2,CZ+Math.cos(t)*2.3],[CX+Math.sin(t)*2.3,27.3,CZ+Math.cos(t)*2.3],.04,.04,4),YEL]); } mesh(R); }
  // tower crane rising through the warehouse floors, jib along the block
  { const C=[],X=-2,Z=-2,top=ME+13,Yq=[222,160,38]; lattice(C,[X,0,Z],[X,top,Z],[1,0,0],[0,0,1],.85,Yq,.13); lattice(C,[X,top+1,Z+5.6],[X,top+1,Z-17.4],[1,0,0],[0,1,0],.62,Yq,.11);
    bb(C,X-1.6,X+1.6,0,.6,Z-1.6,Z+1.6,[150,148,142]); bb(C,X-1,X+1,top-.6,top+1.4,Z+3.6,Z+5.8,[176,174,168]); bb(C,X+.6,X+2.2,top-1.8,top+.2,Z-.8,Z+.8,Yq); bb(C,X+.9,X+2.3,top-1.4,top-.4,Z-.7,Z+.7,[84,128,140]);
    [[Z-16,top+1.6],[Z+5,top+1.6]].forEach(q=>C.push([bg([X,top+5.4,Z],[X,q[1],q[0]],.07,.07,4),[60,54,44]])); [-.7,.7].forEach(o=>C.push([bg([X,top+1.6,Z+o],[X,top+5.4,Z],.14,.14,4),Yq]));
    const hz=Z-13,hy=ME+3; C.push([bg([X,top+.4,hz],[X,hy+1.2,hz],.05,.05,4),[40,40,40]]); for(let k=0;k<4;k++) bb(C,X-2.4,X+2.4,hy-.4+(k>>1)*.4,hy+(k>>1)*.4,hz-.6+(k%2)*.6,hz-.15+(k%2)*.6,shade(pick(H.PRIMER),.2)); mesh(C); add(cy(.22,.22,.5,8),m.team,X,top+5.6,Z); }
  siteboard(18.6,9.6); flush();
},
// 3: walls up to the fourth loft floor, the top floor and the penthouse still steel, half the boiler-house roof, chimney waiting for its cap
build3(H){
  const {m,block,face,skin,steelframe,siteboard,scaffold,mesh,bb,bg,shade,pick,glaze,gable,roof,trim}=H, {brick,pier,facade,cornice,arch,archHole,balcony,chimney,letters,flush,L,I}=kit(H);
  block(MX0,MX1,MZ0,MZ1,0,FLR[4],m.slab); const FX=face('x',MX1),FZ=face('z',MZ1),BX=flip(face('x',MX0)),BZ=flip(face('z',MZ0));
  facade(FX,MZ0,MZ1,FLR[4],{bw:5.2,to:4}); facade(FZ,MX0,MX1,ME,{bw:4.8,skip:[[-3,1.4,0,3.9]]}); facade(BX,MZ0,MZ1,FLR[4],{bw:5.2,gw:0,to:4}); facade(BZ,MX0,MX1,FLR[4],{bw:4.8,to:4});
  block(MX0,MX1,MZ1-.6,MZ1,FLR[4],ME,m.slab); cornice(FZ,MX0,MX1,ME); steelframe(MX0+.4,MX1-.4,MZ0+.4,MZ1-1,ME-FLR[4],{nx:4,nz:8,floors:1}); H.root.children.slice(-1)[0].position.y=FLR[4]; H.bx(MX0+.4,MX1-.4,ME-.2,ME+.1,MZ0+.4,MZ1-.4,m.deck);
  steelframe(PX0,PX1,PZ0,PZ1,PE-ME-.6,{nx:3,nz:4,floors:1}); H.root.children.slice(-1)[0].position.y=ME+.1;
  FLR.slice(1,3).forEach(y=>[-11.6,7.6].forEach(s=>balcony(FZ,s,y))); scaffold(FX,MZ0+.3,AZ0-.4,ME-1,.3); scaffold(FX,AZ1+.4,MZ1-.3,ME-1,.3);
  // boiler house walls done, one slope of roof on
  { block(AX0,AX1,AZ0,AZ1,0,AE,m.slab); const AXF=face('x',AX1),AZF=face('z',AZ1); arch(AXF,AZC,4.6,4.6,7.4,1.2,{warm:.1,nx:5,ny:5}); skin(AXF,AZ0+.05,AZ1-.05,.05,AE-.05,{...brick,holes:[archHole(AZC,4.6,4.6,7.4,1.2),[AZC-2.4,AZC+2.4,0,3.9]]}); AXF.bx(AZC-2.2,AZC+2.2,.1,3.7,0,.12,m.black);
    skin(AXF,AZ0+.05,AZ1-.05,AE,AE+AR,{...brick,top:z=>AE+AR*(1-Math.abs(z-AZC)/((AZ1-AZ0)/2))-.15}); skin(AZF,AX0+.05,AX1-.05,.05,AE-.05,brick); [AZ0+.3,AZ1-.3].forEach(s=>pier(AXF,s,0,AE,.9,.5));
    roof([AX0-.7,AE+AR,AZC],[AX1-AX0+1.4,0,0],[0,-AR-.6,-(AZ1-AZ0)/2-.7],m.sheetX,1.5,1.7); const R=[]; for(let x=AX0+.5;x<AX1;x+=2.4) R.push([bg([x,AE,AZ1],[x,AE+AR,AZC],.12,.12,4),[168,86,54]]); mesh(R); }
  { const x0=CX-2.2,x1=CX+2.2,z0=CZ-2.2,z1=CZ+2.2; block(x0,x1,z0,z1,0,CB,m.slab); [face('x',x1),face('z',z1)].forEach(F=>{ const a=F.ax==='x'?z0:x0,b=F.ax==='x'?z1:x1; skin(F,a+.05,b-.05,.05,CB-.05,{...brick,tw:1.1}); }); chimney(CB,CH,{cap:0,top:CH-4});
    const R=[]; for(let i=0;i<16;i++){ const t=i/16*2*Math.PI; R.push([H.at(H.GEO(1.1,.12,.9),CX+Math.sin(t)*1.72,CH-4.8,CZ+Math.cos(t)*1.72,0,t,0),[196,150,92]]); R.push([bg([CX+Math.sin(t)*2.1,CH-4.8,CZ+Math.cos(t)*2.1],[CX+Math.sin(t)*2.1,CH-3.7,CZ+Math.cos(t)*2.1],.04,.04,4),[222,160,38]]); } mesh(R); }
  siteboard(18.6,9.6); flush();
},
// 1: gutted: roof deck and penthouse gone, ragged walls with black arches, boiler-house roof fallen in, chimney snapped
destroyed1(H){
  const {m,block,face,broken,rubble,scorch,mesh,bb,bg,at,shade,pick,GEO,trim,group,add,merge,THREE}=H, {chimney,flush,L,I}=kit(H);
  scorch(MX0,AX1,MZ0,MZ1);
  const holes=(F,s0,s1,hf,bw)=>{ const R=[]; bays(s0+.5,s1-.5,bw).forEach(s=>{ [.45,...FLR.map(y=>y+.9)].forEach((y,k)=>{ const h=k?2.4:3.2,w=k?2.6:2.9; if(y+h+.6<hf(s)-.3){ F.bb(R,s-w/2,s+w/2,y,y+h,.08,.2,shade([20,18,16],.3)); F.bb(R,s-w*.4,s+w*.4,y+h,y+h+.55,.08,.2,shade([20,18,16],.3)); F.bb(R,s-w*.45,s+w*.45,y+h+.55,y+h+1.4,.06,.14,shade([46,40,36],.3)); } }); }); mesh(R); };
  const shell=(F,s0,s1,hf,bw)=>{ broken(F,s0,s1,hf,{cols:BURNTB,t:.6}); holes(F,s0,s1,hf,bw); };
  block(MX0+.6,MX1-.6,MZ0+.6,MZ1-.6,0,1.5,m.dark);
  shell(face('x',MX1),MZ0,MZ1,s=>s<-8?15-Math.abs(s+15)*.4:s<6?12+Math.sin(s)*2:20-(s-6)*.5,5.2); shell(face('z',MZ1),MX0,MX1,s=>s<-4?22+Math.sin(s*.9)*1.5:15-(s+4)*.4,4.8);
  shell(face('x',MX0+.6),MZ0,MZ1,s=>26-Math.abs(s-4)*.35,5.2); shell(face('z',MZ0+.6),MX0,MX1,s=>25-Math.abs(s+2)*.3,4.8);
  // steel floor beams and a burnt balcony hanging off the long wall
  {
    const F=face('x',MX1),R=[]; F.bb(R,-13.6,-10.2,FLR[2]-.24,FLR[2],.1,1.5,[34,32,30]); R.push([bg([MX1+1.5,FLR[2],-10.2],[MX1+1.2,FLR[1]+.4,-9.6],.05,.05,4),[34,32,30]]); for(let q=-13.4;q<-10.4;q+=.45) F.bb(R,q,q+.05,FLR[2],FLR[2]+1.05,1.42,1.48,[34,32,30]); mesh(R); }
  // boiler house: gable end standing, roof sheets fallen in on rafters
  { block(AX0,AX1-.6,AZ0+.6,AZ1-.6,0,3,m.dark); shell(face('x',AX1),AZ0,AZ1,s=>s<0?9:AE+AR*(1-Math.abs(s-AZC)/9)-2-Math.max(0,s-6)*.9,30); broken(face('z',AZ1),AX0,AX1,s=>11-Math.abs(s-15)*.6,{cols:BURNTB}); broken(face('z',AZ0+.6),AX0,AX1,s=>8,{cols:BURNTB});
    const g=group(15,5.5,AZC+1); g.rotation.set(.5,0,.15); const S=[]; for(let i=0;i<6;i++) for(let j=0;j<5;j++) if((i*3+j)%7) S.push([at(GEO(1.5,.16,1.6),-4.5+i*1.6,0,-4+j*1.7,0,0,0),shade([84,92,98],.3)]); add(merge(S),m.any,0,0,0,g); }
  // chimney snapped off two thirds of the way up, top ragged and sooty
  { const x0=CX-2.2,x1=CX+2.2,z0=CZ-2.2,z1=CZ+2.2; block(x0,x1,z0,z1,0,CB,m.slab); broken(face('x',x1),z0,z1,s=>CB,{cols:BURNTB,t:.3}); broken(face('z',z1),x0,x1,s=>CB,{cols:BURNTB,t:.3}); chimney(CB,CH,{cap:0,band:0,top:31,rag:4,cols:[[120,70,56],[104,62,50],[132,80,62],[90,58,48]]}); }
  trim(face('z',MZ1),MX0+.5,MX0+6,ME-9,.4);
  rubble(MX0+.6,MX1-.6,MZ0+.6,MZ1-.6,6.5,320,{ember:.1,cols:[...BURNTB,[150,146,138],[90,86,82],[132,72,56]]}); rubble(AX0,AX1-.6,AZ0+.6,AZ1-.6,4,100,{ember:.1}); flush();
},
// 2: heap of brick; the chimney stump and a fallen length of shaft show what it was
destroyed2(H){
  const {m,block,face,broken,rubble,scorch,mesh,bb,bg,at,cy,shade,pick,GEO,group,add,merge,PI}=H, {chimney}=kit(H);
  scorch(MX0,AX1,MZ0,MZ1);
  broken(face('x',MX1),MZ0,MZ1,s=>2.4+Math.sin(s*.7),{cols:BURNTB,t:.6}); broken(face('z',MZ1),MX0,MX1,s=>3.2+Math.sin(s),{cols:BURNTB,t:.6}); broken(face('x',MX0+.6),MZ0,MZ1,s=>4.4,{cols:BURNTB}); broken(face('z',MZ0+.6),MX0,MX1,s=>5,{cols:BURNTB}); broken(face('x',AX1),AZ0,AZ1,s=>2.2,{cols:BURNTB});
  const pile=[...BURNTB,[150,146,138],[134,72,54],[118,62,48],[96,90,84]];
  rubble(MX0+.4,MX1-.2,MZ0+.4,MZ1-.4,7.4,300,{cols:pile}); rubble(AX0-.6,AX1-.4,AZ0+.2,AZ1-.2,3.6,110,{cols:pile});
  { const x0=CX-2.2,x1=CX+2.2,z0=CZ-2.2,z1=CZ+2.2; block(x0,x1,z0,z1,0,CB-1,m.slab); [face('x',x1),face('z',z1)].forEach(F=>{ const a=F.ax==='x'?z0:x0,b=F.ax==='x'?z1:x1; broken(F,a,b,s=>CB-1,{cols:BURNTB,t:.3}); }); chimney(CB-1,CH,{cap:0,band:0,top:CB+1,rag:1.4,cols:[[120,70,56],[104,62,50],[132,80,62]]}); }
  // a fallen length of the shaft across the boiler house rubble
  { const g=group(15.4,1.7,4.6); g.rotation.set(PI/2,.1,0); const C=[],n=18,r=1.55; for(let j=0;j<9;j++) for(let i=0;i<n;i++){ if(j>6&&(i*5+j)%3===0) continue; const t=(i+(j%2)/2)/n*2*PI; C.push([at(GEO(2*r*Math.tan(PI/n)-.06,.94,.26),Math.sin(t)*r,j-4.5,Math.cos(t)*r,0,t,0),shade(pick([[120,70,56],[104,62,50],[132,80,62]]),.24)]); } add(merge(C),m.any,0,0,0,g); add(H.cy(r-.1,r-.1,9,16),m.black,0,0,0,g); }
}
}); }
