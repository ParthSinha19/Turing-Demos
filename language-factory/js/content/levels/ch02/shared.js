import { esc, vectorHTML } from '../../../ui/kit.js';
import { DIMENSIONS, WORDS, EMBEDDINGS, similarity, neighbours, makeSwappedTable, collapsedTable, judgeMap, judgeVector, judgeVectorId, judgeNeighbourPair, judgeCompare, judgeLookup, judgeRepair, judgeDistinct, judgeDesign, judgeMastery } from './data.js';

const btn=(text,attrs='')=>`<button class="btn small" type="button" ${attrs}>${text}</button>`;
const select=(id,items,selected)=>`<select id="${id}" aria-label="${id}" style="min-height:48px;padding:8px 12px;border:3px solid var(--line);border-radius:12px;font:inherit;background:#fff">${items.map(x=>`<option value="${esc(x)}" ${x===selected?'selected':''}>${esc(x)}</option>`).join('')}</select>`;
const finish=(ctx,msg)=>{ctx.good(msg);ctx.success({message:msg});};
const inspector=(ctx,title,html)=>ctx.setInspector(()=>`<h4>🔬 ${esc(title)}</h4>${html}`);
const showVector=(v)=>vectorHTML(v,DIMENSIONS);

export function mountChapter2(ctx,n){
 const root=ctx.el;
 if(n===1){
   const placements={};let active='cat';
   const render=()=>{root.innerHTML=`<p><b>Tap a word, then place it in the right area.</b></p><div class="panel-row" id="words">${['cat','dog','car','table'].map(w=>`<button class="btn small ${active===w?'selected':''}" data-word="${w}" type="button">${w} ${placements[w]?'✓':''}</button>`).join('')}</div><div class="panel-row" style="margin-top:14px"><button class="btn" data-zone="animals">🐾 Animals</button><button class="btn" data-zone="things">⚙️ Things</button></div><p id="status" aria-live="polite">Place all four words. Similar meanings belong near each other.</p>`;
    root.querySelectorAll('[data-word]').forEach(b=>b.onclick=()=>{active=b.dataset.word;ctx.sfx.click();render();});
    root.querySelectorAll('[data-zone]').forEach(b=>b.onclick=()=>{placements[active]=b.dataset.zone;ctx.sfx.click();if(Object.keys(placements).length===4){if(judgeMap(placements))finish(ctx,'Great map! The animal words share an area, away from cars and furniture.');else ctx.mistake('Look at the word you just placed. Cars and tables are not animals.');}else{active=['cat','dog','car','table'].find(w=>!placements[w])||active;render();}});
    inspector(ctx,'Word map',JSON.stringify(placements));};render();
 }
 if(n===2){
   const target='cat';const options=['dog','rabbit','horse','car','chair'];
   root.innerHTML=`<p>Tap <b>cat</b>'s closest meaning neighbour. The machine checks the real cosine similarity.</p><div class="panel-row">${options.map(w=>`<button class="btn" data-word="${w}" type="button">${w}</button>`).join('')}</div><div id="neighbours" class="stage"><b>Closest neighbours:</b> ${neighbours(target).map(x=>`${x.word}`).join(' · ')}</div>`;
   root.querySelectorAll('[data-word]').forEach(b=>b.onclick=()=>{const w=b.dataset.word;if(judgeNeighbourPair(target,w))finish(ctx,`Yes! ${w} and ${target} sit very close in the meaning space.`);else ctx.mistake(`${w} is not the closest match. Compare its meaning dials with cat.`);});
   inspector(ctx,'Cosine neighbours',neighbours(target).map(x=>`${x.word}: ${x.score.toFixed(3)}`).join('<br>'));
 }
 if(n===3||n===4){
   const target=n===3?'dog':'rabbit';const targetV=EMBEDDINGS[target].slice();let v=n===3?[.5,.5,.5,.5]:[.5,.5,.5,.5];let stamped=false;
   const render=()=>{root.innerHTML=`<p>${n===3?'Set the dials until the dog lands on its target.':'Build the rabbit vector, then stamp it into the vocabulary book.'}</p><div id="dials">${DIMENSIONS.map((d,i)=>`<label class="toggle" style="display:grid;grid-template-columns:110px 1fr 44px;gap:10px"><span>${d}</span><input type="range" min="0" max="1" step="0.05" value="${v[i]}" data-i="${i}" aria-label="${d}"><b id="v${i}">${v[i].toFixed(2)}</b></label>`).join('')}</div><div class="stage"><b>Your vector</b><div id="vector"></div></div>${n===4?`<p>Token ID: <b>6</b> (four special pages, then cat, dog, rabbit).</p>${btn('Stamp vector','id="stamp"')}`:''}`;
    root.querySelectorAll('[data-i]').forEach(r=>r.oninput=()=>{v[+r.dataset.i]=+r.value;root.querySelector(`#v${r.dataset.i}`).textContent=(+r.value).toFixed(2);root.querySelector('#vector').innerHTML=showVector(v);});
    root.querySelector('#vector').innerHTML=showVector(v);
    if(n===3){root.querySelectorAll('input').forEach(x=>x.addEventListener('change',()=>{if(judgeVector(v,EMBEDDINGS.dog)){finish(ctx,'The dog vector matches its target. Each dial adds one part of meaning.');}}));}
    else root.querySelector('#stamp').onclick=()=>{if(judgeVectorId(v,6)){if(!stamped){stamped=true;finish(ctx,'Stamped! The vector is now stored under the rabbit token ID.');}}else ctx.mistake('Check the four dials against the rabbit target before stamping.');};
    inspector(ctx,'Vector values',JSON.stringify(v));};render();
 }
 if(n===5){
   root.innerHTML=`<p>Choose two words that are most alike. The score changes as you choose.</p><div class="panel-row"><label>First word ${select('a',WORDS,'cat')}</label><label>Second word ${select('b',WORDS,'car')}</label></div><div class="stage"><div id="score" style="font:700 1.5rem var(--font-head)"></div><div class="meter"><i id="meter"></i></div>${btn('Compare this pair','id="compare"')}</div>`;
   const update=()=>{const a=root.querySelector('#a').value,b=root.querySelector('#b').value,s=similarity(a,b);root.querySelector('#score').textContent=`Similarity: ${s.toFixed(2)}`;root.querySelector('#meter').style.width=`${Math.max(0,s)*100}%`;};
   root.querySelector('#a').onchange=update;root.querySelector('#b').onchange=update;update();root.querySelector('#compare').onclick=()=>{const a=root.querySelector('#a').value,b=root.querySelector('#b').value;if(judgeCompare(a,b))finish(ctx,'Correct: cat and dog are the closest pair in this comparison.');else ctx.mistake('Try the pair with the strongest shared animal and friendly signals.');};
   inspector(ctx,'Similarity function','cosine(vectorA, vectorB)');
 }
 if(n===6){
   root.innerHTML=`<p>Try a word from the safe list, or type an invented word. The lookup table will show whether it has a vector.</p><div class="panel-row">${['cat','dog','car','moonmelon'].map(w=>`<button class="btn small" data-word="${w}" type="button">${w}</button>`).join('')}</div><label for="query">Your word</label><input id="query" value="moonmelon" maxlength="24" style="font:inherit;padding:10px;border:3px solid var(--line);border-radius:12px;width:100%"><div class="stage" id="result" aria-live="polite">Not looked up yet.</div>${btn('Look it up','id="lookup"')}`;
   root.querySelectorAll('[data-word]').forEach(b=>b.onclick=()=>{root.querySelector('#query').value=b.dataset.word;});
   root.querySelector('#lookup').onclick=()=>{const word=root.querySelector('#query').value.trim().toLowerCase();const known=!!EMBEDDINGS[word];root.querySelector('#result').innerHTML=known?`<b>${esc(word)}</b> has a vector. Nearest: ${neighbours(word,EMBEDDINGS,1)[0]?.word||'—'}.`:`<b>${esc(word||'(empty)')}</b> links to the special token <code>&lt;unk&gt;</code>. It has no saved meaning vector yet.`;if(judgeLookup(word,known))finish(ctx,'Exactly. An unseen word uses the unknown-token link, <unk>, until the vocabulary learns it.');else ctx.mistake('Try the invented word moonmelon to see the unknown-token link.');};
   inspector(ctx,'Lookup table',WORDS.map((w,i)=>`${w} → ${i+4}`).join('<br>'));
 }
 if(n===7){
   let table=makeSwappedTable();let selected=null;
   const render=()=>{root.innerHTML=`<p>Two rows have been swapped. Tap one word, then the word it should exchange places with.</p><div class="panel-row">${WORDS.map(w=>`<button class="btn small ${selected===w?'selected':''}" data-word="${w}" type="button">${w}</button>`).join('')}</div><div class="stage"><b>Meaning table preview</b><div>${WORDS.map(w=>`<div>${w}: ${table[w].map(x=>x.toFixed(2)).join(' · ')}</div>`).join('')}</div></div>`;
    root.querySelectorAll('[data-word]').forEach(b=>b.onclick=()=>{if(!selected){selected=b.dataset.word;render();return;}const a=selected,z=b.dataset.word;[table[a],table[z]]=[table[z],table[a]];selected=null;if(judgeRepair(table))finish(ctx,'The mixed-up rows are back in the right places. Cat is near dog again.');else{ctx.sfx.click();render();}});};render();inspector(ctx,'Broken rows','cat and car have exchanged vectors.');
 }
 if(n===8){
   const table=collapsedTable();let fixed=new Set();
   root.innerHTML=`<p>Every word has the same vector, so the machine cannot tell them apart. Give the cat and car different signals.</p><div class="panel-row"><button class="btn" id="cat">🐈 Give cat an animal signal</button><button class="btn" id="car">🚗 Give car a vehicle signal</button></div><div class="stage" id="table">${WORDS.map(w=>`<div>${w}: ${table[w].map(x=>x.toFixed(1)).join(' · ')}</div>`).join('')}</div>`;
   const refresh=()=>{root.querySelector('#table').innerHTML=WORDS.map(w=>`<div>${w}: ${table[w].map(x=>x.toFixed(1)).join(' · ')}</div>`).join('');if(judgeDistinct(table))finish(ctx,'The identical twins are fixed. Different words now have different vectors.');};
   root.querySelector('#cat').onclick=()=>{table.cat=EMBEDDINGS.cat.slice();fixed.add('cat');refresh();};root.querySelector('#car').onclick=()=>{table.car=EMBEDDINGS.car.slice();fixed.add('car');refresh();};inspector(ctx,'Collapsed table','Every row started as [0.5, 0.5, 0.5, 0.5].');
 }
 if(n===9){
   const pairs=[['cat','dog'],['car','bicycle'],['rabbit','horse'],['cat','car']];let marked=new Set();
   root.innerHTML=`<p>Inspect the meaning map. Mark the four relationships that match the designed vectors.</p><div class="stage">${pairs.map(([a,b],i)=>`<button class="btn small" data-pair="${i}" type="button">${a} ↔ ${b}</button>`).join('')}</div><div id="map-status">0 / 4 checked</div>${btn('Test my map','id="test"')}`;
   root.querySelectorAll('[data-pair]').forEach(b=>b.onclick=()=>{const i=+b.dataset.pair;marked.has(i)?marked.delete(i):marked.add(i);b.classList.toggle('selected');root.querySelector('#map-status').textContent=`${marked.size} / 4 checked`;});
   root.querySelector('#test').onclick=()=>{const table=EMBEDDINGS;const ok=judgeDesign(table)&&marked.has(0)&&marked.has(1)&&marked.has(2)&&!marked.has(3);if(ok)finish(ctx,'Your map keeps similar words close and different meanings apart.');else ctx.mistake('Three pairs belong together, but cat and car should stay far apart.');};inspector(ctx,'Designed meaning map',Object.entries(EMBEDDINGS).map(([w,v])=>`${w}: [${v.join(', ')}]`).join('<br>'));
 }
 if(n===10){
   let table=makeSwappedTable();let a=null,id=5,near='cat';
   root.innerHTML=`<p>Master the meaning table: find dog by its ID, choose its nearest neighbour, then repair the swapped rows.</p><div class="panel-row"><label>Token ID ${select('id',[4,5,6,7,8,9,10,11],5)}</label><label>Nearest to dog ${select('near',WORDS,'cat')}</label></div><div class="panel-row" id="swap">${btn('Swap cat and car rows','id="repair"')}</div><div class="stage" id="rows"></div>${btn('Inspect and finish','id="finish"')}`;
   const show=()=>root.querySelector('#rows').innerHTML=`${WORDS.map(w=>`<div>${w}: ${table[w].map(v=>v.toFixed(2)).join(' · ')}</div>`).join('')}`;show();
   root.querySelector('#repair').onclick=()=>{[table.cat,table.car]=[table.car,table.cat];show();};
   root.querySelector('#finish').onclick=()=>{id=root.querySelector('#id').value;near=root.querySelector('#near').value;if(judgeMastery(table,id,near))finish(ctx,'Mastery complete: the ID, neighbour and repaired table all agree.');else ctx.mistake('Check the ID book, the nearest word and the cat/car rows.');};inspector(ctx,'Mastery inspection','Lookup ID 5, calculate cosine neighbours, and restore the table.');
 }
}
