registerVehicle({ id:'cn-type052d', nation:'China', name:'Type 052D (Luyang III class)', role:'Guided-missile destroyer', naval:true, draft:6.2,
build(K){
const {THREE:T,root,add,plate,frustum,group,mats,M,paint}=K, PI=Math.PI, tm=mats.team, SD=[1,-1], G={};
const memo=(k,f)=>G[k]||(G[k]=f()), lerp=(a,b,t)=>a+(b-a)*t, clamp=v=>Math.max(0,Math.min(1,v)), V=(...a)=>new T.Vector3(...a);
const range=(a,b,st,f)=>{const n=Math.max(1,Math.round((b-a)/st));for(let i=0;i<=n;i++)f(a+(b-a)*i/n,i)};
// box / cylinder standing on y; tube along +X starting at x; bar between two points
const bx=(w,h,d,m,x,y,z,p=root,ry=0)=>{const o=add(memo('b'+[w,h,d].map(v=>v.toFixed(2)),()=>new T.BoxGeometry(w,h,d)),m,x,y+h/2,z,p);o.rotation.y=ry;return o};
const cy=(a,b,h,m,x,y,z,p=root,n=10)=>add(memo('c'+[a,b,h.toFixed(2),n],()=>new T.CylinderGeometry(a,b,h,n)),m,x,y+h/2,z,p);
const tube=(r0,r1,L,m,x,y,z,p=root,n=10)=>{const o=add(memo('c'+[r1,r0,L,n],()=>new T.CylinderGeometry(r1,r0,L,n)),m,x+L/2,y,z,p);o.rotation.z=-PI/2;return o};
const bar=(a,b,r,m,p=root,n=5)=>{const A=V(...a),D=V(...b).sub(A),L=D.length(),o=add(memo('u'+n,()=>new T.CylinderGeometry(1,1,1,n)),m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,p);o.scale.set(r,L,r);o.quaternion.setFromUnitVectors(V(0,1,0),D.normalize());return o};
const ball=(r,m,x,y,z,p=root,sy=1)=>{const o=add(memo('s'+r,()=>new T.SphereGeometry(r,20,14)),m,x,y,z,p);o.scale.y=sy;return o};
const ring=(a,b,m,x,y,z,p=root,n=32)=>{const o=add(new T.RingGeometry(a,b,n),m,x,y,z,p);o.rotation.x=-PI/2;return o};
const N=(g,n)=>{g.name=n;return g};
const mesh=(pos,m,p=root)=>{const g=new T.BufferGeometry(),uv=[];for(let i=0;i<pos.length;i+=3)uv.push(pos[i]+pos[i+2]*.7,pos[i+1]+pos[i+2]*.7);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return add(g,m,0,0,0,p)};
const quad=(o,a,b,c,d)=>o.push(...a,...b,...c,...a,...c,...d);
// loft through chamfered sections [x, yBottom, yTop, halfWidth]
const loft=(S,m,p=root,c=.35)=>{const o=[],R=S.map(([x,a,b,w])=>{const h=(b-a)*c,k=w*(1-c);return[[x,a,k],[x,a+h,w],[x,b-h,w],[x,b,k],[x,b,-k],[x,b-h,-w],[x,a+h,-w],[x,a,-k]]});
 for(let i=0;i<R.length-1;i++)for(let j=0;j<8;j++){const k=(j+1)%8;quad(o,R[i][j],R[i+1][j],R[i+1][k],R[i][k])}
 for(let j=1;j<7;j++){o.push(...R[0][0],...R[0][j],...R[0][j+1]);const e=R[R.length-1];o.push(...e[0],...e[j+1],...e[j])}return mesh(o,m,p)};
// hull surface: s 0 (stern) .. 1 (bow)
const half=(s,y)=>{s=clamp(s);const d=H.draft,k=H.yk(s);if(y>=d)return lerp(H.bw(s),H.bd(s),Math.pow(clamp((y-d)/(H.yd(s)-d)),.8));return H.bw(s)*Math.sqrt(1-Math.pow(1-clamp((y-k)/(d-k)),2.6))};
const hp=(s,y,o=0)=>[lerp(H.xs(y),H.xb(y),s),y,half(s,y)+o], sOf=(x,y)=>(x-H.xs(y))/(H.xb(y)-H.xs(y)), zAt=(x,y)=>half(sOf(x,y),y);
const dk=x=>{let y=H.yd(.5);for(let i=0;i<4;i++)y=H.yd(clamp(sOf(x,y)));return y};
const skin=(lo,hi,m,rows,s0=0,s1=1,ns=44,pw=1)=>{const o=[],P=(i,j)=>{const s=lerp(s0,s1,i/ns);return hp(s,lerp(lo(s),hi(s),Math.pow(j/rows,pw)))},f=a=>[a[0],a[1],-a[2]];
 for(let j=0;j<rows;j++){for(let i=0;i<ns;i++){const a=P(i,j),b=P(i+1,j),c=P(i+1,j+1),d=P(i,j+1);quad(o,a,b,c,d);quad(o,f(a),f(d),f(c),f(b))}if(!s0){const a=P(0,j),d=P(0,j+1);quad(o,f(a),a,d,f(d))}}return mesh(o,m)};
const deckCap=(m,ns=44)=>{const o=[],P=i=>hp(i/ns,H.yd(i/ns));for(let i=0;i<ns;i++){const a=P(i),b=P(i+1);quad(o,a,b,[b[0],b[1],-b[2]],[a[0],a[1],-a[2]])}return mesh(o,m)};
const fy=v=>typeof v=='function'?v:()=>v;
const patch=(x0,x1,ya,yb,m,sd,out,n=1)=>{const o=[],A=fy(ya),Bb=fy(yb),P=(i,j)=>{const x=lerp(x0,x1,i/n),y=j<2?A(x):Bb(x);return[x,y,sd*(zAt(x,y)+(j%3?out:0))]};
 for(let i=0;i<n;i++)for(let j=0;j<3;j++)sd>0?quad(o,P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)):quad(o,P(i,j),P(i,j+1),P(i+1,j+1),P(i+1,j));return mesh(o,m)};
const DG=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgedc','abc','abcdefg','abcdfg'];
const segs=(str,h,f)=>{const w=.58*h,t=.17*h,R={a:[0,w,h-t,h],d:[0,w,0,t],g:[0,w,(h-t)/2,(h+t)/2],f:[0,t,h/2,h],b:[w-t,w,h/2,h],e:[0,t,0,h/2],c:[w-t,w,0,h/2]};[...str].forEach((c,i)=>[...DG[+c]].forEach(k=>{const r=R[k];f(r[0]+i*h*.8,r[1]+i*h*.8,r[2],r[3])}))};
const hullNum=(str,x,y,h,m,sd,out)=>segs(str,h,(a,b,c,d)=>sd>0?patch(x+a,x+b,y+c,y+d,m,1,out):patch(x-b,x-a,y+c,y+d,m,-1,out));
const deckNum=(str,x,y,z,h,m,ry,t=.12,p=root)=>{const g=group(x,y,z,p);g.rotation.y=ry;const W=(str.length*.8-.22)*h/2;segs(str,h,(a,b,c,d)=>bx(b-a,t,d-c,m,(a+b)/2-W,0,h/2-(c+d)/2,g));return g};
const rail=(P,h,m,st=2,r=.06)=>{for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[2]-a[2]);for(const f of[.55,1])bar([a[0],a[1]+h*f,a[2]],[b[0],b[1]+h*f,b[2]],r,m,root,4);const n=Math.max(1,Math.round(L/st));for(let j=0;j<=n;j++)if(j||!i){const t=j/n;bx(r*2,h,r*2,m,lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t))}}};
const edge=(x0,x1,st,ins,sd)=>{const P=[];range(x0,x1,st,x=>{const y=dk(x);P.push([x,y-.03,sd*(zAt(x,y)-ins)])});return P};
// superstructure block with sloped walls, and things hung on its walls
const blk=(x0,x1,w,y0,y1,m,a=0,b=0,c=0,ch=0,p=root)=>{const o=(e,f,g)=>ch?[[e,-g+ch],[e+ch*.85,-g],[f-ch*.85,-g],[f,-g+ch],[f,g-ch],[f-ch*.85,g],[e+ch*.85,g],[e,g-ch]]:[[e,-g],[f,-g],[f,g],[e,g]];frustum(o(x0,x1,w),o(x0+a,x1-b,w-c),y0,y1,m,p);const t=y=>(y-y0)/(y1-y0);return{x0,x1,w,y0,y1,a,b,c,ch,p,o,Z:y=>w-c*t(y),F:y=>x1-b*t(y),A:y=>x0+a*t(y)}};
const roof=(b,m,h=.12,ins=.35)=>plate(b.o(b.x0+b.a+ins,b.x1-b.b-ins,b.w-b.c-ins),b.y1-.02,b.y1+h,m,b.p,0);
const hang=(b,f,u,y,w,h,m,t=.3)=>{if(w>=.8&&h>.5)(b.used=b.used||[]).push([f,u-w/2,u+w/2,y,y+h]);const c=y+h/2,k=b.y1-b.y0,o=f=='F'?bx(t,h,w,m,b.F(c),y,u,b.p):f=='A'?bx(t,h,w,m,b.A(c),y,u,b.p):bx(w,h,t,m,u,y,(f=='S'?1:-1)*b.Z(c),b.p);if(f=='F')o.rotation.z=Math.atan(b.b/k);else if(f=='A')o.rotation.z=-Math.atan(b.a/k);else o.rotation.x=(f=='S'?-1:1)*Math.atan(b.c/k);return o};
const row=(b,f,u0,u1,n,y,w,h,m,t)=>{for(let i=0;i<n;i++)hang(b,f,n>1?lerp(u0,u1,i/(n-1)):u0,y,w,h,m,t)};
// weathering and fine structure
let sd0=11;const R=()=>(sd0=sd0*16807%2147483647)/2147483647;
const rust=M(0x6b4630,{transparent:true,opacity:.22,depthWrite:false}),grime=M(0x2e3230,{transparent:true,opacity:.22,depthWrite:false});
const streaks=(x0,x1,st,top,lo,o)=>SD.forEach(sd=>range(x0,x1,st,x=>{x+=R()*st*.7;const y=dk(x)-top-R()*.8,L=(y-lo)*(.25+R()*.6);patch(x,x+.1+R()*.22,y-L,y,R()<.6?rust:grime,sd,o)}));
const strip=(b,f,u0,u1,n,y,h,fr)=>{const L=u1-u0;hang(b,f,(u0+u1)/2,y,L,h,gl,.16);for(let i=0;i<=n;i++)hang(b,f,u0+L*i/n,y-.05,.12,h+.1,fr,.24);[y-.1,y+h].forEach(q=>hang(b,f,(u0+u1)/2,q,L+.12,.1,fr,.28))};
const door=(b,f,u,y)=>{hang(b,f,u,y,.95,1.95,trim,.14);hang(b,f,u,y+.12,.75,1.7,sup,.2);hang(b,f,u+.25,y+.9,.1,.25,steel,.28)};
const louv=(b,f,u,y,w,h)=>{hang(b,f,u,y,w,h,dkg,.16);const n=Math.round(h/.28);for(let i=0;i<n;i++)hang(b,f,u,y+.06+i*h/n,w-.1,.09,trim,.26)};
const vent=(x,y,z,k=1)=>{cy(.22*k,.26*k,.7*k,sup,x,y-.05,z,root,8);cy(.4*k,.36*k,.22*k,trim,x,y+.62*k,z,root,8)};
const unit=(x,y,z,w,h,d)=>{bx(w,h,d,trim,x,y-.03,z);bx(w*.7,.08,d*.7,dkg,x,y+h-.03,z)};
const ladder=(x,y0,y1,z,ax)=>{for(const d of[-.25,.25])bar(ax?[x+d,y0,z]:[x,y0,z+d],ax?[x+d,y1,z]:[x,y1,z+d],.035,wire,root,4);for(let y=y0+.3;y<y1;y+=.45)ax?bx(.5,.05,.05,wire,x,y,z):bx(.05,.05,.5,wire,x,y,z)};
const seams=(xs,rows,o)=>SD.forEach(sd=>{xs.forEach(x=>patch(x-.03,x+.03,H.draft+.6,q=>dk(q)-.05,seam,sd,o));rows.forEach(t=>patch(H.xs(9)+.6,H.xb(H.draft)-3,q=>lerp(H.draft+.6,dk(q),t),q=>lerp(H.draft+.6,dk(q),t)+.05,seam,sd,o,36))});
const raft=(x,y,z,m)=>{tube(.32,.32,1.25,m,x-.62,y+.42,z,root,8);for(const d of[-.38,.38]){bx(.09,.68,.68,trim,x+d,y+.08,z);bx(.09,.2,.8,dkg,x+d,y-.03,z)}};
const hullM=paint(0x9ba4a8),sup=paint(0x9fa8ab),deck=paint(0x4b332c),fd=paint(0x45494a),low=paint(0x552824),trim=paint(0x868f93),dkg=paint(0x4b5256),lid=paint(0x505759),
 white=M(0xc9cbc8),blk0=M(0x1f2123),wire=M(0x8f979b),seam=M(0x848d91),gl=M(0x17262e,{roughness:.3}),arr=M(0x566167),dome=M(0xa9b0b1,{flatShading:false}),steel=mats.steel,bul=paint(0x9ba4a8,{side:T.DoubleSide});
