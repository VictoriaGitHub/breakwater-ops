'use strict';
const lootBook=[
['加密芯片',16800,'chip',1],['信号模块',9800,'radio',0],['光学镜头',12500,'lens',0],['军用电台',22000,'radio',1],['金条',52000,'ingot',2],['机密硬盘',36500,'disk',2],
['赤潮之心',388000,'gem',3,'深海打捞出的六棱晶体，中心藏着一道赤色潮汐。'],
['沉船金冠',528000,'crown',3,'失踪商船上的王冠，七颗宝石依然完好。'],
['极夜怀表',688000,'watch',3,'船长留下的铂金航海表，指针停在最后一次靠港时。'],
['海神之眼',1080000,'eye',3,'传说能穿透浓雾的古代航海仪，雾港最珍贵的藏品。']
];
const grades=['精良','稀有','传说','大红'],colors=['#6fc8f7','#c39cfe','#ffbf49','#ff625e'],slots=['防护','武器改装','战术装备'];
const shop=[
['陶瓷插板',16000,0,'vest',0,'吸收 35 点伤害，每局自动补满。'],
['重型装甲',68000,0,'vest',2,'吸收 90 点伤害，移动速度降低 6%。'],
['快拔弹匣',12000,1,'mag',0,'换弹时间缩短 40%，弹匣容量增加 25%。'],
['穿甲弹组',54000,1,'ammo',1,'所有主武器伤害增加 35%。'],
['急救套件',15000,2,'med',0,'额外携带 2 个医疗包，治疗时间减半。'],
['脉冲雷达',42000,2,'scan',1,'每 8 秒在小地图上标记全部守卫 3 秒。'],
['反应装甲',215000,0,'vest',3,'吸收 125 点伤害，击败守卫恢复 20 点护甲。'],
['竞赛枪机',265000,1,'ammo',3,'射速提高 30%，后坐力降低 45%，伤害增加 20%。'],
['寻宝仪',320000,2,'scan',3,'普通箱大红概率翻倍，搜索时间缩短 45%。']
];
const contracts=[['搜满 3 箱后撤离',18000,g=>g.loot.length>=3],['击败 3 名守卫后撤离',26000,g=>g.kills>=3],['开启密库并撤离',56000,g=>g.vault.open],['带出价值 10 万的物资',38000,g=>g.value>=100000]];
const artPaths={
gem:'<path fill="#8b1228" d="M10 32 28 13h43l18 19-39 52z"/><path fill="#ff514e" d="M10 32h79L71 13H28z"/><path fill="#ff9586" d="m10 32 35-17-12 17 17 52z"/><path fill="#c51d43" d="M33 32h34L50 84z"/><path fill="#ff6961" d="M50 84 67 32 51 13 33 32z"/><path fill="#fff4dd" d="M33 32 51 13 45 31 50 84z"/><path fill="#ff3747" d="M67 32h22L50 84z"/>',
crown:'<path fill="#a56919" d="m13 24 23 15 14-26 16 26 22-15-9 49H22z"/><path fill="#efad39" d="m13 24 20 22 17-33 17 33 21-22-10 38H22z"/><path fill="#ffe394" d="M13 24 26 55 22 60zm37-11 4 41h-8zm38 11-9 36-5-6zM21 64h58v9H21z"/><path fill="#f72e4b" d="m50 31 9 12-9 12-9-12z"/><g fill="#fff1af"><circle cx="13" cy="24" r="5"/><circle cx="50" cy="13" r="5"/><circle cx="88" cy="24" r="5"/></g><path stroke="#8c4c14" stroke-width="3" d="M24 69h53"/>',
watch:'<circle cx="50" cy="13" r="10" fill="none" stroke="#dcb55d" stroke-width="5"/><circle cx="50" cy="52" r="34" fill="#987841" stroke="#ffe597" stroke-width="5"/><circle cx="50" cy="52" r="27" fill="#142938" stroke="#e0cfaa" stroke-width="3"/><circle cx="50" cy="52" r="22" fill="none" stroke="#ffe7a9" stroke-dasharray="2 5" stroke-width="4"/><path d="M50 31v22l13 8" fill="none" stroke="#eed9aa" stroke-width="4"/><path d="m50 53 9-17" stroke="#ff4a63" stroke-width="2"/><circle cx="50" cy="52" r="4" fill="#fff2b4"/>',
eye:'<circle cx="50" cy="47" r="36" fill="#773528" stroke="#ffd56c" stroke-width="4"/><circle cx="50" cy="47" r="29" fill="#192433" stroke="#df9934" stroke-width="4" stroke-dasharray="4 4"/><path fill="#ffe387" d="m50 3 8 34 37 10-37 9-8 35-9-35L5 47l36-10z"/><path fill="#a96d27" d="m50 3 8 34-8 10-9 9L5 47h45v44l8-35 37-9H50z"/><circle cx="50" cy="47" r="18" fill="#fa3451" stroke="#fee6a2" stroke-width="4"/><circle cx="50" cy="47" r="10" fill="#621124"/><circle cx="46" cy="41" r="5" fill="white"/>',
vest:'<path fill="#2b3946" stroke="currentColor" stroke-width="3" d="M18 11h19q13 24 26 0h19v23l8 10-7 39H17l-7-39 8-10z"/><path fill="#516270" d="M19 13h13v21H19zm49 0h13v21H68zM25 28h50v47H25z"/><path d="M32 38h36M32 45h36" stroke="#243543" stroke-width="4"/><path fill="currentColor" d="M39 28h22v5H39zM14 47h8v9h-8zm64 0h8v9h-8z"/><path fill="#26333c" stroke="#84929b" stroke-width="2" d="M21 54h17v23H21zm21 0h16v23H42zm20 0h17v23H62z"/>',
ammo:'<g transform="rotate(30 50 46)"><path fill="#ae7133" d="M19 34h16v45H19zm23-8h16v53H42zm23 8h16v45H65z"/><path fill="#ffe294" d="M21 34h5v40h-5zm23-8h5v48h-5zm23 8h5v40h-5z"/><path fill="currentColor" d="M19 34 27 8l8 26zm23-8L50 1l8 25zm23 8 8-26 8 26z"/><path stroke="#ffda88" stroke-width="4" d="M18 78h18m5 0h18m5 0h18"/></g>',
mag:'<g transform="rotate(-24 50 46)"><path d="M29 9h41q0 44-12 76L20 73q10-30 9-64" fill="#455665" stroke="#92a1a8" stroke-width="3"/><path stroke="#182530" stroke-width="5" d="m38 22-7 45m19-45-7 48m19-48-7 51"/><path fill="currentColor" d="M26 11h48v8H26zm-8 57 45 13-2 8-45-13z"/></g>',
med:'<rect x="31" y="10" width="38" height="26" rx="6" fill="none" stroke="#94a3a9" stroke-width="6"/><rect x="10" y="23" width="80" height="55" rx="9" fill="#566b62" stroke="#8a9d8d" stroke-width="3"/><path stroke="#25373a" stroke-width="7" d="M22 23v55m56 0V23"/><path fill="#f3eee1" d="M44 32h12v12h12v12H56v12H44V56H32V44h12z"/>',
scan:'<circle cx="50" cy="46" r="35" fill="#172f38" stroke="#758999" stroke-width="6"/><g stroke="currentColor" fill="none"><circle cx="50" cy="46" r="25"/><circle cx="50" cy="46" r="14"/><path d="M50 13v66M17 46h66"/></g><path fill="currentColor" opacity=".5" d="m50 46 28-15Q65 12 50 14z"/><circle cx="59" cy="33" r="4" fill="white"/>',
chip:'<g transform="rotate(-25 50 46)"><rect x="20" y="16" width="60" height="60" rx="5" fill="#136558" stroke="#92cbb2" stroke-width="3"/><path stroke="#e4be65" stroke-width="8" stroke-dasharray="4 4" d="M23 24h54M23 68h54"/><rect x="31" y="29" width="38" height="34" fill="#192833" stroke="#92a9b7" stroke-width="3"/><path stroke="currentColor" stroke-width="3" d="M38 40h24M38 47h15"/></g>',
radio:'<path fill="#768490" d="M35 6h6v30h-6zM61 16h9v20h-9z"/><rect x="24" y="25" width="52" height="58" rx="6" fill="#32434a" stroke="#839097" stroke-width="3"/><path fill="currentColor" d="M31 34h38v16H31z"/><path stroke="#131f28" stroke-width="5" d="M33 58h34M33 66h34m-34 8h34"/>',
ingot:'<path fill="#b8790e" d="m7 55 47-35 33 9 7 18-47 34-40-9z"/><path fill="#ffe69a" d="m7 55 47-35 33 9-45 36z"/><path fill="#edab2f" d="m7 55 35 10 5 16-40-9z"/><path stroke="#be8125" stroke-width="5" d="m39 47 15-11"/>',
disk:'<g transform="rotate(18 50 46)"><rect x="21" y="9" width="58" height="75" rx="5" fill="#28333d" stroke="#9da6ae" stroke-width="4"/><circle cx="50" cy="38" r="22" fill="#91a0ab"/><circle cx="50" cy="38" r="8" fill="#344354"/><path stroke="currentColor" stroke-width="5" d="M29 69h41M65 55 49 38"/></g>'
};
function art(id){return '<span class="art"><svg viewBox="0 0 100 92" aria-hidden="true">'+artPaths[id]+'</svg></span>'}
const coin='<svg class="coin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m12 1 10 5.5v11L12 23 2 17.5v-11zM16 8h-6l-3 4 3 4h6M5 12h9"/></svg>';
function initMarket(){
$('cash').onclick=()=>market('trade');$('stash').onclick=()=>market('stash');$('trade').onclick=()=>market('trade');$('contract').onclick=briefing;
syncCash();save()
}
function currentJob(){return contracts[pref.jobs%contracts.length]}
function syncCash(){
if(!pref.stash)return;
$('cash').innerHTML=coin+pref.funds.toLocaleString('en-US');$('cash').title='行动币 · 进入交易所';
$('contract').innerHTML='<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none"><path d="M7 4H4v18h16V4h-3M8 2h8v5H8zM8 14l3 3 6-6"/></svg>'+currentJob()[0]+'<b>+'+money(currentJob()[1])+'</b>';
$('equipList')?.remove();let worn=pref.worn.filter(x=>x!=null).map(i=>shop[i][0]);if(worn.length)$('equipped').querySelector('span').insertAdjacentHTML('beforeend','<span id="equipList">'+worn.join(' · ')+'</span>');
}
function briefing(){pullProgress();
show('brief','雾港悬赏',row('当前委托',currentJob()[0])+row('撤离额外奖励',money(currentJob()[1]))+'<p>委托自动接取，完成并撤离后直接发放行动币，下次出击刷新任务。</p><h3 class="danger">特别目标 · 港区密库</h3><p>在地图上找到红色标记，击败「港督」自动获得钥匙。搜索附近的红色密库，首次开启必出大红。之后连续两次未出，下次必出。</p>'+btn('briefGo','查看大红图鉴'));$('briefGo').onclick=()=>market('album')
}


