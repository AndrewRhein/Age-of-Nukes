registerVehicle({ id:'jp-yamato', nation:'Japan', name:'Yamato', role:'Battleship with nine 46 cm guns', naval:true, draft:10.6,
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
const fy=v=>typeof v=='function'?v:()=>v;
const patch=(x0,x1,ya,yb,m,sd,out,n=1)=>{const o=[],A=fy(ya),Bb=fy(yb),P=(i,j)=>{const x=lerp(x0,x1,i/n),y=j<2?A(x):Bb(x);return[x,y,sd*(zAt(x,y)+(j%3?out:0))]};
 for(let i=0;i<n;i++)for(let j=0;j<3;j++)sd>0?quad(o,P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)):quad(o,P(i,j),P(i,j+1),P(i+1,j+1),P(i+1,j));return mesh(o,m)};
let railK=1; // raise above 1 on big ships to space rail posts and small wall fittings wider
const rail=(P,h,m,st=2,r=.06)=>{for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[2]-a[2]);for(const f of[.55,1])bar([a[0],a[1]+h*f,a[2]],[b[0],b[1]+h*f,b[2]],r,m,root,4);const n=Math.max(1,Math.round(L/st/railK));for(let j=0;j<=n;j++)if(j||!i){const t=j/n;bx(r*2,h,r*2,m,lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t))}}};
const edge=(x0,x1,st,ins,sd)=>{const P=[];range(x0,x1,st,x=>{const y=dk(x);P.push([x,y-.03,sd*(zAt(x,y)-ins)])});return P};
// superstructure block with sloped walls, and things hung on its walls
const blk=(x0,x1,w,y0,y1,m,a=0,b=0,c=0,ch=0,p=root)=>{const o=(e,f,g)=>ch?[[e,-g+ch],[e+ch*.85,-g],[f-ch*.85,-g],[f,-g+ch],[f,g-ch],[f-ch*.85,g],[e+ch*.85,g],[e,g-ch]]:[[e,-g],[f,-g],[f,g],[e,g]];frustum(o(x0,x1,w),o(x0+a,x1-b,w-c),y0,y1,m,p);const t=y=>(y-y0)/(y1-y0);return{x0,x1,w,y0,y1,a,b,c,ch,p,o,Z:y=>w-c*t(y),F:y=>x1-b*t(y),A:y=>x0+a*t(y)}};
const roof=(b,m,h=.12,ins=.35)=>plate(b.o(b.x0+b.a+ins,b.x1-b.b-ins,b.w-b.c-ins),b.y1-.02,b.y1+h,m,b.p,0);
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
// weathered dockyard grey, scrubbed plank deck, steel ends, red-brown bottom
const hullM=paint(0x6d7478),sup=paint(0x737a7e),deck=paint(0x3f4447),walk=paint(0x2b3033),low=paint(0x552824),trim=paint(0x5f666a),dkg=paint(0x3b4043),lid=paint(0x50575b),teak=paint(0x5a5247),wood=paint(0x5a5247),
 white=M(0xc0c2bf),blk0=M(0x1f2123),wire=M(0x80888d),seam=M(0x6a7277),gl=M(0x17262e,{roughness:.3}),arr=M(0x59636a),dome=M(0xa9b0b1,{flatShading:false}),steel=mats.steel,bul=paint(0x6d7478,{side:T.DoubleSide});
const plk=M(0x37322b),gunM=paint(0x565d61),bag=M(0x5d5a52),lens=M(0x9fa9ad,{roughness:.3}),raftM=M(0x65665f),canv=mats.canvas,air=paint(0x46513f),airL=paint(0x7d8480);
// fittings on the bevelled corners of a block; f 1 front, -1 rear
// pipes, lamps, hose boxes and junction boxes along a wall
const dress=(b,u0,u1,y,H1)=>['S','P'].forEach(f=>range(u0,u1,1.25*Math.sqrt(railK),x=>{const u=x+(R()-.5)*.6,k=R();if((b.used||[]).some(q=>q[0]==f&&u>q[1]-.5&&u<q[2]+.4&&q[3]<y+H1&&q[4]>y)||R()<.2)return;if(k<.3){hang(b,f,u,y+.7,.5,.65,trim,.3);hang(b,f,u,y+.8,.36,.44,dkg,.36)}else if(k<.62){hang(b,f,u,y+.1,.08,H1,trim,.2);hang(b,f,u+.16,y+.1,.05,H1*.8,seam,.18);hang(b,f,u+.08,y+H1*.55,.4,.1,trim,.26)}else if(k<.85){hang(b,f,u,y+H1*.8,.22,.16,white,.36);hang(b,f,u,y+H1*.8+.16,.34,.06,dkg,.44)}else{hang(b,f,u,y+.35,.8,.3,trim,.4);hang(b,f,u,y+.65,.9,.05,dkg,.46)}}));
const locker=(x,y,z,w=1.4)=>{bx(w,.6,.55,trim,x,y-.03,z);bx(w+.08,.07,.63,sup,x,y+.55,z);bx(.1,.12,.66,dkg,x,y+.35,z)};
const reel=(x,y,z)=>{for(const d of[-.4,.4])bx(.62,.72,.06,trim,x,y-.03,z+d);const o=cy(.26,.26,.8,dkg,x,0,z,root,12);o.rotation.x=PI/2;o.position.y=y+.4};
// ---- fused small structure: many bars and boxes in one mesh ----
const O3=new T.Object3D(),UN=new T.BoxGeometry(1,1,1).toNonIndexed(),UC=new T.CylinderGeometry(1,1,1,12).toNonIndexed();
const fuse=f=>{const L=[],put=(g,x,y,z,a,b,c,rx=0,ry=0,rz=0)=>{O3.position.set(x,y,z);O3.scale.set(a,b,c);O3.rotation.set(rx,ry,rz);O3.updateMatrix();L.push([g,O3.matrix.clone()])};
 f({b:(w,h,d,x,y,z,ry=0,rz=0,rx=0)=>put(UN,x,y+h/2,z,w,h,d,rx,ry,rz),c:(r,h,x,y,z,rx=0,rz=0)=>put(UC,x,y,z,r,h,r,rx,0,rz),s(a,b,w,h=w){const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dz);O3.rotation.order='YZX';put(UN,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,Math.hypot(l,dy),h,w,0,-Math.atan2(dz,dx),Math.atan2(dy,l));O3.rotation.order='XYZ'}});
 let n=0;L.forEach(l=>n+=l[0].attributes.position.count);const P=new Float32Array(n*3),Q=new Float32Array(n*3),U=new Float32Array(n*2),v=V(0,0,0),nm=new T.Matrix3();let o=0;
 for(const[g,m]of L){nm.getNormalMatrix(m);const a=g.attributes;for(let i=0;i<a.position.count;i++,o++){v.fromBufferAttribute(a.position,i).applyMatrix4(m);P.set([v.x,v.y,v.z],o*3);U.set([v.x+v.z*.7,v.y+v.z*.7],o*2);v.fromBufferAttribute(a.normal,i).applyMatrix3(nm).normalize();Q.set([v.x,v.y,v.z],o*3)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(Q,3));g.setAttribute('uv',new T.BufferAttribute(U,2));return g};
