/* Screens, modal pop-ups (Admiral), progression rules. */
function algOpen(ai){return ai===0||LV.some(function(l){return l.a===ai-1&&l.lvl==="g"&&DONE[l.id]})}
function isOpen(i){var l=LV[i];return algOpen(l.a)&&(i===0||LV[i-1].a!==l.a||!!DONE[LV[i-1].id])}
function save(){PSA_API.saveProgress(DONE)}
function mast(ai){return LV.some(function(l){return l.a===ai&&l.lvl==="i"&&DONE[l.id]})}
function show(w){setTimeout(function(){if(w==="hub")hubOn()},0);["intro","hub","lvl"].forEach(function(x){$(x).classList.toggle("hide",x!==w)})}
function sorted(a){for(var i=1;i<a.length;i++)if(a[i-1]>a[i])return 0;return 1}
function say(h,c){var b=$("bubble");b.className="bubble "+(c||"");b.innerHTML=h}
function shuf(a){a=a.slice();do{for(var k=a.length-1;k>0;k--){var j=Math.floor(Math.random()*(k+1)),t=a[k];a[k]=a[j];a[j]=t}}while(sorted(a)&&a.length>1);return a}
function modal(t,h,btns){var m=$("modal");m.innerHTML='<div class="mc" role="dialog" aria-modal="true" aria-labelledby="mt">'+admSVG()+'<div><h2 id="mt">'+t+'</h2><p>'+h+'</p><div class="ctl" id="mb"></div></div></div>';
btns.forEach(function(b){var e=document.createElement("button");e.className="btn "+(b[1]||"");e.textContent=b[0];e.disabled=!!b[3];e.onclick=function(){m.classList.add("hide");if(b[2])b[2]()};$("mb").appendChild(e)});m.classList.remove("hide");var f=$("mb").querySelector("button:not(:disabled)");if(f)f.focus()}
function badges(a){return a.map(function(k){return"<span class='badge'>"+TECH[k][0]+"</span> "+TECH[k][1]}).join("<br>")}
function renderMap(){var g=$("bays");g.innerHTML="";AL.forEach(function(a,ai){var d=document.createElement("div"),ls=LV.filter(function(l){return l.a===ai});d.className="bay"+(ls.length?"":" lock");d.style.cssText="--c:"+a[2]+";--roof:"+a[3];
d.innerHTML="<h2>"+a[0]+"</h2><p>"+a[1]+"</p>"+(ls.length?"":"<span class='s' style='display:inline-block;margin-top:10px;background:var(--snow);color:var(--ink);font-weight:700;padding:3px 12px;border-radius:99px'>Coming soon</span>");
ls.forEach(function(l){var i=LV.indexOf(l),b=document.createElement("button");b.className="chip"+(DONE[l.id]?" ok":"");b.disabled=!isOpen(i);b.textContent=(DONE[l.id]?"Done · ":b.disabled?"Locked · ":"")+l.t;b.onclick=function(){openLevel(i)};d.appendChild(b)});g.appendChild(d)})}
$("start").onclick=function(){show("hub");renderMap()};
$("back").onclick=function(){halt();$("modal").classList.add("hide");show("hub");renderMap()};
function init(){}
