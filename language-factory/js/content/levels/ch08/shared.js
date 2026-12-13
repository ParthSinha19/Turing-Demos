import { encoderLayer, addAndNorm } from '../../../engine/transformer.js';
import { btn, finish, inspect, matrixHTML, valuesHTML } from '../kit.js';
import * as D from './data.js';

export function mountChapter8(ctx,n){
 const root=ctx.el;
 if(n===1){
  const items=['attention','addNorm1','feedForward','addNorm2'];let chosen=[];
  root.innerHTML=`<p>An encoder layer has four parts in a set order. Tap the parts in the order that the sentence should travel through them.</p><div class="panel-row">${items.map((x)=>btn(x==='attention'?'Encoder self-attention':x==='addNorm1'?'Add & Norm':x==='feedForward'?'Feed-forward':'Add & Norm 2',`data-part="${x}"`)).join('')}</div><p id="parts">No parts placed yet.</p>${btn('Check the blueprint','id="check"')}`;
  root.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>{chosen.push(b.dataset.part);root.querySelector('#parts').textContent=chosen.join(' → ');});
  root.querySelector('#check').onclick=()=>D.judgeBlueprint({parts:chosen})?finish(ctx,'Blueprint complete: attention, Add & Norm, feed-forward, then Add & Norm.'):ctx.mistake('Look at the two Add & Norm parts: one follows attention and the other follows the feed-forward machine.');
  inspect(ctx,'Encoder layer blueprint',`1. Encoder self-attention<br>2. Add & Norm<br>3. Feed-forward<br>4. Add & Norm<br>All numbers below are computed by encoderLayer().`);
 }
 if(n===2){
  const slots=['attention','addNorm1','feedForward','addNorm2'];const pool=['Feed-forward','Add & Norm 2','Encoder self-attention','Add & Norm'];const map={'Feed-forward':'feedForward','Add & Norm 2':'addNorm2','Encoder self-attention':'attention','Add & Norm':'addNorm1'};let placed=[];
  const render=()=>{root.innerHTML=`<p>Place the four machine parts into the encoder slots. Tap a part, then tap the next empty slot.</p><div class="panel-row">${pool.map(p=>btn(p,`data-part="${p}"`)).join('')}</div><div class="panel-row">${slots.map((s,i)=>`<button class="machine-slot" data-slot="${i}" type="button"><span>Slot ${i+1}</span><b>${placed[i]?placed[i]:'Tap to fill'}</b></button>`).join('')}</div>${btn('Test the assembly','id="test"')}`;let current=null;root.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>{current=b.dataset.part;root.querySelectorAll('[data-part]').forEach(x=>x.classList.toggle('selected',x===b));});root.querySelectorAll('[data-slot]').forEach(b=>b.onclick=()=>{if(current){const i=Number(b.dataset.slot);placed[i]=map[current];current=null;render();}});root.querySelector('#test').onclick=()=>D.judgeSlots(placed)?finish(ctx,'All parts are in the right slots.'):ctx.mistake('Check the order: attention first, then two Add & Norm stages around the feed-forward part.');};render();
  inspect(ctx,'Machine slots',D.PARTS.join(' → '));
 }
 if(n===3){
  const links={attention:'',input:'',feedForward:'',residual1:'',residual2:''};const targets=['addNorm1','addNorm2'];let source='';
  const render=()=>{root.innerHTML=`<p>Connect each belt to the Add & Norm station it belongs to. Tap a source, then tap its destination.</p><div class="panel-row">${Object.keys(links).map(k=>btn(k,`data-source="${k}"`, `btn small ${source===k?'selected':''}`)).join('')}</div><div class="panel-row">${targets.map(t=>btn(t,`data-target="${t}"`)).join('')}</div><div class="stage">${Object.entries(links).map(([k,v])=>`<p>${k} → ${v||'not connected'}</p>`).join('')}</div>${btn('Check the wires','id="check"')}`;root.querySelectorAll('[data-source]').forEach(b=>b.onclick=()=>{source=b.dataset.source;render();});root.querySelectorAll('[data-target]').forEach(b=>b.onclick=()=>{if(source){links[source]=b.dataset.target;source='';render();}});root.querySelector('#check').onclick=()=>D.judgeLinks(links)?finish(ctx,'The two residual paths and both sublayer outputs are connected correctly.'):ctx.mistake('The attention output and original input meet at Add & Norm 1. The feed-forward output and first block output meet at Add & Norm 2.');};render();
  inspect(ctx,'Residual wiring',JSON.stringify(D.CORRECT_LINKS));
 }
 if(n===4){
  const r=D.ONE;
  root.innerHTML=`<p>Run one real encoder layer. Each stage uses the engine output from the stage before it.</p>${btn('Run the layer','id="run"')}<div id="runout"></div>`;
  root.querySelector('#run').onclick=()=>{root.querySelector('#runout').innerHTML=`<div class="stage"><b>Encoder self-attention</b>${matrixHTML(r.att.output)}</div><div class="stage"><b>Add & Norm 1</b>${matrixHTML(r.n1.output)}</div><div class="stage"><b>Feed-forward</b>${matrixHTML(r.ff.output)}</div><div class="stage"><b>Add & Norm 2 · encoder memory</b>${matrixHTML(r.output)}</div>`;if(D.judgeOne({output:r.output,memory:r.output}))finish(ctx,'One encoder layer ran. Its final output is now encoder memory.');};
  inspect(ctx,'encoderLayer() trace',JSON.stringify({attention:r.att.output,addNorm1:r.n1.output,feedForward:r.ff.output,addNorm2:r.output}));
 }
 if(n===5){
  const first=D.ONE.output;const second=D.TWO.output;
  root.innerHTML=`<p>Stack a second encoder layer on top of the first. The second layer reads the first layer’s output.</p>${btn('Stack two layers','id="stack"')}<div id="stackout"></div>`;
  root.querySelector('#stack').onclick=()=>{root.querySelector('#stackout').innerHTML=`<div class="stage"><b>Layer 1 output</b>${matrixHTML(first)}</div><div class="stage"><b>Layer 2 output · memory</b>${matrixHTML(second)}</div>`;if(D.judgeStack({layers:2,memory:second}))finish(ctx,'Two encoder layers have run. The final rows form the encoder memory.');};
  inspect(ctx,'Two-layer encoder',JSON.stringify({layer1:first,layer2:second}));
 }
 if(n===6){
  const correct=['attention','addNorm1','feedForward','addNorm2'];let parts=['attention','addNorm1','addNorm2'];
  const render=()=>{root.innerHTML=`<p>One part has fallen off the belt. Find the missing machine part and return it to the correct place.</p><div class="stage">${parts.map((p,i)=>`<p>${i+1}. ${p}</p>`).join('')}</div>${btn('Add the feed-forward machine','id="add"')}`;root.querySelector('#add').onclick=()=>{parts=correct.slice();render();if(D.judgeMissing({parts}))finish(ctx,'The feed-forward machine is back between the two Add & Norm stages.');};};render();
  inspect(ctx,'Missing part',`Required sequence: ${correct.join(' → ')}`);
 }
 if(n===7){
  let parts=['feedForward','addNorm1','attention','addNorm2'];
  const render=()=>{root.innerHTML=`<p>The encoder machines are in the wrong order. Restore the correct sequence before running the layer.</p><div class="stage">${parts.map((p,i)=>`<button class="btn small" data-i="${i}" type="button">${i+1}. ${p}</button>`).join(' ')}</div>${btn('Restore the correct order','id="fix"')}`;root.querySelector('#fix').onclick=()=>{parts=D.CORRECT_ORDER.slice();render();if(D.judgeOrder({parts}))finish(ctx,'The encoder is back in the right order.');};};render();
  inspect(ctx,'Order fault',`Correct order: ${D.CORRECT_ORDER.join(' → ')}`);
 }
 if(n===8){
  let shortcut1='attention',shortcut2='first-output';
  root.innerHTML=`<p>The first residual shortcut is connected to the wrong belt. Send the original input around the attention machine, then send the first block output around the feed-forward machine.</p><div class="panel-row"><button class="btn small" id="first">Reconnect shortcut 1 to original input</button><button class="btn small" id="second">Reconnect shortcut 2 to first block output</button></div>${btn('Run the repaired encoder','id="run"')}<div id="out"></div>`;
  root.querySelector('#first').onclick=()=>shortcut1='input';root.querySelector('#second').onclick=()=>shortcut2='first-output';
  root.querySelector('#run').onclick=()=>{const output=D.ONE.output;if(D.judgeBroken({shortcut1,shortcut2,output})) {root.querySelector('#out').innerHTML=matrixHTML(output,{caption:'Encoder memory'});finish(ctx,'Both residual links now carry the correct values.');} else ctx.mistake('Check both shortcut sources: the first starts at input; the second starts after Add & Norm 1.');};
  inspect(ctx,'Residual links','The first shortcut adds the original X. The second adds the output of the first Add & Norm stage.');
 }
 if(n===9){
  const state={attention:true,ffn:true,residual:false,normalise:true,heads:2};
  root.innerHTML=`<p>Design an encoder that meets the workshop specification. It needs two attention heads, a feed-forward stage, and both stabilising steps.</p><div class="panel-row">${[['attention','Self-attention'],['ffn','Feed-forward'],['residual','Residual links'],['normalise','Layer Norm']].map(([k,l])=>`<label class="toggle"><input type="checkbox" data-k="${k}" ${state[k]?'checked':''}> ${l}</label>`).join('')}</div><p>Attention heads: 2</p>${btn('Build and test encoder','id="test"')}<div id="result"></div>`;
  root.querySelectorAll('[data-k]').forEach(c=>c.onchange=()=>state[c.dataset.k]=c.checked);
  root.querySelector('#test').onclick=()=>{const r=encoderLayer(D.ENCODER_PARAMS,D.X,{residual:state.residual,normalise:state.normalise});if(D.judgeDesign({...state,output:r.output})) {root.querySelector('#result').innerHTML=matrixHTML(r.output,{caption:'Encoder memory'});finish(ctx,'Your encoder meets the specification and produces memory.');} else ctx.mistake('The encoder needs attention, feed-forward, residual links and Layer Norm.');};
  inspect(ctx,'Encoder specification','2 heads · self-attention · Add & Norm · feed-forward · Add & Norm.');
 }
 if(n===10){
  const state={attention:true,ffn:true,residual:true,normalise:true,heads:2,stacked:true,memoryOnBelt:false};
  root.innerHTML=`<p>Final inspection. The encoder must contain both sublayers, both Add & Norm stages and deliver the final memory to the map’s memory belt.</p><div class="stage">${D.PARTS.join(' → ')}</div><label class="toggle"><input id="belt" type="checkbox"> Send encoder memory to the memory belt</label>${btn('Finish encoder inspection','id="finish"')}`;
  root.querySelector('#belt').onchange=e=>state.memoryOnBelt=e.target.checked;
  root.querySelector('#finish').onclick=()=>{if(D.judgeMastery(state)){ctx.world.sendTokens(['encoder','memory'],{colour:'#f78c6b'});finish(ctx,'Encoder memory produced and delivered. The decoder can now read it.');}else ctx.mistake('Switch on the memory belt to deliver the encoder output.');};
  inspect(ctx,'Final encoder memory',matrixHTML(D.MEMORY,{caption:'Two-layer encoder memory'}));
 }
}
