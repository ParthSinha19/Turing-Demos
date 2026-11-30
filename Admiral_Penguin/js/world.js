/* Open world: 3D Antarctic research station. Self-contained (own renderer, scene, input, NPCs).
   Public hooks used by the rest of the game: hubOn(), fitW(), wloop(t), buildAdm(), openAlg(i). */
var RW,WS,WC,AD,AI,AIG,GR,BD=[],GOAL=null,AUTO=-1,NEAR=-1,NPCS=[],SNOW=null,DISC={},WF=0,KEY={},BLK=[],MM=null,MMON=0,wl=0,SAYT=0,BEAC=null,WFRAME=0;
var BP=[[-26,-14],[1,-35],[29,-12],[-31,17],[9,33],[35,23]];
var GAITS={waddle:{sp:1,f:11,n:"Waddle",d:"The classic. Side to side."},march:{sp:1.15,f:9,n:"March",d:"Flippers swing, chest out."},hop:{sp:1.1,f:7,n:"Hop",d:"Bounce along like a happy penguin."},slide:{sp:1.6,f:0,n:"Belly slide",d:"Fast and low on the ice."},tiptoe:{sp:.7,f:13,n:"Tiptoe",d:"Quiet and sneaky."}};
var RES=[["Detective Dot","I check every penguin, one at a time, from the left. That is Linear Search!"],["Crane Carl","I always grab the shortest penguin that is left over. That is Selection Sort."],["Belt Bella","I swap neighbours when they are the wrong way round. Bubble Sort never gets tired!"],["Queue Quinn","New penguins slide into my queue exactly where they fit. That is Insertion Sort."],["Mia Merge","Divide, sort, then join. Merge Sort makes big jobs small."],["Captain Pivot","Pick a pivot! Shorter penguins go left, taller penguins go right. Quick Sort!"]];
var CHAT=["Brr! Lovely day for sorting.","Have you found all the igloos yet?","I am off to fetch some fish.","The Admiral looks very smart today!","Did you know penguins huddle to keep warm?","Mind the ice. It is slippery!","I heard Merge Sort splits colonies in half.","Shhh, I am practising my waddle."];
var NAMES=["Pip","Nori","Fizz","Coco","Snow","Flip","Bubbles","Ziggy"];
function rnd(s){return function(){s|=0;s=s+0x6D2B79F5|0;var t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function MT(c,o){return new THREE.MeshLambertMaterial({color:c,transparent:o!==undefined,opacity:o===undefined?1:o})}
function ad(g,geo,c,x,y,z,o){var m=new THREE.Mesh(geo,MT(c,o));m.position.set(x,y,z);g.add(m);return m}
function ell(g,rx,ry,rz,c,x,y,z){var m=ad(g,new THREE.SphereGeometry(1,18,12),c,x,y,z);m.scale.set(rx,ry,rz);return m}
function cyl(g,r1,r2,h,c,y){return ad(g,new THREE.CylinderGeometry(r1,r2,h,20),c,0,y,0)}
/* A penguin (Admiral or NPC). o = {sc, hs, hat, gl, md, cp, s} */
function peng(o){var g=new THREE.Group(),b=new THREE.Group();g.add(b);
if(o.cp){var cp=new THREE.Mesh(new THREE.PlaneGeometry(1.1,1.5),new THREE.MeshLambertMaterial({color:o.cp,side:THREE.DoubleSide}));cp.position.set(0,1.1,-.5);cp.rotation.x=.12;b.add(cp)}
ell(b,.55,.95,.48,0x14304a,0,1.05,0);ell(b,.4,.7,.36,0xffffff,0,.95,.2);ell(b,.2,.08,.3,0xff9a3c,-.22,.08,.25);ell(b,.2,.08,.3,0xff9a3c,.22,.08,.25);
var fl=ell(b,.1,.4,.25,0x14304a,-.58,1,0),fr=ell(b,.1,.4,.25,0x14304a,.58,1,0);fl.rotation.z=.3;fr.rotation.z=-.3;
[-1,1].forEach(function(s){ell(b,.12,.13,.07,0xffffff,s*.2,1.6,.4);ell(b,.06,.06,.05,0x14304a,s*.2,1.6,.46);
if(o.gl===1||o.gl===true){var r=new THREE.Mesh(new THREE.TorusGeometry(.16,.03,8,16),MT(0xffc933));r.position.set(s*.2,1.6,.43);b.add(r)}
if(o.gl===2){var sh=ad(b,new THREE.BoxGeometry(.3,.17,.05),0x14304a,s*.2,1.6,.47)}});
if(o.gl===2)ad(b,new THREE.BoxGeometry(.14,.04,.04),0x14304a,0,1.62,.47);
var bk=ad(b,new THREE.ConeGeometry(.12,.3,12),0xffc933,0,1.45,.5);bk.rotation.x=Math.PI/2;
var sc=ad(b,new THREE.TorusGeometry(1,.1,10,24),o.sc||0xe4572e,0,1.26,0);sc.rotation.x=Math.PI/2;sc.scale.set(.5,.46,1);
var hs=o.hs,hc=o.hat||"#2d6bb5";
if(hs==="cap"){cyl(b,.44,.5,.3,hc,2.02);cyl(b,.51,.51,.07,0xffc933,1.92)}
else if(hs==="top"){cyl(b,.33,.33,.6,hc,2.3);cyl(b,.58,.58,.06,hc,2.0);cyl(b,.34,.34,.08,0xffc933,2.1)}
else if(hs==="beanie"){var bn=ell(b,.5,.42,.5,hc,0,1.97,0);ell(b,.12,.12,.12,0xffffff,0,2.4,0)}
else if(hs==="captain"){cyl(b,.46,.52,.28,hc,2.02);ad(b,new THREE.BoxGeometry(.7,.04,.4),0x14304a,0,1.9,.4);ell(b,.07,.07,.04,0xffc933,0,2.05,.5)}
if(o.md)ell(b,.09,.09,.09,0xffc933,.26,.9,.55);
var s=o.s||1;g.scale.set(s,s,s);g.userData.inner=b;g.userData.fl=[fl,fr];return g}
function buildAdm(){while(AD.children.length)AD.remove(AD.children[0]);AIG=peng({sc:CFG.sc,hs:CFG.hs,hat:CFG.hat,gl:CFG.gl,md:CFG.md,cp:CFG.cp});AD.add(AIG);AI=AIG.userData.inner}
function sign(t,u,c){var cv=document.createElement("canvas");cv.width=320;cv.height=96;var x=cv.getContext("2d");x.fillStyle=c;x.fillRect(0,0,320,96);x.fillStyle="#fff";x.textAlign="center";x.font="700 34px Fredoka,Trebuchet MS,sans-serif";x.fillText(t,160,42);x.font="600 22px Fredoka,Trebuchet MS,sans-serif";x.fillText(u,160,76);return new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv)})}
function note(t,w,h){var cv=document.createElement("canvas");cv.width=384;cv.height=192;var x=cv.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,384,192);x.fillStyle="#14304a";x.textAlign="center";x.font="700 30px Fredoka,Trebuchet MS,sans-serif";t.forEach(function(l,i){x.fillText(l,192,52+i*42)});return new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv)})}
function igloo(a,i){var x=BP[i][0],z=BP[i][1],g=new THREE.Group(),d=Math.hypot(x,z),dx=-x/d,dz=-z/d;
var dome=ad(g,new THREE.SphereGeometry(2.7,28,16,0,Math.PI*2,0,Math.PI/2),0xeaf6fb,0,0,0);
[[.8,2.58],[1.6,2.17],[2.2,1.57]].forEach(function(r){var t=ad(g,new THREE.TorusGeometry(r[1],.05,6,34),0xc2e0ec,0,r[0],0);t.rotation.x=Math.PI/2});
var tn=ad(g,new THREE.SphereGeometry(1.25,18,10,0,Math.PI*2,0,Math.PI/2),0xeaf6fb,0,0,2.5);tn.scale.set(1,1,1.5);
var dr=ad(g,new THREE.CircleGeometry(.75,18),0xffd37a,0,.62,4.35);dr.scale.set(.85,1,1);
var band=ad(g,new THREE.TorusGeometry(1.0,.07,6,24),a[2],0,.15,2.5);band.rotation.x=Math.PI/2;band.scale.set(1,1.5,1);
ad(g,new THREE.CylinderGeometry(.04,.04,1.3,6),0x14304a,0,3.35,0);ad(g,new THREE.BoxGeometry(.7,.4,.04),a[2],.38,3.7,0);
ad(g,new THREE.CylinderGeometry(.05,.05,1.9,6),0x14304a,2.6,.95,3.6);var sg=ad(g,new THREE.PlaneGeometry(3.3,1),0xffffff,2.6,2.2,3.6);sg.material=sign(a[0],a[1],a[2]);sg.rotation.y=-.3;
g.position.set(x,0,z);g.rotation.y=Math.atan2(-x,-z);g.traverse(function(o){o.userData.b=i});WS.add(g);
BD[i]={x:x+dx*6.3,z:z+dz*6.3,cx:x,cz:z};
var c=Math.cos(g.rotation.y),s=Math.sin(g.rotation.y),lx=-2.4,lz=4.6;
addNPC({name:RES[i][0],lines:[RES[i][1]],x:x+lx*c+lz*s,z:z-lx*s+lz*c,sc:a[2],hs:["cap","top","beanie","captain","cap","beanie"][i],hat:a[3],res:1})}
function addNPC(o){var p=peng({sc:o.sc,hs:o.hs,hat:o.hat,s:.8});p.position.set(o.x,0,o.z);WS.add(p);NPCS.push({g:p,name:o.name,lines:o.lines,x:o.x,z:o.z,hx:o.x,hz:o.z,tx:o.x,tz:o.z,wait:Math.random()*3,res:o.res,ph:Math.random()*6})}
function scatter(){var R=rnd(7),i,n=0;function ok(x,z){if(Math.hypot(x,z)<5||Math.hypot(x+12,z-8)<7.5)return 0;for(var k=0;k<6;k++)if(Math.hypot(x-BP[k][0],z-BP[k][1])<8)return 0;return 1}
function pos(){for(var t=0;t<30;t++){var x=(R()-.5)*110,z=(R()-.5)*110;if(Math.hypot(x,z)<58&&ok(x,z))return[x,z]}return[40,-40]}
for(i=0;i<16;i++){var p=pos(),h=1.5+R()*3,sp=new THREE.Mesh(new THREE.ConeGeometry(.45+R()*.6,h,5),MT(0xa9dcee,.82));sp.position.set(p[0],h/2,p[1]);sp.rotation.y=R()*3;WS.add(sp);if(R()>.5){var s2=new THREE.Mesh(new THREE.ConeGeometry(.3,h*.6,5),MT(0xcdeaf5,.82));s2.position.set(p[0]+.7,h*.3,p[1]+.4);WS.add(s2)}}
for(i=0;i<20;i++){p=pos();var m=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),MT(0xffffff));m.scale.set(1.2+R()*1.6,.45,1.2+R()*1.6);m.position.set(p[0],0,p[1]);WS.add(m)}
for(i=0;i<14;i++){p=pos();var r=new THREE.Mesh(new THREE.DodecahedronGeometry(.4+R()*.7),MT(0x7b8b97));r.scale.y=.7;r.position.set(p[0],.25,p[1]);r.rotation.y=R()*3;WS.add(r)}}
function props(){var pond=new THREE.Mesh(new THREE.CircleGeometry(5,36),MT(0x8fd3e8));pond.rotation.x=-Math.PI/2;pond.position.set(-12,.03,8);WS.add(pond);var p2=new THREE.Mesh(new THREE.RingGeometry(3.3,3.5,36),MT(0xd7f1f8));p2.rotation.x=-Math.PI/2;p2.position.set(-12,.04,8);WS.add(p2);
var an=new THREE.Group();ad(an,new THREE.CylinderGeometry(.12,.18,4.5,8),0x7b8b97,0,2.25,0);var dish=ad(an,new THREE.SphereGeometry(1.3,18,8,0,Math.PI*2,0,Math.PI/2),0xdde8ee,0,4.5,0);dish.rotation.x=-1.0;BEAC=ad(an,new THREE.SphereGeometry(.18,10,8),0xff3b30,0,4.75,0);an.position.set(7,0,-7);WS.add(an);
[[10,6],[-6,-12]].forEach(function(q){var sm=new THREE.Group();ell(sm,1,.9,1,0xffffff,0,.9,0);ell(sm,.7,.65,.7,0xffffff,0,2.1,0);ell(sm,.45,.42,.45,0xffffff,0,3,0);var c=ad(sm,new THREE.ConeGeometry(.08,.5,8),0xff9a3c,0,3,.5);c.rotation.x=Math.PI/2;cyl(sm,.3,.3,.4,0x14304a,3.45);ell(sm,.06,.06,.06,0x14304a,-.15,3.12,.4);ell(sm,.06,.06,.06,0x14304a,.15,3.12,.4);sm.position.set(q[0],0,q[1]);WS.add(sm)});
for(var k=0;k<5;k++){ad(WS,new THREE.BoxGeometry(1,.8,.8),k%2?0x4a90e2:0x3fb68b,-3+(k%3)*1.1,.4+(k>2?.8:0),-3.2).rotation.y=.1*k}
ad(WS,new THREE.CylinderGeometry(.07,.07,2.2,6),0x14304a,3,1.1,-1);var ns=ad(WS,new THREE.PlaneGeometry(3,1.5),0xffffff,3,2.6,-1);ns.material=note(["Igloos are out on","the ice. Explore to","find them all!"]);
var sn=new Float32Array(300*3),R=rnd(3);for(var i=0;i<300;i++){sn[i*3]=(R()-.5)*50;sn[i*3+1]=R()*14;sn[i*3+2]=(R()-.5)*50}
var geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.BufferAttribute(sn,3));SNOW=new THREE.Points(geo,new THREE.PointsMaterial({color:0xffffff,size:.14}));SNOW.userData.arr=sn;WS.add(SNOW)}
function worldInit(){try{RW=new THREE.WebGLRenderer({antialias:true,alpha:true})}catch(e){WF=1;$("bays").classList.remove("hide");$("hud").classList.add("hide");renderMap();return}
try{DISC=JSON.parse(localStorage.getItem("psa_disc")||"{}")}catch(e){DISC={}}
RW.setPixelRatio(Math.min(2,window.devicePixelRatio||1));$("world").insertBefore(RW.domElement,$("hud"));WS=new THREE.Scene();WS.fog=new THREE.Fog(0xdcf0f8,38,100);WC=new THREE.PerspectiveCamera(50,1.6,.1,200);
WS.add(new THREE.HemisphereLight(0xffffff,0xbfe6f5,1));var dl=new THREE.DirectionalLight(0xffffff,.7);dl.position.set(6,12,8);WS.add(dl);
GR=new THREE.Mesh(new THREE.CircleGeometry(140,48),MT(0xf6fcff));GR.rotation.x=-Math.PI/2;WS.add(GR);
AL.forEach(function(a,i){igloo(a,i)});scatter();props();
for(var i=0;i<8;i++){var R=rnd(40+i),an=R()*6.28,d=10+R()*38;addNPC({name:NAMES[i],lines:[CHAT[i%CHAT.length],CHAT[(i+3)%CHAT.length]],x:Math.cos(an)*d,z:Math.sin(an)*d,sc:CL[i%7],hs:["none","beanie","cap","none"][i%4],hat:CL[(i+3)%7]})}
AD=new THREE.Group();WS.add(AD);buildAdm();AD.position.set(0,0,3);
var sy=document.createElement("div");sy.id="npcsay";sy.className="hide";$("world").appendChild(sy);
MM=document.createElement("canvas");MM.id="mm";MM.width=MM.height=150;MM.className="hide";$("world").appendChild(MM);
var mb=document.createElement("button");mb.className="btn";mb.id="dmap";mb.textContent="Map";mb.onclick=function(){MMON=!MMON;MM.classList.toggle("hide",!MMON)};$("hud").appendChild(mb);
var rc=new THREE.Raycaster(),mv=new THREE.Vector2();RW.domElement.addEventListener("pointerdown",function(e){var r=RW.domElement.getBoundingClientRect();mv.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);rc.setFromCamera(mv,WC);
var h=rc.intersectObjects(WS.children,true);for(var i=0;i<h.length;i++){var o=h[i].object;if(o.userData.b!==undefined){GOAL=BD[o.userData.b];AUTO=o.userData.b;return}if(o===GR){GOAL={x:h[i].point.x,z:h[i].point.z};AUTO=-1;return}}});
window.addEventListener("keydown",function(e){if(e.target&&e.target.tagName==="INPUT")return;var k=e.key.toLowerCase();if(["arrowup","arrowdown","arrowleft","arrowright","w","a","s","d"].indexOf(k)>-1){KEY[k]=1;GOAL=null;AUTO=-1;if(k.indexOf("arrow")===0&&!$("hub").classList.contains("hide"))e.preventDefault()}});
window.addEventListener("keyup",function(e){KEY[e.key.toLowerCase()]=0});window.addEventListener("resize",fitW);fitW()}
function fitW(){if(!RW)return;var c=$("world"),w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;RW.setSize(w,h);WC.aspect=w/h;WC.updateProjectionMatrix()}
function hubOn(){if(!WS&&!WF)worldInit();else if(WS)fitW();if(WF)renderMap()}
function openAlg(ai){var a=AL[ai],ls=LV.filter(function(l){return l.a===ai}),bt=ls.map(function(l){var i=LV.indexOf(l),o=isOpen(i);return[(DONE[l.id]?"Done · ":o?"":"Locked · ")+(l.lvl==="c"?"Optional challenge: ":"")+l.t,DONE[l.id]?"":"go",function(){openLevel(i)},!o]});bt.push(["Close",""]);
modal(a[0]+": "+a[1],algOpen(ai)?(mast(ai)?"You have mastered this machine. Choose a mission to replay.":"Choose a mission. Finish the guided programming mission to open the next machine."):"Finish the guided programming mission in "+AL[ai-1][0]+" to unlock this machine.",bt)}
function toast(t){var s=$("npcsay");s.innerHTML=t;s.classList.remove("hide");SAYT=2600}
function animPeng(I,fl,gait,mv,t){I.rotation.set(0,0,0);I.position.y=0;I.position.z=0;fl[0].rotation.set(0,0,.3);fl[1].rotation.set(0,0,-.3);
if(RM)return;if(!mv){I.scale.y=1+Math.sin(t*.003)*.012;return}I.scale.y=1;var g=GAITS[gait]||GAITS.waddle,ph=t*.001*g.f,s=Math.sin(ph);
if(gait==="march"){I.position.y=Math.abs(s)*.07;fl[0].rotation.x=s*.9;fl[1].rotation.x=-s*.9}
else if(gait==="hop"){I.position.y=Math.abs(s)*.55;I.rotation.x=s*.12;fl[0].rotation.z=.3+Math.abs(s)*.9;fl[1].rotation.z=-.3-Math.abs(s)*.9}
else if(gait==="slide"){I.rotation.x=1.3;I.position.y=.5;I.position.z=.2;fl[0].rotation.z=1.2;fl[1].rotation.z=-1.2}
else if(gait==="tiptoe"){I.position.y=.05+Math.abs(s)*.05;I.rotation.z=s*.04;I.rotation.x=-.08;fl[0].rotation.z=.9;fl[1].rotation.z=-.9}
else{I.position.y=Math.abs(s)*.1;I.rotation.z=s*.16;fl[0].rotation.z=.3+s*.3;fl[1].rotation.z=-.3+s*.3}}
function wloop(t){if(!WS)return;var dt=Math.min(.05,(t-wl)/1000||.016);wl=t;WFRAME++;var vx=0,vz=0,mv=0;
if(!$("design").classList.contains("hide")||!$("modal").classList.contains("hide")){KEY={}}
vx=(KEY.arrowright||KEY.d?1:0)-(KEY.arrowleft||KEY.a?1:0);vz=(KEY.arrowdown||KEY.s?1:0)-(KEY.arrowup||KEY.w?1:0);
if(!vx&&!vz&&GOAL){var dx=GOAL.x-AD.position.x,dz=GOAL.z-AD.position.z,d=Math.hypot(dx,dz);if(d<.2){GOAL=null}else{vx=dx/d;vz=dz/d}}else if(vx||vz){var l=Math.hypot(vx,vz);vx/=l;vz/=l}
var gt=GAITS[CFG.gait]||GAITS.waddle;
if(vx||vz){mv=1;var sp=5*gt.sp*dt,nx=AD.position.x+vx*sp,nz=AD.position.z+vz*sp,rr=Math.hypot(nx,nz);if(rr>56){nx*=56/rr;nz*=56/rr}
for(var k=0;k<BD.length;k++){var ex=nx-BD[k].cx,ez=nz-BD[k].cz,ed=Math.hypot(ex,ez);if(ed<3.1){nx=BD[k].cx+ex/ed*3.1;nz=BD[k].cz+ez/ed*3.1}}
AD.position.x=nx;AD.position.z=nz;var ta=Math.atan2(vx,vz),df=Math.atan2(Math.sin(ta-AD.rotation.y),Math.cos(ta-AD.rotation.y));AD.rotation.y+=df*(RM?1:1-Math.exp(-dt*12))}
if(AI)animPeng(AI,AIG.userData.fl,CFG.gait,mv,t);
var near=-1;BD.forEach(function(b,i){var dd=Math.hypot(b.x-AD.position.x,b.z-AD.position.z);if(dd<2.4)near=i;if(Math.hypot(b.cx-AD.position.x,b.cz-AD.position.z)<18&&!DISC[i]){DISC[i]=1;try{localStorage.setItem("psa_disc",JSON.stringify(DISC))}catch(e){}toast("<b>You found the "+AL[i][0]+" igloo!</b>")}});
if(near!==NEAR){NEAR=near;var p=$("prompt");if(near<0)p.classList.add("hide");else{p.innerHTML="<b>"+AL[near][0]+"</b> · "+AL[near][1]+(mast(near)?" · Mastered":"")+"<br>";var bt=document.createElement("button");bt.className="btn go";bt.textContent=algOpen(near)?"Enter":"See missions";bt.onclick=function(){openAlg(near)};p.appendChild(bt);p.classList.remove("hide")}}
if(near>=0&&AUTO===near&&!GOAL){AUTO=-1;openAlg(near)}
var sy=$("npcsay"),hit=null;
NPCS.forEach(function(n){var g=n.g,dd=Math.hypot(n.x-AD.position.x,n.z-AD.position.z),moving=0;
if(!n.res){if(n.wait>0)n.wait-=dt;else{var ex=n.tx-n.x,ez=n.tz-n.z,ed=Math.hypot(ex,ez);if(ed<.2){n.wait=1.5+Math.random()*3;var a=Math.random()*6.28,r=2+Math.random()*6;n.tx=n.hx+Math.cos(a)*r;n.tz=n.hz+Math.sin(a)*r}else if(dd>2.6){moving=1;n.x+=ex/ed*1.3*dt;n.z+=ez/ed*1.3*dt;g.rotation.y=Math.atan2(ex,ez)}}}
if(dd<3){g.rotation.y=Math.atan2(AD.position.x-n.x,AD.position.z-n.z);if(!hit||dd<hit.d)hit={n:n,d:dd}}
g.position.x=n.x;g.position.z=n.z;animPeng(g.userData.inner,g.userData.fl,"waddle",moving,t+n.ph*1000)});
if(SAYT>0){SAYT-=dt*1000}else if(hit){var ls=hit.n.lines;sy.innerHTML="<b>"+hit.n.name+":</b> "+ls[Math.floor(t/5000)%ls.length];sy.classList.remove("hide")}else sy.classList.add("hide");
if(BEAC)BEAC.visible=Math.floor(t/500)%2===0;
if(SNOW){var arr=SNOW.userData.arr;for(var i=0;i<300;i++){arr[i*3+1]-=dt*(RM?0:1.6);if(arr[i*3+1]<0){arr[i*3+1]=14;arr[i*3]=AD.position.x+(Math.random()-.5)*50;arr[i*3+2]=AD.position.z+(Math.random()-.5)*50}}SNOW.geometry.attributes.position.needsUpdate=true}
var tx=AD.position.x,tz=AD.position.z+10,k2=RM?1:1-Math.exp(-dt*4);WC.position.x+=(tx-WC.position.x)*k2;WC.position.y+=(8-WC.position.y)*k2;WC.position.z+=(tz-WC.position.z)*k2;WC.lookAt(AD.position.x,1,AD.position.z-1);
if(MMON&&WFRAME%4===0)drawMap();RW.render(WS,WC)}
function drawMap(){var c=MM.getContext("2d"),S=75/58,cx=75,cy=75;c.clearRect(0,0,150,150);c.fillStyle="rgba(246,252,255,.92)";c.beginPath();c.arc(75,75,73,0,6.283);c.fill();c.strokeStyle="#14304a";c.lineWidth=3;c.stroke();
BD.forEach(function(b,i){var x=cx+b.cx*S,y=cy+b.cz*S;c.beginPath();c.arc(x,y,DISC[i]?6:4,0,6.283);c.fillStyle=DISC[i]?AL[i][2]:"#c9d8e0";c.fill()});
c.save();c.translate(cx+AD.position.x*S,cy+AD.position.z*S);c.rotate(-AD.rotation.y+Math.PI);c.fillStyle="#14304a";c.beginPath();c.moveTo(0,-7);c.lineTo(5,6);c.lineTo(-5,6);c.fill();c.restore();c.fillStyle="#14304a";c.font="700 12px sans-serif";c.fillText("N",70,16)}
