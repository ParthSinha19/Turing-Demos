import {lazy,Suspense} from 'react';
import {SceneBoundary} from '../world/SceneBoundary';
import {useGame} from '../game/GameProvider';
import {Signature} from '../brand/Signature';
import {MISSIONS} from '../missions';
import {resolveQuality,thisDevice} from '../world/quality';
import {hasWebGL} from '../world/webgl';

const LandingScene=lazy(()=>import('../world/LandingScene'));
export function Landing({onStart}:{onStart:()=>void}){
  const {state}=useGame();
  const returning=state.collected.length>0||state.completed.length>0||state.benches.academy.examples.length>0;
  const still=state.reducedMotion||!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  return <main className="landing">
    <section className="landing-hero">
      <div className="meadow" aria-hidden="true"/>
      {hasWebGL()&&<div className="landing-scene" aria-hidden="true"><SceneBoundary fallback={null}><Suspense fallback={null}><LandingScene quality={resolveQuality(state.quality,thisDevice())} still={still}/></Suspense></SceneBoundary></div>}
      <div className="landing-copy">
        <h1>Robot Detective</h1>
        <p>The city's detective network has broken down, and your new robot partner has forgotten everything it knew. Show it the evidence, teach it what to look for, and get the network working again.</p>
        <button className="btn btn-lamp btn-big" onClick={onStart}>{returning?'Continue investigation':'Start investigation'}</button>
      </div>
      <Signature left/>
    </section>
    <section className="landing-section">
      <h2>Six cases to crack</h2>
      <ol className="case-trail">{MISSIONS.map(m=><li key={m.id} className={m.available?'':'soon'}>
        <h3>{m.title}</h3><p>{m.blurb}</p><p className="learn">{m.outcome}</p>
        <span>{state.completed.includes(m.id)?'Solved':m.available?'Open now':'Coming soon'}</span></li>)}</ol>
    </section>
    <section className="landing-section split">
      <div><h2>What you will learn</h2><ul>
        <li>How a machine learns from labelled examples</li><li>Why the features you can observe matter</li>
        <li>How to test a robot fairly, on things it has never seen</li><li>How to find out why it got something wrong</li></ul></div>
      <div><h2>How to play</h2><ul>
        <li>Tap or click a place to send your robot there</li><li>Or use the arrow keys or W A S D</li>
        <li>Every place is also in the Places list</li><li>Ask your robot whenever you are stuck</li></ul></div>
    </section>
  </main>;
}
