// Russian department store (ru-shop-mall), 4 × 4 tiles: the counterpart of the Shopping Mall on the same plan.
// Kept: the big store at the back and the one on the sunny corner, the glass-vaulted arcade between them, the row of small shops on the
// shaded side, the round entrance hall under a glass dome, the tall sign on two legs with a trade board and a picture panel.
// Russian: an old Moscow trading arcade, УНИВЕРМАГ. Pale stone fronts with tiers of round arches and white half-columns, long glass
// barrel roofs over all three halls, square corner turrets with dark green tent roofs and vanes, red roof letters, a street clock.
{
const A1={x0:-28,x1:-14,z0:-18,z1:16,h:18.6};                 // back store
const A2={x0:-9,x1:12,z0:-26,z1:-7,h:15.4};                   // sunny-corner store
const CC={x0:-14,x1:12,z0:-7,z1:7,h:11.2,vr:3.8};             // arcade and its glass vault
const SW={x0:-14,x1:3.4,z0:7,z1:16,h:8.2};                    // small shops on the shaded side
const RX=13.6, RZ=0, RR=6.0, RH=19.6, RD=6.2, RS=33.0;        // round hall: centre, radius, eave, dome rise, top of the vane
const PX=9.8, PZ=12.0, PH=20.6;                               // sign on legs
const RB=12, RF1=[[1.2,5.8],[6.9,11.1],[12.1,16.1]];           // round hall: bays, and sill and crown of its three tiers of arches
const V1={ax:'z',a0:-15.4,a1:13.4,c:-21,hw:4.4,E:20.0,r:3.3}, V2={ax:'x',a0:-6.6,a1:9.2,c:-16.5,hw:6.2,E:16.7,r:3.7}, V0={ax:'x',a0:CC.x0,a1:CC.x1-.5,c:0,hw:CC.z1-1.4,E:CC.h,r:CC.vr};   // glass barrel roofs
const TUR=[[A1.x0+1.5,A1.z1-1.5,22.4,5.2],[A1.x1-1.5,A1.z1-1.5,22.4,5.2],[A2.x1-1.5,A2.z0+1.5,19.4,4.8],[A2.x1-1.5,A2.z1-1.5,19.4,4.8],[A1.x0+1.5,A1.z0+1.5,22.4,5.2]], TW=1.85;   // corner turrets: x, z, wall top, roof height; half width
const STN=[[222,212,190],[213,203,180],[229,220,200],[204,194,171]], ROOF=[[50,86,72],[44,77,64],[58,96,81],[38,68,57],[54,90,76]], GRAN=[[126,118,112],[116,109,104],[136,128,122]], WHT=[240,236,224];
const RED=[212,42,32], GOLDQ=[226,180,84], IRON=[46,62,56], BOARD=[[126,34,34],[34,84,70],[36,66,104]], SHOP=['ДУХИ','ШУБЫ','ОБУВЬ'];
const GLS=[[128,178,184],[146,192,196],[114,164,172]], RIB=[226,230,228];
const RL=2*Math.PI*RR, ring=s=>{ const a=s/RR; return [RX+Math.cos(a)*RR,RZ+Math.sin(a)*RR,Math.cos(a),Math.sin(a)]; };
const roofs={ a:{x0:A1.x0,x1:A1.x1,z0:A1.z0,z1:A1.z1,y:A1.h,h:1.4,run:1.6,over:.35,kind:'skirt',cols:ROOF,snow:0,th:1.8,s:.8}, b:{x0:A2.x0,x1:A2.x1,z0:A2.z0,z1:A2.z1,y:A2.h,h:1.3,run:1.5,over:.35,kind:'skirt',cols:ROOF,snow:0,th:1.8,s:.8}, s:{x0:SW.x0,x1:SW.x1,z0:SW.z0-.6,z1:SW.z1,y:SW.h,h:1.5,run:2.0,over:.35,kind:'skirt',cols:ROOF,snow:0,th:2.4,s:.8} };
const troof=([x,z,y,h],dy=0)=>({kind:'tent',x,z,r:TW*Math.SQRT2,n:4,y:y+dy,h,cols:ROOF,finial:'flag',tw:.62,th:1.4,over:.6,s:.6,snow:0,band:0});

const tools=H=>{ const {m,R,PI,THREE,bb,bg,at,cy,GEO,add,shade,pick,mesh,face,block,bx,glaze,trim,unit}=H, C=RU(H), L=[],Q=[], fl=C.flip;
  const flush=()=>{ if(L.length) mesh(L); if(Q.length) mesh(Q,m.sign); L.length=Q.length=0; };
  const stone=(F,a,b,c,d,o={})=>C.wall(F,a+.02,b-.02,c,d,'pale',{cols:STN,tw:1.6,th:.95,...o}), base=(F,a,b,h=1.0,o={})=>C.rustic(F,a,b,0,h,{cols:GRAN,h:.5,len:1.5,d1:.3,...o});
  // pieces lapped round the drum of the entrance hall
  const band=(y0,y1,{tw=.5,th,cols=STN,d=.3,o=0,skip=null,mt=m.any,v=.12,k=1}={})=>{ const G=[],n=Math.round(RL/tw),w=RL/n,rows=Math.max(1,Math.round((y1-y0)/(th||y1-y0))),h=(y1-y0)/rows; for(let j=0;j<rows;j++) for(let i=0;i<n;i++){ const s=(i+.5)*w; if(skip&&skip(s,y0+(j+.5)*h)) continue; const P=ring(s),t=s/RR,dd=d+(R()-.5)*.03; G.push([at(GEO(dd,h-.05,w+(o+d)*w/RR-.04),P[0]+P[2]*(o+dd/2),y0+(j+.5)*h,P[1]+P[3]*(o+dd/2),0,-t,0),C.K(shade(pick(cols),v),k)]); } if(G.length) mesh(mt===m.team?G.map(e=>e[0]):G,mt); };
  // a glass barrel roof: ribs, panes, white rails, glazed ends
  const barrel=(V,{panes=1,part=1,ends=[1,1],rib=null,drop=0}={})=>{ const {ax,a0,a1,c,hw,E,r}=V,n=12,nb=Math.round((a1-a0)/2.1),w=(a1-a0)/nb,P=[],G=[],q=()=>rib?shade(pick(rib),.15):RIB, pt=(a,y,z)=>ax==='x'?[a,y,z]:[z,y,a]; for(let i=0;i<=n;i++){ const t=PI*i/n; P.push([c-Math.cos(t)*hw,E-drop+Math.sin(t)*r]); }
    for(let k=0;k<=nb;k++) for(let i=0;i<n;i++) L.push([bg(pt(a0+k*w,P[i][1],P[i][0]),pt(a0+k*w,P[i+1][1],P[i+1][0]),.12,.12,4),q()]);
    if(panes) for(let k=0;k<Math.round(nb*part);k++) for(let i=0;i<n;i++){ const [z0,y0]=P[i],[z1,y1]=P[i+1],l=Math.hypot(z1-z0,y1-y0),an=Math.atan2(y1-y0,z1-z0); for(let j=0;j<2;j++){ const p=pt(a0+(k+.25+j*.5)*w,(y0+y1)/2,(z0+z1)/2); G.push([ax==='x'?at(GEO(w/2-.12,.08,l-.1),...p,-an,0,0):at(GEO(l-.1,.08,w/2-.12),...p,0,0,an),shade(pick(R()<.12?[[190,214,210]]:GLS),.14)]); } }
    if(panes) ends.forEach((on,e)=>{ if(!on||e===1&&part<1) return; const F0=face(ax,e?a1:a0),F=e?F0:fl(F0),nn=10; for(let i=0;i<nn;i++){ const s0=c-hw+2*hw*i/nn,s1=s0+2*hw/nn,y=E+r*Math.sqrt(Math.max(0,1-((Math.abs((s0+s1)/2-c)+hw/nn*.7)/hw)**2)); if(y-E<.25) continue; F.bx(s0,s1,E,y,-.3,-.05,m.black); F.bb(G,s0+.06,s1-.06,E+.1,y-.05,-.05,.03,shade(pick(R()<.25?H.WARM:GLS),.14)); F.bb(L,s0-.05,s0+.05,E,y,-.02,.14,RIB); } F.bb(L,c-hw-.2,c+hw+.2,E-.1,E+.25,-.1,.25,WHT); });
    if(G.length) mesh(G,m.pane); [P[0],P[n]].forEach(([z,y])=>{ for(let k=0;k<nb;k++){ const p=pt(a0+(k+.5)*w,y+.05,z); L.push([ax==='x'?at(GEO(w-.03,.34,.42),...p):at(GEO(.42,.34,w-.03),...p),rib?q():shade(WHT,.06)]); } }); for(let k=0;k<nb;k++){ const p=pt(a0+(k+.5)*w,P[6][1]+.14,c); L.push([ax==='x'?at(GEO(w-.03,.24,.6),...p):at(GEO(.6,.24,w-.03),...p),rib?q():shade(ROOF[2],.1)]); } };
  // a tier of arches with half-columns between them
  const tier=(F,S,w,y,h,{glass=1,warm=.14,k=1}={})=>C.archwins(F,S.map(s=>[s,y]),w,h,{cols:k<1?C.burn(STN):STN,ring:[C.K(WHT,k)],rw:.34,rd:.36,nx:w>2.6?3:2,q:IRON,warm,glass});
  const cols=(F,S,y0,y1,w=.62)=>C.pilasters(F,S,y0,y1,{w,d:.42});
  const turrets=({upto=1,roof=1,only=null}={})=>TUR.forEach(([x,z,y,h],i)=>{ if(only&&!only.includes(i)) return; const b=i<2||i===4?A1.h:A2.h; block(x-TW,x+TW,z-TW,z+TW,0,y,m.slab); [face('x',x+TW),face('z',z+TW),fl(face('x',x-TW)),fl(face('z',z-TW))].forEach((F,j)=>{ const c=j%2?x:z; base(F,c-TW,c+TW,1.2); stone(F,c-TW,c+TW,1.2,y,{tw:1.2,holes:[[c-.75,c+.75,y-3.3,y-1.1]]}); C.archwins(F,[[c,y-3.3]],1.4,2.2,{cols:STN,ring:[WHT],rw:.22,rd:.26,nx:2,ny:1,q:IRON}); if(j<2) C.windows(F,[[c,b*.62],[c,b*.3]],1.1,2.2,{style:'plain',ny:2}); C.stringcourse(F,c-TW-.1,c+TW+.1,b-.2,{h:.5,d:.4}); C.stringcourse(F,c-TW-.15,c+TW+.15,y-.25,{h:.55,d:.42}); }); if(roof) C.seamroof(troof(TUR[i])); });

  // back store
  const store1=({upto=1,art=1,roof=1}={})=>{ const h=A1.h, Z=face('z',A1.z1),X=face('x',A1.x1),N=fl(face('z',A1.z0)),B=fl(face('x',A1.x0)), lo=[-24.4,-21,-17.6], sx=C.spread(A1.z1-9-3.2+.0,A1.z1-3.4,2); block(A1.x0,A1.x1,A1.z0,A1.z1,0,h,m.slab);
    const S=lo,Up=S.map(s=>[s,10.0]),Lo=S.map(s=>[s,.6]); base(Z,A1.x0,A1.x1,1,{holes:C.archholes(Lo,2.3,6)}); stone(Z,A1.x0,A1.x1,1,h,{holes:[...C.archholes(Lo,2.3,6),...C.archholes(Up,2.3,5.8)]}); tier(Z,S,2.3,.6,6,{warm:art?.4:0,glass:art}); tier(Z,S,2.3,10,5.8,{glass:art}); cols(Z,[-22.7,-19.3],1,7.4,.5); cols(Z,[-22.7,-19.3],9.4,17.2,.5);
    const s2=[-15,-10.8,-1.5,4.6,9.4]; stone(X,A1.z0,A1.z1,.05,h,{holes:C.archholes([[9.6,11.4],[-9.4,11.4],[-13.6,11.4]],2.2,5)}); C.archwins(X,[[9.6,11.4],[-9.4,11.4],[-13.6,11.4]],2.2,5,{cols:STN,ring:[WHT],rw:.34,rd:.34,nx:2,q:IRON,glass:art});
    const nb=C.spread(A1.x0+3.6,A1.x1-.4,3).map(s=>[s,10.5]), bb2=[-11.4,-6.4,-1.4,3.6,8.6].flatMap(s=>[[s,10.5]]); [[N,A1.x0,A1.x1,nb,[]],[B,A1.z0,A1.z1,bb2,[[-3.6,2.4,0,4.6]]]].forEach(([F,a,b,P,dh])=>{ base(F,a,b,1,{holes:dh}); stone(F,a,b,1,h,{holes:[...C.archholes(P,2.2,5),...dh]}); C.archwins(F,P,2.2,5,{cols:STN,ring:[WHT],rw:.3,rd:.3,nx:2,q:IRON,glass:art}); C.stringcourse(F,a,b,8.6,{h:.45,d:.36}); }); H.bigdoor(B,-3,1.8,4.6,[92,116,104]);
    [[Z,A1.x0,A1.x1],[X,A1.z0,A1.z1],[N,A1.x0,A1.x1],[B,A1.z0,A1.z1]].forEach(([F,a,b])=>C.cornice(F,a,b,h,{h:1.1,d:.55,bs:1.3})); C.stringcourse(Z,A1.x0,A1.x1,9.1,{h:.5,d:.45});
    if(art){ C.hsign(Z,-21,7.95,'ПОДАРКИ',{size:1.02,bg:BOARD[0],q:GOLDQ,frame:WHT}); for(let i=0;i<7;i++) Z.bb(L,-25.6+i*1.32,-24.32+i*1.32,6.35,6.6,.2,1.9,shade(ROOF[1],.1)); }
    if(roof){ const t=roofTop(roofs.a,V1); if(art) C.roofsign(face('x',A1.x1-1.3),-.6,t.top-.1,'УНИВЕРМАГ',{size:2.6,q:RED,back:0,foot:.45}); } };
  const roofTop=(o,V,k={})=>{ const r=C.seamroof(o); const G=[]; for(let x=r.x0+.2;x<r.x1-.5;x+=1.5) for(let z=r.z0+.2;z<r.z1-.5;z+=1.5) G.push([at(GEO(Math.min(1.44,r.x1-x),.1,Math.min(1.44,r.z1-z)),x+.72,r.top+.05,z+.72),shade(pick([[104,110,108],[94,100,99],[112,118,116]]),.1)]); mesh(G); if(V) barrel(V,k); return r; };
  // sunny-corner store
  const store2=({art=1,roof=1,part=1}={})=>{ const h=A2.h, X=face('x',A2.x1),Z=face('z',A2.z1),N=fl(face('z',A2.z0)),B=fl(face('x',A2.x0)), S=[-20.7,-17.9,-15.1,-12.3], a=A2.z0,b=A2.z1; block(A2.x0,A2.x1,a,b,0,h,m.slab); const lo=S.map(s=>[s,.6]),up=S.map(s=>[s,8.2]);
    base(X,a,b,1,{holes:C.archholes(lo,2.0,5.6)}); stone(X,a,b,1,h,{holes:[...C.archholes(lo,2.0,5.6),...C.archholes(up,2.0,5.2)]}); tier(X,S,2.0,.6,5.6,{warm:art?.4:0,glass:art}); tier(X,S,2.0,8.2,5.2,{glass:art}); cols(X,[-22.1,-19.3,-16.5,-13.7,-10.9],1,14.2,.5); C.stringcourse(X,a,b,7.2,{h:.55,d:.4});
    const nn=[-6,-1.6,2.8,7.0].map(s=>[s,8.2]), bn=[-21,-16.5,-12].map(s=>[s,8.2]), dh=[[-3,1.4,0,4.4]]; base(N,A2.x0,A2.x1,1,{holes:dh}); stone(N,A2.x0,A2.x1,1,h,{holes:[...C.archholes(nn,2.1,4.8),...dh]}); C.archwins(N,nn,2.1,4.8,{cols:STN,ring:[WHT],rw:.3,rd:.3,nx:2,q:IRON,glass:art}); H.bigdoor(N,-2.6,1,4.4,[92,116,104]); C.stringcourse(N,A2.x0,A2.x1,7.2,{h:.45,d:.36});
    base(B,a,b,1); stone(B,a,b,1,h,{holes:C.archholes(bn,2.1,4.8)}); C.archwins(B,bn,2.1,4.8,{cols:STN,ring:[WHT],rw:.3,rd:.3,nx:2,q:IRON,glass:art}); stone(Z,A2.x0,A2.x1,CC.h-.5,h); [[X,a,b],[N,A2.x0,A2.x1],[Z,A2.x0,A2.x1],[B,a,b]].forEach(([F,p,q])=>C.cornice(F,p,q,h,{h:1.0,d:.5,bs:1.3}));
    if(art) for(let i=0;i<8;i++) for(let j=0;j<2;j++) X.bb(L,-22+i*1.38+.02,-22+(i+1)*1.38-.02,6.25-j*.16,6.5-j*.16,.2+j*.9,1.1+j*.9,shade(ROOF[(i+j)%3],.1));
    if(roof){ roofTop(roofs.b,V2,{part,ends:[1,1]}); } };
  // arcade and the row of small shops
  const arcade=({art=1,part=1,roof=1}={})=>{ block(CC.x0,CC.x1,CC.z0,CC.z1,0,CC.h,m.slab); const N=fl(face('z',CC.z0)),S=face('z',CC.z1); stone(N,CC.x0,A2.x0,.05,CC.h); stone(S,CC.x0,CC.x1,SW.h-.2,CC.h); stone(S,SW.x1,CC.x1,.05,SW.h-.2,{holes:C.archholes([[5.4,1.2]],1.9,5.4)}); C.archwins(S,[[5.4,1.2]],1.9,5.4,{cols:STN,ring:[WHT],rw:.3,rd:.3,nx:2,q:IRON,glass:art}); [N,S].forEach(F=>C.cornice(F,CC.x0,CC.x1,CC.h,{h:.8,d:.4,bs:1.3})); bx(CC.x0,CC.x1,CC.h-.2,CC.h+.1,CC.z0,CC.z1,m.deck); if(roof) barrel(V0,{part,ends:[0,0]});
    const Z=face('z',SW.z1),X=face('x',SW.x1),n=3,w=(SW.x1-SW.x0)/n,P=[0,1,2].map(i=>[SW.x0+(i+.5)*w,.4]); block(SW.x0,SW.x1,SW.z0,SW.z1,0,SW.h,m.slab); base(Z,SW.x0,SW.x1,.8,{holes:C.archholes(P,3.9,4.5)}); stone(Z,SW.x0,SW.x1,.8,SW.h,{tw:1.3,holes:C.archholes(P,3.9,4.5)}); C.archwins(Z,P,3.9,4.5,{rise:1.3,cols:STN,ring:[WHT],rw:.36,rd:.4,nx:4,ny:2,q:IRON,warm:.42,glass:art,sill:0}); C.pilasters(Z,[SW.x0+.35,SW.x0+w,SW.x0+2*w,SW.x1-.35],0,SW.h-.8,{w:.6,d:.5}); if(art) P.forEach(([s],i)=>C.hsign(Z,s,6.2,SHOP[i],{size:.86,bg:BOARD[i],q:GOLDQ,frame:null,pad:.45}));
    base(X,SW.z0,SW.z1,.8,{holes:[[10.4,13,0,4.4]]}); stone(X,SW.z0,SW.z1,.8,SW.h,{tw:1.3,holes:[[10.4,13,0,4.4]]}); C.archwins(X,[[11.7,.1]],2.5,4.3,{cols:STN,ring:[WHT],rw:.34,rd:.36,nx:2,q:IRON,warm:.5,glass:art,sill:0}); [[Z,SW.x0,SW.x1],[X,SW.z0,SW.z1]].forEach(([F,a,b])=>C.cornice(F,a,b,SW.h,{h:.8,d:.45,bs:1.2}));
    if(roof){ const r=roofTop(roofs.s); [-9,-2.2].forEach(x=>{ block(x-1.5,x+1.5,10.2,12.4,r.top,r.top+.6,m.slab); const G=[]; for(let i=0;i<4;i++) for(let j=0;j<2;j++) G.push([at(GEO(.68,.1,1.2),x-1.1+i*.74,r.top+.82,10.75+j*1.1,j?.42:-.42,0,0),shade(pick(GLS),.12)]); mesh(G,m.pane); }); } };
  // round entrance hall: three tiers of arches, white half-columns, glass dome, green lantern
  const bay=RL/RB, inArch=(s,y,g=0)=>{ const c=((s%bay)+bay)%bay-bay/2, w=bay*.34+g; return RF1.some(([a,b])=>{ if(y<a-g||y>b+g) return false; const r=b-w; return Math.abs(c)<w&&(y<r||Math.hypot(c,y-r)<w+g*.3); }); };
  const hall=({glass=1,dome=1,domeGlass=1,top=1,entry=1}={})=>{ add(cy(RR-.12,RR-.12,RH-.1,36),m.black,RX,(RH-.1)/2,RZ); band(0,1.0,{tw:1.2,th:.5,cols:GRAN,d:.4}); band(1.0,16.6,{tw:bay/6,th:.62,skip:(s,y)=>inArch(s,y)});
    const G=[],W=[]; for(let i=0;i<RB;i++){ const s0=(i+.5)*bay; RF1.forEach(([a,b])=>{ if(glass) for(let k=0;k<2;k++) for(let j=0;j<3;j++){ const s=s0+(k-.5)*bay*.34,P=ring(s),h=(b-a)/3; G.push([at(GEO(.06,h-.1,bay*.31),P[0]+P[2]*.02,a+(j+.5)*h,P[1]+P[3]*.02,0,-s/RR,0),shade(pick(R()<.14?H.WARM:H.GLASS),.4)]); } const P=ring(s0); W.push([at(GEO(.12,b-a,.12),P[0]+P[2]*.1,(a+b)/2,P[1]+P[3]*.1,0,-s0/RR,0),IRON]);
        const w=bay*.34,yc=b-w,n=7; for(let k=0;k<n;k++){ const t=PI*(k+.5)/n,s=s0+Math.cos(t)*(w+.08),Pk=ring(s); W.push([at(GEO(.42,.24,w*PI/n+.04).rotateX(t-PI/2),Pk[0]+Pk[2]*.24,yc+Math.sin(t)*(w+.08),Pk[1]+Pk[3]*.24,0,-s/RR,0),shade(WHT,.05)]); } });
      const s=i*bay,P=ring(s); for(let j=0;j<8;j++) W.push([at(GEO(.42,15.4/8-.03,.5),P[0]+P[2]*.3,1.1+(j+.5)*15.4/8,P[1]+P[3]*.3,0,-s/RR,0),shade(WHT,.06)]); }
    if(G.length) mesh(G,m.pane); mesh(W); [6.35,11.6].forEach(y=>band(y-.18,y+.18,{tw:1.1,cols:[WHT],d:.4,v:.06})); band(16.6,17.3,{tw:1.0,cols:[WHT],d:.7,v:.06}); band(17.3,18.7,{tw:1.0,cols:STN,d:.4}); band(17.75,18.25,{tw:1.0,o:.4,d:.12,mt:m.team}); band(18.7,RH+.1,{tw:.9,cols:[WHT],d:.75,v:.06});
    if(!dome) return; const n=16; if(domeGlass){ const D=[]; for(let j=0;j<6;j++) for(let i=0;i<n;i++){ const t0=j/6*PI/2,t1=(j+1)/6*PI/2; D.push([at(new THREE.SphereGeometry(RR-.2,2,2,i/n*2*PI+.02,2*PI/n-.04,PI/2-t1+.01,t1-t0-.02).scale(1,RD/(RR-.2),1),RX,RH,RZ),shade(pick([...GLS,[186,212,210]]),.14)]); } mesh(D,m.pane); add(new THREE.SphereGeometry(RR-.3,24,8,0,2*PI,0,PI/2).scale(1,(RD-.1)/(RR-.3),1),m.black,RX,RH,RZ); }
    for(let i=0;i<n;i++){ const a=i/n*2*PI; let p=null; for(let j=0;j<=6;j++){ const t=j/6*PI/2,q=[RX+Math.cos(a)*Math.cos(t)*(RR-.1),RH+Math.sin(t)*RD,RZ+Math.sin(a)*Math.cos(t)*(RR-.1)]; if(p) L.push([bg(p,q,.12,.12,4),i%2?RIB:shade(ROOF[2],.05)]); p=q; } } [.34,.68].forEach(f=>{ const t=f*PI/2; L.push([at(new THREE.TorusGeometry(Math.cos(t)*(RR-.05),.1,4,32),RX,RH+Math.sin(t)*RD,RZ,PI/2,0,0),RIB]); });
    if(top){ const y=RH+RD-.5; add(cy(1.25,1.45,.7,12),m.slab,RX,y+.35,RZ); for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI; L.push([at(GEO(.24,1.7,.24),RX+Math.cos(a)*1.02,y+1.5,RZ+Math.sin(a)*1.02,0,-a,0),WHT]); } add(cy(.85,.85,1.7,8),m.black,RX,y+1.5,RZ); C.seamroof({kind:'tent',x:RX,z:RZ,r:1.25,n:8,y:y+2.35,h:RS-y-4.6,cols:ROOF,finial:'flag',tw:.5,th:1.2,over:.5,s:.5,snow:0,band:0}); }
    if(entry){ const X=face('x',RX+RR-.05); X.bx(-2.6,2.6,0,3.6,-.4,.36,m.black); glaze(face('x',RX+RR+.3),-2.4,2.4,.05,3.3,4,1,{warm:.6,fr:0}); X.bb(L,-2.75,2.75,3.4,3.7,0,.6,WHT); for(let i=0;i<6;i++) for(let j=0;j<2;j++) X.bb(L,-3.6+i*1.2+.02,-2.4+i*1.2-.02,3.75-j*.12,4.0-j*.12,.2+j*1.1,1.3+j*1.1,shade(ROOF[(i+j)%3],.1)); X.bb(L,-3.6,3.6,3.5,4.55,2.35,2.5,BOARD[0]); C.letters(Q,X,0,4.02,'ВХОД',.72,GOLDQ,{d0:2.5,d1:2.62}); [-3.4,3.4].forEach(s=>X.bb(L,s-.1,s+.1,0,3.6,2.1,2.3,IRON)); for(let i=0;i<4;i++) X.bb(L,-3.6+i*1.8+.02,-1.8+i*1.8-.02,0,.14,0,2.5,shade([188,182,172],.08)); } };
  // the sign: two stone legs, clock panel, trade board turned to the corner
  const stand=(Ls,x,z,ry)=>Ls.forEach(([l,mt])=>{ if(!l.length) return; const g=mesh(mt===m.team?l.map(e=>e[0]):l,mt); g.position.set(x,0,z); g.rotation.y=ry; });
  const clockFace=(B,A,F,y,r)=>{ for(let i=0;i<24;i++){ const a=i/24*2*PI; F.bar(A,[Math.cos(a)*r,y+Math.sin(a)*r],[Math.cos(a+PI/12)*r,y+Math.sin(a+PI/12)*r],.22,.62,shade(IRON,.1)); } B.push([at(cy(r-.05,r-.05,.12,28),0,y,F.p+.5,PI/2,0,0),[246,240,222]]); for(let i=0;i<12;i++){ const t=i/12*2*PI,s=Math.sin(t)*(r-.32),v=y+Math.cos(t)*(r-.32); F.bb(A,s-.08,s+.08,v-.08,v+.08,.5,.6,[30,30,32]); } F.bar(A,[0,y],[.12,y+r*.68],.13,.64,[30,30,32]); F.bar(A,[0,y],[-r*.48,y+.3],.16,.64,[30,30,32]); };
  const post=({upto=1,cab=1,team=1}={})=>{ const F=face('z',0),A=[],B=[],T=[],h=PH*upto; F.bb(A,-2.4,2.4,0,.6,-1.2,1.2,shade(GRAN[0],.05)); F.bb(A,-2.2,2.2,.6,1.0,-1,1,shade(GRAN[2],.05)); [-1.7,1.7].forEach(s=>{ const y1=Math.min(h,PH-4.2),n=Math.round((y1-1)/1.3); for(let i=0;i<n;i++) F.bb(A,s-.4,s+.4,1+(y1-1)*i/n+.02,1+(y1-1)*(i+1)/n-.02,-.4,.4,shade(pick(STN),.08)); }); for(let y=3;y<Math.min(h,PH-9);y+=2.2){ F.bar(A,[-1.4,y],[1.4,y+1.8],.1,.1,IRON); F.bar(A,[1.4,y],[-1.4,y+1.8],.1,.1,IRON); }
    if(team&&h>8) [-1.7,1.7].forEach(s=>F.bb(T,s-.46,s+.46,6.0,6.6,-.46,.46,[1,1,1])); if(cab){ const y0=PH-4.0; for(let i=0;i<7;i++) F.bb(A,-3.9+i*7.8/7+.01,-3.9+(i+1)*7.8/7-.01,y0,PH,-.6,.6,shade(BOARD[0],.08)); [[PH,PH+.35],[y0-.35,y0]].forEach(([p,r])=>F.bb(A,-4.1,4.1,p,r,-.8,.8,shade(WHT,.05))); [-4.0,3.8].forEach(s=>F.bb(A,s,s+.2,y0,PH,-.65,.7,WHT)); C.letters(B,F,0,y0+2.0,'МОДА',1.72,GOLDQ,{d0:.6,d1:.78,weight:.2}); F.bb(A,-1.5,1.5,PH+.35,PH+.7,-.5,.5,shade(ROOF[1],.1)); F.bb(A,-.8,.8,PH+.7,PH+1.1,-.35,.35,shade(ROOF[2],.1)); F.bb(A,-1.3,1.3,y0-4.4,y0-.3,-.35,.35,shade(ROOF[1],.06)); clockFace(B,A,F,y0-2.4,1.75); }
    stand([[A,m.any],[B,m.sign],[T,m.team]],PX,PZ,PI/4); };
  return {C,L,Q,flush,stone,base,band,barrel,tier,turrets,store1,store2,arcade,hall,post,inArch,bay,stand,fl}; };

