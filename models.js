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
// See MODEL-CREDITS.txt for the CC0 source meshes and materials.
const dockAssets={};
async function unpackDock(buffer){
 const bytes=new Uint8Array(buffer),end=bytes.indexOf(10);
 if(end<1||end>2048)throw Error('场景模型数据不完整');
 const manifest=JSON.parse(new TextDecoder().decode(bytes.subarray(0,end)));let start=end+1;
 await Promise.all(manifest.map(async([id,len])=>{
  const chunk=buffer.slice(start,start+len);start+=len;if(chunk.byteLength!==len)throw Error('场景模型下载不完整');
  if(['gun','mag','truck','gantry'].includes(id)){
   const d=new DataView(chunk),n=d.getUint32(0,true),m=d.getUint32(4,true);
   let p=new Float32Array(3*n),no=new Int8Array(3*n),u=new Uint16Array(2*n);
   for(let i=0;i<n;i++){let k=i*14+8;for(let j=0;j<3;j++){p[i*3+j]=d.getInt16(k+j*2,true)/30000;no[i*3+j]=d.getInt8(k+6+j)}u[2*i]=d.getUint16(k+10,true);u[2*i+1]=d.getUint16(k+12,true)}
   const mesh=new T.BufferGeometry();mesh.setAttribute('position',new T.BufferAttribute(p,3));mesh.setAttribute('normal',new T.BufferAttribute(no,3,true));mesh.setAttribute('uv',new T.BufferAttribute(u,2,true));mesh.setIndex(new T.BufferAttribute(new Uint16Array(chunk,8+n*14,m),1));mesh.computeBoundingSphere();dockAssets[id]=mesh
  }else{
   const url=URL.createObjectURL(new Blob([chunk],{type:'image/webp'})),img=new Image();
   try{await new Promise((ok,bad)=>{img.onload=ok;img.onerror=bad;img.src=url});
    const tex=new T.Texture(img);tex.flipY=false;if(!/Metal|Normal/.test(id))tex.colorSpace=T.SRGBColorSpace;
    tex.anisotropy=touch?2:4;tex.needsUpdate=true;dockAssets[id]=tex
   }finally{URL.revokeObjectURL(url)}
  }
 }));
 if(!dockAssets.gun||!dockAssets.gantry||!dockAssets.truck)throw Error('装备与港机');
}
function receiver(k,view,mag){
 const A=dockAssets,key='receiver'+[k,view,mag];
 return geometry(key,()=>{
  let g=(mag?A.mag:A.gun).clone(),pos=g.attributes.position,sx=mag?[2.07,1.76,2.34][k]:1.94,sy=mag?[1.38,1.62,1.03][k]:1.43,sz=[1.43,1.32,1.54][k];
  const ix=g.index.array,filter=[];
  if(view&&!mag){for(let i=0;i<ix.length;i+=3){if(Math.max(pos.getZ(ix[i]),pos.getZ(ix[i+1]),pos.getZ(ix[i+2]))>-.135)filter.push(ix[i],ix[i+1],ix[i+2])}g.setIndex(filter)}
  for(let i=0;i<pos.count;i++){
   let z=pos.getZ(i),y=pos.getY(i),x=pos.getX(i);
   if(z>.16)z=.16+(z-.16)*[1,.64,1.19][k];if(k===1&&z<-.09)z=-.09+(z+.09)*.68;
   if(mag)z=.079+(z-.079)*[1,.67,1.12][k];
   pos.setXYZ(i,-x*sx,y*sy-.07+(mag?.093:0),-z*sz-.085)
  }
  const norm=g.attributes.normal;for(let i=0;i<norm.count;i++){
   const v=V(-norm.getX(i)/sx,norm.getY(i)/sy,-norm.getZ(i)/sz).normalize();norm.setXYZ(i,v.x,v.y,v.z)
  }
  g.computeBoundingSphere();return g
 })
}
function rifleModel(k,p,view){
 const A=dockAssets,gun=group(p),mag=group(p,0,-.093,0),opt=group(gun),fixed=group(gun);let node=fixed;
 const tint=[0xfff9ed,0x76959c,0xffc88c][k];
 const key='metal9'+k;
 if(!paintBank.has(key))paintBank.set(key,new T.MeshStandardMaterial({map:A.gunColor,color:tint,metalnessMap:A.gunMetal,roughnessMap:A.gunMetal,metalness:.72,roughness:.86,normalMap:A.gunNormal,normalScale:new T.Vector2(.82,.82),envMapIntensity:1.12,side:T.DoubleSide}));
 const receiverMat=paintBank.get(key);
 gun.add(new T.Mesh(receiver(k,view,false),receiverMat));mag.add(new T.Mesh(receiver(k,view,true),receiverMat));
 let optic=[.061,.052,.084][k],oy=.166,z0=[-.114,-.116,-.07][k],depth=[.098,.052,.263][k];
 const B=(...a)=>bevel(node,...a),tube=(c,x,y,z,r,len,n=16)=>rod(node,c,[x,y,z-len/2],[x,y,z+len/2],r,r,n);
 const body=finish('phosphate',0x30363a,.58,.4,.00032),trim=finish('cerakote'+k,[0xb09260,0x587177,0x9c7846][k],.36,.56,.00035);
 const end=[-1.014,-.752,-1.278][k],L=[.167,.185,.274][k];
 tube(body,0,.013,end+L/2,.028,L,24);
 for(let t of [.024,.035,.046,L-.023,L-.012])tube(t===L-.023?trim:oxide,0,.013,end+t,.029,.006);
 tube(blackout,0,.013,end,.019,.005);
 node=opt;B(body,0,.067,z0-depth*.54,.08,.018,depth+.043,.004);
 B(oxide,0,.084,z0-depth*.54,.089,.023,depth+.02,.007);
 for(let s of [-1,1]){
  for(let z of [z0-.024,z0-depth+.015])rod(opt,brushed,[s*.044,.078,z],[s*.05,.078,z],.008,.008,8);
  B(trim,s*.044,.081,z0-depth*.47,.006,.007,depth*.32,.002);
 }
 if(k===1){
  for(let s of [-1,1]){
   B(body,s*.053,.146,z0-.023,.013,.107,.06,.005);
   B(body,s*.042,.209,z0-.023,.014,.041,.06,.005).rotation.z=s*.73;
   B(trim,s*.061,.119,z0-.026,.008,.035,.037,.003);
  }
  B(oxide,0,.224,z0-.023,.068,.014,.06,.005);B(blackout,0,.104,z0,.077,.026,.05);
  for(let j=-2;j<=2;j++)B(j===0?amber:alloy,.009*j,.106,z0+.026,.005,.004,.002,.001)
 }else{
  const sleeve=(r,l,z,mat)=>{let m=shape(opt,geometry('collar'+[r,l],()=>new T.CylinderGeometry(r,r,l,48,1,true)),mat,0,oy,z,1,1,1);m.rotation.x=pi/2};
  sleeve(optic+.007,depth,z0-depth/2,body);sleeve(optic-.009,depth,z0-depth/2,innerScope);
  for(let [j,z] of [z0,z0-.009,z0-.026,z0-depth+.006,z0-depth].entries())hoop(opt,j===2?trim:j===1?alloy:rubber,0,oy,z,optic-.001,.009,1.12,32);
  for(let j=0;j<32;j++){let a=j*tau/32;let o=box(opt,j%8===0?trim:oxide,Math.sin(a)*(optic+.009),oy+Math.cos(a)*(optic+.009),z0-.015,.006,.004,.021);o.rotation.z=-a}
  for(let j=0;j<2;j++){
   const h=optic+.006,z=z0-depth*.56;
   for(let [i,r] of [.027,.024,.027,.029,.027].entries()){
    let a=h+i*.007,b=a+.0071;
    rod(opt,i===1?trim:i===4?alloy:body,j?[-a,oy,z]:[0,oy+a,z],j?[-b,oy,z]:[0,oy+b,z],r,r,22)
   }
   for(let i=0;i<16;i++){let a=tau*i/16,q=.029*Math.sin(a),l=z+.029*Math.cos(a);
    box(opt,i%4===0?brushed:oxide,j?-h-.024:q,j?oy+q:oy+h+.024,l,j?.013:.004,j?.004:.013,.004)}
  }
  if(k===2){for(let z of [-.134,-.274]){hoop(opt,trim,0,oy,z,optic+.007,.007,1.76,32);B(body,0,.095,z,.124,.04,.036)}}
 }
 const lens=shape(opt,geometry('optic9',()=>new T.CircleGeometry(1,48)),coatedOptic(k),0,oy,z0-.002,optic-.01,optic-.01,1);
 if(k===1)lens.scale.y=.049;
 node=fixed;const lampZ=[-.43,-.351,-.53][k];
 B(body,-.054,.014,lampZ,.037,.044,.108);
 tube(oxide,-.075,.025,lampZ-.037,.023,.159);tube(trim,-.075,.025,lampZ-.097,.024,.014);
 tube(blackout,-.075,.025,lampZ+.045,.019,.01);
 for(let s of [-1,1]){B(body,.046*s,.016,-.104,.011,.029,.11,.003);for(let j=-1;j<2;j++)rod(fixed,brushed,[.051*s,.015,-.104+j*.037],[.053*s,.015,-.104+j*.037],.004,.004,8)}
 stamp(fixed,['BW  /  416','VX  /  09','SR  /  25'][k],-.052,-.016,-.19,.086,.019,'#d5d7cc',-pi/2,'#222728');
 weld(fixed,'fittings9'+k);weld(opt,'accessories9'+k);
 return {gun,mag,end,optic,opt,z0}
}

