import { buildGraph, validateMap } from './core/graph.js';
import { cityMap } from './maps/cityMap.js';
import { validateLevels } from './levels/index.js';
import { CityRenderer } from './render/cityRenderer.js';
import { Game } from './game/game.js';

const g = buildGraph(cityMap);
const problems = [...validateMap(cityMap), ...validateLevels(g)];
if (problems.length) { console.error('Content errors:\n' + problems.join('\n')); document.body.insertAdjacentHTML('afterbegin', `<pre style="position:fixed;z-index:99;background:#300;color:#fcc;padding:12px;top:0">${problems.join('\n')}</pre>`); }
const renderer = new CityRenderer(document.getElementById('city'), g, cityMap, {});
window.game = new Game({ g, map: cityMap, renderer });
