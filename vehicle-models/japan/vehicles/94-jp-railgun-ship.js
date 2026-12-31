registerVehicle({ id:'jp-railgun-ship', nation:'Japan', name:'Railgun test ship', role:'Test ship with an electromagnetic gun', naval:true, draft:5.3,
build(K){
// ==================== JMSDF SHIP KIT: START (copy this whole block for later Japanese ships) ====================
// After the block set the hull form:  const WL=draft, DY=main deck height, H={draft,xs(y),xb(y) stern/bow profile, yd(s) deck line, bw(s) half beam at waterline,
//   bd(s) half beam at deck, yk(s) keel rise}  with s = 0 stern .. 1 bow. Then hull({...}) draws plating, boot topping, team band, numbers, anchors, running gear and foredeck gear.
// Superstructure: blk = free block, flush = block whose sides follow the deck edge; hang/door/louv/strip/row fix things on their walls ('F','A','S','P').
// Fittings: gun127 vls ciws(sea=true for SeaRAM) rws cans torp spg spy arrayFace radome decoy bars rhib raft reel locker fdeck hangar sh60. Names turret_/barrel_/radar_/hatch_/rotor_/propeller_ are automatic.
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
let railK=1; // raise above 1 on big ships to space rail posts and small wall fittings wider
const rail=(P,h,m,st=2,r=.06)=>{for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[2]-a[2]);for(const f of[.55,1])bar([a[0],a[1]+h*f,a[2]],[b[0],b[1]+h*f,b[2]],r,m,root,4);const n=Math.max(1,Math.round(L/st/railK));for(let j=0;j<=n;j++)if(j||!i){const t=j/n;bx(r*2,h,r*2,m,lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t))}}};
const edge=(x0,x1,st,ins,sd)=>{const P=[];range(x0,x1,st,x=>{const y=dk(x);P.push([x,y-.03,sd*(zAt(x,y)-ins)])});return P};
// superstructure block with sloped walls, and things hung on its walls
const blk=(x0,x1,w,y0,y1,m,a=0,b=0,c=0,ch=0,p=root)=>{const o=(e,f,g)=>ch?[[e,-g+ch],[e+ch*.85,-g],[f-ch*.85,-g],[f,-g+ch],[f,g-ch],[f-ch*.85,g],[e+ch*.85,g],[e,g-ch]]:[[e,-g],[f,-g],[f,g],[e,g]];frustum(o(x0,x1,w),o(x0+a,x1-b,w-c),y0,y1,m,p);const t=y=>(y-y0)/(y1-y0);return{x0,x1,w,y0,y1,a,b,c,ch,p,o,Z:y=>w-c*t(y),F:y=>x1-b*t(y),A:y=>x0+a*t(y)}};
const roof=(b,m,h=.12,ins=.35)=>plate(b.o(b.x0+b.a+ins,b.x1-b.b-ins,b.w-b.c-ins),b.y1-.02,b.y1+h,m,b.p,0);
const flush=(x0,x1,y0,y1,m,a=0,b=0,c=0,ch=0,ins=.25,n=8)=>{const E=x=>zAt(x,dk(x))-ins,xe=x1-ch*.85,o=(e,f,g)=>{const S=[],k=(f-ch*.85-e)/(xe-x0);for(let i=0;i<=n;i++){const x=lerp(x0,xe,i/n);S.push([e+(x-x0)*k,E(x)-g])}if(ch)S.push([f,E(xe)-ch-g]);return[...S.map(([x,z])=>[x,-z]),...S.reverse()]};
 frustum(o(x0,x1,0),o(x0+a,x1-b,c),y0,y1,m);const t=y=>(y-y0)/(y1-y0),F=y=>x1-b*t(y),A=y=>x0+a*t(y),Z=(y,u=(x0+x1)/2)=>E(lerp(x0,xe,clamp((u-A(y))/(F(y)-ch*.85-A(y)))))-c*t(y);
 return{x0,x1,w:E((x0+x1)/2),y0,y1,a,b,c,ch,p:root,o:(e,f,g)=>o(e,f,c+.35),Z,F,A}};
const hang=(b,f,u,y,w,h,m,t=.3)=>{if(w>=.8&&h>.5)(b.used=b.used||[]).push([f,u-w/2,u+w/2,y,y+h]);const c=y+h/2,k=b.y1-b.y0,s=f=='S'?1:-1,o=f=='F'?bx(t,h,w,m,b.F(c),y,u,b.p):f=='A'?bx(t,h,w,m,b.A(c),y,u,b.p):bx(w,h,t,m,u,y,s*b.Z(c,u),b.p);if(f=='F')o.rotation.z=Math.atan(b.b/k);else if(f=='A')o.rotation.z=-Math.atan(b.a/k);else{o.rotation.order='YXZ';o.rotation.x=-s*Math.atan(b.c/k);o.rotation.y=-s*Math.atan((b.Z(c,u+.5)-b.Z(c,u-.5)))}return o};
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
// JMSDF paint: medium grey hull and upperworks, dark grey decks, dark red bottom
const hullM=paint(0x7e868b),sup=paint(0x858d92),deck=paint(0x3a3f42),fd=paint(0x33383b),walk=paint(0x2b3033),low=paint(0x552824),trim=paint(0x70787d),dkg=paint(0x41474b),lid=paint(0x50575b),
 white=M(0xc0c2bf),blk0=M(0x1f2123),wire=M(0x80888d),seam=M(0x6a7277),gl=M(0x17262e,{roughness:.3}),arr=M(0x59636a),dome=M(0xa9b0b1,{flatShading:false}),steel=mats.steel,bul=paint(0x7e868b,{side:T.DoubleSide});
