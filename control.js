function resetMotor(g){Object.assign(g,{running:0,jumpOffset:0,swayX:0,swayY:0,height:0,crouch:0})}
function eyeY(g){return 1.63+g.height-g.crouch*.68}


let gridNav;
function initTravel(g){
 Object.assign(g,{crouched:false,standing:true,vy:0,vx:0,vz:0,land:0,soundT:0,shotQueued:0,breath:0,wasRunning:false,sprintLock:0});
 if(!gridNav){gridNav=new Uint8Array(81*81);for(let z=-39;z<=39;z++)for(let x=-39;x<=39;x++)gridNav[(z+40)*81+x+40]=allowed(x,z,.43)?1:0}
}
function jump(){
 let g=game;if(!g.standing||g.stamina<13||g.action?.kind==='use')return;
 g.vy=7.25;g.standing=false;g.crouched=false;g.stamina-=13;g.land=0;tone(135,.16,.08,63)
}
function duck(){let g=game;g.crouched=!g.crouched;g.running=0;document.querySelector('[data-act="duck"]').classList.toggle('latched',g.crouched)}
function occupied(x,z,h,r){
 if(Math.abs(x)>39.55||Math.abs(z)>39.55)return true;
 for(let w of wallList){if(h>=w.h-.001)continue;let dx=Math.max(0,Math.abs(x-w.x)-w.w),dz=Math.max(0,Math.abs(z-w.z)-w.d);if(dx*dx+dz*dz<r*r)return true}
 return false
}
function travel(g,dt){
 if(touch)mobileMotor(g,dt);
 let a=(keys.KeyD?1:0)-(keys.KeyA?1:0)+joy[0],b=(keys.KeyW?1:0)-(keys.KeyS?1:0)-joy[1],len=Math.hypot(a,b);
 let sprint=(keys.ShiftLeft||keys.ShiftRight||g.sprintPush||g.runLocked)&&!g.tired&&g.stamina>0&&len>.32&&!ads&&!fire&&!g.action&&!g.crouched;
 g.sprinting=!!sprint;g.yaw+=((keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0))*dt*(ads?.94:2.02);
 g.pitch=clamp(g.pitch+((keys.ArrowUp?1:0)-(keys.ArrowDown?1:0))*dt*(ads?.69:1.35),-1.35,1.35);
 let damp=Math.exp(-dt*14);g.crouch+=(Number(g.crouched)-g.crouch)*(1-damp);g.running+=(Number(!!sprint)-g.running)*(1-damp);
 g.swayX*=damp;g.swayY*=damp;g.land*=Math.exp(-dt*12);g.jumpOffset=g.land+.007*g.vy;
 let speed=g.speed*(g.crouched?2.22:sprint?7.8:ads?2.54:4.85)*(g.action?.kind==='med'?.6:1);
 let f=speed/Math.max(len,1),dx=f*(b*Math.sin(g.yaw)+a*Math.cos(g.yaw)),dz=f*(a*Math.sin(g.yaw)-b*Math.cos(g.yaw));
 // Carry ground velocity through a thumb turn in the player's frame of reference.
 if(touch){
  const angle=wrap(g.yaw-(g.moveYaw??g.yaw));g.moveYaw=g.yaw;
  if(g.standing&&len>.06&&Math.abs(angle)>.00001){
   const co=Math.cos(angle*.87),si=Math.sin(angle*.87),vx=g.vx;
   g.vx=co*vx-si*g.vz;g.vz=si*vx+co*g.vz
  }
 }
 let brake=dx*g.vx+dz*g.vz<0;let follow=1-Math.exp(-dt*(g.standing?(touch?(len?(brake?56:36):58):(len?22:30)):10));g.vx+=(dx-g.vx)*follow;g.vz+=(dz-g.vz)*follow;
 let oldX=g.x,oldZ=g.z;
 for(let n=Math.max(1,Math.ceil(dt/.015)),i=0;i<n;i++){
 let t=dt/n,old=g.height;g.vy-=18*t;g.height+=g.vy*t;
 let floor=0;
 for(let w of wallList){if(w.h>old+.001)continue;let dx=Math.max(0,Math.abs(g.x-w.x)-w.w),dz=Math.max(0,Math.abs(g.z-w.z)-w.d);if(dx*dx+dz*dz<.34*.34)floor=Math.max(floor,w.h)}
 if(g.height<=floor){if(!g.standing&&g.vy<-2.6){g.land=.056;tone(190,.22,.21,0,0,true)}g.standing=true;g.vy=0;g.height=floor}else g.standing=false;
 if(!occupied(g.x+g.vx*t,g.z,g.height,.34))g.x+=g.vx*t;else g.vx=0;
 if(!occupied(g.x,g.z+g.vz*t,g.height,.34))g.z+=g.vz*t;else g.vz=0
 }
 let distance=Math.hypot(g.x-oldX,g.z-oldZ);g.walk=g.standing?Math.min(distance/Math.max(.0001,dt*4.6),1):0;
 g.stamina=clamp(g.stamina+dt*(sprint&&distance>.001?-14:g.standing?10:0),0,100);if(g.stamina<=1)g.tired=true;if(g.stamina>=24)g.tired=false;
 if(distance&&g.standing){let old=g.bob;g.bob+=distance*2.83;if(Math.floor(old/pi)!==Math.floor(g.bob/pi)){tone(370,.13,g.crouched?.052:sprint?.21:.123,0,0,true);if(sprint)g.soundT=Math.max(g.soundT,.24)}}
}
// Local perception and navigation. Only a visible target updates an exact track.
const navIndex=(x,z)=>(Math.round(z)+40)*81+Math.round(x)+40;
const navCell=v=>({x:v%81-40,z:Math.floor(v/81)-40});
const navParent=new Int16Array(6561),navQueue=new Int16Array(6561);
function closestFloor(p,r=5,taken){
 const free=(u,v)=>gridNav[navIndex(u,v)]&&(!taken||taken.every(o=>Math.hypot(o.x-u,o.z-v)>=1.2));
 let x=Math.round(clamp(p.x,-39,39)),z=Math.round(clamp(p.z,-39,39));
 if(free(x,z))return {x,z};
 let best=null,d=1e5;
 for(let u=Math.max(-39,x-r);u<=Math.min(39,x+r);u++)for(let v=Math.max(-39,z-r);v<=Math.min(39,z+r);v++){
  let w=(u-p.x)**2+(v-p.z)**2;if(w<d&&free(u,v)){d=w;best={x:u,z:v}}
 }
 return best
}
function walkLine(a,b){
 const dx=b.x-a.x,dz=b.z-a.z;
 for(const w of wallList){
  const rx=w.w+.365,rz=w.d+.365;
  if(Math.max(a.x,b.x)<w.x-rx||Math.min(a.x,b.x)>w.x+rx||Math.max(a.z,b.z)<w.z-rz||Math.min(a.z,b.z)>w.z+rz)continue;
  let ax=(w.x-rx-a.x)/(dx||1e-9),bx=(w.x+rx-a.x)/(dx||1e-9),az=(w.z-rz-a.z)/(dz||1e-9),bz=(w.z+rz-a.z)/(dz||1e-9);
  if(Math.max(0,Math.min(ax,bx),Math.min(az,bz))<=Math.min(1,Math.max(ax,bx),Math.max(az,bz)))return false
 }
 return true
}
function pathTo(e,target){
 if(!target)return [];
 const goal=allowed(target.x,target.z,.38)?{x:target.x,z:target.z}:closestFloor(target);
 if(!goal)return [];if(walkLine(e,goal))return [goal];
 let from=closestFloor(e),to=closestFloor(goal);if(!from||!to)return [];
 let start=navIndex(from.x,from.z),end=navIndex(to.x,to.z),head=0,tail=1;
 navParent.fill(0);navParent[start]=-1;navQueue[0]=start;
 while(head<tail){
  let v=navQueue[head++];if(v===end)break;
  for(let d of [-81,1,81,-1]){let w=v+d;if(!navParent[w]&&gridNav[w]){navParent[w]=v;navQueue[tail++]=w}}
 }
 if(!navParent[end])return [];
 const rev=[];for(let v=end;v!==start;v=navParent[v])rev.push(navCell(v));
 rev.push(from);rev.reverse();if(walkLine(to,goal))rev.push(goal);
 let out=[],anchor=e;
 for(let i=0;i<rev.length;){let j=i;while(j+1<rev.length&&walkLine(anchor,rev[j+1]))j++;anchor=rev[j];out.push(anchor);i=j+1}
 return out
}
function rayOpen(a,ay,b,by){
 let d=dist(a,b)||.001;
 return wallRay(a.x,ay,a.z,(b.x-a.x)/d,(by-ay)/d,(b.z-a.z)/d,d)>=d-.015
}
function enemyEye(e){return (e.boss?1.78:1.665)-.34*e.stance}
function canSeePlayer(e,g){return rayOpen(e,enemyEye(e),g,eyeY(g)-.08)}
function deploySquad(g){
 g.shelters=[];let taken=[];
 for(const w of wallList){
  for(let axis of ['x','z'])for(let s of [-1,1])for(let side of [-1,1]){
   const k=axis==='x'?'z':'x',span=axis==='x'?w.d:w.w,depth=axis==='x'?w.w:w.d;
   let hide={[axis]:w[axis]+s*(depth+.66),[k]:w[k]+side*Math.max(0,span-.69)};
   let peek={...hide,[k]:w[k]+side*(span+.72)};
   if(!allowed(hide.x,hide.z,.41)||!allowed(peek.x,peek.z,.41)||!walkLine(hide,peek))continue;
   g.shelters.push({hide,peek,low:w.h<1.46})
  }
 }
 for(const [i,e] of g.guards.entries()){
  const home=closestFloor(e,9,taken);
  if(home&&(!allowed(e.x,e.z,.4)||taken.some(o=>dist(e,o)<1.2))){e.x=home.x;e.z=home.z}
  taken.push(e);
  Object.assign(e,{home:e.x,baseZ:e.z,role:e.boss?'captain':e.heavy?'anchor':['scout','wing','rifle'][i%3],side:i%2?-1:1,
   task:'patrol',seen:0,radio:0,burst:0,shots:0,mag:e.boss?15:e.heavy?12:9,reloadT:0,reloadDuration:e.boss?1.55:2.05,
   rethink:.06*(i%6),scan:rand()*.1,hasSight:false,wait:0,stuck:0,pressure:0,hold:0,coverCD:0,searchLeft:0,patrolStep:rand()*tau,contact:0});
  e.p.rotation.y=pi-e.face;poseRanger(e,0,0)
 }
}
function routeOrder(e,task,pt,period){
 const target=pt&&{x:pt.x,z:pt.z};
 if(task!==e.task||!target||!e.target||dist(target,e.target)>.7||e.stuck>.48||(!e.route?.length&&dist(e,target)>.4)){
  e.target=target;e.route=target?pathTo(e,target):[];e.stuck=0
 }
 e.task=task;e.rethink=period
}
function selectCover(e,track,g){
 let score=1e5,best=null;
 for(const c of g.shelters){
  const d=dist(c.hide,e);if(d>9.5||dist(c.hide,track)<3.6||g.guards.some(o=>o!==e&&o.hp>0&&o.cover&&dist(o.cover.hide,c.hide)<1.9))continue;
  let cost=d+Math.abs(dist(c.peek,track)-(e.heavy?16:10))*.24+(walkLine(e,c.hide)?0:4);
  if(cost>=score||rayOpen(c.hide,c.low?.97:1.59,track,track.y)||!rayOpen(c.peek,1.48,track,track.y))continue;
  best=c;score=cost
 }
 return best
}
function contactReport(e,g){
 const ally=g.guards.filter(o=>o!==e&&o.hp>0&&dist(e,o)<(e.boss?21:14)&&o.alert<1).sort((a,b)=>dist(a,e)-dist(b,e))[0];
 if(!ally)return;
 ally.last={...e.last};ally.alert=5.2;ally.rethink=.22+rand()*.4;ally.radio=3.4;ally.support=true;ally.searchLeft=2;
 ally.cd=Math.max(ally.cd,.57)
}
function observe(e,g){
 const d=dist(e,g),facing=Math.abs(wrap(bearing(e,g)-e.face)),mode=lan.live()?1:pref.mode;
 const awake=g.t>5.5||g.z<29||g.soundT>.26||e.wasHit;
 const range=[18,24,30][mode]*(e.boss?1.12:1)*(g.crouched&&!e.alert?.66:1);
 const sight=awake&&d<range&&(facing<(e.alert?1.48:1.13)||d<2)&&canSeePlayer(e,g);
 const pulse=g.noisePulse;
 if(sight){
  if(!e.hasSight){e.cd=Math.max(e.cd,(e.seen>0?.24:[.77,.54,.39][mode])*(e.boss?.76:1));e.rethink=Math.min(e.rethink,.12)}
  e.last={x:g.x,z:g.z,y:eyeY(g)-.12};e.alert=6.7;e.seen=1.7;e.searchLeft=2;e.support=false;
  if(e.radio<=0){contactReport(e,g);e.radio=6.2}
 }else if(awake){
  const shot=pulse&&pulse!==e.heard&&g.t-pulse.at<.36&&dist(e,pulse)<(rayOpen(e,1.4,pulse,1.42)?19:11);
  const step=g.soundT>0&&g.running>.45&&d<6.8&&(!e.footAt||g.t-e.footAt>.8);
  if(shot||step||e.wasHit){
   const sound=shot?pulse:g;e.heard=pulse;e.footAt=g.t;
   if(e.seen<.85){e.last={x:sound.x+(rand()-.5)*2.7,z:sound.z+(rand()-.5)*2.7,y:1.46};e.searchLeft=2;e.rethink=0}
   e.alert=Math.max(e.alert,4.3)
  }
 }
 if(e.wasHit){e.pressure=2;e.coverCD=0;e.rethink=0;e.wasHit=false}
 if(!sight&&e.hasSight){e.rethink=Math.min(e.rethink,.26);e.burst=0}
 e.hasSight=sight;
 if(sight)e.contact=Math.min(1.3,e.contact+.12);else e.contact=Math.max(0,e.contact-.18)
}
function patrolGoal(e){
 for(let j=0;j<8;j++){
  e.patrolStep+=1.4+rand()*1.85;
  const r=e.boss?3.8:4+rand()*5,t=closestFloor({x:e.home+Math.sin(e.patrolStep)*r,z:e.baseZ+Math.cos(e.patrolStep)*r},2);
  if(t&&dist(e,t)>2&&dist(e,t)<16)return t
 }
 return {x:e.home,z:e.baseZ}
}
function planGuard(e,g){
 const t=e.last;
 if(!e.alert||!t){
  e.cover=null;e.support=false;e.last=null;
  if(e.task!=='patrol'||!e.target||e.stuck>.48||(!e.route.length&&e.wait<=0)){
   routeOrder(e,'patrol',patrolGoal(e),.65);e.wait=.7+rand()*1.2
  }else e.rethink=.38;
  return
 }
 let d=dist(e,t),threat=e.pressure>0||e.reloadT>0||e.hp<e.base*.41;
 if(e.cover&&(!e.route.length&&dist(e,e.cover.hide)>4||dist(e.cover.hide,t)<3.1||e.stuck>.53||e.coverUntil<g.t)){e.cover=null;e.coverCD=1.4}
 if(!e.cover&&e.coverCD<=0&&d>4.5&&e.seen>0&&(threat||e.role==='anchor'||e.boss||e.contact>.46&&e.role!=='wing')){
  e.cover=selectCover(e,t,g);e.coverCD=1.2;
  if(e.cover){e.hold=.43+rand()*.44;e.coverUntil=g.t+5.6;e.hideNext=true}
 }
 if(e.cover){
  let c=e.cover;
  if(e.reloadT>0||e.pressure>1.52)e.hideNext=true;
  if(e.hideNext){
   if(dist(e,c.hide)<.32&&e.hold<=0&&e.reloadT<=0){e.hideNext=false;e.exposure=1.16+rand()*.83}
   else return routeOrder(e,'cover',c.hide,.18)
  }
  if(e.exposure<=0&&dist(e,c.peek)<.4){e.hideNext=true;e.hold=.46+rand()*.48;return routeOrder(e,'cover',c.hide,.15)}
  return routeOrder(e,'peek',c.peek,.22)
 }
 if((e.support||e.role==='wing')&&d>5.5&&(e.hasSight||e.support||e.seen>.65)&&e.flankUntil!==-1){
  if(e.task!=='flank'||!e.target){
   const a=bearing(t,e)+e.side*(.69+rand()*.35),r=clamp(d*.79,5.8,12);
   let dest=closestFloor({x:t.x+Math.sin(a)*r,z:t.z-Math.cos(a)*r},3);
   if(dest&&dist(e,dest)<16){e.flankUntil=g.t+4.3;return routeOrder(e,'flank',dest,.35)}
  }else if(e.route.length&&e.flankUntil>g.t&&e.stuck<.5){e.rethink=.3;return}
  e.flankUntil=-1;e.support=false
 }
 if(!e.hasSight){
  if(e.task==='search'&&e.route.length&&e.stuck<.45){e.rethink=.42;return}
  if(dist(e,t)>1.35&&e.task!=='search')return routeOrder(e,'investigate',t,.4);
  if(e.searchLeft>0){
   e.searchLeft--;const angle=e.face+e.side*(e.searchLeft?1.24:-1.55);
   const scan=closestFloor({x:t.x+Math.sin(angle)*3.55,z:t.z-Math.cos(angle)*3.55},3);
   return routeOrder(e,'search',scan,.51)
  }
  return routeOrder(e,'watch',null,.55)
 }
 if(d>13+(e.heavy?4:0)&&!threat)return routeOrder(e,'advance',t,.46);
 if(e.task==='shift'&&e.route.length&&e.stuck<.48){e.rethink=.23;return}
 const a=bearing(e,t);e.side*=-1;
 const lateral=(1.4+rand()*2)*e.side,forward=d<4?-2.7:threat?-1.5:0;
 const dest=closestFloor({x:e.x+Math.cos(a)*lateral+Math.sin(a)*forward,z:e.z+Math.sin(a)*lateral-Math.cos(a)*forward},2);
 routeOrder(e,'shift',dest,.8+rand()*.55)
}
function guardAttack(e,g,d){
 if(!e.hasSight||e.reloadT>0||e.cd>0||e.aimPose<.68||e.task==='cover'||Math.abs(wrap(bearing(e,g)-e.face))>.16)return;
 const y=(1.48-.32*e.stance)*(e.boss?1.07:1),ty=eyeY(g)-.17;
 if(!rayOpen(e,y,g,ty)||!canSeePlayer(e,g))return;
 const dx=(g.x-e.x)/d,dz=(g.z-e.z)/d;
 for(let o of g.guards)if(o!==e&&o.hp>0){const x=o.x-e.x,z=o.z-e.z,l=x*dx+z*dz;if(l>0&&l<d&&Math.abs(z*dx-x*dz)<.39){e.cd=.15;return}}
 const mode=lan.live()?1:pref.mode;
 if(!e.burst)e.burst=(e.boss?3:2)+(rand()<.25?1:0);
 e.burst--;e.shots++;e.flash=.075;e.cd=e.burst?.15+rand()*.072:([1.93,1.34,1.07][mode]+rand()*.55)*(e.boss?.78:1);
 if(e.shots>=e.mag){e.reloadT=e.reloadDuration;e.shots=0;e.burst=0;e.cd=.32;e.rethink=0;e.coverCD=0}
 const accuracy=clamp([.52,.67,.76][mode]+e.contact*.09-d*.017-g.running*.17-g.walk*.085-g.crouch*.085-(e.runSpeed||0)*.095+(e.boss?.05:0),.09,.8);
 const hit=rand()<accuracy,off=hit?0:(rand()<.5?-1:1)*(.7+rand()*.85);
 let tx=g.x+dz*off,tz=g.z-dx*off,fy=ty+(hit?0:rand()*.8-.4);
 const span=Math.hypot(tx-e.x,tz-e.z),stop=wallRay(e.x,y,e.z,(tx-e.x)/span,(fy-y)/span,(tz-e.z)/span,span);
 const p=stop/span;tracer([e.x+dx*Math.min(d*.42,.84),y,e.z+dz*Math.min(d*.42,.84)],[e.x+(tx-e.x)*p,y+(fy-y)*p,e.z+(tz-e.z)*p],hot);bang(false);
 if(hit&&p>.999){
  const damage=[4,6,8][mode]+(e.boss?2:0),soak=Math.min(damage,g.armor);
  if(lan.live())return lan.hurt(g,e,damage);
  g.armor-=soak;g.hp=Math.max(0,g.hp-damage+soak);g.hurt=.52;g.from=bearing(g,e);tone(125,.28,.25,42);
  if(!g.hp)end(false,e.boss?'被港督击败':'在交火中阵亡')
 }
}
function updateEnemy(e,dt,g=game){
 if(e.hp<=0){
  e.dead+=dt;e.p.rotation.x=-Math.min(1.55,e.dead*4.7);e.p.position.y=Math.min(.19,e.dead*.59);e.f.visible=false;
  if(e.dead>7)e.shade.visible=e.p.visible=false;return
 }
 for(const k of ['hit','flash','alert','seen','radio','pressure','coverCD','cd','scan','rethink','reloadT'])e[k]=Math.max(0,e[k]-dt);
 if(!e.alert)e.flankUntil=0;
 if(!e.scan||e.wasHit){e.scan=.095+rand()*.045;observe(e,g)}
 if(!e.rethink)planGuard(e,g);
 if(!e.route.length)e.wait-=dt;
 const atCover=e.task==='cover'&&e.cover&&dist(e,e.cover.hide)<.4;
 if(atCover)e.hold-=dt;
 if(e.task==='peek'&&e.cover&&dist(e,e.cover.peek)<.4)e.exposure-=dt;
 while(e.route.length&&dist(e,e.route[0])<.23)e.route.shift();
 const goal=e.route[0],look=e.alert&&e.last&&(e.hasSight||!goal||['peek','cover','shift'].includes(e.task))?e.last:goal;
 const dir=e.task==='watch'&&!e.hasSight?e.face+dt*1.32*e.side:look?bearing(e,look):e.face+dt*.8;
 const turn=e.alert?(e.boss?5.7:4.8):2.6;
 e.face=wrap(e.face+clamp(wrap(dir-e.face),-dt*turn,dt*turn));
 let vx=0,vz=0;
 if(goal){
  let d=dist(e,goal)||.01,speed=(e.task==='patrol'?1.06:e.task==='shift'?1.75:e.task==='cover'||e.task==='flank'?3.45:2.52)*(e.heavy?.87:1)*(e.boss?1.13:1);
  vx=(goal.x-e.x)/d*speed;vz=(goal.z-e.z)/d*speed
 }
 for(const o of g.guards)if(o!==e&&o.hp>0){
  const gap=dist(o,e);if(gap<1.1&&gap>.001){const m=(1.1-gap)*4/gap;vx+=(e.x-o.x)*m;vz+=(e.z-o.z)*m}
 }
 const oldX=e.x,oldZ=e.z;move(e,vx*dt,vz*dt,.34);
 const step=Math.hypot(oldX-e.x,oldZ-e.z);e.stuck=goal&&step<.2*dt?e.stuck+dt:0;
 if(e.stuck>.49)e.rethink=0;
 if(e.stuck> .46&&e.task==='patrol')e.route=[];
 const run=e.runSpeed=clamp(step/(dt*2.6),0,1);e.pace+=step*4.9;
 e.p.rotation.y=pi-e.face;
 e.stance+=((atCover||e.reloadT>0&&run<.1?1:0)-e.stance)*(1-Math.exp(-dt*9));
 e.aimPose+=((e.alert&&e.task!=='cover'&&!e.reloadT?1:0)-e.aimPose)*(1-Math.exp(-dt*8));
 e.aimPitch=e.last?clamp(Math.atan2(enemyEye(e)-e.last.y-.17,dist(e,e.last)),-.46,.42):0;
 guardAttack(e,g,Math.max(.1,dist(e,g)));
 if(touch){e.poseDelta=(e.poseDelta||0)+dt}
 else poseRanger(e,run,dt)
}

