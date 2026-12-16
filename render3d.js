// 立体渲染层：three.js（离线打包）
// - 主角：低多边形卡通3D模型，带关节（头、躯干、双臂双前臂、双腿双小腿、兵器），走路/各技能动作
// - 妖怪：AI手绘立绘做成面向镜头的立体卡片，一次绘制全部（实例化），顶点着色器做走路迈腿、摆臂、扑击、受击、倒地
// 斜俯视镜头；地面坐标与 2D 层 1:1 对齐（world x,y → 屏幕像素），方便 2D 特效层叠加。
(function(){
'use strict';
var R = window.R3 = {ok:false};
if(!window.THREE){ return; }
var T = window.THREE;
var TILT = 50*Math.PI/180;            // 镜头与竖直方向夹角
var COS = Math.cos(TILT), SIN = Math.sin(TILT);
var renderer, scene, camera, atlasTex, monMesh, monGeo, MAXI = 1200;
var W=0,H=0,DPR=1;
var attr = {};

// v0.4.2.3：载入时给每张妖怪/首领立绘烘一圈深色描边（每张只在自己格子里画，不串到邻格）
function bakeOutline(img, meta){
  try{
    var w=img.width, h=img.height; if(!w||!h||!meta) return img;
    var o=document.createElement('canvas'); o.width=w; o.height=h; var og=o.getContext('2d');
    var D=[[2,0],[-2,0],[0,2],[0,-2],[1.5,1.5],[-1.5,1.5],[1.5,-1.5],[-1.5,-1.5]];
    for(var k in meta){ var r=meta[k]; if(!r||r.length<4) continue; og.save(); og.beginPath(); og.rect(r[0],r[1],r[2],r[3]); og.clip();
      for(var i=0;i<D.length;i++) og.drawImage(img,r[0],r[1],r[2],r[3],r[0]+D[i][0],r[1]+D[i][1],r[2],r[3]); og.restore(); }
    og.globalCompositeOperation='source-in'; og.fillStyle='rgb(14,11,20)'; og.fillRect(0,0,w,h);
    og.globalCompositeOperation='source-over'; og.drawImage(img,0,0);
    return o;
  }catch(e){ return img; }
}
R.init = function(canvas, atlasImg, atlasMeta){
  try{
    renderer = new T.WebGLRenderer({canvas:canvas, alpha:true, antialias:false, powerPreference:'high-performance', premultipliedAlpha:true});
  }catch(e){ return false; }
  if(!renderer || !renderer.getContext()) return false;
  renderer.setClearColor(0x000000, 0);
  scene = new T.Scene();
  camera = new T.OrthographicCamera(-1,1,1,-1,-4000,4000);
  scene.add(new T.AmbientLight(0xffffff, 1.25));
  var sun = new T.DirectionalLight(0xfff1d6, 2.1); sun.position.set(-0.6, 1.0, 0.8); scene.add(sun);
  var rim = new T.DirectionalLight(0x9ec9ff, 0.8); rim.position.set(0.8, 0.4, -0.9); scene.add(rim);
  // 妖怪立绘图集
  atlasImg = bakeOutline(atlasImg, atlasMeta);
  atlasTex = new T.Texture(atlasImg); atlasTex.flipY=false; atlasTex.colorSpace = T.SRGBColorSpace;
  atlasTex.minFilter = T.LinearMipmapLinearFilter; atlasTex.magFilter = T.LinearFilter; atlasTex.generateMipmaps = true; atlasTex.needsUpdate = true;
  R.AW = atlasImg.width; R.AH = atlasImg.height; R.meta = atlasMeta;
  buildMonsterMesh();
  R.ok = true;
  return true;
};
R.resize = function(w,h,dpr){
  W=w; H=h; DPR=dpr; if(!R.ok) return;
  renderer.setPixelRatio(dpr); renderer.setSize(w,h,false);
  camera.left=-w/2; camera.right=w/2; camera.top=h/2; camera.bottom=-h/2; camera.updateProjectionMatrix();
};
R.setDPR = function(d){ DPR=d; if(R.ok){ renderer.setPixelRatio(d); renderer.setSize(W,H,false);} };

// 世界坐标 → 3D
function gz(y){ return y/COS; }

// ---------------- 妖怪实例化 ----------------
function buildMonsterMesh(){
  var base = new T.PlaneGeometry(1,1,6,8); base.translate(0,0.5,0);
  monGeo = new T.InstancedBufferGeometry();
  monGeo.index = base.index; monGeo.setAttribute('position', base.getAttribute('position')); monGeo.setAttribute('uv', base.getAttribute('uv'));
  function ia(name,n){ var a=new T.InstancedBufferAttribute(new Float32Array(MAXI*n), n); a.setUsage(T.DynamicDrawUsage); monGeo.setAttribute(name,a); attr[name]=a; }
  ia('iPos',3); ia('iSize',2); ia('iUV',4); ia('iA',4); ia('iB',4);
  monGeo.instanceCount = 0;
  var mat = new T.ShaderMaterial({
    uniforms:{map:{value:atlasTex}, uTime:{value:0}, uTex:{value:new T.Vector2(1/2048,1/2048)}},
    vertexShader:[
      'attribute vec3 iPos; attribute vec2 iSize; attribute vec4 iUV; attribute vec4 iA; attribute vec4 iB;',
      'varying vec2 vUv; varying float vFlash; varying float vFreeze; varying float vAlpha; varying float vV; varying vec4 vRect;',
      'void main(){',
      ' vRect = vec4(min(iUV.x,iUV.z),min(iUV.y,iUV.w),max(iUV.x,iUV.z),max(iUV.y,iUV.w));',
      ' vec2 p = position.xy; float u=p.x; float v=p.y;',            // u∈[-.5,.5] v∈[0,1]
      ' float ph=iA.x, lean=iA.y, sq=iA.z, walk=iA.w;',
      ' float face=iB.x;',
      ' float side = clamp(u*7.0,-1.0,1.0);',
      ' float legW = clamp((0.36-v)/0.36,0.0,1.0);',
      ' float s1 = sin(ph + (side>0.0?3.1416:0.0));',
      ' p.y += max(0.0, s1)*0.075*legW*walk*abs(side);',                  // 抬脚
      ' p.x += cos(ph + (side>0.0?3.1416:0.0))*0.06*legW*walk*abs(side);', // 迈步
      ' float up = smoothstep(0.30,0.45,v);',
      ' p.y += abs(sin(ph))*0.035*up*walk;',                               // 身体起伏
      ' float armW = smoothstep(0.32,0.5,v)*(1.0-smoothstep(0.62,0.8,v))*smoothstep(0.18,0.42,abs(u));',
      ' p.x += -cos(ph + (side>0.0?3.1416:0.0))*0.05*armW*walk;',          // 摆臂
      ' p.x += sin(ph*0.5)*0.025*v*walk;',                                 // 左右晃
      ' p.x *= (1.0+sq); p.y *= (1.0-sq);',                                // 挤压拉伸
      ' float c=cos(lean), s=sin(lean); p = vec2(p.x*c - p.y*s, p.x*s + p.y*c);', // 以脚为轴倾斜/倒地
      ' p.x *= face;',
      ' vec4 mv = modelViewMatrix * vec4(iPos,1.0);',
      ' mv.xy += p*iSize;',
      ' gl_Position = projectionMatrix * mv;',
      ' float uu = position.x+0.5; float vv = 1.0-position.y;',
      ' vUv = vec2(mix(iUV.x,iUV.z,uu), mix(iUV.y,iUV.w,vv));',
      ' vFlash=iB.y; vFreeze=iB.z; vAlpha=iB.w; vV=position.y;',
      '}'].join('\n'),
    fragmentShader:[
      'uniform sampler2D map; uniform vec2 uTex; varying vec2 vUv; varying float vFlash; varying float vFreeze; varying float vAlpha; varying float vV; varying vec4 vRect;',
      'float aAt(vec2 o){ vec2 q=clamp(vUv+o*uTex, vRect.xy, vRect.zw); return texture2D(map,q).a; }',
      'void main(){',
      ' vec4 c = texture2D(map, vUv);',
      ' if(c.a < 0.42) discard;',   // v0.4.2.3 深色描边已在载入时烘进图集（零运行开销）
      ' vec3 col = c.rgb;',
      ' float lum = dot(col, vec3(0.299,0.587,0.114)); col = mix(col, vec3(lum), 0.12) * 0.94;', // 敌人中性偏暗一点
      ' col *= 0.80 + 0.32*smoothstep(0.0,1.0,vV);',                    // 上亮下暗，增强体积感
      ' col = mix(col, col*vec3(0.62,0.8,1.05)+vec3(0.0,0.03,0.08), vFreeze*0.8);', // v0.4.2.4：定身不再把怪刷成一大片发白的浅蓝，只是偏冷偏暗
      ' col = mix(col, vec3(1.0), vFlash);',
      ' gl_FragColor = vec4(col, vAlpha);',
      ' #include <colorspace_fragment>',
      '}'].join('\n'),
    transparent:false, depthWrite:true, depthTest:true, side:T.DoubleSide // v0.4.1 修：朝向翻转后背面被剔除导致隐身
  });
  monMesh = new T.Mesh(monGeo, mat); monMesh.frustumCulled=false; scene.add(monMesh);
}
var n = 0;
R.begin = function(){ n=0; if(atlasTex&&atlasTex.image&&atlasTex.image.width&&monMesh&&!R._tx){ R._tx=1; monMesh.material.uniforms.uTex.value.set(1/atlasTex.image.width,1/atlasTex.image.height); } };
// x,y 世界坐标；key 立绘名；h 屏幕高度
R.mon = function(x,y,key,h,ph,lean,sq,walk,face,flash,freeze,alpha){
  if(n>=MAXI) return; var m=R.meta[key]; if(!m) return;
  var w = h*m[2]/m[3];
  var i=n++;
  attr.iPos.array[i*3]=x; attr.iPos.array[i*3+1]=0; attr.iPos.array[i*3+2]=gz(y);
  attr.iSize.array[i*2]=w; attr.iSize.array[i*2+1]=h;
  var a=attr.iUV.array; a[i*4]=(m[0]+0.5)/R.AW; a[i*4+1]=(m[1]+0.5)/R.AH; a[i*4+2]=(m[0]+m[2]-0.5)/R.AW; a[i*4+3]=(m[1]+m[3]-0.5)/R.AH;
  var A=attr.iA.array; A[i*4]=ph; A[i*4+1]=lean; A[i*4+2]=sq; A[i*4+3]=walk;
  var B=attr.iB.array; B[i*4]=face; B[i*4+1]=flash; B[i*4+2]=freeze; B[i*4+3]=alpha;
};

// ---------------- 主角 3D 模型 ----------------
var gradMap = (function(){ var d=new Uint8Array([90,90,90,255, 170,170,170,255, 255,255,255,255]); var t=new T.DataTexture(d,3,1,T.RGBAFormat); t.minFilter=T.NearestFilter; t.magFilter=T.NearestFilter; t.needsUpdate=true; return t; })();
var matCache={};
function M(col, emissive){ var k=col+(emissive||''); if(matCache[k]) return matCache[k]; var m=new T.MeshToonMaterial({color:new T.Color(col), gradientMap:gradMap}); if(emissive){ m.emissive=new T.Color(emissive); m.emissiveIntensity=0.9; } matCache[k]=m; return m; }
function mesh(geo, col, em){ var m=new T.Mesh(geo, M(col,em)); return m; }
function sph(r,col,sx,sy,sz){ var m=mesh(new T.SphereGeometry(r,14,10),col); if(sx) m.scale.set(sx,sy,sz); return m; }
function cap(r,len,col){ return mesh(new T.CapsuleGeometry(r,len,4,10),col); }
function cyl(r1,r2,h,col,seg){ return mesh(new T.CylinderGeometry(r1,r2,h,seg||12),col); }
function cone(r,h,col,seg){ return mesh(new T.ConeGeometry(r,h,seg||10),col); }
function box(x,y,z,col){ return mesh(new T.BoxGeometry(x,y,z),col); }
function tor(r,t,col,arc){ return mesh(new T.TorusGeometry(r,t,8,18,arc||6.2832),col); }
function at(o,x,y,z){ o.position.set(x,y,z); return o; }
function G(){ return new T.Group(); }

function weapon(kind, md){
  var w=G();
  switch(kind){
    case 'staff': w.add(at(cyl(1.1,1.1,52,'#b3261e'),0,0,0)); w.add(at(cyl(1.6,1.6,6,'#f5c518'),0,24,0)); w.add(at(cyl(1.6,1.6,6,'#f5c518'),0,-24,0)); break;
    case 'rake': w.add(at(cyl(0.9,0.9,40,'#7f5539'),0,0,0)); var h=at(box(14,3,3,'#9aa5ad'),0,20,0); w.add(h); for(var i=0;i<9;i++){ var t=at(cone(0.7,5,'#cfd8dc',6),-6+i*1.5,23.5,0); w.add(t);} break;
    case 'spade': w.add(at(cyl(0.9,0.9,42,'#c9a227'),0,0,0)); var cr=at(tor(5,1.1,'#dfe6e9',3.14),0,23,0); cr.rotation.z=3.14; w.add(cr); w.add(at(box(7,4,1.4,'#dfe6e9'),0,-22,0)); break;
    case 'tin': w.add(at(cyl(0.8,0.8,44,'#c9a227'),0,0,0)); w.add(at(tor(4,0.8,'#f5c518'),0,24,0)); w.add(at(tor(1.5,0.5,'#f5c518'),-3,22,0)); w.add(at(tor(1.5,0.5,'#f5c518'),3,22,0)); break;
    case 'orb': var o=at(mesh(new T.SphereGeometry(4,14,10),'#74b9ff','#2f80ed'),0,6,0); w.add(o); w.userData.orb=o; break;
    case 'spear': w.add(at(cyl(0.8,0.8,44,'#8d6e63'),0,0,0)); w.add(at(cone(1.8,7,'#dfe6e9',8),0,25,0)); w.add(at(sph(1.8,'#e74c3c'),0,20,0)); break;
    case 'glaive': w.add(at(cyl(0.8,0.8,46,'#636e72'),0,0,0)); w.add(at(cone(1.6,9,'#dfe6e9',6),0,27,0)); w.add(at(cone(1.0,6,'#dfe6e9',6),-2.6,24,0)); w.add(at(cone(1.0,6,'#dfe6e9',6),2.6,24,0)); break;
    case 'firespear': w.add(at(cyl(0.8,0.8,40,'#5d4037'),0,0,0)); w.add(at(mesh(new T.ConeGeometry(2.4,9,8),'#ff7b00','#ff4500'),0,24,0)); break;
    case 'blade': w.add(at(cyl(0.9,0.9,48,'#5d4037'),0,0,0)); var bl=at(sph(7,'#dfe6e9',0.55,1.25,0.15),2.5,26,0); w.add(bl); w.add(at(sph(2.2,'#27ae60',1.2,0.8,0.6),0,20,0)); w.add(at(cone(1.2,5,'#27ae60',6),-2,30,0)); break;
    case 'snake': w.add(at(cyl(0.8,0.8,46,'#2d3436'),0,0,0)); for(var q=0;q<4;q++){ w.add(at(sph(1.4,'#b2bec3',1,1.4,0.6),(q%2?1.3:-1.3),23+q*2.4,0)); } w.add(at(cone(1.2,5,'#dfe6e9',6),0,33,0)); break;
    case 'halberd': w.add(at(cyl(0.9,0.9,50,'#b71c1c'),0,0,0)); w.add(at(cone(1.6,9,'#ecf0f1',6),0,30,0)); var cr2=at(tor(3.2,0.9,'#ecf0f1',3.14),2.6,24,0); cr2.rotation.z=-1.57; w.add(cr2); var cr3=at(tor(3.2,0.9,'#ecf0f1',3.14),-2.6,24,0); cr3.rotation.z=1.57; w.add(cr3); w.add(at(sph(1.6,'#e74c3c'),0,20,0)); break;
    case 'whitefan': w.add(at(cyl(0.7,0.7,8,'#8d6e63'),0,0,0)); for(var fi=0;fi<7;fi++){ var fe=at(sph(4.5,'#ffffff',0.35,1.6,0.12),0,8,0); fe.rotation.z=(fi-3)*0.28; fe.position.x=Math.sin((fi-3)*0.28)*6; fe.position.y=4+Math.cos((fi-3)*0.28)*6; w.add(fe);} break;
    case 'sword': w.add(at(cyl(0.6,0.6,6,'#5d4037'),0,0,0)); w.add(at(box(4.5,1.2,1.2,'#f5c518'),0,3.2,0)); w.add(at(box(1.8,22,0.6,'#ecf0f1'),0,15,0)); w.add(at(cone(0.95,3,'#ecf0f1',4),0,27.5,0)); break;
    case 'twin': for(var tw=-1;tw<=1;tw+=2){ var sw=G(); sw.add(at(box(1.6,20,0.6,'#ecf0f1'),0,13,0)); sw.add(at(box(4,1.1,1.1,'#f5c518'),0,2.6,0)); sw.position.x=tw*2.2; sw.rotation.z=-tw*0.18; w.add(sw);} break;
    case 'bow': var arc=at(tor(11,0.9,'#8d6e63',3.4),0,10,0); arc.rotation.z=-0.13; w.add(arc); w.add(at(cyl(0.2,0.2,22,'#ecf0f1'),0,10,0)).rotation.z=Math.PI/2; break;
    case 'axes': for(var ax=-1;ax<=1;ax+=2){ var a1=G(); a1.add(at(cyl(0.8,0.8,22,'#5d4037'),0,0,0)); a1.add(at(sph(5,'#b2bec3',1.2,1,0.2),3.5,9,0)); a1.position.x=ax*3; a1.rotation.z=-ax*0.25; w.add(a1);} break;
    case 'gourd': w.add(at(cyl(0.9,0.9,40,'#8d6e63'),0,0,0)); w.add(at(sph(3.2,'#c08552'),4,6,0)); w.add(at(sph(2.3,'#c08552'),4,10.5,0)); break;
    case 'book': var bk=at(box(9,11,2.2,'#2d6a4f'),0,6,0); w.add(bk); w.add(at(box(8,10,2.4,'#f1f2f6'),0.6,6,0)); break;
    case 'crossbow': w.add(at(box(2,20,2,'#5d4037'),0,4,0)); var cb=at(tor(8,0.8,'#8d6e63',2.4),0,12,0); cb.rotation.z=0.37; w.add(cb); break;
    case 'knives': for(var kn=-1;kn<=1;kn+=2){ var k1=G(); k1.add(at(cyl(0.6,0.6,6,'#5d4037'),0,0,0)); k1.add(at(sph(5,'#dfe6e9',0.7,1.5,0.15),1.4,9,0)); k1.position.x=kn*2.4; k1.rotation.z=-kn*0.2; w.add(k1);} break;
    case 'fan': w.add(at(cyl(0.7,0.7,10,'#8d6e63'),0,0,0)); var f=at(sph(9,'#27ae60',1,1.25,0.18),0,12,0); w.add(f); w.add(at(cyl(0.4,0.4,18,'#1e8449'),0,12,0.6)); break;
  }
  return w;
}

function buildHero(def){
  var md=def.model, root=G(), hips=G(); root.add(hips); hips.position.y=14;
  var P={root:root,hips:hips};
  // 腿
  ['L','R'].forEach(function(sd,i){
    var sx=i?4.2:-4.2, th=G(); th.position.set(sx,0,0); hips.add(th);
    var tm=at(cap(3.0,4,md.robe),0,-3.5,0); th.add(tm);
    var sh=G(); sh.position.set(0,-7,0); th.add(sh);
    sh.add(at(cap(2.6,4,md.trim==='#f5c518'?'#3d2b1f':'#2d3436'),0,-3,0));
    sh.add(at(box(5,2.6,7.5,'#2d2d2d'),0,-6.6,1.4));
    P['th'+sd]=th; P['sh'+sd]=sh;
  });
  // 躯干
  var torso=G(); hips.add(torso); P.torso=torso;
  torso.add(at(cyl(6.2,7.6,15,md.robe,14),0,7,0));
  torso.add(at(tor(7.0,1.0,md.trim),0,1.5,0)).rotation.x=Math.PI/2;
  if(md.head==='lady'||md.head==='monk'){ torso.add(at(cyl(7.5,10.5,9,md.robe,14),0,-3.5,0)); }
  if(md.head==='monk'){ var sash=at(box(2.2,17,15.6,md.trim),0,7,0); sash.rotation.z=0.6; torso.add(sash); }
  if(md.head==='monkey'){ var cape=at(box(12,15,1.2,md.trim==='#f5c518'?'#e67e22':md.trim),0,6,-6.6); cape.rotation.x=0.18; torso.add(cape); torso.add(at(sph(3,'#f5c518',1.3,0.8,1.2),-7,13,0)); torso.add(at(sph(3,'#f5c518',1.3,0.8,1.2),7,13,0)); }
  if(md.head==='beard'){ for(var b=0;b<9;b++){ var a=b/9*Math.PI*2; torso.add(at(sph(1.5,'#ecf0f1'),Math.cos(a)*6.6,14,Math.sin(a)*5.6+0.6)); } }
  if(md.head==='buns'){ var sa=at(tor(9,1.3,'#e74c3c'),0,10,0); sa.rotation.x=1.2; torso.add(sa); var ring=at(tor(3.5,1.0,'#f5c518'),7,14,0); torso.add(ring); }
  if(md.head==='kid'){ torso.add(at(box(9,9,1.5,'#e74c3c'),0,8,6.6)); }
  if(md.cape){ var cp=at(box(13,17,1.2,md.cape),0,5,-7); cp.rotation.x=0.22; torso.add(cp); P.cape=cp; }
  if(md.beads){ for(var bb=0;bb<12;bb++){ var ba=bb/12*Math.PI*2; torso.add(at(sph(1.5,'#3d2b1f'),Math.cos(ba)*6.8,13-Math.abs(Math.sin(ba))*3,Math.sin(ba)*5.8+0.8)); } }
  if(md.hat==='helmet'||md.hat==='lion'){ torso.add(at(sph(4,md.trim,1.3,0.7,1.2),-7,13,0)); torso.add(at(sph(4,md.trim,1.3,0.7,1.2),7,13,0)); }
  // 手臂
  ['L','R'].forEach(function(sd,i){
    var sx=i?8.3:-8.3, sh=G(); sh.position.set(sx,13,0); torso.add(sh);
    sh.add(at(sph(2.9,md.robe),0,0,0)); sh.add(at(cap(2.3,4,md.robe),0,-3.4,0));
    var el=G(); el.position.set(0,-6.8,0); sh.add(el);
    el.add(at(cap(2.0,3.5,md.skin),0,-2.6,0));
    var hand=G(); hand.position.set(0,-5.8,0); el.add(hand); hand.add(sph(2.3,md.skin));
    P['ar'+sd]=sh; P['el'+sd]=el; P['hd'+sd]=hand;
  });
  if(md.weapon){ var wp=weapon(md.weapon,md); P.hdR.add(wp); wp.rotation.x=Math.PI/2; wp.position.z=1; P.weapon=wp; if(md.weapon==='orb'){ wp.rotation.x=0; } }
  // 头
  var head=G(); head.position.set(0,24,0); torso.add(head); P.head=head;
  var hc=md.head;
  var faceCol=md.skin, furCol=md.fur;
  if(hc==='monkey'||hc==='sixear'){
    head.add(sph(10.5,furCol)); head.add(at(sph(7.6,faceCol,1.05,0.9,0.7),0,-1.2,5.2));
    var ne=hc==='sixear'?3:1;
    for(var e=0;e<ne;e++){ var ey=1-e*3.2; head.add(at(sph(2.6,faceCol,0.6,1,1),-10.5,ey,0)); head.add(at(sph(2.6,faceCol,0.6,1,1),10.5,ey,0)); }
    if(hc==='monkey'){ var band=at(tor(10.6,1.1,'#f5c518'),0,3.8,0); band.rotation.x=Math.PI/2+0.15; head.add(band); var f1=at(cone(0.9,14,'#e74c3c',6),-3,14,-2); f1.rotation.z=0.5; head.add(f1); var f2=at(cone(0.9,14,'#e74c3c',6),3,14,-2); f2.rotation.z=-0.5; head.add(f2); }
    else { var cap2=at(sph(10.8,'#2d3436',1,0.55,1),0,5,0); head.add(cap2); }
  } else if(hc==='pig'){
    head.add(sph(11,faceCol)); head.add(at(cyl(3.4,3.8,4,'#f78fb3'),0,-2,10.4)).rotation.x=Math.PI/2;
    head.add(at(sph(0.8,'#6d214f'),-1.3,-2,12.5)); head.add(at(sph(0.8,'#6d214f'),1.3,-2,12.5));
    var e1=at(sph(5,'#f78fb3',1,1.2,0.35),-9,6,1); e1.rotation.z=0.6; head.add(e1); var e2=at(sph(5,'#f78fb3',1,1.2,0.35),9,6,1); e2.rotation.z=-0.6; head.add(e2);
    head.add(at(sph(10.8,'#2d3436',1,0.4,1),0,7,-1));
  } else {
    head.add(sph(10,faceCol));
    if(hc==='beard'){ head.add(at(cone(5,9,'#c0392b',8),0,-10,4)).rotation.x=Math.PI; head.add(at(sph(10.2,'#c0392b',1,0.35,1),0,8,-1)); }
    if(hc==='monk'){ var crown=G(); for(var c=0;c<5;c++){ var pc=at(box(3.2,5,1,'#f5c518'),(c-2)*3.6,8.5,7.6-Math.abs(c-2)*1.6); pc.rotation.y=(c-2)*-0.35; crown.add(pc);} head.add(crown); }
    if(hc==='dragon'){ head.add(at(sph(10.6,'#ecf0f1',1,1,1),0,2,-2.4)); head.add(at(cone(1.4,7,'#74b9ff',6),-4,11,0)).rotation.z=0.4; head.add(at(cone(1.4,7,'#74b9ff',6),4,11,0)).rotation.z=-0.4; }
    if(hc==='buns'){ head.add(at(sph(10.3,'#2d3436',1,0.5,1),0,5,-1)); head.add(at(sph(3.6,'#2d3436'),-6,10,0)); head.add(at(sph(3.6,'#2d3436'),6,10,0)); }
    if(hc==='thirdeye'){ head.add(at(sph(10.6,'#b2bec3',1,0.55,1),0,5,-0.5)); head.add(at(sph(1.2,'#e74c3c',0.7,1.4,0.6),0,4.5,9.6)); head.add(at(cone(1.3,7,'#0984e3',6),0,14,0)); }
    if(hc==='kid'){ head.add(at(cone(2.6,5,'#2d3436',6),0,11,0)); head.add(at(sph(2.2,'#2d3436'),-7,6,0)); head.add(at(sph(2.2,'#2d3436'),7,6,0)); }
    if(hc==='human'){ var hat=md.hat, hcol=md.hatc||'#2d3436', hair=md.fur||'#2d3436';
      if(hat!=='bald'&&hat!=='helmet'&&hat!=='lion'&&hat!=='leopard') head.add(at(sph(10.4,hair,1,0.58,1),0,4.5,-1));
      if(hat==='bald'){ head.add(at(sph(10.15,md.skin,1,1,1),0,0.4,0)); [-1,0,1].forEach(function(q){ head.add(at(sph(0.7,'#f5c518'),q*2.4,8.2,7)); }); }
      if(hat==='topknot'){ head.add(at(sph(3.4,hair),0,12,-1.5)); head.add(at(tor(2.2,0.6,md.trim||'#f5c518'),0,12,-1.5)).rotation.x=Math.PI/2; }
      if(hat==='headband'){ head.add(at(sph(3,hair),0,11.5,-2)); var hb=at(tor(10.4,1.1,hcol),0,4,0); hb.rotation.x=Math.PI/2+0.1; head.add(hb); head.add(at(box(1.6,6,0.8,hcol),-3,1,-10)).rotation.z=0.4; }
      if(hat==='wild'){ for(var wi=0;wi<10;wi++){ var wa=wi/10*Math.PI*2; head.add(at(cone(1.8,6,hair,5),Math.cos(wa)*8,8+Math.sin(wi*1.7)*1.5,Math.sin(wa)*8-1)).rotation.set(Math.sin(wa)*0.8,0,-Math.cos(wa)*0.8); } }
      if(hat==='scholar'){ head.add(at(cyl(6,7.5,6,hcol,10),0,11,-1)); head.add(at(box(14,1.2,3,hcol),0,9.5,-6)); }
      if(hat==='official'){ head.add(at(cyl(7,7.5,6,hcol,10),0,11,-0.5)); var w1=at(box(8,1,2,hcol),-9,11,-3); w1.rotation.z=0.25; head.add(w1); var w2=at(box(8,1,2,hcol),9,11,-3); w2.rotation.z=-0.25; head.add(w2); }
      if(hat==='crown'){ head.add(at(cyl(5,6,5,hcol,10),0,11,-0.5)); head.add(at(box(14,1,9,hcol),0,14,-0.5)); head.add(at(sph(1.4,'#f5c518'),0,11.5,5.6)); }
      if(hat==='taoist'){ head.add(at(sph(3.6,hair),0,12,-1)); head.add(at(box(5,4.5,4,hcol),0,13.5,-1)); head.add(at(cyl(0.4,0.4,12,hcol),0,13,-1)).rotation.z=Math.PI/2; }
      if(hat==='feather'){ head.add(at(cyl(7,8,5,hcol,12),0,9,-0.5)); for(var fe2=-1;fe2<=1;fe2+=2){ var plu=at(cyl(0.6,0.15,30,'#c0392b'),fe2*4,24,-6); plu.rotation.z=-fe2*0.35; plu.rotation.x=-0.5; head.add(plu); } }
      if(hat==='helmet'){ head.add(at(sph(10.8,hcol,1,0.72,1.02),0,3.5,-0.6)); head.add(at(box(2.2,4,2.2,hcol),0,12,0)); if(md.plume){ var pl=at(sph(3.2,md.plume,0.8,2.6,0.8),0,15,-5); pl.rotation.x=-0.8; head.add(pl);} }
      if(hat==='lion'){ head.add(at(sph(11.2,hcol,1,0.78,1.05),0,3.5,-0.6)); for(var li=0;li<12;li++){ var la=li/12*Math.PI*2; head.add(at(sph(2.4,'#b8935a'),Math.cos(la)*10.5,2+Math.sin(la)*8,-3)); } head.add(at(sph(1.2,'#c0392b'),-3,10,7)); head.add(at(sph(1.2,'#c0392b'),3,10,7)); }
      if(hat==='leopard'){ head.add(at(sph(11,hcol,1,0.75,1.04),0,3.8,-0.6)); for(var lp=0;lp<9;lp++){ head.add(at(sph(1.1,'#3d2b1f'),Math.cos(lp*1.3)*7,6+Math.sin(lp*2.1)*3,Math.sin(lp*1.3)*7)); } head.add(at(cone(2.4,4,hcol,5),-6.5,11,0)); head.add(at(cone(2.4,4,hcol,5),6.5,11,0)); }
      if(md.beard==='long'){ var bd=at(cone(4.2,13,md.bc,8),0,-11,5); bd.rotation.x=Math.PI+0.25; head.add(bd); }
      if(md.beard==='bushy'){ head.add(at(sph(7.4,md.bc,1.15,0.8,0.7),0,-5.5,4.5)); }
      if(md.beard==='goatee'){ var gb=at(cone(1.6,6,md.bc,6),0,-9,7.5); gb.rotation.x=Math.PI+0.3; head.add(gb); }
      if(md.beard==='short'){ head.add(at(sph(6,md.bc,1.1,0.55,0.7),0,-6,5.5)); }
    }
    if(hc==='lady'){ head.add(at(sph(10.4,'#2d3436',1,0.6,1),0,4,-1)); head.add(at(sph(5,'#2d3436'),0,11,-4)); head.add(at(cyl(0.5,0.5,14,'#f5c518'),0,11,-4)).rotation.z=Math.PI/2; }
  }
  // 眼睛和嘴（统一的大眼卡通脸）
  var ez=(hc==='monkey'||hc==='sixear')?8.6:(hc==='pig'?9.6:8.8), eyY=(hc==='pig')?2:0.8;
  [-1,1].forEach(function(s){ head.add(at(sph(1.9,'#ffffff',1,1.15,0.6),s*3.3,eyY,ez)); head.add(at(sph(1.15,'#1a1020',1,1.15,0.6),s*3.3,eyY-0.2,ez+0.9)); head.add(at(sph(0.4,'#ffffff'),s*3.3-0.4,eyY+0.4,ez+1.5)); });
  if(hc!=='pig'){ var mo=at(tor(1.6,0.45,'#7c2d12',3.14),0,-3.6,ez-0.2); mo.rotation.z=Math.PI; head.add(mo); }
  // 脚下特殊
  if(hc==='buns'){ ['L','R'].forEach(function(sd){ var wh=at(mesh(new T.TorusGeometry(3.4,1.2,6,14),'#ff7b00','#ff3d00'),0,-8,1.4); wh.rotation.x=Math.PI/2; P['sh'+sd].add(wh); P['wheel'+sd]=wh; }); }
  if(md.head==='thirdeye'){ var dog=G(); dog.add(at(sph(4,'#2d3436',1.3,0.9,1),0,4,0)); dog.add(at(sph(3,'#2d3436'),0,8,4)); dog.add(at(cone(1,3,'#2d3436',5),-1.6,11,4)); dog.add(at(cone(1,3,'#2d3436',5),1.6,11,4)); dog.position.set(-14,0,-4); root.add(dog); P.dog=dog; }
  return P;
}

var hero=null, heroDef=null, heroS=1.6;
var outlineMat=null;
function addOutline(root){ // 描边：每个部件背面放大一圈画深色，卡通勾边，让主角在妖群里一眼可见
  if(!outlineMat) outlineMat=new T.MeshBasicMaterial({color:0x1a0f08, side:T.BackSide});
  var list=[]; root.traverse(function(o){ if(o.isMesh) list.push(o); });
  list.forEach(function(o){ var g=o.geometry; if(!g.boundingSphere) g.computeBoundingSphere(); var r=Math.max(0.5,g.boundingSphere.radius);
    var k=1+Math.min(0.35,0.9/r); var ol=new T.Mesh(g,outlineMat); ol.scale.setScalar(k); ol.position.copy(g.boundingSphere.center).multiplyScalar(1-k); o.add(ol); });
}
R.setHero = function(def){
  if(!R.ok) return;
  if(hero) scene.remove(hero.root);
  heroDef=def; hero=buildHero(def); addOutline(hero.root); hero.root.scale.setScalar(heroS); scene.add(hero.root);
  hero.ph=0; hero.yaw=0; hero.act=null; hero.actT=0; hero.actD=0;
};
R.clearHero = function(){ if(hero){ scene.remove(hero.root); hero=null; } };

// 动作：按技能类型对应肢体动作
var ACTS = {
  orbit:{d:0.7, pose:'swing'}, bolt:{d:0.32,pose:'throw'}, boomer:{d:0.42,pose:'throw'}, aura:{d:0.8,pose:'chant'},
  nova:{d:0.55,pose:'slam'}, strike:{d:0.55,pose:'cast'}, chain:{d:0.4,pose:'point'}, wave:{d:0.5,pose:'push'},
  mine:{d:0.5,pose:'plant'}, summon:{d:0.6,pose:'summon'}, hurt:{d:0.25,pose:'hurt'}, lvl:{d:0.7,pose:'cheer'}, fire:{d:0.7,pose:'breath'}, fan:{d:0.5,pose:'fan'}
};
var lastAct={};
R.act = function(kind, ang){
  if(!hero) return;
  if(heroDef&&heroDef.model&&heroDef.model.pose&&kind===heroDef.model.poseFor) kind=heroDef.model.pose;
  var a=ACTS[kind]; if(!a) return;
  var now=performance.now();
  if(kind==='orbit'||kind==='aura'||kind==='fire'){ if(lastAct[kind]&&now-lastAct[kind]<2600) return; }
  if(hero.act && hero.actT/hero.actD<0.65 && kind!=='lvl' && kind!=='hurt') return;
  lastAct[kind]=now; hero.act=a.pose; hero.actD=a.d; hero.actT=0; hero.actAng=ang;
};
function ease(k){ return k<0.5?2*k*k:1-Math.pow(-2*k+2,2)/2; }
function lerp(a,b,k){ return a+(b-a)*k; }

function poseHero(dt, moving, vx, vy){
  var h=hero; var sp=Math.hypot(vx,vy);
  h.ph += dt*(moving? 4+sp*0.045 : 0);
  var ph=h.ph, wk=moving?1:0;
  h.walkW = lerp(h.walkW||0, wk, Math.min(1,dt*10)); var ww=h.walkW;
  // 朝向
  var tgtYaw = h.yaw;
  if(moving) tgtYaw = Math.atan2(vx, vy);
  if(h.act && h.actAng!==undefined && h.actAng!==null) tgtYaw = Math.atan2(Math.cos(h.actAng), Math.sin(h.actAng)) ;
  var dy = ((tgtYaw - h.yaw + Math.PI*3) % (Math.PI*2)) - Math.PI; h.yaw += dy*Math.min(1,dt*12);
  var t=performance.now()/1000;
  // 基础：走路 / 待机
  var s=Math.sin(ph), c=Math.cos(ph);
  var P_={thL:s*0.75*ww, thR:-s*0.75*ww, shL:Math.max(0,-s)*1.0*ww, shR:Math.max(0,s)*1.0*ww,
    arL:-s*0.6*ww, arR:s*0.6*ww, arLz:-0.12, arRz:0.12, elL:-0.35, elR:-0.35, toX:0.08*ww, toY:0, hipY:14+Math.abs(c)*1.4*ww+Math.sin(t*3)*0.35*(1-ww), hdX:0, spin:0, arLx2:0, wpR:0};
  // 技能动作覆盖上半身
  if(h.act){
    h.actT+=dt; var k=Math.min(1,h.actT/h.actD), e=ease(k), env=Math.min(1,Math.min(k,1-k)*6+0.0001);
    var o={};
    switch(h.act){
      case 'swing': o.arR=-1.5; o.arRz=lerp(0.2,1.6,e); o.elR=-0.2; o.spin=e*Math.PI*2; o.arL=-0.4; break;
      case 'throw': o.arR= k<0.45? lerp(0,1.2,k/0.45) : lerp(1.2,-2.0,(k-0.45)/0.55); o.elR=k<0.45?-1.4:-0.1; o.toY=k<0.45?0.35:-0.35; o.arL=-0.6; break;
      case 'chant': o.arL=-1.15; o.arR=-1.15; o.arLz=0.55; o.arRz=-0.55; o.elL=-1.25; o.elR=-1.25; o.hdX=0.25; o.toX=0.12; break;
      case 'breath': o.toX=0.45; o.hdX=0.35; o.arL=0.7; o.arR=0.7; o.arLz=-0.5; o.arRz=0.5; break;
      case 'slam': if(k<0.5){ o.arL=lerp(0,-2.9,e*2); o.arR=lerp(0,-2.9,e*2); o.toX=-0.2; } else { o.arL=lerp(-2.9,-0.7,(k-0.5)*2); o.arR=lerp(-2.9,-0.7,(k-0.5)*2); o.toX=0.45; o.hipY=11; } o.elL=-0.2; o.elR=-0.2; break;
      case 'cast': o.arR=-2.95; o.elR=-0.1; o.arL=-0.3; o.arLz=-0.6; o.hdX=-0.25; o.toX=-0.1; break;
      case 'point': o.arR=-1.57; o.elR=-0.05; o.arL=0.3; o.toY=-0.25; break;
      case 'push': o.arL=-1.4; o.arR=-1.4; o.elL=lerp(-1.6,-0.1,e); o.elR=lerp(-1.6,-0.1,e); o.toX=0.25; o.thL=-0.5; o.thR=0.5; break;
      case 'fan': o.arR=-1.4; o.arRz=lerp(1.4,-1.2,e); o.elR=-0.2; o.toY=lerp(0.4,-0.5,e); break;
      case 'plant': o.hipY=9.5; o.thL=-0.9; o.thR=-0.9; o.shL=1.4; o.shR=1.4; o.arR=-0.8; o.elR=-0.4; o.toX=0.5; break;
      case 'summon': o.arL=-2.4; o.arR=-2.4; o.arLz=-0.9; o.arRz=0.9; o.elL=-0.2; o.elR=-0.2; o.hdX=-0.3; break;
      case 'hurt': o.toX=-0.35; o.hdX=-0.3; o.arL=-0.7; o.arR=-0.7; break;
      case 'cheer': o.arL=-2.9; o.arR=-2.9; o.arLz=-0.3; o.arRz=0.3; o.hipY=14+Math.sin(k*Math.PI)*6; break;
    }
    for(var q in o){ P_[q]=lerp(P_[q],o[q],env); }
    if(o.spin!==undefined) P_.spin=o.spin;
    if(k>=1){ h.act=null; h.actAng=null; }
  }
  h.thL.rotation.x=P_.thL; h.thR.rotation.x=P_.thR; h.shL.rotation.x=P_.shL; h.shR.rotation.x=P_.shR;
  h.arL.rotation.x=P_.arL; h.arR.rotation.x=P_.arR; h.arL.rotation.z=P_.arLz; h.arR.rotation.z=P_.arRz;
  h.elL.rotation.x=P_.elL; h.elR.rotation.x=P_.elR;
  h.torso.rotation.x=P_.toX; h.torso.rotation.y=P_.toY; h.head.rotation.x=P_.hdX;
  h.hips.position.y=P_.hipY;
  h.root.rotation.y=h.yaw+P_.spin;
  if(h.wheelL){ h.wheelL.rotation.z+=dt*12; h.wheelR.rotation.z+=dt*12; }
  if(h.dog){ h.dog.position.y=Math.abs(Math.sin(ph*1.3))*3*ww; }
  if(h.weapon&&h.weapon.userData.orb){ h.weapon.userData.orb.position.y=6+Math.sin(t*4)*1.5; }
}
R.updateHero = function(dt, x, y, moving, vx, vy, blink){
  if(!hero) return;
  poseHero(dt, moving, vx, vy);
  hero.root.position.set(x, 0, gz(y));
  hero.root.visible = !blink;
};
R.heroAction = function(){ return hero&&hero.act; };

var curZoom=1;
R.render = function(camX, camY, shakeX, shakeY, time, zoom){
  if(!R.ok) return;
  var zz=zoom||1; if(zz!==curZoom){ curZoom=zz; camera.zoom=zz; camera.updateProjectionMatrix(); } // v0.4.1.4 菜单镜头缓慢推进
  // 镜头：看向 (camX, 0, camY/cos)，与竖直成 TILT 角
  var tx=camX - shakeX, tz=gz(camY - shakeY), D=2000;
  camera.position.set(tx, D*COS, tz + D*SIN); camera.up.set(0,1,0); camera.lookAt(tx,0,tz);
  monGeo.instanceCount = n;
  ['iPos','iSize','iUV','iA','iB'].forEach(function(k){ attr[k].needsUpdate=true; attr[k].clearUpdateRanges&&attr[k].clearUpdateRanges(); });
  renderer.render(scene, camera);
};
// 主角头顶在屏幕上的高度（用于名字/特效定位）
R.heroScreenH = function(){ return 54*heroS*SIN; };
R.TILT=TILT;
R.finish = function(){ if(R.ok){ var g=renderer.getContext(); var px=new Uint8Array(4); g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px); } };
})();