let tn=0,rn=0;const can=paint(0x7f878a);
// fittings on the bevelled corners of a block; f 1 front, -1 rear
const wallAt=(b,f,s,y)=>{const n=b.ch,g=group(f>0?b.F(y)-n*.425:b.A(y)+n*.425,y,s*(b.Z(y,f>0?b.F(y)-n*.85:b.A(y)+n*.85)-n/2));g.rotation.y=f>0?-s*.705:-s*(PI-.705);const q=group(0,0,0,g);q.rotation.z=Math.atan(((f>0?b.b:b.a)*.65+b.c*.76)/(b.y1-b.y0));return q};
const face=(q,w,h)=>{bx(.3,h+.6,w+.6,trim,.02,-h/2-.3,0,q);bx(.3,h,w,arr,.12,-h/2,0,q);for(let i=-2;i<=2;i++)bx(.3,h,.06,trim,.15,-h/2,i*w/5,q);for(let i=1;i<5;i++)bx(.3,.06,w,trim,.15,-h/2+i*h/5,0,q)};
const cornerGlass=(b,y,h)=>SD.forEach(s=>{const q=wallAt(b,1,s,y+h/2),w=b.ch*1.31;bx(.16,h,w,gl,0,-h/2,0,q);const n=Math.round(w/1);for(let i=0;i<=n;i++)bx(.24,h+.1,.12,trim,0,-h/2-.05,-w/2+w*i/n,q);[-h/2-.1,h/2].forEach(e=>bx(.28,.1,w+.12,trim,0,e,0,q))});
const wing=(x,y,z0,z1,s,w)=>{const c=(z0+z1)/2,d=z1-z0;bx(w,.18,d,sup,x,y,s*c);bx(w,1.05,.1,sup,x,y+.15,s*(z1-.05));SD.forEach(k=>bx(.1,1.05,d,sup,x+k*(w/2-.05),y+.15,s*c));SD.forEach(k=>bar([x+k*w*.35,y+.05,s*(z1-.4)],[x+k*w*.35,y-1.5,s*(z0-.1)],.08,sup));cy(.15,.19,1,dkg,x+w*.25,y+.12,s*(z1-.55),root,6);bx(.42,.38,.42,trim,x+w*.25,y+1.1,s*(z1-.55))};
const yard=(x,y,L,dy)=>SD.forEach(s=>{bar([x,y,s*.3],[x,y+dy,s*L],.09,trim);[.42,.7,.98].forEach((k,i)=>{cy(.045,.045,1.1+.25*i,dkg,x,y+dy*k-.02,s*L*k,root,5);bx(.24,.32,.24,trim,x,y+dy*k-.36,s*L*k)})});
// pipes, lamps, hose boxes and junction boxes along a wall
const dress=(b,u0,u1,y,H1)=>['S','P'].forEach(f=>range(u0,u1,1.25*Math.sqrt(railK),x=>{const u=x+(R()-.5)*.6,k=R();if((b.used||[]).some(q=>q[0]==f&&u>q[1]-.5&&u<q[2]+.4&&q[3]<y+H1&&q[4]>y)||R()<.2)return;if(k<.3){hang(b,f,u,y+.7,.5,.65,trim,.3);hang(b,f,u,y+.8,.36,.44,dkg,.36)}else if(k<.62){hang(b,f,u,y+.1,.08,H1,trim,.2);hang(b,f,u+.16,y+.1,.05,H1*.8,seam,.18);hang(b,f,u+.08,y+H1*.55,.4,.1,trim,.26)}else if(k<.85){hang(b,f,u,y+H1*.8,.22,.16,white,.36);hang(b,f,u,y+H1*.8+.16,.34,.06,dkg,.44)}else{hang(b,f,u,y+.35,.8,.3,trim,.4);hang(b,f,u,y+.65,.9,.05,dkg,.46)}}));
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
// anti-ship missile canisters laid athwart, pointing outboard; nc across, nr high
const cans=(x,y,d,nc,nr,L,z)=>{const g=group(x,y,z);g.rotation.y=-d*PI/2;const e=.24,w=.92;[-L*.28,L*.28].forEach(u=>{const h=1.15+u*Math.sin(e);SD.forEach(s=>{bx(.2,h+.1,.2,trim,u,-.08,s*(nc*w/2-.15),g);bar([u-.7,0,s*(nc*w/2-.15)],[u,h-.1,s*(nc*w/2-.15)],.06,trim,g)});bx(.3,.22,nc*w+.2,trim,u,h-.12,0,g)});
 const q=group(0,1.62,0,g);q.rotation.z=e;for(let j=0;j<nr;j++)for(let i=0;i<nc;i++){const zz=(i-(nc-1)/2)*w,yy=j*.92;bx(L,.8,.8,can,0,yy-.4,zz,q);for(const u of[-.42,-.21,0,.21,.42])bx(.12,.89,.89,trim,u*L,yy-.445,zz,q);bx(.1,.84,.84,white,L/2,yy-.42,zz,q);bx(.1,.84,.84,dkg,-L/2,yy-.42,zz,q);bx(.06,.4,.4,trim,L/2+.05,yy-.2,zz,q)}};