function abortAction(g){if(g.action){g.action=null;tone(205,.1,.08,100)}}
function interruptForFire(g){if(g.action&&(g.action.kind!=='reload'||g.ammo>0))abortAction(g)}
function pressFire(){if(!lan.canAct())return;
 let g=game;if(state!=='playing')return;
 interruptForFire(g);
 g.shotQueued=touch?(g.cd>0&&g.cd<.075?g.cd+.024:0):.14;fire=true;shoot()
}
function tilt(dx,dy,scale){
 let g=game;if(!isFinite(dx+dy)||Math.abs(dx)>screenW*.67||Math.abs(dy)>screenH*.67)return;
 let zoom=(pref.adsSens??60)/100*(lan.gun()===2?.63:1),f=.000045*pref.sens*scale*(1-g.aim*(1-zoom));
 g.yaw=wrap(g.yaw+dx*f);g.pitch=clamp(g.pitch-dy*f,-1.35,1.35);
 g.swayX=clamp(g.swayX-dx*.00016,-.016,.016);g.swayY=clamp(g.swayY+dy*.0001,-.011,.011)
}
function extraHUD(c,g,x,y,w,h,txt,rect,line,small){
 if(g.aim>.8&&lan.gun()===2&&!g.action){
 let radius=h*.102;c.save();c.globalAlpha=clamp((g.aim-.8)*5,0,1);
 let shade=c.createRadialGradient(x,y,radius*1.1,x,y,h*.62);
 shade.addColorStop(0,'#050a1000');shade.addColorStop(.4,'#0205087d');shade.addColorStop(1,'#010308d9');rect(0,0,w,h,shade);
 for(let s of [-1,1]){line(x+6*s,y,x+s*radius,y,'#101316',1.4);line(x,y+s*6,x,y+s*radius*.72,'#101316',1.3);for(let i=1;i<=4;i++){let offset=i*radius*.155;line(x+s*offset,y-3,x+s*offset,y+3,'#111820',1);line(x-3,y+s*offset,x+3,y+s*offset,'#111820',1)}}
 c.restore()
 }
 if(g.crouched||!g.standing||g.running>.5){let label=g.crouched?'蹲伏':!g.standing?'腾空':'冲刺';txt(label,small?128:231,h-(small?23:49),13,g.crouched?'#85d4ff':white)}
 if(g.action&&!touch&&!small)txt('F 取消',x,y+h*.18+36,13,'#d0dee8','center');
 if(g.vault.open||!g.loot.length||small)return;
 if(g.job[2](g)&&g.exit===0)txt('悬赏已达成 · 等待撤离',x,y+h*.37,15,green,'center')
}
function updateTouch(){drawThumbs()}
// Reduce sensitivity inside a small visible target, never move the camera on the player's behalf.
function thumbAssist(g,dt){
 let desired=1;
 if(!pref.noAssist&&(ads||fire)&&!g.action){
  let best=1;
  for(const e of g.guards){
   if(e.hp<=0)continue;
   const d=dist(e,g);if(d>40||d<1)continue;
   const span=clamp(.48/d+.014,.023,.102),x=wrap(bearing(g,e)-g.yaw)/span;
   if(Math.abs(x)>=1)continue;
   const y=(Math.atan2((1.27-.32*(e.stance||0))*(e.boss?1.07:1)-eyeY(g),d)-g.pitch)/(span*1.48);
   const q=x*x+y*y;if(q>=best||!canSeePlayer(e,g))continue;
   best=q
  }
  // Ease in at the silhouette edge. Strafing targets need less braking.
  const proximity=(1-best)*(1-best)*(1+2*best);
  desired=1-proximity*(ads?.20:.21)*(1-.32*Math.min(1,g.walk))
 }
 g.aimSlow=((g.aimSlow??1)-desired)*Math.exp(-dt*(desired>(g.aimSlow??1)?44:24))+desired
}
// Zoom interpolation follows the perspective projection at the centre of the screen.
function scopeBlend(g){
 const z=g.aim;
 if(pref.zoomTiming==='instant')return ads&&!g.action?1:0;
 if(pref.zoomTiming==='late'){
  const a=clamp((z-.68)/.32,0,1);return a*a*(3-2*a)
 }
 if(z<=0||z>=1)return z;
 const wide=Math.tan(75*pi/360),tight=Math.tan(g.gun.zoom*pi/360);
 return (wide-Math.tan((75+(g.gun.zoom-75)*z)*pi/360))/(wide-tight)
}
function adjustView(g,yaw,pitch){
 g.yaw=wrap(g.yaw+yaw);g.pitch=clamp(g.pitch+pitch,-1.35,1.35);
 // During a burst, let downward input counter the retained climb. Cancelling
 // all spring return here would silently cancel small thumb and gyro corrections.
 if(pitch<0)g.breath=Math.max(0,g.breath+pitch*(fire?.12:1))
}
function mobileReturn(g,dt){
 // Integrate the impulse and spring together so extra simulation steps do not
 // change the position reached between successive shots.
 const r=Math.exp(-dt*10.5),p=g.pendingPitch||0,y=g.pendingYaw||0;
 let next=g.breath*r,delta=next-g.breath;
 if(p||y){
  const impulse=62,tail=Math.exp(-dt*impulse);
  const returned=p*.78*impulse*(r-tail)/(impulse-10.5);
  next+=returned;delta+=p*.22*(1-tail)+returned;
  g.yaw=wrap(g.yaw+y*(1-tail));
  g.pendingPitch=p*tail;g.pendingYaw=y*tail;
  if(Math.abs(g.pendingPitch)+Math.abs(g.pendingYaw)<.0000001)g.pendingPitch=g.pendingYaw=0
 }
 const requested=g.pitch+delta;
 g.pitch=clamp(requested,-1.35,1.35);
 g.breath=Math.max(0,next-Math.max(0,requested-g.pitch))
}
function thumbKick(g,kick){
 const series=g.t-(g.lastShotTime??-3)<.235?(g.recoilBurst||0)+1:1;
 g.lastShotTime=g.t;g.recoilBurst=series;
 const climb=kick*(.72+Math.min(5,series-1)*.043);
 const immediate=climb*(.29-.09*g.aim),room=1.35-g.pitch;
 const applied=Math.min(immediate,room);
 g.pitch+=applied;g.breath+=applied*.78;
 g.pendingPitch=(g.pendingPitch||0)+climb-immediate;
 const drift=[-.08,.15,.22,.1,-.15,-.21,-.12,.09][(series-1)%8];
 g.pendingYaw=(g.pendingYaw||0)+kick*drift*(1-.38*g.aim);
 g.recoil=Math.min(1.15,g.recoil+.75)
}
