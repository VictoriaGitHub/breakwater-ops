'use strict';
const $=id=>document.getElementById(id),T=window.THREE,pi=Math.PI,rand=Math.random,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),tau=2*pi;
const paths={sound:'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 5q7 7 0 14',mute:'M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6',gear:'M10 2h4l.7 2.8 2 .9 2.6-1.1 2 3.6-2.1 1.9v3.8l2.1 1.9-2 3.6-2.6-1.1-2 .9L14 22h-4l-.7-2.8-2-.9-2.6 1.1-2-3.6 2.1-1.9v-3.8L2.7 8.2l2-3.6 2.6 1.1 2-.9z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',keys:'M2 5h20v14H2zM5 9h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1M5 12h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1m3.4 0h.1M8 15.5h8',pin:'M12 22S4 14.5 4 9.8a8 8 0 1 1 16 0C20 14.5 12 22 12 22z M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2',target:'M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0M12 1v6m0 10v6M1 12h6m10 0h6M11.6 12h.8',down:'M5 9l7 7 7-7',bars:'M4 20v-5h2v5zM11 20V9h2v11zM18 20V4h2v16z',close:'M5 5l14 14M5 19 19 5',pause:'M8 5v14m8-14v14'};
function icon(n){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[n]+'"/></svg>'}
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)));
const guns=[{name:'AR-416',type:'突击步枪',size:30,delay:.105,dmg:36,load:1.55,kick:.014,zoom:48},{name:'VX-9',type:'冲锋枪',size:40,delay:.07,dmg:25,load:1.25,kick:.012,zoom:54},{name:'SR-25',type:'精确射手步枪',size:12,delay:.35,dmg:85,load:1.95,kick:.043,zoom:26}];
function rifle(i){return '<svg viewBox="0 0 180 53" fill="currentColor"><path d="M2 16h38l5-4h40l3 2h'+[49,28,57][i]+'v10H88l-5 3 6 18-11 3-7-18H58l-6 14-9-2 5-15H37l-2-4h-8L4 34H2zM47 10h30v3H47zm10-7h13l3 7H55zM113 13v-3h3v3z"/><path d="M110 17h'+[47,24,62][i]+'v4h-60zM'+[154,132,166][i]+' 15h13v8h-13z"/><path stroke="#1a2a35" stroke-width="2" d="M87 19h21m-54 4h12m-26-7v8"/></svg>'}
const modes=['新兵','标准','极限'];
// Fallbacks for untouched controls. Saved choices, including 'off', take priority.
const defaultTune=Object.freeze({touch:100,motion:100,pull:110,tilt:115,filter:'balanced'});
const defaultGyroMode='ads';
const saveKey='bw.v1', progressKeys=['runs','wins','total','best','history','stash','funds','owned','worn','album','vaults','pity','jobs'];
let diskRaw, diskProfile, localSnapshot, warningTimer, needsRepair=false;
function storageNotice(message){
 let el=$('saveNotice');
 if(!el){el=document.createElement('div');el.id='saveNotice';el.setAttribute('role','status');document.body.appendChild(el)}
 el.textContent=message;el.hidden=false;clearTimeout(warningTimer);
 warningTimer=setTimeout(()=>{el.hidden=true},8500)
}
function readRaw(){
 try{return localStorage.getItem(saveKey)}
 catch{storageNotice('无法访问本机存档，本页关闭后进度可能丢失');return diskRaw??null}
}
function decodeProfile(raw){
 let o,bad=false;
 try{o=raw===null?{}:JSON.parse(raw)}catch{bad=true}
 if(!o||typeof o!=='object'||Array.isArray(o)){bad=true;o={}}
 const uint=x=>Number.isSafeInteger(x)&&x>=0;
 const field=(k,valid,fallback)=>{
  if(o[k]===undefined)return fallback;
  if(valid(o[k]))return o[k];
  bad=true;return fallback
 };
 if(o.stash!==undefined&&o.funds===undefined)bad=true;
 const p={};
 for(const [k,lo,hi,def] of [
  ['gun',0,guns.length-1,0],['mode',0,modes.length-1,1],['vol',0,100,55],['sens',10,100,50],
  ['adsSens',15,100],['mobileSens',10,100],['mobileAds',15,110],['fireSens',40,140],['hudSize',85,120],['hudAlpha',45,100],
  ['gyroHip',25,400],['gyroAds',25,400],['gyroFire',40,200],['gyroVert',40,200]
 ]){
  const n=field(k,x=>Number.isInteger(x)&&x>=lo&&x<=hi,def);
  if(n!==undefined)p[k]=n
 }
 for(const k of ['muted','fixedPad','quickADS','noAssist','leftShot','lockRun','holdAim','steadyTurn','gyroFlipX','gyroFlipY','gyroNeedsTap']){
  const b=field(k,x=>typeof x==='boolean',k==='muted'?false:undefined);if(b!==undefined)p[k]=b
 }
 for(const [k,choices] of [['device',['pc','mobile']],['aimMode',['tap','hold','mix']],['gyroMode',['off','ads','always']],['zoomTiming',['gradual','instant','late']]]){
  const v=field(k,x=>choices.includes(x));if(v)p[k]=v
 }
 if(o.gyroMode===undefined)p.gyroMode=defaultGyroMode;
 else if(!p.gyroMode)p.gyroMode='off';
 if(o.aimTuning!==undefined){
  const saved=field('aimTuning',Array.isArray,[]);
  p.aimTuning=guns.map((_,i)=>{
   const q=saved[i]||{},t={};
   for(const k of ['touch','motion','pull','tilt']){
    const valid=Number.isInteger(q[k])&&q[k]>=50&&q[k]<=180;
    t[k]=valid?q[k]:defaultTune[k];if(!valid&&q[k]!==undefined)bad=true
   }
   t.filter=['quick','balanced','stable'].includes(q.filter)?q.filter:'balanced';
   return t
  })
 }
 if(o.gyroBias!==undefined)p.gyroBias=field('gyroBias',q=>Array.isArray(q)&&q.length===2&&q.every(n=>Number.isFinite(n)&&Math.abs(n)<=3),[0,0]);
 if(o.thumbLayout!==undefined){
  const layout=field('thumbLayout',x=>x&&typeof x==='object'&&!Array.isArray(x),{});
  p.thumbLayout={};
  for(const k of ['pad','left','fire','aim','med','duck','jump','reload','use']){
   const pair=layout[k];if(pair===undefined)continue;
   if(Array.isArray(pair)&&pair.length===2&&pair.every(x=>Number.isFinite(x)&&x>=0&&x<=1))p.thumbLayout[k]=pair;
   else bad=true
  }
 }
 for(const k of ['runs','wins','total','best','vaults','jobs'])p[k]=field(k,uint,0);
 p.funds=field('funds',uint,45000+(Number.isSafeInteger(p.total+45000)?p.total:0));
 p.pity=field('pity',x=>uint(x)&&x<=2,0);
 const list=k=>field(k,Array.isArray,[]);
 const filtered=(k,valid)=>list(k).filter(x=>{if(valid(x))return true;bad=true;return false});
 p.history=filtered('history',h=>h&&guns.some(g=>g.name===h.gun)&&typeof h.win==='boolean'&&uint(h.k)&&uint(h.val)&&Number.isFinite(h.t)&&h.t>=0).slice(0,6).map(({win,k,val,t,gun})=>({win,k,val,t,gun}));
 p.stash=filtered('stash',s=>s&&uint(s.id)&&s.id<10&&uint(s.val)&&s.val>0).map(({id,val})=>({id,val}));
 const slotsById=[0,0,1,1,2,2,0,1,2];
 p.owned=[...new Set(filtered('owned',i=>uint(i)&&i<slotsById.length))];
 const worn=list('worn'),album=list('album');
 p.worn=[0,1,2].map(slot=>{
  const id=worn[slot];if(id==null)return null;
  if(p.owned.includes(id)&&slotsById[id]===slot)return id;
  bad=true;return null
 });
 p.album=[0,1,2,3].map(i=>{if(uint(album[i]))return album[i];if(album[i]!==undefined)bad=true;return 0});
 if(bad){
  try{localStorage.setItem(saveKey+'.recovery',raw);storageNotice('存档异常，已备份原档并保留有效数据')}
  catch{storageNotice('存档异常，原档备份失败，请检查浏览器存储空间')}
 }
 needsRepair=bad;return p
}
function read(){
 diskRaw=readRaw();diskProfile=decodeProfile(diskRaw);
 localSnapshot=JSON.stringify(diskProfile);return JSON.parse(localSnapshot)
}
// Preferences are local to a running round. Import only newer inventory and results.
function pullProgress(){
 const raw=readRaw();if(raw===diskRaw)return false;
 const fresh=decodeProfile(raw);
 const changed=progressKeys.some(k=>JSON.stringify(fresh[k])!==JSON.stringify(diskProfile[k]));
 diskRaw=raw;diskProfile=fresh;
 if(changed){
  const base=JSON.parse(localSnapshot);
  for(const k of progressKeys){base[k]=fresh[k];pref[k]=JSON.parse(JSON.stringify(fresh[k]))}
  localSnapshot=JSON.stringify(base);
  if(typeof syncCash==='function')syncCash()
 }
 return changed
}
function save(){
 pullProgress();
 const now=JSON.stringify(pref);
 if(now===localSnapshot&&!needsRepair&&diskRaw!==null)return;
 const prior=JSON.parse(localSnapshot),next={...diskProfile};
 for(const k of new Set([...Object.keys(prior),...Object.keys(pref)])){
  if(JSON.stringify(prior[k])!==JSON.stringify(pref[k]))next[k]=pref[k]
 }
 try{
  const raw=JSON.stringify(next);localStorage.setItem(saveKey,raw);
  diskRaw=raw;diskProfile=JSON.parse(raw);localSnapshot=now;needsRepair=false
 }catch{storageNotice('无法保存进度，请检查浏览器存储空间。本页关闭后更改可能丢失')}
}
window.addEventListener('storage',e=>{if((e.key===saveKey||e.key===null)&&state==='lobby'&&!dialog)pullProgress()});

