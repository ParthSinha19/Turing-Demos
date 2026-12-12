import {buildGraph} from '../js/core/graph.js';
import {cityMap} from '../js/maps/cityMap.js';
import {runProgram} from '../js/core/vm.js';
import {loadSolution} from '../js/blocks/definitions.js';
import {checkProgram} from '../js/levels/checks.js';
const g=buildGraph(cityMap); let fail=0;
const t=(name,sol,type,cfg)=>{ cfg={twoWay:true,blocked:new Set(),...cfg}; const r=runProgram(g,loadSolution(sol,false),cfg); const c=checkProgram({type},g,cfg,r); if(!c.ok){fail++;} console.log(c.ok?'PASS':'FAIL',name,c.msgs[0].text.slice(0,90)); };
t('nb','neighbours','neighbours',{start:'TH'});
t('bfs','bfs','bfs',{start:'FS',goal:'FE'});t('bfs2','bfs','bfs',{start:'DE',goal:'ST',blocked:new Set(['FA-HO'])});
t('dfs','dfs','dfs',{start:'DE',goal:'RE'});
t('dij','dijkstra','dijkstra',{start:'DE',goal:'CC'});t('astar','astar','astar',{start:'DE',goal:'CC'});
t('flood','flood','flood',{start:'PO',blocked:new Set(['PA-TH','PO-SC','GA-LI','TR-ST','CC-ST'])});
t('loop+','loop','loop',{start:'TH'});t('loop-','loop','loop',{start:'PO',blocked:new Set(['PA-TH','PO-SC','GA-LI','TR-ST','PA-TR','CC-ST','CC-TR'])});
t('prim','prim','prim',{start:'PO',blocked:new Set()});
// wrong programs
const r=runProgram(g,loadSolution('dfs'),{start:'FS',goal:'FE',twoWay:true}); console.log('bfs-with-stack ->',checkProgram({type:'bfs'},g,{start:'FS',goal:'FE',twoWay:true,blocked:new Set()},r).msgs[0].text.slice(0,80));
process.exit(fail?1:0);
