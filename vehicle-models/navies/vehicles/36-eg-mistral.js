registerVehicle({id:'eg-mistral',nation:'Egypt',name:'Mistral class',role:'Amphibious assault ship and helicopter carrier',naval:true,draft:6.3,build(K){
// ---- small toolbox ----
const {THREE:T,root,mats,M,paint,add,box,group}=K, team=mats.team, G={}, N={}, PI=Math.PI;
const geo=(k,f)=>G[k]||(G[k]=f()), name=(g,n)=>{N[n]=(N[n]||0)+1;g.name=n+'_'+N[n];return g;};
const bx=(w,h,d,m,x,y,z,p=root)=>add(geo('b'+[w,h,d],()=>Math.min(w,h,d)>1?box(w,h,d,.08):new T.BoxGeometry(w,h,d)),m,x,y,z,p);
const cy=(a,b,h,s,m,x,y,z,p=root,ax='y')=>{const o=add(geo('c'+[a,b,h,s],()=>new T.CylinderGeometry(a,b,h,s)),m,x,y,z,p);if(ax==='x')o.rotation.z=PI/2;if(ax==='z')o.rotation.x=PI/2;return o;};
const ball=(r,m,x,y,z,p=root)=>add(geo('s'+r,()=>new T.SphereGeometry(r,12,8)),m,x,y,z,p);
const ring=(r,w,h,m,x,y,z,p=root)=>add(geo('r'+[r,w,h],()=>{const s=new T.Shape();s.absarc(0,0,r,0,PI*2);const o=new T.Path();o.absarc(0,0,r-w,0,PI*2,true);s.holes.push(o);const g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:12});g.rotateX(-PI/2);return g;}),m,x,y,z,p);
const tris=(pos,m,p=root)=>{const g=new T.BufferGeometry(),n=pos.length/3,uv=new Float32Array(n*2);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();for(let i=0;i<n;i++){uv[i*2]=pos[i*3]+pos[i*3+2]*.7;uv[i*2+1]=pos[i*3+1]+pos[i*3+2]*.7;}g.setAttribute('uv',new T.BufferAttribute(uv,2));return add(g,m,0,0,0,p);};
// solid from 4 bottom + 4 top corners
const hex=(q,m,p)=>{const c=[0,1,2].map(i=>q.reduce((a,b)=>a+b[i],0)/8),o=[];
  for(const f of [[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])for(const t of [[0,1,2],[0,2,3]]){const [a,b,d]=t.map(i=>q[f[i]]),u=b.map((v,i)=>v-a[i]),w=d.map((v,i)=>v-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
    const s=n[0]*(a[0]+b[0]+d[0]-3*c[0])+n[1]*(a[1]+b[1]+d[1]-3*c[1])+n[2]*(a[2]+b[2]+d[2]-3*c[2]);s<0?o.push(...a,...d,...b):o.push(...a,...b,...d);}
  return tris(o,m,p);};
// tapered block: bottom rect [x0,x1,z0,z1] at y0, top rect at y1
const RC=[[0,2],[1,2],[1,3],[0,3]], taper=(b,t,y0,y1,m,p)=>hex([...RC.map(([i,j])=>[b[i],y0,b[j]]),...RC.map(([i,j])=>[t[i],y1,t[j]])],m,p);
// rounded body through sections [x, centreY, halfHeight, halfWidth], x ascending
const loft=(S,m,p,e=.75,n=12,z=0)=>{const f=v=>Math.sign(v)*Math.abs(v)**e,R=S.map(s=>[...Array(n)].map((_,i)=>{const a=(i+.5)/n*PI*2;return [s[0],s[1]+s[2]*f(Math.sin(a)),z+s[3]*f(Math.cos(a))];})),o=[],l=R[R.length-1];
  for(let i=0;i<R.length-1;i++)for(let j=0;j<n;j++){const k=(j+1)%n;o.push(...R[i][j],...R[i+1][j],...R[i+1][k],...R[i][j],...R[i+1][k],...R[i][k]);}
  for(let j=1;j<n-1;j++){o.push(...R[0][0],...R[0][j],...R[0][j+1]);o.push(...l[0],...l[j+1],...l[j]);}
  return tris(o,m,p);};
const bar=(a,b,w,m,p=root)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),l=A.distanceTo(B).toFixed(1),o=add(geo('k'+w+l,()=>new T.BoxGeometry(w,w,+l+.05)),m,0,0,0,p);o.position.copy(A).lerp(B,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),B.sub(A).normalize());return o;};
const rail=(P,y,m,p=root,step=4.4,h=1.15)=>{for(let i=0;i<P.length-1;i++){const [a,b]=[P[i],P[i+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/step));for(const k of [.55,1])bar([a[0],y+h*k,a[1]],[b[0],y+h*k,b[1]],.09,m,p);for(let j=i?1:0;j<=n;j++)bx(.1,h,.1,m,a[0]+(b[0]-a[0])*j/n,y+h/2,a[1]+(b[1]-a[1])*j/n,p);}};
const SEG={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'};
// each stroke of a number as [x0,x1,y0,y1]
const strokes=(str,h)=>{const t=h*.13,w=h*.52,o=[];[...str].forEach((c,i)=>{const X=i*h*.72;for(const s of SEG[c])o.push(({a:[0,w,h-t,h],d:[0,w,0,t],g:[0,w,h/2-t/2,h/2+t/2],b:[w-t,w,h/2,h],c:[w-t,w,0,h/2],f:[0,t,h/2,h],e:[0,t,0,h/2]})[s].map((v,k)=>k<2?v+X:v));});return o;};
const deckNum=(str,h,x,y,z,m,stern)=>{const g=group(x,y,z),W=(str.length-1)*h*.72+h*.52;if(stern)g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0,0,1),new T.Vector3(-1,0,0),new T.Vector3(0,-1,0)));for(const [a,b,c,e] of strokes(str,h))bx(+(b-a).toFixed(2),.3,+(e-c).toFixed(2),m,(a+b)/2-W/2,.1,h/2-(c+e)/2,g);return g;};
// ---- hull: H = {d, top, xs, xb(y), w0(u), w1(u), yb(u), fl} ----
const mkHull=H=>{
  const L=H.xb,U=[0,.05,.1,.16,.22,.3,.4,.5,.58,.64,.7,.75,.8,.84,.88,.91,.94,.97,1];
  const W=(u,y)=>{if(y>=H.d){const k=Math.min(1,(y-H.d)/(H.top-H.d))**H.fl;return H.w0(u)*(1-k)+H.w1(u)*k;}const b=H.yb(u),t=Math.min(1,Math.max(0,(y-b)/(H.d-b))*1.7);return H.w0(u)*(.68+.32*Math.sqrt(1-(1-t)**2));};
  const X=(u,y)=>H.xs+u*(L(y)-H.xs), Z=(x,y)=>W(Math.max(0,Math.min(1,(x-H.xs)/(L(y)-H.xs))),y);
  const skin=(lv,m,bottom)=>{const o=[],q=(a,b,c,d,f)=>f?o.push(...a,...b,...c,...a,...c,...d):o.push(...a,...c,...b,...a,...d,...c),P=(u,y,s)=>[X(u,y),y,s*W(u,y)];
    for(let i=0;i<U.length-1;i++){const a=U[i],b=U[i+1];for(let j=0;j<lv.length-1;j++)for(const s of [1,-1])q(P(a,lv[j](a),s),P(b,lv[j](b),s),P(b,lv[j+1](b),s),P(a,lv[j+1](a),s),s>0);if(bottom)q(P(a,lv[0](a),1),P(b,lv[0](b),1),P(b,lv[0](b),-1),P(a,lv[0](a),-1),false);}
    for(let j=0;j<lv.length-1;j++)q(P(1,lv[j](1),1),P(1,lv[j](1),-1),P(1,lv[j+1](1),-1),P(1,lv[j+1](1),1),true);
    return tris(o,m);};
  // raised patch following the hull side; t narrows the lower edge (rust streaks)
  const patch=(x0,x1,y0,y1,out,m,s,t=0)=>{const f=(x,y,k)=>[x,y,s*(Z(x,y)+k)],a=x0+t,b=x1-t;return hex([f(a,y0,-.4),f(b,y0,-.4),f(b,y0,out),f(a,y0,out),f(x0,y1,-.4),f(x1,y1,-.4),f(x1,y1,out),f(x0,y1,out)],m);};
  const both=(...a)=>{patch(...a,1);patch(...a,-1);};
  const num=(str,x,y,h,m,out=.3)=>{for(const s of [1,-1]){const w=(str.length-1)*h*.72+h*.52;for(const [a,b,c,e] of strokes(str,h))s>0?patch(x-w/2+a,x-w/2+b,y+c,y+e,out,m,s):patch(x+w/2-b,x+w/2-a,y+c,y+e,out,m,s);}};
  return {W,X,Z,skin,patch,both,num};};
