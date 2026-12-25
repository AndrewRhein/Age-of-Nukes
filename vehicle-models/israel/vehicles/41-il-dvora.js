// Super Dvora Mk III fast patrol boat. 1 unit = 1 m: 27.2 m over the surface drives, 5.7 m beam, 1.1 m draft.
// Planing hull with a long clear foredeck, Typhoon 25 mm forward, low raked wheelhouse with an open upper steering position, raked arch mast with the camera ball, 12.7 mm remote gun aft, two surface-piercing drives.
registerVehicle({ id:'il-dvora', nation:'Israel', name:'Super Dvora Mk III', role:'Fast patrol boat with a Typhoon 25 mm gun', naval:true, draft:1.1,
build(K){
const {THREE:T,root,group,mats,M,paint}=K, PI=Math.PI, tm=mats.team, SD=[1,-1], G={};
// small repeated parts are built one by one, then fused into one mesh per material
let cap=null;const cp=f=>(...a)=>{const o=f(...a);cap&&cap.push(o);return o},add=cp(K.add),plate=cp(K.plate),frustum=cp(K.frustum);
const fuse=(fn,into)=>{const old=cap,L=cap=[],r=fn(),B=new Map();cap=old;
 L.forEach(o=>{if(!o.parent)return;const p=into||o.parent,k=B.get(p)||B.set(p,new Map()).get(p);(k.get(o.material)||k.set(o.material,[]).get(o.material)).push(o)});
 B.forEach((k,p)=>k.forEach((l,m)=>{if(l.length<2){old&&old.push(l[0]);return}const P=[],Q=[],U=[],v=new T.Vector3(),n=new T.Matrix3();
  l.forEach(o=>{o.updateMatrix();const X=o.matrix.clone();for(let q=o.parent;q!==p;q=q.parent){q.updateMatrix();X.premultiply(q.matrix)}n.getNormalMatrix(X);const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,a=g.attributes;
   for(let i=0;i<a.position.count;i++){v.fromBufferAttribute(a.position,i).applyMatrix4(X);P.push(v.x,v.y,v.z);v.fromBufferAttribute(a.normal,i).applyMatrix3(n).normalize();Q.push(v.x,v.y,v.z);U.push(a.uv.getX(i),a.uv.getY(i))}o.parent.remove(o)});
  const g=new T.BufferGeometry();[['position',P,3],['normal',Q,3],['uv',U,2]].forEach(([k,a,s])=>g.setAttribute(k,new T.Float32BufferAttribute(a,s)));add(g,m,0,0,0,p)}));return r};
const F=f=>(...a)=>fuse(()=>f(...a));
const memo=(k,f)=>G[k]||(G[k]=f()), lerp=(a,b,t)=>a+(b-a)*t, clamp=v=>Math.max(0,Math.min(1,v)), V=(...a)=>new T.Vector3(...a);
const range=(a,b,st,f)=>{const n=Math.max(1,Math.round((b-a)/st));for(let i=0;i<=n;i++)f(a+(b-a)*i/n,i)};
// box / cylinder standing on y; tube along +X starting at x; bar between two points
const bx=(w,h,d,m,x,y,z,p=root,ry=0)=>{const o=add(memo('b'+[w,h,d].map(v=>v.toFixed(2)),()=>new T.BoxGeometry(w,h,d)),m,x,y+h/2,z,p);o.rotation.y=ry;return o};
const cy=(a,b,h,m,x,y,z,p=root,n=10)=>add(memo('c'+[a,b,h.toFixed(2),n],()=>new T.CylinderGeometry(a,b,h,n)),m,x,y+h/2,z,p);
const tube=(r0,r1,L,m,x,y,z,p=root,n=10)=>{const o=add(memo('c'+[r1,r0,L,n],()=>new T.CylinderGeometry(r1,r0,L,n)),m,x+L/2,y,z,p);o.rotation.z=-PI/2;return o};
const bar=(a,b,r,m,p=root,n=5)=>{const A=V(...a),D=V(...b).sub(A),L=D.length(),o=add(memo('u'+n,()=>new T.CylinderGeometry(1,1,1,n,1,n<6)),m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,p);o.scale.set(r,L,r);o.quaternion.setFromUnitVectors(V(0,1,0),D.normalize());return o};
const ball=(r,m,x,y,z,p=root,sy=1)=>{const o=add(memo('s'+r,()=>r<.7?new T.SphereGeometry(r,10,6):r<1.3?new T.SphereGeometry(r,14,9):new T.SphereGeometry(r,20,13)),m,x,y,z,p);o.scale.y=sy;return o};
const N=(g,n)=>{g.name=n;return g};
const mesh=(pos,m,p=root)=>{const g=new T.BufferGeometry(),uv=[];for(let i=0;i<pos.length;i+=3)uv.push(pos[i]+pos[i+2]*.7,pos[i+1]+pos[i+2]*.7);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return add(g,m,0,0,0,p)};
const quad=(o,a,b,c,d)=>o.push(...a,...b,...c,...a,...c,...d);
// hull surface: s 0 (stern) .. 1 (bow)
const half=(s,y)=>{s=clamp(s);const d=H.draft,k=H.yk(s);if(y>=d)return lerp(H.bw(s),H.bd(s),Math.pow(clamp((y-d)/(H.yd(s)-d)),.8));return H.bw(s)*Math.sqrt(1-Math.pow(1-clamp((y-k)/(d-k)),2.6))};
const hp=(s,y,o=0)=>[lerp(H.xs(y),H.xb(y),s),y,half(s,y)+o], sOf=(x,y)=>(x-H.xs(y))/(H.xb(y)-H.xs(y)), zAt=(x,y)=>half(sOf(x,y),y);
const dk=x=>{let y=H.yd(.5);for(let i=0;i<4;i++)y=H.yd(clamp(sOf(x,y)));return y};
const samp=(a,b,n)=>{const q=[];for(let i=0;i<=n;i++)q.push(lerp(a,b,i/n));if(H.brk&&H.brk>a&&H.brk<b)q.push(H.brk-.0006,H.brk+.0006);return q.sort((x,y)=>x-y)};
const skin=(lo,hi,m,rows,s0=0,s1=1,ns=44,pw=1)=>{const o=[],SV=samp(s0,s1,ns),P=(i,j)=>{const s=SV[i];return hp(s,lerp(lo(s),hi(s),Math.pow(j/rows,pw)))},f=a=>[a[0],a[1],-a[2]];
 for(let j=0;j<rows;j++){for(let i=0;i<SV.length-1;i++){const a=P(i,j),b=P(i+1,j),c=P(i+1,j+1),d=P(i,j+1);quad(o,a,b,c,d);quad(o,f(a),f(d),f(c),f(b))}if(!s0){const a=P(0,j),d=P(0,j+1);quad(o,f(a),a,d,f(d))}}return mesh(o,m)};
const deckCap=(m,ns=44)=>{const o=[],SV=samp(0,1,ns),P=i=>hp(SV[i],H.yd(SV[i]));for(let i=0;i<SV.length-1;i++){const a=P(i),b=P(i+1);quad(o,a,b,[b[0],b[1],-b[2]],[a[0],a[1],-a[2]])}return mesh(o,m)};
const fy=v=>typeof v=='function'?v:()=>v;
const patch=(x0,x1,ya,yb,m,sd,out,n=1)=>{const o=[],A=fy(ya),Bb=fy(yb),P=(i,j)=>{const x=lerp(x0,x1,i/n),y=j<2?A(x):Bb(x);return[x,y,sd*(zAt(x,y)+(j%3?out:0))]};
 for(let i=0;i<n;i++)for(let j=0;j<3;j++)sd>0?quad(o,P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)):quad(o,P(i,j),P(i,j+1),P(i+1,j+1),P(i+1,j));return mesh(o,m)};
const DG=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgedc','abc','abcdefg','abcdfg'];
const segs=(str,h,f)=>{const w=.58*h,t=.17*h,R={a:[0,w,h-t,h],d:[0,w,0,t],g:[0,w,(h-t)/2,(h+t)/2],f:[0,t,h/2,h],b:[w-t,w,h/2,h],e:[0,t,0,h/2],c:[w-t,w,0,h/2]};let q=0;[...str].forEach(c=>{const o=c=='1'?-.41*h:0;[...DG[+c]].forEach(k=>{const r=R[k];f(r[0]+q+o,r[1]+q+o,r[2],r[3])});q+=h*(c=='1'?.4:.8)})};
const hullNum=F((str,x,y,h,m,sd,out)=>segs(str,h,(a,b,c,d)=>sd>0?patch(x+a,x+b,y+c,y+d,m,1,out):patch(x-b,x-a,y+c,y+d,m,-1,out)));
const rail=F((P,h,m,st=2,r=.06)=>{for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[2]-a[2]);for(const f of[.55,1])bar([a[0],a[1]+h*f,a[2]],[b[0],b[1]+h*f,b[2]],r,m,root,4);const n=Math.max(1,Math.round(L/st));for(let j=0;j<=n;j++)if(j||!i){const t=j/n;{const X=lerp(a[0],b[0],t),Y=lerp(a[1],b[1],t),Z=lerp(a[2],b[2],t);bar([X,Y,Z],[X,Y+h,Z],r,m,root,3)}}}});
const edge=(x0,x1,st,ins,sd)=>{const P=[];range(x0,x1,st,x=>{const y=dk(x);P.push([x,y-.03,sd*(zAt(x,y)-ins)])});return P};
// superstructure block with sloped walls, and things hung on its walls
const blk=(x0,x1,w,y0,y1,m,a=0,b=0,c=0,ch=0,p=root)=>{const[n,r]=Array.isArray(ch)?ch:[ch,ch],o=(e,f,g)=>n?[[e,-g+r],[e+r*.85,-g],[f-n*.85,-g],[f,-g+n],[f,g-n],[f-n*.85,g],[e+r*.85,g],[e,g-r]]:[[e,-g],[f,-g],[f,g],[e,g]];frustum(o(x0,x1,w),o(x0+a,x1-b,w-c),y0,y1,m,p);const t=y=>(y-y0)/(y1-y0);return{x0,x1,w,y0,y1,a,b,c,ch:n,p,o,Z:y=>w-c*t(y),F:y=>x1-b*t(y),A:y=>x0+a*t(y)}};
const roof=(b,m,h=.12,ins=.35)=>plate(b.o(b.x0+b.a+ins,b.x1-b.b-ins,b.w-b.c-ins),b.y1-.02,b.y1+h,m,b.p,0);
const hang=(b,f,u,y,w,h,m,t=.3)=>{if(w>=.8&&h>.5)(b.used=b.used||[]).push([f,u-w/2,u+w/2,y,y+h]);const c=y+h/2,k=b.y1-b.y0,o=f=='F'?bx(t,h,w,m,b.F(c),y,u,b.p):f=='A'?bx(t,h,w,m,b.A(c),y,u,b.p):bx(w,h,t,m,u,y,(f=='S'?1:-1)*b.Z(c,u),b.p);if(f=='F')o.rotation.z=Math.atan(b.b/k);else if(f=='A')o.rotation.z=-Math.atan(b.a/k);else o.rotation.x=(f=='S'?-1:1)*Math.atan(b.c/k);return o};
// small wall fittings placed by a seeded random
let sd0=11;const R=()=>(sd0=sd0*16807%2147483647)/2147483647;
const strip=F((b,f,u0,u1,n,y,h,fr)=>{const L=u1-u0;hang(b,f,(u0+u1)/2,y,L,h,gl,.16);for(let i=0;i<=n;i++)hang(b,f,u0+L*i/n,y-.05,.12,h+.1,fr,.24);[y-.1,y+h].forEach(q=>hang(b,f,(u0+u1)/2,q,L+.12,.1,fr,.28))});
// Israeli navy: neutral light grey hull and houses, dark grey weather decks, black boot-topping (paints of navies/33-il-saar6)
const hullM=paint(0x7f847d),sup=paint(0x858a83),deck=paint(0x424947),fd=paint(0x373d3d),low=paint(0x55302a),trim=paint(0x6f746e),dkg=paint(0x3e4543),lid=paint(0x60665f),can=paint(0x878c84),
 white=M(0xb4b6ae),blk0=M(0x1d2121),wire=M(0x747a74),seam=M(0x6f746e),gl=mats.glass,arr=M(0x4d5757),arr2=M(0x5a6564),dome=M(0xb4b6ae,{flatShading:false}),steel=mats.steel,tubeM=M(0x5a5d59),bul=paint(0x7f847d,{side:T.DoubleSide});