const sellPrice=i=>Math.floor(shop[i][1]*.7),sumItems=list=>list.reduce((s,o)=>s+o.val,0),itemTitle=(i,t)=>'<div class="itemhead">'+art(i[2])+'<div><small>'+t+'</small><b>'+i[0]+'</b></div></div>';
function equipCard(i){
let [name,cost,slot,img,rank,desc]=shop[i],owned=pref.owned.includes(i),worn=pref.worn[slot]===i;
return '<div class="item '+(worn?'worn':'')+'" style="--tier:'+colors[rank]+'">'+itemTitle([name,0,img],slots[slot]+' · '+(worn?'已装备':owned?'已拥有':grades[rank]))+'<div class="desc">'+desc+'</div><div class="buttons">'+(owned?'<button class="'+(worn?'activeKit':'buy')+'" data-equip="'+i+'">'+(worn?'卸下':'装备')+'</button><button data-sell="'+i+'">出售 '+money(sellPrice(i))+'</button>':'<button class="buy" data-buy="'+i+'" '+(pref.funds<cost?'disabled':'')+'>'+(pref.funds<cost?'余额不足':'购买并装备')+'　'+money(cost)+'</button>')+'</div></div>'
}
function pocket(list){return '<div class="bundle">'+list.map(o=>{let a=lootBook[o.id];return '<div class="pocket" style="--tier:'+colors[a[3]]+'">'+art(a[2])+'<b>'+a[0]+'</b><strong>'+money(o.val)+'</strong></div>'}).join('')+'</div>'}
function market(tab,note='',keep=false){
pullProgress();let pos=keep?$('panel').scrollTop:0;
let stash=pref.stash,regular=stash.filter(o=>o.id<6),owned=pref.owned,section='',foot='',lead='';
let tabs=[['stash','物资仓库'],['kit','我的装备'],['trade','交易所'],['album','大红图鉴']];
let top='<div class="sect">'+tabs.map(([k,n])=>'<button data-tab="'+k+'" class="'+(tab===k?'selected':'')+'">'+n+'</button>').join('')+'<span class="money">'+coin+pref.funds.toLocaleString('en-US')+'</span></div>';
if(tab==='trade'||tab==='kit'){
lead=tab==='trade'?'用行动币购买装备，自动替换同栏装备。装备永久保留，可按原价的 70% 出售。':'每栏可装备一件。卸下后留在仓库，出击失败不掉落。';
section='<div class="storegrid">'+(tab==='trade'?shop.map((_,i)=>i):owned).map(i=>equipCard(i)).join('')+'</div>';
if(tab==='kit'&&!owned.length)section='<div class="inventoryEmpty"><b>尚未购入装备</b>三把基础枪械随时可用，去交易所添置防具和配件。</div>';
foot='已装备 '+pref.worn.filter(i=>i!=null).length+' / 3 栏'+(tab==='kit'?btn('toTrade','前往交易所','miniBtn'):btn('toKit','查看配装','miniBtn'))
}else if(tab==='album'){
lead='成功带出即可点亮，出售后仍保留记录。普通箱有概率出大红，击败港督可获得密库钥匙。';
section='<div class="storegrid">'+lootBook.slice(6).map((a,i)=>'<div class="item '+(!pref.album[i]?'locked':'')+'" style="--tier:'+colors[3]+'">'+itemTitle(a,pref.album[i]?'已带出 × '+pref.album[i]:'尚未带出')+'<div class="desc">'+a[4]+'</div><b class="danger">基础价值 '+money(a[1])+'</b></div>').join('')+'</div>';
foot='已收集 '+pref.album.filter(Boolean).length+' / 4　·　'+(!pref.vaults?'首次开密库必出大红':pref.pity>=2?'下次开密库必出大红':'密库保底进度 '+pref.pity+' / 2')+btn('toBrief','查看悬赏','miniBtn')
}else{
lead='撤离物资按实际估值出售。批量出售会保留全部大红。';
let stacks={};for(let o of stash){let k=o.id+'-'+o.val;(stacks[k]??=[]).push(o)}
section=stash.length?'<div class="storegrid">'+Object.values(stacks).sort((a,b)=>b[0].val-a[0].val).map(arr=>{let o=arr[0],a=lootBook[o.id];return '<div class="item" style="--tier:'+colors[a[3]]+'">'+itemTitle(a,grades[a[3]]+' · 持有 '+arr.length+' 件')+'<div class="buttons"><button data-cashout="'+stash.indexOf(o)+'">出售一件　'+money(o.val)+'</button></div></div>'}).join('')+'</div>':'<div class="inventoryEmpty"><b>仓库等待补给</b>搜索物资箱，携带战利品在绿色撤离圈内停留 4 秒。</div>';
foot='<span>共 '+stash.length+' 件　估值 <b>'+money(sumItems(stash))+'</b></span>'+(regular.length?btn('sellAll','出售非大红　'+money(sumItems(regular)),'sellall'):btn('toTrade','前往交易所','miniBtn'))
}
show('market','后勤中心',top+'<p class="lead">'+lead+'</p>'+section+'<div class="marketfoot">'+foot+'</div><div role="status" class="restock">'+note+'</div>');
$('panel').classList.add('market');$('panel').scrollTop=pos;
function unchanged(){
 if(!pullProgress()&&stash===pref.stash&&owned===pref.owned)return true;
 market(tab,'另一页面已更新仓库，请核对后重新操作',true);return false
}
let bind=(attr,fn)=>$('panel').querySelectorAll('[data-'+attr+']').forEach(b=>b.onclick=()=>unchanged()&&fn(b.dataset[attr]));
bind('tab',t=>market(t));if($('toTrade'))$('toTrade').onclick=()=>market('trade');if($('toKit'))$('toKit').onclick=()=>market('kit');if($('toBrief'))$('toBrief').onclick=briefing;
function done(s){syncCash();save();market(tab,s,true);tone(770,.13,.1,980);tone(1060,.15,.1,1300,.09)}
bind('buy',v=>{let i=+v,[name,price,slot]=shop[i];if(owned.includes(i)||price>pref.funds)return;owned.push(i);pref.funds-=price;pref.worn[slot]=i;done('已购买并装备 '+name)});
bind('equip',v=>{let i=+v,[name,,slot]=shop[i];if(!owned.includes(i))return;let remove=pref.worn[slot]===i;pref.worn[slot]=remove?null:i;done((remove?'已卸下 ':'已装备 ')+name)});
function confirmSell(title,body,go){show('confirm','确认出售',row('物品',title)+'<p>'+body+'</p>'+btn('confirmSell','确认出售')+btn('cancelSell','取消','alt'));$('confirmSell').onclick=()=>unchanged()&&go();$('cancelSell').onclick=()=>market(tab)}
bind('sell',v=>{let i=+v,[name,,slot]=shop[i];confirmSell(name,'出售可得 '+money(sellPrice(i))+'。如已装备，将自动卸下。',()=>{if(!owned.includes(i))return;if(pref.worn[slot]===i)pref.worn[slot]=null;owned.splice(owned.indexOf(i),1);pref.funds+=sellPrice(i);done('已出售 '+name+'　+'+money(sellPrice(i)))})});
bind('cashout',v=>{let o=stash[+v],name=lootBook[o.id][0];let sell=()=>{if(!stash.includes(o))return;stash.splice(stash.indexOf(o),1);pref.funds+=o.val;done('已出售 '+name+'　+'+money(o.val))};if(o.id>=6)confirmSell(name,'这是大红藏品。出售可得 '+money(o.val)+'，图鉴仍会保留。',sell);else sell()});
if($('sellAll'))$('sellAll').onclick=()=>unchanged()&&confirmSell('非大红物资 × '+regular.length,'合计 '+money(sumItems(regular))+'，大红将继续保存在仓库中。',()=>{pref.stash=stash.filter(o=>o.id>=6);pref.funds+=sumItems(regular);done('批量出售完成　+'+money(sumItems(regular)))})
}
function modifiedGun(base,mod){const gun={...base};if(mod===2){gun.size=Math.ceil(gun.size*1.25);gun.load*=.6}else if(mod===3)gun.dmg=Math.round(gun.dmg*1.35);else if(mod===7){gun.dmg=Math.round(gun.dmg*1.2);gun.delay/=1.3;gun.kick*=.55}return gun}
function loadKit(g){pullProgress();
let [armor,mod,util]=pref.worn;g.maxArmor=g.armor=armor===0?35:armor===1?90:armor===6?125:0;g.speed=armor===1?.94:1;g.reactive=armor===6;g.radar=util===5;g.treasure=util===8;g.medic=util===4;
if(g.medic)g.med+=2;g.fieldMod=mod;g.gun=modifiedGun(g.gun,mod);
g.ammo=g.gun.size;g.reserve=g.ammo*5;g.jobId=pref.jobs;g.job=currentJob();g.bonus=0;g.redT=0;
}
function secureArea(g){
let sites=[[-22,0,-17,-3],[15,10,15,6],[-14,-11,-10,-9],[22,-18,19,-15]],valid=sites.filter(([x,z,u,v])=>allowed(x,z,.8)&&allowed(u,v,.5)),[x,z,u,v]=valid[Math.floor(rand()*valid.length)]||[-22,0,-17,-3];
let b=g.vault=crate(x,z,12);b.vault=true;g.crates.push(b);
b.p.scale.setScalar(1.32);
let e=g.boss=guard(u,v,99);e.boss=true;e.hp=e.base=[175,260,360][pref.mode];e.p.scale.setScalar(1.07);
g.guards.push(e);g.key=false
}
function guardDown(g,e){if(g.reactive)g.armor=Math.min(g.maxArmor,g.armor+20);if(e.boss){g.key=true;msg('已击败港督　·　获得密库钥匙','#ff9a80');tone(350,.32,.2,820);tone(950,.3,.2,1220,.18)}}
function grab(g,b){
let redChance=[.018,.035,.065][pref.mode]*(g.treasure?2:1),id;
if(b.vault){pullProgress();let jackpot=!pref.vaults||pref.pity>=2||rand()<[.23,.38,.55][pref.mode];pref.vaults++;pref.pity=jackpot?0:pref.pity+1;id=jackpot?6:rand()<.5?4:5;save()}
else id=rand()<redChance?6:rand()<.18?4+Math.floor(rand()*2):Math.floor(rand()*4);
if(id===6){let r=rand();id=r<.42?6:r<.73?7:r<.94?8:9}
let a=lootBook[id],val=Math.round(a[1]*[.8,1,1.8][pref.mode]);g.loot.push({id,val});g.value+=val;g.reserve+=g.gun.size;if(b.i%3===2)g.med++;
if(id>=6){g.redT=3.4;$('relic').innerHTML=art(a[2])+'<div><small>大红 · 稀世藏品</small><b>'+a[0]+'</b><strong>'+money(val)+'</strong></div>';$('relic').hidden=false;[330,494,660,988,1320].forEach((n,i)=>tone(n,.52,.17,n,i*.09));msg('藏品已装入背包，安全撤离后入库','#ffb5a0')}
else{msg(a[0]+'  +'+money(val)+'   ·   弹药 +'+g.gun.size+(b.i%3===2?'   医疗包 +1':''),colors[a[3]]);tone(640,.28,.15);tone(960,.32,.12,960,.12)}
}
function bankLoot(g){for(let o of g.loot){pref.stash.push(o);if(o.id>=6)pref.album[o.id-6]++}if(g.jobId===pref.jobs&&g.job[2](g)){g.bonus=g.job[1];pref.funds+=g.bonus;pref.jobs++}}
function hideRelic(){ $('relic').hidden=true }
function showBag(){pause();show('bag','战术背包',row('当前估值',money(game.value))+row('密库钥匙',game.key?'已获取':game.vault.open?'已使用':'击败港督获取')+row(game.job[0],game.job[2](game)?'等待撤离':'进行中')+(game.loot.length?pocket(game.loot):'<p>背包为空，靠近物资箱搜索。</p>')+btn('bagResume','继续行动'));$('bagResume').onclick=resume}
const litRed=lit(0xff3239);initMarket();

