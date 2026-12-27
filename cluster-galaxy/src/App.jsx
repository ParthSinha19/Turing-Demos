import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { ALIENS, FEATURE_KEYS, FEATURE_META, STAGES, STAGE4_TRAIN, STAGE4_TEST, STAGE5_TRAIN, STAGE5_TEST, featureValue, humanFeatureValue } from './data/aliens.js';
import { trainKModes, predictCluster, matchMessage } from './cluster.js';
import Signature from './Signature.jsx';
import StuckHelper from './StuckHelper.jsx';

import Stage from './world/Stage.jsx';
import Intro from './Intro.jsx';
import PlanetView from './world/PlanetView.jsx';
import { LEVELS } from './data/curriculum.js';
import { useMedia } from './useMedia.js';

const SAVE_KEY = 'cluster-galaxy-save-v1';
const groupPaint = ['#72e8df', '#ff90c8', '#b7ef72', '#ffc96b', '#a99aff'];
let gameMuted = true;
let audioContext;
// Missions completed so far, and whether a pop-up is covering the mission.
const MissionContext = createContext({ completedCount: 0, modalOpen: false });

function loadCompleted() {
  try {
    const stored = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (!Array.isArray(stored?.completed)) return [];
    return [...new Set(stored.completed.filter((n) => Number.isInteger(n) && n >= 1 && n <= 5))];
  } catch { return []; /* local progress is optional; the game still works without it */ }
}

function playSound(kind = 'tap') {
  if (gameMuted || typeof window === 'undefined') return;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  try {
    audioContext ||= new AudioContextClass();
    if (audioContext.state === 'suspended') audioContext.resume();
    const notes = kind === 'complete' ? [523, 659, 784] : kind === 'success' ? [659, 880] : kind === 'train' ? [392, 523] : [520];
    notes.forEach((frequency, index) => {
      const start = audioContext.currentTime + index * (kind === 'complete' ? .075 : .045);
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = kind === 'tap' ? 'sine' : 'triangle';
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(.0001, start);
      gain.gain.exponentialRampToValueAtTime(kind === 'tap' ? .018 : .035, start + .012);
      gain.gain.exponentialRampToValueAtTime(.0001, start + .13);
      oscillator.connect(gain); gain.connect(audioContext.destination);
      oscillator.start(start); oscillator.stop(start + .14);
    });
  } catch { /* audio is decorative; gameplay never depends on it */ }
}

function Icon({ name, size = 18 }) {
  const shared = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  const paths = {
    scan: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5M4 10.5h13M10.5 4v13"/></>,
    sort: <><path d="M4 6h16M7 12h10M10 18h4"/><path d="m18 9 2 3-2 3"/></>,
    cluster: <><circle cx="7" cy="8" r="3"/><circle cx="17" cy="7" r="2"/><circle cx="14" cy="17" r="3"/><path d="M9 10 12 14M15 8l-1 6M10 7l5 0"/></>,
    lab: <><path d="M9 3h6M10 3v7l-5 8a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-8V3"/><path d="M8 16h8"/></>,
    star: <path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>,
    back: <><path d="m14 5-7 7 7 7"/><path d="M7 12h14"/></>,
    book: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z"/><path d="M4 5.5v14A2.5 2.5 0 0 1 6.5 17H20"/><path d="M8 7h8M8 10h7"/></>,
    speaker: <><path d="M4 10v4h4l5 4V6l-5 4z"/><path d="M17 9a5 5 0 0 1 0 6M19 6a9 9 0 0 1 0 12"/></>,
    mute: <><path d="M4 10v4h4l5 4V6l-5 4z"/><path d="m17 9 4 6m0-6-4 6"/></>,
    arrow: <><path d="M4 12h15M13 5l7 7-7 7"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    lock: <><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    close: <><path d="m6 6 12 12M18 6 6 18"/></>,
    info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7h.01"/></>,
    spark: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/></>,
    edit: <><path d="m4 16.5-.8 4.3 4.3-.8L19 8.5 15.5 5z"/><path d="m13.5 7 3.5 3.5"/></>,
    trash: <><path d="M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V4h6v3"/></>,
    refresh: <><path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.5 9a7 7 0 0 1 12-2L20 12M4 12l2.5 5a7 7 0 0 0 12-2"/></>,
    ship: <><path d="M12 3c4 2 6 6 6 11l-6 6-6-6c0-5 2-9 6-11z"/><circle cx="12" cy="10" r="2"/><path d="m6 14-3 2 1 4 5-2M18 14l3 2-1 4-5-2"/></>,
  };
  return <svg {...shared}>{paths[name] || paths.spark}</svg>;
}

const aShape = (shape) => `${shape === 'oval' ? 'an' : 'a'} ${shape}`;

function Alien({ alien, size = 'md', selected = false, onClick, draggable = false, onDragStart, compact = false, showName = true }) {
  if (!alien) return null;
  const isRound = alien.shape === 'round';
  const bodyPath = alien.shape === 'round'
    ? 'M24 48 C24 30 36 20 50 20 C66 20 78 32 78 49 C78 66 66 78 50 78 C35 78 24 66 24 48Z'
    : alien.shape === 'oval'
      ? 'M31 50 C31 30 37 20 50 20 C63 20 69 30 69 50 C69 68 63 78 50 78 C37 78 31 68 31 50Z'
      : alien.shape === 'triangle'
        ? 'M50 17 C53 17 55 21 58 27 L78 64 C82 71 78 78 70 78 H30 C22 78 18 71 22 64 L42 27 C45 21 47 17 50 17Z'
        : 'M29 27 H71 Q79 27 79 35 V65 Q79 73 71 73 H29 Q21 73 21 65 V35 Q21 27 29 27Z';
  const eyePositions = alien.eyes === 1 ? [50] : alien.eyes === 2 ? [40, 60] : [33, 50, 67];
  const eyeY = alien.shape === 'triangle' ? 48 : alien.shape === 'square' ? 47 : 46;
  const Tag = onClick || draggable ? 'button' : 'span';
  return (
    <Tag
      type={Tag === 'button' ? 'button' : undefined}
      role={Tag === 'button' ? undefined : 'img'}
      className={`alien-card alien-card--${size} ${selected ? 'is-selected' : ''} ${compact ? 'alien-card--compact' : ''}`}
      onClick={onClick}
      draggable={draggable}
      onDragStart={onDragStart}
      aria-label={`${alien.name}, ${humanFeatureValue(alien, 'color')} ${humanFeatureValue(alien, 'shape')} alien`}
    >
      <svg className="alien-art" viewBox="0 0 100 100" role="img" aria-label={`${alien.name} alien illustration`}>
        {alien.antennae && <g className="alien-antennae"><path d="M43 24 Q39 13 32 12"/><path d="M57 24 Q61 13 68 12"/><circle cx="31" cy="11" r="3.2"/><circle cx="69" cy="11" r="3.2"/></g>}
        {alien.wings && <g className="alien-wings"><path d="M29 43 C12 33 9 45 18 59 C22 65 27 65 31 61Z"/><path d="M71 43 C88 33 91 45 82 59 C78 65 73 65 69 61Z"/></g>}
        <path className="alien-body" d={bodyPath} fill={alien.colorHex}/>
        <path d={isRound ? 'M31 35 Q40 25 50 27' : 'M34 34 Q44 28 50 27'} className="alien-shine"/>
        {alien.spots && <g className="alien-spots"><circle cx="34" cy="58" r="3"/><circle cx="67" cy="61" r="2.4"/><circle cx="64" cy="34" r="2"/></g>}
        <g className="alien-eyes">{eyePositions.map((x, i) => <g key={i}><ellipse cx={x} cy={eyeY} rx={alien.eyes === 3 ? 4.2 : 5.2} ry="6" fill="#fffdf8"/><ellipse cx={x + 1} cy={eyeY + 1} rx="2.3" ry="3.2" fill="#242044"/><circle cx={x + 1.5} cy={eyeY - 0.5} r=".9" fill="white"/></g>)}</g>
        <path className="alien-mouth" d={alien.mark % 2 === 0 ? 'M44 59 Q50 64 56 59' : 'M45 60 Q50 57 55 60'}/>
        {alien.cheek && <g className="alien-cheeks"><ellipse cx="33" cy="57" rx="4" ry="2.3"/><ellipse cx="67" cy="57" rx="4" ry="2.3"/></g>}
        {alien.mark === 1 && <path className="alien-mark" d="M43 31 Q50 26 57 31"/>}
        {alien.mark === 2 && <path className="alien-mark" d="M46 68l4-4 4 4"/>}
      </svg>
      {showName && <span className="alien-name">{alien.name}</span>}
      {selected && <span className="alien-selected-check"><Icon name="check" size={12}/></span>}
    </Tag>
  );
}

