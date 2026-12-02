/* Screens, modal pop-ups (Admiral), progression rules. */
/* Year group / difficulty: easy = Years 1-2 (no block programming), medium = Years 3-5 (optional), hard = Years 6+ (needed to clear igloos). Changeable any time. */
var DIFF=PSA_API.loadSettings().diff||"medium";
var YRS=[["easy","Years 1-2","Explorer","Play the missions. No block programming."],["medium","Years 3-5","Engineer","Block programming is optional."],["hard","Years 6+","Chief Engineer","Block programming is needed to clear each igloo."]];
function yrLabel(){for(var i=0;i<YRS.length;i++)if(YRS[i][0]===DIFF)return YRS[i][1];return"Years 3-5"}
function tutDone(ai){return LV.filter(function(l){return l.a===ai&&l.kind!=="program"}).every(function(l){return DONE[l.id]})}
function guidedDone(ai){return LV.some(function(l){return l.a===ai&&l.lvl==="g"&&DONE[l.id]})}
function cleared(ai){return DIFF==="hard"?guidedDone(ai):DIFF==="medium"?(guidedDone(ai)||tutDone(ai)):tutDone(ai)}
function algOpen(ai){return ai===0||cleared(ai-1)}
function progAllowed(l){return l.kind!=="program"||DIFF!=="easy"}
function isOpen(i){var l=LV[i];return progAllowed(l)&&algOpen(l.a)&&(i===0||LV[i-1].a!==l.a||!!DONE[LV[i-1].id])}
function unlockText(ai){var n=AL[ai-1][0];return DIFF==="hard"?"Finish the guided programming mission in "+n+" to unlock this machine.":DIFF==="medium"?"Finish the missions in "+n+" (or its guided programming mission) to unlock this machine.":"Finish the missions in "+n+" to unlock this machine."}
function openMsg(ai){if(!algOpen(ai))return unlockText(ai);if(mast(ai))return DIFF==="easy"?"You finished every mission here! Replay any you like.":"You have mastered this machine. Choose a mission to replay.";
return DIFF==="easy"?"Choose a mission. Finish them all to open the next machine.":DIFF==="medium"?"Choose a mission. Finish them all, or the guided programming mission, to open the next machine.":"Choose a mission. Finish the guided programming mission to open the next machine."}
function setDiff(d){DIFF=d;PSA_API.saveSettings({diff:d});PSA_API.emit("difficulty_changed",{diff:d});if(typeof NEAR!=="undefined")NEAR=-2;renderYears();var b=$("dyr");if(b)b.textContent=yrLabel()}
function renderYears(){var el=$("yrs");if(!el)return;el.innerHTML=YRS.map(function(y){return"<button class='yr"+(DIFF===y[0]?" on":"")+"' data-d='"+y[0]+"' aria-pressed='"+(DIFF===y[0])+"'><b>"+y[1]+"</b><span>"+y[2]+"</span><small>"+y[3]+"</small></button>"}).join("");
el.querySelectorAll(".yr").forEach(function(b){b.onclick=function(){setDiff(b.dataset.d)}})}
function openYears(){modal("Choose your year group","You can change this any time and your progress is kept.<br>"+YRS.map(function(y){return"<b>"+y[1]+"</b>: "+y[3]}).join("<br>"),YRS.map(function(y){return[y[1]+" · "+y[2]+(DIFF===y[0]?" (current)":""),DIFF===y[0]?"go":"",function(){setDiff(y[0])}]}).concat([["Close",""]]))}
function save(){PSA_API.saveProgress(DONE)}
function mast(ai){return DIFF==="easy"?tutDone(ai):LV.some(function(l){return l.a===ai&&l.lvl==="i"&&DONE[l.id]})}
function show(w){document.body.classList.toggle("hubmode",w==="hub");setTimeout(function(){if(w==="hub")hubOn()},0);["intro","hub","lvl"].forEach(function(x){$(x).classList.toggle("hide",x!==w)})}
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
renderYears();