let tn=0,rn=0;
// fittings on the bevelled corners of a block; f 1 front, -1 rear
const wallAt=(b,f,s,y)=>{const n=b.ch,g=group(f>0?b.F(y)-n*.425:b.A(y)+n*.425,y,s*(b.Z(y,f>0?b.x1:b.x0)-n/2));g.rotation.y=f>0?-s*.705:-s*(PI-.705);const q=group(0,0,0,g);q.rotation.z=Math.atan(((f>0?b.b:b.a)*.65+b.c*.76)/(b.y1-b.y0));return q};
const yard=F((x,y,L,dy)=>SD.forEach(s=>{bar([x,y,s*.3],[x,y+dy,s*L],.09,trim);[.42,.7,.98].forEach((k,i)=>{cy(.045,.045,1.1+.25*i,dkg,x,y+dy*k-.02,s*L*k,root,5);bx(.24,.32,.24,trim,x,y+dy*k-.36,s*L*k)})}));
// complete hull: plating, boot topping, team line, scuttles, numbers, moorings, running gear
const hull=o=>{const wl=H.draft,n=72,SX=H.xs(H.yd(0)),BX=H.xb(wl);
 skin(H.yk,()=>wl-.5,low,8,0,1,n,1.8);skin(()=>wl-.5,()=>wl+.7,blk0,1,0,1,n);skin(()=>wl+.7,H.yd,hullM,5,0,1,n);deckCap(deck,n);skin(H.yd,s=>H.yd(s)+o.bul*clamp((s-o.bs)/.02),bul,1,o.bs,1,18);
 {const b=add(new T.SphereGeometry(o.bulb[1],16,12),low,o.bulb[0],o.bulb[1]+.02,0);b.scale.x=o.bulb[2]}
 SD.forEach(sd=>{o.team.forEach(([a,b])=>patch(a,b,q=>dk(q)-1.15-o.tb,q=>dk(q)-1.15,tm,sd,.15,Math.round((b-a)/3.4)));
  fuse(()=>{o.ports.forEach(([a,b,st,d])=>{for(let x=a;x<b;x+=st){const y=dk(x)-d,p=cy(.21,.21,.24,gl,x,0,sd*zAt(x,y),root,6);p.rotation.x=PI/2;p.position.y=y}});
   for(let x=SX+4;x<BX-10;x+=7.6)patch(x,x+.55,q=>dk(q)-.55,q=>dk(q)-.25,dkg,sd,.12);
   for(let x=SX+24;x<BX-36;x+=12.5)patch(x,x+.7,wl+1.6,wl+2.05,dkg,sd,.12)});
  const W=o.nh*(o.num.length*.8-.2);hullNum(o.num,sd>0?o.nx:o.nx+W,o.ny,o.nh,blk0,sd,.12);hullNum(o.num,sd>0?o.nx+.35:o.nx+W-.35,o.ny+.3,o.nh,white,sd,.2);
  fuse(()=>{o.moor.forEach(([a,b])=>{patch(a,b,q=>dk(q)-2.7,q=>dk(q)-1.8,trim,sd,.1);patch(a+.2,b-.2,q=>dk(q)-2.56,q=>dk(q)-1.94,blk0,sd,.16)});
   {const x=o.anc,y=dk(x)-4.6;patch(x-1.2,x+1.3,q=>dk(q)-4.4,q=>dk(q)-2.5,dkg,sd,.12);bx(.35,2.1,.35,steel,x,y,sd*(zAt(x,y+1)+.2));bx(1.9,.45,.45,steel,x,y,sd*(zAt(x,y)+.26));SD.forEach(k=>bx(.3,.8,.35,steel,x+k*.8,y+.3,sd*(zAt(x,y+.4)+.26)))}
   for(let i=0;i<6;i++)for(const x of[SX+1.4,o.anc-6])patch(x,x+.5,wl+.9+i*.6,wl+1.12+i*.6,white,sd,.12)});
  patch(o.bk[0],o.bk[1],o.bk[2],o.bk[2]+.22,low,sd,o.bk[3],10);
  (o.props||[o.prop]).forEach(([px,py,pz,pr,sx,nr],pi)=>{bar([px,py,sd*pz],[sx,py+.7,sd*pz*.92],.3,steel);[1,-1].forEach(d=>bar([px+2.6,py+.05,sd*pz],[px+3,py+2.6,sd*pz+d*1.1],.2,low));
  const g=N(group(px,py,sd*pz),'propeller_'+(pi*2+(sd>0?1:2)));fuse(()=>{tube(.5,.34,1.3,mats.brass,-.9,0,0,g);for(let i=0;i<5;i++){const q=group(0,0,0,g);q.rotation.x=i*PI*2/5;bx(.16,pr-.3,pr*.42,mats.brass,0,.25,0,q).rotation.y=.5}},g);
  nr||bx(2.6,wl*.6,.42,low,px-4,.7,sd*pz)});
  // mooring gear along the deck edge, capstan and chain, breakwater, edge rails
  fuse(()=>{for(const x of o.bol){const z=sd*Math.max(.7,zAt(x,dk(x))-1.05);bx(1.7,.12,.6,dkg,x+.45,dk(x)-.04,z);for(const d of[0,.9]){cy(.2,.24,.66,steel,x+d,dk(x)-.05,z,root,8);cy(.27,.27,.08,steel,x+d,dk(x)+.58,z,root,8)}const e=x+2.6;bx(.8,.3,.36,steel,e,dk(e)-.05,sd*Math.max(.5,zAt(e,dk(e))-.32))}});
  fuse(()=>{const x=o.cap,y=dk(x);bx(1.9,.3,1.8,dkg,x,y-.05,sd*(o.cz||1.7));cy(.6*o.ck,.7*o.ck,.9,trim,x,y+.1,sd*(o.cz||1.7),root,12);cy(.86*o.ck,.86*o.ck,.2,steel,x,y+.95,sd*(o.cz||1.7),root,12);bx(1.6,.9,.8,trim,x-2,y-.05,sd*(o.cz||1.7));
   for(let i=0;i<13;i++){const u=x+.9+i*(o.ck<.7?.5:.62);bx(.5,.16,i%2?.34:.16,dkg,u,dk(u)-.03,sd*Math.min((o.cz||1.7)-i*.03,zAt(u,dk(u))-.55))}{const u=x+(o.ck<.7?7.4:8.8);cy(.42*o.ck,.55*o.ck,.35,dkg,u,dk(u)-.05,sd*Math.min((o.cz||1.7)*.76,zAt(u,dk(u))-.6),root,10)}});
  if(o.brk)fuse(()=>{const x=o.brk,y=dk(x),w=zAt(x,y)*.84,q=group(x,y-.15,0);const a=.52;const L=w/Math.cos(a);const g2=group(0,0,0,q);g2.rotation.y=sd>0?a:-a;bx(.14,1.25,L,hullM,0,0,sd*L/2,g2);for(let i=1;i<6;i++)bx(.9,.85,.08,hullM,-.45,0,sd*L*i/6,g2)});
  o.rail.forEach(([a,b])=>rail(edge(a,b,4.8,.2,sd),1.05,wire,2.3,.04));
 });
 cy(.06,.09,3.6,wire,H.xb(H.yd(1))-2.2,dk(BX+8)-.1,0,root,5);
 fuse(()=>range(o.fz[0],o.fz[1],4.6,x=>bx(.07,.05,zAt(x,dk(x))*1.8,seam,x,dk(x),0)));
 // transom
 const y=H.yd(0),tw=half(0,y);bx(.2,o.tb,tw*1.7,tm,SX-.02,y-1.15-o.tb,0);
};
// ---- deck gear
const hatch=F((x,y,z,w=1.1,d=w)=>{bx(w,.26,d,trim,x,y-.05,z);bx(w-.2,.1,d-.2,lid,x,y+.2,z);bx(.12,.1,d*.7,dkg,x-w*.36,y+.24,z)});
// small real clutter strewn over a deck: vents, lockers, hatches, reels, boxes, pipe runs; keep[] holds circles left clear
let sd1=77;const R1=()=>(sd1=sd1*48271%2147483647)/2147483647;
// superstructure slab whose walls carry on from the hull side: base follows the deck edge, walls lean in by c, faceted nose
const panel=F((b,f,u,y,w,h,m=arr)=>{hang(b,f,u,y-.1,w+.2,h+.2,trim,.18);hang(b,f,u,y,w,h,m,.28);hang(b,f,u,y+h/2-.03,w,.06,trim,.34);hang(b,f,u,y,.06,h,trim,.34)});
// faceted single-barrel mount: k scales the 100 mm shield up to the 130 mm one
const gun=(x,y,k,bl,cal)=>{const n=++tn;fuse(()=>{cy(1.95*k,2.1*k,.5,dkg,x,y-.2,0,root,24);cy(1.75*k,1.8*k,.16,trim,x,y+.28,0,root,24)});const t=N(group(x,y+.4,0),'turret_'+n);t.userData.part='T';
 const O=(a,b,w,c,d)=>[[a,-w+c],[a+c,-w],[b-d,-w],[b,-w+d*.75],[b,w-d*.75],[b-d,w],[a+c,w],[a,w-c]].map(q=>[q[0]*k,q[1]*k]);
 fuse(()=>{frustum(O(-2.3,1.95,1.5,.5,1.1),O(-2.45,2.15,1.68,.5,1.2),0,.75*k,sup,t);frustum(O(-2.45,2.15,1.68,.5,1.2),O(-1.75,.75,.92,.35,.6),.75*k,2.35*k,sup,t);
  bx(1.35*k,1.15*k,.62*k,dkg,1.05*k,.5*k,0,t);bx(.1,1.2*k,1.1*k,trim,-2.4*k,.12*k,0,t);bx(.12,1*k,.62*k,dkg,-2.43*k,.2*k,0,t);cy(.3*k,.34*k,.2,trim,-1.2*k,2.33*k,.42*k,t,10);bx(.5*k,.26*k,.4*k,trim,.1*k,2.33*k,-.35*k,t);bx(.05,.16*k,.28*k,gl,.36*k,2.38*k,-.35*k,t);
  SD.forEach(s=>{bx(.8*k,.55*k,.08,trim,-1.1*k,.12*k,s*1.56*k,t);for(let i=0;i<3;i++)bx(.34*k,.05,.1,wire,-1.95*k,(.2+i*.2)*k,s*1.6*k,t)})},t);
 bx(.95*k,.06,.8*k,tm,-.75*k,2.35*k,-.0,t);
 const b=N(group(1*k,1.22*k,0,t),'barrel_'+n);b.userData.part='GN';fuse(()=>{const c=cal;bx(1*k,.78*k,.56*k,trim,.1*k,-.39*k,0,b);frustum([[.7*k,-.34*k],[1.45*k,-.2*k],[1.45*k,.2*k],[.7*k,.34*k]],[[.7*k,-.24*k],[1.35*k,-.15*k],[1.35*k,.15*k],[.7*k,.24*k]],-.32*k,.32*k,sup,b);tube(c*2.1,c*1.7,bl*.34,trim,1.2*k,0,0,b,14);tube(c*1.35,c*1.05,bl*.66,dkg,1.2*k+bl*.32,0,0,b,12);tube(c*1.4,c*1.4,.3,dkg,1.2*k+bl-.32,0,0,b,12);tube(c*.6,c*.6,.03,blk0,1.2*k+bl-.03,0,0,b,8)},b)};