const radome=(x,y,z,r,h)=>{cy(r*.72,r*.86,h,sup,x,y-.05,z,root,18);cy(r*.92,r*.8,.22,trim,x,y+h-.1,z,root,18);ball(r,dome,x,y+h+r*.72,z)};
const decoy=(x,y,z,ry)=>{const q=group(x,y,z);q.rotation.y=ry;bx(1.5,.35,1.7,trim,0,-.03,0,q);for(let i=0;i<4;i++)for(let j=0;j<4;j++)cy(.12,.12,1.2,dkg,-.5+i*.36,.24,-.55+j*.36,q,8).rotation.z=-.45};
const bars=(x,y,z,L,ry)=>{cy(.2,.3,.6,dkg,x,y-.05,z,root,10);const r=N(group(x,y+.52,z),'radar_'+(++rn));r.rotation.y=ry;bx(.45,.3,.5,trim,0,-.02,0,r);bx(.24,.3,L,white,0,.26,0,r)};
const rhib=(x,y,z,p=root)=>{const g=group(x,y,z,p);loft([[-3.1,.25,.85,.8],[1.4,.2,.85,.85],[2.6,.45,.95,.5],[3.2,.75,1.05,.15]],dkg,g);SD.forEach(s=>{tube(.27,.27,4.8,lid,-3.2,.92,s*.92,g,10);bar([1.5,.92,s*.92],[3.3,1.12,0],.24,lid,g,8)});bx(.8,.85,.7,trim,-.4,.8,0,g);bx(.08,.45,.7,gl,0,1.6,0,g);bx(1.6,.35,.6,blk0,-1.8,.8,0,g);[-2.8,-2.3].forEach(u=>bar([u,.9,-.5],[u,2,-.4],.04,wire,g));bar([-2.8,2,-.4],[-2.3,2,-.4],.04,wire,g);bx(.5,.7,.4,dkg,-3.2,.6,0,g);[-1.9,1.3].forEach(u=>bx(.25,.35,1.6,trim,u,-.05,0,g));return g};
// flight deck with folding nets and markings
const fdeck=(x0,x1,cx,R,num)=>{const FY=DY+.14,w0=zAt(x0+.3,DY),w1=zAt(x1,DY),e=x1-x0;SD.forEach(s=>range(x0+1.7,x1-2,2.45,x=>{const e=zAt(x,DY),o=bx(2.3,.06,1.3,dkg,x,DY-.2,s*(e+.55));o.rotation.x=-s*.2;for(const u of[-1.15,1.15])bar([x+u,DY-.35,s*(zAt(x+u,DY)-.1)],[x+u,DY+.04,s*(e+1.25)],.045,wire,root,4);bar([x-1.2,DY+.04,s*(e+1.25)],[x+1.2,DY+.04,s*(e+1.25)],.045,wire,root,4)}));
 plate([[x0+.2,-w0+.3],[x1,-w1+.3],[x1,w1-.3],[x0+.2,w0-.3]],DY-.02,FY,fd,root,0);ring(R-.38,R,tm,cx,FY+.13,0,root,48);ring(R*.66,R*.66+.24,white,cx,FY+.12,0,root,48);
 SD.forEach(s=>{const z=Math.min(w0,w1)-.95;bx(e-1.4,.1,.16,white,(x0+x1)/2,FY-.02,s*z);bx(e-2,.08,.14,steel,(x0+x1)/2,FY-.02,s*1.9);for(let x=x0+1.8;x<x1-1;x+=3.6)cy(.11,.14,.18,trim,x,FY-.04,s*(z+.42),root,8);bx(e*.34,.1,.15,white,x1-e*.22,FY-.02,s*z*.6).rotation.y=s*.3});
 bx(e-1.4,.1,.14,white,(x0+x1)/2,FY-.02,0);for(const x of[x0+1.5,cx+R+.7])bx(.18,.1,Math.min(w0,w1)*2-1.9,white,x,FY-.02,0);bx(.36,.1,w1*2-2,tm,x1-.9,FY-.02,0);deckNum(num,x0+3,FY-.02,w0*.62,1.4,white,-PI/2,.1);range(x0+3.2,x1-1,4.6,x=>bx(.06,.05,w0*2-1.2,dkg,x,FY-.01,0));range(x0+4.4,x1-2.2,2.3,x=>{for(let z=-3;z<=3;z++)cy(.13,.13,.05,steel,x,FY-.01,z*w0*.27+.3,root,8)});[[.7,3,3.4,1.1],[.35,-2.6,2.4,1.8],[.55,3,2.6,.9]].forEach(q=>bx(q[2],.03,q[3],grime,x0+e*q[0],FY+.01,q[1]));return FY};
// 127 mm Mk 45 Mod 4: angular stealth shield, long barrel
const gun127=(x,y)=>{cy(1.95,2.05,.5,dkg,x,y-.2,0,root,24);const n=++tn,t=N(group(x,y+.3,0),'turret_'+n);cy(1.75,1.8,.25,trim,0,-.05,0,t,24);
 const A=[[-2.7,-1.15],[-2.2,-1.6],[1.5,-1.6],[2.5,-.85],[2.5,.85],[1.5,1.6],[-2.2,1.6],[-2.7,1.15]],B=[[-2.75,-1.2],[-2.25,-1.7],[1.35,-1.7],[2.3,-.9],[2.3,.9],[1.35,1.7],[-2.25,1.7],[-2.75,1.2]],C=[[-2.3,-.8],[-1.9,-1.05],[-.55,-1.05],[.05,-.6],[.05,.6],[-.55,1.05],[-1.9,1.05],[-2.3,.8]];
 frustum(A,B,.15,.85,sup,t);frustum(B,C,.85,2.95,sup,t);plate([[-2,-.7],[-.7,-.7],[-.7,.7],[-2,.7]],2.93,3.02,tm,t,0);bx(.1,1.35,.85,trim,-2.72,.5,0,t);bx(.14,.3,.1,steel,-2.76,1.1,.3,t);
 SD.forEach(s=>{const o=bx(1.1,1.2,.08,trim,-1.2,.95,s*1.56,t);o.rotation.x=-s*.3;bar([-2.1,2.98,s*.75],[-.6,2.98,s*.75],.035,wire,t);bar([1.35,.8,s*1.68],[-.5,2.92,s*1.06],.04,seam,t);bx(.35,.18,.3,trim,-1.6+s*.2,2.93,s*.9,t)});
 const b=N(group(1.15,1.5,0,t),'barrel_'+n);b.rotation.z=.07;bx(1.6,.85,.7,dkg,-.1,-.42,0,b);bx(.9,.6,.5,trim,.9,-.3,0,b);tube(.25,.21,1.7,trim,1.2,0,0,b,14);tube(.15,.115,4.9,dkg,2.8,0,0,b,14);tube(.135,.135,.25,dkg,7.6,0,0,b,14)};
// Phalanx close-in gun, or SeaRAM on the same mount
const ciws=(x,y,z,ry,sea)=>{cy(1.25,1.35,.45,trim,x,y-.08,z,root,20);const n=++tn,t=N(group(x,y+.35,z),'turret_'+n);t.rotation.y=ry;cy(1,1.1,.4,dkg,0,-.02,0,t,20);bx(1.9,.55,1.7,trim,-.1,.35,0,t);bx(.9,.9,.5,trim,-1.05,.45,.55,t);bx(.8,.7,.5,dkg,-1.05,.5,-.55,t);
 SD.forEach(s=>{bx(1,1.5,.22,sup,0,.85,s*.92,t);bar([-.9,.9,s*.8],[-.3,2.4,s*.7],.06,trim,t)});bx(1.05,.35,1.5,trim,-.15,2.2,0,t);cy(.72,.72,1.55,dome,-.15,2.5,0,t,20);ball(.72,dome,-.15,4.05,0,t);cy(.75,.75,.1,trim,-.15,2.55,0,t,20);cy(.745,.745,.16,tm,-.15,3.6,0,t,20);bx(.6,.4,.35,dkg,.45,2.25,-.95,t);
 const b=N(group(.35,1.55,0,t),'barrel_'+n);b.rotation.z=.1;if(sea){bx(2.5,1.05,1.35,sup,.15,-.52,0,b);[-.8,.2,1.2].forEach(u=>bx(.1,1.13,1.43,trim,u,-.56,0,b));for(let j=0;j<3;j++)for(let i=0;i<4;i++)if(j!=1||i<3)tube(.12,.12,.06,dkg,1.39,-.32+j*.32,-.48+i*.32+(j==1?.16:0),b,10)}
 else{bx(.4,.4,1.75,dkg,-.35,-.2,0,b);tube(.42,.42,.9,trim,-.7,0,0,b,18);tube(.3,.26,.9,dkg,.2,0,0,b,14);for(let i=0;i<6;i++){const a=i*PI/3;tube(.05,.05,2,blk0,.9,Math.sin(a)*.13,Math.cos(a)*.13,b,6)}[1.7,2.7].forEach(u=>tube(.21,.21,.1,dkg,u,0,0,b,14))}};
