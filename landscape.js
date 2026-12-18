'use strict';
const desktopSymbol='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="2" y="3.5" width="20" height="14" rx="1.7"/><path d="M12 18v3m-5 0h10M2 14h20"/></svg>';
const phoneSymbol='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="1.5" y="5.5" width="21" height="13" rx="2.3"/><path d="M18.8 10v4"/></svg>';
const systemTouch=matchMedia('(pointer:coarse)');
let manualTurn=false,waitingTurn='',autoFull=false,turnTicket=0,orientationOwned=false;
const screenInfo={left:0,right:0,bottom:0,top:0};
function deviceSwitch(){
 return '<div class="deviceSwitch" role="group" aria-label="操作模式"><button data-device="pc" aria-pressed="'+(!touch)+'">'+desktopSymbol+'电脑键鼠</button><button data-device="mobile" aria-pressed="'+touch+'">'+phoneSymbol+'手机触控</button></div>'
}
function deviceUI(){
 $('devices').innerHTML=deviceSwitch();
 document.body.classList.toggle('mobileMode',touch);
 document.querySelectorAll('[data-device]').forEach(b=>b.setAttribute('aria-pressed',String(touch===(b.dataset.device==='mobile'))));
 $('touch').hidden=!touch;$('start').ariaLabel='开始行动 · '+(touch?'手机横屏':'电脑键鼠');
}
function useDevice(value,remember=true){
 clearInput();touch=value==='mobile';
 if(remember){pref.device=value;save()}
 if(!touch){manualTurn=false;releaseLandscape()}
 deviceUI();resize();
 if(state==='paused'){pauseMenu();if(touch)updateTouch()}
}
document.addEventListener('click',e=>{let b=e.target.closest('[data-device]');if(b)useDevice(b.dataset.device)});
systemTouch.addEventListener?.('change',()=>{if(state==='lobby'&&!pref.device)useDevice(systemTouch.matches?'mobile':'pc',false)});
// A touch page can receive both WebKit gesture events and Pointer Events.
// Keep taps and the inventory's single-finger scrolling native.
const passiveOff={passive:false,capture:true};
function blockGameGesture(e){
 if(touch && e.cancelable)e.preventDefault()
}
for(const kind of ['gesturestart','gesturechange','gestureend'])document.addEventListener(kind,blockGameGesture,passiveOff);
document.addEventListener('touchmove',e=>{
 if(e.touches.length>1||e.target.closest?.('#play,#turnScreen'))blockGameGesture(e)
},passiveOff);
document.addEventListener('touchend',e=>{
 if(e.target.closest?.('#view,#pad,[data-act]'))blockGameGesture(e)
},passiveOff);
$('play').addEventListener('dblclick',blockGameGesture,passiveOff);
const installedGame=()=>!!navigator.standalone||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches;
const fullNode=()=>document.fullscreenElement||document.webkitFullscreenElement;
const immersive=()=>!!fullNode()||installedGame();
let intentionalExit=false,useWindow=false,hadFull=false,screenFrame=0;
function syncFull(){
 const on=immersive();
 for(const el of [$('fieldFull'),$('full')]){
   el.hidden=installedGame()&&!fullNode();
   const label=on?'退出全屏':'进入全屏';
   el.setAttribute('aria-label',label);el.title=label;el.setAttribute('aria-pressed',String(on));
   el.querySelector('path').setAttribute('d',on?'M9 3v6H3m12-6v6h6m-6 12v-6h6M9 21v-6H3':paths.full)
 }
 $('fieldFull').style.right='calc(var(--in-right) + '+(touch?118:66)+'px)';
 if($('pauseFull'))$('pauseFull').textContent=fullNode()?'退出全屏':on?'已在全屏模式':'进入全屏';
}
async function leaveFull(){
 let exit=document.exitFullscreen||document.webkitExitFullscreen;
 if(fullNode()&&exit)try{await exit.call(document)}catch{}
}
function releaseLandscape(){
 turnTicket++;if(orientationOwned){try{screen.orientation.unlock()}catch{}orientationOwned=false}
 if(autoFull)leaveFull();autoFull=false;useWindow=false
}
async function askLandscape(explicit=false){
 if(!explicit&&(!touch||useWindow||(!navigator.maxTouchPoints&&!systemTouch.matches)))return;
 const claim=++turnTicket,root=document.documentElement;
 if(!immersive()){
  try{
   if(document.fullscreenEnabled!==false&&root.requestFullscreen)await root.requestFullscreen({navigationUI:'hide'});
   else if(document.webkitFullscreenEnabled!==false&&root.webkitRequestFullscreen)await root.webkitRequestFullscreen();
   if(claim!==turnTicket){if(fullNode())leaveFull();return}
   if(fullNode()&&state!=='lobby')autoFull=true;
   if(fullNode()&&!explicit)autoFull=true;
  }catch{}
 }
 if(claim!==turnTicket)return;
 if(touch&&immersive()&&screen.orientation?.lock&&!orientationOwned){
   try{await screen.orientation.lock('landscape');orientationOwned=true;if(claim!==turnTicket)releaseLandscape()}catch{}
 }
 queueScreen();
}
function fullHelp(){
 if(state==='playing')pause();
 const apple=/iPhone|iPod|iPad/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 let hint=apple?'在 Safari 打开游戏，点「分享」→「添加到主屏幕」，开启「作为网页 App 打开」。从主屏幕图标启动后横放手机。':'用系统浏览器打开游戏，在菜单中选择「安装应用」或「添加到主屏幕」，再从桌面图标启动。';
 show('fs','固定横屏', '<p>画面已固定在可用区域。当前浏览器无法隐藏工具栏。</p><p>'+(touch?hint:'请使用浏览器菜单中的全屏功能。')+'</p>'+btn('fsDone',state==='paused'?'返回暂停菜单':'知道了'));
 $('fsDone').onclick=back
}
async function toggleGameFull(){
 if(fullNode()){intentionalExit=true;autoFull=false;releaseLandscape();useWindow=true;await leaveFull();return}
 if(installedGame())return;
 useWindow=false;await askLandscape(true);
 if(!immersive())setTimeout(()=>{if(!immersive()&&(state==='lobby'||state==='playing'||dialog==='pause'))fullHelp()},240)
}
$('full').onclick=$('fieldFull').onclick=toggleGameFull;
document.addEventListener('click',e=>{if(e.target.closest('#pauseFull'))toggleGameFull()});
function fullChanged(){
 const inside=!!fullNode();
 if(!inside){
  autoFull=false;orientationOwned=false;
  if(!intentionalExit&&hadFull&&state==='playing'&&touch){clearInput();pause()}
 }
 intentionalExit=false;hadFull=inside;syncFull();queueScreen()
}
for(const type of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(type,fullChanged);
function queueScreen(){
 if(!screenFrame)screenFrame=requestAnimationFrame(()=>{screenFrame=0;checkScreen()})
}
let visualScale=1,offsetL=0,offsetT=0,referenceAspect=0,refWidth=0;
function measureStage(){
 const vv=touch?window.visualViewport:null;
 visualScale=vv?.scale||1;
 offsetL=vv?.offsetLeft||0;offsetT=vv?.offsetTop||0;
 let w=Math.round(vv?.width*visualScale)||innerWidth,h=Math.round(vv?.height*visualScale)||innerHeight;
 // Ignore one inconsistent animation frame while the OS rotates the viewport.
 if((w>h)!==(innerWidth>innerHeight)){w=innerWidth;h=innerHeight}
 let turn=isTurned();screenW=turn?h:w;screenH=turn?w:h;
 let style=document.documentElement.style;
 style.setProperty('--screen-transform','translate3d('+offsetL+'px,'+offsetT+'px,0) scale('+(1/visualScale)+')');
 style.setProperty('--visible-w',w+'px');style.setProperty('--visible-h',h+'px');
 if(touch&&screenW>=screenH&&(!referenceAspect||Math.abs(refWidth-screenW)>36)){
  refWidth=screenW;
  const sw=Math.max(screen.width,screen.height),sh=Math.min(screen.width,screen.height);
  referenceAspect=sw&&sh&&Math.abs(sw-screenW)<45?sw/sh:screenW/screenH;
  referenceAspect=clamp(referenceAspect,1.32,2.42)
 }
 syncFull()
}
// Keep the same horizontal framing when only the address bar height changes.
function fixedFov(vertical){
 if(!touch||!referenceAspect||screenW<screenH)return vertical;
 return 360/pi*Math.atan(Math.tan(vertical*pi/360)*referenceAspect*screenH/screenW)
}
function isTurned(){return manualTurn&&touch&&innerHeight>innerWidth&&!$('play').hidden}
function localPoint(e){
 const x=(e.clientX-offsetL)*visualScale,y=(e.clientY-offsetT)*visualScale;
 return isTurned()?[y,screenH-x]:[x,y]
}

function safeEdges(){
 let c=getComputedStyle($('safeProbe')),val=k=>parseFloat(c[k])||0;
 let a=[val('paddingTop'),val('paddingRight'),val('paddingBottom'),val('paddingLeft')];
 if(isTurned())a=[a[1],a[2],a[3],a[0]];
 [screenInfo.top,screenInfo.right,screenInfo.bottom,screenInfo.left]=a;
 for(let [k,v] of Object.entries(screenInfo))document.documentElement.style.setProperty('--in-'+k,v+'px');
 document.documentElement.style.setProperty('--stage-h',screenH+'px');
 document.documentElement.style.setProperty('--stage-w',screenW+'px');
 document.body.classList.toggle('landscapeTurn',isTurned());
 document.body.classList.toggle('compactPlay',screenH<=510||screenW<850)
}
function awaitTurn(kind){
 waitingTurn=kind;clearInput();$('turnScreen').hidden=false;
 $('turnNote').textContent=kind==='start'?'横放手机后自动进入行动':'行动已暂停，横放手机后可继续';
 if(document.pointerLockElement)document.exitPointerLock()
}
function launchAction(){
 if(waitingTurn)return;
 gyro.arm();
 if(contextLost)return pauseMenu();
 if(touch){askLandscape();if(innerHeight>innerWidth&&!manualTurn){awaitTurn('start');return}}
 enterField()
}
function continueAction(){
 if(waitingTurn)return;
 if(contextLost)return pauseMenu();
 gyro.arm();
 if(touch){askLandscape();if(innerHeight>innerWidth&&!manualTurn){awaitTurn('resume');return}}
 unpauseField()
}
function finishTurn(override=false){
 if(!waitingTurn)return;
 let goal=waitingTurn;waitingTurn='';$('turnScreen').hidden=true;
 manualTurn=override&&innerHeight>innerWidth;
 if(goal==='start')enterField();else if(goal==='resume')unpauseField();else if(state==='paused')pauseMenu();
 resize()
}
function closeTurn(){
 let was=waitingTurn;waitingTurn='';$('turnScreen').hidden=true;
 if(was==='start'){releaseLandscape();if(state==='result')lobby()}else pauseMenu()
}
function checkScreen(){
 if(layoutSession){manualTurn=innerHeight>innerWidth;resize();return}if(touch&&state==='playing'&&fingers.size&&Math.abs(screenW-(isTurned()?innerHeight:innerWidth))>35)clearInput();
 if(innerWidth>=innerHeight){manualTurn=false;if(waitingTurn)finishTurn()}
 else if(touch&&state==='playing'&&!manualTurn){pause();awaitTurn('interrupted')}
 resize()
}
$('turnInstead').onclick=()=>finishTurn(true);$('turnBack').onclick=closeTurn;
window.addEventListener('resize',queueScreen);window.addEventListener('pageshow',queueScreen);
for(const type of ['resize','scroll'])window.visualViewport?.addEventListener(type,queueScreen);
window.addEventListener('orientationchange',()=>{setTimeout(checkScreen,150);setTimeout(checkScreen,480)});

$('fieldBag').onclick=()=>{if(state==='playing')showBag()};
$('quickMap').onclick=()=>{if(state==='playing'){game.map=!game.map;$('quickMap').setAttribute('aria-expanded',String(game.map))}};
function syncLayout(){
 let roomH=screenH-screenInfo.bottom-screenInfo.top,roomW=screenW-screenInfo.left-screenInfo.right;
 let factor=clamp((pref.hudSize??100)/100,.85,1.2);
 let px=(key,v)=>document.documentElement.style.setProperty(key,Math.round(v)+'px');
 let m=screenH<340?66:(screenW<750||screenH<530)?86:147;
 $('quickMap').style.width=$('quickMap').style.height=m+'px';
 const base=roomH<340?41:Math.max(52,screenH*.162);
 let size=Math.max(36,Math.min(74,roomW*.095,Math.max(43,roomH*.14)*factor,(roomH-base-68)/2.38));
 let pad=Math.min(142,Math.max(75,roomH*.27*factor),roomW*.193);
 let bot=roomH<340?45:Math.max(58,roomH*.125);
 let leftY=Math.min(roomH-bot-pad-size-7,Math.max(m+21,roomH*.315));
 px('--pad-x',screenInfo.left+Math.max(16,roomW*.061));px('--pad-bottom',bot);
 px('--pad-d',pad);px('--key-d',size);
 px('--left-shot-y',Math.max(m+17, leftY));
 $('leftShot').style.marginLeft=roomH-bot-pad-size < m+20? Math.round(pad+roomW*.051)+'px':'0';
 $('touch').style.setProperty('--bottom',(screenInfo.bottom+base)+'px'); document.body.classList.toggle('shortField',screenH<340);applyLayout();
}

// Independent fingers for movement, camera, ADS, and either fire button.
const fingers=new Map(),shooters=new Set();
let motionFinger=null;
const byAct=name=>document.querySelector('[data-act="'+name+'"]');
const hudIcons={
 jump:'M12 21V4m-7 7 7-7 7 7M4 21h16',
 duck:'M13 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M14 9l-5 5 7 1 3 6M6 20l4-1 3-4 M13 9l4 3 4-1M6 13l4-5 4 1',
 stand:'M12 2a2 2 0 1 1 0 4 2 2 0 1 1 0-4M5 10l7-2 7 2M12 8v6l-4 7m4-7 4 7',
 aim:'M12 1v6m0 10v6M1 12h6m10 0h6M12 4a8 8 0 1 1 0 16 8 8 0 1 1 0-16M11.5 12h1',
 reload:'M19 8a8 8 0 1 0 0 8M19 3v5h-5M10 16V9l2-2 2 2v7z',
 med:'M8 7V4h8v3M4 7h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1M12 10v7m-3.5-3.5h7',
 use:'M10 3a7 7 0 1 1 0 14 7 7 0 1 1 0-14M15 15l6 6M7 10h6m-3-3v6',
 cancel:'M6 6l12 12M6 18 18 6',
 fire:'M4 15 15 4l6-1-1 6L9 20zM6 13l5 5M13 6l5 5M2 18l4 4'
};
function setGlyph(b,kind,name,caption=true){
 if(b.dataset.symbol===kind&&b.ariaLabel===name)return;
 b.dataset.symbol=kind;b.setAttribute('aria-label',name);b.ariaLabel=name;
 b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="'+hudIcons[kind]+'"/></svg>'+(caption?'<span>'+name+'</span>':'')
}
function refreshControls(){
 $('leftShot').hidden=pref.leftShot===false;
 document.body.style.setProperty('--hud-alpha',(pref.hudAlpha??85)/100);
 for(const [a,n] of Object.entries({jump:'跳跃',duck:'蹲下',med:'治疗',reload:'换弹',aim:'开镜',use:'搜索'}))setGlyph(byAct(a),a,n);
 setGlyph(byAct('fire'),'fire','开火',false);setGlyph($('leftShot'),'fire','左手开火',false);
}
const scopeScale=[1,1.08,.61];
const gunTune=(id=pref.gun)=>pref.aimTuning?.[id]??defaultTune;
function swipeCurve(speed,z){
 if(pref.steadyTurn)return 1;
 const fast=clamp((speed-.55)/1.43,0,1);
 const hip=.89+.11*clamp(speed/.46,0,1)+.52*fast*fast*(3-2*fast);
 // Keep the centre linear for sustained tracking, with a small boost only on fast swipes.
 return hip+(1+.055*fast*fast-hip)*z
}
function triggerBlend(value,dt){
 const target=fire&&!game.action?1:0;
 if(value==null)return target;
 const out=target+(value-target)*Math.exp(-dt*(target?48:32));
 return Math.abs(out-target)<.003?target:out
}

// Screen-relative angular rate. Keep the device's absolute heading out of the game.
const gyro=(()=>{
 const defaults={gyroMode:defaultGyroMode,gyroHip:160,gyroAds:120,gyroFire:100,gyroVert:100,gyroFlipX:false,gyroFlipY:false,gyroBias:[0,0]};
 let listening=false,ready=false,requestId=0,watchdog=0,calibration=null,[biasX,biasY]=pref.gyroBias??defaults.gyroBias;
 let gyroFireBlend=null,lastValid=0,last=null,angle=null,filteredX=0,filteredY=0,lastDot=0;
 let message='',retry=false,permitted=false,renewing=false;
 const mode=()=>pref.gyroMode??defaults.gyroMode;
 const needsGrant=()=>!permitted&&typeof window.DeviceMotionEvent?.requestPermission==='function';
 const preview=()=>dialog==='settings'&&!!$('gyroPanel')&&!$('gyroPanel').closest('section').hidden;
 function reset(){
  gyroFireBlend=null;last=angle=null;filteredX=filteredY=lastDot=0;
  if($('gyroDot'))$('gyroDot').style.transform=''
 }
 function status(text,again=false){
  message=text;retry=again;
  const label=$('gyroState'),action=$('gyroTest');if(!label||!action)return;
  label.textContent=text;action.textContent=again?'重试':calibration?'校准中…':'静止校准';
  action.disabled=!again&&(!ready||!!calibration);
  $('gyroPanel').classList.toggle('connected',ready);
  for(const b of document.querySelectorAll('[data-tune="gyroMode"]'))b.setAttribute('aria-pressed',String(b.dataset.val===mode()))
 }
 function stop(){
  requestId++;clearTimeout(watchdog);window.removeEventListener('devicemotion',sample);
  listening=ready=false;calibration=null;reset()
 }
 function fail(reason){
  stop();status(reason,true);
  if(state==='playing'&&touch)storageNotice(reason+'，仍可滑动瞄准')
 }
 function watch(){
  clearTimeout(watchdog);
  const wait=3200-(performance.now()-lastValid);
  if(wait<=0)return fail('未收到旋转数据，请检查运动权限或换用系统浏览器');
  watchdog=setTimeout(watch,Math.ceil(wait))
 }
 function connect(){
  if(listening||renewing||retry||!touch||document.hidden||mode()==='off'||(!preview()&&state!=='playing'))return;
  // A missing sensor must not interrupt play on touch-only devices.
  if(!preview()&&(!window.isSecureContext||!window.DeviceMotionEvent))return;
  if(!window.isSecureContext)return fail('请用 HTTPS 游戏网址打开');
  if(!window.DeviceMotionEvent)return fail('当前浏览器不支持运动传感器');
  if(needsGrant()){
   if(pref.gyroNeedsTap)return status('未获授权，可点重试',true);
   status('开始行动时自动请求权限');
   const button=$('gyroTest');
   if(button){button.textContent='立即授权';button.disabled=false}
   return
  }
  reset();lastValid=performance.now();listening=true;status('正在检测陀螺仪…');
  window.addEventListener('devicemotion',sample,{passive:true});watch()
 }
 async function select(value){
  stop();retry=false;pref.gyroMode=value;save();
  if(value==='off'){message='';retry=false;return status('已关闭 · 选「仅开镜」开始试用')}
  if(!window.isSecureContext||!window.DeviceMotionEvent)return connect();
  const ticket=requestId;
  if(needsGrant()){
   status('请允许浏览器访问运动传感器');
   try{
    // Must be invoked synchronously from this button's trusted click.
    const result=await DeviceMotionEvent.requestPermission();
    if(ticket!==requestId)return;
    if(result!=='granted'){pref.gyroNeedsTap=true;save();return fail('未获授权，请允许此网站访问运动与方向')}
    if(pref.gyroNeedsTap){delete pref.gyroNeedsTap;save()}
    permitted=true
   }catch{if(ticket===requestId)fail('授权失败，请在系统浏览器中重试');return}
  }
  connect()
 }
 // A reload can reset the browser's motion grant. Reconnect on the next Start tap,
 // when enabled. A denial requires an explicit retry in Settings.
 async function arm(){
  if(mode()==='off'||retry||renewing||!touch||!window.isSecureContext||!needsGrant())return;
  if(pref.gyroNeedsTap)return status('请在陀螺仪设置中重试授权',true);
  renewing=true;
  try{
   const granted=await DeviceMotionEvent.requestPermission();
   if(mode()==='off'||!touch)return;
   if(granted==='granted'){permitted=true;retry=false}
   else{pref.gyroNeedsTap=true;save();fail('未获授权，请允许此网站访问运动与方向')}
  }catch{fail('授权失败，请在陀螺仪设置中重试')}
  finally{renewing=false;if(permitted&&!retry)connect()}
 }
 function open(){
  if(mode()==='off')return status('已关闭 · 选「仅开镜」开始试用');
  if(retry)return status(message,true);
  connect()
 }
 function calibrate(){
  if(retry||needsGrant()){permitted=false;return select(mode())}
  if(!ready||!preview())return;
  calibration={x:0,y:0,squares:0,n:0,begin:null};status('请将手机静置约 1 秒')
 }
 function rotation(){
  const a=screen.orientation?.angle??window.orientation??0;
  return ((a+(isTurned()?90:0))%360+360)%360
 }
  // Filter each axis independently so vertical recoil control cannot amplify lateral noise.
  // Stop promptly at rest and discard the old tail on a direction reversal.
  function smooth(rate,previous,dt,profile){
   const speed=Math.abs(rate),stable=profile==='stable',fast=profile==='quick';
   const floor=stable?.26:fast?.10:.15;
   if(speed<=floor)return 0;
   const gain=clamp((speed-floor)/(stable?.49:fast?.22:.33),0,1);
   const target=rate*gain*gain*(3-2*gain);
   const reversed=previous*target<0;
   if(reversed)previous=0;
   const response=(stable?31:fast?90:51)+Math.min(180,speed*(stable?9:14))+(reversed?52:0);
   return previous+(target-previous)*(1-Math.exp(-dt*response))
  }
 function sample(e){
  if(!listening||document.hidden||!touch||!Number.isFinite(e.timeStamp))return;
  const test=state!=='playing'&&preview();
  if(!test&&state!=='playing')return stop();
  const r=e.rotationRate;
  // DeviceMotion rotationRate exposes angular velocity around device X and Y in degrees/s.
  if(!r||!Number.isFinite(r.alpha)||!Number.isFinite(r.beta)||Math.abs(r.alpha)>1500||Math.abs(r.beta)>1500)return;
  lastValid=performance.now();const now=e.timeStamp,dir=rotation();
  if(!ready){ready=true;permitted=true;status(pref.gyroBias?.some(Boolean)?'已连接 · 已应用校准':'已连接 · 轻转手机测试方向')}
  if(last===null||now-last>125||angle!==dir||now<last){
   reset();angle=dir;last=now;
   if(calibration)calibration={x:0,y:0,squares:0,n:0,begin:null};
   return
  }
  if(now===last)return;
  const dt=Math.min(.065,(now-last)/1000);last=now;
  if(calibration){
   const c=calibration;
   if(Math.hypot(r.alpha,r.beta)>3||c.n>2&&Math.hypot(r.alpha-c.x/c.n,r.beta-c.y/c.n)>1.35){
    calibration=null;status('检测到移动，请将手机放稳后再校准');return
   }
   c.begin??=now;c.x+=r.alpha;c.y+=r.beta;c.squares+=r.alpha*r.alpha+r.beta*r.beta;c.n++;
   if(now-c.begin>=900&&c.n>=10){
    const x=c.x/c.n,y=c.y/c.n;
    calibration=null;reset();
    if(c.squares/c.n-x*x-y*y>.18)return status('校准时有晃动，请放稳后重试');
    biasX=x;biasY=y;pref.gyroBias=[x,y];save();status('校准完成 · 轻转手机测试方向')
   }
   return
  }
  const isActive=test||mode()==='always'||(ads&&!game.action);
  if(!isActive){gyroFireBlend=0;filteredX=filteredY=0;return}
  const x=r.alpha-biasX,y=r.beta-biasY;
  // Device X points up in landscape-primary on portrait-native phones.
  const pitch=dir===90?-y:dir===270?y:dir===180?-x:x;
  const yaw=dir===90?-x:dir===270?x:dir===180?y:-y;
  const tuning=gunTune();
  filteredX=smooth(yaw,filteredX,dt,tuning.filter);filteredY=smooth(pitch,filteredY,dt,tuning.filter);
  const zoom=test?(mode()==='ads'?1:0):scopeBlend(game);
  const scoped=(pref.gyroAds??defaults.gyroAds)*scopeScale[pref.gun]*tuning.motion*.01;
  const hip=pref.gyroHip??defaults.gyroHip;
  gyroFireBlend=test?0:triggerBlend(gyroFireBlend,dt);
  const gain=(mode()==='ads'?scoped:hip+(scoped-hip)*zoom)*.01*(1+gyroFireBlend*((pref.gyroFire??100)*.01-1));
  const vertical=1+(tuning.tilt*.01-1)*(test?0:game.aim)*gyroFireBlend;
  const dx=filteredX*gain*(pref.gyroFlipX?-1:1);
  const dy=filteredY*gain*(pref.gyroVert??100)*.01*vertical*(pref.gyroFlipY?-1:1);
  if(test){
   if(now-lastDot>32){
    lastDot=now;
    $('gyroDot').style.transform='translate('+clamp(dx*.68,-16,16)+'px,'+clamp(-dy*.68,-16,16)+'px)'
   }
   return
  }
  const step=pi/180*dt;
  adjustView(game,dx*step,dy*step)
 }
 function restore(){
  stop();message='';retry=false;Object.assign(pref,defaults);pref.gyroBias=[0,0];syncBias()
 }
 function syncBias(){[biasX,biasY]=pref.gyroBias??defaults.gyroBias}
 window.addEventListener('pagehide',stop);
 window.addEventListener('pageshow',()=>{if(!retry)connect()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else if(preview())open()});
 return {defaults,stop,open,select,calibrate,restore,syncBias,arm,play(){connect()}}
})();

const recommendedTouch=Object.freeze({mobileSens:50,mobileAds:60,fireSens:95,steadyTurn:false,zoomTiming:'gradual'});
function phoneSettings(tuneIndex=pref.gun,undo=null){
 const choice=(id,name,values,selected)=>'<div class="prefLine"><span>'+name+'</span><div class="keyChoices">'+values.map(([key,caption])=>'<button data-tune="'+id+'" data-val="'+key+'" aria-pressed="'+(key===selected)+'">'+caption+'</button>').join('')+'</div></div>';
 const slide=(key,label,value,min=10,max=100,step=1)=>'<label class="prefLine"><span>'+label+'</span><input type="range" min="'+min+'" max="'+max+'" step="'+step+'" id="'+key+'" data-slider value="'+value+'"><b>'+value+'</b></label>';
 const controls=choice('aimMode','开镜方式',[['tap','点按'],['hold','按住'],['mix','混合']],aimMode())+
 choice('quickADS','右手开火',[[false,'腰射'],[true,'开镜射击']],!!pref.quickADS)+
 choice('fixedPad','移动摇杆',[[false,'浮动'],[true,'固定']],!!pref.fixedPad)+
 choice('lockRun','上滑锁定跑步',[[false,'关闭'],[true,'开启']],!!pref.lockRun)+
 choice('noAssist','瞄准减速',[[true,'关闭'],[false,'开启']],!!pref.noAssist)+
 choice('leftShot','左手开火键',[[false,'隐藏'],[true,'显示']],pref.leftShot!==false);
 const speed=slide('mobileSens','转向灵敏度',pref.mobileSens??pref.sens)+slide('mobileAds','开镜灵敏度',pref.mobileAds??pref.adsSens??60,15,110)+slide('fireSens','开火灵敏度',pref.fireSens??95,40,140)+choice('steadyTurn','转向曲线',[[false,'滑动加速'],[true,'固定速度']],!!pref.steadyTurn)+
 choice('zoomTiming','开镜变速',[['gradual','渐进'],['instant','即时'],['late','后段']],pref.zoomTiming??'gradual')+'<button id="openTune">分枪跟枪调校　›</button>';
 const view=slide('hudSize','按键大小',pref.hudSize??100,85,120,5)+slide('hudAlpha','按键不透明度',pref.hudAlpha??85,45,100,5)+slide('vol','音效音量',pref.muted?0:pref.vol,0,100)+'<button id="moveKeys">自定义按键位置　›</button>';
 const motion='<div id="gyroPanel">'+
  choice('gyroMode','启用方式',[['off','关闭'],['ads','仅开镜'],['always','始终开启']],pref.gyroMode??gyro.defaults.gyroMode)+
  '<div class="gyroReadout"><span class="gyroCross" aria-hidden="true"><i id="gyroDot"></i></span><span id="gyroState" role="status"></span><button id="gyroTest" disabled>静止校准</button></div></div>'+
  slide('gyroHip','腰射灵敏度',pref.gyroHip??gyro.defaults.gyroHip,25,400,5)+
  slide('gyroAds','开镜灵敏度',pref.gyroAds??gyro.defaults.gyroAds,25,400,5)+
  slide('gyroFire','开火倍率 %',pref.gyroFire??100,40,200,5)+slide('gyroVert','垂直倍率 %',pref.gyroVert??100,40,200,5)+
  choice('gyroFlipX','左右方向',[[false,'正常'],[true,'反向']],!!pref.gyroFlipX)+choice('gyroFlipY','上下方向',[[false,'正常'],[true,'反向']],!!pref.gyroFlipY);
 const tracking=()=>{
  const t=gunTune(tuneIndex);
  return choice('tuneIndex','枪械',guns.map((g,i)=>[i,g.name]),tuneIndex)+
   choice('filter','体感响应',[['quick','灵敏'],['balanced','均衡'],['stable','平稳']],t.filter)+
   slide('tuneTouch','滑动开镜 %',t.touch,50,180,5)+slide('tuneMotion','体感开镜 %',t.motion,50,180,5)+
   slide('tunePull','滑动压枪 %',t.pull,50,180,5)+slide('tuneTilt','体感压枪 %',t.tilt,50,180,5)
 };
 const changeTune=partial=>{
  pref.aimTuning??=guns.map(()=>({...defaultTune}));
  pref.aimTuning[tuneIndex]={...gunTune(tuneIndex),...partial};save()
 };
 const tuneFields={tuneTouch:'touch',tuneMotion:'motion',tunePull:'pull',tuneTilt:'tilt'};

 const tabs=['操作方式','灵敏度','界面与声音','陀螺仪','跟枪'],tips=['混合开镜可轻点保持，也可长按松手收镜。上滑锁跑开启后，将摇杆向上推过箭头并稍停，松手持续跑动，轻触摇杆停止。','渐进随视野缩放变速，即时按下就变速，后段在快开完镜时变速。','按键大小与透明度会同时应用于双指和三指布局，设置自动保存在这台设备上。','默认仅开镜时启用。手指转身，轻转手机跟枪，下压控枪。狙击镜自动减速。','仅调整所选枪械。推荐滑动压枪 110%，体感压枪 115%。压枪倍率只影响开镜射击时的上下控制。'];
 show('settings','触控设置','<div id="padMenu"><div class="prefTabs">'+tabs.map((t,i)=>'<button data-tab="'+i+'" aria-pressed="'+(i===0)+'">'+t+'</button>').join('')+'</div>'+[controls,speed,view,motion,tracking()].map((html,i)=>'<section class="prefSet" '+(i?'hidden':'')+'><div class="prefGrid">'+html+'</div><p>'+tips[i]+'</p></section>').join('')+'<div class="prefEnd">'+btn('restoreTab','恢复本页默认','alt')+btn('restoreAim','一键恢复推荐','alt')+btn('ok','完成')+'</div></div>');
 const menu=$('padMenu');let tab=0;
 const recommend=$('restoreAim');
 function paintRestore(){
  recommend.textContent=undo?'已恢复 · 撤销':'一键恢复推荐';
  recommend.title=undo?'撤销刚才的推荐设置':'恢复触控灵敏度、陀螺仪和全部枪械跟枪设置';
  recommend.classList.toggle('canUndo',!!undo)
 }
 paintRestore();
 function clearUndo(){
  if(undo){undo=null;paintRestore()}
 }
 function restoreAim(){
  // Keep a snapshot of just the affected keys so undo cannot rewind progress or layout.
  const keys=[...Object.keys(recommendedTouch),...Object.keys(gyro.defaults),'aimTuning'];
  const snapshot=undo?null:JSON.parse(JSON.stringify(Object.fromEntries(keys.map(k=>[k,pref[k]]))));
  gyro.restore();
  if(undo){
   for(const k of keys){
    if(Object.hasOwn(undo,k))pref[k]=undo[k];else delete pref[k]
   }
   gyro.syncBias()
  }else{
   Object.assign(pref,recommendedTouch);
   pref.aimTuning=guns.map(()=>({...defaultTune}))
  }
  save();
  phoneSettings(tuneIndex,snapshot);
  $('padMenu').querySelector('[data-tab="'+tab+'"]').click();
  const title=$('dialogTitle');
  title.setAttribute('role','status');
  title.textContent=undo?'已撤销推荐设置':'已恢复陀螺仪和全部枪械';
  setTimeout(()=>{if(title.isConnected)title.textContent='触控设置'},2800)
 }
 function switchTab(i){
  tab=i;menu.querySelectorAll('[data-tab]').forEach((a,n)=>a.setAttribute('aria-pressed',String(i===n)));
  menu.querySelectorAll('.prefSet').forEach((a,n)=>a.hidden=i!==n);$('panel').scrollTop=0;
  menu.classList.toggle('gyroPage',i===3);menu.classList.toggle('trackingPage',i===4);menu.classList.toggle('speedPage',i===1);
  $('restoreTab').textContent=i===4?'重置这把枪':'恢复本页默认';
  if(i===3)gyro.open();else gyro.stop()
 }
 menu.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.tab!=null)return switchTab(+b.dataset.tab);
  if(b.id==='ok')return back();if(b.id==='moveKeys')return openLayout();
  if(b.id==='restoreAim')return restoreAim();
  if(b.id==='gyroTest'){clearUndo();return gyro.calibrate()}
  if(b.id==='openTune')return switchTab(4);
  if((tab===1||tab===3||tab===4)&&b.dataset.tune!=='tuneIndex')clearUndo();
  if(tab===4){
   if(b.dataset.tune==='tuneIndex')tuneIndex=Number(b.dataset.val);
   else if(b.dataset.tune==='filter')changeTune({filter:b.dataset.val});
   else if(b.id==='restoreTab')changeTune(defaultTune);
   else return;
   menu.querySelectorAll('.prefGrid')[4].innerHTML=tracking();return
  }
  if(b.id==='restoreTab'){
   if(tab===3)gyro.restore();
   const init=[{aimMode:'mix',quickADS:false,fixedPad:false,lockRun:false,noAssist:false,leftShot:true},recommendedTouch,{hudSize:100,hudAlpha:85,vol:55,muted:false,thumbLayout:{}},gyro.defaults][tab];
   Object.assign(pref,init);save();labels();refreshControls();syncLayout();phoneSettings();$('padMenu').querySelector('[data-tab="'+tab+'"]').click();return
  }
  if(!b.dataset.tune)return;
  if(b.dataset.tune==='gyroMode')return gyro.select(b.dataset.val);
  const v=b.dataset.val;pref[b.dataset.tune]=v==='true'?true:v==='false'?false:v;
  for(const el of b.parentNode.children)el.setAttribute('aria-pressed',String(el===b));save();refreshControls();syncLayout()
 };
 menu.oninput=e=>{
  const a=e.target;if(!a.hasAttribute('data-slider'))return;
  if(tab===1||tab===3||tab===4)clearUndo();
  if(tab===4&&tuneFields[a.id]){a.nextElementSibling.textContent=a.value;changeTune({[tuneFields[a.id]]:Number(a.value)});return}
  pref[a.id]=Number(a.value);a.nextElementSibling.textContent=a.value;
  if(a.id==='vol'){pref.muted=false;save();labels()}else{save();if(a.id.startsWith('hud')){refreshControls();syncLayout()}}
 }
}