// ---- shared small materials (muted) ----
const white=M(0xc4c6c0),yel=M(0x8c8060),blk=M(0x202324),org=M(0x9a5834),red=M(0x74382f),glass=M(0x1c2c34,{roughness:.35}),steel=M(0x44494a,{roughness:.75}),lite=M(0x959c9a),bronze=M(0x85703f,{roughness:.55}),rub=mats.rubber,rust=M(0x7b6a59),rl=M(0x79827f);
// ---- aircraft (nose +X, wheels at y=0, true metres; scale the group) ----
const heliAt=(x,y,z,r,s,p=root)=>{const g=name(group(x,y,z,p),'aircraft');g.rotation.y=r;g.scale.set(s,s,s);return g;};
const rotor=(p,x,y,z,R,n,ch,o={})=>{const g=name(group(x,y,z,p),'rotor');cy(.35,.45,.4,8,steel,0,0,0,g);for(let i=0;i<n;i++){const h=group(0,.08,0,g);h.rotation.y=o.fold?PI+(i-(n-1)/2)*.13:(o.a||.4)+i*PI*2/n;h.rotation.z=-.02;bx(R-.8,.09,ch,blk,R/2-.4,0,0,h);bx(.8,.1,ch,yel,R-.5,0,0,h);bx(1.4,.2,.25,steel,.8,0,0,h);}return g;};
const tailRotor=(p,x,y,z,R)=>{const g=name(group(x,y,z,p),'rotor');cy(.16,.16,.4,6,steel,0,0,0,g,'z');for(let i=0;i<4;i++){const h=group(0,0,.12,g);h.rotation.z=i*PI/2+.4;bx(R,.24,.08,blk,R/2,0,0,h);}};
const wheel=(p,x,z,r=.42,top=1)=>{cy(r,r,.32,10,rub,x,r,z,p,'z');bx(.16,top,.16,steel,x,r+top/2,z*.93,p);};
const hawk=(p,c,c2,fold)=>{
  loft([[-4.6,2.1,.7,.7],[-3,1.9,1.05,1.1],[2.4,1.85,1.1,1.15],[4,1.65,.9,1],[5.1,1.4,.6,.75],[5.6,1.3,.3,.4]],c,p);
  loft([[-10.6,2.7,.26,.18],[-4,2.25,.65,.6]],c,p);loft([[-3.8,3.1,.3,.7],[-2.4,3.25,.5,1.05],[1.4,3.25,.45,.95],[2.3,2.95,.25,.6]],c2,p);
  hex([[2.6,2.1,-1.1],[4.55,1.9,-.82],[4.55,1.9,.82],[2.6,2.1,1.1],[2.2,2.9,-.8],[2.9,2.78,-.7],[2.9,2.78,.7],[2.2,2.9,.8]],glass,p);bx(1.9,.08,.12,c,3.6,2.4,0,p).rotation.z=-.5;
  for(const s of [1,-1]){bx(1.8,1.3,.1,c2,-.4,1.85,s*1.16,p);bx(.6,.5,.12,glass,-.8,2.2,s*1.19,p);bx(.6,.5,.12,glass,.1,2.2,s*1.19,p);bx(.7,.6,.12,glass,1.75,2.2,s*1.13,p);cy(.28,.34,.9,8,blk,-3.8,3.2,s*.68,p,'x');cy(.3,.3,.15,8,blk,1.3,3.3,s*.72,p,'x');wheel(p,2.3,s*1.35);bx(.9,.25,.4,c2,2.2,1.1,s*1.15,p);bx(1,.12,2,c,-10.1,2.75,s*1,p);cy(.24,.24,2,8,c2,-1.8,1.3,s*1.5,p,'x');bx(.3,.2,.6,c2,-1.8,1.4,s*1.25,p);}
  hex([[-11.4,2.5,-.13],[-9.6,2.5,-.13],[-9.6,2.5,.13],[-11.4,2.5,.13],[-12.4,4.9,-.1],[-11.4,4.9,-.1],[-11.4,4.9,.1],[-12.4,4.9,.1]],c,p);bx(.8,.4,.27,team,-11.75,4.5,0,p);
  wheel(p,-9.2,0,.3,1.7);tailRotor(p,-11.8,4.6,.25,1.5);cy(.18,.3,.8,6,steel,0,3.85,0,p);rotor(p,0,4.2,0,8.2,4,.55,{fold});};
