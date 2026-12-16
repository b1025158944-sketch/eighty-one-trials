(function(){var P=CanvasRenderingContext2D.prototype,o=P.ellipse;P.ellipse=function(x,y,a,b,r,s,e,c){return o.call(this,x,y,a>0?a:0.01,b>0?b:0.01,r,s,e,c);};})(); // 半径算成负数时不报错
// 降妖八十一难 第四版 —— 割草解压小游戏主程序（v0.4.1：新妖怪首领立绘+攻击帧、主角走路帧、主角缩小、游戏风格弹窗、空槽剪影；v0.4：AI 图标、主角立绘+技能上身、装备、奇遇、搜打撤、动态难度等）
// 画面三层：底层 2D（地面、影子、经验球、光环）/ 中层 3D（主角模型、妖怪立体立绘）/ 顶层 2D（法术特效、数字）
(function(){
'use strict';
var D = window.GAME_DATA;
var cv = document.getElementById('cv'), ctx = cv.getContext('2d');
var bgc = document.getElementById('bg'), bctx = bgc.getContext('2d');
var glc = document.getElementById('gl');
var app = document.getElementById('app');
var $ = function(id){return document.getElementById(id);};
var W=0,H=0,DPR=1, Q={dpr:2, parts:220, texts:8, shadows:true, level:2};
// v0.4.2.5：被平台套在大尺寸框里（如233试玩页把游戏放进720宽的框再整体缩小）时，按约400宽排版再整体放大铺满，避免只占一半、字太小
var UIK=1;
function fitApp(){
  var iw=window.innerWidth, ih=window.innerHeight, inFrame=false;
  try{ inFrame = window.self!==window.top; }catch(e){ inFrame=true; }
  // v0.4.2.6：苹果手机上给整块画面加缩放会让3D画面盖住按钮（233网页试玩里看不到菜单、点不动），苹果手机改成直接铺满不缩放
  var isIOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  if(inFrame && iw>480 && isIOS){
    UIK=1; var s3=app.style; s3.position=s3.left=s3.top=s3.margin=s3.width=s3.height=s3.transformOrigin=s3.transform=''; s3.maxWidth='none';
  } else if(inFrame && iw>480){
    UIK=iw/400; var s=app.style;
    s.position='absolute'; s.left='0'; s.top='0'; s.margin='0'; s.maxWidth='none';
    s.width=(iw/UIK)+'px'; s.height=(ih/UIK)+'px'; s.transformOrigin='0 0'; s.transform='scale('+UIK+')';
  } else if(UIK!==1){
    UIK=1; var s2=app.style; s2.position=s2.left=s2.top=s2.margin=s2.maxWidth=s2.width=s2.height=s2.transformOrigin=s2.transform='';
  }
}
function resize(){
  fitApp();
  var r=app.getBoundingClientRect(); W=r.width/UIK; H=r.height/UIK; DPR=Math.min(Q.dpr,window.devicePixelRatio||1);
  cv.width=Math.round(W*DPR); cv.height=Math.round(H*DPR); bgc.width=cv.width; bgc.height=cv.height;
  if(window.R3&&R3.ok) R3.resize(W,H,Math.min(DPR,1.5));
}
window.addEventListener('resize',resize);

// ---------- 存档 ----------
var SAVE_KEY='xyjgc_save_en_v1';
var Store={ // v0.4.1.1：主存档 + 备份存档两份，读不到主的就用备份；写入失败会提示
  ok:true, warned:false,
  get:function(){ var a=null,b=null; try{a=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');}catch(e){} try{b=JSON.parse(localStorage.getItem(SAVE_KEY+'_bak')||'null');}catch(e){}
    if(a&&b&&(b.wt||0)>(a.wt||0)) return b; return a||b; },
  set:function(v){ try{ v.wt=Date.now(); var j=JSON.stringify(v); localStorage.setItem(SAVE_KEY,j); localStorage.setItem(SAVE_KEY+'_bak',j); Store.ok=(localStorage.getItem(SAVE_KEY)===j); }catch(e){ Store.ok=false; }
    if(!Store.ok&&!Store.warned){ Store.warned=true; setTimeout(function(){ try{ toast((typeof tap!=='undefined')?'存档没写进去！请检查手机存储空间后重进游戏':'存档没写进去！请用手机自带的浏览器（Safari）打开再玩'); }catch(e){} },300); } }
};
try{ if(navigator.storage&&navigator.storage.persist) navigator.storage.persist(); }catch(e){}
var HERO_SK={}; D.heroes.forEach(function(h){HERO_SK[h.skill]=h.id;});
// 开局就能抽到的通用技能（主角专属技能另算）
var FIRST_UNLOCK=['hmfs','lgc','hyjj','zjl','hjs','zyj','hhl','htl','jp','lht','ssz','qxj','dsf','jsy','rsg','hjq'];
var save=Store.get()||{};
function defSave(){
  save.coins=save.coins||0; save.best=save.best||0; save.bestStage=save.bestStage||0;
  save.up=save.up||{atk:0,hp:0,spd:0,pick:0,xp:0,coin:0};
  save.unlocked=save.unlocked||FIRST_UNLOCK.slice();
  save.heroes=save.heroes||['wukong']; save.hero=save.hero||'wukong';
  ['guanyu','wusong'].forEach(function(h){ if(save.heroes.indexOf(h)<0) save.heroes.push(h); }); // 三国、水浒各送一个，开局就能体验三本书
  save.seen=save.seen||{}; save.made=save.made||{};
  save.set=save.set||{sfx:true,bgm:true,shake:true};
  save.playSec=save.playSec||0; save.runs=save.runs||0; save.kills=save.kills||0;
  save.stash=save.stash||[]; save.rank=save.rank||[]; save.ach=save.ach||{}; save.tal=save.tal||{a:0,b:0,c:0}; save.eqSeen=save.eqSeen||{}; save.monSeen=save.monSeen||{}; save.bookGot=save.bookGot||{};
  if(!save.v4){ save.v4=1; save.stash.push({id:'jgb_e',q:1,uid:'gift1'},{id:'ct',q:1,uid:'gift2'},{id:'ylj',q:0,uid:'gift3'}); } // 第四版见面礼：仓库先放三件装备，第一局就能体验配装
}
defSave();
function persist(){ (save.stash||[]).forEach(function(it){ if(it&&it.id) save.eqSeen[it.id]=1; }); Store.set(save); } // v0.4.1.1：仓库里有的装备，图鉴名器页一律算已发现

// ---------- 数据索引 ----------
var SK={},BIG={},FIN={},HERO={};
D.skills.forEach(function(s){SK[s.id]=s;});
D.bigs.forEach(function(s){BIG[s.id]=s;});
D.finals.forEach(function(s){FIN[s.id]=s;});
D.heroes.forEach(function(h){HERO[h.id]=h;});
var STAGES=D.monsters;
var BOOKS={xy:'西游',sg:'三国',sh:'水浒'};
function bookOf(x){return (x&&x.book)||'xy';}
function curBook(){return bookOf(HD);}
var XYSK=D.skills.filter(function(s){return bookOf(s)==='xy';});
function bBigs(){var b=curBook(); return D.bigs.filter(function(x){return bookOf(x)===b;});}
function bFins(){var b=curBook(); return D.finals.filter(function(x){return bookOf(x)===b;});}
// 到达某关第一次时免费送一个技能（局后“下一目标”）
var STAGE_GIFT=(function(){ var lock=XYSK.filter(function(s){return FIRST_UNLOCK.indexOf(s.id)<0&&!HERO_SK[s.id];}); var m={}; for(var i=0;i<lock.length;i++) m[2+i]=lock[i].id; return m; })();
function poolSkills(){ // 局内可抽到的技能 = 已解锁通用 + 已拥有主角的专属技能 + 本局主角招牌大技能的材料；三国/水浒主角只抽本书技能池
  if(curBook()!=='xy'){ var bk=curBook(); return D.skills.filter(function(s){return bookOf(s)===bk;}).map(function(s){return s.id;}); }
  var out=save.unlocked.slice(); save.heroes.forEach(function(h){ if(HERO[h]&&bookOf(HERO[h])==='xy'&&out.indexOf(HERO[h].skill)<0) out.push(HERO[h].skill); });
  if(run&&HD&&HD.sig&&BIG[HD.sig]) BIG[HD.sig].recipe.forEach(function(r){ var id=r.split('_')[0]; if(out.indexOf(id)<0) out.push(id); });
  return out; }
var UPS=[
  {k:'atk',n:'攻击',d:'伤害 +6%',max:10,cost:60},
  {k:'hp',n:'生命',d:'生命上限 +12',max:10,cost:50},
  {k:'spd',n:'身法',d:'移速 +4%',max:5,cost:80},
  {k:'pick',n:'拾取',d:'拾取范围 +12%',max:5,cost:60},
  {k:'xp',n:'悟性',d:'经验 +6%',max:8,cost:90},
  {k:'coin',n:'化缘',d:'铜钱 +10%',max:5,cost:100}
];

// ---------- 音频（WebAudio 合成，无音频文件） ----------
var AC=null, master=null, lastSfx={};
function audioInit(){
  if(AC) return; try{AC=new (window.AudioContext||window.webkitAudioContext)(); master=AC.createGain(); master.gain.value=0.5; master.connect(AC.destination);}catch(e){AC=null;}
}
function tone(f,dur,type,vol,slide){
  if(!AC) return; var t=AC.currentTime, o=AC.createOscillator(), g=AC.createGain();
  o.type=type||'square'; o.frequency.setValueAtTime(f,t); if(slide) o.frequency.exponentialRampToValueAtTime(Math.max(30,f*slide),t+dur);
  g.gain.setValueAtTime(vol||0.1,t); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t+dur+0.02);
}
var noiseBuf=null;
function noise(dur,vol,freq){
  if(!AC) return; if(!noiseBuf){noiseBuf=AC.createBuffer(1,AC.sampleRate*0.5,AC.sampleRate);var d=noiseBuf.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
  var s=AC.createBufferSource(); s.buffer=noiseBuf; var f=AC.createBiquadFilter(); f.type='lowpass'; f.frequency.value=freq||1200;
  var g=AC.createGain(), t=AC.currentTime; g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t+dur);
}
function sfx(name,arg){
  if(!AC||!save.set.sfx) return; var now=performance.now(); var gap={hit:40,pop:28,gem:35,boom:80,zap:60,whoosh:90,fire:90,tap:30}[name]||0;
  if(lastSfx[name] && now-lastSfx[name]<gap) return; lastSfx[name]=now;
  switch(name){
    case 'hit': tone(240+Math.random()*80,0.05,'square',0.028,0.5); break;
    case 'pop': var cb=Math.min(1,(arg||0)/60); noise(0.07,0.07,900+Math.random()*500+cb*1500); tone(420+cb*600+Math.random()*120,0.07,'triangle',0.04,0.45); break;
    case 'gem': tone(900+Math.min(600,(arg||0)*8)+Math.random()*120,0.05,'sine',0.035,1.6); break;
    case 'boom': noise(0.3,0.13,520); tone(90,0.25,'sawtooth',0.06,0.4); break;
    case 'zap': noise(0.12,0.06,4000); tone(1200,0.08,'sawtooth',0.03,0.3); break;
    case 'whoosh': noise(0.18,0.05,1800); break;
    case 'fire': noise(0.25,0.05,700); break;
    case 'lvl': [523,659,784,1046].forEach(function(f,i){setTimeout(function(){tone(f,0.12,'triangle',0.08);},i*60);}); break;
    case 'hurt': tone(160,0.15,'sawtooth',0.08,0.5); break;
    case 'big': [392,523,659,784,1046,1318].forEach(function(f,i){setTimeout(function(){tone(f,0.18,'square',0.06);},i*60);}); noise(0.5,0.1,2000); break;
    case 'click': if(now-uiOkT<160) break; uiOk(); break; // v0.4.1.4 统一成“确认”音（全局点击已经响过就不重复）
    case 'tap': var r1=0.95+Math.random()*0.1; tone(2350*r1,0.018,'square',0.022); tone(1480*r1,0.03,'triangle',0.045,0.7); noise(0.018,0.045,7000); break; // 按下：清脆短“咔哒”
    case 'ok': uiOk(); break;
    case 'boss': tone(110,0.6,'sawtooth',0.1,0.6); tone(82,0.8,'square',0.06,0.7); break;
    case 'combo': tone(700+Math.min(900,(arg||0)*4),0.09,'square',0.04,1.3); break;
  }
}
var uiOkT=0;
function uiOk(){ uiOkT=performance.now(); var r=0.95+Math.random()*0.1; tone(130*r,0.09,'sine',0.09,0.6); tone(392*r,0.12,'triangle',0.065); setTimeout(function(){ tone(587*r,0.15,'sine',0.05); },45); } // 松手：沉稳确认音（低音垫底 + 两个音）
var bgmTimer=null, bgmStep=0;
var BGM_MEL=[0,2,4,7,4,2,9,7, 0,4,7,9,12,9,7,4];
var PENT=[220,247,277,330,370,440,494,554,660,740,880,988,1109];
function bgmStart(){
  if(!AC||bgmTimer) return;
  bgmTimer=setInterval(function(){
    if(!save.set.bgm||!AC||state!=='play') return;
    var n=BGM_MEL[bgmStep%BGM_MEL.length]; tone(PENT[n]||440,0.2,'triangle',0.025);
    if(bgmStep%4===0) tone(110*(bgmStep%16<8?1:0.89),0.4,'sine',0.05);
    if(bgmStep%2===1) noise(0.03,0.015,6000);
    bgmStep++;
  },200);
}

// ---------- 美术资源 ----------
var atlasImg=new Image(), iconImg=new Image(), META=window.ATLAS||{}, ICONS=window.ICONS||{};
var GK=['forest','desert','lava','ice','cave','heaven'], GROUND={};
var assetsLeft=2+GK.length;
function assetDone(){ if(--assetsLeft===0) boot(); }
atlasImg.onload=assetDone; atlasImg.onerror=assetDone; iconImg.onload=assetDone; iconImg.onerror=assetDone;
atlasImg.src=window.ATLAS_SRC||'art/atlas.webp'; iconImg.src=window.ICONS_SRC||'art/icons.webp';
GK.forEach(function(k){ var im=new Image(); im.onload=assetDone; im.onerror=assetDone; im.src=(window.GROUND_SRCS&&window.GROUND_SRCS[k])||('art/g_'+k+'.webp'); GROUND[k]=im; });
var groundImg=GROUND.forest;
var use3D=false;
var sprCut={};
function cutSpr(key,h){ // 按需把立绘缩放切成小画布并缓存，2D 画法每帧只贴小图
  var hk=key+'|'+Math.round(h/4)*4+'|'+DPR; var c=sprCut[hk]; if(c) return c; var m=META[key];
  var hh=Math.max(4,Math.round(h*DPR)), ww=Math.max(4,Math.round(hh*m[2]/m[3]));
  c=document.createElement('canvas'); c.width=ww; c.height=hh; var g=c.getContext('2d'); g.imageSmoothingQuality='high'; g.drawImage(atlasImg,m[0],m[1],m[2],m[3],0,0,ww,hh);
  sprCut[hk]=c; return c; }
function spr2d(c,key,x,y,h,flip,alpha){ // 2D 兜底绘制立绘（脚底对齐）
  var m=META[key]; if(!m) return; var w=h*m[2]/m[3];
  if(atlasImg.width&&h<200){ var cc=cutSpr(key,h); if(alpha!==undefined) c.globalAlpha=alpha;
    if(flip<0){ c.save(); c.translate(x,y); c.scale(-1,1); c.drawImage(cc,-w/2,-h,w,h); c.restore(); } else c.drawImage(cc,x-w/2,y-h,w,h);
    c.globalAlpha=1; return; }
  if(alpha!==undefined) c.globalAlpha=alpha;
  if(flip<0){ c.save(); c.translate(x,y); c.scale(-1,1); c.drawImage(atlasImg,m[0],m[1],m[2],m[3],-w/2,-h,w,h); c.restore(); }
  else c.drawImage(atlasImg,m[0],m[1],m[2],m[3],x-w/2,y-h,w,h);
  c.globalAlpha=1;
}
function portrait(key,size){ // 头像（CSS 背景切图）
  var m=META[key]; if(!m) return ''; var s=size/Math.max(m[2],m[3]);
  return '<span class="pt" style="width:'+size+'px;height:'+size+'px"><i style="width:'+(m[2]*s)+'px;height:'+(m[3]*s)+'px;background-size:'+(atlasImg.width*s)+'px '+(atlasImg.height*s)+'px;background-position:-'+(m[0]*s)+'px -'+(m[1]*s)+'px"></i></span>';
}

// ---------- 小精灵预渲染（特效） ----------
var sprCache={};
function mkSprite(key,r,draw){
  if(sprCache[key]) return sprCache[key];
  var c=document.createElement('canvas'), s=Math.ceil(r*2.6*DPR); c.width=c.height=s;
  var g=c.getContext('2d'); g.scale(DPR,DPR); g.translate(r*1.3,r*1.3);
  draw(g,r);
  sprCache[key]={c:c,s:s/DPR}; return sprCache[key];
}
function glowSpr(color,r){return mkSprite('glow'+color+r,r,function(g,r){var gr=g.createRadialGradient(0,0,0,0,0,r*1.2);gr.addColorStop(0,'#fff');gr.addColorStop(0.35,color);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.beginPath();g.arc(0,0,r*1.2,0,7);g.fill();});}
// 按法术样式画飞行物：朝 +x 方向
function fxSpr(fx,color,r){
  r=Math.max(4,Math.round(r));
  return mkSprite('fx'+fx+color+r,r*1.6,function(g,R){
    var a=r;
    g.lineJoin='round'; g.lineCap='round';
    switch(fx){
      case 'fire': var gr=g.createRadialGradient(a*0.4,0,0,0,0,a*1.6); gr.addColorStop(0,'#fff7c2'); gr.addColorStop(0.3,'#ffb703'); gr.addColorStop(0.7,color); gr.addColorStop(1,'rgba(255,60,0,0)'); g.fillStyle=gr; g.beginPath(); g.moveTo(a*1.1,0); g.quadraticCurveTo(a*0.2,-a*1.1,-a*1.6,0); g.quadraticCurveTo(a*0.2,a*1.1,a*1.1,0); g.fill(); break;
      case 'thunder': g.strokeStyle='#fff'; g.lineWidth=2.5; g.shadowColor=color; g.shadowBlur=8; g.beginPath(); g.moveTo(-a*1.5,-a*0.3); g.lineTo(-a*0.4,a*0.4); g.lineTo(0,-a*0.4); g.lineTo(a*0.6,a*0.3); g.lineTo(a*1.3,0); g.stroke(); g.strokeStyle=color; g.lineWidth=1.2; g.stroke(); break;
      case 'water': var gw=g.createRadialGradient(a*0.2,-a*0.2,0,0,0,a); gw.addColorStop(0,'#fff'); gw.addColorStop(0.4,color); gw.addColorStop(1,'#1d4ed8'); g.fillStyle=gw; g.beginPath(); g.moveTo(a*1.3,0); g.quadraticCurveTo(0,-a,-a*0.9,0); g.quadraticCurveTo(0,a,a*1.3,0); g.fill(); g.fillStyle='#ffffffaa'; g.beginPath(); g.arc(-a*1.2,a*0.4,a*0.25,0,7); g.arc(-a*1.4,-a*0.3,a*0.18,0,7); g.fill(); break;
      case 'ice': g.fillStyle='#e0fbff'; g.strokeStyle=color; g.lineWidth=1.5; g.beginPath(); g.moveTo(a*1.4,0); g.lineTo(0,-a*0.55); g.lineTo(-a*1.1,0); g.lineTo(0,a*0.55); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(a*1.4,0); g.lineTo(-a*1.1,0); g.stroke(); break;
      case 'light': g.shadowColor=color; g.shadowBlur=10; g.fillStyle='#fff'; g.beginPath(); for(var i=0;i<8;i++){var an=i/8*6.283, rr=i%2?a*0.35:a*1.2; g.lineTo(Math.cos(an)*rr,Math.sin(an)*rr);} g.closePath(); g.fill(); g.fillStyle=color; g.beginPath(); g.arc(0,0,a*0.35,0,7); g.fill(); break;
      case 'lotus': for(var p=0;p<5;p++){ g.save(); g.rotate(p/5*6.283); g.fillStyle=p%2?'#ffd6e8':color; g.beginPath(); g.ellipse(a*0.55,0,a*0.6,a*0.28,0,0,7); g.fill(); g.restore(); } g.fillStyle='#ffe066'; g.beginPath(); g.arc(0,0,a*0.25,0,7); g.fill(); break;
      case 'sword': var gs=g.createLinearGradient(-a*1.6,0,a*1.4,0); gs.addColorStop(0,'rgba(255,255,255,0)'); gs.addColorStop(0.5,color); gs.addColorStop(1,'#fff'); g.fillStyle=gs; g.beginPath(); g.moveTo(a*1.5,0); g.lineTo(a*0.6,-a*0.28); g.lineTo(-a*1.6,-a*0.12); g.lineTo(-a*1.6,a*0.12); g.lineTo(a*0.6,a*0.28); g.closePath(); g.fill(); g.fillStyle='#b45309'; g.fillRect(-a*0.2,-a*0.5,a*0.25,a*1.0); break;
      case 'staff': g.fillStyle='#b3261e'; g.fillRect(-a*1.4,-a*0.22,a*2.8,a*0.44); g.fillStyle='#f5c518'; g.fillRect(-a*1.5,-a*0.3,a*0.5,a*0.6); g.fillRect(a*1.0,-a*0.3,a*0.5,a*0.6); break;
      case 'ring': g.strokeStyle=color; g.lineWidth=a*0.35; g.shadowColor='#fff'; g.shadowBlur=6; g.beginPath(); g.arc(0,0,a*0.85,0,7); g.stroke(); g.strokeStyle='#fff'; g.lineWidth=1; g.stroke(); break;
      case 'talisman': g.save(); g.rotate(0.2); g.fillStyle='#fde047'; g.fillRect(-a*0.55,-a*1.0,a*1.1,a*2.0); g.strokeStyle='#dc2626'; g.lineWidth=1.6; g.beginPath(); g.moveTo(0,-a*0.8); g.lineTo(0,a*0.8); g.moveTo(-a*0.35,-a*0.3); g.lineTo(a*0.35,-a*0.3); g.moveTo(-a*0.3,a*0.2); g.lineTo(a*0.3,a*0.45); g.stroke(); g.restore(); break;
      case 'poison': var gp=g.createRadialGradient(0,0,0,0,0,a*1.2); gp.addColorStop(0,'#d9f99d'); gp.addColorStop(0.5,color); gp.addColorStop(1,'rgba(40,80,0,0)'); g.fillStyle=gp; g.beginPath(); g.arc(0,0,a*1.2,0,7); g.fill(); g.fillStyle='#365314'; g.beginPath(); g.arc(-a*0.9,a*0.6,a*0.2,0,7); g.arc(-a*0.6,-a*0.7,a*0.15,0,7); g.fill(); break;
      case 'rock': g.fillStyle=color; g.strokeStyle='#3f2d1c'; g.lineWidth=1.5; g.beginPath(); g.moveTo(a,0); g.lineTo(a*0.4,-a*0.9); g.lineTo(-a*0.6,-a*0.8); g.lineTo(-a,0.1*a); g.lineTo(-a*0.3,a*0.9); g.lineTo(a*0.6,a*0.7); g.closePath(); g.fill(); g.stroke(); g.fillStyle='#ffffff44'; g.beginPath(); g.arc(-a*0.2,-a*0.3,a*0.3,0,7); g.fill(); break;
      case 'silk': g.strokeStyle='#f8fafc'; g.lineWidth=1.2; for(var s2=0;s2<6;s2++){ g.beginPath(); g.moveTo(0,0); g.lineTo(Math.cos(s2*1.047)*a*1.2,Math.sin(s2*1.047)*a*1.2); g.stroke(); } g.beginPath(); g.arc(0,0,a*0.5,0,7); g.arc(0,0,a*0.95,0,7); g.stroke(); break;
      case 'gold': var gg=g.createLinearGradient(0,-a,0,a); gg.addColorStop(0,'#fff7c2'); gg.addColorStop(0.5,'#f5c518'); gg.addColorStop(1,'#b45309'); g.fillStyle=gg; g.beginPath(); g.arc(0,0,a*0.9,0,7); g.fill(); g.fillStyle='#7c2d12'; g.fillRect(-a*0.25,-a*0.25,a*0.5,a*0.5); break;
      case 'shadow': var gd=g.createRadialGradient(0,0,0,0,0,a*1.3); gd.addColorStop(0,'#e9d5ff'); gd.addColorStop(0.35,color); gd.addColorStop(1,'rgba(30,0,60,0)'); g.fillStyle=gd; g.beginPath(); g.moveTo(a*1.2,0); g.quadraticCurveTo(0,-a*1.3,-a*1.6,-a*0.3); g.quadraticCurveTo(-a*0.5,0,-a*1.6,a*0.3); g.quadraticCurveTo(0,a*1.3,a*1.2,0); g.fill(); break;
      case 'wind': g.strokeStyle=color; g.lineWidth=2.4; for(var w=0;w<3;w++){ g.globalAlpha=1-w*0.28; g.beginPath(); g.arc(-w*a*0.4,0,a*(1-w*0.22),-1.2,1.2); g.stroke(); } g.globalAlpha=1; break;
      default: var gr2=g.createRadialGradient(0,0,0,0,0,a*1.2); gr2.addColorStop(0,'#fff'); gr2.addColorStop(0.35,color); gr2.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=gr2; g.beginPath(); g.arc(0,0,a*1.2,0,7); g.fill();
    }
  });
}

// ---------- 状态 ----------
var state='loading'; // loading | menu | heroes | play | pause | levelup | dead | result
var P, cam={x:0,y:0}, run, HD=null;
var enemies=[], ebul=[], projs=[], gems=[], parts=[], texts=[], fx=[], mines=[], corpses=[], rings=[];
var MAXE=900;
var GRID=64, grid=new Map();
function gkey(cx,cy){return cx*73856093^cy*19349663;}
function gridBuild(){
  grid.clear();
  for(var i=0;i<enemies.length;i++){var e=enemies[i]; if(!e.alive) continue; var k=gkey(Math.floor(e.x/GRID),Math.floor(e.y/GRID)); var c=grid.get(k); if(!c){c=[];grid.set(k,c);} c.push(e);}
}
var qbuf=[];
function query(x,y,r){
  qbuf.length=0; var x0=Math.floor((x-r)/GRID),x1=Math.floor((x+r)/GRID),y0=Math.floor((y-r)/GRID),y1=Math.floor((y+r)/GRID);
  for(var cx=x0;cx<=x1;cx++)for(var cy=y0;cy<=y1;cy++){var c=grid.get(gkey(cx,cy)); if(!c) continue; for(var i=0;i<c.length;i++){var e=c[i]; var dx=e.x-x,dy=e.y-y,rr=r+e.r; if(e.alive&&dx*dx+dy*dy<rr*rr) qbuf.push(e);}}
  return qbuf;
}
function nearest(x,y,maxR){
  var best=null,bd=maxR*maxR;
  for(var rr=GRID; rr<=maxR+GRID; rr*=2){
    var list=query(x,y,Math.min(rr,maxR)); for(var i=0;i<list.length;i++){var e=list[i],dx=e.x-x,dy=e.y-y,d=dx*dx+dy*dy; if(d<bd){bd=d;best=e;}}
    if(best) return best;
  }
  return best;
}

function newRun(){
  var u=save.up; HD=HERO[save.hero]||HERO.wukong; var ps=HD.passive||{};
  P={x:0,y:0,r:12,hpMax:0,hp:0,lvl:1,xp:0,xpNext:xpNeed(1),inv:0,face:1,vx:0,vy:0,revived:0,freeRev:0};
  run={t:0,stage:0,loop:0,stageT:0,bossAlive:null,bossSpawned:false,eliteSpawned:false,kills:0,coins:0,spawnAcc:0,slots:[],chests:0,rerollAd:false,pendingLv:0,shake:0,noDmg:false,
    combo:0,comboT:0,bestCombo:0,hitStop:0,firstEvo:0,firstBig:0,newStage:[],buf:{},slowT:0,fl:0,burst:0,ghostT:0,ultT:0,lastDrop:0,items:0,
    eq:{},bag:[],eqHalf:false,advN:0,curse:camp.curse||0,frag:0,pets:[],relics:[],bless:{},deep:0,inAdv:null,weather:null,wPlan:null,stageEv:null,forceAdv:0,eqDoor:0,healAcc:0,hurtN:0,minHp:1,frenzyT:0,frenzyN:0,cursedT:0,rr:2+talStats().rr,thiefAt:0,clearAt:0,curve:[]};
  P.atkT=0; P.hurtT=0;
  for(var sk in camp.load){ var it=camp.load[sk]; if(!it) continue; var ix=save.stash.indexOf(it); if(ix<0) continue; save.stash.splice(ix,1); it.ins=(camp.ins===it); run.eq[sk]=it; } camp.load={}; camp.ins=null; lookCache.o=null;
  warns.length=0; zones.length=0; booms.length=0; props.length=0; stageTitle={t:2.2}; groundKey=null; dmCache.v=null;
  hfx.length=0; items.length=0; heroTrail.length=0; crack=null; itemBan=null;
  enemies.length=0; ebul.length=0; projs.length=0; gems.length=0; parts.length=0; texts.length=0; fx.length=0; mines.length=0; corpses.length=0; rings.length=0;
  var s=addSkill(HD.skill); s.lvl=2; calcParams(s); // 主角专属技能，开局 2 级
  recomputeStats(); P.hp=P.hpMax;
}
function xpNeed(l){ var k=l-1; return Math.floor(10+12*k+2.2*k*k+0.1*k*k*k); } // 第三版：对标同类割草游戏（见 升级节奏对标.md），1分钟约7级、5分钟约16级、10分钟约28级

// ---------- 技能实例 ----------
function skillDef(inst){return inst.kind==='base'?SK[inst.id]:(inst.kind==='big'?BIG[inst.id]:FIN[inst.id]);}
function addSkill(id){
  var s=SK[id]; var inst={kind:'base',id:id,type:s.type,fx:s.fx,lvl:1,branch:-1,blvl:0,t:0.2,ang:0,color:s.color,name:s.name};
  run.slots.push(inst); save.seen[id]=1; calcParams(inst); return inst;
}
function calcParams(inst){
  var d=skillDef(inst), p={}; for(var k in d.base) p[k]=d.base[k];
  if(inst.kind==='base'){
    var L=inst.lvl-1; if(p.dmg) p.dmg*=1+0.3*L; if(p.val) p.val*=1+0.25*L; if(p.val2) p.val2*=1+0.25*L;
    if(p.cd) p.cd*=Math.pow(0.93,L);
    if(inst.lvl>=3&&p.count!==undefined) p.count+=1;
    if(inst.branch>=0){
      var m=d.branches[inst.branch].mod, B=inst.blvl;
      for(var k2 in m){var v=m[k2]; if(k2==='count'||k2==='pierce'||k2==='chains'||k2==='extra') p[k2]=(p[k2]||0)+v; else if(k2==='burn'||k2==='freeze') p[k2]=1; else if(k2==='slow') p.slow=v; else if(k2==='mul'){p.val*=v;p.val2*=v;} else p[k2]=(p[k2]||1)*v;}
      if(p.dmg) p.dmg*=1+0.3*(B-1); if(p.cd) p.cd*=Math.pow(0.92,B-1); if(p.val) p.val*=1+0.2*(B-1);
      if(B>=3&&p.count!==undefined) p.count+=1;
    }
  }
  // 主角被动对技能的加成；专属技能本身再强 35%、多穿透 1 个
  var ps=(HD&&HD.passive)||{};
  if(HD&&inst.kind==='base'&&inst.id===HD.skill){ if(p.dmg) p.dmg*=1.35; if(p.pierce!==undefined) p.pierce+=1; if(inst.type==='summon'){ p.count+=1; p.cd*=0.7; } }
  if(ps.count&&p.count!==undefined&&inst.type!=='passive') p.count+=ps.count;
  if(ps.cd&&p.cd) p.cd*=1-ps.cd;
  if(ps.cd&&p.tick) p.tick*=1-ps.cd;
  if(ps.area){ if(p.radius) p.radius*=1+ps.area; if(p.width) p.width*=1+ps.area; }
  if(ps.knock&&p.knock) p.knock*=1+ps.knock;
  inst.p=p;
}
function recomputeStats(){
  var u=save.up, ps=HD.passive||{};
  P.dmgMul=(1+u.atk*0.06+(ps.dmg||0))*HD.atk; P.crit=0.05+(ps.crit||0); P.armor=ps.armor||0; P.regen=0.4+(ps.regen||0);
  P.spd=HD.spd*(1+u.spd*0.04+(ps.spd||0)); P.pick=95*(1+u.pick*0.12+(ps.pick||0)); P.xpMul=1+u.xp*0.06+(ps.xp||0); P.burnMul=ps.burnMul||1;
  var hpMax=(HD.hp+u.hp*12)*(1+(ps.hpMul||0));
  run.slots.forEach(function(s){ if(s.type!=='passive') return; var p=s.p;
    apply(p.stat,p.val); apply(p.stat2,p.val2*((s.p.extra||0)>0?1:0.5)); });
  function apply(st,v){ if(!st) return; if(st==='crit')P.crit+=v; else if(st==='dmg')P.dmgMul+=v; else if(st==='speed')P.spd*=1+v; else if(st==='pickup')P.pick*=1+v; else if(st==='hp')hpMax+=v; else if(st==='regen')P.regen+=v; else if(st==='armor')P.armor+=v; else if(st==='xp')P.xpMul+=v; }
  P.cdB=0; P.critD=0; var adds=[applyEqStats(),applyBless(),talStats()]; var bd={}; activeBonds().forEach(function(b){b.f(bd);}); adds.push(bd);
  adds.forEach(function(o){ for(var k in o){ var v=o[k]; if(!v) continue; if(k==='dmg')P.dmgMul+=v; else if(k==='hp')hpMax+=v; else if(k==='armor')P.armor+=v; else if(k==='crit')P.crit+=v; else if(k==='spd')P.spd*=1+v; else if(k==='pick')P.pick*=1+v; else if(k==='xp')P.xpMul+=v; else if(k==='regen')P.regen+=v; else if(k==='burn')P.burnMul+=v; else if(k==='cd')P.cdB+=v; else if(k==='critD')P.critD+=v; } });
  P.armor=isFinite(P.armor)?Math.max(0,Math.min(0.7,P.armor)):0;
  ['dmgMul','crit','regen','spd','pick','xpMul','burnMul','cdB','critD'].forEach(function(k){ if(!isFinite(P[k])) P[k]=(k==='dmgMul'||k==='xpMul'||k==='burnMul')?1:(k==='spd'?HD.spd:(k==='pick'?95:0)); });
  if(!isFinite(hpMax)||hpMax<=0) hpMax=(HD.hp+u.hp*12)||100;
  var ratio=(P.hpMax&&isFinite(P.hp)&&isFinite(P.hpMax))?P.hp/P.hpMax:(isFinite(P._hpR)?P._hpR:1); if(!isFinite(ratio)) ratio=1; P.hpMax=hpMax; P.hp=Math.min(P.hpMax,Math.max(1,ratio*P.hpMax)); P._hpR=P.hp/P.hpMax;
}
function isMaxed(inst){return inst.kind==='base'&&inst.branch>=0&&inst.blvl>=3;}
function slotFor(rid){
  var sid=rid.split('_')[0];
  for(var i=0;i<run.slots.length;i++){var s=run.slots[i]; if(s.kind==='base'&&s.id===sid&&isMaxed(s)) return s;}
  return null;
}
function hasBig(id){for(var i=0;i<run.slots.length;i++)if(run.slots[i].kind==='big'&&run.slots[i].id===id)return run.slots[i];return null;}
function availableCombos(){
  var out=[];
  bBigs().forEach(function(b){ if(hasBig(b.id)) return; if(b.recipe.every(function(r){return slotFor(r);})) out.push({kind:'big',def:b}); });
  bFins().forEach(function(f){ if(f.recipe.every(function(r){return hasBig(r);})) out.push({kind:'final',def:f}); });
  return out;
}
function doCombo(c){
  var used=[];
  if(c.kind==='big') c.def.recipe.forEach(function(r){used.push(slotFor(r));});
  else c.def.recipe.forEach(function(r){used.push(hasBig(r));});
  run.slots=run.slots.filter(function(s){return used.indexOf(s)<0;});
  var inst={kind:c.kind,id:c.def.id,type:c.def.type,fx:c.def.fx,lvl:1,branch:-1,blvl:0,t:0,ang:0,color:c.kind==='final'?'#ff4d4d':'#ffc233',name:c.def.name};
  calcParams(inst); run.slots.push(inst);
  if(!run.firstBig) run.firstBig=run.t;
  save.made[c.def.id]=1; persist(); recomputeStats();
  sfx('big'); bigBanner((c.kind==='final'?'最终技能':'大技能'),c.def.name,c.kind==='final'); run.shake=Math.max(run.shake,16);
  shockwave(P.x,P.y,inst.color,420,true);
  for(var i=0;i<80;i++) spark(P.x,P.y,inst.color,320);
  ultFx(inst.color,null,c.kind==='final'); if(window.R3&&R3.ok) R3.act('lvl');
}
var MAX_SLOTS=8, MAXLV=4, EVO_LV=9, BIG_LV=16; // 9 级起能进化（约 1.5 分钟），16 级起能合大技能（约 4–5 分钟），对标见 升级节奏对标.md
function recipeIds(b){return b.recipe.map(function(r){return r.split('_')[0];});}

// ---------- 升级三选一（权重偏向能凑合成的路线，保证节奏） ----------
function rollChoices(){
  var opts=[], combos=availableCombos();
  combos.forEach(function(c){ if(c.kind==='big'&&P.lvl<BIG_LV) return; opts.push({t:'combo',c:c,w:1000});});
  var owned={}; run.slots.forEach(function(s){if(s.kind==='base')owned[s.id]=s;});
  // 目标配方：和主角专属技能同配方、材料最少的那个大技能
  var goal=null; bBigs().forEach(function(b){ if(hasBig(b.id)) return; var ids=recipeIds(b); var have=ids.filter(function(i){return owned[i];}).length; var pool=poolSkills(); if(!ids.every(function(i){return owned[i]||pool.indexOf(i)>=0;})) return; var sc=have*3-ids.length*2+(ids.indexOf(HD.skill)>=0?4:0)+(b.id===HD.sig&&!run.firstBig?50:0); if(!goal||sc>goal.sc) goal={b:b,ids:ids,sc:sc}; });
  var gset={}; if(goal) goal.ids.forEach(function(i){gset[i]=1;});
  run.slots.forEach(function(s){
    if(s.kind!=='base') return;
    var pw=gset[s.id]?3:1; if(s.id===HD.skill) pw*=1.6;
    if(s.branch<0&&s.lvl<MAXLV) opts.push({t:'up',s:s,w:10*pw});
    else if(s.branch<0&&s.lvl>=MAXLV){ if(P.lvl>=EVO_LV) opts.push({t:'evo',s:s,w:30*pw}); }
    else if(s.blvl<3) opts.push({t:'bup',s:s,w:16*pw});
  });
  if(run.slots.length<MAX_SLOTS){
    var sigIds=(HD.sig&&BIG[HD.sig])?recipeIds(BIG[HD.sig]):[];
    poolSkills().forEach(function(id){ if(owned[id]||!SK[id]) return; opts.push({t:'new',id:id,w:(sigIds.indexOf(id)>=0&&!run.firstBig)?40:(gset[id]?14:(run.slots.length<4?4:2))}); });
  }
  var pick=[], pool=opts.slice();
  while(pick.length<3&&pool.length){
    var tot=0; pool.forEach(function(o){tot+=o.w;}); var r=Math.random()*tot, i=0;
    for(;i<pool.length;i++){r-=pool[i].w; if(r<=0) break;}
    i=Math.min(i,pool.length-1); pick.push(pool[i]); pool.splice(i,1);
  }
  if(!pick.length){pick.push({t:'heal'}); pick.push({t:'coin'});}
  return pick;
}
var TYPE_TIP={bolt:'飞射',orbit:'环绕',aura:'光环',nova:'四散',strike:'天降',boomer:'回旋',chain:'连锁',wave:'推波',mine:'埋设',summon:'召唤',passive:'被动'};
function cardHTML(o,i){
  var nm,ds,cls='',ic='',col='#888',tag='';
  if(o.t==='combo'){var d=o.c.def; cls=o.c.kind; nm=(o.c.kind==='final'?'合成最终技能：':'合成大技能：')+d.name; ds='消耗：'+d.hint; col=o.c.kind==='final'?'#ef4444':'#f59e0b'; ic=d.id;}
  else if(o.t==='up'){var s=SK[o.s.id]; nm=s.name; tag=o.s.lvl+'→'+(o.s.lvl+1)+'级'; ds=s.desc+(s.type==='passive'?'，效果提升':'，伤害提升')+(o.s.lvl+1===MAXLV?'；满'+MAXLV+'级、主角'+EVO_LV+'级后可进化':''); col=s.color; ic=o.s.id;}
  else if(o.t==='evo'){var s2=SK[o.s.id]; cls='evo'; nm='进化：'+s2.name; ds='三选一：'+s2.branches.map(function(b){return b.name;}).join('、'); col=s2.color; ic=o.s.id;}
  else if(o.t==='bup'){var s3=SK[o.s.id], br=s3.branches[o.s.branch]; cls='evo'; nm=br.name; tag=o.s.blvl+'→'+(o.s.blvl+1)+'阶'; ds=br.desc+(o.s.blvl+1===3?'；圆满后可参与合成（主角'+BIG_LV+'级起）':''); col=s3.color; ic=o.s.id;}
  else if(o.t==='new'){var s4=SK[o.id]; nm=s4.name; tag='新·'+TYPE_TIP[s4.type]; ds=s4.desc; col=s4.color; ic=o.id; var bh=bondHint(o.id); if(bh) ds+='; Set: '+(bh.n||'')+(bh.d?' ('+bh.d+')':'');
    var hints=bBigs().filter(function(b){var ids=recipeIds(b); return ids.indexOf(o.id)>=0&&ids.some(function(x){return x!==o.id&&run.slots.some(function(s){return s.id===x;});});});
    var hint=hints.filter(function(b){return b.id===HD.sig;})[0]||hints[0];
    if(hint){ ds+='；可与身上技能合成「'+hint.name+'」'; if(hint.id===HD.sig){ cls='sig'; tag='招牌合成'; } }}
  else if(o.t==='heal'){nm='蟠桃'; ds='回复全部生命'; col='#f9a8d4'; ic='@item:pt';}
  else {nm='一袋铜钱'; ds='铜钱 +30'; col='#fde68a'; ic='@ui:铜钱';}
  var ih=ic.charAt(0)==='@'?iconHTML(ic.slice(1),44):skIcoHTML(ic,44);
  return '<div class="card '+cls+'" data-i="'+i+'"><div class="ic img" style="--c:'+col+'">'+ih+'</div><div class="tx"><div class="nm">'+nm+(tag?'<span class="tag">'+tag+'</span>':'')+'</div><div class="ds">'+ds+'</div></div></div>';
}
var curChoices=null;
// 广告总闸：首次启动60秒内、第一局第1关内一律不出广告（TapTap广告规范）
function adsOK(){ if(Ads.mode()==='free') return true; if(Ads.mode()==='off') return false; if(save.playSec<=60) return false; if(save.runs<=1 && run && run.loop===0 && run.stage===0) return false; return true; }
// v0.4.2.10 复活规则（233版与TapTap版一致，用户2026-12-14定）：不设新手保护、第一局也能复活、每次倒下都能复活、必须看完广告才复活（没广告不白送，但留在死亡页可再点/认了，不卡死）
var IS233=!!(window.AD_CONFIG&&window.AD_CONFIG.platform==='233');
function revAdOK(){ return Ads.mode()!=='off'; }
function revAdOpt(){ return {}; }
// 复活按钮通用：btn 按钮，onOk 复活成功回调。广告进行中按钮禁用，结束后恢复可再点
function bindRevBtn(btn,place,onOk){ if(!btn) return; var used=false; function ok(){ if(used) return; used=true; onOk(); }
  btn.onclick=function(){ if(btn.disabled||used) return; btn.disabled=true; var o=revAdOpt(); o.onLate=function(){ if(state==='dead'||state==='advdead') ok(); };
    Ads.show(place,o).then(function(r){ btn.disabled=false; if(r) ok(); }); }; }
function reviveFx(){ P.revived++; P.hp=P.hpMax; P.inv=3;
  var hs=query(P.x,P.y,260).slice(); for(var i=0;i<hs.length;i++){ var e=hs[i]; if(e.boss) continue; var dx=e.x-P.x,dy=e.y-P.y,l=Math.hypot(dx,dy)||1; e.kx+=dx/l*700; e.ky+=dy/l*700; hurt(e,e.hpMax*0.5,null); } ebul.length=0; warns.length=0; boomFx(P.x,P.y,240,'#ffd166'); }
function adsAllowed(){return adsOK() && run && run.t>60;}
// v0.4.2.9 看广告领铜钱：不限次数；每次给 ≈ 最近5局平均带回铜钱 ×1.04（略多于打一局），最少30
var COIN_AD_MIN=30;
function coinAdOK(){ return Ads.mode()!=='off'; } // 看广告领铜钱不限次数、不设新手保护（233与TapTap一致）
function adCoin(){ var hs=(save.incHist||[]).slice(-5); if(!hs.length) return COIN_AD_MIN; var a=hs.reduce(function(x,y){return x+y;},0)/hs.length; return Math.max(COIN_AD_MIN, Math.round(a*1.04/5)*5); }
function coinAdHTML(big){ if(!coinAdOK()) return ''; return '<button class="btn ad cad'+(big?' big':'')+'" data-cad="1">'+iconHTML('ui:宝箱',big?20:16)+' 看广告领 '+iconHTML('ui:铜钱',big?18:14)+adCoin()+'</button>'; }
function bindCoinAd(refresh){ Array.prototype.forEach.call(document.querySelectorAll('[data-cad]'),function(b){ b.onclick=function(e){ if(e) e.stopPropagation(); if(b.disabled) return; b.disabled=true; var n=adCoin();
  function give(){ save.coins+=n; save.coinAds=(save.coinAds||0)+1; persist(); sfx('gem',8); toast('看完了，铜钱 +'+n); }
  Ads.show('领铜钱',{onLate:function(){ give(); try{ refresh&&refresh(); }catch(e){} }}).then(function(ok){ b.disabled=false; if(ok){ give(); refresh&&refresh(); } }); }; }); }
function lackCoin(need){ toast('铜钱不够，还差 '+need+(coinAdOK()?'，看广告 +'+adCoin():''),2400); var b=document.querySelector('[data-cad]'); if(b){ b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); } }
function openLevelUp(){
  state='levelup'; curChoices=rollChoices(); sfx('lvl');
  var cid=function(o){ return o.id||(o.s&&o.s.id)||null; };
  if(run.banned&&run.banned.length){ for(var tr=0;tr<12&&curChoices.some(function(o){return run.banned.indexOf(cid(o))>=0;});tr++) curChoices=rollChoices(); curChoices=curChoices.filter(function(o){return run.banned.indexOf(cid(o))<0;}); if(!curChoices.length) curChoices=rollChoices(); }
  if(run.kept){ var kp=run.kept; run.kept=null; var okk=!(kp.t==='new'&&run.slots.some(function(x){return x.id===kp.id;}))&&!curChoices.some(function(o){return cid(o)===cid(kp)&&o.t===kp.t;}); if(okk&&kp.t!=='evo'&&kp.t!=='combo') curChoices[0]=kp; }
  if(run.ban===undefined){ run.ban=2+(talStats().rr||0); run.keepN=2; }
  var h='<div class="h2">升级！选一个</div><div class="cards">'+curChoices.map(cardHTML).join('')+'</div>';
  h+='<div class="row" style="margin-top:12px">'+(run.rr>0?'<button class="btn sm" id="bRR">'+iconHTML('prop:甲马符',20)+' 换签符（剩 '+run.rr+'）</button>':'')+(run.ban>0?'<button class="btn sm" id="bBan">'+iconHTML('prop:杏黄旗',20)+' 镇妖符（剩 '+run.ban+'）</button>':'')+(run.keepN>0?'<button class="btn sm" id="bKeep">'+iconHTML('ui:卷轴',20)+' 留影符（剩 '+run.keepN+'）</button>':'')+(adsAllowed()&&!run.rerollAd?'<button class="btn ad sm" id="bReroll">'+iconHTML('ui:宝箱',18)+'看视频刷新</button>':'')+'</div>';
  showPanel(h,'lv');
  var luMode=null;
  bindCards(function(i){ var o=curChoices[i];
    if(luMode==='ban'){ var id=cid(o); if(!id||o.t==='combo'){ toast('这张镇不了'); return; } run.banned=run.banned||[]; run.banned.push(id); run.ban--; toast('已镇压，本局不再出现'); openLevelUp(); return; }
    if(luMode==='keep'){ if(o.t==='evo'||o.t==='combo'){ toast('这张留不了'); return; } run.kept=o; run.keepN--; luMode=null; $('panel').classList.remove('pickmode'); toast('已留影，下次升级还会出现，现在再选一张'); var kb=$('bKeep'); if(kb) kb.remove(); return; }
    choose(o);});
  var bb=$('bBan'); if(bb) bb.onclick=function(){ luMode=luMode==='ban'?null:'ban'; $('panel').classList.toggle('pickmode',!!luMode); luHint(luMode?'点一张卡，把它镇压掉，本局不再出现':'',luMode); };
  var kb=$('bKeep'); if(kb) kb.onclick=function(){ luMode=luMode==='keep'?null:'keep'; $('panel').classList.toggle('pickmode',!!luMode); luHint(luMode?'点一张卡留影，下次升级还会出现':'',luMode); };
  var rr=$('bRR'); if(rr) rr.onclick=function(){ sfx('click'); run.rr--; openLevelUp(); };
  var rb=$('bReroll'); if(rb) rb.onclick=function(){Ads.show('三选一刷新').then(function(ok){if(ok){run.rerollAd=true; openLevelUp();}});};
}
function bindCards(fn){Array.prototype.forEach.call(document.querySelectorAll('#panel .card'),function(el){el.onclick=function(){sfx('click');fn(+el.getAttribute('data-i'));};});}
function choose(o){
  if(o.t==='evo'){
    var s=SK[o.s.id];
    var h='<div class="h2">'+s.name+' · 进化</div><div class="cards">'+s.branches.map(function(b,i){return '<div class="card evo" data-i="'+i+'"><div class="ic img" style="--c:'+s.color+'">'+skIcoHTML(o.s.id,44)+'<b class="evb">'+['一','二','三'][i]+'</b></div><div class="tx"><div class="nm">'+b.name+'</div><div class="ds">'+b.desc+'</div></div></div>';}).join('')+'</div>';
    showPanel(h,'lv'); bindCards(function(i){o.s.branch=i; o.s.blvl=1; o.s.name=s.branches[i].name; calcParams(o.s); recomputeStats(); if(!run.firstEvo) run.firstEvo=run.t; bigBanner('进化',s.branches[i].name,false); shockwave(P.x,P.y,s.color,260,true); afterChoose();});
    return;
  }
  if(o.t==='combo') doCombo(o.c);
  else if(o.t==='up'){o.s.lvl++; calcParams(o.s);}
  else if(o.t==='bup'){o.s.blvl++; calcParams(o.s); if(o.s.blvl===3) toast(o.s.name+' 圆满！');}
  else if(o.t==='new') addSkill(o.id);
  else if(o.t==='heal') P.hp=P.hpMax;
  else run.coins+=30;
  recomputeStats(); afterChoose();
}
function afterChoose(){
  hidePanel(); renderSkillbar();
  run.rerollAd=false;
  if(run.pendingLv>0){run.pendingLv--; openLevelUp(); return;}
  if(run.chests>0){run.chests--; openChest(); return;}
  state='play'; renderEqbar();
  // 选完技能：震开身边妖怪，爽一下
  shockwave(P.x,P.y,'#fde68a',150,false);
}
function openChest(){ return openFurnace();
  state='levelup';
  var h='<div class="h2">宝箱</div><div class="sub">打败首领得到宝箱：立刻获得 1 次升级</div>';
  h+='<button class="btn gold" id="bOpen">打开</button>'+(adsAllowed()?'<button class="btn ad" id="bOpen2">看视频打开（双倍）</button>':'');
  showPanel(h,'lv');
  $('bOpen').onclick=function(){sfx('click'); hidePanel(); openLevelUp();};
  var b2=$('bOpen2'); if(b2) b2.onclick=function(){Ads.show('宝箱加倍').then(function(ok){ if(ok) run.pendingLv+=1; openLevelUp();});};
}

// ---------- 刷怪（每关 3 波，每波阵容不同、多种小妖混刷） ----------
function curStage(){return STAGES[run.stage];}
function loopMul(){return Math.pow(2.2,run.loop);}
function waveList(){ var st=curStage(), w=Math.min(2,Math.floor(run.stageT/(STAGE_LEN/3))); var names=st.waves[w]; return st.minions.filter(function(m){return names.indexOf(m.name)>=0;}); }
function spawnEnemy(def,kind,x,y){ // kind: 0小妖 1首领 2精英
  var isBoss=kind===1, isElite=kind===2;
  var e=null; for(var i=0;i<enemies.length;i++){if(!enemies[i].alive){e=enemies[i];break;}}
  if(!e){ if(enemies.length>=MAXE&&!isBoss) return null; e={}; enemies.push(e);}
  var st=run.stage+1, lm=loopMul();
  if(x===undefined){var a=Math.random()*6.283, d=Math.max(W,H)*0.6+Math.random()*60; x=P.x+Math.cos(a)*d; y=P.y+Math.sin(a)*d;}
  e.alive=true; e.x=x; e.y=y; e.boss=isBoss; e.elite=isElite; e.def=def;
  e.r=isBoss?40:(isElite?24:13+Math.random()*2);
  e.h=isBoss?150:(isElite?92:46*(0.9+Math.random()*0.2));
  var early=Math.min(1,0.45+run.t/150); // 开局小妖特别脆，马上就能成片割
  var dm=dmC(); // 第四版：关卡阶梯 × 玩家战力 × 紧箍咒 × 天象 动态难度
  // v0.4.2.4 难度曲线重做：只按“第几关”（含轮回累计）成长，不再随整局时间指数暴涨、也不再跟玩家战力挂钩（原来成长越快怪越硬，第99关首领10亿血）
  var Sx=dm.S, hb=bossHpRef(Sx)*dm.hp, sr=1+Math.min(1,run.stageT/STAGE_LEN)*0.25; // 关内前45秒小怪慢慢变硬最多+25%
  e.hpMax=(isBoss?hb:(isElite?hb*0.45:hb/(85)*(0.8+Math.random()*0.4)*early*sr)); e.hp=e.hpMax;
  // 12-13 用户真机：小怪太快，整体降约25%，后期不超过主角六成（v0.4.2.3 修：上一版把注释写在同一行，吞掉了后面的伤害赋值，导致血量 NaN）
  e.spd=isBoss?52+st*0.5:(isElite?64:(40+Math.random()*18+st*0.6)); e.dmg=(isBoss?16:(isElite?11:4))*(1+Math.min(Sx,33)*0.09+Math.max(0,Sx-33)*0.03)*(1+0.08*run.loop)*(1+Math.min(1,run.stageT/STAGE_LEN)*0.15)*(run.t<90?0.6:1)*dm.dmg; // v0.4.2.4：伤害只随关卡平缓上涨
  if(!isFinite(e.dmg)) e.dmg=6+stageIdx()*3; if(!isFinite(e.hp)||!isFinite(e.hpMax)){ e.hpMax=isFinite(e.hpMax)&&e.hpMax>0?e.hpMax:50; e.hp=e.hpMax; } // 兜底
  e.mt=isBoss?'boss':mType(def.name,dm.S); if(isElite&&e.mt==='walk') e.mt=['melee','charge','archer'][Math.floor(Math.random()*3)]; e.phase=1; e.shield=0; e.wind=0; e.combo=0; e.comboT=0; e.fuse=0; e.thief=0; e.onWind=null; e.adv=false; e.pat=0; e.dvx=0; e.dvy=0;
  if(isElite){ e.shield=e.hpMax*0.25; }
  if(run.t>300) e.spd*=1+Math.min(0.25,(run.t-300)/900);
  e.burn=0; e.slow=0; e.freeze=0; e.kx=0; e.ky=0; e.flash=0; e.hitT={}; e.act=def.act; e.at=2+Math.random()*2; e.dash=0;
  e.ph=Math.random()*6.28; e.lean=0; e.sq=0; e.atk=0; e.face=1; e.spr=def.spr;
  if(isBoss){run.bossAlive=e; sfx('boss'); if(!run.inAdv) bigBanner(curStage().hui,def.name,true); $('bossbar').classList.remove('hide'); $('bossname').innerHTML=iconHTML('ui:骷髅',18)+def.name; run.shake=Math.max(run.shake,10);}
  if(isElite){ toast('精英 · '+def.name+(MT_N[e.mt]?'（'+MT_N[e.mt]+'）':'')); }
  return e;
}
function aliveCount(){var n=0;for(var i=0;i<enemies.length;i++)if(enemies[i].alive)n++;return n;}
var STAGE_LEN=45;
function updateSpawns(dt){
  run.stageT+=dt; var st=curStage();
  if(run.inAdv) return; var rate=(5.5+Math.min(run.t,900)*0.03+stageIdx()*0.9+run.loop*6)*(run.bossAlive?0.6:1)*(run.weather&&run.weather.k==='血月'?1.3:1); rate=Math.min(rate,40);
  run.spawnAcc+=rate*dt;
  var alive=aliveCount(), cap=Math.min(MAXE-20,200+run.stage*26+run.loop*150);
  var wl=waveList();
  while(run.spawnAcc>=1){run.spawnAcc-=1; if(alive<cap){var m=wl[Math.floor(Math.random()*wl.length)];
      if(Math.random()<0.09+run.t*0.0006){ // 成群包围：一种小妖抱团冲来
        var a=Math.random()*6.283, d=Math.max(W,H)*0.6; for(var k=0;k<9;k++) spawnEnemy(m,0,P.x+Math.cos(a)*d+Math.random()*70,P.y+Math.sin(a)*d+Math.random()*70);
        alive+=9;
      } else {spawnEnemy(m,0); alive++;}}}
  var w=Math.min(2,Math.floor(run.stageT/(STAGE_LEN/3)));
  if(w!==run.lastWave){ run.lastWave=w; if(run.t>2) toast('Wave '+(w+1)+': '+st.waves[w].slice(0,3).join(', ')); }
  // 精英：每关按关卡数刷多只，越往后越多
  var eN=1+Math.min(5,Math.floor(stageIdx()/2)), eDue=Math.floor(run.stageT/(STAGE_LEN*0.6/eN));
  if(run.t>40&&(run.eliteN||0)<Math.min(eN,eDue)){ run.eliteN=(run.eliteN||0)+1; var ed=wl[Math.floor(Math.random()*wl.length)]; var ee=spawnEnemy(ed,2); if(ee&&stageIdx()>=3) for(var q=0;q<3;q++) spawnEnemy(ed,0,ee.x+(Math.random()-0.5)*60,ee.y+(Math.random()-0.5)*60); }
  if(!run.thiefAt) run.thiefAt=run.t+60+Math.random()*90; if(run.t>run.thiefAt&&!run.bossAlive){ run.thiefAt=run.t+120+Math.random()*120; spawnThief(); }
  if(!run.bossSpawned&&run.stageT>STAGE_LEN*0.66){run.bossSpawned=true; spawnEnemy(st.boss,1);}
}
function nextStage(){
  run.stage++; if(run.stage>=STAGES.length){run.stage=0; run.loop++; toast('轮回第'+(run.loop+1)+'世，群妖更强');}
  var bank=0; for(var gi=0;gi<gems.length;gi++) bank+=gems[gi].v; gems.length=0; run.bank=Math.round(bank*0.6); // 功德箱：没捡的经验存下 6 成，下关开头返还
  run.stageT=0; run.bossSpawned=false; run.eliteSpawned=false; run.bossAlive=null; run.eliteN=0; run.eqDoor=0; warns.length=0; zones.length=0; stageProps(); stageTitle={t:2.4}; groundKey=null; dmCache.v=null; if(run.bank>0){ var bk2=run.bank; run.bank=0; setTimeout(function(){ if(!run) return; for(var k=0;k<12;k++) dropGem(P.x+(Math.random()-0.5)*160,P.y+(Math.random()-0.5)*160,Math.max(1,Math.round(bk2/12))); toast('功德箱返还经验 '+bk2); },1200); } run.lastWave=-1; $('bossbar').classList.add('hide');
  var reached=run.loop*STAGES.length+run.stage+1;
  if(reached>save.bestStage){ var gift=STAGE_GIFT[reached]; if(gift&&save.unlocked.indexOf(gift)<0){ save.unlocked.push(gift); run.newStage.push(SK[gift].name); setTimeout(function(){toast('解锁新技能：'+SK[gift].name);},2200);} }
  setTimeout(function(){ if(state==='play'||state==='levelup') toast('第'+(run.stage+1)+'关 · '+curStage().name);},900);
}

// ---------- 伤害与打击感 ----------
function hurt(e,dmg,p,kx,ky){
  if(!e.alive) return;
  if(!isFinite(dmg)) return; // 兜底：坏伤害直接丢弃
  if(run.assistMul) dmg*=run.assistMul; // 仅自测辅助用（正常游戏为空）
  var crit=Math.random()<P.crit+(run.buf.yan>0?0.4:0); dmg*=P.dmgMul*(crit?2+(P.critD||0):1)*(p&&p.res?1.3:1)*(run.buf.jing>0?1.5:1)*(run.buf.bian>0?2:1)*(e.zz&&e.freeze>0?2:1)*(e.fruit>0?8:1);
  if(e.shield>0){ var sb=Math.min(e.shield,dmg); e.shield-=sb; dmg-=sb; e.flash=0.06; if(dmg<=0){ if(Math.random()<0.2) sfx('hit'); return; } }
  e.hp-=dmg; e.flash=0.07; e.lean=(kx||0)>0?-0.25:0.25; e.sq=-0.12;
  if(p){ if(p.burn) e.burn=Math.max(e.burn,2.5); if(p.slow) e.slow=Math.max(e.slow,1.2); if(p.freeze&&!e.boss) e.freeze=Math.max(e.freeze,0.9); }
  if(kx!==undefined&&!e.boss){e.kx+=kx; e.ky+=ky;}
  if(e.boss){ e.dmgAcc=(e.dmgAcc||0)+dmg; } // 首领：每秒合并成一个小数字，放在身侧
  else if(texts.length<Q.texts&&(crit?(texts.length<Q.texts-2&&Math.random()<0.3):(save.set.dmgAll&&Math.random()<0.15))){ var sd=Math.random()<0.5?-1:1; texts.push({x:e.x+sd*(e.h*0.3+8),y:e.y-e.h*0.55,v:fmtN(Math.round(dmg)),t:0.55,c:crit?'#ffd75e':'#e5e7eb',s:crit?13:10,pop:crit?0.06:0,crit:crit}); }
  if(crit&&!e.boss&&Q.level>=1&&Math.random()<0.3){ e.kx+=(kx||0)*1.5; e.ky+=(ky||0)*1.5; }
  sfx('hit');
  if((e.boss||e.elite)&&crit) run.hitStop=Math.max(run.hitStop,0.045);
  if(e.hp<=0) killEnemy(e);
}
function killEnemy(e){
  e.alive=false; run.kills++; save.kills++;
  run.combo++; run.comboT=2.2; if(run.combo>run.bestCombo) run.bestCombo=run.combo;
  if(run.combo%50===0){ sfx('combo',run.combo); comboPop=0.25; if(run.combo%100===0){ shockwave(P.x,P.y,'#ffe14d',200,false); run.shake=Math.max(run.shake,6);} }
  if(e.thief) thiefLoot(e);
  if(run.combo>0&&run.combo%150===0){ run.frenzyT=6; run.frenzyN++; sfx('big'); /* v0.4.2.4：不再弹“连斩/狂暴”横幅，底部小字显示狂暴倒计时 */ }
  var col=(META[e.spr]&&META[e.spr][4])||'#ddd';
  if(e.boss||e.elite) boomFx(e.x,e.y-e.h*0.3,e.boss?200:110,col); else if(Q.level>=2&&Math.random()<0.12) boomFx(e.x,e.y-e.h*0.3,46,col);
  if(e.elite&&!e.boss&&(run.eqDoor||Math.random()<0.08)) dropEq(e.x,e.y,0);
  if(e.boss&&!e.adv&&Math.random()<0.45) dropEq(e.x+30,e.y,1);
  if(e.elite&&Math.random()<0.15) props.push({k:'frag',x:e.x,y:e.y});
  corpses.push({x:e.x,y:e.y,spr:e.spr,h:e.h,face:e.face,dir:(e.x<P.x?-1:1),t:0,d:e.boss?0.6:0.28,col:col,boss:e.boss});
  if(e.boss||e.elite) rings.push({x:e.x,y:e.y-e.h*0.4,r:e.h*0.25,t:0.22,c:col});
  sfx(e.boss?'boom':'pop',run.combo);
  if(e.boss||e.elite){ run.shake=Math.max(run.shake,14); run.hitStop=Math.max(run.hitStop,0.12); run.coins+=cm()*(e.boss?20+run.stage*4:8); maybeDrop(e);
    for(var j=0;j<(e.boss?24:10);j++) dropGem(e.x+(Math.random()-0.5)*90,e.y+(Math.random()-0.5)*90,3+run.stage);
    if(e.boss){ run.bossAlive=null; $('bossbar').classList.add('hide'); shockwave(e.x,e.y,'#ffcf4d',360,true);
      if(e.adv){ setTimeout(function(){ if(run&&run.inAdv) advEnd(true); },700); }
      else { run.chests++; run.clearAt=run.t+2.2; bigBanner('首领伏诛',e.def.name+' 已除',false); } }
  } else {
    if(save.set.shake&&Math.random()<0.03) run.shake=Math.max(run.shake,2.5);
    dropGem(e.x,e.y,(1+Math.floor(run.stage/6))*(e.fruit>0?3:1));
    if(Math.random()<0.06) run.coins+=cm(); maybeDrop(e);
  }
}
function dropGem(x,y,v){
  /* v0.4.2.4：地上经验珠最多160颗（原500颗，后期铺满半屏紫珠盖住画面）；多出来的经验并进附近一颗，总经验不变 */
  if(gems.length>160){ var g=null,bd=1e18; for(var gi2=0;gi2<8;gi2++){ var c2=gems[Math.floor(Math.random()*gems.length)], dd=(c2.x-x)*(c2.x-x)+(c2.y-y)*(c2.y-y); if(dd<bd){bd=dd;g=c2;} } g.v+=v; return; }
  gems.push({x:x,y:y,v:v,mag:false,age:0});
}
function spark(x,y,c,sp,z){
  if(parts.length>Q.parts) return; var a=Math.random()*6.283, s=sp*(0.3+Math.random()*0.7);
  parts.push({x:x,y:y,z:z||0,vx:Math.cos(a)*s,vy:Math.sin(a)*s*0.7,vz:80+Math.random()*160,t:0.22+Math.random()*0.22,c:c,r:1.5+Math.random()*2});
}
function shockwave(x,y,c,r,knock){ // 冲击波：推开小妖
  rings.push({x:x,y:y,r:r,t:0.4,c:c,big:true});
  if(!knock) { var hs0=query(x,y,r*0.5); for(var i0=0;i0<hs0.length;i0++){var e0=hs0[i0]; if(e0.boss) continue; var dx0=e0.x-x,dy0=e0.y-y,l0=Math.hypot(dx0,dy0)||1; e0.kx+=dx0/l0*260; e0.ky+=dy0/l0*260;} return; }
  var hs=query(x,y,r); for(var i=0;i<hs.length;i++){var e=hs[i]; if(e.boss) continue; var dx=e.x-x,dy=e.y-y,l=Math.hypot(dx,dy)||1; e.kx+=dx/l*500; e.ky+=dy/l*500; hurt(e,30+run.stage*12,null);}
}
function hurtPlayer(d){
  if(P.inv>0||run.noDmg||run.buf.yun>0||run.buf.bian>0) return;
  // v0.4.2.3 兜底：任何一个值坏了都回退到合理值，绝不让血量变 NaN
  d=+d; if(!isFinite(d)||d<0) d=1;
  if(!isFinite(P.hpMax)||P.hpMax<=0) P.hpMax=100;
  if(!isFinite(P.hp)) P.hp=P.hpMax*(isFinite(P._hpR)?P._hpR:1);
  var ar=isFinite(P.armor)?Math.max(0,Math.min(0.8,P.armor)):0;
  d*=(1-ar)*(run.cursedT>0?1.2:1); if(!isFinite(d)) d=1; P.hp-=d; P.inv=0.5; sfx('hurt'); hurtFlash=0.25;
  P.hurtT=0.3; run.hurtN=(run.hurtN||0)+1; if(texts.length<Q.texts+2) texts.push({x:P.x+26,y:P.y-HERO_H*0.5,v:'-'+fmtN(Math.max(1,Math.round(d))),t:0.6,c:'#ff6b6b',s:12,pop:0});
  if(save.set.shake) run.shake=Math.max(run.shake,6);
  if(navigator.vibrate&&save.set.shake) try{navigator.vibrate(20);}catch(e){}
  if(P.hp<=0){P.hp=0; onDeath();}
}

// ---------- 技能行为（出手时主角做对应动作） ----------
function heroAct(s,ang){
  P.atkT=0.3; P.atkA=ang; return;
  var k=s.type;
  if(s.id==='smzh'||(s.fx==='fire'&&k==='aura')) k='fire';
  if(s.id==='bjs'||(s.fx==='wind'&&k==='wave')) k='fan';
  R3.act(k,ang);
}
function fireSkill(s,dt){
  var p=s.p; s.t-=dt;
  switch(s.type){
  case 'bolt':
    if(s.t<=0){ s.t=p.cd; var tg=nearest(P.x,P.y,520); if(!tg) {s.t=0.1; break;}
      var base=Math.atan2(tg.y-P.y,tg.x-P.x), n=Math.round(p.count||1);
      for(var i=0;i<n;i++){var a=base+(i-(n-1)/2)*0.13; projs.push({x:P.x,y:P.y-20,vx:Math.cos(a)*p.speed,vy:Math.sin(a)*p.speed,r:p.size||6,dmg:p.dmg,p:p,pierce:p.pierce||1,t:1.6,c:s.color,fx:s.fx,hit:[],kind:'bolt'});}
      heroAct(s,base);
    } break;
  case 'nova':
    if(s.t<=0){ s.t=p.cd; var n2=Math.round(p.count), off=Math.random()*6.283;
      for(var j=0;j<n2;j++){var a2=off+j/n2*6.283; projs.push({x:P.x,y:P.y-10,vx:Math.cos(a2)*p.speed,vy:Math.sin(a2)*p.speed,r:7,dmg:p.dmg,p:p,pierce:p.pierce||1,t:1.3,c:s.color,fx:s.fx,hit:[],kind:'bolt'});}
      rings.push({x:P.x,y:P.y,r:70,t:0.25,c:s.color}); heroAct(s,null);
    } break;
  case 'boomer':
    if(s.t<=0){ s.t=p.cd; var tg2=nearest(P.x,P.y,400), b0=tg2?Math.atan2(tg2.y-P.y,tg2.x-P.x):Math.random()*6.283, n3=Math.round(p.count);
      for(var k=0;k<n3;k++){var a3=b0+k/n3*6.283; projs.push({x:P.x,y:P.y,ang:a3,dist:0,out:true,r:p.size,dmg:p.dmg,p:p,t:5,c:s.color,fx:s.fx,hitT:{},kind:'boomer',spin:0,uid:Math.random()});}
      heroAct(s,b0); sfx('whoosh');
    } break;
  case 'orbit':
    s.ang+=p.rot*dt; var n4=Math.round(p.count), rad=p.radius;
    for(var m=0;m<n4;m++){var a4=s.ang+m/n4*6.283, ox=P.x+Math.cos(a4)*rad, oy=P.y+Math.sin(a4)*rad;
      var hs=query(ox,oy,p.size); for(var q=0;q<hs.length;q++){var e=hs[q], key=s.id; if((e.hitT[key]||0)>run.t) continue; e.hitT[key]=run.t+0.3; if(Math.random()<0.35) hitFx(e.x,e.y-e.h*0.3,sigOf(s)); hurt(e,p.dmg,p,Math.cos(a4)*60,Math.sin(a4)*60);}}
    if(n4&&query(P.x,P.y,rad+20).length>3) heroAct(s,null);
    break;
  case 'aura':
    if(s.t<=0){ s.t=p.tick; var hs2=query(P.x,P.y,p.radius); for(var q2=0;q2<hs2.length;q2++){ if(q2<3&&Math.random()<0.5) hitFx(hs2[q2].x,hs2[q2].y-hs2[q2].h*0.3,sigOf(s)); hurt(hs2[q2],p.dmg,p); } if(hs2.length) heroAct(s,null); } break;
  case 'strike':
    if(s.t<=0){ s.t=p.cd; var n5=Math.round(p.count);
      for(var z=0;z<n5;z++){ var tx,ty; var cand=enemies.length?enemies[Math.floor(Math.random()*enemies.length)]:null;
        if(cand&&cand.alive&&Math.abs(cand.x-P.x)<W*0.6&&Math.abs(cand.y-P.y)<H*0.6){tx=cand.x;ty=cand.y;} else {tx=P.x+(Math.random()-0.5)*W*0.8; ty=P.y+(Math.random()-0.5)*H*0.6;}
        fx.push({k:'strike',x:tx,y:ty,r:p.radius,t:0.42,c:s.color,fxs:s.fx,delay:0.12+z*0.06,done:false,dmg:p.dmg,p:p});
      }
      heroAct(s,null);
    } break;
  case 'chain':
    if(s.t<=0){ s.t=p.cd; var n6=Math.round(p.count||1), any=false;
      for(var c=0;c<n6;c++){ var cur=nearest(P.x,P.y,360); if(!cur) break; any=true; var pts=[[P.x,P.y-24]], hitSet=[];
        for(var h=0;h<=p.chains&&cur;h++){ pts.push([cur.x,cur.y-cur.h*0.5]); hitSet.push(cur); hitFx(cur.x,cur.y-cur.h*0.4,sigOf(s)); hurt(cur,p.dmg,p);
          var nx=null,bd=p.range*p.range, lst=query(cur.x,cur.y,p.range); for(var w=0;w<lst.length;w++){var o=lst[w]; if(hitSet.indexOf(o)>=0) continue; var dx=o.x-cur.x,dy=o.y-cur.y,dd=dx*dx+dy*dy; if(dd<bd){bd=dd;nx=o;}} cur=nx; }
        fx.push({k:'chain',pts:pts,t:0.2,c:s.color,fxs:s.fx});
      }
      if(any){ heroAct(s,Math.atan2(qbuf.length?0:0,1)); sfx('zap'); }
    } break;
  case 'wave':
    if(s.t<=0){ s.t=p.cd; var tw=nearest(P.x,P.y,420); var d0=tw?Math.atan2(tw.y-P.y,tw.x-P.x):Math.atan2(P.vy||0.0001,P.vx||P.face); var dirs=[d0]; if((p.count||1)>=2) dirs.push(d0+Math.PI);
      dirs.forEach(function(a5){projs.push({x:P.x,y:P.y,vx:Math.cos(a5)*p.speed,vy:Math.sin(a5)*p.speed,ang:a5,r:p.width/2,dmg:p.dmg,p:p,t:1.1,c:s.color,fx:s.fx,hitT:{},kind:'wave',uid:Math.random()});});
      heroAct(s,d0); sfx('whoosh');
    } break;
  case 'mine':
    if(s.t<=0){ s.t=p.cd; var n7=Math.round(p.count); for(var u=0;u<n7;u++) mines.push({x:P.x+(Math.random()-0.5)*90*(n7>1?1:0),y:P.y+(Math.random()-0.5)*90*(n7>1?1:0),r:p.radius,dmg:p.dmg,p:p,arm:0.4,t:8,c:s.color,fx:s.fx}); heroAct(s,null); }
    break;
  case 'summon':
    var want=Math.round(p.count); s.minis=s.minis||[];
    while(s.minis.length<want) s.minis.push({a:Math.random()*6.283,t:Math.random(),puff:0.6});
    s.minis.length=want;
    for(var mi=0;mi<s.minis.length;mi++){var mm=s.minis[mi]; mm.a+=dt*1.2; var mrad=s.id==='hmfs'?66:52; mm.x=P.x+Math.cos(mm.a+mi*6.283/want)*mrad; mm.y=P.y+Math.sin(mm.a+mi*6.283/want)*mrad; mm.t-=dt;
      if(s.id==='hmfs'){ if(mm.puff>0) mm.puff-=dt; mm.ct=(mm.ct===undefined?1+mi*0.7:mm.ct)-dt; if(mm.ct<=0){ mm.ct=2.4; miniCast(mm,s); } }
      if(mm.t<=0){mm.t=p.cd; var tg3=nearest(mm.x,mm.y,380); if(tg3){var a6=Math.atan2(tg3.y-mm.y,tg3.x-mm.x); projs.push({x:mm.x,y:mm.y-14,vx:Math.cos(a6)*480,vy:Math.sin(a6)*480,r:6,dmg:p.dmg,p:p,pierce:1,t:1,c:s.color,fx:s.fx,hit:[],kind:'bolt'}); if(mi===0&&Math.random()<0.3) heroAct(s,null);}}}
    break;
  }
}


// ---------- 第三版：技能特效签名 / 毫毛分身 / 道具 / 大招演出 ----------
var PAL=['#ff4d6d','#ffd166','#06d6a0','#4cc9f0','#b388ff','#ff9f1c','#f72585','#7bf1a8','#ffffff','#80ffdb','#ffe14d','#ff6bd6'];
function hashS(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}return h;}
function sigOf(s){ var key=s.kind+s.branch+s.id; if(s._sig&&s._sig.k===key) return s._sig; // 每个技能（含每个进化分支）派生一套独有的拖尾+命中+配色组合
  var h=hashS(key), t=s.kind==='final'?3:(s.kind==='big'?2:(s.branch>=0?1:0));
  s._sig={k:key,h:h,t:t,c:s.color,c2:PAL[h%PAL.length],c3:PAL[(h>>>5)%PAL.length],trail:(h>>>8)%4,hit:(h>>>11)%5,ch:(s.name||'法')[0]}; return s._sig; }
var hfx=[], items=[], heroTrail=[], htAcc=0, crack=null, itemBan=null;
var LEISG={t:2,hit:0,c:'#9bd3ff',c2:'#ffffff',c3:'#4cc9f0',trail:0,ch:'雷'};
function hfxCap(){return Q.level>=2?18:(Q.level===1?10:4);}
function hitFx(x,y,sg){ if(!sg||hfx.length>=hfxCap()||Math.random()<0.45) return; var d=0.3+sg.t*0.06; hfx.push({x:x,y:y,sg:sg,t:d,d:d,a:Math.random()*6.283}); }
function hueC(t,j){return PAL[((t*6|0)+j)%PAL.length];}
function ultFx(col,name,final){ // 大招演出：慢镜头 + 光爆 + 全屏闪 + 残影（最终技能再加屏幕裂纹）
  run.slowT=Math.max(run.slowT||0,final?0.6:0.35); run.burst=final?0.6:0.45; run.burstC=col; run.ghostT=1.0;
  if(final){ if(save.set.shake) run.shake=Math.max(run.shake,8); }
  if(name){ run.ultName=name; run.ultT=1.4; }
}
function mkCrack(){ var c=[], cx=W*(0.35+Math.random()*0.3), cy=H*(0.35+Math.random()*0.3);
  for(var i=0;i<9;i++){ var a=i/9*6.283+Math.random()*0.5, x=cx, y=cy, pts=[[x,y]], L=60+Math.random()*Math.max(W,H)*0.5;
    for(var s=0;s<7;s++){ a+=(Math.random()-0.5)*0.7; x+=Math.cos(a)*L/7; y+=Math.sin(a)*L/7; pts.push([x,y]);
      if(Math.random()<0.3&&c.length<26){ var b=[[x,y]], ba=a+(Math.random()<0.5?0.8:-0.8), bx=x, by=y; for(var k=0;k<3;k++){bx+=Math.cos(ba)*L/12; by+=Math.sin(ba)*L/12; b.push([bx,by]);} c.push(b);} }
    c.push(pts); }
  return {pts:c,t:1.5,cx:cx,cy:cy}; }
function castSkill(s,dt){
  var sg=sigOf(s), n0=projs.length, f0=fx.length, m0=mines.length;
  if(s.p&&((s._rt=(s._rt||0)-dt)<=0)){ s._rt=0.5; s.p.res=resonant(s); }
  fireSkill(s,dt*(run.buf.dan>0?1.6:1)*(1+(P.cdB||0))*(run.frenzyT>0?2:1));
  for(var i=n0;i<projs.length;i++) if(!projs[i].sg) projs[i].sg=sg;
  for(var j=f0;j<fx.length;j++) if(!fx[j].sg) fx[j].sg=sg;
  for(var k=m0;k<mines.length;k++) if(!mines[k].sg) mines[k].sg=sg;
  var fired=projs.length>n0||fx.length>f0||mines.length>m0||s.type==='orbit'||s.type==='aura'||s.type==='summon';
  if(s.kind==='final'&&fired&&run.t>=(s.ultT||0)&&aliveCount()>0){ s.ultT=run.t+10; ultFx(s.color,'奥义 · '+s.name,true); shockwave(P.x,P.y,'#ff4d4d',380,true); for(var q=0;q<40;q++) spark(P.x,P.y,q%2?sg.c2:'#fff',380,20); }
  else if(s.kind==='big'&&fired&&run.t>=(s.ultT||0)&&aliveCount()>0){ s.ultT=run.t+12; run.burst=Math.max(run.burst||0,0.45); run.burstC=sg.c2; for(var q2=0;q2<18;q2++) spark(P.x,P.y,q2%2?sg.c2:sg.c3,300,20); }
}
// 毫毛分身：小猴分身随机施放悟空身上已有技能的缩小版，伤害约为原技能的一成
function miniCast(mm,s){
  var pool=run.slots.filter(function(x){return x!==s&&x.type!=='passive'&&x.type!=='summon'&&x.p;}); if(!pool.length) return;
  var src=pool[Math.floor(Math.random()*pool.length)], p=src.p, sg=sigOf(src), dmg=(p.dmg||10)*0.1; mm.puff=0.35; mm.last=src.name;
  var tg=nearest(mm.x,mm.y,420), a=tg?Math.atan2(tg.y-mm.y,tg.x-mm.x):Math.random()*6.283;
  var mk=function(an,sp){projs.push({x:mm.x,y:mm.y-14,vx:Math.cos(an)*sp,vy:Math.sin(an)*sp,r:Math.max(4,(p.size||8)*0.6),dmg:dmg,p:p,pierce:2,t:1.1,c:src.color,fx:src.fx,hit:[],kind:'bolt',sg:sg});};
  switch(src.type){
    case 'nova': for(var i=0;i<6;i++) mk(a+i*1.047,420); break;
    case 'strike': if(tg) fx.push({k:'strike',x:tg.x,y:tg.y,r:(p.radius||60)*0.6,t:0.42,c:src.color,fxs:src.fx,delay:0.05,done:false,dmg:dmg,p:p,sg:sg}); break;
    case 'mine': mines.push({x:mm.x,y:mm.y,r:(p.radius||60)*0.6,dmg:dmg,p:p,arm:0.3,t:6,c:src.color,fx:src.fx,sg:sg}); break;
    case 'aura': case 'orbit': var hs=query(mm.x,mm.y,80).slice(); for(var j=0;j<hs.length;j++) hurt(hs[j],dmg,p); fx.push({k:'ring',x:mm.x,y:mm.y,r:80,t:0.32,c:src.color,fxs:src.fx,sg:sg}); break;
    case 'chain': if(tg){ hurt(tg,dmg,p); fx.push({k:'chain',pts:[[mm.x,mm.y-14],[tg.x,tg.y-tg.h*0.5]],t:0.2,c:src.color,fxs:src.fx,sg:sg}); } break;
    default: mk(a,520); if(src.type==='wave'||src.type==='boomer') mk(a+0.25,520);
  }
  if(texts.length<Q.texts&&Math.random()<0.6) texts.push({x:mm.x,y:mm.y-46,v:'分身·'+src.name,t:0.9,c:'#ffe08a',s:11,pop:0});
  for(var q=0;q<6;q++) spark(mm.x,mm.y,'#fff',90,20);
}
// ---------- 道具：打怪按概率掉落，精英必掉，首领必掉传说 ----------
function scrE(){ var o=[]; for(var i=0;i<enemies.length;i++){var e=enemies[i]; if(e.alive&&Math.abs(e.x-P.x)<W*0.62&&Math.abs(e.y-P.y)<H*0.62) o.push(e);} return o; }
function cm(){return run.buf.pen>0?2:1;}
var TIER_C=['#7bf1a8','#a78bfa','#ffd166'], TIER_N=['普通','稀有','传说'];
var ITEMS=[
 {id:'cs',tier:0,name:'吸星磁石',ch:'磁',desc:'满地经验一口气全吸过来',fn:function(){ gems.forEach(function(g){g.mag=true;}); run.vortT=0.6; }},
 {id:'pt',tier:0,name:'王母蟠桃',ch:'桃',desc:'咬一口，回三成五的血',fn:function(){ var h0=P.hp; P.hp=Math.min(P.hpMax,P.hp+P.hpMax*0.35); healTxt(P.hp-h0); }},
 {id:'jdy',tier:0,name:'筋斗云',ch:'云',desc:'五秒内一个筋斗：飞快又刀枪不入',fn:function(){ run.buf.yun=5; run.ghostT=5; }},
 {id:'dsf',tier:0,name:'定身符',ch:'定',desc:'“定！”全屏小妖定住三秒半',fn:function(){ scrE().forEach(function(e){ if(!e.boss){e.freeze=3.5; e.zz=0;} }); run.fl=0.2; run.flc='#bfe9ff'; }},
 {id:'jd',tier:0,name:'九转金丹',ch:'丹',desc:'老君炉里偷的：十秒内出招快六成',fn:function(){ run.buf.dan=10; }},
 {id:'fp',tier:0,name:'八戒的饭盆',ch:'饭',desc:'吃饱了肚子大：拾取范围变三倍十二秒',fn:function(){ P.hp=Math.min(P.hpMax,P.hp+P.hpMax*0.15); run.buf.fan=12; }},
 {id:'mb',tier:0,name:'弼马温的马鞭',ch:'鞭',desc:'一鞭子抽出天马群，横冲过整个屏幕',fn:function(){ var dir=Math.random()<0.5?1:-1; for(var i=0;i<6;i++){ var y=P.y+(i-2.5)*H*0.15; projs.push({x:P.x-dir*W*0.7,y:y,vx:dir*760,vy:0,r:26,dmg:40+run.stage*15,p:{},pierce:999,t:2.2,c:'#ffd166',fx:'gold',hit:[],kind:'horse',sg:{t:2,hit:3,c:'#ffd166',c2:'#fff7c2',c3:'#ff9f1c',trail:2,ch:'马'}}); } }},
 {id:'hyjj',tier:1,name:'火眼金睛',ch:'睛',desc:'十二秒暴击率加四成，妖怪弱点看得一清二楚',fn:function(){ run.buf.yan=12; }},
 {id:'jbp',tier:1,name:'聚宝盆',ch:'盆',desc:'当场倒出二十铜钱，二十秒内铜钱翻倍',fn:function(){ run.coins+=20; run.buf.pen=20; for(var i=0;i<30;i++) spark(P.x,P.y,'#ffd166',300,30); }},
 {id:'lgc',tier:1,name:'雷公锤',ch:'锤',desc:'借雷公的锤子：五秒天雷乱劈',fn:function(){ run.buf.lei=5; }},
 {id:'rsg',tier:1,name:'人参果',ch:'果',desc:'满屏小妖变成人参果娃娃：不咬人、一碰就碎、掉三倍经验',fn:function(){ scrE().forEach(function(e){ if(!e.boss) e.fruit=7; }); run.fl=0.25; run.flc='#bbf7d0'; }},
 {id:'zyj',tier:1,name:'照妖镜',ch:'镜',desc:'照出原形：十二秒内妖怪多受五成伤害',fn:function(){ run.buf.jing=12; run.mirT=1.0; }},
 {id:'kss',tier:1,name:'老君瞌睡丹',ch:'睡',desc:'满屏小妖呼呼大睡五秒，睡着挨打伤害翻倍',fn:function(){ scrE().forEach(function(e){ if(!e.boss){e.freeze=5; e.zz=1;} }); }},
 {id:'jp',tier:1,name:'观音净瓶',ch:'瓶',desc:'八秒甘露雨：持续回血，水环冲刷身边妖怪',fn:function(){ run.buf.ping=8; }},
 {id:'jgz',tier:1,name:'唐僧念经',ch:'经',desc:'师父开始念经：满屏妖怪头疼停步还掉血',fn:function(){ scrE().forEach(function(e){ if(!e.boss) e.freeze=2.5; hurt(e,40+run.stage*15,null); }); run.fl=0.2; run.flc='#ffe08a'; }},
 {id:'zjhl',tier:2,name:'紫金红葫芦',ch:'葫',desc:'“叫你一声你敢答应吗？”满屏小妖全收进葫芦',fn:function(){ scrE().forEach(function(e){ if(e.boss) hurt(e,e.hpMax*0.08,null); else { e.hp=0; killEnemy(e); } }); gems.forEach(function(g){g.mag=true;}); run.vortT=1.2; }},
 {id:'qtz',tier:2,name:'擎天一棒',ch:'棒',desc:'定海神针从天而降，砸得屏幕都裂了',fn:function(){ var tg=nearest(P.x,P.y,420)||P; fx.push({k:'strike',x:tg.x,y:tg.y,r:300,t:0.6,c:'#ffcf4d',fxs:'staff',delay:0.15,done:false,dmg:400+run.stage*90,p:{},sg:{t:3,hit:4,c:'#ffcf4d',c2:'#ff4d4d',c3:'#fff7c2',trail:0,ch:'棒'}}); crack=mkCrack(); run.slowT=0.5; if(save.set.shake) run.shake=Math.max(run.shake,20); }},
 {id:'bsk',tier:2,name:'七十二变',ch:'变',desc:'变出法天象地：十秒无敌，伤害翻倍',fn:function(){ run.buf.bian=10; run.ghostT=10; }},
 {id:'tw',tier:2,name:'天庭外卖',ch:'卖',desc:'天兵骑着祥云送外卖：一次掉三件普通道具',fn:function(){ for(var i=0;i<3;i++) dropItem(P.x+Math.cos(i*2.09)*70,P.y+Math.sin(i*2.09)*50,0,null,true); }},
 {id:'hb',tier:2,name:'南天门红包',ch:'包',desc:'玉帝发红包：铜钱像下雨一样',fn:function(){ run.coins+=60+run.stage*10; for(var i=0;i<50;i++) spark(P.x,P.y,i%3?'#ffd166':'#ff4d4d',360,40); }},
 {id:'bjs2',tier:2,name:'铁扇芭蕉扇',ch:'扇',desc:'一扇八万四千里：满屏小妖被吹飞',fn:function(){ scrE().forEach(function(e){ if(e.boss) return; var dx=e.x-P.x,dy=e.y-P.y,l=Math.hypot(dx,dy)||1; e.kx+=dx/l*1800; e.ky+=dy/l*1800; hurt(e,60+run.stage*20,null); }); run.windT=1.0; }}
];
var ITEM_BY={}; ITEMS.forEach(function(it){ITEM_BY[it.id]=it;});
function dropItem(x,y,tier,id,quiet){ var it=id?ITEM_BY[id]:null; if(!it){ var pool=ITEMS.filter(function(z){return z.tier===tier;}); it=pool[Math.floor(Math.random()*pool.length)]; } if(!it) return;
  if(!quiet) run.lastDrop=run.t; items.push({x:x,y:y,it:it,age:0,t:25}); if(items.length>16){ for(var q=0;q<items.length;q++) if(!items[q].eq){ items.splice(q,1); break; } } }
function maybeDrop(e){
  if(e.boss){ dropItem(e.x,e.y,2); dropItem(e.x+50,e.y+10,1); return; }
  if(e.elite){ dropItem(e.x,e.y,Math.random()<0.3?1:0); return; }
  if(run.t-(run.lastDrop||0)<9) return;
  if(Math.random()<0.005){ var r=Math.random(); dropItem(e.x,e.y,r<0.03?2:(r<0.25?1:0)); }
}
function useItem(it,x,y){
  run.items=(run.items||0)+1; var c=TIER_C[it.tier];
  it.fn();
  rings.push({x:x,y:y,r:120+it.tier*60,t:0.4,c:c,big:true}); rings.push({x:x,y:y,r:70,t:0.22,c:'#fff'});
  for(var i=0;i<24+it.tier*16;i++) spark(x,y,i%3?c:'#fff',260+it.tier*80,20);
  run.fl=Math.max(run.fl||0,0.15+it.tier*0.08); run.flc=c;
  itemBan={it:it,t:1.8}; sfx(it.tier===2?'big':'lvl');
}
function updItems(dt){
  for(var ii=items.length-1;ii>=0;ii--){var itm=items[ii]; itm.age+=dt; itm.t-=dt; var ix=P.x-itm.x, iy=P.y-itm.y, d2=ix*ix+iy*iy, pr=P.pick*0.7;
    if(d2<pr*pr){ var l=Math.sqrt(d2)||1; itm.x+=ix/l*420*dt; itm.y+=iy/l*420*dt; }
    if(d2<(P.r+25)*(P.r+25)){ items.splice(ii,1); if(itm.eq){ if(state==='play') eqPickup(itm.eq); else items.push(itm); return; } useItem(itm.it,itm.x,itm.y); continue; }
    if(itm.t<=0) items.splice(ii,1); }
  var b=run.buf; for(var k in b){ if(b[k]>0) b[k]-=dt; }
  if(b.lei>0){ run.leiAcc=(run.leiAcc||0)+dt; while(run.leiAcc>0.16){ run.leiAcc-=0.16; var se=scrE(), c=se[Math.floor(Math.random()*se.length)]; if(c) fx.push({k:'strike',x:c.x,y:c.y,r:70,t:0.42,c:'#9bd3ff',fxs:'thunder',delay:0,done:false,dmg:60+run.stage*20,p:{},sg:LEISG}); } }
  if(b.ping>0){ P.hp=Math.min(P.hpMax,P.hp+P.hpMax*0.03*dt); run.pingAcc=(run.pingAcc||0)+dt; if(run.pingAcc>0.5){ run.pingAcc=0; var hs=query(P.x,P.y,150).slice(); for(var q=0;q<hs.length;q++) hurt(hs[q],25+run.stage*8,null,(hs[q].x-P.x),(hs[q].y-P.y)); rings.push({x:P.x,y:P.y,r:150,t:0.22,c:'#7dd3fc'}); } }
}
function fxTick(rdt){ // 演出计时用真实时间（不受慢镜头影响）
  if(run.fl>0) run.fl-=rdt; if(run.burst>0) run.burst-=rdt; if(run.ghostT>0) run.ghostT-=rdt; if(run.ultT>0) run.ultT-=rdt;
  if(run.vortT>0) run.vortT-=rdt; if(run.mirT>0) run.mirT-=rdt; if(run.windT>0) run.windT-=rdt;
  if(crack){ crack.t-=rdt; if(crack.t<=0) crack=null; } if(itemBan){ itemBan.t-=rdt; if(itemBan.t<=0) itemBan=null; }
  for(var i=hfx.length-1;i>=0;i--){ hfx[i].t-=rdt; if(hfx[i].t<=0){hfx[i]=hfx[hfx.length-1]; hfx.pop();} }
  htAcc+=rdt; if(htAcc>0.045){ htAcc=0; heroTrail.unshift({x:P.x,y:P.y}); if(heroTrail.length>7) heroTrail.length=7; }
}
var itemSprC={};
function itemSpr(it){ return mkSprite('item'+it.id,15,function(g,r){ var c=TIER_C[it.tier];
  var gr=g.createRadialGradient(-r*0.3,-r*0.35,1,0,0,r); gr.addColorStop(0,'#ffffff'); gr.addColorStop(0.35,c); gr.addColorStop(1,'#1b1030'); g.fillStyle=gr; g.beginPath(); g.arc(0,0,r,0,6.283); g.fill();
  g.lineWidth=2; g.strokeStyle='#fff'; g.stroke(); g.font='900 '+Math.round(r*1.15)+'px sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.lineWidth=3; g.strokeStyle='#000a'; g.strokeText(it.ch,0,1); g.fillStyle='#fff'; g.fillText(it.ch,0,1); }); }
// 顶层特效：在投射物之前画（拖尾、光晕、道具光柱）
function drawFxUnder(g,t){
  // 道具：光柱 + 地面光圈 + 浮动宝珠
  for(var i=0;i<items.length;i++){ var itm=items[i], o=toS(itm.x,itm.y); if(o[0]<-40||o[0]>W+40||o[1]<-200||o[1]>H+40) continue;
    if(itm.eq){ var qc=EQ_QC[itm.eq.q], q=itm.eq.q; g.globalCompositeOperation='lighter'; var epw=8+q*4, eph=80+q*25; var egl=g.createLinearGradient(0,o[1]-eph,0,o[1]); egl.addColorStop(0,'rgba(0,0,0,0)'); egl.addColorStop(1,qc); g.globalAlpha=0.35; g.fillStyle=egl; g.fillRect(o[0]-epw/2,o[1]-eph,epw,eph); g.globalAlpha=0.45; g.fillRect(o[0]-epw/6,o[1]-eph,epw/3,eph); var egg=glowSpr(qc,26+q*6); g.drawImage(egg.c,o[0]-egg.s/2,o[1]-egg.s*0.2,egg.s,egg.s*0.4); g.globalCompositeOperation='source-over'; g.globalAlpha=1;
      icoDraw(g,EQ_BY[itm.eq.id].icon,o[0],o[1]-34+Math.sin(t*4+i)*5,46,{rot:Math.sin(t*2+i)*0.15}); continue; }
    var c=TIER_C[itm.it.tier], tr=itm.it.tier, blink=itm.t<5&&((itm.t*6|0)%2===0);
    g.globalCompositeOperation='lighter'; var pw=8+tr*4, ph=70+tr*25, pu=0.6+0.4*Math.sin(t*5+i);
    var gl=g.createLinearGradient(0,o[1]-ph,0,o[1]); gl.addColorStop(0,'rgba(0,0,0,0)'); gl.addColorStop(1,c); g.globalAlpha=0.3*pu*(blink?0.3:1); g.fillStyle=gl; g.fillRect(o[0]-pw/2,o[1]-ph,pw,ph); g.globalAlpha=0.4*(blink?0.3:1); g.fillRect(o[0]-pw/6,o[1]-ph,pw/3,ph);
    var gg=glowSpr(c,18+tr*6); g.globalAlpha=0.7; g.drawImage(gg.c,o[0]-gg.s/2,o[1]-gg.s*0.2,gg.s,gg.s*0.4);
    if(tr>=2&&Q.level>=2){ g.strokeStyle=c; g.lineWidth=1; g.save(); g.translate(o[0],o[1]-28); g.rotate(t*2); for(var r=0;r<6+tr*2;r++){ g.rotate(6.283/(6+tr*2)); g.beginPath(); g.moveTo(16,0); g.lineTo(26+tr*6+Math.sin(t*8+r)*4,0); g.stroke(); } g.restore(); }
    g.globalCompositeOperation='source-over'; var by=o[1]-30+Math.sin(t*4+i)*5; icoDraw(g,'item:'+itm.it.id,o[0],by,40+tr*4,{sx:Math.max(0.25,Math.abs(Math.cos(t*2.2+i))),alpha:blink?0.4:1});
    if(Q.level>=1){ g.globalCompositeOperation='lighter'; var sh=glowSpr('#ffffff',5); for(var sk=0;sk<2+tr;sk++){ var sa=t*3+sk*2.1+i; g.globalAlpha=0.5+0.5*Math.sin(t*9+sk); g.drawImage(sh.c,o[0]+Math.cos(sa)*20-sh.s/2,by+Math.sin(sa)*14-sh.s/2,sh.s,sh.s);} g.globalCompositeOperation='source-over'; } g.globalAlpha=1; }
  if(Q.level<1) return;
  g.globalCompositeOperation='lighter';
  var lim=Q.level>=2?160:60;
  for(var j=0;j<projs.length&&j<lim;j++){ var b=projs[j], sg=b.sg; if(!sg) continue; var o2=toS(b.x,b.y-6); if(o2[0]<-60||o2[0]>W+60||o2[1]<-60||o2[1]>H+60) continue;
    var vx=b.vx||0, vy=b.vy||0; if(b.kind==='boomer'){ var dd=b.out?1:-1; vx=-Math.sin(b.ang)*260+Math.cos(b.ang)*dd*200; vy=Math.cos(b.ang)*260+Math.sin(b.ang)*dd*200; }
    var N=1+Math.min(2,sg.t), k;
    if(sg.trail===0){ var sp=fxSpr(b.fx,b.c,b.r); for(k=1;k<=N;k++){ g.globalAlpha=0.4*(1-k/(N+1)); g.drawImage(sp.c,o2[0]-vx*0.016*k-sp.s/2,o2[1]-vy*0.016*k-sp.s/2,sp.s,sp.s);} }
    else if(sg.trail===1){ var gs=glowSpr(sg.c2,3+sg.t); for(k=1;k<=N+2;k++){ g.globalAlpha=1-k/(N+3); g.drawImage(gs.c,o2[0]-vx*0.014*k+Math.sin(t*20+k*2+j)*5-gs.s/2,o2[1]-vy*0.014*k+Math.cos(t*20+k*2+j)*5-gs.s/2,gs.s,gs.s);} }
    else if(sg.trail===2){ var ex=o2[0]-vx*0.07, ey=o2[1]-vy*0.07, gr=g.createLinearGradient(o2[0],o2[1],ex,ey); gr.addColorStop(0,sg.c2); gr.addColorStop(1,'rgba(0,0,0,0)'); g.strokeStyle=gr; g.lineCap='round'; g.lineWidth=Math.max(3,b.r*(0.9+sg.t*0.3)); g.globalAlpha=0.85; g.beginPath(); g.moveTo(o2[0],o2[1]); g.lineTo(ex,ey); g.stroke(); }
    else { var gs2=glowSpr(sg.c3,3); var L=Math.hypot(vx,vy)||1, nx=-vy/L, ny=vx/L; for(k=0;k<N+3;k++){ var w=Math.sin(t*18-k*0.9)*Math.max(6,b.r); g.globalAlpha=1-k/(N+3); var bx=o2[0]-vx*0.012*k, by2=o2[1]-vy*0.012*k; g.drawImage(gs2.c,bx+nx*w-gs2.s/2,by2+ny*w-gs2.s/2,gs2.s,gs2.s); g.drawImage(gs2.c,bx-nx*w-gs2.s/2,by2-ny*w-gs2.s/2,gs2.s,gs2.s);} }
    if(sg.t>=1){ var hl=glowSpr(sg.c2,Math.round(Math.max(5,b.r)*(1+sg.t*0.15))); g.globalAlpha=0.22; g.drawImage(hl.c,o2[0]-hl.s/2,o2[1]-hl.s/2,hl.s,hl.s); }
    if(b.kind==='wave'&&b.fx==='wind'){ g.globalAlpha=0.32; g.strokeStyle='#e0fff4'; g.lineWidth=1.2; for(var tw=0;tw<5;tw++){ var rr=b.r*(0.35+tw*0.17); g.beginPath(); g.ellipse(o2[0],o2[1]-tw*9,rr,rr*0.32,0,t*12+tw,t*12+tw+4.2); g.stroke(); } } // 芭蕉扇等风系推波：小龙卷
  }
  g.globalAlpha=1; g.globalCompositeOperation='source-over';
}
function drawAuraFx(g,t){ // 光环类技能：火焰旋涡 / 风卷 / 水波 / 电弧 / 飞转符字，按阶数加量
  run.slots.forEach(function(s){ if(s.type!=='aura'||!s.p) return; var sg=sigOf(s), r=s.p.radius, c0=toS(P.x,P.y), n=(Q.level>=1?6:3)+sg.t*3, i;
    g.globalCompositeOperation='lighter';
    if(s.fx==='fire'){ var fs=fxSpr('fire',s.color,7+sg.t); for(i=0;i<n*2;i++){ var a=t*2.4+i/(n*2)*6.283, rr=r*(0.3+0.65*((i*0.37+t*0.5)%1)); g.save(); g.translate(c0[0]+Math.cos(a)*rr,c0[1]+Math.sin(a)*rr*0.6-10); g.rotate(a+1.57); g.globalAlpha=0.24; g.drawImage(fs.c,-fs.s/2,-fs.s/2,fs.s,fs.s); g.restore(); } }
    else if(s.fx==='wind'){ g.strokeStyle=s.color; g.lineWidth=1.5; for(i=0;i<n;i++){ var a2=-t*5+i/n*6.283; g.globalAlpha=0.2; g.beginPath(); for(var u=0;u<10;u++){ var aa=a2+u*0.18, r2=r*(0.25+u*0.075); g.lineTo(c0[0]+Math.cos(aa)*r2,c0[1]+Math.sin(aa)*r2*0.6);} g.stroke(); } }
    else if(s.fx==='water'){ g.strokeStyle=s.color; for(i=0;i<3+sg.t;i++){ var k=(t*0.8+i/(3+sg.t))%1; g.globalAlpha=(1-k)*0.22; g.lineWidth=1; g.beginPath(); g.ellipse(c0[0],c0[1],r*k,r*k*0.6,0,0,6.283); g.stroke(); } var bs=glowSpr('#bde0fe',4); for(i=0;i<n;i++){ var a4=t*1.5+i*2.4; g.globalAlpha=0.4; g.drawImage(bs.c,c0[0]+Math.cos(a4)*r*0.7-bs.s/2,c0[1]+Math.sin(a4)*r*0.42-20-((t*40+i*13)%40)-bs.s/2,bs.s,bs.s);} }
    else if(s.fx==='thunder'||s.fx==='shadow'){ g.strokeStyle=s.fx==='thunder'?'#e0f2ff':s.color; g.lineWidth=1.2; for(i=0;i<1+sg.t;i++){ var a5=Math.random()*6.283, x0=c0[0], y0=c0[1]-14; g.globalAlpha=0.45; g.beginPath(); g.moveTo(x0,y0); for(var z=1;z<=5;z++) g.lineTo(x0+Math.cos(a5)*r*z/5+(Math.random()-0.5)*14,y0+Math.sin(a5)*r*0.6*z/5+(Math.random()-0.5)*14); g.stroke(); } }
    else { g.font='900 '+(14+sg.t*2)+'px serif'; g.textAlign='center'; g.fillStyle=sg.c2; var chs=[sg.ch,'敕','令']; for(i=0;i<n;i++){ var a6=t*1.2*(i%2?1:-1)+i/n*6.283, r6=r*(i%2?0.85:0.6); g.globalAlpha=0.4; g.fillText(chs[i%3],c0[0]+Math.cos(a6)*r6,c0[1]+Math.sin(a6)*r6*0.6-8); } }
    if(s.id==='sgdy'||s.id==='jzz'){ g.strokeStyle=s.id==='sgdy'?'#ffffff':'#ffe08a'; for(i=0;i<3;i++){ var k2=(t*1.4+i/3)%1; g.globalAlpha=(1-k2)*0.3; g.lineWidth=2*(1-k2)+0.8; g.beginPath(); g.ellipse(c0[0],c0[1]-16,r*k2,r*k2*0.62,0,0,6.283); g.stroke(); } } // 当阳怒吼声波 / 紧箍咒金圈
    g.globalAlpha=1; g.globalCompositeOperation='source-over'; });
}
function drawFxOver(g,t,HH){
  g.globalCompositeOperation='lighter';
  // 命中特效（五种样式 × 每技能独有配色）
  for(var h=0;h<hfx.length;h++){ var hf=hfx[h], k=1-hf.t/hf.d, o=toS(hf.x,hf.y-14), sg=hf.sg, R=(7+sg.t*3)*(0.5+k*0.7), a=(1-k)*0.45, q; g.globalAlpha=a;
    switch(sg.hit){
      case 0: g.strokeStyle=sg.c2; g.lineWidth=2; g.beginPath(); for(q=0;q<8;q++){var an=hf.a+q*0.785; g.moveTo(o[0]+Math.cos(an)*R*0.3,o[1]+Math.sin(an)*R*0.3); g.lineTo(o[0]+Math.cos(an)*R*1.25,o[1]+Math.sin(an)*R*1.25);} g.stroke(); break;
      case 1: g.fillStyle=sg.c2; for(q=0;q<4;q++){var an1=hf.a+q*1.571; g.fillRect(o[0]+Math.cos(an1)*R*0.8-1,o[1]+Math.sin(an1)*R*0.8-1,2.5,2.5);} break; // 不再画圆圈
      case 2: g.fillStyle=sg.c2; g.save(); g.translate(o[0],o[1]); g.rotate(hf.a); g.fillRect(-R,-1,R*2,2); g.fillRect(-1,-R,2,R*2); g.restore(); break;
      case 3: g.fillStyle=sg.c2; for(q=0;q<5;q++){var an2=hf.a+q*1.2566; g.beginPath(); g.ellipse(o[0]+Math.cos(an2)*R*0.7,o[1]+Math.sin(an2)*R*0.7,R*0.45,R*0.18,an2,0,6.283); g.fill();} break;
      default: g.fillStyle=sg.c3; for(q=0;q<6;q++){var an3=hf.a+q*1.047, rr=R*(0.6+k*0.8); g.beginPath(); g.moveTo(o[0]+Math.cos(an3)*rr,o[1]+Math.sin(an3)*rr); g.lineTo(o[0]+Math.cos(an3+0.18)*(rr-7),o[1]+Math.sin(an3+0.18)*(rr-7)); g.lineTo(o[0]+Math.cos(an3-0.18)*(rr-7),o[1]+Math.sin(an3-0.18)*(rr-7)); g.fill();}
    }
  }
  // 进化后的天降：分叉雷 / 落地法阵
  for(var f=0;f<fx.length;f++){ var e=fx[f]; if(e.k!=='strike'||e.delay>0||!e.sg||e.sg.t<1) continue; var kk=1-e.t/0.42, sp=toS(e.x,e.y); g.globalAlpha=Math.max(0,1-kk);
    g.globalAlpha*=0.35; if(e.fxs==='thunder'&&Q.level>=2){ g.strokeStyle=e.sg.c2; g.lineWidth=1; for(var br=0;br<1;br++){ var x=sp[0], y=sp[1]-90*Math.random(); g.beginPath(); g.moveTo(x,y); for(var z=0;z<4;z++){ x+=(Math.random()-0.5)*40; y+=20+Math.random()*16; g.lineTo(x,y);} g.stroke(); } }
    if(e.sg.t>=2){ g.save(); g.translate(sp[0],sp[1]); g.scale(1,0.5); g.rotate(t*3); g.strokeStyle='#ffe7a8'; g.lineWidth=1.2; g.beginPath(); g.arc(0,0,e.r*0.8,0,6.283); g.stroke(); g.beginPath(); for(var s2=0;s2<=6;s2++){ var a7=s2*2*2.094; g.lineTo(Math.cos(a7)*e.r*0.8,Math.sin(a7)*e.r*0.8);} g.stroke(); g.restore(); }
  }
  g.globalAlpha=1;
  // 主角残影（大招、筋斗云、七十二变时）
  if((run.ghostT>0||run.slowT>0)&&Q.level>=1&&HD){ for(var gi=1;gi<heroTrail.length;gi++){ var hp=heroTrail[gi], ho=toS(hp.x,hp.y); spr2d(g,HD.spr,ho[0],ho[1],HH*1.05,P.face,0.14*(1-gi/heroTrail.length)); } }
  if(run.buf.yun>0){ var cs=toS(P.x,P.y), cg=glowSpr('#ffffff',30); g.globalAlpha=0.8; g.drawImage(cg.c,cs[0]-cg.s/2,cs[1]-cg.s*0.18,cg.s,cg.s*0.36); }
  if(run.buf.bian>0){ var bsx=toS(P.x,P.y-HH*0.5), bg=glowSpr('#c4b5fd',Math.round(HH*0.6)); g.globalAlpha=0.18; g.drawImage(bg.c,bsx[0]-bg.s/2,bsx[1]-bg.s/2,bg.s,bg.s); }
  // 紫金葫芦 / 磁石：吸收旋涡
  if(run.vortT>0){ var vs=toS(P.x,P.y-20); g.strokeStyle='#d8b4fe'; g.lineWidth=1.5; for(var vi=0;vi<6;vi++){ g.globalAlpha=run.vortT*0.35; g.beginPath(); for(var u=0;u<16;u++){ var va=-t*9+vi*0.785+u*0.3, vr=10+u*u*1.6*(0.5+run.vortT); g.lineTo(vs[0]+Math.cos(va)*vr,vs[1]+Math.sin(va)*vr*0.7); } g.stroke(); } }
  // 照妖镜：旋转光锥
  if(run.mirT>0){ var ms=toS(P.x,P.y-30), ma=t*7; g.globalAlpha=Math.min(1,run.mirT)*0.14; var mg=g.createRadialGradient(ms[0],ms[1],0,ms[0],ms[1],Math.max(W,H)); mg.addColorStop(0,'#fff7c2'); mg.addColorStop(1,'rgba(255,240,150,0)'); g.fillStyle=mg; g.beginPath(); g.moveTo(ms[0],ms[1]); g.arc(ms[0],ms[1],Math.max(W,H),ma,ma+0.5); g.closePath(); g.fill(); }
  // 芭蕉扇：横扫狂风
  if(run.windT>0){ g.strokeStyle='#ecfeff'; g.lineWidth=1.5; g.globalAlpha=run.windT*0.3; for(var wi=0;wi<8;wi++){ var wy=(wi*53+t*30)%H, wx=((1-run.windT)*W*2+wi*97)%(W*1.4)-W*0.2; g.beginPath(); g.moveTo(wx,wy); g.quadraticCurveTo(wx+60,wy-14,wx+140,wy); g.stroke(); } }
  // 光爆（v0.4.2.3：不再全屏，只在主角脚下扩一圈淡环）
  if(run.burst>0){ var bk=run.burst, hs=toS(P.x,P.y), br2=(1-bk)*150+30; g.globalAlpha=Math.min(0.4,bk*0.6); g.strokeStyle=run.burstC||'#ffd166'; g.lineWidth=2; g.beginPath(); g.ellipse(hs[0],hs[1],br2,br2*0.45,0,0,6.283); g.stroke(); }
  g.globalAlpha=1; g.globalCompositeOperation='source-over';
}
function drawFxHud(g,t,HH){ // v0.4.2.3：屏幕层（不跟特效一起淡化）
  // 慢镜头：压暗四周 + 速度线
  if(run.slowT>0){ g.fillStyle='rgba(10,0,20,'+Math.min(0.35,run.slowT*0.5)+')'; g.fillRect(0,0,W,H*0.08); g.fillRect(0,H*0.92,W,H*0.08);
    g.strokeStyle='rgba(255,255,255,0.12)'; g.lineWidth=1; g.beginPath(); for(var sl=0;sl<16;sl++){ var sa=sl*0.2618+t*0.2, r1=Math.min(W,H)*0.42, r2=Math.max(W,H)*0.8; g.moveTo(W/2+Math.cos(sa)*r1,H/2+Math.sin(sa)*r1); g.lineTo(W/2+Math.cos(sa)*r2,H/2+Math.sin(sa)*r2);} g.stroke(); }
  // v0.4.2.3：全屏闪、屏幕裂纹全部去掉（光敏友好）
  // 奥义字
  if(run.ultT>0&&run.ultName){ var uk=run.ultT/1.4, us=1+Math.max(0,uk-0.85)*1.2; g.save(); g.translate(W/2,hudY()+24); g.scale(us,us); g.globalAlpha=Math.min(1,uk*3); g.textAlign='center'; g.font='900 18px serif'; g.lineWidth=4; g.strokeStyle='#3b0000'; g.strokeText(run.ultName,0,0); var ug=g.createLinearGradient(0,-24,0,8); ug.addColorStop(0,'#fff7c2'); ug.addColorStop(1,'#ff4d4d'); g.fillStyle=ug; g.fillText(run.ultName,0,0); g.restore(); g.globalAlpha=1; }
  // 人参果娃娃 / 睡着的妖怪 头顶标记
  g.textAlign='center'; g.font='900 13px sans-serif';
  for(var ei=0;ei<enemies.length;ei++){ var en=enemies[ei]; if(!en.alive||!(en.fruit>0||(en.zz&&en.freeze>0))) continue; var eo=toS(en.x,en.y-en.h*(en.fruit>0?0.6:1)-6); if(eo[0]<-20||eo[0]>W+20||eo[1]<-20||eo[1]>H+20) continue; g.lineWidth=3; g.strokeStyle='#000a';
    if(en.fruit>0){ icoDraw(g,'item:rsg',eo[0],eo[1],22,{rot:Math.sin(t*5+ei)*0.2}); } else { var zy=eo[1]-((t*20+ei*7)%14); g.globalAlpha=0.9; icoDraw(g,'item:kss',eo[0]+8,zy,16,{alpha:0.85}); g.globalAlpha=1; } }
  // 道具增益倒计时（左侧）
  var bx=10, by=160; for(var bk2 in run.buf){ if(!(run.buf[bk2]>0)) continue; var bit=BUF_IT[bk2]; if(!bit) continue; icoDraw(g,'item:'+bit,bx+13,by+13,28); g.font='800 11px sans-serif'; g.textAlign='left'; g.lineWidth=3; g.strokeStyle='#000c'; var tx=Math.ceil(run.buf[bk2])+'秒'; g.strokeText(tx,bx+28,by+17); g.fillStyle='#fff'; g.fillText(tx,bx+28,by+17); by+=30; }
  // 拾取横幅
  if(itemBan){ var it=itemBan.it, ik=itemBan.t/1.8, ia=Math.min(1,ik*4,(1-ik)*10), isc=1+Math.max(0,ik-0.85)*1; g.save(); g.globalAlpha=ia; g.translate(W/2,hudY()+62); g.scale(isc*0.72,isc*0.72); g.textAlign='center';
    var bgr=g.createLinearGradient(-W/2,0,W/2,0); bgr.addColorStop(0,'rgba(0,0,0,0)'); bgr.addColorStop(0.5,'rgba(20,10,40,0.8)'); bgr.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=bgr; g.fillRect(-W/2,-30,W,58);
    icoDraw(g,'item:'+it.id,-W*0.36,0,48,{rot:Math.sin(t*6)*0.1}); g.font='800 11px sans-serif'; g.fillStyle=TIER_C[it.tier]; g.fillText('获得'+TIER_N[it.tier]+'道具',0,-14); g.font='900 22px sans-serif'; g.lineWidth=5; g.strokeStyle='#000'; g.strokeText(it.name,0,8); g.fillStyle='#fff'; g.fillText(it.name,0,8); g.font='700 11px sans-serif'; g.fillStyle='#e5e7eb'; g.fillText(it.desc,0,24); g.restore(); g.globalAlpha=1; }
}
var BUF_IT={yun:'jdy',dan:'jd',fan:'fp',yan:'hyjj',pen:'jbp',lei:'lgc',jing:'zyj',ping:'jp',bian:'bsk'};
function drawRuneCircles(g,t){ // 大技能/最终技能：脚下旋转法阵（法阵上写技能名）
  var bc=0; run.slots.forEach(function(s){ if(s.kind==='base'||bc>=2) return; bc++; var hs=toS(P.x,P.y), R=44+bc*16, fin=s.kind==='final';
    g.save(); g.translate(hs[0],hs[1]); g.scale(1,0.42); g.rotate(t*(bc%2?0.8:-0.6)); var col=fin?'rgba(255,190,150,0.28)':'rgba(255,215,120,0.26)'; g.strokeStyle=col; g.fillStyle=col; g.lineWidth=1.5;
    g.beginPath(); g.arc(0,0,R,0,6.283); g.stroke(); g.lineWidth=1; g.beginPath(); g.arc(0,0,R-11,0,6.283); g.stroke();
    g.beginPath(); for(var k=0;k<=6;k++){ var a=k*2*2.094+0.3; g.lineTo(Math.cos(a)*(R-11),Math.sin(a)*(R-11)); } g.stroke(); g.beginPath(); for(var k2=0;k2<=6;k2++){ var a2=k2*2*2.094+0.3+1.047; g.lineTo(Math.cos(a2)*(R-11),Math.sin(a2)*(R-11)); } g.stroke();
    g.font='900 10px serif'; g.textAlign='center'; var nm=s.name; for(var i=0;i<8;i++){ g.save(); g.rotate(i/8*6.283); g.fillText(nm[i%nm.length],0,-R+9); g.restore(); }
    g.restore(); });
}

// ---------- 主更新 ----------
var input={x:0,y:0,active:false,ox:0,oy:0}, keys={}, hurtFlash=0, comboPop=0, bannerT=0, banner=null;
function enemyAI(en,dt,dx,dy,d){
  var sp=en.spd*(en.slow>0?0.45:1), vx=dx/d, vy=dy/d, a=en.act||'';
  en.at-=dt;
  if(en.thief) return thiefAI(en,dt,dx,dy,d);
  if(en.boss) return bossAI(en,dt,dx,dy,d);
  var tr=typedAI(en,dt,dx,dy,d,vx,vy,sp); if(tr) return [tr[0]*tr[2],tr[1]*tr[2]];
  if(en.boss||en.elite){
    if(en.at<=0){ en.at=en.elite?2.2:2.6;
      if(/冲|扑|俯|翻身/.test(a)){ en.dash=0.6; en.sq=0.22; }
      if(/弹|火|烟|金光|吸|丝|雷|杵|藤|风|毒/.test(a)){ var nb=10+Math.min(14,run.stage); en.atk=0.35; for(var bi=0;bi<nb;bi++){var ba=bi/nb*6.283+run.t; ebul.push({x:en.x,y:en.y-20,vx:Math.cos(ba)*130,vy:Math.sin(ba)*130,t:4,r:6,dmg:en.dmg*0.6,c:/火/.test(a)?'#ff7a1a':(/丝/.test(a)?'#f1f5f9':(/毒/.test(a)?'#84cc16':'#c084fc'))});}}
      if(/分身|三变|九头/.test(a)){ var wl=waveList(); for(var si=0;si<6;si++) spawnEnemy(wl[si%wl.length],0,en.x+(Math.random()-0.5)*80,en.y+(Math.random()-0.5)*80);}
    }
    if(en.dash>0){en.dash-=dt; sp*=3.2;}
  } else {
    switch(a){
      case '冲撞': if(en.at<=0&&d<220){ en.at=2.5+Math.random(); en.dash=0.4; en.sq=0.2; } if(en.dash>0){en.dash-=dt; sp*=2.6;} break;
      case '扑击': case '跳跃': if(en.at<=0&&d<180){ en.at=1.8+Math.random(); en.dash=0.32; en.atk=0.32; } if(en.dash>0){en.dash-=dt; sp*=2.8;} else if(a==='跳跃') sp*=(Math.sin(en.ph*0.5)>0?1.4:0.25); break;
      case '游走': var wa=Math.sin(run.t*1.3+en.ph)*0.9; var c1=Math.cos(wa),s1=Math.sin(wa); var nx=vx*c1-vy*s1; vy=vx*s1+vy*c1; vx=nx; break;
      case '蛇行': var sw=Math.sin(run.t*4+en.ph)*0.8; vx+= -dy/d*sw; vy+= dx/d*sw; break;
      case '横行': var sg=Math.sin(run.t*0.8+en.ph)>0?1:-1; vx=vx*0.55-dy/d*0.8*sg; vy=vy*0.55+dx/d*0.8*sg; break;
      case '俯冲': if(en.at<=0&&d<260){ en.at=2.2; en.dash=0.45; } if(en.dash>0){en.dash-=dt; sp*=3;} break;
      case '缓行': sp*=0.7; break;
      case '喷火': case '吐丝减速': if(d<240){ sp*=0.15; if(en.at<=0&&ebul.length<EBUL_CAP){ en.at=2.6+Math.random(); en.atk=0.3; ebul.push({x:en.x,y:en.y-16,vx:vx*170,vy:vy*170,t:2.5,r:5,dmg:en.dmg*0.7,c:a==='喷火'?'#ff7a1a':'#f1f5f9',slow:a!=='喷火'}); } } break;
    }
  }
  return [vx*sp,vy*sp];
}
function update(dt){
  fxTick(dt);
  if(run.slowT>0){ run.slowT-=dt; dt*=0.3; }
  if(run.hitStop>0){ run.hitStop-=dt; dt*=0.08; }
  run.t+=dt; save.playSec+=dt;
  var mx=input.x,my=input.y;
  if(keys.a||keys.ArrowLeft)mx=-1; if(keys.d||keys.ArrowRight)mx=1; if(keys.w||keys.ArrowUp)my=-1; if(keys.s||keys.ArrowDown)my=1;
  var ml=Math.hypot(mx,my); if(ml>1){mx/=ml;my/=ml;}
  var yspd=run.buf.yun>0?1.7:1; P.vx=mx*P.spd*yspd*(P.slowT>0?0.6:1); P.vy=my*P.spd*yspd*(P.slowT>0?0.6:1); if(P.slowT>0)P.slowT-=dt; if(Math.abs(mx)>0.1) P.face=mx>0?1:-1;
  P.x+=P.vx*dt; P.y+=P.vy*dt;
  if(P.inv>0)P.inv-=dt; if(P.regen&&P.hp<P.hpMax){ var rg=Math.min(P.hpMax-P.hp,P.regen*dt); P.hp+=rg; healTxt(rg); }
  v4Tick(dt); updWarns(dt); updProps(dt); updPets(dt); if(!run.inAdv) updWeather(dt); flushHeal(dt);
  if(run._snapK!==run.stage+'_'+run.loop&&!run.inAdv&&state==='play'){ run._snapK=run.stage+'_'+run.loop; try{ saveActive(snap()); }catch(e){} }
  cam.x+=(P.x-cam.x)*Math.min(1,dt*10); cam.y+=(P.y-cam.y)*Math.min(1,dt*10);
  if(run.comboT>0){ run.comboT-=dt; if(run.comboT<=0) run.combo=0; }
  if(comboPop>0) comboPop-=dt; if(hurtFlash>0) hurtFlash-=dt; if(bannerT>0) bannerT-=dt;
  updateSpawns(dt);
  gridBuild();
  for(var i=0;i<run.slots.length;i++) if(run.slots[i].type!=='passive') castSkill(run.slots[i],dt);
  // 投射物
  for(var j=projs.length-1;j>=0;j--){var b=projs[j]; b.t-=dt; var dead=b.t<=0;
    if(b.kind==='boomer'){ var p=b.p; if(b.out){b.dist+=p.speed*dt; if(b.dist>=p.range) b.out=false;} else {b.dist-=p.speed*1.1*dt; if(b.dist<=0) dead=true;}
      b.ang+=dt*0.8; b.x=P.x+Math.cos(b.ang)*b.dist; b.y=P.y+Math.sin(b.ang)*b.dist; b.spin+=dt*15;
      var hs=query(b.x,b.y,b.r); for(var q=0;q<hs.length;q++){var e=hs[q]; if((b.hitT[e.hpMax+'_'+(e.x|0)]||0)>run.t) continue; if((e.hitT[b.uid]||0)>run.t) continue; e.hitT[b.uid]=run.t+0.25; hurt(e,b.dmg,b.p,Math.cos(b.ang)*40,Math.sin(b.ang)*40); if(Math.random()<0.5) hitFx(e.x,e.y-e.h*0.3,b.sg);} }
    else if(b.kind==='wave'){ b.x+=b.vx*dt; b.y+=b.vy*dt; var hs3=query(b.x,b.y,b.r); for(var q3=0;q3<hs3.length;q3++){var e3=hs3[q3]; if((e3.hitT[b.uid]||0)>run.t) continue; e3.hitT[b.uid]=run.t+10; if(Math.random()<0.35) hitFx(e3.x,e3.y-e3.h*0.3,b.sg); hurt(e3,b.dmg,b.p,Math.cos(b.ang)*(b.p.knock||200),Math.sin(b.ang)*(b.p.knock||200));} }
    else { b.x+=b.vx*dt; b.y+=b.vy*dt; var hs2=query(b.x,b.y,b.r);
      for(var q2=0;q2<hs2.length&&!dead;q2++){var e2=hs2[q2]; if(b.hit.indexOf(e2)>=0) continue; b.hit.push(e2); hurt(e2,b.dmg,b.p,b.vx*0.12,b.vy*0.12); if(Math.random()<0.5) spark(e2.x,e2.y,b.c,120,e2.h*0.5); if(Math.random()<0.6) hitFx(e2.x,e2.y-e2.h*0.3,b.sg); b.pierce--; if(b.pierce<=0) dead=true;} }
    if(dead){projs[j]=projs[projs.length-1]; projs.pop();}
  }
  for(var mi=mines.length-1;mi>=0;mi--){var m=mines[mi]; m.arm-=dt; m.t-=dt; var boom=false;
    if(m.arm<=0&&query(m.x,m.y,m.r*0.5).length) boom=true; if(m.t<=0) boom=true;
    if(boom){var hs4=query(m.x,m.y,m.r); for(var q4=0;q4<hs4.length;q4++) hurt(hs4[q4],m.dmg,m.p,(hs4[q4].x-m.x)*2,(hs4[q4].y-m.y)*2); fx.push({k:'ring',x:m.x,y:m.y,r:m.r,t:0.32,c:m.c,fxs:m.fx,sg:m.sg}); hitFx(m.x,m.y,m.sg); hitFx(m.x+12,m.y-8,m.sg); for(var pp=0;pp<10;pp++) spark(m.x,m.y,m.c,240,8); sfx('boom'); if(save.set.shake) run.shake=Math.max(run.shake,3); mines.splice(mi,1);} }
  for(var f=fx.length-1;f>=0;f--){var e4=fx[f]; if(e4.delay>0){e4.delay-=dt; continue;} e4.t-=dt;
    if(e4.k==='strike'&&!e4.done){e4.done=true; var hs5=query(e4.x,e4.y,e4.r); for(var q5=0;q5<hs5.length;q5++) hurt(hs5[q5],e4.dmg,e4.p,(hs5[q5].x-e4.x)*3,(hs5[q5].y-e4.y)*3); for(var pq=0;pq<8;pq++) spark(e4.x,e4.y,e4.c,220,4); hitFx(e4.x,e4.y,e4.sg); if(e4.sg&&e4.sg.t>=3&&e4.r>=200){ crack=crack||mkCrack(); } sfx(e4.fxs==='thunder'?'zap':'boom'); if(save.set.shake) run.shake=Math.max(run.shake,3);}
    if(e4.t<=0){fx.splice(f,1);} }
  // 妖怪
  for(var k=0;k<enemies.length;k++){var en=enemies[k]; if(!en.alive) continue;
    if(en.flash>0)en.flash-=dt; if(en.atk>0)en.atk-=dt;
    en.lean*=Math.pow(0.002,dt); en.sq*=Math.pow(0.004,dt);
    if(en.burn>0){en.burn-=dt; en._bt=(en._bt||0)+dt; if(en._bt>0.5){en._bt=0; en.hp-=4*(1+run.stage*0.3)*P.dmgMul*P.burnMul; if(Math.random()<0.4) spark(en.x,en.y,'#ff8a1a',40,en.h*0.6); if(en.hp<=0){killEnemy(en);continue;}}}
    if(en.fruit>0){ en.fruit-=dt; en.ph+=dt*8; var wa=en.ph*0.3+k; en.x+=Math.cos(wa)*25*dt+en.kx*dt; en.y+=Math.sin(wa)*25*dt+en.ky*dt; en.kx*=0.88; en.ky*=0.88; continue; }
    if(en.freeze>0){en.freeze-=dt; if(en.freeze<=0) en.zz=0; en.x+=en.kx*dt; en.y+=en.ky*dt; en.kx*=0.85; en.ky*=0.85; continue;}
    var dx=P.x-en.x, dy=P.y-en.y, d=Math.hypot(dx,dy)||1; if(en.slow>0)en.slow-=dt;
    var v=enemyAI(en,dt,dx,dy,d);
    en.x+=v[0]*dt+en.kx*dt; en.y+=v[1]*dt+en.ky*dt; en.kx*=0.88; en.ky*=0.88;
    en.ph+=dt*(5+Math.hypot(v[0],v[1])*0.05); if(Math.abs(v[0])>4) en.face=v[0]>0?1:-1; // v0.4.1 新立绘朝右
    if(en.dash>0) en.sq=Math.max(en.sq,0.15);
    if(en.boss&&en===run.bossAlive&&((run.t*20)|0)!==run._bbT){ run._bbT=(run.t*20)|0; $('bossfill').style.width=Math.max(0,en.hp/en.hpMax*100)+'%'; var bt=$('bosstxt'); if(bt) bt.textContent=fmtN(Math.max(0,en.hp))+' / '+fmtN(en.hpMax)+'（'+Math.max(0,Math.ceil(en.hp/en.hpMax*100))+'%）'; }
    if((k+((run.t*60)|0))%3===0){var cx=Math.floor(en.x/GRID),cy=Math.floor(en.y/GRID),cell=grid.get(gkey(cx,cy)); if(cell&&cell.length>1){for(var ci=0;ci<cell.length&&ci<6;ci++){var o=cell[ci]; if(o===en) continue; var ox=en.x-o.x,oy=en.y-o.y,od=ox*ox+oy*oy,rr=(en.r+o.r)*0.9; if(od<rr*rr&&od>0.01){var s2=(rr-Math.sqrt(od))*0.5/Math.sqrt(od); en.x+=ox*s2; en.y+=oy*s2;}}}}
    if(d<en.r+P.r+4&&!en.thief){ hurtPlayer(en.dmg); en.atk=0.25; }
    if(d>Math.max(W,H)*1.3&&!en.boss){var a=Math.random()*6.283, dd=Math.max(W,H)*0.6; en.x=P.x+Math.cos(a)*dd; en.y=P.y+Math.sin(a)*dd;}
  }
  for(var u=ebul.length-1;u>=0;u--){var eb=ebul[u]; eb.x+=eb.vx*dt; eb.y+=eb.vy*dt; eb.t-=dt; var ddx=eb.x-P.x,ddy=eb.y-P.y;
    if(ddx*ddx+ddy*ddy<(eb.r+P.r)*(eb.r+P.r)){hurtPlayer(eb.dmg); if(eb.slow) P.slowT=1.2; eb.t=0;} if(eb.t<=0){ebul[u]=ebul[ebul.length-1]; ebul.pop();}}
  // 尸体倒地 → 碎裂
  for(var ci2=corpses.length-1;ci2>=0;ci2--){var co=corpses[ci2]; co.t+=dt; if(co.t>=co.d){ var n=co.boss?40:(parts.length>Q.parts*0.7?3:7); for(var pz=0;pz<n;pz++) spark(co.x,co.y,Math.random()<0.3?'#fff':co.col,co.boss?320:170,co.h*0.3); corpses[ci2]=corpses[corpses.length-1]; corpses.pop(); }}
  for(var ri=rings.length-1;ri>=0;ri--){ rings[ri].t-=dt; if(rings[ri].t<=0){rings[ri]=rings[rings.length-1]; rings.pop();} }
  var pr=P.pick*(run.buf.fan>0?3:1), pr2=pr*pr;
  for(var g=gems.length-1;g>=0;g--){var gm=gems[g], gx=P.x-gm.x, gy=P.y-gm.y, gd=gx*gx+gy*gy;
    if(gd<pr2) gm.mag=true; gm.age+=dt; if(gm.age>12) gm.mag=true;
    if(gm.mag){var l=Math.sqrt(gd)||1, spd=Math.max(300,620-l); gm.x+=gx/l*spd*dt; gm.y+=gy/l*spd*dt;
      if(l<P.r+11){ addXp(gm.v); gems[g]=gems[gems.length-1]; gems.pop(); sfx('gem',run.combo); }}}
  updItems(dt);
  for(var pi=parts.length-1;pi>=0;pi--){var pt=parts[pi]; pt.t-=dt; pt.x+=pt.vx*dt; pt.y+=pt.vy*dt; pt.z+=pt.vz*dt; pt.vz-=600*dt; if(pt.z<0){pt.z=0; pt.vz*=-0.4;} pt.vx*=0.94; pt.vy*=0.94; if(pt.t<=0){parts[pi]=parts[parts.length-1]; parts.pop();}}
  for(var ti=texts.length-1;ti>=0;ti--){var tx=texts[ti]; tx.t-=dt; tx.y-=36*dt; if(tx.pop>0) tx.pop-=dt; if(tx.t<=0){texts[ti]=texts[texts.length-1]; texts.pop();}}
  if(run.shake>0) run.shake=Math.max(0,run.shake-dt*30);
}
function addXp(v){
  P.xp+=v*P.xpMul; run.xpTot=(run.xpTot||0)+v*P.xpMul;
  while(P.xp>=P.xpNext){P.xp-=P.xpNext; P.lvl++; P.xpNext=xpNeed(P.lvl); run.pendingLv++;}
}

// ---------- 渲染 ----------
var groundPat=null, GROUND_DESAT=0.55, GROUND_DARK='rgb(158,156,166)'; // v0.4.2.3 地面：降饱和+压暗（弹壳特攻队式暗底）
function toS(x,y){return [x-cam.x+W/2+shX, y-cam.y+H/2+shY];}
var shX=0,shY=0;
function drawBg(){
  var g=bctx; g.setTransform(DPR,0,0,DPR,0,0);
  var gk=groundTheme(); if(gk!==groundKey){ groundKey=gk; groundPat=null; groundImg=GROUND[gk]||GROUND.forest; }
  // 按设备像素预放大地砖再平铺，避免缩放取样在砖缝处出现亮线
  if(!groundPat&&groundImg&&groundImg.width){ var TSd=Math.round(groundTS*DPR), gc=document.createElement('canvas'); gc.width=gc.height=TSd; var gx=gc.getContext('2d'); gx.drawImage(groundImg,0,0,TSd,TSd); gx.globalCompositeOperation='saturation'; gx.globalAlpha=GROUND_DESAT; gx.fillStyle='#808080'; gx.fillRect(0,0,TSd,TSd); gx.globalAlpha=1; gx.globalCompositeOperation='multiply'; gx.fillStyle=GROUND_DARK; gx.fillRect(0,0,TSd,TSd); gx.globalCompositeOperation='source-over'; groundPat=g.createPattern(gc,'repeat'); groundBase=gx.getImageData(TSd>>1,TSd>>1,1,1).data; }
  var TSd2=Math.round(groundTS*DPR), ox=Math.round((W/2-cam.x+shX)*DPR), oy=Math.round((H/2-cam.y+shY)*DPR);
  var MZ=run?1:MS.z; g.setTransform(MZ,0,0,MZ,W*DPR/2*(1-MZ),H*DPR/2*(1-MZ)); ox=Math.round((W/2-cam.x)*DPR); oy=Math.round((H/2-cam.y)*DPR); if(run){ ox=Math.round((W/2-cam.x+shX)*DPR); oy=Math.round((H/2-cam.y+shY)*DPR); }
  g.fillStyle=groundBase?'rgb('+groundBase[0]+','+groundBase[1]+','+groundBase[2]+')':'#24301f'; g.fillRect(0,0,W*DPR,H*DPR);
  g.translate(((ox%TSd2)+TSd2)%TSd2-TSd2,((oy%TSd2)+TSd2)%TSd2-TSd2); g.fillStyle=groundPat||'#24301f'; g.fillRect(0,0,W*DPR+TSd2*2,H*DPR+TSd2*2); g.setTransform(DPR,0,0,DPR,0,0);
  if(run){ var tn=STAGE_TINT[(run.stage+run.loop)%STAGE_TINT.length]; if(run.inAdv) tn='rgba(120,0,90,0.16)'; g.fillStyle=tn; g.fillRect(0,0,W,H); }
  // 暗角
  if(!vign){ vign=g.createRadialGradient(W/2,H/2,Math.min(W,H)*0.35,W/2,H/2,Math.max(W,H)*0.75); vign.addColorStop(0,'rgba(0,0,0,0)'); vign.addColorStop(1,'rgba(0,0,0,0.5)'); }
  if(!run){ msDrawBg(g); g.fillStyle=vign; g.fillRect(0,0,W,H); return; }
  var t=run.t;
  // 光环（贴地）
  run.slots.forEach(function(s){ if(s.type!=='aura') return; var r=s.p.radius, sp=toS(P.x,P.y);
    g.save(); g.translate(sp[0],sp[1]); g.scale(1,1);
    var gr=g.createRadialGradient(0,0,r*0.2,0,0,r); gr.addColorStop(0,'rgba(0,0,0,0)'); gr.addColorStop(0.85,s.color+'00'); gr.addColorStop(1,s.color+'26'); g.fillStyle=gr; g.beginPath(); g.arc(0,0,r,0,7); g.fill();
    g.strokeStyle=s.color; g.lineWidth=1.2; g.globalAlpha=0.35;
    if(s.fx==='fire'){ for(var i=0;i<18;i++){var a=i/18*6.283+t*1.5, fl=8+Math.sin(t*12+i*2)*5; g.beginPath(); g.moveTo(Math.cos(a)*r,Math.sin(a)*r); g.lineTo(Math.cos(a)*(r-fl),Math.sin(a)*(r-fl)); g.stroke();} }
    else if(s.fx==='light'||s.fx==='gold'){ g.rotate(t*0.6); for(var j=0;j<12;j++){ g.rotate(0.5236); g.beginPath(); g.moveTo(r*0.3,0); g.lineTo(r,0); g.stroke(); } }
    else if(s.fx==='poison'){ for(var k=0;k<8;k++){var a2=k/8*6.283+t*0.4; g.beginPath(); g.arc(Math.cos(a2)*r*0.7,Math.sin(a2)*r*0.7,r*0.18+Math.sin(t*3+k)*4,0,7); g.stroke();} }
    else if(s.fx==='talisman'||s.fx==='lotus'){ g.rotate(-t*0.8); g.beginPath(); for(var m=0;m<=8;m++){var a3=m/8*6.283; g.lineTo(Math.cos(a3)*r*0.92,Math.sin(a3)*r*0.92);} g.stroke(); g.rotate(t*1.6); g.beginPath(); for(var m2=0;m2<=8;m2++){var a4=m2/8*6.283+0.39; g.lineTo(Math.cos(a4)*r*0.7,Math.sin(a4)*r*0.7);} g.stroke(); }
    else { g.setLineDash([10,8]); g.lineDashOffset=-t*40; g.beginPath(); g.arc(0,0,r*0.95,0,7); g.stroke(); g.setLineDash([]); }
    g.restore(); g.globalAlpha=1;
  });
  // 地雷
  for(var i2=0;i2<mines.length;i2++){var mn=mines[i2], ms=toS(mn.x,mn.y); var sp2=fxSpr(mn.fx,mn.c,9); g.globalAlpha=0.6+0.4*Math.sin(t*8+i2); g.drawImage(sp2.c,ms[0]-sp2.s/2,ms[1]-sp2.s/2,sp2.s,sp2.s); g.globalAlpha=1; g.strokeStyle=mn.c+'66'; g.beginPath(); g.arc(ms[0],ms[1],mn.r*0.5,0,7); g.stroke(); }
  // 经验球（闪光）
  var gks=['ui:经验绿','ui:经验蓝','ui:经验紫','ui:经验金'], gsz=[10,12,14,17], gsprs=gks.map(function(k,i){return icoSpr(k,gsz[i]);});
  for(var gi=0;gi<gems.length;gi++){var gm=gems[gi], gs=toS(gm.x,gm.y); if(gs[0]<-20||gs[0]>W+20||gs[1]<-20||gs[1]>H+20) continue; var lv=gm.v>=10?3:(gm.v>=5?2:(gm.v>=2?1:0)); var sp3=gsprs[lv]; var bob=Math.sin(t*6+gi)*2; if(sp3){ g.globalAlpha=0.7; g.drawImage(sp3.c,gs[0]-sp3.w/2,gs[1]-sp3.h/2+bob-5,sp3.w,sp3.h); g.globalAlpha=1; } }
  drawProps(g,t); drawWarns(g,t); drawHeroFoot(g,t);
  // 影子
  if(Q.shadows){ g.fillStyle='rgba(0,0,0,0.28)'; g.beginPath();
    for(var ei=0;ei<enemies.length;ei++){var e=enemies[ei]; if(!e.alive) continue; var es=toS(e.x,e.y); if(es[0]<-60||es[0]>W+60||es[1]<-40||es[1]>H+120) continue; var rw=e.h*0.32; g.moveTo(es[0]+rw,es[1]); g.ellipse(es[0],es[1],rw,rw*0.38,0,0,6.283);}
    var hs=toS(P.x,P.y); g.moveTo(hs[0]+22,hs[1]); g.ellipse(hs[0],hs[1],22,8.5,0,0,6.283); g.fill(); }
  bossAura(g,t); heroRing(g,t); drawRuneCircles(g,t);
  // 冲击波圈（贴地）
  for(var ri=0;ri<rings.length;ri++){var rg=rings[ri], rs=toS(rg.x,rg.y), k2=1-rg.t/(rg.big?0.4:0.22); g.strokeStyle=rg.c; g.globalAlpha=Math.max(0,1-k2)*(rg.big?0.35:0.3); g.lineWidth=rg.big?2.5*(1-k2)+0.8:1.5; g.beginPath(); g.ellipse(rs[0],rs[1]+(rg.big?0:0),rg.r*(0.2+k2),rg.r*(0.2+k2)*(rg.big?0.75:1),0,0,6.283); g.stroke(); }
  g.globalAlpha=1;
  if(!use3D) draw2DActors(g);
  g.fillStyle=vign; g.fillRect(0,0,W,H);
}
var vign=null;
function bossAura(g,t){ // v0.4.1 首领/精英脚下暗红煞气圈：更大更有压迫感
  for(var i=0;i<enemies.length;i++){ var e=enemies[i]; if(!e.alive||!(e.boss||e.elite)) continue; var s=toS(e.x,e.y); if(s[0]<-150||s[0]>W+150||s[1]<-60||s[1]>H+200) continue;
    var R=e.boss?e.r*1.7:e.r*1.3, pu=0.5+0.5*Math.sin(t*3+i); g.save(); g.translate(s[0],s[1]); g.scale(1,0.38);
    var gr=g.createRadialGradient(0,0,R*0.2,0,0,R); gr.addColorStop(0,'rgba(0,0,0,0.6)'); gr.addColorStop(0.6,'rgba(0,0,0,0.3)'); gr.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=gr; g.beginPath(); g.arc(0,0,R,0,6.283); g.fill();
    if(e.boss){ g.strokeStyle='rgba(255,90,80,'+(0.18+0.1*pu)+')'; g.lineWidth=1.5; g.setLineDash([10,8]); g.lineDashOffset=t*25; g.beginPath(); g.arc(0,0,R*0.82,0,6.283); g.stroke(); g.setLineDash([]); }
    g.restore(); } }
function heroRing(g,t){ // 主角脚下金色光圈：一眼找到自己
  var hs=toS(P.x,P.y), pu=0.5+0.5*Math.sin(t*4), rx=22+pu*2.5, ry=rx*0.42;
  g.save(); g.translate(hs[0],hs[1]);
  var gr=g.createRadialGradient(0,0,4,0,0,rx); gr.addColorStop(0,'rgba(255,214,90,0.0)'); gr.addColorStop(0.6,'rgba(255,214,90,0.18)'); gr.addColorStop(1,'rgba(255,214,90,0.45)');
  g.scale(1,ry/rx); g.fillStyle=gr; g.beginPath(); g.arc(0,0,rx,0,6.283); g.fill();
  g.lineWidth=3; g.strokeStyle='rgba(255,220,100,'+(0.75+0.25*pu)+')'; g.beginPath(); g.arc(0,0,rx,0,6.283); g.stroke();
    g.restore();
}
function eKey(e){ return (e.atk>0||e.wind>0||e.dash>0||e.comboT>0&&e.combo>0)&&META[e.spr+'#a']?e.spr+'#a':e.spr; } // v0.4.1 攻击帧
function draw2DActors(g){ // WebGL 不可用时的兜底：直接画立绘
  var list=[]; for(var i=0;i<enemies.length;i++){var e=enemies[i]; if(e.alive) list.push(e);} 
  corpses.forEach(function(c){list.push({corpse:c,y:c.y,x:c.x});});
  list.sort(function(a,b){return a.y-b.y;});
  for(var j=0;j<list.length;j++){var o=list[j], s=toS(o.x,o.y); if(s[0]<-80||s[0]>W+80||s[1]<-20||s[1]>H+140) continue;
    if(o.corpse){ var c=o.corpse; g.save(); g.translate(s[0],s[1]); g.rotate(c.dir*1.3*Math.min(1,c.t/c.d*1.5)); spr2d(g,c.spr,0,0,c.h,c.face,1-c.t/c.d*0.6); g.restore(); }
    else { var sq=o.sq; g.save(); g.translate(s[0],s[1]-Math.abs(Math.sin(o.ph))*3); g.rotate(o.lean); g.scale(1+sq,1-sq); var ok2=eKey(o); spr2d(g,ok2,0,0,o.h,o.face,1); if(o.flash>0){ g.globalCompositeOperation='lighter'; spr2d(g,ok2,0,0,o.h,o.face,0.18); g.globalCompositeOperation='source-over'; } g.restore(); }
  }
}
function draw3D(){
  if(!use3D) return;
  R3.begin();
  for(var i=0;i<enemies.length;i++){var e=enemies[i]; if(!e.alive) continue; var dx=e.x-cam.x, dy=e.y-cam.y; if(dx<-W*0.6-60||dx>W*0.6+60||dy<-H*0.6-20||dy>H*0.6+140) continue;
    var lunge=e.atk>0?(P.x<e.x?-1:1)*0.25*Math.sin(e.atk/0.32*3.14):0;
    var brz=e.boss?Math.sin(run.t*2.4+i):0; // 首领待机呼吸 + 轻微摇晃，不再像平面贴纸
    R3.mon(e.x,e.y,eKey(e),e.h*(e.fruit>0?0.55:1)*(1+brz*0.02),e.ph,e.lean-lunge*0+ (e.atk>0?(P.x<e.x?0.22:-0.22):0)+(e.boss?Math.sin(run.t*1.6)*0.035:0),e.sq+(e.boss?brz*0.012:0),e.freeze>0?0:1,e.face,Math.max(0,e.flash*3.5,e.shield>0?0.14:0),e.freeze>0&&!e.zz?1:0,1);}
  for(var c=0;c<corpses.length;c++){var co=corpses[c], k=Math.min(1,co.t/co.d*1.6); R3.mon(co.x,co.y,co.spr,co.h*(1-0.15*k),0,-co.dir*1.45*k,-0.1*k,0,co.face,k*0.25,0,1);}
  R3.render(cam.x,cam.y,shX,shY);
}
function drawTop(){
  var g0=ctx; g0.setTransform(DPR,0,0,DPR,0,0); g0.clearRect(0,0,W,H);
  if(!run){ msDrawTop(g0); return; }
  var g=(window.NO_FXL||Q.level===0)?g0:fxLayer(); // 最低画质直接画（省一次合成）； v0.4.2.3：所有技能特效先画到特效层，再整体降透明度、主角周围挖淡后合成，主角永远画在最上面
  var t=run.t, HH=HERO_H;
  // 环绕物
  run.slots.forEach(function(s){ if(s.type!=='orbit') return; var n=Math.round(s.p.count), sp=fxSpr(s.fx,s.color,s.p.size*0.75);
    for(var m=0;m<n;m++){var a=s.ang+m/n*6.283, o=toS(P.x+Math.cos(a)*s.p.radius,P.y+Math.sin(a)*s.p.radius-18); g.save(); g.translate(o[0],o[1]); g.rotate(s.fx==='staff'?a+Math.PI/2:a*3); g.drawImage(sp.c,-sp.s/2,-sp.s/2,sp.s,sp.s); g.restore();}
    if(n>0){ g.strokeStyle=s.color+'33'; g.lineWidth=s.p.size*0.8; var c0=toS(P.x,P.y-18); g.beginPath(); g.arc(c0[0],c0[1],s.p.radius,s.ang-0.6,s.ang); g.stroke(); }
  });
  drawAuraFx(g,t); drawFxUnder(g,t);
  // 召唤物
  run.slots.forEach(function(s){ if(s.type!=='summon'||!s.minis) return; for(var i=0;i<s.minis.length;i++){var mm=s.minis[i]; if(mm.x===undefined) continue; var o=toS(mm.x,mm.y);
    if(s.id==='hmfs'){ // 小猴分身：金光描边 + 残影 + 出手冒烟
      g.globalCompositeOperation='lighter'; var hg=glowSpr('#ffd166',22); g.globalAlpha=0.55+0.25*Math.sin(t*6+i); g.drawImage(hg.c,o[0]-hg.s/2,o[1]-26-hg.s/2,hg.s,hg.s);
      if(Q.level>=1){ var want2=s.minis.length, mr=66; for(var gk=1;gk<=3;gk++){ var ga=mm.a+i*6.283/want2-gk*0.22, go=toS(P.x+Math.cos(ga)*mr,P.y+Math.sin(ga)*mr); spr2d(g,HD.spr,go[0],go[1],44,P.face,0.22*(1-gk/4)); } }
      if(mm.puff>0){ var pg=glowSpr('#ffffff',26); g.globalAlpha=mm.puff*2; g.drawImage(pg.c,o[0]-pg.s/2,o[1]-24-pg.s/2,pg.s,pg.s); }
      g.globalCompositeOperation='source-over'; g.globalAlpha=1;
      spr2d(g,HD.spr,o[0],o[1]+Math.sin(t*8+i)*2,46,P.face,0.95); }
    else { var sp=fxSpr(s.fx,s.color,10); g.drawImage(sp.c,o[0]-sp.s/2,o[1]-26-sp.s/2+Math.sin(t*6+i)*3,sp.s,sp.s); } } });
  drawPets(g0,t);
  // 投射物
  for(var j=0;j<projs.length;j++){var b=projs[j], o2=toS(b.x,b.y-(b.kind==='wave'?10:6)); if(o2[0]<-60||o2[0]>W+60||o2[1]<-60||o2[1]>H+60) continue;
    if(b.kind==='wave'){ g.save(); g.translate(o2[0],o2[1]); g.rotate(b.ang); var w=b.r; var gr=g.createLinearGradient(-20,0,14,0); gr.addColorStop(0,'rgba(255,255,255,0)'); gr.addColorStop(1,b.c); g.fillStyle=gr; g.globalAlpha=Math.min(0.3,b.t*0.8);
      g.beginPath(); g.moveTo(14,-w); g.quadraticCurveTo(34,0,14,w); g.lineTo(-10,w*0.8); g.quadraticCurveTo(6,0,-10,-w*0.8); g.closePath(); g.fill();
      if(b.fx==='wind'||b.fx==='water'){ g.strokeStyle='#ffffff55'; g.lineWidth=1.2; for(var wl=-1;wl<=1;wl++){g.beginPath(); g.arc(4,wl*w*0.5,w*0.25,-1.5+t*8,1.5+t*8); g.stroke();} }
      g.restore(); g.globalAlpha=1; continue; }
    if(b.kind==='horse'){ g.save(); g.translate(o2[0],o2[1]-10); g.scale(b.vx<0?-1:1,1); var hgl=glowSpr('#ffd166',30); g.globalCompositeOperation='lighter'; g.drawImage(hgl.c,-hgl.s/2,-hgl.s/2,hgl.s,hgl.s); g.globalCompositeOperation='source-over'; icoDraw(g,b.white?'prop:白马':'prop:赤兔',0,0,62,{flip:-1}); g.restore(); continue; }
    var sp2=fxSpr(b.fx,b.c,b.r); g.save(); g.translate(o2[0],o2[1]);
    if(b.kind==='boomer') g.rotate(b.spin); else if(b.fx==='lotus'||b.fx==='gold'||b.fx==='light'||b.fx==='rock') g.rotate(t*8+j); else g.rotate(Math.atan2(b.vy,b.vx));
    g.drawImage(sp2.c,-sp2.s/2,-sp2.s/2,sp2.s,sp2.s); g.restore();
  }
  // 天降 / 爆炸 / 连锁
  g.globalCompositeOperation='lighter';
  var fxDrawn=0, fxCap=Q.level>=2?28:(Q.level===1?16:8);
  for(var f=0;f<fx.length;f++){var e=fx[f]; if(!e.delay&&++fxDrawn>fxCap) continue; if(e.delay>0) { if(e.k==='strike'){ var pw=toS(e.x,e.y); g.strokeStyle=e.c+'44'; g.lineWidth=1; g.beginPath(); g.ellipse(pw[0],pw[1],e.r*0.9,e.r*0.5,0,0,6.283); g.stroke(); } continue; }
    if(e.k==='strike'){ var k=1-e.t/0.42, sp4=toS(e.x,e.y); g.globalAlpha=Math.max(0,1-k);
      g.globalAlpha*=0.55; if(e.fxs==='thunder'){ g.strokeStyle='#e8f4ff'; g.lineWidth=1.6*(1-k)+0.6; g.beginPath(); var yy=sp4[1]-150; g.moveTo(sp4[0]+(Math.random()-0.5)*20,yy); for(var z=1;z<=6;z++){g.lineTo(sp4[0]+(Math.random()-0.5)*18*(1-z/6),yy+(sp4[1]-yy)*z/6);} g.stroke(); }
      else if(e.fxs==='light'||e.fxs==='gold'||e.fxs==='lotus'){ var gl=g.createLinearGradient(0,sp4[1]-170,0,sp4[1]); gl.addColorStop(0,'rgba(255,255,255,0)'); gl.addColorStop(1,e.c); g.fillStyle=gl; var pwid=Math.min(26,e.r*0.25)*(1-k); g.fillRect(sp4[0]-pwid/2,sp4[1]-170,pwid,170); }
      else if(e.fxs==='rock'||e.fxs==='staff'||e.fxs==='sword'){ if(k<0.3){ var rsp=fxSpr(e.fxs,e.c,e.r*0.45); g.drawImage(rsp.c,sp4[0]-rsp.s/2,sp4[1]-rsp.s/2-(0.3-k)*300,rsp.s,rsp.s);} }
      g.fillStyle=e.c; g.beginPath(); g.ellipse(sp4[0],sp4[1],e.r*(0.4+k*0.6),e.r*(0.4+k*0.6)*0.6,0,0,6.283); g.globalAlpha*=0.25; g.fill();
      g.globalAlpha=Math.max(0,1-k)*0.3; g.strokeStyle='#fff'; g.lineWidth=1.2; g.beginPath(); g.ellipse(sp4[0],sp4[1],e.r*(0.3+k),e.r*(0.3+k)*0.6,0,0,6.283); g.stroke(); g.globalAlpha=1; }
    else if(e.k==='ring'){ var k2=1-e.t/0.32, rs=toS(e.x,e.y); g.globalAlpha=1-k2; g.globalAlpha=(1-k2)*0.35; var rsg=glowSpr(e.c,e.r*(0.5+k2*0.5)); g.drawImage(rsg.c,rs[0]-rsg.s/2,rs[1]-rsg.s/2*0.7,rsg.s,rsg.s*0.7); g.globalAlpha=1; }
    else if(e.k==='chain'){ g.strokeStyle=e.c; g.lineWidth=1.8; g.globalAlpha=e.t/0.2*0.7; g.beginPath(); for(var pi=0;pi<e.pts.length;pi++){var cp=toS(e.pts[pi][0],e.pts[pi][1]); if(pi===0) g.moveTo(cp[0],cp[1]); else { var pp=toS(e.pts[pi-1][0],e.pts[pi-1][1]); var mx=(pp[0]+cp[0])/2+(Math.random()-0.5)*16, my=(pp[1]+cp[1])/2+(Math.random()-0.5)*16; g.lineTo(mx,my); g.lineTo(cp[0],cp[1]); } } g.stroke(); g.strokeStyle='#fff'; g.lineWidth=1; g.stroke(); g.globalAlpha=1; }
  }
  // 粒子（碎片）
  for(var q=0;q<parts.length;q++){var pt=parts[q], o4=toS(pt.x,pt.y-pt.z); g.globalAlpha=Math.min(0.7,pt.t*3); g.fillStyle=pt.c; g.fillRect(o4[0]-pt.r/2,o4[1]-pt.r/2,pt.r,pt.r);}
  g.globalAlpha=1; g.globalCompositeOperation='source-over';
  drawFxOver(g,t,HH); drawBooms(g); if(g!==g0) fxComposite(g,g0); g=g0;
  // 敌弹（危险提示：不淡化，统一红色系，带深色描边）
  for(var u=0;u<ebul.length;u++){var eb=ebul[u], o3=toS(eb.x,eb.y); if(o3[0]<-30||o3[0]>W+30||o3[1]<-30||o3[1]>H+30) continue; var er=Math.max(2.5,Math.min(7,eb.r*0.55)); g.beginPath(); g.arc(o3[0],o3[1],er+1.2,0,6.283); g.fillStyle='rgba(40,0,0,0.7)'; g.fill(); g.beginPath(); g.arc(o3[0],o3[1],er,0,6.283); g.fillStyle='#ff5a4a'; g.fill(); g.beginPath(); g.arc(o3[0]-er*0.3,o3[1]-er*0.3,er*0.35,0,6.283); g.fillStyle='#ffd0c8'; g.fill();}
  drawHeroTop(g,t); drawFxHud(g,t,HH); drawV4Top(g,t); drawAdvBeacon(g,t); drawWeather(g,t);
  // 首领伤害：每秒合并一个小数字，放在首领身侧（不压头顶）
  if(run.bossAlive&&run.bossAlive.dmgAcc>0&&run.t-(run.bossAlive.dmgT||0)>=1){ var bq=run.bossAlive; bq.dmgT=run.t; if(texts.length<Q.texts+1) texts.push({x:bq.x+(bq.r||40)+26,y:bq.y-bq.h*0.35,v:fmtN(bq.dmgAcc),t:0.9,c:'#fde68a',s:12,pop:0}); bq.dmgAcc=0; }
  // 飘字
  g.textAlign='center'; g.lineWidth=2.5; g.strokeStyle='#000c';
  for(var ti=0;ti<texts.length;ti++){var tx=texts[ti], o5=toS(tx.x,tx.y); var sc=1+(tx.pop>0?tx.pop*3:0); g.font='800 '+Math.round(tx.s*sc)+'px sans-serif'; g.globalAlpha=Math.min(0.95,tx.t*3); g.strokeText(tx.v,o5[0],o5[1]); g.fillStyle=tx.c; g.fillText(tx.v,o5[0],o5[1]);}
  g.globalAlpha=1;
  // 首领名字
  if(run.bossAlive){var bo=run.bossAlive, ob=toS(bo.x,bo.y-bo.h-6); if(ob[1]<hudY()+14) ob[1]=hudY()+14; g.font='800 11px sans-serif'; var bnm=bo.def.name+'  '+Math.max(0,Math.ceil(bo.hp/bo.hpMax*100))+'%'; g.strokeText(bnm,ob[0],ob[1]); g.fillStyle='#fca5a5'; g.fillText(bnm,ob[0],ob[1]);}
  // 连斩
  if(run.combo>=30){ g.save(); g.globalAlpha=0.6; g.textAlign='right'; g.font='800 11px sans-serif'; g.lineWidth=2.5; g.strokeStyle='rgba(0,0,0,0.8)'; var ct='连斩 '+fmtN(run.combo); var cy=hudY()+70; g.strokeText(ct,W-10,cy); g.fillStyle='#e8dcc0'; g.fillText(ct,W-10,cy); g.restore(); g.globalAlpha=1; } // v0.4.2.4：连斩缩成右上角小灰字（原来右侧中间17号大字，后期能到二十多万）
  // 大招横幅
  if(bannerT>0&&banner){ var k3=bannerT/1.6, a3=Math.min(1,(1-k3)*6,k3*4); g.globalAlpha=a3*0.95;
    var by=hudY()+26; var gb=g.createLinearGradient(0,by-22,0,by+22); gb.addColorStop(0,'rgba(0,0,0,0)'); gb.addColorStop(0.5,banner.red?'rgba(120,10,10,0.85)':'rgba(90,50,0,0.85)'); gb.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=gb; g.fillRect(0,by-22,W,44);
    g.textAlign='center'; g.font='800 10px sans-serif'; g.fillStyle='#fde68a'; g.fillText(banner.a,W/2,by-8); var sc3=1+Math.max(0,(k3-0.85))*0.8; g.font='900 '+Math.round(17*sc3)+'px sans-serif'; g.lineWidth=3.5; g.strokeText(banner.b,W/2,by+12); g.fillStyle='#fff'; g.fillText(banner.b,W/2,by+12); g.globalAlpha=1; }
  drawGuides(g,t); // v0.4.1.3 引导箭头最上层（压在横幅之上）
  if(hurtFlash>0){ g.fillStyle='rgba(220,30,30,'+(hurtFlash*0.9)+')'; g.fillRect(0,0,W,3); g.fillRect(0,H-3,W,3); g.fillRect(0,0,3,H); g.fillRect(W-3,0,3,H); } // 受伤只在屏幕边缘细红线+主角身上提示
}
var bannerCD={};
var fxC=null, fxG=null;
var FXS=1; // 特效层按 1 倍分辨率画（特效都是柔光，省 3/4 像素）
function fxLayer(){ var c=ctx.canvas, fw=Math.round(W*FXS), fh=Math.round(H*FXS); if(!fxC){ fxC=document.createElement('canvas'); fxG=fxC.getContext('2d'); } if(fxC.width!==fw||fxC.height!==fh){ fxC.width=fw; fxC.height=fh; } fxG.setTransform(FXS,0,0,FXS,0,0); fxG.globalAlpha=1; fxG.globalCompositeOperation='source-over'; fxG.clearRect(0,0,W,H); return fxG; }
function fxComposite(g,g0){ // 主角周围半径约 90 内的特效自动淡化，然后整层 80% 透明度合成
  var hs=toS(P.x,P.y-HERO_H*0.45), rr=92; g.save(); g.setTransform(FXS,0,0,FXS,0,0); g.globalAlpha=1; g.globalCompositeOperation='destination-out';
  var hg=g.createRadialGradient(hs[0],hs[1],0,hs[0],hs[1],rr); hg.addColorStop(0,'rgba(0,0,0,0.85)'); hg.addColorStop(0.5,'rgba(0,0,0,0.6)'); hg.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=hg; g.fillRect(hs[0]-rr,hs[1]-rr,rr*2,rr*2); g.restore();
  g0.save(); g0.setTransform(1,0,0,1,0,0); g0.globalAlpha=FX_ALPHA; g0.drawImage(fxC,0,0,g0.canvas.width,g0.canvas.height); g0.restore(); }
var FX_ALPHA=0.8;
function drawHeroTop(g,t){ // 主角：脚下亮圈 + 深色描边，画在所有特效之上
  var hs=toS(P.x,P.y); g.save(); g.translate(hs[0],hs[1]); g.scale(1,0.42);
  g.lineWidth=6; g.strokeStyle='rgba(0,0,0,0.45)'; g.beginPath(); g.arc(0,0,25,0,6.283); g.stroke();
  g.lineWidth=2.5; g.strokeStyle='rgba(255,238,170,'+(0.85+0.15*Math.sin(t*4))+')'; g.beginPath(); g.arc(0,0,25,0,6.283); g.stroke(); g.restore();
  if(window.NO_HOUT||Q.level===0){ drawHero(g,t); return; }
  // 描边：主角先画到小画布，再用 8 方向偏移的暗色剪影垫底（比阴影模糊省得多）
  var HW=260, HHt=290, ax=130, ay=205, d=Math.round(DPR*100)/100;
  if(!heroC){ heroC=document.createElement('canvas'); heroG=heroC.getContext('2d'); heroO=document.createElement('canvas'); heroOG=heroO.getContext('2d'); }
  if(heroC.width!==Math.round(HW*d)){ heroC.width=heroO.width=Math.round(HW*d); heroC.height=heroO.height=Math.round(HHt*d); }
  heroG.setTransform(1,0,0,1,0,0); heroG.clearRect(0,0,heroC.width,heroC.height); heroG.setTransform(d,0,0,d,(ax-hs[0])*d,(ay-hs[1])*d); drawHero(heroG,t);
  heroOG.setTransform(1,0,0,1,0,0); heroOG.globalCompositeOperation='source-over'; heroOG.clearRect(0,0,heroO.width,heroO.height); var o=Math.max(1,Math.round(1.6*d));
  heroOG.drawImage(heroC,o,0); heroOG.drawImage(heroC,-o,0); heroOG.drawImage(heroC,0,o); heroOG.drawImage(heroC,0,-o);
  heroOG.globalCompositeOperation='source-in'; heroOG.fillStyle='rgba(10,8,18,0.92)'; heroOG.fillRect(0,0,heroO.width,heroO.height); heroOG.globalCompositeOperation='source-over';
  g.save(); g.setTransform(1,0,0,1,0,0); var px=Math.round((hs[0]-ax)*d), py=Math.round((hs[1]-ay)*d); g.drawImage(heroO,px,py); g.drawImage(heroC,px,py); g.restore(); }
var heroC=null, heroG=null, heroO=null, heroOG=null;
function bigBanner(a,b,red){ var now=performance.now(), key=String(b).replace(/[0-9]+/g,''); if(bannerCD[key]&&now-bannerCD[key]<12000&&!/伏诛|已除/.test(b)) return; bannerCD[key]=now; banner={a:a,b:b,red:red,flash:false}; bannerT=1.6; } // 同类横幅 12 秒内不重复
function render(){
  shX=0; shY=0; if(run&&run.shake>0&&save.set.shake){shX=(Math.random()-0.5)*run.shake; shY=(Math.random()-0.5)*run.shake;}
  msLowFx(!run); // v0.4.1.4 菜单：实时游戏场景垫底，降画质
  drawBg(); if(run) draw3D(); else msDraw3D(); drawTop();
}
// 自适应画质：持续卡就降细节
var slowAcc=0;
function adaptQuality(frameMs,dt){
  if(state!=='play') return;
  if(frameMs>20) slowAcc+=dt; else slowAcc=Math.max(0,slowAcc-dt*0.5);
  if(slowAcc>3&&Q.level===0&&use3D){ slowAcc=0; use3D=false; glc.style.display='none'; return; } // 最低画质还卡：自动换成纯二维立绘画法
  if(slowAcc>1.2&&Q.level>0){ slowAcc=0; Q.level--;
    if(Q.level===1){ Q.dpr=1.25; Q.parts=130; Q.texts=7; }
    else { Q.dpr=1; Q.parts=60; Q.texts=6; Q.shadows=false; }
    sprCache={}; sprCut={}; icoCut={}; groundPat=null; vign=null; resize(); }
}

// ---------- 界面 ----------
function showPanel(h,mode){var p=$('panel'); p.innerHTML=h; p.className=mode==='lv'?'lv':(!run?(h.indexOf('class="title"')>=0?'mn':'mn2'):''); p.scrollTop=0;}
function hidePanel(){$('panel').className='hide'; $('panel').innerHTML='';}
var toastT=null;
function luHint(t,md){ var h=$('luHint'); if(!t){ if(h) h.remove(); return; } if(!h){ h=document.createElement('div'); h.id='luHint'; var tl=$('panel').querySelector('.h2'); if(tl) tl.after(h); else $('panel').prepend(h); } h.innerHTML=iconHTML(md==='ban'?'prop:杏黄旗':'ui:卷轴',22)+'<span>'+t+'</span>'; } // v0.4.1 镇妖符/留影符提示放进面板，不再被挡
function gConfirm(title,msg,okTxt,ic,cb){ // v0.4.1：游戏风格确认弹窗，替代浏览器自带确认框
  var old=$('gcf'); if(old) old.remove(); var d=document.createElement('div'); d.id='gcf';
  d.innerHTML='<div class="gcb"><div class="gci">'+iconHTML(ic||'ui:骷髅',56)+'</div><div class="gct">'+title+'</div><div class="gcm">'+msg+'</div><div class="gcr"><button class="btn half" id="gcN">再想想</button><button class="btn gold half" id="gcY">'+(okTxt||'确定')+'</button></div></div>';
  $('app').appendChild(d); requestAnimationFrame(function(){ d.classList.add('show'); });
  var close=function(){ d.classList.remove('show'); setTimeout(function(){ d.remove(); },160); };
  $('gcN').onclick=function(){ sfx('click'); close(); }; d.onclick=function(e){ if(e.target===d) close(); };
  $('gcY').onclick=function(){ sfx('click'); close(); cb(); }; }
function toast(s,ms){var t=$('toast'); t.textContent=s; t.classList.add('show'); clearTimeout(toastT); toastT=setTimeout(function(){t.classList.remove('show');},ms||1600);}
window.toast=toast; // v0.4.2.5：给广告模块用（之前广告的“暂时没有广告”等提示一直弹不出来）
function fmt(t){t=Math.floor(t); return (t/60|0).toString().padStart(2,'0')+':'+(t%60).toString().padStart(2,'0');}
function renderSkillbar(){
  $('skillbar').innerHTML=run.slots.map(function(s){var cls=s.kind==='base'?(s.branch>=0?'evo':''):s.kind; var lv=s.kind==='base'?(s.branch>=0?(s.blvl+'阶'):s.lvl+'级'):(s.kind==='big'?'大':'终'); if(s.p&&s.p.res) cls+=' res'; return '<div class="sk '+cls+'" style="--c:'+(s.color||'#888')+'">'+skIcoHTML(s.id,26)+'<b>'+lv+'</b></div>';}).join('');
}
var hudAcc=0;
function updateHud(dt){
  hudAcc+=dt; if(hudAcc<0.1) return; hudAcc=0;
  $('xpfill').style.width=(P.xp/P.xpNext*100)+'%'; $('lvtxt').textContent=P.lvl+'级';
  if(!isFinite(P.hpMax)||P.hpMax<=0) P.hpMax=100; if(!isFinite(P.hp)) P.hp=P.hpMax*(isFinite(P._hpR)?P._hpR:1); else P._hpR=Math.max(0,P.hp)/P.hpMax; // 兜底：血条永不显示 NaN
  $('hpfill').style.width=(P.hp/P.hpMax*100)+'%'; $('timer').textContent=fmt(run.t); $('hptxt').textContent=Math.ceil(Math.max(0,P.hp))+' / '+Math.round(P.hpMax); $('hpfill').className=P.hp/P.hpMax<0.3?'low':''; $('coin').textContent=run.coins;
  $('stagetxt').textContent=(run.loop?'轮回'+(run.loop+1)+' · ':'')+'第'+(run.stage+1)+'关 '+curStage().name;
  $('killtxt').textContent='击杀 '+run.kills;
}
function heroOwned(id){return save.heroes.indexOf(id)>=0;}
// v0.4.2.9 隐藏诊断：主菜单连点版本号5次，看广告日志（定位真机为什么不出广告）
function adDiag(){ var old=$('adDiag'); if(old) old.remove(); var d=document.createElement('div'); d.id='adDiag';
  var env={}; try{ env=Ads.env(); }catch(e){} var lg=[]; try{ lg=Ads.log(); }catch(e){}
  var txt='广告模式：'+Ads.mode()+'\n环境：'+JSON.stringify(env,null,1)+'\n支持查询原始回包：'+JSON.stringify(window.AD_SUPPORT_RAW||null)+'\n领铜钱次数：'+(save.coinAds||0)+'　每次给：'+adCoin()+'\n—— 最近日志 ——\n'+lg.slice(-60).join('\n');
  d.innerHTML='<div class="adg"><div class="adgh">广告诊断</div><pre></pre><div class="adgb"><button class="btn sm" id="adgCp">复制</button><button class="btn sm" id="adgX">关闭</button></div></div>';
  d.querySelector('pre').textContent=txt; $('app').appendChild(d);
  $('adgX').onclick=function(){ d.remove(); }; $('adgCp').onclick=function(){ try{ navigator.clipboard.writeText(txt).then(function(){toast('已复制');},function(){toast('复制不了，请截图');}); }catch(e){ toast('复制不了，请截图'); } }; }
function menu(){
  state='menu'; $('hud').classList.add('hide'); run=null; checkAch();
  var h0=HERO[save.hero];
  var h='<div class="title">降妖八十一难</div><div class="sub">一路西行，群妖蜂拥<br>技能自由进化合成，一棍扫平千妖</div>';
  h+='<div class="menuhero" id="bHeroCard">'+portrait(h0.spr,74)+'<div><div class="nm">'+h0.name+'</div><div class="ds">'+h0.pname+'：'+h0.pdesc+'</div><div class="ds gold">点这里换主角（已有 '+save.heroes.length+'/'+D.heroes.length+'）</div></div></div>';
  var tl=titleOf(), fr=frameOf(); if(tl||fr) h=h.replace('<div class="menuhero"','<div class="menuhero'+(fr?' fr':'')+'"'+(fr?' style="--fr:1"':'')); if(tl) h+='<div class="ttl">'+iconHTML('ex:奖章',18)+'称号「'+tl.t+'」</div>';
  h+='<div class="coins">'+iconHTML('ui:铜钱',18)+' '+save.coins+' · 最远 第'+Math.max(1,save.bestStage)+'关 · 仓库 '+save.stash.length+' 件</div>';
  h+=coinAdHTML(false).replace('btn ad cad','btn ad cad mcad');
  if(save.active&&HERO[save.active.hero]) h+='<button class="btn gold" id="bCont">'+iconHTML('ui:宝箱',22)+' 继续（'+HERO[save.active.hero].name+' · 第'+(save.active.stage+1)+'关）</button>';
  h+='<button class="btn '+(save.active?'':'gold')+'" id="bStart">'+iconHTML('ui:双剑',22)+' 开始降妖</button>';
  var mi=[['bHero','选主角','ui:红心'],['bUp','局外成长','ui:升级'],['bTal','天赋','ex:天赋卷'],['bStashM','仓库','ui:宝箱'],['bSignM','签到'+(save.signDay!==today()?'<i class="dot"></i>':''),'ui:铜钱'],['bDailyM','每日挑战','ex:紧箍'],['bAchM','成就','ex:奖章'],['bRankM','无尽榜','ui:奖杯'],['bBook','图鉴','ui:古书'],['bSet','设置','ui:齿轮']];
  var gv='v0.4.2.10'; // 版本号小字：真机测试时一眼看出是不是最新版
  h+='<div class="mgrid">'+mi.map(function(m){return '<button class="mb" id="'+m[0]+'">'+iconHTML(m[2],28)+'<span>'+m[1]+'</span></button>';}).join('')+'</div>';
  if(gv) h+='<div id="verTxt" style="text-align:center;font-size:11px;opacity:.45;margin-top:6px;padding:4px">'+gv.replace(/-233$/,'')+'</div>';
  showPanel(h); bindCoinAd(menu);
  var vt=$('verTxt'), vn=0, vtT=0; if(vt) vt.onclick=function(){ vn++; clearTimeout(vtT); vtT=setTimeout(function(){vn=0;},1500); if(vn>=5){ vn=0; adDiag(); } };
  var bc=$('bCont'); if(bc) bc.onclick=function(){ audioInit(); bgmStart(); sfx('click'); resumeRun(); };
  $('bStart').onclick=function(){ audioInit(); sfx('click'); if(save.active){ gConfirm('开新局？','存档里还有一局没打完。<br>开新局会<b>放弃那一局</b>，身上装备也会丢。','放弃存档开新局','ui:卷轴',function(){ save.active=null; persist(); campPanel(); }); return; } campPanel(); };
  $('bTal').onclick=function(){ sfx('click'); talentPanel(); }; $('bStashM').onclick=function(){ sfx('click'); stashPanel(); var b=$('bBk'); if(b) b.onclick=menu; };
  $('bSignM').onclick=function(){ sfx('click'); signPanel(); }; $('bDailyM').onclick=function(){ sfx('click'); dailyPanel(); }; $('bAchM').onclick=function(){ sfx('click'); achPanel(); }; $('bRankM').onclick=function(){ sfx('click'); rankPanel(); };
  $('bHero').onclick=$('bHeroCard').onclick=function(){audioInit(); sfx('click'); heroSelect(save.hero);};
  $('bUp').onclick=function(){audioInit(); sfx('click'); upgrades();};
  $('bBook').onclick=function(){audioInit(); sfx('click'); book('base',bookOf(HERO[save.hero]));};
  $('bSet').onclick=function(){audioInit(); sfx('click'); settings();};
}
function statBar(lbl,v,max){return '<div class="sb"><span>'+lbl+'</span><i><b style="width:'+Math.min(100,v/max*100)+'%"></b></i><em>'+v+'</em></div>';}
function heroSelect(sel){
  state='heroes'; var bk=bookOf(HERO[sel]);
  var h='<div class="h2">选择主角</div><div class="coins crow" style="margin-bottom:6px">'+iconHTML('ui:铜钱',18)+' '+save.coins+coinAdHTML(false)+'</div>';
  h+='<div class="tabs btabs">'+['xy','sg','sh'].map(function(b){ var n=D.heroes.filter(function(x){return bookOf(x)===b;}); var o=n.filter(function(x){return heroOwned(x.id);}).length; return '<button class="tab'+(b===bk?' on':'')+'" data-b="'+b+'">'+BOOKS[b]+' '+o+'/'+n.length+'</button>'; }).join('')+'</div><div class="hgrid">';
  D.heroes.forEach(function(hr){ if(bookOf(hr)!==bk) return; var own=heroOwned(hr.id); h+='<div class="ht'+(hr.id===sel?' on':'')+(own?'':' lock')+(hr.id===save.hero?' cur':'')+'" data-h="'+hr.id+'">'+portrait(hr.spr,48)+'<div>'+hr.name+'</div>'+(own?'':'<s>未解锁</s>')+'</div>'; });
  h+='<div class="ht qm" id="bQm"><span class="pt qmi">？</span><div>敬请期待</div></div>';
  h+='</div>';
  var d=HERO[sel], own=heroOwned(sel), sk=SK[d.skill];
  h+='<div class="hdet"><div class="hdl">'+portrait(d.spr,92)+'</div><div class="hdr"><div class="nm">'+d.name+'<span class="tag">'+d.desc+'</span></div>'+statBar('生命',d.hp,170)+statBar('速度',d.spd,170)+statBar('攻击',Math.round(d.atk*100),120)+
    '<div class="ds"><b>专属：</b>'+sk.name+'（'+TYPE_TIP[sk.type]+'，开局2级）'+sk.desc+'</div><div class="ds"><b>'+d.pname+'：</b>'+d.pdesc+'</div></div></div>';
  if(own) h+=(sel===save.hero?'<button class="btn" id="bPick" disabled>出战中</button>':'<button class="btn gold" id="bPick">出战</button>');
  else { h+='<button class="btn gold" id="bBuy">'+d.cost+' 铜钱解锁</button>'; if(save.coins<d.cost&&coinAdOK()) h+='<div class="ds c" style="color:#86efac">还差 '+(d.cost-save.coins)+' 铜钱，看广告每次 +'+adCoin()+'</div>'; h+='<div class="ds c">或者打到第'+d.stage+'关自动解锁（最远 第'+Math.max(1,save.bestStage)+'关）</div>'; }
  h+='<button class="btn" id="bBack">返回</button>';
  showPanel(h);
  Array.prototype.forEach.call(document.querySelectorAll('.ht[data-h]'),function(el){el.onclick=function(){sfx('click'); heroSelect(el.getAttribute('data-h'));};});
  Array.prototype.forEach.call(document.querySelectorAll('.btabs .tab'),function(el){el.onclick=function(){sfx('click'); var b=el.getAttribute('data-b'); var c=HERO[save.hero]&&bookOf(HERO[save.hero])===b?save.hero:D.heroes.filter(function(x){return bookOf(x)===b;})[0].id; heroSelect(c);};});
  bindCoinAd(function(){ heroSelect(sel); });
  $('bQm').onclick=function(){ sfx('click'); toast('更多名著主角（封神、聊斋……）后续推出，敬请期待'); };
  var bp=$('bPick'); if(bp) bp.onclick=function(){ save.hero=sel; persist(); sfx('lvl'); heroSelect(sel); };
  var bb=$('bBuy'); if(bb) bb.onclick=function(){ if(save.coins>=d.cost){ save.coins-=d.cost; save.heroes.push(sel); save.hero=sel; persist(); sfx('big'); toast('解锁 '+d.name+'！'); heroSelect(sel);} else lackCoin(d.cost-save.coins); };
  $('bBack').onclick=menu;
}
function skillCost(i){return 120+i*15;}
function upgrades(){
  var h='<div class="h2">局外成长</div><div class="coins crow">'+iconHTML('ui:铜钱',18)+' '+save.coins+coinAdHTML(false)+'</div><div class="list">';
  UPS.forEach(function(u){var lv=save.up[u.k], cost=u.cost*(lv+1); h+='<div class="li"><div class="lic">'+iconHTML(UPIC[u.k]||'ui:升级',30)+'<div>'+u.n+' '+lv+'/'+u.max+'<small>'+u.d+'</small></div></div>'+(lv<u.max?'<button class="btn sm" data-u="'+u.k+'">'+cost+' 铜钱</button>':'<span>已满</span>')+'</div>';});
  var locked=XYSK.filter(function(s){return save.unlocked.indexOf(s.id)<0&&!HERO_SK[s.id];});
  h+='<div class="h2" style="font-size:17px;margin-top:12px">解锁技能（还有 '+locked.length+' 个，解锁后局内能抽到）</div>';
  XYSK.forEach(function(s,i){ if(save.unlocked.indexOf(s.id)>=0||HERO_SK[s.id]) return; var cost=skillCost(i); h+='<div class="li"><div class="lic">'+iconHTML(skIco(s.id),30)+'<div>'+s.name+'<small>'+TYPE_TIP[s.type]+' · '+s.desc+'</small></div></div><button class="btn sm" data-s="'+s.id+'" data-c="'+cost+'">'+cost+' 铜钱</button></div>';});
  h+='</div><button class="btn" id="bBack">返回</button>';
  showPanel(h);
  Array.prototype.forEach.call(document.querySelectorAll('[data-u]'),function(b){b.onclick=function(){var k=b.getAttribute('data-u'),u=UPS.filter(function(x){return x.k===k;})[0],cost=u.cost*(save.up[k]+1); if(save.coins>=cost){save.coins-=cost; save.up[k]++; persist(); sfx('lvl'); upgrades();} else lackCoin(cost-save.coins);};});
  Array.prototype.forEach.call(document.querySelectorAll('[data-s]'),function(b){b.onclick=function(){var c=+b.getAttribute('data-c'); if(save.coins>=c){save.coins-=c; save.unlocked.push(b.getAttribute('data-s')); persist(); sfx('lvl'); upgrades();} else lackCoin(c-save.coins);};});
  bindCoinAd(function(){ var y=($('panel')||{}).scrollTop||0; upgrades(); try{ $('panel').scrollTop=y; }catch(e){} });
  $('bBack').onclick=menu;
}
var bookBk=null;
function book(tab,bk){
  bk=bk||bookBk||bookOf(HERO[save.hero]); bookBk=bk;
  var inB=function(x){return bookOf(x)===bk;};
  var SKB=D.skills.filter(inB), BGB=D.bigs.filter(inB), FNB=D.finals.filter(inB);
  var nm={}; D.skills.forEach(function(s){nm[s.id]=s.name;}); var bn={}; D.bigs.forEach(function(b){bn[b.id]=b.name;});
  var cnt=BGB.concat(FNB).filter(function(b){return save.made[b.id];}).length, pool=bk==='xy'?(function(){var o=save.unlocked.slice(); save.heroes.forEach(function(h){ if(HERO[h]) o.push(HERO[h].skill); }); return o;})():SKB.map(function(s){return s.id;});
  var h='<div class="h2">技能图鉴</div><div class="tabs btabs">'+['xy','sg','sh'].map(function(b){return '<button class="tab'+(b===bk?' on':'')+'" data-b="'+b+'">'+BOOKS[b]+'</button>';}).join('')+'</div><div class="sub" style="margin:0 0 8px">'+BOOKS[bk]+'技能池 · 已合成 '+cnt+' / '+(BGB.length+FNB.length)+' 种</div><div class="tabs"><button class="tab'+(tab==='base'?' on':'')+'" data-t="base">基础 '+SKB.length+'</button><button class="tab'+(tab==='big'?' on':'')+'" data-t="big">大技能 '+BGB.length+'</button><button class="tab'+(tab==='final'?' on':'')+'" data-t="final">最终 '+FNB.length+'</button><button class="tab'+(tab==='eq'?' on':'')+'" data-t="eq">名器 '+EQUIPS.length+'</button></div><div class="list">';
  if(tab==='base') SKB.forEach(function(s){var seen=save.seen[s.id], un=pool.indexOf(s.id)>=0; h+='<div class="li"><div class="lic">'+iconHTML(skIco(s.id),32,seen||un?'':'unk')+'<div>'+(seen||un?s.name:'<span class="unk">未发现</span>')+(HERO_SK[s.id]?'<span class="tag">'+HERO[HERO_SK[s.id]].name+'专属</span>':'')+'<small>'+(un||seen?TYPE_TIP[s.type]+' · '+s.desc+'<br>进化：'+s.branches.map(function(b){return b.name;}).join(' / '):(HERO_SK[s.id]?'解锁对应主角后可用':'局外成长里解锁'))+'</small></div></div></div>';});
  else if(tab!=='eq'){ var arr=tab==='big'?BGB:FNB;
    arr.forEach(function(b){var made=save.made[b.id]; var parts=b.recipe.map(function(r){var id=r.split('_')[0]; var known=tab==='big'?(save.seen[id]):(save.made[r]); var n=tab==='big'?nm[id]:bn[r]; return made||known?n:'？？';});
      h+='<div class="li"><div class="lic">'+iconHTML(skIco(b.id),32,made?'':'unk')+'<div>'+(made?b.name:'<span class="unk">未发现</span>')+'<small>'+['','','二','三','四','五'][b.recipe.length]+'合一：'+parts.join(' + ')+(tab==='big'?'（各需圆满）':'')+'</small></div></div></div>';});
  }
  else if(tab==='eq'){ EQUIPS.forEach(function(d){ var got=save.eqSeen[d.id]; h+='<div class="li"><div class="lic">'+iconHTML(d.icon,32,got?'':'unk')+'<div>'+(got?d.name:'<span class="unk">未发现</span>')+'<span class="tag">'+BOOKS[d.book]+' · '+EQ_SN[d.slot]+'</span><small>'+(got?(d.d||'')+(d.sp?' · 传说特效：'+d.sp:''):'打精英、首领、奇遇有机会掉落')+'</small></div></div></div>'; }); }
  var nEq=EQUIPS.filter(function(d){return save.eqSeen[d.id];}).length, gotB=save.bookGot||{};
  h+='</div><div class="bkrw">'+[[10,'稀有装备'],[20,'史诗装备'],[35,'传说装备']].map(function(r){ var ok=nEq>=r[0], got=gotB['eq'+r[0]]; return '<button class="btn sm'+(ok&&!got?' gold':'')+'" data-bk="'+r[0]+'" '+(ok&&!got?'':'disabled')+'>'+iconHTML('ui:宝箱',16)+' 集齐'+r[0]+'件名器：'+r[1]+(got?'（已领）':'')+'</button>'; }).join('')+'</div><div style="display:none">';
  h+='</div><button class="btn" id="bBack">返回</button>';
  showPanel(h);
  Array.prototype.forEach.call(document.querySelectorAll('.tab[data-t]'),function(t){t.onclick=function(){sfx('click'); book(t.getAttribute('data-t'),bk);};});
  Array.prototype.forEach.call(document.querySelectorAll('[data-bk]'),function(b){ b.onclick=function(){ var n=+b.getAttribute('data-bk'); save.bookGot=save.bookGot||{}; save.bookGot['eq'+n]=1; save.stash.push(rollEqS(n>=35?3:(n>=20?2:1))); persist(); sfx('big'); toast('图鉴奖励已放进仓库'); book(tab,bk); }; });
  Array.prototype.forEach.call(document.querySelectorAll('.btabs .tab'),function(t){t.onclick=function(){sfx('click'); book('base',t.getAttribute('data-b'));};});
  $('bBack').onclick=function(){ if(state==='pause') pauseMenu(); else menu(); };
}
function settings(){
  var items=[['sfx','音效'],['bgm','背景音乐'],['shake','屏幕震动'],['dmgAll','显示普通伤害数字（默认只显示暴击）']];
  var h='<div class="h2">设置</div><div class="list">'+items.map(function(it){return '<div class="li"><div>'+it[1]+'</div><div class="switch'+(save.set[it[0]]?' on':'')+'" data-k="'+it[0]+'"></div></div>';}).join('')+'</div><button class="btn" id="bBack">返回</button>';
  showPanel(h);
  Array.prototype.forEach.call(document.querySelectorAll('.switch'),function(s){s.onclick=function(){var k=s.getAttribute('data-k'); save.set[k]=!save.set[k]; persist(); settings();};});
  $('bBack').onclick=function(){ if(state==='pause') pauseMenu(); else menu(); };
}
function startRun(){
  newRun(); state='play'; hidePanel(); $('hud').classList.remove('hide'); $('bossbar').classList.add('hide'); renderSkillbar(); save.runs++; persist();
  run.lastWave=0; cam.x=0; cam.y=0; P.x=0; P.y=0; stageProps(); renderEqbar(); lookCache.o=null; if(eqCount()) toast('带着 '+eqCount()+' 件装备出征'); try{ saveActive(snap()); }catch(e){} run._snapK='0_0';
  var wl=waveList(); // 开局两圈小妖，10 秒内就成片开割
  for(var i=0;i<26;i++){var a=i/13*6.283+0.3, r=i<13?150:230; spawnEnemy(wl[i%wl.length],0,Math.cos(a)*r,Math.sin(a)*r);}
}
function pauseMenu(){
  state='pause';
  var h='<div class="h2">暂停</div><button class="btn gold" id="bRes">继续</button><button class="btn" id="bBook2">技能图鉴</button><button class="btn" id="bSet2">设置</button><button class="btn" id="bSaveQ">'+iconHTML('ui:卷轴',20)+' 存档退出（下次接着打）</button><button class="btn" id="bQuit">放弃本局（身上装备会丢）</button>';
  showPanel(h);
  $('bRes').onclick=function(){hidePanel(); state='play';};
  $('bBook2').onclick=function(){book('base',bookOf(HERO[save.hero]));}; $('bSet2').onclick=settings;
  $('bSaveQ').onclick=function(){ saveActive(snap()); toast('已存档，下次点「继续」接着打'); menu(); };
  $('bQuit').onclick=function(){ sfx('click'); gConfirm('放弃本局？','放弃等于<b>阵亡</b>：身上装备全丢，铜钱只拿一半。','放弃本局','ui:骷髅',function(){ lossShow(); }); };
}
$('btnPause').onclick=function(){ if(state==='play'){sfx('click'); pauseMenu();} };
function onDeath(){
  if(run.inAdv){ advDeath(false); return; } // 奇遇里倒下：先给复活机会，认了才按失败减半
  state='dead'; sfx('boom');
  var lostN=0; for(var k in run.eq) if(run.eq[k]&&!run.eq[k].ins) lostN++; run.bag.forEach(function(it){ if(!it.ins) lostN++; });
  var h='<div class="evhead">'+iconHTML('ui:骷髅',80)+'</div><div class="h2">倒下了</div><div class="sub">撑到 '+fmt(run.t)+' · Stage '+(run.stage+1)+' · Kills '+run.kills+'</div>';
  h+='<div class="sub" style="color:#fca5a5;margin:4px 0 8px">不复活的话：身上 '+lostN+' 件装备会全部丢失，铜钱只带回一半</div>';
  if(P.freeRev>0) h+='<button class="btn gold" id="bRevF">'+iconHTML('prop:锦囊',20)+' 拆锦囊复活（剩 '+P.freeRev+' 次，不用看广告）</button>';
  if(revAdOK()) h+='<button class="btn ad" id="bRev">'+iconHTML('ui:宝箱',20)+' 看视频原地复活（满血＋无敌）</button>';
  h+='<button class="btn" id="bEnd">认了，回营地</button>';
  showPanel(h);
  function back(){ reviveFx(); bigBanner('浴火重生','满血复活，三秒无敌',false); hidePanel(); state='play'; }
  var fr=$('bRevF'); if(fr) fr.onclick=function(){ P.freeRev--; back(); };
  bindRevBtn($('bRev'),'死亡复活',back);
  $('bEnd').onclick=lossShow;
}
// v0.4.2.10 奇遇失败也能复活：timeUp=true 是60秒没打完，false 是被打倒
function advDeath(timeUp){
  if(!run.inAdv) return; state='advdead'; sfx(timeUp?'hurt':'boom');
  var h='<div class="evhead">'+iconHTML('ui:骷髅',80)+'</div><div class="h2">'+(timeUp?'奇遇 · 时间到':'奇遇里倒下了')+'</div>';
  h+='<div class="sub" style="color:#fca5a5;margin:4px 0 8px">认输的话：技能等级减半、装备效果减半（本局）</div>';
  if(!timeUp&&P.freeRev>0) h+='<button class="btn gold" id="bRevF">'+iconHTML('prop:锦囊',20)+' 拆锦囊复活（剩 '+P.freeRev+' 次，不用看广告）</button>';
  if(revAdOK()) h+='<button class="btn ad" id="bRev">'+iconHTML('ui:宝箱',20)+(timeUp?' 看视频再给 30 秒（满血）':' 看视频原地复活（满血＋无敌）')+'</button>';
  h+='<button class="btn" id="bAdvGive">认输，回主关卡</button>';
  showPanel(h);
  function back(){ if(!run.inAdv) return; if(timeUp){ run.inAdv.T=30; P.hp=P.hpMax; P.inv=2; } else reviveFx(); bigBanner('奇遇 · 再战',timeUp?'再给你 30 秒':'满血复活，三秒无敌',false); hidePanel(); state='play'; }
  var fr=$('bRevF'); if(fr) fr.onclick=function(){ P.freeRev--; back(); };
  bindRevBtn($('bRev'),timeUp?'奇遇加时':'奇遇复活',back);
  $('bAdvGive').onclick=function(){ P.hp=Math.max(P.hp,1); advEnd(false); };
}
function nextGoals(){ // 结算页：下一局目标
  var out=[];
  var nh=D.heroes.filter(function(h){return !heroOwned(h.id);})[0];
  if(nh) out.push({nm:'解锁主角 '+nh.name, a:Math.min(save.coins,nh.cost), b:nh.cost, u:'铜钱', alt:'或到第'+nh.stage+'关（最远 '+Math.max(1,save.bestStage)+'）'});
  var ng=null; for(var k in STAGE_GIFT){ if(+k>save.bestStage&&save.unlocked.indexOf(STAGE_GIFT[k])<0){ ng={st:+k,id:STAGE_GIFT[k]}; break; } }
  if(ng) out.push({nm:'新技能「'+SK[ng.id].name+'」', a:Math.max(1,save.bestStage), b:ng.st, u:'关', alt:TYPE_TIP[SK[ng.id].type]+' · '+SK[ng.id].desc});
  var cheap=null; XYSK.forEach(function(s,i){ if(save.unlocked.indexOf(s.id)<0&&!HERO_SK[s.id]&&(!cheap||skillCost(i)<cheap.c)) cheap={s:s,c:skillCost(i)}; });
  if(cheap) out.push({nm:'铜钱解锁「'+cheap.s.name+'」', a:Math.min(save.coins,cheap.c), b:cheap.c, u:'铜钱', alt:'局外成长里点一下就行'});
  var nb=D.bigs.filter(function(b){return !save.made[b.id];}).length; out.push({nm:'图鉴：合成大技能', a:D.bigs.length-nb, b:D.bigs.length, u:'种', alt:'还有 '+nb+' 种没合出来'});
  return out;
}
function finishRun(mode){
  state='result'; mode=mode||'extract';
  var tsC=talStats().coin||0, deepB=1+(run.deep||0)*0.15+(run.curse||0)*0.3;
  // v0.4.2.9 铜钱经济压低：本局捡到的铜钱带回五成、击杀每只0.05（原0.15）、每秒0.2（原0.5）
  var earned=Math.floor((run.coins*0.5+run.kills*0.05+run.t*0.2)*(1+save.up.coin*0.1+tsC)*deepB*(mode==='dead'?0.5:1));
  save.incHist=(save.incHist||[]).concat([earned]).slice(-5);
  save.active=null; addRank(); save.bestComboAll=Math.max(save.bestComboAll||0,run.bestCombo); camp.load={}; camp.ins=null;
  var dailyMsg=''; if(run.daily&&run.stage>=3&&save.dailyDone!==run.daily.day){ save.dailyDone=run.daily.day; save.coins+=150; save.stash.push(rollEqS(2)); dailyMsg='每日挑战完成：150 铜钱 + 史诗装备已放进仓库'; } if(run.prevHero){ save.hero=run.prevHero; } camp.curse=0;
  var reached=run.loop*STAGES.length+run.stage+1;
  if(run.t>save.best) save.best=Math.floor(run.t); if(reached>save.bestStage) save.bestStage=reached;
  var newHeroes=[]; D.heroes.forEach(function(h){ if(!heroOwned(h.id)&&save.bestStage>=h.stage){ save.heroes.push(h.id); newHeroes.push(h.name);} });
  persist();
  function body(mult){
    var gs=nextGoals();
    var h='<div class="h2">'+(mode==='dead'?'阵亡结算':'撤离结算')+'</div><div class="rstat"><div>'+iconHTML('ui:卷轴',26)+'<b>'+fmt(run.t)+'</b><small>用时</small></div><div>'+iconHTML('ui:骷髅',26)+'<b>'+run.kills+'</b><small>击杀</small></div><div>'+iconHTML('ui:双剑',26)+'<b>第'+reached+'关</b><small>到达</small></div><div>'+iconHTML('ex:狂暴',26)+'<b>'+run.bestCombo+'</b><small>最高连斩</small></div></div><div class="sub" style="margin-bottom:8px">'+iconHTML('ui:铜钱',22)+' 获得铜钱 <b style="color:#fde68a;font-size:20px">'+earned*mult+'</b>'+(mode==='dead'?'（阵亡只拿一半）':'')+'</div>';
    if(dailyMsg) h+='<div class="newu">'+dailyMsg+'</div>'; var na=checkAch(); if(na.length) h+='<div class="newu">'+iconHTML('ex:奖章',18)+'成就达成：'+na.map(function(a){return a.n+'（称号「'+a.t+'」）';}).join('、')+'</div>';
    if(newHeroes.length) h+='<div class="newu">解锁新主角：'+newHeroes.join('、')+'</div>';
    if(run.newStage.length) h+='<div class="newu">解锁新技能：'+run.newStage.join('、')+'</div>';
    h+='<div class="goals"><div class="gt">下一局目标</div>'+gs.map(function(g){var pc=Math.min(100,g.a/g.b*100); return '<div class="gl"><div class="gn">'+g.nm+'<em>'+g.a+'/'+g.b+g.u+'</em></div><i><b style="width:'+pc+'%"></b></i><small>'+g.alt+'</small></div>';}).join('')+'</div>';
    return h;
  }
  save.coins+=earned; persist();
  var h=body(1);
  var dblN=adCoin(); if(adsOK()) h+='<button class="btn ad" id="bDbl">'+iconHTML('ui:宝箱',20)+' 看视频再领 '+dblN+' 铜钱</button>';
  h+='<button class="btn gold" id="bOk">回营地，再来一局</button><button class="btn sm" id="bHome">回主菜单</button>';
  showPanel(h);
  var db=$('bDbl'); if(db) db.onclick=function(){ if(db.disabled) return; db.disabled=true; function gv(){ save.coins+=dblN; persist(); toast('铜钱 +'+dblN); } Ads.show('结算再领',{onLate:gv}).then(function(ok){ db.disabled=false; if(ok){ gv(); db.remove(); } }); };
  $('bOk').onclick=function(){ sfx('click'); campPanel(); };
  $('bHome').onclick=function(){ sfx('click'); menu(); };
  $('hud').classList.add('hide');
}

// ---------- 输入：单指虚拟摇杆 ----------
var joy=$('joy'), knob=$('joyknob'), JR=50, tid=null;
function jStart(x,y){var r=app.getBoundingClientRect(); input.ox=(x-r.left)/UIK; input.oy=(y-r.top)/UIK; input.active=true; joy.style.left=input.ox+'px'; joy.style.top=input.oy+'px'; joy.classList.remove('hide'); knob.style.transform='';}
function jMove(x,y){if(!input.active) return; var r=app.getBoundingClientRect(); var dx=(x-r.left)/UIK-input.ox, dy=(y-r.top)/UIK-input.oy, l=Math.hypot(dx,dy); var k=l>JR?JR/l:1; dx*=k; dy*=k; knob.style.transform='translate('+dx+'px,'+dy+'px)'; input.x=dx/JR; input.y=dy/JR;}
function jEnd(){input.active=false; input.x=input.y=0; joy.classList.add('hide');}
cv.addEventListener('touchstart',function(e){ if(state!=='play') return; var t=e.changedTouches[0]; tid=t.identifier; jStart(t.clientX,t.clientY); e.preventDefault();},{passive:false});
cv.addEventListener('touchmove',function(e){ for(var i=0;i<e.changedTouches.length;i++){var t=e.changedTouches[i]; if(t.identifier===tid) jMove(t.clientX,t.clientY);} e.preventDefault();},{passive:false});
cv.addEventListener('touchend',function(e){ for(var i=0;i<e.changedTouches.length;i++) if(e.changedTouches[i].identifier===tid) jEnd(); },{passive:false});
cv.addEventListener('touchcancel',jEnd);
var mdown=false;
cv.addEventListener('mousedown',function(e){ if(state!=='play') return; mdown=true; jStart(e.clientX,e.clientY);});
window.addEventListener('mousemove',function(e){ if(mdown) jMove(e.clientX,e.clientY);});
window.addEventListener('mouseup',function(){ if(mdown){mdown=false; jEnd();}});
window.addEventListener('keydown',function(e){keys[e.key]=true;}); window.addEventListener('keyup',function(e){keys[e.key]=false;});
document.addEventListener('visibilitychange',function(){ if(document.hidden&&state==='play') pauseMenu(); persist();
  if(AC){ try{ if(document.hidden) AC.suspend(); else if(AC.state!=='running') AC.resume(); }catch(e){} } }); // v0.4.1.4 切后台关声音、回来恢复
// v0.4.1.4 按钮手感：按下下沉 + 清脆咔哒，松手回弹 + 沉稳确认音；苹果手机声音保险
var PSEL='.btn,.card,.mb,.tab,.ht,.li.pick,.menuhero,.cb,.sg,.tn.next,.slot,.iconbtn,.switch,.sell s,[data-u],.gcb .btn';
function audioWake(){ audioInit(); if(AC&&AC.state!=='running'){ try{ AC.resume(); }catch(e){} } }
var pressEl=null;
function pressOf(t){ var el=t&&t.closest?t.closest(PSEL):null; if(!el||el.disabled||el.hasAttribute('disabled')) return null; return el; }
document.addEventListener('pointerdown',function(e){ audioWake(); var el=pressOf(e.target); if(!el) return; if(pressEl&&pressEl!==el) pressEl.classList.remove('prs'); pressEl=el; el.classList.remove('rel'); el.classList.add('prs'); sfx('tap'); },true);
function pressEnd(){ var el=pressEl; pressEl=null; if(!el) return; el.classList.remove('prs'); el.classList.add('rel'); setTimeout(function(){ el.classList.remove('rel'); },320); }
document.addEventListener('pointerup',pressEnd,true); document.addEventListener('pointercancel',pressEnd,true);
document.addEventListener('touchend',audioWake,true);
document.addEventListener('click',function(e){ audioWake(); if(pressOf(e.target)) sfx('ok'); },true);
document.addEventListener('pointerover',function(e){ if(e.pointerType!=='mouse') return; var el=pressOf(e.target); if(el&&!(e.relatedTarget&&el.contains(e.relatedTarget))) sfx('tap'); },true);
window.addEventListener('pageshow',function(){ if(AC&&AC.state!=='running'){ try{ AC.resume(); }catch(e){} } });

// ---------- 主循环 ----------
var msAcc=0, msU=0,msR=0, last=performance.now(), fpsAcc=0, fpsN=0, fps=60, saveAcc=0, msMax=0;
function loop(now){
  var dt=Math.min(0.05,(now-last)/1000); last=now;
  fpsAcc+=dt; fpsN++; if(fpsAcc>=0.5){fps=fpsN/fpsAcc; fpsAcc=0; fpsN=0;}
  var t0=performance.now(), tu=0;
  if(state==='play'){ update(dt*(window.TIME_SCALE===undefined?1:window.TIME_SCALE)); tu=performance.now()-t0; updateHud(dt); queueTick(); }
  saveAcc+=dt; if(saveAcc>10){saveAcc=0; persist();}
  if(!run){ msAcc+=dt; if(msAcc<1/31&&!window.MS_FULL){ requestAnimationFrame(loop); return; } msTick(Math.min(0.08,msAcc)); msAcc=0; } // 菜单场景按每秒约30帧画，省电
  render(); var tt=performance.now()-t0, tr=tt-tu; msU=msU*0.95+tu*0.05; msR=msR*0.95+tr*0.05;
  if(!window.NO_ADAPT) adaptQuality(tt,dt);
  requestAnimationFrame(loop);
}
function boot(){
  resize();
  var st=document.createElement('style'); st.textContent='.pt i{background-image:url("'+atlasImg.src+'")} .ico i{background-image:url("'+iconImg.src+'")}'; document.head.appendChild(st);
  if(window.R3&&!window.FORCE_2D){ try{ use3D=R3.init(glc,atlasImg,META)!==false&&R3.ok; }catch(e){ use3D=false; } }
  if(use3D) R3.resize(W,H,Math.min(DPR,1.5)); else glc.style.display='none';
  var cb=document.querySelector('#coinbox .cico'); if(cb) cb.outerHTML=iconHTML('ui:铜钱',16);
  menu(); requestAnimationFrame(loop);
}

// ====================== 第四版新增（图标 / 主角立绘与技能上身 / 怪物类型 / 装备 / 奇遇 / 搜打撤 / 各种玩法） ======================
var LOOKS=window.LOOKS||{};
function icoOK(k){return !!ICONS[k];}
var icoCut={};
function icoSpr(key,h){ // 图标按需缩放成小画布缓存
  var m=ICONS[key]; if(!m||!iconImg.width) return null; var hk=key+'|'+Math.round(h/2)*2+'|'+DPR; var c=icoCut[hk]; if(c) return c;
  var hh=Math.max(4,Math.round(h*DPR)), ww=Math.max(4,Math.round(hh*m[2]/m[3]));
  var cc=document.createElement('canvas'); cc.width=ww; cc.height=hh; var g=cc.getContext('2d'); g.imageSmoothingQuality='high'; g.drawImage(iconImg,m[0],m[1],m[2],m[3],0,0,ww,hh);
  c={c:cc,w:ww/DPR,h:hh/DPR}; icoCut[hk]=c; return c; }
function icoDraw(g,key,x,y,h,opt){ // opt: {rot, flip, alpha, anchor:'c'|'b', sx}
  var s=icoSpr(key,h); if(!s) return; opt=opt||{}; var w=s.w, hh=s.h;
  g.save(); g.translate(x,y); if(opt.rot) g.rotate(opt.rot); g.scale((opt.flip<0?-1:1)*(opt.sx||1),1); if(opt.alpha!==undefined) g.globalAlpha=opt.alpha;
  if(opt.anchor==='b') g.drawImage(s.c,-w/2,-hh,w,hh); else g.drawImage(s.c,-w/2,-hh/2,w,hh); g.restore(); }
function iconHTML(key,size,cls){ var m=ICONS[key]; if(!m) return ''; var s=size/Math.max(m[2],m[3]);
  return '<span class="ico'+(cls?' '+cls:'')+'" style="width:'+size+'px;height:'+size+'px"><i style="width:'+(m[2]*s).toFixed(1)+'px;height:'+(m[3]*s).toFixed(1)+'px;background-size:'+(iconImg.width*s).toFixed(1)+'px '+(iconImg.height*s).toFixed(1)+'px;background-position:-'+(m[0]*s).toFixed(1)+'px -'+(m[1]*s).toFixed(1)+'px"></i></span>'; }
var SK_OVR={hmfs:'atk:孙悟空',qtds:'atk:六耳猕猴',hhl:'atk:红孩儿',nzh:'atk:哪吒',exs:'atk:二郎神'};
var SK_HUE=null; function skHue(id){ // 同一个法宝图标被几个技能共用时，后来的换个色相，一眼能分开
  if(!SK_HUE){ SK_HUE={}; var used={}; (window.GAME_DATA.skills.concat(window.GAME_DATA.bigs,window.GAME_DATA.finals)).forEach(function(x){ var k=skIco(x.id); var n=used[k]||0; used[k]=n+1; SK_HUE[x.id]=n?[0,55,150,210,280,320,100,25,180][n%9]:0; }); }
  return SK_HUE[id]||0; }
function skIcoHTML(id,size){ var h=iconHTML(skIco(id),size), d=skHue(id); return d?h.replace('<span class="ico" style="','<span class="ico" style="filter:hue-rotate('+d+'deg) saturate(1.25);'):h; }
function skIco(id){ if(SK_OVR[id]&&ICONS[SK_OVR[id]]) return SK_OVR[id]; var L=LOOKS[id]; return (L&&ICONS['prop:'+L.ic])?'prop:'+L.ic:'ui:卷轴'; }
function instIco(s){ return skIco(s.id); }
function fmtN(v){ v=Math.round(v); if(!isFinite(v)) return '0'; if(v>=1e9) return (v/1e9).toFixed(v>=1e11?0:1)+'B'; if(v>=1e6) return (v/1e6).toFixed(v>=1e8?0:1)+'M'; return v>=100000?(v/1000).toFixed(0)+'K':String(v); }

// ---------- 主角立绘：待机 / 走 / 攻击 / 受击 + 技能上身分层 ----------
var HERO_H=54, HERO_ART=84, HERO_K=HERO_H/HERO_ART; // 17:01 用户真机：主角缩到小怪约1.15倍（小怪约46）
function slotTier(s){ return s.kind==='final'?4:(s.kind==='big'?3:(isMaxed(s)?2:(s.branch>=0?1:0))); }
function heroLooks(){ // 汇总身上该显示的东西
  var o={hand:[],back:[],orbit:[],mount:null,pet:[],glow:[],foot:[],form:[],all:[]};
  if(!run) return o;
  run.slots.forEach(function(s){ var L=LOOKS[s.id]; if(!L) return; var tr=slotTier(s), it={s:s,L:L,ic:skIco(s.id),tr:tr};
    o.all.push(it);
    var sl=L.sl; if(sl==='hand'||sl==='orbit'&&s.type!=='orbit'){ if(sl==='hand'){ if(!(s.id===HD.skill&&L.ic!=='垂杨柳')) o.hand.push(it); } else o.orbit.push(it); }
    else if(sl==='back') o.back.push(it); else if(sl==='mount'){ if(!o.mount||tr>o.mount.tr) o.mount=it; } else if(sl==='pet') o.pet.push(it);
    else if(sl==='glow') o.glow.push(it); else if(sl==='foot') o.foot.push(it); else if(sl==='form') o.form.push(it);
    if(s.kind==='big'&&sl!=='back') o.back.push(it);
  });
  o.hand.sort(function(a,b){ return (b.L.ic==='垂杨柳')-(a.L.ic==='垂杨柳')||b.tr-a.tr; });
  // 装备外观
  var E=run.eq||{};
  if(E.foot){ var ed=EQ_BY[E.foot.id]; if(ed.mount&&(!o.mount||o.mount.tr<3)) o.mount={ic:ed.icon,tr:E.foot.q+1,eq:1}; }
  return o;
}
var lookCache={t:-1,o:null};
function getLooks(){ if(!lookCache.o||run.t-lookCache.t>0.5||lookCache.n!==run.slots.length){ lookCache={t:run.t,o:heroLooks(),n:run.slots.length}; } return lookCache.o; }
function drawHeroFoot(g,t){ // 脚下法阵（地面层）
  if(!run||!HD) return; var lk=getLooks(), hs=toS(P.x,P.y), i;
  for(i=0;i<lk.foot.length&&i<2;i++){ var it=lk.foot[i], R=34+i*14+it.tr*4; g.save(); g.translate(hs[0],hs[1]); g.scale(1,0.42); g.rotate(t*(i?-0.9:0.7));
    g.globalCompositeOperation='lighter'; g.strokeStyle=it.L.g; g.globalAlpha=0.22; g.lineWidth=1.5;
    g.beginPath(); g.arc(0,0,R,0,6.283); g.stroke(); g.lineWidth=1.5; g.beginPath(); g.arc(0,0,R-10,0,6.283); g.stroke();
    g.beginPath(); for(var k=0;k<=8;k++){ var a=k*3*0.785; g.lineTo(Math.cos(a)*(R-10),Math.sin(a)*(R-10)); } g.stroke();
    for(var k2=0;k2<3;k2++){ g.save(); g.rotate(k2*2.094); g.translate(0,-R+5); icoDraw(g,it.ic,0,0,10,{alpha:0.35}); g.restore(); }
    g.restore(); g.globalCompositeOperation='source-over'; g.globalAlpha=1; }
  if(lk.mount){ var m=lk.mount; icoDraw(g,m.ic,hs[0],hs[1]+4,(50+m.tr*4)*HERO_K,{flip:P.face,anchor:'b',alpha:1}); }
}
function heroPose(){ if(P.hurtT>0) return 'hurt'; if(P.atkT>0) return 'atk'; return Math.hypot(P.vx,P.vy)>5?'walk':'idle'; }
function drawHero(g,t){
  if(!HD) return; var lk=getLooks(), hs=toS(P.x,P.y), pose=heroPose(), mv=Math.hypot(P.vx,P.vy)>5;
  var lift=lk.mount?16:0, bob=mv?Math.abs(Math.sin(t*11))*5:Math.sin(t*3)*1.2, x=hs[0], y=hs[1]-lift-bob;
  var lean=mv?Math.max(-0.12,Math.min(0.12,P.vx/Math.max(1,P.spd)*0.12)):0, sq=1+Math.sin(t*3)*0.015;
  g.save(); var fx0=hs[0], fy0=hs[1]; g.translate(fx0,fy0); g.scale(HERO_K,HERO_K); g.translate(-fx0,-fy0);
  var blink=P.inv>0&&!run.noDmg&&((run.t*20|0)%2===0)&&P.hurtT>0;
  // 最终技能：身后金身虚影 + 红金火焰
  if(lk.form.length){ g.save(); g.globalCompositeOperation='lighter'; var fg=glowSpr('#ff9a5a',Math.round(HERO_ART*0.7)); g.globalAlpha=0.12; g.drawImage(fg.c,x-fg.s/2,y-HERO_ART*1.6-fg.s/2,fg.s,fg.s);
    spr2d(g,HD.spr,x,y+6,HERO_ART*2.2,P.face,0.1); g.restore();
    if(Q.level>=1){ var ff=fxSpr('fire','#ff8a3a',6); for(var fi=0;fi<6;fi++){ var fa=fi/6*6.283+t*1.3, fr=HERO_ART*0.95; g.globalCompositeOperation='lighter'; g.globalAlpha=0.25; g.save(); g.translate(x+Math.cos(fa)*fr*0.6,y-HERO_ART*0.9+Math.sin(fa)*fr*0.9); g.rotate(-1.57); g.drawImage(ff.c,-ff.s/2,-ff.s/2,ff.s,ff.s); g.restore(); } g.globalCompositeOperation='source-over'; g.globalAlpha=1; } }
  // 身上光焰
  if(lk.glow.length){ g.globalCompositeOperation='lighter'; for(var gi=0;gi<lk.glow.length&&gi<3;gi++){ var gl=lk.glow[gi], gr=Math.round(HERO_ART*(0.42+gl.tr*0.06)); var gs=glowSpr(gl.L.g,Math.round(gr*0.7)); g.globalAlpha=0.1; g.drawImage(gs.c,x-gs.s/2,y-HERO_ART*0.5-gs.s/2,gs.s,gs.s);
      if(Q.level>=1){ var fs=fxSpr('fire',gl.L.g,5+gl.tr); for(var k=0;k<2+gl.tr;k++){ var a=k*2.4+gi, ph=(t*1.6+k*0.37)%1; g.globalAlpha=0.3*(1-ph); g.save(); g.translate(x+Math.sin(a)*HERO_ART*0.3,y-HERO_ART*(0.15+ph*0.85)); g.rotate(-1.57); g.drawImage(fs.c,-fs.s/2,-fs.s/2,fs.s,fs.s); g.restore(); } } }
    g.globalCompositeOperation='source-over'; g.globalAlpha=1; }
  // 背后法宝（大技能更大、带光轮）
  var backs=lk.back.slice(0,4);
  for(var bi=0;bi<backs.length;bi++){ var b=backs[bi], big=b.tr>=3, side=(bi%2?1:-1)*(bi<2?1:1.6), bx=x-P.face*10+side*(big?26:20), by=y-HERO_ART*(0.78+(bi>=2?0.25:0))+Math.sin(t*2.5+bi)*3, sz=(big?40:26)*(1+b.tr*0.06);
    if(big||b.tr>=2){ var hg=glowSpr(b.tr>=4?'#ff4d4d':(b.tr>=3?'#ffd166':b.L.g),Math.round(sz*0.7)); g.globalCompositeOperation='lighter'; g.globalAlpha=0.18; g.drawImage(hg.c,bx-hg.s/2,by-hg.s/2,hg.s,hg.s); g.globalCompositeOperation='source-over'; g.globalAlpha=1;
      if(big){ g.strokeStyle='rgba(255,220,140,0.45)'; g.lineWidth=1; g.setLineDash([3,4]); g.lineDashOffset=-t*20; g.beginPath(); g.arc(bx,by,sz*0.62,0,6.283); g.stroke(); g.setLineDash([]); } }
    icoDraw(g,b.ic,bx,by,sz,{rot:Math.sin(t*1.5+bi)*0.15+side*0.25}); }
  // 主体
  g.save(); g.translate(x,y); g.rotate(lean); g.scale(1,sq);
  var st=P.atkT>0?(1+Math.sin((1-P.atkT/0.3)*3.14)*0.06):1;
  if(pose==='atk'&&icoOK('atk:'+HD.name)){ icoDraw(g,'atk:'+HD.name,0,2,HERO_ART*1.14*st,{flip:P.face,anchor:'b',alpha:blink?0.45:1}); }
  else { var hr=pose==='hurt'?-0.12*P.face:0; g.rotate(hr); var hk=(pose==='walk'&&META[HD.spr+'#w']&&Math.sin(t*11)>0)?HD.spr+'#w':HD.spr; spr2d(g,hk,0,0,HERO_ART*st,P.face,blink?0.45:1); } // v0.4.1 走路帧交替
  if(P.hurtT>0){ g.globalCompositeOperation='lighter'; var rg=glowSpr('#ff2a2a',Math.round(HERO_ART*0.32)); g.globalAlpha=Math.min(0.5,P.hurtT*1.6); g.drawImage(rg.c,-rg.s/2,-HERO_ART*0.5-rg.s/2,rg.s,rg.s); g.globalCompositeOperation='source-over'; g.globalAlpha=1; }
  // 手持兵器（主手+副手，双持的两只手都拿）
  var sw=P.atkT>0?Math.sin((1-P.atkT/0.3)*3.14)*1.1:Math.sin(t*2)*0.06, hands=lk.hand;
  var E=run.eq||{}; if(E.wpn){ hands=hands.slice(); hands.splice(Math.min(1,hands.length),0,{ic:EQ_BY[E.wpn.id].icon,tr:E.wpn.q,L:{ic:EQ_BY[E.wpn.id].name},eq:1}); }
  if(hands.length){ var h0=hands[0], big0=h0.L&&h0.L.ic==='垂杨柳', sz0=(big0?76:58)*(1+h0.tr*0.08);
    icoDraw(g,h0.ic,P.face*HERO_ART*0.3,-HERO_ART*0.42,sz0,{rot:P.face*(0.5-sw*0.9)+(big0?P.face*0.2:0),flip:P.face});
    if(h0.L&&h0.L.dual||h0.s&&LOOKS[h0.s.id]&&LOOKS[h0.s.id].dual) icoDraw(g,h0.ic,-P.face*HERO_ART*0.3,-HERO_ART*0.4,sz0*0.92,{rot:-P.face*(0.5-sw*0.7),flip:-P.face});
    else if(hands[1]) icoDraw(g,hands[1].ic,-P.face*HERO_ART*0.3,-HERO_ART*0.42,46*(1+hands[1].tr*0.08),{rot:-P.face*(0.45+sw*0.5),flip:-P.face});
    for(var hi=2;hi<hands.length&&hi<5;hi++) icoDraw(g,hands[hi].ic,-P.face*(8+(hi-2)*10),-HERO_ART*0.72,40,{rot:-P.face*(0.35+(hi-2)*0.3),alpha:0.95}); // 多出来的兵器插在背上
  }
  // 头饰装备
  if(E.head){ icoDraw(g,EQ_BY[E.head.id].icon,P.face*2,-HERO_ART*0.98,30,{flip:P.face}); }
  g.restore();
  // 护甲：品质色描边光
  if(E.arm){ g.globalCompositeOperation='lighter'; var ag=glowSpr(EQ_QC[E.arm.q],Math.round(HERO_ART*0.3)); g.globalAlpha=0.1; g.drawImage(ag.c,x-ag.s/2,y-HERO_ART*0.45-ag.s/2,ag.s,ag.s); g.globalCompositeOperation='source-over'; g.globalAlpha=1;
    icoDraw(g,EQ_BY[E.arm.id].icon,x-P.face*HERO_ART*0.34,y-HERO_ART*0.18,24,{alpha:0.95}); }
  if(E.acc){ icoDraw(g,EQ_BY[E.acc.id].icon,x+P.face*HERO_ART*0.5,y-HERO_ART*0.95+Math.sin(t*3)*4,24); }
  // 环绕法宝（非环绕类技能也绕身转一圈小件）
  for(var oi=0;oi<lk.orbit.length;oi++){ var ob=lk.orbit[oi], oa=t*2.2+oi/lk.orbit.length*6.283, orr=44+ob.tr*4; icoDraw(g,ob.ic,x+Math.cos(oa)*orr,y-HERO_ART*0.4+Math.sin(oa)*orr*0.45,22+ob.tr*3,{rot:oa}); }
  // 宠物类（跟在身后）
  for(var pi=0;pi<lk.pet.length;pi++){ var pt=lk.pet[pi]; if(pt.s.id==='hmfs') continue; var px=x-P.face*(46+pi*22), py=y-8-Math.abs(Math.sin(t*6+pi))*6; icoDraw(g,pt.ic,px,py,30+pt.tr*3,{anchor:'b',flip:P.face}); }
  g.restore(); y=hs[1]-(lift+bob)*HERO_K;
  // 头顶法宝环：所有已学技能的小图标都在这里转，保证学了的都看得见
  var all=lk.all, n=all.length; if(n){ var ry=y-HERO_H-14; for(var ai=0;ai<n;ai++){ var aa=t*0.9+ai/n*6.283, ax=x+Math.cos(aa)*(13+n*1.8), ay=ry+Math.sin(aa)*5; var front=Math.sin(aa)>0; icoDraw(g,all[ai].ic,ax,ay,front?15:12,{alpha:front?1:0.65}); } }
  // 头顶小血条（带数字）
  var bw=46, bxx=x-bw/2, byy=y-HERO_H-(n?34:12); g.fillStyle='rgba(0,0,0,0.6)'; g.fillRect(bxx-1,byy-1,bw+2,7); g.fillStyle=P.hp/P.hpMax<0.3?'#ff3b3b':'#f43f5e'; g.fillRect(bxx,byy,bw*Math.max(0,P.hp/P.hpMax),5);
  g.font='800 9px sans-serif'; g.textAlign='center'; g.lineWidth=2.5; g.strokeStyle='#000'; var ht=Math.ceil(P.hp)+'/'+Math.round(P.hpMax); g.strokeText(ht,x,byy-2); g.fillStyle='#fff'; g.fillText(ht,x,byy-2);
}

// ---------- 怪物类型（按原著分配，按关解锁） ----------
function mType(name,S){
  var t='walk';
  if(/火童|火鸦|火牛/.test(name)) t='fire'; else if(/蛇|蝎|蜘蛛|蜈蚣/.test(name)) t='poison'; else if(/骷髅/.test(name)) t='rock'; else if(/道童|罗汉|狐|精细鬼|伶俐虫/.test(name)) t='caster';
  else if(/蝙蝠|鹏雏/.test(name)) t='charge'; else if(/鼠|水妖|河鳖/.test(name)) t='bomb'; else if(/虎|狼|熊|牛|豹|狮|象|犀|罴/.test(name)) t='melee'; else if(/虾|蟹|猴|兵/.test(name)) t=Math.random()<0.5?'melee':'archer';
  if((t==='fire'||t==='poison'||t==='rock'||t==='archer')&&S<1) t='walk'; if(t==='bomb'&&S<2) t='walk'; if(t==='caster'&&S<3) t='walk'; if(t==='charge'&&S<1) t='walk'; if(t==='melee'&&S<1) t='walk';
  return t; }
var MT_N={fire:'喷火',poison:'吐毒',rock:'扔骨',archer:'射箭',caster:'妖法',charge:'冲锋',bomb:'自爆',melee:'连击',walk:''};
var warns=[]; // 预警：{k:'circle'|'line'|'arc', x,y,r | a,len,w, t,tt, dmg, c, end:fn}
function warn(o){ o.tt=o.t; warns.push(o); return o; }
function stageIdx(){ return run.loop*STAGES.length+run.stage; }
function power(){ // 玩家战力：技能等级 + 进化阶数 + 大技能/最终技能 + 装备品质 + 局外成长
  var p=0; run.slots.forEach(function(s){ if(s.kind==='base') p+=s.lvl+(s.branch>=0?3*s.blvl:0); else if(s.kind==='big') p+=8; else p+=15; });
  var E=run.eq||{}; for(var k in E) if(E[k]) p+=(E[k].q+1)*3; var u=save.up; for(var k2 in u) p+=u[k2]*0.5; return p; }
function bossHpRef(S){ // v0.4.2.4：首领血量参考线 = 玩家正常成长下的每秒伤害 × 目标击杀秒数
  // 玩家每秒伤害（老玩家自动打法实测拟合）：第1关约80，第8关约600，第13关约1200，第19关约1900，之后成长明显放缓（第34关约2800），轮回里每关只再涨0.3%（实测第3世玩家伤害基本到顶）
  var D19=80*Math.pow(1+0.35*18,1.6), D=S<=18?80*Math.pow(1+0.35*S,1.6):(S<=33?D19*(1+0.03*(S-18)):D19*1.45*(1+0.003*(S-33)));
  var T=(12+Math.min(S,12)*0.9)*(1+0.01*Math.max(0,S-33)); // 目标击杀：第1关约12秒→第13关起约23秒；轮回后每关再慢1%（第99关约38秒）
  return D*T; }
function diffMul(){ // v0.4.2.4：关卡阶梯 × 诅咒 × 天象 × 新手减免（局外成长没点满时怪物血量最多少三成）
  var S=stageIdx(), pw=power(), cur=1+(run.curse||0)*0.25, wm=run.weather&&run.weather.k==='血月'?1.3:1;
  var u=save.up||{}, us=(u.atk||0)+(u.hp||0)+(u.spd||0)+(u.pick||0)+(u.xp||0), nb=0.7+0.3*Math.min(1,us/35);
  return {hp:cur*wm*nb, dmg:cur*(wm>1?1.2:1), S:S, pw:pw}; }
var EBUL_CAP=140; // v0.4.2.4：小怪/精英的敌弹同屏上限（原来后期能到上千颗，满屏红点、主角被弹幕秒杀）
function ebulFire(e,a,sp,kind){ if(!e.boss&&ebul.length>=EBUL_CAP) return; var c={fire:'#ff7a1a',poison:'#84cc16',rock:'#e7d7b4',archer:'#fde68a',caster:'#c084fc'}[kind]||'#c084fc', fxk={fire:'fire',poison:'poison',rock:'rock',archer:'sword',caster:'shadow'}[kind]||'shadow';
  ebul.push({x:e.x,y:e.y-16,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,t:3.5,r:kind==='rock'?8:6,dmg:e.dmg*(kind==='poison'?0.7:0.9),c:c,fx:fxk,slow:kind==='poison'}); }
function typedAI(en,dt,dx,dy,d,vx,vy,sp){ // 返回 [vx,vy,sp] 或 null（走默认）
  var T=en.mt; if(!T||T==='walk') return null;
  if(en.wind>0){ en.wind-=dt; en.sq=0.18; if(en.wind<=0&&en.onWind){ var f=en.onWind; en.onWind=null; f(); } return [0,0,0]; }
  if(en.combo>0){ en.comboT-=dt; if(en.comboT<=0){ en.combo--; en.comboT=0.26; en.atk=0.22; var ddx=P.x-en.x,ddy=P.y-en.y; if(ddx*ddx+ddy*ddy<(en.r+P.r+46)*(en.r+P.r+46)) hurtPlayer(en.dmg*0.9); } return [vx,vy,sp*0.35]; }
  switch(T){
  case 'fire': case 'poison': case 'rock': case 'archer':
    if(d<260){ var away=d<170?-0.7:0.15; if(en.at<=0){ en.at=2.6+Math.random()*1.2; var a=Math.atan2(dy,dx); en.wind=0.55; warn({k:'line',x:en.x,y:en.y,a:a,len:300,w:12,t:0.55,c:en.mt==='poison'?'#84cc16':'#ff5a3a'}); en.onWind=function(){ ebulFire(en,a,230,T); if(stageIdx()>=6){ ebulFire(en,a-0.22,220,T); ebulFire(en,a+0.22,220,T);} en.atk=0.3; }; }
      var sx=-dy/d; return [vx*away+sx*0.6*Math.sin(en.ph*0.3),vy*away+(dx/d)*0.6*Math.sin(en.ph*0.3),sp*0.8]; }
    return null;
  case 'melee':
    if(d<en.r+P.r+50&&en.at<=0){ en.at=2.4+Math.random(); en.wind=0.45; var a2=Math.atan2(dy,dx); warn({k:'arc',x:en.x,y:en.y,a:a2,r:en.r+70,t:0.45,c:'#ff3b3b'}); en.onWind=function(){ en.combo=2+(stageIdx()>=8?1:0); en.comboT=0; }; return [0,0,0]; }
    return null;
  case 'charge':
    if(en.dash>0){ en.dash-=dt; return [en.dvx,en.dvy,sp*3.2]; }
    if(d<320&&en.at<=0){ en.at=3+Math.random(); var a3=Math.atan2(dy,dx); en.wind=0.6; warn({k:'line',x:en.x,y:en.y,a:a3,len:360,w:en.r*2+10,t:0.6,c:'#ff9f1c'}); en.onWind=function(){ en.dash=0.5; en.dvx=Math.cos(a3); en.dvy=Math.sin(a3); }; return [0,0,0]; }
    return null;
  case 'bomb':
    if(d<70&&!en.fuse){ en.fuse=1; en.wind=0.8; warn({k:'circle',x:en.x,y:en.y,r:80,t:0.8,c:'#ff4d1a'}); en.onWind=function(){ var ddx=P.x-en.x,ddy=P.y-en.y; if(ddx*ddx+ddy*ddy<90*90) hurtPlayer(en.dmg*2.6); boomFx(en.x,en.y,90,'#ff7a1a'); en.hp=0; killEnemy(en); }; return [0,0,0]; }
    return [vx,vy,sp*1.15];
  case 'caster':
    if(d<300){ if(en.at<=0){ en.at=3.6+Math.random()*1.5; var r=Math.random(), S=stageIdx();
        if(r<0.3){ var px=P.x+P.vx*0.5, py=P.y+P.vy*0.5; warn({k:'circle',x:px,y:py,r:75,t:1.0,dmg:en.dmg*2,c:'#c084fc'}); }
        else if(r<0.5&&S>=4){ var wl=waveList(); for(var i=0;i<3;i++){ var m=spawnEnemy(wl[i%wl.length],0,en.x+(Math.random()-0.5)*70,en.y+(Math.random()-0.5)*70); } rings.push({x:en.x,y:en.y,r:80,t:0.4,c:'#c084fc',big:true}); }
        else if(r<0.65){ warn({k:'circle',x:P.x,y:P.y,r:90,t:0.9,c:'#60a5fa',slowZone:3}); }
        else if(r<0.82){ var hs=query(en.x,en.y,170); for(var j=0;j<hs.length&&j<8;j++){ if(hs[j]!==en&&!hs[j].boss&&!(hs[j].shield>0)&&!hs[j].noShT){ hs[j].shield=hs[j].hpMax*0.3; hs[j].noShT=1; } } rings.push({x:en.x,y:en.y,r:170,t:0.4,c:'#fde68a',big:true}); }
        else { var hs2=query(en.x,en.y,170); for(var j2=0;j2<hs2.length&&j2<8;j2++) if(!hs2[j2].boss) hs2[j2].hp=Math.min(hs2[j2].hpMax,hs2[j2].hp+hs2[j2].hpMax*0.25); rings.push({x:en.x,y:en.y,r:170,t:0.4,c:'#86efac',big:true}); }
        en.atk=0.4; }
      return [vx*(d<200?-0.6:0.1),vy*(d<200?-0.6:0.1),sp*0.8]; }
    return null;
  }
  return null; }
function bossAI(en,dt,dx,dy,d){ // 首领：三阶段，招式越来越密
  var ph=en.hp<en.hpMax*0.33?3:(en.hp<en.hpMax*0.66?2:1);
  if(ph!==en.phase){ en.phase=ph; if(ph>1){ bigBanner((en.adv?'奇遇首领':'首领')+' · Phase '+ph,en.def.name+'暴怒了',true); run.shake=Math.max(run.shake,12); shockwave(en.x,en.y,'#ff4d4d',260,false); } }
  if(en.wind>0){ en.wind-=dt; if(en.wind<=0&&en.onWind){ var f=en.onWind; en.onWind=null; f(); } return [0,0]; }
  if(en.dash>0){ en.dash-=dt; return [en.dvx*en.spd*4,en.dvy*en.spd*4]; }
  en.at-=dt*(1+(ph-1)*0.45)*(en.adv?1.3:1);
  if(en.at<=0){ en.at=2.4; en.pat=((en.pat||0)+1)%4; var a=Math.atan2(dy,dx), nb=12+Math.min(14,stageIdx())+ph*4;
    if(en.pat===0){ en.wind=0.5; warn({k:'circle',x:en.x,y:en.y,r:60,t:0.5,c:'#c084fc'}); en.onWind=function(){ for(var i=0;i<nb;i++){ var ba=i/nb*6.283+run.t; ebul.push({x:en.x,y:en.y-20,vx:Math.cos(ba)*150,vy:Math.sin(ba)*150,t:4,r:7,dmg:en.dmg*0.55,c:'#c084fc',fx:'shadow'}); } if(ph>=3) setTimeout(function(){ if(!en.alive) return; for(var i=0;i<nb;i++){ var ba=(i+0.5)/nb*6.283+run.t; ebul.push({x:en.x,y:en.y-20,vx:Math.cos(ba)*120,vy:Math.sin(ba)*120,t:4,r:7,dmg:en.dmg*0.55,c:'#ff7a1a',fx:'fire'}); } },350); }; }
    else if(en.pat===1){ var n=2+ph; for(var k=0;k<n;k++){ var px=P.x+(k?(Math.random()-0.5)*220:P.vx*0.4), py=P.y+(k?(Math.random()-0.5)*220:P.vy*0.4); warn({k:'circle',x:px,y:py,r:80,t:1.0+k*0.12,dmg:en.dmg*1.5,c:'#ff3b3b'}); } }
    else if(en.pat===2){ en.wind=0.7; warn({k:'line',x:en.x,y:en.y,a:a,len:520,w:en.r*2+16,t:0.7,c:'#ff9f1c'}); en.onWind=function(){ en.dash=0.55; en.dvx=Math.cos(a); en.dvy=Math.sin(a); }; }
    else { var wl=waveList(); for(var s=0;s<3+ph*2;s++) spawnEnemy(wl[s%wl.length],0,en.x+(Math.random()-0.5)*120,en.y+(Math.random()-0.5)*120); rings.push({x:en.x,y:en.y,r:140,t:0.4,c:'#a78bfa',big:true}); }
    en.atk=0.4; }
  var sp=en.spd*(en.slow>0?0.5:1); return [dx/d*sp,dy/d*sp]; }
function updWarns(dt){
  for(var i=warns.length-1;i>=0;i--){ var w=warns[i]; w.t-=dt; if(w.t>0) continue;
    if(w.dmg&&w.k==='circle'){ var dx=P.x-w.x,dy=P.y-w.y; if(dx*dx+dy*dy<(w.r+P.r)*(w.r+P.r)) hurtPlayer(w.dmg); boomFx(w.x,w.y,w.r,w.c); }
    if(w.slowZone){ zones.push({x:w.x,y:w.y,r:w.r,t:w.slowZone,c:w.c}); }
    warns[i]=warns[warns.length-1]; warns.pop(); }
  for(var j=zones.length-1;j>=0;j--){ var z=zones[j]; z.t-=dt; var zx=P.x-z.x, zy=P.y-z.y; if(zx*zx+zy*zy<z.r*z.r){ P.slowT=Math.max(P.slowT||0,0.3); } if(z.t<=0){ zones.splice(j,1); } }
}
var zones=[], booms=[];
function boomFx(x,y,r,c){ // 大爆炸：火球 + 冲击环 + 碎屑 + 屏震
  booms.push({x:x,y:y,r:r,t:0.45,c:c||'#ff7a1a'}); if(booms.length>8) booms.shift();
  var n=Q.level>=2?8:(Q.level===1?5:2); for(var i=0;i<n;i++) spark(x,y,i%3?(c||'#ff9f1c'):'#fff3b0',260+r,10);
  if(save.set.shake&&r>=90) run.shake=Math.max(run.shake,Math.min(10,r/12)); if(r>=80) sfx('boom'); }
function drawWarns(g,t){
  for(var i=0;i<zones.length;i++){ var z=zones[i], zs=toS(z.x,z.y); g.fillStyle='rgba(96,165,250,0.07)'; g.strokeStyle='rgba(147,197,253,0.45)'; g.lineWidth=1.2; g.beginPath(); g.ellipse(zs[0],zs[1],z.r,z.r*0.6,0,0,6.283); g.fill(); g.stroke(); }
  for(var j=0;j<Math.min(warns.length,14);j++){ var w=warns[j], k=1-w.t/w.tt, s=toS(w.x,w.y), pul=0.55+0.45*Math.sin(t*20);
    var wc=w.slowZone?'#7fb2ff':'#ff5a4a'; g.save(); g.globalAlpha=0.85; g.strokeStyle=wc; g.fillStyle=wc; g.lineWidth=1.5;
    if(w.k==='circle'){ g.translate(s[0],s[1]); g.scale(1,0.6); g.globalAlpha=0.08; g.beginPath(); g.arc(0,0,w.r,0,6.283); g.fill(); g.globalAlpha=0.18+0.1*pul; g.beginPath(); g.arc(0,0,w.r*k,0,6.283); g.fill(); g.globalAlpha=0.55; g.lineWidth=1.1; g.beginPath(); g.arc(0,0,w.r,0,6.283); g.stroke(); }
    else if(w.k==='line'){ g.translate(s[0],s[1]); g.rotate(w.a); g.globalAlpha=0.08; g.fillRect(0,-w.w/2,w.len,w.w); g.globalAlpha=0.2+0.1*pul; g.fillRect(0,-w.w/2,w.len*k,w.w); g.globalAlpha=0.55; g.lineWidth=1.1; g.strokeRect(0,-w.w/2,w.len,w.w); }
    else if(w.k==='arc'){ g.translate(s[0],s[1]); g.scale(1,0.6); g.beginPath(); g.moveTo(0,0); g.arc(0,0,w.r,w.a-0.9,w.a+0.9); g.closePath(); g.globalAlpha=0.06+0.12*k*pul; g.fill(); g.globalAlpha=0.55; g.lineWidth=1.1; g.stroke(); }
    g.restore(); }
}
// 顶部界面（含首领血条）底边：横幅、奥义字一律放在它下面，不压血条
var _hudY=0,_hudYt=-1;
function hudY(){ var n=performance.now(); if(n-_hudYt<250) return _hudY; _hudYt=n; _hudY=GUIDE_HUD;
  try{ var bb=$('bossbar'); if(bb&&!bb.classList.contains('hide')){ var r=bb.getBoundingClientRect(), a=app.getBoundingClientRect(); _hudY=Math.max(GUIDE_HUD, (r.bottom-a.top)/UIK+4); } }catch(e){}
  return _hudY; }
function drawBooms(g){
  g.globalCompositeOperation='lighter';
  for(var i=0;i<booms.length;i++){ var b=booms[i], k=1-b.t/0.45, s=toS(b.x,b.y), R=b.r*(0.4+k*0.9);
    var gr=g.createRadialGradient(s[0],s[1]-R*0.3,0,s[0],s[1]-R*0.3,R); gr.addColorStop(0,'rgba(255,240,200,'+(0.6*(1-k))+')'); gr.addColorStop(0.4,b.c); gr.addColorStop(1,'rgba(80,10,0,0)');
    R*=0.7; g.globalAlpha=Math.max(0,1-k*1.1)*0.4; g.fillStyle=gr; g.beginPath(); g.arc(s[0],s[1]-R*0.3,R,0,6.283); g.fill();
    g.globalAlpha*=0.6; g.strokeStyle=b.c; g.lineWidth=1.5*(1-k)+0.6; g.beginPath(); g.ellipse(s[0],s[1],b.r*(0.3+k*1.0),b.r*(0.3+k*1.0)*0.55,0,0,6.283); g.stroke(); }
  g.globalAlpha=1; g.globalCompositeOperation='source-over';
}

// ---------- 装备（本局持续生效，可带出存仓库） ----------
var EQ_SLOTS=[['wpn','兵器'],['arm','护甲'],['head','头饰'],['acc','法宝'],['foot','鞋·坐骑']];
var EQ_SIL={wpn:'ui:双剑',arm:'eq:皮甲',head:'eq:战盔',acc:'eq:宝镜',foot:'eq:战靴'}; // 空槽灰色剪影
var EQ_SN={}; EQ_SLOTS.forEach(function(s){EQ_SN[s[0]]=s[1];});
var EQ_QN=['普通','稀有','史诗','传说'], EQ_QC=['#a3e635','#60a5fa','#c084fc','#fbbf24'], EQ_QM=[1,1.5,2.2,3.2];
var EQUIPS=[
 // 西游
 {id:'jgb_e',book:'xy',slot:'wpn',name:'如意金箍棒',icon:'prop:金箍棒',st:{dmg:0.12},sp:'传说：暴击伤害更高，暴击率 +8%',lg:{crit:0.08}},
 {id:'xyz_e',book:'xy',slot:'wpn',name:'降妖宝杖',icon:'prop:降妖杖',st:{dmg:0.09,armor:0.03}},
 {id:'szj',book:'xy',slot:'arm',name:'锁子黄金甲',icon:'eq:锁子黄金甲',st:{hp:30,armor:0.06},sp:'传说：受伤后 1 秒内再受伤减半',lg:{armor:0.06}},
 {id:'jsa',book:'xy',slot:'arm',name:'锦襕袈裟',icon:'prop:袈裟',st:{hp:20,regen:0.6}},
 {id:'fcg',book:'xy',slot:'head',name:'凤翅紫金冠',icon:'eq:凤翅紫金冠',st:{crit:0.05,dmg:0.04},sp:'传说：暴击率再 +6%',lg:{crit:0.06}},
 {id:'zjg',book:'xy',slot:'head',name:'紫金冠',icon:'eq:紫金冠',st:{xp:0.06,crit:0.03}},
 {id:'osl',book:'xy',slot:'foot',name:'藕丝步云履',icon:'eq:藕丝步云履',st:{spd:0.08},sp:'传说：移速再 +8%',lg:{spd:0.08}},
 {id:'blm',book:'xy',slot:'foot',name:'白龙马',icon:'prop:白马',mount:1,st:{spd:0.1,hp:10}},
 {id:'zjl_e',book:'xy',slot:'acc',name:'紫金铃',icon:'prop:紫金铃',st:{dmg:0.06,pick:0.15},sp:'传说：伤害再 +8%',lg:{dmg:0.08}},
 {id:'hhl_e',book:'xy',slot:'acc',name:'火葫芦',icon:'eq:火葫芦',st:{burn:0.25,dmg:0.04}},
 {id:'zyj_e',book:'xy',slot:'acc',name:'照妖宝镜',icon:'eq:宝镜',st:{crit:0.04,pick:0.1}},
 // 三国
 {id:'qgj',book:'sg',slot:'wpn',name:'青釭剑',icon:'prop:青釭剑',st:{dmg:0.12},sp:'传说：削铁如泥，伤害再 +10%',lg:{dmg:0.1}},
 {id:'ytj',book:'sg',slot:'wpn',name:'倚天剑',icon:'prop:倚天剑',st:{dmg:0.1,crit:0.03}},
 {id:'lp',book:'sg',slot:'arm',name:'关公绿袍',icon:'eq:绿袍',st:{hp:28,armor:0.04}},
 {id:'tj',book:'sg',slot:'arm',name:'藤甲',icon:'prop:藤甲',st:{armor:0.1}},
 {id:'hpf',book:'sg',slot:'arm',name:'百花战袍',icon:'eq:红披风',st:{hp:20,dmg:0.05}},
 {id:'zk',book:'sg',slot:'head',name:'束发紫金冠',icon:'eq:战盔',st:{hp:15,crit:0.04}},
 {id:'htk',book:'sg',slot:'head',name:'虎头盔',icon:'eq:虎头盔',st:{armor:0.05,dmg:0.04}},
 {id:'ct',book:'sg',slot:'foot',name:'赤兔马',icon:'prop:赤兔',mount:1,st:{spd:0.14,dmg:0.04},sp:'传说：人中吕布，马中赤兔，移速再 +8%',lg:{spd:0.08}},
 {id:'dl',book:'sg',slot:'foot',name:'的卢马',icon:'eq:的卢',mount:1,st:{spd:0.12,hp:10}},
 {id:'jy',book:'sg',slot:'foot',name:'绝影马',icon:'eq:乌骓',mount:1,st:{spd:0.12,crit:0.02}},
 {id:'yx',book:'sg',slot:'acc',name:'传国玉玺',icon:'prop:玉玺',st:{xp:0.08,dmg:0.05},sp:'传说：经验再 +10%',lg:{xp:0.1}},
 {id:'jn',book:'sg',slot:'acc',name:'锦囊',icon:'prop:锦囊',st:{pick:0.2,regen:0.3}},
 // 水浒
 {id:'czg',book:'sh',slot:'wpn',name:'水磨禅杖',icon:'prop:禅杖',st:{dmg:0.12,hp:10},sp:'传说：伤害再 +10%',lg:{dmg:0.1}},
 {id:'sb',book:'sh',slot:'wpn',name:'哨棒',icon:'prop:哨棒',st:{dmg:0.08,spd:0.03}},
 {id:'jzf',book:'sh',slot:'wpn',name:'金蘸斧',icon:'prop:金蘸斧',st:{dmg:0.11}},
 {id:'ylj',book:'sh',slot:'arm',name:'雁翎锁子甲',icon:'prop:雁翎甲',st:{hp:25,armor:0.07},sp:'传说：护甲再 +6%',lg:{armor:0.06}},
 {id:'pj',book:'sh',slot:'arm',name:'牛皮甲',icon:'eq:皮甲',st:{hp:22,armor:0.03}},
 {id:'dl2',book:'sh',slot:'head',name:'范阳斗笠',icon:'eq:斗笠',st:{crit:0.04,spd:0.03}},
 {id:'zx',book:'sh',slot:'foot',name:'神行甲马',icon:'prop:甲马符',st:{spd:0.15},sp:'传说：日行八百里，移速再 +8%',lg:{spd:0.08}},
 {id:'zx2',book:'sh',slot:'foot',name:'虎皮战靴',icon:'eq:战靴',st:{spd:0.08,armor:0.03}},
 {id:'yd',book:'sh',slot:'acc',name:'碧玉带',icon:'eq:玉带',st:{hp:15,regen:0.4}},
 {id:'mzc',book:'sh',slot:'acc',name:'明珠串',icon:'eq:明珠串',st:{pick:0.15,xp:0.05}},
 {id:'yp',book:'sh',slot:'acc',name:'燕青玉佩',icon:'eq:玉佩',st:{crit:0.05}},
 {id:'jhl',book:'sh',slot:'acc',name:'酒葫芦',icon:'prop:酒葫芦',st:{dmg:0.06,regen:0.3}}
];
var EQ_BY={}; EQUIPS.forEach(function(e){EQ_BY[e.id]=e;});
var ST_N={dmg:'伤害',hp:'生命',armor:'护甲',crit:'暴击',spd:'移速',pick:'拾取',xp:'经验',regen:'回血',burn:'灼烧'};
function eqStats(inst,half){ var d=EQ_BY[inst.id], m=EQ_QM[inst.q]*(half?0.5:1), o={}; for(var k in d.st) o[k]=d.st[k]*m; if(inst.q>=3&&d.lg) for(var k2 in d.lg) o[k2]=(o[k2]||0)+d.lg[k2]*(half?0.5:1); return o; }
function eqStatTxt(inst,half){ var o=eqStats(inst,half), a=[]; for(var k in o){ var v=o[k]; a.push(ST_N[k]+' +'+(k==='hp'?Math.round(v):(k==='regen'?v.toFixed(1)+'/秒':Math.round(v*100)+'%'))); } return a.join('，'); }
function eqHTML(inst,size){ var d=EQ_BY[inst.id]; return '<span class="eqb q'+inst.q+'">'+iconHTML(d.icon,size||40)+(inst.ins?'<em>'+iconHTML('ui:盾',11)+'</em>':'')+'</span>'; }
function rollEq(minQ,book,slot){ var pool=EQUIPS.filter(function(e){return (!book||e.book===book)&&(!slot||e.slot===slot);}); var d=pool[Math.floor(Math.random()*pool.length)];
  var r=Math.random()*(1-(run&&run.curse?run.curse*0.08:0)), q=r<0.06?3:(r<0.22?2:(r<0.52?1:0)); q=Math.max(q,minQ||0); return {id:d.id,q:q,uid:Date.now().toString(36)+Math.random().toString(36).slice(2,6)}; }
function applyEqStats(){ var E=run.eq||{}, o={}; for(var k in E){ if(!E[k]) continue; var s=eqStats(E[k],run.eqHalf); for(var k2 in s) o[k2]=(o[k2]||0)+s[k2]; } return o; }
function dropEq(x,y,minQ){ var inst=rollEq(minQ,curBook()); items.push({x:x,y:y,eq:inst,age:0,t:1e9}); } // v0.4.1.1：装备掉地上不会过期消失
function eqPickup(inst){ // 开宝演出 + 穿上 / 放行囊 比较
  state='levelup'; sfx('big'); var d=EQ_BY[inst.id], cur=run.eq[d.slot]; save.eqSeen=save.eqSeen||{}; save.eqSeen[inst.id]=1;
  var h='<div class="chestfx q'+inst.q+'"><div class="rays"></div>'+iconHTML(d.icon,96)+'</div><div class="h2" style="color:'+EQ_QC[inst.q]+'">'+EQ_QN[inst.q]+' · '+d.name+'</div><div class="sub" style="margin:0 0 8px">'+EQ_SN[d.slot]+'　'+eqStatTxt(inst)+(inst.q>=3&&d.sp?'<br><b style="color:#fbbf24">'+d.sp+'</b>':'')+'</div>';
  if(cur){ var cd=EQ_BY[cur.id]; h+='<div class="cmp"><div>'+eqHTML(cur,34)+'<b>身上：'+cd.name+'</b><small>'+EQ_QN[cur.q]+'　'+eqStatTxt(cur,run.eqHalf)+'</small></div></div>'; }
  h+='<button class="btn gold" id="bWear">'+(cur?'换上（旧的放进行囊）':'穿上')+'</button><button class="btn" id="bBag">放进行囊（撤离时一起带走）</button>';
  showPanel(h,'lv');
  $('bWear').onclick=function(){ if(cur) run.bag.push(cur); run.eq[d.slot]=inst; afterEq(); };
  $('bBag').onclick=function(){ run.bag.push(inst); afterEq(); };
  function afterEq(){ sfx('click'); recomputeStats(); renderEqbar(); lookCache.o=null; hidePanel(); state='play'; }
}
function renderEqbar(){ var el=$('eqbar'); if(!el||!run) return; el.innerHTML=EQ_SLOTS.map(function(s){ var it=run.eq[s[0]]; return '<div class="eqs'+(it?' q'+it.q:'')+'">'+(it?iconHTML(EQ_BY[it.id].icon,24):iconHTML(EQ_SIL[s[0]],24,'sil'))+(it&&it.ins?'<em>'+iconHTML('ui:盾',11)+'</em>':'')+'</div>'; }).join('')+(run.bag.length?'<div class="eqs bagc">'+iconHTML('ui:宝箱',22)+'<b>'+run.bag.length+'</b></div>':'')+(run.eqHalf?'<div class="eqs half">减半</div>':''); }

// ---------- 存档快照（搜打撤：关卡开头自动存 / 中途存档退出） ----------
function snap(){ return {hero:HD.id,stage:run.stage,loop:run.loop,t:run.t,kills:run.kills,coins:run.coins,lvl:P.lvl,xp:P.xp,hp:P.hp/P.hpMax,
  slots:run.slots.map(function(s){return {k:s.kind,id:s.id,l:s.lvl,b:s.branch,bl:s.blvl};}), eq:JSON.parse(JSON.stringify(run.eq)), bag:JSON.parse(JSON.stringify(run.bag)),
  half:run.eqHalf, advN:run.advN, curse:run.curse, revived:P.revived, freeRev:P.freeRev||0, frag:run.frag, pets:run.pets.map(function(p){return p.id;}), relics:run.relics.slice(), bless:JSON.parse(JSON.stringify(run.bless)), deep:run.deep, best:run.bestCombo, firstEvo:run.firstEvo, firstBig:run.firstBig}; }
function saveActive(o){ save.active=o; persist(); }
function restoreRun(o){
  save.hero=o.hero; newRun(); run.slots=[];
  o.slots.forEach(function(x){ var inst; if(x.k==='base'){ inst=addSkill(x.id); inst.lvl=x.l; inst.branch=x.b; inst.blvl=x.bl; if(x.b>=0) inst.name=SK[x.id].branches[x.b].name; }
    else { var d=x.k==='big'?BIG[x.id]:FIN[x.id]; inst={kind:x.k,id:x.id,type:d.type,fx:d.fx,lvl:1,branch:-1,blvl:0,t:0,ang:0,color:x.k==='final'?'#ff4d4d':'#ffc233',name:d.name}; run.slots.push(inst); }
    calcParams(inst); });
  run.stage=o.stage; run.loop=o.loop; run.t=o.t; run.kills=o.kills; run.coins=o.coins; P.lvl=o.lvl; P.xp=o.xp; P.xpNext=xpNeed(P.lvl);
  run.eq=o.eq||{}; run.bag=o.bag||[]; run.eqHalf=o.half; run.advN=o.advN||0; run.curse=o.curse||0; P.revived=o.revived||0; P.freeRev=o.freeRev||0; run.frag=o.frag||0; run.relics=o.relics||[]; run.bless=o.bless||{}; run.deep=o.deep||0; run.bestCombo=o.best||0; run.firstEvo=o.firstEvo||0; run.firstBig=o.firstBig||0;
  run.pets=[]; (o.pets||[]).forEach(function(id){ addPet(id,true); });
  recomputeStats(); P.hp=Math.max(1,P.hpMax*(o.hp||1)); }

// ---------- 伙伴（自动帮打、小技能、可爱外观） ----------
var PETS={
  long:{name:'小白龙幼龙',icon:'ex:小白龙幼龙',book:'xy',desc:'吐水弹打最近的妖怪'},
  tudi:{name:'土地公',icon:'ex:土地公',book:'xy',desc:'每6秒拄拐砸地，回一点血'},
  qinwei:{name:'亲卫',icon:'ex:亲卫',book:'sg',desc:'挺枪突刺身边的妖怪'},
  shiqian:{name:'鼓上蚤时迁',icon:'ex:时迁',book:'sh',desc:'满地捡宝、偷铜钱，拾取范围更大'}
};
function addPet(id,quiet){ if(!run.pets) run.pets=[]; if(run.pets.some(function(p){return p.id===id;})) return; run.pets.push({id:id,x:P.x-40,y:P.y,t:1,a:0}); save.petSeen=save.petSeen||{}; save.petSeen[id]=1; if(!quiet){ bigBanner('伙伴加入',PETS[id].name,false); sfx('lvl'); } }
function updPets(dt){ (run.pets||[]).forEach(function(p,i){ var tx=P.x-P.face*(50+i*30), ty=P.y+18+i*8; p.x+=(tx-p.x)*Math.min(1,dt*5); p.y+=(ty-p.y)*Math.min(1,dt*5); p.t-=dt; p.a+=dt;
  if(p.t>0) return; var S=stageIdx(), dm=(12+S*6)*P.dmgMul;
  if(p.id==='long'){ p.t=0.9; var tg=nearest(p.x,p.y,360); if(tg){ var a=Math.atan2(tg.y-p.y,tg.x-p.x); projs.push({x:p.x,y:p.y-20,vx:Math.cos(a)*460,vy:Math.sin(a)*460,r:7,dmg:dm,p:{},pierce:2,t:1,c:'#7dd3fc',fx:'water',hit:[],kind:'bolt',sg:{t:1,hit:1,c:'#7dd3fc',c2:'#e0f2fe',c3:'#38bdf8',trail:1,ch:'水'}}); } }
  else if(p.id==='tudi'){ p.t=6; P.hp=Math.min(P.hpMax,P.hp+P.hpMax*0.04); healTxt(P.hpMax*0.04); var hs=query(p.x,p.y,120).slice(); for(var k=0;k<hs.length;k++) hurt(hs[k],dm*2,null,(hs[k].x-p.x)*2,(hs[k].y-p.y)*2); rings.push({x:p.x,y:p.y,r:120,t:0.4,c:'#fde68a',big:true}); }
  else if(p.id==='qinwei'){ p.t=0.7; var hs2=query(p.x,p.y,90).slice(); for(var k2=0;k2<hs2.length&&k2<4;k2++){ hurt(hs2[k2],dm*1.2,null,(hs2[k2].x-p.x),(hs2[k2].y-p.y)); hitFx(hs2[k2].x,hs2[k2].y-20,{t:1,hit:2,c:'#e5e7eb',c2:'#fff',c3:'#94a3b8',trail:2,ch:'枪'}); } p.lunge=0.2; }
  else if(p.id==='shiqian'){ p.t=0.5; gems.forEach(function(g){ var dx=g.x-p.x,dy=g.y-p.y; if(dx*dx+dy*dy<200*200) g.mag=true; }); }
}); }
function drawPets(g,t){ (run.pets||[]).forEach(function(p,i){ var s=toS(p.x,p.y), b=Math.abs(Math.sin(t*7+i))*7; g.fillStyle='rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(s[0],s[1],14,5,0,0,6.283); g.fill();
  icoDraw(g,PETS[p.id].icon,s[0],s[1]-b,44*(1+Math.sin(t*7+i)*0.04),{anchor:'b',flip:P.face}); }); }

// ---------- 地图物件：可破坏物 / 奇遇入口 / 商人 / 祭坛 / 路遇事件 / 伙伴笼 / 秘境宝箱 / 隐藏宝箱 ----------
var props=[]; // {k, x,y, ...}
var ADV_KIND={xy:[['古寺','荒野古寺'],['妖洞','妖洞'],['古井','古井'],['仙府','仙府']],sg:[['营寨','敌军营寨'],['营寨','古战场']],sh:[['山寨','山寨'],['山寨','十字坡酒店']]};
var BREAK_IC={xy:['ex:石灯','ex:树桩','ex:木箱'],sg:['ex:木箱','ex:石灯','ex:酒坛'],sh:['ex:酒坛','ex:木箱','ex:树桩']};
function placeAround(dist){ var a=Math.random()*6.283; return [P.x+Math.cos(a)*dist,P.y+Math.sin(a)*dist*0.8]; }
function stageProps(){ // 每关开头布置：可破坏物、隐藏宝箱，概率出商人 / 祭坛 / 路遇 / 伙伴 / 奇遇
  props=props.filter(function(p){return p.k==='frag_chest';});
  var bk=curBook(), S=stageIdx();
  for(var i=0;i<10;i++){ var pp=placeAround(160+Math.random()*520); props.push({k:'brk',x:pp[0],y:pp[1],ic:BREAK_IC[bk][i%3],hp:1}); }
  var hc=placeAround(520+Math.random()*200); props.push({k:'hide',x:hc[0],y:hc[1]});
  run.stageEv={merchant:S>=1&&Math.random()<0.45,altar:S>=1&&Math.random()<0.38,event:S>=1&&Math.random()<0.4,pet:(run.pets.length<2&&(S===1||S===4||Math.random()<0.15)),adv:(run.advN<3&&S>=1&&(S===1||run.forceAdv||Math.random()<0.5))}; run.forceAdv=0;
}
function spawnStageEv(){ // 关卡进行中按时间放出（避免一开局全挤在一起）
  var ev=run.stageEv; if(!ev) return; var tt=run.stageT;
  if(ev.adv&&tt>8){ ev.adv=false; var o=ADV_KIND[curBook()], c=o[Math.floor(Math.random()*o.length)], pp=placeAround(380); props.push({k:'adv',x:pp[0],y:pp[1],ic:'eq:'+c[0],nm:c[1],t:75}); run.advN++; toast('奇遇出现：'+c[1]+'（跟着屏幕边上的金色箭头走）',3200); sfx('lvl'); }
  if(ev.merchant&&tt>16){ ev.merchant=false; var p1=placeAround(300); props.push({k:'shop',x:p1[0],y:p1[1],t:30}); toast('行脚商人来了'); }
  if(ev.altar&&tt>22){ ev.altar=false; var p2=placeAround(320); props.push({k:'altar',x:p2[0],y:p2[1],t:30}); }
  if(ev.event&&tt>12){ ev.event=false; var p3=placeAround(280); props.push({k:'event',x:p3[0],y:p3[1],t:30,e:pickEvent()}); }
  if(ev.pet&&tt>5){ ev.pet=false; var ids=Object.keys(PETS).filter(function(k){return PETS[k].book===curBook()&&!run.pets.some(function(p){return p.id===k;});}); if(ids.length){ var p4=placeAround(260); props.push({k:'pet',x:p4[0],y:p4[1],id:ids[Math.floor(Math.random()*ids.length)],t:40}); } }
}
var EVENTS={
 xy:[{n:'白骨精化作村姑',ic:'prop:蟠桃',q:'村姑提着饭篮拦路：“长老，吃口斋饭吧？”',a:['吃（回满血，但三成可能中尸毒掉两成血）','不吃（师父念经，得一件照妖镜道具）'],f:[function(){ if(Math.random()<0.3){ P.hp=Math.max(1,P.hp-P.hpMax*0.2); toast('是白骨精！中了尸毒'); } else { P.hp=P.hpMax; toast('斋饭真香，满血！'); } },function(){ dropItem(P.x+40,P.y,1,'zyj',true); }]},
     {n:'土地公冒头',ic:'ex:土地公',q:'土地公从地里钻出来：“大圣，小老儿这儿有两样宝贝，只能挑一样。”',a:['要铜钱（+60）','要指路（下一关的奇遇必出）'],f:[function(){ run.coins+=60; },function(){ run.forceAdv=1; toast('下一关必有奇遇'); }]}],
 sg:[{n:'煮酒论英雄',ic:'prop:青梅酒壶',q:'曹操摆下青梅酒：“天下英雄，唯使君与操耳。”',a:['举杯痛饮（伤害 +12%，移速 -5%）','闻雷失箸（移速 +10%）'],f:[function(){ run.bless.dmg=(run.bless.dmg||0)+0.12; run.bless.spd=(run.bless.spd||0)-0.05; recomputeStats(); },function(){ run.bless.spd=(run.bless.spd||0)+0.1; recomputeStats(); }]},
     {n:'锦囊妙计',ic:'prop:锦囊',q:'路边捡到一只锦囊，写着“危急时拆开”。',a:['现在就拆（随机一件稀有装备）','留着（复活机会 +1 次）'],f:[function(){ dropEq(P.x+50,P.y,1); },function(){ P.freeRev=(P.freeRev||0)+1; P.revived=Math.max(0,P.revived-1); toast('多了一次免广告复活机会'); }]}],
 sh:[{n:'孙二娘的酒',ic:'ex:酒坛',q:'十字坡酒店，孙二娘端来一碗酒：“客官，尝尝本店的招牌？”',a:['喝（七成伤害 +15%，三成被麻翻掉三成血）','不喝（掀桌子，铜钱 +40）'],f:[function(){ if(Math.random()<0.3){ P.hp=Math.max(1,P.hp-P.hpMax*0.3); toast('蒙汗药！'); } else { run.bless.dmg=(run.bless.dmg||0)+0.15; recomputeStats(); toast('好酒！伤害提升'); } },function(){ run.coins+=40; }]},
     {n:'宋江仗义疏财',ic:'prop:金元宝',q:'及时雨宋江拍着你肩膀：“兄弟，盘缠够不够？”',a:['收下（铜钱 +50）','请他喝酒（回满血）'],f:[function(){ run.coins+=50; },function(){ P.hp=P.hpMax; }]}]
};
function pickEvent(){ var a=EVENTS[curBook()]; return a[Math.floor(Math.random()*a.length)]; }
function openEvent(pr){ var e=pr.e; state='levelup'; var h='<div class="evhead">'+iconHTML(e.ic,72)+'</div><div class="h2">路遇 · '+e.n+'</div><div class="sub" style="margin:0 0 10px">'+e.q+'</div>';
  h+='<button class="btn gold" id="bE0">'+e.a[0]+'</button><button class="btn" id="bE1">'+e.a[1]+'</button>'; showPanel(h,'lv');
  [0,1].forEach(function(i){ $('bE'+i).onclick=function(){ sfx('click'); e.f[i](); hidePanel(); state='play'; }; }); }
function openShop(){ state='levelup'; var S=stageIdx(), it=ITEMS.filter(function(z){return z.tier===1;}), pick=it[Math.floor(Math.random()*it.length)], eq=rollEq(1,curBook());
  var offers=[{ic:'item:'+pick.id,nm:pick.name,ds:pick.desc,c:30,f:function(){ useItem(pick,P.x,P.y); }},{ic:EQ_BY[eq.id].icon,nm:EQ_QN[eq.q]+'·'+EQ_BY[eq.id].name,ds:EQ_SN[EQ_BY[eq.id].slot]+'　'+eqStatTxt(eq),c:80+eq.q*30,f:function(){ eqPickup(eq); return true; }},{ic:'ui:升级',nm:'技能刷新',ds:'立刻再升一次级（三选一）',c:60,f:function(){ run.pendingLv++; }},{ic:'item:pt',nm:'蟠桃',ds:'回满血',c:25,f:function(){ P.hp=P.hpMax; }}];
  var h='<div class="evhead">'+iconHTML('ex:商人',80)+'</div><div class="h2">行脚商人</div><div class="coins">'+iconHTML('ui:铜钱',18)+' 本局铜钱 '+run.coins+'</div><div class="cards">';
  offers.forEach(function(o,i){ h+='<div class="card'+(run.coins<o.c?' dim':'')+'" data-i="'+i+'"><div class="ic">'+iconHTML(o.ic,44)+'</div><div class="tx"><div class="nm">'+o.nm+'<span class="tag">'+iconHTML('ui:铜钱',12)+o.c+'</span></div><div class="ds">'+o.ds+'</div></div></div>'; });
  h+='</div><button class="btn" id="bLeave">走了</button>'; showPanel(h,'lv');
  bindCards(function(i){ var o=offers[i]; if(run.coins<o.c){ toast('铜钱不够'); return; } run.coins-=o.c; sfx('lvl'); var keep=o.f(); if(!keep){ hidePanel(); state='play'; } });
  $('bLeave').onclick=function(){ hidePanel(); state='play'; }; }
var BLESS=[['伤害 +10%',function(){run.bless.dmg=(run.bless.dmg||0)+0.1;}],['移速 +10%',function(){run.bless.spd=(run.bless.spd||0)+0.1;}],['拾取范围 +40%',function(){run.bless.pick=(run.bless.pick||0)+0.4;}],['每秒回血 +1.5',function(){run.bless.regen=(run.bless.regen||0)+1.5;}],['暴击率 +8%',function(){run.bless.crit=(run.bless.crit||0)+0.08;}]];
var CURSE=[['诅咒：妖怪伤害 +20%（本关）',function(){run.cursedT=STAGE_LEN;}],['诅咒：移速 -10%（本关）',function(){run.bless.spd=(run.bless.spd||0)-0.1; run.cursedSpdT=STAGE_LEN;}]];
function openAltar(){ state='levelup'; var h='<div class="evhead">'+iconHTML('ex:祭坛',84)+'</div><div class="h2">血祭坛</div><div class="sub" style="margin:0 0 10px">祭坛上刻着：“舍得舍得，有舍才有得。”两样只能选一样。</div>';
  h+='<button class="btn gold" id="bA0">献血：扣三成生命，本局伤害 +15%</button><button class="btn" id="bA1">献 40 铜钱：七成得祝福、三成被诅咒</button><button class="btn sm" id="bA2">不献</button>'; showPanel(h,'lv');
  $('bA0').onclick=function(){ P.hp=Math.max(1,P.hp-P.hpMax*0.3); run.bless.dmg=(run.bless.dmg||0)+0.15; recomputeStats(); boomFx(P.x,P.y,90,'#ff2a2a'); hidePanel(); state='play'; toast('献血成功，伤害 +15%'); };
  $('bA1').onclick=function(){ if(run.coins<40){ toast('铜钱不够'); return; } run.coins-=40; var good=Math.random()<0.7, arr=good?BLESS:CURSE, b=arr[Math.floor(Math.random()*arr.length)]; b[1](); recomputeStats(); hidePanel(); state='play'; bigBanner(good?'祝福':'诅咒',b[0],!good); };
  $('bA2').onclick=function(){ hidePanel(); state='play'; }; }
function openFragChest(){ // 秘境宝箱：抽奖转盘
  state='levelup'; var R=[['铜钱 ×150',function(){run.coins+=150;}],['传说道具',function(){dropItem(P.x+40,P.y,2,null,true);}],['史诗装备',function(){dropEq(P.x+50,P.y,2);}],['连升两级',function(){run.pendingLv+=2;}],['回满血',function(){P.hp=P.hpMax;}],['铜钱 ×300',function(){run.coins+=300;}],['稀有装备',function(){dropEq(P.x+50,P.y,1);}],['三件普通道具',function(){for(var i=0;i<3;i++) dropItem(P.x+Math.cos(i*2)*60,P.y+Math.sin(i*2)*50,0,null,true);}]];
  var win=Math.floor(Math.random()*R.length);
  var h='<div class="h2">秘境宝箱 · 转盘</div><div class="wheel"><div class="wh" id="wh">'+R.map(function(r,i){return '<span style="transform:rotate('+(i*45)+'deg)"><b>'+r[0]+'</b></span>';}).join('')+'</div><div class="wptr"></div><div class="wc">'+iconHTML('ex:秘境宝箱',56)+'</div></div><div class="sub" id="whres" style="min-height:22px">转动中……</div><button class="btn gold hide" id="bWok">收下</button>';
  showPanel(h,'lv'); sfx('big'); var wh=$('wh'); setTimeout(function(){ if(!wh.isConnected) return; wh.style.transform='rotate('+(360*5-win*45)+'deg)'; },50);
  setTimeout(function(){ if(!$('whres')) return; $('whres').innerHTML='<b style="color:#fbbf24;font-size:18px">'+R[win][0]+'</b>'; $('bWok').classList.remove('hide'); sfx('lvl'); }, window.AD_FAST?200:2700);
  $('bWok').onclick=function(){ R[win][1](); hidePanel(); state='play'; }; }
function updProps(dt){
  spawnStageEv();
  for(var i=props.length-1;i>=0;i--){ var p=props[i], dx=P.x-p.x, dy=P.y-p.y, d2=dx*dx+dy*dy;
    if(p.t!==undefined){ p.t-=dt; if(p.t<=0){ props.splice(i,1); continue; } }
    if(p.k==='brk'){ var hit=d2<40*40; if(!hit&&Q.level>=0){ var hs=query(p.x,p.y,20); if(hs.length&&p.near){ } }
      if(!hit){ for(var s=0;s<run.slots.length;s++){ var sl=run.slots[s]; if(sl.type==='aura'&&sl.p&&d2<sl.p.radius*sl.p.radius*0.6){ hit=true; break; } } }
      if(hit){ props.splice(i,1); breakProp(p); continue; }
      if(d2>900*900){ var pp=placeAround(500+Math.random()*300); p.x=pp[0]; p.y=pp[1]; } continue; }
    if(p.k==='hide'){ if(d2<44*44){ props.splice(i,1); toast('找到土地公藏的宝箱！'); boomFx(p.x,p.y,80,'#ffd166'); run.chests++; } continue; }
    if(p.k==='coinp'){ if(d2<P.pick*P.pick*0.5){ var l=Math.sqrt(d2)||1; p.x+=dx/l*500*dt; p.y+=dy/l*500*dt; } if(d2<26*26){ props.splice(i,1); run.coins+=p.v*cm(); sfx('gem',10); } continue; }
    if(p.k==='frag'){ if(d2<P.pick*P.pick*0.6){ var l2=Math.sqrt(d2)||1; p.x+=dx/l2*420*dt; p.y+=dy/l2*420*dt; } if(d2<28*28){ props.splice(i,1); run.frag=(run.frag||0)+1; sfx('lvl'); if(run.frag>=3){ run.frag-=3; var fp=placeAround(200); props.push({k:'frag_chest',x:fp[0],y:fp[1]}); bigBanner('宝图集齐','秘境宝箱现身',false); } else toast('宝图碎片 '+run.frag+'/3'); } continue; }
    if(d2<52*52){ if(state!=='play') continue;
      if(p.k==='adv'){ props.splice(i,1); openAdvAsk(p); return; }
      if(p.k==='shop'){ props.splice(i,1); openShop(); return; }
      if(p.k==='altar'){ props.splice(i,1); openAltar(); return; }
      if(p.k==='event'){ props.splice(i,1); openEvent(p); return; }
      if(p.k==='pet'){ props.splice(i,1); addPet(p.id); return; }
      if(p.k==='frag_chest'){ props.splice(i,1); openFragChest(); return; } }
  }
}
function breakProp(p){ for(var i=0;i<14;i++) spark(p.x,p.y,i%2?'#d6a76a':'#fde68a',220,10); sfx('pop',20);
  var n=2+Math.floor(Math.random()*3); for(var k=0;k<n;k++) props.push({k:'coinp',x:p.x+(Math.random()-0.5)*40,y:p.y+(Math.random()-0.5)*30,v:1});
  var r=Math.random(); if(r<0.1) props.push({k:'frag',x:p.x,y:p.y}); else if(r<0.18) dropItem(p.x,p.y,0,'pt',true); else if(r<0.22) dropItem(p.x,p.y,0,null,true); }
function drawProps(g,t){ // 地面层
  for(var i=0;i<props.length;i++){ var p=props[i], s=toS(p.x,p.y); if(s[0]<-80||s[0]>W+80||s[1]<-120||s[1]>H+60) continue;
    if(p.k==='brk'){ g.fillStyle='rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(s[0],s[1],16,6,0,0,6.283); g.fill(); icoDraw(g,p.ic,s[0],s[1]+2,40,{anchor:'b'}); }
    else if(p.k==='hide'){ g.globalAlpha=0.25+0.15*Math.sin(t*3); icoDraw(g,'ui:宝箱',s[0],s[1],30,{anchor:'b'}); g.globalAlpha=1; }
    else if(p.k==='coinp'){ icoDraw(g,'ui:铜钱',s[0],s[1]-6+Math.sin(t*6+i)*2,16); }
    else if(p.k==='frag'){ glowAt(g,s[0],s[1]-14,'#fde68a',18); icoDraw(g,'ex:宝图碎片',s[0],s[1]-14+Math.sin(t*4)*3,28,{rot:Math.sin(t*2)*0.2}); }
    else { var ic={adv:p.ic,shop:'ex:商人',altar:'ex:祭坛',event:p.e&&p.e.ic,pet:p.id&&PETS[p.id].icon,frag_chest:'ex:秘境宝箱'}[p.k], sz={adv:96,shop:64,altar:62,event:50,pet:48,frag_chest:56}[p.k], col={adv:'#ff5ad1',shop:'#fde68a',altar:'#ff3b3b',event:'#86efac',pet:'#7dd3fc',frag_chest:'#fbbf24'}[p.k];
      g.globalCompositeOperation='lighter'; var pw=p.k==='adv'?40:18, ph=p.k==='adv'?220:120; var gl=g.createLinearGradient(0,s[1]-ph,0,s[1]); gl.addColorStop(0,'rgba(0,0,0,0)'); gl.addColorStop(1,col); g.globalAlpha=0.5+0.2*Math.sin(t*4); g.fillStyle=gl; g.fillRect(s[0]-pw/2,s[1]-ph,pw,ph); g.globalCompositeOperation='source-over'; g.globalAlpha=1;
      if(p.k==='adv'){ g.save(); g.translate(s[0],s[1]); g.scale(1,0.42); g.rotate(t); g.strokeStyle=col; g.lineWidth=4; g.setLineDash([12,8]); g.beginPath(); g.arc(0,0,70,0,6.283); g.stroke(); g.setLineDash([]); g.rotate(-2*t); g.lineWidth=2; for(var r=0;r<12;r++){ g.rotate(0.5236); g.beginPath(); g.moveTo(40,0); g.lineTo(62,0); g.stroke(); } g.restore(); }
      icoDraw(g,ic,s[0],s[1]+4+(p.k==='pet'?-Math.abs(Math.sin(t*5))*6:0),sz*(1+0.03*Math.sin(t*3)),{anchor:'b'});
      var lb={adv:'奇遇·'+(p.nm||''),shop:'行脚商人',altar:'血祭坛',event:'路遇·'+(p.e?p.e.n:''),pet:'伙伴·'+(p.id?PETS[p.id].name:''),frag_chest:'秘境宝箱'}[p.k];
      g.font='900 12px sans-serif'; g.textAlign='center'; g.lineWidth=3; g.strokeStyle='#000'; g.strokeText(lb,s[0],s[1]-sz-6); g.fillStyle=col; g.fillText(lb,s[0],s[1]-sz-6); }
  }
}
function glowAt(g,x,y,c,r){ var gs=glowSpr(c,r); g.globalCompositeOperation='lighter'; g.drawImage(gs.c,x-gs.s/2,y-gs.s/2,gs.s,gs.s); g.globalCompositeOperation='source-over'; }
// v0.4.1.2：离屏引导——屏幕边缘大号闪动箭头（画在最上层，所有画质、天象下都显示）
var GUIDE_TOP=172, GUIDE_BOT=46, GUIDE_SIDE=34, guideLast=[];
// v0.4.1.3 边距：大箭头（奇遇/首领）光环最大约39、三角尖约54、外发光约58；小箭头尖约38、发光约41
var GUIDE_MB=62, GUIDE_MS=46, GUIDE_HUD=156, GUIDE_CBX=120, GUIDE_CBT=215, GUIDE_CBB=292;
function guideTargets(){ var out=[], i, p;
  for(i=0;i<props.length;i++){ p=props[i];
    if(p.k==='adv') out.push({x:p.x,y:p.y-30,ic:p.ic,c:'#ff5ad1',c2:'#fbbf24',big:true,pri:0,lb:'奇遇',blink:p.t!==undefined&&p.t<10});
    else if(p.k==='shop') out.push({x:p.x,y:p.y-30,ic:'ex:商人',c:'#fde68a',pri:2,lb:'商人'});
    else if(p.k==='altar') out.push({x:p.x,y:p.y-30,ic:'ex:祭坛',c:'#ff6b6b',pri:2,lb:'祭坛'});
    else if(p.k==='frag_chest') out.push({x:p.x,y:p.y-30,ic:'ex:秘境宝箱',c:'#fbbf24',pri:1,lb:'秘境'});
    else if(p.k==='pet') out.push({x:p.x,y:p.y-30,ic:p.id&&PETS[p.id]?PETS[p.id].icon:'ui:宝箱',c:'#86efac',pri:3,lb:'伙伴'});
    else if(p.k==='event') out.push({x:p.x,y:p.y-30,ic:p.e&&p.e.ic,c:'#93c5fd',pri:3,lb:'路遇'});
    else if(p.k==='frag') out.push({x:p.x,y:p.y-20,ic:'ex:宝图碎片',c:'#fcd34d',pri:3,lb:'宝图'});
    else if(p.k==='hide'){ var hd=Math.hypot(p.x-P.x,p.y-P.y); if(hd<520) out.push({x:p.x,y:p.y-20,ic:'ui:宝箱',c:'#d6b36a',pri:4,lb:'宝箱',faint:true}); } }
  for(i=0;i<items.length;i++){ var it=items[i]; if(it.eq) out.push({x:it.x,y:it.y-20,ic:EQ_BY[it.eq.id].icon,c:EQ_QC[it.eq.q],pri:1,lb:EQ_QN[it.eq.q]+'装备'}); }
  if(run.bossAlive&&run.bossAlive.alive!==false) out.push({x:run.bossAlive.x,y:run.bossAlive.y-(run.bossAlive.h||100)*0.5,ic:'ui:骷髅',c:'#ff3b3b',pri:0,lb:'首领'});
  return out; }
function drawGuides(g,t){ guideLast=[]; if(state!=='play'&&state!=='levelup') return; if(run.inAdv) return;
  var L=GUIDE_SIDE, R=W-GUIDE_SIDE, T=GUIDE_TOP, B=H-GUIDE_BOT, cx=W/2, cy=(T+B)/2, list=guideTargets(), shown=[];
  list.forEach(function(o){ var s=toS(o.x,o.y); o.sx=s[0]; o.sy=s[1]; o.d=Math.hypot(o.x-P.x,o.y-P.y); o.on=(s[0]>12&&s[0]<W-12&&s[1]>T-10&&s[1]<H-12); });
  list.sort(function(a,b){ return a.pri-b.pri||a.d-b.d; });
  var nOff=0; list.forEach(function(o){ if(o.on){ guideLast.push({lb:o.lb,on:true}); return; } if(nOff>=3&&!o.big) return; nOff++;
    var dx=o.sx-cx, dy=o.sy-cy, a=Math.atan2(dy,dx), k=Infinity;
    if(dx>0) k=Math.min(k,(R-cx)/dx); if(dx<0) k=Math.min(k,(L-cx)/dx); if(dy>0) k=Math.min(k,(B-cy)/dy); if(dy<0) k=Math.min(k,(T-cy)/dy);
    var ex=cx+dx*k, ey=cy+dy*k;
    // v0.4.1.3：整体往屏内收——光环最大半径+三角尖+距离文字都完整显示；避开顶部栏和右侧连斩
    var M=o.big?GUIDE_MB:GUIDE_MS, bL=M, bR=W-M, bT=GUIDE_HUD+M, bB=H-M;
    ex=Math.max(bL,Math.min(bR,ex)); ey=Math.max(bT,Math.min(bB,ey));
    for(var j=0;j<shown.length;j++){ if(Math.hypot(shown[j][0]-ex,shown[j][1]-ey)<(o.big?66:52)){ if(Math.abs(Math.cos(a))>0.7) ey+=(ey>cy?-1:1)*(o.big?70:54); else ex+=(ex>cx?-1:1)*(o.big?70:54); } }
    ex=Math.max(bL,Math.min(bR,ex)); ey=Math.max(bT,Math.min(bB,ey));
    if(run.combo>=10&&ex>W-GUIDE_CBX&&ey>GUIDE_CBT-M&&ey<GUIDE_CBB+M){ ey=(ey<(GUIDE_CBT+GUIDE_CBB)/2&&GUIDE_CBT-M>=bT)?GUIDE_CBT-M:GUIDE_CBB+M; }
    shown.push([ex,ey]);
    var big=!!o.big, R0=big?18:13, pu=big?1+0.06*Math.sin(t*6):1, al=o.faint?0.45:0.72; if(o.blink) al*=0.55+0.45*Math.abs(Math.sin(t*10));
    g.save(); g.globalAlpha=al; g.translate(ex,ey);
    // 外发光
    
    // 指向三角
    g.save(); g.rotate(a); var tip=R0+(big?12:9);
    g.beginPath(); g.moveTo(tip,0); g.lineTo(R0-2,-(big?9:7)); g.lineTo(R0-2,(big?9:7)); g.closePath();
    g.fillStyle=big?o.c2:o.c; g.strokeStyle='#000'; g.lineWidth=2; g.stroke(); g.fill(); g.restore();
    // 圆底 + 图标
    g.beginPath(); g.arc(0,0,R0*pu,0,6.283); g.fillStyle='rgba(15,10,25,0.75)'; g.fill(); g.lineWidth=big?2.5:1.8; g.strokeStyle=big?o.c2:o.c; g.stroke();
    g.restore();
    if(o.ic) icoDraw(g,o.ic,ex,ey,(big?26:19)*pu,{alpha:al});
    // 文字：名字 + 距离
    var m=Math.max(1,Math.round(o.d/10)), txt=o.lb+' '+m+'米', ty=ey+R0+(big?12:11); if(Math.sin(a)>0.6) ty=ey-R0-(big?10:7); if(ty>H-6) ty=ey-R0-8;
    g.font='800 '+(big?11:9)+'px sans-serif'; g.textAlign='center'; g.lineWidth=2.5; g.strokeStyle='#000'; g.globalAlpha=al; g.strokeText(txt,ex,ty); g.fillStyle=big?o.c2:'#fff'; g.fillText(txt,ex,ty); g.globalAlpha=1;
    guideLast.push({lb:o.lb,on:false,x:Math.round(ex),y:Math.round(ey),m:m}); });
}
// 屏内奇遇入口：光柱 + 脉冲圈 + 头顶跳动标记
function drawAdvBeacon(g,t){ if(run.inAdv) return; for(var i=0;i<props.length;i++){ var p=props[i]; if(p.k!=='adv') continue; var s=toS(p.x,p.y); if(s[0]<-80||s[0]>W+80||s[1]<-200||s[1]>H+80) continue;
  g.save(); g.globalCompositeOperation='lighter'; var bw=46, bh=Math.min(s[1]+20,420); var gr=g.createLinearGradient(0,s[1]-bh,0,s[1]); gr.addColorStop(0,'rgba(255,90,209,0)'); gr.addColorStop(0.6,'rgba(255,90,209,0.35)'); gr.addColorStop(1,'rgba(255,215,120,0.75)');
  g.globalAlpha=0.35; g.fillStyle=gr; g.fillRect(s[0]-bw/4,s[1]-bh,bw/2,bh);
  for(var r=0;r<3;r++){ var k=((t*0.9+r/3)%1); g.globalAlpha=(1-k)*0.35; g.strokeStyle=r%2?'#fbbf24':'#ff5ad1'; g.lineWidth=1.5; g.beginPath(); g.ellipse(s[0],s[1],30+k*90,(30+k*90)*0.42,0,0,6.283); g.stroke(); }
  g.restore();
  var by=s[1]-120-Math.abs(Math.sin(t*4))*16; g.save(); g.translate(s[0],by); g.beginPath(); g.moveTo(0,22); g.lineTo(-16,-2); g.lineTo(16,-2); g.closePath(); g.fillStyle='#fbbf24'; g.strokeStyle='#000'; g.lineWidth=3; g.stroke(); g.fill();
  g.beginPath(); g.arc(0,-16,17,0,6.283); g.fillStyle='#ff5ad1'; g.fill(); g.stroke(); g.font='900 22px sans-serif'; g.textAlign='center'; g.fillStyle='#fff'; g.fillText('!',0,-8); g.restore();
  if(p.t!==undefined){ g.font='800 11px sans-serif'; g.textAlign='center'; g.lineWidth=3; g.strokeStyle='#000'; var tl='还剩'+Math.ceil(p.t)+'秒'; g.strokeText(tl,s[0],s[1]+26); g.fillStyle=p.t<10?'#ff6b6b':'#fde68a'; g.fillText(tl,s[0],s[1]+26); } } }

function drawEdgeArrows(g,t){ // 屏外重要物件：屏幕边缘箭头
  for(var i=0;i<props.length;i++){ var p=props[i]; if(!(p.k==='adv'||p.k==='shop'||p.k==='altar'||p.k==='frag_chest'||p.k==='pet'||p.k==='event'||(p.k==='hide'&&false))) continue; var s=toS(p.x,p.y-30); if(s[0]>20&&s[0]<W-20&&s[1]>150&&s[1]<H-20) continue;
    var cx=W/2, cy=H/2+40, a=Math.atan2(s[1]-cy,s[0]-cx), ex=Math.max(22,Math.min(W-22,cx+Math.cos(a)*W)), ey=Math.max(160,Math.min(H-26,cy+Math.sin(a)*H)); var ic={adv:p.ic,shop:'ex:商人',altar:'ex:祭坛',frag_chest:'ex:秘境宝箱',pet:p.id&&PETS[p.id].icon,event:p.e&&p.e.ic}[p.k];
    g.save(); g.translate(ex,ey); var pu=1+0.12*Math.sin(t*8); g.fillStyle=p.k==='adv'?'#ff5ad1':'#fde68a'; g.rotate(a); g.beginPath(); g.moveTo(20*pu,0); g.lineTo(6,-9); g.lineTo(6,9); g.closePath(); g.fill(); g.restore(); icoDraw(g,ic,ex,ey,26); }
}

// ---------- 奇遇：独立场景大首领 ----------
function openAdvAsk(p){ state='levelup'; var h='<div class="evhead adv">'+iconHTML(p.ic,110)+'</div><div class="h2" style="color:#ff8ce0">奇遇 · '+p.nm+'</div>';
  h+='<div class="advbox"><div class="good"><b>赢了</b>史诗以上装备 + 两件传说道具 + 一个技能直接进阶 + 一大笔铜钱</div><div class="bad"><b>输了（被打倒或 60 秒没打完）</b>不会结束本局，但所有技能等级各降一半、装备效果减半，然后回到主关卡</div></div>';
  h+='<button class="btn gold" id="bAdvIn">进去！</button><button class="btn" id="bAdvNo">不冒险</button>'; showPanel(h,'lv');
  $('bAdvIn').onclick=function(){ sfx('big'); hidePanel(); advEnter(p); };
  $('bAdvNo').onclick=function(){ hidePanel(); state='play'; }; }
function advEnter(p){
  run.inAdv={enemies:enemies.slice(),ebul:ebul.slice(),props:props.slice(),x:P.x,y:P.y,T:60,nm:p.nm,ic:p.ic,warns:warns.slice()};
  enemies.length=0; ebul.length=0; warns.length=0; props.length=0; P.x=0; P.y=0; cam.x=0; cam.y=0;
  var all=[]; STAGES.forEach(function(s){all.push(s.boss);}); var bd=all[Math.min(all.length-1,run.stage+3+Math.floor(Math.random()*6))];
  input.x=0; input.y=0; var e=spawnEnemy(bd,1,0,-190); e.hpMax*=3; e.hp=e.hpMax; e.dmg*=1.3; e.adv=true; e.r=48; e.h=176; e.spd*=1.15; run.bossAlive=e;
  state='play'; bigBanner('奇遇 · '+p.nm,bd.name+'（奇遇首领）',true); groundKey=null; }
function advEnd(win){
  var A=run.inAdv; if(!A) return; run.inAdv=null; enemies.length=0; Array.prototype.push.apply(enemies,A.enemies); ebul.length=0; Array.prototype.push.apply(ebul,A.ebul); props.length=0; Array.prototype.push.apply(props,A.props); warns.length=0;
  P.x=A.x; P.y=A.y; cam.x=P.x; cam.y=P.y; run.bossAlive=null; $('bossbar').classList.add('hide'); for(var bi=0;bi<enemies.length;bi++){ if(enemies[bi].alive&&enemies[bi].boss){ run.bossAlive=enemies[bi]; $('bossbar').classList.remove('hide'); $('bossname').innerHTML=iconHTML('ui:骷髅',18)+enemies[bi].def.name; } } groundKey=null; state='levelup';
  if(win){ save.advWin=(save.advWin||0)+1; var eq=rollEq(Math.random()<0.35?3:2,curBook()); var cand=run.slots.filter(function(s){return s.kind==='base'&&!isMaxed(s);}), up='';
    if(cand.length){ var s=cand[Math.floor(Math.random()*cand.length)]; if(s.branch<0&&s.lvl<MAXLV){ s.lvl=Math.min(MAXLV,s.lvl+2); up=s.name+' 连升两级'; } else if(s.branch<0){ s.branch=Math.floor(Math.random()*3); s.blvl=1; s.name=SK[s.id].branches[s.branch].name; up='直接进化为 '+s.name; if(!run.firstEvo) run.firstEvo=run.t; } else { s.blvl++; up=s.name+' 进阶到 '+s.blvl+' 阶'; } calcParams(s); }
    var coin=120+stageIdx()*12; run.coins+=coin; renderSkillbar();
    var h='<div class="chestfx q3"><div class="rays"></div>'+iconHTML('ui:宝箱开',110)+'</div><div class="h2" style="color:#fbbf24">奇遇大胜！</div><div class="list">';
    h+='<div class="li"><div>'+eqHTML(eq,36)+' '+EQ_QN[eq.q]+'装备 · '+EQ_BY[eq.id].name+'<small>'+eqStatTxt(eq)+'</small></div></div>';
    h+='<div class="li"><div>'+iconHTML('item:zjhl',30)+iconHTML('item:qtz',30)+' 两件传说道具<small>回到关卡后掉在身边</small></div></div>';
    if(up) h+='<div class="li"><div>'+iconHTML('ui:升级',30)+' '+up+'</div></div>';
    h+='<div class="li"><div>'+iconHTML('ui:铜钱',30)+' 铜钱 +'+coin+'</div></div></div><button class="btn gold" id="bAdvOk">收下</button>';
    showPanel(h,'lv'); sfx('big');
    $('bAdvOk').onclick=function(){ dropItem(P.x+60,P.y,2,null,true); dropItem(P.x-60,P.y,2,null,true); eqPickup(eq); };
  } else {
    var lines=[]; run.slots.forEach(function(s){ if(s.kind!=='base') return; var a=s.lvl, b=s.blvl; s.lvl=Math.max(1,Math.ceil(s.lvl/2)); if(s.branch>=0) s.blvl=Math.max(1,Math.ceil(s.blvl/2)); calcParams(s); if(a!==s.lvl||b!==s.blvl) lines.push(s.name+'：'+(s.branch>=0?b+'阶→'+s.blvl+'阶':a+'级→'+s.lvl+'级')); });
    run.eqHalf=true; for(var k in run.buf) if(run.buf[k]>0) run.buf[k]*=0.5; recomputeStats(); P.hp=Math.max(P.hp,P.hpMax*0.5); P.inv=2; renderSkillbar(); renderEqbar();
    var h2='<div class="evhead">'+iconHTML('ui:骷髅',90)+'</div><div class="h2" style="color:#f87171">奇遇失败 · 实力减半</div><div class="sub" style="margin:0 0 8px">本局没有结束，但你付出了代价：</div><div class="list">'+(lines.length?lines.map(function(l){return '<div class="li"><div>'+l+'</div></div>';}).join(''):'')+'<div class="li"><div>所有装备效果减半（本局）</div></div><div class="li"><div>道具剩余时间减半</div></div></div><button class="btn" id="bAdvOk">回主关卡</button>';
    showPanel(h2,'lv'); sfx('hurt');
    $('bAdvOk').onclick=function(){ hidePanel(); state='play'; };
  }
}

// ---------- 天象事件 ----------
var WEATHER={'血月':{ic:'ex:血月',d:'群妖更强，掉落翻倍',c:'#ff3b3b'},'金雨':{ic:'ex:金雨',d:'天降金雨，铜钱翻倍',c:'#fbbf24'},'妖雾':{ic:'ex:妖雾',d:'妖雾弥漫，视野变小',c:'#a78bfa'},'雷暴':{ic:'ex:雷暴',d:'天雷乱劈，专劈妖怪',c:'#93c5fd'}};
function updWeather(dt){
  if(!run.wPlan){ run.wPlan=[]; var n=1+(Math.random()<0.5?1:0); for(var i=0;i<n;i++) run.wPlan.push(70+i*150+Math.random()*90); }
  if(run.weather){ run.weather.t-=dt; if(run.weather.k==='雷暴'){ run.wAcc=(run.wAcc||0)+dt; while(run.wAcc>0.35){ run.wAcc-=0.35; var se=scrE(), c=se[Math.floor(Math.random()*se.length)]; if(c) fx.push({k:'strike',x:c.x,y:c.y,r:80,t:0.42,c:'#9bd3ff',fxs:'thunder',delay:0,done:false,dmg:(50+stageIdx()*25)*P.dmgMul,p:{},sg:LEISG}); } }
    if(run.weather.k==='金雨'&&Math.random()<dt*14) props.push({k:'coinp',x:P.x+(Math.random()-0.5)*W,y:P.y+(Math.random()-0.5)*H,v:1});
    if(run.weather.t<=0) run.weather=null; return; }
  if(run.wPlan.length&&run.t>=run.wPlan[0]&&!run.inAdv){ run.wPlan.shift(); var ks=Object.keys(WEATHER), k=ks[Math.floor(Math.random()*ks.length)]; run.weather={k:k,t:20,T:20}; wBan={k:k,t:2.4}; sfx('boss'); }
}
var wBan=null;
function drawWeather(g,t){
  var w=run.weather; if(w){ var a=Math.min(1,w.t,(w.T-w.t)*2);
    if(w.k==='血月'){ g.fillStyle='rgba(150,0,20,'+(0.16*a)+')'; g.fillRect(0,0,W,H); icoDraw(g,'ex:血月',W-46,170,60,{alpha:0.8*a}); }
    else if(w.k==='金雨'){ g.fillStyle='#fde68a'; g.globalAlpha=0.7*a; for(var i=0;i<(Q.level>=1?50:20);i++){ var x=(i*67+t*40)%W, y=(i*131+t*420)%H; g.fillRect(x,y,2,9); } g.globalAlpha=1; }
    else if(w.k==='妖雾'){ var hs=toS(P.x,P.y-30); var gr=g.createRadialGradient(hs[0],hs[1],110,hs[0],hs[1],230); gr.addColorStop(0,'rgba(40,20,60,0)'); gr.addColorStop(1,'rgba(30,15,45,'+(0.92*a)+')'); g.fillStyle=gr; g.fillRect(0,0,W,H); }
    else if(w.k==='雷暴'){ g.fillStyle='rgba(20,30,80,'+(0.18*a)+')'; g.fillRect(0,0,W,H); if(Math.random()<0.04){ g.fillStyle='rgba(220,235,255,0.35)'; g.fillRect(0,0,W,H); } }
    g.font='800 12px sans-serif'; g.textAlign='left'; g.lineWidth=3; g.strokeStyle='#000'; var tx='天象·'+w.k+' '+Math.ceil(w.t)+'秒'; icoDraw(g,WEATHER[w.k].ic,W-112,150,22); g.strokeText(tx,W-98,155); g.fillStyle=WEATHER[w.k].c; g.fillText(tx,W-98,155); }
  if(wBan){ wBan.t-=1/60; var k=wBan.t/2.4, a2=Math.min(1,k*4,(1-k)*8); if(wBan.t<=0){ wBan=null; return; } var W0=WEATHER[wBan.k];
    g.save(); g.globalAlpha=a2; var by=H*0.42; var gb=g.createLinearGradient(0,by-46,0,by+46); gb.addColorStop(0,'rgba(0,0,0,0)'); gb.addColorStop(0.5,'rgba(10,5,25,0.88)'); gb.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=gb; g.fillRect(0,by-50,W,100);
    icoDraw(g,W0.ic,W/2-92,by,70); g.textAlign='left'; g.font='900 30px serif'; g.lineWidth=5; g.strokeStyle='#000'; g.strokeText('天象·'+wBan.k,W/2-50,by+4); g.fillStyle=W0.c; g.fillText('天象·'+wBan.k,W/2-50,by+4); g.font='700 13px sans-serif'; g.fillStyle='#fff'; g.fillText(W0.d,W/2-48,by+26); g.restore(); }
}

// ---------- 血量数字飘字 ----------
function healTxt(v){ run.healAcc=(run.healAcc||0)+v; }
function flushHeal(dt){ run.healT=(run.healT||0)+dt; if(run.healT<0.5) return; run.healT=0; if((run.healAcc||0)>=1){ texts.push({x:P.x+12,y:P.y-HERO_H-6,v:'+'+Math.round(run.healAcc),t:0.8,c:'#4ade80',s:13,pop:0.06}); } run.healAcc=0; }

// ---------- 遗物（首领战利品，三选一） ----------
var RELICS=[
 {id:'bgb',name:'白骨鞭',icon:'prop:双鞭',d:'伤害 +12%',f:function(b){b.dmg=(b.dmg||0)+0.12;}},
 {id:'bjsy',name:'芭蕉扇骨',icon:'prop:芭蕉扇',d:'移速 +10%',f:function(b){b.spd=(b.spd||0)+0.1;}},
 {id:'jcd',name:'金蝉蜕',icon:'prop:袈裟',d:'生命上限 +40',f:function(b){b.hp=(b.hp||0)+40;}},
 {id:'hlz',name:'黄龙珠',icon:'prop:龙珠',d:'暴击率 +8%',f:function(b){b.crit=(b.crit||0)+0.08;}},
 {id:'rsgh',name:'人参果核',icon:'prop:蟠桃',d:'每秒回血 +1.5',f:function(b){b.regen=(b.regen||0)+1.5;}},
 {id:'xtq',name:'哮天犬牙',icon:'prop:哮天犬',d:'拾取范围 +40%',f:function(b){b.pick=(b.pick||0)+0.4;}},
 {id:'fthj',name:'方天画戟穗',icon:'prop:方天画戟',d:'伤害 +8%，暴击 +4%',f:function(b){b.dmg=(b.dmg||0)+0.08; b.crit=(b.crit||0)+0.04;}},
 {id:'cj',name:'高俅的蹴鞠',icon:'prop:绣球',d:'经验 +12%',f:function(b){b.xp=(b.xp||0)+0.12;}},
 {id:'bgl',name:'八卦炉灰',icon:'prop:八卦炉',d:'护甲 +6%',f:function(b){b.armor=(b.armor||0)+0.06;}},
 {id:'qxd',name:'七星灯芯',icon:'prop:七星灯',d:'出招快 8%',f:function(b){b.cd=(b.cd||0)+0.08;}}
];
var RELIC_BY={}; RELICS.forEach(function(r){RELIC_BY[r.id]=r;});
function applyBless(){ var b={}; for(var k in run.bless) b[k]=run.bless[k]; (run.relics||[]).forEach(function(id){ RELIC_BY[id].f(b); }); return b; }

// ---------- 过关：继续深入 / 撤离 ----------
function sweepGroundEq(){ var got=[]; for(var i=items.length-1;i>=0;i--){ if(items[i].eq){ got.push(items[i].eq); run.bag.push(items[i].eq); save.eqSeen=save.eqSeen||{}; save.eqSeen[items[i].eq.id]=1; items.splice(i,1); } } if(got.length){ renderEqbar(); } return got; }
function stageClearPanel(){
  var swept=sweepGroundEq(); // v0.4.1.1：首领掉的装备来不及捡也不会丢，过关时自动收进行囊
  state='levelup'; var S=stageIdx(), opts=RELICS.filter(function(r){return run.relics.indexOf(r.id)<0;}).sort(function(){return Math.random()-0.5;}).slice(0,3), picked=null;
  var h='<div class="h2">第'+(run.stage+1)+'关 · 通关！</div><div class="sub" style="margin:0 0 6px">首领留下了遗物，挑一件（本局有效）</div><div class="cards relic">';
  opts.forEach(function(r,i){ h+='<div class="card" data-i="'+i+'"><div class="ic">'+iconHTML(r.icon,44)+'</div><div class="tx"><div class="nm">'+r.name+'</div><div class="ds">'+r.d+'</div></div></div>'; });
  h+='</div>'+(swept.length?'<div class="sub" style="margin:4px 0;color:#86efac">地上没捡的 '+swept.length+' 件装备已自动收进行囊：'+swept.map(function(it){return EQ_QN[it.q]+'·'+EQ_BY[it.id].name;}).join('、')+'</div>':'')+'<div class="xbox"><div>'+iconHTML('ui:宝箱',22)+' 身上装备 '+eqCount()+' 件　'+iconHTML('ui:铜钱',18)+' 本局铜钱 '+run.coins+'</div></div>';
  h+='<div class="row"><button class="btn gold half" id="bDeep">继续深入<small>奖励 +'+Math.round((run.deep+1)*15)+'%，妖怪更强</small></button><button class="btn half" id="bExit">撤离<small>装备全部带回仓库</small></button></div>';
  showPanel(h,'lv');
  bindCards(function(i){ picked=opts[i]; Array.prototype.forEach.call(document.querySelectorAll('#panel .card'),function(el,j){ el.classList.toggle('sel',j===i); }); });
  function takeRelic(){ if(!picked&&opts.length) picked=opts[0]; if(picked){ run.relics.push(picked.id); recomputeStats(); } }
  $('bDeep').onclick=function(){ sfx('click'); takeRelic(); run.deep++; hidePanel(); nextStage(); state='play'; doorPanel(); };
  $('bExit').onclick=function(){ sfx('click'); takeRelic(); extractRun(); };
}
function eqCount(){ var n=run.bag.length; for(var k in run.eq) if(run.eq[k]) n++; return n; }
function extractRun(){ // 撤离演出：筋斗云来接
  state='result'; var list=[]; for(var k in run.eq) if(run.eq[k]) list.push(run.eq[k]); list=list.concat(run.bag);
  list.forEach(function(it){ it.ins=false; it.nw=1; save.stash.push(it); }); save.extracts=(save.extracts||0)+1; save.active=null; persist();
  var h='<div class="exfx"><div class="cloud">'+iconHTML('item:jdy',120)+'</div><div class="hero">'+portrait(HD.spr,90)+'</div></div><div class="h2" style="color:#86efac">撤离成功！</div><div class="sub" style="margin:0 0 6px">筋斗云接你回营地，带回 '+list.length+' 件装备</div><div class="eqgrid">'+list.map(function(it){return '<div>'+eqHTML(it,40)+'<small>'+EQ_BY[it.id].name+'</small></div>';}).join('')+'</div>';
  h+='<button class="btn gold" id="bExOk">回营地结算</button>'; showPanel(h); sfx('big'); $('hud').classList.add('hide');
  $('bExOk').onclick=function(){ finishRun('extract'); }; }
function lossShow(){ // 一条命：死了丢光身上装备（保险的保住）
  state='result'; var lost=[], kept=[]; for(var k in run.eq) if(run.eq[k]) (run.eq[k].ins?kept:lost).push(run.eq[k]); run.bag.forEach(function(it){ (it.ins?kept:lost).push(it); });
  kept.forEach(function(it){ it.ins=false; save.stash.push(it); }); save.active=null; persist();
  var h='<div class="evhead">'+iconHTML('ui:骷髅',90)+'</div><div class="h2" style="color:#f87171">壮烈倒下</div><div class="sub" style="margin:0 0 6px">身上的装备散落一地，被妖怪抢走了'+(kept.length?'；上了保险的保住了':'')+'</div>';
  h+='<div class="eqgrid lost">'+(lost.length?lost.map(function(it){return '<div>'+eqHTML(it,40)+'<small>'+EQ_BY[it.id].name+'</small></div>';}).join(''):'<div class="sub">身上没带装备，没有损失</div>')+'</div>';
  if(kept.length) h+='<div class="sub" style="margin:6px 0 2px;color:#86efac">保险生效：'+kept.map(function(it){return EQ_BY[it.id].name;}).join('、')+'</div>';
  h+='<div class="sub" style="margin:4px 0">铜钱只带回一半</div><button class="btn" id="bLossOk">回营地结算</button>'; showPanel(h); sfx('hurt'); $('hud').classList.add('hide');
  $('bLossOk').onclick=function(){ finishRun('dead'); }; }

// ---------- 营地：仓库 / 出征配装 / 保险 / 紧箍难度 ----------
var camp={load:{},ins:null,curse:0};
function campPanel(){
  state='menu'; $('hud').classList.add('hide'); run=null;
  // 校验配装还在仓库里
  for(var k in camp.load){ if(camp.load[k]&&save.stash.indexOf(camp.load[k])<0) camp.load[k]=null; }
  var h0=HERO[save.hero], bk=bookOf(h0);
  var h='<div class="h2">营地 · 出征准备</div><div class="campt">'+portrait(h0.spr,70)+'<div><b>'+h0.name+'</b><small>选好装备再出发。死了身上装备全丢，撤离才能带回。</small></div></div>';
  h+='<div class="slots">'+EQ_SLOTS.map(function(s){ var it=camp.load[s[0]]; return '<div class="slot'+(it?' q'+it.q:'')+'" data-s="'+s[0]+'">'+(it?eqHTML(it,40):iconHTML(EQ_SIL[s[0]],40,'sil'))+'<small>'+(it?EQ_BY[it.id].name:EQ_SN[s[0]])+'</small>'+(camp.ins===it&&it?'<em>'+iconHTML('ui:盾',12)+'</em>':'')+'</div>'; }).join('')+'</div>';
  h+='<div class="sub" style="margin:4px 0">点格子从仓库挑装备（仓库 '+save.stash.length+' 件）</div>';
  h+='<div class="curse"><span>'+iconHTML('ex:紧箍',26)+'紧箍咒难度</span>'+[0,1,2,3].map(function(i){return '<button class="cb'+(camp.curse===i?' on':'')+'" data-c="'+i+'">'+(i?i+'档':'不念')+'</button>';}).join('')+'</div><div class="ds c">'+(camp.curse?'每档妖怪血量伤害 +25%，铜钱和掉落 +30%（当前 +'+camp.curse*30+'%）':'念紧箍咒：妖怪更强，奖励更多')+'</div>';
  var anyEq=EQ_SLOTS.some(function(s){return camp.load[s[0]];});
  if(anyEq&&!camp.ins&&adsOK()) h+='<button class="btn ad" id="bIns">'+iconHTML('ui:宝箱',20)+' 看视频给最好的一件装备上保险（死了也保住）</button>';
  h+='<button class="btn gold" id="bGo">出征！</button><button class="btn sm" id="bStash">整理仓库</button><button class="btn sm" id="bBackC">返回</button>';
  showPanel(h);
  Array.prototype.forEach.call(document.querySelectorAll('.slot'),function(el){ el.onclick=function(){ sfx('click'); pickSlot(el.getAttribute('data-s')); }; });
  Array.prototype.forEach.call(document.querySelectorAll('.cb'),function(el){ el.onclick=function(){ sfx('click'); camp.curse=+el.getAttribute('data-c'); campPanel(); }; });
  var bi=$('bIns'); if(bi) bi.onclick=function(){ Ads.show('装备保险').then(function(ok){ if(!ok) return; var best=null; EQ_SLOTS.forEach(function(s){ var it=camp.load[s[0]]; if(it&&(!best||it.q>best.q)) best=it; }); camp.ins=best; toast(EQ_BY[best.id].name+' 已上保险'); campPanel(); }); };
  $('bGo').onclick=function(){ audioInit(); bgmStart(); sfx('click'); startRun(); };
  $('bStash').onclick=function(){ sfx('click'); stashPanel(); };
  $('bBackC').onclick=menu; }
function pickSlot(sl){
  var list=save.stash.filter(function(it){return EQ_BY[it.id]&&EQ_BY[it.id].slot===sl;}).sort(function(a,b){return b.q-a.q;});
  var h='<div class="h2">选'+EQ_SN[sl]+'</div><div class="list">'+(list.length?'':'<div class="sub">仓库里还没有这类装备，打怪掉落后撤离就能带回来</div>');
  list.forEach(function(it,i){ var d=EQ_BY[it.id]; h+='<div class="li pick" data-i="'+i+'"><div style="display:flex;gap:8px;align-items:center">'+eqHTML(it,38)+'<div><b style="color:'+EQ_QC[it.q]+'">'+EQ_QN[it.q]+'·'+d.name+'</b><small>'+eqStatTxt(it)+'</small></div></div>'+(camp.load[sl]===it?'<span>已选</span>':'')+'</div>'; });
  h+='</div><button class="btn" id="bUn">不带</button><button class="btn sm" id="bBk">返回</button>'; showPanel(h);
  Array.prototype.forEach.call(document.querySelectorAll('.li.pick'),function(el){ el.onclick=function(){ camp.load[sl]=list[+el.getAttribute('data-i')]; sfx('lvl'); campPanel(); }; });
  $('bUn').onclick=function(){ camp.load[sl]=null; campPanel(); }; $('bBk').onclick=campPanel; }
function stashPanel(){
  save.stash=save.stash.filter(function(it){return it&&EQ_BY[it.id];});
  var nn=save.stash.filter(function(it){return it.nw;}).length, qn=[0,0,0,0]; save.stash.forEach(function(it){ qn[it.q]=(qn[it.q]||0)+1; });
  var h='<div class="h2">仓库 · '+save.stash.length+' 件</div><div class="sub" style="margin:0 0 6px">撤离带回的装备永久保存，可以分解换铜钱'+(nn?'<br><b style="color:#86efac">新带回 '+nn+' 件（排在最前）</b>':'')+'<br>'+[3,2,1,0].map(function(q){return '<b style="color:'+EQ_QC[q]+'">'+EQ_QN[q]+' '+(qn[q]||0)+'</b>';}).join('　')+'</div><div class="eqgrid big">';
  save.stash.slice().sort(function(a,b){return ((b.nw?1:0)-(a.nw?1:0))||(b.q-a.q);}).forEach(function(it){ var i=save.stash.indexOf(it); h+='<div class="sell'+(it.nw?' nw':'')+'" data-i="'+i+'">'+(it.nw?'<i class="nwtag">新</i>':'')+eqHTML(it,44)+'<small style="color:'+EQ_QC[it.q]+'">'+EQ_QN[it.q]+'·'+EQ_BY[it.id].name+'</small><s>分解 '+(5+it.q*12)+'</s></div>'; });
  if(!save.stash.length) h+='<div class="sub">仓库空空的，打怪掉装备后撤离就能带回来</div>';
  h+='</div><button class="btn" id="bBk">返回营地</button>'; showPanel(h);
  var hadNew=nn>0; save.stash.forEach(function(it){ delete it.nw; }); if(hadNew) persist(); // 看过一次后“新”标记消失
  Array.prototype.forEach.call(document.querySelectorAll('.sell s'),function(el){ el.onclick=function(e){ e.stopPropagation(); var i=+el.parentNode.getAttribute('data-i'), it=save.stash[i]; save.stash.splice(i,1); save.coins+=5+it.q*12; persist(); sfx('gem',5); stashPanel(); }; });
  $('bBk').onclick=campPanel; }

// ---------- 签到 / 每日挑战 / 成就称号 / 排行 / 图鉴奖励 ----------
function today(){ var d=new Date(); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); }
var SIGN=[['铜钱 ×30',function(){save.coins+=30;}],['铜钱 ×40',function(){save.coins+=40;}],['稀有装备',function(){save.stash.push(rollEqS(1));}],['铜钱 ×60',function(){save.coins+=60;}],['史诗装备',function(){save.stash.push(rollEqS(2));}],['铜钱 ×100',function(){save.coins+=100;}],['传说装备',function(){save.stash.push(rollEqS(3));}]];
function rollEqS(q){ var d=EQUIPS[Math.floor(Math.random()*EQUIPS.length)]; return {id:d.id,q:q,uid:Date.now().toString(36)+Math.random().toString(36).slice(2,6)}; }
function signPanel(){ var done=save.signDay===today(), n=save.signN||0;
  var h='<div class="h2">每日签到</div><div class="signg">'+SIGN.map(function(s,i){ var got=i<n%7||(done&&i===(n-1)%7&&n%7===0); var cur=!done&&i===n%7; return '<div class="sg'+(i<n%7?' got':'')+(cur?' cur':'')+'">'+iconHTML(i===2||i===4||i===6?'ui:宝箱':'ui:铜钱',34)+'<b>第'+(i+1)+'天</b><small>'+s[0]+'</small></div>'; }).join('')+'</div>';
  h+=done?'<button class="btn" disabled>今天已签到</button>':'<button class="btn gold" id="bSign">签到领取</button>'; h+='<button class="btn sm" id="bBk">返回</button>'; showPanel(h);
  var b=$('bSign'); if(b) b.onclick=function(){ SIGN[n%7][1](); save.signN=n+1; save.signDay=today(); persist(); sfx('big'); toast('签到成功：'+SIGN[n%7][0]); signPanel(); };
  $('bBk').onclick=menu; }
function dailyDef(){ var d=today(), h=hashS(d); var hs=D.heroes; return {hero:hs[h%hs.length].id,curse:2,day:d}; }
function dailyPanel(){ var dd=dailyDef(), hr=HERO[dd.hero], done=save.dailyDone===dd.day;
  var h='<div class="h2">每日挑战</div><div class="campt">'+portrait(hr.spr,80)+'<div><b>今日主角：'+hr.name+'</b><small>紧箍咒 2 档，不带仓库装备。打过第 3 关领 150 铜钱 + 一件史诗装备（每天一次）</small></div></div>';
  h+=done?'<button class="btn" disabled>今天已完成</button>':'<button class="btn gold" id="bDaily">开始挑战</button>'; h+='<button class="btn sm" id="bBk">返回</button>'; showPanel(h);
  var b=$('bDaily'); if(b) b.onclick=function(){ audioInit(); bgmStart(); camp.load={}; camp.ins=null; camp.curse=2; run=null; window._daily=dd; var oh=save.hero; save.hero=dd.hero; startRun(); run.daily=dd; run.prevHero=oh; };
  $('bBk').onclick=menu; }
var ACH=[
 {id:'k1',n:'初出茅庐',d:'累计击杀 1000',f:function(){return save.kills>=1000;},t:'降妖新手'},
 {id:'k2',n:'千妖辟易',d:'累计击杀 20000',f:function(){return save.kills>=20000;},t:'万妖克星',fr:'ex:玉云框'},
 {id:'s1',n:'渐入佳境',d:'到达第 5 关',f:function(){return save.bestStage>=5;},t:'取经人'},
 {id:'s2',n:'九九归真',d:'到达第 15 关',f:function(){return save.bestStage>=15;},t:'斗战胜佛',fr:'ex:龙纹框'},
 {id:'e1',n:'全身而退',d:'成功撤离 1 次',f:function(){return (save.extracts||0)>=1;},t:'老江湖'},
 {id:'a1',n:'奇遇得宝',d:'赢下 1 次奇遇',f:function(){return (save.advWin||0)>=1;},t:'福将'},
 {id:'f1',n:'神功大成',d:'合成 1 个最终技能',f:function(){return D.finals.some(function(x){return save.made[x.id];});},t:'一代宗师',fr:'ex:龙纹框'},
 {id:'c1',n:'百人斩',d:'单局连斩 300',f:function(){return (save.bestComboAll||0)>=300;},t:'杀神'},
 {id:'h1',n:'群英荟萃',d:'拥有 10 个主角',f:function(){return save.heroes.length>=10;},t:'聚义厅主'},
 {id:'q1',n:'神兵在手',d:'仓库里有传说装备',f:function(){return save.stash.some(function(x){return x.q>=3;});},t:'神兵收藏家',fr:'ex:玉云框'}
];
function checkAch(){ save.ach=save.ach||{}; var nw=[]; ACH.forEach(function(a){ if(!save.ach[a.id]&&a.f()){ save.ach[a.id]=1; nw.push(a); } }); if(nw.length){ persist(); setTimeout(function(){ toast('成就达成：'+nw.map(function(a){return a.n;}).join('、')); },400); } return nw; }
function achPanel(){ save.ach=save.ach||{};
  var h='<div class="h2">成就与称号</div><div class="list">'+ACH.map(function(a){ var got=save.ach[a.id]; return '<div class="li'+(got?'':' dim')+'"><div style="display:flex;gap:8px;align-items:center">'+iconHTML(got?'ex:奖章':'ui:金锁',34)+'<div><b>'+a.n+'</b><small>'+a.d+' · 称号「'+a.t+'」'+(a.fr?' + 头像框':'')+'</small></div></div>'+(got?'<button class="btn sm tsel" data-t="'+a.id+'">'+(save.title===a.id?'佩戴中':'佩戴')+'</button>':'<span>未达成</span>')+'</div>'; }).join('')+'</div><button class="btn sm" id="bBk">返回</button>'; showPanel(h);
  Array.prototype.forEach.call(document.querySelectorAll('.tsel'),function(b){ b.onclick=function(){ save.title=b.getAttribute('data-t'); persist(); achPanel(); }; });
  $('bBk').onclick=menu; }
function rankPanel(){ var r=(save.rank||[]);
  var h='<div class="h2">'+iconHTML('ui:奖杯',30)+' 无尽榜（本机最高纪录）</div><div class="list">'+(r.length?r.map(function(x,i){ return '<div class="li"><div style="display:flex;gap:8px;align-items:center"><b class="rk r'+i+'">'+(i+1)+'</b>'+portrait(HERO[x.h]?HERO[x.h].spr:'heroes:孙悟空',34)+'<div><b>'+x.s+' 分</b><small>'+(HERO[x.h]?HERO[x.h].name:'')+' · Stage '+x.st+' · Kills '+x.k+' · '+fmt(x.t)+(x.c?' · 紧箍'+x.c+'档':'')+'</small></div></div><span style="white-space:nowrap;font-size:12px">'+x.d.slice(5)+'</span></div>'; }).join(''):'<div class="sub">还没有纪录，打一局吧</div>')+'</div><div class="ds c">分数 = 到达关数 × 1000 + 击杀数（紧箍每档再 +20%）</div><button class="btn sm" id="bBk">返回</button>'; showPanel(h); $('bBk').onclick=menu; }
function addRank(){ var reached=run.loop*STAGES.length+run.stage+1, sc=Math.round((reached*1000+run.kills)*(1+(run.curse||0)*0.2)); save.rank=save.rank||[]; save.rank.push({s:sc,h:HD.id,st:reached,k:run.kills,t:Math.floor(run.t),c:run.curse||0,d:today()}); save.rank.sort(function(a,b){return b.s-a.s;}); save.rank.length=Math.min(10,save.rank.length); return sc; }
function titleOf(){ var a=ACH.filter(function(x){return x.id===save.title;})[0]; return a?a:null; }
function frameOf(){ var best=null; ACH.forEach(function(a){ if(save.ach&&save.ach[a.id]&&a.fr) best=a.fr; }); return best; }

// ---------- 局外天赋树「取经路」 ----------
var TAL=[
 {k:'a',n:'降妖',c:'#f87171',ic:'ui:双剑',nodes:['金刚怒目','火眼金睛','降龙伏虎','法天象地','斗战胜佛'],d:['伤害 +5%','暴击 +3%','伤害 +5%','暴击伤害 +20%','伤害 +8%']},
 {k:'b',n:'护法',c:'#60a5fa',ic:'ui:盾',nodes:['铜皮铁骨','金蝉脱壳','八九玄功','不坏金身','万劫不磨'],d:['生命 +20','护甲 +3%','生命 +30','每秒回血 +0.8','护甲 +5%']},
 {k:'c',n:'化缘',c:'#fbbf24',ic:'ui:铜钱',nodes:['沿门托钵','筋斗云','七十二变','聚宝有方','福星高照'],d:['铜钱 +8%','移速 +5%','换签符 +1','拾取范围 +20%','掉宝率 +25%']}
];
function talLv(k){ save.tal=save.tal||{a:0,b:0,c:0}; return save.tal[k]||0; }
function talCost(i){ return [150,300,500,800,1200][i]; }
function talStats(){ var o={dmg:0,crit:0,critD:0,hp:0,armor:0,regen:0,coin:0,spd:0,rr:0,pick:0,luck:0}, a=talLv('a'), b=talLv('b'), c=talLv('c');
  if(a>0)o.dmg+=0.05; if(a>1)o.crit+=0.03; if(a>2)o.dmg+=0.05; if(a>3)o.critD+=0.2; if(a>4)o.dmg+=0.08;
  if(b>0)o.hp+=20; if(b>1)o.armor+=0.03; if(b>2)o.hp+=30; if(b>3)o.regen+=0.8; if(b>4)o.armor+=0.05;
  if(c>0)o.coin+=0.08; if(c>1)o.spd+=0.05; if(c>2)o.rr+=1; if(c>3)o.pick+=0.2; if(c>4)o.luck+=0.25; return o; }
function talentPanel(){
  var h='<div class="h2">'+iconHTML('ex:天赋卷',30)+' 取经路天赋</div><div class="coins crow">'+iconHTML('ui:铜钱',18)+' '+save.coins+coinAdHTML(false)+'</div><div class="tal">';
  TAL.forEach(function(br){ var lv=talLv(br.k); h+='<div class="tcol"><div class="th" style="color:'+br.c+'">'+iconHTML(br.ic,26)+br.n+'</div>';
    br.nodes.forEach(function(nm,i){ var st=i<lv?'got':(i===lv?'next':'lock'); h+='<div class="tn '+st+'" '+(st==='next'?'data-k="'+br.k+'"':'')+' style="--c:'+br.c+'"><b>'+nm+'</b><small>'+br.d[i]+'</small>'+(st==='next'?'<em>'+iconHTML('ui:铜钱',12)+talCost(i)+'</em>':'')+'</div>'; });
    h+='</div>'; });
  h+='</div><div class="ds c">每条路依次点亮，效果永久生效</div><button class="btn sm" id="bBk">返回</button>'; showPanel(h);
  Array.prototype.forEach.call(document.querySelectorAll('.tn.next'),function(el){ el.onclick=function(){ var k=el.getAttribute('data-k'), c=talCost(talLv(k)); if(save.coins<c){ lackCoin(c-save.coins); return; } save.coins-=c; save.tal[k]++; persist(); sfx('big'); talentPanel(); }; });
  bindCoinAd(talentPanel);
  $('bBk').onclick=menu; }

// ---------- 同书羁绊（身上有这些人物的招牌技能就触发） ----------
var BONDS=[
 {n:'桃园结义',h:['liubei','guanyu','zhangfei'],d:'伤害 +15%',f:function(b){b.dmg=(b.dmg||0)+0.15;}},
 {n:'五虎上将',h:['guanyu','zhangfei','zhaoyun','machao','huangzhong'],d:'暴击 +10%',f:function(b){b.crit=(b.crit||0)+0.1;}},
 {n:'既生瑜何生亮',h:['zhouyu','zhuge'],d:'出招快 10%',f:function(b){b.cd=(b.cd||0)+0.1;}},
 {n:'取经师徒',h:['wukong','bajie','wujing','tangseng'],d:'生命 +60，回血 +1',f:function(b){b.hp=(b.hp||0)+60; b.regen=(b.regen||0)+1;}},
 {n:'真假美猴王',h:['wukong','liuer'],d:'伤害 +12%',f:function(b){b.dmg=(b.dmg||0)+0.12;}},
 {n:'牛魔王一家',h:['honghaier','tieshan'],d:'灼烧伤害 +40%',f:function(b){b.burn=(b.burn||0)+0.4;}},
 {n:'天庭战神',h:['nezha','erlang'],d:'暴击 +8%',f:function(b){b.crit=(b.crit||0)+0.08;}},
 {n:'梁山聚义',h:['songjiang','wusong','luzhishen','likui'],d:'伤害 +10%，移速 +8%',f:function(b){b.dmg=(b.dmg||0)+0.1; b.spd=(b.spd||0)+0.08;}},
 {n:'神射双雄',h:['huarong','yanqing'],d:'暴击 +10%',f:function(b){b.crit=(b.crit||0)+0.1;}},
 {n:'浪里白条',h:['zhangshun','sunerniang'],d:'拾取范围 +30%',f:function(b){b.pick=(b.pick||0)+0.3;}}
];
BONDS.forEach(function(b){ b.sk=b.h.map(function(id){return HERO[id]&&HERO[id].skill;}).filter(Boolean); b.ok=b.sk.length>=2; });
function activeBonds(){ if(!run) return []; var ids={}; run.slots.forEach(function(s){ ids[s.id]=1; }); ids[HD.skill]=1; return BONDS.filter(function(b){ return b.ok&&b.sk.every(function(id){return ids[id];}); }); }
function bondHint(id){ var ids={}; run.slots.forEach(function(s){ids[s.id]=1;}); ids[HD.skill]=1; var b=BONDS.filter(function(b){ return b.ok&&b.sk.indexOf(id)>=0&&!b.sk.every(function(x){return ids[x];})&&b.sk.filter(function(x){return x!==id&&ids[x];}).length>=Math.max(1,b.sk.length-2); })[0]; return b; }

// ---------- 法宝共鸣：身上装备 = 技能对应的原著兵器/法宝，该技能伤害 +30%、图标发金光 ----------
function resonant(inst){ if(!run||!run.eq||!LOOKS[inst.id]) return false; var ic='prop:'+LOOKS[inst.id].ic; for(var k in run.eq){ var e=run.eq[k]; if(e&&EQ_BY[e.id].icon===ic) return true; } return false; }

// ---------- 炼丹炉开箱（首领宝箱：1 / 3 / 5 颗金丹 = 1 / 3 / 5 次升级） ----------
var FURN_FIX=[1,1,3,1,1,5];
function openFurnace(){
  state='levelup'; save.furnN=save.furnN||0; var n=save.furnN<6?FURN_FIX[save.furnN]:(function(){var r=Math.random()*(1+talStats().luck); return r>1.0?5:(r>0.75?3:1);})(); save.furnN++; persist();
  var h='<div class="h2">'+(curBook()==='sg'?'锦囊宝匣':(curBook()==='sh'?'天罡石碑':'太上老君炼丹炉'))+'</div><div class="furn"><div class="rays"></div>'+iconHTML('prop:八卦炉',120)+'<div class="dans" id="dans"></div></div><div class="sub" id="fres" style="min-height:24px">炉火正旺……</div><button class="btn gold" id="bFur">开炉</button>';
  showPanel(h,'lv'); sfx('fire');
  var opened=false; $('bFur').onclick=function(){ if(opened){ hidePanel(); run.pendingLv+=n; state='play'; return; } opened=true; sfx(n>=5?'big':'lvl'); var d=$('dans'); d.innerHTML=new Array(n+1).join(iconHTML('item:jd',34)); d.className='dans n'+n; $('fres').innerHTML='<b style="color:'+(n>=5?'#fbbf24':'#fde68a')+';font-size:20px">炼出 '+n+' 颗金丹'+(n>=5?'，九转大成！':'')+'</b><br>立刻升级 '+n+' 次'; if(n>=5){ run.fl=0.5; run.flc='#ffd166'; } $('bFur').textContent='收下';
    if(adsAllowed()){ var ab=document.createElement('button'); ab.className='btn ad'; ab.id='bFurAd'; ab.innerHTML=iconHTML('ui:宝箱',20)+' 看视频再炼一颗（多升一级）'; $('bFur').after(ab); ab.onclick=function(){ Ads.show('炼丹炉加炼').then(function(ok){ if(ok) n++; ab.remove(); $('fres').innerHTML+='<br><b style="color:#86efac">加炼成功：共升级 '+n+' 次</b>'; }); }; } };
}

// ---------- 偷宝小妖（追上打死爆铜钱雨 + 装备） ----------
function spawnThief(){ var wl=waveList(), m=wl[0], a=Math.random()*6.283, e=spawnEnemy(m,0,P.x+Math.cos(a)*260,P.y+Math.sin(a)*200); if(!e) return; e.thief=15; e.mt='walk'; e.hpMax*=12; e.hp=e.hpMax; e.spd=P.spd*0.82; e.h*=1.2; e.dmg=0;
  toast(curBook()==='sg'?'偷印小吏抱着官印跑了！追！':(curBook()==='sh'?'鼓上蚤时迁偷了宝贝！追！':'偷桃小猴背着蟠桃跑了！追！')); }
function thiefLoot(e){ for(var i=0;i<26;i++) props.push({k:'coinp',x:e.x+(Math.random()-0.5)*120,y:e.y+(Math.random()-0.5)*90,v:2}); dropEq(e.x,e.y,1); boomFx(e.x,e.y,110,'#ffd166'); bigBanner('追上了！','铜钱雨 + 装备',false); }

// ---------- 山门（过关后选下一关奖励） ----------
var DOORS=[{k:'coin',n:'金钱门',ic:'ui:铜钱',d:'开局送 80 铜钱'},{k:'eq',n:'宝器门',ic:'ui:宝箱',d:'本关精英必掉装备'},{k:'skill',n:'悟道门',ic:'ui:升级',d:'开局连升两级'},{k:'heal',n:'蟠桃门',ic:'item:pt',d:'开局回满血，生命上限 +20'}];
function applyDoor(k){ if(k==='coin') run.coins+=80; else if(k==='eq') run.eqDoor=1; else if(k==='skill') run.pendingLv+=2; else if(k==='heal'){ run.bless.hp=(run.bless.hp||0)+20; recomputeStats(); P.hp=P.hpMax; } }

// ---------- 动态难度缓存 ----------
var dmCache={t:-9,v:null,r:null};
function dmC(){ if(!dmCache.v||dmCache.r!==run||Math.abs(run.t-dmCache.t)>0.5){ dmCache={t:run.t,v:diffMul(),r:run}; } return dmCache.v; }
// 偷宝小妖：拼命逃跑，15 秒没追上就跑了
function thiefAI(en,dt,dx,dy,d){ en.thief-=dt; if(en.thief<=0){ en.alive=false; toast('小贼跑掉了……'); return [0,0]; }
  var zz=Math.sin(run.t*3+en.ph)*0.6; return [(-dx/d+(-dy/d)*zz)*en.spd,(-dy/d+(dx/d)*zz)*en.spd]; }

// ---------- 地面主题（每关不同） ----------
var groundKey=null, groundTS=384, groundBase=null;
function groundTheme(){ if(!run) return MS.theme||'forest'; if(run.inAdv){ var ic=run.inAdv.ic||''; return /仙府|古寺/.test(ic)?'heaven':(/营寨/.test(ic)?'desert':(/山寨/.test(ic)?'forest':'cave')); }
  var n=curStage().name; if(/火/.test(n)) return 'lava'; if(/洞/.test(n)) return 'cave'; if(/河|冰|寒/.test(n)) return 'ice'; if(/雷音|天竺|灵山|宫|观|国|城/.test(n)) return 'heaven'; if(/黄风|沙|乱石|岭/.test(n)) return 'desert'; return 'forest'; }
var STAGE_TINT=['rgba(0,0,0,0)','rgba(40,20,10,0.06)','rgba(10,20,50,0.08)','rgba(10,30,10,0.06)','rgba(30,10,40,0.08)','rgba(30,25,10,0.06)','rgba(0,0,0,0.12)'];

// ---------- 每帧小计时 ----------
var stageTitle=null;
function v4Tick(dt){
  if(P.atkT>0) P.atkT-=dt; if(P.hurtT>0) P.hurtT-=dt;
  for(var i=booms.length-1;i>=0;i--){ booms[i].t-=dt; if(booms[i].t<=0) booms.splice(i,1); }
  if(run.frenzyT>0) run.frenzyT-=dt; if(run.cursedT>0) run.cursedT-=dt;
  if(run.combo===0) run.frenzyN=0;
  if(stageTitle){ stageTitle.t-=dt; if(stageTitle.t<=0) stageTitle=null; }
  if(run.inAdv&&state==='play'){ run.inAdv.T-=dt; if(run.inAdv.T<=0){ run.inAdv.T=0; advDeath(true); } }
  run.minHp=Math.min(run.minHp===undefined?1:run.minHp,P.hp/P.hpMax);
}
var BOND_SHOW=null;
function drawV4Top(g,t){
  // 精英红光 / 护盾金泡 / 小贼钱袋
  for(var i=0;i<enemies.length;i++){ var e=enemies[i]; if(!e.alive||!(e.elite||e.shield>0||e.thief)) continue; var s=toS(e.x,e.y); if(s[0]<-60||s[0]>W+60||s[1]<-60||s[1]>H+160) continue;
    if(e.elite){ g.globalCompositeOperation='lighter'; var eg=glowSpr('#ff3b3b',Math.round(e.h*0.22)); g.globalAlpha=0.16; g.drawImage(eg.c,s[0]-eg.s/2,s[1]-e.h*0.5-eg.s/2,eg.s,eg.s); g.globalCompositeOperation='source-over'; g.globalAlpha=1;
      var bw=50, by=s[1]-e.h-12; g.fillStyle='rgba(0,0,0,0.6)'; g.fillRect(s[0]-bw/2-1,by-1,bw+2,6); g.fillStyle='#ff4d4d'; g.fillRect(s[0]-bw/2,by,bw*Math.max(0,e.hp/e.hpMax),4);
      g.font='900 10px sans-serif'; g.textAlign='center'; g.lineWidth=3; g.strokeStyle='#000'; var lb='精英'+(MT_N[e.mt]?'·'+MT_N[e.mt]:''); g.strokeText(lb,s[0],by-3); g.fillStyle='#ffb4b4'; g.fillText(lb,s[0],by-3); }
    if(e.thief){ icoDraw(g,'item:jbp',s[0],s[1]-e.h-18+Math.sin(t*10)*3,30); g.font='900 11px sans-serif'; g.textAlign='center'; g.lineWidth=3; g.strokeStyle='#000'; var tt='追！'+Math.ceil(e.thief)+'秒'; g.strokeText(tt,s[0],s[1]-e.h-36); g.fillStyle='#fde68a'; g.fillText(tt,s[0],s[1]-e.h-36); }
  }
  // 关卡标题卷轴
  if(stageTitle){ var k=stageTitle.t/2.2, a=Math.min(1,(1-k)*6,k*4), sc=1+Math.max(0,k-0.85)*2; g.save(); g.globalAlpha=a; g.translate(W/2,H*0.25); g.scale(sc,sc);
    icoDraw(g,'ui:卷轴',0,0,Math.min(W*0.9,300)*0.62,{sx:1.6}); g.textAlign='center'; g.font='800 12px serif'; g.fillStyle='#7c2d12'; g.fillText((run.loop?'轮回第'+(run.loop+1)+'世 · ':'')+'第'+(run.stage+1)+'关 · '+curStage().hui,0,-12); g.font='900 26px serif'; g.fillStyle='#3b1d0a'; g.fillText(curStage().name,0,18); g.restore(); g.globalAlpha=1; }
  // 连斩狂暴
  if(run.frenzyT>0){ icoDraw(g,'ex:狂暴',W/2-62,H-22,20,{alpha:0.9}); g.font='800 12px sans-serif'; g.textAlign='center'; g.lineWidth=3; g.strokeStyle='#000'; var ft='狂暴 '+Math.ceil(run.frenzyT)+'秒 · 攻速翻倍'; g.strokeText(ft,W/2+8,H-18); g.fillStyle='#ffc46b'; g.fillText(ft,W/2+8,H-18); }
  // 奇遇倒计时
  if(run.inAdv){ var T=run.inAdv.T; g.textAlign='center'; g.font='900 20px sans-serif'; g.lineWidth=5; g.strokeStyle='#000'; var at='奇遇·'+run.inAdv.nm+'　'+Math.ceil(T)+'秒'; g.strokeText(at,W/2,H-40); g.fillStyle=T<15?'#ff6b6b':'#ff8ce0'; g.fillText(at,W/2,H-40); }
}

// ---------- 读档继续 ----------
function resumeRun(){ var o=save.active; if(!o||!HERO[o.hero]) return menu(); camp.load={}; camp.ins=null; restoreRun(o); state='play'; hidePanel(); $('hud').classList.remove('hide'); $('bossbar').classList.add('hide'); if(use3D) R3.clearHero();
  cam.x=P.x; cam.y=P.y; run.lastWave=0; stageProps(); renderSkillbar(); renderEqbar(); stageTitle={t:2.2}; groundKey=null;
  var wl=waveList(); for(var i=0;i<18;i++){ var a=i/9*6.283, r=i<9?170:250; spawnEnemy(wl[i%wl.length],0,Math.cos(a)*r,Math.sin(a)*r); } toast('读档成功，接着降妖'); }
function doorPanel(){ state='levelup'; var ds=DOORS.slice().sort(function(){return Math.random()-0.5;}).slice(0,3);
  var h='<div class="h2">三道山门 · 选一道</div><div class="sub" style="margin:0 0 8px">门上写着下一关的好处，走进哪道就得哪样</div><div class="cards doors" id="doorp">'+ds.map(function(d,i){return '<div class="card door" data-i="'+i+'"><div class="ic">'+iconHTML(d.ic,46)+'</div><div class="tx"><div class="nm">'+d.n+'</div><div class="ds">'+d.d+'</div></div></div>';}).join('')+'</div>';
  showPanel(h,'lv'); bindCards(function(i){ applyDoor(ds[i].k); hidePanel(); state='play'; saveActive(snap()); toast(ds[i].n+'：'+ds[i].d); }); }
var UPIC={atk:'ui:双剑',hp:'ui:红心',spd:'ui:飞靴',pick:'item:cs',xp:'ui:古书',coin:'ui:铜钱'};
function queueTick(){ if(state!=='play') return; if(run.pendingLv>0){ run.pendingLv--; openLevelUp(); } else if(run.chests>0){ run.chests--; openChest(); } else if(run.clearAt&&run.t>=run.clearAt&&!run.inAdv){ run.clearAt=0; run.cleared=(run.cleared||0)+1; stageClearPanel(); } }

// ---------- 测试接口扩展 ----------
function v4TestInstall(){ var G=window.G;
  G.eq=function(id,q,wear){ var inst={id:id,q:q||0,uid:'t'+Math.random()}; if(wear!==false){ run.eq[EQ_BY[id].slot]=inst; recomputeStats(); renderEqbar(); lookCache.o=null; } return inst; };
  G.stashAdd=function(id,q){ var it={id:id,q:q||0,uid:'s'+Math.random()}; save.stash.push(it); return it; };
  G.loadout=function(sl,i){ camp.load[sl]=save.stash[i]; }; G.campIns=function(){ for(var k in camp.load) if(camp.load[k]){ camp.ins=camp.load[k]; break; } };
  G.dropEq=function(q){ dropEq(P.x+70,P.y,q||0); }; G.eqPick=function(id,q){ eqPickup({id:id,q:q||0,uid:'t'}); };
  G.advAt=function(dx,dy){ for(var i=props.length-1;i>=0;i--) if(props[i].k==='adv') props.splice(i,1); var o=ADV_KIND[curBook()][0]; props.push({k:'adv',x:P.x+dx,y:P.y+dy,ic:'eq:'+o[0],nm:o[1],t:75}); };
  G.arrowInfo=function(){ return guideLast; };
  G.testBanner=function(){ bigBanner('首领登场','测试首领',true); bannerT=1.2; }; G.setCombo=function(n){ run.combo=n; };
  G.walkToAdv=function(){ for(var i=0;i<props.length;i++) if(props[i].k==='adv'){ P.x=props[i].x-10; P.y=props[i].y; cam.x=P.x; cam.y=P.y; } };
  G.guideDemo=function(){ for(var i=props.length-1;i>=0;i--) if(props[i].k==='adv') props.splice(i,1); G.prop('shop',{dx:-520,dy:-60}); G.prop('altar',{dx:480,dy:260}); props.push({k:'frag_chest',x:P.x+60,y:P.y-640}); dropEq(P.x-300,P.y+620,3); G.prop('pet',{dx:520,dy:-300}); props.push({k:'frag',x:P.x-470,y:P.y+330}); var bd=STAGES[0].boss; var e=spawnEnemy(bd,1,P.x+650,P.y-420); if(e){ e.boss=true; run.bossAlive=e; } };
  G.adv=function(){ var o=ADV_KIND[curBook()][0]; return props.push({k:'adv',x:P.x+130,y:P.y-20,ic:'eq:'+o[0],nm:o[1],t:40}); };
  G.advAsk=function(){ var o=ADV_KIND[curBook()][0]; openAdvAsk({ic:'eq:'+o[0],nm:o[1]}); };
  G.advIn=function(){ var o=ADV_KIND[curBook()][0]; advEnter({ic:'eq:'+o[0],nm:o[1]}); }; G.advEnd=function(w){ advEnd(w); };
  G.prop=function(k,ex){ ex=ex||{}; var p={k:k,x:P.x+(ex.dx||110),y:P.y+(ex.dy||0),t:60}; if(k==='event') p.e=pickEvent(); if(k==='pet') p.id=ex.id||Object.keys(PETS).filter(function(x){return PETS[x].book===curBook();})[0]; if(k==='brk') p.ic=BREAK_IC[curBook()][ex.i||0]; if(k==='coinp') p.v=1; props.push(p); return p; };
  G.shop=openShop; G.altar=openAltar; G.wheel=openFragChest; G.event=function(){ openEvent({e:pickEvent()}); };
  G.pet=function(id){ addPet(id); }; G.weather=function(k){ run.weather={k:k,t:20,T:20}; wBan={k:k,t:2.4}; };
  G.clear=function(){ stageClearPanel(); }; G.door=doorPanel; G.extract=extractRun; G.loss=lossShow; G.death=onDeath;
  G.camp=campPanel; G.stash=stashPanel; G.sign=signPanel; G.daily=dailyPanel; G.ach=achPanel; G.rank=rankPanel; G.talent=talentPanel; G.furnace=openFurnace;
  G.thief=spawnThief; G.frenzy=function(){ run.combo=150*(run.frenzyN+1)-1; run.comboT=2; }; G.elite=function(mt){ var wl=waveList(); var e=spawnEnemy(wl[0],2,P.x+150,P.y); if(e&&mt) e.mt=mt; return !!e; };
  G.typed=function(t,n){ n=n||1; var wl=waveList(); for(var i=0;i<n;i++){ var e=spawnEnemy(wl[i%wl.length],0,P.x+150+i*26,P.y+(i-n/2)*34); if(e) e.mt=t; } };
  G.warn=function(){ warn({k:'circle',x:P.x+70,y:P.y+10,r:80,t:1.5,c:'#ff3b3b'}); warn({k:'line',x:P.x-170,y:P.y-90,a:0.25,len:300,w:22,t:1.5,c:'#ff9f1c'}); warn({k:'arc',x:P.x+90,y:P.y+110,a:3.6,r:100,t:1.5,c:'#ff3b3b'}); };
  G.boom=function(n){ for(var i=0;i<(n||1);i++) boomFx(P.x+(Math.random()-0.5)*260,P.y+(Math.random()-0.5)*300,90+Math.random()*80,['#ff7a1a','#ffd166','#ff3b3b'][i%3]); };
  G.en=function(){ return enemies; };
  G.saveQuit=function(){ saveActive(snap()); menu(); }; G.resume=resumeRun; G.diff=function(){ return diffMul(); }; G.power=power;
  G.stats=function(){ return {hurt:run.hurtN||0,minHp:+((run.minHp===undefined?1:run.minHp)).toFixed(2),pw:+power().toFixed(1),dmHp:+diffMul().hp.toFixed(2),dmDmg:+diffMul().dmg.toFixed(2)}; };
  G.bonds=function(){ return activeBonds().map(function(b){return b.n;}); }; G.looks=function(){ return getLooks(); }; G.heroDraw=function(){ return HERO_H; };
  G.relic=function(id){ run.relics.push(id); recomputeStats(); }; G.camp0=camp; G.icons=function(){ return Object.keys(ICONS).length; };
}

// ====================== v0.4.1.4 菜单背景：实时游戏场景（主角在西行路上割草，镜头缓慢推近又拉远、绕着主角慢慢转） ======================
var MS={t:0,mons:[],dead:[],fx:[],gems:[],z:1.1,hx:0,hy:0,face:1,atk:0,atkCd:0.6,stage:0,theme:'forest',bossCd:9,init:false,low:false};
function msThemeOf(st){ var n=STAGES[st].name; if(/火/.test(n)) return 'lava'; if(/洞/.test(n)) return 'cave'; if(/河|冰|寒/.test(n)) return 'ice'; if(/雷音|天竺|灵山|宫|观|国|城/.test(n)) return 'heaven'; if(/黄风|沙|乱石|岭/.test(n)) return 'desert'; return 'forest'; }
function msReset(){ var top=Math.max(1,Math.min(STAGES.length,save.bestStage||1)); MS.stage=Math.floor(Math.random()*top); MS.theme=msThemeOf(MS.stage);
  MS.mons=[]; MS.dead=[]; MS.fx=[]; MS.gems=[]; MS.t=Math.random()*40; MS.bossCd=6; MS.init=true; MS.hx=0; MS.hy=0; cam.x=0; cam.y=-(H*0.21-H/2)/1.12-36; }
function msLowFx(on){ if(on===MS.low) return; MS.low=on; if(window.R3&&R3.ok&&use3D) R3.setDPR(on?1:Math.min(DPR,1.5)); if(!on) MS.init=false; }
function msSpawn(boss){ var st=STAGES[MS.stage], def=boss?st.boss:st.minions[Math.floor(Math.random()*st.minions.length)]; if(!def||!META[def.spr]) return;
  var a=Math.random()*6.283, d=(Math.max(W,H)*0.55+40)/MS.z; MS.mons.push({x:MS.hx+Math.cos(a)*d,y:MS.hy+Math.sin(a)*d*0.85,spr:def.spr,h:boss?118:42*(0.9+Math.random()*0.25),boss:boss,hp:boss?5:1,sp:boss?34:38+Math.random()*26,ph:Math.random()*6.28,face:1,flash:0,atk:0}); }
function msTick(dt){
  if(!MS.init) msReset(); MS.t+=dt; var t=MS.t;
  // 主角沿一条弯弯曲曲的西行路慢慢走
  var nx=Math.cos(t*0.11)*150+t*14, ny=Math.sin(t*0.17)*70; var vx=(nx-MS.hx)/Math.max(dt,1e-3); if(Math.abs(vx)>3) MS.face=vx>0?1:-1; MS.hx=nx; MS.hy=ny;
  // 镜头：缓慢推近/拉远 + 绕主角慢慢转一圈
  MS.z=1.12+0.12*Math.sin(t*0.09); var oa=t*0.07; cam.x+=(MS.hx+Math.cos(oa)*46-cam.x)*Math.min(1,dt*1.5); var ty=MS.hy-(H*0.21-H/2)/MS.z-36; cam.y+=(ty+Math.sin(oa)*24-cam.y)*Math.min(1,dt*1.5); // 主角放在屏幕上方那块空地上（菜单内容压在下面）
  var N=MS.low?14:20; if(MS.mons.length<N&&Math.random()<dt*6) msSpawn(false);
  MS.bossCd-=dt; if(MS.bossCd<=0&&!MS.mons.some(function(m){return m.boss;})){ MS.bossCd=16; msSpawn(true); }
  for(var i=MS.mons.length-1;i>=0;i--){ var m=MS.mons[i], dx=MS.hx-m.x, dy=MS.hy-m.y, d=Math.hypot(dx,dy)||1, stop=m.boss?70:34;
    if(d>stop){ m.x+=dx/d*m.sp*dt; m.y+=dy/d*m.sp*dt; m.ph+=dt*(5+m.sp*0.05); } else { m.atk=Math.max(m.atk,0.3); }
    if(Math.abs(dx)>4) m.face=dx>0?1:-1; m.flash=Math.max(0,m.flash-dt); m.atk=Math.max(0,m.atk-dt);
    if(d>Math.max(W,H)*1.4) MS.mons.splice(i,1); }
  // 主角出招：挥一棍扫倒身边一圈
  MS.atkCd-=dt; MS.atk=Math.max(0,MS.atk-dt);
  if(MS.atkCd<=0){ var near=MS.mons.filter(function(m){ return Math.hypot(m.x-MS.hx,m.y-MS.hy)<(m.boss?120:96); });
    if(near.length){ MS.atkCd=0.55+Math.random()*0.35; MS.atk=0.3; var ang=Math.atan2(near[0].y-MS.hy,near[0].x-MS.hx); MS.face=Math.cos(ang)>=0?1:-1;
      MS.fx.push({k:'arc',x:MS.hx,y:MS.hy-20,a:ang,t:0.32,d:0.32,c:['#ffd166','#7dd3fc','#ff8fab','#a7f3d0'][Math.floor(t*0.2)%4]});
      near.forEach(function(m){ m.hp--; m.flash=0.12; if(m.hp<=0){ var j=MS.mons.indexOf(m); if(j>=0) MS.mons.splice(j,1); MS.dead.push({x:m.x,y:m.y,spr:m.spr,h:m.h,face:m.face,dir:m.x<MS.hx?-1:1,t:0,d:0.7});
        MS.fx.push({k:'pop',x:m.x,y:m.y-m.h*0.5,t:0.35,d:0.35,c:m.boss?'#ff5d5d':'#fff3b0'}); for(var g=0;g<(m.boss?6:1);g++) MS.gems.push({x:m.x+(Math.random()-0.5)*20,y:m.y+(Math.random()-0.5)*14,v:m.boss?3:Math.floor(Math.random()*2),t:0}); } });
    } else MS.atkCd=0.2; }
  for(var k=MS.dead.length-1;k>=0;k--){ MS.dead[k].t+=dt; if(MS.dead[k].t>MS.dead[k].d) MS.dead.splice(k,1); }
  for(var f=MS.fx.length-1;f>=0;f--){ MS.fx[f].t-=dt; if(MS.fx[f].t<=0) MS.fx.splice(f,1); }
  for(var q=MS.gems.length-1;q>=0;q--){ var gm=MS.gems[q]; gm.t+=dt; if(gm.t>0.9){ var gx=MS.hx-gm.x, gy=MS.hy-20-gm.y, gd=Math.hypot(gx,gy)||1; gm.x+=gx/gd*Math.min(gd,dt*420); gm.y+=gy/gd*Math.min(gd,dt*420); if(gd<14) MS.gems.splice(q,1); } }
}
function msS(x,y){ return [(x-cam.x)*MS.z+W/2,(y-cam.y)*MS.z+H/2]; }
function msDrawBg(g){ // 地面层：影子 + 主角脚下光圈；没有 WebGL 时直接画妖怪
  g.fillStyle='rgba(0,0,0,0.28)'; g.beginPath();
  MS.mons.forEach(function(m){ var s=msS(m.x,m.y), rw=m.h*0.32*MS.z; g.moveTo(s[0]+rw,s[1]); g.ellipse(s[0],s[1],rw,rw*0.38,0,0,6.283); });
  var hs=msS(MS.hx,MS.hy); g.moveTo(hs[0]+22*MS.z,hs[1]); g.ellipse(hs[0],hs[1],22*MS.z,8.5*MS.z,0,0,6.283); g.fill();
  var pu=0.5+0.5*Math.sin(MS.t*4); g.save(); g.translate(hs[0],hs[1]); g.scale(1,0.42); g.lineWidth=3; g.strokeStyle='rgba(255,220,100,'+(0.55+0.3*pu)+')'; g.beginPath(); g.arc(0,0,(23+pu*2)*MS.z,0,6.283); g.stroke(); g.restore();
  if(!use3D){ var list=MS.mons.concat(MS.dead).sort(function(a,b){return a.y-b.y;});
    list.forEach(function(m){ var s=msS(m.x,m.y); g.save(); g.translate(s[0],s[1]-(m.d?0:Math.abs(Math.sin(m.ph||0))*3*MS.z)); if(m.d) g.rotate(m.dir*1.3*Math.min(1,m.t/m.d*1.5)); spr2d(g,m.spr,0,0,m.h*MS.z,m.face,m.d?1-m.t/m.d*0.6:1); g.restore(); }); }
}
function msDraw3D(){ if(!use3D) return; R3.begin();
  MS.mons.forEach(function(m){ R3.mon(m.x,m.y,(m.atk>0&&!m.boss&&META[m.spr+'#a'])?m.spr+'#a':m.spr,m.h,m.ph,m.atk>0?(MS.hx<m.x?0.22:-0.22):0,0,1,m.face,m.flash*8,0,1); });
  MS.dead.forEach(function(c){ var k=Math.min(1,c.t/c.d*1.6); R3.mon(c.x,c.y,c.spr,c.h*(1-0.15*k),0,-c.dir*1.45*k,-0.1*k,0,c.face,k*0.3,0,1-k*0.5); });
  R3.render(cam.x,cam.y,0,0,MS.t,MS.z); }
function msDrawTop(g){ if(!MS.init) return; var t=MS.t, Z=MS.z;
  // 经验球
  var gks=['ui:经验绿','ui:经验蓝','ui:经验紫','ui:经验金'];
  MS.gems.forEach(function(gm,i){ var s=msS(gm.x,gm.y), sp=icoSpr(gks[gm.v],15); if(sp) g.drawImage(sp.c,s[0]-sp.w/2,s[1]-sp.h/2-5+Math.sin(t*6+i)*2,sp.w,sp.h); });
  // 主角（选人立绘 + 走路帧 + 出招前倾）
  var hd=HERO[save.hero]||D.heroes[0], hs=msS(MS.hx,MS.hy), bob=Math.abs(Math.sin(t*11))*4*Z;
  g.save(); g.translate(hs[0],hs[1]-bob); g.rotate(MS.atk>0?MS.face*0.16:MS.face*0.06); var hk=(MS.atk<=0&&META[hd.spr+'#w']&&Math.sin(t*11)>0)?hd.spr+'#w':hd.spr;
  if(MS.atk>0&&icoOK('atk:'+hd.name)) icoDraw(g,'atk:'+hd.name,0,2,HERO_ART*HERO_K*1.14*Z,{flip:MS.face,anchor:'b'}); else spr2d(g,hk,0,0,HERO_ART*HERO_K*Z,MS.face,1); g.restore();
  // 刀光、打击光
  g.globalCompositeOperation='lighter';
  MS.fx.forEach(function(f){ var s=msS(f.x,f.y), k=1-f.t/f.d;
    if(f.k==='arc'){ g.strokeStyle=f.c; g.globalAlpha=1-k; g.lineCap='round'; for(var w=0;w<3;w++){ g.lineWidth=(10-w*3)*Z; g.beginPath(); g.arc(s[0],s[1],(52+k*34+w*6)*Z,f.a-1.1+k*0.8,f.a+1.1+k*0.8); g.stroke(); } }
    else { var gs=glowSpr(f.c,Math.round(26*Z)); g.globalAlpha=1-k; var sz=gs.s*(0.6+k*0.8); g.drawImage(gs.c,s[0]-sz/2,s[1]-sz/2,sz,sz); } });
  g.globalCompositeOperation='source-over'; g.globalAlpha=1;
}

// ---------- 测试接口（自动化测试用，不影响玩家） ----------
window.G={
  get state(){return state;}, get run(){return run;}, get P(){return P;}, get fps(){return fps;}, get ms(){return {update:+msU.toFixed(2),render:+msR.toFixed(2)};}, get q(){return Q.level;}, get use3D(){return use3D;},
  adsOK:function(){return adsOK();}, alive:aliveCount, start:function(){startRun();}, hero:function(id){ if(!heroOwned(id)) save.heroes.push(id); save.hero=id; }, heroSelect:function(id){heroSelect(id||save.hero);}, menu:menu, upgrades:upgrades, book:book,
  give:function(id,lvl,branch,blvl){var s=null; run.slots.forEach(function(x){if(x.id===id)s=x;}); if(!s) s=addSkill(id); s.lvl=lvl||1; if(branch!==undefined){s.branch=branch; s.blvl=blvl||1; s.name=SK[id].branches[branch].name;} calcParams(s); recomputeStats(); renderSkillbar(); return s.name;},
  assistDmg:function(k){ if(!window.QA_TEST) return 0; run.assistMul=k; run.assist=(run.assist||0)+1; return k; },
  reviveTest:function(){ if(state!=='dead') return false; P.hp=P.hpMax; P.inv=3; ebul.length=0; warns.length=0; hidePanel(); state='play'; run.assist=(run.assist||0)+1; return true; }, // 自测用：记录为“辅助复活”
  counts:function(){var ml=0; texts.forEach(function(x){ ml=Math.max(ml,String(x.v).length); }); return {maxTxt:ml,bossTxt:($('bosstxt')||{}).textContent||'',texts:texts.length,ebul:ebul.length,parts:parts.length,hfx:hfx.length,fx:fx.length,rings:rings.length,booms:booms.length,alive:aliveCount(),q:Q.level,hp:P.hp,hpMax:P.hpMax};},
  fullKit:function(){ var b=curBook(), self=this; var want=[]; bBigs().slice(0,2).forEach(function(bg){ bg.recipe.forEach(function(r){ var id=r.split('_')[0]; if(want.indexOf(id)<0) want.push(id); }); });
    D.skills.forEach(function(x){ if(bookOf(x)===b&&want.indexOf(x.id)<0&&want.length<MAX_SLOTS+2) want.push(x.id); });
    want.forEach(function(id){ if(run.slots.length<MAX_SLOTS||run.slots.some(function(x){return x.id===id;})) try{ self.give(id,MAXLV,0,3); }catch(e){} });
    for(var r=0;r<3;r++) availableCombos().forEach(function(c){ try{doCombo(c);}catch(e){} }); recomputeStats(); renderSkillbar(); return run.slots.map(function(x){return x.name;}); },
  combos:function(){return availableCombos().map(function(c){return c.def.name;});},
  combo:function(name){var c=availableCombos().filter(function(x){return x.def.name===name;})[0]; if(c){doCombo(c); renderSkillbar();} return !!c;},
  levelUp:function(){run.pendingLv++;}, spawn:function(n,tough){var wl=waveList(); for(var i=0;i<n;i++){ var e=spawnEnemy(wl[i%wl.length],0,P.x+(Math.random()-0.5)*W*1.1,P.y+(Math.random()-0.5)*H*1.1); if(e&&tough){e.hp=e.hpMax=1e9;} }},
  prep3d:function(n){ if(!use3D) return 0; var t0=performance.now(); for(var k=0;k<n;k++){ R3.begin(); for(var i=0;i<enemies.length;i++){var e=enemies[i]; if(e.alive) R3.mon(e.x,e.y,e.spr,e.h,e.ph,e.lean,e.sq,1,e.face,0,0,1);} } return +((performance.now()-t0)/n).toFixed(3); },
  parts:function(){ var t0=performance.now(); drawBg(); var t1=performance.now(); draw3D(); if(use3D) R3.finish(); var t2=performance.now(); drawTop(); var t3=performance.now(); return {bg:+(t1-t0).toFixed(1),gl:+(t2-t1).toFixed(1),top:+(t3-t2).toFixed(1)}; },
  boss:function(){ run.stageT=STAGE_LEN*0.67; }, god:function(v){run.noDmg=v;}, kill:function(){run.noDmg=false; P.inv=0; hurtPlayer(99999);}, finish:function(m){finishRun(m);},
  stage:function(i){run.stage=i; run.stageT=0; run.bossSpawned=false; run.eliteSpawned=false;}, save:function(){return save;}, persist:persist, coins:function(v){save.coins=v;},
  autoMove:function(){ // 模拟普通玩家：贴着怪群边缘绕圈割，太近就躲
    var fx2=0,fy2=0; for(var i=0;i<enemies.length;i++){var e=enemies[i]; if(!e.alive) continue; var dx=P.x-e.x,dy=P.y-e.y,d2=dx*dx+dy*dy;
      if(d2<70*70){var w=(e.boss?3:1)/(d2+100); fx2+=dx*w*3; fy2+=dy*w*3;}
      else if(d2<260*260){var d=Math.sqrt(d2), w2=0.15/(d2+100); fx2-=dx*w2; fy2-=dy*w2; fx2+=-dy/d*0.002; fy2+=dx/d*0.002;}}
    for(var j=0;j<ebul.length;j++){var b=ebul[j],bx=P.x-b.x,by=P.y-b.y,bd=bx*bx+by*by; if(bd<60*60){fx2+=bx/(bd+50)*2; fy2+=by/(bd+50)*2;}}
    for(var w=0;w<warns.length;w++){var z=warns[w]; if(z.k!=='circle') continue; var zx=P.x-z.x,zy=P.y-z.y,zd=zx*zx+zy*zy; if(zd<(z.r+30)*(z.r+30)){fx2+=zx/(zd+50)*4; fy2+=zy/(zd+50)*4;}}
    var bo=run.bossAlive; if(bo&&bo.alive){ var bx2=bo.x-P.x, by2=bo.y-P.y, bd2=Math.hypot(bx2,by2)||1; if(bd2>140){ var pw=0.02*Math.min(3,(bd2-140)/80+0.5); fx2+=bx2/bd2*pw; fy2+=by2/bd2*pw; } } // 像真人一样追着首领打
    var l=Math.hypot(fx2,fy2); if(l>0.004){input.x=fx2/l; input.y=fy2/l;} else {input.x=Math.cos(run.t*0.5); input.y=Math.sin(run.t*0.5);} },
  setPlaySec:function(v){save.playSec=v;}, setT:function(v){run.t=v;}, choose:function(i){ if(curChoices&&state==='levelup'){ var c=document.querySelectorAll('#panel .card')[i||0]; if(c) c.click(); } },
  // 快进模拟（测试用）：不渲染，按 1/30 秒步长跑逻辑；auto=自动走位+自动选技能
  sim:function(sec,auto){ var steps=Math.round(sec*30), rank={combo:0,evo:1,bup:2,up:3,new:4,heal:5,coin:6};
    for(var i=0;i<steps;i++){
      if(state==='levelup'){ if(!auto) break; var ch=$('bOpen'); if(ch){ ch.click(); continue; }
        var auto2=['bFur','bWear','bAdvOk','bWok','bExOk','bLeave','bA2','bE0','bAdvNo'], hit2=false; if(window.SIM_ADV) auto2.splice(auto2.indexOf('bAdvNo'),0,'bAdvIn');
        if(window.SIM_EXIT&&$('bExit')){ $('bExit').click(); continue; }
        if($('bDeep')){ $('bDeep').click(); continue; }
        if($('doorp')){ $('doorp').querySelector('.card').click(); continue; }
        for(var a2=0;a2<auto2.length;a2++){ var bb=$(auto2[a2]); if(bb&&!bb.classList.contains('hide')){ bb.click(); hit2=true; break; } } if(hit2) continue;
        if(curChoices&&$('panel').querySelector('.card')){ var txt=$('panel').querySelector('.h2').textContent; if(txt.indexOf('进化')>=0&&txt.indexOf('升级')<0){ $('panel').querySelector('.card').click(); continue; }
          var sg=(HD.sig&&BIG[HD.sig])?recipeIds(BIG[HD.sig]):[]; var rk=function(c){ return (c.t==='new'&&sg.indexOf(c.id)>=0)?0.5:rank[c.t]; }; var bi=0; curChoices.forEach(function(c,j){ if(rk(c)<rk(curChoices[bi])) bi=j; }); $('panel').querySelectorAll('.card')[bi].click(); continue; } }
      if(state!=='play') break;
      if(auto) this.autoMove();
      update(1/30);
      queueTick();
    }
    updateHud(1); return {t:+run.t.toFixed(1),lvl:P.lvl,kills:run.kills,alive:aliveCount(),state:state,evo:+(run.firstEvo||0).toFixed(1),big:+(run.firstBig||0).toFixed(1),stage:run.stage+1,hp:Math.round(P.hp)}; },
  perf:function(n,gpu){ var tu=0,tr=0,mx=0; for(var i=0;i<n;i++){ var a=performance.now(); this.autoMove(); update(1/60); var b=performance.now(); render(); if(gpu&&use3D) R3.finish(); var c=performance.now(); tu+=b-a; tr+=c-b; mx=Math.max(mx,c-a);} return {update:+(tu/n).toFixed(2),render:+(tr/n).toFixed(2),max:+mx.toFixed(1),alive:aliveCount()}; },
  frame:function(){ var t0=performance.now(); render(); return performance.now()-t0; },
  drop:function(id,dx,dy){ dropItem(P.x+(dx||60),P.y+(dy||0),0,id,true); return !!ITEM_BY[id]; }, items:function(){return ITEMS.map(function(i){return i.id+':'+i.name+':'+i.tier;});}, useItem:function(id){ useItem(ITEM_BY[id],P.x,P.y); }, ult:function(){ ultFx('#ff4d4d','奥义 · 测试',true); },
  timeline:function(){return {evo:run.firstEvo,big:run.firstBig,lvl:P.lvl,t:run.t,kills:run.kills};}, quality:function(l){Q.level=l+1; slowAcc=99; adaptQuality(99,0);}
};
v4TestInstall();
})();
