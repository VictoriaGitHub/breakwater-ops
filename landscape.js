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
 if(touch){askLandscape();if(innerHeight>innerWidth&&!manualTurn){awaitTurn('start');return}}
 enterField()
}
function continueAction(){
 if(waitingTurn)return;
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
 $('touch').style.setProperty('--bottom',(screenInfo.bottom+base)+'px'); document.body.classList.toggle('shortField',screenH<340);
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
function settingsRow(key,title,choices){
 return '<div class="touchOption"><b>'+title+'</b><div>'+choices.map(([value,label])=>'<button data-option="'+key+'" data-choice="'+value+'" aria-pressed="'+(!!pref[key]===value)+'">'+label+'</button>').join('')+'</div></div>'
}
function mobileOptions(){
 if(!touch)return '';
 pref.leftShot??=true;
 return '<div id="thumbSettings">'+settingsRow('fixedPad','移动摇杆',[[false,'浮动'],[true,'固定']])+settingsRow('holdAim','开镜方式',[[false,'点按'],[true,'按住']])+settingsRow('leftShot','开火布局',[[false,'双指'],[true,'三指']])+settingsRow('quickADS','右键开火',[[false,'腰射'],[true,'开镜射击']])+
 '<label>按键大小<input id="hudSize" type="range" min="85" max="120" step="5" value="'+(pref.hudSize??100)+'"><b>'+(pref.hudSize??100)+'%</b></label><label>按键透明度<input id="hudAlpha" type="range" min="0" max="55" step="5" value="'+(100-(pref.hudAlpha??85))+'"><b>'+(100-(pref.hudAlpha??85))+'%</b></label></div>'
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-option]');if(!b)return;
 pref[b.dataset.option]=b.dataset.choice==='true';
 for(const a of b.parentNode.children)a.setAttribute('aria-pressed',a===b?'true':'false');
 save();refreshControls();syncLayout()
});
document.addEventListener('input',e=>{
 const a=e.target;if(!['hudSize','hudAlpha'].includes(a.id))return;
 pref[a.id]=a.id==='hudAlpha'?100-Number(a.value):Number(a.value);
 a.nextElementSibling.textContent=a.value+'%';save();refreshControls();syncLayout()
});
function resetThumbs(){
 fingers.clear();shooters.clear();motionFinger=null;
 $('pad').style.removeProperty('transform');$('pad').classList.remove('boost');
 for(const b of document.querySelectorAll('.pressed'))b.classList.remove('pressed')
}
function stickMove(x,y,f){
 let dx=x-f.cx,dy=y-f.cy,r=f.d*.33,len=Math.hypot(dx,dy),force=clamp((len/r-.105)/.895,0,1);
 if(!len||!force)joy=[0,0];else joy=[dx*force/len,dy*force/len];
 $('nub').style.transform='translate('+joy[0]*r+'px,'+joy[1]*r+'px)';
 $('pad').classList.toggle('boost',force>.93&&!ads&&!game.crouched&&!game.tired)
}
function makeStick(e,floating){
 if(motionFinger!==null||state!=='playing'||!touch)return;
 const [x,y]=localPoint(e),p=$('pad'),d=p.offsetWidth;
 const baseX=p.offsetLeft+d/2,baseY=p.offsetTop+d/2;
 let cx=floating?clamp(x,screenInfo.left+d*.51,Math.max(screenInfo.left+d*.51,screenW*.32)):baseX;
 let cy=floating?clamp(y,Math.min(screenH*.58,screenH-screenInfo.bottom-d/2),screenH-screenInfo.bottom-d/2):baseY;
 const f={type:'stick',cx,cy,d};
 motionFinger=e.pointerId;fingers.set(e.pointerId,f);e.currentTarget.setPointerCapture(e.pointerId);
 p.style.transform='translate('+(cx-baseX)+'px,'+(cy-baseY)+'px)';stickMove(x,y,f)
}
$('pad').onpointerdown=e=>makeStick(e,false);
$('pad').onpointermove=$('pad').onlostpointercapture=null;
const oldViewDown=$('view').onpointerdown;
$('view').onpointerdown=e=>{
 const [x,y]=localPoint(e);
 if(touch&&state==='playing'&&!pref.fixedPad&&x<screenW*.35&&y>screenH*.37&&motionFinger===null)return makeStick(e,true);
 oldViewDown(e)
};
function bindGun(b,type){
 b.onpointerdown=e=>{
  if(state!=='playing'||!touch)return;
  const id=e.pointerId,[x,y]=localPoint(e);
  if([...fingers.values()].some(f=>f.el===b))return;
  b.setPointerCapture(id);b.classList.add('pressed');
  const f={type,x,y,el:b};fingers.set(id,f);
  if(type==='aim'){if(pref.holdAim)ads=true;else ads=!ads;return}
  if(type==='fire'&&pref.quickADS&&!ads){f.autoAim=true;ads=true}
  shooters.add(id);pressFire()
 };
 b.onpointermove=b.onlostpointercapture=null
}
bindGun(byAct('fire'),'fire');bindGun($('leftShot'),'left');bindGun(byAct('aim'),'aim');
window.addEventListener('pointermove',e=>{
 const f=fingers.get(e.pointerId);if(!f||state!=='playing'||!touch)return;
 const [x,y]=localPoint(e);
 if(f.type==='stick')return stickMove(x,y,f);
 if(f.type!=='left'){tilt(x-f.x,y-f.y,2.08);f.x=x;f.y=y}
});
function liftThumb(e){
 const f=fingers.get(e.pointerId);if(!f)return;
 fingers.delete(e.pointerId);f.el?.classList.remove('pressed');
 if(f.type==='stick'){motionFinger=null;joy=[0,0];$('nub').style.transform='';$('pad').style.removeProperty('transform');$('pad').classList.remove('boost')}
 if(f.type==='aim'&&pref.holdAim||f.autoAim)ads=false;
 if(shooters.delete(e.pointerId))fire=shooters.size>0
}
for(const name of ['pointercancel','pointerup','lostpointercapture'])document.addEventListener(name,liftThumb,true);
function syncActionIcons(){
 const q=byAct('use'),d=byAct('duck'),box=game.action?null:near();
 setGlyph(d,game.crouched?'stand':'duck',game.crouched?'站立':'蹲下');
 setGlyph(q,game.action?'cancel':'use',game.action?'取消':box?.vault?'开锁':'搜索');
 q.classList.toggle('ready',!!box&&!game.action);q.classList.toggle('cancel',!!game.action);
 byAct('med').classList.toggle('ready',game.hp<65&&game.med>0);
 byAct('reload').classList.toggle('ready',game.ammo<6&&game.reserve>0)
}
refreshControls();

touch=pref.device==='mobile'||(pref.device!=='pc'&&systemTouch.matches);
deviceUI();window.onresize=null;checkScreen();requestAnimationFrame(loop);

$("start").disabled=false;
