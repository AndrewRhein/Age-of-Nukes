// The Invoker: a scholar-mage in a long slate-blue coat with a gold key border, a
// sash in the player's color and a brass staff that holds a teal crystal.
// Original character on the shared soldier rig (presidents.js): +X forward, +Y up.
registerVehicle({
  id:'invoker', name:'Invoker', nation:'Fictional', role:'Invoker', length:1.9, dist:3.6, ty:1.05,
  ...presidentModel({
    pose:'staff', cut:'waves', tie:0, plain:true, glasses:'', smile:.12,
    head:[1.31,1.25,1.3], jaw:1, ears:1, nose:1.12, bulk:1.02, brow:0x3a3431, lip:0x9a5a4a,
    suit:[0x24344f,0x2d4060,0x1a2740,0x131c2e], skin:[0xc58a64,0xa06a4b,0xd49b76,0xb87a5c],
    hair:[0x4a4644,0x78736d,0xa9a49b],
    stance(J,arm){
      arm(1,[.30,1.20,.30],[-.25,-1,.55],[0,0,1.5]);
      arm(-1,[.27,1.12,-.24],[-.2,-1,-.7],[-1.1,.2,1.75]);
      for(const f of ['index','middle','ring','pinky']){
        J['r_'+f].rotation.set(1.05,0,0); J['r_'+f+'2'].rotation.x=1.25;
        J['l_'+f].rotation.set(-.12,0,0); J['l_'+f+'2'].rotation.x=-.2;
      }
    },
    finish({THREE,root,J,A,M,cloth,team,curve,lathe,C,ell,rbox,V,lock,deep,base,lit,uni,lapel}){
      const navy=[0x263d44,0x2c464e,0x20353b,0x334e56].map(cloth), dark=cloth(0x152327), gold=M(0xc79f52,{roughness:.45}), goldD=cloth(0x8c6a30),
        brass=M(0xb98a3c,{roughness:.4}), wood=cloth(0x4a3222), teal=M(0x58d8cf,{roughness:.2}), tealD=M(0x2a9c9c,{roughness:.25}), leather=cloth(0x5a3a26), page=cloth(0xe9dfc4);
      // ---- coat skirt in separate panels, open at the front, so the legs can stride
      const skirt=new THREE.Group(); skirt.name='skirt'; J.hips.add(skirt);
      const N=13;
      for(let i=0;i<N;i++){
        const a=.34+i*(2*Math.PI-.68)/(N-1), x=Math.cos(a), z=Math.sin(a), g=new THREE.Group(); skirt.add(g);
        const w=.112, top=[.135*x-.004,.06,.178*z], low=[.215*x-.02,-.60,.285*z];
        const s=new THREE.Shape(); s.moveTo(-w*.42,0); s.lineTo(w*.42,0); s.lineTo(w*.74,-.67); s.lineTo(-w*.74,-.67); s.closePath();
        const geo=new THREE.ExtrudeGeometry(s,{depth:.012,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:1});
        g.position.set(...top); g.rotation.order='YXZ'; g.rotation.y=Math.PI/2-a; g.rotation.x=-Math.atan2(Math.hypot(low[0]-top[0],low[2]-top[2]),.66);
        A(geo,navy[i%4],0,0,-.006,g);
        A(rbox(w*1.44,.05,.02,.004),gold,0,-.63,.004,g);
        for(let k=-1;k<=1;k++){A(rbox(.022,.022,.008,.002),dark,k*.042,-.63,.015,g);A(rbox(.01,.01,.01,.001),gold,k*.042,-.63,.018,g);}
      }
      for(const s of [-1,1])curve(J.hips,[[.155,.07,.045*s],[.205,-.25,.085*s],[.235,-.575,.12*s]],.012,gold,12);
      // ---- tunic front, collar and key border
      const body=new THREE.Group(); root.add(body);
      A(lathe([[.120,1.435],[.098,1.475],[.094,1.55],[.106,1.585],[.099,1.587],[.086,1.55],[.088,1.47]],32).scale(.93,1,.98),lapel,.006,0,0,body);
      A(lathe([[.108,1.572],[.112,1.578],[.108,1.592],[.1,1.59]],32).scale(.93,1,.98),gold,.006,0,0,body);
      for(const s of [-1,1])curve(body,[[.158,1.06,.03*s],[.162,1.24,.034*s],[.152,1.38,.036*s],[.118,1.468,.034*s],[.112,1.575,.03*s]],.011,gold,16);
      for(let i=0;i<6;i++)A(ell(.012,.012,.012,10,8),gold,.163-.0011*Math.max(0,i-2)**2,1.10+i*.057,0,body);
      // shoulder mantle with a stepped gold edge
      for(const s of [-1,1]){
        const m=A(ell(.135,.062,.142,22,12),navy[1],-.008,1.455,.158*s,body); m.rotation.x=s*.38;
        curve(body,[[.135,1.44,.10*s],[.118,1.425,.20*s],[-.005,1.41,.292*s],[-.128,1.425,.20*s],[-.15,1.44,.10*s]],.0115,gold,18);
      }
      // player sash: shoulder to hip, tied at the side, with two tails
      const strap=(pts,w,mat,parent,off=0)=>{const v=[],ind=[];pts.forEach(([x,y,z],n)=>{v.push(x,y+w/2,z+off,x+.006*Math.sign(x),y,z+off,x,y-w/2,z+off);if(n){const i=n*3;for(let k=i;k<i+2;k++)ind.push(k-3,k,k+1,k-3,k+1,k-2);}});
        const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(ind);g.computeVertexNormals();
        const m=mat.clone?mat:mat; const o=A(g,m,0,0,0,parent);return o;};
      const loop=[]; for(let i=0;i<=30;i++){const a=i/30*Math.PI*2,x=Math.cos(a),z=Math.sin(a);loop.push([(x>0?.176:.178)*x+(x>0?.004:-.012),1.25-.165*z,.232*z]);}
      curve(body,loop,.027,team,60); curve(body,loop.map(([x,y,z])=>[x*1.06,y+.03,z*1.01]),.006,gold,60); curve(body,loop.map(([x,y,z])=>[x*1.06,y-.03,z*1.01]),.006,gold,60);
      A(C(.222,.055,32).scale(.79,1,1),leather,-.004,1.03,0,body); A(rbox(.02,.066,.08,.005),brass,.172,1.03,0,body);
      A(ell(.036,.036,.026),team,.03,1.06,.226,body);
      for(const k of [0,1])A(rbox(.05,.27-.05*k,.012,.004),team,.012+.045*k,.90+.02*k,.243,J.hips.parent===root?body:body).rotation.z=.12*(k?1:-1);
      // spell book on the belt
      const book=new THREE.Group(); body.add(book); book.position.set(.06,.93,-.245); book.rotation.set(.12,.2,.08);
      A(rbox(.13,.17,.05,.006),leather,0,0,0,book); A(rbox(.118,.158,.038,.003),page,.008,0,0,book); A(rbox(.05,.05,.056,.003),gold,0,0,0,book); curve(book,[[0,.085,0],[.01,.12,.01]],.006,leather);
      // gauntlet cuffs
      for(const s of ['r_','l_']){A(C(.05,.075,20,.047),navy[3],0,-.205,0,J[s+'forearm']);A(C(.0515,.012,20),gold,0,-.238,0,J[s+'forearm']);A(C(.049,.01,20),gold,0,-.17,0,J[s+'forearm']);}
      // ---- close grey beard
      for(const s of [-1,1]){
        for(let i=0;i<13;i++){const f=i/12,z=.082*Math.sin(f*1.5)*s,x=.099*Math.cos(f*1.5);
          lock([[x,.008+.066*f*f,z],[x+.011,-.008+.052*f*f,z],[x+.004,-.052*(1-f*.7),z*.76]],.012,[deep,lit,base,lit][i%4]);}
        lock([[.108,.032,.002*s],[.108,.029,.02*s],[.096,.016,.036*s]],.0065,deep);
      }
      // ---- staff, held upright in the right hand
      root.updateMatrixWorld(true);
      const hand=new THREE.Vector3(.036,-.092,-.004); J.r_hand.localToWorld(hand);
      const staff=new THREE.Group(); staff.name='staff'; root.add(staff); staff.position.set(hand.x,0,hand.z);
      A(C(.0165,1.72,14,.0145),wood,0,.88,0,staff);
      A(lathe([[0,0],[.017,.012],[.023,.05],[.02,.09],[.0,.092]],16),brass,0,0,0,staff);
      for(const y of [.72,.98,1.36,1.62])A(C(.0215,.022,16),brass,0,y,0,staff);
      for(let i=0;i<7;i++)A(C(.0195,.012,14),leather,0,1.09+i*.026,0,staff);
      A(lathe([[.0,1.70],[.02,1.70],[.034,1.735],[.024,1.77],[.0,1.772]],18),brass,0,0,0,staff);
      const ring=A(new THREE.TorusGeometry(.105,.0125,10,36,Math.PI*1.62),gold,0,1.90,0,staff); ring.rotation.set(0,Math.PI/2,0); ring.rotation.z=-Math.PI*.31;
      for(const [y,r] of [[1.81,.02],[1.99,.016]])A(ell(r,r,r,10,8),brass,0,y-.01,0,staff);
      const gem=A(new THREE.OctahedronGeometry(.052,0).scale(1,1.55,1),teal,0,1.90,0,staff); gem.rotation.y=.5;
      A(new THREE.OctahedronGeometry(.036,0).scale(1,1.4,1),tealD,0,1.90,0,staff).rotation.y=1.3;
      for(const s of [-1,1])curve(staff,[[0,1.77,.012*s],[0,1.80,.036*s],[0,1.845,.034*s]],.0055,brass);
      root.updateMatrixWorld(true);
      J.chest.attach(body); J.r_hand.attach(staff);
      root.userData.hold='r_';
    }
  })
});