const fz=(m,f,p=root)=>add(fuse(f),m,0,0,0,p);
const rF=(P,h=1,st=1.9,m=wire,p=root)=>fz(m,b=>{for(let i=0;i<P.length-1;i++){const a=P[i],c=P[i+1],L=Math.hypot(c[0]-a[0],c[2]-a[2]),n=Math.max(1,Math.round(L/st));for(const f of[.5,1])b.s([a[0],a[1]+h*f,a[2]],[c[0],c[1]+h*f,c[2]],.06);for(let j=i?1:0;j<=n;j++){const t=j/n;b.b(.07,h,.07,lerp(a[0],c[0],t),lerp(a[1],c[1],t),lerp(a[2],c[2],t))}}},p);
const ladF=(x,y0,y1,z,ax,p=root)=>fz(wire,b=>{for(const d of[-.24,.24])ax?b.b(.06,y1-y0,.06,x+d,y0,z):b.b(.06,y1-y0,.06,x,y0,z+d);for(let y=y0+.3;y<y1;y+=.42)ax?b.b(.5,.05,.05,x,y,z):b.b(.05,.05,.5,x,y,z)},p);
const zc=(r,L,m,x,y,z,p=root,n=14)=>{const o=cy(r,r,L,m,x,0,z,p,n);o.rotation.x=PI/2;o.position.y=y;return o};
// ---- upright rounded shells: rows of [y, x centre, half length, half width, tilt] ----
const sup2=(c,k)=>Math.sign(c)*Math.pow(Math.abs(c),k);
const vpt=(r,a,k=.8,o=0)=>{const x=r[1]+(r[2]+o)*sup2(Math.cos(a),k);return[x,r[0]+(r[4]||0)*(x-r[1]),(r[3]+o)*sup2(Math.sin(a),k)]};
const vloft=(S,m,p=root,n=24,k=.8)=>{const o=[],A=S.map(r=>Array.from({length:n},(_,j)=>vpt(r,j/n*2*PI,k)));for(let i=0;i<A.length-1;i++)for(let j=0;j<n;j++){const q=(j+1)%n;quad(o,A[i][j],A[i+1][j],A[i+1][q],A[i][q])}
 const e=A[A.length-1],b=A[0],c=[S[S.length-1][1],S[S.length-1][0],0],d=[S[0][1],S[0][0],0];for(let j=0;j<n;j++){const q=(j+1)%n;o.push(...c,...e[q],...e[j],...d,...b[j],...b[q])}return mesh(o,m,p)};
const vat=(S,y)=>{let i=0;while(i<S.length-2&&y>S[i+1][0])i++;const t=clamp((y-S[i][0])/(S[i+1][0]-S[i][0]));return[y,lerp(S[i][1],S[i+1][1],t),lerp(S[i][2],S[i+1][2],t),lerp(S[i][3],S[i+1][3],t)]};
// boxes set round a shell between angles a0 and a1
const vring=(S,y,a0,a1,n,w,h,t,m,o=0,k=.8)=>fz(m,b=>{const r=vat(S,y);for(let i=0;i<n;i++){const a=n>1?lerp(a0,a1,i/(n-1)):a0,p=vpt(r,a,k,o),q=vpt(r,a+.02,k,o),e=vpt(r,a-.02,k,o);b.b(t,h,w,p[0],y,p[2],-Math.atan2(-(q[0]-e[0]),q[2]-e[2]))}});
const loop=(y,xc,hx,hz,a0=0,a1=2*PI,n=22,k=.8)=>Array.from({length:n+1},(_,i)=>vpt([y,xc,hx,hz],lerp(a0,a1,i/n),k));
// platform with splinter screen or rail
const plat=(y,xc,hx,hz,scr,a0=0,a1=2*PI)=>{vloft([[y-.16,xc,hx,hz],[y,xc,hx,hz]],trim);vloft([[y,xc,hx-.15,hz-.15],[y+.12,xc,hx-.15,hz-.15]],deck);if(scr){const P=loop(y,xc,hx-.06,hz-.06,a0,a1);fz(sup,b=>{for(let i=0;i<P.length-1;i++)b.s([P[i][0],y+scr/2,P[i][2]],[P[i+1][0],y+scr/2,P[i+1][2]],.08,scr)});fz(trim,b=>{for(let i=0;i<P.length-1;i++){b.s([P[i][0],y+scr,P[i][2]],[P[i+1][0],y+scr,P[i+1][2]],.16,.08);b.b(.1,scr,.1,P[i][0],y,P[i][2])}})}else rF(loop(y,xc,hx-.1,hz-.1,a0,a1,16),1,1.8)};

// ==================== HULL: 263 x 38.9 m, flush deck that dips at the forward turrets and climbs to the bow ====================
railK=2;
const tab=A=>s=>{s=clamp(s);let i=0;while(i<A.length-2&&s>A[i+1][0])i++;const[p,a]=A[i],[q,b]=A[i+1],h=q-p,t=(s-p)/h,g=j=>{const l=A[Math.max(0,j-1)],r=A[Math.min(A.length-1,j+1)];return(r[1]-l[1])/(r[0]-l[0])},m0=g(i)*h,m1=g(i+1)*h,t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*a+(t3-2*t2+t)*m0+(3*t2-2*t3)*b+(t3-t2)*m1};
const WL=10.6,H={draft:WL,xs:y=>-128.6-Math.max(0,y-WL)*.42+Math.max(0,WL-y)*1.5,xb:y=>y>WL?126+5.6*Math.pow((y-WL)/10.6,1.35):126-(WL-y)*.12,
 yd:tab([[0,17.1],[.12,17.6],[.3,18.7],[.42,19.3],[.56,19.2],[.7,18.7],[.78,18.9],[.88,19.8],[1,21.3]]),yk:s=>s<.24?7.4*Math.pow((.24-s)/.24,1.5):s>.965?1.6*(s-.965)/.035:0,
 bw:tab([[0,.7],[.015,3.1],[.04,5.6],[.1,9.6],[.2,14.3],[.3,17.2],[.4,18.6],[.5,18.7],[.6,17.3],[.7,13.3],[.8,8.4],[.9,3.9],[.96,1.7],[1,.3]]),
 bd:tab([[0,1.6],[.015,5],[.04,7.6],[.1,11.3],[.2,15.5],[.3,18],[.4,19.2],[.5,19.45],[.6,18.6],[.7,15.4],[.8,11.1],[.9,6.6],[.96,3.6],[1,.7]])};
const DY=19.3,NS=84;
skin(H.yk,()=>WL-.5,low,9,0,1,NS,1.8);skin(()=>WL-.5,()=>WL+.6,blk0,1,0,1,NS);skin(()=>WL+.6,H.yd,hullM,5,0,1,NS);
const dcap=(m,s0,s1,n,up=0)=>{const o=[],P=i=>{const s=lerp(s0,s1,i/n),p=hp(s,H.yd(s));p[1]+=up;return p};for(let i=0;i<n;i++){const a=P(i),b=P(i+1);quad(o,a,b,[b[0],b[1],-b[2]],[a[0],a[1],-a[2]])}return mesh(o,m)};
dcap(deck,0,.17,20);dcap(teak,.17,.862,60);dcap(deck,.862,1,16);
// planking lines and butts, one fused mesh following the sheer
{const o=[],X=[];for(let x=-86;x<=95;x+=5)X.push(x);const st=(x0,x1,z,w)=>{const a=dk(x0)+.035,b=dk(x1)+.035;quad(o,[x0,a,z+w],[x1,b,z+w],[x1,b,z-w],[x0,a,z-w])};
 for(let z=-18.4;z<=18.5;z+=.8)for(let i=0;i<X.length-1;i++){if(Math.abs(z)>Math.min(zAt(X[i],dk(X[i])),zAt(X[i+1],dk(X[i+1])))-1.1)continue;st(X[i],X[i+1],z,.035);if(R()<.55){const u=lerp(X[i],X[i+1],R());st(u,u+.08,z+.4,.38)}}mesh(o,plk)}