// Keep gesture ownership for the lifetime of each contact, even across button boundaries.
let adsLatch=false,lookFinger=null,buttonLook=null;
const quickAimPoint=.73;
const aimMode=()=>pref.aimMode??(pref.holdAim===true?'hold':pref.holdAim===false?'tap':'mix');
const keyEl={};for(const b of document.querySelectorAll('[data-act]'))keyEl[b.dataset.act]=b;
const padNode=$('pad'),thumbNode=$('nub');
function setSprint(on){
 if(!game)return;game.runLocked=on;
 padNode.classList.toggle('locked',on);
 if(!on&&motionFinger===null)joy=[0,0]
}
function syncTrigger(){
 let aim=adsLatch;
 for(const f of fingers.values())if(f.holding||f.autoAim)aim=true;
 ads=aim;fire=shooters.size>0&&(!game.action||game.action.kind==='reload');
 if((ads||fire)&&game.runLocked)setSprint(false);
 keyEl.aim.classList.toggle('latched',ads)
}
function resetThumbs(){
 fingers.clear();shooters.clear();motionFinger=lookFinger=buttonLook=null;adsLatch=false;
 padNode.style.removeProperty('transform');padNode.classList.remove('boost','locked','arming','moving','primed');
 thumbNode.style.transform='';keyEl.aim.classList.remove('latched');
 if(game){game.fireBlend=0;game.quickWait=false;game.runLocked=false;game.sprintPush=false;game.aimSlow=1;game.lockTime=0;game.recoilBurst=0;game.pendingPitch=game.pendingYaw=0;game.moveYaw=game.yaw}
 for(const b of document.querySelectorAll('#touch .pressed'))b.classList.remove('pressed')
}
function capture(e,f){
 const [x,y]=localPoint(e);Object.assign(f,{x,y,originX:x,originY:y,t:e.timeStamp,started:e.timeStamp,path:0,el:e.currentTarget});
 try{f.el.setPointerCapture(e.pointerId)}catch{return false}
 fingers.set(e.pointerId,f);return true
}
function stickMove(x,y,f){
 const dx=x-f.cx,dy=y-f.cy,len=Math.hypot(dx,dy),r=f.d*.36;
 // Radial dead zone with a longer low speed range for corner peeks.
 const t=clamp((len/r-.064)/.936,0,1),power=t*(.75+.25*t);
 joy[0]=len?dx*power/len:0;joy[1]=len?dy*power/len:0;
 // Ease out of the forward dead zone instead of stepping sideways at its edge.
 if(-joy[1]>.6)joy[0]*=clamp((Math.abs(joy[0])-.036)/.096,0,1);
 const was=game.sprintPush;game.sprintPush=power>(was?.74:.915)&&-joy[1]>(was?.55:.73);
 f.arm=!!pref.lockRun&&-dy>f.d*.89&&Math.abs(dx)<f.d*.4;
 if(!f.arm)game.lockTime=0;
 thumbNode.style.transform='translate3d('+joy[0]*r+'px,'+joy[1]*r+'px,0)';
 padNode.classList.toggle('arming',f.arm)
}
function makeStick(e,floating){
 if(motionFinger!==null||state!=='playing'||!touch)return;
 const [x,y]=localPoint(e),d=padNode.offsetWidth;
 const baseX=padNode.offsetLeft+d/2,baseY=padNode.offsetTop+d/2;
 const custom=padNode.classList.contains('manualKey');
 const cx=floating?clamp(x,screenInfo.left+d*.48,custom?screenW-screenInfo.right-d*.48:screenW*.36):baseX;
 const cy=floating?clamp(y,custom?screenInfo.top+d*.48:screenH*.39,screenH-screenInfo.bottom-d*.43):baseY;
 // Preserve the actual touch origin at the edge of a floating pad.
 const f={type:'stick',cx:floating?x:cx,cy:floating?y:cy,d};
 if(!capture(e,f))return;
 motionFinger=e.pointerId;setSprint(false);game.lockTime=0;
 padNode.style.transform='translate3d('+(cx-baseX)+'px,'+(cy-baseY)+'px,0)';padNode.classList.add('moving');stickMove(x,y,f)
}
padNode.onpointerdown=e=>makeStick(e,!pref.fixedPad);
const desktopDown=$('view').onpointerdown;
$('view').onpointerdown=e=>{
 if(!touch)return desktopDown(e);
 if(state!=='playing')return;
 const [x,y]=localPoint(e);
 if(!pref.fixedPad&&x<screenW*.355&&y>screenH*.365&&motionFinger===null)return makeStick(e,true);
 if(lookFinger===null&&capture(e,{type:'look'}))lookFinger=e.pointerId
};
function gunDown(e,type){
 if(state!=='playing'||!touch)return;
 for(const old of fingers.values())if(old.el===e.currentTarget)return;
 const f={type};if(!capture(e,f))return;
 f.el.classList.add('pressed');
 if(type==='aim'){
  const mode=f.mode=aimMode();f.prev=adsLatch;
  if(mode==='tap'||mode==='mix'&&adsLatch)adsLatch=!adsLatch;
  else f.holding=true;
  syncTrigger();return
 }
 interruptForFire(game);
 f.autoAim=type==='fire'&&!!pref.quickADS;
 const first=!shooters.size;
 shooters.add(e.pointerId);syncTrigger();
 if(!first&&type!=='left')return;
 game.quickWait=first&&f.autoAim&&game.aim<quickAimPoint&&game.ammo>0&&!game.action;
 if(!game.quickWait)pressFire()
}
for(const [b,type] of [[keyEl.fire,'fire'],[$('leftShot'),'left'],[keyEl.aim,'aim']])b.onpointerdown=e=>gunDown(e,type);
for(const type of ['jump','duck','med','reload','use']){
 const b=keyEl[type];b.onpointerdown=e=>{
  if(state!=='playing'||!touch)return;
  if(!capture(e,{type:'action'}))return;
  b.classList.add('pressed');
  if(type==='jump')jump();
  else if(type==='duck'){setSprint(false);duck()}
  else if(type==='use'&&game.action)abortAction(game);
  else act(type)
 }
}
// A dedicated look finger takes priority. Otherwise the first deliberate
// drag on aim/fire owns the view until it lifts or the other thumb takes over.
function turnSample(f,s){
 const [x,y]=localPoint(s),dx=x-f.x,dy=y-f.y,elapsed=s.timeStamp-f.t;
 const len=Math.hypot(dx,dy);
 if(!len||!Number.isFinite(len))return;
 f.x=x;f.y=y;f.t=s.timeStamp;
 if(len>screenW*.8)return;
 const ref=clamp(850/screenW,.72,1.45);
 f.path+=len;
 if(f.type!=='look'){
  const drift=Math.hypot(x-f.originX,y-f.originY)*ref;
  if(lookFinger!==null){
   f.originX=x;f.originY=y;f.vx=f.vy=null;buttonLook=null;return
  }
  if(buttonLook!==f){
   if(buttonLook&&s.timeStamp-buttonLook.lastDrag<105){
    f.originX=x;f.originY=y;f.vx=f.vy=null;return
   }
   if(drift<(buttonLook?6:2.2))return;
   buttonLook=f
  }
  f.lastDrag=s.timeStamp
 }
 // Coalesced samples sometimes share one timestamp. Never treat those as a 1ms flick.
 const ms=elapsed>=2?Math.min(elapsed,42):(f.interval||8.33);
 if(elapsed>=3&&elapsed<=24)f.interval=ms;
 const g=game,z=g.aim,blend=scopeBlend(g),tuning=gunTune();
 // A diagonal compensation swipe should retain the same horizontal turn speed.
 const vx=Math.min(2.8,Math.abs(dx)*ref/ms),vy=Math.min(2.8,Math.abs(dy)*ref/ms);
 const weight=1-Math.exp(-ms/23);
 f.vx=f.vx==null?vx:f.vx+(vx-f.vx)*weight;
 f.vy=f.vy==null?vy:f.vy+(vy-f.vy)*weight;
 const lens=(pref.mobileAds??pref.adsSens??60)*.01*scopeScale[pref.gun]*tuning.touch*.01;
 const firing=g.fireBlend??Number(fire);
 const gain=.000113*(pref.mobileSens??pref.sens)*ref*(1+blend*(lens-1))*(1+firing*((pref.fireSens??95)*.01-1));
 const slow=(g.aimSlow??1)+(1-(g.aimSlow??1))*clamp((f.vx-.24)/.5,0,1);
 const vertical=1+(tuning.pull*.01-1)*z*firing;
 const pitch=-dy*gain*.87*swipeCurve(f.vy,z)*vertical;
 adjustView(g,dx*gain*swipeCurve(f.vx,z)*slow,pitch);

 g.swayX=clamp(g.swayX-dx*ref*.000095,-.011,.011);g.swayY=clamp(g.swayY+dy*ref*.00007,-.008,.008)
}
window.addEventListener('pointermove',e=>{
 const f=fingers.get(e.pointerId);if(!f||state!=='playing'||!touch)return;
 if(f.type==='stick'){const [x,y]=localPoint(e);return stickMove(x,y,f)}
 if(f.type==='left'||f.type==='action')return;
 const samples=e.getCoalescedEvents?.();
 if(samples?.length)for(const s of samples)turnSample(f,s);else turnSample(f,e)
},{passive:true});
function liftThumb(e){
 const f=fingers.get(e.pointerId);if(!f)return;
 const up=e.type==='pointerup';
 fingers.delete(e.pointerId);f.el.classList.remove('pressed');
 if(f.type==='look')lookFinger=null;
 if(buttonLook===f)buttonLook=null;
 if(f.type==='stick'){
  motionFinger=null;game.sprintPush=false;
  setSprint(up&&f.arm&&game.lockTime>=.16&&!ads&&!fire&&!game.crouched&&!game.action);
  joy=game.runLocked?[0,-1]:[0,0];thumbNode.style.transform='';
  padNode.style.removeProperty('transform');padNode.classList.remove('boost','moving','arming');game.lockTime=0;return
 }
 if(f.type==='aim'){
  if(!up)adsLatch=f.prev;
  else if(f.mode==='mix'&&!f.prev)adsLatch=e.timeStamp-f.started<225&&f.path<8;
 }
 if(shooters.delete(e.pointerId)){
  if(game.quickWait&&up&&f.autoAim&&state==='playing'){game.quickWait=false;pressFire()}
  if(!shooters.size){game.quickWait=false;if(!up)game.shotQueued=0}
 }
 syncTrigger()
}
for(const name of ['pointercancel','pointerup','lostpointercapture'])document.addEventListener(name,liftThumb,true);
function mobileMotor(g,dt){
 g.fireBlend=triggerBlend(g.fireBlend,dt);
 const stick=fingers.get(motionFinger);
 if(stick?.arm&&g.sprintPush&&!ads&&!fire&&!g.crouched&&!g.action)g.lockTime+=dt;
 else g.lockTime=0;
 if(g.runLocked&&(ads||fire||g.action||g.crouched))setSprint(false)
}
function drawThumbs(box){
 const g=game;
 padNode.classList.toggle('boost',!!g.sprinting);
 padNode.classList.toggle('primed',g.lockTime>=.16);
 keyEl.aim.classList.toggle('latched',ads);
 keyEl.fire.classList.toggle('dry',!g.ammo);
 keyEl.fire.classList.toggle('hitSignal',g.hit>.05);
 syncActionIcons(box)
}

