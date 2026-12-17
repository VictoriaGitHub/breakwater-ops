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
function figure(x,z,i){
 let p=group(active,x,0,z),boss=i===99,heavy=i%4===3,legs=[],cloth=boss?0x333841:heavy?0x4c584d:0x626960,vest=boss?0x672a2a:0x303c3c,trim=boss?0xcd3e26:0xa44529,mt=0x1b2227,dull=0x475254;
 for(let s of [-1,1]){
 let q=group(p,.122*s,.894,0),thigh=group(q);legs.push(q);
 rod(thigh,cloth,[0,0,0],[s*.024,-.404,.044],.119,.087);oval(thigh,cloth,.016*s,-.188,.013,.12,.219,.124);
 bevel(thigh,vest,s*.094,-.216,-.015,.107,.18,.175,.026);bevel(thigh,dull,s*.104,-.177,-.015,.112,.065,.18,.012);
 rod(thigh,mt,[.021*s,-.3,.031],[.022*s,-.335,.036],.11);oval(thigh,mt,.025*s,-.394,.089,.098,.126,.075);
 bevel(thigh,dull,.025*s,-.39,.147,.134,.138,.036,.016);
 weld(thigh,'thigh'+s+cloth,true);
 let shin=group(q,s*.024,-.407,.04);q.shin=shin;
 rod(shin,cloth,[0,0,0],[.022*s,-.39,-.068],.094,.075);oval(shin,cloth,.011*s,-.174,-.041,.091,.181,.101);
 rod(shin,mt,[.014*s,-.242,-.052],[.015*s,-.397,-.061],.09,.077);
 bevel(shin,mt,.011*s,-.406,-.003,.172,.116,.29,.04);bevel(shin,0x111719,.01*s,-.461,-.001,.181,.042,.301,.013);
 for(let j=0;j<3;j++)bevel(shin,dull,.018*s,-.315-j*.022,.022,.114,.012,.047);
 weld(shin,'boot'+s+cloth,true)
 }
 let torso=group(p,0,.91,0),body=group(torso,0,-.91,0);
 oval(body,cloth,0,1.15,-.018,.246,.351,.184);oval(body,mt,0,.921,0,.241,.117,.167);
 bevel(body,vest,0,1.26,.01,.48,.417,.322,.071);bevel(body,mt,0,1.235,-.194,.397,.462,.169,.047);
 bevel(body,cloth,0,1.218,-.287,.337,.265,.077,.023);
 bevel(body,mt,0,.975,0,.487,.088,.347,.025);
 for(let j=-2;j<=2;j++){let x=j*.09;bevel(body,j===0?dull:vest,x,1.133,.186,.082,.17,.095,.01);bevel(body,mt,x,1.178,.239,.081,.032,.014);bevel(body,0x8e9174,x,1.17,.248,.025,.02,.006)}
 for(let j=0;j<4;j++)bevel(body,dull,0,1.259+j*.041,.179,.357,.018,.021);
 bevel(body,trim,0,1.357,.199,.195,.047,.017);
 for(let s of [-1,1]){
 bevel(body,cloth,s*.15,1.422,-.035,.079,.114,.348,.029);bevel(body,mt,.158*s,1.421,.138,.088,.091,.043);
 oval(body,cloth,s*.254,1.397,-.013,.118,.131,.139);
 let elbow=[s*.337,1.158,s>0?.102:.17],wrist=s>0?[.076,1.318,.309]:[.04,1.354,.594];
 rod(body,cloth,[s*.255,1.412,0],elbow,.105,.081);oval(body,mt,...elbow,.09,.087,.099);
 rod(body,cloth,elbow,wrist,.088,.062);oval(body,mt,...wrist,.071,.082,.076);
 rod(body,trim,[s*.287,1.347,.032],[s*.305,1.282,.061],.108,.104);
 if(heavy){bevel(body,vest,.313*s,1.438,0,.148,.174,.277,.041).rotation.z=s*.2;bevel(body,trim,.383*s,1.454,0,.017,.056,.216)}
 bevel(body,dull,s*.228,1.005,.021,.109,.147,.18,.017)
 }
 rod(body,mt,[0,1.43,0],[0,1.63,0],.126);oval(body,mt,0,1.642,.028,.151,.197,.145);
 oval(body,boss?0x7e2f26:cloth,0,1.768,.004,.183,.14,.185);oval(body,mt,0,1.743,.04,.195,.04,.197);
 bevel(body,mt,0,1.674,.149,.291,.098,.096,.036);
 for(let s of [-1,1]){oval(body,boss?litRed:hot,s*.067,1.67,.191,.061,.031,.018);bevel(body,mt,.165*s,1.651,.017,.063,.152,.115,.025);bevel(body,dull,.18*s,1.655,.015,.048,.112,.08,.019)}
 bevel(body,dull,0,1.566,.149,.149,.102,.069,.021);for(let j=-1;j<=1;j++)bevel(body,blackout,j*.035,1.564,.187,.018,.062,.01);
 bevel(body,mt,0,1.808,.169,.076,.092,.053);if(boss){for(let j of [-1,1])rod(body,mt,[.07*j,1.867,.054],[.07*j,1.895,.225],.04);bevel(body,trim,0,1.812,.198,.093,.025,.009)}
 rod(body,mt,[-.158,1.414,-.244],[-.18,1.784,-.295],.008);
 bevel(body,mt,.071,1.416,.354,.106,.129,.535,.014);bevel(body,dull,.071,1.44,.624,.092,.078,.258);
 rod(body,blackout,[.071,1.438,.71],[.071,1.438,.98],.024);rod(body,mt,[.071,1.438,.874],[.071,1.438,1.018],.035);
 bevel(body,mt,.071,1.491,.329,.071,.071,.165);bevel(body,mt,.069,1.29,.436,.068,.194,.11).rotation.x=.22;
 weld(body,'body'+cloth,true);let f=oval(torso,amber,.071,.526,1.072,.064,.064,.15);f.visible=false;
 return {p,x,z,legs,torso,f,hp:heavy?128:90,base:heavy?128:90,cd:1.1+rand(),hit:0,alert:0,phase:i*2.1,home:x,baseZ:z,dead:0,flash:0,pace:0,search:0,face:i*1.47,route:[],nav:0}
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