let contextLost=false,mouseTrigger=false,pref=read(),state='lobby',dialog='',audio,master,noise,screenW,screenH,game,renderer,world,camera,hand,weapon,flash,light,keys={},fire=false,ads=false,drag=null,joy=[0,0],touch=matchMedia('(pointer:coarse)').matches,locking=false;
// The displayed version belongs to this page. The controller may already serve a newer build.
const releases=(()=>{
 const current=document.querySelector('meta[name="bw-version"]').content;
 const badge=$('buildBadge'),panel=$('updateReady'),apply=$('updateNow'),label=$('updateLabel');
 const sw='serviceWorker' in navigator?navigator.serviceWorker:null;
 let registration=null,pending='',ignored='',checking=false,lastCheck=0,started=false,timer=0;
 const lobbyVisible=()=>state==='lobby'&&!dialog&&!document.hidden&&$('loading').hidden&&$('turnScreen').hidden;
 function newer(version){
  if(!/^\d+\.\d+\.\d+$/.test(version))return false;
  const v=version.split('.').map(Number),old=current.split('.').map(Number);
  for(let i=0;i<3;i++)if(v[i]!==old[i])return v[i]>old[i];
  return false
 }
 function display(){
  const available=!!pending;
  badge.classList.toggle('available',available);
  badge.title=badge.ariaLabel='当前版本 v'+current+(available?'，点击查看更新':'，点击检查更新');
  $('releaseDot').hidden=!available;
  panel.hidden=!available||ignored===pending||!lobbyVisible();
  if(available)label.textContent='新版本 v'+pending+' 已就绪'
 }
 function note(s){
  if(!lobbyVisible())return;
  clearTimeout(timer);$('releaseHint').textContent=s;$('releaseHint').hidden=false;
  timer=setTimeout(()=>{$('releaseHint').hidden=true},3200)
 }
 async function servingVersion(){
  // An installed worker only serves its verified shell after activation. This also works offline.
  const abort=new AbortController(),token=setTimeout(()=>abort.abort(),8500);
  try{
   const resp=await fetch('./',{cache:'no-store',signal:abort.signal});
   if(!resp.ok)throw Error('No shell');
   const match=(await resp.text()).match(/<meta name="bw-version" content="([\d.]+)">/);
   if(!match)throw Error('No release marker');
   return match[1]
  }finally{clearTimeout(token)}
 }
 async function inspect(manual=false){
  const owner=sw?.controller;
  try{
   const version=await servingVersion();
   if(owner!==sw?.controller)return;
   pending=newer(version)?version:'';
   display();
   if(pending)$('releaseHint').hidden=true;
   else if(manual)note('已是最新版本')
  }catch{if(manual)note('暂时无法检查更新，请稍后重试')}
 }
 function follow(worker){
  if(!worker)return;
  const changed=()=>{
   if(worker.state==='activated'){inspect();worker.removeEventListener('statechange',changed)}
   if(worker.state==='redundant'){worker.removeEventListener('statechange',changed);if(!pending)note('更新未完成，继续使用当前版本')}
  };
  worker.addEventListener('statechange',changed);changed()
 }
 async function check(manual=false,force=false){
  if(!started||!lobbyVisible())return;
  if(pending){if(manual)ignored='';display();return}
  if(checking){if(manual)note('正在检查更新…');return}
  if(!navigator.onLine){if(manual)note('当前离线，联网后将自动检查');return}
  if(!manual&&!force&&Date.now()-lastCheck<60000)return;
  lastCheck=Date.now();checking=true;
  if(manual)note('正在检查更新…');
  try{
   if(sw&&!registration){
    const existing=await sw.getRegistration('./');
    registration=await sw.register('./sw.js',{updateViaCache:'none'});
    registration.addEventListener('updatefound',()=>follow(registration.installing));
    follow(registration.installing);
    if(existing&&registration.active&&!registration.installing)await registration.update()
   }else if(registration&&!registration.installing)await registration.update();
   if(registration?.installing||registration?.waiting){
    if(manual)note('正在准备新版本…')
   }else await inspect(manual)
  }catch{
   if(!sw?.controller)await inspect(manual);
   else if(manual)note('更新检查失败，稍后自动重试')
  }finally{checking=false}
 }
 function lobbyCheck(force=false){
  if(!started)return;
  display();if(lobbyVisible())check(false,force)
 }
 function init(){
  if(started)return;
  started=true;badge.disabled=false;display();
  badge.onclick=()=>check(true);
  $('updateLater').onclick=()=>{ignored=pending;display()};
  apply.onclick=async()=>{
   if(!pending||!lobbyVisible()||apply.disabled)return;
   apply.disabled=true;apply.textContent='正在更新…';
   try{
    const next=await servingVersion();
    if(!lobbyVisible())return;
    if(!newer(next)){pending='';display();note('新版暂不可用，稍后自动重试');return}
    save();
    if(JSON.stringify(pref)!==localSnapshot){note('存档尚未写入，已暂停更新');return}
    if(sw?.controller)location.reload();
    else{const url=new URL(location.href);url.searchParams.set('v',next);location.replace(url.href)}
   }catch{note('暂时无法更新，请稍后重试')}
   finally{apply.disabled=false;apply.textContent='一键更新'}
  };
  sw?.addEventListener('controllerchange',()=>inspect());
  window.addEventListener('online',()=>lobbyCheck(true));
  window.addEventListener('pageshow',e=>{if(e.persisted){inspect();lobbyCheck(true)}});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)lobbyCheck(true)});
  setInterval(()=>lobbyCheck(),120000);
  check(false,true)
 }
 return {init,lobbyCheck,display}
})();

window.startReleaseChecks=releases.init;
function labels(){if(pref.stash&&typeof syncCash==="function")queueMicrotask(syncCash);$('mode').innerHTML=icon('bars')+modes[pref.mode]+icon('down');$('equipped').innerHTML='<span><small>当前配装</small><b>'+guns[pref.gun].name+'</b></span>'+rifle(pref.gun);$('sound').innerHTML=icon(pref.muted||!pref.vol?'mute':'sound');$('sound').title=pref.muted?'开启声音':'关闭声音';if(master)master.gain.value=pref.muted?0:pref.vol/100}
function unlock(){try{if(!audio){audio=new AudioContext();master=audio.createGain();master.connect(audio.destination);noise=audio.createBuffer(1,audio.sampleRate*.5,audio.sampleRate);let arr=noise.getChannelData(0);for(let i=0;i<arr.length;i++)arr[i]=rand()*2-1;labels()}if(audio.state==='suspended')audio.resume()}catch{}}
function tone(freq,dur,amp=.16,end=freq,delay=0,n=false){if(!audio||pref.muted)return;let t=audio.currentTime+delay,o=n?audio.createBufferSource():audio.createOscillator(),g=audio.createGain();if(n){o.buffer=noise;let f=audio.createBiquadFilter();f.frequency.value=freq;o.connect(f);f.connect(g)}else{o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+dur);o.connect(g)}g.gain.setValueAtTime(amp,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);g.connect(master);o.start(t);o.stop(t+dur)}
function bang(own){tone(own?155:96,.27,own?.54:.23,35);tone(own?5400:1900,.26,own?.66:.26,0,0,true);tone(600,.42,.21,0,.045,true)}
function money(x){return '₡ '+x.toLocaleString('en-US')}
function clock(t){return [Math.floor(t/60),Math.floor(t%60)].map(x=>('0'+x).slice(-2)).join(':')}
const btn=(id,s,c='primary')=>'<button class="'+c+'" id="'+id+'">'+s+'</button>', row=(a,b)=>'<div class="row"><span>'+a+'</span><b>'+b+'</b></div>';
function show(name,title,body,closable=true){$('panel').classList.remove('market');dialog=name;releases.display();$('overlay').hidden=false;$('panel').innerHTML='<div class="between"><h2 id="dialogTitle">'+title+'</h2>'+(closable?btn('close',icon('close'),''):'')+'</div>'+body;if($('close')){$('close').ariaLabel='关闭';$('close').onclick=back}$('panel').scrollTop=0}
function back(){if(dialog==='network'){if($('netBack'))return $('netBack').click();lan.dispose()}if(dialog==='settings')gyro.stop();if(dialog==='layout')return closeLayout(false);if(dialog==='result')return lobby();if(state==='paused'){if(dialog==='pause')resume();else pauseMenu();return}$('overlay').hidden=true;dialog='';releases.lobbyCheck()}
function lobby(){if(lan.has())lan.dispose();pullProgress();manualTurn=false;releaseLandscape();hideRelic();state='lobby';dialog='';$('overlay').hidden=$('play').hidden=true;$('lobby').hidden=false;resize();labels();releases.lobbyCheck(true);if(document.pointerLockElement)document.exitPointerLock()}
function armory(){gunRoom()}
function guide(){show('guide','操作指南','<p>靠近黄色物资箱，搜索至少一件物资。跟随绿色菱形到达撤离区，留在圈内 4 秒。阵亡或超时会失去本局物资，已购买装备保留。击败港督获取钥匙，在红色菱形处开启密库。</p>'+(touch?row('移动 / 冲刺',pref.fixedPad?'左摇杆轻推慢走，向前推满冲刺':'左下滑动，向前推满冲刺')+row('视角 / 开火','右侧滑动，按住右开火可跟枪')+row('瞄准',aimMode()==='mix'?'轻点切换，长按松手收镜':aimMode()==='hold'?'按住开镜，松手退出':'点按开镜，再点关闭')+row('右手开火',pref.quickADS?'按住开镜射击，轻点快速开火':'按住连射，拖动开火键跟枪')+row('陀螺仪','在触控设置开启，轻转手机微调，向下转动压枪')+row('跟枪调校','在跟枪页分枪调整开镜速度和开火时的纵向灵敏度')+row('触控布局','设置里可显示左开火键、调整灵敏度')+row('跳跃 / 蹲伏','点按跳跃 / 切换蹲下和站立')+row('地图 / 背包','点小地图 / 右上角背包'): [['移动 / 冲刺','W A S D　/　Shift'],['跳跃 / 切换蹲伏','空格　/　C'],['取消当前操作','F　或　按下开火'],['瞄准 / 射击','按住右键　/　左键'],['搜索 / 换弹 / 治疗','E　/　R　/　Q'],['地图 / 背包 / 暂停','M　/　B　/　Esc'],['切换全屏','Alt + Enter'],['备用转向','方向键或拖动鼠标']].map(q=>row(...q)).join(''))+btn('ok','明白了'));$('ok').onclick=back}
function settings(){if(touch)return phoneSettings();pref.adsSens??=60;show('settings','设置','<label>视角灵敏度 <input id="sens" type="range" min="10" max="100" value="'+pref.sens+'"><b id="sv">'+pref.sens+'</b></label><label>开镜灵敏度 <input id="adsSens" type="range" min="15" max="100" value="'+pref.adsSens+'"><b id="av">'+pref.adsSens+'</b></label><label>音效音量 <input id="vol" type="range" min="0" max="100" value="'+(pref.muted?0:pref.vol)+'"><b id="vv">'+(pref.muted?0:pref.vol)+'</b></label>'+btn('ok','完成'));for(let i of ['vol','sens','adsSens'])$(i).oninput=()=>{pref[i]=+$(i).value;if(i==='vol')pref.muted=false;$(i[0]+'v').textContent=pref[i];save();labels()};$('ok').onclick=back}
$('help').onclick=guide;$('settings').onclick=settings;$('arms').onclick=$('equipped').onclick=armory;$('home').onclick=()=>{$('start').focus()};