function coatedOptic(k){
 const key='coatedOptic'+k;
 if(!paintBank.has(key)){
  const map=paint(256,256,c=>{
   c.translate(128,128);let q=c.createRadialGradient(0,0,10,0,0,127);
   q.addColorStop(0,'#3daecb02');q.addColorStop(.64,'#47acbc0e');q.addColorStop(.92,'#479cba3d');q.addColorStop(1,'#0c283e9c');
   c.fillStyle=q;c.fillRect(-128,-128,256,256);
   c.lineWidth=2;c.strokeStyle='#b0deeb91';c.beginPath();c.arc(0,0,117,-2.76,-1.81);c.stroke();
   c.lineWidth=1;c.strokeStyle='#f6c38087';c.beginPath();c.arc(0,0,120,.54,1.46);c.stroke();
   if(k===2){c.fillStyle='#0e141dd9';
    for(let i=0;i<4;i++){c.rotate(pi/2);c.fillRect(-.85,8,1.7,112);c.fillRect(-2.2,60,4.4,60);
    for(let j=1;j<=5;j++)c.fillRect(j%2?-3:-6,10*j+3,j%2?6:12,1.75)}
   }else{c.strokeStyle='#fa593bee';c.lineWidth=3;c.beginPath();c.arc(0,0,18,0,tau);c.stroke()}
   c.fillStyle='#ff3616';c.beginPath();c.arc(0,0,3,0,tau);c.fill()
  });
  paintBank.set(key,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
 }
 return paintBank.get(key)
}
function wristUnit(rig,z){
 const mount=group(rig,-.195,-.074,z+.204);
 mount.rotation.set(-1.01,.25,-.32);
 bevel(mount,rubber,0,0,0,.13,.095,.038,.015);
 bevel(mount,alloy,0,0,.018,.117,.085,.018,.008);
 bevel(mount,0x10191c,0,0,.027,.105,.073,.01,.004);
 for(let s of [-1,1])for(let j of [-1,1])box(mount,brushed,.051*s,.035*j,.03,.006,.006,.005);
 if(!paintBank.has('wrist9')){
  let screen=paint(256,144,(c,w,h)=>{
   c.fillStyle='#0e2326';c.fillRect(0,0,w,h);c.fillStyle='#6af1cd';c.font='bold 31px monospace';c.fillText('B W  /  07',18,40);
   for(let i=0;i<16;i++){c.fillStyle=i<13?'#78eac3':'#2e655e';c.fillRect(17+i*14,59,9,23)}
   c.font='bold 26px monospace';c.fillStyle='#b0dcd8';c.fillText('LINK    84%',18,121)
  });paintBank.set('wrist9',new T.MeshBasicMaterial({map:screen}))
 }
 shape(mount,geometry('wrist9',()=>new T.PlaneGeometry(1,1)),paintBank.get('wrist9'),0,0,.033,.095,.059,1)
}

const innerScope=new T.MeshStandardMaterial({color:0x13171c,side:T.DoubleSide,roughness:.8});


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
 weapon=group(handScene);gunParts=rifleModel(lan.gun(),weapon,true);let handRig=gunParts.palm=group(weapon),z=lan.gun()===1?-.362:lan.gun()===2?-.537:-.46;
 let A=[-.48,-.35,-.01],W=[-.104,-.104,z+.082];rod(handRig,fabric,A,W,.117,.082,18);
 for(let j=0;j<8;j++){let t=.32+j*.075,a=V(...A).lerp(V(...W),t),b=V(...A).lerp(V(...W),t+.04);rod(handRig,j===6?rubber:fabric,a.toArray(),b.toArray(),.116-.041*t,.11-.038*t)}
 rod(handRig,glove,[-.156,-.138,z+.14],[-.063,-.062,z+.01],.076,.059);
 rod(handRig,rubber,[-.179,-.15,z+.164],[-.145,-.128,z+.12],.086,.082);rod(handRig,brass,[-.167,-.142,z+.149],[-.162,-.139,z+.143],.087);
 oval(handRig,glove,-.057,-.059,z,.075,.055,.099);oval(handRig,rubber,-.085,-.05,z+.018,.055,.051,.067);
 for(let j=0;j<4;j++){let a=z-.062+j*.037;oval(handRig,glove,.005,-.056,a,.069,.032,.021);oval(handRig,rubber,.059,-.032,a,.019,.035,.019);oval(handRig,oxide,-.103,-.058,a,.018,.023,.017)}
 rod(handRig,glove,[-.095,-.047,z+.048],[-.074,.021,z-.01],.034,.025);oval(handRig,glove,-.068,.023,z-.017,.024,.024,.044).rotation.x=.2;
 wristUnit(handRig,z);weld(handRig,'arm'+lan.gun());let trigger=group(weapon);rod(trigger,glove,[.23,-.272,.204],[.056,-.139,.02],.085,.062);oval(trigger,rubber,.043,-.135,.008,.063,.072,.073);weld(trigger,'trigger');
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
  const img=new Image(),url=URL.createObjectURL(new Blob([data],{type:'image/webp'}));
  try{await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=url});const tex=new T.Texture(img);tex.flipY=false;if(color)tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true;return tex}finally{URL.revokeObjectURL(url)}
 };
 const [map,normalMap]=await Promise.all([texture(buffer.slice(k,k+colorBytes),true),texture(buffer.slice(k+colorBytes,k+colorBytes+buf.getUint32(12,true)),false)]);
 const far=new T.BufferGeometry(),count=buf.getUint32(16,true),distant=buf.getUint32(20,true);
 if(!count||k+colorBytes+buf.getUint32(12,true)+(count+distant)*2!==buffer.byteLength)throw Error('守卫模型不完整');
 for(const name in geom.attributes)far.setAttribute(name,geom.attributes[name]);
 far.setIndex(new T.BufferAttribute(new Uint16Array(buffer.slice(-2*(count+distant),-2*distant)),1));rangerKit.far=far;const low=rangerKit.low=new T.BufferGeometry();for(const name in geom.attributes)low.setAttribute(name,geom.attributes[name]);low.setIndex(new T.BufferAttribute(new Uint16Array(buffer.slice(-2*distant)),1));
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
 const hp=heavy?128:90,simpleGun=remoteGun(weaponRoot);
 const e={p,x,z,legs,torso:chest,mesh,simpleGun,visor,uniform,arms,hips,head,weaponRoot,gun,f,kind,heavy,hp,base:hp,cd:1.1+rand(),hit:0,alert:0,phase:i*2.1,home:x,baseZ:z,dead:0,flash:0,pace:0,search:0,face:i*1.47,route:[],nav:0,stance:0,aimPose:0};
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
 if(game){const d=dist(e,game),range=touch?11:18,far=e.mesh.geometry!==rangerKit.geom,low=e.mesh.geometry===rangerKit.low;
  e.mesh.geometry=d>(touch?23:37)+(low?-1.5:1.5)?rangerKit.low:d>range+(far?-1:1)?rangerKit.far:rangerKit.geom}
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
 const far=caseFar(isVault);p.add(far);far.visible=false;return {p,x,z,i,lid,chest,far,open:false}
}


