// 广告接口（只做激励视频，TapTap H5 官方只支持激励视频）
// 自动判断环境：在 TapTap 里（宿主注入了 window.tap）就用真广告；233工坊版（AD_CONFIG.platform=233 或已有 MetaH5Ad）用 233乐园广告；在普通浏览器里用模拟广告，方便试玩。
// 官方文档：developer.taptap.cn 小游戏文档「激励视频广告」
// 规矩：
//  1) 只有玩家自己点“看视频”按钮才放广告；按钮上写清看完给什么。
//  2) 复活、看广告领铜钱不设新手保护（第一局、刚启动也能出）；其他入口首次启动 60 秒内、第一局第 1 关内不出（game.js 里 adsOK() 管）。
//  3) 只有看完（onClose 的 isEnded 为 true）才发奖励；中途关掉不给。
//  4) 广告拉不到（没填充、出错）不白送（复活、领铜钱都一样），提示“暂时没有广告，稍后再试”；留在原页面可再点/认了，不卡游戏。
(function(){
  // ===== 可配置项 =====
  var CONFIG = {
    mode: 'auto',        // 'auto'（TapTap 里用真广告，其他用模拟）| 'tap' | 'wx' | 'mock' | 'off'
    tapAdUnitId: '',     // TapTap H5 不用填（官方：H5 无需 adUnitId）；以后若后台给了广告位编号可填在这里
    wxAdUnitId: '',      // 以后搬微信时填微信激励视频广告位编号
    orientation: 'portrait',
    giveRewardWhenNoAd: true, // 广告拉不到时也送奖励，避免卡住玩家
    // ===== 233乐园（233工坊）激励视频 =====
    // 接口写法来自工坊内 AI 的回答，官方公开文档未找到印证（2026-12-13），真机必须先测再上线。
    platform: '',        // 233工坊版的 index.html 里设成 '233'，才会去加载 233 广告脚本
    metaSdkUrl: '',      // 233 广告脚本地址，在 233工坊版 index.html 的 AD_CONFIG 里填（TapTap 包里不出现外链）
    metaAdType: 1,       // 激励视频
    metaRewardOnFail: false // 233 播放失败（status=-1）时不发奖
  };
  if (window.AD_CONFIG) for (var k in window.AD_CONFIG) CONFIG[k] = window.AD_CONFIG[k];

  function inTap(){ return typeof tap !== 'undefined' && tap && typeof tap.createRewardedVideoAd === 'function'; }
  function inWx(){ return typeof wx !== 'undefined' && wx && typeof wx.createRewardedVideoAd === 'function'; }
  function inMeta(){ return typeof MetaH5Ad !== 'undefined' && MetaH5Ad && typeof MetaH5Ad.showAd === 'function'; }
  var MODE = CONFIG.mode;
  if (MODE === 'auto') MODE = inTap() ? 'tap' : ((inMeta() || CONFIG.platform === '233') ? 'meta' : 'mock');

  // 233 广告脚本：只在 233工坊版里按需加载，TapTap 版和试玩版不加载
  var metaState = inMeta() ? 'ready' : 'none'; // none | loading | ready | fail
  function loadMeta(){
    if (metaState === 'ready' || metaState === 'loading') return;
    if (inMeta()){ metaState = 'ready'; return; }
    if (!CONFIG.metaSdkUrl){ metaState = 'fail'; return; }
    try{
      metaState = 'loading';
      var s = document.createElement('script'); s.src = CONFIG.metaSdkUrl; s.async = true;
      s.onload = function(){ metaState = inMeta() ? 'ready' : 'fail'; };
      s.onerror = function(){ metaState = 'fail'; };
      document.head.appendChild(s);
    }catch(e){ metaState = 'fail'; }
  }
  if (MODE === 'meta') loadMeta();
  // 进游戏先问一次“支持不支持”，结果记进诊断日志（不影响玩）
  if (MODE === 'meta') setTimeout(function(){ waitMeta(8000).then(function(ok){ adLog('启动检查：脚本' + (ok ? '已加载' : '没加载上') + '；环境：' + JSON.stringify(envInfo())); if (ok) metaSupported().then(function(v){ adLog('启动检查：支持广告=' + v); }); }); }, 1500);
  function waitMeta(ms){
    return new Promise(function(res){
      var t0 = Date.now();
      (function chk(){
        if (inMeta()) return res(true);
        if (metaState === 'fail' || Date.now() - t0 > ms) return res(false);
        setTimeout(chk, 100);
      })();
    });
  }
  // 官方（创作者后台H5接入页）：回调给 {code, data}；isAdSupport 仅 code==0 且 data==1 才算支持；
  // showAd 仅 code==0 且 data.status==4 发奖。也兼容回调写成 (code, data) 两个参数、或直接给 true/false 的情况。
  function norm(a, b){
    if (b !== undefined && (typeof a === 'number' || typeof a === 'string')) return {code: Number(a), data: b};
    if (a && typeof a === 'object' && ('code' in a || 'data' in a)) return {code: a.code == null ? 0 : Number(a.code), data: a.data};
    return {code: 0, data: a};
  }
  function metaSupported(){
    return new Promise(function(res){
      var done = false; function fin(v){ if(!done){ done = true; res(v); } }
      try{
        if (typeof MetaH5Ad.isAdSupport !== 'function') return fin(true);
        MetaH5Ad.isAdSupport(CONFIG.metaAdType, function(a, b){
          var r = norm(a, b); adLog('支持回包：' + JSON.stringify(r)); window.AD_SUPPORT_RAW = r;
          if (r.code !== 0) return fin(false);
          var d = r.data;
          if (typeof d === 'boolean') return fin(d);
          if (typeof d === 'string') return fin(d === '1' || d === 'true');
          if (d && typeof d === 'object'){ var v = d.support != null ? d.support : (d.isSupport != null ? d.isSupport : d.result); return fin(v == null ? true : (v === true || v === 'true' || Number(v) === 1)); }
          fin(Number(d) === 1);
        });
      }catch(e){ adLog('支持查询出错：' + e); return fin(false); }
      setTimeout(function(){ adLog('支持查询3秒没回'); fin(false); }, 3000);
    });
  }
  // 环境信息（诊断用）：233 广告脚本按这些判断走哪条路（iframe 父页面域名 / iOS 原生 / 安卓原生）
  function envInfo(){
    var o = {};
    try{ o.ua = navigator.userAgent; }catch(e){}
    try{ o.iframe = window.self !== window.top; }catch(e){ o.iframe = '查不了'; }
    try{ o.referrer = document.referrer; }catch(e){}
    try{ o.host = location.host; }catch(e){}
    try{ o.iosBridge = !!(window.webkit && window.webkit.messageHandlers); }catch(e){}
    try{ o.androidBridge = !!window.MetaX; }catch(e){}
    try{ o.appUA = /paradise|MetaH5Game/i.test(navigator.userAgent); }catch(e){}
    o.sdk = metaState; o.hasMeta = inMeta();
    return o;
  }
  // 把 233 广告脚本自己打印的日志（MetaH5Ad: ...）也收进诊断日志
  try{
    var _cl = console.log;
    console.log = function(){ try{ var t = Array.prototype.join.call(arguments, ' '); if (/MetaH5Ad/.test(t)) adLog('[SDK] ' + t.replace(/%c/g, '').replace(/color:[^;]*;\s*font-weight:\s*bold;?/g, '').slice(0, 300)); }catch(e){} return _cl.apply(console, arguments); };
  }catch(e){}
  var busyAt = 0;
  function adLog(x){ try{ var L = (window.AD_LOG = window.AD_LOG || []); var d = new Date(); L.push(('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2)+':'+('0'+d.getSeconds()).slice(-2)+' '+x); if (L.length > 120) L.splice(0, L.length - 120); }catch(e){} }
  // v0.4.2.9：
  //  1) 只有死亡复活（opt.free）没广告时兜底直接给；其他入口（领铜钱、刷新、翻倍等）必须真看完（状态4）才给。
  //  2) 不再因为“支持查询”没说支持就放弃：照样调一次 showAd（脚本不支持时会马上回失败，不会卡）。
  //  3) 收到“展示成功”（状态0）说明广告真出来了：不再12秒判没广告，最多等60秒；
  //     晚到的“看完”（状态4）也算数（opt.onLate），避免广告盖在游戏上但页面没切后台时被误判。
  function meta(place, opt){
    opt = opt || {};
    if (busy && Date.now() - busyAt < 25000){ tip('广告加载中，请稍等…'); return Promise.resolve(false); }
    busy = true; busyAt = Date.now();
    var giveNoAd = !!opt.free && CONFIG.giveRewardWhenNoAd !== false;
    adLog('点了：' + place + (giveNoAd ? '（没广告兜底给）' : '（必须看完才给）'));
    return new Promise(function(res){
      var done = false, timers = [], shown = false, late = false;
      function later(fn, ms){ timers.push(setTimeout(fn, ms)); }
      function onVis(){
        adLog('页面' + (document.hidden ? '切到后台' : '回到前台'));
        if (!document.hidden && !shown) later(function(){ noAd(); }, 1500);
      }
      function finish(v, msg){
        if (done) return; done = true; busy = false;
        timers.forEach(clearTimeout); try{ document.removeEventListener('visibilitychange', onVis); }catch(e){}
        adLog('结果：' + (v ? '给奖励' : '不给') + (msg ? '（' + msg + '）' : ''));
        if (msg) tip(msg); res(v);
      }
      function noAd(){ late = true; finish(giveNoAd, giveNoAd ? '暂时没有广告，直接送你' : '暂时没有广告，稍后再试'); }
      document.addEventListener('visibilitychange', onVis);
      later(function(){ if (!document.hidden && !shown) noAd(); }, 12000);
      later(noAd, 60000);
      tip('广告加载中…');
      waitMeta(8000).then(function(ok){
        if (done) return;
        if (!ok){ adLog('广告脚本没加载上；环境：' + JSON.stringify(envInfo())); return noAd(); }
        metaSupported().then(function(sup){
          if (done) return;
          adLog('支持广告：' + sup + (sup ? '' : '（照样试一次播放）'));
          try{
            MetaH5Ad.showAd(CONFIG.metaAdType, function(a, b){
              var r = norm(a, b), d = r.data;
              var st = Number(d && typeof d === 'object' ? d.status : (a && a.status != null ? a.status : d));
              if (r.code !== 0 && st !== 4) st = -1;
              adLog('广告回包：' + JSON.stringify(r) + ' 状态：' + st);
              if (done){ if (st === 4 && late && typeof opt.onLate === 'function'){ adLog('晚到的看完，补发奖励'); try{ opt.onLate(); }catch(e){} } return; }
              if (st === 4) finish(true);
              else if (st === 1 || st === 2) finish(false, '看完视频才有奖励哦');
              else if (st === -1) noAd();
              else if (st === 0){ shown = true; busyAt = Date.now(); }
            });
          }catch(e){ adLog('调用出错：' + e); noAd(); }
        });
      });
    });
  }

  var rv = null, busy = false;
  function errNo(e){ if(!e) return -1; var n = Number(e.errCode != null ? e.errCode : e.errno); return isNaN(n) ? -1 : n; }
  function getRV(){
    if (rv) return rv;
    try{
      if (MODE === 'tap' && inTap()){
        var opt = { orientation: CONFIG.orientation };
        if (CONFIG.tapAdUnitId) opt.adUnitId = CONFIG.tapAdUnitId;
        rv = tap.createRewardedVideoAd(opt);
      } else if (MODE === 'wx' && inWx()){
        rv = wx.createRewardedVideoAd({ adUnitId: CONFIG.wxAdUnitId });
      }
      if (rv && rv.onError) rv.onError(function(e){ window.AD_LAST_ERR = errNo(e); });
    }catch(e){ rv = null; }
    return rv;
  }
  function tip(s){ try{ if (typeof window.toast === 'function') window.toast(s); }catch(e){} }

  function mock(place){
    return new Promise(function(res){
      var d=document.createElement('div'); d.className='ovl'; d.id='adMock';
      var n=3; d.innerHTML='<div>广告播放中（试玩版模拟）</div><div id="adCount" style="font-size:40px;font-weight:900">3</div><div style="font-size:13px;opacity:.7">'+place+'</div>';
      document.getElementById('app').appendChild(d);
      var t=setInterval(function(){ n--; var c=document.getElementById('adCount'); if(c) c.textContent=n;
        if(n<=0){ clearInterval(t); d.remove(); res(true);} }, (window.AD_FAST?60:1000));
    });
  }

  function real(place, opt){
    var free = !!(opt && opt.free) && CONFIG.giveRewardWhenNoAd !== false;
    var ad = getRV();
    if (!ad){ tip(free ? '暂时没有广告，直接送你' : '暂时没有广告，稍后再试'); return Promise.resolve(free); }
    if (busy) return Promise.resolve(false); // 防连点重复调用（官方错误码 2004/2005）
    busy = true;
    return new Promise(function(res){
      var done = false;
      function finish(ok, msg){ if(done) return; done = true; busy = false; try{ ad.offClose && ad.offClose(onClose); }catch(e){} if(msg) tip(msg); res(ok); }
      function onClose(r){
        if (r && r.isEnded) finish(true);
        else finish(false, '看完视频才有奖励哦');
      }
      ad.onClose(onClose);
      var p;
      try{ p = ad.show(); }catch(e){ p = Promise.reject(e); }
      if (!p || !p.then) return;
      p.catch(function(){ return ad.load().then(function(){ return ad.show(); }); })
       .catch(function(e){
         window.AD_LAST_ERR = errNo(e);
         if (free) finish(true, '暂时没有广告，直接送你');
         else finish(false, '暂时没有广告，稍后再试');
       });
    });
  }

  window.Ads = {
    mode: function(){ return MODE; },
    isReal: function(){ return MODE === 'tap' || MODE === 'wx' || MODE === 'meta'; },
    preload: function(){ if (MODE==='tap'||MODE==='wx'){ var a=getRV(); try{ var p=a && a.load && a.load(); p && p.catch && p.catch(function(){}); }catch(e){} } },
    // opt.free：没广告时也给（只有死亡复活用）；opt.onLate：广告判没了之后才回“看完”时补发
    show: function(place, opt){
      window.ADS_SHOWN = (window.ADS_SHOWN||0)+1;
      if (MODE === 'off' || MODE === 'free') return Promise.resolve(true);
      if (MODE === 'mock') return mock(place);
      if (MODE === 'meta') return meta(place, opt);
      return real(place, opt);
    },
    env: function(){ return envInfo(); },
    log: function(){ return window.AD_LOG || []; },
    config: CONFIG
  };
  // 进游戏后过一会儿再预加载，不抢首屏
  setTimeout(function(){ window.Ads.preload(); }, 8000);
})();

// TapTap 宿主右上角有胶囊菜单：在 TapTap 里把顶部血条、暂停键整体往下挪，避免被挡（官方 H5 适配要求）
(function(){
  try{
    if (typeof tap === 'undefined' || !tap) return;
    var top = 44; // 拿不到胶囊位置时的保守值
    if (typeof tap.getMenuButtonBoundingClientRect === 'function'){
      var r = tap.getMenuButtonBoundingClientRect();
      if (r && r.bottom > 0 && r.bottom < 200) top = Math.ceil(r.bottom) + 4;
    }
    var st = document.createElement('style');
    st.textContent = '#hud{padding-top:max(calc(env(safe-area-inset-top) + 6px),'+top+'px)!important}'
      + '#panel{padding-top:max(16px,'+top+'px)!important}';
    document.head.appendChild(st);
  }catch(e){}
})();
