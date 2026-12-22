registerVehicle({ id:'flats-terrace', name:'Terrace Apartments', nation:'United States', role:'Stepped garden apartments', build(K){
  const {THREE, add, box, cyl, plate, group, paint, M, mats, team} = K;
  // ---------- materials ----------
  const white=paint(0xf1efe8), whiteB=paint(0xdedbd2), timber=paint(0xb06f35), timberD=paint(0x8a5227), deck=paint(0xc08a50),
    conc=paint(0xb9b3a6), stone=paint(0x77736b), lawn=paint(0x5f9a35), gA=paint(0x3f7d2c), gB=paint(0x6fa83a), gC=paint(0x2f6430), soil=paint(0x4a3828),
    frame=M(0x2b2e31), glass=mats.glass, rail=M(0xa9dbe0,{roughness:.25}), steel=mats.steel, pale=M(0xc9ccca), solar=M(0x16284a,{roughness:.35}), lamp=mats.lamp, flower=M(0xe0a02c), pink=M(0xc8527a);
  // ---------- cached boxes ----------
  const cache={}, G=(w,h,d,b=0)=>{ const k=[w,h,d,b].map(v=>v.toFixed(3)).join(); return cache[k]||(cache[k]=box(w,h,d,b)); };
  const B=(w,h,d,m,x,y,z,b=0)=>add(G(w,h,d,b),m,x,y,z);            // y = bottom
  const Bb=(w,h,d,m,x,y,z,b=0)=>B(w,h,d,m,x,y+h/2,z,b);
  // wall-relative box: u along the wall, out = distance of box CENTRE from wall plane
  const face=(dir,p)=>(w,h,d,m,u,y,out,b=0)=>{
    if(dir==='+x') return Bb(d,h,w,m,p+out,y,u,b); if(dir==='-x') return Bb(d,h,w,m,p-out,y,u,b);
    if(dir==='+z') return Bb(w,h,d,m,u,y,p+out,b); return Bb(w,h,d,m,u,y,p-out,b); };
  let seed=11; const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const blob=new THREE.IcosahedronGeometry(.5,0), greens=[gA,gB,gC,gA,gB];
  const bush=(x,y,z,s,h)=>{ const m=add(blob,greens[(R()*5)|0],x,y,z); m.scale.set(s*(.9+R()*.3),h*(.8+R()*.5),s*(.9+R()*.3)); m.rotation.y=R()*3; };
  // ---------- massing ----------
  const N=9, U=3.15, H0=4.3, H=3.25, S=2.05, X0=-13.5, Z1=23.625;
  const Y=k=>k?0.2+H0+H*(k-1):0.2, x1=k=>13.5-S*k, A=k=>k<0?0:(k>>1)*2, z1=k=>Z1-U*A(k), z0=k=>-Z1, units=k=>15;   // front steps back every floor, +z end by two bays every second floor
  Bb(30,.2,50,conc,0,0,0,.04);
  for(let i=1;i<12;i++) Bb(1.1,.03,.06,stone,14.4,.2,-25+i*4.17);
  for(let k=0;k<N;k++){
    const w=x1(k)-X0, d=z1(k)-z0(k), h=(k?H:H0);
    Bb(w,h,d,k?white:whiteB,(x1(k)+X0)/2,Y(k),(z1(k)+z0(k))/2);
    // slab on top of storey k: white fascia, blue at first floor and roof
    const ov=.28, blue=k===0||k===N-1, t=blue?.85:.5;
    Bb(w+2*ov,t,d+2*ov,blue?team:white,(x1(k)+X0)/2,Y(k+1)-t+.06,(z1(k)+z0(k))/2,.05);
    if(k===N-1) Bb(w+2*ov+.12,.14,d+2*ov+.12,white,(x1(k)+X0)/2,Y(k+1)-.02,(z1(k)+z0(k))/2);
  }
  // ---------- facade units ----------
  const slider=(f,u,y,w,h)=>{ f(w,h,.1,frame,u,y,.05); const n=2,pw=(w-.24)/n;
    for(let i=0;i<n;i++) f(pw-.08,h-.24,.08,glass,u-w/2+.12+pw*(i+.5),y+.12,.1); f(w+.16,.12,.24,white,u,y+h,.12); f(.05,.4,.05,pale,u-.16,y+1,.16); };
  const slot=(f,u,y,h)=>{ f(1.0,h,.1,frame,u,y,.12); f(.78,h-.24,.08,glass,u,y+.12,.17); f(.78,.07,.1,frame,u,y+h*.62,.18); };
  const wood=(f,u,y,w,h,win)=>{ f(w,h,.1,timber,u,y,.05); const n=Math.floor(w/.42);
    for(let i=0;i<=n;i++){ const q=u-w/2+.06+(w-.12)*i/n; if(win&&Math.abs(q-u)<.6) continue; f(.1,h,.1,timberD,q,y,.13); }
    if(win) slot(f,u,y+.15,h-.35); };
  const punch=(f,u,y,w,h)=>{ f(w+.24,h+.24,.1,white,u,y-.12,.05,0); f(w,h,.1,frame,u,y,.09); f(w/2-.12,h-.18,.08,glass,u-w/4,y+.09,.13); f(w/2-.12,h-.18,.08,glass,u+w/4,y+.09,.13); f(w+.36,.08,.3,pale,u,y-.2,.15); };
  // glass balustrade between two points along z or x at height y
  const balus=(ax,az,bx,bz,y)=>{ const L=Math.hypot(bx-ax,bz-az), n=Math.max(1,Math.round(L/1.57)), al=Math.abs(bx-ax)>Math.abs(bz-az), s=L/n;
    for(let i=0;i<n;i++){ const t=(i+.5)/n, x=ax+(bx-ax)*t, z=az+(bz-az)*t; al?Bb(s-.1,.8,.05,rail,x,y+.05,z):Bb(.05,.8,s-.1,rail,x,y+.05,z); }
    for(let i=0;i<=n;i++){ const t=i/n; Bb(.07,.95,.07,pale,ax+(bx-ax)*t,y,az+(bz-az)*t); }
    al?Bb(L+.07,.07,.1,pale,(ax+bx)/2,y+.92,az):Bb(.1,.07,L+.07,pale,ax,y+.92,(az+bz)/2); };
  const CX=-10.6, CZ=-9.45, CW=7, CD=6.3;                      // lift / stair core, on the rear wall
  const balc=(f,e,u,y,k)=>{ const zo=e==='+z'?z1(k)+1.04:z0(k)-1.04; slider(f,u,y,2.2,2.45); f(2.9,.22,1.1,white,u,Y(k)-.12,.55); balus(u-1.38,zo,u+1.38,zo,Y(k)+.1);
    for(const s of [-1,1]){ f(.05,.8,.92,rail,u+s*1.4,Y(k)+.15,.54); f(.1,.07,1.04,pale,u+s*1.4,Y(k)+1.02,.52); } };
  for(let k=0;k<N;k++){
    const y=Y(k)+(k?.08:.02), hh=k?2.5:3.05, top=k?H-.55:H0-.85;
    // front (+x), from +z end
    const F=face('+x',x1(k)), Bk=face('-x',X0);
    for(let j=A(k);j<units(k);j++){
      const u=Z1-U*(j+.5);
      if(!(k===0&&(j===7||j===6||j===8))) (j%3===2)?wood(F,u,y,U-.3,top,1):slider(F,u,y,2.6,hh);
      // rear (-x)
      if(u>CZ-CD/2-.5&&u<CZ+CD/2+.5) continue;
      if(j%4===1){ wood(Bk,u,y,U-.4,top,1); }
      else if(j%4===3&&k){ slider(Bk,u,y,2.2,2.45);
        Bk(2.9,.22,1.1,white,u,Y(k)-.12,.55); const xo=X0-1.04; balus(xo,u-1.38,xo,u+1.38,Y(k)+.1);
        for(const s of [-1,1]){ Bk(.05,.8,.92,rail,u+s*1.4,Y(k)+.15,.54); Bk(.1,.07,1.04,pale,u+s*1.4,Y(k)+1.02,.52); } }
      else k?punch(Bk,u,y+.85,1.7,1.5):slider(Bk,u,y,2.3,2.6);
    }
    // ends
    for(const e of ['+z','-z']){
      const E=face(e,e==='+z'?z1(k):-z0(k)*1), EE=e==='-z'?face('-z',z0(k)):E, L=x1(k)-X0, n=Math.max(3,Math.round(L/3.05)), p=L/n;
      for(let i=0;i<n;i++){ const u=X0+p*(i+.5), terr=e==='+z'&&k&&k%2===0;
        if(i%3===1) wood(EE,u,y,p-.35,top,1); else terr||k===0?slider(EE,u,y,2.3,hh-.1):i%3===0&&n>i+1?balc(EE,e,u,y,k):punch(EE,u,y+.8,1.7,1.55); }
    }
  }
  // ---------- planted terraces ----------
  const planter=(x,z,w,d,y,big)=>{ Bb(w,.55,d,white,x,y,z,.04); Bb(w-.16,.08,d-.16,soil,x,y+.52,z);
    const al=w>d, L=al?w:d, n=Math.max(1,Math.round(L/.95)); for(let i=0;i<n;i++){ const q=-L/2+L*(i+.5)/n, s=al?d:w; bush(x+(al?q:0),y+.72,z+(al?0:q),Math.min(1.25,s*1.12),.95);
      if(R()<.16) Bb(.22,.2,.22,R()<.5?flower:pink,x+(al?q:.1),y+1.08,z+(al?.1:q)); } };
  const pergola=(x,z,w,d,y)=>{ for(const a of [-1,1])for(const b of [-1,1]) Bb(.2,2.45,.2,timberD,x+a*(w/2-.1),y,z+b*(d/2-.1));
    for(const b of [-1,1]) Bb(w+.3,.22,.16,timber,x,y+2.4,z+b*(d/2-.1)); const n=Math.round(w/.55); for(let i=0;i<=n;i++) Bb(.1,.16,d+.4,timber,x-w/2+w*i/n,y+2.6,z); };
  for(let k=1;k<N;k++){
    const y=Y(k)+.05, xa=x1(k), xb=x1(k-1)+.12, za=z1(k), zb=z1(k-1)+.12, z00=z0(k-1)-.12;
    // front strip
    const zs=z0(k-1), ze=z1(k-1);
    Bb(S-.02,.06,ze-zs,deck,xa+S/2,y,(zs+ze)/2);
    for(let i=1;i<5;i++) Bb(.03,.035,za-zs,timberD,xa+.2+i*.2,y+.045,(zs+za)/2);
    // planters per flat (3 units), with party fins between them
    for(let j=A(k-1);j<units(k-1);j+=0){ const jn=Math.min(units(k-1),(Math.floor(j/3)+1)*3), a=Z1-U*j, b=Z1-U*jn; j=jn;
      planter(xb-.62,(a+b)/2,.95,a-b-.5,y+.02); }
    for(let j=Math.ceil(A(k)/3)*3;j<units(k);j+=3){ const z=Z1-U*j; if(j===A(k)) continue; Bb(S-.5,1.75,.16,white,xa+(S-.5)/2,y,z,.03); }
    balus(xb,z00,xb,zb,y+.05);
    // big garden terrace on the +z end, every second floor
    if(k%2===0){ const D=2*U, L=xa-X0, xm=X0+L/2;
      Bb(L,.06,D-.02,deck,xm,y,za+D/2); for(let i=1;i<9;i++) Bb(L-.3,.035,.04,timberD,xm,y+.045,za+.12+i*.24);
      balus(X0-.12,zb,xb,zb,y+.05); balus(X0-.12,za+.1,X0-.12,zb,y+.05); planter(xm,zb-.72,L-.6,1.1,y+.02);
      Bb(L-.7,.16,2.5,white,xm,y+.03,za+3.6); Bb(L-.96,.22,2.24,lawn,xm,y+.03,za+3.6);
      for(let i=0;i<L*.9;i++) bush(X0+.9+R()*(L-1.8),y+.32,za+2.7+R()*1.9,.5+R()*.8,.4+R()*.5);
      pergola(X0+L*(k%4?.68:.3),za+1.2,Math.min(5,L*.45),1.9,y+.05); planter(X0+L*(k%4?.2:.8),za+.6,Math.min(3,L*.2),.8,y+.02);
    } else balus(xa,zb,xb,zb,y+.05);
    balus(xa,z00,xb,z00,y+.05);
  }
  // ---------- roof ----------
  { const y=Y(N)+.06, xa=X0, xb=x1(N-1), za=z0(N-1), zb=z1(N-1), w=xb-xa, d=zb-za;
    Bb(w-.1,.1,d-.1,pale,(xa+xb)/2,y,(za+zb)/2);
    for(const s of [xa-.1,xb+.1]) Bb(.35,.75,d+.55,white,s,y,(za+zb)/2,.04); for(const s of [za-.1,zb+.1]) Bb(w+.55,.75,.35,white,(xa+xb)/2,y,s,.04);
    const gz=CZ+CD/2+.4, gd=zb-.5-gz; // lawn beside the core
    Bb(w-1,.28,gd,white,(xa+xb)/2,y,gz+gd/2); Bb(w-1.3,.34,gd-.3,lawn,(xa+xb)/2,y,gz+gd/2);
    for(let i=0;i<26;i++) bush(xa+1.1+R()*(w-2.2),y+.4,gz+.6+R()*(gd-1.2),.5+R()*.9,.4+R()*.5);
    // solar rack in front of the core
    for(let i=0;i<4;i++){ const z=CZ-2.6+i*1.75, x=xb-1.75; const m=add(G(2.6,.08,1.45),solar,x,y+.72,z); m.rotation.x=.3; const f=add(G(2.72,.05,1.55),pale,x,y+.67,z); f.rotation.x=.3;
      for(const s of [-1,1]){ Bb(.08,.95,.08,steel,x+s*1.1,y,z-.55); Bb(.08,.52,.08,steel,x+s*1.1,y,z+.55); } }
    { const gd=5.4, gz=za+4.6; Bb(w-1,.28,gd,white,(xa+xb)/2,y,gz+gd/2); Bb(w-1.3,.34,gd-.3,lawn,(xa+xb)/2,y,gz+gd/2);
      for(let i=0;i<30;i++) bush(xa+1.1+R()*(w-2.2),y+.4,gz+.6+R()*(gd-1.2),.5+R()*.9,.4+R()*.5); }
    for(let i=0;i<4;i++){ Bb(1.5,1,1.3,pale,xa+2+i*2.4,y,za+1.9,.05); add(cyl(.45,.45,.12,14),steel,xa+2+i*2.4,y+1.03,za+1.9); add(cyl(.12,.12,.16,8),pale,xa+2+i*2.4,y+1.08,za+1.9); }
  }
  // ---------- timber core tower ----------
  { const yT=35, x=CX, z=CZ; Bb(CW,yT-.2,CD,timber,x,.2,z);
    const bat=(f,c,w,lo)=>{ const n=Math.round(w/.52); for(let i=0;i<=n;i++) f(.14,yT-1.6-lo,.12,timberD,c-w/2+w*i/n,lo,.05); };
    const yr=Y(N)+.1, Fb=face('-x',x-CW/2);
    bat(face('+x',x+CW/2),z,CD-.2,yr); bat(face('+z',z+CD/2),x,CW-.2,yr); bat(face('-z',z-CD/2),x,CW-.2,yr); bat(Fb,z-2.1,1.9,.3); bat(Fb,z+2.1,1.9,.3);
    Fb(2,yT-4.6,.12,frame,z,2.9,.05); for(let i=0;i<18;i++) for(const s of [-.47,.47]) Fb(.84,1.52,.1,glass,z+s,3+i*1.7,.09);
    Fb(1.8,2.3,.12,frame,z,.2,.06); for(const s of [-.42,.42]) Fb(.74,2.05,.1,glass,z+s,.3,.1); Fb(2.6,.18,.9,white,z,2.65,.45);
    Bb(CW+.3,1.7,CD+.3,team,x,yT-1.9,z,.05); Bb(CW+.7,.35,CD+.7,white,x,yT-.2,z,.05); Bb(CW-.6,.08,CD-.6,pale,x,yT+.14,z);
    Bb(2.2,.4,2.2,white,x+1.4,yT+.18,z+.9); Bb(1.9,.12,1.9,glass,x+1.4,yT+.54,z+.9); Bb(1.3,.8,1.1,pale,x-1.6,yT+.18,z-1.2,.04);
    const D=face('+x',x+CW/2); D(1.1,2.2,.12,frame,z-1.6,yr,.13); D(.85,1.95,.1,glass,z-1.6,yr+.1,.18); D(1.5,.12,.7,white,z-1.6,yr+2.35,.35);
  }
  // ---------- entrance portal ----------
  { const z=0, F=face('+x',13.5); // units 6-8
    F(9,3.45,.1,timber,z,.2,.05); for(let i=0;i<=20;i++){ const q=-4.4+i*.44; if(Math.abs(q)>2.1) F(.1,3.3,.1,timberD,q,.2,.12); }
    F(4,3,.12,frame,0,.2,.14); for(let i=0;i<4;i++) F(.84,2.2,.1,glass,-1.42+i*.947,.3,.19); F(3.7,.45,.1,glass,0,2.6,.19); for(const s of [-.12,.12]) F(.05,.9,.08,pale,s,.9,.26);
    for(const s of [-1,1]){ F(.4,3.45,1.3,white,s*4.55,.2,.65,.04); F(.24,.5,.14,lamp,s*2.9,1.9,.18); F(1.3,.5,.7,white,s*3.55,.2,.6,.03); bush(14.1,.85,s*3.3,.7,.8); bush(14.1,.85,s*3.85,.7,.8); }
    F(9.5,.4,1.35,white,0,3.45,.68,.04); F(9.2,.1,1.2,timber,0,3.37,.66); F(9.3,.5,.08,team,0,3.42,1.4);
    for(let i=0;i<4;i++) F(.3,.06,.3,lamp,-3+i*2,3.34,.7);
  }
}});