// pipe run on brackets, lifebuoy in its rack, small deck davit, wall cable trunk, inclined ladder between levels
const typhoon=(x,y,z,ry=0,o={})=>{const n=++tn,k=o.mini?.72:1;fuse(()=>{cy(.62*k,.72*k,.12,trim,x,y-.03,z,root,18);cy(.42*k,.55*k,.42*k,sup,x,y+.06,z,root,16);for(let i=0;i<10;i++){const a=i*PI/5;bx(.07*k,.06,.07*k,steel,x+.63*k*Math.cos(a),y+.07,z+.63*k*Math.sin(a))}});
 const t=N(group(x,y+.08+.42*k,z),'turret_'+n);t.rotation.y=ry;if(o.main)t.userData.part='T';
 fuse(()=>{cy(.5*k,.5*k,.12*k,dkg,0,-.02,0,t,18);frustum([[-.5*k,-.44*k],[.42*k,-.44*k],[.42*k,.44*k],[-.5*k,.44*k]],[[-.42*k,-.34*k],[.24*k,-.34*k],[.24*k,.34*k],[-.42*k,.34*k]],.08*k,.52*k,sup,t);
  SD.forEach(s=>{frustum([[-.3*k,s*.33*k-.05*k],[.28*k,s*.33*k-.05*k],[.28*k,s*.33*k+.05*k],[-.3*k,s*.33*k+.05*k]],[[-.14*k,s*.33*k-.05*k],[.14*k,s*.33*k-.05*k],[.14*k,s*.33*k+.05*k],[-.14*k,s*.33*k+.05*k]],.5*k,1.08*k,sup,t);const c=cy(.11*k,.11*k,.12*k,steel,0,0,0,t,10);c.rotation.x=PI/2;c.position.set(0,.92*k,s*.42*k)});
  // ammunition boxes on the left, feed chute, junction boxes, rear access panel
  bx(.72*k,.56*k,.34*k,can,-.12*k,.42*k,-.62*k,t);bx(.76*k,.05*k,.38*k,trim,-.12*k,.97*k,-.62*k,t);bx(.5*k,.3*k,.02,trim,-.12*k,.55*k,-.8*k,t);bar([.02*k,.9*k,-.5*k],[.08*k,1.02*k,-.12*k],.06*k,dkg,t,6);bx(.06,.28*k,.4*k,trim,-.5*k,.15*k,0,t);bx(.24*k,.2*k,.14*k,trim,-.3*k,.52*k,.4*k,t);
  bar([-.4*k,.2*k,.44*k],[-.1*k,.62*k,.44*k],.025*k,dkg,t)},t);
 if(!o.mini||o.main)bx(.5*k,.03,.34*k,tm,-.12*k,1.02*k,-.62*k,t);
 const b=N(group(0,.92*k,0,t),'barrel_'+n);if(o.main)b.userData.part='GN';
 fuse(()=>{bx(1.05*k,.24*k,.26*k,dkg,-.12*k,-.12*k,0,b);bx(.6*k,.12*k,.36*k,trim,.02,-.2*k,0,b);bx(.34*k,.16*k,.2*k,trim,-.74*k,-.08*k,0,b);
  if(o.mini){tube(.035,.032,.45,dkg,.28,.02,0,b,8);tube(.022,.02,.55,dkg,.7,.02,0,b,8);tube(.034,.034,.12,dkg,1.22,.02,0,b,8);bx(.5,.18,.3,sup,-.05,.08,0,b)}
  else{tube(.085,.07,.5,trim,.4,0,0,b,12);tube(.05,.036,1.5,dkg,.88,0,0,b,10);tube(.058,.058,.26,dkg,2.32,0,0,b,10);for(let i=0;i<3;i++)tube(.064,.064,.025,trim,2.35+i*.08,0,0,b,10);tube(.03,.03,.02,blk0,2.575,0,0,b,8);tube(.032,.032,.8,steel,.36,-.13,0,b,8);bx(.62,.2,.32,sup,-.1,.12,0,b);bx(.4,.03,.2,trim,-.1,.32,0,b)}
  // stabilised sight on the right arm
  bx(.2*k,.1*k,.3*k,trim,0,-.05*k,.5*k,b);bx(.36*k,.42*k,.32*k,sup,.02*k,-.2*k,.68*k,b);bx(.04,.16*k,.14*k,gl,.2*k,.0,.62*k,b);bx(.04,.1*k,.1*k,gl,.2*k,-.14*k,.75*k,b);bx(.4*k,.03,.36*k,trim,.04*k,.22*k,.68*k,b)},b);return t};
