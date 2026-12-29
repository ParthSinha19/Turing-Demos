import { LEVEL_NOTES, MISSION_NOTES } from './content/teacher.js';
import { LEVELS } from './content/levels.js';
import { missionsFor } from './content/missions.js';

const list = (title, items) => `<h3>${title}</h3><ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;
const stages = [
  ['1 Welcome', 'Arrival, level choice, walking tour with a practice mission'], ['2 Briefing', 'Mission Board: aim, data, success and finishing conditions'], ['3 Discovery', 'Explore training examples only'], ['4 Preparation', 'Sort, label, clean and choose features'], ['5 Training', 'A real decision tree or nearest-neighbour model is fitted and drawn'], ['6 Testing', 'Predictions on examples never used for training'], ['7 Investigation', 'Theories about mistakes, checked against the training data'], ['8 Improve', 'Change, retrain, compare'], ['9 Cluster Garden', 'k-means grouping without labels (Years 3+)'], ['10 New missions', 'Unlock one after another'], ['11 Final challenge', 'Independent mission with no clues preselected'], ['12 Report', 'Printable record of decisions and results'],
];

document.getElementById('nav').innerHTML = Object.values(LEVELS).map((l) => `<a href="#${l.id}">${l.name}</a>`).join('');
document.getElementById('notes').innerHTML = `<h2>How the game runs</h2><table>${stages.map(([a, b]) => `<tr><th>${a}</th><td>${b}</td></tr>`).join('')}</table>
<p>A mission is finished when the pupil has tested, filed a case, changed something and re-tested, and has either reached the goal or run three experiments. <b>Assess the process, not the highest score.</b> Every report ends with a five-point research-process checklist and a comment box.</p>
<p>Progress is stored in this browser only, one profile per name and level. Print reports before clearing browser data.</p>` + Object.values(LEVELS).map((l) => {
  const n = LEVEL_NOTES[l.id];
  return `<h2 id="${l.id}">${l.emoji} ${l.name} (${l.years})</h2><p>${n.summary}</p>${list('Learning objectives', n.objectives)}${list('Concepts covered', n.concepts)}${list('Expected outcomes', n.outcomes)}
  <h3>Suggested lesson timing</h3><table>${n.timings.map(([a, m]) => `<tr><td>${a}</td><td>${m} min</td></tr>`).join('')}</table>
  ${list('Common misconceptions', n.misconceptions)}${list('Support', n.support)}${list('Extension', n.extend)}${list('Assessment opportunities', n.assessment)}${list('Discussion questions', n.discuss)}${list('What to look for', n.watch)}
  <h3>Mission by mission</h3>${missionsFor(l.id).map((m) => {
    const [objective, watch, mins, question, extend, concepts, misconception] = MISSION_NOTES[m.id];
    return `<article><h3>${m.icon} ${m.title}</h3><p><b>Objective:</b> ${objective}</p><p><b>Concepts:</b> ${concepts}</p><p><b>Expected outcome:</b> pupils can ${m.need.toLowerCase()} with a model they built, and explain one result.</p><p><b>Timing:</b> about ${mins} minutes</p><p><b>What is going on:</b> ${watch}</p><p><b>Likely misconception:</b> ${misconception}</p><p><b>Support:</b> ${n.support[0]}. <b>Extension:</b> ${extend}</p><p><b>Assess:</b> ${n.assessment[missionsFor(l.id).indexOf(m) % n.assessment.length]}</p><p><b>Discuss:</b> ${question}</p></article>`;
  }).join('')}`;
}).join('');
