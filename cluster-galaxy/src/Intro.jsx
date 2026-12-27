import React, { useEffect, useState } from 'react';
import PlanetView from './world/PlanetView.jsx';
import { LEVELS } from './data/curriculum.js';
import { STAGES } from './data/aliens.js';

const SEEN = 'cluster-galaxy-crawl-seen';

/** The opening story, scrolling away into the distance. */
function Crawl({ onDone }) {
  useEffect(() => {
    const skip = (event) => event.key === 'Escape' && onDone();
    window.addEventListener('keydown', skip);
    return () => window.removeEventListener('keydown', skip);
  }, [onDone]);
  return <div className="crawl">
    <p className="crawl-opening" aria-hidden="true">Far out beyond the last star map…</p>
    <div className="crawl-window">
      <div className="crawl-text" onAnimationEnd={onDone}>
        <p className="crawl-chapter">Chapter One</p>
        <h1>The Great Mix-Up</h1>
        <p>Once, the galaxy was tidy. On five bright worlds, every creature lived beside the family it belonged with.</p>
        <p>Then the cosmic storm arrived. It whirled across the stars and tumbled everyone together. Round with square, winged with wingless, three eyes with one!</p>
        <p>Now no one knows who belongs where. The maps are blank, and the campfires have gone cold.</p>
        <p>The Galactic Discovery Agency needs a sharp pair of eyes. Someone who can spot what things share, and teach a ship’s computer to do the same.</p>
        <p>That someone is <strong>you</strong>.</p>
      </div>
    </div>
    <button type="button" className="crawl-skip" onClick={onDone}>Skip intro ›</button>
  </div>;
}

export default function Intro({ onStart, hasSave }) {
  const [still] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [crawling, setCrawling] = useState(() => {
    try { return !still && !sessionStorage.getItem(SEEN); } catch { return !still; }
  });
  const [finish] = useState(() => () => {
    try { sessionStorage.setItem(SEEN, '1'); } catch { /* the intro may simply play again */ }
    setCrawling(false);
  });
  if (crawling) return <Crawl onDone={finish}/>;
  return <div className="landing">
    <header className="landing-head">
      <p>Galactic Discovery Agency presents</p>
      <h1>Cluster <em>Galaxy</em></h1>
      <p className="landing-lede">The galaxy is all mixed up. Find what the creatures share, and bring every family home.</p>
    </header>
    <div className="landing-worlds"><PlanetView/></div>
    <ol className="landing-route">{['Nova', 'Tidy-9', 'Mosaic', 'Lab-42', 'Beyond'].map((name) => <li key={name}>{name}</li>)}</ol>
    <div className="landing-actions">
      <button type="button" className="button button--primary button--hero" onClick={onStart}>{hasSave ? 'Continue the rescue' : 'Start the rescue'} →</button>
      <button type="button" className="text-button" onClick={() => document.getElementById('outcomes').scrollIntoView({ behavior: still ? 'auto' : 'smooth' })}>What will I learn? ↓</button>
      {!still && <button type="button" className="text-button" onClick={() => setCrawling(true)}>Watch the story again</button>}
    </div>
    <section className="outcomes" id="outcomes" aria-labelledby="outcomes-title">
      <p className="outcomes-kicker">Course outcomes</p>
      <h2 id="outcomes-title">How a computer finds groups</h2>
      <p className="outcomes-lede">By the end of five missions (about an hour), a child can describe things by their features, group them, train and test a simple model, and say why people still need to check it.</p>
      <ol>{LEVELS.map((level, i) => <li key={level.idea} className={`outcome outcome--${STAGES[i].colour}`}>
        <span className="outcome-number">{i + 1}</span>
        <small>Mission {i + 1} · {STAGES[i].time}</small>
        <h3>{level.idea}</h3>
        <p className="outcome-can">{level.outcome}</p>
        <p><b>Machine learning:</b> {level.ml}</p>
      </li>)}</ol>
    </section>
  </div>;
}