const glz=M(0x16242c,{roughness:.2,metalness:.3}),rub=M(0x24282a),pad=M(0x2c3133),mark=M(0x8a5a3c);
// ---- hull stations: x, keel y, chine y, chine z, knuckle y, knuckle z, deck y, deck z
const S0=[[-12.3,.22,.62,2.3,1.5,2.62,2.2,2.56],[-6,0,.72,2.42,1.55,2.8,2.25,2.76],[0,.02,.92,2.36,1.66,2.82,2.36,2.78],[4.6,.14,1.28,1.98,1.86,2.6,2.56,2.62],[8,.42,1.66,1.38,2.12,2.06,2.78,2.16],[10.8,1.02,2.08,.72,2.45,1.28,3.0,1.46],[12.6,1.8,2.5,.26,2.78,.56,3.16,.78],[13.7,2.66,2.9,.04,3.06,.09,3.3,.17]];
const ST=[];for(let i=0;i<S0.length-1;i++){const n=i<2?2:3;for(let k=0;k<n;k++)ST.push(S0[i].map((v,j)=>lerp(v,S0[i+1][j],k/n)))}ST.push(S0[S0.length-1]);
const X0=-12.3,X1=13.7,WL=1.1;
const L=x=>{x=Math.max(X0,Math.min(X1,x));let i=0;while(i<ST.length-2&&x>ST[i+1][0])i++;const a=ST[i],b=ST[i+1],t=(x-a[0])/(b[0]-a[0]);return a.map((v,k)=>lerp(v,b[k],t))};
const DY=x=>L(x)[6],DZ=x=>L(x)[7],ZY=(x,y)=>{const[,k,cy_,cz,ky,kz,dy,dz]=L(x);return y<=k?0:y<cy_?cz*(y-k)/(cy_-k):y<ky?lerp(cz,kz,(y-cy_)/(ky-cy_)):lerp(kz,dz,Math.min(1,(y-ky)/(dy-ky)))};
const XS=ST.map(s=>s[0]);
// strip of plating between two heights, both sides; heights may follow the lines
const strake=(x0,x1,ya,yb,m,off=0,only=0)=>{const A=fy(ya),B=fy(yb),X=[x0,...XS.filter(v=>v>x0+.01&&v<x1-.01),x1];for(const s of SD){if(only&&only!=s)continue;const o=[];
 for(let i=0;i<X.length-1;i++){const p=(x,y,d)=>[x,y,s*(ZY(x,y)+d)],a=X[i],b=X[i+1],q=[[a,A(a)],[b,A(b)],[b,B(b)],[a,B(a)]],f=(...r)=>s>0?quad(o,...r):quad(o,...r.reverse());
  f(...q.map(([x,y])=>p(x,y,off)));if(off){f(p(a,B(a),off),p(b,B(b),off),p(b,B(b),-.02),p(a,B(a),-.02));f(p(a,A(a),-.02),p(b,A(b),-.02),p(b,A(b),off),p(a,A(a),off))}}
 if(off)for(const[x,k]of[[x0,-1],[x1,1]]){const r=[[x,A(x),s*(ZY(x,A(x))-.02)],[x,A(x),s*(ZY(x,A(x))+off)],[x,B(x),s*(ZY(x,B(x))+off)],[x,B(x),s*(ZY(x,B(x))-.02)]];k*s<0?quad(o,...r):quad(o,...r.reverse())}
 mesh(o,m)}};