// margin plank along the deck edge
SD.forEach(sd=>{const o=[];range(-87,96,4,x=>{const f=u=>{const y=dk(u)+.05,z=zAt(u,dk(u));return[[u,y,sd*(z-.05)],[u,y,sd*(z-.85)]]},a=f(x),b=f(Math.min(96,x+4));sd>0?quad(o,a[0],b[0],b[1],a[1]):quad(o,a[0],a[1],b[1],b[0])});mesh(o,trim)});
// bulbous forefoot
{const o=[],B=[[104,3.4,.6,.7],[110,3.5,1.6,2.2],[117,3.5,2.35,2.9],[123,3.45,2.45,2.95],[127,3.45,1.9,2.3],[129.4,3.5,.8,1]].map(([x,y,rz,ry])=>Array.from({length:14},(_,j)=>{const a=j/14*2*PI;return[x,y+Math.sin(a)*ry,Math.cos(a)*rz]}));
 for(let i=0;i<5;i++)for(let j=0;j<14;j++){const q=(j+1)%14;quad(o,B[i][j],B[i][q],B[i+1][q],B[i+1][j])}for(let j=0;j<14;j++)o.push(130.1,3.5,0,...B[5][j],...B[5][(j+1)%14]);mesh(o,low)}
{const xs=[];range(-122,112,8.4,x=>xs.push(x));SD.forEach(sd=>{xs.forEach(x=>patch(x-.03,x+.03,WL+.7,q=>dk(q)-.05,seam,sd,.05));[.3,.62].forEach(t=>patch(-126,122,q=>lerp(WL+.7,dk(q),t),q=>lerp(WL+.7,dk(q),t)+.05,seam,sd,.05,44))})}
streaks(-124,112,7,1.6,WL+.8,.09);
SD.forEach(sd=>{
 // team band, degaussing cable with its clips, side armour lip
 patch(-128.5,126.5,q=>dk(q)-1.25,q=>dk(q)-.65,tm,sd,.13,60);
 patch(-122,117,q=>dk(q)-2.35,q=>dk(q)-2.13,trim,sd,.2,60);for(let x=-120;x<116;x+=5.2)patch(x,x+.22,q=>dk(q)-2.5,q=>dk(q)-1.98,dkg,sd,.24);
 patch(-66,62,WL+3.1,WL+3.3,trim,sd,.16,40);
 for(let x=-118;x<112;x+=4.1)if(x<-70||x>66)for(const d of[3.3,5.6]){const y=dk(x)-d;if(y<WL+1.6)continue;const p=cy(.2,.2,.22,gl,x,0,sd*zAt(x,y),root,8);p.rotation.x=PI/2;p.position.y=y}
 for(let x=-110;x<104;x+=9.4)patch(x,x+.7,WL+1.4,WL+1.85,blk0,sd,.13);
 for(let x=-124;x<118;x+=6.3)patch(x,x+.6,q=>dk(q)-.42,q=>dk(q)-.12,dkg,sd,.12);
 for(let i=0;i<7;i++)for(const x of[-122,0,118])patch(x,x+.5,WL+.75+i*.6,WL+.97+i*.6,white,sd,.11);
 // boat bays low in the quarter, side ladders, stowed booms
 [[-103,-93],[-90.5,-80.5]].forEach(([a,b])=>{patch(a-.3,b+.3,q=>dk(q)-4.6,q=>dk(q)-1.55,trim,sd,.24,4);patch(a,b,q=>dk(q)-4.35,q=>dk(q)-1.8,blk0,sd,.3,4);for(let k=1;k<5;k++)patch(lerp(a,b,k/5)-.09,lerp(a,b,k/5)+.09,q=>dk(q)-4.35,q=>dk(q)-1.8,trim,sd,.38);patch(a+.7,b-.7,q=>dk(q)-4.2,q=>dk(q)-3.6,sup,sd,.34,4)});
 [[-34,1],[16,-1]].forEach(([x,d])=>{const y=dk(x);bar([x,y-.6,sd*(zAt(x,y)+.5)],[x+d*9,WL+1.6,sd*(zAt(x+d*9,WL+1.6)+.6)],.16,trim);bx(1.7,.14,1.5,trim,x-d*.6,y-.75,sd*(zAt(x,y)+.35))});
 bar([30,dk(30)-3.2,sd*(zAt(30,dk(30)-3)+.25)],[46,dk(46)-3.2,sd*(zAt(46,dk(46)-3)+.25)],.2,sup);
 // bower anchor in its recess with the hawse lip on deck
 {const x=113.4,y=dk(x)-5;patch(x-1.7,x+1.9,q=>dk(q)-4.7,q=>dk(q)-2.2,dkg,sd,.1,2);bx(.45,2.8,.45,steel,x,y,sd*(zAt(x,y+1.4)+.3));bx(2.6,.6,.6,steel,x,y-.1,sd*(zAt(x,y)+.32));[-1.1,1.1].forEach(d=>bx(.35,1.2,.4,steel,x+d,y+.2,sd*(zAt(x+d,y+.6)+.3)))}
 // bilge keel, shafts with brackets, four screws
 patch(-46,38,1.5,1.85,low,sd,1.3,14);
 [[-104,4.4,9,3,-64],[-113,3.9,4.1,3,-70]].forEach(([px,py,pz,pr,sx],i)=>{bar([px,py,sd*pz],[sx,py-.3,sd*pz*.96],.42,steel,root,12);[1,-1].forEach(d=>bar([px+2.6,py+.05,sd*pz],[px+3.4,py+4.4,sd*pz+d*1.5],.28,low));
  const g=N(group(px,py,sd*pz),'propeller_'+(i*2+(sd>0?1:2)));tube(.62,.3,1.7,mats.brass,-1.2,0,0,g,14);for(let k=0;k<3;k++){const q=group(0,0,0,g);q.rotation.x=k*PI*2/3;const o=mesh([],mats.brass,q);o.geometry.dispose();o.geometry=memo('blade',()=>fuse(b=>{b.b(.2,1.3,1.5,0,.3,0,.6);b.b(.17,1.1,2.1,0,1.3,.1,.6);b.b(.13,.6,1.4,0,2.3,.15,.6)}))}});
});
// main and auxiliary rudders in line
[[-121.5,6.6,1.2,8.4],[-99,3.4,.2,5]].forEach(([x,l,y0,y1],i)=>{const g=N(group(x,0,0),'rudder_'+(i+1));loft([[-l/2,y0,y1,.12],[-l/6,y0,y1,.5],[l/3,y0,y1,.45],[l/2,y0+.2,y1,.12]],low,g,.12)});
{const o=[];for(let i=0;i<=1;i++);cy(.06,.09,4.4,wire,130.2,21,0,root,6);cy(.05,.08,4,wire,-130.6,17,0,root,6);bx(.5,.5,.5,trim,130.2,20.95,0)}

// ==================== ARMAMENT ====================
let tn=0;const OC=(a,b,c,d,e,f,g)=>[[a,-e],[b,-f],[c,-f],[d,-g],[d,g],[c,f],[b,f],[a,e]];
// 25 mm triple: open in a splinter tub (0), in a closed blast shield (1), open on deck (2)
const aaBase=()=>fuse(b=>{b.c(1.1,.16,0,.08,0);b.c(.5,.6,0,.4,0);b.b(1.2,.18,1.5,-.1,.66,0);SD.forEach(s=>{b.b(.7,.75,.12,0,.8,s*.55);b.b(.45,.1,.4,-.75,.75,s*.62);b.b(.08,.5,.4,-.98,.8,s*.62);b.b(.4,.35,.3,.1,1.05,s*.78)});b.b(1.1,.34,.95,-.1,1.2,0,0,.42);for(const z of[-.3,0,.3])b.b(.3,.42,.14,-.15,1.62,z,0,.42);b.b(.08,.5,.08,.25,1.5,.62)});
const aaGun=()=>fuse(b=>{for(const z of[-.3,0,.3]){b.s([.2,1.42,z],[1.9,2.18,z],.08);b.s([1.75,2.11,z],[2.05,2.245,z],.13)}});
const tub=()=>fuse(b=>{for(let i=0;i<16;i++){const a=i*PI/8;b.b(.08,1.15,.84,Math.cos(a)*2.05,-.05,Math.sin(a)*2.05,-a)}});
const aa=(x,y,z,ry,k=0,p=root)=>{const g=group(x,y,z,p);g.rotation.y=ry;if(k==1){cy(1.75,1.8,.3,trim,0,-.08,0,g,18);add(memo('sh',()=>fuse(b=>{b.c(1.6,1.5,0,.95,0);b.c(1.3,.3,0,1.8,0);b.b(1.2,1.15,2.1,.95,.3,0);b.b(.5,.35,.6,-.5,1.9,0)})),sup,0,0,0,g);add(memo('sl',()=>fuse(b=>{b.b(.1,.9,1.2,1.55,.5,0);b.b(.9,.9,.1,-.1,.5,1.6);b.b(.9,.9,.1,-.1,.5,-1.6)})),dkg,0,0,0,g);add(memo('ag',aaGun),blk0,.35,-.35,0,g)}
 else{add(memo('ab',aaBase),dkg,0,0,0,g);add(memo('ag',aaGun),blk0,0,0,0,g);if(!k)add(memo('tb',tub),sup,0,0,0,g)}return g};