let backdrop;
function makeHorizon(){
 let geometry=new T.SphereGeometry(166,56,30),uv=geometry.attributes.uv;
 for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*2+.2,(uv.getY(j)-.5)*2.52+.184);
 let clouds=polarSky.clone();clouds.mapping=T.UVMapping;clouds.wrapS=T.MirroredRepeatWrapping;clouds.needsUpdate=true;
 backdrop=new T.Mesh(geometry,new T.MeshBasicMaterial({map:clouds,side:T.BackSide,fog:false}));world.add(backdrop);
 world.environment=softLight();
}
// Static industrial props. One instance batch per geometry/paint, including per-instance tints.
function harborBatch(parent){
 parent.updateMatrixWorld(true);let groups=new Map(),shell=new T.MeshStandardMaterial({roughness:.77,metalness:.12});
 parent.traverse(o=>{if(!o.isMesh)return;const m=o.material,mat=m.isMeshStandardMaterial&&!m.map&&!m.transparent?shell:m;
 const k=o.geometry.uuid+mat.uuid;if(!groups.has(k))groups.set(k,{mat,items:[]});groups.get(k).items.push(o)});
 for(let {mat,items} of groups.values()){
  let mesh=new T.InstancedMesh(items[0].geometry,mat,items.length);
  items.forEach((o,i)=>{mesh.setMatrixAt(i,o.matrixWorld);if(mat===shell)mesh.setColorAt(i,o.material.color)});
  mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere?.();world.add(mesh)
 }
 parent.removeFromParent()
}
function metalSkin(c,w,h,base,door){
 const bg=c.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#ffffff32');bg.addColorStop(.17,'#ffffff05');bg.addColorStop(.73,'#121c2512');bg.addColorStop(1,'#07141d88');
 c.fillStyle=base;c.fillRect(0,0,w,h);c.fillStyle=bg;c.fillRect(0,0,w,h);
 const rib=door?53:w/24;
 for(let i=0;i<w;i+=rib){
  let g=c.createLinearGradient(i,0,i+rib,0);
  for(const [p,col] of [[0,'#14171c50'],[.16,'#12161750'],[.19,'#02070a83'],[.31,'#0d131b99'],[.32,'#dae2ec17'],[.68,'#dce9f214'],[.71,'#d9e7f151'],[.81,'#dae2e82b'],[.84,'#111a242d'],[1,'#0a141b50']])g.addColorStop(p,col);
  c.fillStyle=g;c.fillRect(i,0,rib,h)
 }
 for(let i=0;i<1350;i++){let x=rand()*w,y=rand()*h;c.fillStyle=rand()<.25?'#ffe1a917':'#10151c18';c.fillRect(x,y,.5+rand()*4,2+rand()*81)}
 for(let j=0;j<290;j++){
  let x=rand()*w,y=rand()<.58?h-rand()**3*78:rand()**3*58;
  c.fillStyle='#46241995';c.fillRect(x,y,rand()*10,rand()*4);c.fillStyle='#c5723844';c.fillRect(x+1,y+2,1+rand()*4,rand()*48)
 }
 c.fillStyle='#f4eddbc9';c.textBaseline='top';
 if(door){
  c.font='bold 23px monospace';c.fillText('BWCU',27,36);c.fillText('442 9',27,65);
  c.font='bold 14px monospace';['MAX. GR','30 480 KG','TARE','2 220 KG','NET','28 260 KG'].forEach((q,i)=>c.fillText(q,32,166+i*21));
  c.fillStyle='#f5c046';c.fillRect(32,350,68,44);c.fillStyle='#171c1e';c.font='bold 17px Arial';c.fillText('2.9 m',42,361);
  c.fillStyle='#9b9d92';c.fillRect(28,421,82,48);c.fillStyle='#2b353b';for(let i=0;i<6;i++)c.fillRect(31,425+i*7,32+rand()*40,3)
 }else{
  c.font='900 71px Arial';c.fillText('NORTHLINE',96,149);c.font='bold 18px monospace';c.fillText('BWCU 421 983 0',762,41);c.fillText('22G1',762,66);
  c.fillStyle='#d9ad4d';c.fillRect(850,252,53,39);c.fillStyle='#101419';c.fillText('2.9m',856,263)
 }
 speck(c,w,h,38000)
}
function doorSkin(col){
 const key='door'+col;
 if(!skins[key])skins[key]=skin(paint(256,512,(c,w,h)=>metalSkin(c,w,h,col,true)));
 return skins[key]
}
function dockFleet(){
 const a=dockAssets,heavy=new T.MeshStandardMaterial({map:a.gantryColor,roughness:.76,metalness:.12,side:T.DoubleSide}),orange=new T.MeshStandardMaterial({map:a.truckColor,roughness:.66,metalness:.14,side:T.DoubleSide});
 for(let [x,z,angle,s] of [[12,-55,1.26,20],[-54,11,2.97,19],[57,22,-.1,23],[-10,56,-1.26,20]]){
  let m=shape(world,a.gantry,heavy,x,.744*s-1.1,z,s,s,s);m.rotation.y=angle;m.castShadow=true
 }
 for(let [x,z,q] of [[3.95,26,-1],[-12,23,0],[25,-3,2],[-26,-24,1]]){
  let r=q*pi/2,s=2.04,dx=Math.round(Math.sin(r)),dz=Math.round(Math.cos(r));
  const truck=shape(world,a.truck,orange,x+dx*.64,.71*s,z+dz*.64,s,s,s);truck.rotation.y=r;
  block(x,z,dx?2.45:1.46,dx?1.46:2.45,1.27,0,false);
  block(x+dx*1.04,z+dz*1.04,dx?.24:1.31,dx?1.31:.24,2.78,0,false);
  const p=group(yard,x,0,z);p.rotation.y=r;
  for(let j of [-1,1])box(p,0xd4a035,j*.96,.009,0,.073,.012,3.13)
 }
}
function caseFar(vault){
 let m=new T.Group(),c=vault?0x9f332b:0x465347,b=vault?0xff3024:0xeeba37;
 box(m,0x1d252a,0,.34,0,1.36,.64,.87);box(m,c,0,.322,0,1.37,.39,.89);box(m,c,0,.66,0,1.37,.108,.87);
 for(let s of [-1,1]){box(m,b,s*.49,.46,0,.111,.533,.9);box(m,b,0,.355,.452*s,.31,.049,.026)}
 weld(m,'farCache'+vault,true);return m
}
function remoteGun(parent){
 let g=group(parent);box(g,0x1c252d,0,0,.066,.08,.108,.55);box(g,0x141a22,0,-.088,.122,.05,.16,.081);box(g,0x2a3438,0,.088,.025,.071,.058,.16);box(g,0x20242b,0,.015,.435,.04,.04,.235);weld(g,'remoteGun',true);return g
}
const fieldFrustum=new T.Frustum(),projectionView=new T.Matrix4(),fieldBounds=new T.Sphere();
function inView(o,r){
 fieldBounds.center.set(o.x,1,o.z);fieldBounds.radius=r;
 return fieldFrustum.intersectsSphere(fieldBounds)
}
function distanceDetails(g){
 if(touch)fieldFrustum.setFromProjectionMatrix(projectionView.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 for(let c of g.crates){
  c.p.visible=(!touch||inView(c,2.15))&&!fullyHidden(c,c.vault?1.19:.9,c.open?2:1.24);if(!c.p.visible)continue;
  const far=!c.open&&dist(c,g)>(touch?10:15)+(c.far.visible?-.7:.7);
  c.chest.visible=c.lid.visible=!far;c.far.visible=far
 }
 for(let e of g.guards){
  if(e.hp<=0)continue;
  e.p.visible=e.shade.visible=(!touch||inView(e,2.5))&&!fullyHidden(e,1.05,e.boss?2.14:2);if(!e.p.visible)continue;
  if(touch){
   // AI still runs at simulation speed. Articulate visible skeletons once per displayed frame.
   poseRanger(e,e.runSpeed||0,e.poseDelta||0);e.poseDelta=0
  }
  const far=e.mesh.geometry!==rangerKit.geom;e.gun.visible=e.visor.visible=!far;e.uniform.visible=!far||e.boss||e.heavy;e.simpleGun.visible=far;
 }
}

// A single baked ambient-occlusion layer for the quay. Keep the shipping lanes readable.
function quaySurface(){
 const contact=paint(1024,1024,(c,w,h)=>{
  c.fillStyle='#fff';c.fillRect(0,0,w,h);let scale=w/83;
  for(let b of wallList){
   c.fillStyle='#303030';c.shadowColor='#101010';c.shadowBlur=12;
   c.fillRect((41.5+b.x-b.w)*scale,(41.5+b.z-b.d)*scale,b.w*2*scale,b.d*2*scale)
  }
  c.shadowBlur=0;c.strokeStyle='#d3d3d3';c.lineWidth=1;
  for(let j=35;j<1024;j+=92){c.beginPath();c.moveTo(0,j);c.lineTo(1024,j);c.stroke();c.beginPath();c.moveTo(j,0);c.lineTo(j,1024);c.stroke()}
  c.globalAlpha=.36;c.strokeStyle='#929292';
  for(let r of [36,39,54,57]){c.lineWidth=3;c.beginPath();c.arc(460,838,r,-1.47,.15);c.stroke()}
 });
 contact.colorSpace=T.NoColorSpace;contact.channel=0;asphalt.aoMap=contact;asphalt.aoMapIntensity=.82;
 asphalt.color.setRGB(.69,1.24,2.06);asphalt.roughness=.93;asphalt.metalness=.035;
 asphalt.bumpMap=null;asphalt.roughnessMap=null;asphalt.envMapIntensity=.66;asphalt.needsUpdate=true;
 // Weathered zone stencils, paint only. No obstacles in the route to extraction.
 const zone=skin(paint(512,256,(c,w,h)=>{
  c.fillStyle='#e5d7aa';c.font='900 144px Arial';c.textAlign='center';c.fillText('P  07',256,185);
  c.fillRect(40,30,432,8);c.fillRect(40,217,432,8);
  for(let i=0;i<9200;i++)c.clearRect(rand()*w,rand()*h,rand()*6,rand()*3)
 }));zone.alphaTest=.42;
 for(let [x,z] of [[-2.23,30.38],[12,8],[-20,-10],[2,-26]]){
  let q=shape(yard,geometry('quayDecal',()=>new T.PlaneGeometry(1,1)),zone,x,.019,z,2.9,1.66,1);q.rotation.x=-pi/2
 }
 for(let x of [-3.9,3.9])for(let i=0;i<6;i++)box(yard,0xdfbc6a,x,.018,28.8+i*.52,.45,.009,.21).rotation.y=-.46;
 for(let b of wallList)if(b.h>=6&&b.w>4){
  for(let s of [-1,1]){
   let xx=b.x+s*(b.w+.046);
   box(yard,0x344d5a,xx,1.12,b.z,.1,2.24,b.d*2);
   for(let j=-3;j<=3;j++)box(yard,0x41515a,xx,b.h*.5,b.z+j*b.d*.31,.18,b.h,.112);
   for(let j=-2;j<=2;j++){
    box(yard,0x213746,xx+s*.038,b.h-1.47,b.z+j*b.d*.376,.094,1.21,b.d*.31);
    box(yard,0x657882,xx+s*.1,b.h-1.48,b.z+j*b.d*.376,.063,.053,b.d*.31)
   }
   box(yard,0xc1a357,xx+s*.056,2.26,b.z,.12,.104,b.d*2);
   stamp(yard,'PIER  07',xx+s*.12,3.47,b.z,b.d*.94,1.02,'#f1d191',s*pi/2,'#273842')
  }
 }
}

// Only cull behind a solid wall when the entire silhouette fits its inset.
function fullyHidden(o,r,top){
 const eye=camera.position,dx=o.x-eye.x,dz=o.z-eye.z;
 if(dx*dx+dz*dz<64)return false;
 const height=Math.max(eye.y,top);
 for(const b of wallList){
  if(b.h<height||b.w<=r||b.d<=r)continue;
  const ux=b.x-eye.x,uz=b.z-eye.z;
  const t=clamp((ux*dx+uz*dz)/(dx*dx+dz*dz),0,1);
  if(Math.abs(ux-t*dx)<b.w-r&&Math.abs(uz-t*dz)<b.d-r)return true
 }
 return false
}

function dockDetails(){
 const wood=new T.MeshStandardMaterial({map:dockAssets.wood,roughness:.9,color:0xe4c89d});
 const concrete=finish('concrete',0x87929a,.04,.84,.05),ford=0x343e44,lamp=lit(0xffe7a5);
 for(let b of wallList){
 let w=b.w*2,d=b.d*2,x=b.x,z=b.z,h=b.h;
 if(h===1.13){
 for(let s of [-1,1]){
 for(let j of [-1,1]){box(yard,ford,x+j*1.19,.445,z+s*.422,.105,.118,.025);box(yard,yel,x+j*1.18,1.15,z,.194,.053,.625)}
 box(yard,concrete,x,.449,z+s*.389,3.33,.195,.095);box(yard,ford,x,.28,z+.466*s,3.34,.054,.033);
 }continue}
 if(h===1.85){
 for(let s of [-1,1]){for(let i=-3;i<=3;i++){box(yard,wood,x+i*.26,.918,z+.955*s,.252,1.58,.048);box(yard,wood,x+.959*s,.918,z+i*.26,.049,1.58,.251)}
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
 }
function animateRig(g){
 let k=touch?1-Math.pow(1-g.aim,1.36):g.aim,blend=1-k,phase=g.action?g.action.t/g.action.sec:0,amount=Math.sin(pi*phase),loading=g.action?.kind==='reload',stride=g.bob,swing=g.walk*blend,fast=g.running*(touch?blend*blend*(fire?.32:1):1),lean=loading?amount:0,lower=loading?0:amount;
 let step=Math.sin(stride)*swing,up=Math.abs(Math.sin(stride))*swing;
 let aspect=Math.min(1,screenW/screenH*.98),restX=.195*aspect;
 weapon.position.set(restX*blend+step*.011+lean*.069+fast*.047+g.swayX*blend,-.166-.081*blend-up*.01-lower*.28-lean*.084-fast*.047-g.jumpOffset*blend+g.swayY*blend,-.422+.197*k+g.recoil*(touch?.031-.014*g.aim:.048)-.04*fast-.065*lean);
 weapon.rotation.set(.038*blend+g.recoil*(touch?.042:.056)*blend+lower*.32+lean*.36-fast*.14,.133*blend+fast*(touch?.33:.51)-.095*lean,-.064*blend+lean*.89+fast*.21+step*.015);
 gunParts.mag.position.y=-.093-(loading?.25*Math.pow(Math.sin(pi*phase),3):0);gunParts.mag.rotation.x=lean*.23;
 gunParts.palm.position.set(lean*.053,-lean*.159,lean*.19);gunParts.palm.rotation.z=lean*.36;
 let sz=1-k*(lan.gun()===2?.78:lan.gun()===1?0:.27);gunParts.opt.scale.z=sz;gunParts.opt.position.z=gunParts.z0*(1-sz);flash.visible=g.muzzle>0;sideLight.intensity=flash.visible?.85:0;
 backdrop.position.copy(camera.position)
}


let showcase,inspectScene,inspectCam,turntable,inspectK=0,inspectDrag,zoomLevel=1;
function inspectGun(k){
 let holder=$('displayGun');if(!holder)return;
 try{
 if(!showcase){showcase=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});showcase.setClearColor(0,0)}
 let cv=showcase.domElement;holder.replaceChildren(cv);inspectK=k;
 inspectScene=new T.Scene();rigLights(inspectScene);let topLight=new T.DirectionalLight(0xfff5de,2.1);topLight.position.set(-1,1,4);inspectScene.add(topLight);
 inspectCam=new T.PerspectiveCamera(28,1,.01,15);inspectCam.position.set(0,.01,2);turntable=group(inspectScene);let obj=group(turntable);obj.position.set(0,[.014,.057,0][k],[.327,.265,.44][k]);rifleModel(k,obj,false);turntable.rotation.order='YXZ';turntable.rotation.y=1.26;turntable.rotation.x=.1;turntable.rotation.z=.067;
 zoomLevel=1;inspectDrag=null;
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);inspectDrag=[e.clientX,e.clientY,e.pointerId]};
 cv.onpointermove=e=>{if(!inspectDrag||inspectDrag[2]!==e.pointerId)return;turntable.rotation.y+=(e.clientX-inspectDrag[0])*.014;turntable.rotation.x=clamp(turntable.rotation.x+(e.clientY-inspectDrag[1])*.014,-1.45,1.45);inspectDrag=[e.clientX,e.clientY,e.pointerId];drawGun()};
 cv.onlostpointercapture=()=>inspectDrag=null;
 cv.onwheel=e=>{e.preventDefault();zoomLevel=clamp(zoomLevel-e.deltaY*.001,.84,1.72);drawGun()};
 drawGun()
 }catch{holder.innerHTML=rifle(k)}
}
function drawGun(){
 let h=$('displayGun');if(!h||!turntable||!h.clientWidth)return;
 let w=h.clientWidth,v=h.clientHeight,d=Math.min(1.75,devicePixelRatio);
 if(showcase.domElement.width!==Math.floor(w*d)||showcase.domElement.height!==Math.floor(v*d)){showcase.setPixelRatio(d);showcase.setSize(w,v,false)}
 inspectCam.aspect=w/v;inspectCam.position.z=Math.max([1.61,1.7,1.61][inspectK],[3.33,3.02,3.66][inspectK]/inspectCam.aspect)/zoomLevel;inspectCam.updateProjectionMatrix();showcase.render(inspectScene,inspectCam);
}
function gunRoom(){
 show('guns','武器库','<div class="gunShow"><div id="displayGun"></div><span id="gunID"></span><small>拖动旋转　·　双击复位</small></div><div id="gunCards">'+guns.map((g,i)=>'<button class="choice" data-gun="'+i+'"><span><b>'+g.name+' · '+g.type+'</b><small>伤害 '+g.dmg+'　弹匣 '+g.size+'　射速 '+Math.round(60/g.delay)+'/分</small></span>'+rifle(i)+'</button>').join('')+'</div>'+btn('equipDone','完成配装'));
 function select(i){if(pref.gun!==i){pref.gun=i;save()}labels();$('gunID').textContent=guns[i].name;document.querySelectorAll('[data-gun]').forEach(b=>b.classList.toggle('active',+b.dataset.gun===i));inspectGun(i)}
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
 if((simpleMode&&!touch)||state!=='playing'||delta>.35||game.t<.5||delta<=0)return;
 meanTime+=Math.min(.085,delta);samples++;
 // Sustained slow frames get a prompt response. Restore detail only after a stable interval.
 if(touch?(meanTime<.42||samples<10):samples<48)return;
 const old=quality,ms=1000*meanTime/samples;
 if(touch){
  if(ms>21.2){quality=Math.max(.71,quality-(ms>31?.145:.075));game.stableTime=0}
  else if(ms<17.65&&!fire&&!ads&&lookFinger===null){
   game.stableTime=(game.stableTime||0)+meanTime;
   if(game.stableTime>=1.2){quality=Math.min(1,quality+.065);game.stableTime=0}
  }else game.stableTime=0
 }else if(ms>32)quality=Math.max(.63,quality-.1);
 else if(ms<17.6)quality=Math.min(1,quality+.045);
 if(old!==quality)sizeScene();
 meanTime=samples=0
}