// Fractions of the safe playfield survive toolbar and viewport changes.
let layoutSession=null;
const layoutKeys={...keyEl,pad:padNode,left:$('leftShot')};
const layoutBounds=()=>({x:screenInfo.left,y:screenInfo.top,w:screenW-screenInfo.left-screenInfo.right,h:screenH-screenInfo.top-screenInfo.bottom});
function placeKey(b,point){
 if(!point){b.classList.remove('manualKey');b.style.removeProperty('--kx');b.style.removeProperty('--ky');return}
 const box=layoutBounds(),r=b.offsetWidth*.5;
 const x=clamp(point[0]*box.w,r+5,box.w-r-5),y=clamp(point[1]*box.h,r+5,box.h-r-6);
 b.style.setProperty('--kx',Math.round(box.x+x-r)+'px');b.style.setProperty('--ky',Math.round(box.y+y-r)+'px');b.classList.add('manualKey')
}
function obstructed(b){
 const box=layoutBounds(),r=b.offsetWidth*.5,x=b.offsetLeft+r-box.x,y=b.offsetTop+r-box.y;
 const m=$('quickMap').offsetWidth+15;
 if(y-r<65||(x-r<m&&y-r<m)||Math.hypot(x-box.w*.5,y-box.h*.5)<r+32)return true;
 if(y+r>box.h-40&&(x<165||x>box.w-132))return true;
 for(const o of Object.values(layoutKeys)){
  if(o===b||o.hidden)continue;
  const q=o.offsetWidth/2,dx=o.offsetLeft+q-b.offsetLeft-r,dy=o.offsetTop+q-b.offsetTop-r;
  if(Math.hypot(dx,dy)<q+r+3)return true
 }
 return false
}
function applyLayout(){
 if(!touch||$('play').hidden)return;
 const data=layoutSession?.positions||pref.thumbLayout||{};
 for(const [k,b] of Object.entries(layoutKeys))placeKey(b,data[k]);
 // If a saved position no longer fits the screen, fall back without erasing the saved layout.
 for(let i=0;i<9;i++){
  let changed=false;
  for(const b of Object.values(layoutKeys))if(!b.hidden&&b.classList.contains('manualKey')&&obstructed(b)){placeKey(b,null);changed=true}
  if(!changed)break
 }
}
function openLayout(){
 if(layoutSession)return;clearInput();
 const field=$('play'),bar=document.createElement('div');
 layoutSession={positions:{...pref.thumbLayout},hidden:field.hidden,turn:manualTurn};
 bar.id='layoutBar';bar.innerHTML='<div><button id="undoLayout">取消</button><button id="resetLayout">重置位置</button><button id="saveLayout">保存布局</button></div><small id="layoutLabel">拖动按键调整位置</small>';
 $('overlay').hidden=true;field.hidden=false;dialog='layout';field.classList.add('editingKeys');field.append(bar);
 if(innerWidth<innerHeight)manualTurn=true;resize();
 $('saveLayout').onclick=()=>closeLayout(true);$('undoLayout').onclick=()=>closeLayout(false);
 $('resetLayout').onclick=()=>{layoutSession.positions={};applyLayout();$('layoutLabel').textContent='已恢复默认位置，保存后生效'}
}
function closeLayout(commit){
 if(!layoutSession)return;const session=layoutSession;
 if(commit){pref.thumbLayout=session.positions;save()}
 $('play').classList.remove('editingKeys');$('play').hidden=session.hidden;
 $('layoutBar')?.remove();manualTurn=session.turn&&innerWidth<innerHeight;layoutSession=null;
 for(const b of Object.values(layoutKeys))b.classList.remove('movingKey','blockedKey');
 resize();dialog='settings';$('overlay').hidden=false
}
function dragButton(e){
 if(!layoutSession)return;
 const key=Object.keys(layoutKeys).find(k=>layoutKeys[k].contains(e.target));
 if(!key)return;
 e.stopImmediatePropagation();e.preventDefault();
 if(layoutSession.drag)return;
 const b=layoutKeys[key],r=b.offsetWidth/2,[x,y]=localPoint(e);
 b.setPointerCapture(e.pointerId);layoutSession.drag={id:e.pointerId,b,key,dx:b.offsetLeft+r-x,dy:b.offsetTop+r-y};
 b.classList.add('movingKey')
}
$('play').addEventListener('pointerdown',dragButton,true);
$('play').addEventListener('pointermove',e=>{
 const a=layoutSession?.drag;if(!a||a.id!==e.pointerId)return;
 const q=layoutBounds(),[x,y]=localPoint(e);
 placeKey(a.b,[(x+a.dx-q.x)/q.w,(y+a.dy-q.y)/q.h]);
 const bad=obstructed(a.b);a.b.classList.toggle('blockedKey',bad);
 $('layoutLabel').textContent=bad?'此处会遮挡操作，请换个位置':'松手放置'
},true);
function dropButton(e){
 const a=layoutSession?.drag;if(!a||a.id!==e.pointerId)return;
 const ok=e.type==='pointerup'&&!obstructed(a.b),q=layoutBounds(),r=a.b.offsetWidth/2;
 if(ok)layoutSession.positions[a.key]=[(a.b.offsetLeft+r-q.x)/q.w,(a.b.offsetTop+r-q.y)/q.h];
 a.b.classList.remove('movingKey','blockedKey');layoutSession.drag=null;applyLayout();
 $('layoutLabel').textContent=ok?'已放置，点保存布局生效':'已还原，避开按键和准星再试'
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,dropButton,true);

function syncActionIcons(box){
 const q=keyEl.use,d=keyEl.duck;
 setGlyph(keyEl.aim,'aim',ads?'收镜':'开镜');setGlyph(d,game.crouched?'stand':'duck',game.crouched?'站立':'蹲下');
 setGlyph(q,game.action?'cancel':'use',game.action?'取消':box?.vault?'开锁':'搜索');
 q.classList.toggle('ready',!!box&&!game.action);q.classList.toggle('cancel',!!game.action);
 keyEl.med.classList.toggle('ready',game.hp<65&&game.med>0);
 keyEl.reload.classList.toggle('ready',game.ammo<6&&game.reserve>0)
}
refreshControls();

touch=pref.device==='mobile'||(pref.device!=='pc'&&systemTouch.matches);
deviceUI();window.onresize=null;checkScreen();requestAnimationFrame(loop);

window.gameReady=true;