let tn=0,rn=0;const can=paint(0x87918f);
// fittings on the bevelled corners of a block; f 1 front, -1 rear
const wallAt=(b,f,s,y)=>{const n=b.ch,g=group(f>0?b.F(y)-n*.425:b.A(y)+n*.425,y,s*(b.Z(y)-n/2));g.rotation.y=f>0?-s*.705:-s*(PI-.705);const q=group(0,0,0,g);q.rotation.z=Math.atan(((f>0?b.b:b.a)*.65+b.c*.76)/(b.y1-b.y0));return q};
const face=(q,w,h)=>{bx(.3,h+.6,w+.6,trim,.02,-h/2-.3,0,q);bx(.3,h,w,arr,.12,-h/2,0,q);for(let i=-2;i<=2;i++)bx(.3,h,.06,trim,.15,-h/2,i*w/5,q);for(let i=1;i<5;i++)bx(.3,.06,w,trim,.15,-h/2+i*h/5,0,q)};
const cornerGlass=(b,y,h)=>SD.forEach(s=>{const q=wallAt(b,1,s,y+h/2),w=b.ch*1.31;bx(.16,h,w,gl,0,-h/2,0,q);const n=Math.round(w/1);for(let i=0;i<=n;i++)bx(.24,h+.1,.12,trim,0,-h/2-.05,-w/2+w*i/n,q);[-h/2-.1,h/2].forEach(e=>bx(.28,.1,w+.12,trim,0,e,0,q))});
const wing=(x,y,z0,z1,s,w)=>{const c=(z0+z1)/2,d=z1-z0;bx(w,.18,d,sup,x,y,s*c);bx(w,1.05,.1,sup,x,y+.15,s*(z1-.05));SD.forEach(k=>bx(.1,1.05,d,sup,x+k*(w/2-.05),y+.15,s*c));SD.forEach(k=>bar([x+k*w*.35,y+.05,s*(z1-.4)],[x+k*w*.35,y-1.5,s*(z0-.1)],.08,sup));cy(.15,.19,1,dkg,x+w*.25,y+.12,s*(z1-.55),root,6);bx(.42,.38,.42,trim,x+w*.25,y+1.1,s*(z1-.55))};
const yard=(x,y,L,dy)=>SD.forEach(s=>{bar([x,y,s*.3],[x,y+dy,s*L],.09,trim);[.42,.7,.98].forEach((k,i)=>{cy(.045,.045,1.1+.25*i,dkg,x,y+dy*k-.02,s*L*k,root,5);bx(.24,.32,.24,trim,x,y+dy*k-.36,s*L*k)})});
// pipes, lamps, hose boxes and junction boxes along a wall
const dress=(b,u0,u1,y,H1)=>['S','P'].forEach(f=>range(u0,u1,1.25,x=>{const u=x+(R()-.5)*.6,k=R();if((b.used||[]).some(q=>q[0]==f&&u>q[1]-.5&&u<q[2]+.4&&q[3]<y+H1&&q[4]>y)||R()<.2)return;if(k<.3){hang(b,f,u,y+.7,.5,.65,trim,.3);hang(b,f,u,y+.8,.36,.44,dkg,.36)}else if(k<.62){hang(b,f,u,y+.1,.08,H1,trim,.2);hang(b,f,u+.16,y+.1,.05,H1*.8,seam,.18);hang(b,f,u+.08,y+H1*.55,.4,.1,trim,.26)}else if(k<.85){hang(b,f,u,y+H1*.8,.22,.16,white,.36);hang(b,f,u,y+H1*.8+.16,.34,.06,dkg,.44)}else{hang(b,f,u,y+.35,.8,.3,trim,.4);hang(b,f,u,y+.65,.9,.05,dkg,.46)}}));
const locker=(x,y,z,w=1.4)=>{bx(w,.6,.55,trim,x,y-.03,z);bx(w+.08,.07,.63,sup,x,y+.55,z);bx(.1,.12,.66,dkg,x,y+.35,z)};
const reel=(x,y,z)=>{for(const d of[-.4,.4])bx(.62,.72,.06,trim,x,y-.03,z+d);const o=cy(.26,.26,.8,dkg,x,0,z,root,12);o.rotation.x=PI/2;o.position.y=y+.4};
// complete hull: plating, boot topping, team band, ports, numbers, moorings, running gear
const hull=o=>{const wl=H.draft,n=60,SX=H.xs(DY),BX=H.xb(wl);
 skin(H.yk,()=>wl-.45,low,8,0,1,n,1.8);skin(()=>wl-.45,()=>wl+.55,blk0,1,0,1,n);skin(()=>wl+.55,H.yd,hullM,4,0,1,n);deckCap(deck,n);skin(H.yd,s=>H.yd(s)+o.bul*clamp((s-o.bs)/.03),bul,1,o.bs,1,18);
 {const b=add(new T.SphereGeometry(o.bulb[1],16,12),low,o.bulb[0],o.bulb[1]+.02,0);b.scale.x=2.3}
 const xs=[];range(SX+5,BX-6,o.seam||6.4,x=>xs.push(x));seams(xs,[.36,.68],.05);streaks(SX+2,BX-10,o.st||7.5,1.1,wl+.7,.09);
 SD.forEach(sd=>{patch(SX+.4,H.xb(H.yd(1)-1)-1.2,q=>dk(q)-1.2,q=>dk(q)-1.2+o.tb,tm,sd,.16,52);
  for(let x=o.ports[0];x<o.ports[1];x+=o.ports[2]){const y=dk(x)-2.3,p=cy(.18,.18,.24,gl,x,0,sd*zAt(x,y),root,8);p.rotation.x=PI/2;p.position.y=y}
  for(let x=SX+4;x<BX-10;x+=7.2)patch(x,x+.55,q=>dk(q)-.5,q=>dk(q)-.24,dkg,sd,.12);
  for(let x=SX+24;x<BX-36;x+=11.5)patch(x,x+.6,wl+1.5,wl+1.9,dkg,sd,.12);
  hullNum(o.num,sd>0?o.nx:o.nx+o.nh*(o.num.length*.8-.2),o.ny,o.nh,blk0,sd,.12);hullNum(o.num,sd>0?o.nx+.35:o.nx+o.nh*(o.num.length*.8-.2)-.35,o.ny+.28,o.nh,white,sd,.2);
  o.moor.forEach(([a,b])=>{patch(a,b,q=>dk(q)-2.5,q=>dk(q)-1.5,trim,sd,.1);patch(a+.2,b-.2,q=>dk(q)-2.36,q=>dk(q)-1.64,blk0,sd,.16)});
  {const x=o.anc,y=dk(x)-4.2;patch(x-1,x+1.1,q=>dk(q)-4,q=>dk(q)-2.45,dkg,sd,.12);bx(.3,1.7,.3,steel,x,y,sd*(zAt(x,y+1)+.18));bx(1.45,.38,.4,steel,x,y,sd*(zAt(x,y)+.22))}
  for(let i=0;i<5;i++)for(const x of[SX+1.4,o.anc-6])patch(x,x+.45,wl+.7+i*.55,wl+.9+i*.55,white,sd,.12);
  patch(-22,20,1.3,1.52,low,sd,.8,10);
  const [px,py,pz,pr,sx]=o.prop;bar([px,py,sd*pz],[sx,py+.6,sd*pz*.92],.22,steel);[1,-1].forEach(d=>bar([px+2.4,py+.05,sd*pz],[px+2.8,py+2.2,sd*pz+d*.9],.16,low));
  const g=N(group(px,py,sd*pz),'propeller_'+(sd>0?1:2));tube(.4,.26,1.1,mats.brass,-.75,0,0,g);for(let i=0;i<5;i++){const q=group(0,0,0,g);q.rotation.x=i*PI*2/5;bx(.14,pr-.25,pr*.42,mats.brass,0,.18,0,q).rotation.y=.5}
  bx(2,wl*.62,.34,low,px-3.2,.6,sd*pz);
  // foredeck: bollards, capstan and chain, breakwater, vents, edge rails
  for(const x of o.bol)for(const d of[0,.85])cy(.19,.23,.62,steel,x+d,dk(x)-.05,sd*Math.max(.55,zAt(x,dk(x))-.95),root,8);
  {const x=o.cap,y=dk(x);cy(.55,.62,.7,trim,x,y-.05,sd*1.25,root,12);cy(.74,.74,.18,steel,x,y+.6,sd*1.25,root,12);bar([x+.6,y+.25,sd*1.2],[x+6,dk(x+6)+.12,sd*.75],.1,dkg)}
  {const x=o.brk,y=dk(x),w=zAt(x,y)*.86;bx(.12,1,w,sup,x,y-.12,sd*w/2*.96).rotation.y=sd*.4;for(let i=0;i<4;i++)bar([x-.9-i*w*.1,y-.05,sd*w*(.2+i*.2)],[x-w*(.2+i*.2-.5)*.42-.1,y+.65,sd*w*(.2+i*.2)],.05,sup)}
  o.vent.forEach(([x,z])=>vent(x,dk(x),sd*z,1));
  o.rail.forEach(([a,b])=>rail(edge(a,b,4.6,.2,sd),1.05,wire,2.2,.035));
 });
 cy(.05,.07,2.6,wire,H.xb(H.yd(1))-1.7,dk(BX+6)-.1,0,root,5);
 range(o.fz[0],o.fz[1],4.3,x=>bx(.07,.05,zAt(x,dk(x))*1.8,seam,x,dk(x),0));
 o.lids.forEach(q=>{bx(1.1,.3,1.1,trim,q[0],dk(q[0])-.06,q[1]);bx(.86,.1,.86,dkg,q[0],dk(q[0])+.22,q[1])});
 // transom
 const tw=half(0,DY);bx(.2,.42,tw*1.7,tm,SX-.02,DY-1.2,0);[-.7,.7].forEach(k=>{bx(.16,1.15,1.7,trim,SX,DY-3.5,k*tw);bx(.2,.9,1.45,blk0,SX-.02,DY-3.38,k*tw)});
};
let hn=0;const vls=(x0,z0,nx,nz,y,p)=>{const mx=.45,my=.45,W=nx*p+(nx/4-1|0)*mx,D=nz*p+my;bx(W+1,.42,D+1,trim,x0+W/2,y,z0+D/2);for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=x0+(i+.5)*p+(i>>2)*mx,z=z0+(j+.5)*p+(j>=nz/2?my:0),g=N(group(x-p/2+.1,y+.42,z),'hatch_'+(++hn));bx(p-.16,.16,p-.16,lid,p/2-.1,-.03,0,g);bx(.12,.07,p*.5,dkg,.2,.11,0,g)}
 bx(W,.08,.18,dkg,x0+W/2,y+.4,z0+D/2);SD.forEach(s=>bx(W+1,.1,.2,tm,x0+W/2,y+.4,z0+D/2+s*(D/2+.36)))};
