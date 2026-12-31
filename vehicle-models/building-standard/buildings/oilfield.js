// Oil seep (ground feature, not a game building), 3 x 3 tiles. Drawn under every oil reserve on the map.
// One continuous patch of soaked soil, not stacked discs: tar at the middle, crusted earth round it, breaking up into
// clods and stained grass at a ragged edge, with a few still pools, cracked plates and low sandstone where the bed
// breaks the surface. The wellhead in the middle and its lamps are separate (nature.gd wellhead), so it is not drawn here.
{
const R0=6.1;
registerBuilding({ id:'oilfield', name:'Oil Seep', role:'Oil reserve on the map · 3 × 3 tiles', dist:40, ty:1, seed:63,
build(H){
  const {THREE,R,J,at,cy,GEO,mesh,shade,pick,add,m}=H, sm=(a,b,x)=>{ const t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); };
  const h2=(i,j)=>{ const s=Math.sin(i*127.1+j*311.7)*43758.5453; return s-Math.floor(s); };
  const ns=(x,y)=>{ const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g); return (h2(i,j)*(1-u)+h2(i+1,j)*u)*(1-v)+(h2(i,j+1)*(1-u)+h2(i+1,j+1)*u)*v; };
  const fb=(x,y)=>ns(x,y)*.55+ns(x*2.1+7,y*2.1+3)*.3+ns(x*4.3+1,y*4.3+9)*.15;
  const POOL=[[2.7,1.6,1.6,1.0,.4],[-2.6,2.4,1.35,.85,-.5],[-1.5,-3.0,1.5,.85,.2],[3.3,-2.3,.7,.5,.9],[.5,3.9,.75,.45,0],[-3.9,-.5,.55,.42,.3]];
  const pool=(x,z)=>{ let d=9; POOL.forEach(([a,b,r,q,t])=>{ const X=(x-a)*Math.cos(t)+(z-b)*Math.sin(t),Z=(z-b)*Math.cos(t)-(x-a)*Math.sin(t); d=Math.min(d,Math.hypot(X/r,Z/q)+(fb(x*1.3+20,z*1.3)-.5)*.55); }); return d; };
  const edge=a=>R0*(.70+.42*fb(Math.cos(a)*1.9+4,Math.sin(a)*1.9+11)), C=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const TAR=[25,22,20],CRUST=[54,43,32],SOIL=[104,85,58],STAIN=[84,86,48],POOLC=[9,9,11],SHEEN=[58,60,66];
  // soaked ground in small tilted chips, so the light breaks over it; chips thin out towards the edge
  const L=[],s=.27; for(let i=-26;i<=26;i++) for(let j=-26;j<=26;j++){ const x=i*s+(j%2)*s/2+J(.09),z=j*s*.92+J(.09),d=Math.hypot(x,z),e=d/edge(Math.atan2(z,x)); if(e>1.12||e>.80&&R()<(e-.80)*3.0) continue;
    const n=fb(x*.8,z*.8),p=pool(x,z); let c=C(TAR,CRUST,sm(.34,.80,e+(n-.5)*.7)); c=C(c,SOIL,sm(.72,.98,e+(n-.5)*.4)); c=C(c,STAIN,sm(.90,1.1,e)); if(p<1) continue; if(p<1.25) c=C(TAR,c,(p-1)*3);
    const k=e>.8?.62+R()*.5:1.0; L.push([at(cy(s*.80*k,s*.88*k,.05+.05*R(),5+(R()*3|0)),x,.025+.05*n,z,J(.12),R()*3,J(.12)),shade(c,.34)]); }
  mesh(L);
  // pools: one still sheet each with a pale sheen crescent and a few bubbles, sunk just below the crust
  POOL.forEach(([a,b,r,q,t],k)=>{ const P=(f,y,col)=>{ const sh=new THREE.Shape(),N=40; for(let i=0;i<N;i++){ const w=i/N*6.2832,o=f*(1.0+.16*Math.sin(w*3+k)+.09*Math.sin(w*5+k*2)); const X=Math.cos(w)*r*o,Z=Math.sin(w)*q*o; i?sh.lineTo(X,Z):sh.moveTo(X,Z); } const g=new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI/2); g.rotateY(-t); g.translate(a,y,b); return [g.toNonIndexed(),col]; };
    const Q=[P(1.02,.045,[20,18,17]),P(.93,.052,POOLC)],g=P(.60,.057,SHEEN); g[0].translate(-.18*r,0,-.2*q); const h=P(.55,.062,[13,13,16]); h[0].translate(-.08*r,0,-.06*q); Q.push(g,h); for(let i=0;i<5;i++){ const w=R()*6.28; Q.push([at(new THREE.SphereGeometry(.05+.06*R(),7,5).scale(1,.6,1),a+Math.cos(w)*r*.6*R(),.065,b+Math.sin(w)*q*.6*R()),[46,46,50]]); } mesh(Q); });
  // sandstone where the oil bed breaks the surface: low chiselled blocks with stained feet
  const S=[]; const stone=(x,z,a,h,b,t)=>{ const g=new THREE.IcosahedronGeometry(1,2),P=g.attributes.position,cuts=[...Array(9)].map(()=>{ const w=R()*6.28,y=R()*1.5-.6,r=Math.sqrt(Math.max(0,1-y*y)); return [r*Math.cos(w),y,r*Math.sin(w),.62+.25*R()]; }),v=[]; for(let i=0;i<P.count;i++){ let q=[P.getX(i),P.getY(i),P.getZ(i)]; cuts.forEach(c=>{ const o=q[0]*c[0]+q[1]*c[1]+q[2]*c[2]-c[3]; if(o>0) q=q.map((u,k)=>u-c[k]*o*.95); }); P.setXYZ(i,q[0]*a,q[1]*h,q[2]*b); } g.computeVertexNormals(); S.push([at(g,x,h*.35,z,0,t,0),shade(pick([[142,128,102],[128,114,90],[156,142,116]]),.2)]); };
  [[-4.4,-2.9,1.0,.75,.62,.4],[-3.6,-3.7,.7,.95,.55,1.2],[-4.9,-1.8,.55,.42,.42,2],[4.5,-.5,.62,.5,.45,.7],[4.7,.5,.4,.3,.36,2.2],[-1.4,4.6,.6,.38,.44,.2],[1.7,-4.4,.5,.42,.4,1.5],[4.0,3.4,.34,.26,.3,0]].forEach(q=>stone(...q));
  for(let i=0;i<34;i++){ const a=R()*6.28,d=edge(a)*(.62+.5*R()); stone(Math.cos(a)*d,Math.sin(a)*d,.10+.12*R(),.08+.10*R(),.09+.1*R(),R()*6); } mesh(S);
  // dead and living grass along the ragged edge
  const G=[]; for(let i=0;i<46;i++){ const a=R()*6.28,d=edge(a)*(.86+.24*R()),x=Math.cos(a)*d,z=Math.sin(a)*d; if(pool(x,z)<1.2) continue; for(let j=0;j<5;j++){ const w=R()*6.28,l=.24+.34*R(); G.push([H.bg([x+J(.2),0,z+J(.2)],[x+Math.cos(w)*.22,l,z+Math.sin(w)*.22],.045,.01,3),shade(pick([[86,110,44],[104,118,52],[128,116,62],[72,96,38]]),.4)]); } } mesh(G);
}}); }