const chinook=(p,c,c2)=>{
  loft([[-7.6,2.5,.75,1.45],[-6.5,2.15,1.2,1.7],[5,2.1,1.25,1.7],[6.6,1.95,1.05,1.5],[7.8,1.65,.65,1],[8.2,1.55,.3,.5]],c,p,.55);
  hex([[5.8,2.3,-1.5],[7.6,2.05,-1],[7.6,2.05,1],[5.8,2.3,1.5],[5.3,3.2,-1.1],[6.3,3.05,-.9],[6.3,3.05,.9],[5.3,3.2,1.1]],glass,p);bx(1.6,.08,.12,c,6.8,2.65,0,p).rotation.z=-.7;
  taper([3.6,7,-.9,.9],[4.6,6.4,-.55,.55],3,4.4,c2,p);taper([-8.2,-4,-.95,.95],[-7.9,-5.4,-.55,.55],3,5.9,c,p);bx(1.2,.35,1.16,team,-6.8,5.4,0,p);bx(6.5,.4,1.1,c2,-.6,3.4,0,p);for(let i=0;i<4;i++)bx(.25,.15,1.7,c2,-3+i*1.8,3.37,0,p);
  for(const s of [1,-1]){loft([[-5.8,1.4,.4,.3],[-5,1.3,.65,.6],[4,1.3,.65,.6],[4.8,1.4,.4,.3]],c2,p,.7,8,s*1.8);cy(.55,.5,2.2,10,c2,-5.4,3.9,s*1.4,p,'x');cy(.4,.4,.3,10,blk,-6.6,3.9,s*1.4,p,'x');cy(.42,.42,.3,10,steel,-4.3,3.9,s*1.4,p,'x');for(let i=0;i<5;i++)cy(.26,.26,.14,8,glass,-3.4+i*1.6,2.6,s*1.71,p,'z');wheel(p,3.6,s*1.8,.45,.7);wheel(p,-4.8,s*1.8,.45,.7);}
  bx(2.2,.16,2.4,c2,-8.3,1.1,0,p).rotation.z=.3;
  for(const [x,y,a] of [[5.6,4.6,.2],[-6.6,6.1,1.2]]){cy(.22,.35,.5,6,steel,x,y-.15,0,p);rotor(p,x,y+.15,0,9,3,.7,{a});}};
const attack=(p,c,c2,coax,fold)=>{
  loft([[-3.8,2.1,.65,.5],[-2,1.9,.95,.75],[2,1.8,.95,.75],[3.8,1.55,.7,.58],[5.2,1.35,.4,.4],[5.6,1.3,.2,.2]],c,p);loft([[-8.6,2.6,.26,.2],[-3.4,2.2,.6,.45]],c,p);
  hex([[1.4,2.3,-.72],[4.4,1.95,-.48],[4.4,1.95,.48],[1.4,2.3,.72],[1,3.1,-.45],[2.7,2.85,-.4],[2.7,2.85,.4],[1,3.1,.45]],glass,p);bx(.12,.8,1.2,c,2.6,2.5,0,p);
  loft([[-3,2.85,.3,.6],[-1.8,2.95,.45,.95],[.6,2.95,.4,.85]],c2,p);
  for(const s of [1,-1]){bx(1.2,.14,2.2,c2,-.6,1.9,s*1.7,p);cy(.28,.28,1.7,8,c2,-.5,1.5,s*1.7,p,'x');cy(.2,.28,.12,8,blk,.4,1.5,s*1.7,p,'x');bx(1.6,.4,.5,steel,-.5,1.66,s*2.5,p);for(const k of [-.13,.13])cy(.1,.1,1.8,6,steel,-.45,1.5,s*2.5+k,p,'x');wheel(p,1.6-coax*2.4,s*1.2,.38,1.1);cy(.25,.28,.6,8,blk,-3,2.9,s*.58,p,'x');}
  hex([[-9.3,2.4,-.11],[-7.5,2.4,-.11],[-7.5,2.4,.11],[-9.3,2.4,.11],[-9.8,4.3,-.08],[-8.8,4.3,-.08],[-8.8,4.3,.08],[-9.8,4.3,.08]],c,p);bx(.7,.35,.23,team,-9.15,3.95,0,p);bx(.9,.12,3.6,c,-7.6,2.7,0,p);for(const s of [1,-1])bx(1,.8,.12,c2,-7.6,2.9,s*1.8,p);
  wheel(p,coax?4:-7.2,0,.3,coax?.8:1.8);ball(.34,blk,5,1,0,p);cy(.07,.07,1.6,6,steel,4.2,1.05,coax?.65:0,p,'x');bx(1.2,.3,.36,steel,3.3,1.12,coax?.55:0,p);
  cy(.16,.26,coax?2.1:.8,6,steel,0,coax?4.2:3.6,0,p);rotor(p,0,4,0,7,coax?3:4,.5,{a:.2,fold});if(coax){rotor(p,0,5.2,0,7,3,.5,{a:1.2,fold});ball(.3,c2,0,5.45,0,p);}else tailRotor(p,-9.3,3.9,.2,1.35);};