const gun130=(x,y,k)=>{cy(2.2,2.3,.5,dkg,x,y-.15,0,root,20);const n=++tn,t=N(group(x,y+.3,0),'turret_'+n),S=a=>a.map(q=>q.map(v=>v*k)),mid=S([[-2.7,-1.35],[-2.1,-1.85],[1.1,-1.85],[2.5,-.75],[2.5,.75],[1.1,1.85],[-2.1,1.85],[-2.7,1.35]]);
 frustum(S([[-2.6,-1.3],[-2,-1.75],[1.2,-1.75],[2.6,-.7],[2.6,.7],[1.2,1.75],[-2,1.75],[-2.6,1.3]]),mid,0,.7*k,sup,t);frustum(mid,S([[-2.2,-.9],[-1.7,-1.1],[-.3,-1.1],[.7,-.45],[.7,.45],[-.3,1.1],[-1.7,1.1],[-2.2,.9]]),.7*k,2.75*k,sup,t);
 plate(S([[-1.8,-.7],[-.5,-.7],[-.5,.7],[-1.8,.7]]),2.73*k,2.73*k+.12,tm,t,0);bx(.1,1.3,.9,trim,-2.72*k,.5*k,0,t);
 const b=N(group(1.6*k,1.35*k,0,t),'barrel_'+n);b.rotation.z=.1;bx(1.4,.9,.8,dkg,0,-.45,0,b);tube(.32,.26,1.7,trim,.5,0,0,b,12);tube(.17,.13,6.6,dkg,2,0,0,b,12);tube(.19,.19,.5,dkg,4,0,0,b,12)};
