import { addAndNorm } from '../../../engine/transformer.js';
import { add, scale } from '../../../engine/tensor.js';
import { btn, finish, inspect, valuesHTML, matrixHTML, mean, variance } from '../kit.js';
import * as D from './data.js';

export function mountChapter7(ctx,n){
 const root=ctx.el;
 if(n===1){
  const trace=D.VANISHING.trace;
  root.innerHTML=`<p>A message passes through six machines, but each machine keeps only part of it. Watch the numbers get smaller as the message fades.</p>${btn('Run six layers','id="run"')}<div id="trace"></div>`;
  root.querySelector('#run').onclick=()=>{root.querySelector('#trace').innerHTML=trace.map((t,i)=>`<div class="stage"><b>Layer ${i+1}</b>${valuesHTML(t.output[0])}</div>`).join('');ctx.info(`The message magnitude fell from ${D.VANISHING.startMagnitude.toFixed(2)} to ${D.VANISHING.endMagnitude.toFixed(3)}.`);};
  inspect(ctx,'Vanishing message',JSON.stringify(D.VANISHING));
 }
 if(n===2){
  let connected=false;
  const render=()=>{const result=connected?addAndNorm(D.X,D.SOFT,{residual:true,normalise:false}):addAndNorm(D.X,D.SOFT,{residual:false,normalise:false});root.innerHTML=`<p>Add a shortcut belt that carries the original input around the machine and joins it to the new message.</p><div class="panel-row"><div class="stage">Original input ${valuesHTML(D.X[0])}</div><div class="stage">Sublayer result ${valuesHTML(D.SOFT[0])}</div></div>${btn(connected?'Shortcut connected ✓':'Connect shortcut belt', 'id="toggle"')}<div class="stage"><b>Output</b>${valuesHTML(result.output[0])}</div>`;root.querySelector('#toggle').onclick=()=>{connected=true;render();if(D.judgeShortcut({residual:true,output:result.output}))finish(ctx,'The shortcut carries the original information around the sublayer.');};};render();
  inspect(ctx,'Residual connection', 'Add the input back: output = x + sublayer(x). This gives information a direct path through the block.');
 }
 if(n===3){
  let connected=false;const result=add(D.X,D.SOFT);
  root.innerHTML=`<p>Physically join the original token values to the sublayer values. Select the two belts, then complete the addition.</p><div class="panel-row">${btn('Original input','data-wire="input"')}${btn('Sublayer output','data-wire="sub"')}</div><p id="picked">Choose both inputs.</p>${btn('Add the two belts','id="add"')}<div class="stage" id="sum">The result will appear here.</div>`;
  const picks=new Set();root.querySelectorAll('[data-wire]').forEach(b=>b.onclick=()=>{picks.add(b.dataset.wire);root.querySelector('#picked').textContent=[...picks].join(' + ');});
  root.querySelector('#add').onclick=()=>{if(picks.has('input')&&picks.has('sub')){connected=true;root.querySelector('#sum').innerHTML=valuesHTML(result[0]);if(D.judgeAdd({result}))finish(ctx,'Correct: each original value is added to its matching sublayer value.');}else ctx.mistake('The shortcut belt is missing. Select both the original input and the sublayer output.');};
  inspect(ctx,'Element-wise addition', `x = ${JSON.stringify(D.X[0])}<br>sublayer(x) = ${JSON.stringify(D.SOFT[0])}<br>x + sublayer(x) = ${JSON.stringify(result[0])}`);
 }
 if(n===4){
  const out=addAndNorm(D.X,D.SOFT).output[0];const m=mean(out),v=variance(out);
  root.innerHTML=`<p>Layer normalisation tidies a row of values. Run the tidy-up and check that the average is near zero and the variance is near one.</p>${btn('Run Layer Norm','id="norm"')}<div class="stage" id="norm-out">Before: ${valuesHTML(D.ADDED[0])}</div>`;
  root.querySelector('#norm').onclick=()=>{root.querySelector('#norm-out').innerHTML=`<b>After Layer Norm</b>${valuesHTML(out)}<p>Mean: ${m.toFixed(3)} · Variance: ${v.toFixed(3)}</p>`;if(D.judgeNorm({output:out,mean:m,variance:v}))finish(ctx,'The values are now centred and scaled.');};
  inspect(ctx,'Layer normalisation',`Input to norm: ${JSON.stringify(D.ADDED[0])}<br>Output: ${JSON.stringify(out)}<br>Mean = ${m}; variance = ${v}.`);
 }
 if(n===5){
  const order=['add','norm'];let picked=[];
  root.innerHTML=`<p>Both parts matter, and they must run in the right order. Build the block by tapping the steps in sequence.</p><div class="panel-row">${btn('Add the shortcut','data-step="add"')}${btn('Normalise the result','data-step="norm"')}</div><p id="order">No steps placed yet.</p>${btn('Run the block','id="run"')}<div id="out"></div>`;
  root.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{picked.push(b.dataset.step);root.querySelector('#order').textContent=picked.join(' → ');});
  root.querySelector('#run').onclick=()=>{const addFirst=picked[0]==='add'&&picked[1]==='norm';const normSecond=addFirst;const output=addFirst?D.NORMALISED.output:D.ADDED;root.querySelector('#out').innerHTML=matrixHTML(output,{caption:'Block output'});if(D.judgeOrder({addFirst,normSecond,output}))finish(ctx,'Add first, then Norm. The stability block is in the correct order.');else ctx.mistake('The norm step should tidy the result after the original input and sublayer output are added.');};
  inspect(ctx,'Add & Norm sequence',`Correct computation: layerNorm(x + sublayer(x))<br>${JSON.stringify(D.NORMALISED.output)}`);
 }
 if(n===6){
  let layers=6,residual=false,normalise=false;
  const render=()=>{const r=D.runStack(layers,{residual,normalise,subFactor:0.75});root.innerHTML=`<p>Stack six layers and switch the stabilising parts on or off. Watch how the output changes as it travels through the tower.</p><label>Layers: <b id="lv">${layers}</b><input id="layers" type="range" min="1" max="6" value="${layers}" style="width:100%"></label><div class="panel-row"><label class="toggle"><input id="res" type="checkbox" ${residual?'checked':''}> Residual</label><label class="toggle"><input id="ln" type="checkbox" ${normalise?'checked':''}> Layer Norm</label></div><div class="stage"><b>Output magnitude</b><h2>${r.endMagnitude.toFixed(3)}</h2><p>Start: ${r.startMagnitude.toFixed(2)}</p></div>${btn('Run the stack','id="run"')}`;root.querySelector('#layers').oninput=e=>{layers=Number(e.target.value);render();};root.querySelector('#res').onchange=e=>{residual=e.target.checked;render();};root.querySelector('#ln').onchange=e=>{normalise=e.target.checked;render();};root.querySelector('#run').onclick=()=>{ctx.info(`After ${layers} layers, output magnitude is ${r.endMagnitude.toFixed(3)}.`);if(D.judgeStableStack({layers,residual,normalise,output:r.output[0]}))finish(ctx,'The six-layer stack has both stabilising parts switched on.');else ctx.mistake('Try connecting the residual path and switching on Layer Norm.');};};render();
  inspect(ctx,'Stack experiment','The engine applies addAndNorm() repeatedly. Toggle residual and normalise to compare the real computed trace.');
 }
 if(n===7){
  let residual=false;const render=()=>{const r=D.runStack(6,{residual,normalise:false,subFactor:0.35});root.innerHTML=`<p>The original message is not reaching the output. Restore the shortcut path so the block keeps the input as well as the new result.</p><div class="stage">${residual?'Shortcut restored':'Shortcut missing'}${valuesHTML(r.output[0])}<p>Final magnitude: ${r.endMagnitude.toFixed(3)}</p></div>${btn('Reconnect residual path','id="fix"')}`;root.querySelector('#fix').onclick=()=>{residual=true;render();if(D.judgeVanishing({residual,endMagnitude:r.endMagnitude,startMagnitude:r.startMagnitude}))finish(ctx,'The original message now has a shortcut through all six layers.');};};render();
  inspect(ctx,'Residual fault',`Without residual: ${JSON.stringify(D.VANISHING.output)}<br>With residual: ${JSON.stringify(D.PRESERVED.output)}`);
 }
 if(n===8){
  let normalise=false;const render=()=>{const r=D.runStack(6,{residual:true,normalise,subFactor:0.75});const vv=variance(r.output[0]);root.innerHTML=`<p>The numbers are running away as layers stack up. Switch on Layer Norm to keep each row on a steady scale.</p><div class="stage"><b>${normalise?'Normalised':'Unnormalised'} output</b>${valuesHTML(r.output[0])}<p>Variance: ${vv.toFixed(3)}</p></div>${btn('Switch on Layer Norm','id="fix"')}`;root.querySelector('#fix').onclick=()=>{normalise=true;render();const q=D.runStack(6,{residual:true,normalise:true,subFactor:0.75});if(D.judgeRunaway({normalise,variance:variance(q.output[0])}))finish(ctx,'Layer Norm keeps the values on a steady scale.');};};render();
  inspect(ctx,'Layer Norm fault',`Unnormalised: ${JSON.stringify(D.RUNAWAY.output)}<br>Normalised: ${JSON.stringify(D.STABLE.output)}`);
 }
 if(n===9){
  let residual=true,normalise=false,layers=4;
  root.innerHTML=`<p>Design a stable block. Choose how many layers to stack, then make sure the shortcut and normalisation parts are both connected.</p><label>Layers <input id="layers" type="range" min="2" max="6" value="4"></label><div class="panel-row"><label class="toggle"><input id="res" type="checkbox" checked> Residual</label><label class="toggle"><input id="norm" type="checkbox"> Layer Norm</label></div>${btn('Test stable design','id="test"')}`;
  root.querySelector('#layers').oninput=e=>layers=Number(e.target.value);root.querySelector('#res').onchange=e=>residual=e.target.checked;root.querySelector('#norm').onchange=e=>normalise=e.target.checked;
  root.querySelector('#test').onclick=()=>{const r=D.runStack(layers,{residual,normalise,subFactor:0.75});if(D.judgeDesign({residual,normalise,layers,computed:r.output.flat().every(Number.isFinite)}))finish(ctx,'Your stable block has both paths and a valid layer stack.');else ctx.mistake('Connect both the residual shortcut and Layer Norm before testing the stack.');};
  inspect(ctx,'Stable block specification','2–6 layers; residual connection ON; Layer Norm ON. The block uses the addAndNorm engine function.');
 }
 if(n===10){
  const state={layers:6,residual:false,normalise:false,checkedResidual:false,checkedNorm:false,output:D.STABLE.output};
  root.innerHTML=`<p>Final inspection: the stability station must keep the original message and tidy the values at every layer.</p><div class="panel-row"><label class="toggle"><input id="res" type="checkbox"> Residual connected</label><label class="toggle"><input id="norm" type="checkbox"> Layer Norm on</label></div><div class="stage">Six layers · both stabilisers required</div>${btn('Inspect the station','id="inspect"')}`;
  root.querySelector('#res').onchange=e=>{state.checkedResidual=e.target.checked;state.residual=e.target.checked;};root.querySelector('#norm').onchange=e=>{state.checkedNorm=e.target.checked;state.normalise=e.target.checked;};
  root.querySelector('#inspect').onclick=()=>D.judgeMastery(state)?finish(ctx,'The Stability Station is ready for deeper layers.') : ctx.mistake('Both the residual connection and Layer Norm must be present.');
  inspect(ctx,'Final stability check',JSON.stringify(D.STABLE));
 }
}