const at=k=>x=>L(x)[k],mid=x=>{const l=L(x);return Math.max(l[1]+.001,Math.min(l[2],WL+.14))};
strake(X0,X1,at(1),x=>Math.max(L(x)[1],Math.min(mid(x),WL-.3)),low);strake(X0,X1,x=>Math.max(L(x)[1],Math.min(mid(x),WL-.3)),mid,blk0);strake(X0,X1,mid,at(2),hullM);strake(X0,X1,at(2),at(4),hullM);strake(X0,X1,at(4),at(6),hullM);
// spray rails under the chine, chine strip, rubbing strake, gunwale
fuse(()=>{strake(X0,11.6,at(2),x=>L(x)[2]+.05,trim,.07);strake(X0,12.4,x=>L(x)[4]-.045,x=>L(x)[4]+.045,rub,.07);strake(X0,X1,x=>DY(x)-.07,x=>DY(x)+.025,trim,.045);strake(-4,10.6,x=>lerp(L(x)[1],L(x)[2],.55),x=>lerp(L(x)[1],L(x)[2],.6),low,.05)});
strake(X0+.1,5.6,x=>DY(x)-.27,x=>DY(x)-.17,tm,.035);strake(8.3,12.8,x=>DY(x)-.27,x=>DY(x)-.17,tm,.035);
// ---- deck and transom
{const o=[],f=(x,z)=>[x,DY(x),z];for(let i=0;i<XS.length-1;i++){const a=XS[i],b=XS[i+1];quad(o,f(a,DZ(a)),f(b,DZ(b)),f(b,-DZ(b)),f(a,-DZ(a)))}mesh(o,deck);
 const t=[],s=ST[0],A=[[X0,s[1],0],[X0,s[2],s[3]],[X0,s[4],s[5]],[X0,s[6],s[7]],[X0,s[6],-s[7]],[X0,s[4],-s[5]],[X0,s[2],-s[3]]];for(let i=1;i<6;i++)t.push(...A[0],...A[i],...A[i+1]);mesh(t,hullM)}
