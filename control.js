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
 let a=(keys.KeyD?1:0)-(keys.KeyA?1:0)+joy[0],b=(keys.KeyW?1:0)-(keys.KeyS?1:0)-joy[1],len=Math.hypot(a,b);
 let sprint=(keys.ShiftLeft||keys.ShiftRight||Math.hypot(...joy)>.93)&&!g.tired&&g.stamina>0&&len>.32&&!ads&&!fire&&!g.action&&!g.crouched;
 g.yaw+=((keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0))*dt*(ads?.94:2.02);
 g.pitch=clamp(g.pitch+((keys.ArrowUp?1:0)-(keys.ArrowDown?1:0))*dt*(ads?.69:1.35),-1.35,1.35);
 let damp=Math.exp(-dt*14);g.crouch+=(Number(g.crouched)-g.crouch)*(1-damp);g.running+=(Number(!!sprint)-g.running)*(1-damp);
 g.swayX*=damp;g.swayY*=damp;g.land*=Math.exp(-dt*12);g.jumpOffset=g.land+.007*g.vy;
 let speed=g.speed*(g.crouched?2.22:sprint?7.8:ads?2.54:4.85)*(g.action?.kind==='med'?.6:1);
 let f=speed/Math.max(len,1),dx=f*(b*Math.sin(g.yaw)+a*Math.cos(g.yaw)),dz=f*(a*Math.sin(g.yaw)-b*Math.cos(g.yaw));
 let follow=1-Math.exp(-dt*(g.standing?(len?22:30):10));g.vx+=(dx-g.vx)*follow;g.vz+=(dz-g.vz)*follow;
 let oldX=g.x,oldZ=g.z;
 for(let n=Math.max(1,Math.ceil(dt/.015)),i=0;i<n;i++){
 let t=dt/n,old=g.height;g.vy-=18*t;g.height+=g.vy*t;
 let floor=0;
 for(let w of wallList){if(w.h>old+.001||w.h>1.5)continue;let dx=Math.max(0,Math.abs(g.x-w.x)-w.w),dz=Math.max(0,Math.abs(g.z-w.z)-w.d);if(dx*dx+dz*dz<.34*.34)floor=Math.max(floor,w.h)}
 if(g.height<=floor){if(!g.standing&&g.vy<-2.6){g.land=.056;tone(190,.22,.21,0,0,true)}g.standing=true;g.vy=0;g.height=floor}else g.standing=false;
 if(!occupied(g.x+g.vx*t,g.z,g.height,.34))g.x+=g.vx*t;else g.vx=0;
 if(!occupied(g.x,g.z+g.vz*t,g.height,.34))g.z+=g.vz*t;else g.vz=0
 }
 let distance=Math.hypot(g.x-oldX,g.z-oldZ);g.walk=g.standing?Math.min(distance/Math.max(.0001,dt*4.6),1):0;
 g.stamina=clamp(g.stamina+dt*(sprint&&distance>.001?-14:g.standing?10:0),0,100);if(g.stamina<=1)g.tired=true;if(g.stamina>=24)g.tired=false;
 if(distance&&g.standing){let old=g.bob;g.bob+=distance*2.83;if(Math.floor(old/pi)!==Math.floor(g.bob/pi)){tone(370,.13,g.crouched?.052:sprint?.21:.123,0,0,true);if(sprint)g.soundT=Math.max(g.soundT,.24)}}
}
function canSeePlayer(e,g){
 let d=dist(e,g)||.001,y=e.boss?1.64:1.51;
 return wallRay(e.x,y,e.z,(g.x-e.x)/d,(eyeY(g)-.06-y)/d,(g.z-e.z)/d,d)>=d-.01
}
function pathTo(e,target){
 const side=81,at=(x,z)=>(Math.round(z)+40)*side+Math.round(x)+40;
 let start=at(e.x,e.z),end=at(target.x,target.z),parent=new Int16Array(6561),queue=new Int16Array(6561),front=0,back=1;queue[0]=start;parent[start]=-1;let best=start,cost=1e8;
 while(front<back){
 let u=queue[front++],a=u%side-40,b=Math.floor(u/side)-40,d=(a-target.x)**2+(b-target.z)**2;if(d<cost){best=u;cost=d}if(u===end||cost<.55)break;
 for(let v of [u+1,u-1,u-side,u+side])if(gridNav[v]&&!parent[v]){parent[v]=u;queue[back++]=v}
 }
 let out=[];for(let u=best;u!==start&&u>0;u=parent[u])out.push({x:u%side-40,z:Math.floor(u/side)-40});return out.reverse()
}
function updateEnemy(e,dt){
 let g=game;if(e.hp<=0){e.dead+=dt;e.p.rotation.x=-Math.min(1.46,e.dead*4.7);e.p.position.y=Math.min(.175,e.dead*.6);e.torso.rotation.x=-Math.min(.14,e.dead);if(e.dead>10)e.shade.visible=e.p.visible=false;return}
 let d=dist(e,g),a=bearing(e,g),facing=Math.abs(wrap(e.face-a)),range=[19,25,31][pref.mode]*(g.crouched&&e.alert<=0?.68:1),ready=g.t>6||g.z<29||g.soundT>.26||e.hit>0;
 let sight=ready&&d<range&&(facing<1.27||e.alert>0||d<5||e.hit>0)&&canSeePlayer(e,g);
 let heard=ready&&g.soundT>0&&d<(g.soundT>.26?18:7.2);
 e.hit-=dt;e.flash-=dt;e.f.visible=e.flash>0;e.nav-=dt;e.alert=Math.max(0,e.alert-dt);
 if(sight||heard||e.hit>0){if(!e.alert)e.cd=Math.max(e.cd,e.boss?.72:1.04);e.alert=sight?4.65:3.1;e.last={x:g.x,z:g.z}}
 let vx=0,vz=0;
 if(sight){
 e.face=a;e.route=[];e.nav=0;
 let strafe=Math.sin(e.phase+g.t*1.61)*(e.boss?1.42:.9),speed=d>11?1.65:d<3.4?-1.15:0;
 vx=Math.sin(a)*speed+Math.cos(a)*strafe;vz=-Math.cos(a)*speed+Math.sin(a)*strafe;e.cd-=dt;
 if(e.cd<=0){
 e.cd=(.78+rand()*.49)*[1.49,1,.77][pref.mode]*(e.boss?.82:1);e.flash=.092;e.f.visible=true;bang(false);
 let chance=clamp(.93-d*.021-g.walk*.12-g.running*.13-g.crouch*.12-(g.standing?0:.09),.17,.89),hit=rand()<chance;
 let tx=g.x+(hit?0:(rand()>.5?1:-1)*.94),tz=g.z+(hit?0:(rand()-.5)*2);
 tracer([e.x+Math.sin(a)*.79,1.432,e.z-Math.cos(a)*.79],[tx,eyeY(g)-(hit?.24:.48),tz],hot);
 if(hit){let damage=[5,8,12][pref.mode]+(e.boss?5:0),soak=Math.min(g.armor,damage);g.armor-=soak;g.hp=Math.max(0,g.hp-damage+soak);g.hurt=.55;g.from=bearing(g,e);tone(124,.32,.3,40);if(g.hp<=0)end(false,e.boss?'被港督击败':'在交火中阵亡')}
 }
 }else if(e.alert&&e.last){
 e.cd=Math.max(.35,e.cd);
 if(e.nav<=0){e.route=pathTo(e,e.last);e.nav=.78+rand()*.26}
 while(e.route.length&&dist(e,e.route[0])<.23)e.route.shift();
 let goal=e.route[0]||e.last;if(dist(e,goal)>.25){e.face=bearing(e,goal);vx=Math.sin(e.face)*2.08;vz=-Math.cos(e.face)*2.08}else e.face+=dt*.78;
 }else{
 e.cd=Math.max(.85,e.cd);let tx=e.home+Math.sin(g.t*.52+e.phase)*3,tz=e.baseZ+Math.cos(g.t*.51+e.phase)*2;
 vx=clamp(tx-e.x,-.86,.86);vz=clamp(tz-e.z,-.86,.86);e.face=Math.atan2(vx,-vz)
 }
 for(let other of g.guards){if(other===e||other.hp<=0)continue;let gap=dist(other,e);if(gap>0&&gap<.92){vx+=(e.x-other.x)*(.92-gap)*3/gap;vz+=(e.z-other.z)*(.92-gap)*3/gap}}
 let px=e.x,pz=e.z;if(d>.85||!sight)move(e,vx*dt,vz*dt,.34);
 let step=Math.hypot(e.x-px,e.z-pz),run=Math.min(1,step/Math.max(.0001,dt*1.22));e.pace+=step*5.62;
 e.p.rotation.y+=wrap(pi-e.face-e.p.rotation.y)*(1-Math.exp(-dt*(sight?17:8)));
 e.p.position.set(e.x,0,e.z);e.shade.position.set(e.x,.021,e.z);
 e.torso.position.y=.91+Math.abs(Math.sin(e.pace))*.028*run;e.torso.rotation.x=.035+run*.05-Math.max(e.hit,0)*.39;
 e.legs.forEach((l,i)=>{let a=e.pace+i*pi;l.rotation.x=Math.sin(a)*.43*run-.065;l.shin.rotation.x=.13+Math.max(0,Math.cos(a))*.61*run})
}


