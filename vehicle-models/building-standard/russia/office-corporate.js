// Russian head office (ru-office-corporate), 3 × 3 tiles: the same plan as `office-corporate`. Kept: the tower at the back of a wide three-storey
// round-cornered podium, the glass pyramid of the lobby on the podium roof at the sunny front corner, the canopy on the street, the mast, the height.
// Russian: a tower of the new Moscow business district. Every storey turns a few degrees on the one below and is a little smaller, so two
// copper-gold and two blue glass sides wind up the tower between white ribbons and end in a crown that climbs round like a screw. Copper glass
// pyramid, cool white stone, ВЫСОТА on the podium.
{
// ---------- shared by every state (metres) ----------
const PG=5.5, PF=4.2, PT=PG+2*PF;               // podium: ground storey, upper storeys, roof 13.9
const FT=3.9, NT=12, TOP=PT+NT*FT;              // tower storeys over the podium, tower roof 60.7
const CR=TOP+2*FT;                              // crown roof 68.5
const TWR={cx:-4.5,cz:-4.5,hx:10.5,hz:10.5,r:4.2};            // tower plan
const TN=NT+2, TURN=3.7*Math.PI/180;            // twisted storeys up to the crown, turn per storey
const TP=(i,d=0)=>({cx:-4.5,cz:-4.5,hx:10.4-i*.13-d,hz:10.4-i*.13-d,r:3-d*.6,rot:i*TURN});   // plan of twisted storey i, d = pulled in
const CH=6.4;                                    // how far the screw crown climbs in one turn
const POD={cx:0,cz:0,hx:17,hz:15.5,r:3.2};                    // podium plan
const PYR={x:10.6,z:9.1,h:2*6.2,b:6.2,y:PT+.35};              // lobby pyramid: centre, half base, base level
const tl=i=>PT+i*FT;                                           // tower storey levels
const pl=i=>i?PG+(i-1)*PF:0;
const STONE=[[212,216,218],[202,207,210],[221,224,225],[194,199,203],[208,212,214]];      // cool white stone
const MIR=[[52,98,146],[68,118,164],[42,82,126],[88,138,178],[36,70,110],[60,108,154]];         // blue mirror glass
const COP=[[204,128,66],[184,110,52],[222,150,84],[164,94,42],[196,120,58],[234,170,104]];     // copper-gold mirror glass
const WARM=[[196,160,92],[176,140,80],[206,176,116]];
const WT=[230,230,226], DK=[52,60,66], LT=[255,226,160];

// rounded rectangle outline, counter-clockwise seen from above, as [x,z] points
const rr=({cx,cz,hx,hz,r,rot=0},na=5)=>{ const P=[],c0=Math.cos(rot),s0=Math.sin(rot); [[1,1],[-1,1],[-1,-1],[1,-1]].forEach(([sx,sz],q)=>{ const ox=cx+sx*(hx-r),oz=cz+sz*(hz-r); for(let i=0;i<=na;i++){ const a=(q*90+i*90/na)*Math.PI/180; const x=ox+r*Math.cos(a)-cx,z=oz+r*Math.sin(a)-cz; P.push([cx+x*c0-z*s0,cz+x*s0+z*c0]); } }); return P; };

// run fn and raise whatever it added so nothing dips under the ground (rubble pieces are tipped at random)
const lift=(H,fn)=>{ const R0=H.root,n=R0.children.length; fn(); const B=new H.THREE.Box3(); for(let i=n;i<R0.children.length;i++) B.expandByObject(R0.children[i]); const d=Math.max(0,-B.min.y); for(let i=n;i<R0.children.length;i++) R0.children[i].position.y+=d; };

function kit(H){
  const {THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,mesh,GEO,R,J,BURNT,CONC,GLASS}=H; const RK=H.ruKit||(H.ruKit=RU(H));
  const L=[],Q=[],P=[],T=[];
  const flush=()=>{ if(L.length) mesh(L); if(Q.length) mesh(Q,m.sign); if(P.length) mesh(P,m.pane); if(T.length) add(H.merge(T.map(e=>e[0])),m.team); L.length=Q.length=P.length=T.length=0; };
  // walk an outline in pieces about `w` long: fn(A,B,len,nx,nz,u) with u the position round it (0..1)
  const walk=(plan,w,fn,na=5)=>{ const pts=rr(plan,na),n=pts.length; let tot=0; const segs=[]; for(let i=0;i<n;i++){ const A=pts[i],B=pts[(i+1)%n],l=Math.hypot(B[0]-A[0],B[1]-A[1]); if(l<.01) continue; segs.push([A,B,l]); tot+=l; }
    let run=0; segs.forEach(([A,B,l])=>{ const k=Math.max(1,Math.round(l/w)); for(let j=0;j<k;j++){ const a=[A[0]+(B[0]-A[0])*j/k,A[1]+(B[1]-A[1])*j/k],b=[A[0]+(B[0]-A[0])*(j+1)/k,A[1]+(B[1]-A[1])*(j+1)/k]; let nx=(b[1]-a[1]),nz=-(b[0]-a[0]); const ln=Math.hypot(nx,nz); nx/=ln; nz/=ln; const mx=(a[0]+b[0])/2,mz=(a[1]+b[1])/2; if(nx*(mx-plan.cx)+nz*(mz-plan.cz)<0){ nx=-nx; nz=-nz; } fn(a,b,l/k,nx,nz,(run+(j+.5)*l/k)/tot); } run+=l; }); };
  // a box on an outline piece: along it a..b shrunk by gap, y0..y1, from d0 to d1 out of the line
  const piece=(G,a,b,nx,nz,y0,y1,d0,d1,q,gap=.04)=>{ const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),g=GEO(Math.max(.05,l-gap),y1-y0,d1-d0); g.rotateY(-Math.atan2(dz,dx)); g.translate((a[0]+b[0])/2+nx*(d0+d1)/2,(y0+y1)/2,(a[1]+b[1])/2+nz*(d0+d1)/2); G.push([g,q]); };
  // solid plate in the shape of an outline
  const plate=(plan,y0,y1,mt)=>{ const s=new THREE.Shape(rr(plan,8).map(([x,z])=>new THREE.Vector2(x,-z))); const g=new THREE.ExtrudeGeometry(s,{depth:y1-y0,bevelEnabled:false,curveSegments:4}); g.rotateX(-PI/2); g.translate(0,y0,0); return add(g,mt); };
  // curtain wall storeys: stone band at the floor, mirror ribbon above; top(u) can stop it short round the outline
  const curtain=(plan,lev,from,to,{band=1.0,fh=FT,top=null,burnt=0,w=1.35}={})=>{ walk(plan,w,(a,b,l,nx,nz,u)=>{ for(let i=from;i<to;i++){ const y=lev(i); if(top&&y+fh>top(u,(a[0]+b[0])/2,(a[1]+b[1])/2)) break;
      if(burnt){ if(R()<.85) piece(L,a,b,nx,nz,y,y+band,0,.3,shade(pick(BURNT),.3),.06); if(R()<.55){ const t=y+band+(fh-band)*(.4+R()*.6); piece(L,a,[a[0]+(b[0]-a[0])*.12,a[1]+(b[1]-a[1])*.12],nx,nz,y+band,t,0,.25,shade(pick(BURNT),.2),0); } if(R()<.06) piece(P,a,b,nx,nz,y+band+.1,y+band+.9,.05,.12,shade(pick(MIR),.3),.2); continue; }
      piece(L,a,b,nx,nz,y,y+band,0,.32,shade(pick(STONE),.12),.03); piece(L,a,b,nx,nz,y+band,y+band+.12,0,.42,shade(WT,.05),.0);
      const g0=y+band+.12,g1=y+fh-.02,gm=g0+(g1-g0)*.72; piece(P,a,b,nx,nz,g0+.06,gm-.04,.05,.14,shade(pick(R()<.1?WARM:MIR),.32),.12); piece(P,a,b,nx,nz,gm+.04,g1-.06,.05,.14,shade(pick(MIR),.3),.12); } }); };
  // where a point round a twisted storey belongs: side 0..3 (even = copper, odd = blue) and e = distance from the ribbon at the corner (0..0.5)
  const side=(plan,u)=>{ const arc=plan.r*PI/2,q=arc+2*(plan.hx-plan.r),v=u*4-arc/q/2+4,k=Math.floor(v),f=v-k; return {cop:k%2===0,e:Math.min(f,1-f)*q}; };
  // twisted storeys from..to: white floor edge, coloured opaque band, tall mirror pane, white ribbon up the four corners
  const twist=(from,to,{burnt=0,top=null}={})=>{ for(let i=from;i<to;i++){ const pl2=TP(i),y=tl(i); walk(pl2,1.3,(a,b,l,nx,nz,u)=>{ if(top&&y+FT>top((a[0]+b[0])/2,(a[1]+b[1])/2)) return; const {cop,e}=side(pl2,u),C=cop?COP:MIR;
      if(burnt){ if(R()<.85) piece(L,a,b,nx,nz,y,y+.9,0,.3,shade(pick(BURNT),.3),.06); if(R()<.5) piece(L,a,[a[0]+(b[0]-a[0])*.14,a[1]+(b[1]-a[1])*.14],nx,nz,y+.9,y+.9+(FT-.9)*(.4+R()*.6),0,.25,shade(pick(BURNT),.2),0); if(R()<.16) piece(P,a,b,nx,nz,y+1,y+1.6+R()*1.2,.05,.12,shade(pick(C).map(v=>v*.62),.3),.2); return; }
      if(e<.8){ piece(L,a,b,nx,nz,y,y+FT*.5-.03,0,.5,shade(WT,.05),0); piece(L,a,b,nx,nz,y+FT*.5,y+FT-.03,0,.5,shade(WT,.05),0); return; }
      piece(L,a,b,nx,nz,y-.02,y+.3,0,.36,shade(WT,.05),0); piece(P,a,b,nx,nz,y+.34,y+1.12,.04,.2,shade(pick(C).map(v=>v*.74),.14),.06); piece(P,a,b,nx,nz,y+1.2,y+FT-.08,.04,.14,shade(pick(R()<.05?WARM:C),.24),.12); }); } };
  // the crown: a glass screen that climbs once round the top, ribs behind it; o.frame = bare ribs, o.part = share already glazed
  const screw=({frame=0,part=1}={})=>{ const p=TP(TN-1,.3),G=[]; walk(p,1.25,(a,b,l,nx,nz,u)=>{ const v=(u+.62)%1,h=1.2+CH*v,C=side(p,u).cop?COP:MIR; piece(G,a,a.map((q,k)=>q+(b[k]-q)*.16),nx,nz,CR-.2,CR+h,-.45,-.1,frame?shade([168,84,52],.2):shade(WT,.05),0); if(frame&&v>part) return;
      for(let y=0;y<h-.1;y+=1.9) piece(P,a,b,nx,nz,CR+y+.05,CR+Math.min(h,y+1.86),-.1,.06,shade(pick(C),.24),.1); piece(L,a,b,nx,nz,CR+h-.1,CR+h+.3,-.6,.3,shade(WT,.04),0); }); mesh(G); };
  // glass pyramid on four sloped faces, panes in rows, white hips; upto stops the glazing part way
  const pyramid=({x,z,h,b,y},{glass=1,upto=1,burnt=0}={})=>{ const apex=new THREE.Vector3(x,y+h,z),G=[],F=[],rows=7;
    [[1,0],[0,1],[-1,0],[0,-1]].forEach(([sx,sz])=>{ const e=new THREE.Vector3(-sz,0,sx),c=new THREE.Vector3(x+sx*b,y,z+sz*b),d=apex.clone().sub(c),dl=d.length(); d.normalize(); const n=new THREE.Vector3().crossVectors(e,d); if(n.y<0) n.negate(); const M=new THREE.Matrix4().makeBasis(e,n,new THREE.Vector3().crossVectors(e,n));
      if(glass) for(let i=0;i<rows;i++){ if((i+.5)/rows>upto) continue; const t0=i/rows,t1=(i+1)/rows,wid=b*(1-(t0+t1)/2)*2,k=Math.max(1,Math.round(wid/1.4)); for(let j=0;j<k;j++){ const s=-wid/2+(j+.5)*wid/k,g=GEO(wid/k-.14,.08,dl/rows-.14); g.applyMatrix4(M); const p=c.clone().addScaledVector(d,dl*(t0+t1)/2).addScaledVector(e,s).addScaledVector(n,.12); g.translate(p.x,p.y,p.z); G.push([g,shade(pick(COP),.22)]); } }
      for(let i=0;i<=rows;i+=2){ const t=i/rows,wid=b*(1-t)*2; if(wid<.4) continue; const g=GEO(wid,.24,.22); g.applyMatrix4(M); const p=c.clone().addScaledVector(d,dl*t).addScaledVector(n,.2); g.translate(p.x,p.y,p.z); F.push([g,burnt?shade(BURNT[0],.3):shade(WT,.04)]); }
      const corner=new THREE.Vector3(x+sx*b-sz*b,y,z+sz*b+sx*b); F.push([bg(corner.toArray(),burnt?[corner.x+(apex.x-corner.x)*.6+J(2),y+h*.35,corner.z+(apex.z-corner.z)*.6+J(2)]:apex.toArray(),.22,.22,6),burnt?shade(BURNT[1],.3):shade(WT,.04)]); });
    if(glass&&upto>.99) add(at(new THREE.ConeGeometry(b*Math.SQRT2-.05,h-.05,4),0,0,0,0,PI/4,0),m.black,x,y+h/2,z);
    if(G.length) mesh(G,m.pane); mesh(F); };
  // tower crane standing on the podium
  const crane=(x,z,y0,h,j0,j1)=>{ const G=[],Y=[222,160,38]; H.lattice(G,[x,y0,z],[x,h,z],[1,0,0],[0,0,1],.8,Y); H.lattice(G,[x-j0,h+1.1,z],[x+j1,h+1.1,z],[0,1,0],[0,0,1],.55,Y,.1); G.push([bg([x,h+5.4,z],[x+j1*.75,h+1.7,z],.07,.07,4),[60,54,44]],[bg([x,h+5.4,z],[x-j0+.8,h+1.7,z],.07,.07,4),[60,54,44]]); [-.7,.7].forEach(o=>G.push([bg([x+o,h+1.7,z],[x,h+5.4,z],.13,.13,4),Y])); bb(G,x-1.6,x+1.6,y0,y0+.6,z-1.6,z+1.6,[150,148,140]); mesh(G);
    bx(x-j0,x-j0+2,h-.6,h+1.2,z-.9,z+.9,m.slab); bx(x+.8,x+2.2,h-1.6,h+.3,z+.6,z+2,m.yel); bx(x+1,x+2.3,h-1.2,h-.3,z+.8,z+2.1,m.signG); const hx=x+j1*.55; bx(hx-.6,hx+.6,h+.2,h+.6,z-.6,z+.6,m.dark); H.bar([hx,h+.2,z],[hx,h-10,z],.05,m.dark,4); bx(hx-.45,hx+.45,h-10.8,h-10,z-.3,z+.3,m.yel); };
  return {RK,twist,screw,side,L,Q,P,T,flush,walk,piece,plate,curtain,pyramid,crane};
}