const deckPad=(x0,x1,z0,z1,m,h=.02)=>{const o=[],X=[x0,...XS.filter(v=>v>x0+.01&&v<x1-.01),x1];for(let i=0;i<X.length-1;i++){const a=X[i],b=X[i+1],f=(x,z)=>[x,DY(x)+h,Math.max(-DZ(x)+.14,Math.min(DZ(x)-.14,z))];quad(o,f(a,z1),f(b,z1),f(b,z0),f(a,z0))}mesh(o,m)};
SD.forEach(s=>{for(let i=0;i<12;i++){const x=-8.6+i*1.12;deckPad(x,x+.95,s>0?2.12:-2.6,s>0?2.6:-2.12,fd)}for(let i=0;i<4;i++)deckPad(8.9+i*.85,9.65+i*.85,s>0?.28:-1.2,s>0?1.2:-.28,fd);deckPad(-12,-9.4,s>0?.12:-2.3,s>0?2.3:-.12,fd)});deckPad(5.7,8.5,-1.55,1.55,fd,.015);
// low toe rail round the bow with a rubber stem guard
fuse(()=>SD.forEach(s=>{for(let i=0;i<8;i++){const a=9.2+i*.55,b=a+.55;bar([a,DY(a)+.06,s*(DZ(a)-.05)],[b,DY(b)+.06,s*(DZ(b)-.05)],.045,trim)}}));bx(.1,.55,.2,rub,13.7,2.76,0);
// ---- hull side: scuttles, exhausts, vents, draught marks, anchor recess, number
fuse(()=>{for(const x of[-3.2,-1.9,-.6,3.6,4.8]){strake(x,x+.3,x=>L(x)[4]+.18,x=>L(x)[4]+.4,trim,.025);strake(x+.04,x+.26,x=>L(x)[4]+.21,x=>L(x)[4]+.37,glz,.04)}
 for(const x of[-10.9,-10.1]){strake(x,x+.55,1.02,1.34,trim,.05);strake(x+.07,x+.48,1.07,1.29,blk0,.065)}for(let i=0;i<4;i++){strake(-8.4+i*.95,-7.65+i*.95,x=>L(x)[4]+.16,x=>L(x)[4]+.44,trim,.025);for(let k=0;k<4;k++)strake(-8.35+i*.95,-7.7+i*.95,x=>L(x)[4]+.19+k*.06,x=>L(x)[4]+.215+k*.06,blk0,.035)}
 for(const x of[-4.6,1.4,2.2,7.4])strake(x,x+.12,1.72,1.84,dkg,.035);for(let i=0;i<14;i++){const x=-11.8+i*1.65;strake(x,x+.2,x=>DY(x)-.14,x=>DY(x)-.09,blk0,.05)}
 for(let i=0;i<5;i++){strake(-12.2,-12.05,.86+i*.12,.905+i*.12,white,.014);strake(10.9,11.05,x=>1.75+i*.12,x=>1.795+i*.12,white,.014)}
 strake(11.5,12.0,x=>L(x)[4]+.06,x=>L(x)[4]+.3,dkg,.025);strake(11.72,11.8,x=>L(x)[4]-.08,x=>L(x)[4]+.24,steel,.08);strake(11.55,11.95,x=>L(x)[4]-.08,x=>L(x)[4],steel,.08)});
SD.forEach(s=>{const str='836',h=.48,x=6.62;let W=0;segs(str,h,(a,b)=>W=Math.max(W,b));[[.03,-.03,blk0,.03],[0,0,white,.045]].forEach(([e,g,m,t])=>fuse(()=>segs(str,h,(a,b,c,d)=>{const X=(s>0?x+a:x+W-b)+e,Y=v=>q=>L(q)[4]+.1+v+g;strake(X,X+b-a,Y(c),Y(d),m,t,s)})))});
// ---- surface drives: ball housing, thrust tube, trim cylinder, half-sunk five-bladed screw, fin, guard frame
SD.forEach((s,i)=>{const z=s*1.18;fuse(()=>{bx(.12,.7,.72,trim,-12.33,.45,z);tube(.22,.26,.26,dkg,-12.6,.78,z,root,14);bar([-12.55,.78,z],[-13.22,.58,z],.11,trim,root,10);bar([-12.4,1.35,z],[-13.05,.72,z],.045,steel,root,8);bar([-12.4,1.35,z],[-12.72,1.05,z],.07,dkg,root,8);bar([-12.4,.95,z+s*.42],[-12.98,.68,z+s*.05],.035,steel,root,6);bx(.42,.42,.05,low,-12.98,.12,z)});
 const g=N(group(-13.25,.57,z),'propeller_'+(i+1));fuse(()=>{tube(.1,.07,.3,mats.brass,-.2,0,0,g,10);for(let k=0;k<5;k++){const q=group(0,0,0,g);q.rotation.x=k*PI*.4;bx(.05,.36,.27,mats.brass,-.04,.05,0,q).rotation.y=.55}},g);
 fuse(()=>{bar([-12.3,1.62,z-s*.6],[-13.4,1.62,z-s*.5],.035,wire);bar([-12.3,1.62,z+s*.75],[-13.4,1.62,z+s*.6],.035,wire);bar([-13.4,1.62,z-s*.5],[-13.4,1.62,z+s*.6],.035,wire);for(const d of[-.35,.05,.45])bar([-12.3,1.62,z+s*d],[-13.4,1.62,z+s*d],.022,wire,root,4);bar([-12.3,1.15,z+s*.1],[-13.3,1.6,z+s*.1],.03,wire)})});
fuse(()=>{bx(.06,.9,.7,trim,-12.32,1.2,0);bx(.08,.8,.6,sup,-12.33,1.25,0);for(const d of[-.2,.2])bar([-12.42,.7,d],[-12.42,2.2,d],.02,wire);for(let i=0;i<5;i++)bx(.03,.03,.4,wire,-12.42,.8+i*.3,0);SD.forEach(s=>bx(.06,.14,.14,mats.lamp,-12.34,1.95,s*2.2))});bx(.05,.12,1.9,tm,-12.33,2.0,-1.35);bx(.05,.12,1.9,tm,-12.33,2.0,1.35);
// ---- lower house, pilot house with a raked-back window band, eyebrow
const D0=2.2,TR=blk(-4.0,5.3,2.02,D0,3.55,sup,.15,1.35,.16,[.9,.1]),PH=blk(-2.9,3.75,1.82,3.5,4.85,sup,.18,1.35,.26,[.75,.1]);roof(TR,fd,.025,.1);
plate(PH.o(-2.8,2.5,1.62),4.83,4.93,trim,root,.02);plate(PH.o(-2.68,2.36,1.5),4.92,4.96,fd,root,0);
const pane=F((b,f,u,y,w,h)=>{hang(b,f,u,y,w,h,dkg,.035);hang(b,f,u,y+.045,w-.09,h-.09,glz,.055)});
[-.68,0,.68].forEach(z=>pane(PH,'F',z,3.98,.64,.68));SD.forEach(s=>{const q=wallAt(PH,1,s,4.32);fuse(()=>{bx(.045,.68,.72,dkg,0,-.34,0,q);bx(.065,.59,.63,glz,0,-.295,0,q)}); });
fuse(()=>{for(const z of[-.68,0,.68]){const g=group(PH.F(4.62)+.05,4.62,z);g.rotation.z=.78;bx(.02,.5,.025,blk0,.01,-.5,.05,g);bx(.05,.05,.06,dkg,0,0,0,g)}});
['S','P'].forEach(f=>{const s=f=='S'?1:-1;[[1.66,.78],[.8,.78],[-1.75,.7]].forEach(([u,w])=>pane(PH,f,u,4.0,w,.62));
 fuse(()=>{hang(PH,f,-.42,3.56,.82,1.2,trim,.03);hang(PH,f,-.42,3.6,.74,1.12,sup,.05);hang(PH,f,-.42,4.08,.56,.5,glz,.07);hang(PH,f,-.1,3.85,.05,.18,steel,.1);hang(PH,f,-.6,4.74,1.6,.05,dkg,.09)});
 for(const u of[3.3,2.2,1.1])fuse(()=>{hang(TR,f,u,2.78,.52,.38,trim,.03);hang(TR,f,u,2.82,.44,.3,glz,.05)});for(const u of[-1.6,-2.9])fuse(()=>{hang(TR,f,u,2.5,1.05,.78,trim,.03);for(let i=0;i<7;i++)hang(TR,f,u,2.55+i*.1,.95,.035,dkg,.07)});
 fuse(()=>{hang(TR,f,-.4,3.4,7.0,.05,trim,.05);hang(TR,f,.52,2.5,.3,.44,trim,.14);hang(TR,f,1.66,2.9,.07,.45,trim,.1);hang(TR,f,1.75,3.2,.18,.12,white,.12);hang(TR,f,-2.25,3.2,.18,.12,white,.12);tube(.045,.045,.46,mark,2.5,3.24,s*(TR.Z(3.24)+.08),root,8);for(const u of[-3.6,-.82,2.76])hang(TR,f,u,2.3,.05,1.05,trim,.06)});
 // steps up from the side deck, grab rails
 fuse(()=>{bx(.5,.06,.3,trim,-.42,2.74,s*2.06);bx(.5,.06,.3,trim,-.42,3.08,s*2.02);bar([-2.4,4.98,s*1.44],[1.6,4.98,s*1.44],.018,wire);bar([.1,3.62,s*1.9],[.1,4.5,s*1.74],.016,wire);bar([.1,3.62,s*1.9],[.1,3.62,s*1.8],.016,wire)});
 bx(.22,.12,.07,s>0?M(0x2d6a48):M(0x7a2d27),1.3,4.96,s*1.45)});