// remote 12.7 mm mount
const rws=(x,y,z,ry)=>{cy(.45,.55,.5,trim,x,y-.05,z,root,14);const n=++tn,t=N(group(x,y+.42,z),'turret_'+n);t.rotation.y=ry;cy(.4,.42,.16,dkg,0,-.02,0,t,14);SD.forEach(s=>bx(.55,.62,.1,sup,-.05,.1,s*.32,t));bx(.35,.42,.3,dkg,.05,.42,-.52,t);tube(.09,.09,.08,gl,.2,.65,-.52,t,10);const b=N(group(0,.5,0,t),'barrel_'+n);b.rotation.z=.06;bx(.95,.24,.22,dkg,.05,-.12,0,b);bx(.4,.34,.26,trim,-.05,-.2,.24,b);tube(.035,.03,1.15,blk0,.5,0,0,b,8);tube(.05,.05,.3,blk0,.5,0,0,b,8)};
// triple torpedo tubes trained along the deck
const torp=(x,y,z,s)=>{cy(.5,.6,.55,trim,x,y-.05,z,root,14);const g=group(x,y+.5,z);g.rotation.y=-s*.12;bx(1.1,.16,.9,dkg,0,-.02,0,g);[[0,.95],[-.27,.45],[.27,.45]].forEach(([u,v])=>{tube(.23,.23,2.9,sup,-1.4,v,u,g,14);tube(.26,.26,.2,trim,1.45,v,u,g,14);tube(.2,.2,.04,blk0,1.64,v,u,g,14);tube(.25,.2,.45,trim,-1.8,v,u,g,14)});[-.8,.7].forEach(u=>bx(.12,1.2,1.05,trim,u,.1,0,g))};
// missile illuminator: dish on a yoke
const spg=(x,y,z,h,ry)=>{cy(.75,1,h,sup,x,y-.05,z,root,18);cy(1.05,.85,.2,trim,x,y+h-.1,z,root,18);const g=group(x,y+h+.1,z);g.rotation.y=ry;cy(.55,.65,.5,dkg,0,-.02,0,g,16);bx(.8,.25,1.9,trim,-.1,.4,0,g);SD.forEach(s=>bx(.6,1.3,.2,sup,-.1,.55,s*.85,g));const q=group(0,1.45,0,g);q.rotation.z=.12;bx(.9,.8,1.5,trim,-.6,-.4,0,q);tube(.35,1.12,.45,sup,-.1,0,0,q,24);tube(1.16,1.16,.1,trim,.33,0,0,q,24);tube(.98,.98,.04,arr,.41,0,0,q,24);tube(.1,.07,.6,dkg,.42,0,0,q,10);for(let i=0;i<3;i++){const a=i*PI*2/3+.5;bar([.4,Math.sin(a)*.95,Math.cos(a)*.95],[.98,0,0],.025,dkg,q)}};
// octagonal phased-array face (Aegis) on a wall frame from wallAt
const spy=(q,r)=>{const o=(R,t,m,x)=>{const c=tube(R,R,t,m,x,0,0,q,8);c.rotation.set(0,0,-PI/2);c.rotateY(PI/8)};o(r+.42,.3,trim,-.12);o(r+.12,.3,dkg,-.02);o(r,.3,arr,.04);const w=r*.92;for(let i=-2;i<=2;i++){const l=2*(Math.abs(i)>1?w*.68:w);bx(.05,l,.05,trim,.33,-l/2,i*w*.4,q);bx(.05,.05,l,trim,.33,i*w*.4,0,q)}};
// square flat antenna on a wall frame
const arrayFace=(q,w,h)=>{bx(.3,h+.5,w+.5,trim,-.04,-h/2-.25,0,q);bx(.3,h,w,arr,.05,-h/2,0,q);[[-1,0],[1,0]].forEach(([d])=>{bx(.34,h+.1,.1,dkg,.06,-h/2-.05,d*w/2,q);bx(.34,.1,w+.1,dkg,.06,d*h/2-.05,0,q)});for(let i=1;i<4;i++){bx(.05,h,.035,trim,.2,-h/2,(i/4-.5)*w,q);bx(.05,.035,w,trim,.2,(i/4-.5)*h,0,q)}};
// hangar shutter on the rear wall of a block, centred on z
const hangar=(b,z,y,w,h)=>{hang(b,'A',z,y,w,h,lid,.3);const n=Math.round(h/.5);for(let i=1;i<n;i++)hang(b,'A',z,y+i*h/n,w-.1,.06,dkg,.36);SD.forEach(d=>hang(b,'A',z+d*(w/2+.12),y-.05,.28,h+.3,trim,.5));hang(b,'A',z,y+h,w+.6,.3,trim,.55);SD.forEach(d=>hang(b,'A',z+d*w*.3,y+h+.45,.5,.2,white,.4))};
// darker non-slip walkway strips on an open deck
const walkway=(x0,x1,z,w)=>range(x0,x1-1.9,2,x=>bx(1.85,.05,w,walk,x+.95,dk(x+.95)-.02,z).rotation.z=Math.atan(dk(x+1.4)-dk(x+.4)));
// SH-60K patrol helicopter
const sh60=(x,y,z,ry)=>{const h=N(group(x,y,z),'aircraft_1');h.rotation.y=ry;const hb=paint(0x8b9498),hs=paint(0x6b7479);
 loft([[-3.6,1.25,2.8,.65],[-2.2,.72,2.9,1.1],[2.4,.66,2.88,1.17],[3.7,.76,2.35,1.02],[4.6,.95,1.75,.65],[5.1,1.12,1.5,.3]],hb,h);loft([[-2.2,.7,1.15,1.13],[2.4,.64,1.15,1.2],[3.7,.74,1.12,1.04]],hs,h,.2);loft([[-3.2,2.7,3.35,.45],[-1.6,2.7,3.7,.95],[1.4,2.7,3.7,.95],[2.3,2.8,3.2,.6]],hb,h);cy(.55,.6,.35,hs,2.9,.42,0,h,18);
 SD.forEach(s=>{tube(.36,.34,2.2,hb,-1.9,3.15,s*1,h,12);tube(.27,.27,.06,blk0,.3,3.15,s*1,h,12);tube(.25,.25,.06,blk0,-1.94,3.15,s*1,h,12)});loft([[-8.6,2.1,2.7,.2],[-5.5,1.8,2.8,.4],[-3.4,1.5,2.85,.62]],hb,h);
 frustum([[-9.1,-.12],[-7.8,-.12],[-7.8,.12],[-9.1,.12]],[[-10,-.08],[-9.2,-.08],[-9.2,.08],[-10,.08]],2.1,4.8,hb,h);bx(.95,.1,4.2,hb,-8.4,2.35,0,h);bx(.06,.85,1.85,gl,3.5,1.85,0,h).rotation.z=.75;bx(1.3,.05,.45,tm,-5.9,2.72,0,h);
 SD.forEach(s=>{bx(.95,.75,.06,gl,2.6,1.8,s*1.15,h);bx(.8,.6,.06,gl,.9,1.9,s*1.165,h);bx(1.6,1.5,.05,hs,-.9,1.15,s*1.12,h);bar([1.7,.8,s*1.18],[1.7,2.7,s*1.12],.025,dkg,h);tube(.2,.1,2.3,lid,-1.1,.95,s*1.6,h,12);bx(.8,.1,.8,hs,0,1.15,s*1.3,h);bar([1.6,.9,s*1],[1.6,.36,s*1.35],.07,dkg,h);const w=cy(.36,.36,.24,blk0,1.6,0,s*1.38,h,16);w.rotation.x=PI/2;w.position.y=.36;tube(.13,.13,.3,hs,4.6,1.75,s*.3,h,10)});bar([-4.4,1.9,0],[-4.6,.25,0],.07,dkg,h);{const w=cy(.25,.25,.2,blk0,-4.6,0,0,h,14);w.rotation.x=PI/2;w.position.y=.25}
 const r=N(group(0,3.65,0,h),'rotor_1');cy(.14,.18,.6,dkg,0,-.05,0,r,12);cy(.4,.4,.18,dkg,0,.45,0,r,14);r.rotation.y=.6;for(let i=0;i<4;i++){const q=group(0,.52,0,r);q.rotation.y=i*PI/2;q.rotation.z=-.015;bx(.9,.1,.16,dkg,.75,-.02,0,q);bx(6.7,.06,.5,blk0,4.75,0,0,q);bx(.35,.07,.52,hs,7.95,-.005,0,q)}
 const q=N(group(-9.5,4.3,.2,h),'rotor_2');q.rotation.z=.4;tube(.08,.08,.4,dkg,-.2,0,0,q,8).rotation.y=PI/2;bx(.17,3,.05,dkg,0,-1.5,.18,q);bx(3,.17,.05,dkg,0,-.08,.18,q)};