registerBuilding({ id:'ru-office-corporate', name:'Corporate Headquarters', role:'Office jobs for citizens · 3 × 3 tiles', dist:172, ty:33, seed:1071,

build(H){
  const {THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,mesh,GEO,unit,R,J}=H;
  const {RK,twist,screw,L,Q,P,T,flush,walk,piece,plate,curtain,pyramid}=kit(H);
  // ---------- podium: banded stone, one long ribbon per storey, tall lobby glass at the ground ----------
  plate(POD,0,PT,m.slab);
  walk(POD,2.3,(a,b,l,nx,nz,u)=>{ const front=nx>.6||nz>.6; for(let i=0;i<3;i++){ const y=pl(i),h=i?PF:PG; const g0=y+(i?1.4:.6),g1=y+h-.5;
      for(let yy=y;yy<g0-.05;yy+=1.5) piece(L,a,b,nx,nz,yy,Math.min(g0,yy+1.5),0,.34,shade(pick(STONE),.12),.06);
      for(let yy=g1;yy<y+h-.02;yy+=1.5) piece(L,a,b,nx,nz,yy,Math.min(y+h,yy+1.5),0,.34,shade(pick(STONE),.12),.06);
      piece(L,a,b,nx,nz,g0-.1,g0+.04,0,.48,shade(WT,.04),0); const k=Math.max(1,Math.round(l/1.3)); for(let j=0;j<k;j++){ const A=[a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k],B=[a[0]+(b[0]-a[0])*(j+1)/k,a[1]+(b[1]-a[1])*(j+1)/k]; piece(P,A,B,nx,nz,g0+.08,g1-.08,.05,.14,shade(pick(R()<(i?.12:.25)?WARM:MIR),.32),.14); } piece(L,a,b,nx,nz,g0,g1,-.05,.02,[16,18,20],0); } });
  // podium coping, roof deck, team band
  walk(POD,2.3,(a,b,l,nx,nz)=>{ piece(L,a,b,nx,nz,PT,PT+.9,-.3,.4,shade(pick(STONE),.1),.04); piece(L,a,b,nx,nz,PT+.9,PT+1.1,-.4,.5,shade(WT,.04),0); piece(T,a,b,nx,nz,PT-.75,PT-.25,.3,.46,[1,1,1],.12); });
  { const G=[]; for(let x=-16;x<16;x+=2.4) for(let z=-14.5;z<14.5;z+=2.4) bb(G,x+.05,x+2.35,PT,PT+.32,z+.05,z+2.35,shade([150,146,138],.12)); mesh(G); }
  // ---------- entrance canopy on the street front ----------
  { const z0=-6.5,z1=1.5,x1=17+2.8; for(const z of [z0+.5,z1-.5]){ add(cy(.42,.42,5.2,14),m.slab,x1-.6,2.6,z); add(cy(.55,.55,.3,14),m.steel,x1-.6,5.25,z); } const G=[]; for(let z=z0;z<z1;z+=.6) bb(G,17,x1,5.5,5.75,z+.04,z+.56,shade([200,204,206],.06)); bb(G,17,x1+.2,5.75,6.25,z0-.2,z1+.2,shade(pick(COP),.06)); mesh(G); add(GEO(2.8,.06,z1-z0),m.lamp,17+1.4,5.47,(z0+z1)/2);
    const F=face('x',17); F.bx(z0+1,z1-1,.05,4.6,.1,.3,m.black); for(let k=0;k<4;k++) F.bb(P,z0+1.1+k*(z1-z0-2.2)/4,z0+1.1+(k+1)*(z1-z0-2.2)/4-.12,.15,4.5,.25,.35,shade(pick(MIR),.2)); trim(face('x',x1+.2),z0-.2,z1+.2,6.0,.3); bx(17,x1+.4,0,.18,z0-.4,z1+.4,m.slab); }
  RK.hsign(face('z',15.65),-3.4,PT-2.45,'ВЫСОТА',{size:1.95,bg:[150,82,36],q:[250,240,222],pad:.6});
  // ---------- tower ----------
  for(let i=0;i<TN;i++) plate(TP(i,.02),tl(i),tl(i+1),m.black); twist(0,TN);
  // team band round the foot of the crown and one round the first twisted storey
  [[TN-1,CR-.62],[0,PT+.95]].forEach(([i,y])=>walk(TP(i),1.35,(a,b,l,nx,nz)=>piece(T,a,b,nx,nz,y,y+.5,.12,i?.34:.5,[1,1,1],.15)));
  // ---------- crown: glass screw round a plant drum, mast ----------
  plate(TP(TN-1,.1),CR,CR+.2,m.deck); screw();
  { const s={...TP(TN-1,3.4)}; plate(s,CR+.2,CR+3.6,m.dark); walk(s,1.2,(a,b,l,nx,nz)=>{ for(let k=0;k<6;k++) piece(L,a,b,nx,nz,CR+.5+k*.5,CR+.72+k*.5,.02,.24,shade([200,204,206],.05),.08); piece(L,a,b,nx,nz,CR+3.5,CR+3.85,-.3,.4,shade(WT,.04),0); }); plate(s,CR+3.6,CR+3.7,m.deck);
    add(cy(.12,.26,9.4,8),m.steel,TWR.cx,CR+8.2,TWR.cz); [4,6.5].forEach(h=>L.push([bg([TWR.cx-1.4,CR+3+h,TWR.cz],[TWR.cx+1.4,CR+3+h,TWR.cz],.06,.06,4),[200,204,206]],[bg([TWR.cx,CR+3+h,TWR.cz-1.4],[TWR.cx,CR+3+h,TWR.cz+1.4],.06,.06,4),[200,204,206]])); add(new THREE.SphereGeometry(.3,8,6),m.lamp,TWR.cx,CR+13.1,TWR.cz); add(cy(1.2,1.2,.4,12),m.slab,TWR.cx,CR+3.8,TWR.cz); }
  // ---------- podium roof: lobby pyramid, roof plant, rails ----------
  pyramid(PYR); walk({cx:PYR.x,cz:PYR.z,hx:PYR.b+.6,hz:PYR.b+.6,r:.3},2.0,(a,b,l,nx,nz)=>piece(L,a,b,nx,nz,PT,PYR.y,-.6,0,shade(pick(STONE),.08),.02),1);
  unit(11,PT+.35,-9.5,3.2,1.5,4.2,2); unit(13.6,PT+.35,-2.6,2.4,1.2,2.6); unit(-12.6,PT+.35,10.2,2.8,1.3,3.2,2); unit(0,PT+.35,10.6,2.4,1.2,2.4);
  { const G=[]; const rail=(x0,z0,x1,z1)=>{ const n=Math.max(1,Math.round(Math.hypot(x1-x0,z1-z0)/1.7)); for(let k=0;k<=n;k++){ const x=x0+(x1-x0)*k/n,z=z0+(z1-z0)*k/n; G.push([bg([x,PT+1.1,z],[x,PT+2.2,z],.05,.05,4),[200,204,206]]); } [1.7,2.2].forEach(h=>G.push([bg([x0,PT+h,z0],[x1,PT+h,z1],.05,.05,4),[200,204,206]])); }; rail(-15.6,14.2,7,14.2); rail(15.8,-13.6,15.8,4); mesh(G); }
  flush();
},

// 1: basement box poured, the tower core started in slip-form, first podium columns
build1(H){
  const {m,bb,bx,shade,pick,mesh,siteboard,CONC,PRIMER,YEL,cy,add}=H; const {plate,walk,piece,flush,L}=kit(H); const G=[];
  plate(POD,0,.7,m.slab); const core={cx:TWR.cx,cz:TWR.cz,hx:4,hz:4.6,r:.4}; plate(core,.7,8.2,m.slab); walk(core,2.3,(a,b,l,nx,nz)=>{ for(let y=.7;y<8.2;y+=1.5) piece(L,a,b,nx,nz,y,Math.min(8.2,y+1.5),0,.12,shade(pick(CONC),.15),.06); });
  walk(core,1.2,(a,b,l,nx,nz)=>piece(L,a,b,nx,nz,8.2,9.4,.2,.6,[196,150,92],.1));
  for(let x=-15.6;x<=16;x+=6.2) for(let z=-13.8;z<=14;z+=5.6){ if(Math.abs(x-TWR.cx)<5&&Math.abs(z-TWR.cz)<5.5) continue; bb(G,x-.32,x+.32,.7,4.2,z-.32,z+.32,shade(pick(CONC),.1)); for(let k=0;k<4;k++) bb(G,x-.25+(k%2)*.44,x-.19+(k%2)*.44,4.2,5.3,z-.25+(k>>1)*.44,z-.19+(k>>1)*.44,[120,70,48]); }
  for(let i=0;i<8;i++) bb(G,4,13,.7+(i>>1)*.3,.95+(i>>1)*.3,4+(i%2)*.5,4.4+(i%2)*.5,shade([120,70,48],.2));
  for(let i=0;i<3;i++) for(let j=0;j<4;j++) bb(G,6+j*1.3,7.2+j*1.3,.7+i*.32,1.0+i*.32,-12,-10.6,shade([196,150,92],.2));
  [[-17,-15.5],[17,-15.5],[-17,15.5],[17,15.5]].forEach(([x,z])=>bb(G,x-.12-Math.sign(x)*.3,x+.12-Math.sign(x)*.3,.7,1.9,z-.12,z+.12,YEL));
  mesh(G); flush(); siteboard(15.6,10,.7);
},

// 2: core ahead, tower floor plates climbing, podium frame done, crane on the podium
build2(H){
  const {m,bb,bx,shade,pick,mesh,siteboard,scaffold,face,CONC}=H; const {plate,walk,piece,flush,L,crane,curtain,twist}=kit(H); const G=[];
  plate(POD,0,.4,m.slab);
  const core={cx:TWR.cx,cz:TWR.cz,hx:4,hz:4.6,r:.4}; plate(core,.4,tl(10),m.slab); walk(core,2.3,(a,b,l,nx,nz)=>{ for(let y=PT;y<tl(10);y+=1.5) piece(L,a,b,nx,nz,y,Math.min(tl(10),y+1.5),0,.12,shade(pick(CONC),.15),.06); piece(L,a,b,nx,nz,tl(10),tl(10)+1.4,.2,.6,[196,150,92],.1); });
  for(let i=1;i<=3;i++) plate(POD,i<3?pl(i)-.35:PT-.35,i<3?pl(i):PT,m.slab);
  for(let i=1;i<=9;i++) plate(TP(i-.5,.1),tl(i)-.35,tl(i),m.slab); twist(0,2);
  // columns: podium grid and tower ring
  for(let x=-15.6;x<=16;x+=6.2) for(let z=-13.8;z<=14;z+=5.6) bb(G,x-.32,x+.32,.4,PT-.35,z-.32,z+.32,shade(pick(CONC),.1));
  for(let i=2;i<10;i++) walk(TP(i,.7),4,(a,b,l,nx,nz)=>piece(L,a,a.map((v,k)=>v+(b[k]-v)*.16),nx,nz,tl(i),tl(i+1)-(i<9?.35:1.2),-.6,0,shade(pick(CONC),.1),0));
  plate(TP(.2,.4),PT,tl(2)-.3,m.black);
  curtain(POD,pl,0,1,{band:.6,fh:PG});
  crane(10.6,-8,PT,tl(14),6,8.4); mesh(G); flush(); siteboard(15.8,10,.4);
},

// 3: tower clad to the ninth storey, top open, crown missing, pyramid steel half glazed, podium nearly done
build3(H){
  const {m,bb,bx,shade,pick,mesh,siteboard,scaffold,face,CONC,unit}=H; const {plate,walk,piece,flush,L,P,curtain,pyramid,twist,screw}=kit(H); const G=[];
  plate(POD,0,PT,m.slab); curtain(POD,pl,0,3,{band:1.2,fh:PF});
  walk(POD,2.3,(a,b,l,nx,nz)=>piece(L,a,b,nx,nz,PT,PT+.9,-.3,.4,shade([208,212,214],.1),.04));
  for(let i=0;i<9;i++) plate(TP(i,.02),tl(i),tl(i+1),m.black); twist(0,9);
  for(let i=9;i<=TN;i++) plate(TP(i-.5,.1),tl(i)-.35,tl(i),m.slab); screw({frame:1,part:.35});
  for(let i=9;i<TN;i++) walk(TP(i,.7),4,(a,b,l,nx,nz)=>piece(L,a,a.map((v,k)=>v+(b[k]-v)*.16),nx,nz,tl(i),tl(i+1)-.35,-.6,0,shade(pick(CONC),.1),0));
  const core={cx:TWR.cx,cz:TWR.cz,hx:4,hz:4.6,r:.4}; plate(core,tl(9),CR+2.6,m.slab);
  pyramid(PYR,{upto:.55});
  // hoist and scaffold on the podium front
  scaffold(face('z',15.5),-14,-2,PT); { const x=7.2,z=7.2; for(let y=0;y<tl(9);y+=2.2) bb(G,x-.7,x+.7,y,y+2.1,z-.7,z+.7,y%4.4<2.2?[222,160,38]:[150,152,150]); } mesh(G); flush(); siteboard(15.8,-12,.0);
},

// 1: burnt-out: tower floors ragged with the glass blown out, core standing, pyramid caved in, podium gutted
destroyed1(H){
  const {m,bb,bx,shade,pick,mesh,face,broken,rubble,scorch,BURNT,bg,R,J,PI,trim,at,GEO}=H; const {plate,walk,piece,flush,L,P,curtain,pyramid,twist}=kit(H);
  scorch(-17,17,-15.5,15.5); plate(POD,0,.3,m.rub);
  // ragged height over the plan: the front corner (toward the street) burnt down most
  const hgt=(x,z)=>tl(10)-Math.max(0,(x-TWR.cx)+(z-TWR.cz))*1.1+Math.sin(x*.8)*2+Math.cos(z*.7)*2;
  // podium: burnt bands and stubs, no roof, gutted
  plate({...POD,hx:POD.hx-1,hz:POD.hz-1},0,1.0,m.rub);
  { const G=[]; [pl(1),pl(2),PT].forEach((y,k)=>{ for(let x=-16;x<15.5;x+=2.6) for(let z=-14.5;z<14;z+=2.6){ if(R()<.25+k*.25||(x>2&&z>2&&k>0)) continue; const sag=R()<.2; G.push([at(GEO(2.5,.35,2.5),x+1.3,y-.2-(sag?.7:0),z+1.3,sag?J(.5):0,0,sag?J(.5):0),shade(pick(BURNT),.3)]); } }); for(let x=-15.6;x<=16;x+=6.2) for(let z=-13.8;z<=14;z+=5.6) G.push([at(GEO(.6,PT-.4,.6),x,(PT-.4)/2,z),shade(pick(BURNT),.2)]); mesh(G); }
  for(let i=0;i<NT;i++) walk(TP(i,.7),4,(a,b,l,nx,nz)=>{ if(tl(i)+2<hgt(a[0],a[1])) piece(L,a,a.map((v,k)=>v+(b[k]-v)*.16),nx,nz,tl(i),tl(i+1),-.6,0,shade(pick(BURNT),.2),0); });
  curtain(POD,pl,0,3,{band:1.2,fh:PF,burnt:1,top:(u,x,z)=>PT-.5-Math.abs(Math.sin(u*PI*7))*6});
  // tower: what is left of each floor plate, some sagging
  { const G=[]; for(let i=1;i<=NT;i++){ const y=tl(i),p=TP(i-.5),c0=Math.cos(p.rot),s0=Math.sin(p.rot); for(let u=-p.hx+.3;u<p.hx-.6;u+=2.6) for(let v=-p.hz+.3;v<p.hz-.6;v+=2.6){ const U=u+1.3,V=v+1.3,dx=Math.max(0,Math.abs(U)-(p.hx-p.r)),dz=Math.max(0,Math.abs(V)-(p.hz-p.r)); if(Math.hypot(dx,dz)>p.r-.5) continue; const x=p.cx+U*c0-V*s0,z=p.cz+U*s0+V*c0; if(y>hgt(x,z)-1||R()<.12) continue; const sag=y>hgt(x,z)-5&&R()<.4,g=GEO(2.5,.35,2.5); g.rotateY(-p.rot); G.push([at(g,x,y-.2-(sag?.9:0),z,sag?J(.6):J(.03),0,sag?J(.6):J(.03)),shade(pick(BURNT),.3)]); } } mesh(G); }
  twist(0,NT,{burnt:1,top:(x,z)=>hgt(x,z)+1});
  // the screw crown has come down across the podium: a run of bent white ribs with some copper panes left in it
  { const G=[]; for(let k=0;k<8;k++){ const x=-13+k*2.6,z=9.6+Math.sin(k*.9)*1.4,h=2.2+k*.55; G.push([bg([x,PT-6,z],[x+1.6+J(.5),PT-6+h+4,z+1.8+J(.8)],.2,.16,5),shade([170,166,158],.25)]); if(k<7&&k%3!==1){ const q=GEO(2.1,h*.8,.14); q.rotateX(.42); q.rotateZ(-.2+J(.2)); q.translate(x+2,PT-4.4+h*.5,z+1.1); G.push([q,shade((k%2?COP[1]:MIR[1]).map(v=>v*.72),.25)]); } } G.push([bg([-13,PT-4.4,9.8],[5,PT-1.2,10.6],.2,.2,5),shade([150,146,140],.2)]); mesh(G); }
  const core={cx:TWR.cx,cz:TWR.cz,hx:4,hz:4.6,r:.4}; plate(core,PT,tl(11),m.rub); walk(core,1.6,(a,b,l,nx,nz,u)=>{ const t=tl(11)-Math.abs(Math.sin(u*9))*4; for(let y=PT;y<t;y+=1.5) piece(L,a,b,nx,nz,y,Math.min(t,y+1.5),0,.14,shade(pick(BURNT),.3),.06); });
  trim(face('x',POD.hx),-4,2,PT-2.5,.5);
  pyramid({...PYR,h:PYR.h*.55},{glass:0,burnt:1}); lift(H,()=>rubble(PYR.x-PYR.b,PYR.x+PYR.b,PYR.z-PYR.b,PYR.z+PYR.b,2,60,{ember:.1}));
  lift(H,()=>rubble(-16,16,-14.5,14.5,3.4,260,{ember:.08})); flush();
},

// 2: low heap: the stump of the core and a corner of the podium
destroyed2(H){
  const {m,bb,shade,pick,mesh,face,broken,rubble,scorch,BURNT,bg,R,J,PI}=H; const {plate,walk,piece,flush,L}=kit(H);
  scorch(-17,17,-15.5,15.5); plate(POD,0,.3,m.rub);
  lift(H,()=>rubble(-16.4,16.4,-15,15,7,520,{cols:[...BURNT,[196,198,198],[150,146,138],[150,96,54]]})); lift(H,()=>rubble(TWR.cx-10,TWR.cx+10,TWR.cz-10,TWR.cz+10,12,260));
  const core={cx:TWR.cx,cz:TWR.cz,hx:4,hz:4.6,r:.4}; plate(core,0,12.6,m.rub); walk(core,1.6,(a,b,l,nx,nz,u)=>{ const t=13.4-Math.abs(Math.sin(u*7))*3; for(let y=0;y<t;y+=1.5) piece(L,a,b,nx,nz,y,Math.min(t,y+1.5),0,.14,shade(pick(BURNT),.3),.06); });
  walk(POD,2.3,(a,b,l,nx,nz,u)=>{ if(u>.1&&u<.6) return; const t=2+Math.abs(Math.sin(u*20))*4; for(let y=0;y<t;y+=1.5) piece(L,a,b,nx,nz,y,Math.min(t,y+1.5),0,.34,shade(pick(BURNT),.3),.06); });
  flush();
}});
}