// triple 46 cm turret
const main=(x,yb,ry,top)=>{const yd=dk(x),n=++tn;cy(7.3,7.4,yb-yd+.5,sup,x,yd-.5,0,root,40);cy(7.6,7.6,.22,trim,x,yb-.4,0,root,40);fz(seam,b=>{for(let i=0;i<20;i++){const a=i*PI/10;b.b(.08,yb-yd-.4,.12,x+Math.cos(a)*7.36,yd,Math.sin(a)*7.36,-a)}});
 const t=N(group(x,yb,0),'turret_'+n);t.rotation.y=ry;cy(6.7,6.9,.5,dkg,0,-.2,0,t,36);
 const lo=OC(-11.2,-6,2.6,6.9,4.9,7,5.4),md=OC(-11.7,-6.2,2.8,7.3,5,7.3,5.6),hi=OC(-11.5,-6,1.2,3.1,4.6,6.35,4.7);
 frustum(lo,md,.25,1.1,sup,t);frustum(md,hi,1.1,5,sup,t);plate(OC(-11.3,-5.9,1,2.8,4.4,6.1,4.5),4.98,5.12,trim,t,0);plate(OC(-6.6,-5.9,-3.2,-2.6,2.7,3.3,2.8),5.1,5.27,tm,t,0);
 fz(seam,b=>{for(const u of[-9.4,-1.4,.5])b.b(.07,.05,8.8,u,5.1,0);SD.forEach(s=>{for(let k=0;k<13;k++)b.b(.16,.1,.16,-5.6+k*.6,5.1,s*5.75);b.b(8,.05,.07,-2,5.1,s*3.9)})},t);
 // 15 m rangefinder across the back
 zc(.95,15.6,sup,-8.6,3.7,0,t,20);SD.forEach(s=>{zc(1.12,.9,trim,-8.6,3.7,s*7.6,t,20);zc(1.05,.35,trim,-8.6,3.7,s*6.4,t,20);bx(.2,.62,.62,gl,-7.55,3.4,s*7.6,t)});bx(2.6,.6,5.4,trim,-8.6,5.05,0,t);bx(2,.14,4.6,dkg,-8.6,5.62,0,t);
 SD.forEach(s=>{bx(1,.75,.8,trim,-1.9,5.08,s*4.7,t);bx(.1,.3,.5,gl,-1.38,5.4,s*4.7,t);cy(.38,.42,.55,trim,.7,5.05,s*3.4,t,12);cy(.48,.48,.1,dkg,-4.2,5.1,s*4.6,t,14);
  rF([[-11.1,5.1,s*1.5],[-11.1,5.1,s*4.2],[-10.2,5.1,s*4.6]],.95,1.4,wire,t);ladF(-5.5,.4,5.6,s*7.12,1,t);bx(1.2,1.9,.14,trim,-8.9,.9,s*6.05,t).rotation.y=s*.42;
  fz(steel,b=>{for(let i=0;i<6;i++)b.b(.4,.12,.12,-4.4+i*1.2,3.3,s*6.86)},t);bx(.9,.8,.6,dkg,-11.65,1.5,s*2.6,t)});bx(.16,1.9,1,trim,-11.7,1.5,0,t);
 if(top){SD.forEach(s=>aa(-4.6,5.12,s*4.45,s*-.25,0,t).scale.setScalar(.92))}
 const b=N(group(2.4,2.75,0,t),'barrel_'+n);b.rotation.z=.045;bx(2,2.2,9.6,dkg,-.6,-1.1,0,b);
 [-3.05,0,3.05].forEach(z=>{tube(1.12,1.02,1.5,bag,1.7,0,z,b,20);tube(1.02,.72,1,bag,3.2,0,z,b,20);[2.1,2.7,3.3].forEach((u,i)=>tube(1.17-i*.05,1.13-i*.05,.12,trim,u,0,z,b,20));tube(.72,.68,2.6,gunM,4,0,z,b,20);tube(.63,.58,4.6,gunM,6.6,0,z,b,20);tube(.53,.41,7.2,gunM,11.2,0,z,b,20);tube(.44,.45,.7,gunM,18.1,0,z,b,20);tube(.25,.25,.06,blk0,18.77,0,z,b,16)});return t};
// triple 15.5 cm turret
const sec=(x,y0,yb,ry)=>{const n=++tn;cy(3.2,3.35,yb-y0,sup,x,y0,0,root,30);cy(3.5,3.5,.18,trim,x,yb-.35,0,root,30);const t=N(group(x,yb,0),'turret_'+n);t.rotation.y=ry;cy(3,3.1,.3,dkg,0,-.12,0,t,28);
 frustum(OC(-4.1,-2.6,1.6,3.3,2,3.05,2.3),OC(-4,-2.5,.5,1.3,1.8,2.6,1.9),.12,3.1,sup,t);plate(OC(-3.8,-2.4,.4,1.1,1.7,2.4,1.8),3.08,3.18,trim,t,0);bx(1.5,.09,2.6,tm,-.6,3.17,0,t);
 zc(.42,8,sup,-2.9,2.6,0,t,16);SD.forEach(s=>{zc(.52,.55,trim,-2.9,2.6,s*3.8,t,16);bx(.1,.3,.3,gl,-2.37,2.45,s*3.8,t);bx(.5,.35,.4,trim,.2,3.15,s*1.5,t);bx(1,1.4,.1,trim,-1.2,.7,s*2.92,t).rotation.x=-s*.15});ladF(-4.08,.2,3.2,.9,0,t);
 const b=N(group(1,1.75,0,t),'barrel_'+n);b.rotation.z=.05;bx(1.2,1.2,3.7,dkg,0,-.6,0,b);[-1.2,0,1.2].forEach(z=>{tube(.46,.3,1.3,bag,.9,0,z,b,16);tube(.26,.23,2.4,gunM,2.1,0,z,b,14);tube(.2,.14,4.6,gunM,4.5,0,z,b,14);tube(.16,.16,.3,gunM,9,0,z,b,14)});return t};
