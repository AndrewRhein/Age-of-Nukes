// Jacques Chevallier class force support ship, fitted out as the fleet's repair ship. 1 unit = 1 m: 194 m long, 27.6 m beam, 9 m draft.
// Bridge block forward, two replenishment gantries, a small repair dock with a launch on the blocks, workshops, hangar and deck aft.
registerVehicle({ id:'fr-tender', nation:'France', name:'Jacques Chevallier', role:'Support and repair ship with replenishment gantries, workshops and a deck dock', naval:true, draft:9,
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
const flush=(x0,x1,y0,y1,c,a=0,b=0,n=0,ins=.14)=>{const e=x1-n*.85,w=x=>zAt(Math.min(x,e),dk(Math.min(x,e)))-ins,X=[];range(x0,e,4.5,x=>X.push([x,w(x)]));if(n)X.push([x1,w(e)-n]);
 const L=x1-x0,o=(t,d=0)=>{const P=X.map(([x,z])=>[clamp((x-x0)/L)*(L-(a+b)*t-2*d)+x0+a*t+d,z-c*t-d]);return[...P.map(([x,z])=>[x,-z]),...P.slice().reverse()]};
 frustum(o(0),o(1),y0,y1,sup);const t=y=>(y-y0)/(y1-y0);return{x0,x1,w:w((x0+x1)/2),y0,y1,a,b,c,ch:n,p:root,o,Z:(y,u=(x0+x1)/2)=>w(u)-c*t(y),F:y=>x1-b*t(y),A:y=>x0+a*t(y)}};
const lay=(b,m=deck,ins=.25)=>plate(b.o(1,ins),b.y1-.02,b.y1+.1,m,root,0);
const redge=(b,x0,x1,st=4)=>SD.forEach(s=>{const P=[],y=b.y1+.05;range(x0,x1,st,x=>P.push([x,y,s*(b.Z(b.y1,x)-.18)]));rail(P,1,wire,2,.04)});
const panel=F((b,f,u,y,w,h,m=arr)=>{hang(b,f,u,y-.1,w+.2,h+.2,trim,.18);hang(b,f,u,y,w,h,m,.28);hang(b,f,u,y+h/2-.03,w,.06,trim,.34);hang(b,f,u,y,.06,h,trim,.34)});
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
const buoy=F((x,y,z,s)=>{const o=add(memo('to',()=>new T.TorusGeometry(.3,.085,6,14)),dome,x,y+.62,z);bx(.5,.09,.14,dkg,x,y+.24,z);bar([x-.2,y-.03,z],[x-.2,y+.3,z],.035,wire,root,4);bar([x+.2,y-.03,z],[x+.2,y+.3,z],.035,wire,root,4)});
const davit=F((x,y,z,s,h=2.2)=>{cy(.13,.17,h,trim,x,y-.05,z,root,8);bar([x,y+h-.1,z],[x+.2,y+h+.45,z+s*1.1],.09,trim,root,6);bar([x+.2,y+h+.45,z+s*1.1],[x+.2,y+h-.5,z+s*1.1],.025,dkg);cy(.2,.2,.3,dkg,x,y+.7,z+s*.1,root,8)});
const trunk=F((b,f,us,y0,y1)=>us.forEach(u=>{const n=5;for(let i=0;i<n;i++)hang(b,f,u,lerp(y0,y1,i/n),.16,(y1-y0)/n,trim,.2);for(let i=0;i<n;i++)hang(b,f,u,lerp(y0,y1,(i+.5)/n),.5,.08,dkg,.28)}));
const stair=F((x0,y0,x1,y1,z)=>{SD.forEach(d=>{bar([x0,y0,z+d*.35],[x1,y1,z+d*.35],.06,trim,root,4);bar([x0,y0+.95,z+d*.35],[x1,y1+.95,z+d*.35],.035,wire,root,4);bar([x0,y0,z+d*.35],[x0,y0+.95,z+d*.35],.035,wire,root,4)});const n=Math.round((y1-y0)/.28);for(let i=1;i<n;i++)bx(.24,.05,.7,dkg,lerp(x0,x1,i/n),lerp(y0,y1,i/n),z)});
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
// flat bedstead aerial for long-wave search
const bedstead=(x,y,z,W,ry)=>{cy(.45,.6,.8,trim,x,y-.05,z,root,12);const r=N(group(x,y+.7,z),'radar_'+(++rn));r.rotation.y=ry;fuse(()=>{cy(.4,.45,.4,dkg,0,-.05,0,r,12);bx(.5,.3,1.4,trim,0,.3,0,r);for(let i=0;i<5;i++)bar([0,.5+i*.62,-W/2],[0,.5+i*.62,W/2],i%4?.05:.09,trim,r,4);const n=Math.round(W/.75);for(let i=0;i<=n;i++){const u=-W/2+W*i/n;bar([0,.5,u],[0,2.98,u],i%4?.04:.075,trim,r,4);if(i<n)for(let j=0;j<4;j++)bar([0,.8+j*.62,u+.37],[.65,.8+j*.62,u+.37],.035,wire,r,3)}SD.forEach(s=>bar([-.6,.4,s*.4],[0,2.6,s*W*.3],.06,trim,r));bar([-.6,.4,0],[0,2.9,0],.07,trim,r)},r)};
const WL=9,DY=17,H={draft:WL,xs:y=>-96.7+Math.max(0,WL-y)*1.05,xb:y=>y>WL?90.2+(y-WL)*.56:90.2-(WL-y)*.35,yd:s=>DY+(s>.72?3.3*Math.pow((s-.72)/.28,1.6):0),
 bw:s=>13.1*(s<.28?lerp(.78,1,Math.sin(s/.28*PI/2)):s<.62?1:1-Math.pow((s-.62)/.38,2.1)),bd:s=>13.55*(s<.2?lerp(.95,1,Math.sin(s/.2*PI/2)):s<.68?1:1-Math.pow((s-.68)/.32,2.7)),yk:s=>s<.24?6.2*Math.pow((.24-s)/.24,1.4):0};
hull({num:'725',nx:66,ny:12.4,nh:3.4,bul:1.1,bs:.88,bulb:[87.4,2.5,2.2],tb:.6,team:[[-96,88]],ports:[[-64,62,4.2,3.2]],moor:[[82,84.4],[86.6,88.6],[-96,-93.6],[-91,-88.6]],anc:85,prop:[-82,3,5.4,2.7,-52],bk:[-34,40,1.8,.35],seam:10,st:9,
 bol:[84,76,69,-40,-73,-94],ck:1.1,cap:78.6,brk:73,rail:[[66,87]],fz:[67,86]});
const boatM=M(0xa2583a),buff=paint(0x7d7b72),yel=paint(0x76705a),oliv=paint(0x545a4e),rustB=paint(0x5a473f),brz=M(0x645a45),tk=paint(0x54483a);
// rectangular cabin windows with frames
const wins=F((b,f,u0,u1,st,y,w=.9,h=.95)=>range(u0,u1,st,u=>{hang(b,f,u,y-.08,w+.16,h+.16,trim,.12);hang(b,f,u,y,w,h,gl,.17)}));
// side shell doors
SD.forEach(s=>fuse(()=>{[[-52,5.4],[2,3.4],[38,3]].forEach(([x,w])=>{patch(x-.14,x+w+.14,10.6,14.4,seam,s,.1);patch(x,x+w,10.74,14.26,trim,s,.16);patch(x+w/2-.05,x+w/2+.05,10.74,14.26,seam,s,.2)});range(-70,58,12,x=>patch(x,x+.55,10.1,10.55,dkg,s,.12))}));
// ---- foredeck
fuse(()=>{bx(2,.34,1.4,trim,87.4,dk(87.4)-.05,0);SD.forEach(s=>{hatch(74.6,dk(74.6),s*5,1.4);vent(72,dk(72),s*7.6,1.5);vent(80.6,dk(80.6),s*4.6,1.3);reel(75.6,dk(75.6),s*7.4);locker(70.6,dk(70.6),s*4,2)});const x=82.6,y=dk(x);cy(.24,.36,7,sup,x,y-.05,0,root,10);bx(.8,.14,1.8,trim,x,y+5,0);[-.6,.6].forEach(z=>bx(.4,.34,.34,mats.lamp,x,y+5.1,z))});
clutter(67.6,72,-9,9,x=>dk(x),9);clutter(74,82,-5,5,x=>dk(x),7,[[78.6,0,3],[82.6,0,1.4]]);
// ---- bridge block: hull-wide base, two cabin decks, bridge with wings out to the ship's side
const A=flush(31,66,DY-.1,20.8,.25,.1,.9,4,.1);lay(A);redge(A,32,60);
const B1=blk(33,63.6,12,20.8,24.2,sup,.2,.7,.15,[3.6,1]),B2=blk(34.6,62.4,11.3,24.2,27.6,sup,.2,.7,.15,[3.4,1]),B3=blk(40,61.4,10.9,27.6,31.4,sup,.4,1.5,.2,[3.2,1.2]);[B1,B2].forEach(b=>roof(b,deck,.1,.25));roof(B3,deck,.12,.2);
['S','P'].forEach(f=>{const s=f=='S'?1:-1;wins(A,f,33.6,58,2.7,18.7);wins(B1,f,35,58,2.5,22.2);wins(B2,f,36.6,57,2.5,25.6);door(B1,f,46.2,20.95);door(B1,f,33.9+.6,20.95);door(B2,f,43.7,24.35);louv(B2,f,35.6+.1,24.7,1.4,1.4);
 fuse(()=>range(34,62,2.9,x=>[A,B1,B2].forEach(b=>{if(x<b.x1-4)bar([x,b.y0+.1,s*(b.Z(b.y0+.1,x)+.02)],[x,b.y1-.1,s*(b.Z(b.y1-.1,x)+.02)],.05,seam)})));
 strip(B3,f,47,56.6,9,29.1,1.25,trim);door(B3,f,44.8,27.75);
 fuse(()=>{bx(6.4,.24,3.2,trim,53.6,27.5,s*12.1);bx(6.4,3.5,2.6,sup,53.6,27.7,s*12.1);for(const u of[-2,0,2])bx(1.7,1.2,2.68,gl,53.6+u,29.2,s*12.1);bx(6.5,1.2,2.1,gl,53.6,29.2,s*12.3);bx(6.6,.14,2.8,deck,53.6,31.2,s*12.1);for(const u of[51.4,55.8])bar([u,27.5,s*13.1],[u,24.4,s*11.4],.16,sup,root,6)});light(55.6,31.3,s*12.4,s)});
wins(A,'F',-6,6,3,18.8);wins(B1,'F',-7.4,7.4,2.47,22.2);wins(B2,'F',-6.8,6.8,2.27,25.6);strip(B3,'F',-6.6,6.6,10,29.1,1.25,trim);cornerGlass(B3,29.1,1.25);[[B1,22.2],[B2,25.6]].forEach(([b,y])=>SD.forEach(s=>{const q=wallAt(b,1,s,y+.5);[-1.1,1.1].forEach(z=>bx(.18,.95,.9,gl,0,-.45,z,q))}));
wins(B1,'A',-9,9,3,22.1);wins(B2,'A',-8,8,2.7,25.5);[-5,5].forEach(z=>{door(A,'A',z,DY+.1);louv(A,'A',z*1.9,17.6,2.4,1.8);door(B3,'A',z,27.7)});
SD.forEach(s=>{rail([[62.7,24.3,0],[62.7,24.3,s*7.6],[59.6,24.3,s*11.4],[34.6,24.3,s*11.4]],1,wire,1.9,.04);rail([[61.5,27.7,0],[61.5,27.7,s*7.6],[58.6,27.7,s*10.8]],1,wire,1.8,.04);rail([[35,27.7,0],[35,27.7,s*10.8],[49,27.7,s*10.8]],1,wire,1.9,.04);rail([[59.6,31.5,0],[59.6,31.5,s*7],[57,31.5,s*10.2],[41,31.5,s*10.2],[40.8,31.5,0]],1,wire,1.8,.04);
 radome(43.4,31.45,s*7.6,1.6,1.1);radome(51,31.45,s*7.8,.7,.6);whip(41.4,31.5,s*9.8,8,-1,s*1.4);whip(58,31.5,s*7.4,7,.6,s*1.2);for(let i=0;i<5;i++)raft(36+i*1.8,27.7,s*10.2,white);decoy(38.4,31.4-3.7,s*7,-s*1.5)});
bx(1,.08,8,tm,58,31.5,0);clutter(42,57,-6,6,31.5,9,[[48.6,0,4],[43.4,7.6,2],[43.4,-7.6,2]]);clutter(35.6,39.4,-6.6,6.6,27.7,7);
// foremast: tapered tower, platforms, radars, yards
{const x=48,TM=blk(x-2.4,x+2.4,2.2,31.4,41.4,sup,1.1,1.3,1.1,[.7,.7]);walls(TM,x-1,x+1,{doors:[x],dress:0,flush:1});fuse(()=>{bx(4,.16,4,trim,x+.6,36,0);cy(1.4,1.2,.18,trim,x,41.35,0,root,16);cy(.3,.42,6,trim,x,41.4,0,root,10);cy(.6,.6,1,dome,x,47.3,0,root,14)});rail([[x+2.5,36.15,0],[x+2.5,36.15,1.8],[x-1.2,36.15,1.8]],1,wire,1.3,.035);rail([[x+2.5,36.15,0],[x+2.5,36.15,-1.8],[x-1.2,36.15,-1.8]],1,wire,1.3,.035);bars(x+1.9,36.15,0,3.6,.4);bars(x,41.5+.02,0,2.8,-.5);yard(x,43.4,4.8,.6);yard(x,45.6,3.2,.45);ladder(x-2.1,31.6,41,0,0);SD.forEach(s=>panel(TM,s>0?'S':'P',x,33.2,1.6,1.4))}
// ---- ship's boats under davits beside the block, fenders hung over the side
const lboat=(x,y,s)=>{const g=N(group(x,y,s*12.1),'lifeboat');fuse(()=>{loft([[-4.5,.45,1,.35],[-4,0,1.1,1],[-1.5,-.25,1.1,1.4],[2,-.25,1.1,1.4],[3.8,.15,1.15,.9],[4.7,.75,1.25,.15]],boatM,g,.3);loft([[-4.2,.95,1.25,.7],[-3.2,.95,1.9,1.15],[2.2,.95,1.9,1.15],[3.9,1,1.3,.55]],boatM,g,.35);bx(1.1,.6,1,boatM,-2.2,1.75,0,g);for(let i=0;i<5;i++)bx(.5,.24,2.34,gl,-2.4+i*1.1,1.28,0,g);bx(8.4,.12,2.9,trim,0,.86,0,g);
 [-3,2.7].forEach(u=>{bar([u,-1.4,-s*1.7],[u,2.4,-s*1.7],.17,sup,g,6);bar([u,2.4,-s*1.7],[u,3.1,-s*.9],.17,sup,g,6);bar([u,3.1,-s*.9],[u,3,s*.1],.15,sup,g,6);bar([u,3,0],[u,1.2,0],.05,dkg,g);bar([u,-1.4,-s*1.7],[u,-.3,-s*.4],.15,sup,g,6);bx(.7,.2,1.1,trim,u,-1.5,-s*1.6,g)})},g)};
SD.forEach(s=>{lboat(40,22.2,s);clutter(47,58,s*12.4,s*12.8,20.9,3)});
// ---- replenishment gantries: braced towers either side, bridge beam, outboard arms with looped hoses
const ras=(x,n)=>{const T0=DY,T1=DY+20;SD.forEach(s=>{const z=s*8.2;fuse(()=>{for(const k of[1,-1]){frustum([[x+k*2.9-.65,z-.7],[x+k*2.9+.65,z-.7],[x+k*2.9+.65,z+.7],[x+k*2.9-.65,z+.7]],[[x+k*1.5-.5,z-.55],[x+k*1.5+.5,z-.55],[x+k*1.5+.5,z+.55],[x+k*1.5-.5,z+.55]],T0-.1,T1,sup);bx(2.2,.5,2.2,trim,x+k*2.9,T0-.05,z)}
  const L=h=>lerp(2.9,1.5,h/20);[4.4,8.8,13.2,17.2].forEach((h,i)=>{bx(L(h)*2,.4,.5,sup,x,T0+h,z);const p=i?[4.4,8.8,13.2][i-1]:0,q=i%2?1:-1;if(i)bar([x+q*L(p),T0+p+.2,z],[x-q*L(h),T0+h+.1,z],.16,sup,root,6)});
  // work platform, winch and control cab
  bx(5.6,.18,2.6,trim,x,T0+8.7,z+s*.9);bx(2,2,1.5,sup,x-1.4,T0+8.85,z+s*.6);bx(1.7,.8,.1,gl,x-1.4,T0+9.8,z+s*1.4);bx(.1,.8,1.2,gl,x-.36,T0+9.8,z+s*.6);
  bx(1.2,1.4,2.4,trim,x+.2,T0-.05,z-s*.1);const w=cy(.75,.75,1.7,dkg,x+.2,0,z,root,16);w.rotation.x=PI/2;w.position.y=T0+1.9;for(const d of[-.9,.9]){const o=cy(.95,.95,.1,trim,x+.2,0,z+d,root,16);o.rotation.x=PI/2;o.position.y=T0+1.9}
  // outboard arm with stay and head sheaves
  frustum([[x-.75,Math.min(z,s*13.4)],[x+.75,Math.min(z,s*13.4)],[x+.75,Math.max(z,s*13.4)],[x-.75,Math.max(z,s*13.4)]],[[x-.55,Math.min(z,s*13.4)],[x+.55,Math.min(z,s*13.4)],[x+.55,Math.max(z,s*13.4)],[x-.55,Math.max(z,s*13.4)]],T1-1.6,T1-.7,sup);bar([x,T1+2.2,z],[x,T1-.7,s*13],.12,trim,root,6);bar([x,T1-1.5,s*12.6],[x,T1-7,z+s*.4],.17,sup,root,6);bx(1.5,.9,.6,dkg,x,T1-2.3,s*13);
  // sliding block rail on the outer face
  bx(.5,15.6,.3,dkg,x+1.1,T0+2,z+s*.9);bx(1,1.4,.7,yel,x+1.1,T0+11.6,z+s*1.1)});
 // three hoses in hanging loops
 fuse(()=>{for(let h=0;h<2;h++){const u=x-.9+h*1.7;let p=null;const pts=[[T1-1.7,9.3],[T1-6.4,9.9],[T1-9.2,10.5],[T1-6.6,11.1],[T1-2.1,11.5],[T1-5.6,12],[T1-7.6,12.5],[T1-5.8,12.9],[T1-2.2,13.1]];pts.forEach(q=>{const c=[u,q[0],s*q[1]];if(p)bar(p,c,.17,blk0,root,7);p=c});for(const z2 of[9.3,11.5,13.1])bx(.8,.35,.4,trim,u,T1-2,s*z2);bar([u,T1-1.7,s*9.3],[u,T0+9,s*8.9],.17,blk0,root,7)}});
 rail([[x-2.7,T0+8.9,z+s*.2],[x-2.7,T0+8.9,z+s*2.1],[x+2.7,T0+8.9,z+s*2.1],[x+2.7,T0+8.9,z+s*.2]],1,wire,1.6,.04);ladder(x-2.35,T0+.2,T0+8.6,z-s*.9);light(x+2.1,T1+.1,z,s)});
 fuse(()=>{bx(3.8,1.5,17.6,sup,x,T1-1.2,0);bx(4.1,.14,17.9,trim,x,T1+.25,0);for(let i=-3;i<=3;i++)bx(3.9,1.3,.14,trim,x,T1-1.1,i*2.4);SD.forEach(s=>{bar([x,T1-1,s*3],[x,T1-5,s*7.8],.2,sup,root,6);bx(2.4,2.4,2.4,sup,x,T1+.2,s*8.2);cy(.4,.5,.6,trim,x,T1+2.5,s*8.2,root,12);bx(1.2,.7,1,yel,x,T1-2,s*1.7)});cy(.12,.18,5,trim,x,T1+.3,0,root,8)});
 SD.forEach(k=>rail([[x+k*1.9,T1+.4,-7],[x+k*1.9,T1+.4,7]],1,wire,1.9,.04));
 // valve manifold and winch house at the foot
 fuse(()=>{const g=blk(x-2.6,x+2.6,4,DY-.1,DY+3.2,sup,.1,.1,.1,.5);roof(g,deck,.08,.2);door(g,'F',0,DY+.05);door(g,'A',0,DY+.05);louv(g,'S',x,DY+.9,2.4,1.5);louv(g,'P',x,DY+.9,2.4,1.5)});SD.forEach(s=>{vent(x-1.4,DY+3.25,s*2,1.4);fuse(()=>{for(let i=0;i<4;i++){const u=x-4.4-i*.0,z=s*(10.2+i*.75);bx(1.2,.3,.5,trim,u,DY-.05,z);cy(.2,.2,1,lid,u,DY+.2,z,root,8);const o=cy(.32,.32,.12,rustB,u,0,z+.3,root,10);o.rotation.x=PI/2;o.position.y=DY+1}})})};
ras(20,1);ras(-4,2);
// ---- cargo deck: pipe trunk, stores hatches, containers, big stores crane
const kcrane=(x,y,z,h,ry,L,el)=>{const g=N(group(x,y,z),'crane');fuse(()=>{cy(1.15,1.4,h,sup,0,-.05,0,g,18);cy(1.5,1.5,.3,trim,0,h-.4,0,g,18);for(let i=0;i<Math.floor(h/.45);i++)bx(.05,.05,.5,wire,-1.42+.02*i*0,.3+i*.45,0,g)},g);const t=group(0,h,0,g);t.rotation.y=ry;fuse(()=>{cy(1.35,1.35,.4,dkg,0,-.1,0,t,18);bx(2.6,2,2.2,sup,-.5,.25,0,t);bx(1.4,1.7,1,sup,.6,.5,1.45,t);bx(.1,.9,.8,gl,1.32,1.1,1.45,t);bx(1,.9,.08,gl,.6,1.1,1.97,t);bx(1.5,1.4,1.8,trim,-2.3,.4,0,t);
 const b=group(.5,1.7,0,t);b.rotation.z=el;frustum([[0,-.6],[L,-.35],[L,.35],[0,.6]],[[0,-.6],[L,-.35],[L,.35],[0,.6]],-.35,.55,buff,b);for(let i=1;i<7;i++)bx(.12,1,1.26-i*.07,trim,L*i/7,-.4,0,b);bx(1,.9,.9,dkg,L,-.4,0,b);bar([1,-1.3,0],[L*.42,-.4,0],.22,steel,b,8);bar([-1.6,1.6,0],[L*.96,.7,0],.05,dkg,b);bar([-1.6,1.6,0],[0,.3,.4],.14,trim,b,6);bar([-1.6,1.6,0],[0,.3,-.4],.14,trim,b,6);
 const hx=Math.cos(el)*L+.5,hy=Math.sin(el)*L+1.7;bar([hx,hy-.3,0],[hx,hy-5,0],.045,dkg,t);bx(.6,.9,.5,yel,hx,hy-5.8,0,t);bar([hx,hy-5.8,0],[hx,hy-6.4,0],.1,dkg,t)},t)};
kcrane(8.4,DY,-8.6,7,PI/2-1.3,16,.32);
const cont=(x,y,z,m,L=6.06)=>fuse(()=>{bx(L,2.5,2.4,m,x,y,z);for(let i=0;i<=Math.round(L/.55);i++)SD.forEach(s=>bx(.16,2.2,.08,m,x-L/2+.2+i*(L-.4)/Math.round(L/.55),y+.15,z+s*1.22));SD.forEach(s=>{[0,2.38].forEach(h=>bx(L+.06,.14,.14,trim,x,y+h,z+s*1.18));SD.forEach(k=>bx(.16,2.56,.16,trim,x+k*(L/2-.05),y,z+s*1.16))});bx(.06,2.1,2,trim,x+L/2+.02,y+.2,z);for(const q of[-.5,.5])bx(.1,2,.06,wire,x+L/2+.05,y+.25,z+q)});
[[-1,0,oliv],[-1,1,can],[1,0,can],[1,1,rustB]].forEach(([s,l,m])=>cont(27.2,DY+.02+l*2.58,s*1.4+.0,m));cont(27.2,DY+.02,4.3,oliv);cont(27.2,DY+.02,-4.3,can);cont(8.2,DY+.02,8.9,can);cont(8.2,DY+.02,11.5,oliv);cont(8.2,DY+2.6,10.2,rustB);
fuse(()=>{for(const x of[10.8,4.9]){bx(5.2,1.1,7,trim,x,DY-.05,0);bx(4.9,.16,6.7,lid,x,DY+1.03,0);for(let i=-2;i<=2;i++)bx(4.9,.14,.12,dkg,x,DY+1.18,i*1.4);SD.forEach(s=>bx(.4,.5,.4,dkg,x+s*1.6,DY+1.1,3.6))}});
// fuel lines running along both sides of the deck
SD.forEach(s=>{pipes(-11,30,DY+.02,s*5.6,.16);pipes(-11,30,DY+.02,s*6.4,.12);rail(edge(-37,30.6,4.6,.22,s),1.05,wire,2.3,.045);for(let i=0;i<4;i++)buoy(-30+i*17.6,DY,s*12.7,s);clutter(12.6,16,s*8.6,s*11.8,DY,3);clutter(22.6,30,s*9.8,s*12,DY,5,[[20,s*8.2,4]]);
 // rubber fenders lashed at the deck edge
 fuse(()=>{for(const x of[-9.4,14]){tube(.95,.95,4.4,blk0,x-2.2,DY+1.05,s*11.8,root,14);for(const u of[-2.1,0,2.1])tube(1.01,1.01,.16,dkg,x+u-.08,DY+1.05,s*11.8,root,14);bx(4,.3,1.2,trim,x,DY-.05,s*11.8)}})});
// ---- repair dock on the after cargo deck: U-shaped walls, keel blocks, a launch on the shores, travelling hoist
const D0=-36,D1=-13.6,DC=(D0+D1)/2,DL=D1-D0,wh=4.6,zw=5.7;
fuse(()=>{bx(DL,.6,zw*2+1.6,trim,DC,DY-.05,0);bx(DL-.4,.08,zw*2-1.5,deck,DC,DY+.55,0);for(let i=0;i<8;i++)bx(.08,.05,zw*2-1.6,seam,D0+1.6+i*2.8,DY+.62,0)});
SD.forEach(s=>{const w=blk(D0,D1,.85,DY+.5,DY+wh,sup,0,0,.12,0,group(0,0,s*zw));const f=s>0?'S':'P',q=s>0?'P':'S';fuse(()=>{for(let i=0;i<9;i++)hang(w,f,D0+1.4+i*2.45,DY+.6,.2,3.8,trim,.22);for(let i=0;i<9;i++)hang(w,q,D0+1.4+i*2.45,DY+.6,.2,3.8,trim,.22);door(w,f,D1-3.9,DY+.55);door(w,f,D0+5,DY+.55);for(let i=0;i<4;i++)hang(w,f,D0+7.6+i*2.45,DY+2.6,.5,.5,gl,.2);hang(w,q,DC,DY+3.6,DL-1,.22,dkg,.34);for(let i=0;i<5;i++)hang(w,q,D0+2.7+i*4.6,DY+4,.4,.25,mats.lamp,.4)});
 fuse(()=>{bx(DL,.14,2,deck,DC,DY+wh,s*zw);bx(DL,.16,.16,steel,DC,DY+wh+.12,s*(zw-.35));bx(DL-1,.4,.05,trim,DC,DY+wh-.62,s*(zw+.82))});rail([[D0+.2,DY+wh+.12,s*(zw+.8)],[D1-.2,DY+wh+.12,s*(zw+.8)]],1,wire,2,.04);stair(D1+3.1,DY,D1+.1,DY+wh+.1,s*(zw+.1))});
// the launch: grey sides, red bottom, wheelhouse, propeller off
{const g=N(group(DC-.4,DY+1.55,0),'workboat');fuse(()=>{loft([[-7.6,1,1.55,1.7],[-7,.35,1.6,1.95],[-2,.05,1.65,2.15],[3,0,1.7,2.05],[5.8,.35,1.85,1.3],[7.6,1.1,1.95,.25]],low,g,.4);loft([[-7.62,1.5,2.5,1.85],[-2,1.55,2.55,2.3],[3,1.6,2.75,2.25],[6,1.7,3.05,1.5],[8.3,1.9,3.35,.16]],hullM,g,.12);loft([[-7.4,2.45,2.62,1.7],[-2,2.5,2.68,2.1],[3,2.7,2.88,2.05],[6,2.98,3.16,1.3]],deck,g,.2);
  frustum([[-2.6,-1.4],[2.4,-1.4],[2.4,1.4],[-2.6,1.4]],[[-2.4,-1.25],[1.8,-1.25],[1.8,1.25],[-2.4,1.25]],2.6,4.9,sup,g);bx(3.9,.12,2.8,trim,-.35,4.88,0,g);bx(.12,.8,2.2,gl,2.02,3.8,0,g).rotation.z=.26;SD.forEach(s=>{for(let i=0;i<3;i++)bx(.9,.7,.08,gl,-1.6+i*1.25,3.85,s*1.32,g)});bar([-1.6,4.9,0],[-1.6,7,0],.07,trim,g,6);bx(.2,.16,1.3,white,-1.5,6.1,0,g);bx(1.8,.6,1.6,trim,-4.6,2.55,0,g);bx(1.5,.1,1.3,lid,-4.6,3.12,0,g);bar([-7.4,.55,0],[-5.4,.7,0],.12,steel,g,8);bx(.9,1.2,.12,low,-7.7,.2,0,g);
  range(-7,4.6,2.3,u=>SD.forEach(s=>bar([u,2.5,s*1.95],[u,3.4,s*1.95],.035,wire,g,4)));SD.forEach(s=>bar([-7,3.4,s*1.95],[4.6,3.5,s*1.95],.035,wire,g,4))},g);
 fuse(()=>{for(let i=0;i<8;i++){bx(.7,1.05,1.5,tk,D0+4+i*1.95,DY+.58,0);bx(.6,.2,1.2,dkg,D0+4+i*1.95,DY+1.5,0)}for(let i=0;i<5;i++)SD.forEach(s=>bar([D0+5+i*2.9,DY+3.6,s*2.25],[D0+5+i*2.9,DY+3,s*4.8],.11,tk,root,6));for(let i=0;i<3;i++)SD.forEach(s=>{bx(1.3,1,.9,i%2?oliv:trim,D0+3+i*7.4,DY+.55,s*3.9)});
  // staging planks along the boat
  bx(9,.1,.9,tk,DC-1,DY+2.5,-3.35);for(let i=0;i<4;i++)for(const d of[-.4,.4])bar([DC-5+i*2.7,DY+.55,-3.35+d],[DC-5+i*2.7,DY+3.5,-3.35+d],.05,wire,root,4);bar([DC-5,DY+3.5,-3.75],[DC+3.1,DY+3.5,-3.75],.045,wire,root,4)})}
// travelling hoist riding on the dock walls with an engine in its slings
{const x=-18.6,y=DY+wh+.2;fuse(()=>{SD.forEach(s=>{bx(3.6,.5,.7,dkg,x,y,s*(zw-.35));for(const k of[-1.4,1.4]){bar([x+k,y+.3,s*(zw-.35)],[x+k*.35,y+6,s*(zw-.35)],.2,yel,root,6);const o=cy(.32,.32,.3,steel,x+k,0,s*(zw-.35),root,12);o.rotation.x=PI/2;o.position.y=y+.2}bx(1.9,.24,.3,yel,x,y+3,s*(zw-.35))});for(const k of[-.55,.55])bx(.36,.8,zw*2+.6,yel,x+k,y+5.7,0);bx(1.9,.7,1.5,trim,x,y+6.45,1);bar([x,y+5.7,1],[x,y+2.2,1],.05,dkg);bx(.7,.6,.5,dkg,x,y+1.7,1);SD.forEach(k=>bar([x,y+1.8,1],[x+k*.9,y+.3,1],.035,dkg));bx(2.4,1,1.1,oliv,x,y-.7,1);bx(1.7,.45,.8,dkg,x,y+.28,1);for(let i=0;i<4;i++)cy(.12,.12,.35,steel,x-.7+i*.46,y+.7,1,root,8)});}
// ---- spare parts beside the dock: propellers, anchor, shafting, plate rack, gas bottles
const prop=(x,z,r,m=brz)=>fuse(()=>{bx(r*1.7,.3,r*1.7,tk,x,DY-.03,z);cy(r*.2,r*.27,r*.5,m,x,DY+.25,z,root,14);cy(r*.09,r*.14,r*.2,m,x,DY+.25+r*.48,z,root,10);for(let i=0;i<5;i++){const q=group(x,DY+.4+r*.12,z);q.rotation.y=i*PI*2/5;const b=group(0,0,0,q);b.rotation.x=.42;frustum([[r*.12,-r*.14],[r*.55,-r*.36],[r*.96,-r*.2],[r,r*.06],[r*.7,r*.3],[r*.12,r*.14]],[[r*.12,-r*.14],[r*.55,-r*.36],[r*.96,-r*.2],[r,r*.06],[r*.7,r*.3],[r*.12,r*.14]],0,.07,m,b)}});
prop(-18.4,10.4,2.1);prop(-23.4,10.4,1.8);prop(-17.6,-10.4,1.7,steel);
fuse(()=>{// shafts on a rack, spare anchor, pipes, plates on edge
 for(const x of[-34.6,-31.4,-28.2]){bx(.3,1.7,3,trim,x,DY-.03,10.4);}for(let i=0;i<3;i++)tube(.26,.26,8.6,steel,-35.8,DY+.55+0,9.5+i*.8,root,12);for(let i=0;i<4;i++)tube(.17,.17,8,i%2?rustB:lid,-35.5,DY+1.85,9.3+i*.5,root,10);
 bx(.45,.45,3.4,dkg,-23,DY+.2,-10.4);bx(2.8,.5,.5,dkg,-24.3,DY+.2,-10.4);for(const s of SD){const o=bx(1.7,.35,.7,dkg,-22.7,DY+.25,-10.4+s*1.7);o.rotation.y=s*.5}bx(3.6,.22,3.8,tk,-23.6,DY-.03,-10.4);
 for(let i=0;i<6;i++){const o=bx(4.4,2.2,.07,i%2?rustB:lid,-30.6,DY,-9.4-i*.28);o.rotation.x=-.08}for(const x of[-32.6,-28.6])bx(.2,2.4,2.6,trim,x,DY-.03,-10.2);
 for(let i=0;i<8;i++)cy(.16,.16,1.5,i%3?can:oliv,-35+(i%4)*.42,DY,-9.4-Math.floor(i/4)*.45,root,8);bx(2,.9,.1,trim,-34.4,DY+.2,-10.1);
 // welding set, work benches, cable drums
 for(const[x,z]of[[-13,8.6],[-26.6,-7.9]]){bx(1.8,1,.8,yel,x,DY+.05,z);bx(1.2,.3,.6,dkg,x,DY+1,z)}for(const[x,z]of[[-12.4,-8.6],[-27,8.2]]){for(const d of[-.45,.45]){const o=cy(.75,.75,.08,tk,x,0,z+d,root,16);o.rotation.x=PI/2;o.position.y=DY+.75}const o=cy(.5,.5,.8,blk0,x,0,z,root,14);o.rotation.x=PI/2;o.position.y=DY+.75}});
// ---- after block: workshops with open roller doors to the dock, hangar behind, twin funnels
const HB=24.4,C=flush(-70,-39,DY-.1,HB,.3,.3,.3);lay(C);redge(C,-69.4,-40);
['S','P'].forEach(f=>{const s=f=='S'?1:-1;wins(C,f,-60,-42,3,22);louv(C,f,-64.6,21,3,1.8);louv(C,f,-68+.2,21,2.4,1.8);door(C,f,-46.5,DY+.1);door(C,f,-61.5,DY+.1);fuse(()=>{hang(C,f,-54,DY+.4,7,3.4,seam,.12);hang(C,f,-54,DY+.5,6.8,3.2,trim,.2);for(let i=0;i<7;i++)hang(C,f,-54,DY+.75+i*.44,6.6,.07,dkg,.26);range(-69,-40,3.1,x=>bar([x,DY+.1,s*(C.Z(DY+.1,x)+.02)],[x,HB-.1,s*(C.Z(HB-.1,x)+.02)],.05,seam))});dress(C,-50,-41,DY+.2,2.6)});
// workshop fronts: dark bays, half raised shutters, benches and lathes just inside
fuse(()=>{const X=y=>C.F(y);for(const z of[-8.4,0,8.4]){bx(.3,5.2,5.6,trim,X(DY)+.02,DY,z);bx(.36,4.8,5,blk0,X(DY)+.03,DY+.05,z);bx(.5,1.9,5,can,X(DY)+.05,DY+3,z);for(let i=0;i<5;i++)bx(.56,.07,4.9,dkg,X(DY)+.05,DY+3.1+i*.36,z);bx(.9,.14,5.8,trim,X(DY)+.4,DY+5.2,z);bx(.5,.24,.5,mats.lamp,X(DY)+.5,DY+4.95,z);bx(.7,1.1,1.8,oliv,X(DY)+.2,DY+.05,z-1.2);bx(.7,1.3,.9,yel,X(DY)+.2,DY+.05,z+1.4)}});wins(C,'F',-11,11,2.75,22.6);
SD.forEach(s=>door(C,'F',s*12.3,DY+.1));bx(1.1,.1,8,tm,-40.2,HB+.08,0);
// cranes on the corners reaching over the dock
kcrane(-41.6,HB,10,4.4,-.35+.9,17,.42);kcrane(-41.6,HB,-10,4.4,-.12,15,.3);
// funnels side by side
SD.forEach(s=>{const G=group(0,0,s*7.2),FN=blk(-57.6,-48.6,3,HB,34.4,sup,1.6,1,.6,[1.2,1.2],G);const f=s>0?'S':'P';fuse(()=>['S','P'].forEach(q=>{hang(FN,q,-53.4,33,5,.4,tm,.12);door(FN,q,-51,HB+.05);for(let i=0;i<7;i++)hang(FN,q,-54,26.2+i*.36,3.4,.13,dkg,.3);hang(FN,q,-52.8,30,3,1.6,trim,.14);hang(FN,q,-52.8,30.15,2.7,1.3,dkg,.2)}));louv(FN,'F',0,27,2.8,2.4);louv(FN,'A',0,27,2.8,2.4);
 blk(-55.8,-49.8,2.2,34.35,35.7,blk0,.2,.2,.1,[.9,.9],G);fuse(()=>{for(const u of[-54.4,-52.6,-51]){cy(.62,.66,1,dkg,u,35.6,0,G,14);cy(.5,.5,.05,blk0,u,36.57,0,G,14)}bx(4.6,.14,.14,trim,-52.8,35.66,1.5,G)});
 whip(-59,HB+.1,s*11.4,9,-1.2,s*1.4);radome(-62.6,HB+.05,s*10.6,1.3,1);for(let i=0;i<5;i++)raft(-60.6+i*1.8,HB+.1,s*12.2,white);vent(-46.2,HB+.05,s*5,1.7);vent(-46.2,HB+.05,s*7.4,1.7)});
// deckhouse and after mast on the roof
const DH=blk(-64,-46.8,3.2,HB,27.8,sup,.2,.3,.15,[.6,.6]);roof(DH,deck,.1,.2);wins(DH,'S',-61.6,-49.4,2.4,25.9);wins(DH,'P',-61.6,-49.4,2.4,25.9);door(DH,'F',0,HB+.05);SD.forEach(s=>rail([[-47.4,27.9,0],[-47.4,27.9,s*2.7],[-63.4,27.9,s*2.7],[-63.4,27.9,0]],1,wire,1.8,.04));
{const x=-60;lattice(x,27.8,38,1.2,.5,5,.12);fuse(()=>{cy(.16,.22,14.6,trim,x,27.8,0,root,8);bx(2.2,.14,2.2,trim,x,38,0)});yard(x,36,3.6,.5);bars(x+1,38.1,.6,2.2,.4);cy(.4,.4,.7,dome,x,42.3,0,root,12)}
clutter(-57,-48.6,-2.4,2.4,27.9,6);clutter(-69,-65,-10,10,HB+.1,9,[[-62.6,10.6,2.6],[-62.6,-10.6,2.6]]);SD.forEach(s=>{clutter(-45,-41,s*2,s*6,HB+.1,3,[[-41.6,s*10,2.4],[-46.2,s*5,1],[-46.2,s*7.4,1],[-40.4,s*4,2.6]])});
// hangar doors and landing control
fuse(()=>{const y=DY+.1,X=C.A(DY+3);SD.forEach(s=>{bx(.34,6.2,6.4,trim,X+.06,y,s*5.4);bx(.4,6,6,lid,X,y+.02,s*5.4);for(let k=0;k<12;k++)bx(.46,.06,5.9,dkg,X-.01,y+.4+k*.48,s*5.4);door(C,'A',s*10.6,DY+.15);louv(C,'A',s*11.4,20.4,2.2,1.6);hang(C,'A',s*5.4,23.6,.6,.3,white,.4)});bx(1.6,1.6,3.4,sup,X+.2,21.8,0);bx(.12,.9,3,gl,X-.62,22.3,0);bx(1.8,.12,3.6,trim,X+.2,23.4,0);bx(1.4,1.1,1.4,sup,X+.2,DY+.1,0)});door(C,'A',0,DY+.15);
rail([[-69.5,HB+.1,-12.4],[-69.5,HB+.1,12.4]],1,wire,1.8,.04);
// ---- flight deck
const FY=fdeck(-96.2,-70.2,-83.4,6.6,DY,.3);nh90(-82.4,FY,0,.05);
fuse(()=>{const x=-96.75;bx(.2,4,7,trim,x,11,0);bx(.24,3.6,6.6,dkg,x-.03,11.2,0);for(let i=0;i<7;i++)bx(.28,.07,6.5,trim,x-.04,11.6+i*.46,0);SD.forEach(s=>{bx(.2,1,1.4,trim,x,13.6,s*8.4);bx(.24,.75,1.1,blk0,x-.02,13.72,s*8.4)})});
bar([-96.3,DY,0],[-96.8,DY+3.4,0],.06,wire,root,6);
} });