$('sound').onclick=()=>{pref.muted=!pref.muted;if(!pref.vol){pref.vol=55;pref.muted=false}save();labels()};
$('mode').onclick=()=>{show('mode','行动难度',modes.map((m,i)=>'<button class="choice '+(pref.mode===i?'active':'')+'" data-mode="'+i+'"><span><b>'+m+'</b><small>'+['守卫较少，适合熟悉港区','常规巡逻，火力适中','精锐守卫，伤害更高'][i]+'</small></span>收益 ×'+[.8,1,1.8][i]+'</button>').join(''));document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{pref.mode=+b.dataset.mode;save();labels();back()})};
$('records').onclick=()=>show('history','行动记录',row('成功撤离 / 总出击',pref.wins+' / '+pref.runs)+row('累计带出',money(pref.total))+row('单次最高',money(pref.best))+'<p style="margin-top:24px">最近行动 · 本机记录</p>'+(pref.history.length?pref.history.map(r=>row(r.gun+' · '+r.k+' 击败 · '+clock(r.t),r.win?money(r.val):'撤离失败')).join(''):'<p>暂无记录，完成一次行动后在这里查看战绩。</p>'));
$('overlay').onclick=e=>{if(e.target===$('overlay')&&dialog!=='result')back()};
document.addEventListener('click',e=>{if(e.target.closest('button')){unlock();tone(840,.075,.08,490)}},true);
labels();
const fx=$('fx').getContext('2d'),hud=$('hud').getContext('2d'),rain=Array.from({length:110},()=>[rand(),rand(),rand()]);
// Resolution changes must not remeasure the page or reposition a held joystick.
function sizeScene(){
 if(!renderer)return;
 const ratio=Math.min(devicePixelRatio,1.4,Math.sqrt((touch?780000:simpleMode?680000:1950000)/(screenW*screenH)))*quality;
 if(renderer.getPixelRatio()!==ratio||renderer.domElement.width!==Math.floor(screenW*ratio)||renderer.domElement.height!==Math.floor(screenH*ratio))
  renderer.setDrawingBufferSize(screenW,screenH,ratio)
}
function resize(){
 measureStage();safeEdges();syncLayout();
 const d=touch?Math.min(devicePixelRatio,1.65,Math.sqrt(1300000/(screenW*screenH))):Math.min(devicePixelRatio,2);
 for(const c of [fx,hud]){
  if(c.canvas.width!==Math.floor(screenW*d)||c.canvas.height!==Math.floor(screenH*d)){c.canvas.width=screenW*d;c.canvas.height=screenH*d}
  c.setTransform(d,0,0,d,0,0)
 }
 if(renderer&&camera&&hand){
  sizeScene();hand.fov=fixedFov(64);camera.aspect=hand.aspect=screenW/screenH;camera.updateProjectionMatrix();hand.updateProjectionMatrix()
 }
}
screenW=innerWidth;screenH=innerHeight;
function weather(dt){fx.clearRect(0,0,screenW,screenH);fx.strokeStyle='#d1eaff35';fx.lineWidth=.8;fx.beginPath();for(let a of rain){a[1]+=dt*(.35+a[2]*.55);a[0]-=dt*.085;if(a[1]>1||a[0]<0){a[0]=rand()*1.1;a[1]=0}let x=a[0]*screenW,y=a[1]*screenH;fx.moveTo(x,y);fx.lineTo(x-3*a[2],y+16*a[2])}fx.stroke()}

