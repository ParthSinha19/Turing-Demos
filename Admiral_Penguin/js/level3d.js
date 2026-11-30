/* Level scene: 3D penguins, belt, machine pointer, animation loop. */
var PH=0,P={},T3,SC,CAM,RD,STR=[],last=0,RM=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function F(p,n,v){if(n==="shake"){if(v)p.sk=1}else if(n==="hop"){p.hp=v?0.0001:0}else p[n]=v?1:0}
function mkEl(p){return{offsetWidth:0,style:{setProperty:function(k,v){p.hi=+v}},classList:{add:function(){for(var i=0;i<arguments.length;i++)F(p,arguments[i],1)},remove:function(){for(var i=0;i<arguments.length;i++)F(p,arguments[i],0)},toggle:function(n,on){F(p,n,on)}}}}
function pen(h){var bh=.9+(FL?4:h)*.28,cy=bh/2+.12,g=new THREE.Group(),M=function(c){return new THREE.MeshLambertMaterial({color:c})};
function el(rx,ry,rz,c,x,y,z){var m=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),M(c));m.scale.set(rx,ry,rz);m.position.set(x,y,z);m.userData.h=h;g.add(m);return m}
el(.44,bh/2,.4,0x14304a,0,cy,0);el(.33,bh*.4,.3,0xffffff,0,cy-bh*.04,.17);
el(.17,.07,.26,0xff9a3c,-.2,.07,.2);el(.17,.07,.26,0xff9a3c,.2,.07,.2);
el(.08,bh*.28,.2,0x14304a,-.47,cy+bh*.02,0).rotation.z=.25;el(.08,bh*.28,.2,0x14304a,.47,cy+bh*.02,0).rotation.z=-.25;
var ey=cy+bh*.32;[-1,1].forEach(function(s){el(.1,.11,.06,0xffffff,s*.17,ey,.28);el(.05,.05,.04,0x14304a,s*.17,ey,.33)});
var bk=new THREE.Mesh(new THREE.ConeGeometry(.1,.24,12),M(0xffc933));bk.rotation.x=Math.PI/2;bk.position.set(0,ey-.14,.36);bk.userData.h=h;g.add(bk);
var sc=new THREE.Mesh(new THREE.TorusGeometry(1,.09,10,28),M(CL[h-1]));sc.rotation.x=Math.PI/2;sc.scale.set(.47,.43,1);sc.position.y=cy+bh*.14;sc.userData.h=h;g.add(sc);
var cv=document.createElement("canvas");cv.width=cv.height=64;var x=cv.getContext("2d");x.fillStyle="#14304a";x.font="700 46px Fredoka,Trebuchet MS,sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText(h,32,34);
var lb=new THREE.Mesh(new THREE.PlaneGeometry(.5,.5),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),transparent:true}));lb.position.set(0,cy-bh*.2,.5);lb.userData.h=h;g.add(lb);
var rg=new THREE.Mesh(new THREE.CircleGeometry(.62,28),new THREE.MeshBasicMaterial({color:0xffc933,transparent:true,opacity:.95}));rg.rotation.x=-Math.PI/2;g.add(rg);
return{g:g,rg:rg,lb:lb,x:0,y:0,sel:0,cmp:0,good:0,sk:0,hp:0,hi:0}}
function fit(){if(!RD)return;var b=$("belt"),w=b.clientWidth,h=Math.max(300,Math.min(430,w*.52));if(!w)return;RD.setSize(w,h);CAM.aspect=w/h;var t=Math.tan(19*Math.PI/180);CAM.position.set(0,3.4,Math.max(5.2/(t*CAM.aspect),3.1/t)+.5);CAM.lookAt(0,1.45,0);CAM.updateProjectionMatrix()}
function build(){var b=$("belt");
if(!RD){try{RD=new THREE.WebGLRenderer({antialias:true,alpha:true})}catch(e){b.innerHTML="<p class='bubble bad'>This game needs WebGL. Try a different browser.</p>";return}
RD.setPixelRatio(Math.min(2,window.devicePixelRatio||1));b.appendChild(RD.domElement);SC=new THREE.Scene();CAM=new THREE.PerspectiveCamera(38,1.7,.1,60);
SC.add(new THREE.HemisphereLight(0xffffff,0xbfe6f5,.95));var dl=new THREE.DirectionalLight(0xffffff,.7);dl.position.set(3,6,5);SC.add(dl);
var bm=new THREE.Mesh(new THREE.BoxGeometry(9.4,.5,1.7),new THREE.MeshLambertMaterial({color:0x14304a}));bm.position.y=-.25;SC.add(bm);
for(var i=0;i<18;i++){var s=new THREE.Mesh(new THREE.BoxGeometry(.28,.02,1.5),new THREE.MeshLambertMaterial({color:0x4d7592}));s.position.set(0,.005,0);s.userData.k=i;SC.add(s);STR.push(s)}
var rc=new THREE.Raycaster(),mv=new THREE.Vector2();
RD.domElement.addEventListener("pointerdown",function(e){var r=RD.domElement.getBoundingClientRect();mv.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);rc.setFromCamera(mv,CAM);
var hs=rc.intersectObjects(SC.children,true);for(var i=0;i<hs.length;i++)if(hs[i].object.userData.h){pick(hs[i].object.userData.h);break}});
var sr=document.createElement("div");sr.id="sr";sr.style.cssText="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)";b.appendChild(sr);
window.addEventListener("resize",fit)}
for(var k in P)SC.remove(P[k].g);P={};els={};$("sr").innerHTML="";
IDS.forEach(function(h){var p=pen(h);P[h]=p;SC.add(p.g);els[h]=mkEl(p);(function(h){var bt=document.createElement("button");bt.textContent=FL?"Spot "+(order.indexOf(h)+1):"Penguin "+h;bt.onclick=function(){pick(h)};$("sr").appendChild(bt)})(h)});
IDS.forEach(function(h){P[h].x=(order.indexOf(h)-(N-1)/2)*1.15;P[h].g.position.x=P[h].x});
mkPtr();fit();render()}
function loop(t){requestAnimationFrame(loop);if(!$("hub").classList.contains("hide")){wloop(t);return}if($("lvl").classList.contains("hide")||!RD)return;var dt=Math.min(.05,(t-last)/1000||.016);last=t;var run=$("belt").classList.contains("run");
if(run&&!RM)PH+=dt*.7;STR.forEach(function(q){q.position.x=((q.userData.k*.52+PH)%9.36)-4.68});
for(var h in P){var p=P[h],tx=(order.indexOf(+h)-(N-1)/2)*1.15,ty=(p.sel||p.cmp)?.35:0,kx=RM?1:1-Math.exp(-dt*8),yy=0,sx=0;
p.x+=(tx-p.x)*kx;p.y+=(ty-p.y)*(RM?1:1-Math.exp(-dt*14));
if(p.hp&&!RM){p.hp+=dt;var u=p.hp-p.hi*.07;if(u>0&&u<.5)yy=Math.sin(u/.5*Math.PI)*.55;if(u>.5)p.hp=0}else p.hp=0;
if(p.sk>0&&!RM){p.sk-=dt*3;sx=Math.sin(p.sk*28)*.09*Math.max(p.sk,0)}
p.g.position.set(p.x+sx,p.y+yy,0);p.rg.position.y=.03-(p.y+yy);var on=p.sel||p.cmp||p.good;p.rg.visible=!!on;p.rg.material.color.set(p.good?0x1f9d6b:0xffc933)}
ptrUp(dt);RD.render(SC,CAM)}
function render(){var c=order.filter(function(v,i){return i<N-1&&v<order[i+1]}).length;for(var h in els)els[h].classList.toggle("sel",sel.indexOf(+h)>-1);
var p="";for(var i=0;i<N-1;i++)p+="<i class='"+(order[i]<order[i+1]?"ok":"")+"'></i>";$("pairs").innerHTML=p+"<span style='margin-left:8px'>"+c+" of "+(N-1)+" pairs in order</span>"}
function mark(){for(var h in els){els[h].classList.remove("cmp","good","hop")}}
var PTR=null;
function mkPtr(){if(PTR)SC.remove(PTR);PTR=new THREE.Group();var M=function(c,o){return new THREE.MeshLambertMaterial({color:c,transparent:!!o,opacity:o||1})},a=L?L.a:0,m;
function add(g,c,x,y,z,o){m=new THREE.Mesh(g,M(c,o));m.position.set(x,y,z);PTR.add(m);return m}
if(a===0){add(new THREE.CylinderGeometry(.25,.3,.5,14),0x4a90e2,0,.3,0);add(new THREE.SphereGeometry(.3,14,10),0x4a90e2,0,.75,0);add(new THREE.SphereGeometry(.1,8,6),0xffc933,0,.78,.27);add(new THREE.ConeGeometry(.4,1,16,1,true),0xffe08a,0,-.5,0,.45)}
else if(a===1){add(new THREE.BoxGeometry(.6,.25,.5),0x3fb68b,0,.55,0);add(new THREE.CylinderGeometry(.04,.04,.9,6),0x14304a,0,0,0);add(new THREE.ConeGeometry(.25,.4,4),0x14304a,0,-.55,0).rotation.x=Math.PI}
else if(a===2){add(new THREE.ConeGeometry(.3,.6,12),0xe4572e,0,0,0).rotation.x=Math.PI}
else if(a===3){add(new THREE.BoxGeometry(.8,.55,.08),0x9b6bd6,0,.2,0);add(new THREE.BoxGeometry(.5,.06,.1),0xffffff,0,.28,.06)}
else if(a===4){add(new THREE.BoxGeometry(.3,.6,.6),0x2bb3c0,-.5,0,0);add(new THREE.BoxGeometry(.3,.6,.6),0x2bb3c0,.5,0,0)}
else{add(new THREE.CylinderGeometry(.04,.04,1,6),0x14304a,0,.2,0);add(new THREE.ConeGeometry(.3,.6,3),0xe0a100,.3,.5,0).rotation.z=-Math.PI/2}
PTR.position.y=4;PTR.visible=false;SC.add(PTR)}
function ptrUp(dt){if(!PTR)return;var c=null;for(var h in P)if(P[h].cmp){c=P[h];break}PTR.visible=!!c;if(c)PTR.position.x+=(c.x-PTR.position.x)*(RM?1:1-Math.exp(-dt*10))}
