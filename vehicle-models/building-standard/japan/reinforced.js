// Japanese reinforced wall (jp-reinforced), 1 × 1 tile per segment, and its corner (jp-reinforced-corner): same section, heights and joints as `reinforced`.
// Kept: the wide foot and the core that leans in on both sides, the lamp mast with two heads in the middle of the segment, both faces alike, ends flush;
// the corner is a square pier that fills its tile, so runs can butt into it from every side.
// Japanese: a castle wall: leaning granite of fitted stones, a white parapet with loopholes, a silver tiled coping with a white-lined ridge; the corner
// is a small castle turret with a hipped tile roof.
{
const HL=2.4;                                   // half the segment length; ends at z = ±2.4
// ---- castle wall parts: THE SAME TEXT STANDS IN reinforced.js AND gate.js, change both together (metres) ----
// h: {hb half width at the foot, ht at the top of the stone, y1 top of the stone, wt half thickness of the white wall, y2 its top, rh ridge height above it, ew half width of the eave}
const HEAVY={hb:2.3,ht:1.45,y1:4.3,wt:.85,y2:6.1,rh:.85,ew:1.5};
const parts=H=>{ const C=JP(H), {THREE,m,bb,bg,at,GEO,shade,pick,PI,mesh,add,merge}=H, s={c:[],t:[],k:[],g:[]};
  const quad=(L,P,o,q)=>{ const g=new THREE.BufferGeometry(),c=[0,1,2].map(i=>(P[0][i]+P[1][i]+P[2][i]+P[3][i])/4),F=P.map(p=>[p[0]+o[0]*o[3],p[1]+o[1]*o[3],p[2]]),v=[],f=(a,b,d,r)=>{ const u=b.map((x,i)=>x-a[i]),w=d.map((x,i)=>x-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]]; n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0?v.push(...a,...d,...b):v.push(...a,...b,...d); }; f(F[0],F[1],F[2],o); f(F[0],F[2],F[3],o); for(let i=0;i<4;i++){ const j=(i+1)%4,r=[0,1,2].map(k=>(F[i][k]+F[j][k])/2-c[k]); f(P[i],P[j],F[j],r); f(P[i],F[j],F[i],r); } g.setAttribute('position',new THREE.Float32BufferAttribute(v,3)); g.computeVertexNormals(); L.push([g,q]); };
  // leaning faces of fitted stones along z on both sides; the joints wander inside the run and are square at its ends
  const stone=(z0,z1,h)=>{ const hw=y=>h.ht+(h.hb-h.ht)*Math.pow(1-y/h.y1,1.35), nr=Math.max(1,Math.round(h.y1/1.0)), nc=Math.max(1,Math.round((z1-z0)/1.2)), e=.16; for(const sd of [1,-1]) for(let j=0;j<nr;j++){ const od=j%2, n=nc+(od?1:0), Z=i=>i<=0?z0:i>=n?z1:z0+(i-(od?.5:0))*(z1-z0)/nc, zz=(i,t)=>i<=0||i>=n?Z(i):Z(i)+.17*Math.sin(i*4.1+j*2.7+t*2.2+sd), yy=(jj,i)=>jj<=0?0:jj>=nr?h.y1:jj*h.y1/nr+(i<=0||i>=n?0:.12*Math.sin(i*5.3+jj*3.1+sd));
      for(let i=0;i<n;i++){ const p=.03, a=[zz(i,0)+(i?p:0),zz(i+1,0)-(i<n-1?p:0),zz(i+1,1)-(i<n-1?p:0),zz(i,1)+(i?p:0)], y=[yy(j,i)+p*(j>0),yy(j,i+1)+p*(j>0),yy(j+1,i+1)-p,yy(j+1,i)-p]; quad(s.c,a.map((z,k)=>[sd*(hw(y[k])-e),y[k],z]),[sd,.18,0,e-.05+.09*Math.abs(Math.sin(i*2.3+j*1.7))],shade(pick(C.ISHI),.16)); } }
    { const g=new THREE.ExtrudeGeometry(new THREE.Shape([[-hw(0)+e,0],[hw(0)-e,0],[hw(h.y1*.4)-e,h.y1*.4],[h.ht-e,h.y1],[-h.ht+e,h.y1],[-hw(h.y1*.4)+e,h.y1*.4]].map(p=>new THREE.Vector2(...p))),{depth:z1-z0-.12,bevelEnabled:false}); g.translate(0,0,z0+.06); s.c.push([g,[58,56,52]]); }
    for(const [z,o] of [[z0,1],[z1,-1]]) for(let j=0;j<nr;j++){ const a=j*h.y1/nr,b=(j+1)*h.y1/nr,w=hw(b)-e; for(let i=0;i<3;i++) bb(s.c,-w+i*w*2/3+.03,-w+(i+1)*w*2/3-.03,a+.03,b-.03,Math.min(z,z+o*.06),Math.max(z,z+o*.06),shade(pick(C.ISHI),.14)); } };
  // white loopholed parapet with a tiled coping, both faces alike, ends flush
  const white=(z0,z1,h,{holes=1,ends=1}={})=>{ const n=Math.max(1,Math.round((z1-z0)/1.2)),w=(z1-z0)/n; bb(s.c,-h.wt+.06,h.wt-.06,h.y1,h.y2+h.rh*.4,z0+.05,z1-.05,[60,58,56]); for(const sd of [1,-1]){ const B=(l,a,b,y0,y1,p,q,c)=>bb(l,sd>0?a:-b,sd>0?b:-a,y0,y1,p,q,c), x=h.wt; for(let i=0;i<n;i++){ const a=z0+i*w,c=a+w/2; B(s.c,x-.08,x+.02,h.y1,h.y2,a+(i?.015:0),a+w-(i<n-1?.015:0),shade(pick(C.PLASTER),.07)); if(holes){ const r=i%2; B(s.c,x+.02,x+.07,h.y1+.62,h.y1+1.16,c-(r?.2:.13),c+(r?.2:.13),[28,28,30]); B(s.c,x+.02,x+.12,h.y1+1.16,h.y1+1.24,c-.27,c+.27,C.WHT); B(s.c,x+.02,x+.12,h.y1+.54,h.y1+.62,c-.27,c+.27,C.WHT); } }
      B(s.c,x-.05,x+.14,h.y1,h.y1+.2,z0,z1,shade(C.POST,.1)); B(s.c,x-.05,h.ew-.12,h.y2-.1,h.y2+.02,z0,z1,C.WHT); B(s.t,h.ew-.16,h.ew-.06,h.y2-.2,h.y2+.02,z0+.03,z1-.03);
      const k=Math.max(2,Math.round((z1-z0)/.6)),e=(z1-z0)/k,A=Math.atan2(h.rh,h.ew),l=Math.hypot(h.rh,h.ew)/3; for(let j=0;j<3;j++) for(let i=0;i<k;i++){ const f=(j+.5)/3; s.c.push([at(GEO(l+.12,.13,e-.04),sd*h.ew*(1-f),h.y2+.1+h.rh*f,z0+(i+.5)*e,0,0,-sd*(A-.09)),shade(pick(C.KAWARA),.16)]); if(i<k) s.c.push([at(GEO(l+.14,.12,.13),sd*h.ew*(1-f),h.y2+.2+h.rh*f,z0+(i+.5)*e+(i<k-1?e/2:0)-(i<k-1?0:.0),0,0,-sd*(A-.09)),shade(C.KAWARA[1],.12)]); } }
    const y=h.y2+h.rh; bb(s.c,-.26,.26,y+.05,y+.24,z0,z1,C.KAWARA[0]); bb(s.c,-.3,.3,y+.13,y+.18,z0,z1,C.WHT); bb(s.c,-.17,.17,y+.24,y+.42,z0,z1,C.KAWARA[1]);
    if(ends) for(const [z,o] of [[z0,1],[z1,-1]]) for(let j=0;j<2;j++) bb(s.c,-h.wt,h.wt,h.y1+j*(h.y2-h.y1)/2+.02,h.y1+(j+1)*(h.y2-h.y1)/2-.02,Math.min(z,z+o*.06),Math.max(z,z+o*.06),shade(C.PLASTER[0],.06)); };
  const mast=(z,y,h,x=0)=>{ const DK=[52,58,62]; s.c.push([bg([x,y,z],[x,y+h,z],.09,.07,8),DK]); bb(s.c,x-.62,x+.62,y+h-.08,y+h+.04,z-.06,z+.06,DK); for(const sd of [1,-1]){ bb(s.c,x+sd*.5-.18,x+sd*.5+.18,y+h-.36,y+h-.08,z-.24,z+.24,DK); s.g.push([at(GEO(.05,.22,.4),x+sd*.69,y+h-.24,z,0,0,sd*.5),[255,226,160]]); } };
  const flush=()=>{ if(s.c.length) mesh(s.c); if(s.t.length) mesh(s.t,m.team); if(s.k.length) mesh(s.k,m.black); if(s.g.length) mesh(s.g,m.sign); };
  return {C,s,stone,white,mast,flush}; };