// twin 12.7 cm high-angle gun behind a rounded shield
const ha=(x,y,z,ry)=>{const n=++tn;cy(2.25,2.35,.35,trim,x,y-.08,z,root,22);const t=N(group(x,y+.27,z),'turret_'+n);t.rotation.y=ry;vloft([[0,-.25,1.95,1.95],[1.5,-.3,1.85,1.85],[2.25,-.38,1.5,1.55],[2.72,-.45,.95,1.05]],sup,t,18,.85);bx(.7,1.5,1.7,dkg,1.15,.75,0,t);cy(1.3,1.5,.12,dkg,0,-.05,0,t,20);bx(1.1,.14,1.3,trim,-.6,2.66,0,t);bx(.9,1.5,.09,trim,-.6,.45,1.72,t).rotation.x=-.2;bx(.9,1.5,.09,trim,-.6,.45,-1.72,t).rotation.x=.2;bx(.5,.35,.45,trim,.1,2.6,.75,t);bx(.5,.3,1.5,dkg,-2.05,.5,0,t);
 const b=N(group(.3,1.65,0,t),'barrel_'+n);b.rotation.z=.32;bx(1.5,.7,1.5,dkg,0,-.35,0,b);SD.forEach(s=>{tube(.24,.2,1.4,trim,.7,0,s*.4,b,12);tube(.14,.1,3.2,gunM,2.1,0,s*.4,b,12)})};
main(55,20.4,0,0);main(33,23.7,0,1);main(-60,20.5,PI,1);

// ==================== SUPERSTRUCTURE ====================
const L1=blk(-47.4,24,12.6,18.8,22.2,sup,1,1.5,.3,4),W1=blk(-33,9,17.7,18.8,22.25,sup,.4,.4,.35,4),L2=blk(-38.5,21,7.6,22.2,25.4,sup,.4,.3,.3,3),W2=blk(-27,4,12.8,22.2,25.45,sup,.3,.3,.3,3);
[L1,W1,L2,W2].forEach(b=>roof(b,deck,.24,.2));
const eave=(b,m=trim)=>plate(b.o(b.x0+b.a-.3,b.x1-b.b+.3,b.w-b.c+.35),b.y1-.18,b.y1,m,root,0);[L1,W1,L2,W2].forEach(b=>eave(b));
const br=(b,q=1,i=.05)=>{const P=b.o(b.x0+b.a-.2,b.x1-b.b+.2,b.w-b.c+.25-i).map(([x,z])=>[x,b.y1+.05,z]);rF([...P,P[0]],1,2)};[L1,W1,L2,W2].forEach(b=>br(b));
// stiffening ribs, ports, doors on every wall
SD.forEach(s=>{const f=s>0?'S':'P';fz(trim,b=>{for(let x=-28;x<5;x+=2.2)b.s([x,18.9,s*(W1.Z(18.9)+.06)],[x,22.1,s*(W1.Z(22.1)+.06)],.12);for(let x=-23;x<1;x+=2.4)b.s([x,22.3,s*(W2.Z(22.3)+.06)],[x,25.3,s*(W2.Z(25.3)+.06)],.1);for(const u of[-41,-38,-35,12,15,18])b.s([u,18.9,s*(L1.Z(18.9)+.05)],[u,22,s*(L1.Z(22)+.05)],.1)});
 row(W1,f,-26,2,8,20.6,.42,.42,gl,.18);row(W2,f,-21.5,-1.5,6,23.9,.42,.42,gl,.18);row(L1,f,-42,-34.6,4,20.6,.42,.42,gl,.18);row(L1,f,12,19,4,20.6,.42,.42,gl,.18);[-24,-12,0].forEach(x=>door(W1,f,x,19.35));[-16,-4].forEach(x=>door(W2,f,x,22.35));[-39.5,10.6].forEach(x=>door(L1,f,x,19.35));[-31,8,14].forEach(x=>door(L2,f,x,22.35));louv(W1,f,-18,20,2.6,1.4);louv(W1,f,-6,20,2.6,1.4);louv(L2,f,-34,23.3,2.4,1.3);louv(L2,f,11,23.3,2.2,1.3);
 // high-angle guns, two staggered rows a side
 [1.5,-9.5,-20.5].forEach(x=>ha(x,22.33,s*15,-s*(PI/2-.25*Math.sign(x+9.6))));[-3.6,-12.8,-22].forEach(x=>ha(x,25.55,s*10,-s*PI/2));
 // light guns round the citadel
 [[7.2,22.33,13.6,.6,0],[-31,22.33,13.6,2.5,0],[11.8,22.33,10.2,.5,1],[17.6,22.33,8.6,.35,0],[-36,22.33,10,2.4,1],[-41.4,22.33,8.9,2.8,0],[-4,22.33,15.4,1.57,2],[-15,22.33,15.4,1.57,2],[-26.2,22.33,15.4,1.7,1],[2.6,25.53,10.3,.9,1],[9.6,25.53,5.7,.6,0],[-31,25.53,5.2,2.4,0]].forEach(([x,y,z,r,k])=>aa(x,y,s*z,-s*r,k));
 // light guns on the weather deck
 [[61,.4],[45,.5],[39.4,.8],[32,1],[25.6,1.1],[-50,2],[-56,1.9],[-67,2.2],[-73,2.5]].forEach(([x,r],i)=>aa(x,dk(x)-.03,s*(zAt(x,dk(x))-2.7),-s*r,i%3==2?1:0));
 [[-125,2.7,4],[-119.6,2.2,6.4]].forEach(([x,r,z])=>aa(x,dk(x)-.03,s*z,-s*r,0));
});
{const q=L1;row(q,'F',-5,5,5,20.6,.42,.42,gl,.18);door(q,'F',7.2,19.35);door(q,'A',0,19.35);row(L2,'F',-2,2,2,23.8,.42,.42,gl,.18)}
sec(17,25.3,28.7,0);sec(-42.6,22.1,26.3,PI);cy(4.4,4.6,.25,trim,17,25.4,0,root,28);
// ---- tower bridge: thirteen levels in one smooth shell ----
{const B0=blk(-.6,13.6,7,25.4,28.4,sup,.2,.4,.2,3);roof(B0,deck,.24,.2);eave(B0);br(B0);SD.forEach(s=>{const f=s>0?'S':'P';door(B0,f,3,25.55);row(B0,f,5.4,9.6,3,26.8,.42,.42,gl,.18)});
 const S=[[28.4,6,5.3,4.4],[31.5,5.9,4.75,3.95],[36,5.6,3.85,3.4],[37.2,5.7,3.95,3.5],[37.6,5.9,4.45,4.25],[41.2,5.9,4.25,4.05]];vloft(S,sup);
 plat(31.6,5.6,5.9,5.4,0);plat(34.6,5.3,5,5,1.05);plat(37.5,5.8,4.95,4.8,0);
 // glazed bridges: combat bridge below, compass bridge above
 const gla=(y,h,a,n)=>{vring(S,y,-a,a,n,.62,h,.16,gl,.02);vring(S,y-.05,-a,a,n*2-1,.1,h+.1,.24,trim,.03);vring(S,y+h,-a-.05,a+.05,n*2,.42,.12,.3,trim,.05);vring(S,y-.12,-a-.05,a+.05,n*2,.42,.12,.3,trim,.05)};gla(35.6,.85,1.25,11);gla(39,1.05,1.7,17);
 [30,33,33.9].forEach((y,i)=>vring(S,y,.5+i*.2,2*PI-.5-i*.2,9,.42,.42,.16,gl,.02));for(const a of[2.6,-2.6]){vring(S,28.6,a,a,1,.9,1.9,.16,trim,.03);vring(S,31.75,a,a,1,.9,1.8,.16,trim,.03);vring(S,37.7,a,a,1,.9,1.8,.16,trim,.03)}
 fz(seam,b=>{for(let i=0;i<14;i++){const a=(i+.5)*PI/7;for(let k=0;k<2;k++){const p=vpt(S[k],a,.8,.03),q=vpt(S[k+1],a,.8,.03);b.s(p,q,.07)}}});
 // open air-defence position on top
 plat(41.25,5.6,4.8,4.65,1.25);fz(dkg,b=>{for(let i=0;i<9;i++){const a=-1.5+i*.375,p=vpt([0,5.6,3.95,3.8],a);b.c(.09,1.1,p[0],41.8,p[2]);b.b(.55,.26,.4,p[0],42.3,p[2],-a)}});
 vloft([[41.2,4.6,2.3,2.4],[43.9,4.6,1.9,2]],sup);cy(2.5,2.3,.25,trim,4.6,43.7,0,root,24);
 // 15 m rangefinder with two mattress radars, and the main director above
 const g=group(4.6,43.9,0);frustum(OC(-2,-1.4,1.4,2.1,2.2,2.9,2.3),OC(-1.8,-1.2,1.2,1.8,2,2.7,2.1),0,2.5,sup,g);zc(.82,15.4,sup,0,1.25,0,g,20);SD.forEach(s=>{zc(1,1,trim,0,1.25,s*7.4,g,20);zc(.93,.25,trim,0,1.25,s*5.6,g,20);bx(.2,.6,.6,gl,.92,.95,s*7.4,g);
  fz(wire,b=>{for(let i=0;i<=5;i++)b.b(.07,2.9,.07,.7,1.7,s*(3.4+i*.62));for(let i=0;i<=5;i++)b.b(.07,.07,3.2,.7,1.9+i*.54,s*4.95);for(let i=0;i<5;i++)for(let k=0;k<5;k++)b.b(.5,.05,.05,.95,2.15+k*.54,s*(3.7+i*.62));for(const z of[3.6,6.2])b.s([.7,4.3,s*z],[-.6,1.9,s*z],.07)},g)});
 plate(OC(-1.7,-1.1,1.1,1.7,1.9,2.6,2),2.48,2.6,trim,g,0);cy(1.35,1.5,1.3,sup,-.1,2.55,0,g,20);cy(1.55,1.55,.18,trim,-.1,3.75,0,g,20);cy(1.3,1.4,1.2,sup,-.1,3.9,0,g,20);cy(.7,1.3,.35,trim,-.1,5.1,0,g,20);SD.forEach(s=>{zc(.24,.7,trim,.4,4.5,s*1.45,g,12);bx(.3,.4,.5,gl,1.2,4.3,s*.45,g)});bar([-.1,5.3,0],[-.1,7.6,0],.05,wire,g);
 // surface-search horns, sights, lamps, signal yards on the shell
 SD.forEach(s=>{bx(2.6,.16,1.9,trim,6,34.5,s*4.3);for(const y of[34.75,36.1]){const o=cy(.62,.2,.9,trim,7,0,s*4.85,root,14);o.rotation.z=-PI/2;o.position.y=y+.2;bx(.9,.5,.5,sup,6.2,y-.05,s*4.8)}
  bar([4.4,38.4,s*3.8],[2.6,40.6,s*8.8],.1,trim);fz(wire,b=>{for(const k of[.35,.65,.95]){const p=[lerp(4.4,2.6,k),lerp(38.4,40.6,k),s*lerp(4.5,8.8,k)];b.b(.12,.5,.12,p[0],p[1]-.5,p[2]);b.s(p,[1.4,25.6,s*lerp(5.4,7.2,k)],.03)}});
  cy(.16,.2,.9,trim,3.4,31.6,s*4.6,root,8);const l=cy(.42,.42,.6,trim,3.4,0,s*4.7,root,14);l.rotation.x=PI/2;l.position.y=32.8;cy(.2,.28,.8,dkg,8.2,31.6,s*4.2,root,10);bx(.7,.4,.4,dkg,8.2,32.35,s*4.2);aa(.9,28.5,s*4.6,-s*2,2);});
 bx(3.4,.05,3.4,tm,7.4,41.28,0);ladF(1.35,28.6,37.4,0,0);ladF(6,28.5,31.5,4.4,1)}
