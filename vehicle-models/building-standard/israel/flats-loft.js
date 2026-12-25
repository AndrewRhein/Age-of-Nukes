// Florentin workshop lofts (il-flats-loft), 4 × 4 tiles: the Israeli counterpart of the Warehouse Lofts on the same plan.
// Kept: the long six-storey warehouse with a big window in every bay, steel balconies bolted on, the glass penthouse on the roof deck, the old engine hall
// on the sunlit side as the lobby with its tall windows and name board, the round chimney beside it as the landmark.
// Israeli: a raw grey concrete frame filled with sand render, wide windows of small panes in pale blue-grey steel, the top floor clad in the same steel, roller gates along the street, a barrel
// vault of blue-grey sheets on the hall, a ringed concrete chimney, rows of solar water heaters, the board סדנאות (workshops).
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PI=Math.PI, MX0=-14, MX1=10.2, MZ0=-20.3, MZ1=20.3, G0=5.2, FH=4.2, NF=5, fy=f=>f?G0+(f-1)*FH:0, ME=fy(6);     // warehouse: floor levels (0 = street), roof
const AX1=20, AZ0=-6, AZ1=12, AZC=(AZ0+AZ1)/2, AE=13.4, AR=5.2, AH=(AZ1-AZ0)/2;                                  // engine hall: front, sides, eave, rise of the vault
const CX=16.2, CZ=-11.6, CB=7, CH=46, CRS=[[1.95,19],[1.72,31],[1.5,CH]];                                      // chimney: centre, plinth, top, tiers [radius, top]
const PH0={x0:-10.6,x1:3.4,z0:-14.6,z1:2.6}, PE=ME+4.6;                                                       // penthouse
const main={x0:MX0,x1:MX1,z0:MZ0,z1:MZ1}, hall={x0:MX1,x1:AX1,z0:AZ0,z1:AZ1}, pl={x0:CX-2.5,x1:CX+2.5,z0:CZ-2.5,z1:CZ+2.5};
const CONC=[[190,188,182],[179,177,171],[200,198,192],[170,168,162]], INF=[[232,200,144],[222,188,132],[240,210,158],[212,178,122]], STB=[112,148,170], STD=[82,114,134], CHAR=[[52,48,44],[66,60,54],[42,40,37]];
const vt=(s,k=0)=>AE+(AR-k)*Math.sqrt(Math.max(0,1-((s-AZC)/(AH-k*.4))**2));                                    // height of the vault over the hall
const RF={ main:{kind:'flat',...main,y:ME,over:.28,p:1.0,ax:'z',cols:CONC,cap:[206,202,192]}, pent:{kind:'flat',...PH0,y:PE,over:1.1,p:.4,bh:.26,t:1.8,cols:[[128,158,178],[120,150,170],[136,166,186]],deck:[[150,166,176],[142,158,168],[158,174,184]]} };

