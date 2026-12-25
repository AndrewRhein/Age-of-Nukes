// Richelieu, 35,000-ton battleship as if kept in service and refitted. 1 unit = 1 m: 247.9 m long, 33 m beam.
// Both quadruple 380 mm turrets forward, tall tower, raked funnel growing out of the after mast, 152 mm turrets and flight deck aft.
registerVehicle({ id:'fr-richelieu', nation:'France', name:'Richelieu', role:'Battleship with eight 380 mm guns, refitted with modern radar and missiles', naval:true, draft:9.6,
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
const row=F((b,f,u0,u1,n,y,w,h,m,t)=>{for(let i=0;i<n;i++)hang(b,f,n>1?lerp(u0,u1,i/(n-1)):u0,y,w,h,m,t)});
// weathering and fine structure
let sd0=11;const R=()=>(sd0=sd0*16807%2147483647)/2147483647;
const rust=M(0x6b4630,{transparent:true,opacity:.22,depthWrite:false}),grime=M(0x2e3230,{transparent:true,opacity:.22,depthWrite:false});
const streaks=F((x0,x1,st,top,lo,o)=>SD.forEach(sd=>range(x0,x1,st,x=>{x+=R()*st*.7;const y=dk(x)-top-R()*.8,L=(y-lo)*(.25+R()*.6);patch(x,x+.1+R()*.22,y-L,y,R()<.6?rust:grime,sd,o)})));
const strip=F((b,f,u0,u1,n,y,h,fr)=>{const L=u1-u0;hang(b,f,(u0+u1)/2,y,L,h,gl,.16);for(let i=0;i<=n;i++)hang(b,f,u0+L*i/n,y-.05,.12,h+.1,fr,.24);[y-.1,y+h].forEach(q=>hang(b,f,(u0+u1)/2,q,L+.12,.1,fr,.28))});
const door=F((b,f,u,y)=>{hang(b,f,u,y,.95,1.95,trim,.14);hang(b,f,u,y+.12,.75,1.7,sup,.2);hang(b,f,u+.25,y+.9,.1,.25,steel,.28)});
const louv=F((b,f,u,y,w,h)=>{hang(b,f,u,y,w,h,dkg,.16);const n=Math.round(h/.28);for(let i=0;i<n;i++)hang(b,f,u,y+.06+i*h/n,w-.1,.09,trim,.26)});
const vent=F((x,y,z,k=1)=>{cy(.22*k,.26*k,.7*k,sup,x,y-.05,z,root,8);cy(.4*k,.36*k,.22*k,trim,x,y+.62*k,z,root,8)});
const ladder=F((x,y0,y1,z,ax)=>{for(const d of[-.25,.25])bar(ax?[x+d,y0,z]:[x,y0,z+d],ax?[x+d,y1,z]:[x,y1,z+d],.035,wire,root,4);for(let y=y0+.3;y<y1;y+=.45)ax?bx(.5,.05,.05,wire,x,y,z):bx(.05,.05,.5,wire,x,y,z)});
const seams=F((xs,rows,o)=>SD.forEach(sd=>{xs.forEach(x=>patch(x-.03,x+.03,H.draft+.6,q=>dk(q)-.05,seam,sd,o));rows.forEach(t=>patch(H.xs(9)+.6,H.xb(H.draft)-3,q=>lerp(H.draft+.6,dk(q),t),q=>lerp(H.draft+.6,dk(q),t)+.05,seam,sd,o,36))}));
const raft=F((x,y,z,m)=>{tube(.32,.32,1.25,m,x-.62,y+.42,z,root,8);for(const d of[-.38,.38]){bx(.09,.68,.68,trim,x+d,y+.08,z);bx(.09,.2,.8,dkg,x+d,y-.03,z)}});
// Marine nationale: light cool grey sides and houses, dark grey weather decks, black boot-top
const hullM=paint(0x8b9599),sup=paint(0x949da1),deck=paint(0x3a4246),fd=paint(0x2f3538),low=paint(0x5c2a24),trim=paint(0x747e83),dkg=paint(0x434b50),lid=paint(0x646e73),can=paint(0x868f93),
 white=M(0xcfd1cd),blk0=M(0x1d2022),wire=M(0x7d878c),seam=M(0x79838a),gl=mats.glass,arr=M(0x3f484d),dome=M(0xb4b9b7,{flatShading:false}),steel=mats.steel,bul=paint(0x8b9599,{side:T.DoubleSide}),net=M(0x4a5358,{side:T.DoubleSide});
let tn=0,rn=0;
// fittings on the bevelled corners of a block; f 1 front, -1 rear
const wallAt=(b,f,s,y)=>{const n=b.ch,g=group(f>0?b.F(y)-n*.425:b.A(y)+n*.425,y,s*(b.Z(y,f>0?b.x1:b.x0)-n/2));g.rotation.y=f>0?-s*.705:-s*(PI-.705);const q=group(0,0,0,g);q.rotation.z=Math.atan(((f>0?b.b:b.a)*.65+b.c*.76)/(b.y1-b.y0));return q};
const cornerGlass=F((b,y,h)=>SD.forEach(s=>{const q=wallAt(b,1,s,y+h/2),w=b.ch*1.31;bx(.16,h,w,gl,0,-h/2,0,q);const n=Math.round(w/1);for(let i=0;i<=n;i++)bx(.24,h+.1,.12,trim,0,-h/2-.05,-w/2+w*i/n,q);[-h/2-.1,h/2].forEach(e=>bx(.28,.1,w+.12,trim,0,e,0,q))}));
const yard=F((x,y,L,dy)=>SD.forEach(s=>{bar([x,y,s*.3],[x,y+dy,s*L],.09,trim);[.42,.7,.98].forEach((k,i)=>{cy(.045,.045,1.1+.25*i,dkg,x,y+dy*k-.02,s*L*k,root,5);bx(.24,.32,.24,trim,x,y+dy*k-.36,s*L*k)})}));
// pipes, lamps, hose boxes and junction boxes along a wall
const dress=F((b,u0,u1,y,H1)=>['S','P'].forEach(f=>range(u0,u1,1.25,x=>{const u=x+(R()-.5)*.6,k=R();if((b.used||[]).some(q=>q[0]==f&&u>q[1]-.5&&u<q[2]+.4&&q[3]<y+H1&&q[4]>y)||R()<.2)return;if(k<.3){hang(b,f,u,y+.7,.5,.65,trim,.3);hang(b,f,u,y+.8,.36,.44,dkg,.36)}else if(k<.62){hang(b,f,u,y+.1,.08,H1,trim,.2);hang(b,f,u+.16,y+.1,.05,H1*.8,seam,.18);hang(b,f,u+.08,y+H1*.55,.4,.1,trim,.26)}else if(k<.85){hang(b,f,u,y+H1*.8,.22,.16,white,.36);hang(b,f,u,y+H1*.8+.16,.34,.06,dkg,.44)}else{hang(b,f,u,y+.35,.8,.3,trim,.4);hang(b,f,u,y+.65,.9,.05,dkg,.46)}})));
const locker=F((x,y,z,w=1.4)=>{bx(w,.6,.55,trim,x,y-.03,z);bx(w+.08,.07,.63,sup,x,y+.55,z);bx(.1,.12,.66,dkg,x,y+.35,z)});
const reel=F((x,y,z)=>{for(const d of[-.4,.4])bx(.62,.72,.06,trim,x,y-.03,z+d);const o=cy(.26,.26,.8,dkg,x,0,z,root,12);o.rotation.x=PI/2;o.position.y=y+.4});
const radome=F((x,y,z,r,h)=>{cy(r*.72,r*.86,h,sup,x,y-.05,z,root,18);cy(r*.92,r*.8,.22,trim,x,y+h-.1,z,root,18);ball(r,dome,x,y+h+r*.72,z)});
const decoy=F((x,y,z,ry)=>{const q=group(x,y,z);q.rotation.y=ry;bx(1.5,.35,1.7,trim,0,-.03,0,q);for(let i=0;i<4;i++)for(let j=0;j<4;j++)cy(.12,.12,1.2,dkg,-.5+i*.36,.24,-.55+j*.36,q,8).rotation.z=-.45});
const bars=F((x,y,z,L,ry)=>{cy(.2,.3,.6,dkg,x,y-.05,z,root,10);const r=N(group(x,y+.52,z),'radar_'+(++rn));r.rotation.y=ry;bx(.45,.3,.5,trim,0,-.02,0,r);bx(.24,.3,L,white,0,.26,0,r)});
// complete hull: plating, boot topping, team line, scuttles, numbers, moorings, running gear
const hull=o=>{const wl=H.draft,n=72,SX=H.xs(H.yd(0)),BX=H.xb(wl);
 skin(H.yk,()=>wl-.5,low,8,0,1,n,1.8);skin(()=>wl-.5,()=>wl+.7,blk0,1,0,1,n);skin(()=>wl+.7,H.yd,hullM,5,0,1,n);deckCap(deck,n);skin(H.yd,s=>H.yd(s)+o.bul*clamp((s-o.bs)/.02),bul,1,o.bs,1,18);
 {const b=add(new T.SphereGeometry(o.bulb[1],16,12),low,o.bulb[0],o.bulb[1]+.02,0);b.scale.x=o.bulb[2]}
 const xs=[];range(SX+5,BX-6,o.seam||7,x=>xs.push(x));seams(xs,[.36,.68],.05);streaks(SX+2,BX-10,o.st||8,1.4,wl+.9,.09);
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
  fuse(()=>{const x=o.cap,y=dk(x);bx(1.9,.3,1.8,dkg,x,y-.05,sd*1.7);cy(.6*o.ck,.7*o.ck,.9,trim,x,y+.1,sd*1.7,root,12);cy(.86*o.ck,.86*o.ck,.2,steel,x,y+.95,sd*1.7,root,12);bx(1.6,.9,.8,trim,x-2,y-.05,sd*1.7);
   for(let i=0;i<13;i++){const u=x+.9+i*(o.ck<.7?.5:.62);bx(.5,.16,i%2?.34:.16,dkg,u,dk(u)-.03,sd*Math.min(1.7-i*.03,zAt(u,dk(u))-.55))}{const u=x+(o.ck<.7?7.4:8.8);cy(.42*o.ck,.55*o.ck,.35,dkg,u,dk(u)-.05,sd*Math.min(1.3,zAt(u,dk(u))-.6),root,10)}});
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
const box2=F((x,y,z,w,h,d,ry=0)=>{const g=group(x,y,z);g.rotation.y=ry;bx(w,h,d,sup,0,-.05,0,g);bx(w+.1,.09,d+.1,trim,0,h-.05,0,g);bx(w*.5,h*.5,.06,dkg,0,h*.25,d/2,g);bx(w*.5,h*.5,.06,dkg,0,h*.25,-d/2,g)});
// small real clutter strewn over a deck: vents, lockers, hatches, reels, boxes, pipe runs; keep[] holds circles left clear
let sd1=77;const R1=()=>(sd1=sd1*48271%2147483647)/2147483647;
const clutter=(x0,x1,z0,z1,y,n,keep=[])=>{const Y=fy(y),K2=keep.map(k=>k.slice());for(let i=0,t=0;i<n&&t<n*14;t++){const x=lerp(x0,x1,R1());let z=lerp(z0,z1,R1());if(typeof y=='function'){const e=zAt(x,Y(x))-1.6;z=Math.max(-e,Math.min(e,z))}if(K2.some(k=>Math.hypot(k[0]-x,k[1]-z)<k[2]+.9))continue;K2.push([x,z,.8]);const k=R1(),h=Y(x);i++;
 if(k<.22)vent(x,h,z,.8+R1()*.6);else if(k<.42)locker(x,h,z,.9+R1()*.8);else if(k<.6)hatch(x,h,z,.9+R1()*.4);else if(k<.7)reel(x,h,z);else if(k<.86)box2(x,h,z,.7+R1()*.9,.6+R1()*.7,.6+R1()*.6);else{cy(.16,.2,.7,trim,x,h-.05,z,root,8);cy(.12,.12,.5,dkg,x+.5,h-.05,z,root,8);bx(.9,.06,.06,trim,x+.2,h+.3,z)}}};
const face=F((q,w,h)=>{bx(.3,h+.6,w+.6,trim,.02,-h/2-.3,0,q);bx(.3,h,w,arr,.12,-h/2,0,q);for(let i=-2;i<=2;i++)bx(.3,h,.06,trim,.15,-h/2,i*w/5,q);for(let i=1;i<5;i++)bx(.3,.06,w,trim,.15,-h/2+i*h/5,0,q)});
const wing=F((x,y,z0,z1,s,w)=>{const c=(z0+z1)/2,d=z1-z0;bx(w,.18,d,sup,x,y,s*c);bx(w,1.05,.1,sup,x,y+.15,s*(z1-.05));SD.forEach(k=>bx(.1,1.05,d,sup,x+k*(w/2-.05),y+.15,s*c));SD.forEach(k=>bar([x+k*w*.35,y+.05,s*(z1-.4)],[x+k*w*.35,y-1.5,s*(z0-.1)],.08,sup));cy(.15,.19,1,dkg,x+w*.25,y+.12,s*(z1-.55),root,6);bx(.42,.38,.42,trim,x+w*.25,y+1.1,s*(z1-.55))});
// lattice mast: four legs, braced faces, one mesh
const lattice=F((x,y0,y1,a,b,n,r=.13)=>{const C=[[1,1],[1,-1],[-1,-1],[-1,1]],at=(k,f)=>[x+C[k%4][0]*lerp(a,b,f),lerp(y0,y1,f),C[k%4][1]*lerp(a,b,f)];for(let k=0;k<4;k++){bar(at(k,0),at(k,1),r*1.5,sup);for(let i=0;i<n;i++){bar(at(k,(i+1)/n),at(k+1,(i+1)/n),r*.8,sup);bar(at(k+(i%2),i/n),at(k+1-(i%2),(i+1)/n),r*.7,sup)}}});
// covered ship's boat on chocks under its davits; s = side
const boat=(x,y,z,s,L=9)=>{fuse(()=>{const g=group(x,y+.75,z),k=L/9;loft([[-4.4*k,.35,1.35,1],[-3*k,.05,1.4,1.35],[1.6*k,0,1.45,1.35],[3.4*k,.25,1.6,.9],[4.5*k,.8,1.75,.12]],can,g,.3);loft([[-2.9*k,1.35,2.1,.95],[.9*k,1.35,2.25,1],[1.9*k,1.4,1.75,.8]],dome,g,.3);bx(2.6*k,.32,2.04,gl,-.7*k,1.72,0,g);bx(1.1*k,.1,1.6,dkg,-3.6*k,1.38,0,g);SD.forEach(q=>bx(7.6*k,.12,.1,dkg,-.6*k,1.25,q*1.36,g));
  [-2.4,2].forEach(u=>{bx(.35,.9,2.2,trim,x+u*k,y-.05,z);const i=z-s*2,o=z+s*.2;bar([x+u*k,y-.05,i],[x+u*k,y+3.6,i],.17,trim,root,6);bar([x+u*k,y+3.6,i],[x+u*k,y+4.1,o],.15,trim,root,6);bar([x+u*k,y+4.1,o],[x+u*k,y+2.4,o],.03,dkg);bx(.3,.35,.3,dkg,x+u*k,y+3.8,o)})},root)};
const crane=(x,y,z,ry,L)=>fuse(()=>{cy(.75,.95,1.9,sup,x,y-.05,z,root,14);const g=group(x,y+1.8,z);g.rotation.y=ry;cy(.85,.85,.35,dkg,0,0,0,g,14);bx(1.9,1.5,1.7,sup,-.3,.3,0,g);bx(.08,.7,1.2,gl,.68,.85,0,g);SD.forEach(s=>{bar([.4,.8,s*.45],[L,1.1,s*.16],.13,sup,g,4);bar([.4,1.6,s*.4],[L*.7,1.6,s*.16],.08,sup,g,4)});for(let i=1;i<9;i++){const u=lerp(.6,L*.94,i/9);bar([u,.85+u*.02,.4-u/L*.25],[u+L/11,.85+u*.02,-.4+u/L*.25],.05,sup,g,4);bar([u,.9,0],[Math.min(u+L/18,L*.7),1.6,0],.05,sup,g,4)}bx(.6,.6,.5,dkg,L,.75,0,g)},root);
// dish or drum directors: gunfire control and close-in
const dish=(x,y,z,ry,k=1)=>{cy(.5*k,.68*k,1*k,sup,x,y-.05,z,root,14);const g=N(group(x,y+1.6*k,z),'radar_'+(++rn));g.rotation.y=ry;g.scale.set(k,k,k);fuse(()=>{bx(.9,.28,1.7,trim,-.1,-.75,0,g);SD.forEach(s=>bx(.6,1.3,.2,trim,-.1,-.6,s*.88,g));bx(1,1.1,1.2,sup,-.35,-.5,0,g);tube(.55,1,.45,sup,.1,.05,0,g,18);tube(1,1,.08,dome,.52,.05,0,g,18);tube(.1,.06,.7,dkg,.55,.05,0,g,6);bx(.5,.4,.45,dkg,-.3,.65,.2,g)},g)};
const tilt=(x,y,z,ry,k=1)=>{cy(.45*k,.6*k,.9*k,sup,x,y-.05,z,root,12);const g=N(group(x,y+1.4*k,z),'radar_'+(++rn));g.rotation.y=ry;g.scale.set(k,k,k);fuse(()=>{bx(.8,.22,1.2,trim,-.1,-.62,0,g);tube(.62,.68,.9,sup,-.55,0,0,g,16);const b=ball(.63,dome,.35,0,0,g);b.scale.x=.5;SD.forEach(s=>bx(.45,.9,.14,trim,-.1,-.5,s*.7,g));tube(.2,.2,.7,dome,-.2,.75,0,g,10)},g)};
// row of bell-shaped emission sensors on a mast flank
const bells=F((x,y,z,n,p,s,r=.42)=>{bx(n*p+.3,.16,1.2,trim,x,y,z-s*.3);for(let i=0;i<n;i++){const u=x+(i-(n-1)/2)*p;cy(r*.8,r,.5,sup,u,y+.12,z,root,10);ball(r,dome,u,y+.72,z)}for(let i=0;i<n;i+=2)bar([x+(i-(n-1)/2)*p,y,z],[x+(i-(n-1)/2)*p,y-1.1,z-s*.75],.07,trim)});
const whip=(x,y,z,h,a=0,b=0)=>{cy(.2,.26,.6,trim,x,y-.05,z,root,8);bar([x,y+.4,z],[x+a,y+h,z+b],.05,dkg)};
const light=F((x,y,z,s=1)=>{cy(.12,.16,.9,trim,x,y-.05,z,root,8);const o=cy(.34,.34,.5,trim,x+.1,0,z,root,12);o.rotation.x=PI/2;o.position.y=y+1.1;const g=cy(.28,.28,.04,gl,x+.1,0,z+s*.27,root,12);g.rotation.x=PI/2;g.position.y=y+1.1});
// flight deck with folding nets and markings
const fdeck=(x0,x1,cx,cr,y0,nk)=>{const FY=y0+.14,w0=zAt(x0+.3,y0),w1=zAt(x1,y0),e=x1-x0;fuse(()=>{SD.forEach(s=>range(x0+1.7,x1-2,2.45,x=>{const e=zAt(x,y0),o=bx(2.3,.06,1.1*nk,dkg,x,y0-.2,s*(e+.42*nk));o.rotation.x=-s*.2;for(const u of[-1.15,1.15])bar([x+u,y0-.35,s*(zAt(x+u,y0)-.1)],[x+u,y0+.04,s*(e+nk)],.05,wire,root,4);bar([x-1.2,y0+.04,s*(e+nk)],[x+1.2,y0+.04,s*(e+nk)],.05,wire,root,4)}));range(-w0+1,w0-1,2.4,z=>{const o=bx(1.1*nk,.06,2.2,dkg,x0-.42*nk,y0-.2,z);o.rotation.z=-.2;bar([x0-.95*nk,y0-.02,z-1.1],[x0-.95*nk,y0-.02,z+1.1],.05,wire,root,4)})});
 plate([[x0+.2,-w0+.3],[x1,-w1+.3],[x1,w1-.3],[x0+.2,w0-.3]],y0-.02,FY,fd,root,0);ring(cr-.42,cr,tm,cx,FY+.13,0,root,48);ring(cr*.62,cr*.62+.34,white,cx,FY+.12,0,root,48);
 fuse(()=>{const z=Math.min(w0,w1)-1;SD.forEach(s=>{bx(e-1.4,.1,.2,white,(x0+x1)/2,FY-.02,s*z);for(let x=x0+1.8;x<x1-1;x+=3.6)cy(.12,.15,.18,trim,x,FY-.04,s*(z+.42),root,8);bx(e*.34,.1,.18,white,x1-e*.22,FY-.02,s*z*.6).rotation.y=s*.3});bx(e-1.4,.1,.18,white,(x0+x1)/2,FY-.02,0);for(const x of[x0+1.5,cx+cr+.7])bx(.22,.1,z*2,white,x,FY-.02,0);range(x0+3.2,x1-1,4.6,x=>bx(.06,.05,w0*2-1.2,dkg,x,FY-.01,0));range(x0+4.4,x1-2.2,2.3,x=>{for(let z=-3;z<=3;z++)bx(.26,.05,.26,steel,x,FY-.01,z*w0*.27+.3)});[[.7,3,3.4,1.1],[.35,-2.6,2.4,1.8],[.55,3,2.6,.9]].forEach(q=>bx(q[2],.03,q[3],grime,x0+e*q[0],FY+.01,q[1]))});return FY};
// a block's walls dressed: scuttles, doors, belt line, vertical seams
const walls=(b,x0,x1,o={})=>{const h=b.y1-b.y0;['S','P'].forEach(f=>{const s=f=='S'?1:-1;fuse(()=>{if(o.ports)o.ports.forEach(y=>row(b,f,x0+1,x1-1,Math.round((x1-x0)/(o.st||2.6)),b.y0+y,.42,.42,gl,.14));(o.doors||[]).forEach(x=>door(b,f,x,b.y0+.12));(o.louv||[]).forEach(q=>louv(b,f,...q));
 range(x0+.6,x1-.6,2.9,x=>bar([x,b.y0+.1,s*(b.Z(b.y0+.1,x)+.02)],[x,b.y1-.1,s*(b.Z(b.y1-.1,x)+.02)],.045,seam));if(o.belt){const q=X=>[X,b.y0+o.belt,s*(b.Z(b.y0+o.belt,X)+.02)];for(let i=0;i<8;i++)bar(q(lerp(x0+.4,x1-.4,i/8)),q(lerp(x0+.4,x1-.4,(i+1)/8)),.07,trim)}});if(!o.flush)rail([[x1-.3,b.y1+.05,s*(b.w-b.c-.2)],[x0+.3,b.y1+.05,s*(b.w-b.c-.2)]],1,wire,1.9,.04)});if(o.dress!==0)dress(b,x0+1.4,x1-1.4,b.y0+.15,Math.min(h-.6,2.6))};
// superstructure slab whose walls carry on from the hull side: base follows the deck edge, walls lean in by c, faceted nose
const panel=F((b,f,u,y,w,h,m=arr)=>{hang(b,f,u,y-.1,w+.2,h+.2,trim,.18);hang(b,f,u,y,w,h,m,.28);hang(b,f,u,y+h/2-.03,w,.06,trim,.34);hang(b,f,u,y,.06,h,trim,.34)});
// vertical launch hatches in a grid on a raised, sheer-following coaming
const vls=(x0,x1,w,h,f)=>{const m=(x0+x1)/2,L=x1-x0,g=group(m,dk(m),0);g.rotation.z=Math.atan((dk(x1)-dk(x0))/L);fuse(()=>{bx(L,h+.5,w*2,sup,0,-.5,0,g);bx(L+.12,.1,w*2+.12,trim,0,h-.14,0,g);f(g,h)},root);return g};
const cells=(g,y,cx,cz,nx,nz,px,pz,m)=>{for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=cx+(i-(nx-1)/2)*px,z=cz+(j-(nz-1)/2)*pz;bx(px*.94,.08,pz*.94,dkg,x,y-.02,z,g);bx(px*.82,.13,pz*.82,m,x,y,z,g);bx(px*.5,.05,pz*.5,trim,x,y+.12,z,g);const s=j<nz/2?-1:1;for(const d of[-.24,.24])bx(px*.12,.12,pz*.16,dkg,x+px*d,y+.05,z+s*pz*.4,g)}};
// faceted single-barrel mount: k scales the 100 mm shield up to the 130 mm one
const gun=(x,y,k,bl,cal)=>{const n=++tn;fuse(()=>{cy(1.95*k,2.1*k,.5,dkg,x,y-.2,0,root,24);cy(1.75*k,1.8*k,.16,trim,x,y+.28,0,root,24)});const t=N(group(x,y+.4,0),'turret_'+n);t.userData.part='T';
 const O=(a,b,w,c,d)=>[[a,-w+c],[a+c,-w],[b-d,-w],[b,-w+d*.75],[b,w-d*.75],[b-d,w],[a+c,w],[a,w-c]].map(q=>[q[0]*k,q[1]*k]);
 fuse(()=>{frustum(O(-2.3,1.95,1.5,.5,1.1),O(-2.45,2.15,1.68,.5,1.2),0,.75*k,sup,t);frustum(O(-2.45,2.15,1.68,.5,1.2),O(-1.75,.75,.92,.35,.6),.75*k,2.35*k,sup,t);
  bx(1.35*k,1.15*k,.62*k,dkg,1.05*k,.5*k,0,t);bx(.1,1.2*k,1.1*k,trim,-2.4*k,.12*k,0,t);bx(.12,1*k,.62*k,dkg,-2.43*k,.2*k,0,t);cy(.3*k,.34*k,.2,trim,-1.2*k,2.33*k,.42*k,t,10);bx(.5*k,.26*k,.4*k,trim,.1*k,2.33*k,-.35*k,t);bx(.05,.16*k,.28*k,gl,.36*k,2.38*k,-.35*k,t);
  SD.forEach(s=>{bx(.8*k,.55*k,.08,trim,-1.1*k,.12*k,s*1.56*k,t);for(let i=0;i<3;i++)bx(.34*k,.05,.1,wire,-1.95*k,(.2+i*.2)*k,s*1.6*k,t)})},t);
 bx(.95*k,.06,.8*k,tm,-.75*k,2.35*k,-.0,t);
 const b=N(group(1*k,1.22*k,0,t),'barrel_'+n);b.userData.part='GN';fuse(()=>{const c=cal;bx(1*k,.78*k,.56*k,trim,.1*k,-.39*k,0,b);frustum([[.7*k,-.34*k],[1.45*k,-.2*k],[1.45*k,.2*k],[.7*k,.34*k]],[[.7*k,-.24*k],[1.35*k,-.15*k],[1.35*k,.15*k],[.7*k,.24*k]],-.32*k,.32*k,sup,b);tube(c*2.1,c*1.7,bl*.34,trim,1.2*k,0,0,b,14);tube(c*1.35,c*1.05,bl*.66,dkg,1.2*k+bl*.32,0,0,b,12);tube(c*1.4,c*1.4,.3,dkg,1.2*k+bl-.32,0,0,b,12);tube(c*.6,c*.6,.03,blk0,1.2*k+bl-.03,0,0,b,8)},b)};
// broad funnel: casing, black cap, uptakes, louvres on both sides
const funnel=(b,ch,n,r,hc=1)=>{const y=b.y1,c=blk(b.x0+b.a+.25,b.x1-b.b-.25,b.w-b.c-.2,y-.05,y+hc,blk0,.35,.35,.15,Array.isArray(ch)?ch:ch);
 fuse(()=>{const L=c.x1-c.x0;for(let i=0;i<n;i++)SD.forEach(s=>{const x=lerp(c.x0+r+.7,c.x1-r-.7,n>1?i/(n-1):.5),z=s*(c.w-.35)*.46;cy(r,r*1.05,.7,dkg,x,y+hc-.05,z,root,14);cy(r*.8,r*.8,.06,blk0,x,y+hc+.63,z,root,14)});bx(L-1,.12,.14,dkg,(c.x0+c.x1)/2,y+hc-.02,0)});return c};
// pipe run on brackets, lifebuoy in its rack, small deck davit, wall cable trunk, inclined ladder between levels
const pipes=F((x0,x1,y,z,r=.07)=>{[0,.24].forEach(d=>bar([x0,y+.2,z+d],[x1,y+.2,z+d],r,d?trim:lid,root,6));range(x0+.3,x1-.3,1.8,x=>bx(.1,.26,.5,dkg,x,y-.03,z+.12))});
const davit=F((x,y,z,s,h=2.2)=>{cy(.13,.17,h,trim,x,y-.05,z,root,8);bar([x,y+h-.1,z],[x+.2,y+h+.45,z+s*1.1],.09,trim,root,6);bar([x+.2,y+h+.45,z+s*1.1],[x+.2,y+h-.5,z+s*1.1],.025,dkg);cy(.2,.2,.3,dkg,x,y+.7,z+s*.1,root,8)});
const trunk=F((b,f,us,y0,y1)=>us.forEach(u=>{const n=5;for(let i=0;i<n;i++)hang(b,f,u,lerp(y0,y1,i/n),.16,(y1-y0)/n,trim,.2);for(let i=0;i<n;i++)hang(b,f,u,lerp(y0,y1,(i+.5)/n),.5,.08,dkg,.28)}));
// ---- French weapons and sensors
const rf=paint(0x5b656a);
// quadruple 380 mm turret: two half-turrets side by side behind one sloped face
const quad380=(x,y,yb)=>{const n=++tn;fuse(()=>{cy(7.2,7.2,y-yb+.1,sup,x,yb-.1,0,root,32);for(const f of[.5,.96])cy(7.28,7.28,.12,trim,x,lerp(yb,y,f)-.06,0,root,32);for(let i=0;i<16;i++){const a=i*PI/8+.1;bx(.14,y-yb,.3,trim,x+Math.cos(a)*7.2,yb,Math.sin(a)*7.2,root,-a)}cy(6.7,6.9,.42,dkg,x,y-.05,0,root,32)});
 const t=N(group(x,y+.35,0),'turret_'+n);t.userData.part='T';const O=(a,b,c,d,e,f)=>[[-9.2,-a],[-6.4,-b],[c,-b],[d,-e],[d,e],[c,b],[-6.4,b],[-9.2,a]];
 fuse(()=>{frustum(O(5.2,7.5,2.6,7.1,5.2),O(5.4,7.7,2.8,7.5,5.4),0,1.7,sup,t);frustum(O(5.4,7.7,2.8,7.5,5.4),O(5.1,7.3,.9,4.7,4.9),1.7,4.6,sup,t);frustum(O(5.1,7.3,.9,4.7,4.9),O(4.7,6.9,.4,4.1,4.5),4.6,4.85,rf,t);
  bx(13.2,.1,.16,trim,-2.6,4.8,0,t);bx(.2,.1,13.4,trim,-1.4,4.8,0,t);bx(.2,.1,13.2,trim,-5.9,4.8,0,t);bx(.14,2.9,.3,trim,7.35,.2,0,t);
  SD.forEach(s=>{const e=group(-5.2,2.75,s*7.4,t);bx(2.1,1.5,1.7,sup,0,0,s*.35,e);bx(2.2,.12,1.8,trim,0,1.48,s*.35,e);bx(.12,.8,.9,gl,1.06,.35,s*.65,e);bx(1.7,1.1,.12,trim,0,.2,s*1.2,e);
   bx(1.5,.62,1.2,sup,1.6,4.8,s*5,t);bx(.08,.28,.9,gl,2.36,5,s*5,t);bx(1.3,.5,1.1,sup,-7.4,4.8,s*2.7,t);bx(.08,.24,.8,gl,-6.72,4.96,s*2.7,t);
   for(const[u,v]of[[-3.4,2],[-3.4,5.2],[1.4,1.8]]){bx(1.15,.14,.95,trim,u,4.82,s*v,t);bx(.95,.1,.75,lid,u,4.93,s*v,t);bx(.1,.09,.5,dkg,u-.35,5.01,s*v,t)}
   for(const u of[-7.9,-4.6,.1])cy(.3,.34,.42,trim,u,4.8,s*4.1,t,10);for(let i=0;i<10;i++)bx(.5,.06,.12,wire,-1.4,.2+i*.45,s*(i<4?7.7:7.66-(i-4)*.06),t);
   bx(1.1,2,.12,trim,-4,.15,s*7.6,t);bx(.85,1.75,.18,sup,-4,.27,s*7.6,t);bx(1.6,.6,.3,trim,.8,1.1,s*7.62,t);
   for(let i=0;i<5;i++)cy(.045,.05,.95,wire,-8.7+i*2.2,4.8,s*(4.6+Math.min(i,1)*2),t,5);bar([-8.7,5.7,s*4.6],[-6.5,5.7,s*6.6],.03,wire,t,4);bar([-6.5,5.7,s*6.6],[.1,5.7,s*6.6],.03,wire,t,4);bar([-8.7,5.7,s*4.6],[-8.7,5.7,0],.03,wire,t,4);
   bx(.16,2,1,dkg,-9.24,.2,s*2.4,t);bx(.22,1.8,.8,trim,-9.24,.3,s*2.4,t);
   for(const g of[1.45,3.35]){const q=group(6.55,1.75,s*g,t);q.rotation.z=.75;bx(.3,2.1,1.42,dkg,0,-.4,0,q);bx(.36,.12,1.56,trim,0,1.68,0,q);bx(.36,2.2,.08,trim,0,-.45,.74,q);bx(.36,2.2,.08,trim,0,-.45,-.74,q)}})},t);
 bx(2.6,.08,1.8,tm,-3.7,4.86,0,t);
 const b=N(group(3,2.35,0,t),'barrel_'+n);b.userData.part='GN';fuse(()=>SD.forEach(s=>[1.45,3.35].forEach(g=>{const z=s*g;bx(2.6,1.3,1.1,dkg,1.6,-.65,z,b);tube(.86,.68,1.5,net,2.9,0,z,b,16);tube(.64,.61,2.9,trim,4.2,0,z,b,16);tube(.54,.44,4.4,trim,7,0,z,b,16);tube(.43,.36,3.9,trim,11.2,0,z,b,16);tube(.4,.41,.5,trim,14.9,0,z,b,16);tube(.21,.21,.04,blk0,15.38,0,z,b,12)})),b)};
// triple 152 mm turret
const tri152=(x,y,z,yb,ry)=>{const n=++tn;fuse(()=>{cy(3.3,3.3,y-yb+.1,sup,x,yb-.1,z,root,24);cy(3.38,3.38,.12,trim,x,y-.2,z,root,24);cy(3.05,3.15,.35,dkg,x,y-.05,z,root,24)});const t=N(group(x,y+.28,z),'turret_'+n);t.rotation.y=ry;const O=(a,b,c,d,e)=>[[-4.5,-a],[-3.2,-b],[c,-b],[d,-e],[d,e],[c,b],[-3.2,b],[-4.5,a]];
 fuse(()=>{frustum(O(2.5,3.35,1.5,3.6,2.5),O(2.6,3.45,1.6,3.8,2.6),0,1.1,sup,t);frustum(O(2.6,3.45,1.6,3.8,2.6),O(2.4,3.2,.4,2.2,2.2),1.1,2.9,sup,t);frustum(O(2.25,3.05,.3,2,2.05),O(2.25,3.05,.3,2,2.05),2.88,2.93,rf,t);bx(6,.12,.12,trim,-1.2,2.87,0,t);bx(.12,.09,5.8,trim,-1,2.87,0,t);
  SD.forEach(s=>{bx(1.2,.8,.9,sup,-2.3,1.5,s*3.4,t);bx(.08,.42,.5,gl,-1.68,1.7,s*3.5,t);bx(.8,.42,.7,sup,.1,2.88,s*2.2,t);bx(.07,.2,.5,gl,.52,3,s*2.2,t);bx(.9,.12,.8,trim,-2.4,2.87,s*1.4,t);bx(.7,.1,.6,lid,-2.4,2.96,s*1.4,t);cy(.18,.2,.35,trim,-3.7,2.87,s*1.6,t,8);bx(.85,1.7,.1,trim,-1,.15,s*3.42,t);for(let i=0;i<6;i++)bx(.4,.05,.1,wire,.7,.2+i*.42,s*3.42,t)});
  for(const g of[-1.55,0,1.55]){const q=group(3.05,1.15,g,t);q.rotation.z=.72;bx(.2,1.25,.86,dkg,0,-.2,0,q);bx(.24,.1,.96,trim,0,1.02,0,q)}bx(.12,1.5,1,trim,-4.55,.2,0,t)},t);
 const b=N(group(1.6,1.45,0,t),'barrel_'+n);fuse(()=>[-1.55,0,1.55].forEach(g=>{bx(1.5,.7,.6,dkg,.8,-.35,g,b);tube(.36,.28,.8,net,1.5,0,g,b,12);tube(.25,.22,1.9,trim,2.2,0,g,b,12);tube(.19,.14,4.1,trim,4,0,g,b,12);tube(.085,.085,.03,blk0,8.08,0,g,b,8)}),b)};
// twin 100 mm mount in its open-backed shield
const twin100=(x,y,z,ry)=>{const n=++tn;fuse(()=>{cy(2.35,2.5,.5,trim,x,y-.05,z,root,20);cy(2.1,2.1,.2,dkg,x,y+.4,z,root,20)});const t=N(group(x,y+.55,z),'turret_'+n);t.rotation.y=ry;
 fuse(()=>{const O=(a,b,c,d,e)=>[[-2.4,-a],[c,-a],[d,-e],[d,e],[c,a],[-2.4,a]];frustum(O(1.75,0,1,2.2,1.2),O(1.7,0,.7,1.8,1.1),0,1.5,sup,t);frustum(O(1.7,0,.7,1.8,1.1),O(1.4,0,-.1,.8,.8),1.5,2.5,sup,t);SD.forEach(s=>{bx(.7,.35,.5,sup,-.2,2.48,s*.9,t);bx(.06,.18,.36,gl,.17,2.55,s*.9,t);bx(.9,1.3,.1,trim,-1.2,.15,s*1.74,t);bx(.35,1.6,.5,dkg,1.55,.55,s*.5,t);for(let i=0;i<4;i++)bx(.35,.05,.1,wire,.1,.25+i*.35,s*1.74,t)});bx(.1,1.9,2.6,dkg,-2.42,.2,0,t);for(let i=0;i<3;i++)bx(.14,1.8,.1,trim,-2.46,.25,(i-1)*.9,t);bx(1,.1,.9,trim,-1.4,2.48,0,t)},t);
 const b=N(group(.7,1.35,0,t),'barrel_'+n);b.rotation.z=.12;fuse(()=>SD.forEach(s=>{bx(1.2,.45,.34,dkg,.5,-.22,s*.5,b);tube(.19,.15,1.2,trim,1.1,0,s*.5,b,10);tube(.12,.09,2.9,trim,2.2,0,s*.5,b,10);tube(.06,.06,.03,blk0,5.08,0,s*.5,b,8)}),b)};
// 40 mm close-in gun: faceted low-signature turret with its own sight
const rapid40=(x,y,z,ry)=>{const n=++tn;fuse(()=>{cy(1.35,1.5,.55,sup,x,y-.05,z,root,18);cy(1.2,1.2,.16,dkg,x,y+.45,z,root,18)});const t=N(group(x,y+.58,z),'turret_'+n);t.rotation.y=ry;const O=(a,b,w,c)=>[[a,-w+c],[a+c,-w],[b-c*1.6,-w],[b,-w+c*1.4],[b,w-c*1.4],[b-c*1.6,w],[a+c,w],[a,w-c]];
 fuse(()=>{frustum(O(-1.7,1.45,1.2,.35),O(-1.8,1.6,1.35,.4),0,.6,sup,t);frustum(O(-1.8,1.6,1.35,.4),O(-1.2,.5,.75,.3),.6,1.85,sup,t);bx(.9,.75,.42,dkg,.85,.55,0,t);bx(.7,.6,.7,trim,-.5,1.8,0,t);cy(.32,.36,.3,trim,-.5,2.35,0,t,12);bx(.6,.55,.95,sup,-.45,2.6,0,t);SD.forEach(s=>{tube(.16,.16,.08,gl,-.16,2.88,s*.26,t,10);bx(.8,.55,.08,trim,-.7,.12,s*1.28,t);bx(.4,.5,.3,trim,-1.1,1.6,s*.6,t)});bx(.1,.7,.9,dkg,-1.78,.1,0,t)},t);
 const b=N(group(.75,.98,0,t),'barrel_'+n);b.rotation.z=.1;fuse(()=>{bx(.9,.46,.36,trim,.2,-.23,0,b);tube(.17,.13,.8,trim,.6,0,0,b,12);tube(.075,.065,2,dkg,1.3,0,0,b,10);tube(.1,.1,.34,dkg,3.2,0,0,b,10)},b)};
// six-round short-range missile launcher
const sadral=(x,y,z,ry)=>fuse(()=>{cy(.85,1,.7,sup,x,y-.05,z,root,16);const t=group(x,y+.6,z);t.rotation.y=ry;bx(.9,.25,.9,trim,0,0,0,t);bx(.6,1.3,.6,sup,-.1,.2,0,t);bx(.5,.5,.5,trim,.15,1.35,0,t);cy(.18,.2,.3,dkg,-.1,1.8,0,t,10);const b=group(0,1.05,0,t);b.rotation.z=.2;SD.forEach(s=>{bx(1.2,1.1,.12,trim,-.1,-.55,s*.42,b);for(let i=0;i<3;i++){tube(.14,.14,2,can,-1,-.38+i*.38,s*.64,b,10);tube(.11,.11,.03,blk0,.99,-.38+i*.38,s*.64,b,8)}})},root);
// four anti-ship missile boxes on one frame, firing to side s
const exocet=(x,y,s,L=5.8)=>fuse(()=>{const g=group(x,y,0);bx(2.9,.22,L*.72,trim,0,-.04,0,g);SD.forEach(k=>{bar([k*1.1,.1,s*L*.3],[k*1.1,1.75,s*L*.3],.1,trim,g);bar([k*1.1,.1,-s*L*.3],[k*1.1,1.7,s*L*.3],.07,trim,g)});bar([-1.1,1.6,s*L*.3],[1.1,1.6,s*L*.3],.08,trim,g);const t=group(0,.85,0,g);t.rotation.x=-s*.2;
 for(const a of[-.6,.6])for(const b of[0,1.08]){bx(.98,.96,L,can,a,b-.45,0,t);for(const k of[-.49,-.27,0,.27,.49])bx(1.08,1.05,.13,trim,a,b-.49,k*L,t);bx(.8,.78,.08,dkg,a,b-.36,s*(L/2+.02),t);bx(.8,.78,.08,lid,a,b-.36,-s*(L/2+.02),t);bx(.5,.07,L*.7,trim,a,b+.5,0,t)}},root);
// long-range air search radar: one broad curved face with its truss behind it
const airSearch=(x,y,z,k,ry)=>{cy(.95*k,1.25*k,1.1*k,sup,x,y-.05,z,root,18);const r=N(group(x,y+1*k,z),'radar_'+(++rn));r.rotation.y=ry;r.scale.set(k,k,k);fuse(()=>{cy(.85,.9,.5,dkg,0,-.02,0,r,18);bx(1.6,.5,2.6,trim,-.2,.45,0,r);const q=group(.35,.8,0,r);q.rotation.z=.16;
 frustum([[.1,-4.1],[.55,-3.7],[.62,0],[.55,3.7],[.1,4.1],[-.35,3.9],[-.35,-3.9]],[[.1,-4.1],[.5,-3.7],[.56,0],[.5,3.7],[.1,4.1],[-.25,3.9],[-.25,-3.9]],0,3.9,arr,q);[0,3.85].forEach(h=>bx(1,.14,8.3,trim,.1,h,0,q));SD.forEach(s=>bx(.9,3.9,.14,trim,.1,0,s*4.08,q));for(let i=1;i<12;i++)bx(.12,.05,7.3,trim,.57-.01*i*.4,i*.325,0,q);for(let i=0;i<9;i++)bx(.3,3.8,.12,trim,-.42,.05,(i-4)*.95,q);
 SD.forEach(s=>{bar([-.9,.7,s*1.1],[-.35,3.6,s*2.6],.08,trim,r);bar([-.9,.7,s*1.1],[-.1,1.9,s*3.4],.07,trim,r);bar([-1,.7,s*.8],[-.6,4.4,s*.8],.07,trim,r)});bx(.24,.22,5.4,white,.1,4.02,0,q)},r)};
// NH90 frigate helicopter, real size
const nh90=(x,y,z,ry)=>{const h=N(group(x,y,z),'aircraft_1');h.rotation.y=ry;const hb=paint(0x737d82),hs=paint(0x586267),tu=M(0x484f53);fuse(()=>{
 loft([[-9.3,2.3,2.85,.26],[-7,2,2.9,.4],[-5,1.65,3,.6],[-3.6,.95,3.1,1.05],[-2.4,.55,3.15,1.25],[2.1,.52,3.15,1.25],[3.2,.55,3,1.2],[4.2,.62,2.45,1.05],[5,.78,1.75,.72],[5.4,1,1.4,.3]],hb,h,.28);
 loft([[-4.2,2.9,3.2,.3],[-2.8,2.95,3.6,.75],[-1.4,3,3.8,1.02],[1.5,3,3.75,1],[2.4,3,3.35,.5]],hb,h,.3);loft([[3.3,2.3,3.02,1.02],[4.2,2,2.55,.98],[4.85,1.75,2.05,.62]],gl,h,.25);
 frustum([[-9.4,-.13],[-8.3,-.13],[-8.3,.13],[-9.4,.13]],[[-10.3,-.1],[-9.3,-.1],[-9.3,.1],[-10.3,.1]],2.4,5,hb,h);bx(.9,.09,2.3,hb,-9.1,2.7,1.15,h);
 SD.forEach(s=>{bx(1.1,.7,.06,gl,3,2,s*1.2,h);bx(1.9,1.8,.06,hs,.7,.85,s*1.25,h);bx(.7,.6,.08,gl,.7,1.95,s*1.26,h);bx(.5,.5,.07,gl,-1.4,2,s*1.24,h);tube(.3,.26,.35,blk0,1.9,3.35,s*.62,h,12);tube(.32,.26,.7,dkg,-3.3,3.35,s*.85,h,12);const q=group(0,0,s*1.45,h);loft([[-3.8,.85,1.25,.2],[-3.1,.6,1.35,.42],[-1.7,.6,1.35,.42],[-1.2,.75,1.15,.2]],hb,q,.3);
  bar([-2.3,.9,s*1.5],[-2.3,.34,s*1.6],.1,dkg,h);for(const[u,w,r,d]of[[-2.3,1.6,.34,.26],[4,.16,.24,.14]]){const o=cy(r,r,d,blk0,u,0,s*w,h,14);o.rotation.x=PI/2;o.position.y=r}bx(1.3,.34,.05,tm,-6.3,2.3,s*.49,h)});
 bar([4,.8,0],[4,.25,0],.09,dkg,h);cy(.6,.68,.3,hs,1.6,.32,0,h,16);ball(.24,blk0,5.2,.95,0,h);bx(1.5,.06,.4,tm,-6.1,2.93,0,h)},h);
 const r=N(group(-.1,3.75,0,h),'rotor_1');fuse(()=>{cy(.14,.2,.7,dkg,0,-.1,0,r,10);cy(.36,.4,.2,dkg,0,.42,0,r,12);for(let i=0;i<4;i++){const b=group(0,.52,0,r);b.rotation.y=i*PI/2+.7;b.rotation.z=-.02;bx(1,.1,.16,dkg,.7,-.05,0,b);bx(6.9,.06,.52,tu,4.62,-.06,0,b)}},r);
 const t=N(group(-9.75,4.6,-.12,h),'rotor_2');fuse(()=>{for(let i=0;i<2;i++){const q=group(0,0,-.12,t);q.rotation.z=i*PI/2+.4;bx(.2,3.2,.06,tu,0,-1.6,0,q)}const o=cy(.12,.12,.4,dkg,0,0,0,t,8);o.rotation.x=PI/2;o.position.y=0},t)};
// swept casing through elliptical sections [x, y, tilt aft, half length, half width]; open=1 leaves the ends bare
const flue=(S,m,p=root,n=32)=>{const o=[],P=S.map(([x,y,f,a,b])=>Array.from({length:n},(_,i)=>{const t=i/n*PI*2,c=Math.cos(t),d=Math.sin(t),q=v=>Math.sign(v)*Math.pow(Math.abs(v),.8);return[x+a*q(c)*Math.cos(f),y+a*q(c)*Math.sin(f),-b*q(d)]}));
 for(let i=0;i<P.length-1;i++)for(let j=0;j<n;j++){const k=(j+1)%n;quad(o,P[i][j],P[i][k],P[i+1][k],P[i+1][j])}const e=P[P.length-1];for(let j=1;j<n-1;j++)o.push(...e[0],...e[j],...e[j+1]);return mesh(o,m,p)};
const WL=9.6,DY=17.2,H={draft:WL,xs:y=>-123.7+Math.max(0,WL-y)*1.7,xb:y=>y>WL?117.6+(y-WL)*.5:117.6-(WL-y)*.45,yd:s=>DY+(s>.58?4.1*Math.pow((s-.58)/.42,1.8):0),
 bw:s=>16.3*(s<.46?lerp(.42,1,Math.pow(Math.sin(s/.46*PI/2),.85)):1-Math.pow((s-.46)/.54,2.15)),bd:s=>16.4*(s<.44?lerp(.56,1,Math.pow(Math.sin(s/.44*PI/2),.85)):1-Math.pow((s-.44)/.56,2.7)),yk:s=>s<.26?5.6*Math.pow((.26-s)/.26,1.4):0};
hull({num:'380',nx:84,ny:12.8,nh:3.6,bul:1.1,bs:.92,bulb:[110,2.2,2.4],tb:.6,team:[[-123,113]],ports:[[-88,96,3.4,3.1],[-74,20,3.4,5.5]],moor:[[109,111.6],[113.2,115.2],[-122.6,-120.2],[-117.8,-115.4]],anc:111,seam:8,st:9,
 props:[[-104,3.1,4,2.4,-64],[-92,3.2,8.2,2.4,-52,1]],bk:[-34,34,1.7,.9],ck:1,bol:[112,101,86,70,50,20,-24,-46,-72,-88,-104,-119],cap:104,brk:84,rail:[[-90,112]],fz:[72,112]});
// armour belt edge and side doors
SD.forEach(s=>{patch(-56,74,WL+2.5,WL+2.72,trim,s,.12,24);fuse(()=>{for(const u of[-70,-30,34]){patch(u,u+3.4,q=>dk(q)-5.4,q=>dk(q)-3.1,trim,s,.1);patch(u+.2,u+3.2,q=>dk(q)-5.2,q=>dk(q)-3.3,seam,s,.15)}})});
// ---- forecastle
fuse(()=>{bx(1.8,.34,1.3,trim,113.6,dk(113.6)-.05,0);hatch(108.6,dk(108.6),0,1.2);SD.forEach(s=>{hatch(99,dk(99),s*4,1.3);vent(96,dk(96),s*5,1.3);reel(91.6,dk(91.6),s*3.4);vent(106,dk(106),s*3.6,1.2);locker(88.6,dk(88.6),s*6,1.6);hatch(80.4,dk(80.4),s*7,1.2)})});
clutter(88,102,-6,6,x=>dk(x),14,[[104,1.7,2],[104,-1.7,2],[84,0,3]]);clutter(72,80,-9,9,x=>dk(x),9,[[62,0,8.6]]);clutter(46,54,-12,12,x=>dk(x),8,[[62,0,10]]);
bx(1.8,.07,7,tm,76.4,dk(76.4)-.01,0);
// ---- main turrets: one on the forecastle deck, one a level higher
const T1=62,T2=29.5;quad380(T1,dk(T1)+1.7,dk(T1));
const D0=blk(17,40.6,9.4,DY-.1,21.6,sup,0,.5,.3,[4.6,.6]);roof(D0,deck,.1,.25);walls(D0,18,35,{ports:[2.2],doors:[22,33],louv:[[27.5,18,3.2,1.6]]});row(D0,'F',-4,4,5,19.6,.45,.45,gl,.14);
quad380(T2,25.2,21.6);
SD.forEach(s=>{const f=s>0?'S':'P';rail([[40,21.7,0],[40,21.7,s*4.3],[36,21.7,s*8.7],[20,21.7,s*8.9]],1,wire,1.9,.04);for(let i=0;i<5;i++)raft(21.4+i*1.6,21.7,s*8.3,white);});
clutter(36,39.6,-4,4,21.7,5);SD.forEach(s=>{clutter(20,46,s*11,s*14.4,x=>dk(x),13);clutter(50,72,s*9.6,s*13.4,x=>dk(x),8,[[62,0,9.2]]);pipes(22,38,DY,s*10.4,.09)});
// ---- tower base and bridge
const C0=blk(-13,21.4,10,DY-.1,22,sup,.2,.4,.3,[3.2,1.6]),C1=blk(-10.6,20.2,7.6,22,26.2,sup,.3,.3,.25,[3,1.4]),C2=blk(1,20.6,7.2,26.2,29.8,sup,.3,-.2,0,[3.4,1.6]);[C0,C1,C2].forEach(b=>roof(b,deck,.1,.25));
walls(C0,-12,17,{ports:[2],doors:[-8,3,14],louv:[[-2.6,18,3,1.6],[8.6,18,3,1.6]]});walls(C1,-9.6,16.6,{ports:[2.1],doors:[-6,8],louv:[[1,23,2.8,1.6]]});row(C1,'F',-3.8,3.8,5,24.2,.45,.45,gl,.14);
strip(C2,'F',-3.7,3.7,8,27.7,1.15,trim);cornerGlass(C2,27.7,1.15);
SD.forEach(s=>{const f=s>0?'S':'P';strip(C2,f,7,16.8,9,27.7,1.15,trim);door(C2,f,4.4,26.3);hang(C2,f,2.6,27.9,.5,.5,gl,.14);wing(13.6,26.2,6.8,12.6,s,4);light(12.6,26.4,s*11.5,s);
 rail([[20.6,29.9,0],[20.6,29.9,s*3.8],[17.2,29.9,s*7],[1.6,29.9,s*7],[1.2,29.9,s*5]],1,wire,1.7,.04);rail([[-10.2,26.3,0],[-10.2,26.3,s*5.8],[-8.8,26.3,s*7.2],[.8,26.3,s*7.2]],1,wire,1.7,.04);
 rapid40(-7,26.3,s*4.6,PI-s*2.1);radome(-1.6,26.3,s*4.7,1.4,1.3);decoy(4,22.1,s*8.8,-s*1.5);decoy(-10.6,22.1,s*8.3,-s*1.5);for(let i=0;i<5;i++)raft(7+i*1.7,22.1,s*8.9,white);whip(18.8,29.9,s*5.4,8,1,s*1.6);whip(-9.6,26.3,s*6.9,9,-1.2,s*2)});
bx(1.1,.08,7,tm,18.9,29.92,0);
clutter(15.4,18.4,-5,5,29.9,5,[[18.9,0,2]]);clutter(-12.4,-11.2,-8,8,22.1,5);clutter(-9.6,-.4,-2.4,2.4,26.3,6);
// ---- tall forward tower with its platforms
const TB=blk(1.8,14.8,4.7,29.8,41.4,sup,.9,1.3,.8,[2.6,1.6]);
const AB=blk(5,15.6,5.3,35.2,38,sup,.2,-.1,0,[2.6,1.4]);roof(AB,deck,.1,.2);strip(AB,'F',-2.4,2.4,5,36.3,1,trim);cornerGlass(AB,36.3,1);walls(TB,4,12.6,{ports:[2.2],doors:[4.2],dress:0});
SD.forEach(s=>{const f=s>0?'S':'P';strip(AB,f,8,12.8,4,36.3,1,trim);door(AB,f,6.4,35.3);rail([[15.7,38.1,0],[15.7,38.1,s*2.6],[13.2,38.1,s*5.1],[5.2,38.1,s*5.1]],1,wire,1.4,.04);
 fuse(()=>{bx(6,.16,1.8,trim,8.6,33,s*5.1);for(const u of[6.4,10.8])bar([u,33,s*5.8],[u,31.3,s*4.5],.09,trim)});rail([[11.6,33.1,s*4.6],[11.6,33.1,s*5.9],[5.6,33.1,s*5.9],[5.6,33.1,s*4.6]],1,wire,1.3,.04);radome(8.6,33.15,s*5.1,.62,.45);
 panel(TB,f,8.4,38.7,2.2,1.8);bells(7,40.6,s*(TB.Z(40.6)+.7),4,1.5,s,.42);whip(6,38.1,s*4.7,6,-.4,s*1.8);dish(13.4,38.05,s*3.4,-s*.3,.72)});
trunk(TB,'A',[-1.6,1.6],30,40.8);row(TB,'A',-1,1,2,34.4,.45,.45,gl,.14);row(TB,'A',-1,1,2,37.6,.45,.45,gl,.14);fuse(()=>{bx(1.5,.14,5,trim,2,36.2,0);SD.forEach(s=>bar([1.5,36.2,s*1.9],[2.4,34.8,s*1.9],.08,trim))});rail([[2.6,36.3,-2.4],[1.3,36.3,-2.4],[1.3,36.3,2.4],[2.6,36.3,2.4]],1,wire,1.3,.04);ladder(1.6,29.9,40.6,0);louv(TB,'A',0,31,1.8,1.6);
// platform, main director with its 14 m rangefinder arms, fixed radar crown
fuse(()=>{plate(TB.o(2,14.6,4.8),41.3,41.6,trim,root,0);plate(TB.o(2.3,14.3,4.5),41.58,41.68,deck,root,0);cy(3.5,3.7,.4,dkg,8.2,41.6,0,root,24)});
SD.forEach(s=>rail([[14.4,41.7,0],[14.4,41.7,s*2.2],[11.9,41.7,s*4.6],[3.6,41.7,s*4.6],[2.2,41.7,s*3]],1,wire,1.4,.04));
{const g=N(group(8.2,41.95,0),'director_1');fuse(()=>{frustum([[-3.3,-2.6],[-2.2,-3.5],[2,-3.5],[3.6,-2.2],[3.6,2.2],[2,3.5],[-2.2,3.5],[-3.3,2.6]],[[-3,-2.3],[-2,-3.1],[1.7,-3.1],[3,-1.9],[3,1.9],[1.7,3.1],[-2,3.1],[-3,2.3]],0,2.9,sup,g);bx(.12,.5,3,gl,3.42,1.6,0,g);SD.forEach(s=>{const o=cy(.62,.72,4.1,sup,-.1,0,s*5.1,g,14);o.rotation.x=s*PI/2;o.position.y=1.5;bx(1.5,1.5,1.1,sup,-.1,.75,s*7.1,g);bx(.12,.8,.7,gl,.68,1.1,s*7.1,g);bx(1.6,.1,1.2,trim,-.1,2.2,s*7.1,g);bx(.9,1.7,.1,trim,-1,.3,s*3.42,g)})},g)}
const RC=blk(4.6,11.8,3.5,44.8,50,sup,1.1,1.1,1,[2,2]);SD.forEach(s=>panel(RC,s>0?'S':'P',8.2,45.7,2.9,3));panel(RC,'F',0,45.7,2.6,3);panel(RC,'A',0,45.7,2.6,3);
fuse(()=>{plate(RC.o(5.2,11.2,2.9),49.95,50.15,trim,root,0);cy(.6,.8,.8,trim,8.2,50.1,0,root,14)});ball(1,dome,8.2,51.6,0);SD.forEach(s=>{whip(6,50.1,s*1.7,4.2,-.3,s*.8);cy(.12,.14,1.2,dome,10.4,50.1,s*1.6,root,8)});
bars(17.6,29.95,-2.6,2.8,.5);bars(14.6,38.1,0,2.4,-.4);yard(3.2,40.2,6.4,.8);
// ---- waist: boat deck, missiles, secondary guns, boats
const M0=blk(-63,-12.8,8.2,DY-.1,21.8,sup,.4,0,.25,[0.01,2]);roof(M0,deck,.1,.25);walls(M0,-61,-14,{ports:[2.1],doors:[-16,-27,-43,-58],louv:[[-21.5,18,3.2,1.7],[-34,18,3.2,1.7],[-49.6,18,3.2,1.7]]});
exocet(-15.4,21.9,1);exocet(-19.4,21.9,-1);
SD.forEach(s=>{twin100(6.6,DY,s*13.2,-s*.5);twin100(-7.6,DY,s*13.2,-s*.5);boat(-21,DY,s*12.6,s,10);boat(-33.4,DY,s*12.4,s,10);for(let i=0;i<5;i++)raft(-12.6+i*-.01-i*1.7-28.2,DY,s*9,white);clutter(-14.6,-12.8,s*10.6,s*14.4,DY,3);
 clutter(10.6,18,s*11.2,s*14.6,x=>dk(x),6,[[6.6,s*13.2,3]]);clutter(-46,-40,s*12,s*14.6,x=>dk(x),4)});
crane(-44.4,DY,10.4,.35,11);crane(-44.4,DY,-10.4,-.35,11);
// ---- mack: mast tower carrying the raked funnel
const S0=blk(-46.6,-23.4,6.6,21.8,26.4,sup,.4,.5,.4,[2,1.6]);roof(S0,deck,.1,.2);walls(S0,-45,-26,{ports:[2.2],doors:[-28,-43],louv:[[-33,22.6,3.6,2.4],[-38.4,22.6,3.6,2.4]]});
const MK=blk(-37.4,-25.4,4.5,26.4,42.8,sup,2.2,1.4,1.4,[2,1.6]);walls(MK,-34,-28,{ports:[2.2],doors:[-28.4],dress:0});
{const f=(t,k=0)=>{const P=[[-37,26.3,.05,5.4,4.2],[-38.6,30.4,.36,5.3,4],[-41.6,34.6,.66,5,3.75],[-45.4,38.4,.82,4.6,3.45],[-49,41.7,.86,4.4,3.3]];const i=Math.min(3,Math.floor(t)),u=t-i;return P[i].map((v,q)=>lerp(v,P[i+1][q],u)+(q>2?k:0))};
 flue([0,.5,1,1.5,2,2.5,3,3.45].map(t=>f(t)),sup);flue([3.4,3.7,4].map(t=>f(t,.03)),blk0);fuse(()=>{for(const t of[.55,1.2,1.85,2.5,3.1])flue([t,t+.07].map(q=>f(q,.09)),trim);flue([3.36,3.44].map(q=>f(q,.14)),dkg);flue([3.93,4].map(q=>f(q,.16)),dkg)});flue([3.12,3.32].map(q=>f(q,.05)),tm);
 // uptakes and grille in the mouth, vents and steam pipes on the casing
 fuse(()=>{const g=group(-49,41.7,0);g.rotation.z=.86;SD.forEach(s=>[-2.2,0,2.2].forEach(u=>{cy(.85,.9,.7,dkg,u,-.1,s*1.45,g,14);cy(.68,.68,.06,blk0,u,.58,s*1.45,g,14)}));for(let i=-3;i<=3;i++)bx(.12,.16,5.6,trim,i*1.1,.05,0,g)});
 SD.forEach(s=>fuse(()=>{for(const[a,b]of[[-34.4,4.35],[-41.6,3.2]]){}bar([-38.4,26.4,s*4.4],[-40.2,31.4,s*4.15],.16,trim);bar([-40.2,31.4,s*4.15],[-47.4,39.4,s*3.55],.16,trim);bx(2.6,1.7,.4,dkg,-37.4,27.3,s*4.15);for(let i=0;i<5;i++)bx(2.5,.1,.5,trim,-37.4,27.5+i*.32,s*4.15)}))}
SD.forEach(s=>{const f=s>0?'S':'P';panel(MK,f,-30.4,38.2,2.2,2);bells(-30.8,35.6,s*(MK.Z(35.6)+.7),3,1.7,s,.5);bells(-30.8,31.4,s*(MK.Z(31.4)+.7),3,1.7,s,.5);rapid40(-25.6,26.5,s*4.4,-s*.7);radome(-44.6,26.5,s*4.4,.85,.6);whip(-46,26.5,s*5.6,9,-1.2,s*1.8);
 rail([[-23.9,26.5,0],[-23.9,26.5,s*4.4],[-25.6,26.5,s*6],[-44.8,26.5,s*6]],1,wire,1.8,.04)});
panel(MK,'F',0,37.6,2.6,2.2);row(MK,'F',-1.8,1.8,3,34.4,.5,.5,gl,.14);ladder(-24.9,26.5,33,1.6);
fuse(()=>{plate(MK.o(-37.6,-24,4.9),42.7,43,trim,root,0);plate(MK.o(-37.3,-24.3,4.6),42.98,43.08,deck,root,0);bx(9,.16,8.6,trim,-30,34.2,0)});
SD.forEach(s=>{rail([[-24.2,43.1,0],[-24.2,43.1,s*2.8],[-26.2,43.1,s*4.6],[-35.8,43.1,s*4.6],[-37.4,43.1,s*3]],1,wire,1.5,.04);rail([[-25.6,34.4,0],[-25.6,34.4,s*4.2],[-34.4,34.4,s*4.2]],1,wire,1.5,.04);radome(-26.4,43.05,s*3.2,.55,.4);whip(-36.4,43.05,s*3.8,6,-.6,s*1.6)});
airSearch(-29.6,43.05,0,1.12,-.75);
// pole mast with yards behind the search radar
fuse(()=>{SD.forEach(s=>bar([-35.6,43,s*1.1],[-35.6,48.6,0],.12,trim));bar([-34.4,43,0],[-35.6,48.6,0],.12,trim);bar([-35.6,43,0],[-35.6,55.4,0],.2,trim,root,8);cy(.42,.42,.9,dome,-35.6,55.2,0,root,12);cy(.7,.6,.14,trim,-35.6,52,0,root,14)});yard(-35.6,49.6,5.6,.6);yard(-35.6,53,3.6,.4);bars(-24.8,34.35,0,2.4,.3);
// ---- after superstructure: director, close-in guns
const S2=blk(-61.6,-46.4,5.8,21.8,25.4,sup,.4,.2,.3,[1.4,1.4]);roof(S2,deck,.1,.2);walls(S2,-59.6,-48.4,{ports:[2],doors:[-50,-58],dress:0});
{cy(1.7,2,1.5,sup,-53,25.4,0,root,20);const g=N(group(-53,26.85,0),'director_2');g.rotation.y=PI;fuse(()=>{cy(1.8,1.8,.3,dkg,0,-.02,0,g,20);frustum([[-1.9,-1.6],[1.6,-1.6],[2.1,-1],[2.1,1],[1.6,1.6],[-1.9,1.6]],[[-1.7,-1.4],[1,-1.4],[1.4,-.9],[1.4,.9],[1,1.4],[-1.7,1.4]],.25,2.3,sup,g);SD.forEach(s=>{const o=cy(.34,.4,2,sup,-.2,0,s*2.4,g,12);o.rotation.x=s*PI/2;o.position.y=1.2;bx(.8,.8,.6,sup,-.2,.8,s*3.4,g);bx(.08,.4,.4,gl,.22,1,s*3.4,g)});bx(.1,.4,1.6,gl,1.85,1.3,0,g);tube(.9,1,.4,dome,1.3,2.75,0,g,16);bx(.6,.5,1,trim,.9,2.25,0,g)},g)}
SD.forEach(s=>{rapid40(-58.2,25.5,s*3.7,PI+s*.5);rail([[-61.2,25.5,0],[-61.2,25.5,s*4.4],[-60,25.5,s*5.4],[-46.8,25.5,s*5.4]],1,wire,1.7,.04);tilt(-48.8,25.5,s*4.2,-s*1.6,1.1);tri152(-52.6,DY+1,s*11.8,DY,PI);for(let i=0;i<3;i++)raft(-51.4-i*1.7,21.9,s*7.2,white);whip(-61,25.5,s*4,8,-1,s*1.4);
 rail([[-62.5,21.9,0],[-62.5,21.9,s*7.8],[-47,21.9,s*7.8]],1,wire,1.8,.04);sadral(-66.6,DY,s*9.6,PI+s*.9);clutter(-61,-58.6,s*10.4,s*13.6,x=>dk(x),2,[[-52.6,s*11.8,7]]);door(M0,'A',s*5.6,DY+.1);louv(M0,'A',s*3.2,17.9,2,1.7)});
clutter(-52,-47.6,-2.6,2.6,25.5,3,[[-53,0,2.6]]);
tri152(-68.4,21.4,0,DY,PI);
fuse(()=>{const b=blk(-72.6,-62.8,4.6,DY-.1,19.8,sup,.2,0,.2,[.01,1.4]);roof(b,deck,.1,.2);SD.forEach(s=>{const f=s>0?'S':'P';door(b,f,-66,DY);door(b,f,-70.6,DY);louv(b,f,-68.4,17.7,2,1.4)})});
// ---- vertical launchers let into the quarterdeck: eight modules of eight
vls(-87.6,-75.6,6.2,1.5,(g,h)=>{for(let i=0;i<4;i++)SD.forEach(s=>{const x=(i-1.5)*2.85;cells(g,h,x,s*3,2,4,1.12,1.18,lid);bx(.2,.16,4.9,trim,x+1.36,h-.02,s*3,g)});bx(11.6,.2,.5,dkg,0,h-.02,0,g);SD.forEach(s=>{for(let i=0;i<5;i++){bx(1.4,.8,.1,trim,-4.6+i*2.3,h-1.2,s*6.2,g);bx(1.1,.55,.14,dkg,-4.6+i*2.3,h-1.08,s*6.2,g)}})});
clutter(-88,-74,-15,-7.6,x=>dk(x),8);clutter(-88,-74,7.6,15,x=>dk(x),8);SD.forEach(s=>ladder(-75.5,DY,DY+1.4,s*4));
// ---- flight deck on the quarterdeck, over the old seaplane hangar and its lift
const FY=fdeck(-123.4,-90,-110.6,6.4,DY,.8);nh90(-109.6,FY,0,.05);
fuse(()=>{const x=-96.2;bx(7.4,.07,8.4,lid,x,FY-.01,0);SD.forEach(s=>{bx(7.7,.1,.22,blk0,x,FY-.01,s*4.3);bx(.22,.1,8.8,blk0,x+s*3.8,FY-.01,0);for(let i=0;i<4;i++)bx(.05,.09,8.2,dkg,x-2.7+i*1.8,FY-.01,0)})});
fuse(()=>{const x=-123.75;bx(.24,3.4,7,trim,x,11.2,0);bx(.28,3,6.6,dkg,x-.04,11.4,0);for(let i=0;i<6;i++)bx(.32,.08,6.5,trim,x-.06,11.7+i*.46,0)});
} });