// close-in gun: shield, side magazines, tracking dome, multi-barrel cluster
const ciws=(x,y,z,nb,ry,k=1)=>{cy(1.5*k,1.65*k,.5,trim,x,y-.05,z,root,18);const n=++tn,t=N(group(x,y+.45,z),'turret_'+n);t.rotation.y=ry;t.scale.set(k,k,k);frustum([[-1.6,-1.25],[1.1,-1.25],[1.5,-.8],[1.5,.8],[1.1,1.25],[-1.6,1.25]],[[-1.3,-1],[.6,-1],[.9,-.6],[.9,.6],[.6,1],[-1.3,1]],0,2.3,sup,t);SD.forEach(s=>{const c=cy(.75,.75,.6,trim,-.2,0,s*1.3,t,16);c.rotation.x=PI/2;c.position.y=1.15});
 cy(.4,.5,.5,trim,-.6,2.25,0,t,12);ball(.6,dome,-.6,3.2,0,t);bx(.5,.5,.6,trim,.45,2.25,.45,t);bx(1.1,.08,1.3,tm,-.45,2.27,0,t);const b=N(group(1.1,1.3,0,t),'barrel_'+n);b.rotation.z=.1;tube(.42,.4,1,dkg,.1,0,0,b,14);for(let i=0;i<nb;i++){const a=i/nb*2*PI;tube(.055,.055,2.4,blk0,1,Math.sin(a)*.27,Math.cos(a)*.27,b,5)}tube(.35,.35,.14,dkg,2.2,0,0,b,14);tube(.35,.35,.14,dkg,3.2,0,0,b,14)};
