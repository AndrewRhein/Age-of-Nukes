// Chicago Block Office (city style `office-chicago`), 3 × 3 tiles. Offices.
// Shape comes from the type: an early-1900s Chicago-school office block on a steel skeleton. A two-storey cream
// terracotta base with shop windows and an arched portal on the sunlit +X street, a brown brick shaft of
// three-part "Chicago windows" with oriel bays running up both street fronts, a terracotta attic and a deep copper
// cornice. An octagonal corner turret rises above the cornice to a copper cupola, the skyline mark. The block is a
// U round a light court that opens to the back, roofed at the second floor by a glass skylight. Restored and clean.
{
// ---------- shared by every state (metres) ----------
const X0=-16,X1=16,Z0=-16,Z1=16;
const KX=5, KZ=2;                          // light court open to the +Z street: x -KX..KX, z KZ..Z1, above the base
const BT=10.6, FH=3.7, NF=10;              // base top (6.2 + 4.4), shaft storey, shaft storeys
const ST=BT+NF*FH, AT=ST+3.4;              // shaft top 47.6, attic top / cornice 51.0
const TX=12.4, TZ=12.4, TA=3.9;            // corner turret: centre and apothem (octagon)
const TT=AT+2*FH+.4;                       // turret drum top, two storeys over the cornice
const FL=i=>BT+i*FH;                       // level of shaft storey i
const BAYS=(a,b,n)=>Array.from({length:n},(_,i)=>[a+i*(b-a)/n,a+(i+1)*(b-a)/n]);
const SB=BAYS(Z0,TZ-TA,6), ORI=[1,4];      // +X street bays, the ones carrying an oriel
const WB=BAYS(X0,-KX,3), EB=[[KX,TX-TA]];  // +Z wing ends
const GX=[-15.6,-10.4,-5.2,0,5.2,10.4,15.6];
const inside=(x,z)=>z<=KZ+.3||Math.abs(x)>=KX-.3;
const BRICK=[[132,84,58],[122,76,52],[142,92,64],[114,72,50],[136,88,60]];
const BURNTB=[[86,70,60],[70,60,54],[100,82,70],[62,56,52]];
const TC=[[232,222,198],[222,211,186],[238,230,212],[214,203,178]];
const TCS=[[196,158,118],[186,148,110],[204,168,128],[178,142,106]];
const CU=[[98,156,136],[86,142,124],[112,168,148],[94,150,132]];
const WT=[232,228,216], DK=[52,60,66], LT=[255,226,160], BRZ=[96,74,48];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
// the faces of the block: [face maker, s0, s1, bays, oriel bays, team]
const FACES=H=>{ const {face}=H; return [[face('x',X1),SB,ORI,1],[face('z',Z1),WB,[1],1],[face('z',Z1),EB,[],1],[flip(face('z',Z0)),BAYS(X0,X1,8),[],0],[flip(face('x',X0)),BAYS(Z0,Z1,8),[],0]]; };
const COURT=H=>{ const {face}=H; return [[face('x',-KX),KZ,Z1],[flip(face('x',KX)),KZ,Z1],[face('z',KZ),-KX,KX]]; };

// run fn and raise whatever it added so nothing dips under the ground (rubble pieces are tipped at random)
const lift=(H,fn)=>{ const R0=H.root,n=R0.children.length; fn(); const B=new H.THREE.Box3(); for(let i=n;i<R0.children.length;i++) B.expandByObject(R0.children[i]); const d=Math.max(0,-B.min.y); for(let i=n;i<R0.children.length;i++) R0.children[i].position.y+=d; };

function kit(H){
  const {skin,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,mesh,GEO,GLASS,WARM,R,J,BURNT,dome}=H;
  const brick={tw:1.2,th:1.0,cols:BRICK,mt:m.any}, tc={tw:1.5,th:1.2,cols:TC,mt:m.any}, bbrick={tw:1.2,th:1.0,cols:BURNTB,mt:m.any};
  const L=[],Q=[],P=[];  // trims, lamps, panes
  const lampAt=(F,s,y)=>{ F.bb(L,s-.3,s+.3,y,y+.3,0,.7,DK); F.bb(Q,s-.24,s+.24,y-.14,y,.1,.64,LT); };
  const flush=()=>{ if(L.length) mesh(L); if(Q.length) mesh(Q,m.sign); if(P.length) mesh(P,m.pane); L.length=Q.length=P.length=0; };
  // Chicago window: narrow sash, wide fixed light in two panes, narrow sash; upper sashes in two rows. burnt = empty hole
  const chiwin=(F,a,b,y0,y1,{burnt=0,warm=.12}={})=>{ F.bx(a,b,y0,y1,0,.1,m.black); if(burnt){ if(R()<.25) F.bb(P,a+.1,a+.6,y0+.1,y0+.6,.1,.16,shade(pick(GLASS),.4)); return; }
    const w=b-a, xs=[a,a+w*.2,a+w*.5,a+w*.8,b]; for(let i=0;i<4;i++){ const rows=i===0||i===3?2:1; for(let r=0;r<rows;r++){ const c=y0+(y1-y0)*r/rows,d=y0+(y1-y0)*(r+1)/rows; F.bb(P,xs[i]+.08,xs[i+1]-.08,c+.08,d-.08,.1,.18,shade(pick(R()<warm?WARM:GLASS),.4)); } }
    F.bb(L,a-.05,b+.05,y0-.12,y0+.04,0,.36,shade(WT,.06)); [xs[1],xs[3]].forEach(s=>F.bb(L,s-.09,s+.09,y0,y1,0,.24,shade(WT,.05))); };
  // brick shaft wall: piers and spandrels round the windows of storeys from..to; top(s) cuts it ragged for the ruins
  const shaft=(F,bays,from,to,{burnt=0,top=null,skip=[]}={})=>{ const holes=[],cols=burnt?BURNTB:BRICK;
    bays.forEach(([a,b],k)=>{ for(let i=from;i<to;i++){ const y=FL(i); if(top&&y+3.2>top((a+b)/2)) continue; if(skip.includes(k)&&!burnt) continue; chiwin(F,a+.72,b-.72,y+.85,y+3.25,{burnt}); holes.push([a+.72,b-.72,y+.85,y+3.25]);
      if(!burnt||R()<.85) F.bb(L,a+.62,b-.62,y+.1,y+.85,0,.22,shade(burnt?BURNT[2]:pick(TCS),.12)); } });
    const s0=bays[0][0],s1=bays[bays.length-1][1]; skin(F,s0,s1,FL(from),FL(to),{tw:1.2,th:1.0,cols,mt:m.any,holes,top}); };
  // terracotta base: shop windows below, mezzanine windows above, piers, cornice band
  const base=(F,s0,s1,{door=null,burnt=0,top=null}={})=>{ const n=Math.round((s1-s0)/4.1),e=(s1-s0)/n,holes=[];
    for(let i=0;i<n;i++){ const a=s0+i*e+.75,b=s0+(i+1)*e-.75,c=(a+b)/2; if(door&&c>door[0]&&c<door[1]) continue; holes.push([a,b,.9,5.4],[a,b,6.6,9.6]);
      if(burnt){ F.bx(a,b,.9,5.4,0,.1,m.black); F.bx(a,b,6.6,9.6,0,.1,m.black); continue; }
      F.bx(a,b,.9,5.4,0,.1,m.black); for(let j=0;j<3;j++) for(let r=0;r<2;r++) F.bb(P,a+j*(b-a)/3+.08,a+(j+1)*(b-a)/3-.08,r?4.2:1.0,r?5.3:4.1,.1,.18,shade(pick(R()<.22?WARM:GLASS),.4)); F.bb(L,a,b,4.1,4.2,0,.3,shade(BRZ,.1)); F.bb(L,a-.1,b+.1,.55,.9,0,.4,shade(TC[3],.1));
      chiwin(F,a,b,6.6,9.6,{warm:.18}); F.bb(L,a-.2,b+.2,6.1,6.6,0,.45,shade(TC[2],.08)); }
    skin(F,s0,s1,.02,BT,{tw:1.5,th:1.2,cols:burnt?BURNT:TC,mt:m.any,holes:door?[...holes,[door[0],door[1],0,8.4]]:holes,top});
    if(!burnt){ F.bb(L,s0-.3,s1+.3,BT-.6,BT,0,.7,shade(TC[2],.06)); F.bb(L,s0-.2,s1+.2,0,.35,0,.5,[150,140,124]); } };
  // oriel: angled bay of windows standing 1 m off the wall, storeys from..to
  const PB=(F,sa,da,sb,db,y0,y1,t,q,G=L)=>{ const A=F.ax==='x'?[F.p+da,sa]:[sa,F.p+da],B=F.ax==='x'?[F.p+db,sb]:[sb,F.p+db],l=Math.hypot(B[0]-A[0],B[1]-A[1]),g=GEO(l,y1-y0,t); g.rotateY(-Math.atan2(B[1]-A[1],B[0]-A[0])); g.translate((A[0]+B[0])/2,(y0+y1)/2,(A[1]+B[1])/2); G.push([g,q]); };
  const oriel=(F,c,from,to,{burnt=0,top=null}={})=>{ const w=1.75,d=1.4,FO=face(F.ax,F.p+d);
    for(let i=from;i<to;i++){ const y=FL(i); if(top&&y+3>top(c)) break; if(burnt){ FO.bx(c-w,c+w,y,y+.9,-.3,0,m.rub); FO.bb(L,c-w,c+w,y,y+.85,0,.12,shade(pick(BURNTB),.3)); [-1,1].forEach(s=>PB(F,c+s*w,d,c+s*(w+d),0,y,y+.85,.3,shade(pick(BURNTB),.3))); continue; }
      FO.bx(c-w,c+w,y,y+FH,-.35,0,m.black); chiwin(FO,c-w+.25,c+w-.25,y+.85,y+3.3); FO.bb(L,c-w,c+w,y+.05,y+.85,0,.18,shade(pick(TC),.1)); FO.bb(L,c-w,c+w,y+3.3,y+3.72,0,.2,shade(TC[0],.06));
      [-1,1].forEach(s=>{ const a=c+s*w,b=c+s*(w+d); PB(F,a,d,b,0,y+.85,y+3.3,.12,shade(pick(GLASS),.4),P); PB(F,a,d-.05,b,-.05,y,y+.85,.3,shade(pick(TC),.1)); PB(F,a,d-.05,b,-.05,y+3.3,y+3.72,.3,shade(TC[0],.06)); PB(F,a,d+.05,a+s*.25,d-.2,y,y+3.72,.3,shade(TC[2],.06)); }); }
    if(!burnt){ for(let k=0;k<3;k++) FO.bb(L,c-w+k*.3,c+w-k*.3,BT-k*.55,BT-k*.55+.55,-d,-d+1.05-k*.32,shade(TC[k%2],.06)); FO.bb(L,c-w-.1,c+w+.1,ST,ST+.45,-.2,.25,shade(CU[0],.1)); } };
  // octagonal facet helper: i 0..7, facing angle i*45°, x/z/y/size in its own frame
  const oct=(G,i,r,y0,y1,s0,s1,d,q,cx=TX,cz=TZ)=>{ const th=i*PI/4,s=(s0+s1)/2,x=cx+Math.cos(th)*(r+d/2)+Math.sin(th)*s,z=cz+Math.sin(th)*(r+d/2)-Math.cos(th)*s; G.push([at(GEO(s1-s0,y1-y0,d),x,(y0+y1)/2,z,0,PI/2-th,0),q]); };
  const W8=2*TA*Math.tan(PI/8);
  // corner turret shaft from 0 to h, storeys of the base and shaft, windows in each facet
  const turret=(h,{burnt=0,top=null}={})=>{ const r8=TA/Math.cos(PI/8); add(at(cy(r8-.05,r8-.05,h,8),0,0,0,0,PI/8,0),burnt?m.rub:m.black,TX,h/2,TZ); const G=[],cols=burnt?BURNTB:BRICK;
    for(let i=0;i<8;i++){ const ht=top?Math.min(h,top(i)):h; if(i>=4&&i<=6) { oct(G,i,TA,0,ht,-W8/2,W8/2,.3,shade(pick(cols),.2)); continue; }
      const lev=[0,6.6,...Array.from({length:Math.ceil((ht-BT)/FH)},(_,k)=>FL(k))].filter(y=>y<ht-1);
      lev.forEach((y,k)=>{ const base=y<BT, y1=Math.min(ht,k+1<lev.length?lev[k+1]:ht), wy0=y+(base?.9:.85), wy1=Math.min(y1-.3,y+(base?5:3.25)); const sp=base?TC:(burnt?BURNTB:TC);
        oct(G,i,TA,y,wy0,-W8/2,W8/2,.32,shade(pick(burnt?BURNT:base?TC:TCS),.1)); for(let yy=wy1;yy<y1-.05;yy+=1.0) oct(G,i,TA,yy,Math.min(y1,yy+1.0),-W8/2,W8/2,.3,shade(pick(base?(burnt?BURNT:TC):cols),.2));
        [-1,1].forEach(s=>{ for(let yy=wy0;yy<wy1-.05;yy+=1.0) oct(G,i,TA,yy,Math.min(wy1,yy+1.0),s>0?W8/2-.42:-W8/2,s>0?W8/2:-W8/2+.42,.3,shade(pick(base?(burnt?BURNT:TC):cols),.2)); });
        if(wy1-wy0>.5){ if(burnt) oct(G,i,TA,wy0,wy1,-W8/2+.42,W8/2-.42,.08,[20,18,16]); else { const ww=W8-.84; for(let r=0;r<2;r++) for(let c=0;c<2;c++) oct(P,i,TA+.02,wy0+(wy1-wy0)*r/2+.07,wy0+(wy1-wy0)*(r+1)/2-.07,-ww/2+ww*c/2+.07,-ww/2+ww*(c+1)/2-.07,.12,shade(pick(R()<.14?WARM:GLASS),.4)); } } }); }
    mesh(G); };
  // copper cornice with terracotta dentils and brackets along a face
  const cornice=(F,s0,s1,y,{team=1}={})=>{ if(team) trim(F,s0+.3,s1-.3,y-1.7,.4); F.bb(L,s0-.2,s1+.2,y-1.3,y-.3,0,.4,shade(TC[0],.06));
    for(let s=s0+.3;s<s1-.3;s+=1.25) { F.bb(L,s,s+.32,y-1.0,y-.05,.4,1.1,shade(TC[1],.08)); } for(let s=s0;s<s1;s+=.55) F.bb(L,s,s+.26,y-.3,y,.4,.7,shade(TC[2],.06));
    const G=[],n=Math.round((s1-s0+2.6)/1.2),e=(s1-s0+2.6)/n; for(let k=0;k<n;k++){ const a=s0-1.3+k*e,q=shade(pick(CU),.25); F.bb(G,a+.04,a+e-.04,y,y+.55,0,1.7,q); F.bb(G,a+.04,a+e-.04,y+.55,y+1.15,1.0,1.55,shade(q,.1)); F.bb(G,a+.04,a+e-.04,y+.55,y+.95,-.2,1.0,shade(q.map(v=>v*.9),.1)); } mesh(G); };
  return {brick,tc,bbrick,L,Q,P,lampAt,flush,chiwin,shaft,base,oriel,oct,turret,cornice,PB,W8};
}

registerBuilding({ id:'office-chicago', name:'Chicago Block Office', role:'Office jobs for citizens · 3 × 3 tiles', dist:160, ty:30, seed:1061,

build(H){
  const {skin,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,mesh,GEO,block,unit,pipe,dome,flag,R,J,GLASS,WARM}=H;
  const {brick,tc,L,Q,P,lampAt,flush,chiwin,shaft,base,oriel,oct,turret,cornice,W8}=kit(H);
  const FX=face('x',X1),FZ=face('z',Z1),BZ=flip(face('z',Z0)),BX=flip(face('x',X0));
  // ---------- body: base fills the lot, the shaft is a U round the court ----------
  block(X0,X1,Z0,TZ,0,BT,m.slab); block(X0,TX,TZ,Z1,0,BT,m.slab); block(X0,X1,Z0,KZ,BT,AT,m.slab); block(X0,-KX,KZ,Z1,BT,AT,m.slab); block(KX,X1,KZ,TZ,BT,AT,m.slab); block(KX,TX,TZ,Z1,BT,AT,m.slab);
  const DOOR=[-6,-1.2];
  base(FX,Z0,TZ-TA,{door:DOOR}); base(FZ,X0,TX-TA); base(BZ,X0,X1); base(BX,Z0,Z1);
  FACES(H).forEach(([F,bays,ori])=>{ shaft(F,bays,0,NF,{skip:ori}); ori.forEach(k=>oriel(F,(bays[k][0]+bays[k][1])/2,0,NF)); });
  [[FX,TZ-TA,TZ],[FZ,TX-TA,TX]].forEach(([F,a,b])=>{ skin(F,a,b,BT,AT,brick); skin(F,a,b,.02,BT,{...tc}); });
  // light court in pale glazed brick: plain windows, skylight over the base
  { const W=[[214,212,204],[204,202,194],[222,220,212]], cw={tw:1.2,th:1.0,cols:W,mt:m.any}; COURT(H).forEach(([F,a,b])=>{ const holes=[]; BAYS(a,b,Math.round((b-a)/3)).forEach(([c,d])=>{ for(let i=0;i<NF;i++){ const y=FL(i); F.bx(c+.6,d-.6,y+.9,y+3.1,0,.1,m.black); F.bb(P,c+.7,d-.7,y+1.0,y+3.0,.1,.16,shade(pick(R()<.15?WARM:GLASS),.4)); F.bb(L,c+.5,d-.5,y+.78,y+.9,0,.3,shade(WT,.05)); holes.push([c+.6,d-.6,y+.9,y+3.1]); } }); skin(F,a,b,BT,AT,{...cw,holes}); F.bb(L,a,b,AT,AT+.5,0,.5,shade(TC[0],.05)); });
    bx(-KX,KX,BT,BT+.3,KZ,Z1-.4,m.deck); const G=[]; for(let z=KZ+1.2;z<Z1-2;z+=3){ [-1,1].forEach(s=>{ for(let j=0;j<3;j++) G.push([at(GEO(1.2,.1,2.6),s*(j+.5)*1.25,BT+.95-j*.4,z+1.3,0,0,-s*.32),shade(pick(GLASS),.4)]); }); bb(L,-.15,.15,BT+.3,BT+1.6,z,z+2.7,[150,150,146]); } mesh(G,m.pane); }
  // ---------- attic and cornice ----------
  FACES(H).forEach(([F,bays,ori,team])=>{ const a=bays[0][0],b=bays[bays.length-1][1],holes=[]; bays.forEach(([c,d])=>{ const s=(c+d)/2; F.bx(s-1.1,s+1.1,ST+.7,ST+2.3,0,.1,m.black); F.bb(P,s-1.0,s-.06,ST+.8,ST+2.2,.1,.16,shade(pick(GLASS),.4)); F.bb(P,s+.06,s+1.0,ST+.8,ST+2.2,.1,.16,shade(pick(GLASS),.4)); holes.push([s-1.1,s+1.1,ST+.7,ST+2.3]); });
    skin(F,a,b,ST,AT,{...tc,th:1.15,holes}); cornice(F,a,b,AT,{team}); });
  { const y=AT+1.15; [[X0,X1,Z0,KZ],[X0,-KX,KZ,Z1],[KX,X1,KZ,Z1]].forEach(([a,b,c,d])=>bx(a+.4,b-.4,AT,y-.1,c+.4,d-.4,m.deck)); }
  // ---------- portal on the street front ----------
  { const [a,b]=DOOR,c=(a+b)/2; FX.bx(a,b,0,8.4,-.4,0,m.black); const G=[]; FX.bb(G,a-.9,a,0,8.4,0,.7,shade(TC[2],.06)); FX.bb(G,b,b+.9,0,8.4,0,.7,shade(TC[2],.06)); for(let k=0;k<7;k++){ const t=k/6*PI,x0=c-Math.cos(t)*(b-a)/2*1.15,y0=6+Math.sin(t)*2.2; FX.bb(G,x0-.42,x0+.42,y0,y0+.75,0,.8,shade(TC[k%2],.06)); } FX.bb(G,c-.35,c+.35,8.3,9.4,0,.9,shade(TC[0],.04)); FX.bb(G,a-1,b+1,9.4,9.8,0,1.0,shade(TC[2],.04)); mesh(G);
    FX.bb(P,a+.2,b-.2,5.3,7.6,-.3,-.2,shade(GLASS[3],.2)); for(let k=0;k<3;k++) FX.bb(L,a+.3+k*(b-a-.6)/3+.05,a+.3+(k+1)*(b-a-.6)/3-.05,.1,4.9,-.3,-.18,shade(BRZ,.15)); FX.bb(L,a+.2,b-.2,4.9,5.3,-.3,-.1,shade(BRZ,.1)); lampAt(FX,a-1.3,4.8); lampAt(FX,b+1.3,4.8); bx(X1,X1+1.4,0,.25,a-.6,b+.6,m.slab); }
  // side door and lamps on the shaded front, under the court
  { const s=0; FZ.bx(s-1.2,s+1.2,.1,3.4,-.1,.12,m.black); FZ.bb(L,s-1.1,s+1.1,.1,3.3,.05,.2,shade(BRZ,.1)); FZ.bb(L,s-2,s+2,3.7,3.95,0,1.6,shade(BRZ,.1)); lampAt(FZ,s-1.8,3.5); lampAt(FZ,s+1.8,3.5); }
  // ---------- corner turret with copper cupola ----------
  turret(TT); { const G=[],r8=TA/Math.cos(PI/8); for(let i=0;i<8;i++){ oct(G,i,TA,TT,TT+.5,-W8/2-.2,W8/2+.2,.6,shade(pick(TC),.06)); oct(G,i,TA,AT,AT+.6,-W8/2-.3,W8/2+.3,1.2,shade(pick(CU),.15)); oct(G,i,TA,AT-1.3,AT,-W8/2,W8/2,.5,shade(pick(TC),.06)); }
    add(at(cy(r8+.32,r8+.32,.5,8),0,0,0,0,PI/8,0),m.team,TX,TT-1.2,TZ);
    add(at(cy(r8-.4,r8-.4,2.2,8),0,0,0,0,PI/8,0),m.slab,TX,TT+1.6,TZ); for(let i=0;i<8;i++){ oct(G,i,TA-.7,TT+.5,TT+.9,-W8/2+.4,W8/2-.4,.4,shade(pick(TC),.06)); oct(G,i,TA-.7,TT+2.3,TT+2.7,-W8/2+.4,W8/2-.4,.5,shade(pick(TC),.06)); oct(P,i,TA-.75,TT+1.0,TT+2.2,-.5,.5,.12,shade(pick(GLASS),.3)); [-1,1].forEach(s=>oct(G,i,TA-.7,TT+.9,TT+2.3,s*(W8/2-.4)-.45*(s>0),s*(W8/2-.4)+.45*(s<0)*1,.3,shade(pick(TC),.06))); } mesh(G);
    const rd=r8-.5,yd=TT+2.7; dome(TX,yd,TZ,rd,{q:CU,n:16,rows:5,sy:1.5}); const yl=yd+rd*1.5; add(cy(.7,.8,.3,8),m.slab,TX,yl,TZ); for(let i=0;i<8;i++){ const t=i*PI/4; bb(L,TX+Math.cos(t)*.62-.07,TX+Math.cos(t)*.62+.07,yl,yl+1.4,TZ+Math.sin(t)*.62-.07,TZ+Math.sin(t)*.62+.07,shade(TC[0],.05)); } add(new THREE.ConeGeometry(.95,1.2,8),m.plateG,TX,yl+2,TZ); add(cy(.07,.07,2.6,6),m.dark,TX,yl+3.6,TZ); add(new THREE.SphereGeometry(.28,8,6),m.yel,TX,yl+4.9,TZ); }
  // ---------- roof: brick lift house with copper cap, skylights, roof plant, flag ----------
  { const y=AT+1.05,x0=-4,x1=2,z0=-12,z1=-6,h=4.4; block(x0,x1,z0,z1,y,y+h,m.slab); skin(face('x',x1),z0+.05,z1-.05,y,y+h,{...brick,holes:[[z0+1.6,z0+3.2,y,y+2.6]]}); skin(face('z',z1),x0+.05,x1-.05,y,y+h,brick); skin(flip(face('x',x0)),z0+.05,z1-.05,y,y+h,brick); skin(flip(face('z',z0)),x0+.05,x1-.05,y,y+h,brick);
    face('x',x1).bb(L,z0+1.7,z0+3.1,y,y+2.5,0,.15,[70,92,80]); lampAt(face('x',x1),z0+2.4,y+2.8); [[1],[-1]].forEach(([s])=>H.roof([x0-.4,y+h+1.4,(z0+z1)/2],[x1-x0+.8,0,0],[0,-1.4,s*((z1-z0)/2+.4)],m.sheetX,1.2,1.4,'green'));
    { const g=H.extrude([[z0-.4,y+h],[z1+.4,y+h],[(z0+z1)/2,y+h+1.3]],x1-x0,m.slab,0,H.root,0); g.rotation.y=-PI/2; g.position.x=(x0+x1)/2; }
    unit(9,y,-9,2.6,1.3,3,2); unit(-11,y,-12.4,2.2,1.1,2.2); unit(-11,y,8,2.4,1.2,2.6); [[-13,-4],[6,-3],[9.4,5]].forEach(([x,z])=>{ const G=[]; for(let i=0;i<2;i++) for(let j=0;j<2;j++) bb(G,x+i*1.2,x+i*1.2+1.1,y+.2,y+.75,z+j*1.2,z+j*1.2+1.1,shade(pick(GLASS),.3)); mesh(G,m.pane); bb(L,x-.2,x+2.6,y,y+.3,z-.2,z+2.6,[150,146,140]); });
    flag(X1-1.8,-3.6,7.5,y,.8); }
  flush();
},

// 1: caissons and grillage poured, first tier of primed steel up, brick and terracotta stacked on site
build1(H){
  const {m,bb,bx,shade,pick,mesh,face,siteboard,PRIMER,YEL}=H; const G=[];
  bx(X0-.4,X1+.4,0,.6,Z0-.4,Z1+.4,m.slab);
  GX.forEach(x=>GX.forEach(z=>{ const h=(x+z)>2?6.8:4.2; bb(G,x-.25,x+.25,.6,.6+h,z-.25,z+.25,shade(pick(PRIMER),.18)); bb(G,x-.6,x+.6,.6,.9,z-.6,z+.6,[150,148,142]); if(h>5&&x<15) bb(G,x,x+5.2,6.6,7,z-.15,z+.15,shade(pick(PRIMER),.18)); }));
  for(let i=0;i<5;i++) for(let j=0;j<3;j++) bb(G,-12+i*1.3,-11+i*1.3,.6,1.6+(j%2)*.2,4+j*1.3,5+j*1.3,shade(pick(BRICK),.2));
  for(let i=0;i<4;i++) bb(G,-12+i*1.6,-10.6+i*1.6,.6,1.4,-12,-10.6,shade(pick(TC),.1));
  for(let i=0;i<6;i++) bb(G,1,11,.6+(i>>1)*.36,.92+(i>>1)*.36,-8+(i%2)*.6,-7.6+(i%2)*.6,shade(pick(PRIMER),.2));
  [[X0,Z0],[X1,Z0],[X0,Z1],[X1,Z1]].forEach(([x,z])=>bb(G,x-.12,x+.12,.6,1.8,z-.12,z+.12,YEL));
  mesh(G); siteboard(X1-.6,-12,.6);
},

// 2: the steel skeleton rising tier by tier, tower crane in the court, terracotta base going on
build2(H){
  const {m,bb,bx,shade,pick,mesh,face,skin,siteboard,scaffold,PRIMER,lattice,bg}=H; const {base,flush}=kit(H); const G=[];
  bx(X0-.4,X1+.4,0,.6,Z0-.4,Z1+.4,m.slab);
  const top=(x,z)=>x>8?7:z>KZ?9:11;                         // storeys of steel up per column line
  GX.forEach(x=>GX.forEach(z=>{ if(!inside(x,z)) return; bb(G,x-.25,x+.25,.6,FL(top(x,z))+1.6,z-.25,z+.25,shade(pick(PRIMER),.15)); }));
  for(let i=-1;i<=11;i++){ const y=i<0?6.2:FL(i); for(let a=0;a<6;a++) GX.forEach(z=>{ const x=GX[a],x2=GX[a+1]; if(!inside(x,z)||!inside(x2,z)||i>=top(x,z)||i>=top(x2,z)) return; bb(G,x,x2,y-.4,y,z-.15,z+.15,shade(pick(PRIMER),.15)); });
    for(let a=0;a<6;a++) GX.forEach(x=>{ const z=GX[a],z2=GX[a+1]; if(!inside(x,z)||!inside(x,z2)||i>=top(x,z)||i>=top(x,z2)) return; bb(G,x-.15,x+.15,y-.4,y,z,z2,shade(pick(PRIMER),.15)); }); }
  for(let i=0;i<7;i++){ const y=FL(i); bx(X0+.4,X1-.4,y-.6,y-.4,Z0+.4,KZ,m.slab); }
  mesh(G); base(face('x',X1),Z0,TZ-TA,{door:[-6,-1.2]}); base(face('z',Z1),X0,-6);
  scaffold(face('z',Z1),-6,TX-TA,9.5);
  { const x=0,z=9,h=FL(13),Y=[222,160,38],C=[]; lattice(C,[x,.6,z],[x,h,z],[1,0,0],[0,0,1],.8,Y); lattice(C,[x-5,h+1.1,z],[x+15,h+1.1,z],[0,1,0],[0,0,1],.55,Y,.1); C.push([bg([x,h+5.4,z],[x+12,h+1.7,z],.07,.07,4),[60,54,44]],[bg([x,h+5.4,z],[x-4.2,h+1.7,z],.07,.07,4),[60,54,44]]); [-.7,.7].forEach(o=>C.push([bg([x+o,h+1.7,z],[x,h+5.4,z],.13,.13,4),Y])); bb(C,x-1.6,x+1.6,.6,1.1,z-1.6,z+1.6,[150,148,140]);
    const hx=x+11; for(let k=0;k<3;k++) bb(C,hx-3,hx+3,h-12.6-k*.3,h-12.35-k*.3,z-.15+k*.05,z+.15,shade(pick(PRIMER),.1)); mesh(C);
    bx(x-5,x-3,h-.6,h+1.2,z-.9,z+.9,m.slab); bx(x+.8,x+2.2,h-1.6,h+.3,z+.6,z+2,m.yel); bx(hx-.6,hx+.6,h+.2,h+.6,z-.6,z+.6,m.dark); H.bar([hx,h+.2,z],[hx,h-12.1,z],.05,m.dark,4); }
  siteboard(X1+.1,-12,.6); flush();
},

// 3: shaft bricked to the eighth floor, top storeys, attic and cornice missing, cupola only steel ribs
build3(H){
  const {m,bb,bx,shade,pick,mesh,face,skin,siteboard,scaffold,PRIMER,block,bg,PI}=H; const {base,shaft,oriel,turret,flush}=kit(H);
  const FX=face('x',X1),FZ=face('z',Z1),BZ=flip(face('z',Z0)),BX=flip(face('x',X0)), UP=8;
  bx(X0-.4,X1+.4,0,.3,Z0-.4,Z1+.4,m.slab);
  block(X0,X1,Z0,TZ,0,BT,m.slab); block(X0,TX,TZ,Z1,0,BT,m.slab); block(X0,X1,Z0,KZ,BT,FL(UP),m.slab); block(X0,-KX,KZ,Z1,BT,FL(UP),m.slab); block(KX,X1,KZ,TZ,BT,FL(UP),m.slab); block(KX,TX,TZ,Z1,BT,FL(UP),m.slab);
  base(FX,Z0,TZ-TA,{door:[-6,-1.2]}); base(FZ,X0,TX-TA); base(BZ,X0,X1); base(BX,Z0,Z1);
  FACES(H).forEach(([F,bays,ori])=>{ shaft(F,bays,0,UP,{skip:ori}); ori.forEach(k=>oriel(F,(bays[k][0]+bays[k][1])/2,0,UP-1)); });
  [[FX,TZ-TA,TZ],[FZ,TX-TA,TX]].forEach(([F,a,b])=>{ skin(F,a,b,BT,FL(UP),{tw:1.2,th:1.0,cols:BRICK,mt:m.any}); skin(F,a,b,.02,BT,{tw:1.5,th:1.2,cols:TC,mt:m.any}); });
  COURT(H).forEach(([F,a,b])=>skin(F,a,b,BT,FL(5),{tw:1.2,th:1.0,cols:[[214,212,204],[204,202,194]],mt:m.any}));
  { const G=[]; GX.forEach(x=>GX.forEach(z=>{ if(!inside(x,z)) return; bb(G,x-.25,x+.25,FL(UP),AT,z-.25,z+.25,shade(pick(PRIMER),.15)); })); [FL(9),FL(10),AT].forEach(y=>{ [Z0+.4,KZ-.3].forEach(z=>bb(G,X0+.4,X1-.4,y-.4,y,z-.15,z+.15,shade(pick(PRIMER),.15))); [X0+.4,X1-.4,-KX+.3,KX-.3].forEach(x=>bb(G,x-.15,x+.15,y-.4,y,Z0+.4,Z1-.4,shade(pick(PRIMER),.15))); [Z1-.4].forEach(z=>{ bb(G,X0+.4,-KX+.3,y-.4,y,z-.15,z+.15,shade(pick(PRIMER),.15)); bb(G,KX-.3,X1-.4,y-.4,y,z-.15,z+.15,shade(pick(PRIMER),.15)); }); }); mesh(G); bx(X0+.4,X1-.4,FL(9)-.6,FL(9)-.4,Z0+.4,KZ,m.slab); }
  turret(TT); { const G=[],r=TA/Math.cos(PI/8)-.4; for(let i=0;i<8;i++){ const t=i*PI/4+PI/8; G.push([bg([TX+Math.cos(t)*r,TT,TZ+Math.sin(t)*r],[TX+Math.cos(t)*r*.6,TT+r*1.1,TZ+Math.sin(t)*r*.6],.12,.12,4),shade(pick(PRIMER),.1)],[bg([TX+Math.cos(t)*r*.6,TT+r*1.1,TZ+Math.sin(t)*r*.6],[TX,TT+r*1.5,TZ],.12,.12,4),shade(pick(PRIMER),.1)]); } mesh(G); }
  scaffold(FZ,X0,-KX,FL(UP)+1); scaffold(FX,Z0,-7,FL(UP)+1); siteboard(X1+.1,-12,.3); flush();
},

// 1: burnt-out shell: brick walls stand with empty windows, floors and roof gone, cupola fallen, cornice ripped
destroyed1(H){
  const {m,bb,bx,shade,pick,mesh,face,skin,broken,rubble,scorch,BURNT,bg,R,J,PI,trim}=H; const {base,shaft,oriel,turret,flush}=kit(H);
  const FX=face('x',X1),FZ=face('z',Z1),BZ=flip(face('z',Z0)),BX=flip(face('x',X0));
  scorch(X0-.4,X1+.4,Z0-.4,Z1+.4); bx(X0-.4,X1+.4,0,.3,Z0-.4,Z1+.4,m.rub);
  const tX=s=>FL(7)-Math.max(0,s+2)*.8+Math.sin(s*.9)*1.6, tZ=s=>FL(5)+Math.max(0,-s-5)*.9+Math.cos(s)*1.4, tB=s=>FL(6)+Math.sin(s*.5)*3;
  bx(X0+.8,X1-.8,0,FL(2),Z0+.8,KZ-.8,m.rub); bx(X0+.8,-KX-.8,0,FL(1),KZ,Z1-.8,m.rub); bx(KX+.8,X1-.8,0,FL(1),KZ,Z1-.8,m.rub);
  base(FX,Z0,TZ-TA,{burnt:1}); base(FZ,X0,TX-TA,{burnt:1,top:s=>BT-1.5+Math.sin(s)*1.5}); base(BZ,X0,X1,{burnt:1}); base(BX,Z0,Z1,{burnt:1});
  FACES(H).forEach(([F,bays,ori],k)=>{ const t=k===0?tX:k<3?tZ:tB; shaft(F,bays,0,NF,{burnt:1,top:t}); ori.forEach(j=>oriel(F,(bays[j][0]+bays[j][1])/2,0,NF,{burnt:1,top:t})); });
  COURT(H).forEach(([F,a,b])=>skin(F,a,b,BT,FL(4),{tw:1.2,th:1.0,cols:BURNTB,mt:m.any,top:s=>FL(2)+Math.abs(Math.sin(s*.6))*8}));
  { const G=[]; for(let x=X0+3;x<X1-2;x+=5.2) for(let z=Z0+3;z<Z1-2;z+=5.2){ if(!inside(x,z)) continue; const h=FL(2)+R()*FL(3); G.push([bg([x,0,z],[x+J(1.2),h,z+J(1.2)],.22,.22,4),shade(pick(BURNT),.2)]); if(R()<.5) G.push([bg([x,h-1,z],[x+3+R()*2,h-3-R()*6,z+J(2)],.16,.16,4),shade(BURNT[1],.2)]); } mesh(G); }
  turret(FL(8),{burnt:1,top:i=>FL(8)-i*1.3}); trim(face('x',X1),-14,-10,BT-.4,.5);
  { const G=[],r=3.6; for(let i=0;i<8;i++){ const t=i*PI/4; G.push([bg([TX-1+Math.cos(t)*1.2,.6,TZ-8+Math.sin(t)*1.6],[TX-1+Math.cos(t)*r,.4+R()*2.2,TZ-8+Math.sin(t)*r],.14,.14,4),shade(pick(CU),.25)]); } mesh(G); }
  lift(H,()=>rubble(X0,X1,Z0,KZ,4.4,220,{ember:.08})); lift(H,()=>rubble(-KX,KX,KZ,Z1,3,80,{ember:.06})); flush();
},

// 2: heap of brick and terracotta, the turret stump and a corner of the base standing
destroyed2(H){
  const {m,bx,face,broken,rubble,scorch,bg,shade,pick,mesh,R,J,PI}=H; const {turret}=kit(H);
  scorch(X0-.4,X1+.4,Z0-.4,Z1+.4); bx(X0-.4,X1+.4,0,.3,Z0-.4,Z1+.4,m.rub);
  lift(H,()=>rubble(X0,X1,Z0,Z1,8.6,560,{cols:[...BURNTB,[150,140,124],[196,186,164],[120,80,60]]}));
  turret(11,{burnt:1,top:i=>11.4-i*.9});
  broken(face('z',Z0+.4),X0,X1,s=>4+Math.max(0,-s)*.3,{cols:BURNTB}); broken(face('x',X0+.4),Z0,Z1,s=>5.8-Math.abs(s)*.2,{cols:BURNTB});
  const G=[]; for(let i=0;i<7;i++){ const t=i*PI/3.5; G.push([bg([2+Math.cos(t)*1.4,.6,2+Math.sin(t)*1.4],[2+Math.cos(t)*3.6,.4+R()*2,2+Math.sin(t)*3.6],.14,.14,4),shade(pick(CU),.25)]); } mesh(G);
}});
}
