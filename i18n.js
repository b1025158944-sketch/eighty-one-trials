// English edition runtime translation layer (Chroma Awards web edition).
// Translates every piece of text at the moment it is shown (DOM + canvas), so game logic keys stay untouched.
(function(){
  var D = window.I18N_DICT || {};
  var keys = Object.keys(D).filter(function(k){ return k && /[\u3400-\u9fff]/.test(k); });
  keys.sort(function(a,b){ return b.length - a.length; });
  function esc(s){ return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  var RE = keys.length ? new RegExp(keys.map(esc).join('|'), 'g') : null;
  var CJK = /[\u3400-\u9fff\u3000-\u303f\uff00-\uffef]/;
  var PUNC = {'，':', ','。':'. ','：':': ','；':'; ','！':'! ','？':'? ','（':' (','）':') ','“':'"','”':'"','‘':"'",'’':"'",'、':', ','《':'"','》':'"','【':'[','】':']','…':'...','　':' ','～':'~','「':'"','」':'"','『':'"','』':'"','·':'·','／':'/','＋':'+','％':'%'};
  var cache = new Map();
  function tr(s){
    if (typeof s !== 'string' || !CJK.test(s)) return s;
    var c = cache.get(s); if (c !== undefined) return c;
    var out = s;
    if (RE) out = out.replace(/轮回第(\d+)世/g,'Cycle $1').replace(/第\s*(\d+)\s*关/g,'Stage $1').replace(/第\s*(\d+)\s*波/g,'Wave $1').replace(/第\s*(\d+)\s*章/g,'Chapter $1').replace(/第\s*(\d+)\s*天/g,'Day $1').replace(/(\d+)\s*关/g,'$1 stages');
    out = RE ? out.replace(RE, function(m){ return D[m]; }) : out;
    out = out.replace(/[，。：；！？（）“”‘’、《》【】…　～／＋％「」『』]/g, function(m){ return PUNC[m]; });
    out = out.replace(/ {2,}/g, ' ').replace(/ ([,.:;!?)])/g, '$1');
    if (cache.size > 5000) cache.clear();
    cache.set(s, out);
    if (/[\u3400-\u9fff]/.test(out)) { (window.I18N_MISS = window.I18N_MISS || {})[s] = out; }
    return out;
  }
  window.T_EN = tr;
  function wrapSetter(proto, prop){
    var d = Object.getOwnPropertyDescriptor(proto, prop); if (!d || !d.set) return;
    Object.defineProperty(proto, prop, { configurable:true, enumerable:d.enumerable, get:d.get, set:function(v){ d.set.call(this, tr(v)); } });
  }
  wrapSetter(Element.prototype, 'innerHTML');
  wrapSetter(Element.prototype, 'outerHTML');
  wrapSetter(Node.prototype, 'textContent');
  wrapSetter(HTMLElement.prototype, 'innerText');
  wrapSetter(HTMLElement.prototype, 'title');
  wrapSetter(CharacterData.prototype, 'data');
  wrapSetter(Node.prototype, 'nodeValue');
  var _iah = Element.prototype.insertAdjacentHTML;
  Element.prototype.insertAdjacentHTML = function(p, h){ return _iah.call(this, p, tr(h)); };
  var _sa = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function(n, v){ if (n==='title'||n==='aria-label'||n==='placeholder'||n==='alt') v = tr(v); return _sa.call(this, n, v); };
  var _ctn = Document.prototype.createTextNode;
  Document.prototype.createTextNode = function(t){ return _ctn.call(this, tr(t)); };
  var C = CanvasRenderingContext2D.prototype;
  ['fillText','strokeText','measureText'].forEach(function(f){ var o = C[f]; C[f] = function(t){ arguments[0] = tr(t); return o.apply(this, arguments); }; });
  ['alert','confirm','prompt'].forEach(function(f){ var o = window[f]; if (o) window[f] = function(t){ return o.call(window, tr(t)); }; });
  document.title = tr(document.title);
  // static HTML already in the page + anything that slips through
  function walk(root){
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT, null);
    var n = root;
    while (n){
      if (n.nodeType === 3){ if (CJK.test(n.nodeValue)){ var t1 = tr(n.nodeValue); if (t1 !== n.nodeValue) n.nodeValue = t1; } }
      else if (n.nodeType === 1){ ['title','aria-label','placeholder','alt'].forEach(function(a){ var v = n.getAttribute && n.getAttribute(a); if (v && CJK.test(v)){ var t4 = tr(v); if (t4 !== v) _sa.call(n, a, t4); } }); }
      n = w.nextNode();
    }
  }
  function start(){
    walk(document.body);
    new MutationObserver(function(ms){ ms.forEach(function(m){
      if (m.type === 'characterData'){ var v0 = m.target.nodeValue; if (CJK.test(v0)){ var t2 = tr(v0); if (t2 !== v0) m.target.nodeValue = t2; } }
      else m.addedNodes.forEach(function(x){ if (x.nodeType === 3){ var v3 = x.nodeValue; if (CJK.test(v3)){ var t3 = tr(v3); if (t3 !== v3) x.nodeValue = t3; } } else if (x.nodeType === 1) walk(x); });
    }); }).observe(document.body, {childList:true, subtree:true, characterData:true});
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