// short-range missile box launcher
const sam=(x,y,z,nc,nr)=>{const w=nc*.31,h=nr*.33;cy(.85,1.05,.8,trim,x,y-.05,z,root,18);const n=++tn,t=N(group(x,y+.72,z),'turret_'+n);t.rotation.y=PI;bx(1.3,.3,w+.5,trim,0,0,0,t);SD.forEach(s=>bx(1,h*.55+.75,.26,sup,-.1,.2,s*(w/2+.22),t));const b=N(group(0,.65+h/2,0,t),'barrel_'+n);b.rotation.z=.2;bx(2.6,h+.08,w+.08,sup,.1,-h/2-.04,0,b);bx(1.6,.06,w*.7,tm,-.1,h/2+.02,0,b);for(let i=0;i<nc;i++)for(let j=0;j<nr;j++)bx(.12,.25,.23,dkg,1.38,-h/2+.05+j*.33,(i-(nc-1)/2)*.31,b)};
const radome=(x,y,z,r,h)=>{cy(r*.72,r*.86,h,sup,x,y-.05,z,root,18);cy(r*.92,r*.8,.22,trim,x,y+h-.1,z,root,18);ball(r,dome,x,y+h+r*.72,z)};
const decoy=(x,y,z,ry)=>{const q=group(x,y,z);q.rotation.y=ry;bx(1.5,.35,1.7,trim,0,-.03,0,q);for(let i=0;i<4;i++)for(let j=0;j<4;j++)cy(.12,.12,1.2,dkg,-.5+i*.36,.24,-.55+j*.36,q,8).rotation.z=-.45};
const bars=(x,y,z,L,ry)=>{cy(.2,.3,.6,dkg,x,y-.05,z,root,10);const r=N(group(x,y+.52,z),'radar_'+(++rn));r.rotation.y=ry;bx(.45,.3,.5,trim,0,-.02,0,r);bx(.24,.3,L,white,0,.26,0,r)};
// long-wave air-search array: framed rows of dipoles on a rotating beam
const yagi=(x,y,z,ry)=>{cy(.55,.7,.9,dkg,x,y-.05,z,root,16);const r=N(group(x,y+.8,z),'radar_'+(++rn));r.rotation.y=ry;cy(.42,.42,.7,trim,0,-.02,0,r,14);bx(.7,.25,1.6,trim,0,.6,0,r);for(const h of[.75,2,3.25]){bar([.15,h,-4.3],[.15,h,4.3],.07,wire,r);bar([-.55,h,-2.6],[-.55,h,2.6],.05,wire,r)}for(let i=0;i<=8;i++){const u=-4.2+i*1.05;bar([.15,.7,u],[.15,3.3,u],.05,wire,r);for(const h of[.75,2,3.25]){bar([.15,h,u],[1.7,h,u],.035,wire,r);for(const e of[.6,1.1,1.6])bar([e,h-.42,u],[e,h+.42,u],.028,wire,r)}}[-2.6,0,2.6].forEach(u=>{bar([-.55,.75,u],[-.55,3.25,u],.05,wire,r);[.75,2,3.25].forEach(h=>bar([-.55,h,u],[.15,h,u],.04,wire,r));bar([-.55,.75,u],[.15,2,u],.035,wire,r)})};
const rhib=(x,y,z,p=root)=>{const g=group(x,y,z,p);loft([[-3.1,.25,.85,.8],[1.4,.2,.85,.85],[2.6,.45,.95,.5],[3.2,.75,1.05,.15]],dkg,g);SD.forEach(s=>{tube(.27,.27,4.8,lid,-3.2,.92,s*.92,g,10);bar([1.5,.92,s*.92],[3.3,1.12,0],.24,lid,g,8)});bx(.8,.85,.7,trim,-.4,.8,0,g);bx(.08,.45,.7,gl,0,1.6,0,g);bx(1.6,.35,.6,blk0,-1.8,.8,0,g);[-2.8,-2.3].forEach(u=>bar([u,.9,-.5],[u,2,-.4],.04,wire,g));bar([-2.8,2,-.4],[-2.3,2,-.4],.04,wire,g);bx(.5,.7,.4,dkg,-3.2,.6,0,g);[-1.9,1.3].forEach(u=>bx(.25,.35,1.6,trim,u,-.05,0,g));return g};
// flight deck with folding nets and markings
const fdeck=(x0,x1,cx,R,num)=>{const FY=DY+.14,w0=zAt(x0+.3,DY),w1=zAt(x1,DY),e=x1-x0;SD.forEach(s=>range(x0+1.7,x1-2,2.45,x=>{const e=zAt(x,DY),o=bx(2.3,.06,1.3,dkg,x,DY-.2,s*(e+.55));o.rotation.x=-s*.2;for(const u of[-1.15,1.15])bar([x+u,DY-.35,s*(zAt(x+u,DY)-.1)],[x+u,DY+.04,s*(e+1.25)],.045,wire,root,4);bar([x-1.2,DY+.04,s*(e+1.25)],[x+1.2,DY+.04,s*(e+1.25)],.045,wire,root,4)}));
 plate([[x0+.2,-w0+.3],[x1,-w1+.3],[x1,w1-.3],[x0+.2,w0-.3]],DY-.02,FY,fd,root,0);ring(R-.38,R,tm,cx,FY+.13,0,root,48);ring(R*.66,R*.66+.24,white,cx,FY+.12,0,root,48);
 SD.forEach(s=>{const z=Math.min(w0,w1)-.95;bx(e-1.4,.1,.16,white,(x0+x1)/2,FY-.02,s*z);bx(e-2,.08,.14,steel,(x0+x1)/2,FY-.02,s*1.9);for(let x=x0+1.8;x<x1-1;x+=3.6)cy(.11,.14,.18,trim,x,FY-.04,s*(z+.42),root,8);bx(e*.34,.1,.15,white,x1-e*.22,FY-.02,s*z*.6).rotation.y=s*.3});
 bx(e-1.4,.1,.14,white,(x0+x1)/2,FY-.02,0);for(const x of[x0+1.5,cx+R+.7])bx(.18,.1,Math.min(w0,w1)*2-1.9,white,x,FY-.02,0);bx(.36,.1,w1*2-2,tm,x1-.9,FY-.02,0);deckNum(num,x0+3,FY-.02,w0*.62,1.4,white,-PI/2,.1);range(x0+3.2,x1-1,4.6,x=>bx(.06,.05,w0*2-1.2,dkg,x,FY-.01,0));range(x0+4.4,x1-2.2,2.3,x=>{for(let z=-3;z<=3;z++)cy(.13,.13,.05,steel,x,FY-.01,z*w0*.27+.3,root,8)});[[.7,3,3.4,1.1],[.35,-2.6,2.4,1.8],[.55,3,2.6,.9]].forEach(q=>bx(q[2],.03,q[3],grime,x0+e*q[0],FY+.01,q[1]));return FY};
