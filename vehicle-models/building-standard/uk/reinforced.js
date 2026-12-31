// British castle wall (gb-reinforced), 1 × 1 tile per segment, and its corner tower (gb-reinforced-corner), finished only: same section, heights and joints as `reinforced`.
// Kept: wide foot, leaning core that fills its tile, a buttress every half tile (half a one at each tile edge), the walk with its floodlight mast, the corner pier
// both runs butt into, both faces alike, ends flush at z = ±2.4.
// British: thick grey rubble with pale coping, battlements that repeat evenly over every joint, arrow slits; the corner grows into a round tower head on corbels.
{
// ---- castle wall run: THE SAME TEXT STANDS IN reinforced.js AND gate.js, change both together (metres) ----
const TOE=.72, TW=2.3, B0=2.0, T0=1.72, Y1=6.1, DECK=6.2;      // foot course: top, half width; rubble core: half widths at foot and head, top; walk
const hw=y=>B0+(y-TOE)*(T0-B0)/(Y1-TOE);
// rubble wall along Z from z0 to z1, both faces alike. P = buttresses [middle, half width to -Z, to +Z]; M = merlons [z0,z1]; S = slits; e = ends to close [-1,1]
const run=(H,C,z0,z1,{P=[],M=[],S=[],e=[]}={})=>{ const {bb,mesh,shade,pick,m,at,GEO}=H, L=[], K=[], T=[], n=z1-z0, cu=C.CASTLE, two=(x0,x1,y0,y1,a,b,q)=>[1,-1].forEach(s=>bb(L,s>0?x0:-x1,s>0?x1:-x0,y0,y1,a,b,typeof q==='function'?q():q));
  const c0=z0+(e.includes(-1)?.1:0), c1=z1-(e.includes(1)?.1:0); H.frustum([[B0-.02,c0],[B0-.02,c1],[-B0+.02,c1],[-B0+.02,c0]],[[T0-.02,c0],[T0-.02,c1],[-T0+.02,c1],[-T0+.02,c0]],.02,DECK-.1,m.black);
  [1,-1].forEach(s=>{ C.surf(C.quadmap([s*B0,TOE,z0],[s*B0,TOE,z1],[s*T0,Y1,z1],[s*T0,Y1,z0]),Math.round(n/.86),11,{cols:cu,stag:1,v:.3,gap:.03,t:.13,lap:.04,back:0,mid:p=>[0,p[1],p[2]]}); });
  const nt=Math.round(n/1.2); for(let i=0;i<nt;i++){ const a=z0+n*i/nt,b=z0+n*(i+1)/nt; two(1.2,TW,.02,TOE-.18,a+.015,b-.015,()=>shade(pick(cu),.18)); two(1.2,TW-.12,TOE-.18,TOE,a+.015,b-.015,()=>shade(C.PORT[3],.08)); two(T0-.3,T0+.24,Y1-.1,Y1+.12,a+.01,b-.01,()=>shade(C.PORT[3],.08)); two(T0-.42,T0+.14,Y1+.12,Y1+.72,a+.015,b-.015,()=>shade(pick(cu),.24)); two(T0-.48,T0+.2,Y1+.72,Y1+.84,a+.01,b-.01,()=>shade(C.PORT[3],.1)); two(.02,T0-.42,DECK-.12,DECK,a+.015,b-.015,()=>shade([134,130,121],.16)); }
  M.forEach(([a,b])=>{ two(T0-.42,T0+.14,Y1+.84,Y1+1.62,a,b,()=>shade(pick(cu),.22)); two(T0-.52,T0+.26,Y1+1.62,Y1+1.8,a-(a>z0+.01?.07:0),b+(b<z1-.01?.07:0),()=>shade(C.PORT[2],.06)); });
  P.forEach(([z,l,r])=>{ const h=5.0,k=6; for(let j=0;j<k;j++){ const y=TOE+(h-TOE)*j/k,y2=TOE+(h-TOE)*(j+1)/k,d=j<3?.44:.3; two(hw(y2)-.1,Math.min(TW,hw(y)+d),y+.02,y2-.02,z-l,z+r,()=>shade(pick(cu),.24)); } two(hw(h)-.1,hw(h)+.4,h,h+.17,z-l-(l?.05:0),z+r+(r?.05:0),C.PORT[3]); });
  S.forEach(z=>{ const y=3.5; two(hw(y)-.05,hw(y)+.17,y-1.0,y+1.0,z-.42,z+.42,C.PORT[3]); [1,-1].forEach(s=>{ const x=s*(hw(y)+.18); K.push([at(GEO(.06,1.6,.22),x,y,z),[10,10,10]]); }); });
  { const y=5.62,k=Math.round(n/.8); two(hw(y),hw(y)+.17,y-.24,y+.24,z0,z1,C.PORT[2]); for(let i=0;i<k;i++) [1,-1].forEach(s=>T.push(at(GEO(.05,.28,n/k-.05),s*(hw(y)+.19),y,z0+n*(i+.5)/k))); }
  e.forEach(s=>{ const z=s>0?z1:z0; for(let i=0;i<2;i++) bb(L,-1.2+i*1.2+.015,i*1.2-.015,.02,TOE,s>0?z-.3:z,s>0?z:z+.3,shade(pick(cu),.2)); for(let j=0;j<11;j++){ const y=TOE+(Y1-TOE)*j/11,h=(Y1-TOE)/11,w=hw(y+h)-.03,k=3+j%2; for(let i=0;i<k;i++) bb(L,-w+2*w*i/k+.02,-w+2*w*(i+1)/k-.02,y+.02,y+h-.02,s>0?z-.12:z,s>0?z:z+.12,shade(pick(cu),.24)); } });
  mesh(L); if(K.length) mesh(K,m.black); H.add(H.merge(T),m.team); };
const mast=(H,C,x,y0,z,h)=>{ const {bb,bg,mesh,m,at,GEO}=H,L=[],Q=[],T=[],DK=[44,50,48]; L.push([bg([x,y0,z],[x,y0+h,z],.09,.07,8),C.IRONG]); bb(L,x-.2,x+.2,y0,y0+.12,z-.2,z+.2,DK); bb(L,x-.62,x+.62,y0+h-.08,y0+h+.04,z-.06,z+.06,DK); for(const s of [1,-1]){ bb(L,x+s*.5-.18,x+s*.5+.18,y0+h-.36,y0+h-.08,z-.24,z+.24,DK); Q.push([at(GEO(.05,.22,.4),x+s*.69,y0+h-.24,z,0,0,s*.5),[255,226,160]]); } bb(T,x-.11,x+.11,y0+h-1.0,y0+h-.6,z-.11,z+.11,[1,1,1]); mesh(L); mesh(Q,m.sign); mesh(T.map(e=>e[0]),m.team); };
// ---- end of the shared text ----
const HL=2.4;

registerBuilding({ id:'gb-reinforced', name:'British Castle Wall', role:'Heavy armoured wall, segments join in a line · 1 × 1 tile', dist:17, ty:3.8, seed:45,
build(H){ const C=GB(H); run(H,C,-HL,HL,{P:[[-HL,0,.42],[0,.42,.42],[HL,.42,0]],M:[[-1.88,-.52],[.52,1.88]],S:[-1.2,1.2],e:[-1,1]}); mast(H,C,0,DECK,0,2.5); }});

registerBuilding({ id:'gb-reinforced-corner', name:'British Castle Wall Corner', role:'Corner tower joining two runs · 1 × 1 tile', dist:21, ty:4.6, seed:55,
build(H){ const C=GB(H), {bb,mesh,shade,pick,at,GEO,m,add,cy,PI}=H, L=[], K=[], cu=C.CASTLE, p=2.02, y1=5.9, R1=2.08, HT=8.0;
  H.block(-p,p,-p,p,.02,y1,m.black); C.faces({x0:-p,x1:p,z0:-p,z1:p}).forEach(([F,a,b])=>{ C.wall(F,a,b,TOE,y1,'castle',{len:.86,h:.49,gap:.05,d1:.12}); for(let i=0;i<4;i++){ const s=a-.24+(b-a+.48)*i/4,e=(b-a+.48)/4; F.bb(L,s+.015,s+e-.015,.02,TOE-.18,-.4,.3,shade(pick(cu),.18)); F.bb(L,s+.015,s+e-.015,TOE-.18,TOE,-.4,.2,shade(C.PORT[3],.08)); } [a,b].forEach((s,k)=>{ for(let j=0;j<6;j++){ const w=j%2?.62:.9; F.bb(L,k?s-w:s-.24,k?s+.24:s+w,TOE+(y1-TOE-.7)*j/6+.02,TOE+(y1-TOE-.7)*(j+1)/6-.02,-.1,.26,shade(pick(cu),.24)); } });
    F.bb(L,-.46,.46,2.3,4.4,0,.2,C.PORT[3]); F.bb(K,-.12,.12,2.5,4.2,.1,.24,[10,10,10]); for(let i=0;i<4;i++) F.bb(L,a+(b-a)*i/4+.015,a+(b-a)*(i+1)/4-.015,y1-.02,y1+.1,-1,.16,shade(C.PORT[3],.1)); F.bb(L,a-.16,b+.16,y1-.62,y1-.42,0,.24,C.PORT[3]); });
  for(let k=0;k<20;k++){ const a=k/20*2*PI; [[y1-.35,1.92],[y1,2.0]].forEach(([y,r])=>L.push([at(GEO(.42,.34,.6),Math.sin(a)*(r-.12),y+.17,Math.cos(a)*(r-.12),0,a,0),shade(C.PORT[3],.1)])); }
  C.ringwall(0,0,R1,R1,y1+.3,HT,{kind:'castle',len:.82,h:.43}); C.teamring(0,0,R1+.02,7.35,{h:.28}); mesh([[at(cy(R1+.2,R1+.1,.2,28),0,HT-.02,0),C.PORT[3]]]);
  C.surf(C.ringmap(0,0,R1-.5,.1,HT+.1,HT+.16),j=>[12,6][j],2,{cols:[[134,130,121]],mid:()=>[0,0,0],v:.18,t:.06}); const n=9; for(let k=0;k<n*2;k++){ const a=k/n*PI; L.push([at(GEO(PI*R1/n+.02,.5,.5),Math.sin(a)*(R1-.12),HT+.3,Math.cos(a)*(R1-.12),0,a,0),shade(pick(cu),.24)]); if(k%2) continue; L.push([at(GEO(.86,.72,.5),Math.sin(a)*(R1-.12),HT+.9,Math.cos(a)*(R1-.12),0,a,0),shade(pick(cu),.22)],[at(GEO(1.0,.16,.66),Math.sin(a)*(R1-.12),HT+1.33,Math.cos(a)*(R1-.12),0,a,0),shade(C.PORT[2],.06)]); }
  mesh(L); mesh(K,m.black); mast(H,C,0,HT+.1,0,2.4); }});
}
