import {buildGraph,validateMap} from '../js/core/graph.js'; import {cityMap} from '../js/maps/cityMap.js';
import {allLevels,validateLevels,resolveCfg} from '../js/levels/index.js'; import * as A from '../js/core/algorithms.js';
import {runProgram} from '../js/core/vm.js'; import {loadSolution} from '../js/blocks/definitions.js'; import {checkProgram} from '../js/levels/checks.js';
const g=buildGraph(cityMap); let fails=0; const bad=(m)=>{console.log('FAIL',m);fails++;};
const e1=validateMap(cityMap).concat(validateLevels(g)); e1.forEach(bad);
for(const lv of allLevels()){
  const cfgs=[['cfg',lv.cfg],['challenge',lv.challenge?.cfg]].filter(x=>x[1]);
  for(const [nm,raw] of cfgs){ const c=resolveCfg(g,raw);
    if(lv.algo&&A.ALGOS[lv.algo]){ const t=A.ALGOS[lv.algo](g,c); if(!t.steps.length) bad(lv.id+nm+' empty trace'); if(c.goal&&['bfs','dfs','dijkstra','astar'].includes(lv.algo)&&!t.found) bad(lv.id+nm+' goal unreachable'); }
    const b=lv.play?.blocks; if(b){ const r=runProgram(g,loadSolution(b.solution),c); const ck=checkProgram(b.check,g,c,r); console.log(ck.ok?'ok  ':'FAIL',lv.id,nm,ck.msgs[0].text.slice(0,70)); if(!ck.ok) fails++; }
  }
  if(lv.stages){ const S=lv.stages, c={start:S.route.start,goal:S.route.goal,blocked:new Set(S.storm),twoWay:true};
    console.log('storm comps',A.components(g,c).map(x=>x.length));
    const k=A.kruskal(g,c,{includeBlocked:true,preJoined:new Set([...g.edges.keys()].filter(x=>!c.blocked.has(x)))}); console.log('repair',k.chosen,k.total,k.steps.length);
    const c3={...c,blocked:new Set(S.storm.filter(x=>!k.chosen.includes(x)))}; const d=A.dijkstra(g,c3); console.log('route',d.path?.join('>'),d.cost);
    if(!d.found)bad('final route'); const r=runProgram(g,loadSolution('dijkstra'),c3); const ck=checkProgram(S.routeCheck,g,c3,r); console.log(ck.ok?'ok  ':'FAIL','final blocks'); if(!ck.ok)fails++; }
}
console.log(fails?'FAILURES '+fails:'ALL LEVEL TESTS PASS'); process.exit(fails?1:0);
