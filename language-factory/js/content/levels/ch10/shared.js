import { btn, finish, inspect, matrixHTML, esc } from '../kit.js';
import * as D from './data.js';
import * as C from '../ch09/data.js';

export function mountChapter10(ctx,n){
 const root=ctx.el;
 if(n===1){
  const roles={encoder:'',decoder:'',link:''};
  root.innerHTML=`<p>The factory has two departments. The encoder reads the source sentence and makes memory; the decoder writes the output using that memory.</p><div class="panel-row"><button class="stage" id="enc"><b>Encoder department</b><p>Reads the source sentence</p></button><button class="stage" id="dec"><b>Decoder department</b><p>Writes the output tokens</p></button></div><div class="stage" id="link">Memory belt: not connected</div>${btn('Connect the departments','id="connect"')}`;
  root.querySelector('#enc').onclick=()=>{roles.encoder='read source';root.querySelector('#enc').innerHTML='<b>Encoder department ✓</b><p>Reads the source sentence</p>';};root.querySelector('#dec').onclick=()=>{roles.decoder='write output';root.querySelector('#dec').innerHTML='<b>Decoder department ✓</b><p>Writes the output tokens</p>';};root.querySelector('#connect').onclick=()=>{roles.link='encoder memory';root.querySelector('#link').textContent='Memory belt: encoder → decoder';if(D.judgeDepartments(roles))finish(ctx,'The two departments have different jobs and share the encoder memory belt.');else ctx.mistake('The encoder reads the source. The decoder writes the output. Connect memory between them.');};
  inspect(ctx,'Original Transformer layout','Encoder: source tokens → encoder layers → memory.<br>Decoder: output-so-far + memory → decoder layers → next token.');
 }
 if(n===2){
  root.innerHTML=`<p>Trace the source sentence through the map. The token belt carries the word to the encoder, then the decoder runs with its memory.</p>${btn('Send “hello” through the factory','id="trace"')}<div id="traceout"></div>`;
  root.querySelector('#trace').onclick=()=>{ctx.world.sendTokens(['hello'],{colour:'#ffbe0b'});const enc=C.MODEL.encode(C.SRC_IDS);const dec=C.MODEL.decode([C.IDS.bos],enc.memory);root.querySelector('#traceout').innerHTML=`<div class="stage"><b>Encoder memory</b>${matrixHTML(enc.memory)}</div><div class="stage"><b>Decoder output state</b>${matrixHTML(dec.states)}</div>`;if(D.judgeTrace({source:'hello',encoderRan:true,decoderRan:true,tokens:D.TOKENS}))finish(ctx,'The source went through the encoder and the decoder ran with its memory.');};
  inspect(ctx,'Full trace',JSON.stringify({source:D.SOURCE_TEXT,encoderMemory:D.ENCODER.memory,decoderLayers:D.DECODER.layers.map(l=>({self:l.self.output,cross:l.cross?.output,ff:l.ff.output}))}));
 }
 if(n===3){
  root.innerHTML=`<p>The encoder memory is delivered to every decoder layer, not just the first one. Inspect both decoder layers to check that each has a cross-attention connection.</p>${btn('Deliver memory to both layers','id="deliver"')}<div id="delivery"></div>`;
  root.querySelector('#deliver').onclick=()=>{root.querySelector('#delivery').innerHTML=D.ATTENTION_LINKS.map((x,i)=>`<div class="stage"><b>Decoder layer ${i+1}</b><p>Masked self-attention: ${x.self?'connected':'missing'}</p><p>Cross-attention to encoder memory: ${x.cross?'connected':'missing'}</p><p>Feed-forward: ${x.ffn?'connected':'missing'}</p></div>`).join('');if(D.judgeDelivery({layers:D.DECODER_LAYERS.length,crossLinks:D.ATTENTION_LINKS.map(x=>x.cross),memoryRows:D.ENCODER.memory.length}))finish(ctx,'Both decoder layers received the same encoder memory.');};
  inspect(ctx,'Memory delivery',JSON.stringify({memory:D.ENCODER.memory,layers:D.ATTENTION_LINKS}));
 }
 if(n===4){
  root.innerHTML=`<p>The decoder needs a starting marker before it can write. Place the special &lt;start&gt; token at the beginning.</p><div class="panel-row">${btn('hello','data-token="hello"')}${btn('&lt;start&gt;','data-token="<start>"')}${btn('ahoy','data-token="ahoy"')}</div><div class="stage" id="first">First output slot is empty.</div>${btn('Begin decoding','id="begin"')}`;
  let first='';root.querySelectorAll('[data-token]').forEach(b=>b.onclick=()=>first=b.dataset.token);
  root.querySelector('#begin').onclick=()=>{root.querySelector('#first').textContent=`First token: ${first||'empty'}`;if(D.judgeStart({first,generated:'ahoy'}))finish(ctx,'The decoder starts with &lt;start&gt;. It can now predict the first word.');else ctx.mistake('Use the special &lt;start&gt; marker before any generated words.');};
  inspect(ctx,'Start token',`BOS id: ${C.IDS.bos}<br>First generated token from the designed decoder: ${C.TOKENIZER.itos[C.FIRST_NEXT_ID]}`);
 }
 if(n===5){
  const steps=D.GENERATION.steps;
  root.innerHTML=`<p>Generation is a loop. The decoder chooses one next token, adds it to the output-so-far, then runs again.</p>${btn('Run the generation loop','id="loop"')}<div id="steps"></div>`;
  root.querySelector('#loop').onclick=()=>{root.querySelector('#steps').innerHTML=steps.map((s,i)=>`<div class="stage"><b>Step ${i+1}</b><p>Input: ${s.input.map(id=>C.TOKENIZER.itos[id]).join(' ')}</p><p>Next token: <span class="tok">${C.TOKENIZER.itos[s.nextId]}</span></p></div>`).join('');if(D.judgeLoop({steps:steps.map(s=>({input:s.input,next:C.TOKENIZER.itos[s.nextId]}))}))finish(ctx,'Each new token was fed back into the next decoder step.');};
  inspect(ctx,'Autoregressive loop',JSON.stringify(steps.map(s=>({input:s.input,next:s.nextId,probabilities:s.probs}))));
 }
 if(n===6){
  root.innerHTML=`<p>The model needs a clear finish marker. When the decoder chooses &lt;end&gt;, generation stops instead of writing forever.</p>${btn('Run until the end marker','id="stop"')}<div id="stopout"></div>`;
  root.querySelector('#stop').onclick=()=>{root.querySelector('#stopout').innerHTML=`<div class="stage"><b>Output</b>${D.TOKENS.map(t=>`<span class="tok">${esc(t)}</span>`).join(' ')}<p>Final marker: ${esc(D.TOKENS.at(-1))}</p></div>`;if(D.judgeStop({last:D.TOKENS.at(-1),stopped:D.GENERATION.tokens.at(-1)===C.IDS.eos,tokens:D.TOKENS}))finish(ctx,'The <end> marker tells the generation loop when to stop.');};
  inspect(ctx,'Stop condition',JSON.stringify({ids:D.GENERATION.tokens,words:D.TOKENS,stopId:C.IDS.eos,steps:D.GENERATION.steps.length}));
 }
 if(n===7){
  let connected=false;
  root.innerHTML=`<p>The cable from encoder memory to the decoder has been cut. Without it, cross-attention cannot read the source. Reconnect the cable.</p><div class="stage"><p>Before repair: ${D.DECODER.layers[0].cross?'connected':'disconnected'}</p><p>With cable removed: ${C.WITHOUT_MEMORY.layers[0].cross?'connected':'disconnected'}</p></div>${btn('Reconnect encoder-to-decoder cable','id="fix"')}<div id="cable"></div>`;
  root.querySelector('#fix').onclick=()=>{connected=true;root.querySelector('#cable').innerHTML=`<div class="stage">After repair: cross-attention ${D.DECODER.layers[0].cross?'connected':'missing'} in both decoder layers.</div>`;if(D.judgeCable({before:!!C.WITHOUT_MEMORY.layers[0].cross,after:connected&&!!D.DECODER.layers[0].cross,memoryUsed:true}))finish(ctx,'The cable now carries encoder memory into the decoder.');};
  inspect(ctx,'Cut cable',`With memory = cross attention ${!!D.DECODER.layers[0].cross}<br>Without memory = cross attention ${!!C.WITHOUT_MEMORY.layers[0].cross}`);
 }
 if(n===8){
  const roles={encoder:'',decoder:'',swapped:true};
  root.innerHTML=`<p>The department labels have been swapped. The encoder should read the source; the decoder should write the output. Put the names back.</p><div class="panel-row"><button class="stage" id="a">Department A: ${roles.encoder||'unknown'}</button><button class="stage" id="b">Department B: ${roles.decoder||'unknown'}</button></div>${btn('Restore the department jobs','id="fix"')}`;
  root.querySelector('#fix').onclick=()=>{roles.encoder='source reader';roles.decoder='output writer';roles.swapped=false;root.querySelector('#a').textContent='Encoder: source reader';root.querySelector('#b').textContent='Decoder: output writer';if(D.judgeRoles(roles))finish(ctx,'The departments are back in their correct roles.');};
  inspect(ctx,'Department roles','Encoder = source reader. Decoder = output writer.');
 }
 if(n===9){
  const state={encoder:true,decoder:true,memory:false,decoderLayers:2,stopped:true};
  root.innerHTML=`<p>Design the complete machine. It needs an encoder, a two-layer decoder and an unbroken memory belt between them.</p><div class="panel-row"><label class="toggle"><input id="enc" type="checkbox" checked> Encoder built</label><label class="toggle"><input id="dec" type="checkbox" checked> Decoder built</label><label class="toggle"><input id="mem" type="checkbox"> Memory belt connected</label></div><p>Decoder layers: 2</p>${btn('Test whole factory','id="test"')}<div id="out"></div>`;
  root.querySelector('#enc').onchange=e=>state.encoder=e.target.checked;root.querySelector('#dec').onchange=e=>state.decoder=e.target.checked;root.querySelector('#mem').onchange=e=>state.memory=e.target.checked;
  root.querySelector('#test').onclick=()=>{if(D.judgeDesign(state)){root.querySelector('#out').innerHTML=`<div class="stage">${D.TOKENS.join(' → ')}</div>`;finish(ctx,'The complete factory passes its design test.');}else ctx.mistake('Build both departments and connect the encoder memory belt to the decoder.');};
  inspect(ctx,'Whole-machine design',JSON.stringify({encoderLayers:D.ENCODER.layers.length,decoderLayers:D.DECODER_LAYERS.length,memory:D.ENCODER.memory,output:D.TOKENS}));
 }
 if(n===10){
  const state={encoder:true,decoder:true,memory:true,decoderLayers:2,stopped:true,source:'hello',output:'ahoy',modernNote:true};
  root.innerHTML=`<p>Grand inspection: run the original encoder–decoder Transformer and check the source, output and stopping marker.</p>${btn('Run the complete Transformer','id="run"')}<div id="final"></div><div class="stage"><b>Modern model note</b><p>Modern chatbots such as GPT-style models are usually decoder-only. The encoder–decoder design taught here is the original Transformer and is still used in translation models.</p></div>`;
  root.querySelector('#run').onclick=()=>{root.querySelector('#final').innerHTML=`<div class="stage"><b>Source</b>${D.SOURCE_TEXT}<br><b>Output</b>${D.TOKENS.join(' ')}<p>End marker: ${esc(D.TOKENS.at(-1))}</p></div>`;if(D.judgeMastery(state))finish(ctx,'The whole factory works: the encoder reads “hello”, and the decoder writes “ahoy” before stopping.');};
  inspect(ctx,'Complete Transformer trace',JSON.stringify({encoderMemory:D.ENCODER.memory,decoderLayers:D.ATTENTION_LINKS,generation:D.GENERATION.steps.map(s=>({input:s.input,next:C.TOKENIZER.itos[s.nextId]}))}));
 }
}