function SpaceShip({ large = false }) {
  return <svg className={`ship-art ${large ? 'ship-art--large' : ''}`} viewBox="0 0 240 200" aria-label="The Discovery spaceship" role="img">
    <defs><linearGradient id="shipGlass" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#a0f6f3"/><stop offset="1" stopColor="#7e8cff"/></linearGradient><linearGradient id="shipBody" x1="0" x2="1"><stop offset="0" stopColor="#eef0ff"/><stop offset="1" stopColor="#a5a9f8"/></linearGradient></defs>
    <ellipse cx="120" cy="174" rx="66" ry="9" fill="#8d7fff" opacity=".16"/>
    <path d="M90 111 45 145 58 91 91 81Z" fill="#f0a7e4" stroke="#514b91" strokeWidth="4" strokeLinejoin="round"/><path d="m150 111 45 34-13-54-33-10Z" fill="#8ee8e2" stroke="#514b91" strokeWidth="4" strokeLinejoin="round"/>
    <path d="M120 16C89 39 69 73 75 123c3 23 21 39 45 39s42-16 45-39c6-50-14-84-45-107Z" fill="url(#shipBody)" stroke="#514b91" strokeWidth="4"/>
    <path d="M120 31c-18 17-28 37-29 59h58c-1-22-11-42-29-59Z" fill="url(#shipGlass)" stroke="#514b91" strokeWidth="3"/>
    <circle cx="120" cy="67" r="13" fill="#faf8ff" stroke="#4b4783" strokeWidth="3"/><circle cx="116" cy="65" r="3.4" fill="#34305e"/><circle cx="125" cy="65" r="3.4" fill="#34305e"/><path d="M115 72q5 5 10 0" fill="none" stroke="#34305e" strokeWidth="2" strokeLinecap="round"/>
    <path d="M102 145 111 170 120 158 129 170 138 145" fill="#ffa86c" stroke="#514b91" strokeWidth="3" strokeLinejoin="round"/><path d="M108 151 114 163 120 153 126 163 132 151" fill="#fff0a1"/>
    <circle cx="83" cy="111" r="4" fill="#ffd37e"/><circle cx="157" cy="111" r="4" fill="#ffd37e"/>
    <path d="M90 123q-14 3-17 15M150 123q14 3 17 15" fill="none" stroke="#514b91" strokeWidth="3" strokeLinecap="round"/>
  </svg>;
}

function PlanetArt({ index = 0, locked = false, small = false }) {
  const palette = [ ['#5fe1d7','#638dff'], ['#ff9c71','#d66be6'], ['#fb8dc9','#7d75e7'], ['#8db0ff','#4e6bd2'], ['#ffc875','#c28af7'] ][index % 5];
  return <svg className={`planet-art ${small ? 'planet-art--small' : ''} ${locked ? 'planet-art--locked' : ''}`} viewBox="0 0 150 120" aria-hidden="true">
    <ellipse cx="76" cy="91" rx="49" ry="7" fill="#080b29" opacity=".3"/>
    <ellipse cx="75" cy="65" rx="57" ry="14" transform="rotate(-18 75 65)" fill="none" stroke={palette[0]} strokeWidth="5" opacity=".75"/>
    <circle cx="75" cy="60" r="35" fill={palette[1]}/>
    <path d="M49 47q14-15 29-2t26 0q8 7 4 19t-23 9-23 4-16-30Z" fill={palette[0]} opacity=".9"/>
    <path d="M52 34q15-12 25-6" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".46"/>
    <circle cx="61" cy="55" r="3" fill="#fff" opacity=".28"/><circle cx="92" cy="70" r="5" fill="#171940" opacity=".13"/>
    {locked && <g transform="translate(62 46)" fill="none" stroke="#f3f1ff" strokeWidth="3"><rect x="0" y="10" width="26" height="21" rx="4" fill="#292954"/><path d="M6 10V7a7 7 0 0 1 14 0v3"/></g>}
  </svg>;
}

function Captain({ children, compact = false }) {
  return <div className={`captain-note ${compact ? 'captain-note--compact' : ''}`}>
    <div className="captain-bot" aria-hidden="true"><svg viewBox="0 0 70 70"><path d="M35 8v7" stroke="#b9f6eb" strokeWidth="4" strokeLinecap="round"/><circle cx="35" cy="7" r="4" fill="#ffcf7b"/><rect x="11" y="17" width="48" height="39" rx="14" fill="#d7ddff" stroke="#7774c7" strokeWidth="3"/><rect x="17" y="24" width="36" height="24" rx="9" fill="#29294e"/><ellipse cx="27" cy="34" rx="4" ry="5" fill="#73eee0"/><ellipse cx="43" cy="34" rx="4" ry="5" fill="#73eee0"/><path d="M28 42q7 6 14 0" stroke="#73eee0" strokeWidth="2.5" fill="none" strokeLinecap="round"/><path d="M11 31 5 34v10l6 2M59 31l6 3v10l-6 2" fill="#b9bdf3" stroke="#7774c7" strokeWidth="2.5" strokeLinejoin="round"/><rect x="23" y="56" width="24" height="5" rx="2.5" fill="#a9aef0"/></svg></div>
    <div className="captain-speech"><div className="captain-name">CAPTAIN NOVA <span>• YOUR GUIDE</span></div><p>{children}</p></div>
  </div>;
}