const V=(...a)=>new T.Vector3(...a),group=(parent,x=0,y=0,z=0)=>{let o=new T.Group();parent.add(o);o.position.set(x,y,z);return o};
const cube=new T.BoxGeometry(),pipe=new T.CylinderGeometry(1,1,1,12),mats=new Map();
function material(c){if(typeof c==='object')return c;if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.79}));return mats.get(c)}
function shape(parent,geo,c,x,y,z,w,h,d){let m=new T.Mesh(geo,material(c));m.scale.set(w,h,d);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m}
function box(...a){return shape(a.shift(),cube,...a)}
function cyl(p,c,x,y,z,r,h){return shape(p,pipe,c,x,y,z,r,h,r)}
function beam(p,c,a,b,r){let v=V(...a),u=V(...b),m=box(p,c,...v.clone().lerp(u,.5).toArray(),r,v.distanceTo(u),r);m.quaternion.setFromUnitVectors(V(0,1,0),u.sub(v).normalize());return m}
function paint(w,h,draw){let c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d',{willReadFrequently:true}),w,h);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
function speck(c,w,h,n){let data=c.getImageData(0,0,w,h),px=data.data;for(let i=0;i<n;i++){let off=4*Math.floor(rand()*(w*h-1)),a=rand()*50-25;for(let j=0;j<3;j++){px[off+j]+=a;px[off+j+4]+=a*.72}}c.putImageData(data,0,0)}
function skin(tex){return new T.MeshStandardMaterial({map:tex,roughness:.82})}
function batch(parent){harborBatch(parent)}
let yard,wallList,skins={},asphalt,mark,coal=0x18232c,dark=0x2f414d,yel=0xf0ae25,steel=0x586977;
function block(x,z,w,d,h,c,visible=true){wallList.push({x,z,w:w*.5,d:d*.5,h});if(visible)box(yard,c,x,h*.5,z,w,h,d)}
function container(x,z,rot,color,levels=1){
block(x,z,rot?3.1:8,rot?8:3.1,levels*3,0,false);
for(let lv=0;lv<levels;lv++){let p=group(yard,x,lv*3,z);p.rotation.y=rot?pi/2:0;
let col=lv?'#586675':color;
if(!skins[col])skins[col]=skin(paint(1024,384,(c,w,h)=>metalSkin(c,w,h,col,false)));
box(p,col,0,1.49,0,7.98,2.94,3);
for(let s of [-1,1]){box(p,skins[col],0,1.5,1.51*s,7.9,2.86,.025);for(let y of [.08,2.91])box(p,col,0,y,1.53*s,8,.14,.1);
for(let a of [-1,1]){box(p,col,3.96*s,1.5,a*1.5,.13,3,.13);box(p,coal,4*s,1.5,a*.74,.04,2.78,1.45);box(p,doorSkin(col),4.03*s,1.5,a*.74,.03,2.7,1.38);
for(let y of [.21,.78,1.98,2.68])box(p,steel,4.083*s,y,1.391*a,.075,.091,.204);
for(let y of [.105,2.89])box(p,coal,4.064*s,y,a*1.398,.04,.104,.127);
for(let j of [.24,1.15]){box(p,0xa5a39a,4.07*s,1.5,a*j,.053,2.64,.046);box(p,steel,4.1*s,1,a*j,.06,.086,.32);for(let y of [.28,1.22,2.62])box(p,steel,4.09*s,y,a*j,.045,.116,.113)}}}
}}
function crane(x,z,angle){let p=group(yard,x,0,z);p.rotation.y=angle;let red=0xa74e2b;for(let a of [-1,1]){for(let b of [-1,1]){beam(p,red,[a*6,0,b*4],[a*4,16,b*2],.73);box(p,coal,a*6,.6,b*4,2.8,1.2,1.7);beam(p,red,[a*4,16,b*2],[0,24,b*1.6],.46);beam(p,dark,[0,24,b*1.6],[a*15,16,b*1.6],.1)}
box(p,red,4,16,1.7*a,42,1,.65);for(let i=-16;i<24;i+=2)beam(p,red,[i,16,1.7*a],[i+1,17.35,1.7*a],.12);box(p,red,4,17.35,1.7*a,42,.2,.24);box(p,dark,15,12,a,.065,8,.065)}box(p,yel,15,8,0,4,.6,2.1);box(p,red,-10,17.5,0,6,3,4);box(p,0xb4babc,6,14.6,0,2,2.1,2.6);box(p,coal,6,14.7,0,2.1,1.1,2.7)}
function building(x,z,w,d,h){block(x,z,w,d,h,0x77838a);box(yard,dark,x,h,z,w+.65,.4,d+.65);for(let i=1;i<w-1;i+=2.4)for(let s of [-1,1])box(yard,0x263c4c,x-w/2+i,h-1.7,z+s*d/2,1.95,1.35,.1);for(let s of [-1,1]){box(yard,0x32546b,x,1,z+d*s/2,w,2,.05);box(yard,dark,x,1.8,z+(d/2+.1)*s,w*.45,3.6,.15);for(let j=0;j<12;j++)box(yard,steel,x,j*.29,z+(d/2+.18)*s,w*.43,.04,.02);box(yard,yel,x,3.8,z+(d/2+.2)*s,w*.5,.16,.05)}}
function arena(){
yard=group(world);wallList=[];
world.background=new T.Color(0xa5becd);world.fog=new T.FogExp2(0x8ba8bb,.0125);
world.add(new T.HemisphereLight(0xd5ecff,0x768a9c,1.06));light=new T.DirectionalLight(0xffdfac,2.85);light.position.set(-46,39,-26);light.castShadow=true;Object.assign(light.shadow.camera,{left:-55,right:55,top:55,bottom:-55,near:.5,far:155});light.shadow.mapSize.set(simpleMode||touch?1024:2048,simpleMode||touch?1024:2048);light.shadow.bias=-.00035;light.shadow.normalBias=.022;world.add(light);
if(!asphalt){
asphalt=skin(dockAssets.road);asphalt.map.wrapS=asphalt.map.wrapT=T.RepeatWrapping;asphalt.map.repeat.set(16,16);asphalt.map.needsUpdate=true;
mark=skin(paint(512,256,(c,w,h)=>{c.fillStyle='#d3992a';c.fillRect(0,0,w,h);c.fillStyle='#15212b';for(let i=-250;i<620;i+=96){c.beginPath();c.moveTo(i,0);c.lineTo(i+51,0);c.lineTo(i+213,h);c.lineTo(i+162,h);c.fill()}speck(c,w,h,25000)}))}
makeHorizon();
let ground=box(world,asphalt,0,-.25,0,83,.5,83);ground.castShadow=false;

box(yard,0x396279,0,-1,0,220,.4,220);
for(let s of [-1,1]){for(let j of [-4.2,4.2,-22,22])box(yard,0xd3ae5e,j,.006,0,.11,.012,80);
for(let i=-38;i<40;i+=4){box(yard,0xc7c4aa,0,.012,i,.13,.015,1.7);box(yard,dark,40*s,.7,i,.12,1.4,.12);box(yard,dark,i,.7,40*s,.12,1.4,.12)}
for(let y of [.5,1.26]){box(yard,steel,40*s,y,0,.1,.09,80);box(yard,steel,0,y,40*s,80,.09,.1)}
for(let x of [-34,-15,12,32]){cyl(yard,dark,x,5.5,s*37,.11,11);box(yard,dark,x,11,s*37,2,.7,.3);for(let k of [-.62,0,.62])box(yard,0xffefd2,x+k,11,s*37-s*.18,.5,.49,.08)}}
crane(-19,-46,-.18);crane(49,-8,1.2);
for(let j=0;j<5;j++){let x=-36+j*8;cyl(yard,0xadb1b0,x,4,-58,3.6,8);cyl(yard,0x975133,x,6.5,-58,3.65,.9)}
const blue='#285978',red='#9f4835',green='#3b6666',sand='#af8350';
for(let [x,z,r,c,n] of [[-9,28,0,blue,2],[10,29,0,red],[18,24,1,green],[9,19,1,blue,2],[-9,16,1,red],[-17,20,0,sand],[-26,28,1,green],[-30,10,0,blue,2],[-19,6,1,blue],[-9,2,0,green,2],[9,1,0,red],[22,6,1,sand,2],[31,14,0,green],[29,-8,0,blue,2],[-30,-6,1,red],[-23,-15,0,sand],[-12,-19,1,blue,2],[1,-15,0,red],[13,-13,1,green],[18,-23,0,blue],[-3,-30,0,green],[-28,-29,0,red,2],[32,-27,1,red]])container(x,z,r,c,n);
building(-31,19,13,10,7);building(31,26,12,11,8);building(32,-17,11,9,6);building(-18,-32,10,11,10);building(5,-37,12,6,6);
for(let [x,z] of [[-3,21],[4,9],[-3,-7],[5,-24],[18,12],[-21,29],[-22,-5],[24,-12],[-29,-22],[12,-29]]){block(x,z,3.3,.82,1.13,0x959da0);box(yard,mark,x,.86,z,3.35,.32,.86);box(yard,steel,x,.17,z,3.51,.34,1)}
for(let [x,z] of [[-15,1],[17,19],[5,-6],[-6,-11],[24,18],[9,-20],[-9,-26],[-25,3]]){block(x,z,1.9,1.9,1.85,0x996a40);for(let j of [-.81,.81]){box(yard,0x573f31,x+j,.92,z,.12,1.88,1.94);box(yard,0xba915e,x,.92+j,z,1.97,.14,1.97);box(yard,0x614b3c,x,.92,z+j,1.94,1.9,.09)}}
dockDetails();dockFleet();quaySurface();batch(yard);
}


const contactGeo=new T.CircleGeometry(.46,16),contactMat=new T.MeshBasicMaterial({color:0x07131e,transparent:true,opacity:.36,depthWrite:false});
let handScene,active,exitPoint={x:23,z:-31},smoke,ring;
const lit=c=>new T.MeshBasicMaterial({color:c}),amber=lit(0xffcc2d),mint=lit(0x40ffd1),hot=lit(0xff722c);
function buildWeapon(){equipModel()}
function guard(...a){return rangerFigure(...a)}
function crate(...a){return hardcase(...a)}
async function prepare(){
await bootMeter.stage(7,"正在准备 3D 画面");
if(!renderer){renderer=new T.WebGLRenderer({canvas:$('view'),antialias:!touch,alpha:false,powerPreference:'high-performance'});simpleMode=performanceMode(renderer);renderer.autoClear=false;renderer.shadowMap.enabled=true;renderer.shadowMap.type=touch?T.PCFShadowMap:T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
world=new T.Scene();camera=new T.PerspectiveCamera(75,1,.04,245);camera.rotation.order='YXZ';await bootMeter.stage(18,'正在搭建码头与掩体');arena();
let r=group(world,exitPoint.x,0,exitPoint.z);
ring=new T.Mesh(new T.RingGeometry(3.05,3.22,72),new T.MeshBasicMaterial({color:0x3cffc6,side:T.DoubleSide}));ring.rotation.x=-pi/2;ring.position.y=.045;r.add(ring);
for(let s of [-1,1])for(let b of [-1,1]){cyl(r,coal,s*2.26,.4,b*2.26,.088,.8);cyl(r,mint,s*2.26,.86,b*2.26,.066,.36)}
smoke=[];let tex=paint(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,63);g.addColorStop(0,'#55ffcce0');g.addColorStop(1,'#13f4b300');c.fillStyle=g;c.fillRect(0,0,128,128)});for(let j=0;j<16;j++){let s=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,opacity:.33,depthWrite:false}));r.add(s);smoke.push(s)}
}
await bootMeter.stage(44,'正在装配武器');ring.parent.visible=!lan.live();if(active){for(const e of [...game?.guards||[],...game?.people||[]])e.mesh?.skeleton.dispose();world.remove(active);}active=group(world);buildWeapon();resize();
game={x:0,z:33,yaw:0,pitch:-.075,hp:100,med:3,t:0,ammo:guns[lan.gun()].size,reserve:guns[lan.gun()].size*5,gun:guns[lan.gun()],loot:[],value:0,kills:0,exit:0,hurt:0,hit:0,action:null,cd:0,aim:0,recoil:0,bob:0,walk:0,stamina:100,msg:'',msgT:0,killT:0,map:false,guards:[],crates:[],tracers:[],hint:0};
if(lan.live()){
 await bootMeter.stage(58,'正在同步联机战场');lan.setup(game);
 await bootMeter.stage(72,'正在部署联机队员')
}else{
await bootMeter.stage(58,'正在布置物资箱');loadKit(game);resetMotor(game);initTravel(game);game.crates=[[-1.45,28.5],[14,25],[-17,14],[2,4],[-29,-12],[18,-6],[4,-20],[33,-33],[-5,-24],[25,9],[-33,32],[-16,-23]].map((q,i)=>crate(...q,i));
await bootMeter.stage(72,'正在部署巡逻队');game.guards=[[1.6,12],[-16,9],[16,-1],[7,-19],[25,-23],[-18,-15],[25,18],[-6,-5],[-8,-27],[32,3],[-28,1],[12,21],[2,-10],[15,-31],[-18,26]].slice(0,[5,9,15][pref.mode]).map((q,i)=>guard(...q,i));
secureArea(game);if(typeof deploySquad==="function")deploySquad(game)}for(const e of game.guards){e.p.traverse(o=>o.castShadow=false);let shade=new T.Mesh(contactGeo,contactMat);shade.rotation.x=-pi/2;shade.position.set(e.x,.021,e.z);active.add(shade);e.shade=shade}
renderer.shadowMap.needsUpdate=true;
}
function clearInput(){gyro.stop();mouseTrigger=false;resetThumbs();fire=ads=false;if(game){game.shotQueued=0;game.vx=game.vz=0}keys={};joy=[0,0];drag=null;$('nub').style.transform=''}
function lock(){if(touch||!$('view').requestPointerLock||document.pointerLockElement)return;try{let p=$('view').requestPointerLock();if(p?.catch)p.catch(()=>{})}catch{}}
$('view').addEventListener('webglcontextlost',e=>{
 e.preventDefault();contextLost=true;
 if(state==='playing')pause();
 if(dialog==='pause')pauseMenu();
 storageNotice('图形连接中断，正在等待恢复')
});
$('view').addEventListener('webglcontextrestored',()=>{
 requestAnimationFrame(()=>{
  if(!renderer||renderer.getContext().isContextLost())return;
  contextLost=false;renderer.shadowMap.needsUpdate=true;
  if(state==='paused'){resize();render(0);if(dialog==='pause')pauseMenu()}
  storageNotice('画面已恢复')
 })
});
function start(){if(lan.has())return;if(contextLost)return storageNotice('图形连接尚未恢复，请稍候');if(!$('loading').hidden||$('start').disabled||!['lobby','result'].includes(state))return;launchAction()}
async function enterField(){
 if(state==='loading')return;
 hideRelic();unlock();clearInput();$('play').classList.remove('fallen');state='loading';bootMeter.begin(true);
 $('lobby').hidden=$('overlay').hidden=true;dialog='';$('play').hidden=false;$('touch').hidden=!touch;
 resize();lock();
 try{
  await prepare();await bootMeter.stage(86,'正在准备光影与材质');
  render(0);await bootMeter.stage(96,'正在绘制首帧');resize();render(0);
  if(renderer.getContext().isContextLost())throw new Error('Lost WebGL context');
  bootMeter.set(100,'部署完毕','行动开始');await bootMeter.paint();
  clearInput();last=performance.now();state='playing';bootMeter.hide();checkScreen();gyro.play();lan.loaded();
  if(document.hidden&&!lan.has()||contextLost)pause();
  tone(274,.3,.18,480);tone(628,.3,.12,628,.16)
 }catch(e){
  console.error(e);clearInput();if(document.pointerLockElement)document.exitPointerLock();
  bootMeter.fail('无法启动 3D 场景','请使用启用硬件加速的浏览器，或关闭其他标签页后重试。',()=>location.reload())
 }
}
$('start').onclick=start;
function pause(){if(state!=='playing')return;lan.pauseLocal(true);state='paused';clearInput();if(document.pointerLockElement)document.exitPointerLock();pauseMenu()}

 // All per-match choices live on this game object. The lobby loadout is unchanged.
 function equipField(i){
  const g=game,prior=lan.gun();if(i===prior)return;
  g.magazines??=[];
  g.magazines[prior]={ammo:g.ammo,reserve:g.reserve};
  g.weaponRigs??=[];
  g.weaponRigs[prior]={handScene,hand,weapon,gunParts,flash,sideLight};
  g.fieldGun=i;
  g.gun=modifiedGun(guns[i],g.fieldMod);
  const mag=g.magazines[i]||{ammo:g.gun.size,reserve:g.gun.size*(lan.live()?12:5)};
  Object.assign(g,mag,{action:null,aim:0,cd:Math.max(.28,g.cd),recoil:0,muzzle:0,shotQueued:0,quickWait:false,lastShotTime:-3,pendingPitch:0,pendingYaw:0});
  if(g.weaponRigs[i])({handScene,hand,weapon,gunParts,flash,sideLight}=g.weaponRigs[i]);
  else buildWeapon();
  flash.visible=false;sideLight.intensity=0;
  resize()
 }
 function fieldArsenal(){
  if(state!=='paused')return;
  const current=lan.gun();
  show('swap','对局换枪','<div id="netMenu"><div class="swapGrid">'+guns.map((g,i)=>{
   const active=i===current,mag=active?game:game.magazines?.[i];
   const size=modifiedGun(g,game.fieldMod).size;
   return '<button type="button" data-swap="'+i+'" aria-pressed="'+active+'"><span>'+g.name+'</span>'+rifle(i)+'<small>'+g.type+'</small><b>'+(mag?.ammo??size)+' / '+(mag?.reserve??size*(lan.live()?12:5))+'</b><em>'+(active?'使用中':'换用')+'</em></button>'
  }).join('')+'</div><p id="swapHint" role="status">每把枪单独保留弹药。切换会中断当前动作，仅本局生效。</p>'+btn('swapBack','返回暂停菜单','alt')+'</div>');
  $('swapBack').onclick=pauseMenu;
  for(const b of document.querySelectorAll('[data-swap]'))b.onclick=()=>{
   const i=Number(b.dataset.swap);
   if(i===current)return pauseMenu();
   if(lan.live())return lan.switchGun(i);
   equipField(i);pauseMenu()
  }
 }