registerBuilding({ id:'ru-shop-mall', name:'Russian Department Store', role:'Storefront · 4 × 4 tiles', dist:122, ty:12, seed:1161,

build(H){ const T=tools(H); T.store1(); T.store2(); T.arcade(); T.hall(); T.turrets(); T.post(); T.flush(); },

// 1: slabs, granite footings, first columns of the round hall, stone blocks on site
build1(H){
  const {m,block,steelframe,siteboard,bb,shade,pick,add,cy,face,PRIMER}=H, T=tools(H), {C,L}=T;
  block(A1.x0,A1.x1,A1.z0,A1.z1,0,.5,m.slab); block(A2.x0,A2.x1,A2.z0,A2.z1,0,.5,m.slab); block(CC.x0,CC.x1,CC.z0,SW.z1,0,.5,m.slab); add(cy(RR,RR,.5,24),m.slab,RX,.25,RZ);
  steelframe(A1.x0+.5,A1.x1-.5,A1.z0+.5,A1.z1-.5,A1.h,{nx:3,nz:6,floors:2,upto:.22}); steelframe(A2.x0+.5,A2.x1-.5,A2.z0+.5,A2.z1-.5,A2.h,{nx:4,nz:3,floors:2,upto:.18});
  T.base(face('z',A1.z1),A1.x0,A1.x1,1.4); T.base(face('x',A2.x1),A2.z0,A2.z1,1.4); T.base(C.flip(face('x',A1.x0)),A1.z0,A1.z1,1.4); T.base(C.flip(face('z',A2.z0)),A2.x0,A2.x1,1.4);
  for(let i=0;i<12;i++){ const a=i/12*2*Math.PI,x=RX+Math.cos(a)*(RR-.4),z=RZ+Math.sin(a)*(RR-.4); bb(L,x-.18,x+.18,.5,3.4,z-.18,z+.18,shade(pick(PRIMER),.2)); }
  for(let i=0;i<5;i++) for(let j=0;j<3;j++) for(let k=0;k<2;k++) bb(L,-7+i*2.7,-5.2+i*2.7,.5+j*.62,1.08+j*.62,1+k*1.5,2.4+k*1.5,shade(pick(STN),.1)); bb(L,PX-2.6,PX+2.6,0,.6,PZ-2.6,PZ+2.6,GRAN[0]);
  T.flush(); siteboard(9,10,.5);
},

// 2: frames of all halls with every vault rib, dome rib and turret rafter up, first stone laid
build2(H){
  const {m,block,steelframe,siteboard,scaffold,bb,bg,shade,pick,add,cy,face,PRIMER}=H, T=tools(H), {C,L}=T, col=()=>shade(pick(PRIMER),.2);
  block(A1.x0,A1.x1,A1.z0,A1.z1,0,.5,m.slab); block(A2.x0,A2.x1,A2.z0,A2.z1,0,.5,m.slab); block(CC.x0,CC.x1,CC.z0,SW.z1,0,.5,m.slab); add(cy(RR,RR,.5,24),m.slab,RX,.25,RZ);
  steelframe(A1.x0+.3,A1.x1-.3,A1.z0+.3,A1.z1-.3,A1.h,{nx:3,nz:6,floors:2}); steelframe(A2.x0+.3,A2.x1-.3,A2.z0+.3,A2.z1-.3,A2.h,{nx:4,nz:3,floors:2}); steelframe(CC.x0+.2,CC.x1-.3,CC.z0+.3,CC.z1-.3,CC.h,{nx:5,nz:2,floors:1,brace:0}); steelframe(SW.x0+.2,SW.x1-.3,SW.z0+.3,SW.z1-.3,SW.h,{nx:4,nz:1,floors:1,brace:0});
  [[V0,0],[V1,1.4],[V2,1.3]].forEach(([v,d])=>T.barrel(v,{panes:0,rib:PRIMER,drop:d})); TUR.forEach(([x,z,y,h],i)=>{ [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>bb(L,x+a*TW-.16*(a+1),x+a*TW+.16*(1-a),.5,y,z+b*TW-.16*(b+1),z+b*TW+.16*(1-b),col())); [y-3.6,y].forEach(q=>{ [-1,1].forEach(e=>{ bb(L,x-TW,x+TW,q-.3,q,z+e*(TW-.15)-.12,z+e*(TW-.15)+.12,col()); bb(L,x+e*(TW-.15)-.12,x+e*(TW-.15)+.12,q-.3,q,z-TW,z+TW,col()); }); }); C.roofframe({...troof(TUR[i]),step:1.2}); });
  for(let i=0;i<16;i++){ const a=i/16*2*Math.PI,b=(i+1)/16*2*Math.PI,x=RX+Math.cos(a)*(RR-.3),z=RZ+Math.sin(a)*(RR-.3); bb(L,x-.16,x+.16,.5,RH,z-.16,z+.16,col()); let p=null; for(let j=0;j<=6;j++){ const t=j/6*Math.PI/2,q=[RX+Math.cos(a)*Math.cos(t)*(RR-.3),RH+Math.sin(t)*RD,RZ+Math.sin(a)*Math.cos(t)*(RR-.3)]; if(p) L.push([bg(p,q,.11,.11,4),col()]); p=q; } [6.35,11.6,16.8,RH].forEach(y=>L.push([bg([x,y,z],[RX+Math.cos(b)*(RR-.3),y,RZ+Math.sin(b)*(RR-.3)],.12,.12,4),col()])); }
  T.base(face('z',A1.z1),A1.x0,A1.x1,1); T.stone(face('z',A1.z1),A1.x0,A1.x1,1,6,{holes:[-24.4,-21,-17.6].map(s=>[s-1.2,s+1.2,0,6])}); T.base(face('x',A2.x1),A2.z0,A2.z1,1); T.stone(face('x',A2.x1),A2.z0,A2.z1,1,4.8,{holes:[-20.7,-17.9,-15.1,-12.3].map(s=>[s-1,s+1,0,5])});
  T.band(0,1,{tw:1.2,th:.5,cols:GRAN,d:.2}); scaffold(face('z',SW.z1),SW.x0,SW.x1,SW.h-1.5); bb(L,PX-2.4,PX+2.4,0,.6,PZ-2.4,PZ+2.4,GRAN[0]); T.flush(); siteboard(PX+4.6,PZ+1.0,0);
},

// 3: stone fronts up, arches still dark, barrel roofs half glazed, dome in bare ribs, two turrets without roofs
build3(H){
  const {face,scaffold,siteboard}=H, T=tools(H), {C}=T;
  T.store1({art:0}); T.store2({art:0,part:.5}); T.arcade({art:0,part:.6}); T.hall({glass:0,domeGlass:0,top:0,entry:0}); T.turrets({roof:0}); [0,3,4].forEach(i=>C.seamroof(troof(TUR[i]))); [1,2].forEach(i=>C.roofframe({...troof(TUR[i]),step:1.2,part:.35})); T.post({cab:0,team:0,upto:.75}); T.flush();
  scaffold(face('x',A2.x1),A2.z0+4,-10.6,A2.h-2); siteboard(PX+4.6,PZ+1.0,0);
},

// 1: burnt out: arches black, barrel roofs bare bent ribs, dome a broken cage, turrets charred, the roof letters and the sign down
destroyed1(H){
  const {m,face,block,rubble,scorch,bb,bg,shade,pick,at,GEO,trim,THREE,BURNT}=H, T=tools(H), {C,L}=T, fl=C.flip, st={kind:STN,rough:1.4,keep:.74}, ah=(S,w,y,h)=>S.map(s=>[s-w/2,s+w/2,y,y+h]); scorch(A1.x0,RX+RR,A2.z0,A1.z1);
  const S1=[-24.4,-21,-17.6],S2=[-20.7,-17.9,-15.1,-12.3];
  C.brokenwall(face('z',A1.z1),A1.x0,A1.x1,s=>A1.h-3-Math.abs(Math.sin(s*.25))*5.5,{...st,holes:[...ah(S1,2.3,.6,6),...ah(S1,2.3,10,5.8)]}); C.brokenwall(fl(face('x',A1.x0)),A1.z0,A1.z1,s=>A1.h-2-Math.abs(s)*.25,{...st,holes:ah([-11.4,-6.4,-1.4,3.6,8.6],2.2,10.5,5)}); C.brokenwall(fl(face('z',A1.z0)),A1.x0,A1.x1,s=>A1.h-3,st); C.brokenwall(face('x',A1.x1),A1.z0,A1.z1,s=>A1.h-5-Math.abs(s)*.2,st);
  C.brokenwall(face('x',A2.x1),A2.z0,A2.z1,s=>A2.h-2-Math.abs(s+16)*.7,{...st,holes:[...ah(S2,2,.6,5.6),...ah(S2,2,8.2,5.2)]}); C.brokenwall(fl(face('z',A2.z0)),A2.x0,A2.x1,s=>A2.h-2-Math.abs(Math.sin(s*.3))*5,{...st,holes:ah([-6,-1.6,2.8,7],2.1,8.2,4.8)}); C.brokenwall(fl(face('x',A2.x0)),A2.z0,A2.z1,s=>A2.h-5,st);
  C.brokenwall(face('z',SW.z1),SW.x0,SW.x1,s=>SW.h-.8-Math.abs(Math.sin(s*.4))*2.2,{...st,holes:ah([-11.1,-5.3,.5],3.9,0,4.5)}); C.brokenwall(face('x',SW.x1),SW.z0,SW.z1,s=>5,{...st,holes:[[10.4,13,0,4.2]]});
  T.tier(face('z',A1.z1+.12),S1,2.3,.6,6,{glass:0,k:.72}); T.tier(face('x',A2.x1+.12),S2,2,.6,5.6,{glass:0,k:.72}); T.tier(face('x',A2.x1+.12),[-17.9,-15.1],2,8.2,5.2,{glass:0,k:.72}); C.archwins(face('z',SW.z1+.12),[-11.1,-5.3,.5].map(s=>[s,.2]),3.9,4.4,{rise:1.3,cols:C.burn(STN),ring:[C.K(WHT,.7)],rw:.36,rd:.4,glass:0,sill:0}); C.pilasters(face('x',A2.x1+.12),[-19.3,-16.5,-13.7],1,10.5,{w:.5,q:C.K(WHT,.68),cap:0});
  // turrets: two still carry burnt roofs, the others are stumps
  TUR.forEach(([x,z,y,h],i)=>{ const k=[y-1.2,9,y-1.4,7.5,y-2][i]; [face('x',x+TW),face('z',z+TW),fl(face('x',x-TW)),fl(face('z',z-TW))].forEach((F,j)=>{ const c=j%2?x:z; C.brokenwall(F,c-TW,c+TW,s=>k+Math.sin(s*2+j)*.6,{...st,rough:.6,holes:[[c-.7,c+.7,y-3.3,y-1.4]]}); }); if(i%2===0) C.brokenroof({...troof(TUR[i],-1.6),keep:.5,drop:2.5}); });
  // bare ribs of the barrel roofs, some fallen
  [[V0,3,2.2],[V1,5,2.6],[V2,3.6,2.4]].forEach(([V,dy,st2],vi)=>{ let k=0; for(let a=V.a0+1.6;a<V.a1-.6;a+=st2*2,k++){ const pt=(y,c)=>V.ax==='x'?[a,y,c]:[c,y,a]; let p=null; for(let i=0;i<=10;i++){ if(k%3===1&&i>6) break; const t=Math.PI*i/10,q=pt(V.E-dy+Math.sin(t)*(V.r+dy*.8)-(k%3===2?Math.sin(t)*2.4:0),V.c-Math.cos(t)*V.hw); if(p) L.push([bg(p,q,.15,.15,4),[112,108,104]]); p=q; } [-1,1].forEach(e=>{ const q=pt(0,V.c+e*V.hw); bb(L,q[0]-.2,q[0]+.2,0,V.E-dy,q[2]-.2,q[2]+.2,[70,66,62]); }); } });
  // round hall: arches black, wall torn down on the sunny side, half of the dome cage
  const top=s=>RH*(.52+.34*Math.sin(s/RR+2.2)+.06*Math.sin(s*2.7)); H.add(H.cy(RR-.6,RR-.6,2.2,24),m.dark,RX,1.1,RZ); T.band(0,1,{tw:1.2,th:.5,cols:C.burn(GRAN),d:.4}); T.band(1,17,{tw:T.bay/6,th:.62,cols:[...C.burn(STN),...STN.map(q=>C.K(q,.72))],skip:(s,y)=>T.inArch(s,y)||y>top(s),d:.4,o:-.2}); for(let i=0;i<RB;i++){ const s=i*T.bay,P=ring(s),h=Math.min(16,top(s))-1; if(h>1) L.push([at(GEO(.42,h,.5),P[0]+P[2]*.3,1+h/2,P[1]+P[3]*.3,0,-s/RR,0),C.K(shade(WHT,.1),.66)]); }
  for(let i=0;i<9;i++){ const a=(i/16+.27)*2*Math.PI; let p=null; for(let j=0;j<=(i%3?4:6);j++){ const t=j/6*Math.PI/2,q=[RX+Math.cos(a)*Math.cos(t)*(RR-.2),RH-2.4+Math.sin(t)*RD,RZ+Math.sin(a)*Math.cos(t)*(RR-.2)]; if(p) L.push([bg(p,q,.12,.12,4),[80,76,72]]); p=q; } L.push([bg([RX+Math.cos(a)*(RR-.2),8,RZ+Math.sin(a)*(RR-.2)],[RX+Math.cos(a)*(RR-.2),RH-2.4,RZ+Math.sin(a)*(RR-.2)],.13,.13,4),[74,70,66]]); } L.push([at(new THREE.TorusGeometry(RR-.2,.18,4,24,Math.PI*1.12),RX,RH-2.4,RZ,Math.PI/2,0,1.65),[80,76,72]]);
  const HP={cols:[...BURNT,...STN.map(q=>C.K(q,.66)),...ROOF.map(q=>C.K(q,.8))]}; rubble(A1.x0+.4,A1.x1-.4,A1.z0+.4,A1.z1-.4,3.4,210,{...HP,ember:.07}); rubble(A2.x0+.4,A2.x1-.4,A2.z0+.4,A2.z1-.4,3.0,160,{...HP,ember:.07}); rubble(CC.x0,CC.x1,CC.z0+.3,SW.z1-.3,2.6,210,{...HP,ember:.05}); rubble(RX-RR+.6,RX+RR-.6,RZ-RR+.6,RZ+RR-.6,3.4,90,HP); trim(face('z',A1.z1+.1),A1.x0+3.6,-22,A1.h-8.8,.3); C.sheetfall(A2.x0+2,A2.x1-1,A2.z0+1,A2.z1-1,26,ROOF,2.4); C.sheetfall(A1.x0+1,A1.x1-1,A1.z0+2,A1.z1-2,26,ROOF,2.6);
  // roof letters face up in front of the sunny store
  { const G=[]; C.letters(G,face('z',0),0,0,'МАГ',2.4,C.K(RED,.8),{d0:0,d1:.22,weight:.2}); const g=H.mesh(G,m.any); g.rotation.set(-Math.PI/2,0,.9,'YXZ'); g.rotation.set(-Math.PI/2,0,1.35); g.position.set(14.2,.22,-15); for(let k=-1;k<2;k++) L.push([at(GEO(.12,.12,6.4),14.2+k*.7,.12,-15,0,-.22,0),[70,70,70]]); }
  bb(L,PX-2.4,PX+2.4,0,.6,PZ-2.4,PZ+2.4,C.K(GRAN[0],.8)); L.push([bg([PX-1.2,.6,PZ+1.2],[PX-1.6,9,PZ+.4],.42,.4,4),C.K(STN[0],.7)],[bg([PX+1.2,.6,PZ-1.2],[PX+2.2,6,PZ-3.2],.42,.4,4),C.K(STN[1],.64)]);
  { const F=face('z',0),A=[],B=[]; F.bb(A,-3.9,3.9,-2,2,-1.1,0,C.K(BOARD[0],.8)); [[-2.3,-2],[2,2.3]].forEach(([p,r])=>F.bb(A,-4.1,4.1,p,r,-1.2,.1,C.K(WHT,.7))); C.letters(B,F,0,0,'МОДА',1.72,C.K(GOLDQ,.8),{d0:0,d1:.16,weight:.19}); [A,B].forEach(l=>{ const g=H.mesh(l,m.any); g.rotation.order='YXZ'; g.rotation.set(-1.25,.5,0); g.position.set(PX+3.2,2.05,PZ+1.2); }); }
  T.flush();
},

// 2: a low heap; bent ribs, a ring of stone with arch feet, one turret stump and the red board remain
destroyed2(H){
  const {m,face,rubble,scorch,bb,bg,shade,BURNT}=H, T=tools(H), {C,L}=T, fl=C.flip, st={kind:STN,rough:1.0,keep:.7}; scorch(A1.x0,RX+RR,A2.z0,A1.z1);
  C.brokenwall(fl(face('x',A1.x0)),A1.z0,A1.z1,s=>2+Math.abs(Math.sin(s*.3))*1.4,st); C.brokenwall(fl(face('z',A2.z0)),A2.x0,A2.x1,s=>1.8+Math.abs(Math.sin(s*.5)),st); C.brokenwall(face('z',A1.z1),A1.x0,A1.x1,s=>2+Math.sin(s)*.5,{...st,holes:[-24.4,-21,-17.6].map(s=>[s-1.15,s+1.15,.6,6])}); C.brokenwall(face('x',A2.x1),A2.z0,A2.z1,s=>2.2+Math.sin(s*1.3)*.6,{...st,holes:[-20.7,-17.9,-15.1,-12.3].map(s=>[s-1,s+1,.6,6])});
  { const [x,z]=TUR[0]; [face('x',x+TW),face('z',z+TW),fl(face('x',x-TW)),fl(face('z',z-TW))].forEach((F,j)=>{ const c=j%2?x:z; C.brokenwall(F,c-TW,c+TW,s=>4.8+Math.sin(s*2+j)*.9,st); }); }
  const HP={cols:[...BURNT,...STN.map(q=>C.K(q,.66)),...STN.map(q=>C.K(q,.5)),...ROOF.map(q=>C.K(q,.85))]}; rubble(A1.x0+.3,A2.x1-.3,A2.z0+.3,A1.z1-.3,3.6,640,HP); C.sheetfall(A1.x0+2,A2.x1-2,A1.z0+2,A1.z1-2,50,ROOF,2.4);
  [[V0,-7.2,5.1,10],[V0,2.4,3.0,7],[V0,-2.4,4.2,4]].forEach(([V,x,r,n])=>{ let p=null; for(let i=0;i<=n;i++){ const t=Math.PI*i/10,q=[x+i*.08,.3+Math.sin(t)*r,-Math.cos(t)*V.hw]; if(p) L.push([bg(p,q,.2,.2,4),[150,150,146]],[bg([p[0]+.5,p[1]-.4,p[2]],[q[0]+.5,q[1]-.4,q[2]],.12,.12,4),[128,126,122]]); p=q; } });
  rubble(A1.x0+.5,A1.x1+1,A1.z0+1,A1.z1-1,5.2,260,HP); rubble(A2.x0-1,A2.x1-.5,A2.z0+.5,A2.z1+1,4.6,200,HP); rubble(CC.x0,SW.x1,CC.z0,SW.z1-.5,3.6,200,HP);
  H.add(H.cy(RR-.5,RR-.5,.8,24),m.dark,RX,.4,RZ); T.band(0,1,{tw:1.2,th:.5,cols:C.burn(GRAN),d:.4}); T.band(1,4,{tw:T.bay/6,th:.62,cols:C.burn(STN),d:.4,o:-.2,skip:(s,y)=>T.inArch(s,y)||y>2.4+Math.sin(s*1.1)*1.5}); rubble(RX-RR+.4,RX+RR-.4,RZ-RR+.4,RZ+RR-.4,2.4,90,HP);
  bb(L,PX-2.4,PX+2.4,0,.6,PZ-2.4,PZ+2.4,C.K(GRAN[0],.7)); bb(L,PX-.6,PX+.6,.6,3.0,PZ-.6,PZ+.6,C.K(STN[0],.62)); { const F=face('z',0),A=[],B=[]; F.bb(A,-3.9,3.9,-2,2,-1.1,0,C.K(BOARD[0],.7)); C.letters(B,F,0,0,'МОДА',1.72,C.K(GOLDQ,.7),{d0:0,d1:.16,weight:.19}); [A,B].forEach(l=>{ const g=H.mesh(l,m.any); g.rotation.order='YXZ'; g.rotation.set(-1.4,.5,0); g.position.set(PX+3.2,1.5,PZ+1.2); }); }
  T.flush();
}});
}