// ---- vehicles, boats, weapons ----
const tank=(p,x,y,z,r,s,c)=>{const g=group(x,y,z,p);g.rotation.y=r;g.scale.set(s,s,s);taper([-3.4,3.5,-1.2,1.2],[-3.2,2.5,-1.6,1.6],.5,1.5,c,g);for(const k of [1,-1]){bx(6.8,.9,.6,rub,0,.45,k*1.45,g);bx(6.4,.12,.75,c,-.2,1.2,k*1.5,g);for(let i=0;i<6;i++)cy(.32,.32,.12,8,steel,-2.6+i*1.03,.4,k*1.8,g,'z');}const t=name(group(-.3,1.45,0,g),'turret');taper([-1.7,1.6,-1.3,1.3],[-1.5,.7,-1,1],0,.8,c,t);cy(.35,.35,.2,8,steel,-.3,.85,.5,t);bx(.7,.08,.6,team,-.9,.83,-.4,t);bx(.8,.5,2,c,-2,.45,0,t);const b=name(group(1.2,.42,0,t),'barrel');cy(.09,.12,4.4,8,c,2.2,0,0,b,'x');cy(.15,.15,.6,8,c,2.4,0,0,b,'x');b.rotation.z=.03;return g;};
const truck=(p,x,y,z,r,s,c,load)=>{const g=group(x,y,z,p);g.rotation.y=r;g.scale.set(s,s,s);bx(7,.3,1.4,steel,0,.95,0,g);bx(1.7,1.5,2.2,c,2.5,1.8,0,g);bx(.12,.6,1.8,glass,3.36,2.1,0,g);bx(4.8,load?1.7:.6,2.3,load||c,-1.1,load?1.95:1.4,0,g);if(load)for(let i=0;i<4;i++)bx(.1,1.75,2.4,c,-3+i*1.3,1.97,0,g);for(const i of [-2.6,-1.3,2.4])for(const k of [1,-1])cy(.5,.5,.4,10,rub,i,.5,k*1,g,'z');return g;};
const tug=(x,y,z,r,s,c=yel)=>{const g=group(x,y,z);g.rotation.y=r;g.scale.set(s,s,s);bx(4,.7,2,c,0,.85,0,g);bx(1.1,1,1.5,c,-.9,1.6,0,g);bx(.12,.55,1.3,glass,-.3,1.75,0,g);bx(1.2,.1,1.6,lite,-.9,2.15,0,g);for(const i of [-1.2,1.2])for(const k of [1,-1])cy(.42,.42,.32,8,rub,i,.42,k*.95,g,'z');return g;};
const rhib=(p,x,y,z,r,s)=>{const g=group(x,y,z,p);g.rotation.y=r;g.scale.set(s,s,s);loft([[-3.8,.6,.5,.9],[2,.6,.55,1],[4.2,.85,.25,.2]],steel,g);for(const k of [1,-1])loft([[-4,.95,.3,.3],[2,.95,.32,.32],[4,1.15,.18,.18]],blk,g,1,8,k*1);bx(6,.15,1.6,lite,-.8,1,0,g);bx(1,1,.8,lite,-.4,1.5,0,g);bx(.1,.4,.7,glass,.12,2,0,g);bx(.5,1,.7,blk,-4,1.1,0,g);for(const k of [-.75,.75])bx(.1,1.4,.1,steel,-2.7,1.7,k,g);bx(.3,.1,1.6,org,-2.7,2.4,0,g);return g;};
// landing craft: bow +X, waterline at y=0
const lcraft=(p,x,y,z,r,L,W,c,dk)=>{const g=group(x,y,z,p);g.rotation.y=r;const h=L/2,q=W/2;hex([[-h,-1,-q],[h-4,-1,-q],[h-4,-1,q],[-h,-1,q],[-h,.7,-q],[h,.7,-q],[h,.7,q],[-h,.7,q]],c,g);bx(L-1,.3,W-1.2,dk,-.2,.75,0,g);
  for(const s of [1,-1]){bx(L-1,1.5,.5,c,-.3,1.35,s*(q-.25),g);bx(L-1,.12,.62,dk,-.3,2.15,s*(q-.25),g);for(let i=0;i<6;i++)cy(.38,.38,.3,8,rub,-h+2+i*(L-5)/5,.7,s*(q+.08),g,'z');for(let i=0;i<5;i++)bx(.15,1.3,.12,dk,-h+1.5+i*(L-4)/4,1.3,s*(q-.55),g);rail([[-h+1,s*(q-.2)],[-h+7,s*(q-.2)]],2.15,lite,g,1.5,.9);}
  const rp=group(h-.4,.8,0,g);rp.name='craft_ramp';rp.rotation.z=1.05;bx(3.6,.25,W-.9,c,1.8,0,0,rp);for(let i=0;i<5;i++)bx(.15,.15,W-1.4,dk,.6+i*.6,-.17,0,rp);
  bx(3.4,2.4,2,c,-h+2.4,2,q-1.2,g);bx(2.6,1.3,1.8,c,-h+2.4,3.8,q-1.2,g);bx(2.7,.5,1.9,glass,-h+2.4,4,q-1.2,g);bx(2.8,.14,2,c,-h+2.4,4.5,q-1.2,g);bx(1.6,.1,1,team,-h+2.4,4.6,q-1.2,g);cy(.05,.07,1.6,6,lite,-h+1.6,5.3,q-1.2,g);bx(.9,.15,.2,lite,-h+1.6,5.7,q-1.2,g);bx(3,.8,W-3.4,steel,-h+2.2,1.3,-.9,g);for(let i=0;i<4;i++)bx(.4,.1,W-3.8,blk,-h+1.2+i*.7,1.75,-.9,g);return g;};