// ---- raked funnel ----
{const B1=blk(-20.5,-4.4,5.4,25.4,28.6,sup,.5,.5,.5,1.8);roof(B1,deck,.24,.2);eave(B1);br(B1);SD.forEach(s=>{const f=s>0?'S':'P';louv(B1,f,-15.6,26,3.4,1.8);louv(B1,f,-9.6,26,3.4,1.8);door(B1,f,-12.6,25.55)});
 const F=[[28.5,-11.6,5.9,3.7],[31,-12.7,5.4,3.5,.08],[37.5,-16.3,4.9,3.25,.22],[40.6,-18.1,4.75,3.15,.32]];vloft(F,sup,root,28,.92);const cr=(y,o)=>{const a=F[2],b=F[3],t=(y-a[0])/(b[0]-a[0]);return[y,...[1,2,3,4].map(k=>lerp(a[k],b[k],t)+(k==2||k==3?o:0))]},cap=(y0,y1,o,m)=>vloft([cr(y0,o),cr(y1,o)],m,root,28,.92);cap(38.9,40.75,.07,blk0);cap(37.55,38.5,.07,tm);cap(40.55,40.85,.2,dkg);
 [[33.4,-14.05,5.3,3.5],[36,-15.45,5.1,3.4]].forEach(([y,x,a,b])=>vloft([[y,x,a,b,.2],[y+.14,x-.08,a,b,.2]],trim,root,28,.92));
 // grating and splitter plates in the mouth, steam pipes up the front and back
 fz(dkg,b=>{for(let i=-3;i<=3;i++){const x=-18.3+i*1.25,w=3*Math.sqrt(1-Math.pow(i/3.9,2));b.b(.16,.5,w*2,x,40.8+i*1.25*.33,0)}b.s([-22.4,39.75,0],[-14.2,42.45,0],.16,.4)});
 SD.forEach(s=>{bar([-6.4,28.6,s*1.2],[-13.6,42.2,s*1],.2,trim,root,10);bar([-17.3,28.6,s*1.3],[-22.9,40.2,s*1.1],.17,trim,root,10);cy(.3,.3,.4,blk0,-13.6,42,s*1,root,10);ladF(-11.6,28.7,33.2,s*3.66,1);
  // searchlight stages beside the funnel
  [[-5.8,31.4,5.6],[-12.6,32.6,6.4],[-20,31.4,5.6]].forEach(([x,y,z])=>{cy(.45,.6,y-25.4,sup,x,25.4,s*z,root,12);cy(1.5,1.1,.25,trim,x,y-.12,s*z,root,18);rF(Array.from({length:13},(_,i)=>[x+Math.cos(i*PI/6)*1.4,y+.1,s*z+Math.sin(i*PI/6)*1.4]),.9,1.2);bar([x,y-1.4,s*z],[x-1.2,y-1,s*3.3],.09,trim);cy(.35,.45,.5,dkg,x,y+.08,s*z,root,12);SD.forEach(k=>bx(.5,1,.1,trim,x+k*.55,y+.5,s*(z-.05)));zc(.78,.95,sup,x,y+1.35,s*z,root,18);zc(.7,.06,lens,x,y+1.35,s*(z+.49),root,18)});
  vent(-21,25.5,s*4.4,1.7);vent(-3.4,25.5,s*6.2,1.5);vent(-29,25.5,s*3.4,1.5);locker(-24,25.5,s*5.4);
 })}