// Z-20 patrol helicopter
const heli=(x,y,z,ry)=>{const h=N(group(x,y,z),'aircraft_1');h.rotation.y=ry;const hb=paint(0x9fa7aa),hs=paint(0x7b858a);
 loft([[-3.6,1.25,2.8,.65],[-2.2,.72,2.9,1.1],[2.4,.66,2.88,1.17],[3.7,.76,2.35,1.02],[4.6,.95,1.75,.65],[5.1,1.12,1.5,.3]],hb,h);loft([[-2.2,.7,1.15,1.13],[2.4,.64,1.15,1.2],[3.7,.74,1.12,1.04]],hs,h,.2);loft([[-3.2,2.7,3.35,.45],[-1.6,2.7,3.7,.95],[1.4,2.7,3.7,.95],[2.3,2.8,3.2,.6]],hb,h);
 SD.forEach(s=>{tube(.36,.34,2.2,hb,-1.9,3.15,s*1,h,10);tube(.27,.27,.06,blk0,.3,3.15,s*1,h,10);tube(.25,.25,.06,blk0,-1.94,3.15,s*1,h,10)});loft([[-8.6,2.1,2.7,.2],[-5.5,1.8,2.8,.4],[-3.4,1.5,2.85,.62]],hb,h);
 frustum([[-9.1,-.12],[-7.8,-.12],[-7.8,.12],[-9.1,.12]],[[-10,-.08],[-9.2,-.08],[-9.2,.08],[-10,.08]],2.1,4.8,hb,h);bx(.95,.1,4,hb,-8.3,2.4,0,h);bx(.06,.85,1.85,gl,3.5,1.85,0,h).rotation.z=.75;
 SD.forEach(s=>{bx(.95,.75,.06,gl,2.6,1.8,s*1.15,h);bx(1.2,.65,.06,gl,-.2,1.85,s*1.16,h);bar([.9,.8,s*1.18],[.9,2.7,s*1.12],.025,dkg,h);tube(.2,.1,2.1,lid,-1.1,.95,s*1.55,h,10);bx(.8,.1,.8,hs,0,1.15,s*1.25,h);bar([1.6,.9,s*1],[1.6,.36,s*1.35],.07,dkg,h);const w=cy(.36,.36,.24,blk0,1.6,0,s*1.38,h,12);w.rotation.x=PI/2;w.position.y=.36});bar([-5.4,1.9,0],[-5.5,.25,0],.07,dkg,h);{const w=cy(.25,.25,.2,blk0,-5.5,0,0,h,10);w.rotation.x=PI/2;w.position.y=.25}
 const r=N(group(0,3.65,0,h),'rotor_1');cy(.14,.18,.6,dkg,0,-.05,0,r,10);cy(.4,.4,.18,dkg,0,.45,0,r,10);r.rotation.y=.6;for(let i=0;i<5;i++){const q=group(0,.52,0,r);q.rotation.y=i*PI*.4;q.rotation.z=-.015;bx(7.6,.06,.42,blk0,4.2,0,0,q)}
 const q=N(group(-9.5,4.3,.2,h),'rotor_2');q.rotation.z=.4;tube(.08,.08,.4,dkg,-.2,0,0,q,8).rotation.y=PI/2;bx(.17,3,.05,dkg,0,-1.5,.18,q);bx(3,.17,.05,dkg,0,-.08,.18,q)}
// Type 052D: 157 x 17 m. Bevelled forward tower with four fixed arrays, dome over the bridge, slim mast, lattice air-search array aft of the funnel, split launch cells.
const WL=6.2,DY=12.3,H={draft:WL,xs:y=>-78.2+Math.max(0,WL-y)*.8,xb:y=>y>WL?68.4+(y-WL)*.93:68.4-(WL-y)*.5,yd:s=>DY+(s>.55?3.5*Math.pow((s-.55)/.45,1.9):0),
 bw:s=>8.1*(s<.45?lerp(.86,1,Math.sin(s/.45*PI/2)):1-Math.pow((s-.45)/.55,1.95)),bd:s=>8.6*(s<.4?lerp(.94,1,s/.4):1-Math.pow((s-.4)/.6,3.1)),yk:s=>s<.32?4*Math.pow((.32-s)/.32,1.4):0};