// remote gun mount
const gun=(x,y,z,r,s,c)=>{const b=group(x,y,z);b.scale.set(s,s,s);cy(1.1,1.25,.6,12,c,0,.3,0,b);const t=name(group(0,.6,0,b),'turret');t.rotation.y=r;taper([-1.1,1,-.7,.7],[-.9,.5,-.55,.55],0,1.2,c,t);bx(.7,.08,.7,team,-.2,1.22,0,t);bx(.5,.45,.4,glass,.3,1.4,.4,t);const q=name(group(.6,.7,0,t),'barrel');q.rotation.z=.25;bx(1,.4,.4,steel,.2,0,0,q);cy(.07,.09,2.8,8,steel,1.9,0,0,q,'x');cy(.12,.12,.3,8,blk,3.2,0,0,q,'x');bx(.8,.7,.45,c,0,.6,-.9,t);bx(.8,.7,.45,c,0,.6,.9,t);return b;};
const dome=(r,x,y,z,h=1,p=root,m=lite)=>{cy(r*.5,r*.65,h,8,lite,x,y+h/2,z,p);ball(r,m,x,y+h+r*.75,z,p);};
const screw=(x,y,z,R,n,p=root)=>{const g=name(group(x,y,z,p),'propeller');cy(R*.2,R*.26,R*.6,8,bronze,0,0,0,g,'x');for(let i=0;i<n;i++){const h=group(0,0,0,g);h.rotation.x=i*PI*2/n;bx(.18,+(R*.86).toFixed(2),+(R*.5).toFixed(2),bronze,0,R*.52,0,h).rotation.y=.6;}return g;};
const windows=(x0,x1,n,y,z,w,h,fr)=>{for(let i=0;i<n;i++){const x=n>1?x0+(x1-x0)*i/(n-1):x0;if(fr)bx(w+.3,h+.3,.24,fr,x,y,z);bx(w,h,.4,glass,x,y,z);}};
const windowsX=(z0,z1,n,y,x,w,h)=>{for(let i=0;i<n;i++)bx(.4,h,w,glass,x,y,n>1?z0+(z1-z0)*i/(n-1):z0);};
const whip=(x,y,z,h,p=root)=>{cy(.2,.25,.6,6,lite,x,y+.3,z,p);cy(.05,.09,h,5,lite,x,y+h/2,z,p);};
// four-legged lattice mast with cross bracing, n bays
const lattice=(x,z,y0,y1,a,b,n,m,w=.2)=>{const P=(k,i)=>{const r=a+(b-a)*k/n;return [x+r*[1,1,-1,-1][i%4],y0+(y1-y0)*k/n,z+r*[1,-1,-1,1][i%4]];};for(let i=0;i<4;i++){bar(P(0,i),P(n,i),w*1.3,m);for(let k=0;k<n;k++){bar(P(k,i),P(k+1,i+1),w*.7,m);bar(P(k+1,i),P(k+1,i+1),w*.8,m);}}bx(b*2+.3,.2,b*2+.3,m,x,y1,z);};
// platform with railing
const deckRail=(x0,x1,z0,z1,y,m,rm)=>{bx(x1-x0,.25,z1-z0,m,(x0+x1)/2,y,(z0+z1)/2);rail([[x0,z0],[x1,z0],[x1,z1],[x0,z1],[x0,z0]].map(p=>[p[0]+(p[0]===x0?.1:-.1),p[1]+(p[1]===z0?.1:-.1)]),y+.12,rm,root,2.8,1.1);};
// louvred vent, door, ladder on a wall facing z (k = +-1)
const vent=(x,y,z,k,w,h,c)=>{bx(w,h,.3,c,x,y,z);const n=Math.round(h/.45);for(let j=0;j<n;j++)bx(w-.3,.16,.44,blk,x,y-h/2+(j+.5)*h/n,z);};
const door=(x,y,z,c,c2)=>{bx(1.3,2.3,.24,c,x,y+1.2,z);bx(.95,1.9,.4,c2,x,y+1.2,z);};
const ladder=(x,y0,y1,z,m)=>{for(const s of [-.3,.3])bx(.08,y1-y0,.4,m,x+s,(y0+y1)/2,z);for(let y=y0+.4;y<y1;y+=.6)bx(.6,.08,.44,m,x,y,z);};
// ===== HULL (true 199 x 32 m) =====
const D=26.5,d=6.3,grey=paint(0x868986),greyB=paint(0x7e817e),greyC=paint(0x8d908d),sup=paint(0x8a8d89),deck=M(0x393836),deckB=M(0x343331),deckC=M(0x3f3e3b),bot=paint(0x4d2a24),boot=M(0x191a1a),seam=M(0x70736f),inner=M(0x858883),sand=paint(0x6c6553),sand2=paint(0x5a5343),tan=paint(0x656155),scuff=M(0x2a2825);
const stern=u=>u<.28?3.5*(1-(u/.28)**2.2):0, bowT=(u,a,p)=>u<a?0:((u-a)/(1-a))**p;
// slab sides carried far forward, then a hard flare up to the blunt deck edge
const H=mkHull({d,top:25.4,xs:-97,fl:.75,xb:y=>y>=d?88+10*((y-d)/19.1):84+4*(y/d),w0:u=>(14.8+.7*Math.min(1,u/.2))*(1-bowT(u,.62,1.8))+.35,w1:u=>15.7-6.6*bowT(u,.86,2.2),yb:stern});
H.skin([stern,u=>stern(u)+(d-stern(u))*.12,u=>stern(u)+(d-stern(u))*.3,u=>stern(u)+(d-stern(u))*.6,()=>5.7],bot,true);
H.skin([()=>5.7,()=>7],boot);H.skin([()=>7,()=>11,()=>16,()=>21,()=>25.4],grey);
loft([[74,2.7,2.2,1.2],[84,2.7,2.4,1.8],[90,2.9,2,1.5],[93.5,3,.9,.8]],bot);
for(let i=0;i<18;i++)H.both(-96+i*10.4,-95.8+i*10.4,7.2,22.4,.24,seam);for(const y of [11,20.4])for(let i=0;i<10;i++)H.both(-96.6+i*18,-78.6+i*18,y,y+.18,.24,seam);
// rubbing strake and team stripe
{const X=[-96.9,-50,0,40,58,68,77,85,91,95];for(let i=0;i<9;i++){H.both(X[i],X[i+1],23,23.9,.3,team);if(i<6)H.both(X[i],X[i+1],14.6,15,.4,greyB);}}
// stern frame, dock opening z -8.2..8.2, y 3.6..14.6
for(const s of [1,-1])for(const [a,b] of [[3.6,5.7],[5.7,7],[7,15],[15,25.4]]){const m=a<5?bot:a<6?boot:grey,A=H.W(0,a+.01),B=H.W(0,b-.01),z=s*8.2;hex([[-97.2,a,z],[-95.6,a,z],[-95.6,a,s*A],[-97.2,a,s*A],[-97.2,b,z],[-95.6,b,z],[-95.6,b,s*B],[-97.2,b,s*B]],m);}
bx(1.6,10.8,16.6,grey,-96.4,20,0);bx(1.6,.7,16.6,bot,-96.4,3.8,0);
bx(56,.4,16.8,steel,-68.6,4,0);bx(56,.4,16.8,inner,-68.6,14.8,0);bx(.5,11.2,16.8,inner,-41,9.4,0);
for(const s of [1,-1]){bx(56,10.8,.4,inner,-68.6,9.4,s*8.3);bx(55,.5,.5,steel,-68.6,8.4,s*8.1);for(let i=0;i<11;i++){bx(.4,6.6,.5,steel,-94+i*5,11.2,s*8.15);bx(1.2,.2,.3,mats.lamp,-91.6+i*5,14.5,s*4.6);}
  bx(.4,9.4,.7,seam,-97.4,10,s*8.7);bar([-97.2,12.4,s*8.8],[-105.5,4.8,s*7.8],.32,steel);
  // stern galleries: dark openings with railings, ladder, lights
  for(const [y,w] of [[18.4,3.6],[12.4,3.6]]){bx(.4,3,w+.5,seam,-97.3,y,s*11.9);bx(.5,2.5,w,blk,-97.36,y,s*11.9);rail([[-97.7,s*11.9-w/2],[-97.7,s*11.9+w/2]],y-1.3,rl,root,1.2,1);bx(.6,.2,w,grey,-97.5,y-1.3,s*11.9);}
  for(let i=0;i<9;i++)bx(.4,.1,.6,rl,-97.3,8+i*.9,s*14.4);}
bx(.4,.6,17.6,seam,-97.4,14.7,0);for(const z of [-6,-2,2,6])bx(.36,.3,1.2,mats.lamp,-97.3,15.6,z);deckNum('1010',2.6,-97.3,20,0,white,true);
{const r=group(-97.2,4.6,0);r.name='ramp';r.rotation.z=.07;bx(10.5,.6,16,grey,-5.2,-.1,0,r);for(const s of [1,-1])bx(10.5,1.1,.5,greyB,-5.2,.3,s*7.7,r);for(let i=0;i<8;i++)bx(.25,.25,15,steel,-1.2-i*1.2,.3,0,r);}
// ===== FLIGHT DECK: long, square-shouldered =====
const sb=[[80,16],[88,15.2],[94,13.4],[98.6,10]];
{const P=[[-98.6,-16],[-98.6,16],...sb,...sb.map(([x,z])=>[x,-z]).reverse()],sh=new T.Shape(P.map(p=>new T.Vector2(p[0],-p[1])));
 for(const [y,t,m] of [[25.2,.9,grey],[26.1,.4,deck]]){const g=new T.ExtrudeGeometry(sh,{depth:t,bevelEnabled:false});g.rotateX(-PI/2);add(g,m,0,y,0);}}
