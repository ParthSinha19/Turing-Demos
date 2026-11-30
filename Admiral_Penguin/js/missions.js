/* Tutorial missions: briefing, demo, search, bubble sort and the guided step engine. */
function halt(){if(typeof progStop==="function")progStop();playing=0;clearTimeout(timer);mode="none";onEnd=null;if($("belt"))$("belt").classList.remove("run")}
function ctl(w){$("ws").classList.toggle("hide",w!=="prog");$("manual").classList.toggle("hide",w!=="manual");$("srch").classList.toggle("hide",w!=="search"||!L.absent);$("dm").classList.toggle("hide",w!=="demo");$("belt").classList.toggle("run",w==="demo"&&L.kind==="sort")}
function line(i){var d=$("code").querySelectorAll("div");for(var k=0;k<d.length;k++)d[k].classList.toggle("on",k===i)}
function openLevel(i){halt();li=i;L=LV[i];PSA_API.emit("mission_started",{id:L.id});show("lvl");$("ttl").textContent="Mission "+(i+1)+": "+L.t;$("tech").innerHTML=L.tech.map(function(k){return"<span class='badge'>Technique: "+TECH[k][0]+"</span>"}).join("");
$("code").classList.add("hide");ctl("none");say("<b>Admiral "+esc(CFG.nm)+"</b> has a message for you.");
modal("Mission "+(i+1)+": "+L.t,L.b+"<br>"+badges(L.tech),[["Show me how","go",startDemo]])}
function steps(){$("code").innerHTML="<h3>"+L.nm+" steps</h3>"+STEPS[L.st].map(function(x){return"<div>"+x+"</div>"}).join("");$("code").classList.remove("hide")}
function setup(ids,ord,flat){IDS=ids;order=ord;FL=flat;N=ord.length;sel=[];swaps=0;seen={};build();$("pairs").classList.toggle("hide",flat);if(flat)IDS.forEach(function(h){P[h].lb.visible=false})}
function startDemo(){halt();mode="demo";steps();ctl("demo");var K=L.dk||L.kind,GA=L.ga||L.alg;
if(K==="guided"){setup([1,2,3,4],[3,1,4,2],0);GS=gen(GA,[3,1,4,2]);gi=0;gint=0;spd=800;say("<b>Demo.</b> Watch how "+L.nm+" works. I will say each step out loud.");timer=setTimeout(gnext,800)}else if(K==="sort"){setup([1,2,3,4],[3,1,4,2],0);work=order.slice();queue=plan(work.slice());spd=480;playing=1;onEnd=fin;say("<b>Demo.</b> Watch how "+L.nm+" works. I will say each step out loud.");timer=setTimeout(tick,700)}
else{setup([1,2,3,4,5],[4,2,5,1,3],1);var tg=L.absent?6:5,i=0;say("<b>Demo.</b> I am looking for penguin "+tg+". I will check one penguin at a time from the left.");line(0);
var nx=function(){if(mode!=="demo")return;mark();if(i>=order.length){line(3);say("<b>I checked every penguin.</b> Number "+tg+" is not here.","ok");return fin()}
var h=order[i];P[h].lb.visible=true;P[h].cmp=1;line(1);if(h===tg){line(2);say("<b>Spot "+(i+1)+": number "+h+". Found it!</b> I can stop now.","ok");return fin()}
say("Spot "+(i+1)+": number "+h+". Not the one. Move to the next penguin.");i++;timer=setTimeout(nx,1300)};timer=setTimeout(nx,1500)}}
function fin(){timer=setTimeout(function(){if(mode!=="demo")return;mode="none";ctl("none");modal("Your turn!",L.kind==="program"?"Now program the machine with blocks. Build your steps, press Run, and watch the blocks light up.":L.kind==="sort"?"Now you sort the penguins. The steps panel is there if you get stuck.":"Now you do the searching. Remember: one penguin at a time, from the left.",[["Start","go",startPlay]])},1500)}
$("skip").onclick=function(){halt();startPlay()};
function startPlay(){if(L.kind==="program")return startProg();halt();steps();line(-1);
if(L.kind==="guided"){var ids=[];for(var k=1;k<=L.n;k++)ids.push(k);setup(ids,shuf(ids),0);GS=gen(L.alg,order.slice());gi=0;gint=1;spd=700;mode="guided";ctl("none");timer=setTimeout(gnext,600)}else if(L.kind==="sort"){var ids=[];for(var k=1;k<=L.n;k++)ids.push(k);setup(ids,shuf(ids),0);mode="manual";ctl("manual");say("<b>Your turn.</b> Put the penguins in order, shortest on the left. Tap two neighbours, then swap or keep.");render();pairBtns()}
else{var all=[1,2,3,4,5,6,7],m=all[Math.floor(Math.random()*7)],ids=L.absent?all.filter(function(x){return x!==m}).slice(0,L.n):all.slice(0,L.n);if(!L.absent)m=ids[2+Math.floor(Math.random()*(ids.length-2))];
targ=m;setup(ids,shuf(ids),1);mode="search";ctl("search");say("<b>Find penguin "+targ+".</b> Tap the first penguin on the left to check it."+(L.absent?" Careful: they might not be here!":""));render()}}
function first(){for(var i=0;i<order.length;i++)if(!seen[order[i]])return i;return order.length}
function look(h){if(seen[h])return;var i=order.indexOf(h),nx=first();if(i!==nx){say("<b>Start from the left.</b> Linear Search checks one penguin at a time, in order. Next is spot "+(nx+1)+".","bad");return}
seen[h]=1;mark();P[h].lb.visible=true;P[h].cmp=1;if(h===targ)return win();
say(first()>=order.length?"Number "+h+". That was the last penguin. Press <b>It is not here</b>.":"Number "+h+". Not the one. Check the next penguin.")}
$("nohere").onclick=function(){if(mode!=="search")return;if(first()<order.length)say("<b>Not yet!</b> You have not checked every penguin. Keep going.","bad");else win()};
function pairBtns(){$("swap").disabled=$("keep").disabled=sel.length!==2}
function pick(h){if(mode==="search")return look(h);if(mode==="guided")return gpick(h);if(mode!=="manual")return;var i=sel.indexOf(h);if(i>-1)sel.splice(i,1);else if(!sel.length)sel=[h];else if(Math.abs(order.indexOf(h)-order.indexOf(sel[0]))===1)sel=[sel[0],h];else{sel=[h];say("<b>Neighbours only.</b> Bubble Sort compares penguins that stand next to each other.","bad")}
render();pairBtns();if(sel.length===2)say("<b>Is the left penguin taller than the right one?</b> If it is, swap them. If not, keep them.")}
function pr(){var a=order.indexOf(sel[0]),b=order.indexOf(sel[1]);return a<b?[a,b]:[b,a]}
function wrong(m){sel.forEach(function(h){var e=els[h];e.classList.remove("shake");e.classList.add("shake")});say(m,"bad")}
$("swap").onclick=function(){var p=pr(),i=p[0],j=p[1];if(order[i]<order[j]){wrong("<b>Not this time.</b> The shorter penguin is already on the left. Keep them.");return}
var t=order[i];order[i]=order[j];order[j]=t;swaps++;sel=[];render();pairBtns();say("<b>Swapped.</b> Now compare another pair.","ok");if(sorted(order))win()};
$("keep").onclick=function(){var p=pr();if(order[p[0]]>order[p[1]]){wrong("<b>Look again.</b> The taller penguin is on the left, so they need to swap.");return}sel=[];render();pairBtns();say("<b>Good call.</b> That pair is fine. Compare another pair.","ok")};
function win(){mode="none";ctl("none");var j=0;IDS.forEach(function(h){P[h].lb.visible=true;P[h].good=1;P[h].hi=order.indexOf(h);P[h].hp=.0001});DONE[L.id]=1;save();PSA_API.emit("mission_completed",{id:L.id});
var last=li+1>=LV.length||!isOpen(li+1);say("<b>Mission complete!</b>","ok");
setTimeout(function(){modal("Mission complete!","Well done, engineer! Techniques you used:<br>"+badges(L.tech)+(L.kind==="sort"?"<br>You needed "+swaps+" swaps.":""),last?[["Back to station","go",function(){show("hub");renderMap()}]]:[["Next mission","go",function(){openLevel(li+1)}],["Station","",function(){show("hub");renderMap()}]])},1100)}
function plan(a){var q=[],sw=1;while(sw){sw=0;for(var i=0;i<a.length-1;i++){q.push({c:i,l:0});q.push({d:i,l:1});if(a[i]>a[i+1]){q.push({s:i,l:2});var t=a[i];a[i]=a[i+1];a[i+1]=t;sw=1}}q.push({p:1,l:3,sw:sw})}return q}
function tick(){mark();if(!queue.length){playing=0;line(-1);IDS.forEach(function(h){P[h].good=1;P[h].hi=order.indexOf(h);P[h].hp=.0001});say("<b>Done!</b> A whole pass with no swaps means every penguin is in the right place.","ok");if(onEnd){var f=onEnd;onEnd=null;f()}return}
var s=queue.shift();line(s.l);
if(s.c!==undefined){P[work[s.c]].cmp=1;P[work[s.c+1]].cmp=1;say("<b>Compare</b> penguin "+work[s.c]+" and penguin "+work[s.c+1]+".")}
else if(s.d!==undefined){P[work[s.d]].cmp=1;P[work[s.d+1]].cmp=1;say(work[s.d]>work[s.d+1]?"<b>"+work[s.d]+" is taller than "+work[s.d+1]+".</b> They are the wrong way round.":"<b>"+work[s.d]+" is shorter than "+work[s.d+1]+".</b> They stay where they are.")}
else if(s.s!==undefined){var i=s.s,t=work[i];work[i]=work[i+1];work[i+1]=t;order=work.slice();P[work[i]].cmp=1;P[work[i+1]].cmp=1;say("<b>Swap!</b> The taller penguin moves right.","ok");render()}
else say(s.sw?"<b>End of the line.</b> Something swapped, so go along again.":"<b>End of the line.</b> Nothing swapped this time.");
if(playing)timer=setTimeout(tick,spd)}