function pauseMenu(){if(lan.live())return lan.pausedMenu();show('pause','行动暂停',deviceSwitch()+row('行动剩余',clock(480-game.t))+row('背包估值',money(game.value))+btn('resume','继续行动')+btn('swapGun','换枪 · '+game.gun.name,'alt')+btn('bag','查看背包','alt')+btn('pset','设置','alt')+btn('phelp','操作指南','alt')+(touch&&(!installedGame()||fullNode())?btn('pauseFull',fullNode()?'退出全屏':'进入全屏','alt'):'')+btn('abort','放弃行动','alt'));$('resume').onclick=resume;if(contextLost){$('resume').disabled=true;$('resume').textContent='正在恢复画面…'}$('bag').onclick=showBag;$('swapGun').onclick=fieldArsenal;$('pset').onclick=settings;$('phelp').onclick=guide;$('abort').onclick=()=>{show('abort','确认放弃？','<p>本局背包中的物资将会丢失。</p>'+btn('giveup','确认放弃')+btn('cancel','取消','alt'));$('giveup').onclick=()=>end(false,'主动撤出');$('cancel').onclick=pauseMenu}}
function resume(){continueAction()}
function unpauseField(){if(contextLost)return pauseMenu();lan.pauseLocal(false);$('overlay').hidden=true;dialog='';clearInput();state='playing';resize();lock();gyro.play()}
$('pause').onclick=pause;
function end(win,reason){
if(!win&&!game.hp&&!lan.live()&&state==='playing'){
 const g=game;markDown(g,reason.includes('港督')?'港督':'守卫');
 state='finishing';if(document.pointerLockElement)document.exitPointerLock();
 setTimeout(()=>{if(game===g&&state==='finishing')end(win,reason)},1450);return
}
if(state==='result')return;state='result';hideRelic();clearInput();if(document.pointerLockElement)document.exitPointerLock();let g=game;pullProgress();pref.runs++;if(win){bankLoot(g);pref.wins++;pref.total+=g.value;pref.best=Math.max(pref.best,g.value)}pref.history.unshift({win,k:g.kills,val:win?g.value:0,t:g.t,gun:g.gun.name});pref.history=pref.history.slice(0,6);save();
for(let i=0;i<3;i++)tone((win?[330,440,660]:[220,165,110])[i],.57,.19,undefined,i*.145);
show('result',win?'撤离成功':'撤离失败','<p>'+(win?'已安全离开雾港，物资已入库。':reason+'，未带出本局物资。')+'</p>'+row('行动用时',clock(g.t))+row('击败守卫',g.kills)+row('搜获物资',g.loot.length+' 件')+pocket(g.loot)+(g.bonus?row('悬赏奖励已到账','+'+money(g.bonus)):'')+'<div class="between stat yellow">带出价值<strong>'+money(win?g.value:0)+'</strong></div>'+(win?btn('storage','查看仓库'):'')+btn('again','再次行动',win?'alt':'primary')+btn('out','返回大厅','alt'),false);if($('storage'))$('storage').onclick=()=>{lobby();market('stash')};$('again').onclick=start;$('out').onclick=lobby}


const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),bearing=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z);
function allowed(x,z,r){return Math.abs(x)<39.5&&Math.abs(z)<39.5&&!wallList.some(w=>Math.abs(x-w.x)<w.w+r&&Math.abs(z-w.z)<w.d+r)}
function move(o,x,z,r=.36){if(allowed(o.x+x,o.z,r))o.x+=x;if(allowed(o.x,o.z+z,r))o.z+=z}
function wallRay(x,y,z,dx,dy,dz,max){let m=max;for(let w of wallList){let ax=(w.x-w.w-x)/(dx||1e-8),bx=(w.x+w.w-x)/(dx||1e-8),az=(w.z-w.d-z)/(dz||1e-8),bz=(w.z+w.d-z)/(dz||1e-8),a=Math.max(Math.min(ax,bx),Math.min(az,bz),0),b=Math.min(Math.max(ax,bx),Math.max(az,bz),m);if(b<a)continue;let ay=y+a*dy;if(ay<=w.h&&ay>=0)m=a;else if(ay>w.h&&dy<0&&y+b*dy<=w.h)m=(w.h-y)/dy}return m}
function clear(a,b,h=1.45){let d=dist(a,b)||.01;return wallRay(a.x,h,a.z,(b.x-a.x)/d,0,(b.z-a.z)/d,d)>=d-.01}
function msg(s,c='#ffda52'){game.msg=s;game.msgT=2.45;game.msgColor=c}
function near(){
 let g=game,closest,score=Infinity;
 for(const c of g.crates){
  if(c.open)continue;
  const d=dist(g,c);if(d>=2.9||!clear(g,c,.75))continue;
  const n=d+Math.abs(wrap(bearing(g,c)-g.yaw))*.54+(c.vault&&!g.key?2:0);
  if(n<score){score=n;closest=c}
 }
 return closest
}
function act(kind){if(!lan.canAct()||lan.live()&&kind==='use')return;let g=game;if(state!=='playing'||g.action)return;let sec,what,c;
if(kind==='use'){c=near();if(!c)return msg('靠近黄色物资箱再搜索');if(c.vault&&!g.key)return msg('密库已上锁，击败港督获取钥匙','#ff846e');sec=(c.vault?2.6:1.15)*(g.treasure?.55:1);what=c.vault?'密库解锁中':'正在搜索'}
if(kind==='reload'){if(g.ammo===g.gun.size)return msg('弹匣已满');if(!g.reserve)return msg('备弹不足，请搜索物资箱');sec=g.gun.load;what='更换弹匣';tone(1700,.16,.27,0,0,true)}
if(kind==='med'){if(g.hp>=100)return msg('生命值已满');if(!g.med)return msg('医疗包不足');sec=g.medic?1.075:2.15;what='正在治疗'}
if(sec){if(touch){setSprint(false);g.quickWait=false;fire=kind==='reload'&&shooters.size>0}else fire=kind==='reload'&&mouseTrigger;g.shotQueued=0;g.action={kind,c,what,sec,t:0}}}
function finishAct(a){let g=game;g.action=null;if(a.kind==='use'){let c=a.c;c.open=true;c.lid.rotation.x=-1.43;
if(c.vault)g.key=false;grab(g,c)}
else if(a.kind==='reload'){let n=Math.min(g.reserve,g.gun.size-g.ammo);g.reserve-=n;g.ammo+=n;tone(2600,.17,.22,0,0,true)}
else if(lan.live())lan.medic();else{g.med--;g.hp=Math.min(100,g.hp+60);tone(580,.33,.1,900);msg('治疗完成','#61f4cd')}}
function tracer(a,b,c){let m=beam(active,c,a,b,.016);game.tracers.push({m,t:.065})}
function shoot(){if(!lan.canAct())return;let g=game;if(g.cd>0||g.action||state!=='playing')return;if(!g.ammo){if(g.reserve)act('reload');else if(g.msgT<=0)msg('弹药耗尽，请搜索物资箱');return}
g.ammo--;g.shotQueued=0;g.soundT=.62;g.noisePulse={x:g.x,z:g.z,at:g.t};g.cd=g.gun.delay+(touch?(g.t-g.lastShotTime<g.gun.delay+.026?Math.max(-.021,g.cd):0):(g.cd>-.02?g.cd:0));bang(true);g.muzzle=.058;flash.rotation.z=rand()*6;
let spread=((1-g.aim)*(.006+g.walk*.011)+.001)*(g.crouched?.65:1)+(g.standing?0:.024),ang=g.yaw+(rand()-.5)*spread,el=g.pitch+(rand()-.5)*spread,dx=Math.sin(ang),dz=-Math.cos(ang),dy=Math.tan(el),y=eyeY(g),reach=wallRay(g.x,y,g.z,dx,dy,dz,100),target,head=false;
if(dy<0)reach=Math.min(reach,-y/dy);
if(lan.live())lan.shot(ang,el);else for(let e of g.guards){if(e.hp<=0)continue;let x=e.x-g.x,z=e.z-g.z,d=x*dx+z*dz,side=Math.abs(x*dz-z*dx),h=(y+d*dy)/(e.boss?1.07:1)+.36*(e.stance||0);if(d<=0||d>=reach||side>(h>1.51?.235:.394)+(touch?.025:.004)*d||h<.36*(e.stance||0)||h>1.94)continue;
// A widened hit area may extend past the edge of cover. Verify the body sightline too.
if(side>(h>1.51?.235:.394)&&wallRay(g.x,y,g.z,x/d,dy,z/d,d)<d-.001)continue;
reach=d;target=e;head=h>1.52}
if(target){let e=target;e.lastHit=Math.round(g.gun.dmg*(head?2.5:1));e.hp-=e.lastHit;e.hit=.22;e.alert=6;e.wasHit=true;g.hit=.14;g.critical=head;g.lethal=e.hp<=0;tone(1500,.09,.13,490,.04);
if(e.hp<=0){guardDown(g,e);g.kills++;g.killT=1.5;g.killText=head?'爆头击败':'击败守卫';confirmedKill(g,e.boss?'港督':'守卫',head);e.f.visible=false}}
if(reach<96){let m=box(active,target?hot:amber,g.x+dx*reach,y+dy*reach,g.z+dz*reach,.085,.1,.078);g.tracers.push({m,t:.095})}
let kick=g.gun.kick*(1-.54*g.aim)*(g.crouched?.69:1);if(touch){thumbKick(g,kick);return}g.breath+=kick*.76;g.recoil=Math.min(1.3,g.recoil+.84);g.pitch=clamp(g.pitch+kick,-1.35,1.35);g.yaw+=(rand()-.5)*g.gun.kick*.44;
}