function TeacherNote({ stage, onClose }) {
  const level = LEVELS[stage - 1];
  const { does, ask, watch, offscreen } = level.teacher;
  useEffect(() => {
    const close = (event) => event.key === 'Escape' && onClose();
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [onClose]);
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="help-modal teacher-note" role="dialog" aria-modal="true" aria-labelledby="teacher-title">
      <button className="icon-button modal-close" onClick={onClose} aria-label="Close teacher note"><Icon name="close"/></button>
      <div className="modal-kicker"><Icon name="book"/> TEACHER NOTE · MISSION {stage} · {STAGES[stage - 1].time.toUpperCase()}</div>
      <h2 id="teacher-title">{level.idea}</h2>
      <h3>Learning outcome</h3><p>“{level.outcome}”</p>
      <h3>The machine learning link</h3><p>{level.ml}</p>
      <h3>In the game</h3><p>{does}</p>
      <h3>Ask the class</h3><ul>{ask.map((q) => <li key={q}>{q}</li>)}</ul>
      <h3>Watch for</h3><p>{watch}</p>
      <h3>Away from the screen</h3><p>{offscreen}</p>
      <button className="button button--primary button--wide" onClick={onClose}>Close note</button>
    </section>
  </div>;
}

function Modal({ type, stage, onClose }) {
  if (!type) return null;
  const learning = type === 'learn';
  if (type === 'teacher') return <TeacherNote stage={stage} onClose={onClose}/>;
  const steps = {
    1: ['Look at the body shape of the star friend.', 'Tap a creature with the same body shape.', 'Light all three campfires.'],
    2: ['Pick a sorting rule at the bottom.', 'Tap a creature, then tap the gate it belongs to.', 'Finish two different rules.'],
    3: ['Tap a creature, then tap a campfire.', 'Add more campfires if you spot another pattern.', 'Say what you noticed and share it.'],
    4: ['Choose at least two features, then train.', 'Tap the village you think a late arrival belongs to, then ask the computer.', 'House three arrivals, change a setting and train again.'],
    5: ['Choose features that seem useful, then train.', 'House three late arrivals, change a setting and test again.', 'Send your field report.'],
  };
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="help-modal" role="dialog" aria-modal="true" aria-labelledby="help-title">
      <button className="icon-button modal-close" onClick={onClose} aria-label="Close help"><Icon name="close"/></button>
      <div className="modal-kicker"><Icon name={learning ? 'book' : 'spark'}/> {learning ? 'SCIENCE NOTEBOOK' : 'CAPTAIN NOVA’S GUIDE'}</div>
      <h2 id="help-title">{learning ? 'What am I learning?' : 'Let’s do this together.'}</h2>
      {learning ? <div className="learning-copy">
        {stage === 1 && <><p><b>Features</b> are details we can notice, like colour, shape or number of eyes.</p><p>AI can use features to look for things that are alike.</p></>}
        {stage === 2 && <><p>A <b>sorting rule</b> tells us where each thing should go. We choose the rule first.</p><p>Change the rule and the same collection may be organised in a new way.</p></>}
        {stage === 3 && <><p><b>Clustering</b> means finding groups of similar things when nobody has given the groups names.</p><p>There can be more than one useful way to group the same aliens.</p></>}
        {(stage === 4 || stage === 5) && <><p><b>Training</b> is when the computer builds groups using the features you selected.</p><p><b>Testing</b> means trying it on aliens it did not use for training. We can then change the settings and see what happens.</p><p>The computer notices patterns; people decide whether those patterns are useful.</p></>}
      </div> : <ol className="guide-steps">{steps[stage].map((step, i) => <li key={step}><span>{i + 1}</span>{step}</li>)}</ol>}
      <button className="button button--primary button--wide" onClick={onClose}>Got it, let’s explore <Icon name="arrow"/></button>
    </section>
  </div>;
}

function TopBar({ onMap, onHelp, onLearn, onTeacher, muted, setMuted, activeStage = 0, completedCount = 0 }) {
  return <header className="topbar">
    <button className="brand-mark" onClick={onMap} aria-label="Back to galaxy map"><span className="brand-emblem"><Icon name="spark" size={20}/></span><span>CLUSTER <b>GALAXY</b><small>GALACTIC DISCOVERY AGENCY</small></span></button>
    <div className="topbar-right">
      <div className="mini-progress"><span>MISSION LOG</span><div className="mini-progress-track"><i style={{ width: `${Math.min(100, completedCount / 5 * 100)}%` }}/></div><b>{completedCount}/5</b></div>
      {activeStage > 0 && <><button className="utility-button" onClick={onHelp}><Icon name="spark"/> <span>Show me how</span></button><button className="utility-button" onClick={onLearn}><Icon name="book"/> <span>What am I learning?</span></button><button className="utility-button" onClick={onTeacher} aria-label="Teacher note"><Icon name="info"/> <span>Teacher note</span></button></>}
      <button className="sound-button" onClick={() => { const next = !muted; gameMuted = next; setMuted(next); if (next === false) playSound('tap'); }} aria-label={muted ? 'Sound off. Turn sound on' : 'Sound on. Turn sound off'}><Icon name={muted ? 'mute' : 'speaker'} size={19}/></button>
    </div>
  </header>;
}

function GalaxyMap({ completed, onLaunch, onReset }) {
  return <div className="map-screen">
    <div className="map-heading"><div><div className="eyebrow"><span className="eyebrow-line"/> THE GALACTIC DISCOVERY AGENCY</div><h1>Your galaxy <em>awaits.</em></h1><p>Five missions are waiting. Take your time, explorer — every discovery counts.</p></div><div className="map-stat"><div className="map-stat-orb"><Icon name="star" size={26}/></div><div><b>{completed.length} of 5</b><span>missions complete</span></div></div></div>
    <div className="map-worlds"><PlanetView locked={STAGES.map((_, i) => i > 0 && !completed.includes(i))}/></div>
    <div className="galaxy-route galaxy-route--row">
      {STAGES.map((stage, i) => {
        const unlocked = i === 0 || completed.includes(i);
        const done = completed.includes(stage.id);
        return <button key={stage.id} className={`mission-planet mission-planet--${stage.colour} ${unlocked ? '' : 'is-locked'} ${done ? 'is-done' : ''} mission-planet--pos-${i + 1}`} onClick={() => unlocked && onLaunch(stage.id)} disabled={!unlocked} aria-label={`${stage.title}${done ? ', complete' : unlocked ? ', start mission' : ', locked'}`}>
          <span className="mission-badge"><Icon name={done ? 'check' : stage.icon} size={20}/></span>
          <div className="mission-info"><span className="mission-number">MISSION 0{stage.id} <i>{done ? 'COMPLETE' : !unlocked ? 'LOCKED' : stage.time.toUpperCase()}</i></span><b>{stage.title}</b><small>{LEVELS[i].idea}</small></div>
        </button>;
      })}
    </div>
    <div className="map-bottom"><div className="captain-note captain-note--map"><div className="captain-bot" aria-hidden="true"><svg viewBox="0 0 70 70"><rect x="11" y="17" width="48" height="39" rx="14" fill="#d7ddff" stroke="#7774c7" strokeWidth="3"/><rect x="17" y="24" width="36" height="24" rx="9" fill="#29294e"/><ellipse cx="27" cy="34" rx="4" ry="5" fill="#73eee0"/><ellipse cx="43" cy="34" rx="4" ry="5" fill="#73eee0"/><path d="M28 42q7 6 14 0" stroke="#73eee0" strokeWidth="2.5" fill="none" strokeLinecap="round"/><path d="M35 8v9" stroke="#b9f6eb" strokeWidth="4"/><circle cx="35" cy="7" r="4" fill="#ffcf7b"/></svg></div><div className="captain-speech"><div className="captain-name">CAPTAIN NOVA <span>• SHIP’S AI</span></div><p>{completed.length === 0 ? 'Our sensors are picking up something curious. Let’s land on Nova and take a closer look!' : completed.length === 5 ? 'Every mission complete, Chief Scientist! The galaxy has never looked so full of patterns.' : `Great work, explorer! ${completed.length} mission${completed.length === 1 ? '' : 's'} complete. Your next discovery is waiting just ahead.`}</p></div></div><div className="map-bottom-side"><span className="map-tip-label"><Icon name="info" size={15}/> YOUR MISSION LOG SAVES ON THIS DEVICE</span><button className="text-button" onClick={onReset}>Reset progress</button></div></div>
  </div>;
}

function StageHeader({ stage, onMap }) {
  const { completedCount } = useContext(MissionContext);
  return <div className="stage-header">
    <button className="back-to-map" onClick={onMap}><Icon name="back"/> Galaxy map</button>
    <div className="stage-heading"><div className={`stage-icon stage-icon--${stage.colour}`}><Icon name={stage.icon} size={22}/></div><div><div className="eyebrow">MISSION 0{stage.id} <span className="eyebrow-divider">/</span> {stage.planet.toUpperCase()}</div><h1>{stage.title}</h1><p>{stage.subtitle}</p></div></div>
    <div className="stage-meter"><div className="stage-meter-top"><span>EXPEDITION PROGRESS</span><b>{completedCount}/5</b></div><div className="stage-meter-track">{STAGES.map((s) => <i key={s.id} className={completedCount >= s.id || stage.id === s.id ? 'is-lit' : ''}/>)}</div></div>
  </div>;
}

function StoryScene({ stage, onStart }) {
  const { openTeacherNote } = useContext(MissionContext);
  const stories = {
    1: { title: 'The Great Scattering', body: 'A cosmic storm has swept across five worlds and split up the creature families. On Planet Nova the campfires have gone cold. Families here share a body shape. Can you bring them back together?', mission: 'Match the body shapes. Light three campfires.', label: 'FIRST CONTACT', colour: 'mint' },
    2: { title: 'The sorting gates of Tidy-9', body: 'The storm dumped creatures all over the research station. Its rescue gates can send them home, but a gate only works with a clear rule. The robot cannot choose one. You can.', mission: 'Choose a rule. Fill the gates. Then try another rule.', label: 'THE GREAT SPACE SORT', colour: 'orange' },
    3: { title: 'The lost villages of Mosaic', body: 'On Planet Mosaic the records blew away. Nobody knows which creatures lived together. There are no labels and no answer sheet, only clues.', mission: 'Light campfires. Build villages. Say what you noticed.', label: 'MYSTERY OF THE TRIBES', colour: 'pink' },
    4: { title: 'The ship computer wakes', body: 'There are too many creatures to sort by hand. Your ship’s computer can build villages from the features you choose. Then late arrivals will show whether its idea holds up.', mission: 'Choose features. Train. Test. Improve.', label: 'TRAIN, TEST & IMPROVE', colour: 'blue' },
    5: { title: 'The last mixed-up world', body: 'One world remains, far beyond the map. This time you lead the rescue. Build the villages, test them with newcomers, and report what you learned.', mission: 'Lead the experiment. Explain your discovery.', label: 'CHIEF GALAXY SCIENTIST', colour: 'gold' },
  };
  const story = stories[stage.id];
  return <div className="story-backdrop" role="presentation">
    <section className={`story-scene story-scene--${story.colour}`} role="dialog" aria-modal="true" aria-labelledby="story-title">
      <div className="story-scene-top"><div className="agency-stamp"><span className="stamp-dot"/><span>GALACTIC DISCOVERY AGENCY</span><b>MISSION BRIEFING / 0{stage.id}</b></div><span className="story-file-tag">NEW TRANSMISSION</span></div>
      <div className="story-scene-body"><div className="story-copy"><div className="eyebrow"><span className="eyebrow-line"/> {story.label}</div><h2 id="story-title">{story.title}</h2><p>{story.body}</p><div className="story-learn"><small>YOU WILL LEARN</small><b>{LEVELS[stage.id - 1].outcome}</b></div><div className="story-objective"><span><Icon name="star" size={17}/></span><div><small>YOUR MISSION</small><b>{story.mission}</b></div></div><div className="story-cta-row"><button className="button button--primary" onClick={onStart}>Begin mission <Icon name="arrow"/></button><button className="story-skip" onClick={onStart}>Skip story</button><button className="story-skip" onClick={openTeacherNote}>Teacher note</button></div></div>
        <div className="story-art"><PlanetView focus={stage.id - 1} mood="storm" label={`Planet ${stage.planet}, with its creatures tumbled by the storm`} fallback={<div className="story-art-planet"><PlanetArt index={stage.id - 1}/></div>}/><div className="story-transmission"><i/><span>PLANET {stage.planet.toUpperCase()} // MIXED UP</span></div></div></div>
      <div className="story-scene-bottom"><span>THE DISCOVERY · DEEP SPACE EXPLORATION VESSEL</span><span>NO TIMER. NO WRONG WAY TO BE CURIOUS.</span></div>
    </section>
  </div>;
}

function MissionShell({ stage, onMap, help, children }) {
  const { modalOpen } = useContext(MissionContext);
  const [storyOpen, setStoryOpen] = useState(() => {
    try { return localStorage.getItem(`cluster-galaxy-briefing-${stage.id}`) !== 'seen'; } catch { return true; }
  });
  const closeStory = () => {
    try { localStorage.setItem(`cluster-galaxy-briefing-${stage.id}`, 'seen'); } catch { /* story may be replayed next visit if storage is unavailable */ }
    setStoryOpen(false);
  };
  // Bring a full-screen 3D world into view once the briefing is out of the way.
  useEffect(() => {
    if (storyOpen) return undefined;
    const frame = requestAnimationFrame(() => document.querySelector('.nova-stage')?.scrollIntoView({ block: 'end' }));
    return () => cancelAnimationFrame(frame);
  }, [storyOpen]);
  return <div className="mission-screen"><StageHeader stage={stage} onMap={onMap}/>{children}<StuckHelper help={help} paused={storyOpen || modalOpen}/>{storyOpen && <StoryScene stage={stage} onStart={closeStory}/>}</div>;
}

function FeatureGlyph({ feature }) {
  if (feature === 'eyes') return <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M2.8 12s3.2-5 9.2-5 9.2 5 9.2 5-3.2 5-9.2 5-9.2-5-9.2-5Z" fill="none" stroke="currentColor" strokeWidth="1.7"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/><circle cx="12.8" cy="11.2" r=".8" fill="#fff"/></svg>;
  if (feature === 'wings') return <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M11 11C7 5 3.5 5 3 6c-.5 4 2 9 8 10M13 11c4-6 7.5-6 8-5 .5 4-2 9-8 10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/><path d="m6 9 3 4m9-4-3 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>;
  return <Icon name="spark" size={15}/>;
}

function FeaturePill({ feature, alien, selected = false, onClick }) {
  const meta = FEATURE_META[feature];
  return <button type="button" className={`feature-pill ${selected ? 'is-active' : ''}`} onClick={onClick}>
    <span className={`feature-icon feature-icon--${feature}`}>{feature === 'color' ? <i style={{ background: alien?.colorHex || '#a78bfa' }}/> : feature === 'shape' ? <Icon name="cluster" size={15}/> : feature === 'eyes' ? <FeatureGlyph feature="eyes"/> : feature === 'wings' ? <FeatureGlyph feature="wings"/> : <Icon name="spark" size={15}/>}</span>
    <span><small>{meta.short}</small><b>{alien ? humanFeatureValue(alien, feature) : '—'}</b></span>
  </button>;
}

const flatArt = (alien) => <Alien alien={alien} size="md" showName={false}/>;

/** Screen shape and motion preference, shared by every 3D mission. */
function useWorldSettings() {
  return { tall: useMedia('(max-aspect-ratio: 1/1)'), still: useMedia('(prefers-reduced-motion: reduce)') };
}

function Speech({ children, goal, goalLabel }) {
  return <div className="nova-hud">
    <div className="nova-speech"><b>CAPTAIN NOVA</b><p>{children}</p></div>
    <div className="nova-goal" role="status"><b>{goal}</b><small>{goalLabel}</small></div>
  </div>;
}

const row = (count, gap, i) => (i - (count - 1) / 2) * gap;
const grid = (i, columns, gapX, gapZ, x, z) => [x + row(columns, gapX, i % columns), z + Math.floor(i / columns) * gapZ];

function MissionOne({ onComplete }) {
  const aliens = ALIENS.slice(0, 10);
  const [pairs, setPairs] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [refusedId, setRefusedId] = useState(null);
  const [misses, setMisses] = useState(0);
  const [feedback, setFeedback] = useState({ type: 'tip', text: 'Tap a creature whose body is the same shape as your star friend’s.' });
  const { tall, still } = useWorldSettings();
  const matches = pairs.length;
  const done = matches >= 3;
  const target = done ? null : aliens[matches];
  const selected = aliens.find((a) => a.id === selectedId);

  const handleSelect = (alien) => {
    if (!target || alien.id === target.id) return;
    setSelectedId(alien.id);
    if (alien.shape === target.shape) {
      playSound('success');
      setRefusedId(null);
      setPairs((old) => [...old, [target.id, alien.id]]);
      setFeedback({ type: 'good', text: `You found them! ${target.name} and ${alien.name} both have ${target.shape} bodies. A campfire is lit!` });
    } else {
      setMisses((n) => n + 1);
      setRefusedId(alien.id);
      setFeedback({ type: 'hint', text: `${alien.name} shakes its head. It has ${aShape(alien.shape)} body, and ${target.name} has ${aShape(target.shape)} one.` });
    }
  };

  const partner = target && aliens.find((a) => a.id !== target.id && a.shape === target.shape && !pairs.flat().includes(a.id));
  const help = done
    ? { progress: 'done', text: 'All three campfires are lit! Press “Send the signal” to carry on.', target: '[data-help="next"]' }
    : { progress: `match-${matches}`, misses, text: `${target.name} has ${aShape(target.shape)} body. Tap a different creature with ${aShape(target.shape)} body. Colour does not matter.`, more: `Try ${partner.name}. Look: its outline is ${partner.shape}, just like ${target.name}.`, target: `[data-help="${partner.id}"]` };

  const layout = tall
    ? { pad: [-0.6, 4.6], spots: [[-2.4, 1.3], [0, 1.3], [2.4, 1.3], [-2.4, -1.9], [0, -1.9], [2.4, -1.9], [-2.4, -5.1], [0, -5.1], [2.4, -5.1], [2.2, 4.6]], camps: [[-2.4, -8.2], [0, -8.6], [2.4, -8.2]], frame: { x: 3.6, far: -9, near: 5.8 } }
    : { pad: [0, 1.5], spots: [[-6.2, 1.9], [-4.1, 2.9], [-2.1, 3.7], [2.1, 3.7], [4.1, 2.9], [6.2, 1.9], [-4.6, -0.6], [-2.2, -1.4], [2.2, -1.4], [4.6, -0.6]], camps: [[-4.6, -4.4], [0, -5.1], [4.6, -4.4]], frame: { x: 7.4, far: -5.4, near: 4.6 } };
  const reunited = pairs.flat();
  const creatures = aliens.map((alien, index) => {
    const camp = pairs.findIndex((pair) => pair.includes(alien.id));
    const isTarget = alien.id === target?.id;
    let spot = layout.spots[index];
    if (camp >= 0) spot = [layout.camps[camp][0] + (pairs[camp][0] === alien.id ? -1 : 1) * (tall ? 0.62 : 1.05), layout.camps[camp][1] + 0.45];
    else if (isTarget) spot = layout.pad;
    return { alien, spot, example: isTarget, tag: reunited.includes(alien.id) ? null : isTarget ? `★ ${alien.name}` : alien.name, selected: selectedId === alien.id, refused: refusedId === alien.id, onSelect: reunited.includes(alien.id) || isTarget || done ? undefined : handleSelect };
  });
  const zones = layout.camps.map((pos, i) => ({ key: `camp-${i}`, kind: 'camp', pos, color: '#ffc96b', lit: i < matches }));

  return <MissionShell stage={STAGES[0]} onMap={() => window.dispatchEvent(new CustomEvent('cg-map'))} help={help}>
    <Stage label="Planet Nova" creatures={creatures} zones={zones} pad={target ? layout.pad : null} frame={layout.frame} tall={tall} still={still} art={flatArt}>
      <Speech goal={`${matches}/3`} goalLabel="campfires lit">{done ? 'Three families together again! Now we can send a signal to the next world.' : <>The storm split up the families. <strong>★ {target.name}</strong> has a <strong>{target.shape}</strong> body. Who has the same shape?</>}</Speech>
      <div className="nova-bottom">
        {selected && !done && <div className="nova-scan"><b>SCAN: {selected.name}</b><ul>{FEATURE_KEYS.map((key) => <li key={key}><small>{FEATURE_META[key].short}</small>{humanFeatureValue(selected, key)}</li>)}</ul></div>}
        <p className={`nova-feedback nova-feedback--${feedback.type}`} aria-live="polite">{feedback.text}</p>
        {done && <button data-help="next" className="button button--primary button--hero" onClick={() => onComplete(1)}>Send the signal <Icon name="arrow" size={19}/></button>}
      </div>
    </Stage>
  </MissionShell>;
}

const SORT_ALIENS = ALIENS.filter((a) => ['coral', 'aqua', 'violet'].includes(a.color)).slice(0, 12);
const sortCategory = (alien, rule) => rule === 'wings' ? (alien.wings ? 'Has wings' : 'No wings') : rule === 'shape' ? alien.shape : alien.color;
const sortLabel = (value, rule) => rule === 'color' ? value[0].toUpperCase() + value.slice(1) : value[0].toUpperCase() + value.slice(1);
function MissionTwo({ onComplete }) {
  const [rule, setRule] = useState('wings');
  const [selectedId, setSelectedId] = useState(null);
  const [placements, setPlacements] = useState({});
  const [completedRules, setCompletedRules] = useState([]);
  const [feedback, setFeedback] = useState('Choose an alien, then tap the cargo bay where it belongs.');
  const [misses, setMisses] = useState(0);
  const { tall, still } = useWorldSettings();
  const sortedValues = useMemo(() => [...new Set(SORT_ALIENS.map((a) => sortCategory(a, rule)))], [rule]);
  const placedCount = Object.keys(placements).length;
  const correctCount = SORT_ALIENS.filter((a) => placements[a.id] === sortCategory(a, rule)).length;
  const allCorrect = correctCount === SORT_ALIENS.length;
  const ruleNames = { wings: 'Wings', shape: 'Body shape', color: 'Body colour' };
  const changeRule = (nextRule) => {
    setRule(nextRule); setPlacements({}); setSelectedId(null); setFeedback(`New rule: sort by ${ruleNames[nextRule].toLowerCase()}. The same aliens, a new way to group them!`);
  };
  const place = (value, alienId = selectedId) => {
    if (!alienId) { setFeedback('First choose an alien from the specimen tray.'); return; }
    const alien = SORT_ALIENS.find((a) => a.id === alienId);
    if (!alien) return;
    const expected = sortCategory(alien, rule);
    setPlacements((old) => ({ ...old, [alienId]: value }));
    setSelectedId(null);
    if (expected === value) { playSound('success'); setFeedback(`Good sorting! ${alien.name} belongs in “${sortLabel(value, rule)}” for this rule.`); }
    else { setMisses((n) => n + 1); setFeedback(`Nearly! Check ${alien.name}’s ${ruleNames[rule].toLowerCase()}. You can move it to another bay.`); }
    if (expected === value && SORT_ALIENS.every((a) => a.id === alienId || oldPlacementCorrect(a, placements, rule))) {
      setCompletedRules((old) => old.includes(rule) ? old : [...old, rule]);
    }
  };
  function oldPlacementCorrect(alien, oldPlacements, activeRule) { return oldPlacements[alien.id] === sortCategory(alien, activeRule); }
  const chooseRule = (next) => { if (next !== rule) changeRule(next); };
  const rulesDone = completedRules.length;
  const wrong = SORT_ALIENS.find((a) => placements[a.id] && placements[a.id] !== sortCategory(a, rule));
  const nextAlien = SORT_ALIENS.find((a) => a.id === selectedId && placements[a.id] !== sortCategory(a, rule)) || wrong || SORT_ALIENS.find((a) => !placements[a.id]);
  const otherRule = Object.keys(ruleNames).find((key) => !completedRules.includes(key));
  const bayOf = (alien) => sortedValues.indexOf(sortCategory(alien, rule));
  const progress = `${rule}-${correctCount}-${rulesDone}`;
  let help;
  if (rulesDone >= 2) help = { progress: 'done', text: 'Two rules mastered! Press “Open the mystery planet”.', target: '[data-help="next"]' };
  else if (allCorrect) help = { progress, text: `This rule is finished. Now press a different rule, such as “${ruleNames[otherRule]}”.`, target: `[data-help="rule-${otherRule}"]` };
  else if (selectedId === nextAlien.id) help = { progress, misses, text: `Good, ${nextAlien.name} is selected. Now tap a cargo bay. Look at its ${ruleNames[rule].toLowerCase()} first.`, more: `${nextAlien.name} goes in the “${sortLabel(sortCategory(nextAlien, rule), rule)}” bay.`, target: `[data-help="bay-${bayOf(nextAlien)}"]` };
  else help = { progress, misses, text: wrong ? `${nextAlien.name} is in the wrong bay. Tap ${nextAlien.name} in the specimen tray, then tap a better bay.` : `Tap ${nextAlien.name} in the specimen tray, then tap the bay that matches its ${ruleNames[rule].toLowerCase()}.`, more: `${nextAlien.name} goes in the “${sortLabel(sortCategory(nextAlien, rule), rule)}” bay.`, target: `[data-help="${nextAlien.id}"]` };
  const bayPos = (index) => (tall
    ? [index % 2 ? 2.1 : -2.1, sortedValues.length > 2 ? -7 + Math.floor(index / 2) * 3.6 : -5.4]
    : [row(sortedValues.length, Math.min(5.4, 12 / Math.max(1, sortedValues.length - 1)), index), -4.2]);
  const creatures = SORT_ALIENS.map((alien, index) => {
    const bay = sortedValues.indexOf(placements[alien.id]);
    let spot = tall ? grid(index, 3, 2.3, 2.3, 0, 0.6) : grid(index, 6, 2.4, 2.7, 0, 1.1);
    if (bay >= 0) {
      const place = SORT_ALIENS.filter((a) => placements[a.id] === placements[alien.id]).indexOf(alien);
      spot = grid(place, 3, tall ? 1 : 1.25, tall ? 0.95 : 1.15, bayPos(bay)[0], bayPos(bay)[1] + 0.9);
    }
    const wrongBay = bay >= 0 && placements[alien.id] !== sortCategory(alien, rule);
    return { alien, spot, tag: alien.name, small: bay >= 0, selected: selectedId === alien.id, refused: wrongBay, onSelect: () => { setSelectedId(alien.id); setFeedback(`${alien.name} selected. Choose the gate that matches ${ruleNames[rule].toLowerCase()}.`); } };
  });
  const zones = sortedValues.map((value, index) => ({ key: `bay-${index}`, kind: 'gate', pos: bayPos(index), color: rule === 'color' ? ALIENS.find((a) => a.color === value).colorHex : groupPaint[index], lit: allCorrect, label: sortLabel(value, rule), active: false, onSelect: () => place(value) }));

  return <MissionShell stage={STAGES[1]} onMap={() => window.dispatchEvent(new CustomEvent('cg-map'))} help={help}>
    <Stage label="Sorting gates of Tidy-9" creatures={creatures} zones={zones} ground="#8a5a7a" inset={[175, 160]} frame={tall ? { x: 3.6, far: -8.2, near: 7.6 } : { x: 7, far: -4.6, near: 4.6 }} tall={tall} still={still} art={flatArt}>
      <Speech goal={`${rulesDone}/2`} goalLabel="rules mastered">The gates can send everyone home, but they need a <strong>rule</strong>. Tap a creature, then tap its gate. Sorting by <strong>{ruleNames[rule].toLowerCase()}</strong>.</Speech>
      <div className="nova-bottom">
        <p className="nova-feedback" aria-live="polite">{feedback}</p>
        <div className="nova-controls" role="group" aria-label="Sorting rule">{Object.entries(ruleNames).map(([key, label]) => <button key={key} data-help={`rule-${key}`} className={`nova-chip ${rule === key ? 'is-on' : ''}`} onClick={() => chooseRule(key)}>{completedRules.includes(key) ? '✓ ' : ''}{label}</button>)}<span className="nova-count">{correctCount}/{SORT_ALIENS.length} sorted</span></div>
        {rulesDone >= 2 && <button data-help="next" className="button button--primary" onClick={() => onComplete(2)}>Open the gates home <Icon name="arrow"/></button>}
      </div>
    </Stage>
  </MissionShell>;
}

function MissionThree({ onComplete }) {
  const aliens = ALIENS.slice(4, 18);
  const [groups, setGroups] = useState([
    { id: 'group-a', name: 'Group A', colour: groupPaint[0], ids: [] },
    { id: 'group-b', name: 'Group B', colour: groupPaint[1], ids: [] },
  ]);
  const [selectedId, setSelectedId] = useState(null);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [draftName, setDraftName] = useState('');
  const [reason, setReason] = useState('features');
  const [feedback, setFeedback] = useState('Tap a creature, then tap a group. Make your own discovery!');
  const [reported, setReported] = useState(false);
  const { tall, still } = useWorldSettings();
  const assignedIds = groups.flatMap((g) => g.ids);
  const unassigned = aliens.filter((a) => !assignedIds.includes(a.id));
  const placedTotal = assignedIds.length;
  const enoughGroups = groups.filter((g) => g.ids.length > 0).length >= 2;
  const placeAlien = (groupId, alienId = selectedId) => {
    if (!alienId) { setFeedback('Choose a creature first, then add it to a group.'); return; }
    const alien = aliens.find((a) => a.id === alienId);
    if (!alien) return;
    setGroups((old) => old.map((g) => ({ ...g, ids: g.id === groupId ? [...g.ids.filter((id) => id !== alienId), alienId] : g.ids.filter((id) => id !== alienId) })));
    setSelectedId(null); setReported(false); playSound('success');
    setFeedback(`${alien.name} has joined ${groups.find((g) => g.id === groupId)?.name}. You can move it again at any time.`);
  };
  const createGroup = () => {
    const name = newName.trim() || `New group ${groups.length + 1}`;
    if (groups.length >= 5) { setFeedback('Five groups is plenty for this mission. Try moving aliens between them.'); return; }
    setGroups((old) => [...old, { id: `group-${Date.now()}`, name, colour: groupPaint.find((c) => !old.some((g) => g.colour === c)) || groupPaint[0], ids: [] }]);
    setNewName(''); setFeedback(`“${name}” is ready. Which aliens belong together?`); setReported(false);
  };
  const saveName = (groupId) => {
    if (draftName.trim()) setGroups((old) => old.map((g) => g.id === groupId ? { ...g, name: draftName.trim().slice(0, 24) } : g));
    setEditingId(null); setReported(false);
  };
  const removeGroup = (groupId) => {
    if (groups.length <= 2) return;
    const name = groups.find((g) => g.id === groupId)?.name;
    setGroups((old) => old.filter((g) => g.id !== groupId));
    setFeedback(`${name} has been removed. Its aliens are back in the tray, ready for a new pattern.`); setReported(false);
  };
  const reasonText = { color: 'I noticed aliens with the same colour.', shape: 'I noticed aliens with similar body shapes.', features: 'I looked at more than one feature.', other: 'I noticed a different pattern.' };
  const picked = aliens.find((a) => a.id === selectedId);
  const nextAlien = unassigned[0];
  const progress = `${placedTotal}-${enoughGroups}-${reported}`;
  let help;
  if (reported) help = { progress, text: 'Your discovery is shared! Press “Claim Pattern Finder badge”.', target: '[data-help="next"]' };
  else if (placedTotal >= 10 && enoughGroups) help = { progress, text: 'Great groups! Pick the idea that matches them, then press “Share my discovery”.', target: '[data-help="next"]' };
  else if (picked) help = { progress, text: `${picked.name} is selected. Now tap the group where the others are most like ${picked.name}.`, more: 'There is no wrong answer. You could put one body shape in Group A and another in Group B.', target: '[data-help="group-0"]' };
  else if (placedTotal >= 10) help = { progress, text: 'You need at least two groups. Tap an alien in your big group, then tap an empty group.', more: 'Look for aliens that are different from the rest, maybe another body shape, and give them their own group.', target: `[data-help="group-${Math.max(0, groups.findIndex((g) => !g.ids.length))}"]` };
  else help = { progress, text: `Tap an unsorted alien, then tap a group. Sort at least 10. You have sorted ${placedTotal}.`, more: `Start with ${nextAlien.name}. Which aliens share its body shape or colour? Put them together.`, target: `[data-help="${nextAlien.id}"]` };
  const campPos = (index) => (tall
    ? [index % 2 ? 2.4 : -2.4, -7.6 + Math.floor(index / 2) * 3.8]
    : [row(groups.length, Math.min(7, 15 / Math.max(1, groups.length - 1)), index), -4.6]);
  const creatures = aliens.map((alien, index) => {
    const camp = groups.findIndex((g) => g.ids.includes(alien.id));
    let spot = tall ? grid(index, 4, 1.8, 1.7, 0, 3.4) : grid(index, 7, 2.2, 1.9, 0, 2.4);
    if (camp >= 0) {
      const place = groups[camp].ids.indexOf(alien.id);
      const columns = !tall && groups.length < 3 && groups[camp].ids.length > 9 ? 4 : 3;
      spot = grid(place, columns, tall ? 1.05 : groups.length > 3 ? 1.15 : 1.7, tall ? 0.95 : 1.75, campPos(camp)[0], campPos(camp)[1] + 0.9);
    }
    return { alien, spot, tag: alien.name, small: camp >= 0, selected: selectedId === alien.id, onSelect: () => { setSelectedId(alien.id); setFeedback(`${alien.name} selected. Which campfire has creatures like this one?`); } };
  });
  const zones = groups.map((group, index) => ({ key: `group-${index}`, kind: 'camp', pos: campPos(index), color: group.colour, lit: group.ids.length > 0, label: group.name, detail: `${group.ids.length} here`, onSelect: () => placeAlien(group.id) }));
  const ready = placedTotal >= 10 && enoughGroups;

  return <MissionShell stage={STAGES[2]} onMap={() => window.dispatchEvent(new CustomEvent('cg-map'))} help={help}>
    <Stage label="Villages of Planet Mosaic" creatures={creatures} zones={zones} ground="#5b4a93" inset={[135, 225]} frame={tall ? { x: 3.8, far: -9, near: 9.4 } : { x: 7.8, far: -5.6, near: 5.3, lift: 0.74 }} tall={tall} still={still} art={flatArt}>
      <Speech goal={`${placedTotal}/${aliens.length}`} goalLabel="found a village">The records blew away. <strong>You</strong> decide who belongs together. Tap a creature, then tap a campfire.</Speech>
      <div className="nova-bottom">
        <p className="nova-feedback" aria-live="polite">{feedback}</p>
        {ready && !reported && <div className="nova-controls" role="group" aria-label="What pattern did you notice?">{Object.entries({ color: 'Same colour', shape: 'Similar shapes', features: 'More than one feature', other: 'A different pattern' }).map(([key, label]) => <button key={key} className={`nova-chip ${reason === key ? 'is-on' : ''}`} aria-pressed={reason === key} onClick={() => setReason(key)}>{label}</button>)}</div>}
        <div className="nova-controls">
          <form className="nova-form" onSubmit={(e) => { e.preventDefault(); if (editingId) saveName(editingId); else createGroup(); }}>
            <input value={editingId ? draftName : newName} onChange={(e) => (editingId ? setDraftName : setNewName)(e.target.value)} maxLength={24} placeholder={editingId ? 'New name' : 'Name a new village'} aria-label={editingId ? 'New village name' : 'Name a new village'}/>
            <button type="submit" className="nova-chip" disabled={!editingId && groups.length >= 5}>{editingId ? 'Save name' : '+ Campfire'}</button>
          </form>
          {groups.map((group) => <span key={group.id} className="nova-village" style={{ '--zone': group.colour }}><button onClick={() => { setEditingId(group.id); setDraftName(group.name); }} aria-label={`Rename ${group.name}`}><Icon name="edit" size={12}/> {group.name}</button>{groups.length > 2 && <button onClick={() => removeGroup(group.id)} aria-label={`Remove ${group.name}`}><Icon name="trash" size={12}/></button>}</span>)}
        </div>
        {!ready && <small className="nova-note">Put at least 10 creatures into 2 or more villages to finish.</small>}
        {ready && (!reported
          ? <button data-help="next" className="button button--primary" onClick={() => { setReported(true); setFeedback(reasonText[reason] + ' Other explorers might notice a different pattern, too.'); }}>Share my discovery <Icon name="arrow"/></button>
          : <button data-help="next" className="button button--primary" onClick={() => onComplete(3)}>Claim Pattern Finder badge <Icon name="arrow"/></button>)}
      </div>
    </Stage>
  </MissionShell>;
}

function prettyValue(feature, value) {
  if (feature === 'color' || feature === 'shape') return String(value).charAt(0).toUpperCase() + String(value).slice(1);
  if (feature === 'eyes') return `${value} ${value === '1' ? 'eye' : 'eyes'}`;
  return value === 'Yes' ? 'Yes' : 'No';
}

function ModelLab({ finalMission = false, onComplete }) {
  const trainingSet = finalMission ? STAGE5_TRAIN : STAGE4_TRAIN;
  const testSet = finalMission ? STAGE5_TEST : STAGE4_TEST;
  const [features, setFeatures] = useState(finalMission ? ['shape', 'eyes', 'wings'] : ['color', 'shape', 'eyes']);
  const [k, setK] = useState(3);
  const [model, setModel] = useState(null);
  const [previousModel, setPreviousModel] = useState(null);
  const [previousTestResults, setPreviousTestResults] = useState({});
  const [testResults, setTestResults] = useState({});
  const [testIndex, setTestIndex] = useState(0);
  const [guess, setGuess] = useState(null);
  const [feedback, setFeedback] = useState('Choose the features you want the computer to notice, then train your model.');
  const [modelVersion, setModelVersion] = useState(0);
  const [reportChoice, setReportChoice] = useState('checked');
  const [reportSent, setReportSent] = useState(false);
  const { tall, still } = useWorldSettings();
  const [showWhy, setShowWhy] = useState(false);
  const testAlien = testSet[testIndex];
  const testedCount = Object.keys(testResults).length;
  const needed = Math.min(3, testSet.length);
  const remaining = Math.max(0, needed - testedCount);
  const shownCount = Math.min(testedCount, needed);
  const hasChangedSettings = !!model && ([...features].sort().join('|') !== [...model.features].sort().join('|') || k !== model.k);
  const canTrain = !model || testedCount >= Math.min(3, testSet.length);
  const readyForCompletion = !!model && !!previousModel && testedCount >= Math.min(3, testSet.length) && (!finalMission || reportSent);

  const toggleFeature = (feature) => {
    setReportSent(false);
    setFeatures((old) => {
      if (old.includes(feature)) {
        if (old.length <= 2) { setFeedback('Pick at least two features so the computer has something to compare.'); return old; }
        setFeedback(`${FEATURE_META[feature].label} removed from the next experiment. Train again to use your new settings.`);
        return old.filter((f) => f !== feature);
      }
      setFeedback(`${FEATURE_META[feature].label} added. The computer will use it after you train again.`);
      return [...old, feature];
    });
  };
  const train = () => {
    if (model && testedCount < Math.min(3, testSet.length)) {
      setFeedback(`Test ${Math.min(3, testSet.length) - testedCount} more unseen alien${Math.min(3, testSet.length) - testedCount === 1 ? '' : 's'} before changing your model.`);
      return;
    }
    try {
      const nextModel = trainKModes(trainingSet, features, k);
      playSound('train');
      if (model) { setPreviousModel(model); setPreviousTestResults(testResults); }
      setModel(nextModel);
      setModelVersion((v) => v + 1);
      setTestResults({}); setTestIndex(0); setGuess(null); setReportSent(false);
      setFeedback(`Model trained! It used ${features.length} features to make ${k} groups. Now inspect its patterns, then test an unseen alien.`);
    } catch (error) { setFeedback(error.message || 'Something went wrong. Try choosing the features again.'); }
  };
  const askModel = () => {
    if (!model || guess === null) return;
    const prediction = predictCluster(testAlien, model);
    playSound('success');
    setTestResults((old) => ({ ...old, [testAlien.id]: { ...prediction, guess } }));
    const match = matchMessage(prediction.distance, model.features.length);
    setFeedback(`The computer placed ${testAlien.name} in Group ${prediction.cluster + 1}. ${match.detail} Look at the listed features to see why.`);
  };
  const goToTest = (index) => { setTestIndex(index); setGuess(null); };
  const oldPrediction = previousModel ? previousTestResults[testAlien.id] : null;
  const newPrediction = model ? testResults[testAlien.id] : null;
  const testCluster = newPrediction?.cluster;
  const reportOptions = [
    ['checked', 'The new groups fit my chosen features better.'],
    ['features', 'Changing the features changed the groups, so I compared the same test aliens.'],
    ['surprise', 'Some results still surprised me, so I would investigate more.'],
  ];

  const untested = testSet.findIndex((alien) => !testResults[alien.id]);
  const progress = `${modelVersion}-${testedCount}-${guess !== null}-${hasChangedSettings}-${reportSent}`;
  const aliensWord = remaining === 1 ? 'alien' : 'aliens';
  let help;
  if (readyForCompletion) help = { progress, text: `You did it! Press “${finalMission ? 'Finish expedition' : 'Unlock the last world'}”.`, target: '[data-help="next"]' };
  else if (!model) help = { progress, text: 'First teach the computer. Keep at least two features ticked, then press “Train my model”.', more: 'The features already ticked are a good place to start. Just press the Train button.', target: '[data-help="train"]' };
  else if (remaining > 0 && testResults[testAlien.id]) help = { progress, text: `${testAlien.name} is tested. Choose another alien that says “Not tested yet”. ${remaining} more to go.`, target: `[data-help="specimen-${untested}"]` };
  else if (remaining > 0 && guess === null) help = { progress, text: `Which group is ${testAlien.name} most like? Pick a group. ${remaining} ${aliensWord} left to test.`, more: `Compare ${testAlien.name}’s features with each “Group pattern”. Pick the group with the most matches. Any guess is fine!`, target: '[data-help="guess"]' };
  else if (remaining > 0) help = { progress, text: 'Great guess! Now press “Ask the computer”.', target: '[data-help="ask"]' };
  else if (!previousModel && !hasChangedSettings) help = { progress, text: 'Now try to improve the model. Change something: tick or untick a feature, or choose a different number of groups.', more: `For example, try ${model.k === 3 ? '2 groups' : '3 groups'} and see what changes.`, target: '[data-help="settings"]' };
  else if (!previousModel) help = { progress, text: 'You changed the settings. Press “Train an improved model”.', target: '[data-help="train"]' };
  else help = { progress, text: 'Choose the sentence that fits your experiment, then press “Send field report”.', target: '[data-help="report"]' };
  const villageCount = model ? model.k : k;
  const villagePos = (index) => (tall
    ? [villageCount === 3 && index === 2 ? 0 : index % 2 ? 2.6 : -2.6, villageCount === 3 && index === 2 ? -1.4 : -7.4]
    : [row(villageCount, villageCount === 3 ? 6 : 7, index), -3.2]);
  const padPos = tall ? [0, 6.4] : [0, 3.8];
  const inVillage = (index, place) => grid(place, 4, tall ? 0.95 : 1.4, tall ? 0.95 : 1.35, villagePos(index)[0], villagePos(index)[1] + 0.9);
  const guests = testSet.filter((a) => testResults[a.id]);
  const trained = trainingSet.map((alien, index) => {
    let spot = tall ? grid(index, 4, 1.8, 1.6, 0, 0) : grid(index, 6, 2.2, 1.7, 0, -1.8);
    if (model) spot = inVillage(model.assignments[index], model.members[model.assignments[index]].indexOf(alien));
    return { alien, spot };
  });
  const arrivals = guests.map((alien) => {
    const home = testResults[alien.id].cluster;
    const place = model.members[home].length + guests.filter((a) => testResults[a.id].cluster === home).indexOf(alien);
    return { alien, spot: inVillage(home, place), tag: `${alien.name} ✓`, selected: alien.id === testAlien.id };
  });
  const waiting = testResults[testAlien.id] ? [] : [{ alien: testAlien, spot: padPos, tag: `★ ${testAlien.name}`, example: true }];
  const zones = Array.from({ length: villageCount }, (_, index) => ({
    key: index === 0 ? 'guess' : `village-${index}`, kind: 'camp', pos: villagePos(index), color: groupPaint[index], lit: !!model,
    label: model ? `Group ${index + 1}` : null,
    detail: model && model.features.map((f) => prettyValue(f, model.modes[index][f])).join(' · '),
    active: guess === index,
    onSelect: model && !newPrediction ? () => setGuess(index) : undefined,
  }));
  const verdict = newPrediction && matchMessage(newPrediction.distance, model.features.length);

  return <MissionShell stage={STAGES[finalMission ? 4 : 3]} onMap={() => window.dispatchEvent(new CustomEvent('cg-map'))} help={help}>
    <div className="lab-world">
      <Stage label={finalMission ? 'The last world' : 'The ship computer’s landing field'} creatures={[...trained, ...arrivals, ...waiting]} zones={zones} pad={padPos} ground={finalMission ? '#7a6348' : '#3f6699'} frame={tall ? { x: 3.8, far: -9, near: 8.2 } : { x: 8, far: -5, near: 5 }} tall={tall} still={still} art={flatArt}>
        <Speech goal={`${shownCount}/${needed}`} goalLabel="late arrivals housed">{!model
          ? (finalMission ? <>This world is <strong>yours</strong>. Choose what the computer should notice, then train it.</> : <>Too many to sort by hand! Choose what the computer should notice, then press <strong>Train</strong>.</>)
          : newPrediction ? <>The computer sent <strong>{testAlien.name}</strong> to <strong>Group {testCluster + 1}</strong>. Pick the next late arrival.</>
            : <><strong>★ {testAlien.name}</strong> has just landed. Tap the village you think it belongs to, then ask the computer.</>}</Speech>
        <div className="nova-bottom"><p className="nova-feedback" aria-live="polite">{feedback}</p></div>
      </Stage>

      <aside className="lab-panel" aria-label="Ship computer">
        <h2>1 · Teach the computer</h2>
        <div className="nova-controls" data-help="settings">{FEATURE_KEYS.map((feature) => <button key={feature} className={`nova-chip ${features.includes(feature) ? 'is-on' : ''}`} aria-pressed={features.includes(feature)} onClick={() => toggleFeature(feature)}>{FEATURE_META[feature].label}</button>)}</div>
        <div className="nova-controls">{[2, 3].map((value) => <button key={value} className={`nova-chip cluster-count-option ${k === value ? 'is-on is-selected' : ''}`} aria-pressed={k === value} onClick={() => { setK(value); setReportSent(false); setFeedback(`${value} groups selected. Train again when you are ready to try this setting.`); }}>{value} groups</button>)}</div>
        {hasChangedSettings && <p className="lab-note">Settings changed. Train again to use them.</p>}
        <button data-help="train" className="button button--primary button--wide" onClick={train} disabled={!canTrain || features.length < 2}>{model ? 'Train an improved model' : 'Train my model'}</button>
        {model && !canTrain && <p className="lab-note">House {remaining} more {aliensWord} before retraining.</p>}

        <h2>2 · Late arrivals</h2>
        <div className="nova-controls">{testSet.map((alien, index) => <button key={alien.id} data-help={`specimen-${index}`} className={`nova-chip ${testIndex === index ? 'is-on' : ''}`} onClick={() => goToTest(index)}>{testResults[alien.id] ? '✓ ' : ''}{alien.name}</button>)}</div>
        <ul className="lab-facts">{(model ? model.features : FEATURE_KEYS).map((feature) => <li key={feature}><small>{FEATURE_META[feature].short}</small><b>{prettyValue(feature, featureValue(testAlien, feature))}</b></li>)}</ul>
        {!newPrediction && <button data-help="ask" className="button button--outline button--wide" onClick={askModel} disabled={!model || guess === null}>{guess === null ? 'Tap a village to guess' : `My guess: Group ${guess + 1}. Ask the computer`}</button>}
        {newPrediction && <div className={`lab-result lab-result--${verdict.tone}`}><b>{verdict.title}</b><p>You said Group {newPrediction.guess + 1}, the computer said Group {testCluster + 1}. {newPrediction.distance} of {model.features.length} features differ.{oldPrediction ? ` The last model said Group ${oldPrediction.cluster + 1}; group numbers can change.` : ''}</p></div>}

        {model && <button className="text-button" onClick={() => setShowWhy(!showWhy)}>{showWhy ? 'Hide' : 'How did it decide?'}</button>}
        {showWhy && model && <p className="lab-note">It compares each creature with each village’s usual features, moves it to the closest one, updates the village, and repeats. It only uses the features you chose. It does not know a “correct” answer.</p>}

        {finalMission && previousModel && testedCount >= needed && <div className="lab-report" data-help="report"><h2>3 · Field report</h2>{reportOptions.map(([key, label]) => <button key={key} className={`nova-chip ${reportChoice === key ? 'is-on' : ''}`} aria-pressed={reportChoice === key} onClick={() => { setReportChoice(key); setReportSent(false); }}>{label}</button>)}{reportSent ? <p className="lab-note">✓ Field report sent to the Science Council.</p> : <button className="button button--primary button--wide" onClick={() => setReportSent(true)}>Send field report</button>}</div>}
        {readyForCompletion && <button data-help="next" className="button button--primary button--wide" onClick={() => onComplete(finalMission ? 5 : 4)}>{finalMission ? 'Finish expedition' : 'Unlock the last world'} <Icon name="arrow"/></button>}
      </aside>
    </div>
  </MissionShell>;
}

function RewardScene({ stageId, onContinue }) {
  const rewardData = {
    1: { badge: 'Feature Finder', title: 'First contact complete!', body: 'The campfires of Planet Nova are burning again. You reunited three families by spotting a shared feature: body shape.', next: 'The storm threw more creatures into the cargo bays of Tidy-9.', accent: 'mint', reward: 'FIELD GUIDE UNLOCKED' },
    2: { badge: 'Cargo Captain', title: 'Every crate, in place!', body: 'The gates of Tidy-9 are glowing. You sorted the same creatures by two rules, and saw that the groups depend on the rule we choose.', next: 'Planet Mosaic has lost all its village records.', accent: 'orange', reward: 'SORTING GATES OPEN' },
    3: { badge: 'Pattern Finder', title: 'A pattern of your own!', body: 'Mosaic has villages again. You found groups without being told their names. That is clustering.', next: 'There are too many left to do by hand. Wake the ship computer.', accent: 'pink', reward: 'PATTERN FINDER BADGE' },
    4: { badge: 'Model Tester', title: 'You challenged the computer!', body: 'You trained a model, tested unseen aliens, changed the settings and tried again. That is how scientists learn what a model can do.', next: 'The Science Council has one final mission for you.', accent: 'blue', reward: 'LAST WORLD UNLOCKED' },
    5: { badge: 'Chief Galaxy Scientist', title: 'The galaxy is full of patterns!', body: 'You led the experiment from features to clustering, tested your model on unseen aliens, and prepared a field report for the Science Council.', next: 'Your achievement certificate is ready.', accent: 'gold', reward: 'EXPEDITION COMPLETE' },
  };
  const stage = STAGES[stageId - 1];
  const reward = rewardData[stageId] || rewardData[1];
  return <div className="reward-screen">
    <div className="reward-top"><div className="agency-stamp"><span className="stamp-dot"/><span>GALACTIC DISCOVERY AGENCY</span><b>MISSION DEBRIEF / 0{stageId}</b></div><span className="reward-top-status"><Icon name="check" size={14}/> MISSION COMPLETE</span></div>
    <div className={`reward-scene reward-scene--${reward.accent}`}>
      <div className="reward-spark reward-spark--one">✦</div><div className="reward-spark reward-spark--two">✧</div><div className="reward-spark reward-spark--three">✦</div>
      <div className="reward-badge-wrap"><PlanetView focus={stageId - 1} mood="home" label={`Planet ${stage.planet}, with its creature family back together`} fallback={<PlanetArt index={stageId - 1}/>}/><div className="reward-medal"><div><Icon name={stage.icon} size={34}/></div><span className="medal-shine"/></div></div>
      <div className="reward-copy"><span className="reward-kicker"><Icon name="spark" size={14}/> {reward.reward}</span><h1>{reward.title}</h1><p>{reward.body}</p><div className="reward-badge-name"><span><Icon name="star" size={16}/></span><div><small>NEW ACHIEVEMENT</small><b>{reward.badge}</b></div><Icon name="check" size={19}/></div><div className="reward-next"><span>NEXT TRANSMISSION</span><b>{reward.next}</b></div><button className="button button--primary button--hero" onClick={() => { playSound('complete'); onContinue(); }}>{stageId === 5 ? 'Receive my certificate' : 'Return to galaxy map'} <Icon name="arrow" size={19}/></button></div>
    </div>
    <div className="reward-bottom"><span>CAPTAIN NOVA <i>✦</i> VERY GOOD WORK, EXPLORER</span><span>THE GALAXY IS STILL FULL OF MYSTERIES</span></div>
  </div>;
}

function Finale({ completed, onMap, onReset }) {
  const [name, setName] = useState('Chief Scientist');
  return <div className="finale-screen">
    <div className="finale-top"><div className="agency-stamp"><span className="stamp-dot"/><span>GALACTIC DISCOVERY AGENCY</span><b>MISSION ARCHIVE / 05</b></div><button className="utility-button" onClick={onMap}><Icon name="back"/> Galaxy map</button></div>
    <div className="finale-confetti finale-confetti--one">✦</div><div className="finale-confetti finale-confetti--two">✧</div><div className="finale-confetti finale-confetti--three">✦</div><div className="finale-confetti finale-confetti--four">✧</div>
    <div className="finale-hero"><div className="finale-medal"><div className="medal-ring"><Icon name="star" size={49}/></div><span className="medal-ribbon medal-ribbon--left"/><span className="medal-ribbon medal-ribbon--right"/></div><div className="eyebrow"><span className="eyebrow-line"/> EXPEDITION COMPLETE</div><h1>You found a universe<br/>of <em>patterns.</em></h1><p>You explored, grouped, tested, and tried again. That is what real scientists do.</p><div className="finale-worlds"><PlanetView label="All five worlds, back in order" fallback={<SpaceShip large/>}/></div></div>
    <section className="certificate-card"><div className="certificate-border"><div className="certificate-topline"><span>GDA • FIELD DIVISION 07</span><span>OFFICIAL DISCOVERY RECORD</span></div><div className="certificate-star"><Icon name="star" size={23}/></div><span className="certificate-kicker">CERTIFICATE OF GALACTIC DISCOVERY</span><h2>Chief Galaxy Scientist</h2><p className="certificate-small">Proudly awarded to</p><input value={name} onChange={(e) => setName(e.target.value)} aria-label="Name on certificate" maxLength={36}/><p className="certificate-description">For showing curiosity, finding patterns, testing ideas, and improving a model with care.</p><div className="certificate-skills">{['FEATURE FINDER','PATTERN SPOTTER','MODEL TESTER'].map((label,i)=><span key={label}><i><Icon name={i===0?'scan':i===1?'cluster':'lab'} size={16}/></i>{label}</span>)}</div><div className="certificate-footer"><span>CLUSTER GALAXY</span><span>5 MISSIONS • 1 BIG DISCOVERY</span><span>CAPTAIN NOVA <b>✦</b></span></div><div className="certificate-signature">© Turing Education</div></div><div className="certificate-actions"><button className="button button--primary" onClick={() => window.print()}><Icon name="book"/> Print certificate</button><button className="button button--outline" onClick={onMap}>Explore the galaxy again</button></div></section>
    <section className="recap-section"><div className="eyebrow"><span className="eyebrow-line"/> YOUR SCIENCE RECAP</div><h2>Five things you now know.</h2><div className="recap-grid">{[
      ['01','Features','Details help us describe things.'],['02','Similarity','Things can share some features but differ in others.'],['03','Clustering','A model can discover groups without group names.'],['04','Testing','Try a model on examples it did not train on.'],['05','Improving','Change the features and check what happens.'],
    ].map(([num,title,desc])=><div className="recap-card" key={num}><span>{num}</span><b>{title}</b><p>{desc}</p></div>)}</div></section>
    <div className="finale-bottom"><span>END OF MISSION FILE <b>•</b> THE GALAXY IS STILL FULL OF MYSTERIES</span><button className="text-button" onClick={onReset}>Start fresh</button></div>
  </div>;
}

export default function App() {
  const [completed, setCompleted] = useState(loadCompleted);
  const [screen, setScreen] = useState(() => (completed.length === 5 ? 'final' : 'intro'));
  const [currentStage, setCurrentStage] = useState(1);
  const [modal, setModal] = useState(null);
  const [muted, setMuted] = useState(true);
  const [hasSave, setHasSave] = useState(() => completed.length > 0);
  const [pendingRewardId, setPendingRewardId] = useState(null);

  useEffect(() => {
    gameMuted = muted;
  }, [muted]);

  useEffect(() => {
    const mapListener = () => setScreen('map');
    window.addEventListener('cg-map', mapListener);
    return () => window.removeEventListener('cg-map', mapListener);
  }, []);

  useEffect(() => {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ completed, updatedAt: new Date().toISOString() })); } catch { /* private browsing may block local storage */ }
    if (completed.length) setHasSave(true);
  }, [completed]);

  useEffect(() => { window.scrollTo(0, 0); }, [screen, currentStage]);

  const launchStage = (stageId) => {
    if (stageId > 1 && !completed.includes(stageId - 1)) return;
    setCurrentStage(stageId); setScreen('stage'); setModal(null);
  };
  const completeStage = (stageId) => {
    playSound('complete');
    setPendingRewardId(stageId);
    setScreen('reward');
  };
  const finishReward = () => {
    const stageId = pendingRewardId;
    if (!stageId) return;
    setCompleted((old) => [...new Set([...old, stageId])].sort((a,b)=>a-b));
    setPendingRewardId(null);
    setScreen(stageId === 5 ? 'final' : 'map');
  };
  const resetProgress = () => {
    try { localStorage.removeItem(SAVE_KEY); for (let i = 1; i <= 5; i += 1) localStorage.removeItem(`cluster-galaxy-briefing-${i}`); } catch { /* ignore */ }
    setCompleted([]); setCurrentStage(1); setPendingRewardId(null); setModal(null); setScreen('intro'); setHasSave(false);
  };
  const goMap = () => { setScreen('map'); setModal(null); };

  return <MissionContext.Provider value={{ completedCount: completed.length, modalOpen: !!modal, openTeacherNote: () => setModal('teacher') }}><div className="app-shell">
    <div className="ambient-stars ambient-stars--one"/><div className="ambient-stars ambient-stars--two"/><div className="ambient-glow ambient-glow--left"/><div className="ambient-glow ambient-glow--right"/>
    {screen === 'intro' ? <Intro hasSave={hasSave} onStart={() => setScreen('map')}/> : screen === 'map' ? <><TopBar onMap={goMap} onHelp={() => setModal('guide')} onLearn={() => setModal('learn')} muted={muted} setMuted={setMuted} completedCount={completed.length}/><GalaxyMap completed={completed} onLaunch={launchStage} onReset={resetProgress}/></> : screen === 'final' ? <Finale completed={completed} onMap={goMap} onReset={resetProgress}/> : screen === 'reward' ? null : <><TopBar onMap={goMap} onHelp={() => setModal('guide')} onLearn={() => setModal('learn')} onTeacher={() => setModal('teacher')} muted={muted} setMuted={setMuted} activeStage={currentStage} completedCount={completed.length}/>{currentStage === 1 ? <MissionOne key="stage-1" onComplete={completeStage}/> : currentStage === 2 ? <MissionTwo key="stage-2" onComplete={completeStage}/> : currentStage === 3 ? <MissionThree key="stage-3" onComplete={completeStage}/> : currentStage === 4 ? <ModelLab key="stage-4" onComplete={completeStage}/> : <ModelLab key="stage-5" finalMission onComplete={completeStage}/>}</>}
    {screen === 'reward' && <RewardScene stageId={pendingRewardId || 1} onContinue={finishReward}/> }
    {modal && <Modal type={modal} stage={currentStage} onClose={() => setModal(null)}/>}
    {screen !== 'intro' && <footer className="site-footer"><span>CLUSTER GALAXY <i>✦</i> A LITTLE GAME ABOUT BIG PATTERNS</span><span>YOUR PROGRESS STAYS ON THIS DEVICE</span></footer>}
    <Signature className="signature-badge"/>
  </div></MissionContext.Provider>;
}