const kit=H=>{ const C=IL(H), {flip}=C, {m,bb,bg,mesh,shade,pick,face,glaze,at,cy,GEO,R,THREE,add}=H;
  const FC=[[face('x',MX1),MZ0,MZ1,8],[face('z',MZ1),MX0,MX1,5],[flip(face('x',MX0)),MZ0,MZ1,8],[flip(face('z',MZ0)),MX0,MX1,5]], inHall=(i,s)=>i===0&&s>AZ0-1&&s<AZ1+1;
  // concrete frame of one front with its windows. hf = what still stands, glass 0 = dark openings, fill 0 = frame only, n0..n floors
  const front=(i,{glass=1,n0=0,n=6,hf=()=>99,cols=CONC,inf=INF,fill=1,burnt=0,open=[]}={})=>{ const [f,a,b,k]=FC[i],e=(b-a)/k,L=[],S=[],D=[],far=i>1,up=burnt?[[92,102,108],[78,86,92],[110,122,128]]:C.STEELB.map(q=>C.K(q,.92)),cq=y=>y>=fy(5)-.1?up:cols; for(let j=0;j<=k;j++){ const s=Math.min(b-.45,Math.max(a+.45,a+j*e)),T=Math.min(fy(n),hf(s)+(burnt?R()*1.6:0)); for(let y=0;y<T-.1;y+=FH/2) f.bb(L,s-.45,s+.45,y+.01,Math.min(T,y+FH/2)-.01,0,.5,shade(pick(cq(y)),.1)); }
    for(let q=n0;q<n;q++) for(let j=0;j<k;j++){ const c=a+(j+.5)*e,u=a+j*e+.45,v=a+(j+1)*e-.45,y=fy(q),h=fy(q+1)-y; if(hf(c)<y+1.2||hf(c)>90&&inHall(i,c)&&y<AE-2) continue; const st=hf(c)>=y+h-.4; if(st) for(let r=0;r<2;r++) f.bb(L,u+(v-u)*r/2+.01,u+(v-u)*(r+1)/2-.01,y+h-.62,y+h+.12,0,.42,shade(pick(q===5?up:cols),.09)); if(!fill||open.some(([oq,oj])=>oq===q&&oj===j)) continue;
      const yo=q?y+1.05:y+.1,yt=Math.min(y+h-.75,hf(c)-.2),w0=u+.25,w1=v-.25; if(q) C.wall(f,u,v,y+.12,yo-.06,'sand',{cols:q===5?up:inf,len:1.2,h:.46,rough:burnt?.2:.03}); [[u,w0],[w1,v]].forEach(([p,r])=>f.bb(L,p+.01,r-.01,yo-.05,yt,0,.16,shade(pick(q===5?up:inf),.08)));
      if(!q&&(j+i)%2===0){ f.bx(w0,w1,yo,yt,-.02,.04,m.black); if(!burnt||j%3) for(let r=0;r<11;r++) f.bb(S,w0+.02,w1-.02,yo+(yt-yo)*r/11+.02,yo+(yt-yo)*(r+1)/11-.03,.05,.16,shade(burnt?[88,92,92]:pick(C.STEELB),.08)); f.bb(S,w0-.1,w1+.1,yt-.05,yt+.32,.02,.42,shade(burnt?[70,74,76]:STD,.05)); continue; }
      if(glass&&!burnt) glaze(f,w0+.04,w1-.04,yo+.03,yt-.03,far?3:5,far?2:3,{warm:.13,fr:0}); else f.bx(w0,w1,yo,yt,-.02,.05,m.black); const q2=burnt?[66,68,68]:STB; [w0,(w0+w1)/2,w1].forEach((p,r)=>f.bb(D,p-(r===1?.06:.1),p+(r===1?.06:.1),yo,yt,.02,r===1?.2:.26,q2)); [yo,yo+(yt-yo)*.66,yt].forEach((p,r)=>f.bb(D,w0,w1,p-(r===1?.05:.1),p+(r===1?.05:.1),.02,r===1?.2:.26,q2)); if(q) f.bb(L,w0-.2,w1+.2,yo-.2,yo-.05,0,.4,shade(cols[2],.05)); }
    mesh(L); if(S.length) mesh(S); if(D.length) mesh(D); };
  const cell=(i,j)=>{ const [,a,b,k]=FC[i]; return a+(j+.5)*(b-a)/k; };
  // steel balcony with a grating floor and a barred rail, hung on two rods
  const balcony=(f,s,y,{w=3.7,d=1.55,q=STD,burnt=0}={})=>{ const L=[],a=s-w/2,b=s+w/2,P=C.P3; for(let k=0;k<4;k++) f.bb(L,a+w*k/4+.01,a+w*(k+1)/4-.01,y-.2,y,.1,d,shade(burnt?q:C.STEELB[1],.08)); [[y+1.02,.1],[y+.1,.07]].forEach(([h,t])=>{ f.bb(L,a,b,h,h+t,d-.09,d,q); [a,b].forEach(p=>f.bb(L,p-.05,p+.05,h,h+t,.1,d,q)); }); for(let p=a;p<=b+.01;p+=w/11) f.bb(L,p-.03,p+.03,y,y+1.04,d-.07,d-.02,q); [a,b].forEach(p=>[.55,1.05].forEach(o=>f.bb(L,p-.03,p+.03,y,y+1.04,o-.03,o+.03,q))); if(!burnt) [a+.15,b-.15].forEach(p=>L.push([bg(P(f,p,y+2.5,.45),P(f,p,y,d-.1),.04,.04,4),q])); mesh(L); };
  // barrel vault of steel sheets over the hall, ribs between them. part = share covered, hole = burnt gaps
  const vault=({part=1,cols=C.STEELB,gap=0,ribs=1}={})=>{ const L=[],n=12,k=6,X=(AX1+.5-MX1)/k,P=j=>{ const t=PI*j/n; return [AZC-Math.cos(t)*(AH+.35),AE+Math.sin(t)*(AR+.12)]; }; for(let j=0;j<n;j++){ const [z,y]=P(j),[w,v]=P(j+1),l=Math.hypot(w-z,v-y),an=Math.atan2(v-y,w-z); for(let i=0;i<k;i++){ if(i>=k*part||gap&&(i*5+j*3)%7<gap) continue; L.push([at(GEO(X-.05,.16,l+.05),MX1+(i+.5)*X,(y+v)/2,(z+w)/2,-an,0,0),shade(pick(cols),.12)]); if(ribs) L.push([at(GEO(.12,.32,l+.06),MX1+(i+1)*X,(y+v)/2,(z+w)/2,-an,0,0),shade(C.K(cols[0],.82),.08)]); } if(part<1||gap) for(let i=0;i<=3;i++) C.beam(L,[MX1+.4+i*3,y-.15,z],[MX1+.4+i*3,v-.15,w],.24,.24,shade(gap?[70,64,60]:STB,.1)); } mesh(L); };
  const EW=[AZC,3.2], hx=[[AZC-2.7,AZC+2.7,4.7,AE+2.2],[AZ0+1.4,AZ0+4.4,4.7,11.4],[AZ1-4.4,AZ1-1.4,4.7,11.4],[AZC-2.5,AZC+2.5,0,3.7]], hz=[[MX1+1,MX1+4.3,4.7,11.2],[AX1-4.3,AX1-1,4.7,11.2]];
  const steelwin=(f,[a,b,c,d],nx,ny,{glass=1,q=STB}={})=>{ const L=[]; if(glass) glaze(f,a+.05,b-.05,c+.05,d-.05,nx,ny,{warm:.2,fr:0}); else f.bx(a,b,c,d,-.02,.05,m.black); const ex=Math.max(1,Math.round(nx/3)); for(let i=0;i<=ex;i++){ const s=a+(b-a)*i/ex; f.bb(L,s-.1,s+.1,c,d,.02,.28,q); } for(let j=0;j<=2;j++){ const y=c+(d-c)*j/2; f.bb(L,a-.1,b+.1,y-.1,y+.1,.02,.3,q); } mesh(L); };
  const hallwalls=(o={})=>{ const FX=face('x',AX1),FZ=face('z',AZ1),FN=flip(face('z',AZ0)),L=[],g=o.glass??1; C.solid(hall,0,AE-.05,m.black,-.04); { const k=10; for(let i=0;i<k;i++){ const a=AZ0+AH*2*i/k,b=a+AH*2/k,y=Math.min(vt(a,.4),vt(b,.4)); if(y>AE+.1) H.bx(MX1,AX1-.05,AE-.1,y,a,b,m.black); } }
    C.wall(FX,AZ0,AZ1,.02,AE+AR,'sand',{cols:INF,len:1.3,h:.95,holes:hx,top:s=>vt(s,.1)}); C.wall(FZ,MX1,AX1,.02,AE,'sand',{cols:INF,len:1.3,h:.95,holes:hz}); C.wall(FN,MX1,AX1,.02,AE,'sand',{cols:INF,len:1.3,h:.95}); steelwin(FX,hx[0],6,6,{glass:g}); [1,2].forEach(i=>steelwin(FX,hx[i],3,4,{glass:g})); hz.forEach(q=>steelwin(FZ,q,3,4,{glass:g})); steelwin(FX,hx[3],4,2,{glass:g});
    [AZ0+.4,AZ0+5.3,AZ1-5.3,AZ1-.4].forEach(s=>{ const T=Math.min(AE+1.6,vt(s)-.2); for(let y=0;y<T-.1;y+=2) FX.bb(L,s-.42,s+.42,y+.01,Math.min(T,y+2)-.01,0,.42,shade(pick(CONC),.1)); }); [MX1+.5,(MX1+AX1)/2,AX1-.4].forEach(s=>{ for(let y=0;y<AE-.4;y+=2) FZ.bb(L,s-.42,s+.42,y+.01,Math.min(AE-.3,y+2)-.01,0,.4,shade(pick(CONC),.1)); }); for(let j=0;j<4;j++) FZ.bb(L,MX1+j*(AX1-MX1)/4+.01,MX1+(j+1)*(AX1-MX1)/4-.01,AE-.5,AE+.15,0,.6,shade(pick(CONC),.08));
    { const n=12; for(let j=0;j<n;j++){ const t=PI*j/n,u=PI*(j+1)/n; FX.bar(L,[AZC-Math.cos(t)*(AH-.1),AE+Math.sin(t)*(AR-.1)],[AZC-Math.cos(u)*(AH-.1),AE+Math.sin(u)*(AR-.1)],.62,.5,shade(pick(CONC),.08)); } } mesh(L); };
  // ringed concrete chimney from y0 to y1
  const chimney=(y0,y1,{cols=CONC,done=1,rag=0}={})=>{ let a=y0; const L=[]; CRS.forEach(([r,t],i)=>{ const b=Math.min(y1,t); if(b-a<.4) return; add(cy(r-.06,r-.06,b-a-rag*(b===y1?1:0),16),m.black,CX,(a+b-rag*(b===y1?1:0))/2,CZ); C.roundwall(CX,CZ,r-.08,0,2*PI,a,b,'conc',{cols,len:1.2,h:1.25,top:rag&&b===y1?t=>b-rag*(.5+.5*Math.sin(t*3)):null}); for(let y=a+2.4;y<b-.6-rag;y+=2.9) L.push([at(cy(r+.13,r+.13,.2,20),CX,y,CZ),shade(STD,.05)]); if(b===t) L.push([at(cy(r+.24,r+.24,.42,20),CX,b,CZ),shade(CONC[2],.05)]); a=b; }); mesh(L.length?L:[[at(cy(1,1,.2,8),CX,y0+.2,CZ),STD]]);
    if(done){ const r=CRS[2][0]; add(cy(r+.1,r+.1,1.3,20),m.team,CX,CH-2.6,CZ); const E=[[at(cy(r+.34,r+.2,.7,20),CX,CH+.2,CZ),CONC[2]]]; const yb=Math.max(y0,CB); for(let y=yb+.6;y<CH-.5;y+=.55) E.push([at(GEO(.7,.08,.1),CX+2.2*.707,y,CZ+2.2*.707,0,PI/4,0),STD]); [-.34,.34].forEach(o=>E.push([bg([CX+1.556+o*.707,yb,CZ+1.556-o*.707],[CX+1.556+o*.707,CH+.6,CZ+1.556-o*.707],.05,.05,4),STD])); mesh(E); add(cy(r-.25,r-.25,.1,16),m.black,CX,CH+.58,CZ); } };
  const plinth=(h=CB)=>{ C.box(pl,.02,h,'conc',{cols:CONC,k:.8,core:m.slab}); if(h>=CB){ C.ring(pl,CB,{h:.5,d:.3,q:CONC[2]}); } C.ring(pl,.35,{h:.6,d:.25,q:CONC[3]}); };
  const topple=(fn,p,r,c)=>{ const n=H.root.children.length; fn(); const k=H.root.children.slice(n),g=H.group(...p),g2=H.group(-c[0],-c[1],-c[2],g); k.forEach(o=>g2.add(o)); g.rotation.set(...r); };
  const core=(h=ME,g=0)=>C.solid(main,0,h-.05,m.black,-.05-g);
  return {C,flip,FC,front,cell,balcony,vault,hallwalls,steelwin,chimney,plinth,topple,core}; };

