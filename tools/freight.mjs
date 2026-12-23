// Original freight models in map tiles, facing +X. The baker combines each
// into two rigid meshes so only the payload needs to change during a trip.
export function freightModel(THREE,k){
 const root=new THREE.Group()
 const paint=color=>new THREE.MeshBasicMaterial({color:new THREE.Color(color).convertSRGBToLinear()})
 const team=paint(0x2869ff),steel=paint(0x586974),rim=paint(0xaab6b8)
 const ivory=paint(0xe7e2cf),glass=paint(0x2c4955),rubber=paint(0x252a30)
 const amber=paint(0xffb52e),red=paint(0xd84a29),navy=paint(0x263e51)
 const ochre=paint(0xdd8d29),teal=paint(0x348880)
 const freight=new THREE.Group()
 freight.userData.part='freight'
 root.add(freight)
 function add(geometry,material,x,y,z,parent=root){
  const mesh=new THREE.Mesh(geometry,material)
  mesh.position.set(x,y,z)
  parent.add(mesh)
  return mesh
 }
 const box=(x,y,z,l,h,w,m,parent)=>add(new THREE.BoxGeometry(l,h,w),m,x,y,z,parent)
 const post=(x,y,z,r,h,m)=>add(new THREE.CylinderGeometry(r,r,h,12),m,x,y,z)
 const sides=[-1,1]

 // The same corrugated container design at the two different map scales.
 function container(x,y,z,l,h,w,m,parent){
  box(x,y+h/2,z,l,h,w,m,parent)
  for(let i=1;i<=5;i++)box(x+l*(i/6-.5),y+h,z,.016,.013,w*.82,m,parent)
  for(const side of sides){
   box(x,y+h,z+side*w*.46,l,.016,.022,m,parent)
   for(let i=1;i<9;i++)
    box(x+l*(i/9-.5),y+h*.5,z+side*w*.5,.018,h*.91,.014,m,parent)
   box(x-l*.5,y+h*.5,z+side*w*.23,.013,h*.86,.016,rim,parent)
  }
 }

 if(k==='trade'){
  // A short cab-over on a tandem rear bogie. The two lane centers are
  // 0.29 tiles from the road center. Keep even the mirrors inside 0.21.
  box(0,.119,0,1.41,.075,.26,rubber)
  box(-.193,.181,0,1.064,.055,.358,steel)
  box(-.193,.215,0,1.05,.018,.34,navy)
  container(-.193,.224,0,1.008,.377,.34,red,freight)
  for(const side of sides){
   box(-.193,.194,.179*side,1.056,.027,.015,team)
   for(const x of [-.59,-.397,.542]){
    post(x,.087,.147*side,.087,.079,rubber).rotation.x=Math.PI/2
    post(x,.087,.19*side,.049,.014,rim).rotation.x=Math.PI/2
    post(x,.087,.199*side,.022,.01,steel).rotation.x=Math.PI/2
   }
   box(.12,.102,.142*side,.31,.096,.069,rim)
   box(.366,.11,.155*side,.123,.036,.06,steel)
   box(-.722,.151,.131*side,.022,.043,.07,red)
  }
  box(.536,.272,0,.341,.194,.35,team)
  box(.536,.439,0,.33,.16,.327,glass)
  box(.702,.443,0,.01,.149,.012,steel)
  box(.54,.531,0,.37,.037,.36,ivory)
  box(.48,.566,0,.218,.086,.332,team).rotation.z=-.24
  box(.709,.273,0,.02,.137,.268,rubber)
  for(let i=0;i<3;i++)box(.721,.244+i*.036,0,.01,.012,.245,rim)
  box(.713,.146,0,.068,.065,.377,steel)
  for(const side of sides){
   box(.419,.445,.164*side,.092,.156,.025,team)
   box(.459,.331,.18*side,.062,.014,.01,steel)
   box(.691,.445,.164*side,.025,.156,.025,ivory)
   box(.657,.408,.19*side,.034,.097,.034,rubber)
   box(.746,.153,.132*side,.012,.036,.069,ivory)
   box(.7,.537,.119*side,.049,.029,.044,amber)
  }
 }else{
  // Cross sections taper toward the bow, with a red waterline and a
  // team-colored sheer strake. Build closed rings for the top deck.
  const profile=[[-2.32,.34],[-2.09,.541],[1.39,.541],[1.83,.434],[2.19,.202],[2.37,.022]]
  function hull(y0,y1,s0,s1,m){
   const outline=profile.concat(profile.slice().reverse().map(([x,z])=>[x,-z]))
   const vertices=[],indices=[],n=outline.length
   for(const [y,s] of [[y0,s0],[y1,s1]])
    for(const [x,z] of outline)vertices.push(x*s,y,z*s)
   for(let i=0;i<n;i++){
    const j=(i+1)%n
    indices.push(i,j,j+n,i,j+n,i+n)
    if(i>0&&i<n-1)indices.push(n,n+i,n+j,0,j,i)
   }
   const g=new THREE.BufferGeometry()
   g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3))
   g.setIndex(indices)
   add(g,m,0,0,0)
  }
  hull(-.08,.093,.924,.967,red)
  hull(.093,.352,.967,1,navy)
  hull(.352,.436,1,1,team)
  hull(.436,.47,1,1,steel)

  // Aft wheelhouse, wraparound bridge glazing, radar and twin funnels.
  box(-1.672,.728,0,.636,.517,.757,ivory)
  box(-1.644,1.009,0,.68,.061,.94,steel)
  box(-1.639,1.125,0,.605,.173,.859,glass)
  box(-1.644,1.228,0,.688,.046,.948,ivory)
  box(-1.644,1.266,0,.42,.045,.64,team)
  post(-1.652,1.436,0,.024,.338,ivory)
  box(-1.652,1.604,0,.052,.034,.449,rim)
  for(const side of sides){
   box(-1.332,1.127,.212*side,.018,.177,.028,ivory)
   for(let i=-1;i<=1;i++){
    box(-1.67+.155*i,.843,.381*side,.082,.072,.018,glass)
    box(-1.64+.176*i,1.127,.434*side,.028,.177,.02,ivory)
   }
   box(-2.116,.833,.224*side,.19,.727,.209,team)
   box(-2.116,1.196,.224*side,.205,.136,.223,rubber)
   box(-2.116,1.087,.224*side,.198,.078,.219,ivory)
   post(1.837,.536,.208*side,.055,.13,navy)
   post(1.837,.607,.208*side,.071,.026,rim)
  }
  box(-1.332,1.127,0,.018,.177,.028,ivory)
  post(2.09,.715,0,.026,.49,ivory)
  post(2.09,.976,0,.042,.063,amber)
  const lower=[teal,ochre,red,ivory,red,teal,ochre,teal,red]
  const upper=[red,teal,ochre,teal,ivory,red]
  for(let i=0;i<9;i++){
   const x=-.814+Math.floor(i/3)*.921,z=(i%3-1)*.329
   container(x,.47,z,.875,.31,.295,lower[i],root)
   if(i<6)container(x,.797,z,.875,.31,.295,upper[i],freight)
  }
 }
 return {root,team}
}