hull({num:'142',nx:48,ny:8,nh:3,bul:1.2,bs:.83,bulb:[65,2.2],tb:.5,ports:[-56,44,4.8],moor:[[61.5,63.6],[65,66.8],[-76.8,-74.8],[-73.4,-71.4]],anc:67,prop:[-70,2.25,3.8,2.05,-42],seam:7,
 bol:[70.5,62,46.6,28],cap:63.4,brk:58.4,vent:[[60.6,2.8],[46.6,5]],rail:[[25,57]],fz:[27,68],lids:[[68,0],[61,-.4],[47.4,2.6],[47.4,-2.6]]});
gun130(52.6,dk(52.6),1.05);
SD.forEach(s=>{const o=bx(4,.12,.42,tm,48.4,dk(48.4)-.02,s*4.6);o.rotation.z=.045;o.rotation.y=s*.17;for(let x=31;x<46;x+=3)bx(2,.05,.13,white,x,dk(x),s*5.6)});
vls(33,-2.75,8,4,dk(38)-.12,1.2);
const GB=blk(24,30.4,3.7,12.3,15.6,sup,0,.8,.4,1.5);roof(GB,deck,.1,.25);ciws(27,15.7,0,11,0);
// forward tower: one bevelled block, arrays on all four corners, bridge windows running right round above them
const T0=blk(-2,24.4,7.9,12.2,15.4,sup,.3,.7,.45,3.6),T1=blk(-.6,23.2,6.85,15.4,23.8,sup,1.5,2,1.15,3.9);[T0,T1].forEach(b=>roof(b,deck,.1,.28));
[1,-1].forEach(f=>SD.forEach(s=>{const q=wallAt(T1,f,s,18.7);face(q,3.9,4)}));strip(T1,'F',-1.95,1.95,4,21.9,.95,trim);cornerGlass(T1,21.9,.95);SD.forEach(s=>strip(T1,s>0?'S':'P',9.4,17,8,21.9,.95,trim));
bx(.7,.12,3.4,tm,20.5,23.9,0);SD.forEach(s=>{const o=bx(.7,.12,4.3,tm,19.1,23.88,s*3.35);o.rotation.y=-s*.705});row(T1,'F',-1.8,1.8,3,19.4,.5,.5,gl,.14);row(T1,'F',-1.8,1.8,3,17,.42,.42,gl,.14);door(T1,'A',0,15.5);door(T0,'F',0,12.6);
SD.forEach(s=>{const f=s>0?'S':'P';row(T1,f,5,17.6,7,19.2,.46,.46,gl,.14);row(T1,f,6.6,16,5,16.8,.4,.4,gl,.14);[4.8,17.6].forEach(x=>door(T1,f,x,15.55));louv(T1,f,11.4,16.4,3.2,1.6);[.4,8.4,18.6].forEach(x=>door(T0,f,x,12.45));[4,13.6].forEach(x=>louv(T0,f,x,13.2,2.2,1.4));range(3,19,2.5,x=>bar([x,15.5,s*6.86],[x,23.7,s*5.74],.035,seam));range(-1,20.6,2.7,x=>bar([x,12.3,s*7.92],[x,15.3,s*7.48],.035,seam));bar([3.8,18.4,s*6.48],[18,18.4,s*6.48],.07,trim);
 wing(16,20.75,6,8.3,s,2.9);rail([[22.6,15.45,s*4.3],[19.8,15.45,s*7.35],[-1.4,15.45,s*7.35]],1.05,wire,1.9,.035);rail([[20.7,23.85,s*1.7],[17.1,23.85,s*5.4],[5.2,23.85,s*5.4],[1.4,23.85,s*1.7]],1,wire,1.7,.035);
 radome(13.2,23.8,s*4.5,.72,.9);radome(4.6,23.8,s*3.6,.85,.7);bars(18.2,23.85,s*2.2,1.8,s*.5);cy(.24,.3,.7,trim,16.4,23.8,s*4.4,root,8);bx(.5,.5,.4,dkg,16.4,24.45,s*4.4);decoy(-3.6,15.78,s*6.4,-s*1.2);for(let i=0;i<4;i++)raft(6.8+i*1.6,15.45,s*7.05,white);bar([7.4,23.8,s*5.1],[6.6,32,s*6.4],.045,dkg)});
// big dome over the bridge
cy(1.7,2.1,1.2,sup,15.4,23.75,0,root,20);cy(1.95,1.8,.2,trim,15.4,24.9,0,root,20);ball(1.85,dome,15.4,26.4,0);
// slim mast, lattice topmast, search dome
const M1=blk(5.2,11.2,2.4,23.8,32.4,sup,1.7,1.6,1.25,.9);plate(M1.o(6.6,9.9,1.5),32.35,32.55,trim,root,0);SD.forEach(s=>{const f=s>0?'S':'P';[[7.4,25],[9.2,25],[8.3,27.4],[8.3,29.6]].forEach(([x,y])=>{hang(M1,f,x,y,1.3,1.5,trim,.14);hang(M1,f,x,y+.15,1,1.2,arr,.22)});hang(M1,f,8.3,31.6,2,.26,tm,.16);bx(1.5,.12,1.3,trim,8.3,29.1,s*2);ball(.42,dome,8.3,29.65,s*2.2)});[25.2,27.6,30].forEach((y,i)=>{hang(M1,'F',0,y,1.8-i*.3,1.4,trim,.14);hang(M1,'F',0,y+.14,1.5-i*.3,1.12,arr,.22)});ladder(6.2,23.9,32,0);yard(9.6,31.8,4.6,.8);
{const c=8.25,q=[[-.9,-.9],[.9,-.9],[.9,.9],[-.9,.9]];q.forEach(([a,b],i)=>{const n=q[(i+1)%4];bar([c+a,32.5,b],[c+a*.65,35.6,b*.65],.08,trim);bar([c+a,32.5,b],[c+n[0]*.82,34,n[1]*.82],.04,trim);bar([c+a*.82,34,b*.82],[c+n[0]*.65,35.6,n[1]*.65],.04,trim);bar([c+a*.82,34,b*.82],[c+n[0]*.82,34,n[1]*.82],.045,trim)});cy(.95,.9,.16,trim,c,35.55,0,root,14);ball(.95,dome,c,36.55,0);bars(9.9,32.5,0,1.7,.9);cy(.05,.07,3.2,dkg,7.6,35.6,.4,root,5)}
// waist and funnel
const B2=blk(-35.6,-1.8,8,12.2,15.7,sup,0,0,.45);roof(B2,deck,.1,.28);
const FN=blk(-20.6,-7.4,4.5,15.7,24.6,sup,1.7,1.9,1.3,1.5);plate(FN.o(-18.3,-9.9,2.8),24.55,25,blk0,root,0);
SD.forEach(s=>{const f=s>0?'S':'P';[-17,-11.2].forEach(x=>{cy(.85,.9,.8,dkg,x,24.9,s*1.25,root,16);cy(.68,.68,.06,blk0,x,25.68,s*1.25,root,16)});cy(.45,.48,.7,dkg,-14.1,24.9,s*1.4,root,14);
 hang(FN,f,-14,23.3,9.2,.52,tm,.16);louv(FN,f,-10.8,16.8,4,2.5);louv(FN,f,-17,16.8,3.8,2.5);louv(FN,f,-14,20.4,6.4,1.4);door(FN,f,-13.9,15.8);range(-19.2,-8.6,2.1,x=>bar([x,15.8,s*4.52],[x*.82-2.6,24.5,s*3.24],.04,seam));
 const I=blk(-12.6,-5.6,1.35,15.7,18.8,sup,.3,.6,.2,0,group(0,0,s*6));roof(I,deck,.08,.2);louv(I,f,-9.2,16.4,4.8,1.7);
 [-4,-22,-34.4].forEach(x=>door(B2,f,x,12.45));hang(B2,f,-12.6,12.6,7.6,2.7,trim,.12);hang(B2,f,-12.6,12.75,7.2,2.4,sup,.18);for(let k=1;k<8;k++)hang(B2,f,-12.6,12.75+k*.3,7.2,.05,dkg,.24);louv(B2,f,-26.4,13.2,2.8,1.6);row(B2,f,-32,-18.6,5,14.6,.4,.4,gl,.14);bar([-35,15.3,s*7.62],[-2.4,15.3,s*7.62],.07,trim);
 rail([[-2.2,15.75,s*7.3],[-35.2,15.75,s*7.3]],1.05,wire,1.9,.035);for(let i=0;i<5;i++)raft(-20+i*1.6,15.75,s*6.7,white);vent(-4.2,15.75,s*4.6,1.2);vent(-26.4,15.75,s*5.6,1.2);cy(.26,.34,2.2,sup,-15.4,15.7,s*7,root,12);bar([-15.4,17.7,s*7],[-21.6,17,s*7],.13,sup)});
