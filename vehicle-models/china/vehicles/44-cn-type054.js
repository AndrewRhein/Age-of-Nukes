registerVehicle({ id:'cn-type054', nation:'China', name:'Type 054A (Jiangkai II class)', role:'Guided-missile frigate', naval:true, draft:5,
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
// 76 mm gun: rounded faceted shield, slim barrel in a sleeve
const gun76=(x,y,k=1)=>{cy(1.75*k,1.85*k,.45,dkg,x,y-.15,0,root,20);const n=++tn,t=N(group(x,y+.27,0),'turret_'+n);t.scale.set(k,k,k);const O=(a,b,w,c)=>[[a,-w+c],[a+c,-w],[b-c*1.5,-w],[b,-w+c*1.1],[b,w-c*1.1],[b-c*1.5,w],[a+c,w],[a,w-c]];
 cy(1.5,1.6,.25,trim,0,-.05,0,t,20);frustum(O(-1.75,1.6,1.4,.6),O(-1.8,1.7,1.48,.62),.12,.75,sup,t);frustum(O(-1.8,1.7,1.48,.62),O(-1.35,.35,.85,.4),.75,2.05,sup,t);
 plate([[-1.05,-.5],[-.1,-.5],[-.1,.5],[-1.05,.5]],2.03,2.13,tm,t,0);bx(.1,1,.7,trim,-1.76,.35,0,t);bx(.45,.3,.35,dkg,.1,2,-.6,t);SD.forEach(s=>bx(.8,.5,.08,trim,-.5,.3,s*1.45,t));
 const b=N(group(1,1.12,0,t),'barrel_'+n);b.rotation.z=.08;bx(1,.75,.55,dkg,.05,-.37,0,b);tube(.24,.2,1.1,trim,.45,0,0,b,12);tube(.12,.09,3.3,dkg,1.5,0,0,b,12);tube(.13,.13,.35,dkg,4.6,0,0,b,12)};
// close-in gun: shield, side magazines, tracking dome, multi-barrel cluster
const ciws=(x,y,z,nb,ry,k=1)=>{cy(1.5*k,1.65*k,.5,trim,x,y-.05,z,root,18);const n=++tn,t=N(group(x,y+.45,z),'turret_'+n);t.rotation.y=ry;t.scale.set(k,k,k);frustum([[-1.6,-1.25],[1.1,-1.25],[1.5,-.8],[1.5,.8],[1.1,1.25],[-1.6,1.25]],[[-1.3,-1],[.6,-1],[.9,-.6],[.9,.6],[.6,1],[-1.3,1]],0,2.3,sup,t);SD.forEach(s=>{const c=cy(.75,.75,.6,trim,-.2,0,s*1.3,t,16);c.rotation.x=PI/2;c.position.y=1.15});
 cy(.4,.5,.5,trim,-.6,2.25,0,t,12);ball(.6,dome,-.6,3.2,0,t);bx(.5,.5,.6,trim,.45,2.25,.45,t);bx(1.1,.08,1.3,tm,-.45,2.27,0,t);const b=N(group(1.1,1.3,0,t),'barrel_'+n);b.rotation.z=.1;tube(.42,.4,1,dkg,.1,0,0,b,14);for(let i=0;i<nb;i++){const a=i/nb*2*PI;tube(.055,.055,2.4,blk0,1,Math.sin(a)*.27,Math.cos(a)*.27,b,5)}tube(.35,.35,.14,dkg,2.2,0,0,b,14);tube(.35,.35,.14,dkg,3.2,0,0,b,14)};
// six-tube anti-submarine rocket launcher
const asw=(x,y,z)=>{cy(.6,.75,.6,trim,x,y-.05,z,root,16);const n=++tn,t=N(group(x,y+.5,z),'turret_'+n);bx(.9,.2,1.5,trim,0,0,0,t);SD.forEach(s=>bx(.6,.95,.16,sup,-.05,.15,s*.78,t));const b=N(group(0,.85,0,t),'barrel_'+n);b.rotation.z=.22;for(let j=0;j<2;j++)for(let i=0;i<3;i++){tube(.17,.17,1.9,sup,-.7,-.2+j*.4,(i-1)*.42,b,12);tube(.13,.13,.03,blk0,1.18,-.2+j*.4,(i-1)*.42,b,12)}[-.4,.6].forEach(x=>bx(.12,.9,1.36,trim,x,-.45,0,b))};
// anti-ship missile canisters laid athwart, pointing outboard; nc across, nr high
const cans=(x,y,d,nc,nr,L,z)=>{const g=group(x,y,z);g.rotation.y=-d*PI/2;const e=.24,w=.92;[-L*.28,L*.28].forEach(u=>{const h=1.15+u*Math.sin(e);SD.forEach(s=>{bx(.2,h+.1,.2,trim,u,-.08,s*(nc*w/2-.15),g);bar([u-.7,0,s*(nc*w/2-.15)],[u,h-.1,s*(nc*w/2-.15)],.06,trim,g)});bx(.3,.22,nc*w+.2,trim,u,h-.12,0,g)});
 const q=group(0,1.62,0,g);q.rotation.z=e;for(let j=0;j<nr;j++)for(let i=0;i<nc;i++){const zz=(i-(nc-1)/2)*w,yy=j*.92;bx(L,.8,.8,can,0,yy-.4,zz,q);for(const u of[-.42,-.21,0,.21,.42])bx(.12,.89,.89,trim,u*L,yy-.445,zz,q);bx(.1,.84,.84,white,L/2,yy-.42,zz,q);bx(.1,.84,.84,dkg,-L/2,yy-.42,zz,q);bx(.06,.4,.4,trim,L/2+.05,yy-.2,zz,q)}};
// drum-shaped fire-control director on a pedestal
const director=(x,y,z,ry,k=1)=>{cy(.5*k,.62*k,.9*k,sup,x,y-.05,z,root,14);const g=group(x,y+1.5*k,z);g.rotation.y=ry;g.scale.set(k,k,k);bx(.9,.25,1.5,trim,-.1,-.72,0,g);SD.forEach(s=>bx(.5,1.1,.16,trim,-.1,-.6,s*.78,g));tube(.62,.7,1,sup,-.55,0,0,g,18);{const b=ball(.69,dome,.42,0,0,g);b.scale.x=.55}bx(.4,.35,.4,dkg,-.2,.62,0,g)};
const radome=(x,y,z,r,h)=>{cy(r*.72,r*.86,h,sup,x,y-.05,z,root,18);cy(r*.92,r*.8,.22,trim,x,y+h-.1,z,root,18);ball(r,dome,x,y+h+r*.72,z)};
const decoy=(x,y,z,ry)=>{const q=group(x,y,z);q.rotation.y=ry;bx(1.5,.35,1.7,trim,0,-.03,0,q);for(let i=0;i<4;i++)for(let j=0;j<4;j++)cy(.12,.12,1.2,dkg,-.5+i*.36,.24,-.55+j*.36,q,8).rotation.z=-.45};
const bars=(x,y,z,L,ry)=>{cy(.2,.3,.6,dkg,x,y-.05,z,root,10);const r=N(group(x,y+.52,z),'radar_'+(++rn));r.rotation.y=ry;bx(.45,.3,.5,trim,0,-.02,0,r);bx(.24,.3,L,white,0,.26,0,r)};
// back-to-back planar search radar
const search3d=(x,y,z,k,ry)=>{cy(.45,.6,.7,dkg,x,y-.05,z,root,14);const r=N(group(x,y+.62,z),'radar_'+(++rn));r.rotation.y=ry;r.scale.set(k,k,k);cy(.4,.45,.5,trim,0,-.02,0,r,14);bx(1,.2,2.4,trim,0,.42,0,r);[1,-1].forEach(d=>{const q=group(d*.5,.5,0,r);q.rotation.z=d*.2;bx(.16,2.9,4,arr,0,0,0,q);[0,2.8].forEach(h=>bx(.24,.14,4.16,trim,0,h,0,q));SD.forEach(s=>bx(.24,2.9,.14,trim,0,0,s*2.02,q));for(let i=1;i<9;i++)bx(.22,.05,3.95,trim,0,i*.32,0,q)});bar([-.35,1.8,-1.4],[.35,1.8,-1.4],.06,trim,r);bar([-.35,1.8,1.4],[.35,1.8,1.4],.06,trim,r)};
const rhib=(x,y,z,p=root)=>{const g=group(x,y,z,p);loft([[-3.1,.25,.85,.8],[1.4,.2,.85,.85],[2.6,.45,.95,.5],[3.2,.75,1.05,.15]],dkg,g);SD.forEach(s=>{tube(.27,.27,4.8,lid,-3.2,.92,s*.92,g,10);bar([1.5,.92,s*.92],[3.3,1.12,0],.24,lid,g,8)});bx(.8,.85,.7,trim,-.4,.8,0,g);bx(.08,.45,.7,gl,0,1.6,0,g);bx(1.6,.35,.6,blk0,-1.8,.8,0,g);[-2.8,-2.3].forEach(u=>bar([u,.9,-.5],[u,2,-.4],.04,wire,g));bar([-2.8,2,-.4],[-2.3,2,-.4],.04,wire,g);bx(.5,.7,.4,dkg,-3.2,.6,0,g);[-1.9,1.3].forEach(u=>bx(.25,.35,1.6,trim,u,-.05,0,g));return g};
// flight deck with folding nets and markings
const fdeck=(x0,x1,cx,R,num)=>{const FY=DY+.14,w0=zAt(x0+.3,DY),w1=zAt(x1,DY),e=x1-x0;SD.forEach(s=>range(x0+1.7,x1-2,2.45,x=>{const e=zAt(x,DY),o=bx(2.3,.06,1.3,dkg,x,DY-.2,s*(e+.55));o.rotation.x=-s*.2;for(const u of[-1.15,1.15])bar([x+u,DY-.35,s*(zAt(x+u,DY)-.1)],[x+u,DY+.04,s*(e+1.25)],.045,wire,root,4);bar([x-1.2,DY+.04,s*(e+1.25)],[x+1.2,DY+.04,s*(e+1.25)],.045,wire,root,4)}));
 plate([[x0+.2,-w0+.3],[x1,-w1+.3],[x1,w1-.3],[x0+.2,w0-.3]],DY-.02,FY,fd,root,0);ring(R-.38,R,tm,cx,FY+.13,0,root,48);ring(R*.66,R*.66+.24,white,cx,FY+.12,0,root,48);
 SD.forEach(s=>{const z=Math.min(w0,w1)-.95;bx(e-1.4,.1,.16,white,(x0+x1)/2,FY-.02,s*z);bx(e-2,.08,.14,steel,(x0+x1)/2,FY-.02,s*1.9);for(let x=x0+1.8;x<x1-1;x+=3.6)cy(.11,.14,.18,trim,x,FY-.04,s*(z+.42),root,8);bx(e*.34,.1,.15,white,x1-e*.22,FY-.02,s*z*.6).rotation.y=s*.3});
 bx(e-1.4,.1,.14,white,(x0+x1)/2,FY-.02,0);for(const x of[x0+1.5,cx+R+.7])bx(.18,.1,Math.min(w0,w1)*2-1.9,white,x,FY-.02,0);bx(.36,.1,w1*2-2,tm,x1-.9,FY-.02,0);deckNum(num,x0+3,FY-.02,w0*.62,1.4,white,-PI/2,.1);range(x0+3.2,x1-1,4.6,x=>bx(.06,.05,w0*2-1.2,dkg,x,FY-.01,0));range(x0+4.4,x1-2.2,2.3,x=>{for(let z=-3;z<=3;z++)cy(.13,.13,.05,steel,x,FY-.01,z*w0*.27+.3,root,8)});[[.7,3,3.4,1.1],[.35,-2.6,2.4,1.8],[.55,3,2.6,.9]].forEach(q=>bx(q[2],.03,q[3],grime,x0+e*q[0],FY+.01,q[1]));return FY};
// Z-9C: shrouded tail rotor, four-blade main rotor
const heli=(x,y,z,ry)=>{const h=N(group(x,y,z),'aircraft_1');h.rotation.y=ry;const hb=paint(0xa3abad),hs=paint(0x757f84);
 loft([[-2.9,1.05,2.35,.55],[-1.7,.62,2.45,.92],[1.7,.55,2.45,1],[2.9,.62,2.1,.88],[3.9,.75,1.5,.6],[4.5,.92,1.25,.24]],hb,h);loft([[-1.7,.6,1,.95],[1.7,.53,1,1.03],[2.9,.6,1,.91]],hs,h,.2);loft([[-2.7,2.2,2.8,.4],[-1.3,2.3,3.1,.8],[.8,2.3,3.1,.75],[1.7,2.35,2.6,.45]],hb,h);
 SD.forEach(s=>{tube(.24,.24,.06,blk0,-2.35,2.75,s*.42,h,10);bx(.8,.62,.06,gl,2.15,1.52,s*.98,h);bx(1.5,.58,.06,gl,.2,1.55,s*1.0,h);bar([1.55,.62,s*1],[1.55,2.3,s*.96],.022,dkg,h);bx(1.1,.09,.6,hs,-.3,.95,s*1.2,h);tube(.17,.17,1.9,lid,-1.2,.72,s*1.35,h,10);tube(.17,.06,.4,lid,.7,.72,s*1.35,h,10);bar([-1,.7,s*.7],[-1.1,.32,s*.95],.06,dkg,h);const w=cy(.32,.32,.2,blk0,-1.1,0,s*1.0,h,12);w.rotation.x=PI/2;w.position.y=.32;
  bx(1.1,.07,1.5,hb,-6.4,1.95,s*.85,h);bx(1.2,1.3,.07,hb,-6.5,1.55,s*1.62,h)});
 bx(.06,.72,1.5,gl,2.98,1.55,0,h).rotation.z=.72;loft([[-7,1.65,2.25,.18],[-4.6,1.4,2.3,.32],[-2.7,1.1,2.4,.55]],hb,h);
 // fin with fan ring
 {const o=add(new T.TorusGeometry(.62,.17,10,24),hb,-7.55,1.95,0,h);o.scale.z=1.1}frustum([[-8.5,-.13],[-6.6,-.13],[-6.6,.13],[-8.5,.13]],[[-9.1,-.07],[-8.2,-.07],[-8.2,.07],[-9.1,.07]],2.45,4.1,hb,h);bx(1.7,.35,.24,hb,-7.5,1.08,0,h);bx(.4,1.5,.22,hb,-6.75,1.2,0,h);
 bar([3,.7,0],[3.1,.28,0],.06,dkg,h);{const w=cy(.26,.26,.24,blk0,3.1,0,0,h,12);w.rotation.x=PI/2;w.position.y=.26}cy(.45,.4,.35,lid,3.2,.45,0,h,14);
 const r=N(group(.1,3.05,0,h),'rotor_1');cy(.12,.16,.55,dkg,0,-.05,0,r,10);cy(.34,.34,.16,dkg,0,.42,0,r,12);r.rotation.y=.5;for(let i=0;i<4;i++){const q=group(0,.48,0,r);q.rotation.y=i*PI/2;q.rotation.z=-.018;bx(5.6,.055,.36,blk0,3.1,0,0,q)}
 const q=N(group(-7.55,1.95,0,h),'rotor_2');{const o=cy(.14,.14,.2,dkg,0,-.1,0,q,10);o.rotation.x=PI/2;o.position.y=0}for(let i=0;i<8;i++){const b=group(0,0,0,q);b.rotation.z=i*PI/4;bx(.5,.09,.04,blk0,.3,-.045,0,b)}bx(.06,1.3,.05,hb,-7.55,1.3,.12,h)};
// Type 054A: 134 x 16 m. Gun, 32 cells, dome over the bridge, open waist with crossed canisters, twin close-in guns by the hangar.
const WL=5,DY=9.9,H={draft:WL,xs:y=>-66.6+Math.max(0,WL-y)*.8,xb:y=>y>WL?57.4+(y-WL)*1.02:57.4-(WL-y)*.5,yd:s=>DY+(s>.56?3*Math.pow((s-.56)/.44,1.8):0),
 bw:s=>7.55*(s<.45?lerp(.86,1,Math.sin(s/.45*PI/2)):1-Math.pow((s-.45)/.55,2)),bd:s=>8.05*(s<.4?lerp(.93,1,s/.4):1-Math.pow((s-.4)/.6,3.3)),yk:s=>s<.32?3.2*Math.pow((.32-s)/.32,1.4):0};
hull({num:'204',nx:41,ny:6.6,nh:2.7,bul:1.15,bs:.83,bulb:[54.5,1.9],tb:.46,ports:[-20,40,4.6],moor:[[51.5,53.4],[54.6,56.2],[-65.4,-63.6],[-62.2,-60.4]],anc:56.6,prop:[-58.5,1.95,3.4,1.75,-34],
 bol:[59.5,52,39.5,26],cap:52.8,brk:49.2,vent:[[51,2.6],[38.6,4.9]],rail:[[25.5,48],[-11,3]],fz:[27,58],lids:[[57,0],[50.6,-.4],[39.4,1.4],[39.4,-1.4]]});
gun76(44.4,dk(44.4),.95);
SD.forEach(s=>{asw(35.6,dk(35.6),s*4.15);const o=bx(4.6,.12,.4,tm,40.6,dk(40.6)-.02,s*4.2);o.rotation.z=.04;o.rotation.y=s*.2;for(let x=27;x<38;x+=2.9)bx(1.9,.05,.12,white,x,dk(x),s*6)});
{const V0=blk(26.6,33.4,4.5,9.8,11.3,sup,.1,.1,.1);roof(V0,deck,.06,.15);vls(27.5,-3.98,4,8,11.3,.94);SD.forEach(s=>{ladder(27.5,9.9,11.4,s*4.6,1);louv(V0,s>0?'S':'P',30.6,10.15,2.2,.8)})}
// forward house, one continuous sloped front
const T1=blk(2.4,25,7.2,9.7,15.6,sup,.7,1.7,.75,2.6),BR=blk(7,23.1,5.8,15.6,18.5,sup,.5,.7,.4,2.5);[T1,BR].forEach(b=>roof(b,deck,.1,.25));
strip(BR,'F',-3,3,6,16.7,.95,trim);cornerGlass(BR,16.7,.95);SD.forEach(s=>strip(BR,s>0?'S':'P',13.2,19.8,7,16.7,.95,trim));
bx(.7,.1,5.2,tm,21.7,18.58,0);row(T1,'F',-3,3,4,13.6,.45,.45,gl,.14);door(BR,'A',0,15.7);door(T1,'A',2,9.9);louv(T1,'A',-3,11,2.6,1.8);
SD.forEach(s=>{const f=s>0?'S':'P';row(T1,f,8,20,7,13.7,.42,.42,gl,.14);row(T1,f,6,18,6,11,.4,.4,gl,.14);[4.6,20.6].forEach(x=>door(T1,f,x,9.85));louv(T1,f,12.4,11,3.2,1.5);louv(T1,f,8.4,12.9,1.6,1.1);door(BR,f,11,15.75);louv(BR,f,9,16.3,1.6,1.2);
 bar([3.4,12.8,s*6.86],[21.4,12.8,s*6.86],.06,trim);range(5,21,2.6,x=>bar([x,9.8,s*7.22],[x,15.5,s*6.47],.035,seam));wing(18.8,15.55,5.6,7.75,s,2.8);
 rail([[23,15.65,s*3.9],[20.4,15.65,s*6.3]],1,wire,1.5,.035);rail([[17.2,15.65,s*6.3],[3.5,15.65,s*6.3]],1,wire,1.8,.035);rail([[22.1,18.55,s*2.9],[19.9,18.55,s*5.15],[7.9,18.55,s*5.15]],1,wire,1.7,.035);
 director(15.6,18.5,s*4.1,0);radome(4.6,15.6,s*4.4,.72,.8);decoy(5,15.7,s*2.2,PI);bars(20.4,18.55,s*3.4,1.7,s*.5);cy(.22,.28,.6,trim,11.4,18.5,s*4.5,root,8);
 for(let i=0;i<4;i++)raft(9.6+i*1.6,15.65,s*6.05,white);bar([8.4,18.5,s*5],[7.6,26,s*6.2],.045,dkg);bar([21.4,18.5,s*2.2],[22,23,s*2.5],.035,dkg)});
// surface-search dome over the bridge
cy(1.5,1.9,1.1,sup,18,18.45,0,root,20);cy(1.75,1.6,.2,trim,18,19.5,0,root,20);ball(1.72,dome,18,20.95,0);bx(2,.9,2.4,trim,14.6,18.5,0);
// solid pyramid mast carrying the big search radar
const M1=blk(6.9,13.4,2.7,18.5,25.6,sup,1.9,1.9,1.35,1.1);plate(M1.o(8,12.4,2),25.55,25.75,trim,root,0);plate(M1.o(8.2,12.2,1.8),25.74,25.82,deck,root,0);
SD.forEach(s=>{const f=s>0?'S':'P';[[9.2,19.6],[11.2,19.6],[10.2,21.8]].forEach(([x,y])=>{hang(M1,f,x,y,1.2,1.3,trim,.14);hang(M1,f,x,y+.14,.92,1.02,arr,.22)});hang(M1,f,10.2,24.6,2.2,.26,tm,.16);bx(1.5,.12,1.3,trim,10.2,23.2,s*2.3);ball(.42,dome,10.2,23.75,s*2.5);rail([[12.1,25.8,s*1.75],[8.3,25.8,s*1.75]],.95,wire,1.2,.03)});
[[21,1.3],[23.2,1]].forEach(([y,w])=>{hang(M1,'F',0,y,w,1.1,trim,.14);hang(M1,'F',0,y+.12,w-.26,.86,arr,.22)});ladder(8,18.6,25.4,0);yard(12.1,25.1,4.3,.7);
search3d(10,25.8,0,.98,.55);cy(.05,.07,6.4,dkg,8.4,25.8,1.4,root,6);bx(.08,.08,1.3,dkg,8.4,30.6,1.2);
// waist: weather deck open to the sky, low missile platform on posts, sea boats underneath
const W1=blk(-11.6,2.6,3.9,9.7,12.4,sup,0,0,.2);plate([[-12,-6.4],[2.7,-6.4],[2.7,6.4],[-12,6.4]],12.35,12.55,trim,root,0);plate([[-11.8,-6.2],[2.5,-6.2],[2.5,6.2],[-11.8,6.2]],12.54,12.62,deck,root,0);
cans(-1.3,12.62,1,2,2,6,-.6);cans(-7.1,12.62,-1,2,2,6,.6);
SD.forEach(s=>{const f=s>0?'S':'P';for(const x of[-11.4,-8.3,-1,2.2])cy(.1,.1,2.7,trim,x,9.8,s*6.1,root,8);rhib(-4.6,9.92,s*5.35);[-9.4,.6].forEach(x=>door(W1,f,x,9.85));louv(W1,f,-4.4,10.4,2.6,1.2);bx(12,.08,.3,tm,-4.6,12.6,s*5.9);
 rail([[2.2,12.6,s*6.25],[-11.6,12.6,s*6.25]],1,wire,1.7,.035);cy(.24,.32,1.9,sup,1.6,12.6,s*5.2,root,12);bar([1.6,14.3,s*5.2],[-3.8,13.6,s*5.7],.12,sup);bar([1.6,14.6,s*5.2],[-3.8,13.8,s*5.7],.025,dkg)});
// after house, funnel
const F0=blk(-27,-11.8,7.45,9.7,13.1,sup,0,0,.4);roof(F0,deck,.1,.25);
const FN=blk(-23.4,-12.6,3.9,13.1,20.2,sup,1.5,1.7,1.1,1.3);plate(FN.o(-21.4,-14.8,2.4),20.15,20.6,blk0,root,0);
SD.forEach(s=>{const f=s>0?'S':'P';[-19.7,-16.5].forEach(x=>{cy(.66,.7,.8,dkg,x,20.5,s*1.1,root,16);cy(.52,.52,.06,blk0,x,21.28,s*1.1,root,16)});hang(FN,f,-18,18.9,7.2,.48,tm,.16);louv(FN,f,-15.6,14.1,3.4,2.2);louv(FN,f,-20.4,14.1,3.2,2.2);louv(FN,f,-18,17,5,1.2);range(-22.2,-13.8,2.1,x=>bar([x,13.2,s*3.92],[x*.8-3.6,20.1,s*2.84],.035,seam));
 [-13.6,-25.4].forEach(x=>door(F0,f,x,9.85));louv(F0,f,-20,10.6,2.4,1.5);hang(F0,f,-16.8,10.3,3,1.6,trim,.12);for(let i=0;i<5;i++)hang(F0,f,-16.8,10.45+i*.3,2.8,.06,dkg,.2);rail([[-12.1,13.15,s*6.8],[-26,13.15,s*6.8]],1,wire,1.8,.035);
 const I=blk(-17.6,-12.6,1.1,13.1,15.6,sup,.2,.5,.15,0,group(0,0,s*5));roof(I,deck,.08,.18);louv(I,f,-15.2,13.7,3.6,1.3);for(let i=0;i<4;i++)raft(-24.8+i*1.5,13.18,s*6.2,white);vent(-19.6,13.15,s*5.6,1.1)});
hang(FN,'A',0,18.9,2.8,.48,tm,.16);hang(FN,'F',0,18.9,2.6,.48,tm,.16);ladder(-23.1,13.2,17.5,.8);
// short after mast with satellite and data-link domes
{const A=blk(-26.6,-23.9,1.2,13.1,21.6,sup,.7,.6,.6);cy(.4,.5,.4,trim,-25.2,21.55,0,root,12);ball(.72,dome,-25.2,22.4,0);yard(-25.2,20.6,2.7,.4);SD.forEach(s=>hang(A,s>0?'S':'P',-25.2,17,1,1.1,arr,.16))}
const HG=blk(-45.4,-27,7.45,9.7,16.2,sup,.4,.3,.75);roof(HG,deck,.1,.25);
SD.forEach(s=>{const f=s>0?'S':'P';const P=blk(-32.6,-27.6,2.3,16.2,17.5,sup,.1,.1,.15,.9,group(0,0,s*4.6));roof(P,deck,.06,.2);ciws(-30.1,17.55,s*4.6,7,s*.12,.92);
 [-29.4,-43].forEach(x=>door(HG,f,x,9.85));[-33.4,-39.4].forEach(x=>louv(HG,f,x,10.9,2.6,1.6));row(HG,f,-41,-31,4,14.2,.4,.4,gl,.14);bar([-44.6,15.4,s*6.85],[-28,15.4,s*6.85],.07,trim);range(-44,-28.6,2.6,x=>bar([x,9.8,s*7.47],[x,16.1,s*6.74],.035,seam));
 rail([[-33.4,16.25,s*6.4],[-44.6,16.25,s*6.4]],1,wire,1.8,.035);director(-36.2,16.25,s*4.4,PI,.95);decoy(-41.4,16.3,s*5.4,-s*1.55);radome(-39,16.25,s*2.1,.62,.6);vent(-43.6,16.25,s*2.4,1.1)});
rail([[-44.7,16.25,-6.4],[-44.7,16.25,6.4]],1,wire,1.8,.035);
bx(.3,5,6.6,lid,-45.2,9.95,0);for(let k=0;k<9;k++)bx(.36,.06,6.5,dkg,-45.2,10.4+k*.5,0);SD.forEach(d=>{bx(.55,5.3,.26,trim,-45.15,9.9,d*3.45);louv(HG,'A',d*5.4,11.4,1.6,2)});bx(.55,.28,7.2,trim,-45.1,15,0);bx(1.6,1.2,2.2,trim,-43.9,16.2,0);bx(.1,.6,1.8,gl,-44.73,16.6,0);bx(.5,.1,9.6,tm,-42.4,16.3,0);bx(4,.1,1.9,dkg,-34.6,16.28,0);unit(-37.6,16.3,0,1.6,.8,1.4);
const FY=fdeck(-66.6,-45.5,-56.2,5,'04');heli(-52.4,FY,0,.05);
dress(T1,4,20,9.9,3.2);dress(BR,9,18,15.8,1.6);dress(F0,-26,-12.6,9.9,2.4);dress(HG,-44,-29,9.9,4.4);dress(W1,-10.6,1.8,9.9,2);
SD.forEach(s=>{locker(-14.2,13.18,s*3.2+s*.95,1);locker(-33.8-1.2,16.25,s*2.6);locker(22.9-20,15.65,0);reel(-40.6,16.25,s*3.9);reel(38,dk(38),s*2.6);locker(47.6,dk(47.6),s*2.4,1.2)});
} });
