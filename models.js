'use strict';
const geometryBank=new Map(),paintBank=new Map(),meshBank=new Map();
function geometry(key,make){if(!geometryBank.has(key))geometryBank.set(key,make());return geometryBank.get(key)}
function finish(id,c,m=.22,r=.53,grit=0){
 if(!paintBank.has(id)){
 let opt={color:c,roughness:r,metalness:m};
 if(grit){let tex=paint(256,256,(p,w,h)=>{p.fillStyle='#e0e1df';p.fillRect(0,0,w,h);speck(p,w,h,65000);for(let i=0;i<140;i++){p.fillStyle=i%2?'#252a3244':'#ffffff77';p.fillRect(rand()*w,rand()*h,rand()*17,rand()*1.1)}});
 opt.map=tex;opt.bumpMap=tex;opt.bumpScale=grit}
 paintBank.set(id,new T.MeshStandardMaterial(opt))}
 return paintBank.get(id)
}
function bevel(p,c,x,y,z,w,h,d,r=.006){
 r=Math.min(w*.48,h*.48,d*.48,r);
 let geo=geometry('b'+[w,h,d,r],()=>{
 let g=new T.BoxGeometry(w,h,d,3,3,3),a=g.attributes.position,n=g.attributes.normal,b=[w/2,h/2,d/2],u=V(),v=V();
 for(let i=0;i<a.count;i++){u.fromBufferAttribute(a,i);
 for(let j=0;j<3;j++){let k=u.getComponent(j),s=Math.sign(k),max=b[j];u.setComponent(j,s*(Math.abs(k)>max*.8?max:max-r));v.setComponent(j,s*(max-r))}
 u.sub(v).normalize();n.setXYZ(i,u.x,u.y,u.z);u.multiplyScalar(r).add(v);a.setXYZ(i,u.x,u.y,u.z)}
 return g});
 return shape(p,geo,c,x,y,z,1,1,1)
}
function oval(p,c,x,y,z,w,h,d){return shape(p,geometry('egg',()=>new T.SphereGeometry(1,16,11)),c,x,y,z,w,h,d)}
function rod(p,c,a,b,r,s=r,N=14){
 let v=V(...a),u=V(...b),m=shape(p,geometry('r'+[s/r,N],()=>new T.CylinderGeometry(s/r,1,1,N)),c,...v.clone().lerp(u,.5).toArray(),r,v.distanceTo(u),r);m.quaternion.setFromUnitVectors(V(0,1,0),u.sub(v).normalize());return m
}
function hoop(p,c,x,y,z,r,t,depth=1,n=40){return shape(p,geometry('ring'+[r,t,n],()=>new T.TorusGeometry(r,t,10,n)),c,x,y,z,1,1,depth)}
function stamp(p,str,x,y,z,w,h,c='#e2e3db',angle=0,bg='#10161b'){
 let key='tag'+str+c+bg;
 if(!paintBank.has(key)){let tex=paint(512,112,(ctx)=>{ctx.fillStyle=bg;ctx.fillRect(0,0,512,112);ctx.fillStyle=c;ctx.font='900 74px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(str,256,59,488);speck(ctx,512,112,11000)});paintBank.set(key,skin(tex))}
 let m=shape(p,geometry('tag',()=>new T.PlaneGeometry(1,1)),paintBank.get(key),x,y,z,w,h,1);m.rotation.y=angle;m.castShadow=false;return m
}
// Bake rigid parts into indexed meshes once, keeping articulated groups separate.
function weld(root,key,flat=false){
 if(!meshBank.has(key)){
 root.updateWorldMatrix(true,true);let inv=root.matrixWorld.clone().invert(),sets=new Map(),v=V(),n=V(),tmp=new T.Color();
 root.traverse(o=>{if(!o.isMesh)return;
 let mat=flat&&!o.material.isMeshBasicMaterial&&!o.material.transparent&&!o.material.map?painted:o.material;
 if(!sets.has(mat))sets.set(mat,{a:[],b:[],uv:[],ix:[],cs:[]});let {a,b,uv,ix,cs}=sets.get(mat),geo=o.geometry,off=a.length/3,M=inv.clone().multiply(o.matrixWorld),N=new T.Matrix3().getNormalMatrix(M),attr=geo.attributes;
 tmp.copy(o.material.color);for(let j=0;j<attr.position.count;j++){v.fromBufferAttribute(attr.position,j).applyMatrix4(M);n.fromBufferAttribute(attr.normal,j).applyNormalMatrix(N);a.push(v.x,v.y,v.z);b.push(n.x,n.y,n.z);uv.push(attr.uv.getX(j),attr.uv.getY(j));if(mat===painted)cs.push(tmp.r,tmp.g,tmp.b)}
 if(geo.index){for(let idx of geo.index.array)ix.push(off+idx)}else for(let j=0;j<attr.position.count;j++)ix.push(off+j)
 });
 const result=[];for(let [mat,{a,b,uv,ix,cs}] of sets){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('normal',new T.Float32BufferAttribute(b,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(cs.length)g.setAttribute('color',new T.Float32BufferAttribute(cs,3));g.setIndex(ix);g.computeBoundingSphere();result.push([g,mat])}meshBank.set(key,result)}
 root.clear();for(let [geo,mat] of meshBank.get(key)){let m=new T.Mesh(geo,mat);m.receiveShadow=true;root.add(m)}
}
const painted=new T.MeshStandardMaterial({vertexColors:true,roughness:.65,metalness:.12});
const alloy=finish('rail',0x485461,.66,.38,.00045),oxide=finish('oxide',0x222932,.39,.45,.0005),rubber=finish('rubber',0x171d23,.045,.76,.0007),brass=finish('brass',0xbc8034,.58,.39,.0005),brushed=finish('edge',0x89949a,.71,.32),fabric=finish('fabric',0x465349,.03,.9,.0015),glove=finish('glove',0x282f31,.045,.88,.0014),blackout=0x090d12;
let gunParts,sideLight;
function rifleModel(k,p,view){
 let gun=group(p),shell=[alloy,finish('smg',0x374443,.38,.43,.00055),finish('sand',0xaa8a5c,.44,.45,.0008)][k],len=[.344,.214,.478][k],muzzle=-.315-len,optic=k===2?.077:k===1?.051:.061;
 const B=(...a)=>bevel(gun,...a),tube=(mat,x,y,z,r,l,n=24)=>rod(gun,mat,[x,y,z-l/2],[x,y,z+l/2],r,r,n);
 B(shell,0,.005,-.094,.104,.114,.418,.014);B(oxide,0,-.049,-.094,.112,.045,.42,.009);
 B(shell,0,-.077,-.222,.106,.073,.145,.012);B(rubber,0,-.108,-.223,.112,.018,.152,.005);
 B(oxide,0,.048,-.091,.084,.05,.404,.009);tube(oxide,0,.005,.14,.042,.21);B(rubber,0,-.01,.25,.097,.107,.24,.019);B(rubber,0,-.065,.36,.11,.215,.062,.015);
 B(oxide,0,-.136,.011,.072,.18,.075,.012).rotation.x=-.33;
 B(oxide,0,-.12,-.089,.036,.014,.128);B(oxide,0,-.094,-.135,.038,.063,.014);B(alloy,0,-.09,-.068,.012,.05,.013).rotation.x=.3;
 B(oxide,0,.012,-.306-len/2,.094,.094,len,.017);
 tube(blackout,0,.012,muzzle-.065,.023,.161);tube(alloy,0,.012,muzzle-.05,.028,.044);tube(k===1?oxide:rubber,0,.012,muzzle-.176,.035,.196);
 for(let j=0;j<9;j++)tube(j===7?brass:alloy,0,.012,muzzle-.094-j*.006,.0356,.0025);
 for(let j=0;j<6;j++)tube(oxide,0,.012,muzzle-.218-j*.009,.036,.004);
 let end=muzzle-.278;B(oxide,0,.068,(muzzle+.092)/2,.072,.013,.092-muzzle,.004);
 for(let z=.084;z>muzzle;z-=.018)B(alloy,0,.079,z,.075,.012,.01,.002);
 for(let s of [-1,1]){
 B(shell,s*.047,.006,-.302-len*.5,.012,.074,len,.005);for(let j=0;j<Math.floor(len/.039);j++){let z=-.326-j*.039;B(blackout,s*.054,.021,z,.007,.016,.027,.0035);B(blackout,s*.054,-.008,z,.007,.012,.028,.003)}
 B(oxide,s*.052,.005,-.135,.014,.046,.145,.005);B(blackout,s*.06,.008,-.145,.009,.024,.11,.004);B(alloy,s*.064,.008,-.15,.006,.013,.084,.003);
 for(let [z,y] of [[.063,.028],[.048,-.034],[-.022,-.031],[-.23,.019],[-.274,-.035],[-.317,.014]]){rod(gun,brushed,[s*.052,y,z],[s*.059,y,z],.008,.008,8);rod(gun,blackout,[s*.059,y,z],[s*.060,y,z],.004,.004,6)}
 B(oxide,s*.057,-.019,-.011,.018,.015,.067).rotation.x=-.43;
 B(oxide,s*.057,.044,.065,.048,.019,.048);for(let j=0;j<6;j++)B(brushed,s*.0815,.044,.048+.006*j,.003,.015,.002,.001);
 }
 stamp(gun,['AR · 416   /   5.56','VX-9  /  PDW','SR-25  /  7.62'][k],-.055,-.014,-.244,.093,.022,'#e5e4d9',-pi/2);
 stamp(gun,'B W   /   0'+(k+1),-.0595,-.05,-.107,.086,.018,'#ced4da',-pi/2);
 B(brass,-.058,-.044,-.245,.007,.009,.058);
 // Charging handle, rear sight and textured adjustment controls
 B(oxide,0,.047,.092,.14,.025,.027,.006);B(alloy,0,.044,.106,.068,.019,.018,.005);
 B(blackout,0,.086,-.145,.091,.021,.155,.005);B(alloy,0,.104,-.145,.092,.028,.132,.005);
 B(oxide,0,.117,-.14,.104,.029,.097,.01);
 for(let s of [-1,1])for(let z of [-.107,-.178]){rod(gun,alloy,[s*.047,.105,z],[s*.061,.105,z],.012,.012,8);rod(gun,blackout,[s*.061,.105,z],[s*.062,.105,z],.006,.006,6)}
 let z0=k===2?-.078:-.125,oy=.166;
 if(k===1){
 for(let s of [-1,1]){B(oxide,s*.049,oy,-.13,.014,.087,.038);B(alloy,s*.039,oy+.046,-.13,.014,.032,.038).rotation.z=s*.78}
 B(oxide,0,oy+.058,-.13,.067,.014,.038);B(brass,0,oy+.065,-.13,.012,.003,.015)
 }else{
 let depth=k===2?.177:.072;for(let j=0;j<4;j++){let z=z0-j*depth/3;hoop(gun,j===0?alloy:oxide,0,oy,z,optic,.0095,1.5)}
 let housing=geometry('sight'+k,()=>new T.CylinderGeometry(optic+.008,optic+.008,depth,48,1,true));
 let sleeve=shape(gun,housing,shell,0,oy,z0-depth/2,1,1,1);sleeve.rotation.x=pi/2;
 let liner=shape(gun,geometry('liner'+k,()=>new T.CylinderGeometry(optic-.008,optic-.008,depth,48,1,true)),innerScope,0,oy,z0-depth/2,1,1,1);liner.rotation.x=pi/2;
 for(let i=0;i<4;i++)hoop(gun,i===1?brass:rubber,0,oy,z0+.014-i*.005,optic,.006,.6);
 for(let i=0;i<30;i++){let a=i*tau/30;B(i%5===0?brushed:oxide,Math.sin(a)*(optic+.006),oy+Math.cos(a)*(optic+.006),z0-.015,.005,.005,.025,.001).rotation.z=-a}
 rod(gun,oxide,[0,oy+optic,-.152],[0,oy+optic+.031,-.152],.025,.026,24);
 for(let j=0;j<4;j++)cyl(gun,j===2?alloy:rubber,0,oy+optic+.012+j*.005,-.152,.028,.003);
 rod(gun,oxide,[-optic,oy,-.152],[-optic-.034,oy,-.152],.024,.026,24);
 for(let j=0;j<4;j++)rod(gun,j===2?brass:alloy,[-optic-.01-j*.005,oy,-.152],[-optic-.012-j*.005,oy,-.152],.026,.026,22);
 rod(gun,alloy,[optic,oy,-.152],[optic+.022,oy,-.152],.019,.02,16)
 }
 let glass=shape(gun,geometry('lens',()=>new T.CircleGeometry(1,48)),glassMat,0,oy,z0-.013,optic-.008,optic-.008,1);
 if(k===1)glass.scale.x=.043;
 B(oxide,-.069,.029,-.361,.041,.036,.111,.009);tube(alloy,-.071,.032,-.438,.019,.085);tube(blackout,-.071,.032,-.473,.022,.026);
 B(rubber,0,.071,muzzle+.016,.042,.04,.041);B(oxide,0,.105,muzzle+.016,.008,.039,.015);B(amber,0,.121,muzzle+.025,.005,.005,.005);
 weld(gun,'gun'+k);
 let mag=group(p,0,-.093,-.217);mag.rotation.x=-.14;
 let md=k===1?.076:.115;
 bevel(mag,rubber,0,-.097,0,.078,.203,md,.009);for(let s of [-1,1])for(let j=-1;j<2;j++)bevel(mag,oxide,s*.039,-.086,j*md*.28,.006,.14,.012,.003);bevel(mag,k===1?brass:alloy,0,-.193,0,.088,.025,md+.009);weld(mag,'mag'+k);
 return {gun,mag,end,optic}
}
const innerScope=new T.MeshStandardMaterial({color:0x13171c,side:T.DoubleSide,roughness:.8}),glassMat=new T.MeshBasicMaterial({color:0x65bcd5,transparent:true,opacity:.1,depthWrite:false});


const polarSky=new T.Texture(document.getElementById('horizon'));if(polarSky.image.complete)polarSky.needsUpdate=true;else polarSky.image.addEventListener('load',()=>{polarSky.needsUpdate=true;if(backdrop)backdrop.material.map.needsUpdate=true});
polarSky.colorSpace=T.SRGBColorSpace;polarSky.mapping=T.EquirectangularReflectionMapping;
let reflection;
function softLight(){
 if(!reflection){
 reflection=paint(256,128,(p,w,h)=>{let g=p.createLinearGradient(0,0,0,h);g.addColorStop(0,'#8ba4bd');g.addColorStop(.39,'#d5ebfc');g.addColorStop(.52,'#657681');g.addColorStop(.56,'#263443');g.addColorStop(1,'#52626e');p.fillStyle=g;p.fillRect(0,0,w,h);p.fillStyle='#fff5d9';p.fillRect(38,32,49,21);p.fillStyle='#061420';p.fillRect(109,40,34,46);p.fillRect(180,34,16,48)});
 reflection.mapping=T.EquirectangularReflectionMapping
 }
 return reflection
}
function rigLights(scene){
 scene.environment=softLight();
 scene.add(new T.HemisphereLight(0xc3dffa,0xa8a09a,1.32));let sun=new T.DirectionalLight(0xffe1af,2.5);sun.position.set(-3,5,-2);scene.add(sun);
 let rim=new T.DirectionalLight(0xb2dfff,2.7);rim.position.set(4,3,-2);scene.add(rim)
}
function equipModel(){
 handScene=new T.Scene();hand=new T.PerspectiveCamera(64,1,.016,8);rigLights(handScene);
 weapon=group(handScene);gunParts=rifleModel(pref.gun,weapon,true);let handRig=gunParts.palm=group(weapon),z=pref.gun===1?-.417:-.504;
 let A=[-.48,-.35,-.01],W=[-.104,-.104,z+.082];rod(handRig,fabric,A,W,.114,.071,18);
 for(let j=0;j<8;j++){let t=.32+j*.075,a=V(...A).lerp(V(...W),t),b=V(...A).lerp(V(...W),t+.04);rod(handRig,j===6?rubber:fabric,a.toArray(),b.toArray(),.116-.041*t,.11-.038*t)}
 rod(handRig,glove,[-.156,-.138,z+.14],[-.063,-.062,z+.01],.076,.059);
 rod(handRig,rubber,[-.179,-.15,z+.164],[-.145,-.128,z+.12],.086,.082);rod(handRig,brass,[-.167,-.142,z+.149],[-.162,-.139,z+.143],.087);
 oval(handRig,glove,-.057,-.059,z,.075,.055,.099);oval(handRig,rubber,-.085,-.05,z+.018,.055,.051,.067);
 for(let j=0;j<4;j++){let a=z-.062+j*.037;oval(handRig,glove,.005,-.056,a,.069,.032,.021);oval(handRig,rubber,.059,-.032,a,.019,.035,.019);oval(handRig,oxide,-.103,-.058,a,.018,.023,.017)}
 rod(handRig,glove,[-.095,-.047,z+.048],[-.074,.021,z-.01],.034,.025);oval(handRig,glove,-.068,.023,z-.017,.024,.024,.044).rotation.x=.2;
 weld(handRig,'arm'+pref.gun);let trigger=group(weapon);rod(trigger,glove,[.23,-.272,.204],[.056,-.139,.02],.085,.062);oval(trigger,rubber,.043,-.135,.008,.063,.072,.073);weld(trigger,'trigger');
 flash=group(weapon,0,.012,gunParts.end);
 for(let j=0;j<6;j++){let a=j*pi/3;rod(flash,j%2?amber:hot,[0,0,0],[Math.cos(a)*.085,Math.sin(a)*.085,-.142],.027,.001,6)}
 rod(flash,litWhite,[0,0,0],[0,0,-.245],.041,.001);flash.visible=false;
 sideLight=new T.PointLight(0xff9535,0,1.75,2);sideLight.position.set(-.14,.2,-.87);handScene.add(sideLight)
}
const litWhite=lit(0xfff4d5);
// Adapted CC0 mesh: Mint, Special Forces Soldier. See MODEL-CREDITS.txt.
// Compact local vertex stream with baked arm masks and shared textures.
const rangerKit={};
async function decodeRanger(buffer){
 const buf=new DataView(buffer),n=buf.getUint32(0,true),size=buf.getUint32(4,true),colorBytes=buf.getUint32(8,true);
 if(n!==14239||size!==57444)throw Error('守卫模型');
 const pos=new Float32Array(n*3),norm=new Int8Array(n*3),uv=new Uint16Array(n*2),ids=new Uint8Array(n*4),weights=new Float32Array(n*4);
 const fade=(v,a,b)=>{let t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
 for(let i=0;i<n;i++){
  let k=i*16+24;for(let j=0;j<3;j++){pos[i*3+j]=buf.getInt16(k+2*j,true)/16000;norm[i*3+j]=buf.getInt8(k+6+j)}
  uv[i*2]=buf.getUint16(k+10,true);uv[i*2+1]=buf.getUint16(k+12,true);
  let x=pos[i*3],y=pos[i*3+1],s=x>0?1:0,arm=buf.getUint8(k+9)/255,leg=fade(y,1.005,.785)*fade(Math.abs(x),.002,.074),spine=fade(y,.9,1.17),head=fade(y,1.54,1.625);
  let a=arm,b=fade(y,1.266,1.095),arr;
  if(arm>.001)arr=[[3+s*2,a*(1-b)],[4+s*2,a*b],[1,(1-a)*spine],[0,(1-a)*(1-spine)]];
  else if(y>1.02)arr=[[0,1-spine],[1,spine*(1-head)],[2,head*spine]];
  else{const knee=fade(y,.59,.405),foot=fade(y,.21,.095);arr=[[0,1-leg],[7+s*3,leg*(1-knee)],[8+s*3,leg*knee*(1-foot)],[9+s*3,leg*foot]]}
  arr.forEach(([index,w],a)=>{ids[i*4+a]=index;weights[i*4+a]=w})
 }
 let geom=new T.BufferGeometry(),k=24+16*n;
 geom.setIndex(new T.BufferAttribute(new Uint16Array(buffer,k,size).slice(),1));k+=size*2;
 for(const [name,array,count,normalized] of [['position',pos,3],['normal',norm,3,true],['uv',uv,2,true],['skinIndex',ids,4],['skinWeight',weights,4]])geom.setAttribute(name,new T.BufferAttribute(array,count,!!normalized));
 const texture=async(data,color)=>{
  const img=new Image(),url=URL.createObjectURL(new Blob([data],{type:'image/jpeg'}));
  try{await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=url});const tex=new T.Texture(img);tex.flipY=false;if(color)tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;return tex}finally{URL.revokeObjectURL(url)}
 };
 const [map,normalMap]=await Promise.all([texture(buffer.slice(k,k+colorBytes),true),texture(buffer.slice(k+colorBytes,k+colorBytes+buf.getUint32(12,true)),false)]);
 const far=new T.BufferGeometry(),count=buf.getUint32(16,true);
 if(!count||k+colorBytes+buf.getUint32(12,true)+count*2!==buffer.byteLength)throw Error('守卫模型不完整');
 for(const name in geom.attributes)far.setAttribute(name,geom.attributes[name]);
 far.setIndex(new T.BufferAttribute(new Uint16Array(buffer.slice(-2*count)),1));rangerKit.far=far;
 rangerKit.geom=geom;rangerKit.mat=[0xffffff,0xfbe4bb,0xbad1ec,0xffe3c9].map(color=>new T.MeshStandardMaterial({map,normalMap,normalScale:new T.Vector2(.65,.65),color,side:T.DoubleSide,roughness:.81,metalness:.06}));
}
function fieldCarbine(parent,kind){
 let gun=group(parent),steel=0x293239,trim=kind===3?0xbb7547:kind===1?0x8d825d:0x515f62,blk=0x11161c;
 const boxPart=(c,x,y,z,w,h,d)=>bevel(gun,c,x,y,z,w,h,d,.005);
 const tube=(c,y,a,b,r)=>rod(gun,c,[0,y,a],[0,y,b],r,r,10);
 boxPart(steel,0,0,.024,.078,.103,.27);boxPart(trim,0,.02,.242,.074,.08,.19);boxPart(blk,0,.05,.126,.051,.016,.407);
 tube(blk,.014,.324,.543,.015);tube(steel,.014,.421,.553,.027);tube(trim,.014,.431,.438,.028);
 boxPart(blk,0,-.099,.12,.056,.145,.083).rotation.x=-.19;boxPart(blk,0,-.091,0,.047,.128,.059).rotation.x=.27;
 boxPart(steel,0,-.009,-.184,.058,.055,.175);boxPart(blk,0,-.039,-.255,.079,.128,.093);
 for(let i=0;i<10;i++)boxPart(blk,0,.061,.148+i*.018,.061,.008,.01);
 for(let s of [-1,1])for(let i=0;i<5;i++)boxPart(blk,.037*s,.02,.187+i*.029,.005,.024,.016);
 boxPart(steel,0,.075,.035,.058,.043,.111);tube(blk,.105,-.039,.128,.038);tube(trim,.105,.095,.109,.04);tube(0x5b8084,.105,.127,.13,.03);
 for(let s of [-1,1]){
   boxPart(0x11151b,.04*s,.006,.018,.006,.047,.159);
   boxPart(0x4f575b,.044*s,.019,.011,.005,.012,.114);
   boxPart(0x3e4342,.041*s,-.026,.06,.006,.017,.08);
   for(let j=0;j<3;j++)boxPart(0x485156,s*.03,-.096,.093+j*.026,.007,.105,.007);
   for(let j=0;j<4;j++)rod(gun,0x555c61,[s*.041,-.012,-.09+j*.05],[s*.047,-.012,-.09+j*.05],.005,.005,6)
  }
  for(let j=0;j<5;j++)tube(blk,.014,.451+j*.012,.456+j*.012,.028);
  tube(blk,.014,.552,.558,.016);
  boxPart(blk,0,.075,.313,.026,.044,.028);
  weld(gun,'ranger-gun'+kind,true);return gun
}
function rangerFigure(x,z,i){
 let kind=i===99?3:i%4===3?2:i%3===0?1:0,boss=i===99,heavy=kind===2,p=group(active,x,0,z);
 let mesh=new T.SkinnedMesh(rangerKit.geom,rangerKit.mat[kind]);mesh.receiveShadow=true;mesh.frustumCulled=false;p.add(mesh);
 const bones=[],point=[],bone=(parent,x,y,z)=>{
  const b=new T.Bone(),a=V(x,y,z);b.position.copy(a);if(parent>=0)b.position.sub(point[parent]);
  (parent>=0?bones[parent]:mesh).add(b);point.push(a);bones.push(b);return b
 };
 const hips=bone(-1,0,.928,0),chest=bone(0,0,1.01,0),head=bone(1,0,1.573,-.015),arms=[],legs=[];
 for(let s of [-1,1]){
  const a=bone(1,s*.213,1.448,-.07),upper=bones.length-1,b=bone(upper,s*.289,1.172,-.063);
  arms.push({a,b,s,origin:point[upper],dir:b.position.clone(),lower:V(.343*s,.889,.077).sub(point[upper+1])})
 }
 for(let s of [-1,1]){
  const thigh=bone(0,s*.115,.919,-.009),shin=bone(bones.length-1,s*.149,.47,.006),boot=bone(bones.length-1,s*.17,.124,-.012);
  legs.push({thigh,shin,boot,s})
 }
 mesh.bind(new T.Skeleton(bones));mesh.boundingSphere=new T.Sphere(V(0,.95,0),1.5);mesh.frustumCulled=true;
 const uniform=group(chest,0,-1.01,0),accent=[0xe39042,0xc3ad56,0x5ea9ca,0xe05438][kind];
 for(let s of [-1,1]){
  for(let j=0;j<2;j++)bevel(uniform,0x313635,s*.088,1.138+j*.067,.197,.131,.019,.018,.004);
  bevel(uniform,0x202421,s*.088,1.19,.21,.028,.124,.017,.003);
  bevel(uniform,accent,s*.088,1.169,.219,.026,.014,.006,.002);
  bevel(uniform,accent,s*.102,1.402,.121,.049,.083,.036,.008);
  if(boss||heavy){let plate=bevel(uniform,boss?0x5f3031:0x41515a,s*.239,1.462,-.04,.156,.141,.23,.042);plate.rotation.z=-s*.32;
   bevel(uniform,accent,s*.308,1.461,-.051,.024,.037,.158,.006)}
  if(boss){bevel(uniform,0x802f2a,.108*s,1.43,.114,.068,.208,.059,.012).rotation.z=s*.21;
   rod(uniform,0x1c252b,[.178*s,1.37,-.159],[.202*s,1.89,-.203],.008,.004)}
 }
 if(boss||heavy){bevel(uniform,0x263039,0,1.28,-.192,.35,.441,.162,.052);
 for(let j=0;j<4;j++)bevel(uniform,0x444a46,0,1.137+j*.073,-.272,.304,.023,.022)}
 if(boss){bevel(uniform,0x76252b,0,1.524,.018,.336,.088,.228,.042);bevel(uniform,0xffb94f,0,1.519,.15,.062,.022,.015)}
 weld(uniform,'ranger-kit'+kind,true);
 let weaponRoot=group(chest,-.067,.415,.287),gun=fieldCarbine(weaponRoot,kind),f=oval(weaponRoot,amber,0,.014,.621,.052,.048,.115);f.visible=false;
 const visor=group(head,0,0,0);
 for(const s of [-1,1]){
  bevel(visor,0x0d1219,.044*s,.132,.11,.111,.064,.05,.016).rotation.y=.29*s;
  bevel(visor,boss?0xb26427:heavy?0x2e6a85:0x27484b,.044*s,.133,.134,.093,.045,.014,.006).rotation.y=.29*s;
  bevel(visor,boss?0xe3af73:0x82a9af,.044*s,.148,.142,.071,.003,.003,.001).rotation.y=.29*s;
  bevel(visor,0x15191c,.097*s,.128,.042,.025,.027,.093);
 }
 weld(visor,'goggles'+kind,true);
 const hp=heavy?128:90;
 const e={p,x,z,legs,torso:chest,mesh,arms,hips,head,weaponRoot,gun,f,kind,heavy,hp,base:hp,cd:1.1+rand(),hit:0,alert:0,phase:i*2.1,home:x,baseZ:z,dead:0,flash:0,pace:0,search:0,face:i*1.47,route:[],nav:0,stance:0,aimPose:0};
 poseRanger(e,0,0);return e
}
// Solve each elbow toward the weapon grip in local chest coordinates.
function armGrip(r,goal){
 const v=goal.sub(r.origin),d=clamp(v.length(),.14,r.dir.length()+r.lower.length()-.002),l=r.dir.length(),k=r.lower.length();
 const h=(d*d+l*l-k*k)/(2*d);v.normalize();
 const elbow=V(.62*r.s,-1,-.1);elbow.addScaledVector(v,-v.dot(elbow)).normalize().multiplyScalar(Math.sqrt(Math.max(.0001,l*l-h*h))).addScaledVector(v,h);
 r.a.quaternion.setFromUnitVectors(r.dir.clone().normalize(),elbow.clone().normalize());
 const next=v.multiplyScalar(d).sub(elbow).normalize().applyQuaternion(r.a.quaternion.clone().invert());
 r.b.quaternion.setFromUnitVectors(r.lower.clone().normalize(),next)
}
function poseRanger(e,run,dt){
 if(game){const range=touch?11:18,far=e.mesh.geometry===rangerKit.far;
  e.mesh.geometry=dist(e,game)>range+(far?-1:1)?rangerKit.far:rangerKit.geom}
 const down=e.stance||0,tilt=e.aimPose||0,beat=Math.sin(e.pace),t=e.poseTime=(e.poseTime||0)+dt;
 const reload=e.reloadT>0?Math.sin(pi*clamp(e.reloadT/e.reloadDuration,0,1)):0;
 e.hips.position.y=.902-down*.32+.025*Math.abs(beat)*run;
 e.torso.rotation.set(.047+down*.12+run*.082+Math.max(0,e.hit)*.42,.075*run*beat,0);
 e.head.rotation.set(-.055-.09*down,Math.sin(t*1.7+e.phase)*.17*(1-tilt),.028*tilt);
 e.weaponRoot.rotation.set(.37*(1-tilt)+.046*beat*run-.045*(e.flash>0)+reload*.28+(e.aimPitch||0),-.067,.05+reload*.48);
 e.weaponRoot.position.set(-.067,.415+.069*tilt+Math.sin(t*2.3+e.phase)*.005,.287+.015*reload);
 if(!e.lastGrip||Math.abs(e.lastGrip-e.weaponRoot.rotation.x)>.014||Math.abs(e.lastAim-tilt)>.03||Math.abs(e.lastLoad-reload)>.02){
  for(let a of e.arms){
   const goal=(a.s<0?V(0,-.08,.008):V(.03,-.027-.104*reload,.22-.112*reload)).applyQuaternion(e.weaponRoot.quaternion).add(e.weaponRoot.position);goal.y+=1.01;armGrip(a,goal)
  }
  e.lastGrip=e.weaponRoot.rotation.x;e.lastAim=tilt;e.lastLoad=reload
 }
 for(let l of e.legs){
  const stride=beat*l.s*run,knee=Math.max(0,Math.cos(e.pace)*l.s)*run;
  const a=-.22-down*.61+stride*.52,b=.37+down*1.19+knee*.61;
  l.thigh.rotation.set(a,0,-l.s*.055);l.shin.rotation.x=b;l.boot.rotation.x=-a-b+.08*stride
 }
 e.p.position.set(e.x,0,e.z);if(e.shade)e.shade.position.set(e.x,.021,e.z);
 e.f.visible=e.flash>0
}

function hardcase(x,z,i){
 let p=group(active,x,0,z),chest=group(p),isVault=i===12,body=isVault?0x962d26:0x495649,edge=0x212829,clasp=0x7a8588,band=isVault?0xc82721:0xe3a629,lights=isVault?litRed:amber;
 bevel(chest,edge,0,.088,0,1.36,.151,.875,.045);bevel(chest,body,0,.312,0,1.313,.435,.823,.041);bevel(chest,edge,0,.508,0,1.37,.074,.888,.025);
 bevel(chest,0x141e23,0,.546,0,1.201,.016,.725);for(let j=-2;j<=2;j++)bevel(chest,0x333a39,j*.219,.563,0,.19,.049,.598,.018);
 let lid=group(p,0,.546,-.445);
 bevel(lid,body,0,.092,.445,1.354,.164,.881,.042);bevel(lid,edge,0,.151,.445,1.112,.063,.646,.019);bevel(lid,body,0,.181,.445,1.041,.032,.58,.014);
 for(let s of [-1,1]){
 for(let a of [-1,1]){
 let u=.506*s,v=.422*a;
 bevel(chest,band,u,.286,v,.107,.436,.039);bevel(chest,edge,u,.375,.456*a,.147,.243,.05,.011);bevel(chest,clasp,u,.392,.487*a,.1,.161,.018);bevel(chest,edge,u,.398,.498*a,.069,.07,.008);
 bevel(lid,edge,.612*s,.094,.445+.38*a,.159,.191,.157,.024);
 for(let j=0;j<3;j++)bevel(chest,edge,s*(.239+j*.072),.28,.419*a,.038,.365,.035);
 }
 bevel(lid,band,.499*s,.126,.445,.097,.166,.868,.014);
 for(let j=0;j<4;j++)bevel(chest,edge,.664*s,.29,-.282+j*.19,.048,.395,.059);
 bevel(chest,edge,0,.342,.425*s,.371,.124,.033);bevel(chest,lights,0,.358,.446*s,.274,.026,.017);
 bevel(chest,clasp,0,.242,.466*s,.32,.034,.052);
 for(let a of [-1,1])bevel(chest,clasp,.157*a,.261,.451*s,.032,.065,.061);
 }
 stamp(chest,isVault?'SECURE   /   07':'FIELD SUPPLY',0,.142,.444,.337,.068);
 for(let j=-1;j<=1;j++)bevel(lid,band,j*.071,.201,.445,.042,.012,.225).rotation.y=-.39;
 weld(chest,'case'+isVault,true);weld(lid,'lid'+isVault,true);
 return {p,x,z,i,lid,open:false}
}


let backdrop;
function makeHorizon(){
 let geometry=new T.SphereGeometry(166,96,50),uv=geometry.attributes.uv;
 for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*2+.2,(uv.getY(j)-.5)*2.52+.184);
 let clouds=polarSky.clone();clouds.mapping=T.UVMapping;clouds.wrapS=T.MirroredRepeatWrapping;clouds.needsUpdate=true;
 backdrop=new T.Mesh(geometry,new T.MeshBasicMaterial({map:clouds,side:T.BackSide,fog:false}));world.add(backdrop);
 world.environment=softLight();
}
function dockDetails(){
 const concrete=finish('concrete',0x87929a,.04,.84,.05),ford=0x343e44,lamp=lit(0xffe7a5);
 for(let b of wallList){
 let w=b.w*2,d=b.d*2,x=b.x,z=b.z,h=b.h;
 if(h===1.13){
 for(let s of [-1,1]){
 for(let j of [-1,1]){box(yard,ford,x+j*1.19,.445,z+s*.422,.105,.118,.025);box(yard,yel,x+j*1.18,1.15,z,.194,.053,.625)}
 box(yard,concrete,x,.449,z+s*.389,3.33,.195,.095);box(yard,ford,x,.28,z+.466*s,3.34,.054,.033);
 }continue}
 if(h===1.85){
 for(let s of [-1,1]){for(let i=-3;i<=3;i++){box(yard,i%2?0x885632:0x996e43,x+i*.26,.918,z+.955*s,.252,1.58,.048);box(yard,i%2?0x8a613e:0x9e7754,x+.959*s,.918,z+i*.26,.049,1.58,.251)}
 beam(yard,0xb18b5d,[x-.804,.169,z+.991*s],[x+.804,1.66,z+.991*s],.12);
 for(let a of [-1,1]){box(yard,ford,x+.58*a,.924,z+1.057*s,.052,1.87,.021);box(yard,ford,x+.58*a,1.874,z,.056,.021,2.106);box(yard,ford,x+1.012*s,.924,z+.63*a,.024,1.88,.066)}
 }continue}
 if(h>=6&&w>8){
 for(let a of [-1,1]){box(yard,ford,x+a*w*.49,h*.48,z,.195,h,d+.15);
 for(let i=-3;i<=3;i++)box(yard,ford,x+w*.131*i,h*.5,z+a*(d*.5+.04),.083,h,.082);
 box(yard,ford,x,h-2.6,z+(d/2+.24)*a,w+.15,.12,.44);
 for(let i=-1;i<=1;i++){box(yard,lamp,x+i*1.13,4.07,z+a*(d/2+.26),.82,.098,.145);box(yard,ford,x+i*1.13,4.19,z+a*(d/2+.24),.9,.152,.23)}
 stamp(yard,'HARBOR  /  0'+(Math.round(Math.abs(x))%7+1),x-w*.35*a,3.26,z+a*(d/2+.11),w*.21,.61,'#ffe4a5',a<0?pi:0);
 for(let i=0;i<3;i++){box(yard,steel,x+a*1.89,h+.71,z+i*.73,2.33,.873,.634);box(yard,ford,x+a*1.89,h+.76,z+i*.73+.33,2.12,.46,.049)}
 }
 cyl(yard,ford,x-2,h+2.2,z,.057,4.4);cyl(yard,litRed,x-2,h+4.4,z,.103,.184)
 }
 }
 for(let a of [-1,1]){
 for(let x of [-34,-15,12,32]){
 for(let j=-1;j<=1;j++)box(yard,lamp,x+j*.62,11,37*a-a*.25,.44,.413,.073);
 box(yard,steel,x,10.42,a*37,2.36,.08,.67)
 }
 for(let i=0;i<9;i++){let z=-32+i*8;box(yard,0x212e34,39.1*a,.08,z,1.45,.16,1.31);cyl(yard,yel,39.1*a,.413,z,.28,.61);cyl(yard,ford,39.1*a,.666,z,.316,.13)}
 }
 let wharf=group(yard,-7,0,-68);box(wharf,0x3b4d59,0,1,0,74,5,13);box(wharf,0x8b493c,0,3.5,0,73,.68,13);box(wharf,0xcdc7b8,-25,8,0,9,11,11);box(wharf,steel,-25,14,0,12,2,13);
 for(let i=-5;i<=5;i++)box(wharf,0x273a4c,-25+i,14,6.54,.85,1.08,.08);
 for(let j=0;j<6;j++)for(let k=0;k<j%3+1;k++)box(wharf,[0x506c70,0xa2543b,0x7b7866][(k+j)%3],-14+8*j,5.3+2.92*k,2,7.91,2.86,3);
 let ground=world.children.find(o=>o.material===asphalt);
 if(ground){
 let wet=paint(768,768,(c,w,h)=>{c.fillStyle='#d9d9d9';c.fillRect(0,0,w,h);for(let i=0;i<275;i++){let x=rand()*w,y=rand()*h;c.fillStyle=rand()<.3?'#515151':'#909090';c.beginPath();c.ellipse(x,y,rand()*84+6,rand()*11+1,-.14,0,tau);c.fill()}speck(c,w,h,224000)});
 wet.wrapS=wet.wrapT=T.RepeatWrapping;wet.repeat.set(7,7);wet.colorSpace=T.NoColorSpace;
 asphalt.roughnessMap=wet;asphalt.roughness=.96;asphalt.metalness=.17;asphalt.bumpMap=asphalt.map;asphalt.bumpScale=.026;asphalt.color.set(0xadb9c3);asphalt.envMapIntensity=.85;asphalt.needsUpdate=true;
 }
}
function animateRig(g,dt){
 let k=g.aim,blend=1-k,phase=g.action?g.action.t/g.action.sec:0,amount=Math.sin(pi*phase),loading=g.action?.kind==='reload',stride=g.bob,swing=g.walk*blend,fast=g.running,lean=loading?amount:0,lower=loading?0:amount;
 let step=Math.sin(stride)*swing,up=Math.abs(Math.sin(stride))*swing;
 let aspect=Math.min(1,screenW/screenH*.98),restX=.195*aspect;
 weapon.position.set(restX*blend+step*.011+lean*.069+fast*.047+g.swayX*blend,-.166-.066*blend-up*.01-lower*.28-lean*.084-fast*.047-g.jumpOffset+g.swayY*blend,-.422+.197*k+g.recoil*.048-.04*fast-.065*lean);
 weapon.rotation.set(.038*blend+g.recoil*.056+lower*.32+lean*.36-fast*.14,.133*blend+fast*.51-.095*lean,-.064*blend+lean*.89+fast*.21+step*.015);
 gunParts.mag.position.y=-.093-(loading?.25*Math.pow(Math.sin(pi*phase),3):0);gunParts.mag.rotation.x=-.14+lean*.23;
 gunParts.palm.position.set(lean*.053,-lean*.159,lean*.19);gunParts.palm.rotation.z=lean*.36;
 flash.visible=g.muzzle>0;sideLight.intensity=flash.visible?.85:0;
 backdrop.position.copy(camera.position)
}


let showcase,inspectScene,inspectCam,turntable,inspectK=0,inspectDrag,zoomLevel=1,displayTick=0;
function inspectGun(k){
 let panel=$('panel'),holder=$('displayGun');if(!holder)return;
 try{
 if(!showcase){showcase=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});showcase.setClearColor(0,0)}
 let cv=showcase.domElement;holder.replaceChildren(cv);inspectK=k;
 inspectScene=new T.Scene();rigLights(inspectScene);let topLight=new T.DirectionalLight(0xfff5de,2.1);topLight.position.set(-1,1,4);inspectScene.add(topLight);
 inspectCam=new T.PerspectiveCamera(28,1,.01,15);inspectCam.position.set(0,.01,2);turntable=group(inspectScene);let obj=group(turntable);obj.position.set(0,0,[.273,.207,.34][k]);rifleModel(k,obj,false);turntable.rotation.order='YXZ';turntable.rotation.y=1.26;turntable.rotation.x=.1;turntable.rotation.z=.067;
 zoomLevel=1;inspectDrag=null;
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);inspectDrag=[e.clientX,e.clientY,e.pointerId]};
 cv.onpointermove=e=>{if(!inspectDrag||inspectDrag[2]!==e.pointerId)return;turntable.rotation.y+=(e.clientX-inspectDrag[0])*.014;turntable.rotation.x=clamp(turntable.rotation.x+(e.clientY-inspectDrag[1])*.014,-1.45,1.45);inspectDrag=[e.clientX,e.clientY,e.pointerId];drawGun()};
 cv.onlostpointercapture=()=>inspectDrag=null;
 cv.onwheel=e=>{e.preventDefault();zoomLevel=clamp(zoomLevel-e.deltaY*.001,.84,1.72);drawGun()};
 drawGun()
 }catch(e){holder.innerHTML=rifle(k)}
}
function drawGun(){
 let h=$('displayGun');if(!h||!turntable||!h.clientWidth)return;
 let w=h.clientWidth,v=h.clientHeight,d=Math.min(1.75,devicePixelRatio);
 if(showcase.domElement.width!==Math.floor(w*d)||showcase.domElement.height!==Math.floor(v*d)){showcase.setPixelRatio(d);showcase.setSize(w,v,false)}
 inspectCam.aspect=w/v;inspectCam.position.z=Math.max(1.58,[3.33,3.02,3.66][inspectK]/inspectCam.aspect)/zoomLevel;inspectCam.updateProjectionMatrix();showcase.render(inspectScene,inspectCam);
}
function gunRoom(){
 show('guns','武器库','<div class="gunShow"><div id="displayGun"></div><span id="gunID"></span><small>拖动旋转　·　双击复位</small></div><div id="gunCards">'+guns.map((g,i)=>'<button class="choice" data-gun="'+i+'"><span><b>'+g.name+' · '+g.type+'</b><small>伤害 '+g.dmg+'　弹匣 '+g.size+'　射速 '+Math.round(60/g.delay)+'/分</small></span>'+rifle(i)+'</button>').join('')+'</div>'+btn('equipDone','完成配装'));
 function select(i){pref.gun=i;labels();$('gunID').textContent=guns[i].name;document.querySelectorAll('[data-gun]').forEach(b=>b.classList.toggle('active',+b.dataset.gun===i));inspectGun(i)}
 $('displayGun').ondblclick=()=>inspectGun(pref.gun);
 document.querySelectorAll('[data-gun]').forEach(b=>b.onclick=()=>select(+b.dataset.gun));
 $('equipDone').onclick=back;select(pref.gun)
}
$('arms').onclick=$('equipped').onclick=gunRoom;
window.addEventListener('resize',()=>{if(dialog==='guns')drawGun()});
function performanceMode(renderer){
 let gl=renderer.getContext(),ex=gl.getExtension('WEBGL_debug_renderer_info'),model=ex?gl.getParameter(ex.UNMASKED_RENDERER_WEBGL):'';
 return /swiftshader|llvmpipe|software renderer/i.test(model)
}
let simpleMode=false,quality=1,meanTime=0,samples=0;
function frameHealth(delta){
 if(simpleMode||state!=='playing'||delta>.35||game.t<.9)return;
 meanTime+=delta;samples++;if(samples<48)return;
 let old=quality,ms=1000*meanTime/samples;
 if(ms>32)quality=Math.max(.63,quality-.14);else if(ms<18)quality=Math.min(1,quality+.08);
 if(old!==quality)resize();meanTime=samples=0
}