for(const s of [1,-1])for(const [a,b] of [[80,88],[88,94]]){const w=x=>x<88?16-.8*(x-80)/8:15.2-1.8*(x-88)/6;hex([[a,22.6,s*(H.Z(a,22.6)-.2)],[b,22.6,s*(H.Z(b,22.6)-.2)],[b,22.6,s*(H.Z(b,22.6)+.1)],[a,22.6,s*(H.Z(a,22.6)+.1)],[a,25.4,s*8],[b,25.4,s*8],[b,25.4,s*(w(b)-.2)],[a,25.4,s*(w(a)-.2)]],grey);}
let q=11;const rnd=()=>(q=q*16807%2147483647)/2147483647;
for(let i=0;i<17;i++)for(let j=0;j<4;j++)if(rnd()>.55)bx(10.2,.16,7,rnd()>.5?deckB:deckC,-87+i*10.4,D+.03,-11.4+j*7.4);
for(let i=0;i<17;i++)bx(.18,.2,29,scuff,-81.8+i*10.4,D+.05,0);for(let i=0;i<13;i++)bx(4+rnd()*7,.22,.5,scuff,-80+i*12,D+.05,-5.6+(rnd()-.5)*7);
// lifts: one at the stern, one behind the island
for(const [x,z,w,l] of [[-86,-3.6,16.5,14],[-31.5,9.6,13,10]]){const e=name(group(x,D+.05,z),'elevator');bx(w,.26,l,deckC,0,0,0,e);for(const s of [1,-1]){bx(w,.36,.3,yel,0,0,s*(l/2-.2),e);bx(.3,.36,l,yel,s*(w/2-.2),0,0,e);bx(.2,.3,l-1,scuff,s*w/4,.02,0,e);}}
const cz=-5.8,spot=[76,49,22,-5,-32,-59];
for(let i=0;i<34;i++)bx(2.6,.3,.35,white,-75.6+i*4.9,D+.09,cz);bx(166,.3,.3,white,2,D+.09,4.4);bx(188,.3,.3,white,-3,D+.09,-14.7);
spot.forEach((x,i)=>{ring(6.4,.42,.32,white,x,D,cz);ring(2.8,.3,.32,white,x,D,cz);bx(12,.3,.35,yel,x,D+.1,cz+3.4);bx(.35,.3,14,white,x,D+.1,cz);deckNum(String(i+1),3.4,x-9,D+.1,1.6,white);for(const s of [1,-1])for(const k of [1,-1])cy(.28,.28,.3,6,steel,x+s*4.6,D+.05,cz+k*4.7);});
bx(.9,.36,25,team,92,D+.05,0);bx(1,.36,31,team,-97.6,D+.05,0);bx(11,.34,4.4,team,-88,D+.04,10.6);deckNum('10',3.2,-88,D+.2,10.6,white);
// ===== DECK EDGE: nets, liferafts, lights =====
for(const s of [1,-1])for(let i=0;i<44;i++){const x=-95+i*4;if(x>78)continue;bx(3.7,.12,1.5,i%2?steel:seam,x,25.9,s*16.7).rotation.x=s*-.2;bx(3.9,.14,.14,rl,x,26.08,s*17.4);if(i%2)bx(.16,.16,1.6,rl,x+1.9,25.85,s*16.7);if(i%4==0)bx(.4,.3,.3,mats.lamp,x,D+.1,s*15.8);}
for(const s of [1,-1])for(let g=0;g<7;g++)for(let i=0;i<6;i++){const x=-84+g*23+i*1.8;if(x>72)continue;cy(.42,.42,1.5,10,lite,x,24.6,s*16.15,root,'x');if(i%2)bx(.2,.25,1.2,steel,x,24.1,s*15.95);}
rail([[-98.4,-15.6],[-98.4,15.6]],D,rl,root,3.4,1);rail([...sb.slice(1),...sb.slice(1).map(([x,z])=>[x,-z]).reverse()].map(([x,z])=>[x-.3,z*.985]),D,rl,root,3.4,1);
// ===== HULL SIDES =====
H.num('1010',72,10.6,3.8,blk,.26);H.num('1010',72.3,10.85,3.8,white,.36);
for(const s of [1,-1]){
  // two tall boat bays with davits, two louvred hangar openings
  for(let i=0;i<4;i++){const x=-8+i*12.4;H.patch(x-.4,x+10.4,15.2,22.4,.26,greyC,s);H.patch(x,x+10,15.6,22,.34,blk,s);bx(10,.3,1.9,steel,x+5,15.9,s*16.1);rail([[x,s*16.95],[x+10,s*16.95]],16,rl,root,3.4,1);for(let k=1;k<4;k++)H.patch(x+k*2.5-.12,x+k*2.5+.12,15.6,22,.42,seam,s);
    if(i%3){for(const k of [1.2,8.6]){bar([x+k,21.6,s*15.6],[x+k,21.3,s*17.7],.24,rl);bar([x+k,21.3,s*17.6],[x+k,18.2,s*16.8],.08,blk);}if(i==1)rhib(root,x+5,16.4,s*16.6,0,.95);else{const g=group(x+5,16.3,s*16.7);loft([[-4,1.1,.9,.9],[3,1.1,.95,1],[4.2,1.4,.45,.35]],org,g);bx(4.6,.8,1.5,lite,-.5,2.2,0,g);bx(3.4,.35,1.6,glass,-.4,2.3,0,g);}}
    else for(let k=0;k<5;k++)bx(1.4,1.2,1,[lite,seam,tan][k%3],x+1.4+k*1.8,16.6,s*15.9);}
  for(let i=0;i<2;i++){const x=-72+i*15;H.patch(x-.4,x+11.4,16.2,22,.26,greyC,s);for(let k=0;k<9;k++)H.patch(x,x+11,16.5+k*.6,16.8+k*.6,.4,blk,s);H.patch(x+5.3,x+5.7,16.4,21.9,.5,greyB,s);}
  // closed vehicle side door with frame and hinge arms, pilot door, scuttles
  H.patch(-62,-50,7.8,13.6,.28,greyC,s);H.patch(-61.6,-50.4,8.1,13.3,.36,seam,s);for(let i=0;i<4;i++)H.patch(-61.3+i*2.75,-59+i*2.75,8.4,13,.44,grey,s);for(const x of [-62.6,-49.8])H.patch(x,x+.4,7.6,14.4,.5,greyB,s);
  H.patch(44,46,8.4,11.2,.3,seam,s);H.patch(44.3,45.7,8.7,10.9,.38,greyB,s);for(let i=0;i<11;i++)H.patch(48,48.7,7.4+i*1.2,7.55+i*1.2,.34,rl,s);
  for(let i=0;i<15;i++){const x=-36+i*7.2;H.patch(x,x+.7,17.8-(x>-10?5.4:0),18.5-(x>-10?5.4:0),.3,blk,s);}for(let i=0;i<8;i++)H.patch(46+i*4,46.8+i*4,18,18.8,.3,blk,s);
  for(let i=0;i<5;i++){H.patch(80,80.5,1.8+i,2.2+i,.2,lite,s);H.patch(-92,-91.5,4+i*.8,4.3+i*.8,.2,lite,s);}
  for(const x of [76,80.6])H.patch(x,x+3.2,19.2,21.6,.3,blk,s);
  {const z=s*(H.Z(86,14.4)+.35);H.patch(84.6,87.4,14.2,17.2,.28,blk,s);bx(.45,2.6,.4,steel,86,14.6,z);bx(2.4,.5,.55,steel,86,13.4,z);cy(.4,.4,.5,8,steel,86,16.1,z+s*.4,root,'z');}
  for(const x of [66,70]){const w=s*H.Z(x,2.7);cy(1.25,1.25,.5,14,lite,x,2.7,w,root,'z');cy(1,1,.65,14,blk,x,2.7,w,root,'z');}bx(66,.9,.3,bot,-6,1,s*12.4).rotation.x=s*-.7;bx(4,.35,3.2,bot,10,2,s*15.4).rotation.x=s*.35;
  // two steering pods, each with one pulling propeller
  const g=group(-84,2.35,s*7.4);taper([-1.6,1.6,-.45,.45],[-2,2.2,-.8,.8],.6,1.9,bot,g);loft([[-4.2,0,.35,.35],[-2,0,.95,.95],[2.4,0,1,1],[3.8,0,.6,.6]],bot,g,1);bx(3,1.9,.25,bot,-3,-.7,0,g);screw(4.1,0,0,2.2,4,g);}