// low bulwark screen along x with stiffeners
const screen=(x0,x1,y,z,h,s,tilt=.2)=>{const c=(x0+x1)/2,o=bx(x1-x0,h,.12,sup,c,y-.05,z);o.rotation.x=-s*tilt;range(x0+.4,x1-.4,1.6,x=>bar([x,y,z-s*.65],[x,y+h*.8,z-s*(.06+h*.3*tilt)],.05,trim))};
// ==================== JMSDF SHIP KIT: END ====================
// Railgun test ship: 151 x 18.3 m hull. One big flat-faced railgun forward, three rows of power and cooling containers behind it, faceted tower with a raked closed mast, single wedge funnel, hangar aft.
// Shots leave from the muzzle (67.6, 17.8, 0) in model metres, bow +X, keel y=0.
railK=1.7;const WL=5.3,DY=11,H={draft:WL,xs:y=>-75.3+Math.max(0,WL-y)*.8,xb:y=>y>WL?68.6+(y-WL)*.58:68.6-(WL-y)*.45,yd:s=>DY+(s>.5?3.3*Math.pow((s-.5)/.5,1.7):0),
 bw:s=>8.35*(s<.45?lerp(.88,1,Math.sin(s/.45*PI/2)):1-Math.pow((s-.45)/.55,2)),bd:s=>9.15*(s<.4?lerp(.94,1,s/.4):1-Math.pow((s-.4)/.6,2.8)),yk:s=>s<.32?3.6*Math.pow((.32-s)/.32,1.4):0};
hull({num:'152',nx:50.5,ny:7.3,nh:2.8,bul:.9,bs:.9,bulb:[64.2,2.2],tb:.48,ports:[-34,-16,6.2],moor:[[60.4,62.2],[64.2,65.9],[-74,-72.2],[-70.4,-68.6]],anc:66,prop:[-66,2.2,3.8,2,-38],seam:6.8,st:8,
 bol:[67.6,60.4,51.4],cap:62,brk:58.4,vent:[[59.6,2.2]],rail:[[13.6,56]],fz:[40,66],lids:[[66.4,0],[56.4,2.4],[56.4,-2.4]]});