// ---- end of the shared text ----

registerBuilding({ id:'jp-reinforced', name:'Japanese Castle Wall', role:'Heavy armoured wall, segments join in a line · 1 × 1 tile', dist:17, ty:3.8, seed:45,
build(H){ const P=parts(H); P.stone(-HL,HL,HEAVY); P.white(-HL,HL,HEAVY); P.mast(0,HEAVY.y2+HEAVY.rh+.4,1.35); P.flush(); }});

registerBuilding({ id:'jp-reinforced-corner', name:'Japanese Castle Wall Corner', role:'Castle turret joining two runs · 1 × 1 tile', dist:21, ty:4.6, seed:55,
build(H){ const P=parts(H), {C,s}=P, {flip}=C, {face,bb,shade,block,m}=H, A=1.86, Y=4.4, E=7.9, o={x0:-A,x1:A,z0:-A,z1:A};
  C.ishigaki({x0:-A-.1,x1:A+.1,z0:-A-.1,z1:A+.1},0,Y,{b:.06,sori:1.1,k:.8}); block(-A+.05,A-.05,-A+.05,A-.05,Y,E,m.black);
  [face('x',A),face('z',A),flip(face('x',-A)),flip(face('z',-A))].forEach(F=>{ C.castlewall(F,-A,A,Y-.02,E,{boards:.32,win:0,holes:C.slits(F,[-.95,.95],6.45,{w:.8,h:1})}); });
  C.tileroof({...o,y:E,h:1.35,over:.2,kind:'hip',tw:.56,th:.5,rs:.5}); P.mast(0,E+1.1,1.35); P.flush(); }});
}