fuse(()=>{const q=TR.F(3.0),g=group(q,3.0,0);g.rotation.z=Math.atan(1);for(const z of[-.75,.75]){bx(.05,.6,.6,trim,0,-.3,z,g);bx(.07,.5,.5,sup,0,-.25,z,g);bx(.09,.26,.26,glz,0,-.13,z,g)}for(let i=0;i<6;i++)bx(.05,.05,.5,pad,0,-.6+i*.22,0,g)});
fuse(()=>{hang(TR,'A',0,2.3,.8,1.15,trim,.03);hang(TR,'A',0,2.34,.72,1.07,sup,.05);hang(PH,'A',0,3.6,.76,1.15,trim,.03);hang(PH,'A',0,3.64,.68,1.07,sup,.05);hang(PH,'A',0,4.1,.4,.44,glz,.07);for(const d of[-.2,.2])bar([-3.15,3.55,1.05+d],[-2.74,5.55,1.05+d],.02,wire);for(let i=0;i<6;i++)bx(.04,.03,.4,wire,-3.1+i*.06,3.7+i*.3,1.05)});SD.forEach(s=>pane(PH,'A',s*.85,4.02,.62,.56));
// ---- open upper steering position: raked screen, side coamings, console, wheel, two seats, awning frame
fuse(()=>{const g=group(1.72,4.94,0);g.rotation.z=.42;bx(.05,.62,2.3,sup,0,0,0,g);bx(.04,.3,2.2,glz,0,.62,0,g);bx(.06,.04,2.3,trim,0,.92,0,g);for(const z of[-.72,0,.72])bx(.055,.3,.05,trim,0,.62,z,g);
 SD.forEach(s=>{const q=group(0,4.94,s*1.2);q.rotation.x=-s*.12;frustum([[-1.4,-.03],[1.62,-.03],[1.62,.03],[-1.4,.03]],[[-1.4,-.03],[1.36,-.03],[1.36,.03],[-1.4,.03]],0,.58,sup,q);bx(2.86,.04,.1,trim,-.02,.57,0,q);frustum([[1.0,-.02],[1.36,-.02],[1.36,.02],[1.0,.02]],[[1.0,-.02],[1.18,-.02],[1.18,.02],[1.0,.02]],.6,.86,glz,q)});
 bx(.5,.72,1.5,can,1.05,4.94,0);const p=bx(.4,.04,1.4,dkg,.98,5.68,0);p.rotation.z=.35;for(const z of[-.45,.1])bx(.03,.2,.34,glz,.86,5.7,z);bx(.03,.12,.2,mats.lamp,.86,5.74,.52);const w=add(new T.TorusGeometry(.17,.02,6,16),blk0,.72,5.56,-.42);w.rotation.y=PI/2-.3;for(const z of[-.42,.42]){cy(.05,.09,.42,trim,.1,4.95,z,root,8);bx(.42,.1,.44,pad,.1,5.36,z);bx(.09,.5,.42,pad,-.12,5.42,z).rotation.z=.12}});
