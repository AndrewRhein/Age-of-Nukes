// Japanese university (jp-university), 4 × 4 tiles: the same plan as `university`. Kept: the clock tower on the sunlit corner over the library, the two lecture
// halls whose roofs step up like the raked seats inside, the glass-roofed atrium between them opening onto the quad with its paths.
// Japanese: brown ceramic tile with white bands, every step of the halls a slope of black tiles, a white lookout with lit lattice windows under one black
// castle-like roof on the clock tower, a roofed timber gate at the atrium door under the board 大学 (university), dark timber in the glass front, one clipped pine.
{
const AX0=-19.8, AX1=-3, AZ0=-20, AZ1=4, AH0=10, ADH=2.4, AN=4, AR=1.15;    // big lecture hall: rakes up toward -X; AR = rise of each tiled step
const BX0=-19.8, BX1=8, BZ0=7, BZ1=19.8, BH0=7, BDH=2.2, BN=3;       // small lecture hall: rakes up toward -Z
const IX0=-3, IX1=13, IZ0=-11, IZ1=7, IE=9.5, IR=12.2, IRZ=-2;  // atrium: box, eaves, ridge height, ridge line
const LX0=-3, LX1=12.5, LZ0=-20, LZ1=-11, LH=16;                 // library block
const TX0=12.5, TX1=20, TZ0=-20, TZ1=-12.5, TS=31, TC=36.4, TL=42; // tower: shaft top, clock stage top, lookout top
const TCX=(TX0+TX1)/2, TCZ=(TZ0+TZ1)/2, SPIRE=54.5, DOOR=[-4.6,-.4]; // atrium doors on the sunlit face
const DK=[52,60,66], LT=[255,226,160];
const flipB=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:(L,a,b,w,d,q)=>{ const T=[]; F.bar(T,a,b,w,d,q); T.forEach(([g,c])=>{ F.ax==='x'?g.translate(-d-.0,0,0):g.translate(0,0,-d); L.push([g,c]); }); }});
const aw=(AX1-AX0)/AN, ah=x=>AH0+ADH*Math.min(AN-1,Math.max(0,Math.floor((AX1-x)/aw)));
const bw=(BZ1-BZ0)/BN, bh=z=>BH0+BDH*Math.min(BN-1,Math.max(0,Math.floor((BZ1-z)/bw)));
const at_=(d,w,n)=>Math.min(1,Math.max(0,d/w-Math.min(n-1,Math.max(0,Math.floor(d/w)))));       // share of the way up one tiled step

