/* Boot: wires the workshop, full-screen toggle and the render loop. */
wsWire();refreshAdm();requestAnimationFrame(loop);
(function(){var fs=document.documentElement,can=document.fullscreenEnabled||document.webkitFullscreenEnabled;if(!can)return;
var b=document.createElement("button");b.className="btn fsb";b.id="fsbtn";b.setAttribute("aria-label","Toggle full screen");document.body.appendChild(b);
function on(){return document.fullscreenElement||document.webkitFullscreenElement}
function label(){b.textContent=on()?"Exit full screen":"Full screen"}
b.onclick=function(){if(on()){(document.exitFullscreen||document.webkitExitFullscreen).call(document)}else{(fs.requestFullscreen||fs.webkitRequestFullscreen).call(fs)}};
function changed(){label();setTimeout(function(){if(typeof fitW==="function")fitW();if(typeof fit==="function")fit();if(typeof WSB!=="undefined"&&WSB)Blockly.svgResize(WSB)},120)}
document.addEventListener("fullscreenchange",changed);document.addEventListener("webkitfullscreenchange",changed);label()})();