// ---- mainmast: heavy tripod leaning aft with a swept yard ----
{const top=[-31.4,46.4,0];bar([-24.6,25.3,0],top,.5,sup,root,14);SD.forEach(s=>bar([-29.6,25.3,s*3.1],[-29.9,42,s*.35],.3,sup,root,12));bar(top,[-34.6,54.6,0],.18,trim,root,8);
 const mx=y=>lerp(-24.6,-31.4,(y-25.3)/21.1);[33.4,38.2].forEach(y=>{plat(y,mx(y)-1,2,1.9,0)});cy(1.3,1.3,.14,trim,-31,45,0,root,16);
 SD.forEach(s=>{bar([-30.6,43.8,0],[-35.6,47.4,s*8.6],.16,trim,root,8);bar([-31.6,46.6,0],[-35.2,49.8,s*5],.1,trim,root,6);bar([-29.4,40.2,0],[-32.6,44.9,s*4.4],.08,trim);fz(wire,b=>{for(const k of[.45,.7,.95]){const p=[lerp(-30.6,-35.6,k),lerp(43.8,47.4,k),s*8.6*k];b.b(.14,.7,.14,p[0],p[1]-.6,p[2]);b.s(p,[-33.5,25.6,s*lerp(3.2,6.4,k)],.03)}b.s([-34.5,54,0],[-18,42.4,s*1.2],.03);b.s([-35.6,47.4,s*8.6],[-130,18,s*1.2],.035);b.s([2.6,40.6,s*8.8],[-35.4,47.4,s*8.5],.035)});
  // ladder-shaped air-warning aerials either side of the topmast
  fz(wire,b=>{const x=-31.9,z=s*1.35;for(const d of[-.32,.32])b.b(.07,5.2,.07,x,44.8,z+d);for(let i=0;i<9;i++){b.b(.05,.05,1.9,x,45+i*.6,z);b.b(1,.05,.05,x+.4,45+i*.6,z);}b.b(.1,.1,1.4,x,45.1,s*.7);b.b(.1,.1,1.4,x,49.6,s*.7)})});
 ladF(-26.6,26,36,.55,0)}
// ---- after control tower with the second director ----
{const A=blk(-37.4,-29.8,4.2,25.4,29,sup,.3,.4,.3,1.6);roof(A,deck,.24,.2);eave(A);br(A);const S=[[29,-34.6,2.5,2.6],[33.6,-34.6,2.1,2.2]];vloft(S,sup);plat(33.6,-34.6,3,3.1,1);vring(S,31.6,0,2*PI*.92,11,.42,.42,.16,gl,.02);cy(1.8,1.9,1.1,sup,-34.6,33.6,0,root,20);const g=group(-34.6,34.7,0);g.rotation.y=PI;frustum(OC(-1.5,-1,1,1.5,1.5,1.9,1.6),OC(-1.3,-.9,.8,1.3,1.4,1.8,1.5),0,1.8,sup,g);zc(.6,10,sup,0,.95,0,g,18);SD.forEach(s=>{zc(.75,.8,trim,0,.95,s*4.8,g,18);bx(.15,.45,.45,gl,.68,.72,s*4.8,g);door(A,s>0?'S':'P',-33.6,25.55)});cy(1.15,1.25,1.1,sup,0,1.78,0,g,18);cy(1.3,1.3,.14,trim,0,2.8,0,g,18);cy(1.05,1.15,.95,sup,0,2.92,0,g,18);cy(.5,1.05,.28,trim,0,3.86,0,g,18);bx(1.2,.1,1.6,tm,-.1,1.79,0,g)}
// high-angle directors beside the tower and the after control
SD.forEach(s=>[[9.4,28.45,5.2,.3],[-26.4,25.5,6.4,2.7]].forEach(([x,y,z,r])=>{cy(1,1.2,1.7,sup,x,y-.05,s*z,root,18);const g=group(x,y+1.6,s*z);g.rotation.y=-s*r;cy(1.35,1.4,1.5,sup,0,0,0,g,18);cy(1.0,1.35,.35,trim,0,1.48,0,g,18);zc(.26,4.4,trim,.2,.95,0,g,12);bx(.2,.4,1,gl,1.32,.8,0,g)}));

// ==================== DECKS ====================
const DK=(x,u=0)=>dk(x)-.04+u;
// forecastle: cables, capstans, breakwaters, hatches
SD.forEach(s=>{const z=1.9;cy(1.15,1.3,1,trim,101,DK(101),s*z,root,20);cy(1.45,1.45,.24,steel,101,DK(101)+.98,s*z,root,20);cy(.5,.6,.5,trim,101,DK(101)+1.2,s*z,root,14);
 fz(steel,b=>{const n=30;for(let i=0;i<n;i++){const t=i/n,x=lerp(102,115.4,t);b.b(.5,i%2?.16:.3,i%2?.36:.16,x,DK(x)+.03,s*lerp(z,1.35,t),0,.09)}});cy(.62,.72,.4,trim,115.8,DK(115.8),s*1.35,root,16);cy(.42,.42,.06,blk0,115.8,DK(115.8)+.38,s*1.35,root,16);[106,110].forEach(x=>bx(1.1,.45,.8,dkg,x,DK(x),s*lerp(z,1.35,(x-102)/13.4)));
 [[88,1.4,.9],[80.5,1.5,.93]].forEach(([x,h,k])=>{const w=zAt(x-3,dk(x))*k,o=bar([x,DK(x)+h/2-.1,0],[x-w*.5,DK(x-w*.5)+h/2-.1,s*w],1,sup,root,4);o.scale.set(.09,o.scale.y,h*.72);fz(trim,b=>{for(let i=1;i<7;i++){const q=i/7,u=x-w*.5*q;b.s([u-1.1,DK(u-1)+.04,s*w*q],[u-.05,DK(u)+h*.8,s*w*q],.1)}})});
 [120.5,112,95,76,64,-78,-88,-111,-122].forEach(x=>{const y=DK(x),zz=Math.max(.8,zAt(x,dk(x))-1);[0,1].forEach(d=>{cy(.27,.32,.8,steel,x+d,y,s*zz,root,10);cy(.36,.36,.1,steel,x+d,y+.76,s*zz,root,10)});bx(1.9,.14,.85,dkg,x+.5,y,s*zz)});
 [[92,3.6],[84.5,5.4],[73,4],[68,8],[44,10.6],[-49.4,12.2],[-74.4,6],[-81,9]].forEach(([x,q])=>vent(x,dk(x),s*q,1.7));[[97,4],[70,4.4],[47.4,9],[27,13.6],[-52,14.6],[-77,11],[-84,4]].forEach(([x,q],i)=>{const y=DK(x);bx(1.9,.4,1.5,trim,x,y,s*q);bx(1.6,.12,1.2,dkg,x,y+.4,s*q)});[[75,8.2],[49,12.4],[21,14.6],[-46,15.4],[-70,13]].forEach(([x,q])=>reel(x,dk(x),s*q));[[62,11.6],[28.6,15],[-40,16],[-47.4,15.6],[-76,9.6]].forEach(([x,q])=>locker(x,dk(x),s*q,2));
 // rails along the deck edge
 rF(edge(97,125,3.5,.25,s),1.05,2.2);rF(edge(-128,97,4.4,.25,s),1.05,2.4);
 // paravanes, spare floats and carley rafts lashed to the walls
 [[-37,18.9],[13,18.9]].forEach(([x])=>{for(let i=0;i<3;i++){const z=s*(12.9),o=bx(2.2,1.1,.3,raftM,x+i*2.5-2.5,19.6,z);bx(1.6,.6,.36,dkg,x+i*2.5-2.5,19.85,z)}});
 {const x=-54,y=dk(x);tube(.34,.34,2.6,trim,x-9,y+.45,s*14.2,root,12);tube(.34,.08,.9,trim,x-6.4,y+.45,s*14.2,root,12);bx(.2,.4,2,trim,x-7.6,y+.6,s*14.2);bx(2,.25,.8,dkg,x-7.7,y-.03,s*14.2)}
});
cy(.4,.4,2.2,dkg,70,DK(70),0,root,12);
// after deck: steel flight area, rails, turntables, hatch, catapults, crane
{const y=DK(-105);bx(9,.22,6.4,trim,-118.6,DK(-118.6)-.02,0);bx(8.4,.14,5.8,dkg,-118.6,DK(-118.6)+.14,0);fz(trim,b=>{for(let i=1;i<6;i++)b.b(.08,.05,5.7,-122.8+i*1.4,DK(-118.6)+.28,0)});
 const rl=(a,b,m=steel)=>SD.forEach(d=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),nx=-dz/l*.55,nz=dx/l*.55;fz(m,q=>{const n=6;for(let i=0;i<n;i++){const p=k=>{const x=lerp(a[0],b[0],k)+d*nx;return[x,DK(x)+.09,lerp(a[1],b[1],k)+d*nz]};q.s(p(i/n),p((i+1)/n),.1,.12)}})});
 SD.forEach(s=>{rl([-113,s*3.4],[-86,s*4.6]);rl([-100,s*4],[-104,s*7.4]);cy(1.7,1.7,.14,dkg,-100,DK(-100),s*4,root,24);cy(1.7,1.7,.14,dkg,-111,DK(-111),s*3.5,root,24);
  // catapult: lattice beam on a pivot, trained slightly outboard
  const cx=-101.6,g=group(cx,DK(cx),s*8.9);g.rotation.y=PI-s*.06;cy(1.5,1.7,.9,trim,0,-.05,0,g,22);cy(1.25,1.25,.3,dkg,0,.8,0,g,22);fz(sup,b=>{for(const z of[-.6,.6])for(const y of[1.1,2.1])b.b(19.4,.16,.16,0,y,z);for(let i=0;i<=14;i++){const x=-9.7+i*1.386;for(const z of[-.6,.6]){b.b(.1,1,.1,x,1.15,z);if(i<14)b.s([x,i%2?1.2:2.1,z],[x+1.386,i%2?2.1:1.2,z],.08)}b.b(.1,.1,1.2,x,1.12,0);b.b(.1,.1,1.2,x,2.1,0)}},g);fz(dkg,b=>{for(const z of[-.42,.42])b.b(19.6,.12,.12,0,2.26,z);b.b(1.1,.6,1.1,-9.4,1.2,0);b.b(.4,.7,1.3,9.7,1.6,0);b.b(1.8,.5,.9,-1.6,2.3,0)},g);SD.forEach(k=>cy(.35,.4,1.2,trim,k*7.6,-.08,0,g,10));bx(1.4,.04,1.3,tm,9,2.28,0,g);rF([[-9,1.2,1],[9,1.2,1]],.9,2,wire,g);
  // motor launch on chocks abreast the after turret
  const l=group(-80,DK(-80),s*7.2);loft([[-6,.75,2,1.1],[-2,.55,1.95,1.5],[3,.55,2.05,1.4],[5.4,.9,2.3,.7],[6.4,1.4,2.45,.12]],sup,l,.25);bx(10,.1,2.4,wood,-.6,1.93,0,l);frustum([[-1.6,-1],[1.8,-1],[1.8,1],[-1.6,1]],[[-1.4,-.85],[1.4,-.85],[1.4,.85],[-1.4,.85]],2,3.1,sup,l);SD.forEach(k=>row1(l,k));bx(3,.5,1.7,canv,-3.8,2,0,l);cy(.2,.22,.8,dkg,-.2,3.05,0,l,10);[-3.4,2.6].forEach(u=>bx(.4,.75,2.4,trim,u,0,0,l));bar([3.6,2.3,0],[3.6,4.6,0],.05,wire,l)});
 function row1(l,k){for(let i=0;i<3;i++)bx(.55,.42,.06,gl,-.9+i*.85,2.45,k*.96,l)}
 // stern crane
 const c=group(-127,DK(-127),0);cy(.85,1.1,1.6,trim,0,-.05,0,c,18);cy(1,1,.2,dkg,0,1.5,0,c,18);bx(2.2,1.5,1.8,sup,.4,1.65,0,c);bx(.1,.6,1,gl,1.52,2.3,0,c);bar([0,3,0],[.9,6.4,0],.28,sup,c,10);
 const A=[-.5,2.4],Bb=[16.6,6.8],at=(k,e,z)=>[lerp(A[0],Bb[0],k)+.2,lerp(A[1],Bb[1],k)+e*(1-.55*Math.abs(k-.35)),z*(1-.5*k)];fz(sup,b=>{const n=12;for(let i=0;i<n;i++){const p=i/n,q=(i+1)/n;for(const z of[-.6,.6])for(const e of[-.45,.45])b.s(at(p,e,z),at(q,e,z),.13);for(const z of[-.6,.6])b.s(at(p,i%2?-.45:.45,z),at(q,i%2?.45:-.45,z),.08);b.s(at(p,.45,-.6),at(q,.45,.6),.07);b.s(at(p,-.45,.6),at(p,-.45,-.6),.07)}},c);[-.25,.25].forEach(z=>bar([.9,6.4,z],[16.5,7,z],.035,dkg,c));bar([16.6,6.6,0],[16.6,3.6,0],.035,dkg,c);bx(.35,.6,.35,dkg,16.6,3.1,0,c)}