function gen(alg,arr){var a=arr.slice(),S=[],n=a.length;function sw(i,j){var t=a[i];a[i]=a[j];a[j]=t}function rg(l,h){return a.slice(l,h+1)}
if(alg==="sel"){for(var i=0;i<n-1;i++){var m=i;for(var j=i+1;j<n;j++)if(a[j]<a[m])m=j;
S.push({t:"sel",say:"Look at the penguins that are not sorted yet. Which one is the <b>shortest</b>? Tap it.",hi:rg(i,n-1),ask:a[m],hint:"Look for the shortest penguin in the lit-up group."});
if(m!==i){S.push({t:"place",say:"Swap it into spot "+(i+1)+" at the front.",hi:[a[m],a[i]],sw:[i,m]});sw(i,m)}else S.push({t:"place",say:"It is already in spot "+(i+1)+".",hi:[a[i]]})}}
if(alg==="ins"){for(var i=1;i<n;i++){S.push({t:"ins",say:"Next penguin for the sorted queue on the left: number "+a[i]+".",hi:[a[i]]});var j=i;
while(j>0&&a[j-1]>a[j]){S.push({t:"ins",say:"Penguin "+a[j]+" is shorter than "+a[j-1]+" on its left. Tap "+a[j]+" to slide it left.",hi:[a[j],a[j-1]],ask:a[j],hint:"Tap the shorter penguin, number "+a[j]+".",sw:[j-1,j]});sw(j-1,j);j--}
S.push({t:"ins",say:"Penguin "+a[j]+" fits here. The queue on the left is sorted.",hi:[a[j]]})}}
if(alg==="mrg"){(function ms(lo,hi){if(lo>=hi)return;var mid=Math.floor((lo+hi)/2);S.push({t:"split",say:"Split this group into two smaller groups.",hi:rg(lo,hi)});ms(lo,mid);ms(mid+1,hi);
var k=lo,q=mid+1,md=mid;S.push({t:"mrg",say:"Merge the two sorted groups. Always take the shorter front penguin.",hi:rg(lo,hi)});
while(k<=md&&q<=hi){var x=a[k],y=a[q];if(x<y){S.push({t:"mrg",say:"Front penguins: "+x+" (left group) and "+y+" (right group). Tap the shorter one.",hi:[x,y],ask:x,hint:"The shorter front penguin is "+x+"."});k++}
else{S.push({t:"mrg",say:"Front penguins: "+x+" (left group) and "+y+" (right group). Tap the shorter one.",hi:[x,y],ask:y,hint:"The shorter front penguin is "+y+".",mv:[q,k]});var z=a.splice(q,1)[0];a.splice(k,0,z);k++;q++;md++}}})(0,n-1)}
if(alg==="qck"){(function qs(lo,hi){if(lo>=hi)return;var p=a[hi],i=lo;S.push({t:"piv",say:"Pick the last penguin, number "+p+", as the <b>pivot</b>.",hi:[p]});
for(var j=lo;j<hi;j++){if(a[j]<p){S.push({t:"part",say:"Penguin "+a[j]+" is shorter than the pivot ("+p+"). Tap it to send it to the left group.",hi:[a[j],p],ask:a[j],hint:"Tap "+a[j]+": it is shorter than the pivot "+p+".",sw:[i,j]});sw(i,j);i++}else S.push({t:"part",say:"Penguin "+a[j]+" is taller than the pivot ("+p+"), so it stays on the right.",hi:[a[j],p]})}
S.push({t:"part",say:"Put the pivot between the two groups.",hi:[p],sw:[i,hi]});sw(i,hi);qs(lo,i-1);qs(i+1,hi)})(0,n-1)}
return S}
function gapply(s){if(s.sw){var i=s.sw[0],j=s.sw[1],t=order[i];order[i]=order[j];order[j]=t}if(s.mv){var x=order.splice(s.mv[0],1)[0];order.splice(s.mv[1],0,x)}render()}
function gnext(){if(mode!=="demo"&&mode!=="guided")return;mark();if(gi>=GS.length)return gend();var s=GS[gi];(s.hi||[]).forEach(function(h){if(P[h])P[h].cmp=1});
say((s.t?"<span class='badge'>"+TECH[s.t][0]+"</span> ":"")+s.say);if(gint&&s.ask!==undefined)return;gapply(s);gi++;timer=setTimeout(gnext,spd)}
function gpick(h){var s=GS[gi];if(!s||s.ask===undefined)return;if(h===s.ask){gapply(s);gi++;mode="none";P[h].cmp=1;timer=setTimeout(function(){mode="guided";gnext()},650)}
else{var e=els[h];e.classList.remove("shake");e.classList.add("shake");say("<b>Not that one.</b> "+s.hint,"bad")}}
function gend(){mark();IDS.forEach(function(h){P[h].good=1;P[h].hi=order.indexOf(h);P[h].hp=.0001});if(gint)win();else{say("<b>Done!</b> Every penguin is in the right place.","ok");fin()}}
// world