function abortAction(g){if(g.action){g.action=null;tone(205,.1,.08,100)}}
function pressFire(){
 let g=game;if(state!=='playing')return;
 if(g.action&&(g.action.kind!=='reload'||g.ammo>0))abortAction(g);
 g.shotQueued=.14;fire=true;shoot()
}
function tilt(dx,dy,scale){
 let g=game;if(!isFinite(dx+dy)||Math.abs(dx)>screenW*.67||Math.abs(dy)>screenH*.67)return;
 let zoom=(pref.adsSens??60)/100*(pref.gun===2?.63:1),f=.000045*pref.sens*scale*(1-g.aim*(1-zoom));
 g.yaw=wrap(g.yaw+dx*f);g.pitch=clamp(g.pitch-dy*f,-1.35,1.35);
 g.swayX=clamp(g.swayX-dx*.00016,-.016,.016);g.swayY=clamp(g.swayY+dy*.0001,-.011,.011)
}
function extraHUD(c,g,x,y,w,h,txt,rect,line,small){
 if(g.aim>.8&&pref.gun===2&&!g.action){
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
function updateTouch(){
 let a=document.querySelector('[data-act="aim"]'),d=document.querySelector('[data-act="duck"]');
 a.classList.toggle('latched',ads);d.classList.toggle('latched',game.crouched);syncActionIcons()
}