// ===== ISLAND: long slab-sided block =====
const zi=11.4;
taper([-19,38,7.6,15.3],[-19,38,7.7,15.2],D,D+6,sup);taper([-17.6,36,7.9,15],[-17.6,35.4,8,14.9],D+6,D+9,sup);taper([4,35,8,14.9],[4.4,34.4,8.1,14.8],D+9,D+11.6,sup);
bx(57.4,.3,8.2,greyB,9.5,D+6,zi);bx(54,.3,7.5,greyB,9,D+9,zi);for(const z of [7.62,15.28])bx(57,.45,.3,team,9.5,D+5.2,z);
// bridge with deep wings and raked windows
taper([19,35,6.4,16],[19,35.6,6.2,16.2],D+11.6,D+12.7,sup);taper([19.2,35.4,6.35,16.05],[19.2,34.7,6.7,15.7],D+12.7,D+14.1,glass);taper([18.6,35.6,6.1,16.3],[18.6,35,6.3,16.1],D+14.1,D+14.8,sup);
for(let i=0;i<11;i++)for(const z of [6.48,15.92])bx(.18,1.45,.25,sup,20+i*1.45,D+13.4,z);for(let i=0;i<9;i++)bx(.3,1.5,.18,sup,35.1,D+13.4,7+i*1.1);
bx(8,.2,4,team,27,D+14.85,zi);rail([[18.8,6.4],[35,6.4],[35,16],[18.8,16],[18.8,6.4]],D+14.8,rl,root,3.4,1);bx(2.4,1,2,seam,21,D+15.2,9);dome(.9,32,D+14.8,14,.5);dome(.9,32,D+14.8,8.8,.5);
// flying control, port side aft
taper([-14,-4,6.6,8.4],[-14.2,-3.8,6,8.4],D+9.2,D+10.2,sup);taper([-14.1,-3.9,6.1,11],[-14,-4,6.5,11],D+10.2,D+11.5,glass);bx(10.8,.35,5.2,sup,-9,D+11.7,8.6);taper([-14,-4,8,11],[-14,-4,8,11],D+9,D+10.2,sup);for(let i=0;i<6;i++)bx(.18,1.3,.25,sup,-13.7+i*1.9,D+10.85,6.2);
for(const x of [-12,-6])bar([x,D+7.2,7.9],[x,D+9.2,6.8],.25,sup);
// forward mast: tapered plated tower with 3D radar drum
taper([8,16.5,8.6,14.2],[10.2,14.6,9.9,12.9],D+11.6,D+22,sup);for(const [y,a] of [[15,4.4],[18.6,3.9]]){bx(a*2,.25,a*1.6,greyB,12.4,D+y,zi);const A=a-.1,B=a*.8-.1;rail([[12.4-A,zi-B],[12.4+A,zi-B],[12.4+A,zi+B],[12.4-A,zi+B],[12.4-A,zi-B]],D+y+.1,rl,root,3.4,1);}
deckRail(9.4,15.4,8.8,14,D+22.1,greyB,rl);cy(.8,1.1,1.6,12,sup,13,D+23,zi);{const g=name(group(13,D+23.9,zi),'radar');g.rotation.y=.8;cy(.55,.6,.6,10,steel,0,0,0,g);loft([[-.9,1.5,1.1,1.8],[.5,1.5,1.2,2],[1,1.5,.9,1.6]],lite,g,.5);bx(.6,.8,1.2,steel,-1.1,1.1,0,g);}
lattice(10.2,zi,D+22.2,D+28.4,.6,.3,4,rl,.15);bx(.16,.16,4.2,rl,10.2,D+26.4,zi);bx(.16,.16,2.6,rl,10.2,D+27.6,zi);cy(.05,.08,3,5,rl,10.2,D+29.9,zi);
for(const s of [1,-1]){bx(.45,.6,.45,steel,10.2,D+26.7,zi+s*2);bx(.6,.3,3.2,sup,12.4,D+17,zi+s*3.4);ball(.95,lite,12.4,D+17.9,zi+s*4.3);bx(1.2,1.1,.35,steel,12.4,D+13.4,zi+s*2.55);bx(1.4,.9,.3,steel,12.4,D+20.6,zi+s*1.75);}
{const g=name(group(17.4,D+11.6,9),'radar');cy(.3,.4,4.6,8,rl,0,2.3,0,g);bx(.4,.4,3.4,lite,0,4.8,0,g);}
// funnel block with twin raked uptakes
taper([-16,1.6,11,15],[-15,-.6,11.4,14.6],D+9,D+14,sup);for(const x of [-11.6,-4.4]){taper([x-2.6,x+2.6,11.3,14.7],[x-3.2,x+1,11.8,14.2],D+14,D+17.4,sup);taper([x-3.2,x+1.1,11.72,14.28],[x-3.35,x+.75,11.8,14.2],D+16.5,D+17.2,team);bx(4,.35,2.3,blk,x-1.2,D+17.5,zi+1.6);for(const k of [-1.2,.6])cy(.5,.6,1.5,12,blk,x-1+k,D+18,zi+1.6).rotation.z=.25;}
for(let i=0;i<3;i++){vent(-12.6+i*4.6,D+11.4,14.86,1,3.4,2.8,seam);vent(-12.6+i*4.6,D+12.9,11.14,-1,3.4,1.4,seam);}
// aft pole-and-lattice mast
lattice(-16.2,zi-1.2,D+9,D+20,1.2,.6,6,rl,.18);deckRail(-17.7,-14.7,8.7,11.7,D+20.1,greyB,rl);{const g=name(group(-16.2,D+20.2,10.2),'radar');cy(.3,.45,1.1,8,steel,0,.55,0,g);bx(.35,1.1,3.6,lite,0,1.5,0,g);}bx(.16,.16,4.6,rl,-16.2,D+17,10.2);for(const s of [1,-1]){bx(.4,.6,.4,steel,-16.2,D+17.3,10.2+s*2.2);whip(16.6,D+11.6,zi+s*3,7);whip(37,D+6.1,zi+s*3.2,6);}
dome(1.2,36.6,D+6.1,zi,.6);
for(const k of [1,-1]){const z=zi+k*3.86,z2=zi+k*3.52,z3=zi+k*3.42;windows(-15,33,17,D+7.7,z2,.8,.75,lite);windows(6,32,10,D+10.4,z3,.8,.75,lite);
  for(let i=0;i<8;i++){const x=-16.4+i*7.2;door(x,D,z,seam,greyC);if(i%2){bx(1.6,1.1,.5,greyC,x+3,D+1.8,z);if(i<7)bx(.6,.6,.45,red,x+4.6,D+1.4,z);}else if(i<7)vent(x+3.4,D+2.8,z,k,2.8,2,seam);bx(.14,5.4,.5,rl,x+1.4,D+2.8,z);}
  bx(53,.14,.5,rl,9.5,D+4.5,z);ladder(-1.4,D,D+6,z+k*.1,rl);ladder(17.4,D+6,D+11.6,zi+k*3.6,rl);rail([[-18.8,zi+k*3.95],[37.8,zi+k*3.95]],D+6.1,rl);for(let i=0;i<9;i++)cy(.38,.38,1.3,8,lite,18+i*1.6,D+6.6,zi+k*3.75,root,'x');rail([[-17.4,zi+k*3.55],[4,zi+k*3.55]],D+9.1,rl);}