bx(1.1,.03,1.5,tm,-1.15,4.96,0);
// ---- raked arch mast: two streamlined legs, crown platform, radar, stabilised camera ball in front, yard, whips
fuse(()=>{SD.forEach(s=>{const o=[],P=(x,y,z,w,t)=>[[x-w,y,z-t],[x+w,y,z-t],[x+w,y,z+t],[x-w,y,z+t]],a=P(-1.95,4.92,s*1.42,.42,.09),b=P(-2.75,7.0,s*.86,.24,.07),Q=[a[0],a[1],a[2],a[3]],R=[b[0],b[1],b[2],b[3]];for(let i=0;i<4;i++){const j=(i+1)%4;quad(o,Q[i],R[i],R[j],Q[j])}mesh(o,sup);bar([-1.35,4.95,s*1.35],[-2.35,6.3,s*1.03],.035,trim)});bx(.72,.1,1.95,sup,-2.78,6.96,0);bx(.6,.04,1.8,trim,-2.78,7.05,0);bx(.3,.12,1.9,trim,-2.42,6.05,0);bx(.9,.06,.7,trim,-2.2,7.0,0)});
{const g=N(group(-2.85,7.08,0),'radar_1');g.rotation.y=.35;fuse(()=>{cy(.14,.18,.24,sup,0,0,0,g,12);bx(.15,.15,1.7,white,0,.24,0,g);bx(.05,.1,1.62,trim,-.1,.265,0,g)},g)}
fuse(()=>{cy(.15,.2,.12,trim,-1.95,7.04,0,root,14);SD.forEach(s=>bx(.16,.46,.06,trim,-1.95,7.12,s*.27))});{const g=N(group(-1.95,7.46,0),'director_1');fuse(()=>{ball(.25,sup,0,0,0,g);bx(.06,.18,.17,glz,.21,-.02,-.07,g);bx(.06,.1,.1,glz,.21,-.13,.1,g);cy(.1,.1,.06,dkg,0,.21,0,g,10)},g)}
fuse(()=>{bar([-3.0,7.05,0],[-3.25,9.0,0],.035,trim,root,6);bar([-3.12,8.0,-.8],[-3.12,8.0,.8],.025,trim);cy(.05,.05,.12,white,-3.25,8.98,0,root,8);cy(.12,.12,.16,dome,-3.18,8.4,0,root,10);SD.forEach(s=>{cy(.016,.016,.55,dkg,-3.12,8,s*.77,root,5);bx(.09,.13,.09,trim,-3.12,7.86,s*.5);cy(.05,.055,.14,mats.lamp,-3.06,7.6,s*.02,root,8);cy(.12,.14,.14,trim,-2.75,7.06,s*.78,root,10)});});
SD.forEach(s=>{ball(.17,dome,-2.75,7.32,s*.78);bar([-2.35,4.94,s*1.45],[-3.3,8.4,s*1.7],.013,dkg);cy(.04,.05,.2,trim,-2.35,4.94,s*1.45,root,6);fuse(()=>{const o=tube(.14,.14,.2,trim,1.75,5.12,s*1.38,root,12);bx(.05,.18,.05,trim,1.85,4.94,s*1.38);tube(.12,.12,.02,mats.lamp,1.95,5.12,s*1.38,root,12)})});
// ---- Typhoon 25 mm in the middle of the foredeck
typhoon(7.15,DY(7.15)+.0,0,0,{main:true});fuse(()=>SD.forEach(s=>{bx(.7,.42,.4,trim,5.75,DY(5.75)-.03,s*1.45);bx(.74,.04,.44,sup,5.75,DY(5.75)+.39,s*1.45);for(const d of[-.2,.2])bx(.07,.1,.02,dkg,5.75+d,DY(5.75)+.28,s*1.24)}));
// ---- engine casing aft of the house: intakes, hatches, rafts, 12.7 mm remote gun
const EC=blk(-9.1,-3.8,1.72,2.15,2.95,sup,.35,0,.12,[.02,.35]);roof(EC,fd,.02,.12);['S','P'].forEach(f=>{for(let k=0;k<4;k++)fuse(()=>{const u=-8.1+k*1.1;hang(EC,f,u,2.36,.9,.46,trim,.03);for(let i=0;i<5;i++)hang(EC,f,u,2.4+i*.08,.82,.03,dkg,.06)})});
fuse(()=>{for(const x of[-5.1,-6.3]){for(const z of[-.62,.62]){bx(1.0,.08,.95,trim,x,2.96,z);bx(.9,.04,.85,lid,x,3.03,z);bx(.05,.05,.4,steel,x-.36,3.06,z);for(const d of[-.3,.3])bx(.08,.05,.08,steel,x+.42,3.06,z+d)}}});
typhoon(-8.0,2.96,0,PI,{mini:true});
SD.forEach(s=>fuse(()=>{const z=s*1.36;tube(.27,.27,1.05,white,-5.0,3.36,z,root,14);for(const d of[.1,.5,.9]){tube(.282,.282,.04,dkg,-5.02+d,3.36,z,root,14);bx(.05,.32,.46,trim,-5+d,2.95,z)}
 cy(.09,.11,.34,trim,-6.95,2.93,s*1.25,root,10);cy(.17,.15,.1,trim,-6.95,3.25,s*1.25,root,10);bx(.3,.36,.3,trim,-4.2,2.93,s*.5)}));
// ---- after deck: tow post, smoke pots, lockers, fuel hatch, ensign staff
fuse(()=>{cy(.1,.12,.6,steel,-10.2,2.18,0,root,12);bar([-10.2,2.6,-.32],[-10.2,2.6,.32],.05,steel,root,8);bx(.6,.05,.6,trim,-10.2,2.18,0);SD.forEach(s=>{bx(.95,.44,.42,trim,-9.9,2.17,s*1.95);bx(.99,.04,.46,sup,-9.9,2.6,s*1.95);for(let i=0;i<4;i++)cy(.09,.09,.36,can,-11.9,2.18,s*(1.1+i*.24),root,10);bx(.12,.2,1.0,trim,-11.76,2.18,s*1.46);bx(.7,.07,.7,trim,-11.0,2.18,s*.75);bx(.6,.04,.6,lid,-11,2.24,s*.75);bx(.05,.04,.3,steel,-11.2,2.27,s*.75)})});
bar([-12.2,2.2,0],[-12.55,3.9,0],.02,wire,root,6);
// ---- cleats, anchor gear, hatch, rails, lifebuoys, bow staff
const cleat=F((x,z)=>{const y=DY(x);bx(.42,.03,.16,dkg,x,y,z);for(const d of[-.12,.12]){cy(.045,.05,.18,steel,x+d,y+.02,z,root,8);cy(.07,.07,.03,steel,x+d,y+.19,z,root,8)}});
SD.forEach(s=>{for(const x of[-11.8,-8.9,-1.2,5.0,10.9])cleat(x,s*(DZ(x)-.22));const run=(a,b,n)=>rail(Array.from({length:n+1},(_,i)=>{const x=lerp(a,b,i/n);return[x,DY(x)-.01,s*(DZ(x)-.07)]}),.88,wire,1.15,.016);run(-12.1,-9.3,2);run(-8.6,-1.4,4);run(-.1,5.2,3);run(5.2,12.7,6);
 const o=add(new T.TorusGeometry(.28,.058,6,16),mark,-3.95,3.02,s*1.45);o.rotation.y=PI/2;bx(.12,.1,.12,trim,-3.95,3.27,s*1.45)});
rail([[-12.15,2.2,-2.45],[-12.15,2.2,-.5]],.88,wire,1,.016);rail([[-12.15,2.2,.5],[-12.15,2.2,2.45]],.88,wire,1,.016);
fuse(()=>{const x=10.6,y=DY(x);bx(.46,.18,.4,trim,x,y-.02,0);const o=cy(.13,.13,.56,steel,x,0,0,root,12);o.rotation.x=PI/2;o.position.y=y+.3;for(const d of[-.27,.27]){const q=cy(.18,.18,.05,trim,x,0,d,root,12);q.rotation.x=PI/2;q.position.y=y+.3}bar([10.75,y+.26,.1],[12.6,DY(12.6)+.06,.05],.028,steel);bx(.4,.12,.26,trim,12.7,DY(12.7)-.02,0);bx(.8,.09,.8,trim,9.35,DY(9.35)-.01,0);bx(.7,.05,.7,lid,9.35,DY(9.35)+.08,0);bx(.05,.05,.4,steel,9.1,DY(9.35)+.13,0);SD.forEach(s=>{cy(.07,.09,.26,trim,8.75,DY(8.75)-.02,s*1.55,root,8);cy(.14,.12,.08,trim,8.75,DY(8.75)+.22,s*1.55,root,10)})});
bar([13.35,DY(13.35),0],[13.45,DY(13.35)+1.3,0],.018,wire);cy(.04,.04,.1,mats.lamp,13.45,DY(13.35)+1.28,0,root,8);
}});