// ---------- railgun: flat-faced turret, square barrel in clamps ----------
const pale=paint(0x969d9f),panelM=paint(0x6b7378);
{const X=44.5,y=dk(X);cy(4.6,4.8,.7,dkg,X,y-.35,0,root,20);cy(4.2,4.2,.14,steel,X,y+.33,0,root,20);const t=N(group(X,y+.42,0),'turret_'+(++tn));t.scale.setScalar(1.08);cy(3.9,4,.3,trim,0,-.05,0,t,20);
 const A=[[-6.8,-2.9],[-5.6,-3.8],[3.2,-3.8],[5.4,-1.9],[5.4,1.9],[3.2,3.8],[-5.6,3.8],[-6.8,2.9]],B=[[-7.2,-3.1],[-5.9,-4.15],[3,-4.15],[5.7,-2],[5.7,2],[3,4.15],[-5.9,4.15],[-7.2,3.1]],C=[[-6.2,-2.1],[-5.2,-2.75],[.4,-2.75],[2.2,-1.35],[2.2,1.35],[.4,2.75],[-5.2,2.75],[-6.2,2.1]];
 frustum(A,B,.2,1.6,sup,t);frustum(B,C,1.6,5.1,sup,t);plate([[-6,-2],[.2,-2.5],[1.9,-1.2],[1.9,1.2],[.2,2.5],[-6,2]],5.08,5.2,deck,t,0);bx(3.4,.08,1.5,tm,-3.6,5.18,0,t);
 // facet edges, doors, louvres, cooling plates on the leaning sides, roof fans and sight
 B.forEach((p,i)=>{bar([p[0],1.6,p[1]],[C[i][0],5.1,C[i][1]],.05,trim,t);const q=B[(i+1)%8];bar([p[0],1.6,p[1]],[q[0],1.6,q[1]],.05,trim,t)});
 SD.forEach(s=>{const g=group(-1.6,3.35,s*3.45,t);g.rotation.x=-s*.38;[-2.9,0,2.3].forEach((u,i)=>{bx(i==2?1.3:2.4,1.9,.12,trim,u,-.95,0,g);const n=8;if(i<2)for(let k=0;k<n;k++)bx(2.2,.08,.2,i?dkg:panelM,u,-.85+k*.23,s*.05,g);else{bx(1.05,1.6,.2,panelM,u,-.8,s*.03,g);bx(.1,.3,.3,steel,u+.35,-.1,s*.05,g)}});bx(7.4,.24,.16,tm,-.4,-1.42,s*.04,g);
  cy(.62,.68,.26,trim,-4.4,5.16,s*1.3,t,16);cy(.5,.5,.06,blk0,-4.4,5.42,s*1.3,t,14);for(let k=0;k<4;k++)bx(1,.05,.05,trim,-4.4,5.47,s*1.3,t,k*PI/4);bar([-5.9,5.2,s*1.9],[-5.9,6.1,s*1.9],.035,wire,t);bar([-5.9,6.05,s*1.9],[.2,6.05,s*2.4],.03,wire,t);bar([.2,5.2,s*2.4],[.2,6.05,s*2.4],.035,wire,t);[-4,-2].forEach(u=>bar([u,5.2,s*2.05],[u,6.05,s*2.05+s*(u+5.9)*.08],.03,wire,t));
  bx(.12,1.3,.9,trim,-7.02,1.9,s*1.3,t).rotation.z=-.1;[-6.95].forEach(u=>bx(.12,.9,1.1,dkg,u,.45,s*1.4,t));bx(1.6,.5,.2,trim,1.2,.7,s*3.98,t);bx(2,.8,.2,dkg,-2.6,.6,s*3.98,t)});
 cy(.55,.6,.5,trim,-.4,5.16,0,t,16);bx(.8,.9,1.2,sup,-.4,5.6,0,t);bx(.08,.4,.4,gl,.03,5.95,.28,t);bx(.08,.4,.4,gl,.03,5.95,-.28,t);
 const b=N(group(2.6,3.1,0,t),'barrel_'+tn);b.rotation.z=.085;
 // mantlet box, breech collar, long square tube with bolted clamps, conductor rails, forked muzzle
 bx(3.4,3.1,2.9,panelM,.6,-1.55,0,b);bx(.5,2.7,2.5,trim,2.4,-1.35,0,b);bx(2.2,2.1,2,sup,3.4,-1.05,0,b);[2.8,3.4,4].forEach(u=>bx(.22,2.3,2.2,trim,u,-1.15,0,b));
 bx(9,1.5,1.36,panelM,8.9,-.75,0,b);bx(6.2,1.26,1.12,panelM,16.3,-.63,0,b);[-1,1].forEach(k=>{bx(14.6,.16,.36,dkg,11.9,k*.0+(k>0?.68:-.84),0,b);bar([4.6,k*.35,.76],[13.2,k*.35,.76],.07,dkg,b);bar([4.6,k*.35,-.76],[13.2,k*.35,-.76],.07,dkg,b)});
 for(let i=0;i<8;i++){const u=5+i*1.85,w=u<13.2?1.5:1.26;bx(.34,w+.22,w+.14,dkg,u,-(w+.22)/2,0,b);SD.forEach(s=>[-.3,.3].forEach(v=>bx(.14,.14,.12,steel,u,v*w-.07,s*(w/2+.1),b)))}
 SD.forEach(k=>bx(1.5,.46,1.12,dkg,19.9,k>0?.2:-.66,0,b));bx(1.2,.36,.7,blk0,19.4,-.18,0,b);SD.forEach(s=>bx(.5,1.3,.16,trim,19.2,-.65,s*.6,b));bx(.24,1.5,1.36,trim,19.15,-.75,0,b)}
// ---------- power and cooling containers on a raised tray ----------
const CY=X=>dk(X)-.05,box20=(x,y,z,m,k)=>{const L=6.06,h=2.6,w=2.44;bx(L-.1,h-.1,w-.1,m,x,y+.05,z);SD.forEach(s=>{SD.forEach(e=>bx(.18,h,.18,trim,x+e*(L/2-.09),y,z+s*(w/2-.09)));[0,h-.16].forEach(v=>bx(L,.16,.16,trim,x,y+v,z+s*(w/2-.08)));if(k%3)for(let i=0;i<8;i++)bx(.16,h-.5,.08,m,x-L/2+.55+i*.71,y+.25,z+s*(w/2-.03));else{bx(L*.7,h*.6,.1,dkg,x,y+.5,z+s*(w/2-.02));for(let i=0;i<7;i++)bx(L*.7-.1,.07,.18,m,x,y+.58+i*.21,z+s*(w/2-.02))}});
  SD.forEach(e=>{bx(.08,h-.4,w-.5,trim,x+e*(L/2-.03),y+.2,z);[-.5,.5].forEach(v=>bx(.12,h-.6,.06,steel,x+e*(L/2),y+.3,z+v))})},
 fans=(x,y,z)=>[-1.95,0,1.95].forEach(u=>{cy(.86,.9,.3,trim,x+u,y-.02,z,root,16);cy(.76,.76,.05,blk0,x+u,y+.27,z,root,14);for(let i=0;i<3;i++)bx(1.55,.05,.07,trim,x+u,y+.31,z,root,i*PI/3);cy(.2,.2,.1,dkg,x+u,y+.3,z,root,8)});