rail([[37.8,7.5],[37.8,15.3]],D+6.1,rl);windowsX(9.2,13.4,5,D+7.7,35.8,.7,.75);windowsX(9.2,13.4,5,D+10.4,34.75,.7,.75);bx(.3,2.4,1.4,seam,38,D+1.3,zi);bx(.3,3.6,3.2,seam,-19,D+1.9,zi);bx(.4,3.2,2.8,greyC,-19.05,D+1.7,zi);
for(let i=0;i<4;i++)cy(.5,.5,.8,10,seam,5.2,D+11.9,9+i*1.5);
// ===== DECK CRANE abaft the island =====
{cy(1.1,1.35,3.6,12,sup,-43,D+1.8,13.6);const c=group(-43,D+3.6,13.6);c.name='crane';c.rotation.y=.1;cy(1.3,1.3,.5,12,greyB,0,.2,0,c);bx(2.6,1.8,2,sup,0,1.2,0,c);bx(1.2,1.3,.9,glass,-.9,1.3,1.2,c);for(const s of [.55,-.55]){bar([-.6,1.6,s],[-17,3.4,s*.5],.24,sup,c);bar([-.6,2.5,s],[-17,3.7,s*.5],.18,sup,c);for(let i=0;i<8;i++){const f=i/8,g=(i+1)/8,p=(t,u)=>[-.6-16.4*t,u?2.5+1.2*t:1.6+1.8*t,s*(1-.5*t)];bar(p(f,i%2),p(g,1-i%2),.12,sup,c);}}bar([.6,2.1,0],[1,4.4,0],.3,sup,c);bar([1,4.4,0],[-16.6,3.8,0],.08,blk,c);bar([-16.8,3.5,0],[-16.8,1.2,0],.08,blk,c);bx(.5,.7,.5,steel,-16.8,.9,0,c);}
// ===== WEAPONS: small mounts on corner sponsons =====
for(const [x,s] of [[-90,-1],[70,-1],[-90,1],[70,1]]){const z=s*17.7;bx(4.6,.4,3.8,grey,x,24.8,z);for(const k of [-1.9,1.9])bar([x+k,21.8,s*15.4],[x+k,24.6,s*19.2],.3,grey);gun(x,25,z,-s*(PI/2+(x<0?.4:-.4)),.9,sup);rail([[x-2.2,s*16.6],[x-2.2,s*19.5],[x+2.2,s*19.5],[x+2.2,s*16.6]],25,rl,root,1.6,1);}
// ===== AIRCRAFT AND DECK TRAFFIC =====
attack(heliAt(76,D+.05,cz,0,1.12),sand,sand2,1);attack(heliAt(49,D+.05,cz,0,1.12),sand,sand2,1);chinook(heliAt(22,D+.05,cz,0,1.05),tan,sand2);attack(heliAt(-5,D+.05,cz,0,1.12),sand,sand2,1);hawk(heliAt(-32,D+.05,cz,0,1.1),tan,sand2);attack(heliAt(-59,D+.05,cz,0,1.12),sand,sand2,1);
attack(heliAt(-86,D+.15,-3.6,0,1.1),sand2,sand,1,true);attack(heliAt(-75,D+.05,11,PI,1.1),sand,sand2,1,true);
tug(84,D+.05,6.6,.5,1);tug(-22.4,D+.05,5.4,1.3,1,lite);tug(-72,D+.05,4.6,0,1);tug(43,D+.05,6.4,0,1);truck(root,46,D+.05,12,0,1,sand,tan);truck(root,55,D+.05,12,0,1,sand,tan);tank(root,64.5,D+.05,11.6,0,1,sand);
for(let i=0;i<6;i++)bx(1.6,1.1,1.5,[tan,lite,sand2,seam][i%4],-50.4-(i%2)*1.9,D+.6,14.4-(i>>1)*1.9);
// ===== LANDING CRAFT: one leaving the dock, one inside =====
{const a=lcraft(root,-99,d,-3.9,PI,23,6.3,greyB,deckC);tank(a,3.4,.9,0,0,.95,sand);truck(a,-4.6,.9,-.9,0,.85,sand,tan);const b=lcraft(root,-88,d,3.9,0,23,6.3,greyB,deckC);truck(b,3,.9,0,0,1,sand,tan);}
}});