registerBuilding({ id:'jp-university', name:'Japanese University', role:'Researches new technology · 4 × 4 tiles', dist:116, ty:17, seed:211,

build(H){
  const C=JP(H), {flip}=C, {THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,mesh,GEO,block,pipe,stairs,tufts}=H, L=[], Q=[], T='tilebrown', P=()=>shade(C.POST,.1), WT=C.WHT;
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); }, step=(F,a,b,y,d,band)=>C.hisashi(F,a,b,y,d,{h:AR,cols:C.KURO,tw:.92,th:.8,eave:'white',brackets:0,band});
  // narrow tall windows between stone fins
  const slits=(F,a,b,y0,top,step=3,w=1.0)=>{ const hs=[]; for(let s=a+step/2;s<b-1;s+=step){ const t=top(s)-1.6; if(t-y0<2) continue; glaze(F,s-w/2,s+w/2,y0,t,1,Math.max(1,Math.round((t-y0)/2.2)),{warm:.2,fr:0}); hs.push([s-w/2-.2,s+w/2+.2,y0-.2,t+.2]); F.bb(L,s-w/2-.3,s+w/2+.3,y0-.4,y0-.15,0,.45,C.WHT); F.bb(L,s-w/2-.2,s+w/2+.2,t+.02,t+.25,0,.4,C.WHT); } return hs; };

  // ---------- big lecture hall: tiled steps with a band of clerestory windows in each riser ----------
  { for(let i=0;i<AN;i++){ const xb=AX1-i*aw, xa=xb-aw, h=AH0+i*ADH, F=face('x',xa); block(xa,xb,AZ0,AZ1,0,h,m.black); step(F,AZ0-.35,AZ1+.35,h+.05,aw+.4,i?0:1);
      if(i<AN-1){ glaze(F,AZ0+.5,AZ1-.5,h+AR+.3,h+ADH-.1,Math.round((AZ1-AZ0-1)/1.3),1,{warm:.3,fr:0}); F.bb(L,AZ0,AZ1,h+AR,h+AR+.3,0,.3,WT); } }
    const FZ=face('z',AZ1), BXf=flip(face('x',AX0)), BZf=flip(face('z',AZ0)), top=x=>ah(x)+AR*at_(AX1-x,aw,AN)+.02, H1=AH0+ADH*AN;
    const hs=slits(FZ,AX0,AX1,2.2,x=>ah(x)+.2,3.36); C.wall(FZ,AX0,AX1,.05,H1,T,{holes:hs,top}); C.wall(BZf,AX0,AX1,.05,H1,T,{top}); C.wall(BXf,AZ0,AZ1,.05,H1-ADH+AR,T,{}); [FZ,BZf].forEach(F=>{ for(let i=0;i<AN;i++){ const b=AX1-i*aw,y=AH0+i*ADH; F.bar(L,[b,y-.15],[b-aw,y+AR-.15],.36,.42,WT); } F.bb(L,AX0,AX1,1.1,1.4,0,.34,WT); });
    for(let x=AX0+.2;x<AX1;x+=3.36) FZ.bb(L,x-.3,x+.3,0,ah(x+.4)+.1,0,.55,shade(C.TILEB[3],.12)); FZ.bb(L,AX0,AX1,AH0-1.35,AH0-1.0,0,.4,WT); }

  // ---------- small lecture hall: steps up away from the front, foyer on the sunlit end ----------
  { for(let i=0;i<BN;i++){ const zb=BZ1-i*bw, za=zb-bw, h=BH0+i*BDH, F=face('z',za); block(BX0,BX1,za,zb,0,h,m.black); step(F,BX0-.35,BX1+.35,h+.05,bw+.4,i?0:1);
      if(i<BN-1){ glaze(F,BX0+.5,BX1-.5,h+AR+.25,h+BDH-.05,Math.round((BX1-BX0-1)/1.3),1,{warm:.3,fr:0}); F.bb(L,BX0,BX1,h+AR,h+AR+.25,0,.3,WT); } }
    const FZ=face('z',BZ1), FX=face('x',BX1), BXf=flip(face('x',BX0)), BZf=flip(face('z',BZ0)), top=z=>bh(z)+AR*at_(BZ1-z,bw,BN)+.02, H1=BH0+BDH*BN;
    const hs=slits(FZ,BX0,BX1,1.8,()=>BH0+.2,3.475); C.wall(FZ,BX0,BX1,.05,BH0,T,{holes:hs}); for(let x=BX0+.25;x<BX1+.2;x+=3.44) FZ.bb(L,x-.3,x+.3,0,BH0-.1,0,.55,shade(C.TILEB[3],.12)); FZ.bb(L,BX0,BX1,.9,1.2,0,.34,WT);
    const hf=C.koshi(FX,BZ0+1.6,BZ1-1.6,.4,3.8,{warm:.75,step:.6}), hu=C.mado(FX,C.spread(BZ0+.8,BZ1-3,3),[6.4],1.9,1.5,{warm:.3}); C.wall(FX,BZ0,BZ1,.05,H1,T,{holes:[hf,...hu],top}); C.wall(BXf,BZ0,BZ1,.05,H1,T,{top}); C.wall(BZf,BX0,BX1,.05,H1-BDH+AR,T,{}); [FX,BXf].forEach(F=>{ for(let i=0;i<BN;i++){ const b=BZ1-i*bw,y=BH0+i*BDH; F.bar(L,[b,y-.15],[b-bw,y+AR-.15],.36,.42,WT); } });
    C.hisashi(FX,BZ0+.5,BZ1-.5,4.0,2.2,{h:.85,cols:C.KURO,tw:.8,th:.7,posts:5}); lampAt(FX,BZ0+.6,3.6); }

  // ---------- library behind the atrium: tall reading-room windows, flat roof behind a black tiled eave ----------
  { block(LX0,LX1,LZ0,LZ1,0,LH,m.black); const FZ=face('z',LZ1), BZf=flip(face('z',LZ0)); const hs=slits(FZ,LX0,LX1,IR+.3,()=>LH+.2,2.58,1.3), hb=slits(BZf,LX0,LX1,2,()=>LH,2.58,1.2); C.wall(FZ,LX0,LX1,IE,LH,T,{holes:hs}); C.wall(BZf,LX0,LX1,.05,LH,T,{holes:hb}); C.wall(flip(face('x',LX0)),LZ0,LZ1,AH0,LH,T,{});
    const y=C.tileroof({x0:LX0+.5,x1:LX1-.75,z0:LZ0+.3,z1:LZ1,y:LH,h:1.1,run:1.1,over:.7,kind:'skirt',cols:C.KURO,tw:.85,th:.72}).top; C.watertank(1,y,-16.4,{w:3.2,d:2.6,h:2.2,leg:1.5}); C.acroof(6.6,y,-15.6,3,{k:1.5,rows:2}); }

  // ---------- atrium: glass front between dark timber posts, glass ridge roof, roofed timber gate at the door ----------
  { block(IX0,IX1,IZ0,IZ1,0,.3,m.slab); const FX=face('x',IX1), FZ=face('z',IZ1); bx(IX0+.5,IX1-.6,.3,IE-.2,IZ0+.5,IZ1-.5,m.inC); bx(IX0+.5,IX1-1.4,4.6,4.9,IZ0+.5,IZ1-.5,m.slab);
    glaze(FX,IZ0+.2,DOOR[0]-.2,.3,IE-.5,5,4,{warm:.3,fr:0}); glaze(FX,DOOR[1]+.2,IZ1-.2,.3,IE-.5,6,4,{warm:.3,fr:0}); glaze(FX,DOOR[0],DOOR[1],3.4,IE-.5,3,3,{warm:.3,fr:0}); C.shoji(FX,DOOR[0]+.1,DOOR[1]-.1,.2,3.3,{n:4}); glaze(FZ,BX1+.2,IX1-.2,.3,IE-.5,4,4,{warm:.3,fr:0});
    const fins=(F,a,b)=>{ const n=Math.round((b-a)/1.5); for(let i=0;i<=n;i++){ const s=a+(b-a)*i/n; if(F===FX&&s>DOOR[0]+.1&&s<DOOR[1]-.1) continue; F.bb(L,s-.15,s+.15,0,IE-.4,0,.5,P()); } F.bb(L,a,b,4.4,4.75,0,.42,P()); F.bb(L,a-.2,b+.2,IE-.55,IE+.1,0,.6,P()); }; fins(FX,IZ0+.2,IZ1-.2); fins(FZ,BX1+.2,IX1-.2); trim(FX,IZ0,IZ1,IE+.35,.5);
    { const G=[],D=[],span=[IZ0-.3,IRZ,IZ1+.3]; [[span[0],span[1],-1],[span[1],span[2],1]].forEach(([za,zb,sd])=>{ const len=Math.hypot(zb-za,IR-IE), a=Math.atan2(IR-IE,zb-za)*(sd>0?1:-1), rows=Math.round(len/1.3), nx=Math.round((IX1-IX0+.6)/1.3);
        for(let j=0;j<rows;j++) for(let i=0;i<nx;i++){ const t=(j+.5)/rows, z=sd>0?IRZ+t*(zb-za):za+t*(zb-za), y=sd>0?IR-t*(IR-IE):IE+t*(IR-IE); G.push([at(GEO((IX1-IX0+.6)/nx-.12,.1,len/rows-.12),IX0-.3+(i+.5)*(IX1-IX0+.6)/nx,y+.12,z,a,0,0),shade(pick([[92,142,150],[72,120,132],[118,160,164],[132,172,172]].slice(0,R(i,j))),.3)]); }
        D.push(at(GEO(IX1-IX0+.6,.12,len),(IX0+IX1)/2,(IE+IR)/2,(za+zb)/2,a,0,0)); });
      mesh(G,m.pane); add(H.merge(D),m.black); const S=[]; bb(S,IX0-.4,IX1+.4,IR-.05,IR+.35,IRZ-.25,IRZ+.25,shade(C.POST,.1)); for(let x=IX0;x<=IX1;x+=3.2) S.push([bg([x,IE+.1,IZ1+.2],[x,IR+.1,IRZ],.13,.13,4),C.POST],[bg([x,IE+.1,IZ0-.2],[x,IR+.1,IRZ],.13,.13,4),C.POST]); mesh(S);
      function R(i,j){ return (i*7+j*3)%13===0?4:3; } }
    // gable end of the glass roof on the sunlit face
    { const G=[]; const n=6; for(let k=0;k<n;k++){ const z0=IZ0+k*(IRZ-IZ0)/n, z1=IZ0+(k+1)*(IRZ-IZ0)/n, t=IE+(IR-IE)*((z1+z0)/2-IZ0)/(IRZ-IZ0); G.push([at(GEO(.1,t-IE-.2,(z1-z0)-.15),IX1-.1,(IE+t)/2,(z0+z1)/2),[92,142,150]]); } for(let k=0;k<8;k++){ const z0=IRZ+k*(IZ1-IRZ)/8, z1=IRZ+(k+1)*(IZ1-IRZ)/8, t=IR-(IR-IE)*((z1+z0)/2-IRZ)/(IZ1-IRZ); G.push([at(GEO(.1,t-IE-.2,(z1-z0)-.15),IX1-.1,(IE+t)/2,(z0+z1)/2),[92,142,150]]); } mesh(G,m.pane); }
    C.hsign(FX,IRZ,8.75,'大学',{size:2.7,style:'white',d:.85}); C.mon(FX,(DOOR[0]+DOOR[1])/2,5.2,4.0,{d:2.9,cols:C.KURO,doors:0,over:.75}); stairs(FX,DOOR[0]-1,DOOR[1]+1,0,2,.15,.8,C.ISHI[2]); lampAt(FX,DOOR[0]-1.6,3.7); }

  // ---------- clock tower: brown tile shaft, clock stage, white lookout under one tiled roof ----------
  { block(TX0,TX1,TZ0,TZ1,0,TS,m.black); const FX=face('x',TX1), FZ=face('z',TZ1), BXf=flip(face('x',TX0)), BZf=flip(face('z',TZ0)), all=[[FX,TZ0,TZ1,.05],[FZ,TX0,TX1,.05],[BXf,TZ0,TZ1,LH],[BZf,TX0,TX1,.05]];
    all.forEach(([F,a,b,y0],i)=>{ const c=(a+b)/2,q=Math.max(y0,5.8); glaze(F,c-1.1,c+1.1,q,TS-2,2,Math.round((TS-2-q)/2),{warm:.25,fr:0}); C.wall(F,a,b,y0,TS,T,{holes:[[c-1.25,c+1.25,q-.2,TS-1.75],...(i?[]:[[c-1.6,c+1.6,0,4.3]])]}); [c-1.3,c+1.3].forEach(s=>F.bb(L,s-.15,s+.15,q-.2,TS-1.8,0,.42,WT)); for(let y=q+4;y<TS-3;y+=4.2) F.bb(L,c-1.2,c+1.2,y-.35,y+.35,.05,.4,shade(C.TILEB[1],.1)); [q-.35,TS-1.75].forEach(y=>F.bb(L,c-1.6,c+1.6,y-.15,y+.15,0,.5,WT)); });
    [[TX1,TZ1],[TX1,TZ0],[TX0,TZ1]].forEach(([x,z])=>{ for(let y=0;y<TS;y+=TS/12) bb(L,x-.42,x+.42,y+.02,y+TS/12-.03,z-.42,z+.42,shade(C.TILEB[3],.12)); }); { const c=TCZ; C.shoji(FX,c-1.2,c+1.2,.1,3.9,{n:2}); [c-1.45,c+1.45].forEach(s=>FX.bb(L,s-.2,s+.2,0,4.2,0,.4,P())); C.hisashi(FX,c-2.1,c+2.1,4.3,1.5,{cols:C.KURO,tw:.6,th:.52}); }
    block(TX0-.35,TX1+.35,TZ0-.35,TZ1+.35,TS,TS+.6,m.white); trim(face('x',TX1+.35),TZ0-.35,TZ1+.35,TS+.3,.3); trim(face('z',TZ1+.35),TX0-.35,TX1+.35,TS+.3,.3); block(TX0-.05,TX1+.05,TZ0-.05,TZ1+.05,TS+.6,TC,m.black);
    [[face('x',TX1+.1),TZ0,TZ1],[face('z',TZ1+.1),TX0,TX1],[flip(face('x',TX0-.1)),TZ0,TZ1],[flip(face('z',TZ0-.1)),TX0,TX1]].forEach(([F,a,b])=>C.wall(F,a-.1,b+.1,TS+.65,TC,T,{holes:[[(a+b)/2-2.6,(a+b)/2+2.6,TS+.9,TC-.3]]}));
    const clock=(F,c,y,r)=>{ const D=[],K=[]; F.bb(D,c-r-.4,c+r+.4,y-r-.4,y+r+.4,-.05,.15,shade(C.WHT,.05)); mesh(D); const g=new THREE.CylinderGeometry(r+.18,r+.18,.24,28); const gd=new THREE.CylinderGeometry(r,r,.3,28);
      if(F.ax==='x'){ g.rotateZ(PI/2); gd.rotateZ(PI/2); add(g,m.dark,F.p+.2,y,c); add(gd,m.signW,F.p+.28,y,c); } else { g.rotateX(PI/2); gd.rotateX(PI/2); add(g,m.dark,c,y,F.p+.2); add(gd,m.signW,c,y,F.p+.28); }
      for(let i=0;i<12;i++){ const t=i/12*2*PI, l=i%3?.35:.6; F.bb(K,c+Math.sin(t)*(r-.45)-.09,c+Math.sin(t)*(r-.45)+.09,y+Math.cos(t)*(r-.45)-l/2,y+Math.cos(t)*(r-.45)+l/2,.42,.5,[30,32,34]); }
      F.bar(K,[c,y],[c+r*.42,y+r*.5],.18,.52,[30,32,34]); F.bar(K,[c,y],[c-r*.62,y+r*.18],.14,.54,[30,32,34]); mesh(K); };
    const cy0=(TS+.6+TC)/2; clock(face('x',TX1+.1),TCZ,cy0,2.3); clock(face('z',TZ1+.1),TCX,cy0,2.3); clock(flipB(face('x',TX0-.1)),TCZ,cy0,2.3); clock(flipB(face('z',TZ0-.1)),TCX,cy0,2.3);
    { const o={x0:TX0+.55,x1:TX1-.55,z0:TZ0+.55,z1:TZ1-.55}; block(TX0-.3,TX1+.3,TZ0-.3,TZ1+.3,TC,TC+.5,m.white); block(o.x0+.05,o.x1-.05,o.z0+.05,o.z1-.05,TC+.5,TL,m.black); [[face('x',o.x1),o.z0,o.z1],[face('z',o.z1),o.x0,o.x1],[flip(face('x',o.x0)),o.z0,o.z1],[flip(face('z',o.z0)),o.x0,o.x1]].forEach(([F,a,b])=>{ const k=C.shoji(F,a+.7,b-.7,TC+1.2,TC+3.9,{n:4,kick:.1}); C.wall(F,a,b,TC+.5,TL,'plaster',{holes:[k]}); [a+.17,b-.17].forEach(s=>F.bb(L,s-.17,s+.17,TC+.5,TL,0,.34,P())); }); { const S=[],e=.15; [[TX0-e,TZ0-e,TX1+e,TZ0-e],[TX1+e,TZ0-e,TX1+e,TZ1+e],[TX1+e,TZ1+e,TX0-e,TZ1+e],[TX0-e,TZ1+e,TX0-e,TZ0-e]].forEach(([a,b,c,d])=>{ [.95,1.5].forEach(h=>S.push([bg([a,TC+h,b],[c,TC+h,d],.07,.07,4),P()])); for(let i=0;i<6;i++) S.push([bg([a+(c-a)*i/6,TC+.5,b+(d-b)*i/6],[a+(c-a)*i/6,TC+1.5,b+(d-b)*i/6],.07,.07,4),P()]); }); mesh(S); }
      C.tileroof({...o,y:TL,h:4.4,over:1.25,kind:'irimoya',ax:'z',cols:C.KURO,gable:'lattice',band:0,tw:.82,th:.7}); L.push([at(cy(.06,.16,SPIRE-TL-4.6,8),TCX,(SPIRE+TL+4.6)/2,TCZ),[196,200,200]]); [TL+7,TL+9.5].forEach(y=>L.push([at(cy(.3,.3,.18,10),TCX,y,TCZ),[214,216,212]])); add(new THREE.SphereGeometry(.3,10,8),m.lamp,TCX,SPIRE+.15,TCZ); } }

  // ---------- quad: paths and lamp posts ----------
  { const S=[]; const path=(x0,x1,z0,z1)=>{ const nx=Math.max(1,Math.round((x1-x0)/1.5)),nz=Math.max(1,Math.round((z1-z0)/1.5)); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(S,x0+i*(x1-x0)/nx+.03,x0+(i+1)*(x1-x0)/nx-.03,0,.1,z0+j*(z1-z0)/nz+.03,z0+(j+1)*(z1-z0)/nz-.03,shade([190,184,170],.16)); };
    path(IX1+3,19.6,DOOR[0]-.8,DOOR[1]+.8); path(BX1+.2,IX1+3,12.4,14.6); path(14.6,17,DOOR[1]+.8,12.4); path(BX1+.2,14.6,12.4,14.6);
    // low stone edging round the lawns and three lamp posts
    [[14.6,19.6,DOOR[1]+.8],[BX1,14.6,12.2]].forEach(([a,b,z])=>bb(S,a,b,0,.3,z-.15,z+.15,[200,194,180]));
    mesh(S); C.niwaki(17.2,3.6,6.2,{k:1.1}); [[18.8,-7],[18.8,4.6],[11,16.8]].forEach(([x,z])=>{ add(bg([x,0,z],[x,4.4,z],.1,.07,6),m.dark); add(GEO2(.7,.22,.7),m.dark,x,4.5,z); add(GEO2(.5,.1,.5),m.lamp,x,4.36,z); });
    function GEO2(a,b,c){ return GEO(a,b,c); } }

  mesh(L); mesh(Q,m.sign); tufts([[19.6,19.6],[-20,20.2],[19.8,-20.2],[8.4,6.6],[13.6,-11.6]]);
}});
}
