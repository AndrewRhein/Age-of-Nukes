// French bank (fr-office-chicago), 3 × 3 tiles: the same plan as `office-chicago`. Kept: the U round a glass-roofed light court, the two-storey
// stone base with shop windows and the arched door on the sunlit street, the oriel bays, and the domed corner turret.
// French: a Haussmann block. Cream limestone in courses over a deep channelled base, tall casements with iron guards, long iron balconies on the
// second and the last floor, a steep slate roof with stone dormers and round windows over them, a clock gable on the street, a zinc dome with a
// slate lantern on the corner rotunda, rows of clay chimney pots, BANQUE over the door.
{
// ---------- shared by every state (metres) ----------
const X0=-16,X1=16,Z0=-16,Z1=16;
const KX=5, KZ=2;                          // light court open to the +Z street: x -KX..KX, z KZ..Z1, above the base
const BT=10.6, FH=3.7, NF=9, OT=7;         // base top (6.2 + 4.4), shaft storey, shaft storeys, storeys the oriels climb
const ST=BT+NF*FH, AT=ST+1.1;              // shaft top 43.9, cornice and eave 45.0
const MH=6.8, RT=AT+MH;                    // slate roof, its flat deck 51.8
const TX=12.4, TZ=12.4, TA=3.9;            // corner turret: centre and apothem (octagon)
const TT=AT+2*FH+.4;                       // turret drum top, two storeys over the cornice
const FL=i=>BT+i*FH;                       // level of shaft storey i
const BAYS=(a,b,n)=>Array.from({length:n},(_,i)=>[a+i*(b-a)/n,a+(i+1)*(b-a)/n]);
const SB=BAYS(Z0,TZ-TA,6), ORI=[1,4];      // +X street bays, the ones carrying an oriel
const WB=BAYS(X0,-KX,3), EB=[[KX,TX-TA]];  // +Z wing ends
const GX=[-15.6,-10.4,-5.2,0,5.2,10.4,15.6];
const inside=(x,z)=>z<=KZ+.3||Math.abs(x)>=KX-.3;
const BRICK=[[214,202,174],[206,193,164],[222,211,186],[198,186,158],[217,206,180]];      // limestone
const BURNTB=[[150,140,120],[112,103,90],[176,164,138],[84,77,69]];
const RUBB=[[150,140,120],[112,103,90],[84,77,69],[128,118,102]];
const TC=[[208,196,168],[199,186,157],[217,206,180],[190,177,149]];                          // limestone of the base and trims
const CU=[[136,145,151],[126,135,142],[148,156,161],[117,127,134]];                       // zinc
const WT=[230,219,194], IRON=[48,54,56], DK=[52,60,66], LT=[255,226,160], BRZ=[58,84,68];
let flip=null; const RC=H=>{ const C=FR(H); flip=C.flip; return C; };   // C = shared French parts; flip = the wall facing the other way
// the slate roof: one skirt per arm of the U, the arms a hand lower so no two slopes lie in one plane
const RFS=()=>{ const o={h:MH,run:2.5,over:.45,kind:'skirt',mat:'slate',snow:0,band:1}; return [{x0:X0,x1:X1,z0:Z0,z1:KZ,y:AT,...o},{x0:X0+.05,x1:-KX,z0:KZ-6,z1:Z1,y:AT-.07,...o},{x0:KX,x1:X1-.05,z0:KZ-6,z1:TZ+.6,y:AT-.07,...o},{x0:KX,x1:TX+.6,z0:KZ-6,z1:Z1,y:AT-.14,...o}]; };
// where dormers stand: [roof, side, centres]
const LUC=[[0,'x+',[-14.1,-10,-1.7]],[2,'x+',[2.4,6.4]],[1,'z+',[-13.6,-10.5,-7.4]],[3,'z+',[6.6]],[0,'z-',[-14,-10,-6,-2,2,6,10,14]],[0,'x-',[-14,-10,-6,-2]],[1,'x-',[2,6,10,14]],[1,'x+',[5,9,13]],[3,'x-',[5,9,13]]];
// the faces of the block: [face maker, s0, s1, bays, oriel bays, team]
const FACES=H=>{ const {face}=H; return [[face('x',X1),SB,ORI,1],[face('z',Z1),WB,[1],1],[face('z',Z1),EB,[],1],[flip(face('z',Z0)),BAYS(X0,X1,8),[],0],[flip(face('x',X0)),BAYS(Z0,Z1,8),[],0]]; };
const COURT=H=>{ const {face}=H; return [[face('x',-KX),KZ,Z1],[flip(face('x',KX)),KZ,Z1],[face('z',KZ),-KX,KX]]; };

// run fn and raise whatever it added so nothing dips under the ground (rubble pieces are tipped at random)
const lift=(H,fn)=>{ const R0=H.root,n=R0.children.length; fn(); const B=new H.THREE.Box3(); for(let i=n;i<R0.children.length;i++) B.expandByObject(R0.children[i]); const d=Math.max(0,-B.min.y); for(let i=n;i<R0.children.length;i++) R0.children[i].position.y+=d; };

function kit(H){
  const C=RC(H);
  const {skin,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,mesh,GEO,GLASS,WARM,R,J,BURNT,dome}=H;
  const brick={tw:1.2,th:1.0,cols:BRICK,mt:m.any}, tc={tw:1.5,th:1.2,cols:TC,mt:m.any}, bbrick={tw:1.2,th:1.0,cols:BURNTB,mt:m.any};
  const L=[],Q=[],P=[];  // trims, lamps, panes
  const lampAt=(F,s,y)=>{ F.bb(L,s-.3,s+.3,y,y+.3,0,.7,DK); F.bb(Q,s-.24,s+.24,y-.14,y,.1,.64,LT); };
  const flush=()=>{ if(L.length) mesh(L); if(Q.length) mesh(Q,m.sign); if(P.length) mesh(P,m.pane); L.length=Q.length=P.length=0; };
  // Chicago window: narrow sash, wide fixed light in two panes, narrow sash; upper sashes in two rows. burnt = empty hole
  const chiwin=(F,a,b,y0,y1,{burnt=0,warm=.12}={})=>{ F.bx(a,b,y0,y1,0,.1,m.black); if(burnt){ if(R()<.25) F.bb(P,a+.1,a+.6,y0+.1,y0+.6,.1,.16,shade(pick(GLASS),.4)); return; }
    const w=b-a, xs=[a,a+w*.2,a+w*.5,a+w*.8,b]; for(let i=0;i<4;i++){ const rows=i===0||i===3?2:1; for(let r=0;r<rows;r++){ const c=y0+(y1-y0)*r/rows,d=y0+(y1-y0)*(r+1)/rows; F.bb(P,xs[i]+.08,xs[i+1]-.08,c+.08,d-.08,.1,.18,shade(pick(R()<warm?WARM:GLASS),.4)); } }
    F.bb(L,a-.05,b+.05,y0-.12,y0+.04,0,.36,shade(WT,.06)); [xs[1],xs[3]].forEach(s=>F.bb(L,s-.1,s+.1,y0,y1,0,.26,shade(IRON,.1))); F.bb(L,a,b,(y0+y1)/2-.07,(y0+y1)/2+.07,0,.24,shade(IRON,.1)); F.bb(L,a-.05,b+.05,y1-.05,y1+.12,0,.3,shade(IRON,.1)); };
  // limestone in courses with one tall casement per bay and storey; iron guards, richer frames on the second floor; top(s) cuts it ragged for the ruins
  const shaft=(F,bays,from,to,{burnt=0,top=null,skip=[]}={})=>{ const s0=bays[0][0],s1=bays[bays.length-1][1],w=1.75,h=2.6,PP=[]; bays.forEach(([a,b],k)=>{ for(let i=from;i<to;i++) if(!(skip.includes(k)&&i<OT)&&(!top||FL(i)+3.6<top((a+b)/2))) PP.push([(a+b)/2,FL(i)+1.75,i]); });
    if(burnt){ C.brokenwall(F,s0,s1,top,{kind:'ashlar',y0:FL(from),holes:C.holes(PP,w,h)}); PP.forEach(([s,y])=>{ F.bx(s-w/2,s+w/2,y-h/2,y+h/2,0,.06,m.black); [[s-w/2-.22,s-w/2],[s+w/2,s+w/2+.22]].forEach(([a,b])=>F.bb(L,a,b,y-h/2,y+h/2,0,.26,shade([168,158,136],.12))); F.bb(L,s-w/2-.3,s+w/2+.3,y+h/2,y+h/2+.24,0,.34,shade([158,148,128],.12)); }); return; }
    const q=i=>PP.filter(p=>p[2]===i).map(p=>[p[0],p[1]]); for(let i=from;i<to;i++) C.fenetres(F,q(i),w,h,{style:i===1?'corniche':i===NF-1?'plain':'stone',rail:i===1||i===OT?0:1,warm:.1,ny:4}); C.wall(F,s0,s1,FL(from),FL(to),'ashlar',{len:2.05,h:.925,holes:C.holes(PP,w,h)});
    [1,OT].forEach(i=>{ if(from<=i&&to>i){ C.stringcourse(F,s0,s1,FL(i)-.05,{h:.4,d:.4}); if(skip.length&&i<OT){ let a=s0+.3; skip.forEach(k=>{ C.balcon(F,a,bays[k][0]+.35,FL(i)+.36,{d:.8}); a=bays[k][1]-.35; }); C.balcon(F,a,s1-.3,FL(i)+.36,{d:.8}); } else C.balcon(F,s0+.3,s1-.3,FL(i)+.36,{d:.9}); } }); };
  // terracotta base: shop windows below, mezzanine windows above, piers, cornice band
  const base=(F,s0,s1,{door=null,burnt=0,top=null}={})=>{ const n=Math.round((s1-s0)/4.1),e=(s1-s0)/n,holes=[];
    for(let i=0;i<n;i++){ const a=s0+i*e+.75,b=s0+(i+1)*e-.75,c=(a+b)/2; if(door&&c>door[0]&&c<door[1]) continue; holes.push([a,b,.9,5.4],[a,b,6.6,9.6]);
      if(burnt){ F.bx(a,b,.9,5.4,0,.1,m.black); F.bx(a,b,6.6,9.6,0,.1,m.black); continue; }
      F.bx(a,b,.9,5.4,0,.1,m.black); for(let j=0;j<3;j++) for(let r=0;r<2;r++) F.bb(P,a+j*(b-a)/3+.08,a+(j+1)*(b-a)/3-.08,r?4.2:1.0,r?5.3:4.1,.1,.18,shade(pick(R()<.22?WARM:GLASS),.4)); F.bb(L,a,b,4.1,4.2,0,.3,shade(IRON,.1)); [1,2].forEach(j=>F.bb(L,a+j*(b-a)/3-.07,a+j*(b-a)/3+.07,.9,5.4,.1,.3,shade(IRON,.1))); F.bb(L,a-.1,b+.1,.55,.9,0,.4,shade(TC[3],.1)); F.bb(L,a-.2,b+.2,5.4,5.62,0,.62,shade(IRON,.1));
      chiwin(F,a,b,6.6,9.6,{warm:.12}); F.bb(L,a-.2,b+.2,6.1,6.6,0,.45,shade(TC[2],.08)); }
    { const hs=door?[...holes,[door[0],door[1],0,8.4]]:holes; burnt?C.brokenwall(F,s0,s1,top||(()=>BT),{kind:'refend',holes:hs}):C.wall(F,s0,s1,.02,BT-.4,'refend',{holes:hs}); }
    if(!burnt){ F.bb(L,s0-.3,s1+.3,BT-.42,BT,0,.7,shade(WT,.06)); F.bb(L,s0-.2,s1+.2,0,.35,0,.5,[150,140,124]); } };
  // oriel: angled bay of windows standing 1 m off the wall, storeys from..to
  const PB=(F,sa,da,sb,db,y0,y1,t,q,G=L)=>{ const A=F.ax==='x'?[F.p+da,sa]:[sa,F.p+da],B=F.ax==='x'?[F.p+db,sb]:[sb,F.p+db],l=Math.hypot(B[0]-A[0],B[1]-A[1]),g=GEO(l,y1-y0,t); g.rotateY(-Math.atan2(B[1]-A[1],B[0]-A[0])); g.translate((A[0]+B[0])/2,(y0+y1)/2,(A[1]+B[1])/2); G.push([g,q]); };
  const oriel=(F,c,from,to,{burnt=0,top=null}={})=>{ const w=1.75,d=1.4,FO=face(F.ax,F.p+d);
    for(let i=from;i<to;i++){ const y=FL(i); if(top&&y+3>top(c)) break; if(burnt){ FO.bx(c-w,c+w,y,y+.9,-.3,0,m.rub); FO.bb(L,c-w,c+w,y,y+.85,0,.12,shade(pick(BURNTB),.3)); [-1,1].forEach(s=>PB(F,c+s*w,d,c+s*(w+d),0,y,y+.85,.3,shade(pick(BURNTB),.3))); continue; }
      FO.bx(c-w,c+w,y,y+FH,-.35,0,m.black); chiwin(FO,c-w+.4,c+w-.4,y+.95,y+3.2); FO.bb(L,c-w,c+w,y+.05,y+.85,0,.18,shade(pick(BRICK),.06)); FO.bb(L,c-w,c+w,y+3.3,y+3.72,0,.2,shade(BRICK[0],.06));
      [-1,1].forEach(s=>{ const a=c+s*w,b=c+s*(w+d); PB(F,a,d,b,0,y+.85,y+3.3,.12,shade(pick(GLASS),.4),P); PB(F,a,d-.05,b,-.05,y,y+.85,.3,shade(pick(BRICK),.06)); PB(F,a,d-.05,b,-.05,y+3.3,y+3.72,.3,shade(BRICK[0],.06)); PB(F,a,d+.05,a+s*.25,d-.2,y,y+3.72,.3,shade(BRICK[2],.06)); }); }
    if(!burnt){ for(let k=0;k<3;k++) FO.bb(L,c-w+k*.3,c+w-k*.3,BT-k*.55,BT-k*.55+.55,-d,-d+1.05-k*.32,shade(TC[k%2],.06)); for(let k=0;k<3;k++) FO.bb(L,c-w-.1+k*.35,c+w+.1-k*.35,FL(to)-.05+k*.3,FL(to)+.3+k*.3,-d,.25-k*.4,shade(CU[k],.1)); } };
  // octagonal facet helper: i 0..7, facing angle i*45°, x/z/y/size in its own frame
  const oct=(G,i,r,y0,y1,s0,s1,d,q,cx=TX,cz=TZ)=>{ const th=i*PI/4,s=(s0+s1)/2,x=cx+Math.cos(th)*(r+d/2)+Math.sin(th)*s,z=cz+Math.sin(th)*(r+d/2)-Math.cos(th)*s; G.push([at(GEO(s1-s0,y1-y0,d),x,(y0+y1)/2,z,0,PI/2-th,0),q]); };
  const W8=2*TA*Math.tan(PI/8);
  // corner turret shaft from 0 to h, storeys of the base and shaft, windows in each facet
  const turret=(h,{burnt=0,top=null}={})=>{ const r8=TA/Math.cos(PI/8); add(at(cy(r8-.05,r8-.05,h,8),0,0,0,0,PI/8,0),burnt?m.rub:m.black,TX,h/2,TZ); const G=[],cols=burnt?BURNTB:BRICK;
    for(let i=0;i<8;i++){ const ht=top?Math.min(h,top(i)):h; if(i>=4&&i<=6) { oct(G,i,TA,0,ht,-W8/2,W8/2,.3,shade(pick(cols),.2)); continue; }
      const lev=[0,6.6,...Array.from({length:Math.ceil((ht-BT)/FH)},(_,k)=>FL(k))].filter(y=>y<ht-1);
      lev.forEach((y,k)=>{ const base=y<BT, y1=Math.min(ht,k+1<lev.length?lev[k+1]:ht), wy0=y+(base?.9:.85), wy1=Math.min(y1-.3,y+(base?5:3.25)); const sp=base?TC:(burnt?BURNTB:TC);
        oct(G,i,TA,y,wy0,-W8/2,W8/2,.32,shade(pick(burnt?BURNT:base?TC:BRICK),.1)); for(let yy=wy1;yy<y1-.05;yy+=1.0) oct(G,i,TA,yy,Math.min(y1,yy+1.0),-W8/2,W8/2,.3,shade(pick(base?(burnt?BURNT:TC):cols),.2));
        [-1,1].forEach(s=>{ for(let yy=wy0;yy<wy1-.05;yy+=1.0) oct(G,i,TA,yy,Math.min(wy1,yy+1.0),s>0?W8/2-.42:-W8/2,s>0?W8/2:-W8/2+.42,.3,shade(pick(base?(burnt?BURNT:TC):cols),.2)); });
        if(wy1-wy0>.5){ if(burnt) oct(G,i,TA,wy0,wy1,-W8/2+.42,W8/2-.42,.08,[20,18,16]); else { const ww=W8-.84; for(let r=0;r<2;r++) for(let c=0;c<2;c++) oct(P,i,TA+.02,wy0+(wy1-wy0)*r/2+.07,wy0+(wy1-wy0)*(r+1)/2-.07,-ww/2+ww*c/2+.07,-ww/2+ww*(c+1)/2-.07,.12,shade(pick(R()<.14?WARM:GLASS),.4)); oct(L,i,TA+.02,wy0,wy1,-.08,.08,.2,shade(IRON,.1)); oct(L,i,TA+.02,(wy0+wy1)/2-.08,(wy0+wy1)/2+.08,-ww/2,ww/2,.2,shade(IRON,.1)); } } }); }
    mesh(G); };
  // stone cornice on brackets under the slate eave
  const cornice=(F,s0,s1,{e1=0}={})=>{ C.wall(F,s0,s1,ST,AT-.6,'ashlar',{len:2.05}); C.cornice(F,s0,s1,AT-.02,{h:1.0,d:.62,bs:1.3,e1}); };
  // slate roof with dormers, round windows above them and iron cresting on the street edge. part 'done' or a share boarded over bare rafters
  const roofs=(part='done')=>{ const Z=RFS(); if(part!=='done'){ Z.forEach((r,k)=>C.roofframe({...r,part:k?0:part})); return; } Z.forEach(r=>C.seamroof(r)); LUC.forEach(([k,side,S])=>S.forEach((s,i)=>{ C.lucarne(Z[k],side,s,{t:.06,w:1.75,h:2.9,top:i%2?'seg':'gable'}); if(side[1]==='+') C.oeil(Z[k],side,s,{t:.62,w:1.0,h:1.15}); })); C.crest([X1-2.1,RT+.1,Z0+2.4],[X1-2.1,RT+.1,TZ-3.4],{h:.7}); C.crest([X0+2.4,RT+.1,Z1-2.1],[-KX-2.2,RT+.1,Z1-2.1],{h:.7}); };
  // stone gable with a clock over the middle of the sunlit front, standing on the cornice
  const gable=(s=-5.85)=>{ const F=face('x',X1+.5),w=2.5,y=AT-.1,t=AT+5.1; bx(X1-3.4,X1+.4,y-1.2,t,s-w,s+w,m.slab); C.wall(F,s-w,s+w,y,t,'ashlar',{len:1.5,holes:[[s-1.35,s+1.35,y+1.55,y+4.25]]}); [face('z',s+w),flip(face('z',s-w))].forEach(G=>C.wall(G,X1-3.4,X1+.5,y,t,'ashlar',{len:1.5})); C.horloge(F,s,y+2.9,1.35); C.pilasters(F,[s-w+.35,s+w-.35],y,t,{w:.6,d:.3}); C.pediment(F,s-w-.3,s+w+.3,t,1.7,{}); bx(X1-3.2,X1+.2,t,t+.5,s-w+.4,s+w-.4,m.slab); [-1,1].forEach(e=>H.mesh([[at(new THREE.SphereGeometry(.42,10,8),X1+.2,AT+.75,s+e*(w+.75)),shade(WT,.05)],[at(cy(.25,.42,.8,8),X1+.2,AT+.3,s+e*(w+.75)),shade(WT,.05)]])); };
  // dome of the rotunda. part 'done'|'frame'|'broken'
  const rotdome=(part='done')=>{ C.cloche(TX,TZ,TT+.9,TA+.1,7.0,{n:8,prof:'dome',mat:'zinc',part,epi:0}); if(part!=='broken') C.campanile(TX,TZ,TT+7.6,{r:1.0,h:2.3,roof:2.4,n:8,part}); };
  return {C,roofs,gable,rotdome,brick,tc,bbrick,L,Q,P,lampAt,flush,chiwin,shaft,base,oriel,oct,turret,cornice,PB,W8};
}

registerBuilding({ id:'fr-office-chicago', name:'Bank', role:'Office jobs for citizens · 3 × 3 tiles', dist:160, ty:30, seed:1061,

build(H){
  const {skin,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,mesh,GEO,block,unit,pipe,dome,flag,R,J,GLASS,WARM}=H;
  const {brick,tc,L,Q,P,lampAt,flush,chiwin,shaft,base,oriel,oct,turret,cornice,W8,C,roofs,gable,rotdome}=kit(H);
  const FX=face('x',X1),FZ=face('z',Z1),BZ=flip(face('z',Z0)),BX=flip(face('x',X0));
  // ---------- body: base fills the lot, the shaft is a U round the court ----------
  block(X0,X1,Z0,TZ,0,BT,m.slab); block(X0,TX,TZ,Z1,0,BT,m.slab); block(X0,X1,Z0,KZ,BT,AT,m.slab); block(X0,-KX,KZ,Z1,BT,AT,m.slab); block(KX,X1,KZ,TZ,BT,AT,m.slab); block(KX,TX,TZ,Z1,BT,AT,m.slab);
  const DOOR=[-6,-1.2];
  base(FX,Z0,TZ-TA,{door:DOOR}); base(FZ,X0,TX-TA); base(BZ,X0,X1); base(BX,Z0,Z1);
  FACES(H).forEach(([F,bays,ori])=>{ shaft(F,bays,0,NF,{skip:ori}); ori.forEach(k=>oriel(F,(bays[k][0]+bays[k][1])/2,0,OT)); });
  [[FX,TZ-TA,TZ],[FZ,TX-TA,TX]].forEach(([F,a,b])=>{ C.wall(F,a,b,BT,AT,'ashlar'); C.wall(F,a,b,.02,BT,'refend'); });
  // light court in pale glazed brick: plain windows, skylight over the base
  { const W=[[214,212,204],[204,202,194],[222,220,212]], cw={tw:1.2,th:1.0,cols:W,mt:m.any}; COURT(H).forEach(([F,a,b])=>{ const holes=[]; BAYS(a,b,Math.round((b-a)/3)).forEach(([c,d])=>{ for(let i=0;i<NF;i++){ const y=FL(i); F.bx(c+.6,d-.6,y+.9,y+3.1,0,.1,m.black); F.bb(P,c+.7,d-.7,y+1.0,y+3.0,.1,.16,shade(pick(R()<.15?WARM:GLASS),.4)); F.bb(L,c+.5,d-.5,y+.78,y+.9,0,.3,shade(WT,.05)); F.bb(L,(c+d)/2-.08,(c+d)/2+.08,y+.9,y+3.1,.1,.22,shade(IRON,.1)); holes.push([c+.6,d-.6,y+.9,y+3.1]); } }); skin(F,a,b,BT,AT,{...cw,holes}); F.bb(L,a,b,AT,AT+.5,0,.5,shade(TC[0],.05)); });
    bx(-KX,KX,BT,BT+.3,KZ,Z1-.4,m.deck); const G=[]; for(let z=KZ+1.2;z<Z1-2;z+=3){ [-1,1].forEach(s=>{ for(let j=0;j<3;j++) G.push([at(GEO(1.2,.1,2.6),s*(j+.5)*1.25,BT+.95-j*.4,z+1.3,0,0,-s*.32),shade(pick(GLASS),.4)]); }); bb(L,-.15,.15,BT+.3,BT+1.6,z,z+2.7,[150,150,146]); } mesh(G,m.pane); }
  // ---------- attic and cornice ----------
  FACES(H).forEach(([F,bays,ori,team])=>{ const a=bays[0][0],b=bays[bays.length-1][1]; cornice(F,a,b); });
  roofs(); gable();
  // ---------- portal on the street front ----------
  { const [a,b]=DOOR,c=(a+b)/2; FX.bx(a,b,0,8.4,-.4,0,m.black); const G=[]; FX.bb(G,a-.9,a,0,8.4,0,.7,shade(TC[2],.06)); FX.bb(G,b,b+.9,0,8.4,0,.7,shade(TC[2],.06)); for(let k=0;k<7;k++){ const t=k/6*PI,x0=c-Math.cos(t)*(b-a)/2*1.15,y0=6+Math.sin(t)*2.2; FX.bb(G,x0-.42,x0+.42,y0,y0+.75,0,.8,shade(TC[k%2],.06)); } FX.bb(G,c-.35,c+.35,8.3,9.4,0,.9,shade(TC[0],.04)); FX.bb(G,a-1,b+1,9.4,9.8,0,1.0,shade(TC[2],.04)); mesh(G);
    FX.bb(P,a+.2,b-.2,5.3,7.6,-.3,-.2,shade(GLASS[3],.2)); for(let k=0;k<3;k++) FX.bb(L,a+.3+k*(b-a-.6)/3+.05,a+.3+(k+1)*(b-a-.6)/3-.05,.1,4.9,-.3,-.18,shade(BRZ,.15)); FX.bb(L,a+.2,b-.2,4.9,5.3,-.3,-.1,shade(BRZ,.1)); lampAt(FX,a-1.3,5.6); lampAt(FX,b+1.3,5.6); bx(X1,X1+1.4,0,.25,a-.6,b+.6,m.slab);
    C.hsign(face('x',X1+.75),c,10.25,'BANQUE',{size:1.9,bg:C.SIGNBURG,pad:.5}); }
  // side door and lamps on the shaded front, under the court
  { const s=0; FZ.bx(s-1.2,s+1.2,.1,3.4,-.1,.12,m.black); FZ.bb(L,s-1.1,s+1.1,.1,3.3,.05,.2,shade(BRZ,.1)); FZ.bb(L,s-2,s+2,3.7,3.95,0,1.6,shade(BRZ,.1)); lampAt(FZ,s-1.8,3.5); lampAt(FZ,s+1.8,3.5); }
  // ---------- corner turret with copper cupola ----------
  turret(TT); { const G=[],r8=TA/Math.cos(PI/8); for(let i=0;i<8;i++){ oct(G,i,TA,TT,TT+.5,-W8/2-.2,W8/2+.2,.6,shade(pick(TC),.06)); oct(G,i,TA,AT-.5,AT,-W8/2-.3,W8/2+.3,1.0,shade(WT,.05)); oct(G,i,TA,TT-.3,TT+.05,-W8/2-.3,W8/2+.3,.9,shade(WT,.05)); }
    add(at(cy(r8+.32,r8+.32,.5,8),0,0,0,0,PI/8,0),m.team,TX,TT-1.2,TZ);
    add(at(cy(r8+.1,r8+.1,.5,8),0,0,0,0,PI/8,0),m.slab,TX,TT+.65,TZ); mesh(G); rotdome(); }
  // ---------- roof: chimney walls with rows of pots, skylights, roof plant, flag ----------
  { const y=RT+.12; [[-8.4,-12.4,1.0,4.4],[1.6,-12.4,1.0,4.4],[9.6,-1.4,4.4,1.0],[-10.5,1,4.4,1.0]].forEach(([x,z,w,d])=>C.cheminee(x,z,y-.4,y+3.6,{w,d})); unit(5.6,y,-6.4,2.6,1.3,3,2); unit(-3.6,y,-6,2.4,1.2,2.6); unit(-10.6,y,8,2.4,1.2,2.6);
    [[-12.4,-6],[4.6,-12.6],[9.4,4]].forEach(([x,z])=>{ const G=[]; for(let i=0;i<2;i++) for(let j=0;j<2;j++) bb(G,x+i*1.2,x+i*1.2+1.1,y+.2,y+.75,z+j*1.2,z+j*1.2+1.1,shade(pick(GLASS),.3)); mesh(G,m.pane); bb(L,x-.2,x+2.6,y-.1,y+.3,z-.2,z+2.6,[150,146,140]); }); flag(X1-5.5,-12.4,7.5,y-.1,.8); }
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
  const {m,bb,bx,shade,pick,mesh,face,skin,siteboard,scaffold,PRIMER,lattice,bg}=H; const {C:FC,base,flush}=kit(H); const G=[]; FC.roofframe(RFS()[0]);
  bx(X0-.4,X1+.4,0,.6,Z0-.4,Z1+.4,m.slab);
  const top=(x,z)=>x>8?6:z>KZ?7:9;                         // storeys of steel up per column line
  GX.forEach(x=>GX.forEach(z=>{ if(!inside(x,z)) return; bb(G,x-.25,x+.25,.6,FL(top(x,z))+1.1,z-.25,z+.25,shade(pick(PRIMER),.15)); }));
  for(let i=-1;i<=9;i++){ const y=i<0?6.2:FL(i); for(let a=0;a<6;a++) GX.forEach(z=>{ const x=GX[a],x2=GX[a+1]; if(!inside(x,z)||!inside(x2,z)||i>=top(x,z)||i>=top(x2,z)) return; bb(G,x,x2,y-.4,y,z-.15,z+.15,shade(pick(PRIMER),.15)); });
    for(let a=0;a<6;a++) GX.forEach(x=>{ const z=GX[a],z2=GX[a+1]; if(!inside(x,z)||!inside(x,z2)||i>=top(x,z)||i>=top(x,z2)) return; bb(G,x-.15,x+.15,y-.4,y,z,z2,shade(pick(PRIMER),.15)); }); }
  for(let i=0;i<6;i++){ const y=FL(i); bx(X0+.4,X1-.4,y-.6,y-.4,Z0+.4,KZ,m.slab); }
  mesh(G); base(face('x',X1),Z0,TZ-TA,{door:[-6,-1.2]}); base(face('z',Z1),X0,-6);
  scaffold(face('z',Z1),-6,TX-TA,9.5);
  { const x=0,z=9,h=FL(13),Y=[222,160,38],C=[]; lattice(C,[x,.6,z],[x,h,z],[1,0,0],[0,0,1],.8,Y); lattice(C,[x-5,h+1.1,z],[x+15,h+1.1,z],[0,1,0],[0,0,1],.55,Y,.1); C.push([bg([x,h+5.4,z],[x+12,h+1.7,z],.07,.07,4),[60,54,44]],[bg([x,h+5.4,z],[x-4.2,h+1.7,z],.07,.07,4),[60,54,44]]); [-.7,.7].forEach(o=>C.push([bg([x+o,h+1.7,z],[x,h+5.4,z],.13,.13,4),Y])); bb(C,x-1.6,x+1.6,.6,1.1,z-1.6,z+1.6,[150,148,140]);
    const hx=x+11; for(let k=0;k<3;k++) bb(C,hx-3,hx+3,h-12.6-k*.3,h-12.35-k*.3,z-.15+k*.05,z+.15,shade(pick(PRIMER),.1)); mesh(C);
    bx(x-5,x-3,h-.6,h+1.2,z-.9,z+.9,m.slab); bx(x+.8,x+2.2,h-1.6,h+.3,z+.6,z+2,m.yel); bx(hx-.6,hx+.6,h+.2,h+.6,z-.6,z+.6,m.dark); H.bar([hx,h+.2,z],[hx,h-12.1,z],.05,m.dark,4); }
  siteboard(X1+.1,-12,.6); flush();
},

// 3: shaft bricked to the eighth floor, top storeys, attic and cornice missing, cupola only steel ribs
build3(H){
  const {m,bb,bx,shade,pick,mesh,face,skin,siteboard,scaffold,PRIMER,block,bg,PI,add,at,cy}=H; const {C,roofs,rotdome,base,shaft,oriel,turret,flush}=kit(H);
  const FX=face('x',X1),FZ=face('z',Z1),BZ=flip(face('z',Z0)),BX=flip(face('x',X0)), UP=7;
  bx(X0-.4,X1+.4,0,.3,Z0-.4,Z1+.4,m.slab);
  block(X0,X1,Z0,TZ,0,BT,m.slab); block(X0,TX,TZ,Z1,0,BT,m.slab); block(X0,X1,Z0,KZ,BT,FL(UP),m.slab); block(X0,-KX,KZ,Z1,BT,FL(UP),m.slab); block(KX,X1,KZ,TZ,BT,FL(UP),m.slab); block(KX,TX,TZ,Z1,BT,FL(UP),m.slab);
  base(FX,Z0,TZ-TA,{door:[-6,-1.2]}); base(FZ,X0,TX-TA); base(BZ,X0,X1); base(BX,Z0,Z1);
  FACES(H).forEach(([F,bays,ori])=>{ shaft(F,bays,0,UP,{skip:ori}); ori.forEach(k=>oriel(F,(bays[k][0]+bays[k][1])/2,0,UP-1)); });
  [[FX,TZ-TA,TZ],[FZ,TX-TA,TX]].forEach(([F,a,b])=>{ C.wall(F,a,b,BT,FL(UP),'ashlar'); C.wall(F,a,b,.02,BT,'refend'); }); roofs(.5); 
  COURT(H).forEach(([F,a,b])=>skin(F,a,b,BT,FL(5),{tw:1.2,th:1.0,cols:[[214,212,204],[204,202,194]],mt:m.any}));
  { const G=[]; GX.forEach(x=>GX.forEach(z=>{ if(!inside(x,z)) return; bb(G,x-.25,x+.25,FL(UP),AT+.45,z-.25,z+.25,shade(pick(PRIMER),.15)); })); [FL(8),FL(9),AT].forEach(y=>{ [Z0+.4,KZ-.3].forEach(z=>bb(G,X0+.4,X1-.4,y-.4,y,z-.15,z+.15,shade(pick(PRIMER),.15))); [X0+.4,X1-.4,-KX+.3,KX-.3].forEach(x=>bb(G,x-.15,x+.15,y-.4,y,Z0+.4,Z1-.4,shade(pick(PRIMER),.15))); [Z1-.4].forEach(z=>{ bb(G,X0+.4,-KX+.3,y-.4,y,z-.15,z+.15,shade(pick(PRIMER),.15)); bb(G,KX-.3,X1-.4,y-.4,y,z-.15,z+.15,shade(pick(PRIMER),.15)); }); }); mesh(G); bx(X0+.4,X1-.4,FL(8)-.6,FL(8)-.4,Z0+.4,KZ,m.slab); }
  turret(TT); add(at(cy(TA+.3,TA+.3,1.1,8),0,0,0,0,PI/8,0),m.slab,TX,TT+.35,TZ); rotdome('frame');
  scaffold(FZ,X0,-KX,FL(UP)+1); scaffold(FX,Z0,-7,FL(UP)+1); siteboard(X1+.1,-12,.3); flush();
},

// 1: burnt-out shell: brick walls stand with empty windows, floors and roof gone, cupola fallen, cornice ripped
destroyed1(H){
  const {m,bb,bx,shade,pick,mesh,face,skin,broken,rubble,scorch,BURNT,bg,R,J,PI,trim}=H; const {C,base,shaft,oriel,turret,flush}=kit(H);
  const FX=face('x',X1),FZ=face('z',Z1),BZ=flip(face('z',Z0)),BX=flip(face('x',X0));
  scorch(X0-.4,X1+.4,Z0-.4,Z1+.4); bx(X0-.4,X1+.4,0,.3,Z0-.4,Z1+.4,m.rub);
  const tX=s=>FL(7)-Math.max(0,s+2)*.8+Math.sin(s*.9)*1.6, tZ=s=>FL(5)+Math.max(0,-s-5)*.9+Math.cos(s)*1.4, tB=s=>FL(6)+Math.sin(s*.5)*3;
  bx(X0+.8,X1-.8,0,FL(2)+1,Z0+.8,KZ-.8,m.rub); bx(X0+.8,-KX-.8,0,FL(1),KZ,Z1-.8,m.rub); bx(KX+.8,X1-.8,0,FL(1),KZ,Z1-.8,m.rub);
  base(FX,Z0,TZ-TA,{burnt:1}); base(FZ,X0,TX-TA,{burnt:1,top:s=>BT-1.5+Math.sin(s)*1.5}); base(BZ,X0,X1,{burnt:1}); base(BX,Z0,Z1,{burnt:1});
  FACES(H).forEach(([F,bays,ori],k)=>{ const t=k===0?tX:k<3?tZ:tB; shaft(F,bays,0,NF,{burnt:1,top:t}); ori.forEach(j=>oriel(F,(bays[j][0]+bays[j][1])/2,0,OT,{burnt:1,top:t})); });
  COURT(H).forEach(([F,a,b])=>skin(F,a,b,BT,FL(4),{tw:1.2,th:1.0,cols:BURNTB,mt:m.any,top:s=>FL(2)+Math.abs(Math.sin(s*.6))*8}));
  { const G=[]; for(let x=X0+3;x<X1-2;x+=5.2) for(let z=Z0+3;z<Z1-2;z+=5.2){ if(!inside(x,z)) continue; const h=FL(2)+R()*FL(3); G.push([bg([x,0,z],[x+J(1.2),h,z+J(1.2)],.22,.22,4),shade(pick(BURNT),.2)]); if(R()<.5) G.push([bg([x,h-1,z],[x+3+R()*2,h-3-R()*6,z+J(2)],.16,.16,4),shade(BURNT[1],.2)]); } mesh(G); }
  turret(FL(8),{burnt:1,top:i=>FL(8)-i*1.3}); trim(face('x',X1),-14,-10,BT-.4,.5);
  { const G=[],r=3.6; for(let i=0;i<8;i++){ const t=i*PI/4; G.push([bg([TX-1+Math.cos(t)*1.2,.6,TZ-8+Math.sin(t)*1.6],[TX-1+Math.cos(t)*r,.4+R()*2.2,TZ-8+Math.sin(t)*r],.14,.14,4),shade(pick(CU),.25)]); } mesh(G); }
  // slate roof sagging into the back wing, chimney walls left standing, dormer stones and slates by the door, the dome on its side in the street
  C.brokenroof({...RFS()[0],y:FL(5)+1.5,keep:.42,drop:6}); C.cheminee(-8.4,-12.4,FL(2),FL(8)+2,{w:1.0,d:4.4,burnt:1}); C.cheminee(1.6,-12.4,FL(2),FL(7),{w:1.0,d:4.4,burnt:2}); C.tilefall(X0+1,X1-1,Z0+1,KZ,60,'slate',5);
  { const k=H.root.children.length,g=H.group(8.6,3.6,3.4); C.cloche(0,0,0,TA,6.4,{n:8,prof:'dome',mat:'zinc',part:'broken',epi:0}); H.root.children.slice(k).filter(o=>o!==g).forEach(o=>g.add(o)); g.rotation.set(.5,.4,-1.0); }
  { const G=[]; for(let i=0;i<9;i++) G.push([H.at(H.GEO(1.1,.8,.9),X1-.6+R()*.4,.45,-9+i*1.9,J(.4),J(.6),J(.4)),shade(pick(BURNTB),.2)]); mesh(G); }
  lift(H,()=>rubble(X0,X1,Z0,KZ,4.4,220,{ember:.08,cols:RUBB})); lift(H,()=>rubble(-KX,KX,KZ,Z1,3,80,{ember:.06,cols:RUBB})); flush();
},

// 2: heap of brick and terracotta, the turret stump and a corner of the base standing
destroyed2(H){
  const {m,bx,face,broken,rubble,scorch,bg,shade,pick,mesh,R,J,PI}=H; const {turret}=kit(H);
  scorch(X0-.4,X1+.4,Z0-.4,Z1+.4); bx(X0-.4,X1+.4,0,.3,Z0-.4,Z1+.4,m.rub);
  lift(H,()=>rubble(X0,X1,Z0,Z1,8.6,560,{cols:[...RUBB,[178,168,144],[72,80,92],[88,96,106]]}));
  turret(11,{burnt:1,top:i=>11.4-i*.9});
  broken(face('z',Z0+.4),X0,X1,s=>4+Math.max(0,-s)*.3,{cols:BURNTB}); broken(face('x',X0+.4),Z0,Z1,s=>5.8-Math.abs(s)*.2,{cols:BURNTB});
  const G=[]; for(let i=0;i<7;i++){ const t=i*PI/3.5; G.push([bg([2+Math.cos(t)*1.4,.6,2+Math.sin(t)*1.4],[2+Math.cos(t)*3.6,.4+R()*2,2+Math.sin(t)*3.6],.14,.14,4),shade(pick(CU),.25)]); } mesh(G);
}});
}
