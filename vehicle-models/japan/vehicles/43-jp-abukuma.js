registerVehicle({ id:'jp-abukuma', nation:'Japan', name:'Abukuma class', role:'Coastal destroyer escort', naval:true, draft:3.8,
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
// Abukuma class: 109 x 13.4 m. Domed 76 mm gun, lattice mast, an eight-cell rocket box between two separate funnels, two crossed Harpoon mounts, Phalanx on the quarterdeck, no flight deck.
const WL=3.8,DY=7.8,H={draft:WL,xs:y=>-54.4+Math.max(0,WL-y)*.8,xb:y=>y>WL?48+(y-WL)*.86:48-(WL-y)*.5,yd:s=>DY+(s>.5?2.9*Math.pow((s-.5)/.5,1.7):0),
 bw:s=>5.9*(s<.45?lerp(.84,1,Math.sin(s/.45*PI/2)):1-Math.pow((s-.45)/.55,1.9)),bd:s=>6.65*(s<.4?lerp(.9,1,s/.4):1-Math.pow((s-.4)/.6,2.9)),yk:s=>s<.34?2.2*Math.pow((.34-s)/.34,1.4):0};
hull({num:'236',nx:33.4,ny:5.5,nh:2.1,bul:.95,bs:.84,bulb:[44.6,1.75],tb:.36,ports:[-42,28,4.2],moor:[[42.6,44.2],[45.6,47.1],[-53.4,-51.8],[-50.6,-49]],anc:46.6,prop:[-46.4,1.6,2.6,1.4,-25],seam:5.4,st:5.5,
 bol:[48.6,42.4,29.8,-16.6],cap:43,brk:40.2,vent:[[30.6,3.4],[45,1.7]],rail:[[27.6,39.6],[-53.9,27]],fz:[29,48],lids:[[46.6,0],[30.4,0],[38.6,0]]});
// lattice mast: four legs from [x0,z0] half-widths to [x1,z1], leaning lx aft, n bays
const lattice=(x,z,y0,y1,a,b,n,r,lx=0)=>{const P=(i,j)=>{const t=1-Math.pow(1-i/n,1.15),k=lerp(a[0],b[0],t),q=lerp(a[1],b[1],t);return[x-lx*t+(j==0||j==3?k:-k),lerp(y0,y1,t),z+(j<2?q:-q)]};
 for(let j=0;j<4;j++)for(let i=0;i<n;i++){const k=(j+1)%4;bar(P(i,j),P(i+1,j),r,sup,root,6);bar(P(i+1,j),P(i+1,k),r*.62,trim);i%2?bar(P(i,j),P(i+1,k),r*.55,trim):bar(P(i,k),P(i+1,j),r*.55,trim)}return y=>x-lx*(y-y0)/(y1-y0)};
const plat=(x,y,hx,hz,h=.95)=>{bx(hx*2,.14,hz*2,trim,x,y,0);bx(hx*2-.2,.05,hz*2-.2,walk,x,y+.12,0);SD.forEach(s=>rail([[x-hx+.06,y+.1,s*(hz-.06)],[x+hx-.06,y+.1,s*(hz-.06)]],h,wire,1.1,.025));SD.forEach(k=>rail([[x+k*(hx-.06),y+.1,-hz+.06],[x+k*(hx-.06),y+.1,hz-.06]],h,wire,1.1,.025))};
// 76 mm compact gun under its round dome shield
const shield=paint(0x8b9398,{flatShading:false});const oto=(x,y)=>{cy(1.75,1.9,.45,dkg,x,y-.15,0,root,24);const n=++tn,t=N(group(x,y+.27,0),'turret_'+n);cy(1.5,1.56,.3,trim,0,-.05,0,t,24);
 add(new T.LatheGeometry([[1.5,.2],[1.53,.7],[1.45,1.18],[1.22,1.64],[.85,1.97],[.4,2.14],[0,2.18]].map(q=>new T.Vector2(...q)),28),shield,0,0,0,t);cy(1.545,1.545,.1,trim,0,.62,0,t,28);
 bx(.95,1.35,.62,trim,1.02,.35,0,t);bx(.12,1.05,.7,trim,-1.5,.3,0,t);bx(.8,.1,.62,tm,-.25,2.1,0,t);SD.forEach(s=>{bx(.5,.45,.12,trim,-.3,.4,s*1.47,t);bar([-1,1.86,s*.45],[.5,1.96,s*.5],.03,wire,t)});bx(.35,.25,.3,dkg,.5,1.98,-.5,t);
 const b=N(group(.95,1.12,0,t),'barrel_'+n);b.rotation.z=.08;bx(.95,.7,.42,dkg,.1,-.35,0,b);tube(.23,.19,1,trim,.5,0,0,b,14);tube(.115,.085,3.2,dkg,1.45,0,0,b,12);tube(.13,.13,.35,dkg,4.5,0,0,b,12)};
oto(34.8,dk(34.8));
SD.forEach(s=>{walkway(28.6,32.4,s*4.4,1);const o=bx(3.4,.12,.34,tm,38,dk(38)-.02,s*3.4);o.rotation.z=.06;o.rotation.y=s*.3;locker(32.4,dk(32.4),s*2.6,1.2);reel(36.8,dk(36.8),s*3);reel(29,dk(29),s*3.2)});
// forward house, narrower boat deck behind it, bridge
const D1=blk(8,27,5.4,7.7,10.5,sup,0,1,.25,2.6),D0=blk(-8.4,8.3,3.9,7.7,10.4,sup,.2,0,.15),D2=blk(9.4,25.2,4.7,10.5,13.1,sup,.3,.7,.3,2),BR=blk(12,24.2,4.3,13.1,15.9,sup,.4,.3,.25,1.7);
[D1,D0,D2,BR].forEach(b=>roof(b,deck,.1,.2));
strip(BR,'F',-2.4,2.4,5,14.2,.95,trim);cornerGlass(BR,14.2,.95);SD.forEach(s=>strip(BR,s>0?'S':'P',15.2,21.6,6,14.2,.95,trim));bx(.6,.1,4.4,tm,23,16,0);bx(4,.1,.4,tm,14.6,15.99,0);door(BR,'A',1.6,13.2);louv(D2,'A',-1.6,10.8,1.8,1.6);
row(D2,'F',-1.8,1.8,3,12,.42,.42,gl,.14);row(D1,'F',-2,2,2,8.7,.9,1,trim,.16);hang(D2,'F',0,10.9,3.6,.07,seam,.14);
SD.forEach(s=>{const f=s>0?'S':'P';row(D2,f,11.6,22,8,12,.42,.42,gl,.14);row(D1,f,10,22.6,9,9.3,.42,.42,gl,.14);door(D1,f,12.6,7.95);door(D1,f,21,7.95);door(D2,f,17,10.65);louv(D1,f,16.8,8.2,2.2,1.4);louv(D2,f,20,10.8,1.8,1);range(9.4,23.4,2.4,x=>hang(D1,f,x,7.9,.05,2.5,seam,.12));range(11,22,2.4,x=>hang(D2,f,x,10.7,.05,2.3,seam,.12));
 wing(20.6,13.1,4.2,6.4,s,2.7);rail([[24.2,13.15,s*2.4],[22.4,13.15,s*4.1]],.95,wire,1.4,.03);rail([[19,13.15,s*4.25],[10,13.15,s*4.25]],.95,wire,1.5,.03);rail([[25.9,10.55,s*2.7],[24,10.55,s*4.9],[8.6,10.55,s*5]],.95,wire,1.6,.03);
 rail([[23.7,15.95,s*2.3],[22.2,15.95,s*3.8],[12.8,15.95,s*3.8]],.9,wire,1.5,.03);radome(18.4,15.9,s*3,.55,.5);cy(.2,.25,.65,trim,21.6,15.85,s*3.1,root,10);bx(.5,.5,.45,dkg,21.6,16.45,s*3.1);bar([13,15.9,s*3.6],[12,23.6,s*4.6],.04,dkg);
 cy(.3,.34,.55,trim,16.4,15.85,s*3.2,root,12);tube(.24,.24,.3,dkg,16.35,16.6,s*3.2);decoy(10.6,13.1,s*3.1,s*1.5);unit(12.9,10.55,s*4.6-s*.2,1,.7,.5);for(let i=0;i<2;i++)raft(22-i*1.5,10.55,s*4.75-s*.05+s*.1,white)});
rail([[25.9,10.55,-2.7],[25.9,10.55,2.7]],.95,wire,1.4,.03);rail([[23.7,15.95,-2.3],[23.7,15.95,2.3]],.9,wire,1.3,.03);
// gun director: egg-shaped radome on a stepped drum, lookout sight ahead
cy(1.35,1.55,.9,sup,19,15.85,0,root,20);cy(1.15,1.2,.6,trim,19,16.7,0,root,20);{const n=N(group(19,17.25,0),'radar_'+(++rn));cy(1.1,1.15,.3,dkg,0,0,0,n,20);bx(1.4,.5,.5,trim,-.2,.2,1.05,n);bx(.9,.55,.45,trim,0,.2,-1.05,n);ball(1.12,dome,.05,1.25,0,n,1.12);cy(1.13,1.13,.08,trim,.05,1.2,0,n,24)}
bars(22.2,15.95,0,1.9,.5);
// lattice mast with the big mesh air-search antenna in front
const mx=lattice(13.6,0,15.9,29.6,[1.7,1.5],[.55,.5],9,.13,.6);bx(3.9,.2,3.4,trim,13.6,15.85,0);
plat(14.6,21,1.9,1.7);plat(14,25,1.9,1.35);plat(13,29.4,.95,.95);ladder(12.9,16,29.4,.2);
{cy(.45,.55,.5,dkg,15.4,25.1,0,root,14);const r=N(group(15.4,25.55,0),'radar_'+(++rn));r.rotation.y=.45;cy(.35,.35,.35,trim,0,0,0,r,14);const q=group(0,.35,0,r);q.rotation.z=.1;const X=i=>.62-.5*(1-Math.pow(i/3,2)),Zz=i=>i*.86;for(let j=0;j<6;j++)for(let i=-3;i<3;i++)bar([X(i),j*.32,Zz(i)],[X(i+1),j*.32,Zz(i+1)],.03,trim,q,4);for(let i=-3;i<=3;i++)bar([X(i),0,Zz(i)],[X(i),1.6,Zz(i)],.045,trim,q,4);for(const e of[-1,1])for(const h of[.1,1.5])bar([-.25,.8,0],[X(2),h,e*Zz(2)],.04,trim,q,4);bx(.3,1.7,.4,trim,-.1,-.1,0,q);bar([0,.1,0],[1.35,.5,0],.045,trim,q);bx(.25,.3,.9,dkg,1.3,.35,0,q)}
{cy(.3,.36,.35,dkg,15.7,21.1,0,root,12);const r=N(group(15.7,21.42,0),'radar_'+(++rn));r.rotation.y=-.4;bx(.4,.25,.5,trim,0,-.02,0,r);bx(.22,.6,2.6,dome,.08,.2,0,r);bx(.26,.08,2.66,trim,.08,.46,0,r)}
yard(13.4,23.4,3.9,.35);yard(13.1,27.4,3,.35);cy(.05,.08,4.2,dkg,13,29.5,0,root,6);cy(.38,.44,.8,dome,13.3,29.5,.0,root,16);bar([13,32.4,-.8],[13,32.4,.8],.04,dkg);SD.forEach(s=>{ball(.36,dome,13.1,21.55,s*1.35);cy(.15,.2,.25,trim,13.1,21.1,s*1.35,root,8);bx(.6,.7,.4,trim,13.6,18.6,s*1.4);bx(.5,.5,.1,arr,13.6,18.7,s*1.6)});
// two separate funnels with dark caps
const funnel=(x0,x1,y0,h,w)=>{const F=blk(x0,x1,w,y0,h,sup,.9,1.1,.55,.9),c=(x0+x1)/2-.1;plate(F.o(x0+1,x1-1.2,w-.65),h-.05,h+.42,blk0,root,0);bx(x1-x0+1,.5,w*2+1,trim,(x0+x1)/2,y0-.05,0);
 [-1.05,1.05].forEach(u=>{cy(.72,.76,.75,dkg,c+u,h+.3,0,root,20);cy(.56,.56,.06,blk0,c+u,h+1.02,0,root,20)});SD.forEach(s=>{const f=s>0?'S':'P';cy(.34,.36,.6,dkg,c+.1,h+.3,s*(w-1.25),root,12);hang(F,f,c,h-1.25,x1-x0-2.6,.4,tm,.15);louv(F,f,c-1.4,y0+.8,1.9,2);louv(F,f,c+1.2,y0+.8,1.9,2);hang(F,f,c,y0+3.35,x1-x0-1.6,.07,seam,.14);range(x0+1.4,x1-1.5,1.5,x=>bar([x,y0+.4,s*F.Z(y0+.4)],[c+(x-c)*.8,h-.1,s*F.Z(h-.1)],.03,seam));hang(F,'A',s*.9,y0+1,.7,1.2,trim,.14)});
 [1,-1].forEach(f=>SD.forEach(s=>bx(.17,.4,1.2,tm,0,-.2,0,wallAt(F,f,s,h-1.05))));hang(F,'A',0,h-1.25,2*w-2.4,.4,tm,.15);hang(F,'F',0,h-1.25,2*w-2.4,.4,tm,.15);ladder(x0+.35,y0+.4,h-.4,0)};
funnel(-6.8,2.2,10.4,17.6,2.7);
SD.forEach(s=>{const f=s>0?'S':'P';[-6.6,5.8].forEach(x=>door(D0,f,x,7.9));louv(D0,f,-3.2,8.4,2.4,1.4);row(D0,f,2.4,3.6,2,9.4,.4,.4,gl,.14);rail([[8,10.45,s*3.6],[-8,10.45,s*3.6]],.95,wire,1.6,.03);
 {const g=rhib(-.6,7.95,s*5.45);g.scale.set(.88,.88,.88);g.traverse(o=>{if(o.material===lid)o.material=dome})}[-3,1.6].forEach(x=>{cy(.13,.18,2.9,sup,x,7.7,s*4.2,root,10);bar([x,10.4,s*4.2],[x,10.9,s*5.5],.1,sup);bar([x,10.85,s*5.45],[x,8.9,s*5.45],.02,dkg)});vent(4.6,10.45,s*2.9,.9);vent(-7.6,10.45,s*3,.8);for(let i=0;i<2;i++)raft(6.6-i*1.45,10.45,s*3.1+s*.05-(i?0:0),white)});
rail([[-8,10.45,-3.6],[-8,10.45,3.6]],.95,wire,1.4,.03);bx(1.2,.8,1.4,trim,4.4,10.4,0);louv(D0,'A',0,8.2,2.4,1.5);
// eight-cell anti-submarine rocket launcher
const PB=blk(-16.4,-8.7,3.3,7.7,8.7,sup,.2,.1,.15,1);roof(PB,walk,.06,.15);
{const x=-12.5,y=8.75;cy(1.7,1.85,.45,trim,x,y-.05,0,root,24);const n=++tn,t=N(group(x,y+.38,0),'turret_'+n);cy(1.5,1.6,.3,dkg,0,-.02,0,t,24);bx(2.2,.45,3.1,trim,-.2,.25,0,t);SD.forEach(s=>frustum([[-1,s*1.75-.18],[.8,s*1.75-.18],[.8,s*1.75+.18],[-1,s*1.75+.18]],[[-.45,s*1.75-.18],[.35,s*1.75-.18],[.35,s*1.75+.18],[-.45,s*1.75+.18]],.3,2.2,sup,t));
 const b=N(group(0,1.95,0,t),'barrel_'+n);b.rotation.z=.05;bx(4.4,.2,3.05,trim,0,-.1,0,b);for(let i=0;i<4;i++){const z=(i-1.5)*.79;bx(5,1.72,.7,sup,0,-.86,z,b);[-1.9,-.65,.65,1.9].forEach(u=>bx(.12,1.8,.76,trim,u,-.9,z,b));for(const h of[-.8,.06]){bx(.1,.72,.6,dome,2.5,h,z,b);bx(.08,.1,.3,dkg,2.56,h+.3,z,b);bx(.1,.72,.6,dkg,-2.5,h,z,b)}bx(3.6,.05,.28,i%3?lid:tm,0,.86,z,b)}
 [-1.2,1.2].forEach(u=>bar([u,.9,-1.5],[u,.9,1.5],.04,wire,b))}
SD.forEach(s=>{torp(-12.6,7.82,s*5.1,s);locker(-15.6,7.82,s*4.1,1.2);rail([[-9,8.75,s*3],[-16,8.75,s*3]],.9,wire,1.6,.03)});
// after house: second funnel, short pole mast with intercept aerials
const D3=blk(-34.4,-17,4.6,7.7,10.5,sup,.3,.2,.25,.8);roof(D3,deck,.1,.2);funnel(-26.8,-18.6,10.5,16.8,2.5);
SD.forEach(s=>{const f=s>0?'S':'P';[-18.4,-25,-32.8].forEach(x=>door(D3,f,x,7.95));louv(D3,f,-21.6,8.3,2.6,1.4);louv(D3,f,-29,8.3,2,1.4);row(D3,f,-31.4,-26.6,2,9.4,.4,.4,gl,.14);rail([[-17.6,10.55,s*4.1],[-33.8,10.55,s*4.1]],.95,wire,1.6,.03);range(-33.4,-18,2.4,x=>hang(D3,f,x,7.9,.05,2.5,seam,.12));
 for(let i=0;i<4;i++)raft(-19.4-i*1.5,10.55,s*3.65,white);vent(-28,10.55,s*2.9,1);radome(-33,10.5,s*3,.5,.5);unit(-31,10.55,s*2.7,1.3,.8,1)});
rail([[-33.9,10.55,-4.1],[-33.9,10.55,4.1]],.95,wire,1.5,.03);door(D3,'A',-2.4,7.95);louv(D3,'A',1.6,8.3,2.2,1.4);bx(.45,.1,6,tm,-33.3,10.58,0);
lattice(-29.8,0,10.5,18.4,[.85,.75],[.35,.3],6,.09,0);plat(-29.8,18.3,.8,.8,.8);cy(.32,.38,1.1,dome,-29.8,18.4,0,root,16);cy(.04,.06,3,dkg,-29.8,19.4,0,root,6);yard(-29.8,16.9,2.4,.3);SD.forEach(s=>{bx(.5,.6,.5,trim,-29.8,14.4,s*.75);bx(.4,.45,.1,arr,-29.8,14.48,s*1.02)});
// Harpoon canisters, two mounts of four, crossed
const harp=(x,y,d,z)=>{const g=group(x,y,z);g.rotation.y=-d*PI/2;[-1.2,1.1].forEach(u=>{const h=u>0?1.95:.95;SD.forEach(s=>{bx(.16,h,.16,trim,u,-.05,s*.72,g);bar([u-.6,0,s*.72],[u,h-.1,s*.72],.05,trim,g)});bx(.22,.2,1.7,trim,u,h-.1,0,g)});bx(2.9,.1,1.7,dkg,0,-.04,0,g);
 const q=group(0,1.95,0,g);q.rotation.z=.42;for(let j=0;j<2;j++)for(const e of[-.42,.42]){const yy=j*.8;tube(.33,.33,4.5,can,-2.25,yy,e,q,18);[-2.05,-1,0,1,2.05].forEach(u=>tube(.37,.37,.1,trim,u-.05,yy,e,q,18));tube(.36,.36,.08,white,2.2,yy,e,q,18);tube(.36,.36,.08,dkg,-2.28,yy,e,q,18)}[-1.2,1.1].forEach(u=>bx(.12,1.75,1.7,trim,u,-.45,0,q))};
harp(-37,7.82,1,-.5);harp(-40.6,7.82,-1,.5);
// quarterdeck: Phalanx on its own drum house, stores circle, moorings
const CB=blk(-48.4,-44.2,2.1,7.7,9.6,sup,.2,.2,.15,.8);roof(CB,walk,.06,.15);ciws(-46.3,9.68,0,PI);rail([[-44.5,9.65,-1.6],[-44.5,9.65,1.6]],.9,wire,1.2,.03);
SD.forEach(s=>{door(CB,s>0?'S':'P',-45.4,7.8);walkway(-43.4,-35.4,s*4.7,.9);for(const d of[0,.85])cy(.18,.22,.6,steel,-51.6+d,7.75,s*4.6,root,8);cy(.45,.5,.6,trim,-50.4,7.75,s*2.6,root,12);cy(.6,.6,.14,steel,-50.4,8.3,s*2.6,root,12);reel(-43,7.82,s*3.2);locker(-49.2,7.82,s*4.5,1.4);bx(3.2,.1,.4,tm,-41.4,7.8,s*5.3);bx(.5,.16,.22,steel,-53.4,7.77,s*4.4);vent(-42.6,7.82,s*5.1,.9)});
rail([[-54.1,7.8,-5.6],[-54.1,7.8,5.6]],1,wire,1.8,.035);[[-51.8,0],[-43,0]].forEach(q=>{bx(1.2,.3,1.2,trim,q[0],7.74,q[1]);bx(.92,.1,.92,dkg,q[0],8.02,q[1])});range(-52,-35.6,3.3,x=>bx(.06,.05,11,seam,x,7.79,0));cy(.05,.07,2.4,wire,-54,7.75,0,root,5);
[[-38.6,3.6,3,1.2],[-49.8,-1,3.4,1.6],[-14.8,-4.9,2.4,1]].forEach(q=>bx(q[2],.03,q[3],grime,q[0],7.83,q[1]));
dress(D1,9,22.6,8.2,2);dress(D2,10.4,22.4,10.8,2);dress(D0,-7,7,8,2.1);dress(D3,-33.6,-17.8,8,2.2);dress(BR,13,15,13.3,2);
SD.forEach(s=>{for(let x=-52;x<27;x+=4.4)bx(.5,.16,.22,steel,x,dk(x)-.03,s*(zAt(x,dk(x))-.45));ladder(-8.8,7.75,10.4,s*2.4);ladder(-34.8,7.75,10.5,s*3.2);ladder(9.1,10.5,13.1,s*2.6);ladder(-17+.35,7.75,10.5,s*2.6)});
} });