hang(FN,'A',0,23.3,3.2,.52,tm,.16);hang(FN,'F',0,23.3,3.2,.52,tm,.16);louv(FN,'F',0,17,3,3.2);ladder(-20.2,15.8,20.4,1);
// rotating long-wave air-search array on its own tower
{const Y=blk(-26.6,-22.4,2,15.7,20.6,sup,.6,.6,.6,.5);roof(Y,trim,.12,-.2);SD.forEach(s=>louv(Y,s>0?'S':'P',-24.5,16.8,1.8,1.6));door(Y,'A',0,15.8);ladder(-22.3,15.8,20.6,.9);yagi(-24.5,20.65,0,.5)}
// after cells across the ship
const VB=blk(-35.2,-28.6,5.9,15.7,16.9,sup,0,.2,.15);roof(VB,deck,.07,.18);vls(-34.3,-4.63,4,8,16.9,1.1);
// centreline hangar with lower boat bays either side
const S0=blk(-54.6,-35.4,8.05,12.2,16.2,sup,.4,0,.5),HG=blk(-54.4,-36,4.7,16.1,20.2,sup,.4,.4,.45);roof(HG,deck,.1,.28);roof(S0,fd,.1,.28);
SD.forEach(s=>{const f=s>0?'S':'P',z=s*6.25;[-37.4,-52.6].forEach(x=>door(S0,f,x,12.45));hang(S0,f,-45.4,12.7,8.6,2.8,trim,.12);hang(S0,f,-45.4,12.85,8.2,2.5,sup,.18);for(let k=1;k<9;k++)hang(S0,f,-45.4,12.85+k*.28,8.2,.05,dkg,.24);
 bx(.3,2.8,2.4,lid,-54.42,12.5,z);for(let k=0;k<6;k++)bx(.36,.06,2.35,dkg,-54.42,12.8+k*.44,z);
 [-39,-50].forEach(x=>louv(HG,f,x,17.2,2.4,1.5));row(HG,f,-47,-42,3,18.4,.4,.4,gl,.14);door(HG,f,-44.4,16.3);rail([[-35.8,16.25,s*7.3],[-54,16.25,s*7.3],[-54,16.25,s*4.8]],1,wire,1.8,.035);rail([[-36.8,20.25,s*4],[-53.8,20.25,s*4]],1,wire,1.7,.035);
 rhib(-46.6,16.27,s*6.1);cy(.24,.3,1.9,sup,-41.6,16.2,s*6.3,root,12);bar([-41.6,18,s*6.3],[-47.6,17.9,s*6.2],.12,sup);for(let i=0;i<2;i++)raft(-39.6+i*1.6,16.25,s*6.7,white);decoy(-51.8,16.3,s*6.1,-s*1.57);radome(-38.6,20.2,s*2.6,.8,.6);vent(-42.6,20.25,s*3,1.1)});
bx(.32,6.2,6.6,lid,-54.45,12.45,0);for(let k=0;k<11;k++)bx(.38,.06,6.5,dkg,-54.45,12.9+k*.52,0);SD.forEach(d=>bx(.6,6.6,.28,trim,-54.4,12.4,d*3.45));bx(.6,.3,7.2,trim,-54.4,18.7,0);rail([[-53.9,20.25,-4],[-53.9,20.25,4]],1,wire,1.6,.035);bx(1.6,1.1,2.2,trim,-52.6,20.2,0);bx(.1,.55,1.8,gl,-53.43,20.55,0);bx(.5,.1,6.6,tm,-51.2,20.3,0);
sam(-48,20.25,0,6,4);unit(-42.8,20.3,0,1.7,.8,1.6);bx(3,.1,1.8,dkg,-39.6,20.28,0);
const FY=fdeck(-78.2,-54.8,-67,5.4,'42');heli(-60.4,FY,0,-.05);
dress(T0,0,20,12.45,2.6);dress(T1,4,17,15.6,3.2);dress(B2,-34.6,-3,12.45,2.8);dress(HG,-53,-37,16.4,3.2);dress(FN,-18,-9.6,15.9,5);
SD.forEach(s=>{locker(-22,15.75,s*3.4);reel(-27.8,15.75,s*4);locker(45,dk(45),s*3.4,1.2);reel(31.6,dk(31.6),s*4.6)});
} });