// A fallen soldier remains visual only. Probe the footprint once to pick a
// supported direction away from cover, then animate the existing skeleton.
function fallSpace(e,x,z,h){
 const floorAt=(px,pz)=>{
  let y=0;
  for(const b of wallList)if(b.h<=h+.025&&b.h>y&&Math.abs(b.x-px)<=b.w+.02&&Math.abs(b.z-pz)<=b.d+.02)y=b.h;
  return y
 };
 const floor=floorAt(x,z),yaw=pi-e.face,sign=Math.cos(e.phase)<0?-1:1;
 const start=Number.isFinite(e.fallFrom)?clamp(wrap(e.face-e.fallFrom),-.7,.7):0;
 let turn=0,best=0;
 for(const offset of [0,.52,-.52,1.04,-1.04,1.57,-1.57,2.09,-2.09,2.62,-2.62,pi]){
  const delta=wrap(start+offset*sign),dx=-Math.sin(yaw+delta),dz=-Math.cos(yaw+delta);
  let length=0;
  for(const d of [.34,.66,1,1.32,1.59,1.8]){
   const px=x+dx*d,pz=z+dz*d;
   if(occupied(px,pz,floor,d<1.55?.35:.22)||Math.abs(floorAt(px,pz)-floor)>.04)break;
   length=d
  }
  if(length>best){best=length;turn=delta}
  if(best>=1.8)break
 }
 return {turn,yaw,sign,floor,space:best,air:Math.max(0,h-floor)}
}
function restoreRanger(e,a){
 e.fall=null;e.fallFrom=null;e.dead=0;e.lastGrip=undefined;
 e.x=a.x;e.z=a.z;e.face=a.yaw;e.hit=0;e.flash=0;
 e.p.rotation.set(0,pi-a.yaw,0,'XYZ');e.p.position.set(a.x,a.height,a.z);
 e.hips.rotation.set(0,0,0);
 for(const leg of e.legs){leg.shin.rotation.set(0,0,0);leg.boot.rotation.set(0,0,0)}
 if(e.shade){e.shade.visible=false;e.shade.scale.set(1,1,1)}
}
function fallRanger(e,dt,a){
 if(!e.fall){
  const x=a?a.x:e.x,z=a?a.z:e.z,base=a?a.height:0;
  const b=e.fall=fallSpace(e,x,z,base);
  Object.assign(b,{x,z,t:0,hips:e.hips.position.y,stance:e.stance||0,armX:e.weaponRoot.rotation.x,armY:e.weaponRoot.position.y,probe:V()});
  e.p.visible=true;e.f.visible=false;e.hp=0;e.flash=0;
  if(!e.shade){e.shade=new T.Mesh(contactGeo,contactMat);active.add(e.shade)}
 }
 const b=e.fall,prev=b.t;
 b.t+=dt;
 if(!a&&b.t>=7){e.p.visible=e.shade.visible=false;return}
 if(prev>=.96)return;
 const t=b.t,s=b.sign,smooth=q=>{q=clamp(q,0,1);return q*q*(3-2*q)};
 // Knees give way first, then shoulders land and settle a fraction later.
 const drop=smooth(t/.26),roll=smooth((t-.035)/.57),settle=smooth((t-.48)/.37);
 const bend=drop*(1-settle),tight=clamp((1.8-b.space)/.8,0,1);
 const recoil=Math.sin(pi*clamp((t-.605)/.17,0,1));
 const tilt=(1.55-.58*tight)*roll-.054*recoil;
 e.p.position.set(b.x,0,b.z);
 e.p.rotation.set(-tilt,b.yaw+b.turn*smooth(t/.42),s*(.07*roll+.075*bend),'YXZ');
 e.hips.position.y=b.hips+(.88-b.hips)*drop-.17*bend;
 e.hips.rotation.y=s*.11*roll;
 e.torso.rotation.set(.07+.22*bend+(.42*tight-.06)*settle,.12*s*roll,-.05*s*bend);
 e.head.rotation.set(.18*bend+.035*settle,s*(.12*drop+.36*settle),-.11*s*roll);
 for(const l of e.legs){
  const inner=l.s===s,fold=inner?.36:.15;
  const knee=.22+b.stance*.6*(1-drop)+.79*bend+settle*(fold-.22+.49*tight);
  l.thigh.rotation.set(-knee,.06*l.s*roll,-l.s*(.06+.13*roll));
  l.shin.rotation.x=2*knee-.055;
  l.boot.rotation.set(-knee+.36*settle,l.s*.2*settle,0)
 }
 e.weaponRoot.rotation.set(b.armX*(1-drop)+.57*drop,-.067+.99*roll,.35*s*drop);
 e.weaponRoot.position.set(-.067-.06*roll,b.armY*(1-drop)+.31*drop,.287-.036*roll);
 for(const arm of e.arms){
  const grip=(arm.s<0?V(0,-.08,.008):V(.03,-.027,.22)).applyQuaternion(e.weaponRoot.quaternion).add(e.weaponRoot.position);
  grip.y+=1.01;armGrip(arm,grip)
 }
 // Ground using the animated soles, knees, pelvis, pack and helmet, including
 // the boss scale. The body never stretches. Airborne deaths retain gravity.
 e.p.updateMatrixWorld(true);
 const contact=(joint,y,z,r)=>b.probe.set(0,y,z).applyMatrix4(joint.matrixWorld).y-r*e.p.scale.y;
 let low=Math.min(contact(e.hips,0,0,.13),contact(e.torso,.29,-.055,e.heavy||e.boss?.22:.15),contact(e.head,.095,0,.13));
 for(const l of e.legs)low=Math.min(low,contact(l.shin,0,0,.083),contact(l.boot,-.05,.01,.06));
 const airborne=Math.max(0,b.air-9*t*t);
 e.p.position.y=b.floor-low+airborne+.024*recoil;
 const theta=b.yaw+b.turn,center=.92*Math.sin(tilt);
 e.shade.visible=airborne<.24;
 e.shade.position.set(b.x-Math.sin(theta)*center,b.floor+.018,b.z-Math.cos(theta)*center);
 e.shade.rotation.set(-pi/2,theta,0,'YXZ');e.shade.scale.set(.8,1+1.13*roll,1)
}
function ai(e,dt){if(e.hp>0)updateEnemy(e,dt)}
function tick(dt){let g=game;if(lan.live()){if(!lan.step(dt))return}else g.t+=dt;if(g.redT>0&&(g.redT-=dt)<=0)hideRelic();if(!lan.live()&&g.t>=480)return end(false,'封锁时间已到');g.cd=Math.max(-.03,g.cd-dt);g.msgT-=dt;g.killT-=dt;g.hurt-=dt;g.hit-=dt;g.muzzle=(g.muzzle||0)-dt;
g.soundT=Math.max(0,g.soundT-dt);g.shotQueued=Math.max(0,g.shotQueued-dt);travel(g,dt);

if(g.ammo===0&&g.reserve>0&&!g.action&&g.cd<=0)act('reload');
if(g.action){let s=g.action;s.t+=dt;if(s.c&&(dist(s.c,g)>3.15||!clear(g,s.c,.75))){g.action=null;msg('已离开搜索范围')}else if(s.t>=s.sec)finishAct(s)}
let aiming=ads&&!g.action;
if(touch){const rate=aiming?[24,28,19][lan.gun()]:26;g.aim+=((aiming?1:0)-g.aim)*(1-Math.exp(-rate*dt));if(Math.abs(g.aim-Number(aiming))<.008)g.aim=Number(aiming);if(g.quickWait&&(!ads||g.aim>=quickAimPoint))g.quickWait=false}
else g.aim+=((aiming?1:0)-g.aim)*Math.min(1,dt*14);
if(touch)mobileReturn(g,dt);
else{const recovery=g.breath*(1-Math.exp(-dt*9));g.breath-=recovery;g.pitch=clamp(g.pitch-recovery,-1.35,1.35)}
g.recoil*=Math.exp(-dt*9);
if(touch)thumbAssist(g,dt);
if((fire||g.shotQueued>0)&&(!touch||!g.quickWait))shoot();
if(!lan.live())for(let e of g.guards){ai(e,dt);if(state!=='playing')return}
g.tracers=g.tracers.filter(s=>{s.t-=dt;if(s.t<=0)s.m.removeFromParent();return s.t>0});
if(lan.live())return;g.inside=dist(g,exitPoint)<3.22;
if(g.inside&&g.loot.length){g.exit+=dt;if(g.exit>=4)end(true)}else g.exit=0;
}

const lessMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
function confirmedKill(g,who,head){
 const now=performance.now(),last=g.award;
 const chain=last&&now-last.at<3750?last.chain+1:1;
 g.award={at:now,who,head,chain};g.killT=1.5;g.lethal=true;g.hit=.22;
 tone(530,.135,.16,160);tone(head?1300:930,.11,.13,head?1870:1190,.055);
 if(head||chain>1)tone(1580,.14,.085,2100,.125)
}
function markDown(g,who='',from=g.from,head=false,gun=''){
 if(!g.down){
  g.down={at:performance.now(),yaw:g.yaw,pitch:g.pitch,eye:eyeY(g),from:g.yaw};
  g.map=false;g.award=null;g.action=null;g.killT=0;
  clearInput();$('play').classList.add('fallen');
  tone(145,.36,.28,35);tone(80,.24,.2,38,.36)
 }
 const d=g.down;
 if(who)Object.assign(d,{who,head,gun});
 if(Number.isFinite(from))d.from=from
}
function restoreView(g){
 g.down=null;g.award=null;$('play').classList.remove('fallen')
}
function downView(g){
 const d=g.down,age=(performance.now()-d.at)*.001;
 const t=lessMotion.matches?1:clamp(age/.69,0,1),f=t*t*(3-2*t);
 const side=Math.sin(d.from-d.yaw)<0?-1:1;
 camera.position.y=d.eye+(Math.max(0,g.height||0)+.36-d.eye)*f;
 camera.rotation.set(d.pitch*(1-f)-.083*f,-d.yaw,lessMotion.matches?0:side*.205*f,'YXZ');
 camera.fov=fixedFov(75)
}
function skullBadge(c,x,y,k,ink){
 c.save();c.translate(x,y);c.scale(k,k);
 c.fillStyle=ink;c.beginPath();c.moveTo(-6,5);c.lineTo(-10,2);c.lineTo(-10,-4);c.quadraticCurveTo(-10,-12,0,-12);c.quadraticCurveTo(10,-12,10,-4);
 c.lineTo(10,2);c.lineTo(6,5);c.lineTo(5,10);c.lineTo(-5,10);c.closePath();c.fill();
 c.fillStyle='#101a24';
 for(const s of [-1,1]){
  c.beginPath();c.moveTo(s*1,-1);c.lineTo(s*8,-4);c.lineTo(s*7,1);c.lineTo(s*3,2);c.fill();
  c.fillRect(s*2-.7,6,1.4,5)
 }
 c.restore()
}
function killBadge(c,g,w,h,txt,rect,line,small){
 const a=g.award;if(!a)return;
 const t=(performance.now()-a.at)*.001;if(t>1.6)return;
 const x=w*.5,y=h*.5+(small?51:74),ink=a.head?'#ffda61':'#ff8261';
 c.save();c.globalAlpha=clamp((1.6-t)*3.8,0,1);
 const u=lessMotion.matches?0:Math.max(0,1-t/.19);
 if(t<.24){
  c.save();c.translate(x,h*.5);c.rotate(pi/4);c.globalAlpha*=1-t/.24;
  for(let j=0;j<4;j++){c.rotate(pi/2);rect(-1.6,8+u*5,3.2,11+u*6,ink)}c.restore()
 }
 const title=(a.head?'爆头击败 ':'击败 ')+a.who;
 const size=small?13:16;
 c.font='bold '+size+'px Arial,"PingFang SC",sans-serif';
 const width=Math.ceil(c.measureText(title).width)+48+(a.chain>1?48:0);
 c.translate(x,y+u*6);const l=-width/2;
 rect(l,-15,width,31,'#07121eec');rect(l,-15,3,31,ink);rect(l+3,15,width-3,1,ink);
 skullBadge(c,l+20,0,.81+u*.24,ink);
 txt(title,l+37,1,size,white);
 if(a.chain>1)txt(a.chain+' 连杀',width/2-7,1,12,gold,'right');
 c.restore()
}
function downHud(c,g,w,h,txt,rect,small){
 const d=g.down,t=(performance.now()-d.at)*.001,x=w/2,y=h*.52;
 const respawn=lan.live()?lan.reviveInfo():null;
 const shade=c.createLinearGradient(0,0,0,h);
 shade.addColorStop(0,'#08101b99');shade.addColorStop(.42,'#0f18213d');shade.addColorStop(.96,'#020a13da');
 rect(0,0,w,h,shade);
 if(t<1.15){
  c.save();c.translate(x,y);c.rotate(d.from-d.yaw);c.globalAlpha=1-t/1.15;
  c.beginPath();c.arc(0,0,h*.275,-2.01,-1.13);c.lineWidth=6;c.strokeStyle=red;c.stroke();c.restore()
 }
 c.save();c.translate(x,y);c.globalAlpha=clamp(t*6+.15,.15,1);
 const ink='#ff9074',span=small?144:180;
 rect(-span,-43,span*2,91,'#061421dc');
 rect(-span,-43,span*2,2,ink);
 skullBadge(c,-39,-14,1.05,ink);txt('阵 亡',9,-14,small?23:25,white,'center');
 const cause=d.who?'被 '+d.who+(d.head?' 爆头击败':' 击败')+(d.gun?'   ·   '+d.gun:''):'行动中阵亡';
 txt(cause,0,21,small?13:15,'#dbebf1','center');
 if(respawn){
  const [left,duration,reason]=respawn;
  rect(-span,45,span*2,3,'#8398a877');rect(-span,45,span*2*clamp(1-left/duration,0,1),3,green);
  txt(reason||Math.max(.1,left).toFixed(1)+' 秒后重新部署',0,71,small?15:17,green,'center')
 }else txt('行动结束',0,71,16,'#f2d4c8','center');
 c.restore()
}


function render(dt){
let g=game,k=g.aim;
if(g.hp<=0&&!g.down)markDown(g);else if(g.hp>0&&g.down)restoreView(g);
camera.position.set(g.x,eyeY(g)+Math.sin(2*g.bob)*.019*g.walk*(1-k*.85),g.z);camera.rotation.set(g.pitch,-g.yaw,0,'YXZ');camera.fov=fixedFov(75+(g.gun.zoom-75)*k+(touch?0:g.running*5));if(g.down)downView(g);camera.updateProjectionMatrix();camera.updateMatrixWorld();
const nearby=g.action?null:near();if(touch)drawThumbs(nearby);animateRig(g,dt);if(lan.live())lan.drawActors(dt);distanceDetails(g);
for(const e of g.guards)if(e.hp<=0)fallRanger(e,dt,null);
smoke.forEach((s,i)=>{let t=(g.t*.24+i/16)%1;s.position.set(Math.sin(i+g.t)*.38+t*1.42,t*7,.3*Math.cos(i+g.t));s.scale.setScalar(.72+t*3.4);s.material.opacity=.46*(1-t)});
renderer.clear();renderer.render(world,camera);renderer.clearDepth();if(!g.down)renderer.render(handScene,hand);drawHud(nearby)
}


