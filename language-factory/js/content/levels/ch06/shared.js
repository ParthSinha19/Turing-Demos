import { feedForward } from '../../../engine/transformer.js';
import { esc, vectorHTML } from '../../../ui/kit.js';
import { btn, finish, inspect, valuesHTML, matrixHTML, selectHTML } from '../kit.js';
import * as D from './data.js';

const gateParams = {
  W1: [[1, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
  b1: [0, 0, 0, 0], W2: [[1, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], b2: [0, 0, 0, 0],
};
const showRun = (r) => `<div class="stage"><b>Hidden before the switch</b>${valuesHTML(r.hiddenPre[0])}<b>After ReLU</b>${valuesHTML(r.hidden[0])}<b>Output</b>${valuesHTML(r.output[0])}</div>`;

export function mountChapter6(ctx, n) {
  const root = ctx.el;
  if (n === 1) {
    const ports = { input: 4, hidden: 6, output: 4 }; let chosen = 'input';
    const render = () => {
      root.innerHTML = `<p>The token starts with four numbers. The workshop stretches them into six hidden signals, then squeezes them back to four.</p><div class="panel-row">${Object.entries(ports).map(([k,v]) => `<button class="btn small ${chosen === k ? 'selected' : ''}" data-port="${k}" type="button">${k === 'input' ? 'Input' : k === 'hidden' ? 'Hidden layer' : 'Output'} · ${v}</button>`).join('')}</div><div class="stage"><b>Machine shape</b><p>4 values → 6 hidden signals → 4 values</p><div class="panel-row"><span>Input belt</span><span>Wide workshop</span><span>Output belt</span></div></div>${btn('Check the machine shape', 'id="check"')}`;
      root.querySelectorAll('[data-port]').forEach((b) => b.onclick = () => { chosen = b.dataset.port; render(); });
      root.querySelector('#check').onclick = () => ports.input === 4 && ports.hidden === 6 && ports.output === 4 ? finish(ctx, 'Correct. The hidden layer is wider, while the output returns to the model width.') : ctx.mistake('Check the labels on the input, hidden and output belts.');
    }; render();
    inspect(ctx, 'Dimension checks', `W1 shape: 4 × 6<br>W2 shape: 6 × 4<br>Real engine output: ${D.RESULT.hidden.length} tokens × ${D.RESULT.hidden[0].length} hidden values.`);
  }
  if (n === 2) {
    let open = false;
    root.innerHTML = `<p>Open the wide workshop to see the hidden signals made from one token. These are temporary features, not new words.</p>${btn('Open the workshop', 'id="open"')}<div id="hidden" class="stage">The hidden layer is closed.</div>`;
    root.querySelector('#open').onclick = () => { open = true; root.querySelector('#hidden').innerHTML = `<b>One token · ${D.TOKENS[1]}</b>${valuesHTML(D.TOKEN_RESULT.hidden[0])}<p class="d-engineer">${D.TOKEN_RESULT.hidden[0].length} hidden values from 4 input values.</p>`; if (D.judgeHidden(D.TOKEN_RESULT.hidden[0])) finish(ctx, 'The wide workshop is open. Its hidden layer contains six values for this token.'); };
    inspect(ctx, 'Feed-forward hidden layer', `hiddenPre = XW1 + b1<br>hidden = ReLU(hiddenPre)<br>${matrixHTML(D.TOKEN_RESULT.hidden, { caption: 'Computed hidden output' })}`);
  }
  if (n === 3) {
    let value = -1;
    const render = () => {
      const result = feedForward(gateParams, [[value, 0, 0, 0]]);
      root.innerHTML = `<p>Move the input through zero. Negative values are blocked by the ReLU switch; positive values pass through.</p><label for="gate-input">Input signal: <b id="gate-value">${value.toFixed(1)}</b></label><input id="gate-input" type="range" min="-2" max="2" step="0.1" value="${value}" style="width:100%">${showRun(result)}${btn('Test this signal', 'id="test"')}`;
      root.querySelector('#gate-input').oninput = (e) => { value = Number(e.target.value); render(); };
      root.querySelector('#test').onclick = () => { if (D.judgeRelu({ input: value, output: result.output[0][0] })) finish(ctx, value < 0 ? 'The negative signal was blocked and became zero.' : 'The positive signal passed the ReLU switch.'); else ctx.mistake('Look at the value just before and after ReLU.'); };
    }; render();
    inspect(ctx, 'ReLU rule', 'ReLU(x) = max(0, x). Negative values become zero; positive values stay positive.');
  }
  if (n === 4) {
    let step = 0;
    const result = D.TOKEN_RESULT;
    const render = () => {
      const labels = ['Linear mix', 'ReLU gate', 'Output mix'];
      const html = step === 0 ? valuesHTML(result.hiddenPre[0]) : step === 1 ? valuesHTML(result.hidden[0]) : valuesHTML(result.output[0]);
      root.innerHTML = `<p>Run one token through the three real stages. Step through them in order.</p><div class="panel-row">${labels.map((l,i)=>btn(l,`data-step="${i}"`,`btn small ${step===i?'selected':''}`)).join('')}</div><div class="stage"><b>${labels[step]}</b>${html}</div>${btn('Next stage', 'id="next"')}`;
      root.querySelectorAll('[data-step]').forEach((b) => b.onclick = () => { step = Number(b.dataset.step); render(); });
      root.querySelector('#next').onclick = () => { step = Math.min(2, step + 1); render(); if (step === 2 && D.judgeStages({ linear: true, gate: true, projected: true, output: result.output[0] })) finish(ctx, 'One token has passed through W1, ReLU and W2.'); };
    }; render();
    inspect(ctx, 'One-token computation', JSON.stringify({ input: D.X[1], hiddenPre: result.hiddenPre[0], hidden: result.hidden[0], output: result.output[0] }));
  }
  if (n === 5) {
    const result = feedForward(D.PARAMS, D.X);
    root.innerHTML = `<p>The same two weight tables are reused for every token. Each row is processed on its own, with no mixing between tokens.</p><div class="stage"><b>Input tokens</b><div class="panel-row">${D.TOKENS.map((t) => `<span class="tok">${esc(t)}</span>`).join('')}</div>${matrixHTML(D.X, { caption: 'Input rows' })}</div>${btn('Run every token through the same workshop', 'id="run"')}<div id="outputs"></div>`;
    root.querySelector('#run').onclick = () => { root.querySelector('#outputs').innerHTML = matrixHTML(result.output, { caption: 'One output row per token' }); if (D.judgePositionwise({ outputs: result.output, sameWeights: true })) finish(ctx, 'All tokens used the same W1 and W2. Their rows were processed independently.'); };
    inspect(ctx, 'Shared parameters', `W1 and W2 are called once per token row but contain the same learned values.<br>${matrixHTML(D.PARAMS.W1, { caption: 'W1' })}${matrixHTML(D.PARAMS.W2, { caption: 'W2' })}`);
  }
  if (n === 6) {
    let width = 4;
    const render = () => {
      const params = D.paramsForWidth(width); const r = feedForward(params, [D.X[0]]);
      root.innerHTML = `<p>Change the hidden width while keeping the input and output at four values. A wider workshop has more hidden features to work with.</p><div class="panel-row">${[4,6,8].map((w) => btn(`${w} hidden units`, `data-width="${w}"`, `btn small ${width===w?'selected':''}`)).join('')}</div><div class="stage"><b>4 → ${width} → 4</b><p>Hidden signals: ${width}</p>${valuesHTML(r.hidden[0])}</div>${btn('Run this width', 'id="run"')}`;
      root.querySelectorAll('[data-width]').forEach((b) => b.onclick = () => { width = Number(b.dataset.width); render(); });
      root.querySelector('#run').onclick = () => { if (D.judgeWidth(width)) finish(ctx, `The ${width}-unit hidden layer ran successfully and the output stayed four values wide.`); };
    }; render();
    inspect(ctx, 'Width experiment', 'The hidden dimension dff can change. The model dimension dModel remains 4 at the input and output.');
  }
  if (n === 7) {
    let fixed = false;
    const render = () => {
      const result = fixed ? D.LIVE_RESULT : D.DEAD_RESULT;
      root.innerHTML = `<p>The ReLU gates are stuck shut. Every hidden signal is zero, so the processor cannot pass useful information.</p><div class="stage"><b>${fixed ? 'ReLU gates repaired' : 'Faulty hidden layer'}</b>${valuesHTML(result.hidden[0])}<p>${fixed ? 'Some signals now pass.' : 'All signals are blocked.'}</p></div>${btn(fixed ? 'Repaired' : 'Open the gates', 'id="fix"')}`;
      root.querySelector('#fix').onclick = () => { fixed = true; render(); if (D.judgeAlive(D.LIVE_RESULT.hidden[0])) finish(ctx, 'The hidden layer is alive again. Positive signals can pass through ReLU.'); };
    }; render();
    inspect(ctx, 'Dead ReLU fault', `Before repair: hiddenPre = ${JSON.stringify(D.DEAD_RESULT.hiddenPre[0])}<br>After ReLU: ${JSON.stringify(D.DEAD_RESULT.hidden[0])}<br>Repair: ${JSON.stringify(D.LIVE_RESULT.hidden[0])}`);
  }
  if (n === 8) {
    const dims = { input: 4, w1Rows: 4, w1Cols: 6, w2Rows: 5, w2Cols: 4, output: 4 };
    let selected = 'w1Rows';
    root.innerHTML = `<p>A belt is connected to the wrong size. Match the inside dimensions of W1 and W2 so the matrices can join.</p><div class="panel-row">${Object.entries(dims).map(([k,v])=>`<button class="btn small" data-dim="${k}" type="button">${k}: ${v}</button>`).join('')}</div><div class="stage">W1: 4 × 6<br>W2: 6 × 4<br>Join: columns of W1 = rows of W2</div>${btn('Check the connections', 'id="check"')}`;
    root.querySelectorAll('[data-dim]').forEach((b) => b.onclick = () => { selected = b.dataset.dim; if (selected === 'w2Rows') dims.w2Rows = dims.w2Rows === 6 ? 5 : 6; root.querySelectorAll('[data-dim]').forEach((x)=>{ x.classList.toggle('selected',x===b); x.textContent = `${x.dataset.dim}: ${dims[x.dataset.dim]}`; }); });
    root.querySelector('#check').onclick = () => D.judgeDimensions(dims) ? finish(ctx, 'The dimensions line up: 4 × 6 joins 6 × 4, returning four output values.') : ctx.mistake('Look at the inner dimensions: the width of W1 must equal the height of W2.');
    inspect(ctx, 'Dimension rule', 'For (4 × 6) · (6 × 4), the two 6s meet. The result is 4 × 4.');
  }
  if (n === 9) {
    let width = 6; const active = new Set([0,1,2,3,4,5]);
    const render = () => {
      const p = D.paramsForWidth(width); const r = feedForward(p, [D.X[0]]);
      root.innerHTML = `<p>Design a processor with a four-value input, a hidden layer and a four-value output. Keep at least three hidden units active.</p><label>Hidden width ${selectHTML('width',[4,6,8],String(width))}</label><div class="panel-row">${Array.from({length:8},(_,i)=>`<label class="toggle"><input type="checkbox" data-unit="${i}" ${i<width&&active.has(i)?'checked':''} ${i>=width?'disabled':''}> Unit ${i+1}</label>`).join('')}</div><div class="stage" id="design-out">${valuesHTML(r.output[0])}</div>${btn('Test my processor','id="test"')}`;
      root.querySelector('#width').onchange = (e) => { width = Number(e.target.value); [...active].filter((i)=>i>=width).forEach((i)=>active.delete(i)); render(); };
      root.querySelectorAll('[data-unit]').forEach((c)=>c.onchange=()=>{c.checked?active.add(Number(c.dataset.unit)):active.delete(Number(c.dataset.unit));});
      root.querySelector('#test').onclick = () => { const ok = D.judgeDesign({ width, input:4, output:4, active:active.size, result:r.output[0] }); if(ok) finish(ctx,'Your processor has compatible dimensions and at least three active hidden units.'); else ctx.mistake('Keep the input and output at four, choose a supported hidden width and leave three or more units active.'); };
    }; render();
    inspect(ctx, 'Processor blueprint', 'Input width = 4; hidden width = 4, 6 or 8; output width = 4. The actual output comes from feedForward().');
  }
  if (n === 10) {
    const state = { ran:false, shared:false, relu:false };
    const render = () => {
      root.innerHTML = `<p>Final inspection: confirm the machine widens, uses the same processor for every token and blocks negative hidden values.</p><div class="stage">Machine shape: 4 → 6 → 4</div><div class="panel-row">${[['ran','Run the processor'],['shared','Use the same weights'],['relu','Keep the ReLU gate']].map(([k,l])=>`<label class="toggle"><input type="checkbox" data-check="${k}" ${state[k]?'checked':''}> ${l}</label>`).join('')}</div>${btn('Complete inspection','id="complete"')}`;
      root.querySelectorAll('[data-check]').forEach((c)=>c.onchange=()=>state[c.dataset.check]=c.checked);
      root.querySelector('#complete').onclick = () => D.judgeMastery({ input:4, hidden:6, output:4, ...state }) ? finish(ctx,'The Processing Workshop has passed its final inspection.') : ctx.mistake('Run the processor and check all three workshop rules.');
    }; render();
    inspect(ctx, 'Mastery checks', JSON.stringify({ input:4, hidden:6, output:4, outputRows:D.RESULT.output.length, hiddenWidth:D.RESULT.hidden[0].length }));
  }
}