const TY=11.75;plate([[14.2,-6.6],[37.2,-6.1],[37.2,6.1],[14.2,6.6]],10.7,TY,dkg,root,0);bx(23,.06,1.2,walk,25.7,TY-.01,0);
[[33.8,0],[26.6,1],[19.4,2]].forEach(([x,r])=>[-4.75,-1.95,1.95,4.75].forEach((z,c)=>{const k=r*4+c,m=[pale,sup,panelM,sup,pale,pale][k%6];box20(x,TY,z,m,k);const inner=c==1||c==2;if(r&&inner){box20(x,TY+2.6,z,[sup,pale][(r+c)%2],k+1);if((r+c)%2)fans(x,TY+5.2,z);else{bx(4.4,.4,1.5,trim,x,TY+5.18,z);for(let i=0;i<8;i++)bx(.12,.16,1.4,dkg,x-1.9+i*.54,TY+5.56,z)}}else if(!r&&inner||r==2)fans(x,TY+2.6,z);else{bx(4.8,.36,1.6,trim,x,TY+2.58,z);for(let i=0;i<9;i++)bx(.12,.16,1.5,panelM,x-2.1+i*.53,TY+2.92,z)}}));
// cable trunks and coolant pipes running forward to the gun, team strip, stairs and rails
[-.42,-.14,.14,.42].forEach((z,i)=>{bar([16.4,TY+.3+i%2*.12,z],[37.4,TY+.3+i%2*.12,z],.13,i%2?dkg:blk0,root,8);bar([37.4,TY+.3+i%2*.12,z],[40.2,dk(40)+.2,z*2.2],.13,i%2?dkg:blk0,root,8)});range(17,37,2.2,x=>bx(.16,.5,1.3,trim,x,TY,0));
SD.forEach(s=>{[.25,.6].forEach((v,i)=>{bar([16,TY+2.75+v*.2,s*3.35],[36.6,TY+2.75+v*.2,s*3.35+(i?.14:-.14)],.1,i?white:trim,root,8)});[23,30.2].forEach(x=>{ladder(x,TY,TY+5,s*2.6,0);bar([x,TY+2.8,s*3.35],[x,TY+.6,s*3.35],.09,trim)});bx(22.6,.22,.12,tm,25.7,TY-.32,s*6.4).rotation.y=s*.0217;rail([[14.6,TY,s*6.45],[37,TY,s*6]],1,wire,2,.035);bx(1,.05,1.6,trim,37.9,TY-.35,s*4);
 walkway(16,56,s*7.35,.8);locker(39.6,dk(39.6),s*5.6,1.5);reel(52.6,dk(52.6),s*3.4);locker(54.4,dk(54.4),s*3.2,1.4);bx(4.6,.1,.4,tm,55.6,dk(55.6)-.02,s*1.6)});
// ---------- tower: flush with the sides, wide bridge band, corner arrays, raked closed mast ----------
const T1=flush(-13,13,10.9,19.4,sup,.6,3.3,1.9,3),BR=blk(-9.6,10.2,6.9,19.4,22.7,sup,.5,1.2,.7,2.8);plate(T1.o(-12.2,9.8,0),19.38,19.5,deck,root,0);roof(BR,deck,.1,.3);
strip(BR,'F',-3.7,3.7,7,20.7,1.1,trim);cornerGlass(BR,20.7,1.1);SD.forEach(s=>strip(BR,s>0?'S':'P',0,6.4,6,20.7,1.1,trim));bx(.6,.1,6,tm,8.3,22.8,0);door(BR,'A',-2.6,19.5);
[13.4,16,18].forEach(y=>hang(T1,'F',0,y,7,.07,seam,.16));louv(T1,'F',-2.4,14,2.2,1.6);louv(T1,'F',2.4,14,2.2,1.6);door(T1,'F',0,11.95);
SD.forEach(s=>{const f=s>0?'S':'P';[13.4,15.9,18.4].forEach(y=>hang(T1,f,-1,y,18,.07,seam,.16));range(-10.6,8,2.7,x=>hang(T1,f,x,11.4,.06,7.4,seam,.16));[-9.4,6.8].forEach(x=>door(T1,f,x,11.15));louv(T1,f,1.4,11.7,3.4,1.7);louv(T1,f,-4.6,14.2,3,1.5);row(T1,f,-8,6,6,17,.45,.45,gl,.16);hang(T1,f,4,14,2.4,1.5,trim,.14);hang(T1,f,4,14.12,2.1,1.25,dkg,.2);arrayFace(wallAt(T1,1,s,15.6),2.3,2.7);
 wing(4.6,19.4,6.7,8.7,s,2.8);rail([[9.6,19.48,s*3],[6.6,19.48,s*6.4],[6.2,19.48,s*6.8]],1,wire,1.5,.035);rail([[2.8,19.48,s*7],[-12,19.48,s*7]],1,wire,1.7,.035);decoy(-10.8,19.5,s*5,s*1.5);rws(-6.4,19.5,s*7.7,s*.6);radome(-1.2,22.75,s*4.7,.85,.7);cy(.05,.07,7,dkg,-8.6,22.7,s*5.3,root,6);rail([[8.4,22.78,s*3],[6.4,22.78,s*5.3],[-8.6,22.78,s*5.7]],1,wire,1.5,.035)});rail([[8.4,22.78,-3],[8.4,22.78,3]],1,wire,1.5,.035);rail([[-12,19.48,-7],[-12,19.48,7]],1,wire,1.7,.035);