const gold='#ffd338',green='#55ffd2',white='#f5fbff',red='#ff7054';
const radarTiles=new Map();
function drawHud(nearby){
let c=hud,g=game,w=screenW,h=screenH,x=w/2,y=h/2,small=w<750||h<530,space=small?12:24;
c.clearRect(0,0,w,h);$('injury').style.opacity=Math.max(0,g.hurt*1.8,g.hp<26?.32:0);
const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)},txt=(s,x,y,size=15,col=white,align='left')=>{c.font='bold '+size+'px Arial,"PingFang SC",sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillStyle=col;c.shadowColor='#010b10';if(touch)c.shadowOffsetY=1.5;else c.shadowBlur=4;c.fillText(s,x,y);if(touch)c.shadowOffsetY=0;else c.shadowBlur=0},
line=(a,b,x,y,col,l=2)=>{c.strokeStyle=col;c.lineWidth=l;c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke()},
diamond=(x,y,col,r=8)=>{c.save();c.translate(x,y);c.rotate(pi/4);rect(-r,-r,r*2,r*2,'#03141ec9');c.strokeStyle=col;c.lineWidth=2;c.strokeRect(-r,-r,r*2,r*2);rect(-2,-2,4,4,col);c.restore()};
if(g.down){downHud(c,g,w,h,txt,rect,small);return}
let ms=h<340?66:small?86:147,top=space+screenInfo.top;let rightSpace=space+screenInfo.right;space+=screenInfo.left;
function radar(u,v,m){
 const s=m/81,xx=x=>u+m/2+x*s,zz=z=>v+m/2+z*s;
 rect(u-1,v-1,m+2,m+2,'#d3edfc80');
 const pixels=Math.round(m*2);
 let tile=radarTiles.get(pixels);
 if(!tile){
  tile=document.createElement('canvas');tile.width=tile.height=pixels;
  const a=tile.getContext('2d');a.scale(pixels/81,pixels/81);a.fillStyle='#0e202c';a.fillRect(0,0,81,81);
  a.lineWidth=81/m;a.strokeStyle='#9bbbd525';a.beginPath();
  for(let i=1;i<8;i++){let q=i*81/8;a.moveTo(q,0);a.lineTo(q,81);a.moveTo(0,q);a.lineTo(81,q)}
  a.stroke();a.fillStyle='#566c78';
  for(const b of wallList)a.fillRect(40.5+b.x-b.w,40.5+b.z-b.d,b.w*2,b.d*2);
  if(radarTiles.size>=4)radarTiles.clear();radarTiles.set(pixels,tile)
 }
 c.drawImage(tile,u,v,m,m);
if(!g.vault.open)diamond(xx(g.vault.x),zz(g.vault.z),'#ff514f',m>200?9:5);for(let b of g.crates)if(!b.open&&!b.vault)rect(xx(b.x)-2,zz(b.z)-2,4,4,gold);
for(let e of g.guards)if(e.hp>0&&(e.alert>0||e.boss||g.radar&&g.t%8<3)){rect(xx(e.x)-2,zz(e.z)-2,5,5,e.boss?'#ff9c35':red);if(e.boss&&m>200)txt('港督',xx(e.x),zz(e.z)-12,13,'#ffb745','center')}
if(lan.live())lan.icons(xx,zz,diamond);else diamond(xx(exitPoint.x),zz(exitPoint.z),green,m>200?8:4);
c.save();c.translate(xx(g.x),zz(g.z));c.rotate(g.yaw);c.fillStyle='#e0f7ff38';c.beginPath();c.moveTo(0,0);c.arc(0,0,m*.2,-2.19,-.95);c.fill();c.fillStyle=white;c.beginPath();c.moveTo(0,-8);c.lineTo(5,5);c.lineTo(0,3);c.lineTo(-5,5);c.fill();c.restore()}
radar(space,top,ms);
if(!small)txt(touch?'雾港码头  ·  点按地图':'雾港码头    [M] 地图',space,top+ms+19,14);
let mx=space+ms+14;if(lan.live())lan.hud(mx,top,txt,small);else{txt(clock(Math.ceil(480-g.t)),mx,top+12,small?19:25,g.t<420?white:red);
txt(g.loot.length?'前往撤离点':'搜索物资箱',mx,top+40,small?13:16,g.loot.length?green:gold);
if(small&&w>480)txt(money(g.value),mx,top+62,13);if(!small){txt('背包  '+g.loot.length+' 件   '+money(g.value),mx,top+65,14);txt('击败  '+g.kills+'   '+(touch?'':'[B] 背包'),mx,top+88,14,'#d5e1e7');txt(g.vault.open?'密库已开启':g.key?'已持有密库钥匙':'红色菱形 · 港区密库',mx,top+113,14,g.key?green:'#ffa395');txt((g.job[2](g)?'✓ ':'')+g.job[0],space,top+ms+46,14,g.job[2](g)?green:white)}
}if(w>=(touch?800:700)){let deg=(g.yaw*180/pi%360+360)%360;for(let i=-5;i<=5;i++){let n=Math.round(deg/15)*15+i*15,u=x+(n-deg)*2.46;let a=(n+360)%360;line(u,15,u,a%45?20:25,'#fff9',1);if(a%45===0)txt(['北','东北','东','东南','南','西南','西','西北'][a/45],u,36,13,white,'center')}rect(x-2,10,4,11,gold)}
function screen(o,hh){let v=V(o.x,hh,o.z).project(camera);return [x+v.x*x,y-v.y*y,v.z>0&&v.z<1]}
for(let e of g.guards){if(e.hp<=0||e.alert<=0||!canSeePlayer(e,g))continue;let [u,v,ok]=screen(e,2.12-.36*(e.stance||0));if(!ok)continue;let s=clamp(680/dist(g,e),28,63);rect(u-s/2,v,s,4,'#08141a88');rect(u-s/2,v,s*e.hp/e.base,4,e.hit>0?white:red);if(e.boss)txt('港督',u,v-29,15,'#ff9c72','center');else if(e.reloadT>0&&dist(e,g)<16)txt('换弹',u,v-23,12,white,'center');if(e.hit>0)txt('−'+e.lastHit,u,v-14,14,white,'center')}
let nearestBox,boxDistance=Infinity;
for(let b of g.crates){if(b.open||b.vault)continue;let d=dist(b,g);if(d<boxDistance){nearestBox=b;boxDistance=d}if(d>21||d<1.25||!clear(g,b,1.01))continue;let [u,v,ok]=screen(b,1.16);if(ok){diamond(u,v,gold,6);txt(Math.ceil(d)+' m',u,v-21,13,gold,'center')}}
function guideTo(b,name,col){let a=wrap(bearing(g,b)-g.yaw),d=Math.ceil(dist(g,b));if(d<=3)return;let [u,v,ok]=screen(b,3.5);
let edge=!ok||u<65||u>w-65;if(edge){u=a<0?55:w-55;v=y;txt(a<0?'◀':'▶',u+(a<0?-29:29),v,16,col,'center')}v=clamp(v,86,h-90);diamond(u,v,col,8);txt(name+' '+d+'m',u,v-23,small?12:14,col,'center')}
if(!g.vault.open)guideTo(g.vault,g.key?'已解锁密库':'密库','#ff7468');if(g.loot.length)guideTo(exitPoint,'撤离点',green);else if(nearestBox&&(dist(g,nearestBox)>20||Math.abs(wrap(bearing(g,nearestBox)-g.yaw))>.75||!clear(g,nearestBox)))guideTo(nearestBox,'物资箱',gold);
let base=h-(small?12:24)-screenInfo.bottom,bw=small?110:184;
if(touch){base=h-12-screenInfo.bottom;bw=95}if(g.maxArmor){rect(space,base-14,bw,4,'#092136');rect(space,base-14,bw*g.armor/g.maxArmor,4,'#64ccff');txt('护甲 '+g.armor,space,base-53,small?12:15,'#7dd7ff')}
rect(space,base-7,bw,7,'#031722bb');rect(space,base-7,bw*g.hp/100,7,g.hp<30?red:white);
rect(space,base+3,bw*g.stamina/100,3,gold);txt('+ '+g.hp,space,base-28,small?19:27,g.hp<30?red:white);txt((touch?'医疗 ':'[Q] 治疗  ')+g.med,space+bw,base-26,small?12:14,white,'right');
if(!touch||h>=445)txt(g.gun.name,w-rightSpace,base-51,small?14:17,white,'right');txt(g.ammo+'',w-rightSpace-60,base-19,small?30:42,g.ammo<=5?gold:white,'right');txt('/ '+g.reserve,w-rightSpace,base-16,18,white,'right');
if(!small&&!touch)txt((ads?'瞄准':'腰射')+'   /   '+(lan.gun()===2?'精确':'全自动'),w-rightSpace,base-77,13,'#cbd9e0','right');
if(!g.action){c.save();c.translate(x,y);let gap=touch?5.5+g.recoil*7+g.walk*3:7+g.recoil*11+g.walk*4;c.shadowBlur=3;c.shadowColor='#000';if(g.aim<.85)for(let i=0;i<4;i++){c.rotate(pi/2);rect(-1,gap,2,7,white)}
rect(-1.6,-1.6,3.2,3.2,g.aim>.8?'#ff3925':white);
if(g.hit>0){c.rotate(pi/4);for(let i=0;i<4;i++){c.rotate(pi/2);rect(-1.3,7,2.6,9,g.lethal?red:gold)}}
if(g.hurt>0){c.setTransform(c.canvas.width/w,0,0,c.canvas.height/h,x*c.canvas.width/w,y*c.canvas.height/h);c.rotate(g.from-g.yaw);c.beginPath();c.arc(0,0,Math.min(114,h*.22),-1.98,-1.16);c.lineWidth=6;c.strokeStyle=red;c.stroke()}c.restore()}
extraHUD(c,g,x,y,w,h,txt,rect,line,small);let prompt='',progress=-1,col=white;
if(g.action){prompt=g.action.what;progress=g.action.t/g.action.sec;col=gold}
else if(g.inside){prompt=g.loot.length?'正在撤离   '+(4-g.exit).toFixed(1)+' s':'至少携带一件物资才能撤离';progress=g.exit/4;col=green}
else if(nearby?.vault){prompt=g.key?(touch?'点击搜索开启密库':'[ E ]   使用密库钥匙'):'击败港督获取密库钥匙';col='#ff9389'}else if(nearby){prompt=touch?'点击搜索':'[ E ]   搜索物资箱';col=gold}
else if(g.ammo===0)prompt=g.reserve?(touch?'正在准备换弹':'[ R ]   更换弹匣'):'弹药耗尽';
if(prompt){let a=y+h*(touch?.31:.18),pw=touch?Math.min(200,w*.28):234;rect(x-pw/2,a-19,pw,38,'#07131dcc');txt(prompt,x,a,touch?Math.min(15,pw/(prompt.length+1)):16,col,'center');if(progress>=0)rect(x-pw/2,a+17,pw*progress,3,col)}
if(g.msgT>0)txt(g.msg,x,y-h*.176,small?14:18,g.msgColor,'center');
if(g.award)killBadge(c,g,w,h,txt,rect,line,small);
if(!lan.live()&&!small&&!touch&&g.t<11&&!g.loot.length)txt('WASD 移动    Shift 冲刺    空格 跳跃    C 蹲伏    E 搜索    R 换弹    Q 治疗',x,h-37,15,white,'center');
if(!touch&&!document.pointerLockElement&&w>600)txt('拖动鼠标转向  ·  点击画面锁定视角',x,h-69,14,gold,'center');
if(lan.live())lan.overlay(c,w,h,txt,rect,screen);if(g.map){rect(0,0,w,h,'#03121dc9');let s=Math.min(w*.77,h*.72);radar(x-s/2,y-s/2,s);txt('雾港码头   /   战术地图',x,y-s/2-24,18,white,'center');txt(lan.live()?(lan.mode()==='pve'?'绿菱 队友　红点 守卫':'每 6 秒标记敌方位置'):'黄点 物资箱　红菱 密库　绿菱 撤离点',x,y+s/2+24,14,white,'center')}
}
function look(dx,dy,scale=1){tilt(dx,dy,scale)}
onkeydown=e=>{if(!$('loading').hidden)return;let k=e.code;if(e.altKey&&k==='Enter'){e.preventDefault();if(!e.repeat)toggleGameFull();return}if(e.repeat&&['Escape','KeyM','Enter','KeyH'].includes(k))return;
if(waitingTurn){if(k==='Escape')closeTurn();return}if(k==='KeyB'&&dialog==='bag'){resume();return}if(k==='Escape'||k==='KeyP'){if(dialog)back();else if(state==='playing')pause();return}
if(dialog)return;if(state==='lobby'){if(k==='Enter'&&document.activeElement.tagName!=='BUTTON'){e.preventDefault();start()}if(k==='KeyH')guide();return}
if(state!=='playing')return;keys[k]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(k))e.preventDefault();if(e.repeat)return;
if(k==='KeyB'){if(!lan.live())showBag();return}if(k==='KeyE'){if(game.action?.kind==='use')abortAction(game);else act('use')}if(k==='KeyQ')act('med');if(k==='KeyR')act('reload');if(k==='KeyM')game.map=!game.map;if(k==='Space')jump();if(k==='KeyC')duck();if(k==='KeyF')abortAction(game)};
onkeyup=e=>{keys[e.code]=false};
window.addEventListener('blur',()=>{if(!lan.focusLost())pause()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&!lan.has())pause()});
document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement){locking=true;drag=null}else if(locking){locking=false;if(state==='playing')pause()}});
$('play').oncontextmenu=e=>e.preventDefault();
$('view').onpointerdown=e=>{if(state!=='playing')return;if(touch||e.pointerType==='touch'){if(!touch||drag)return;drag=[...localPoint(e),e.pointerId];$('view').setPointerCapture(e.pointerId);return}
if(!document.pointerLockElement){drag=[e.clientX,e.clientY,e.pointerId];lock()}
};
// Pointer events only signal the first mouse button down and the last one up.
$('view').addEventListener('mousedown',e=>{
 if(touch||state!=='playing')return;
 if(e.button===0){mouseTrigger=true;pressFire()}
 if(e.button===2)ads=true
});
window.addEventListener('mouseup',e=>{
 if(touch)return;
 if(e.button===0)mouseTrigger=fire=false;
 if(e.button===2)ads=false
});
document.addEventListener('mousemove',e=>{if(state==='playing'&&document.pointerLockElement=== $('view'))look(e.movementX,e.movementY)});
window.addEventListener('pointermove',e=>{if(state!=='playing'||!drag||drag[2]!==e.pointerId||document.pointerLockElement)return;let [x,y]=localPoint(e);look(x-drag[0],y-drag[1],touch?2:1.5);drag=[x,y,e.pointerId]});
function release(e){if(drag&&drag[2]===e.pointerId)drag=null;if(e.pointerType!=='touch'&&!touch){mouseTrigger=fire=ads=false;if(e.type==='pointercancel'&&game)game.shotQueued=0}}
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);
let last=performance.now(),menuLast=0;
function loop(now){frameHealth((now-last)/1000);let dt=clamp((now-last)/1000,0,.085);last=now;if(state==='lobby'){if(now-menuLast>=32){weather(Math.min((now-menuLast)/1000,.08));menuLast=now}}else if(state==='playing'){let n=Math.ceil(dt/.021);for(let j=0;j<n&&state==='playing';j++)tick(dt/n);if(state==='playing')render(dt)}else if(state==='finishing'&&!contextLost)render(dt);requestAnimationFrame(loop)}