registerBuilding({ id:'il-flats-loft', name:'Florentin Workshop Lofts', role:'Converted concrete workshop with big steel windows · 4 × 4 tiles', dist:114, ty:18, seed:211,

build(H){
  const K=kit(H), {C,FC}=K, {m,face,bb,bg,mesh,shade,pick,glaze,bush,tufts}=H, L=[], Q=[];
  K.core(); [0,1,2,3].forEach(i=>K.front(i)); [0,1,2,3].forEach(i=>{ const [f,a,b]=FC[i]; C.wall(f,a,b,ME-.1,ME+.1,'conc',{cols:CONC}); }); C.ring(main,.3,{h:.6,d:.55,q:CONC[3]});
  [2,3,4,5].forEach(q=>{ [0,4].forEach(j=>K.balcony(FC[1][0],K.cell(1,j),fy(q))); [0,1,2,6,7].forEach(j=>{ if((j+q)%2===0||j===7) K.balcony(FC[0][0],K.cell(0,j),fy(q)); }); if(q>4) [4,5].forEach(j=>K.balcony(FC[0][0],K.cell(0,j),fy(q))); });
  // ---------- roof: water heaters in front, the glass penthouse behind, deck with planters ----------
  { const y=C.seamroof(RF.main).top; [17,12.4,7.6].forEach((z,i)=>C.solar(i===2?-4.6:-2.2,z,y,{n:i===2?5:6,ax:'x',k:1.5})); C.solar(6.8,-9,y,{n:5,k:1.45}); C.coolers(-12.2,-17,y,{n:4,ax:'z',k:1.25}); H.unit(-4,y,-17.6,3.4,1.6,2.8,1); C.aerials(5.4,-17.8,y,{n:2,h:4.4,ax:'x'});
    C.solid(PH0,ME,PE,m.black,-.05); C.glassband(PH0,y,PE-.1,{rows:2,w:1.4,core:0,warm:.26}); { const P=[],S=C.segs(PH0,0,2.8); S.forEach(s=>bb(P,s.a[0]-.12,s.a[0]+.12,ME,PE,s.a[1]-.12,s.a[1]+.12,STB)); [ME+.4,(ME+PE)/2+.1,PE-.2].forEach(h=>C.strip(P,S,h-.09,h+.09,0,.2,STB,{v:.03})); mesh(P); } const t=C.seamroof(RF.pent).top; C.solar(-1.6,-6,t,{n:5,k:1.45}); C.coolers(-7.6,-6,t,{n:4,k:1.2});
    const G=[]; [[8.4,1.8],[8.4,5],[-12.4,2],[-12.4,-3]].forEach(([x,z])=>{ bb(L,x-.55,x+.55,y,y+.7,z-1.4,z+1.4,shade(STB,.08)); bush(G,x,y+.8,z,.5,.6,1.2,7); }); mesh(G,m.leaf); }
  // ---------- engine hall, now the lobby ----------
  { K.hallwalls(); K.vault(); const FX=face('x',AX1); C.brow(FX,AZC-3.3,AZC+3.3,3.85,{d:2.4,h:.3,cols:C.STEELB}); [AZC-3,AZC+3].forEach(s=>L.push([bg([AX1+.4,6.4,s],[AX1+2.3,4.1,s],.05,.05,4),STD])); FX.bb(Q,AZC-1.4,AZC+1.4,3.76,3.84,.6,1.6,[255,226,160]); H.stairs(FX,AZC-2.6,AZC+2.6,0,2,.14,.45,C.JERP[1]); C.hsign(FX,AZC,AE+1.0,'סדנאות',{size:1.75,pad:.55}); [MX1+2.6,AX1-2.6].forEach((x,i)=>face('z',AZ1).bb(L,x-.2,x+.2,12.0,12.3,.1,.9,STD)); }
  K.plinth(); K.chimney(CB,CH); mesh(L); mesh(Q,m.sign); tufts([[20.6,-7.2],[11,19.6],[20.6,13.2],[-13,21],[19.4,-14.6]]);
},

// 1: slabs, the first concrete columns with starter bars, chimney plinth begun, blocks, bars and steel windows on site
build1(H){
  const K=kit(H), {C}=K, {m,bb,mesh,shade,pick,siteboard}=H, L=[]; [main,hall].forEach(o=>{ C.solid(o,0,.45,m.slab,.05); C.paving(L,o,.45,.55,{t:2.6,cols:C.BETON}); }); C.cframe({x0:MX0+.5,x1:MX1-.5,z0:MZ0+.5,z1:MZ1-.5},[G0],{y0:.5,nx:5,nz:8,upto:.72,w:.8}); K.plinth(3.4); C.cframe({x0:MX1+.6,x1:AX1-.5,z0:AZ0+.5,z1:AZ1-.5},[4],{y0:.4,nx:2,nz:3,upto:.45,w:.7});
  for(let k=0;k<3;k++) for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(L,-8+i*1.25,-6.85+i*1.25,.55+k*.55,1.07+k*.55,2+j*1.3,3.2+j*1.3,shade(pick(INF),.12)); for(let k=0;k<3;k++) for(let i=0;i<8;i++) bb(L,-2+i*.28,-1.88+i*.28,.7+k*.2,.84+k*.2,-12,-3,shade(C.REBAR,.3)); for(let k=0;k<4;k++) bb(L,13.4+k*.35,13.55+k*.35,.55,3.4,2,6.4,shade(STB,.1)); mesh(L); siteboard(20,-16,0);
},
// 2: the concrete frame floor by floor, sand walls and window frames climbing the street end, steel ribs of the vault, chimney half up, crane
build2(H){
  const K=kit(H), {C}=K, {m,bb,bg,mesh,shade,pick,siteboard,scaffold,lattice,add,cy,face}=H; C.cframe({x0:MX0+.5,x1:MX1-.5,z0:MZ0+.5,z1:MZ1-.5},[1,2,3,4,5,6].map(fy),{y0:0,nx:5,nz:8,w:.85}); C.solid(main,0,fy(2)-.4,m.black,-1); K.front(1,{glass:0,n:3}); K.front(0,{glass:0,n:2});
  C.cframe({x0:MX1+.6,x1:AX1-.5,z0:AZ0+.5,z1:AZ1-.5},[6.6,AE],{y0:0,nx:2,nz:3,w:.7,slabs:0,props:0}); K.vault({part:0}); C.solid(hall,0,.4,m.slab); K.plinth(); K.chimney(CB,28,{done:0}); { const L=[]; for(let i=0;i<12;i++){ const a=i/12*2*PI; bb(L,CX+Math.cos(a)*2.3-.4,CX+Math.cos(a)*2.3+.4,26.6,26.74,CZ+Math.sin(a)*2.3-.4,CZ+Math.sin(a)*2.3+.4,[196,150,92]); bb(L,CX+Math.cos(a)*2.6-.04,CX+Math.cos(a)*2.6+.04,26.7,27.8,CZ+Math.sin(a)*2.6-.04,CZ+Math.sin(a)*2.6+.04,H.YEL); } mesh(L); }
  { const A=[],X=-2,Z=-3,t=ME+12,Y=[222,160,38]; lattice(A,[X,0,Z],[X,t,Z],[1,0,0],[0,0,1],.85,Y,.13); lattice(A,[X,t+1,Z-5.6],[X,t+1,Z+18],[1,0,0],[0,1,0],.62,Y,.11); bb(A,X-1,X+1,t-.6,t+1.4,Z-5.8,Z-3.6,[186,184,178]); bb(A,X+.7,X+2.2,t-1.8,t+.2,Z-.8,Z+.8,Y); [Z+16,Z-5].forEach(q=>A.push([bg([X,t+5.2,Z],[X,t+1.6,q],.07,.07,4),[60,54,44]])); [-.7,.7].forEach(o=>A.push([bg([X,t+1.6,Z+o],[X,t+5.2,Z],.14,.14,4),Y])); A.push([bg([X,t+.4,Z+13],[X,ME+4.6,Z+13],.06,.06,4),[40,40,40]]); [0,1,2].forEach(i=>bb(A,X-2,X+2,ME+2,ME+4.6,Z+12.6+i*.3,Z+12.75+i*.3,shade(STB,.1))); mesh(A); add(cy(.24,.24,.6,8),m.team,X,t+5.5,Z); }
  scaffold(FCz(K),MX0+.3,MX1-.3,fy(4),.7); siteboard(20,-16,0);
},
// 3: every bay filled, windows still dark, the top floor open, half the vault sheeted, chimney without its band, frame of the penthouse
build3(H){
  const K=kit(H), {C,FC}=K, {m,mesh,siteboard,scaffold}=H; K.core(fy(5)); C.solid(main,fy(5),ME-.3,m.black,-1.6); [0,1,2,3].forEach(i=>{ K.front(i,{glass:0,n:i===1?6:5}); K.front(i,{glass:0,n0:5,n:6,fill:0}); }); C.ring(main,.3,{h:.6,d:.55,q:CONC[3]}); C.roofframe({...RF.main,part:.6,prop:3});
  C.cframe({x0:PH0.x0,x1:PH0.x1,z0:PH0.z0,z1:PH0.z1},[PE],{y0:ME+.1,nx:3,nz:4,w:.36,slabs:0,props:0}); [2,3].forEach(q=>[0,4].forEach(j=>K.balcony(FC[1][0],K.cell(1,j),fy(q)))); K.hallwalls({glass:0}); K.vault({part:.5}); K.plinth(); K.chimney(CB,CH-3,{done:0}); scaffold(FC[0][0],MZ0+.3,AZ0-.6,ME-1,.7); siteboard(20.4,-16,0);
},

// hit: roof and penthouse gone, the grey frame standing up bare over ragged sand walls, vault burst, the chimney snapped and lying over the roof
destroyed1(H){
  const K=kit(H), {C,FC}=K, {m,bb,mesh,shade,pick,face,rubble,scorch,trim,at,GEO,J}=H, L=[], CS=C.soot(CONC).concat(CONC.map(q=>C.K(q,.78))), IS=C.soot(INF).concat(INF.map(q=>C.K(q,.74))), HP={cols:[...CS,...IS,[60,54,50]]};
  scorch(MX0,20,MZ0,MZ1); C.solid(main,0,fy(1)+1,m.dark,-1.2); const hf=[s=>s<-8?21-Math.abs(s+15)*.5:s<8?12.5+Math.sin(s)*1.5:18.5+Math.sin(s*.9)*2,s=>s<-3?23.6+Math.sin(s*1.2):15-(s+3)*.35,s=>21-Math.abs(s-6)*.35,s=>22-Math.abs(s+4)*.3]; [0,1,2,3].forEach(i=>K.front(i,{glass:0,burnt:1,hf:hf[i],cols:CS,inf:IS})); [0,1,2,3].forEach(i=>{ const [f,a,b]=FC[i]; f.bx(a+.5,b-.5,0,9,-1,-.6,m.dark); });
  [2,3,4,5].forEach(q=>C.paving(L,{x0:MX0+.8,x1:MX1-.8,z0:MZ0+.8,z1:MZ1-.8},fy(q)-.5,fy(q)-.15,{t:2.5,cols:C.soot(C.BETON),v:.2,tilt:.06,on:(u,v)=>(v>.62&&u<.6||v<.34)&&q<5+(v>.6?1:0)?Math.sin(u*8+q)+Math.cos(v*17+q)>-1:q<3&&Math.sin(u*9)+Math.cos(v*12)>-.4})); [[.2,.85],[.45,.85],[.2,.66],[.3,.12],[.7,.1],[.7,.3]].forEach(([u,v],i)=>{ const x=MX0+u*24,z=MZ0+v*40; bb(L,x-.4,x+.4,.4,i<3?21:17,z-.4,z+.4,shade(pick(C.BLOCK),.12)); });
  [[1,0,2],[1,0,3],[0,7,2],[0,1,2],[0,0,3]].forEach(([i,j,q])=>K.balcony(FC[i][0],K.cell(i,j),fy(q),{q:[64,66,66],burnt:1})); C.solar(-7,15,fy(5)-.25,{n:3,k:1.5,ax:'x',burnt:1});
  // hall: gable wall with its window, torn sheets on bent ribs
  { const FX=face('x',AX1),FZ=face('z',AZ1); C.solid(hall,0,2,m.dark,-.6); C.brokenwall(FX,AZ0,AZ1,s=>s<0?9+s*.2:Math.min(vt(s,.4),17-Math.max(0,s-5)*1.1),{kind:INF,cols:IS,t:.6,holes:[[AZC-2.7,AZC+2.7,4.7,15],[AZ0+1.4,AZ0+4.4,4.7,11.4],[AZ1-4.4,AZ1-1.4,4.7,11.4],[AZC-2.5,AZC+2.5,0,3.7]]}); C.brokenwall(FZ,MX1,AX1,s=>12-Math.abs(s-13)*.5,{kind:INF,cols:IS,t:.6,holes:[[MX1+1,MX1+4.3,4.7,11.2],[AX1-4.3,AX1-1,4.7,11.2]]}); C.brokenwall(K.flip(face('z',AZ0)),MX1,AX1,s=>10,{kind:INF,cols:IS,t:.6}); K.vault({gap:5,cols:[[104,112,116],[90,96,100],[118,126,130]],ribs:0}); [AZC-2.6,AZC+2.6].forEach(s=>FX.bb(L,s-.12,s+.12,4.7,12.6,.02,.28,[74,80,84])); [6.6,9.2].forEach(y=>FX.bb(L,AZC-2.6,AZC+2.6,y-.1,y+.1,.02,.28,[74,80,84])); }
  K.plinth(); K.chimney(CB,17.5,{done:0,rag:2,cols:CS}); K.topple(()=>K.chimney(31.2,CH,{cols:CS}),[-1.5,ME-5.4,-6.4],[.1,-.42,PI/2-.1],[CX,38,CZ]);
  mesh(L); trim(FC[1][0],MX0+.6,MX0+5.2,20.4,.55); rubble(MX0+.6,MX1-.6,MZ0+.6,MZ1-.6,8,270,{ember:.09,...HP}); rubble(MX1,AX1-.6,AZ0+.6,AZ1-.6,4,100,{ember:.08,...HP});
},

// low heap of sand and grey concrete, stumps of the frame, the chimney's foot and a ringed length of its shaft
destroyed2(H){
  const K=kit(H), {C,FC}=K, {m,bb,mesh,shade,pick,face,rubble,scorch}=H, L=[], CS=C.soot(CONC).concat(CONC.map(q=>C.K(q,.82))), IS=C.soot(INF).concat(INF.map(q=>C.K(q,.78))), HP={cols:[...CS,...IS,...IS]};
  scorch(MX0,20,MZ0,MZ1); [0,1,2,3].forEach(i=>{ const [f,a,b,k]=FC[i]; C.brokenwall(f,a,b,s=>(i>1?3.6:1.8)+Math.sin(s*.8+i)*.9,{kind:INF,cols:IS,t:.6}); for(let j=0;j<=k;j++){ const s=Math.min(b-.45,Math.max(a+.45,a+j*(b-a)/k)),h=2.2+(j*7+i*3)%5*.7; f.bb(L,s-.45,s+.45,0,h,-.3,.5,shade(pick(CS),.1)); f.bb(L,s-.1,s-.03,h,h+.9,0,.07,C.REBAR); } });
  C.brokenwall(face('x',AX1),AZ0,AZ1,s=>2.4+Math.abs(Math.sin(s*.6))*1.6,{kind:INF,cols:IS,t:.6}); C.brokenwall(face('z',AZ1),MX1,AX1,s=>2,{kind:INF,cols:IS,t:.6}); K.plinth(5.2); K.chimney(5.2,7.6,{done:0,rag:1.6,cols:CS}); K.topple(()=>K.chimney(20,30,{done:0,cols:CS}),[2.4,5.0,6],[.05,.5,PI/2-.12],[CX,25,CZ]);
  mesh(L); rubble(MX0+.4,MX1-.4,MZ0+.4,MZ1-.4,6.4,330,HP); rubble(MX1,AX1-.4,AZ0+.4,AZ1-.4,3.2,120,HP);
}});
const FCz=K=>K.FC[1][0];
}
