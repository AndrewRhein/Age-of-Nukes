// Chinese corner bank (cn-shop-bank), 4 × 4 tiles: the counterpart of the Town Bank on the same plan.
// Kept: a tall brick banking hall with round-arched windows and a cut-off entrance bay facing the viewer, a plain office block behind,
// the teller wing with its drive-up canopy and tube kiosks, the square clock tower with a green cap at the back, the cash machine kiosk.
// Chinese: grey brick and pale stone, a jade tile eave round the hall that sails out over the corner entrance on red columns, two stone
// lions at the steps, red doors under a 银行 (bank) board, a bell pavilion with a tiled roof on the clock tower, a tiled canopy edge.
{
// ---------- shared by every state (metres) ----------
const HX0=-15, HX1=3, HZ0=-2, HZ1=15, CH=4, HE=10.5, HP=11.7, SB=1.4, FR=8.9;   // banking hall, chamfer, cornice, parapet, base and frieze lines
const OX0=-15, OX1=3, OZ0=-15, OZ1=-2, OE=7.8;                                // back office block
const TX0=3, TX1=9, TZ0=-9, TZ1=4, TE=6.0;                                    // teller wing
const WX0=3, WX1=9, WZ0=-15, WZ1=-9, WE=18.4, WB=21.0, WT=26.0;                // clock tower: shaft top, belfry top, roof tip
const KX0=9, KX1=16, KZ0=-12, KZ1=3, KY0=5.0, KY1=6.3, KI=12.6;               // drive-up canopy, island line
const CXc=HX1-CH/2, CZc=HZ1-CH/2;                                              // centre of the cut-off corner
const HWZ=[-12.6,-9.1,-5.6,-2.1], HWX=[5.6,9.0];                              // arched hall windows: on the +Z face (x), on the +X face (z)
const BRICK=[[122,127,127],[110,115,116],[134,138,137],[100,105,107],[128,130,126],[117,121,122]], STONE=[[226,218,200],[216,208,190],[234,228,212],[220,212,194]];
const COPPER=[[96,150,124],[84,138,112],[108,162,134],[90,144,118]], BRZ=[110,84,52], RDC=[124,34,27], DK=[44,48,52], LT=[255,226,160], W=[246,244,238];
const FONT={A:['010','101','111','101','101'],B:['110','101','110','101','110'],D:['110','101','101','101','110'],E:['111','100','110','100','111'],I:['111','010','010','010','111'],K:['101','110','100','110','101'],
  N:['1001','1101','1011','1001','1001'],P:['110','101','110','100','100'],R:['110','101','110','101','101'],T:['111','010','010','010','010'],U:['101','101','101','101','111'],V:['101','101','101','101','010'],
  1:['010','110','010','010','111'],2:['110','001','010','100','111'],4:['101','101','111','001','001'],9:['111','101','111','001','110']};

// every tiled roof, shared by all states
const TCX=(WX0+WX1)/2, TCZ=(WZ0+WZ1)/2, WG=18.7, BP=2.15;                        // tower axis, tower eave, bell pavilion half width
const roofs=CK=>{ const g={cols:CK.JADE_TILE}; return {
  hall:{x0:HX0,x1:HX1,z0:HZ0,z1:HZ1,y:10.4,h:1.6,run:1.9,over:.5,lift:1.0,flare:.2,kind:'skirt',tw:.95,th:1.0,...g},
  shaft:{x0:WX0,x1:WX1,z0:WZ0,z1:WZ1,y:WG,h:1.0,run:.75,over:.4,lift:.6,flare:.2,kind:'skirt',tw:.75,th:.75,...g},
  bell:{x0:TCX-BP,x1:TCX+BP,z0:TCZ-BP,z1:TCZ+BP,y:22.4,h:2.6,over:1.15,lift:.9,flare:.3,kind:'hip',tw:.75,th:.75,...g},
  lane:{x0:KX0+.1,x1:KX1-.6,z0:KZ0,z1:KZ1,y:5.7,h:.9,run:1.0,over:.45,lift:.45,flare:.1,kind:'skirt',tw:.75,th:.75,...g},
  atm:{x0:11,x1:13.4,z0:8,z1:10.4,y:3.1,h:1.15,over:.55,lift:.4,flare:.15,kind:'hip',tw:.6,th:.6,band:0,...g}}; };
const PORCH=[[HX1-3.5,HZ1-.55],[HX1-.55,HZ1-3.5]];                               // red columns under the corner of the eave
const bellposts=(CK,y1=22.35)=>CK.pillars([[1,1],[1,-1],[-1,1],[-1,-1]].map(([i,j])=>[TCX+i*(BP-.25),TCZ+j*(BP-.25)]),WG+.9,y1,.24);
const lionpair=(H,CK,xs=[-2.9,2.9])=>xs.forEach(x=>{ CK.lions(H.face('x',0),[0],0,{k:1.05}); const g=H.root.children[H.root.children.length-1], k=Math.SQRT1_2; g.position.set(CXc+x*k+1.5*k,0,CZc-x*k+1.5*k); g.rotation.y=-Math.PI/4; });
const clean=H=>{ const Z=[]; H.root.traverse(o=>{ if(o.isMesh&&!o.geometry.attributes.position.count) Z.push(o); }); Z.forEach(o=>o.parent.remove(o)); };

const kit=(H,par=H.root)=>{ const {m,R,shade,pick,GEO,bb,at,add,merge,PI,GLASS,WARM,bg,cy,THREE,V}=H, mesh=(L,mt=m.any)=>L.length?add(merge(L),mt,0,0,0,par):null;
  const flip=F=>({ax:F.ax,p:F.p,fl:1,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});
  const cut=(P,holes)=>{ for(const [p,q,u,v] of holes) P=P.flatMap(([A,B,C,D])=>p>=B||q<=A||u>=D||v<=C?[[A,B,C,D]]:[[A,Math.max(A,p),C,D],[Math.min(B,q),B,C,D],[Math.max(A,p),Math.min(B,q),C,Math.max(C,u)],[Math.max(A,p),Math.min(B,q),Math.min(D,v),D]]).filter(([A,B,C,D])=>B-A>.07&&D-C>.07); return P; };
  const course=(F,s0,s1,y0,y1,{len=1.05,h=.48,cols=BRICK,holes=[],d0=.03,d1=.15,gap=.06,v=.2,mt=m.any,stag=.5,jit=.25,top=null}={})=>{ const L=[],rows=Math.max(1,Math.round((y1-y0)/h)),rh=(y1-y0)/rows;
    for(let j=0;j<rows;j++){ const c=y0+j*rh; let s=s0-(j%2)*stag*len; while(s<s1-.02){ const l=len*(1-jit/2+R()*jit),a=Math.max(s0,s),b=Math.min(s1,s+l); s+=l; if(b-a<.06) continue; const up=top?Math.min(c+rh,top((a+b)/2)):c+rh; if(up-c<.06) continue; const q=shade(pick(cols),v); cut([[a,b,c,up]],holes).forEach(([A,B,C,D])=>F.bb(L,A+gap/2,B-gap/2,C+gap/2,D-gap/2,d0,d1+(R()-.5)*.02,q)); } } mesh(L,mt); };
  const stone=(F,s0,s1,y0,y1,o={})=>course(F,s0,s1,y0,y1,{len:1.5,h:.7,cols:STONE,v:.08,jit:.2,...o});
  const word=(F,str,c,y,p,{q=BRZ,d0=.16,d1=.28,mt=m.any}={})=>{ const dir=(F.ax==='x'?-1:1)*(F.fl?-1:1),ws=[...str].map(ch=>FONT[ch]?FONT[ch][0].length:2),tot=ws.reduce((a,b)=>a+b,0)+str.length-1,L=[]; let s=c-dir*tot*p/2;
    [...str].forEach((ch,k)=>{ const G=FONT[ch]; if(G) G.forEach((row,r)=>[...row].forEach((v,i)=>{ if(v!=='1') return; const a=s+dir*i*p,b=a+dir*p; F.bb(L,Math.min(a,b)+.015,Math.max(a,b)-.015,y+(4-r)*p+.015,y+(5-r)*p-.015,d0,d1,q); })); s+=dir*(ws[k]+1)*p; }); mesh(L,mt); };
  const tilesH=(x0,x1,z0,z1,y,{w=1.5,d=2.3,cols=[[184,182,176],[174,172,166],[192,190,184]],h=.08,v=.08,gap=.06}={})=>{ const L=[],nx=Math.max(1,Math.round((x1-x0)/w)),nz=Math.max(1,Math.round((z1-z0)/d)); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(L,x0+i*(x1-x0)/nx+gap/2,x0+(i+1)*(x1-x0)/nx-gap/2,y,y+h,z0+j*(z1-z0)/nz+gap/2,z0+(j+1)*(z1-z0)/nz-gap/2,shade(pick(cols),v)); mesh(L); };
  // round-arched window: panes in a stone surround, beaded arch, keystone, sill; returns the holes to leave in the brick
  const arch=(F,s,y0,y1,w=2.0,{glass=1}={})=>{ const r=w/2,yc=y1-r,B=[],Q=[],L=[],rows=Math.round((yc-y0)/.8),rh=(yc-y0)/rows,holes=[[s-r-.32,s+r+.32,y0-.3,yc]];
    if(glass){ F.bb(B,s-r,s+r,y0,yc,-.04,.04,[14,16,18]); for(let i=0;i<3;i++) for(let j=0;j<rows;j++) F.bb(Q,s-r+i*w/3+.07,s-r+(i+1)*w/3-.07,y0+j*rh+.07,y0+(j+1)*rh-.07,.03,.09,shade(pick(R()<.15?WARM:GLASS),.4));
      for(let k=0;k<4;k++){ const a=yc+k*r/4,b=yc+(k+1)*r/4,hw=Math.sqrt(Math.max(0,r*r-((a+b)/2-yc)**2)); F.bb(B,s-hw,s+hw,a,b,-.04,.04,[14,16,18]); F.bb(Q,s-hw+.07,s+hw-.07,a+.05,b-.05,.03,.09,shade(pick(GLASS),.4)); }
      [-w/6,w/6].forEach(o=>F.bb(L,s+o-.06,s+o+.06,y0,y1-.12,0,.16,RDC)); [y0+.1,y0+1.5,y0+3.0,yc].forEach(y=>F.bb(L,s-r,s+r,y-.06,y+.06,0,.17,RDC)); } else F.bb(B,s-r,s+r,y0,yc+r*.9,-.1,.02,[14,16,18]);
    for(let k=0;k<6;k++){ const a=yc+k*(r+.3)/6,b=yc+(k+1)*(r+.3)/6,hw=Math.sqrt(Math.max(0,(r+.3)**2-((a+b)/2-yc)**2)); holes.push([s-hw,s+hw,a,b]); }
    // stone jambs and a beaded arch of voussoirs
    [-1,1].forEach(o=>{ for(let y=y0;y<yc-.05;y+=.7) F.bb(L,s+o*r+(o>0?0:-.32),s+o*r+(o>0?.32:0),y+.03,Math.min(yc,y+.7)-.03,0,.2,shade(pick(STONE),.06)); });
    for(let k=0;k<=8;k++){ const t=k/8*PI,x=s-Math.cos(t)*(r+.16),y=yc+Math.sin(t)*(r+.16),e=k===4?.32:.19; F.bb(L,x-e,x+e,y-e,y+e+(k===4?.15:0),0,k===4?.3:.22,shade(pick(STONE),.06)); }
    F.bb(L,s-r-.45,s+r+.45,y0-.3,y0,0,.42,shade(STONE[0],.05)); mesh(B); if(Q.length) mesh(Q,m.pane); mesh(L); return holes; };
  // sash window with a stone lintel and sill
  const sash=(F,s,y,w=1.3,h=2.0)=>{ const B=[],Q=[],L=[]; F.bb(B,s-w/2,s+w/2,y,y+h,-.04,.04,[14,16,18]); for(let i=0;i<2;i++) for(let j=0;j<2;j++) F.bb(Q,s-w/2+i*w/2+.07,s-w/2+(i+1)*w/2-.07,y+j*h/2+.07,y+(j+1)*h/2-.07,.03,.09,shade(pick(R()<.15?WARM:GLASS),.4)); F.bb(L,s-w/2,s+w/2,y+h/2-.05,y+h/2+.05,0,.14,W);
    F.bb(L,s-w/2-.25,s+w/2+.25,y+h,y+h+.35,0,.22,shade(pick(STONE),.05)); F.bb(L,s-w/2-.2,s+w/2+.2,y-.2,y,0,.32,shade(pick(STONE),.05)); mesh(B); mesh(Q,m.pane); mesh(L); return [s-w/2-.05,s+w/2+.05,y-.05,y+h+.05]; };
  // stone cornice with dentils
  const cornice=(F,s0,s1,y)=>{ const L=[]; F.bb(L,s0-.2,s1+.2,y,y+.2,0,.45,shade(STONE[0],.04)); for(let s=s0+.1;s<s1-.1;s+=.42) F.bb(L,s,s+.22,y+.2,y+.42,0,.38,shade(pick(STONE),.05)); F.bb(L,s0-.35,s1+.35,y+.42,y+.66,0,.7,shade(STONE[2],.04)); F.bb(L,s0-.45,s1+.45,y+.66,y+.82,0,.82,shade(STONE[1],.04)); mesh(L); };
  const lamp=(F,s,y)=>{ const L=[],Q=[]; F.bb(L,s-.12,s+.12,y-.2,y+.9,0,.15,DK); F.bb(L,s-.25,s+.25,y+.2,y+.95,.15,.6,DK); F.bb(Q,s-.18,s+.18,y+.28,y+.85,.2,.55,LT); mesh(L); mesh(Q,m.sign); };
  const clock=(F,s,y,r=1.5)=>{ const L=[],Q=[],n=24; for(let i=0;i<n;i++){ const t=i/n*2*PI; F.bb(L,s+Math.cos(t)*(r+.12)-.17,s+Math.cos(t)*(r+.12)+.17,y+Math.sin(t)*(r+.12)-.17,y+Math.sin(t)*(r+.12)+.17,0,.3,shade(pick(STONE),.05)); }
    for(let k=-4;k<=4;k++){ const hw=Math.sqrt(r*r-(k*r/4.5)**2); F.bb(Q,s-hw,s+hw,y+k*r/4.5-r/9,y+k*r/4.5+r/9,.08,.18,[246,240,222]); }
    for(let i=0;i<12;i++){ const t=i/12*2*PI; F.bb(L,s+Math.cos(t)*r*.82-.07,s+Math.cos(t)*r*.82+.07,y+Math.sin(t)*r*.82-.07,y+Math.sin(t)*r*.82+.07,.18,.24,[30,30,30]); }
    F.bb(L,s-.06,s+.06,y,y+r*.72,.24,.3,[30,30,30]); F.bb(L,s,s+r*.5,y-.06,y+.06,.24,.3,[30,30,30]); mesh(L); mesh(Q,m.sign); };
  return {flip,cut,course,stone,word,tilesH,arch,sash,cornice,lamp,clock,mesh};
};
const faces=H=>{ const {face}=H, K=kit(H); return {HZp:face('z',HZ1), HXp:face('x',HX1), HXn:K.flip(face('x',HX0)), OZn:K.flip(face('z',OZ0)), OXn:K.flip(face('x',OX0)), OXp:face('x',OX1),
  TXp:face('x',TX1), TZp:face('z',TZ1), WXp:face('x',WX1), WZp:face('z',WZ1), WZn:K.flip(face('z',WZ0)), WXn:K.flip(face('x',WX0)), KZp:face('z',KZ1), KXp:face('x',KX1)}; };
// the cut-off corner: a group turned to face the viewer, with its own face object (local x along the bay, local z out)
const corner=H=>{ const g=H.group(CXc,0,CZc); g.rotation.y=Math.PI/4; const K=kit(H,g), F={ax:'z',p:0,bb:(L,a,b,c,d,e,f,q)=>H.bb(L,a,b,c,d,e,f,q),bx:(a,b,c,d,e,f,mt)=>H.add(H.box(b-a,d-c,f-e,0),mt,(a+b)/2,(c+d)/2,(e+f)/2,g)}; return {g,K,F,hw:CH*Math.SQRT2/2}; };
const prism=(H,pts,y0,y1,mt)=>{ const s=new H.THREE.Shape(pts.map(p=>new H.THREE.Vector2(p[0],-p[1]))),g=new H.THREE.ExtrudeGeometry(s,{depth:y1-y0,bevelEnabled:false}); g.rotateX(-Math.PI/2); g.translate(0,y0,0); return H.add(g,mt); };
const hallPlan=[[HX0,HZ0],[HX1,HZ0],[HX1,HZ1-CH],[HX1-CH,HZ1],[HX0,HZ1]];

// ---- pieces shared between stages ----
// banking hall walls; parts lets the construction stage leave the entrance bay, cornice or a face unfinished
const hallWalls=(H,{entrance=1,cornX=1,glassX=1,upto=HP}={})=>{ const {m,bb,mesh,shade,pick,trim,GLASS}=H, CK=CN(H), K=kit(H), F=faces(H), L=[];
  // +Z street face: stone base, brick, arched windows, frieze with BANK, cornice, parapet
  let holes=[]; HWZ.forEach(x=>holes.push(...K.arch(F.HZp,x,SB+.5,7.9,2.0)));
  K.stone(F.HZp,HX0,HX1-CH,.05,SB,{holes}); K.course(F.HZp,HX0,HX1-CH,SB+.25,Math.min(upto,FR),{holes}); K.stone(F.HZp,HX0,HX1-CH,SB,SB+.25,{h:.25,len:2.2,holes});
  if(upto>=HE){ K.stone(F.HZp,HX0,HX1-CH,FR,HE,{h:.8,len:1.8}); CK.painted(L,F.HZp,HX0,HX1-CH,FR-.25,FR+.25,0,.3); }
  // +X side face above the teller wing: arched windows, same bands
  holes=[]; if(glassX) HWX.forEach(z=>holes.push(...K.arch(F.HXp,z,SB+.5,7.9,2.0))); else HWX.forEach(z=>holes.push(...K.arch(F.HXp,z,SB+.5,7.9,2.0,{glass:0})));
  K.stone(F.HXp,TZ1,HZ1-CH,.05,SB,{holes}); K.course(F.HXp,TZ1,HZ1-CH,SB+.25,Math.min(upto,FR),{holes}); K.stone(F.HXp,TZ1,HZ1-CH,SB,SB+.25,{h:.25,len:2.2,holes}); K.course(F.HXp,HZ0,TZ1,TE,Math.min(upto,FR),{});
  if(upto>=HE){ K.stone(F.HXp,HZ0,HZ1-CH,FR,HE,{h:.8,len:1.8}); if(cornX) CK.painted(L,F.HXp,HZ0,HZ1-CH,FR-.25,FR+.25,0,.3); }
  // -X end: brick with two arched windows
  holes=[]; [3,9].forEach(z=>holes.push(...K.arch(F.HXn,z,SB+.5,7.9,2.0))); K.stone(F.HXn,HZ0,HZ1,.05,SB,{holes}); K.course(F.HXn,HZ0,HZ1,SB,Math.min(upto,HE),{holes}); if(upto>=HE) K.stone(F.HXn,HZ0,HZ1,FR,HE,{h:.8,len:1.8,d0:.15,d1:.3});
  // the entrance bay on the cut corner
  const C=corner(H), hw=C.hw; if(entrance){ const P=[],Q=[],B=[];
    C.K.stone(C.F,-hw,hw,.05,HE,{holes:[[-2.4,2.4,0,6.9]]});
    // portal: pilasters, round arch, bronze doors, transom, steps
    C.F.bb(B,-1.3,1.3,.6,5.2,-.04,.02,[14,16,18]); [-1.2,.05].forEach(s=>{ for(let i=0;i<3;i++) C.F.bb(P,s+i*.385+.01,s+(i+1)*.385-.01,.6,3.6,.02,.14,shade([140,40,30],.12)); for(let i=0;i<3;i++) for(let j=0;j<5;j++) C.F.bb(P,s+.13+i*.385,s+.25+i*.385,1.0+j*.52,1.12+j*.52,.14,.2,[206,164,82]); }); C.F.bb(P,-1.3,1.3,3.6,3.78,.02,.2,RDC);
    for(let k=0;k<3;k++){ const hwk=Math.sqrt(1.3*1.3-(k*.45+.2)**2); C.F.bb(Q,-hwk+.1,hwk-.1,3.85+k*.45,4.25+k*.45,.02,.08,shade(pick(GLASS),.4)); }
    [-1,1].forEach(o=>{ for(let y=.6;y<5.0;y+=.7) C.F.bb(P,o*1.3+(o>0?0:-.55),o*1.3+(o>0?.55:0),y+.03,y+.67,0,.45,shade(pick(STONE),.05)); C.F.bb(P,o*1.95-.3,o*1.95+.3,.6,6.4,.3,.7,shade(STONE[2],.04)); C.F.bb(P,o*1.95-.4,o*1.95+.4,6.4,6.75,.3,.8,shade(STONE[0],.04)); });
    for(let k=0;k<=8;k++){ const t=k/8*Math.PI,x=-Math.cos(t)*1.55,y=3.6+Math.sin(t)*1.55,e=k===4?.34:.22; C.F.bb(P,x-e,x+e,y-e,y+e,0,.4,shade(pick(STONE),.05)); }
    C.F.bb(P,-2.4,2.4,6.75,7.1,0,.9,shade(STONE[2],.04)); { const G=[]; C.F.bb(G,-1.5,1.5,5.35,6.7,.4,.72,RDC); [[-1.62,1.62,6.68,6.8],[-1.62,1.62,5.25,5.37],[-1.62,-1.5,5.25,6.8],[1.5,1.62,5.25,6.8]].forEach(q=>C.F.bb(P,...q,.38,.8,[196,156,72])); CK.letters(G,C.F,0,6.03,'银行',1.18,[236,196,104],{d0:.72,d1:.82}); C.K.mesh(G,m.sign); } for(let k=0;k<3;k++) C.F.bb(P,-2.3,2.3,.2*k,.2*(k+1),.45+(2-k)*.5,.95+(2-k)*.5,shade(pick(STONE),.04)); C.F.bb(P,-2.3,2.3,0,.6,.1,.5,shade(STONE[1],.04));
    C.K.lamp(C.F,-2.55,3.0); C.K.lamp(C.F,2.55,3.0);
    if(upto>=HE) CK.painted(P,C.F,-hw,hw,FR-.25,FR+.25,0,.3);
    C.K.mesh(B); C.K.mesh(Q,m.pane); C.K.mesh(P); }
  // stone quoins on the outer corners
  [[HX0,HZ1],[HX1,HZ0]].forEach(([x,z])=>{ for(let y=SB;y<FR;y+=.96) bb(L,x-.3,x+.3,y,y+.46,z-.3,z+.3,shade(pick(STONE),.05)); });
  mesh(L);
};
const hallRoof=(H,{units=1,part=1}={})=>{ const {m,bb,mesh,shade,pick,unit}=H, K=kit(H), CK=CN(H), RF=roofs(CK), L=[];
  K.course(K.flip(H.face('z',HZ0)),HX0,HX1,OE,HE,{});
  const d=part<1?CK.roofframe({...RF.hall,part}):CK.tileroof(RF.hall); CK.pillars(PORCH,0,10.2,.38); { const x=HX1-.6,z=HZ1-.6; [[x,z,HX1-CH,z],[x,z,x,HZ1-CH]].forEach(([a,b,c,e])=>CK.beam(L,[a,9.95,b],[c,9.95,e],.4,.5,RDC)); }
  K.tilesH(d.x0-.2,d.x1+.2,d.z0-.2,d.z1+.2,d.top,{cols:[[96,98,100],[106,108,110],[88,90,92]],w:1.4,d:1.4,gap:.1});
  if(units){ const y=d.top+.08; unit(-8,y,3.4,3.0,1.4,3.2,2); unit(-3.4,y,6.6,2.0,1.0,2.0,1); CK.solarheater(-10.2,y,8.6,{n:2,w:2.2}); CK.roofsign(H.face('x',d.x1-.2),4.6,d.top,'银行',{size:2.6}); }
  mesh(L); return d;
};
const office=(H,{upto=OE,glass=1}={})=>{ const {m,bb,mesh,shade,pick,trim,block,unit}=H, CK=CN(H), K=kit(H), F=faces(H), L=[];
  block(OX0,OX1,OZ0,OZ1,0,upto,m.black);
  const row=(G,a,b,n)=>{ const H1=[]; for(let i=0;i<n;i++){ const s=a+(i+.5)*(b-a)/n; [1.6,4.9].forEach(y=>{ if(y+2<upto) H1.push(glass?K.sash(G,s,y):[s-.7,s+.7,y,y+2]); }); } return H1; };
  const h1=row(F.OZn,OX0+1,OX1-1,6); K.stone(F.OZn,OX0,OX1,.05,1.0,{holes:h1}); K.course(F.OZn,OX0,OX1,1.0,upto,{holes:h1});
  const h2=row(F.OXn,OZ0+1,OZ1-.5,4); K.stone(F.OXn,OZ0,OZ1,.05,1.0,{holes:[...h2,[-12.6,-11,0,3]]}); K.course(F.OXn,OZ0,OZ1,1.0,upto,{holes:[...h2,[-12.6,-11,0,3]]}); F.OXn.bb(L,-12.5,-11.1,.05,2.9,.02,.12,[86,60,44]); K.lamp(F.OXn,-13.1,2.3);
  if(upto>=OE){ [[OX0-.15,OX1,OZ0-.15,OZ0+.3],[OX0-.15,OX0+.3,OZ0-.15,OZ1]].forEach(([a,b,c,d])=>bb(L,a,b,OE-.1,OE+.45,c,d,shade(STONE[1],.04))); K.tilesH(OX0+.2,OX1-.2,OZ0+.2,OZ1,OE,{cols:[[96,98,100],[106,108,110]],w:1.4,d:1.4}); trim(F.OZn,OX0,OX1,OE-.55,.3); unit(-3,OE+.1,-9,2.6,1.2,2.6,2); CK.solarheater(-10,OE+.08,-8.6,{n:3,w:2.1}); }
  mesh(L);
};
const tellerWing=(H,{done=1}={})=>{ const {m,bb,mesh,shade,pick,trim,block,GLASS}=H, K=kit(H), F=faces(H), L=[], Q=[];
  block(TX0,TX1,TZ0,TZ1,0,TE,m.black);
  // two teller bays on the canopy side: projecting stone surrounds, glass, stainless drawer trays
  const TB=[-5.6,-.6], holes=TB.map(z=>[z-1.5,z+1.5,.9,3.4]);
  K.stone(F.TXp,TZ0,TZ1,.05,1.0,{holes}); K.course(F.TXp,TZ0,TZ1,1.0,TE-.9,{holes}); K.stone(F.TXp,TZ0,TZ1,TE-.9,TE,{h:.45,len:1.6});
  TB.forEach(z=>{ F.TXp.bb(L,z-1.45,z+1.45,.9,3.4,-.05,.04,[14,16,18]); if(done){ F.TXp.bb(Q,z-1.35,z+1.35,1.5,3.3,.02,.08,shade(pick(GLASS),.4)); F.TXp.bb(L,z-1.6,z+1.6,1.0,1.5,0,.7,[196,200,202]); F.TXp.bb(L,z-.5,z+.5,1.15,1.4,.7,.95,[160,164,166]); F.TXp.bb(Q,z-.6,z+.6,3.45,3.75,.05,.2,LT); }
    F.TXp.bb(L,z-1.8,z+1.8,3.4,3.75,0,.35,shade(STONE[0],.04)); [-1,1].forEach(o=>F.TXp.bb(L,z+o*1.6-.2,z+o*1.6+.2,.05,3.4,0,.3,shade(pick(STONE),.05))); });
  // street end: night deposit and a small arched window
  const h=K.arch(F.TZp,7.0,1.6,4.8,1.4); K.stone(F.TZp,TX0,TX1,.05,1.0,{holes:[...h,[4.2,5.2,1.1,2.0]]}); K.course(F.TZp,TX0,TX1,1.0,TE-.9,{holes:[...h,[4.2,5.2,1.1,2.0]]}); K.stone(F.TZp,TX0,TX1,TE-.9,TE,{h:.45,len:1.6});
  F.TZp.bb(L,4.2,5.2,1.1,2.0,.0,.18,[150,154,156]); F.TZp.bb(L,4.35,5.05,1.6,1.75,.18,.22,DK);
  if(done){ [[TX0,TX1+.15,TZ1-.25,TZ1+.15],[TX1-.25,TX1+.15,TZ0,TZ1+.15]].forEach(([a,b,c,d])=>bb(L,a,b,TE,TE+.45,c,d,shade(STONE[1],.04))); bb(L,TX0,TX1,TE-.1,TE+.05,TZ0,TZ1,[40,40,40]); K.tilesH(TX0+.1,TX1-.25,TZ0+.1,TZ1-.25,TE+.05,{cols:[[96,98,100],[106,108,110]],w:1.4,d:1.4}); trim(F.TZp,TX0,TX1,TE-.45,.4); trim(F.TXp,TZ0,TZ1,TE-.45,.4); }
  mesh(L); if(Q.length) mesh(Q,m.sign);
};
// clock tower: brick shaft with stone bands, clock stage, open belfry, copper pyramid; upto cuts it while it rises
const tower=(H,{upto=WT,clockF=1}={})=>{ const {m,bb,mesh,shade,pick,trim,block,THREE,add}=H, CK=CN(H), RF=roofs(CK), K=kit(H), F=faces(H), L=[];
  const top=Math.min(upto,WE); block(WX0+.1,WX1-.1,WZ0+.1,WZ1-.1,0,top,m.black);
  const sides=[[F.WXp,WZ0,WZ1],[F.WZp,WX0,WX1],[F.WZn,WX0,WX1],[F.WXn,WZ0,WZ1]];
  sides.forEach(([G,a,b],k)=>{ const c=(a+b)/2, holes=k<2?[]:[[c-.45,c+.45,TE+1.5,TE+4.5],[c-.45,c+.45,11.2,13.4]]; K.stone(G,a,b,.05,1.0); K.course(G,a+.35,b-.35,1.0,Math.min(top,15.0),{holes}); [6.4,14.6].forEach(y=>{ if(y<top) K.stone(G,a,b,y,y+.4,{h:.4,len:1.4}); });
    if(k>1&&top>7) G.bb(L,c-.45,c+.45,TE+1.5,TE+4.5,-.04,.06,[14,16,18]); if(k>1&&top>13) G.bb(L,c-.45,c+.45,11.2,13.4,-.04,.06,[14,16,18]);
    // corner pilasters of stone
    [a,b-.35].forEach(s=>{ for(let y=1;y<Math.min(top,15);y+=.96) G.bb(L,s,s+.35,y,y+.46,0,.22,shade(pick(STONE),.05)); });
    if(top>=WE){ K.stone(G,a,b,15.0,WE,{h:.85,len:1.4}); if(clockF&&k<2) K.clock(G,c,16.0,1.3); K.stone(G,a,b,WE,WG,{h:.4,len:1.4}); } });
  if(top>13) { CK.vsign(F.WXp,TCZ,14.0,'银行',{size:2.35}); CK.vsign(F.WZp,TCX,14.0,'银行',{size:2.35}); }
  // tiled eave over the clock stage, then an open bell pavilion with its own upswept roof
  if(top>=WE){ block(WX0+.1,WX1-.1,WZ0+.1,WZ1-.1,WE,WG+.2,m.black); const d=CK.tileroof(RF.shaft), y=d.top; bellposts(CK); CK.tileroof(RF.bell);
    const e=BP-.25; [[-1,0],[1,0],[0,-1],[0,1]].forEach(([i,j])=>{ const a=[TCX+(i?i*e:-e),TCZ+(j?j*e:-e)],b=[TCX+(i?i*e:e),TCZ+(j?j*e:e)]; CK.beam(L,[a[0],y+.9,a[1]],[b[0],y+.9,b[1]],.14,.14,RDC); for(let k=1;k<6;k++){ const x=a[0]+(b[0]-a[0])*k/6,z=a[1]+(b[1]-a[1])*k/6; bb(L,x-.05,x+.05,y,y+.9,z-.05,z+.05,RDC); } CK.beam(L,[a[0],22.0,a[1]],[b[0],22.0,b[1]],.22,.5,[84,104,88]); });
    L.push([H.at(H.cy(.62,1.0,1.5,14),TCX,y+1.55,TCZ),[176,140,64]],[H.at(H.cy(1.05,1.05,.16,14),TCX,y+.86,TCZ),[150,116,52]],[H.at(H.cy(.12,.12,.9,8),TCX,22.1,TCZ),[70,60,44]],[H.at(H.cy(.12,.12,.9,8),TCX,y+.45,TCZ),[70,60,44]]); }
  mesh(L);
};
// drive-up canopy: stone-faced fascia with DRIVE UP, brick piers on the island, tube kiosks, lane arrows
const driveUp=(H,{deck=1,kiosks=1}={})=>{ const {m,bb,mesh,shade,pick,trim,block}=H, CK=CN(H), RF=roofs(CK), K=kit(H), F=faces(H), L=[], Q=[];
  K.tilesH(KX0,KX1,KZ0-1,KZ1+1.5,0,{h:.1,w:2.3,d:1.5});
  bb(L,KI-.7,KI+.7,.1,.4,KZ0+.5,KZ1-.5,[200,198,192]); [KZ0+.3,KZ1-.3].forEach(z=>{ L.push([H.at(H.cy(.18,.18,1.1,10),KI,.65,z),[232,182,40]]); });
  [KZ0+1.5,(KZ0+KZ1)/2,KZ1-1.5].forEach(z=>{ CK.pillars([[KI,z]],.4,KY0,.4); });
  if(kiosks) [-7.6,-.6].forEach(z=>{ bb(L,KI-.35,KI+.35,.4,1.9,z-.4,z+.4,[208,200,184]); bb(L,KI+.35,KI+.55,1.0,1.7,z-.3,z+.3,DK); bb(Q,KI+.5,KI+.58,1.3,1.6,z-.2,z+.2,LT); bb(L,KI-.12,KI+.12,1.9,KY0,z-.12,z+.12,[176,178,180]); bb(L,KI-.45,KI+.45,1.9,2.25,z-.5,z+.5,shade(STONE[0],.04)); });
  [10.6,14.6].forEach(x=>[-9,-2.5].forEach(z=>{ bb(L,x-.12,x+.12,.1,.13,z-.8,z+.8,W); bb(L,x-.4,x+.4,.1,.13,z+.6,z+.8,W); }));
  if(deck){ block(KX0,KX1,KZ0,KZ1,KY0,5.8,m.black); [[F.KXp,KZ0,KZ1],[F.KZp,KX0,KX1],[K.flip(H.face('z',KZ0)),KX0,KX1]].forEach(([G,a,b])=>{ CK.painted(L,G,a,b,KY0,5.7,0,.2); });
    { const d=CK.tileroof(RF.lane); K.tilesH(d.x0-.2,d.x1+.2,d.z0-.2,d.z1+.2,d.top,{cols:[[96,98,100],[106,108,110]],w:1.4,d:1.4}); }
    for(let z=KZ0+1;z<KZ1;z+=2.5) [10.6,14.6].forEach(x=>bb(Q,x-.5,x+.5,KY0-.06,KY0,z,z+.5,LT)); }
  mesh(L); if(Q.length) mesh(Q,m.sign);
};
// ATM kiosk and flag by the corner
const kiosk=H=>{ const {m,bb,mesh,shade,pick,flag}=H, CK=CN(H), K=kit(H), L=[], Q=[], x0=11, x1=13.4, z0=8, z1=10.4;
  bb(L,x0,x1,0,3.0,z0,z1,[40,40,40]); [[H.face('x',x1),z0,z1],[H.face('z',z1),x0,x1],[K.flip(H.face('x',x0)),z0,z1]].forEach(([G,a,b])=>{ K.course(G,a,b,.05,3.0,{holes:G.ax==='x'&&G.p===x1?[[8.7,9.7,1.0,2.2]]:[]}); });
  bb(L,x1,x1+.12,1.0,2.2,8.7,9.7,DK); bb(Q,x1+.1,x1+.14,1.5,2.0,8.8,9.6,[150,200,210]); bb(L,x1,x1+.4,1.0,1.1,8.7,9.7,[160,164,166]); CK.tileroof(roofs(CK).atm); bb(L,x0-.04,x1+.2,2.5,3.0,z0-.04,z1+.2,RDC); bb(Q,x1+.2,x1+.24,2.6,2.9,8.7,9.7,LT);
  mesh(L); mesh(Q,m.sign); flag(9.4,13.4,9.5,0,.85); };

registerBuilding({ id:'cn-shop-bank', name:'Chinese Corner Bank', role:'Corner bank with clock tower and drive-up teller · 4 × 4 tiles', dist:86, ty:8, seed:1191,

build(H){
  const {m,bb,mesh,shade,block}=H, K=kit(H);
  prism(H,hallPlan,0,HE+.1,m.black); hallWalls(H); hallRoof(H); office(H); tellerWing(H); tower(H); driveUp(H); kiosk(H); const CK=CN(H); lionpair(H,CK);
  // forecourt steps at the corner and a narrow paved strip along the street
  K.tilesH(HX0,HX1-CH-.2,HZ1,HZ1+1.4,0,{w:1.2,d:1.4}); K.tilesH(HX1-CH-.2,HX1+2.2,HZ1-CH,HZ1+1.4,0,{w:1.3,d:1.3}); K.tilesH(TX0,KX1,TZ1,TZ1+1.4,0,{w:1.2,d:1.4});
},

// 1: footings and slabs; the vault box and its round door arrive first; first steel and pallets of brick
build1(H){
  const {m,bb,mesh,shade,pick,steelframe,siteboard,PRIMER,block,at,cy}=H, K=kit(H), CK=CN(H), L=[];
  prism(H,hallPlan,0,.5,m.slab); block(OX0,OX1,OZ0,OZ1,0,.5,m.slab); block(TX0,TX1,WZ0,TZ1,0,.5,m.slab); block(WX0-.4,WX1+.4,WZ0-.4,WZ1+.4,0,1.2,m.slab);
  steelframe(HX0+.4,HX1-.4,HZ0+.4,HZ1-CH,HE,{nx:4,nz:3,floors:2,upto:.18}); steelframe(WX0+.6,WX1-.6,WZ0+.6,WZ1-.6,WE,{nx:1,nz:1,floors:4,upto:.14});
  vault(H,0); for(let k=0;k<4;k++) for(let i=0;i<3;i++) bb(L,6+i*1.1,7+i*1.1,.5+k*.5,.95+k*.5,6,7.2,shade(pick(BRICK),.15)); for(let k=0;k<4;k++) bb(L,10,14.6,k*.3,k*.3+.26,-4,-2.8,shade(PRIMER[k%3],.2));
  K.tilesH(KX0,KX1,KZ0-1,KZ1+1.5,0,{h:.1,w:2.3,d:1.5}); [KZ0+1.5,(KZ0+KZ1)/2,KZ1-1.5].forEach(z=>bb(L,KI-.6,KI+.6,.1,.5,z-.6,z+.6,[150,150,146]));
  [[8.4,9.6],[6.2,9.6]].forEach(([x,z],k)=>{ bb(L,x-.95,x+.95,0,.18,z-.9,z+.9,[176,140,90]); for(let j=0;j<3;j++) for(let i=0;i<4;i++) bb(L,x-.9+i*.46,x-.48+i*.46,.18+j*.36,.51+j*.36,z-.85,z+.85,shade(pick(CK.JADE_TILE),.22)); }); CK.pillars(PORCH,0,1.6,.38);
  mesh(L); siteboard(10.5,8,0);
},
// 2: frames of every mass, the tower's frame at full height, scaffold on the street front, first brick courses
build2(H){
  const {m,bb,mesh,shade,pick,steelframe,siteboard,scaffold,block}=H, K=kit(H), CK=CN(H), RF=roofs(CK), F=faces(H), L=[];
  CK.roofframe({...RF.hall,deck:0}); CK.roofframe({...RF.shaft,deck:0}); CK.roofframe(RF.bell); CK.pillars(PORCH,0,10.2,.38); bellposts(CK);
  prism(H,hallPlan,0,.5,m.slab); block(OX0,OX1,OZ0,OZ1,0,.5,m.slab); block(TX0,TX1,WZ0,TZ1,0,.5,m.slab);
  steelframe(HX0+.4,HX1-.4,HZ0+.4,HZ1-CH,HE,{nx:4,nz:3,floors:2}); steelframe(OX0+.4,OX1-.4,OZ0+.4,OZ1,OE,{nx:4,nz:3,floors:2}); steelframe(TX0+.3,TX1-.3,TZ0,TZ1-.3,TE,{nx:2,nz:3,floors:1});
  steelframe(WX0+.4,WX1-.4,WZ0+.4,WZ1-.4,WG+.6,{nx:1,nz:1,floors:6});
  block(HX0+.4,HX1-.4,HZ0+.4,HZ1-CH,5.0,5.3,m.deck);
  K.stone(F.HZp,HX0,HX1-CH,.5,SB); K.course(F.HZp,HX0,HX1-CH,SB,2.6,{holes:HWZ.map(x=>[x-1.3,x+1.3,SB+.2,9])}); K.stone(F.HXn,HZ0,HZ1,.5,SB); K.course(F.HXn,HZ0,HZ1,SB,3.4,{}); K.stone(F.OXn,OZ0,OZ1,.5,1.0); K.course(F.OXn,OZ0,OZ1,1.0,2.4,{});
  vault(H,1); scaffold(F.HZp,HX0,HX1-CH,HE-1.5,.4);
  driveUp(H,{deck:0,kiosks:0}); [KZ0+1.5,(KZ0+KZ1)/2,KZ1-1.5].forEach(z=>bb(L,KI-.2,KI+.2,KY0,KY1,z-.2,z+.2,[168,84,52])); [KZ0+.3,KZ1-.3].forEach(z=>bb(L,KX0,KX1,KY0+.2,KY0+.7,z-.15,z+.15,[168,84,52])); bb(L,KI-.15,KI+.15,KY0+.2,KY0+.7,KZ0,KZ1,[168,84,52]);
  mesh(L); siteboard(10.5,8,0);
},
// 3: hall and teller wing bricked in, entrance bay and +X cornice missing, tower brick to the clock stage, canopy framed
build3(H){
  const {m,bb,mesh,shade,pick,steelframe,siteboard,scaffold,block}=H, K=kit(H), F=faces(H), L=[];
  const CK=CN(H), RF=roofs(CK);
  prism(H,hallPlan,0,HE+.1,m.black); hallWalls(H,{entrance:0,cornX:0,glassX:0}); hallRoof(H,{units:0,part:.55}); office(H); tellerWing(H,{done:0});
  { const C=corner(H); C.F.bx(-C.hw,C.hw,.5,HE,-.3,0,m.dark); for(let s=-C.hw+.5;s<C.hw;s+=1.4) C.F.bb(L,s-.12,s+.12,.5,HE,0,.2,[168,84,52]); C.K.mesh(L.splice(0)); scaffold(C.F,-C.hw,C.hw,HE-1,.3); }
  tower(H,{upto:15}); steelframe(WX0+.4,WX1-.4,WZ0+.4,WZ1-.4,WG+.6,{nx:1,nz:1,floors:6,brace:0}); CK.roofframe({...RF.shaft,deck:0}); bellposts(CK); CK.roofframe({...RF.bell,part:.5}); scaffold(F.WXp,WZ0-.3,WZ1+.3,14.2,.4);
  driveUp(H,{deck:0}); [KZ0+1.5,(KZ0+KZ1)/2,KZ1-1.5].forEach(z=>bb(L,KI-.2,KI+.2,KY0,KY1,z-.2,z+.2,[168,84,52])); [KZ0+.3,KZ1-.3].forEach(z=>bb(L,KX0,KX1,KY0+.2,KY0+.7,z-.15,z+.15,[168,84,52])); for(let x=KX0+.5;x<KX1;x+=1.6) bb(L,x-.1,x+.1,KY0+.7,KY0+1.0,KZ0,KZ1,[168,84,52]);
  mesh(L); siteboard(10.5,8,0);
},
// 1: gutted: roof gone, brick walls burnt to ragged tops, the entrance arch and vault door stand, the tower is snapped
destroyed1(H){
  const {m,bb,mesh,shade,pick,at,GEO,broken,rubble,scorch,BURNT,trim,steelframe}=H, K=kit(H), F=faces(H), L=[];
  const SOOT=[[96,98,96],[78,79,78],[112,113,110],[64,63,61]], CK=CN(H), RF=roofs(CK);
  scorch(HX0,KX1,OZ0,HZ1);
  broken(F.HZp,HX0,HX1-CH,s=>s<-9?8.4:s<-4?5.0:7.0,{cols:SOOT}); broken(F.HXp,HZ0,HZ1-CH,s=>s>6?6.8:4.4,{cols:SOOT}); broken(K.flip(H.face('x',HX0+.45)),HZ0,HZ1,s=>9.2-Math.abs(s-6)*.3,{cols:SOOT}); broken(K.flip(H.face('z',OZ0+.45)),OX0,OX1,s=>6.4-Math.max(0,s+4)*.3,{cols:SOOT}); broken(K.flip(H.face('x',OX0+.45)),OZ0,OZ1,s=>5.8,{cols:SOOT});
  broken(F.TXp,TZ0,TZ1,s=>s>0?3.6:4.8,{cols:SOOT}); trim(F.HZp,HX0+.5,-10,FR-1.6,.3);
  CK.brokenroof({...RF.hall,x1:-4,z0:-1.5,z1:14,y:6.6,h:1.5,sag:.9,keep:.5,drop:6.4}); CK.brokenroof({...RF.hall,x0:-3.4,x1:2.4,z0:-1.5,z1:9,y:4.6,h:1.4,sag:1.1,keep:.45,drop:4.4}); CK.pillars([PORCH[0]],0,7.4,.38); CK.pillars([PORCH[1]],0,3.1,.38); lionpair(H,CK); CK.tilefall(-13,2,HZ1,HZ1+1.3,40,CK.JADE_TILE); CK.tilefall(3.4,8.6,4.4,11,50,CK.JADE_TILE);
  // the entrance portal survives as a stone arch
  { const C=corner(H),P=[]; [-1,1].forEach(o=>{ for(let y=0;y<5.0;y+=.7) C.F.bb(P,o*1.3+(o>0?0:-.6),o*1.3+(o>0?.6:0),y+.03,y+.67,0,.5,shade(pick(STONE),.08).map(a=>a*.8)); }); for(let k=0;k<=8;k++){ if(k===6) continue; const t=k/8*Math.PI,x=-Math.cos(t)*1.6,y=3.6+Math.sin(t)*1.6; C.F.bb(P,x-.24,x+.24,y-.24,y+.24,0,.5,shade(pick(STONE),.08).map(a=>a*.75)); } for(let k=0;k<3;k++) C.F.bb(P,-2.3,2.3,.2*k,.2*(k+1),.45+(2-k)*.5,.95+(2-k)*.5,shade(pick(STONE),.04).map(a=>a*.7)); C.K.mesh(P); }
  vault(H,2);
  rubble(HX0+.3,HX1-.3,HZ0+.3,HZ1-CH,2.8,170,{ember:.08,cols:[...SOOT,[150,146,138]]}); rubble(OX0+.3,OX1-.3,OZ0+.3,OZ1-.3,2.4,120,{cols:[...SOOT,[150,146,138]]});
  // tower snapped above the clock stage: ragged brick shaft, clock face hanging askew, roof down on the canopy
  [[F.WXp,WZ0,WZ1],[F.WZp,WX0,WX1],[F.WZn,WX0,WX1],[F.WXn,WZ0,WZ1]].forEach(([G,a,b],k)=>broken(G,a,b,s=>k<2?14.5-Math.abs(s-(a+b)/2)*1.2:15.5,{cols:SOOT,t:.5}));
  { const g=GEO(.3,2.6,2.6); g.rotateX(.5); g.rotateZ(.3); g.translate(WX1+.3,12.8,(WZ0+WZ1)/2); L.push([g,[180,170,150]]); }
  CK.brokenroof({...RF.bell,x0:10.4,x1:14.4,z0:-13.8,z1:-9.8,y:2.4,h:2.3,sag:.5,keep:.7,drop:2.4}); CK.brokenroof({...RF.lane,z0:-8,y:3.2,sag:.4,keep:.5,drop:3.1}); L.push([H.at(H.cy(.62,1.0,1.5,14),7.6,.75,7.4,.5,0,1.2),[140,112,56]]);
  // canopy: deck sagging off its piers
  [KZ0+1.5,(KZ0+KZ1)/2].forEach(z=>{ CK.pillars([[KI,z]],.0,KY0-1.2,.4,{q:[92,36,30]}); });
  { const g=GEO(KX1-KX0,.8,KZ1-KZ0-2); g.rotateX(.18); g.rotateZ(-.12); g.translate((KX0+KX1)/2,3.1,(KZ0+KZ1)/2-.6); L.push([g,[56,52,50]]); }
  mesh(L); clean(H);
},
// 2: heap of brick: the vault door and the foot of the tower stand out
destroyed2(H){
  const {m,bb,mesh,shade,pick,GEO,broken,rubble,scorch}=H, K=kit(H), F=faces(H), L=[];
  const SOOT=[[96,98,96],[78,79,78],[112,113,110],[64,63,61]], CK=CN(H), RF=roofs(CK);
  scorch(HX0,KX1,OZ0,HZ1);
  broken(K.flip(H.face('x',HX0+.5)),HZ0,HZ1,s=>2.0,{cols:SOOT}); broken(K.flip(H.face('z',OZ0+.5)),OX0,OX1,s=>1.6,{cols:SOOT}); broken(F.HZp,HX0,HX1-CH,s=>1.4,{cols:SOOT});
  rubble(HX0+.2,HX1-.2,OZ0+.2,HZ1-.2,2.0,240,{cols:[...SOOT,[150,146,138],[200,192,176]]}); rubble(TX0,KX1,KZ0,TZ1,1.0,90,{cols:[...SOOT,[150,146,138]]});
  [[F.WXp,WZ0,WZ1],[F.WZp,WX0,WX1],[F.WZn,WX0,WX1],[F.WXn,WZ0,WZ1]].forEach(([G,a,b])=>broken(G,a,b,s=>3.4,{cols:SOOT,t:.5}));
  vault(H,3); lionpair(H,CK,[2.9]); CK.tilefall(HX0,HX1-1,HZ0,HZ1-1,120,CK.JADE_TILE,1.4); CK.tilefall(TX0,KX1,KZ0,TZ1,70,CK.JADE_TILE,.8);
  CK.brokenroof({...RF.bell,x0:10.4,x1:14.4,z0:-11.8,z1:-7.8,y:.7,h:2.1,sag:.6,keep:.6,drop:.7}); clean(H);
}});

// the bank vault: a steel box and its round door, shown while it goes in and after the fire
function vault(H,st){ const {m,bb,mesh,shade,pick,at,cy,PI}=H, L=[], x=-7, z=5, y=st===0?.5:st===3?0:.5;
  if(st===0){ for(let k=0;k<2;k++) bb(L,x-4.2,x-.2,y,y+.3,z-1.5+k*2,z-1.2+k*2,[176,132,80]); L.push([at(cy(1.7,1.7,.7,20),x-2.2,y+.6,z,0,0,0),[176,180,182]]); L.push([at(cy(1.2,1.2,.75,20),x-2.2,y+.62,z),[150,154,156]]); mesh(L); return; }
  if(st===1||st===2){ bb(L,x-3,x+1,y,y+4.2,z-2.5,z+2.5,[124,128,130]); }
  const dz=st===3?z+1.2:z+2.55, h=st===3?1.71:2.4, tilt=st===3?.35:0;
  L.push([at(cy(1.75,1.75,.5,22),x-1,y+h,dz,PI/2-tilt,0,0),[188,192,194]],[at(cy(1.3,1.3,.56,22),x-1,y+h,dz+.02,PI/2-tilt,0,0),[160,164,166]],[at(cy(.36,.36,.7,10),x-1,y+h,dz+.08,PI/2-tilt,0,0),[96,100,104]]);
  for(let k=0;k<4;k++){ const t=k*PI/2+PI/4; L.push([at(H.GEO(.12,1.3,.12),x-1+Math.cos(t)*.5,y+h+Math.sin(t)*.5,dz+.35,0,0,t+PI/2),[200,204,206]]); }
  mesh(L); }
}
