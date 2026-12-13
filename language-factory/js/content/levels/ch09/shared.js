import { multiHeadAttention, scaledDotProductAttention, causalMask, decoderLayer } from '../../../engine/transformer.js';
import { btn, finish, inspect, matrixHTML, valuesHTML, esc } from '../kit.js';
import * as D from './data.js';

const attentionKey = `border-left:8px solid #3a86ff;padding:8px 12px;background:#eef5ff;border-radius:10px`;
const attentionMasked = `border-left:8px solid #9b5de5;padding:8px 12px;background:#f5efff;border-radius:10px`;
const crossAttention = `border-left:8px solid #f4a261;padding:8px 12px;background:#fff4e8;border-radius:10px`;

export function mountChapter9(ctx,n){
 const root=ctx.el;
 if(n===1){
  const tokens=['<start>','we','learn'];let placed=['we','<start>','learn'];
  const render=()=>{root.innerHTML=`<p>The decoder writes one token at a time. It may use the words already written, but it must not peek at a word that comes later.</p><div class="panel-row">${tokens.map(t=>btn(esc(t),`data-token="${esc(t)}"`)).join('')}</div><div class="stage"><b>Output line</b><div id="line">${placed.map(t=>`<span class="tok">${esc(t)}</span>`).join(' ')}</div></div>${btn('Start writing from the beginning','id="fix"')}`;root.querySelectorAll('[data-token]').forEach(b=>b.onclick=()=>{placed=b.dataset.token==='<start>'?['<start>','we','learn']:[...placed.slice(1),b.dataset.token];render();});root.querySelector('#fix').onclick=()=>{placed=['<start>','we','learn'];render();if(D.judgeOrder({tokens:placed}))finish(ctx,'The decoder starts with &lt;start&gt; and writes from left to right.');};};render();
  inspect(ctx,'Decoder sequence','The first output position begins with &lt;start&gt;. The causal mask blocks all positions to its right.');
 }
 if(n===2){
  const mask=D.CAUSAL_MASK.map(r=>r.map(()=>false));const needed=[[0,1],[0,2],[1,2]];
  const render=()=>{root.innerHTML=`<p>Close the shutters above the diagonal. These cells point to future tokens, so the decoder must block them.</p><div class="table-scroll"><table class="data-table"><tbody>${mask.map((row,i)=>`<tr>${row.map((blocked,j)=>`<td><button class="btn small ${blocked?'selected':''}" data-cell="${i},${j}" type="button" style="min-width:42px">${blocked?'■':'□'}</button></td>`).join('')}</tr>`).join('')}</tbody></table></div>${btn('Check the shutters','id="check"')}`;root.querySelectorAll('[data-cell]').forEach(b=>b.onclick=()=>{const [i,j]=b.dataset.cell.split(',').map(Number);if(j>i){mask[i][j]=!mask[i][j];render();}});root.querySelector('#check').onclick=()=>{const actual=mask.map(r=>r.map(v=>v?-Infinity:0));if(D.judgeMask(actual))finish(ctx,'All future-facing shutters are closed.');else ctx.mistake('Only the cells above the diagonal need closing. Earlier and current positions stay open.');};};render();
  inspect(ctx,'Causal mask',matrixHTML(D.CAUSAL_MASK.map(r=>r.map(v=>v===-Infinity?0:1)),{caption:'1 = allowed · 0 = blocked'}));
 }
 if(n===3){
  const r=D.MASKED;
  root.innerHTML=`<p>Run masked self-attention through the engine. Look for the zero weights above the diagonal.</p>${btn('Run masked attention','id="run"')}<div id="heat"></div>`;
  root.querySelector('#run').onclick=()=>{root.querySelector('#heat').innerHTML=matrixHTML(r.weights,{caption:'Decoder masked self-attention weights'});if(D.judgeMasked(r))finish(ctx,'The real attention weights add to one in each row, and every future weight is exactly zero.');};
  inspect(ctx,'Masked attention details',JSON.stringify({rawScores:r.rawScores,scores:r.scores,mask:D.CAUSAL_MASK,weights:r.weights,output:r.output}));
 }
 if(n===4){
  const cross=D.WITH_MEMORY.layers[0].cross;
  root.innerHTML=`<p>The decoder has its own output so far, and it can also read the encoder’s memory. Run the decoder with that memory connected.</p>${btn('Connect encoder memory','id="connect"')}<div id="memory"></div>`;
  root.querySelector('#connect').onclick=()=>{root.querySelector('#memory').innerHTML=`<div class="stage"><b>Encoder memory · from “hello”</b>${matrixHTML(D.MEMORY)}</div><div class="stage"><b>Cross-attention reads the memory</b>${matrixHTML(cross.weights,{caption:'Cross-attention weights'})}</div>`;if(D.judgeMemory({memory:D.MEMORY,cross}))finish(ctx,'The decoder can now read the encoder memory through cross-attention.');};
  inspect(ctx,'Encoder memory and cross-attention',JSON.stringify({memory:D.MEMORY,queries:cross.Q,keys:cross.K,values:cross.V,weights:cross.heads.map(h=>h.weights)}));
 }
 if(n===5){
  const roles={query:'',keys:'',values:'',kind:'cross-attention'};let source='';
  const sources=['decoder states','encoder memory'];
  const render=()=>{root.innerHTML=`<p>Connect the cross-attention wires. Its queries come from the decoder; its keys and values come from encoder memory.</p><div class="panel-row">${sources.map(s=>btn(s,`data-source="${s}"`)).join('')}</div><div class="panel-row">${['query','keys','values'].map(k=>btn(k,`data-target="${k}"`)).join('')}</div><div class="stage">${['query','keys','values'].map(k=>`<p>${k}: ${roles[k]||'not connected'}</p>`).join('')}</div><div class="panel-row"><span style="${attentionKey}">Encoder self-attention · blue</span><span style="${attentionMasked}">Decoder masked self-attention · purple</span><span style="${crossAttention}">Cross-attention · gold</span></div>${btn('Test cross-attention wires','id="test"')}`;root.querySelectorAll('[data-source]').forEach(b=>b.onclick=()=>{source=b.dataset.source;root.querySelectorAll('[data-source]').forEach(x=>x.classList.toggle('selected',x===b));});root.querySelectorAll('[data-target]').forEach(b=>b.onclick=()=>{if(source){roles[b.dataset.target]=source;source='';render();}});root.querySelector('#test').onclick=()=>D.judgeCrossWires(roles)?finish(ctx,'Correct. Decoder queries search the encoder memory’s keys and blend its values.'):ctx.mistake('The query comes from decoder states. Both keys and values must come from encoder memory.');};render();
  inspect(ctx,'Three different attention jobs',`<div style="${attentionKey}">Encoder self-attention: source tokens read one another.</div><div style="${attentionMasked}">Decoder masked self-attention: output tokens read only earlier output tokens.</div><div style="${crossAttention}">Cross-attention: decoder queries read encoder memory.</div>`);
 }
 if(n===6){
  const next=D.TOKENIZER.itos[D.FIRST_NEXT_ID];
  root.innerHTML=`<p>Begin with the special <b>&lt;start&gt;</b> token. The decoder calculates scores and chooses the token with the highest probability.</p><div class="stage"><b>Input so far</b><span class="tok">&lt;start&gt;</span></div>${btn('Decode one token','id="decode"')}<div id="next"></div>`;
  root.querySelector('#decode').onclick=()=>{root.querySelector('#next').innerHTML=`<div class="stage"><b>Chosen next token</b><span class="tok">${next}</span><p>Highest probability: ${D.FIRST_DECODE.probs.at(-1)[D.FIRST_NEXT_ID].toFixed(3)}</p></div>`;if(D.judgeToken({token:next,argmax:D.FIRST_NEXT_ID,memoryUsed:true}))finish(ctx,'The real decoder selected “ahoy” as its next token.');};
  inspect(ctx,'One decoder step',JSON.stringify({input:[D.IDS.bos],logits:D.FIRST_DECODE.logits.at(-1),probabilities:D.FIRST_DECODE.probs.at(-1),chosenId:D.FIRST_NEXT_ID}));
 }
 if(n===7){
  let fixed=false;
  root.innerHTML=`<p>The decoder has a fault: it can see future output tokens. Compare the real causal run with a run where the mask is removed, then restore the shutters.</p><div class="stage"><p>With the mask, changing a later token leaves earlier states alone.</p><p>Without the mask, the future can leak backwards.</p></div>${btn('Restore causal mask','id="fix"')}<div id="leak"></div>`;
  root.querySelector('#fix').onclick=()=>{fixed=true;root.querySelector('#leak').innerHTML=`<div class="stage">Causal run protects earlier states: ${D.CAUSALITY.earlierSame?'yes':'no'}<br>Unmasked run changes an earlier state: ${D.CAUSALITY.leakChangesEarlier?'yes':'no'}</div>`;if(D.judgePeeking({causalSame:fixed&&D.CAUSALITY.earlierSame,openChanges:D.CAUSALITY.leakChangesEarlier}))finish(ctx,'The causal mask stops future information leaking into earlier output positions.');};
  inspect(ctx,'Peeking-ahead test',JSON.stringify(D.CAUSALITY));
 }
 if(n===8){
  let connected=false;
  const render=()=>{const r=connected?D.WITH_MEMORY:D.WITHOUT_MEMORY;root.innerHTML=`<p>The decoder is deaf because the encoder cable is unplugged. Reconnect memory so cross-attention can use the source sentence.</p><div class="stage"><b>${connected?'Encoder cable connected':'No encoder memory'}</b><p>Cross-attention: ${r.layers[0].cross?'active':'missing'}</p></div>${btn('Reconnect encoder memory','id="fix"')}`;root.querySelector('#fix').onclick=()=>{connected=true;render();if(D.judgeDeaf({withCross:!!D.WITH_MEMORY.layers[0].cross,withoutCross:!!D.WITHOUT_MEMORY.layers[0].cross,memoryChangesOutput:D.WITH_MEMORY.states.some((row,i)=>row.some((v,j)=>Math.abs(v-D.OTHER_MEMORY.states[i][j])>1e-6))}))finish(ctx,'The decoder can hear the encoder again. Different memory produces a different computed state.');};};render();
  inspect(ctx,'Disconnected memory cable',`With memory: cross-attention exists = ${!!D.WITH_MEMORY.layers[0].cross}<br>Without memory: cross-attention = ${D.WITHOUT_MEMORY.layers[0].cross}<br>Memory changes decoder states: ${D.WITH_MEMORY.states.some((row,i)=>row.some((v,j)=>Math.abs(v-D.OTHER_MEMORY.states[i][j])>1e-6))}`);
 }
 if(n===9){
  const state={causal:false,cross:true,query:'decoder states',memory:'encoder memory',heads:2};
  root.innerHTML=`<p>Design a decoder with two clearly different attention stages: masked self-attention over output-so-far, then cross-attention into encoder memory.</p><div class="panel-row"><label class="toggle"><input id="causal" type="checkbox"> Causal mask on</label><label class="toggle"><input id="cross" type="checkbox" checked> Cross-attention connected</label></div><div class="stage"><p>Query source: decoder states</p><p>Keys and values: encoder memory</p><p>Heads: 2</p></div>${btn('Test decoder design','id="test"')}`;
  root.querySelector('#causal').onchange=e=>state.causal=e.target.checked;root.querySelector('#cross').onchange=e=>state.cross=e.target.checked;
  root.querySelector('#test').onclick=()=>D.judgeDesign(state)?finish(ctx,'Your decoder has masked self-attention and cross-attention with the correct connections.'):ctx.mistake('Switch on the causal mask and keep cross-attention connected to encoder memory.');
  inspect(ctx,'Decoder design',`Self-attention uses causalMask(n). Cross-attention uses decoder states for Q and encoder memory for K and V. The real engine uses ${D.MASKED.weights.length} output positions.`);
 }
 if(n===10){
  let ran=false,causal=false,cross=false;
  root.innerHTML=`<p>Final decoder inspection: begin at &lt;start&gt;, prevent peeking ahead, read encoder memory and stop when the end token appears.</p><div class="panel-row"><label class="toggle"><input id="causal" type="checkbox"> Causal mask checked</label><label class="toggle"><input id="cross" type="checkbox"> Memory cable checked</label></div>${btn('Run the decoder inspection','id="run"')}<div id="result"></div>`;
  root.querySelector('#causal').onchange=e=>causal=e.target.checked;root.querySelector('#cross').onchange=e=>cross=e.target.checked;
  root.querySelector('#run').onclick=()=>{ran=true;const generated=D.TOKENIZER.decode(D.GENERATED.tokens);root.querySelector('#result').innerHTML=`<div class="stage"><b>Generated output</b>${generated}<p>Tokens: ${D.GENERATED.tokens.map(i=>esc(D.TOKENIZER.itos[i])).join(' → ')}</p></div>`;if(D.judgeMastery({causal,cross,query:'decoder states',memory:'encoder memory',heads:2,generated:'ahoy',stopped:D.GENERATED.tokens.at(-1)===D.IDS.eos,ran}))finish(ctx,'The decoder generated “ahoy” and stopped at &lt;end&gt;.');else ctx.mistake('Check the causal shutters and encoder memory cable before running.');};
  inspect(ctx,'Mastery generation trace',JSON.stringify(D.GENERATED.steps.map(s=>({input:s.input.map(i=>D.TOKENIZER.itos[i]),next:D.TOKENIZER.itos[s.nextId],probabilities:s.probs}))));
 }
}
