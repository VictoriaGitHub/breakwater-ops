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
 if(was==='start'){if(lan.live())return lan.leave();releaseLandscape();if(state==='result')lobby()}else pauseMenu()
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
const gunTune=(id=lan.gun())=>pref.aimTuning?.[id]??defaultTune;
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
  const scoped=(pref.gyroAds??defaults.gyroAds)*scopeScale[lan.gun()]*tuning.motion*.01;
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
function phoneSettings(tuneIndex=lan.gun(),undo=null){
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
 const lens=(pref.mobileAds??pref.adsSens??60)*.01*scopeScale[lan.gun()]*tuning.touch*.01;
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



// Online rooms live only while the host is connected. No account or device ID.
const lan=(()=>{
 const max=8,version='19.0.1';
 let room=null,selection='pve',isOpen=true,net=null;
 const label=m=>m==='pve'?'PvE · 协同清剿':'PvP · 自由对战';
 const name=i=>'队员 '+String(i+1).padStart(2,'0');
 const actions=(id,text,style='')=>'<button id="'+id+'" class="netBtn '+style+'">'+text+'</button>';
 const validId=i=>Number.isInteger(i)&&i>=0&&i<max;
 const weapon=i=>Number.isInteger(i)&&guns[i]?i:0;
 function board(title,html){
  show('network',title,'<div id="netMenu">'+html+'<div role="status" id="netInfo"></div></div>');
  $('close').onclick=back
 }
 function info(t){if($('netInfo'))$('netInfo').textContent=t}
 const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');
 const base=()=>location.protocol==='file:'?'https://victoriagithub.github.io/breakwater-ops/':location.origin+location.pathname;
 function home(message=''){
  dispose();
  board('多人联机','<div class="roomTop"><span class="roomLight" id="connectState">正在连接</span><span>雾港码头　·　2–8 人</span></div>'+
   '<div class="roomColumns"><section class="hostPane">'+
   '<div class="netModes"><button id="pve"><strong>PvE　协同清剿</strong><small>共同击败守卫与港督</small></button><button id="pvp"><strong>PvP　自由对战</strong><small>5 分钟对战 · 先得 5 分</small></button></div>'+
   '<div class="access"><button id="publicRoom">公开房间</button><button id="codeRoom">仅凭房号</button></div>'+
   '<div class="netActions">'+actions('hostRoom','创建房间','netGold')+actions('joinRoom','输入房间号')+'</div></section>'+
   '<section class="listPane"><div class="listTitle"><b>公开房间 <span id="roomTotal"></span></b><button id="scanRooms">刷新</button></div><div id="roomList" aria-live="polite"></div></section></div>'+
   '<p class="netFoot">公开房间对所有玩家可见。对局优先直连，其他参与者可能看到你的网络地址。</p>');
  const choose=m=>{selection=m;for(const id of ['pve','pvp'])$(id).setAttribute('aria-pressed',String(id===m))};
  const access=v=>{isOpen=v;$('publicRoom').setAttribute('aria-pressed',String(v));$('codeRoom').setAttribute('aria-pressed',String(!v))};
  choose(selection);access(isOpen);
  $('pve').onclick=()=>choose('pve');$('pvp').onclick=()=>choose('pvp');
  $('publicRoom').onclick=()=>access(true);$('codeRoom').onclick=()=>access(false);
  $('hostRoom').onclick=()=>create(true);$('joinRoom').onclick=()=>joinView();
  $('scanRooms').onclick=()=>{if(!net)return home();net.find();listRooms()};
  $('roomList').onclick=e=>{
   const key=e.target.closest('[data-room]')?.dataset.room;
   const entry=net?.list.get(key);if(entry)create(false,entry.code,key)
  };
  info(message);online();listRooms()
 }
 function listRooms(){
  if(!$('roomList'))return;
  const list=net?.list||new Map();
  for(const [k,m] of list)if(Date.now()-m.seen>20500)list.delete(k);
  $('roomTotal').textContent=list.size?'· '+list.size:'';
  $('connectState').textContent=net?.ready?'已连接':net?.slow?'连接中断 · 正在重试':'正在连接…';
  $('connectState').classList.toggle('ok',!!net?.ready);
  const rows=Array.from(list.values()).sort((a,b)=>a.code.localeCompare(b.code)).slice(0,40);
  const html=rows.length?rows.map(m=>'<button class="roomRow" data-room="'+m.id+'"><b>'+m.mode.toUpperCase()+'</b><span>'+m.code+'</span><small>'+m.n+'/8</small><strong>加入 ›</strong></button>').join(''):
   '<div class="noRoom"><svg width="34" height="34" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="18" cy="18" r="15"/><circle cx="18" cy="18" r="9"/><path d="M18 18 28 7M18 0v6m0 24v6M0 18h6m24 0h6"/><circle cx="12" cy="16" r="2" fill="currentColor"/></svg><span>'+(net?.ready?'暂无公开房间':'正在查找房间…')+'</span><small>'+(net?.ready?'创建一间，等待其他玩家加入':'请保持网络连接')+'</small></div>';
  if($('roomList').dataset.mark!==html){$('roomList').dataset.mark=html;$('roomList').innerHTML=html}
 }
 function online(){
  if(net)return;
  if(!window.isSecureContext||!crypto.subtle||!window.mqtt){
   info('请用系统浏览器打开 HTTPS 游戏网址');$('hostRoom')?.setAttribute('disabled','');return
  }
  net=network()
 }
 function joinView(code='',id=''){
  if(room)dispose();board('加入房间','<form id="joinForm"><p>输入 6 位房间号。扫码后已自动填好，点加入即可。</p>'+
   '<input id="inviteIn" aria-label="房间号" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" placeholder="000000" autocomplete="off">'+
   '<p class="netFoot">对局优先直连，其他参与者可能看到你的网络地址。</p>'+
   '<div class="netActions"><button id="netBack" type="button">返回</button>'+actions('netJoin','加入房间','netGold')+'</div></form>');
  $('inviteIn').value=code;$('netBack').onclick=()=>home();
  $('inviteIn').oninput=e=>e.target.value=e.target.value.replace(/\D/g,'').slice(0,6);
  $('joinForm').onsubmit=e=>{e.preventDefault();const v=$('inviteIn').value;if(!/^\d{6}$/.test(v))return info('请输入 6 位房号');create(false,v,code===v?id:'')};
  if(!code)$('inviteIn').focus();online()
 }
 async function create(host,code='',expected=''){
  online();if(!net||room)return;
  const r=room={host,id:host?0:-1,code,public:host&&isOpen,mode:selection,stage:'room',peers:new Map(),slots:[],links:new Set(),actors:new Map(),round:0,clock:0,last:performance.now(),expected,disconnected:false};
  if(host)r.slots=[{id:0,gun:pref.gun,ready:true}];
  board(host?'创建房间':'加入房间','<p>正在连接'+(host?'联机服务':'房间 '+code)+'…</p>'+actions('cancelNet','取消'));
  $('cancelNet').onclick=()=>home();
  r.timer=setInterval(()=>{
   if(room!==r)return;
   const now=performance.now();
   if(!r.connected&&now-r.last>23000)return leave(host?'联机服务暂时不可用，请重试':'未找到可加入的房间，请核对房号、版本和网络');
   if(!r.connected)return;
   if(r.stage==='room'&&$('netSlots')&&r.disconnected===net.ready){
    r.disconnected=!net.ready;refresh()
   }
   if(!r.host&&r.id>=0&&!r.slots.length&&now-r.joinAt>13000)return leave('入房未完成，请重新加入');
   if(r.host){
    for(const [id,peer] of r.peers)if(room===r&&now-peer.last>20000)drop(r,id);
    send({k:'ping'})
   }else if(now-r.last>23000)return leave('房主连接超时，请重新加入');
   if(room===r&&r.stage==='load'&&now-r.loadingAt>75000)leave('部署超时，请重新组队')
  },2000);
  try{await net.enter(r)}catch{if(room===r)leave('连接失败，请检查网络后重试')}
 }
 function dispose(){
  const r=room;
  net?.close();if(r){clearInterval(r.timer);for(const pc of r.links)pc.close()}
  net=null;room=null;
  document.body.classList.remove('lanPlaying');
  if(waitingTurn){waitingTurn='';$('turnScreen').hidden=true}
 }
 function leave(note){
  if(!room)return;
  if(state==='loading'){room.dropReason=note||'已离开房间';return}
  const wasPlaying=state!=='lobby';
  dispose();clearInput();if(wasPlaying)lobby();
  if(note)home(note);else if(!wasPlaying){$('overlay').hidden=true;dialog='';releases.lobbyCheck()}
 }
 function send(data,to){
  const r=room;if(!r)return;
  for(const [id,p] of r.peers)if(to==null||to===id)net?.send(p,data)
 }


 // The lobby uses short-lived public announcements. Frames and SDP use per-peer
 // ephemeral keys, with RTC data channels preferred for high-frequency input.
 function network(){
  const root='breakwater-ops/v19-1/',lobbyTopic=root+'rooms',bus=new Map(),list=new Map();
  const enc=new TextEncoder(),dec=new TextDecoder(),sub=crypto.subtle;
  const b64=v=>btoa(String.fromCharCode(...new Uint8Array(v)));
  const raw=v=>Uint8Array.from(atob(v),c=>c.charCodeAt(0));
  const idOK=s=>typeof s==='string'&&/^[0-9a-f]{24}$/.test(s);
  const hash=async v=>new Uint8Array(await sub.digest('SHA-256',enc.encode(root+v)));
  const digest=async v=>Array.from((await hash(v)).slice(0,12),n=>n.toString(16).padStart(2,'0')).join('');
  const roomCode=async pub=>String(100000+new DataView((await hash('code/'+pub)).buffer).getUint32(0)%900000);
  const readyKeys=(async()=>{
   const keys=await sub.generateKey({name:'ECDH',namedCurve:'P-256'},false,['deriveKey']);
   const pub=b64(await sub.exportKey('raw',keys.publicKey));
   return {priv:keys.privateKey,pub,id:await digest(pub),code:await roomCode(pub)}
  })();
  let stopped=false,closing=false,arrival=null,my=null,queryAt=0,since=Date.now(),lastNotice=0,lastJoin=0,roomTopic='',waiting=false;
  const routes=new Map(),knocking=new Set();
  function publish(c,topic,obj,reliable=false){
   if(!c?.up||!c.conn.connected)return;
   const data=JSON.stringify(obj);
   if(data.length<=30000)c.conn.publish(topic,data,{qos:reliable?1:0,retain:false})
  }
  function each(fn){for(const c of bus.values())if(c.up)fn(c)}
  function find(){
   if(stopped||Date.now()-queryAt<1400)return;queryAt=Date.now();
   each(c=>publish(c,lobbyTopic,{q:1}))
  }
  function announce(remove=false,only){
   const r=arrival;if(!r?.host||!r.connected||!my)return;
   const active=!remove&&r.stage==='room'&&r.public&&r.slots.length<max;
   if(!active&&!r.listed)return;
   r.listed=active;lastNotice=Date.now();
   const data={v:version,id:my.id,code:r.code,mode:r.mode,n:active?r.slots.length:0};
   if(only)publish(only,lobbyTopic,data);else each(c=>publish(c,lobbyTopic,data))
  }
  function browse(c,m){
   if(m.q===1){if(arrival?.public&&Date.now()-(c.lastAd||0)>650){c.lastAd=Date.now();announce(false,c)}return}
   if(arrival||m.v!==version||!idOK(m.id)||typeof m.code!=='string'||!/^[1-9]\d{5}$/.test(m.code)||!['pve','pvp'].includes(m.mode)||!Number.isInteger(m.n))return;
   if(m.n<1||m.n>=max)list.delete(m.id);
   else if(list.size<80||list.has(m.id))list.set(m.id,{id:m.id,code:m.code,mode:m.mode,n:m.n,seen:Date.now()});
   listRooms()
  }
  async function pair(id,pub,c){
   if(typeof pub!=='string'||pub.length!==88||!idOK(id)||id===my.id||await digest(pub)!==id)throw Error('invalid identity');
   const key=await sub.importKey('raw',raw(pub),{name:'ECDH',namedCurve:'P-256'},false,[]);
   const aes=await sub.deriveKey({name:'ECDH',public:key},my.priv,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
   return {tag:id,pub,aes,c,last:performance.now(),out:0,incoming:0,queued:Promise.resolve(),writing:Promise.resolve(),slow:0}
  }
  function knock(c){
   const r=arrival;
   if(!r||r.host||r.connected||!roomTopic||!my||stopped)return;
   lastJoin=Date.now();
   const ask=b=>publish(b,roomTopic,{v:version,from:my.id,pub:my.pub,to:r.expected});
   if(c)ask(c);else each(ask)
  }
  async function admit(c,m){
   const r=arrival;
   if(!r?.host||!r.connected||m.v!==version||!idOK(m.from)||m.from===my.id||m.to&&m.to!==my.id||knocking.has(m.from))return;
   const prior=routes.get(m.from);
   if(prior){if(!r.slots.some(s=>s.id===prior.num)&&Date.now()-prior.invited>1600){prior.c=c;prior.invited=Date.now();sendOne(prior,{k:'hello',v:version,id:prior.num})}return}
   if(knocking.size>10)return;
   knocking.add(m.from);
   try{
    const p=await pair(m.from,m.pub,c);
    if(stopped||room!==r||routes.has(m.from))return;
    let id=1;while(r.peers.has(id))id++;
    if(id>=max||r.stage!=='room'){sendOne(p,{k:'refuse',why:r.stage==='room'?'full':'playing'});return}
    p.invited=Date.now();p.num=id;routes.set(m.from,p);accept(r,id,p)
   }finally{knocking.delete(m.from)}
  }
  function route(p){
   if(p.c?.up)return p.c;
   return [...bus.values()].find(c=>c.up)
  }

  function sendOne(p,m){
   if(stopped||!my)return;
   const direct=p.ch?.readyState==='open'&&p.pc?.iceConnectionState!=='disconnected';
   if(direct&&m.k!=='signal'){
    if(p.ch.bufferedAmount<98304)try{p.ch.send(JSON.stringify(m));return}catch{}
    if(!m.force&&(m.k==='pos'||m.k==='world'))return
   }
   const stream=!m.force&&(m.k==='pos'||m.k==='world');
   if(stream){
    const t=performance.now();
    if(t-p.slow<(m.k==='world'?115:82)&&p.lastPause===m.pause)return;
    p.lastPause=m.pause;p.slow=t
   }
   const frame=JSON.stringify({n:++p.out,m});
   p.writing=p.writing.then(async()=>{
    const c=route(p);if(!c||stopped||stream&&c.conn.stream?.socket?.bufferedAmount>96000)return;
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const cipher=await sub.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(my.id+p.tag)},p.aes,enc.encode(frame));
    const first=m.k==='hello'||m.k==='refuse';
    publish(c,root+'in/'+p.tag,{f:my.id,key:first?my.pub:undefined,iv:b64(iv),box:b64(cipher)},!stream&&m.k!=='ping'&&m.k!=='pong')
   }).catch(()=>{})
  }
  function dispatch(p,m){
   const r=arrival;if(!r||room!==r||!m||typeof m.k!=='string'||r.peers.get(p.num)!==p)return;
   if(m.k==='bye')return drop(r,p.num);
   if(m.k==='signal')return signal(r,p,m).catch(()=>{p.pc?.close()});
   const before=r.slots.length;
   receive(r,p.num,m);
   if(r.host&&m.k==='hello'&&r.slots.length>before){startRTC(r,p)}
  }
  async function inbox(c,m){
   const r=arrival;if(!r||!idOK(m.f)||typeof m.box!=='string'||m.iv?.length!==16)return;
   let p=routes.get(m.f);
   if(!p){
    if(r.host||r.connected||waiting||!m.key||r.expected&&m.f!==r.expected||typeof m.key!=='string'||m.key.length!==88)return;
    waiting=true;
    try{
     if(await roomCode(m.key)!==r.code)return;
     p=await pair(m.f,m.key,c);p.num=0
    }finally{waiting=false}
   }
   p.queued=p.queued.then(async()=>{
    const bytes=await sub.decrypt({name:'AES-GCM',iv:raw(m.iv),additionalData:enc.encode(p.tag+my.id)},p.aes,raw(m.box));
    if(stopped||room!==r)return;
    const {n,m:packet}=JSON.parse(dec.decode(bytes));
    if(!Number.isSafeInteger(n)||n<=p.incoming)return;
    p.incoming=n;p.c=c;
    if(!r.host&&!r.connected){
     if(packet.k==='refuse')return leave(packet.why==='full'?'房间已满':'本局已经开战');
     if(packet.k!=='hello'||packet.v!==version||!validId(packet.id)||!packet.id)return;
     r.connected=true;r.joinAt=performance.now();r.peers.set(0,p);routes.set(p.tag,p)
    }
    dispatch(p,packet)
   }).catch(()=>{})
  }
  function subscribe(c,topic,done){
   c.conn.subscribe(topic,{qos:1},(error,items)=>{if(!stopped&&!closing&&!error&&items.every(i=>i.qos!==128))done()})
  }
  function locate(c){
   const r=arrival;if(!r||!my||!roomTopic||!c.up)return;
   if(!r.host)return knock(c);
   subscribe(c,roomTopic,()=>{
    if(stopped||closing||room!==r)return;
    if(!r.connected){r.connected=true;lounge()}
    announce(false,c)
   })
  }
  function connect(url){
   if(stopped||closing||bus.has(url))return;
   const c={up:false};bus.set(url,c);
   const conn=c.conn=window.mqtt.connect(url,{clientId:'bw'+token().slice(0,19),protocolVersion:4,keepalive:28,reconnectPeriod:5500,connectTimeout:13500,resubscribe:false,queueQoSZero:false,clean:true,manualConnect:true});
   conn.on('error',()=>{});
   conn.on('connect',async()=>{
    my=await readyKeys;if(stopped)return;
    subscribe(c,[lobbyTopic,root+'in/'+my.id],()=>{
     c.up=true;listRooms();
     if(arrival)locate(c);else publish(c,lobbyTopic,{q:1})
    })
   });
   conn.on('close',()=>{c.up=false;if(!stopped)listRooms()});
   conn.on('message',(topic,payload,packet)=>{
    if(stopped||closing||payload.length>30000||packet.retain)return;
    try{
     const m=JSON.parse(dec.decode(payload));if(!m||typeof m!=='object')return;
     if(topic===lobbyTopic)browse(c,m);
     else if(topic===roomTopic)admit(c,m).catch(()=>{});
     else if(topic===root+'in/'+my.id)inbox(c,m).catch(()=>{})
    }catch{}
   });
   conn.connect()
  }
  async function enter(r){
   arrival=r;my=await readyKeys;if(room!==r||stopped)return;
   if(r.host)r.code=my.code;
   roomTopic=root+'door/'+await digest('room/'+r.code);
   if(room===r&&!stopped)each(locate)
  }
  function forget(p){if(p)routes.delete(p.tag)}
  function close(){
   if(closing)return;closing=true;clearInterval(timer);
   if(arrival){announce(true);for(const p of arrival.peers.values())sendOne(p,{k:'bye'})}
   setTimeout(()=>{stopped=true;for(const c of bus.values())c.conn.end(true);bus.clear()},450)
  }
  const timer=setInterval(()=>{
   if(!arrival)listRooms();
   else if(arrival.host&&arrival.public&&arrival.stage==='room'&&Date.now()-lastNotice>7000)announce();
   else if(!arrival.host&&!arrival.connected&&Date.now()-lastJoin>2500)knock();
   if(!arrival&&!document.hidden&&Date.now()-queryAt>14000)find()
  },1000);
  connect('wss://broker.emqx.io:8084/mqtt');
  setTimeout(()=>{if(!closing)connect('wss://test.mosquitto.org:8081/mqtt')},1800);
  return {list,find,enter,close,send:sendOne,announce,forget,get ready(){return [...bus.values()].some(c=>c.up)},get slow(){return Date.now()-since>6000}}
 }


 function attach(r,p,ch){
  if(ch.label!=='ops'||p.ch){ch.close();return}
  p.ch=ch;
  ch.onmessage=e=>{
   if(room!==r||r.peers.get(p.num)!==p||typeof e.data!=='string'||e.data.length>20000)return;
   try{
    const m=JSON.parse(e.data);
    if(m.k==='bye')return drop(r,p.num);
    if(m.k!=='signal')receive(r,p.num,m)
   }catch{}
  };
  ch.onclose=()=>{if(p.ch===ch)p.ch=null};
  ch.onerror=()=>ch.close()
 }
 function link(r,p){
  const pc=p.pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]});
  r.links.add(pc);
  pc.ondatachannel=e=>attach(r,p,e.channel);
  pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'){pc.close();p.ch=null}};
  return pc
 }
 async function describe(r,p,desc){
  const pc=p.pc;await pc.setLocalDescription(desc);
  if(pc.iceGatheringState!=='complete')await new Promise(resolve=>{
   const timer=setTimeout(resolve,2800);
   pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete'){clearTimeout(timer);resolve()}}
  });
  if(room===r&&r.peers.get(p.num)===p&&pc.localDescription)net.send(p,{k:'signal',sdp:pc.localDescription.sdp})
 }
 async function startRTC(r,p){
  try{
   const pc=link(r,p);attach(r,p,pc.createDataChannel('ops'));
   await describe(r,p,await pc.createOffer())
  }catch{p.pc?.close()}
 }
 async function signal(r,p,m){
  if(p.signaled||typeof m.sdp!=='string'||m.sdp.length>10000||!/^m=application /m.test(m.sdp)||/^m=(?!application )/m.test(m.sdp))return;
  p.signaled=true;
  const pc=r.host?p.pc:link(r,p);
  await pc.setRemoteDescription({type:r.host?'answer':'offer',sdp:m.sdp});
  if(!r.host)await describe(r,p,await pc.createAnswer())
 }

 function accept(r,id,peer){
  if(!r.host||!validId(id)||id===0||r.stage!=='room'||r.peers.has(id))return;
  peer.last=performance.now();r.peers.set(id,peer);
  send({k:'hello',id,v:version},id)
 }
 function drop(r,id){
  if(room!==r||!r.peers.has(id))return;
  const peer=r.peers.get(id);net?.forget(peer);r.peers.delete(id);peer.pc?.close();if(peer.pc)r.links.delete(peer.pc);
  if(!r.host)return leave('房主已离开，连接结束');
  r.slots=r.slots.filter(p=>p.id!==id);
  if(r.stage==='room'){roster();return}
  if(r.stage==='over'){if(r.slots.length>=2)rematch();else{info('其他玩家已离开，请返回大厅');if($('again'))$('again').disabled=true}return}
  const a=r.actors.get(id);if(a){a.gone=true;a.hp=0;hideActor(a)}
  if(r.slots.length<2)return leave('其他玩家已离开，本局结束');
  if(r.stage==='load')beginIfReady();
  if(r.stage==='play'){msg(name(id)+' 已离开');snapshot()}
 }

 function lounge(){
  const r=room,host=r.host;
  board(label(r.mode),'<div class="netMeta"><b>房间　<span id="roomNumber">'+r.code+'</span></b>'+(host?actions('visibility',r.public?'公开房间 ▾':'仅凭房号 ▾'):'')+'<span id="netCount"></span></div>'+
   '<div id="netSlots"></div><div id="netGuns">'+guns.map((g,i)=>'<button data-kit="'+i+'">'+g.name+'</button>').join('')+'</div>'+
   '<div class="netActions">'+actions('addPeer','扫码加入')+actions('netGo',host?'开始行动':'准备','netGold')+'</div>');
  if(host)$('visibility').onclick=()=>{
   isOpen=r.public=!r.public;
   $('visibility').textContent=r.public?'公开房间 ▾':'仅凭房号 ▾';
   net.announce(!r.public);refresh()
  };
  $('netGuns').onclick=e=>{
   const b=e.target.closest('[data-kit]');if(!b||r.stage!=='room')return;
   const gun=+b.dataset.kit;if(host){r.slots[0].gun=gun;roster()}else send({k:'kit',gun})
  };

  $('addPeer').onclick=()=>{
   board('扫码加入房间','<div class="netQR"><canvas id="roomQR" aria-label="房间二维码"></canvas><div><strong>'+r.code+'</strong><p>用手机相机扫码，在系统浏览器打开，点「加入房间」。也可以输入上方房号。</p>'+actions('netBack','返回房间','netGold')+'</div></div>');
   $('netBack').onclick=lounge;
   window.roomQR($('roomQR'),base()+'#ROOM-'+r.code)
  };
  $('netGo').onclick=()=>{
   if(!host){
    gyro.arm();const button=$('netGo');button.disabled=true;send({k:'ready'});
    setTimeout(()=>{if(room===r&&button===$('netGo')&&button.disabled){button.disabled=false;info('等待确认超时，请重试')}},5000);return
   }
   if(canStart(r))startRound(r)
  };
  refresh()
 }
 const canStart=r=>r.slots.length>=2&&r.slots.every(s=>s.ready);
 function refresh(){
  const r=room;if(!$('netSlots')||r.stage!=='room')return;
  const me=r.slots.find(s=>s.id===r.id);if(!me)return;
  $('netCount').textContent=r.slots.length+' / '+max+' 人';
  $('netSlots').innerHTML=r.slots.map(s=>'<div class="'+(s.id===r.id?'self':'')+'"><b>'+(s.id===0?'房主':name(s.id))+(s.id===r.id?' · 我':'')+'</b><span>'+guns[s.gun].name+'</span><em>'+(s.ready?'就绪':'等待')+'</em></div>').join('');
  for(const b of $('netGuns').children)b.setAttribute('aria-pressed',String(+b.dataset.kit===me.gun));
  if($('addPeer'))$('addPeer').disabled=r.slots.length>=max;
  $('netGo').disabled=r.host&&!canStart(r);
  if(!r.host)$('netGo').textContent=me.ready?'取消准备':'准备';
  if(r.disconnected)return info('房间服务正在重连，已直连的玩家可继续游戏');
  info(r.host?(canStart(r)?'全员就绪，房主可以开始行动':r.slots.length===1?(r.public?'已公开，其他玩家可从列表加入':'未公开，队友可扫码或输入房号加入'):'等待其他玩家准备'):(me.ready?'等待房主开始，请保持此页在前台':'选择武器后点准备，武器仅本局生效'))
 }
 function roster(){
  const r=room;send({k:'roster',mode:r.mode,slots:r.slots});refresh();net?.announce()
 }
 function validSlots(slots){return Array.isArray(slots)&&slots.length>=1&&slots.length<=max&&slots.every(s=>s&&validId(s.id)&&weapon(s.gun)===s.gun)&&new Set(slots.map(s=>s.id)).size===slots.length}
 function receive(r,id,m){
  if(!m||typeof m!=='object'||!validId(id)||room!==r)return;
  if(r.host){
   const p=r.peers.get(id);if(!p)return;p.last=performance.now();
   let slot=r.slots.find(s=>s.id===id);
   if(r.stage==='room'){
    if(m.k==='hello'&&!slot&&m.v===version){r.slots.push({id,gun:weapon(m.gun),ready:false});return roster()}
    if(!slot)return;
    if(m.k==='kit'){slot.gun=weapon(m.gun);slot.ready=false;roster()}
    if(m.k==='ready'){slot.ready=!slot.ready;roster()}
    return
   }
   if(!slot||m.round!==r.round)return;
   if(m.k==='loaded'&&r.stage==='load'){slot.loaded=true;beginIfReady()}
   if(m.k==='pause'){slot.paused=!!m.value;if(r.stage==='play')snapshot();return}
   if(m.k==='again'&&r.stage==='over'){slot.again=true;return rematch()}
   if(r.stage!=='play')return;
   const a=r.actors.get(id);
   if(!a||a.gone||a.hp<=0||a.life!==m.life||slot.paused||frozen())return;
   if(m.k==='pos'||m.k==='shot'){
    if(!validPose(m.p))return;
    const elapsed=clamp(r.clock-a.moved,0,.65);
    if(Math.hypot(a.x-m.p[0],a.z-m.p[1])>elapsed*9+1.4||occupied(m.p[0],m.p[1],m.p[4],.31))return;
    setPose(a,m.p);a.moved=r.clock;
    if(m.k==='shot'&&Number.isFinite(m.yaw)&&Number.isFinite(m.pitch)&&Math.abs(wrap(m.yaw-a.yaw))<.08&&Math.abs(m.pitch-a.pitch)<.08)resolveShot(a,m.yaw,m.pitch)
   }
   if(m.k==='med')heal(a)
  }else{
   if(id!==0)return;
   r.last=performance.now();
   if(m.k==='ping')return send({k:'pong'});
   if(m.k==='hello'&&r.id===-1&&validId(m.id)&&m.id>0){
    if(m.v!==version)return leave('请先更新到相同游戏版本');
    r.id=m.id;r.code=r.code||'';return send({k:'hello',gun:pref.gun,v:version})
   }
   if(m.k==='roster'&&r.stage==='room'&&validSlots(m.slots)&&m.slots.some(s=>s.id===r.id)){
    r.mode=m.mode==='pvp'?'pvp':'pve';r.slots=m.slots;
    if($('netSlots'))refresh();else if(!$('roomQR'))lounge();return
   }
   if(m.k==='start'&&(r.stage==='room'||r.stage==='over')&&validSlots(m.slots)&&m.slots.some(s=>s.id===r.id)&&Number.isInteger(m.round)&&m.round>r.round){
    r.slots=m.slots;r.round=m.round;return deploy(r)
   }
   if(m.round!==r.round)return;
   if(m.k==='begin'&&r.stage==='load'&&r.localReady){r.stage='play';r.clock=0;return}
   if(m.k==='world'&&r.stage==='play')applyWorld(r,m);
   if(m.k==='hit'&&r.stage==='play')feedback(m);
   if(m.k==='done'&&r.stage==='play'&&['clear','wipe','time','score'].includes(m.why))results(m.why)
  }
 }
 function startRound(r){
  r.round++;r.slots=r.slots.map(({id,gun})=>({id,gun,ready:true}));
  net.announce(true);
  for(const [id,p] of r.peers)if(!r.slots.some(s=>s.id===id)){
   net.send(p,{k:'bye'});net.forget(p);r.peers.delete(id)
  }
  send({k:'start',slots:r.slots,round:r.round});deploy(r)
 }
 function deploy(r){
  r.stage='load';r.loadingAt=performance.now();r.localReady=false;r.clock=0;r.next=0;r.playersPaused=false;r.actors.clear();
  r.gun=r.slots.find(s=>s.id===r.id).gun;
  r.limit=r.mode==='pvp'?300:480;
  document.body.classList.add('lanPlaying');launchAction()
 }
 function loaded(){
  const r=room;if(!r)return;
  if(r.dropReason)return leave(r.dropReason);
  r.localReady=true;
  if(r.host){r.slots[0].loaded=true;beginIfReady()}
  else send({k:'loaded',round:r.round})
 }
 function beginIfReady(){
  const r=room;if(!r.localReady||!r.slots.every(s=>s.loaded)||r.stage!=='load')return;
  r.stage='play';send({k:'begin',round:r.round});snapshot()
 }
 function pauseLocal(value){
  const r=room;if(!r||r.stage==='over'||r.stage==='room')return;
  if(r.host)r.slots[0].paused=value;else send({k:'pause',round:r.round,value});
  if(r.host&&r.stage==='play')snapshot()
 }
 function frozen(){
  const r=room;return r.stage!=='play'||(r.host?r.slots.some(s=>s.paused):r.playersPaused)
 }
 function pausedMenu(){
  const r=room;
  const ranks=[...r.actors.values()].filter(a=>!a.gone).sort((a,b)=>b.kills-a.kills).map(a=>'<div class="'+(a.id===r.id?'self':'')+'"><b>'+name(a.id)+'</b><span>'+guns[a.gun].name+'</span><em>'+a.kills+' / '+a.deaths+'</em></div>').join('');
  show('pause','联机暂停','<div id="netMenu"><div class="netMeta"><b>'+label(r.mode)+'</b><span>击败 / 阵亡</span></div><div id="netSlots">'+ranks+'</div><p>全员暂停，继续后同步恢复。</p></div>'+btn('resume','继续行动')+btn('pset','设置','alt')+btn('abort',r.host?'解散房间':'退出房间','alt'));
  $('resume').onclick=resume;$('pset').onclick=settings;
  $('abort').onclick=()=>{show('abort',r.host?'确认解散房间？':'确认退出房间？',btn('giveup','确认退出')+btn('cancel','取消','alt'));$('giveup').onclick=()=>leave();$('cancel').onclick=pausedMenu}
 }
 const spawns=[[0,33],[1,-23],[-33,6],[32,6],[-18,-17],[19,14],[-18,32],[23,-32]];
 function place(a,first){
  const r=room;
  let pt=r.mode==='pve'?[a.id%4*1.5-2.25,33+Math.floor(a.id/4)*2]:spawns[a.id];
  if(!first&&r.mode==='pvp'){
   const other=[...r.actors.values()].filter(b=>b!==a&&b.hp>0&&!b.gone);
   const safety=q=>Math.min(90,...other.map(b=>Math.hypot(q[0]-b.x,q[1]-b.z)));
   pt=spawns.slice().sort((x,y)=>safety(y)-safety(x))[0]
  }
  const p=closestFloor({x:pt[0],z:pt[1]},5)||{x:0,z:33};
  Object.assign(a,{x:p.x,z:p.z,yaw:Math.atan2(-p.x,p.z),pitch:-.045,height:0,crouch:0,walk:0,running:0,aim:0,hp:100,med:3,armor:0,life:a.life+1,spawn:r.clock+(first?0:2),revive:0,moved:r.clock,lastShot:-3,rounds:guns[a.gun].size,noisePulse:null,soundT:0});
  if(a.id===r.id)spawnLocal(a)
 }
 function spawnLocal(a){
  const g=game;clearInput();resetMotor(g);initTravel(g);
  Object.assign(g,{x:a.x,z:a.z,yaw:a.yaw,pitch:a.pitch,hp:100,med:3,ammo:g.gun.size,reserve:g.gun.size*12,cd:0,action:null,hurt:0,hit:0,aim:0,recoil:0,stamina:100,pendingPitch:0,pendingYaw:0,killT:0,lastShotTime:-2});
  if(state==='playing')gyro.play()
 }
 function setup(g){
  const r=room;
  g.gun={...guns[r.gun]};g.maxArmor=g.armor=0;g.speed=1;g.vault={open:true};g.redT=0;
  g.guards=[];g.crates=[];g.people=[];resetMotor(g);initTravel(g);
  if(r.mode==='pve'){
   const spots=[[1,14],[-16,9],[16,-1],[7,-19],[25,-23],[-18,-15],[25,18],[-6,-5],[-8,-27],[32,3],[-28,1],[12,21],[2,-10],[15,-31],[-18,26]];
   g.guards=spots.slice(0,Math.min(15,5+2*r.slots.length)).map(([x,z],i)=>guard(x,z,i));
   const boss=guard(0,-22,99);boss.boss=true;boss.hp=boss.base=180+r.slots.length*55;boss.p.scale.setScalar(1.07);g.guards.push(boss);
   deploySquad(g)
  }
  for(const s of r.slots){
   const a={id:s.id,gun:s.gun,life:0,kills:0,deaths:0,shout:0,guards:g.guards,shelters:g.shelters};
   r.actors.set(s.id,a);place(a,true);
   if(s.id!==r.id){
    const e=a.mesh=guard(a.x,a.z,s.id+1);e.hp=e.base=100;e.reloadDuration=1.55;e.aimPose=.65;
    e.p.traverse(o=>o.castShadow=false);g.people.push(e)
   }
  }
 }
 function pose(g){return [g.x,g.z,g.yaw,g.pitch,g.height,g.crouch,g.walk||0,g.running,g.aim,g.reload||g.action?.kind==='reload'?1:0]}
 function validPose(p){return Array.isArray(p)&&p.length===10&&p.every(Number.isFinite)&&Math.abs(p[0])<=40&&Math.abs(p[1])<=40&&Math.abs(p[3])<=1.5&&p[4]>=0&&p[4]<7&&p.slice(5).every(v=>v>=0&&v<=1.01)}
 function setPose(a,p){
  [a.x,a.z,a.yaw,a.pitch,a.height,a.crouch,a.walk,a.running,a.aim,a.reload]=p;
  a.crouched=a.crouch>.5
 }
 function hideActor(a){if(a.mesh)a.mesh.p.visible=false}
 function animate(e,x,z,yaw,pace,crouch,pitch,aim,flash,dt,height=0){
  const d=Math.hypot(x-e.x,z-e.z),ease=d>3?1:1-Math.exp(-dt*28);
  e.x+=(x-e.x)*ease;e.z+=(z-e.z)*ease;e.face=yaw;e.p.rotation.y=pi-yaw;e.pace+=pace*dt*10;e.stance=crouch;e.aimPitch=-pitch;e.aimPose=aim;e.flash=flash;
  poseRanger(e,pace,dt);e.p.position.y=height
 }
 function drawActors(dt){
  const r=room;if(!r||!r.localReady)return;
  for(const a of r.actors.values()){
   const e=a.mesh;if(!e)continue;
   e.p.visible=!a.gone&&a.hp>0;if(!e.p.visible)continue;
   e.reloadT=a.reload?.7:0;e.hp=a.hp;
   animate(e,a.x,a.z,a.yaw,a.walk,a.crouch,a.pitch,.65+.35*a.aim,a.shout-r.clock,dt,a.height)
  }
  if(!r.host)for(const e of game.guards){
   const p=e.net;if(!p||!e.hp)continue;
   animate(e,p[0],p[1],p[2],p[4],p[5],-p[6],p[7],p[8],dt)
  }
 }
 function target(e){
  let best=Infinity,who=null;
  for(const a of room.actors.values()){
   if(a.gone||!a.hp||a.spawn>room.clock)continue;
   let score=dist(a,e)+(a.soundT>0?-4:0)+(e.focus===a.id?-2:0);
   if(score<best+22&&canSeePlayer(e,a))score-=22;
   if(score<best){best=score;who=a}
  }
  if(who)e.focus=who.id;
  return who
 }
 function heal(a){if(a.hp>0&&a.hp<100&&a.med>0&&room.clock-(a.healedAt??-3)>=1.98){a.healedAt=room.clock;a.med--;a.hp=Math.min(100,a.hp+60)}}
 function medic(){
  const r=room,a=r.actors.get(r.id);
  if(r.host)heal(a);else send({k:'med',round:r.round,life:a.life});
  msg('治疗完成',green)
 }
 function death(a,by){
  const r=room;a.hp=0;a.deaths++;a.revive=r.clock+(r.mode==='pve'?7:3);
  if(by)by.kills++;
  if(a.id===r.id){clearInput();game.action=null}
 }
 function feedback(m){
  const g=game;
  if(m.by===room.id){
   g.hit=.14;g.critical=!!m.head;g.lethal=!!m.dead;tone(1500,.09,.13,490,.04);
   if(m.dead){g.killT=1.5;g.killText=m.mob?'击败守卫':'击败对手';g.kills=m.kills}
  }
  if(m.to===room.id&&!m.mob){g.hurt=.52;g.from=Number.isFinite(m.from)?m.from:0;tone(125,.2,.2,42)}
  if(m.mob&&game.guards[m.to]){const e=game.guards[m.to];e.hit=.22;e.lastHit=Number(m.damage)||0}
 }
 function hit(by,to,damage,head,mob,from){
  const m={k:'hit',round:room.round,by:by?.id??-1,to:mob?game.guards.indexOf(to):to.id,damage,head,mob,dead:to.hp<=0,kills:by?.kills||0,from};
  feedback(m);send(m)
 }
 function hurt(a,e,damage){
  if(!a.hp||a.spawn>room.clock)return;
  a.hp=Math.max(0,a.hp-damage);if(!a.hp)death(a);hit(null,a,damage,false,false,bearing(a,e))
 }
 function resolveShot(a,yaw,pitch){
  const r=room,w=guns[a.gun];
  if(!a.hp||r.clock-a.lastShot<w.delay-.032)return;
  if(r.clock-a.lastShot>=w.load)a.rounds=w.size;
  if((a.rounds??w.size)<=0)return;
  a.rounds=(a.rounds??w.size)-1;
  a.lastShot=r.clock;a.spawn=0;a.shout=r.clock+.09;a.soundT=.6;a.noisePulse={x:a.x,z:a.z,at:r.clock};
  const dx=Math.sin(yaw),dz=-Math.cos(yaw),dy=Math.tan(pitch),y=eyeY(a);
  let reach=wallRay(a.x,y,a.z,dx,dy,dz,100),victim,head=false;
  const mob=r.mode==='pve';
  for(const b of mob?game.guards:r.actors.values()){
   if(b===a||b.hp<=0||b.gone||b.spawn>r.clock)continue;
   const x=b.x-a.x,z=b.z-a.z,d=x*dx+z*dz,side=Math.abs(x*dz-z*dx);
   const h=(y+dy*d-(b.height||0))/(b.boss?1.07:1)+(mob?.36*b.stance:.63*b.crouch);
   if(d<=.01||d>=reach||h<.02||h>1.94||side>(h>1.51?.245:.41))continue;
   reach=d;victim=b;head=h>1.52
  }
  if(a.id!==r.id&&dist(a,game)<35)bang(false);
  if(!victim)return;
  const damage=Math.round(w.dmg*(head?2.5:1));
  victim.hp=Math.max(0,victim.hp-damage);
  if(mob){victim.alert=6;victim.wasHit=true;if(!victim.hp){a.kills++;victim.f.visible=false}}
  else if(!victim.hp)death(victim,a);
  hit(a,victim,damage,head,mob,bearing(victim,a))
 }
 function shot(yaw,pitch){
  const r=room,a=r.actors.get(r.id),p=pose(game);
  if(r.host){setPose(a,p);resolveShot(a,yaw,pitch)}
  else send({k:'shot',round:r.round,life:a.life,p,yaw,pitch})
 }


 function snapshot(force=false){
  const r=room;if(!r||!r.host||!r.localReady)return;
  const people=[...r.actors.values()].filter(a=>!a.gone).map(a=>[a.id,pose(a),a.hp,a.kills,a.deaths,a.life,a.revive,a.spawn,a.shout,a.med]);
  const bots=game.guards.map(e=>[e.x,e.z,e.face,e.hp,e.runSpeed||0,e.stance,e.aimPitch||0,e.aimPose,e.flash,e.alert,e.reloadT]);
  const frame={k:'world',force,round:r.round,t:r.clock,pause:frozen(),people,bots};
  send(JSON.parse(JSON.stringify(frame,(_,v)=>typeof v==='number'?Math.round(v*1000)/1000:v)))
 }
 function applyWorld(r,m){
  if(!Array.isArray(m.people)||m.people.length>max||!Array.isArray(m.bots)||m.bots.length!==game.guards.length||!Number.isFinite(m.t)||m.t<r.clock-.005)return;
  if(!m.people.every(p=>Array.isArray(p)&&p.length===10&&r.actors.has(p[0])&&validPose(p[1])&&p.slice(2).every(Number.isFinite))||!m.bots.every(p=>Array.isArray(p)&&p.length===11&&p.every(Number.isFinite)))return;
  r.clock=m.t;r.playersPaused=!!m.pause;
  for(const a of r.actors.values())a.gone=true;
  for(const [id,p,hp,kills,deaths,life,revive,spawn,shout,med] of m.people){
   const a=r.actors.get(id),fresh=a.life!==life;
   if(id!==r.id||fresh)setPose(a,p);
   if(shout>a.shout&&id!==r.id&&dist(a,game)<35)bang(false);
   if(id===r.id&&a.hp>0&&hp<=0){clearInput();game.action=null}
   Object.assign(a,{hp,kills,deaths,life,revive,spawn,shout,med,gone:false});
   if(id===r.id&&fresh)spawnLocal(a)
  }
  for(let i=0;i<m.bots.length;i++){
   const e=game.guards[i],p=e.net=m.bots[i];
   if(p[8]>e.flash&&dist(e,game)<28)bang(false);
   e.hp=p[3];e.flash=p[8];e.alert=p[9];e.reloadT=p[10];if(!e.hp)e.p.visible=e.shade.visible=false
  }
  syncLocal()
 }
 function syncLocal(){
  const a=room.actors.get(room.id);game.hp=a.hp;game.kills=a.kills;game.med=a.med;game.t=room.clock
 }
 function live(){return room&&['load','play'].includes(room.stage)}
 function canAct(){return !live()||(!frozen()&&room.actors.get(room.id)?.hp>0&&room.clock>=0)}
 function step(dt){
  const r=room;
  if(!r.localReady||frozen())return false;
  const a=r.actors.get(r.id);
  if(r.host){
   r.clock+=dt;
   for(const b of r.actors.values()){
    if(b.gone)continue;
    if(b.hp<=0&&r.clock>=b.revive)place(b,false);
    b.t=r.clock;b.soundT=Math.max(0,b.soundT-dt)
   }
   if(a.hp>0)setPose(a,pose(game));
   if(r.mode==='pve'){
    for(const e of game.guards){
     if(e.hp<=0)updateEnemy(e,dt,game);
     else{
      if(!e.focusAt||r.clock>e.focusAt||!e.victim?.hp||e.victim.gone){e.victim=target(e);e.focusAt=r.clock+.16}
      if(e.victim)updateEnemy(e,dt,e.victim)
     }
    }
   }
   const why=r.mode==='pve'?(game.guards.every(e=>e.hp<=0)?'clear':[...r.actors.values()].every(b=>b.gone||b.hp<=0)?'wipe':''):[...r.actors.values()].some(b=>!b.gone&&b.kills>=5)?'score':'';
   if(why||r.clock>=r.limit){snapshot(true);results(why||'time');return false}
  }else for(const e of game.guards)e.hit=Math.max(0,e.hit-dt);
  syncLocal();
  const now=performance.now();
  if(now>=r.next){
   r.next=now+40;
   if(r.host)snapshot();else if(a.hp>0)send({k:'pos',round:r.round,life:a.life,p:pose(game)})
  }
  if(!game.reserve&&!game.ammo){game.reserve=game.gun.size*3;msg('已补充备用弹药',green)}
  if(a.hp<=0){game.hurt=0;game.hit=0;game.muzzle=0;return false}
  return true
 }
 function results(why){
  const r=room;if(!r||r.stage==='over')return;
  r.stage='over';if(r.host)send({k:'done',round:r.round,why});
  state='result';waitingTurn='';$('turnScreen').hidden=true;clearInput();hideRelic();if(document.pointerLockElement)document.exitPointerLock();
  const list=[...r.actors.values()].filter(a=>!a.gone).sort((a,b)=>b.kills-a.kills||a.deaths-b.deaths);
  const winners=list.filter(a=>a.kills===list[0]?.kills);
  const title=r.mode==='pve'?(why==='clear'?'协同清剿成功':why==='time'?'行动超时':'小队全员阵亡'):winners.length>1?'本局平分':winners[0]?.id===r.id?'对战胜利':'对战结束';
  show('result',title,'<div id="netMenu"><div class="netMeta"><b>'+label(r.mode)+'</b><span>击败 / 阵亡</span></div><div id="netSlots">'+list.map(a=>'<div class="'+(a.id===r.id?'self':'')+'"><b>'+name(a.id)+(a.id===r.id?' · 我':'')+'</b><span>'+guns[a.gun].name+'</span><em>'+a.kills+' / '+a.deaths+'</em></div>').join('')+'</div><div class="netActions">'+actions('out','离开房间')+actions('again','再来一局','netGold')+'</div><div id="netInfo" role="status">联机战绩独立，不影响单人仓库</div></div>',false);
  $('out').onclick=()=>leave();$('again').onclick=()=>{
   $('again').disabled=true;info('等待其他玩家确认…');
   if(r.host){r.slots[0].again=true;rematch()}else send({k:'again',round:r.round})
  }
 }
 function rematch(){
  const r=room;if(r.slots.length>=2&&r.slots.every(s=>s.again))startRound(r)
 }
 function icons(xx,zz,diamond){
  const r=room;
  for(const a of r.actors.values())if(a.id!==r.id&&a.hp>0&&!a.gone&&(r.mode==='pve'||r.clock%6<1.45))diamond(xx(a.x),zz(a.z),r.mode==='pve'?green:red,5)
  if(r.mode==='pve'&&game.guards.filter(e=>e.hp>0).length<=3)for(const e of game.guards)if(e.hp>0)diamond(xx(e.x),zz(e.z),red,4)
 }
 function hud(mx,top,txt,small){
  const r=room,a=r.actors.get(r.id),people=[...r.actors.values()].filter(b=>!b.gone),coop=r.mode==='pve';
  txt(clock(Math.ceil(Math.max(0,r.limit-r.clock))),mx,top+12,small?19:25,white);
  txt(coop?'PvE · 剩余 '+game.guards.filter(e=>e.hp>0).length:'PvP · '+a.kills+' / 5',mx,top+38,small?13:16,coop?green:gold);
  txt(coop?'存活 '+people.filter(b=>b.hp>0).length+' / '+people.length:'领先 '+Math.max(0,...people.map(b=>b.kills))+' 分',mx,top+59,small?12:14,white);
 }
 function overlay(c,w,h,txt,rect,screen){
  const r=room,a=r.actors.get(r.id),coop=r.mode==='pve';
  for(const b of r.actors.values()){
   if(!b.mesh||b.hp<=0||b.gone)continue;
   const [u,v,ok]=screen(b.mesh,2.15+b.height-b.crouch*.34);
   if(!ok||!coop&&(!rayOpen(game,eyeY(game),b,eyeY(b))||dist(b,game)>36))continue;
   const ink=coop?green:red;
   txt((coop?'队友 ':'敌方 ')+(b.id+1)+' · '+Math.round(dist(b,game))+'m',u,v-11,12,ink,'center');
   rect(u-22,v,44,4,'#021019cf');rect(u-22,v,.44*b.hp,4,ink)
  }
  const note=r.stage==='load'?'等待全员完成部署':frozen()?'有玩家暂停 · 等待继续':!a.hp?'复活倒计时  '+Math.ceil(a.revive-r.clock)+' 秒':a.spawn>r.clock?'出生保护 · 开火解除':'';
  if(note){rect(w/2-114,h*.32-18,228,36,'#061826e6');txt(note,w/2,h*.32,15,gold,'center')}
 }

 function boot(){
  $('lanButton').onclick=()=>home();
  function incoming(){
   if(!/^#ROOM-[1-9][0-9]{5}$/.test(location.hash)||room)return;
   const code=location.hash.slice(6);
   try{history.replaceState(null,'',location.pathname+location.search)}catch{}
   const t=setInterval(()=>{if(window.gameReady&&$('loading').hidden){clearInterval(t);if(state==='lobby'&&(!dialog||dialog==='network')&&!room)joinView(code)}},200)
  }
  incoming();window.addEventListener('hashchange',incoming);
  window.addEventListener('pagehide',()=>{if(room)leave();else if(net)dispose()});
  window.addEventListener('pageshow',e=>{if(e.persisted&&dialog==='network'&&!room)home()})
 }
 return {boot,live,leave,dispose,setup,loaded,step,shot,hurt,medic,canAct,drawActors,hud,icons,overlay,pauseLocal,pausedMenu,
  gun:()=>live()?room.gun:pref.gun,has:()=>!!room,mode:()=>room?.mode,phase:()=>room?.stage}
})();
lan.boot();

window.gameReady=true;