const M0=blk(-7.6,5.4,4.1,22.7,25,sup,.4,.8,.5,1.8),M1=blk(-6.8,4,3.3,25,33.4,sup,-1.4,5.4,1.5,1.5),M2=blk(-7.6,-1.8,1.7,33.4,40,sup,-.9,2.9,.75,.9);roof(M0,deck,.06,.15);
[1,-1].forEach(e=>SD.forEach(s=>hang(M1,s>0?'S':'P',-2.2+e*1.9,27.2,1.9,2.6,arr,.2)));hang(M1,'F',0,26.4,2.4,2.8,trim,.16);hang(M1,'F',0,26.55,2.1,2.5,arr,.24);hang(M1,'A',0,26.6,2.2,2.6,arr,.2);
SD.forEach(s=>{const f=s>0?'S':'P';[25.9,30.6,32.6].forEach(y=>hang(M1,f,-3,y,5.6,.07,seam,.16));hang(M1,f,-3.4,31,3.4,.5,tm,.18);hang(M2,f,-5.6,35.2,1.7,1.7,trim,.14);hang(M2,f,-5.6,35.35,1.4,1.4,arr,.2);[34.4,37.6,39].forEach(y=>hang(M2,f,-5.9,y,2.6,.06,seam,.14));[-5.4,2.8].forEach(x=>hang(M0,f,x,23.1,1.1,1.2,trim,.18));louv(M0,f,-1.2,23.2,2.6,1.3);yard(-6.2,33.6,0.01+4.4,.4);ball(.42,dome,-6.8,34.5,s*2.2);cy(.12,.16,.8,trim,-6.8,33.4,s*2.2,root,8);bar([-6.8,33.4,s*1.2],[-6.8,33.6,s*2.3],.08,trim)});
plate(M1.o(-8.4,-1.2,1.9),33.35,33.55,trim,root,0);bx(3.2,.16,2.4,trim,-7.1,39.95,0);cy(.5,.6,.4,trim,-7,40.1,0,root,16);cy(.48,.48,.9,dome,-7,40.4,0,root,16);ball(.48,dome,-7,41.3,0);cy(.04,.06,2.2,dkg,-8.2,40,0,root,6);bars(3,25.05,0,2.2,.5);door(M0,'A',0,22.8);ladder(-8,25,33,.2);
// ---------- midships: boat bays, wedge funnel, test-range domes ----------
const MB=flush(-35.4,-12.8,10.9,15.4,sup,0,0,1.0,0);plate(MB.o(-35.3,-12.9,0),15.38,15.5,deck,root,0);
const F0=blk(-30.6,-17.4,5.2,15.4,18,sup,.3,.8,.5,1.4),FN=blk(-29.6,-18.4,4.2,18,25,sup,-.6,3.4,1.5,1.3);roof(F0,deck,.06,.12);plate(FN.o(-28.8,-23,2.3),24.95,25.5,blk0,root,0);
SD.forEach(s=>{const f=s>0?'S':'P';[-24.2,-27.4].forEach(x=>{cy(.8,.86,.8,dkg,x,25.35,s*1.15,root,16);cy(.64,.64,.06,blk0,x,26.12,s*1.15,root,14)});hang(FN,f,-25.4,23.4,5.6,.5,tm,.18);louv(FN,f,-26.6,18.5,3.2,2);louv(FN,f,-22.4,18.5,2.6,1.8);louv(FN,f,-26,21.4,3.4,1.2);louv(F0,f,-21.4,15.8,3.6,1.5);door(F0,f,-28.4,15.55);
 [-18,-30].forEach(x=>{hang(MB,f,x,11.25,8,3.2,trim,.14);hang(MB,f,x,11.4,7.6,2.9,sup,.2);for(let i=1;i<10;i++)hang(MB,f,x,11.4+i*.29,7.6,.05,dkg,.26)});door(MB,f,-24,11.2);for(let i=0;i<4;i++)raft(-14.4-i*1.5+.2,15.5,s*7,white);rail([[-13,15.48,s*7.6],[-35.2,15.48,s*7.6]],1,wire,1.8,.035);unit(-33,15.5,s*4.4,1.8,1.1,1.6);vent(-33.4,15.5,s*6.4,1.2);bx(10,.05,.8,walk,-25,15.48,s*6.3)});
hang(FN,'A',0,23.4,2.6,.5,tm,.18);hang(FN,'F',0,18.6,3.4,2.2,trim,.14);louv(FN,'F',0,18.8,3,1.8);bx(1.8,.6,1.6,trim,-15.2,15.45,0);
// ---------- hangar ----------
const HG=flush(-52.4,-35.2,10.9,18.8,sup,.5,0,1.6,0,.4);plate(HG.o(-51.7,-35.3,0),18.78,18.9,deck,root,0);
SD.forEach(s=>{const f=s>0?'S':'P';[13.4,16].forEach(y=>hang(HG,f,-43.6,y,16,.07,seam,.16));range(-50.8,-36.6,2.6,x=>hang(HG,f,x,11.2,.06,6.8,seam,.16));[-37.4,-50.2].forEach(x=>door(HG,f,x,11.1));louv(HG,f,-44.4,13.7,3,1.6);louv(HG,f,-41,11.5,2,1.4);row(HG,f,-49.4,-38,4,16.8,.42,.42,gl,.16);
 rail([[-35.8,18.88,s*6.9],[-51.4,18.88,s*6.9]],1,wire,1.8,.035);unit(-47.6,18.88,s*4.6,1.4,.8,1.2);vent(-45.8,18.85,s*5.8,1.1);bx(9,.05,.8,walk,-41,18.88,s*6);radome(-38.6,18.85,s*4,s>0?1.45:1.0,.9);reel(-49.8,18.9,s*5.4)});
rail([[-51.5,18.88,-6.9],[-51.5,18.88,6.9]],1,wire,1.8,.035);bx(.5,.1,8.4,tm,-51,18.88,0);{const S=blk(-48.6,-44.4,2,18.8,20.2,sup,.1,.1,.15,.7);roof(S,walk,.06,.15);ciws(-46.5,20.26,0,PI)}
cy(.32,.42,5,sup,-41.6,18.8,0,root,14);bar([-41.6,23,-1.8],[-41.6,23,1.8],.07,trim);[-1.7,-.6,.6,1.7].forEach(z=>cy(.045,.045,1.5,dkg,-41.6,23,z,root,5));ball(.5,dome,-41.6,24.3,0);
hangar(HG,-1.3,11.15,7.2,5.4);door(HG,'A',4.2,11.15);door(HG,'A',-6.7,11.15);bx(2.2,1.5,1.9,sup,-51.4,17.3,4.6);bx(.12,.7,1.5,gl,-52.5,17.85,4.6);
SD.forEach(s=>rail(edge(-35,-13,5,.2,s),1.05,wire,1.8,.035));
const FY=fdeck(-75.1,-52.6,-64.4,5.2,'52');bx(4.2,.06,.12,white,-64.4,FY+.03,0);bx(.12,.06,4.2,white,-64.4,FY+.03,0);
bx(.2,2.4,3.4,trim,-75.35,6.4,0);bx(.26,2.1,3,dkg,-75.36,6.55,0);
dress(T1,-10,8,11.3,2.6);dress(HG,-51.4,-37,11.3,4.6);dress(F0,-29,-19,15.7,1.6);
} });