// reconnaissance floatplane: biplane, one central float
let ac=0;const pete=(x,y,z,ry,p=root)=>{const g=N(group(x,y,z,p),'aircraft_'+(++ac));g.rotation.y=ry;
 loft([[-5,2.15,2.75,.12],[-3.6,1.95,2.8,.32],[-1.2,1.65,2.95,.52],[1.4,1.55,2.95,.6],[2.6,1.6,2.9,.62]],air,g,.3);tube(.72,.68,1.1,air,2.4,2.22,0,g,18);tube(.6,.6,.08,blk0,3.46,2.22,0,g,18);tube(.24,.05,.5,dkg,3.5,2.22,0,g,12);const q=group(3.7,2.22,0,g);q.rotation.x=.5;for(let i=0;i<3;i++){const e=group(0,0,0,q);e.rotation.x=i*PI*2/3;bx(.08,1.35,.2,dkg,0,.1,0,e)}
 const w=(y,L,c,x)=>{const P=[[x+c/2,0],[x+c/2-.15,L*.36],[x+.1,L*.5],[x-.35,L*.5],[x-c/2,L*.36],[x-c/2,0]];plate([...P,...P.slice(1,5).reverse().map(([a,b])=>[a,-b])],y,y+.13,air,g,.03)};w(3.75,11,1.75,1.3);w(1.75,9.6,1.55,.7);
 loft([[-3.6,.1,.55,.08],[-1.5,-.1,.75,.38],[2,-.25,.75,.48],[4.2,0,.75,.34],[5,.4,.7,.06]],airL,g,.3);[-1,1.6].forEach(u=>bx(.7,1.1,.12,air,u,.65,0,g));
 SD.forEach(s=>{bar([1.7,1.8,s*3.3],[1.9,3.8,s*3.7],.06,trim,g);bar([.3,1.8,s*3.3],[.7,3.8,s*3.7],.06,trim,g);bar([1.4,2.9,s*.4],[1.5,3.8,s*.7],.05,trim,g);loft([[-.7,.62,.85,.05],[.1,.5,.92,.18],[1,.6,.9,.06]],airL,group(.6,.1,s*4.1,g),.3);bar([.8,.95,s*4.1],[.7,1.8,s*4.1],.05,trim,g);bx(1.1,.08,1.7,air,-4.4,2.45,s*.95,g);bx(.5,.03,1.1,tm,-.1+1.2,3.885,s*4,g)});
 frustum([[-5.3,-.06],[-3.6,-.06],[-3.6,.06],[-5.3,.06]],[[-5.1,-.04],[-4.4,-.04],[-4.4,.04],[-5.1,.04]],2.6,4.1,air,g);bx(.9,.35,.7,gl,.3,2.9,0,g);bx(.7,.3,.6,gl,-1,2.88,0,g);return g};
{const y=DK(-101.6)+2.9;pete(-100.5,y,-8.85,PI+.06);const x=-111;bx(3,.7,1.3,trim,x,DK(x)+.08,3.5);[-1,1].forEach(d=>bx(.5,.3,1.5,dkg,x+d,DK(x)+.05,3.5));pete(x,DK(x)+1,3.5,.25)}
dress(W1,-28,4,19.3,2.4);dress(W2,-23,0,22.5,2.2);dress(L1,-43,-34,19.4,2.2);
} });
