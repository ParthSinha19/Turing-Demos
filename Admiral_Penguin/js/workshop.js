/* Blockly programming workshop: custom blocks, step-by-step interpreter, UI.
   Depends on globals from the game (order, P, IDS, render, mark, say, setup, win, L ...). */
var WSB=null,RUN={gen:null,play:0,timer:0,steps:0,iter:0,res:null,end:0,hints:0,runs:0,dirty:0,cur:null},START=[],STARTIDS=[],FLAT=0,TARG=0,MID=0,PV=0,VARS={},SCOPES=[],DEFS={},WSPD=450;
function PErr(m,b){var e=new Error(m);e.blk=b||RUN.cur;return e}
(function(){if(typeof Blockly==="undefined")return;var S=function(n){return{type:"input_value",name:n,check:"Number"}};
Blockly.defineBlocksWithJsonArray([
{type:"psa_count",message0:"number of penguins",output:"Number",colour:205,tooltip:"How many penguins stand in the line."},
{type:"psa_target",message0:"the penguin I am looking for",output:"Number",colour:205,tooltip:"The number written on the missing penguin."},
{type:"psa_mid",message0:"last spot of the left group",output:"Number",colour:205,tooltip:"The left sorted group ends at this spot."},
{type:"psa_height",message0:"height of penguin at spot %1",args0:[S("SPOT")],output:"Number",colour:205,tooltip:"Spot 1 is the penguin on the far left."},
{type:"psa_look",message0:"look at number on penguin at spot %1",args0:[S("SPOT")],output:"Number",colour:205,tooltip:"The detective robot reads the number on that penguin."},
{type:"psa_swap",message0:"swap penguins at spots %1 and %2",args0:[S("A"),S("B")],previousStatement:null,nextStatement:null,colour:20,tooltip:"Two penguins trade places."},
{type:"psa_move",message0:"move penguin from spot %1 to spot %2",args0:[S("FROM"),S("TO")],previousStatement:null,nextStatement:null,colour:20,tooltip:"The penguin slides to the new spot. Others shuffle along."},
{type:"psa_found",message0:"say: found it at spot %1",args0:[S("SPOT")],previousStatement:null,nextStatement:null,colour:140,tooltip:"Report where the penguin is."},
{type:"psa_notfound",message0:"say: it is not here",previousStatement:null,nextStatement:null,colour:0,tooltip:"Report that the penguin is missing."}])})();
/* ---------- machine adapter (the only part that touches the 3D scene) ---------- */
function chk(i,b){if(i!==Math.floor(i)||i<1||i>order.length)throw PErr("There is no spot "+i+". Spots go from 1 to "+order.length+".",b)}
var W={count:function(){return order.length},target:function(){return TARG},mid:function(){return MID},
height:function(i,b){chk(i,b);mark();P[order[i-1]].cmp=1;return order[i-1]},
look:function(i,b){chk(i,b);mark();var h=order[i-1];P[h].lb.visible=true;P[h].cmp=1;return h},
swap:function(i,j,b){chk(i,b);chk(j,b);mark();var a=order[i-1],c=order[j-1];P[a].cmp=P[c].cmp=1;order[i-1]=c;order[j-1]=a;render()},
move:function(f,t,b){chk(f,b);chk(t,b);mark();var h=order.splice(f-1,1)[0];order.splice(t-1,0,h);P[h].cmp=1;render()},
found:function(s){RUN.res={f:s}},notfound:function(){RUN.res={nf:1}}};
/* ---------- interpreter: walks the block tree, yields each block so the UI can highlight it ---------- */
function vget(n,b){var t=SCOPES[SCOPES.length-1];if(t&&n in t)return t[n];if(n in VARS)return VARS[n];throw PErr('The variable "'+n+'" has no value yet. Use a "set" block first.',b)}
function vset(n,v){var t=SCOPES[SCOPES.length-1];if(t)t[n]=v;else VARS[n]=v}/* inside a function every non-global assignment is local to that call, so recursion is safe */
function vname(b){return b.getField("VAR").getText()}
function* ev(b){if(!b)throw PErr("A block has an empty socket. Fill every socket.");
switch(b.type){
case"math_number":return Number(b.getFieldValue("NUM"));
case"logic_boolean":return b.getFieldValue("BOOL")==="TRUE";
case"math_arithmetic":{var x=yield* ev(b.getInputTargetBlock("A")),y=yield* ev(b.getInputTargetBlock("B")),o=b.getFieldValue("OP");return o==="ADD"?x+y:o==="MINUS"?x-y:o==="MULTIPLY"?x*y:o==="DIVIDE"?x/y:Math.pow(x,y)}
case"math_round":{var v=yield* ev(b.getInputTargetBlock("NUM")),r=b.getFieldValue("OP");return r==="ROUNDDOWN"?Math.floor(v):r==="ROUNDUP"?Math.ceil(v):Math.round(v)}
case"logic_compare":{var p=yield* ev(b.getInputTargetBlock("A")),q=yield* ev(b.getInputTargetBlock("B")),c=b.getFieldValue("OP");return c==="EQ"?p===q:c==="NEQ"?p!==q:c==="LT"?p<q:c==="LTE"?p<=q:c==="GT"?p>q:p>=q}
case"logic_operation":{var a1=yield* ev(b.getInputTargetBlock("A"));if(b.getFieldValue("OP")==="AND")return a1?!!(yield* ev(b.getInputTargetBlock("B"))):false;return a1?true:!!(yield* ev(b.getInputTargetBlock("B")))}
case"logic_negate":return !(yield* ev(b.getInputTargetBlock("BOOL")));
case"variables_get":return vget(vname(b),b);
case"psa_count":return W.count();case"psa_target":return W.target();case"psa_mid":return W.mid();
case"psa_height":case"psa_look":{var i=yield* ev(b.getInputTargetBlock("SPOT"));yield b;return b.type==="psa_look"?W.look(i,b):W.height(i,b)}
default:throw PErr("This block cannot be used here: "+b.type,b)}}
function* exs(b){while(b&&!RUN.end){yield* ex(b);b=b.getNextBlock()}}
function* ex(b){RUN.cur=b;
switch(b.type){
case"variables_set":{var v=yield* ev(b.getInputTargetBlock("VALUE"));yield b;vset(vname(b),v);return}
case"controls_if":{var k=0;while(b.getInput("IF"+k)){var c=yield* ev(b.getInputTargetBlock("IF"+k));yield b;if(c){yield* exs(b.getInputTargetBlock("DO"+k));return}k++}if(b.getInput("ELSE"))yield* exs(b.getInputTargetBlock("ELSE"));return}
case"controls_repeat_ext":{var n=yield* ev(b.getInputTargetBlock("TIMES"));for(var q=0;q<n&&!RUN.end;q++){RUN.iter++;yield b;yield* exs(b.getInputTargetBlock("DO"))}return}
case"controls_whileUntil":{var un=b.getFieldValue("MODE")==="UNTIL";while(!RUN.end){var c2=yield* ev(b.getInputTargetBlock("BOOL"));if(un?c2:!c2)break;RUN.iter++;yield b;yield* exs(b.getInputTargetBlock("DO"))}return}
case"controls_for":{var nm=vname(b),f=yield* ev(b.getInputTargetBlock("FROM")),t=yield* ev(b.getInputTargetBlock("TO")),st=yield* ev(b.getInputTargetBlock("BY"));if(!st)throw PErr("The step of a count loop cannot be 0.",b);
for(var i=f;(st>0?i<=t:i>=t)&&!RUN.end;i+=st){vset(nm,i);RUN.iter++;yield b;yield* exs(b.getInputTargetBlock("DO"))}return}
case"psa_swap":{var a=yield* ev(b.getInputTargetBlock("A")),c3=yield* ev(b.getInputTargetBlock("B"));yield b;W.swap(a,c3,b);return}
case"psa_move":{var f2=yield* ev(b.getInputTargetBlock("FROM")),t2=yield* ev(b.getInputTargetBlock("TO"));yield b;W.move(f2,t2,b);return}
case"psa_found":{var s=yield* ev(b.getInputTargetBlock("SPOT"));yield b;W.found(s);RUN.end=1;return}
case"psa_notfound":{yield b;W.notfound();RUN.end=1;return}
case"procedures_callnoreturn":{var pn=b.getFieldValue("NAME"),d=DEFS[pn];if(!d)throw PErr('The function "'+pn+'" has no definition block.',b);
var names=d.getProcedureDef()[1],sc={};for(var z=0;z<names.length;z++)sc[names[z]]=yield* ev(b.getInputTargetBlock("ARG"+z));
if(SCOPES.length>60)throw PErr("Your function calls itself too many times. Does it have a stopping rule?",b);yield b;SCOPES.push(sc);yield* exs(d.getInputTargetBlock("STACK"));SCOPES.pop();return}
default:throw PErr("This block cannot be used here: "+b.type,b)}}
/* ---------- toolbox ---------- */
function num(n){return{shadow:{type:"math_number",fields:{NUM:n}}}}
function tbx(t){var C=[],K=function(type,x){var o={kind:"block",type:type};if(x)for(var k in x)o[k]=x[k];return o};
C.push({kind:"category",name:"Penguins",colour:"205",contents:t.pen.map(function(x){return K(x,{inputs:x==="psa_swap"?{A:num(1),B:num(2)}:x==="psa_move"?{FROM:num(1),TO:num(2)}:x==="psa_height"||x==="psa_look"||x==="psa_found"?{SPOT:num(1)}:undefined})})});
if(t.loops){var l=[];if(t.loops.indexOf("times")>-1)l.push(K("controls_repeat_ext",{inputs:{TIMES:num(4)}}));if(t.loops.indexOf("for")>-1)l.push(K("controls_for",{fields:{VAR:{name:"i"}},inputs:{FROM:num(1),TO:num(5),BY:num(1)}}));if(t.loops.indexOf("while")>-1)l.push(K("controls_whileUntil"));C.push({kind:"category",name:"Repeat",colour:"120",contents:l})}
if(t.logic){var g=[];if(t.logic.indexOf("if")>-1){g.push(K("controls_if"));g.push(K("controls_if",{extraState:{hasElse:true}}))}if(t.logic.indexOf("cmp")>-1)g.push(K("logic_compare"));if(t.logic.indexOf("and")>-1){g.push(K("logic_operation"));g.push(K("logic_negate"));g.push(K("logic_boolean"))}C.push({kind:"category",name:"Decide",colour:"210",contents:g})}
if(t.math){var m=[];m.push(K("math_number"));if(t.math.indexOf("arith")>-1){m.push(K("math_arithmetic",{inputs:{A:num(1),B:num(1)}}));m.push(K("math_round",{inputs:{NUM:num(3.5)}}))}C.push({kind:"category",name:"Numbers",colour:"230",contents:m})}
if(t.vars)C.push({kind:"category",name:"Variables",colour:"330",custom:"VARIABLE"});
if(t.fn)C.push({kind:"category",name:"Functions",colour:"290",custom:"PROCEDURE"});
return{kind:"categoryToolbox",contents:C}}
/* ---------- colony set-up and validation ---------- */
function progInit(){var n=L.n,ids=[],ord,fl=0,k;
if(L.init==="search"){var all=shuf([1,2,3,4,5,6,7].concat([]));ids=all.slice(0,n);ord=shuf(ids);fl=1;
if(L.absentOK&&Math.random()<.4){TARG=all[n]}else TARG=ids[Math.floor(Math.random()*n)]}
else{for(k=1;k<=n;k++)ids.push(k);
if(L.init==="merge"){do{var sh=shuf(ids),h=Math.floor(n/2),A=sh.slice(0,h).sort(function(a,b){return a-b}),B=sh.slice(h).sort(function(a,b){return a-b});ord=A.concat(B);MID=h}while(sorted(ord))}
else ord=shuf(ids);PV=ord[ord.length-1]}
STARTIDS=ids.slice();START=ord.slice();FLAT=fl}
function progCheck(){var r=RUN.res;
if(L.init==="search"){if(!r)return"Your program stopped without saying <b>found</b> or <b>not here</b>.";
if(r.f)return order[r.f-1]===TARG?"":"You said spot "+r.f+", but that penguin is number "+order[r.f-1]+", not "+TARG+".";
return order.indexOf(TARG)<0?"":"You said it is not here, but it IS in the colony. Check every penguin before giving up."}
if(L.init==="part"){var p=order.indexOf(PV);for(var i=0;i<order.length;i++){if(i<p&&order[i]>PV)return"Penguin "+order[i]+" is taller than the pivot but stands on its left.";if(i>p&&order[i]<PV)return"Penguin "+order[i]+" is shorter than the pivot but stands on its right."}return""}
return sorted(order)?"":"The penguins are not in order yet. Look at what your program did and try again."}
/* ---------- run control ---------- */
function progStop(){RUN.play=0;clearTimeout(RUN.timer);RUN.gen=null;if(WSB){try{WSB.highlightBlock(null)}catch(e){}}if($("wrun"))$("wrun").textContent="Run"}
function wsReset(){progStop();RUN.res=null;RUN.end=0;RUN.steps=0;RUN.iter=0;RUN.dirty=0;VARS={};SCOPES=[];setup(STARTIDS.slice(),START.slice(),FLAT);wvars();wmp()}
function wbegin(){DEFS={};var main=null;WSB.getTopBlocks(true).forEach(function(t){if(t.type==="procedures_defnoreturn")DEFS[t.getFieldValue("NAME")]=t;else if(!main)main=t});
if(!main){say("<b>The workspace is empty.</b> Drag blocks from the toolbox into it.","bad");return 0}
if(RUN.dirty)wsReset();RUN.end=0;RUN.res=null;RUN.steps=0;RUN.iter=0;VARS={};SCOPES=[];RUN.gen=ex_start(main);RUN.dirty=1;RUN.runs++;wmp();PSA_API.emit("program_run",{id:L.id,blocks:WSB.getAllBlocks(false).length});return 1}
function ex_start(b){return exs(b)}
function wrun(){if(RUN.play){RUN.play=0;clearTimeout(RUN.timer);$("wrun").textContent="Resume";return}if(!RUN.gen&&!wbegin())return;RUN.play=1;$("wrun").textContent="Pause";wloop2()}
function wloop2(){if(!RUN.play)return;wtick();if(RUN.play&&RUN.gen)RUN.timer=setTimeout(wloop2,WSPD)}
function wstep(){RUN.play=0;clearTimeout(RUN.timer);$("wrun").textContent="Resume";if(!RUN.gen&&!wbegin())return;wtick()}
function wtick(){var r;try{r=RUN.gen.next()}catch(e){return werr(e)}
if(r.done)return wfinish();if(++RUN.steps>6000)return werr(new Error("Your program ran for a very long time. Is a loop never stopping?"));
try{WSB.highlightBlock(r.value.id)}catch(e){}wvars()}
function werr(e){var b=e.blk;progStop();PSA_API.emit("program_error",{id:L.id,message:e.message});say("<b>Oops!</b> "+e.message+" Press <b>Reset</b> and fix it.","bad");if(b&&b.select){try{b.select()}catch(x){}}}
function wfinish(){progStop();var m=progCheck();PSA_API.emit("program_result",{id:L.id,ok:!m,steps:RUN.steps,loops:RUN.iter});
if(!m){say("<b>Your program works!</b>","ok");win()}else say("<b>Not quite.</b> "+m+" Press <b>Reset</b> to try again.","bad")}
function wvars(){var o=[],k,t=SCOPES[SCOPES.length-1];for(k in VARS)o.push(k+" = "+VARS[k]);if(t)for(k in t)o.push(k+" = "+t[k]+" (function)");
if($("wvars"))$("wvars").innerHTML="<b>Variables:</b> "+(o.join(" · ")||"none yet")+"<br><b>Blocks run:</b> "+RUN.steps+" · <b>Loop rounds:</b> "+RUN.iter}
function wmp(){if(!$("wmp")||!L)return;var extra=L.init==="merge"?"<br><b>Left group:</b> spots 1 to "+MID+". <b>Right group:</b> spots "+(MID+1)+" to "+L.n+".":L.init==="search"?"<br><b>Looking for:</b> penguin number "+TARG+".":"";
$("wmp").innerHTML=(L.lvl==="c"?"<span class='c-badge'>Optional challenge</span> ":L.start?"<span class='c-badge'>Starter blocks are already on the workspace</span> ":"")+"<br><b>Goal:</b> "+L.goal+extra+"<br><b>You will learn:</b> "+L.obj+"<br><b>Runs:</b> "+RUN.runs+" · <b>Hints used:</b> "+RUN.hints+" of "+L.hints.length}
function wsLoad(){var tb=tbx(L.tb);if(!WSB){WSB=Blockly.inject("blk",{toolbox:tb,renderer:"zelos",trashcan:true,zoom:{controls:true,startScale:.85},grid:{spacing:24,length:3,colour:"#cfe0e9",snap:true},move:{scrollbars:true,drag:true,wheel:true}});window.addEventListener("resize",function(){Blockly.svgResize(WSB)})}
else WSB.updateToolbox(tb);WSB.clear();(L.vars||[]).forEach(function(v){WSB.getVariableMap().createVariable(v)});if(L.start)Blockly.serialization.workspaces.load({blocks:{languageVersion:0,blocks:L.start}},WSB);Blockly.svgResize(WSB);WSB.scrollCenter()}
function startProg(){halt();steps();line(-1);mode="prog";ctl("prog");RUN.hints=0;RUN.hsel=-1;RUN.runs=0;RUN.dirty=0;VARS={};SCOPES=[];progInit();setup(STARTIDS.slice(),START.slice(),FLAT);wsLoad();wmp();wvars();whRender();
say("<b>Your turn to program!</b> Drag blocks together, then press <b>Run</b>. Watch the blocks light up as the machine works.")}
function whRender(){var p=$("whints");if(!p||!L||!L.hints)return;var h="<b>Hints</b> ";
for(var k=0;k<L.hints.length;k++){var u=k<RUN.hints;h+="<button class='hb"+(u&&k===RUN.hsel?" on":"")+"' data-h='"+k+"'"+(u?"":" disabled")+">Hint "+(k+1)+(u?"":" (locked)")+"</button>"}
h+="<div class='hbody' aria-live='polite'>"+(RUN.hsel>=0?L.hints[RUN.hsel]:"Press <b>Unlock hint</b> to get your first hint. Hints you unlock stay here, so you can read any of them again.")+"</div>";p.innerHTML=h;
p.querySelectorAll(".hb").forEach(function(b){b.onclick=function(){RUN.hsel=+b.dataset.h;whRender()}});
if($("whint"))$("whint").textContent=RUN.hints>=L.hints.length?"All hints unlocked":"Unlock hint "+(RUN.hints+1)}
function wsWire(){$("wrun").onclick=wrun;$("wstep").onclick=wstep;$("wreset").onclick=function(){wsReset();say("<b>Reset.</b> The colony is back where it started. Your blocks are still here.")};
var hp=document.createElement("div");hp.className="mpanel";hp.id="whints";$("wmp").after(hp);
$("whint").onclick=function(){if(RUN.hints>=L.hints.length){say("<b>That was the last hint.</b> You can do it! Tap a hint below to read it again.");return}RUN.hints++;RUN.hsel=RUN.hints-1;whRender();wmp()};
Array.prototype.forEach.call(document.querySelectorAll("[data-w]"),function(b){b.onclick=function(){WSPD=+b.dataset.w;Array.prototype.forEach.call(document.querySelectorAll("[data-w]"),function(x){x.className="btn"+(x===b?" on":"")})}})}
