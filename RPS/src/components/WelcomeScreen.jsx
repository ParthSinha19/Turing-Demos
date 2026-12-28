import React, { Suspense, lazy } from 'react';
import Mascot from './Mascot.jsx';
import Icon from './Icons.jsx';
const SceneCanvas = lazy(() => import('../three/SceneCanvas.jsx'));
import { MASCOT_NAME, APP_NAME } from '../config/brand.js';
import { line } from '../data/fizzLines.js';

const HeroScene = lazy(() => import('../three/HeroScene.jsx'));

function HeroFallback() {
  return (
    <div className="w-full h-full flex items-center justify-center">
      <Mascot mood="excited" size={220} bob />
    </div>
  );
}

export default function WelcomeScreen({ onStart }) {
  return (
    <div className="min-h-screen max-w-7xl mx-auto px-5 py-8 grid lg:grid-cols-[1.05fr_1fr] gap-4 lg:gap-10 items-center">
      <div className="order-2 lg:order-1 text-center lg:text-left">
        <p className="rise pill !bg-sun mb-3 !text-sm" style={{ '--i': 0 }}>
          <Icon name="sparkle" size={16} /> For Years 3 to 6
        </p>

        <h1 className="rise font-display font-extrabold text-[3.2rem] sm:text-7xl leading-[0.95]" style={{ '--i': 1 }}>
          <span className="title-3d block" style={{ color: '#f4a259' }}>Rock</span>
          <span className="title-3d block" style={{ color: '#4cc9f0' }}>Paper</span>
          <span className="title-3d block" style={{ color: '#ff6b8b' }}>Scissors</span>
        </h1>

        <p
          className="rise inline-block mt-5 font-display font-extrabold text-xl sm:text-2xl px-5 py-1.5 rounded-xl bg-grape text-white border-[3px] border-ink shadow-[0_4px_0_#1b2559] -rotate-1"
          style={{ '--i': 2 }}
        >
          {APP_NAME}
        </p>

        <div className="rise mt-6 max-w-xl mx-auto lg:mx-0 text-left" style={{ '--i': 3 }}>
          <div className="flex items-start gap-3">
            <Mascot mood="happy" size={64} bob className="mt-1" title={MASCOT_NAME} />
            <p className="bubble flex-1 text-lg">{line('welcome', MASCOT_NAME)}</p>
          </div>
        </div>

        <div className="rise mt-7 flex flex-wrap gap-4 justify-center lg:justify-start" style={{ '--i': 4 }}>
          <button type="button" className="btn btn-lg btn-primary" onClick={() => onStart('arena')}>
            <Icon name="play" size={28} /> Play a match
          </button>
          <button type="button" className="btn btn-lg btn-sun" onClick={() => onStart('workshop')}>
            <Icon name="wrench" size={28} /> Build a bot
          </button>
          <button type="button" className="btn btn-lg btn-mint" onClick={() => onStart('missions')}>
            <Icon name="map" size={28} /> Missions
          </button>
        </div>
        <div data-turing-slot />
      </div>

      <div className="order-1 lg:order-2 relative h-[250px] sm:h-[400px] lg:h-[560px]">
        <div className="absolute inset-x-4 bottom-4 top-10 rounded-[2.5rem] bg-white/50 border-[3px] border-white/80" aria-hidden="true" />
        <Suspense fallback={<HeroFallback />}>
          <SceneCanvas
            className="relative w-full h-full"
            camera={{ position: [0, 1.6, 11], fov: 36 }}
            fallback={<HeroFallback />}
            label={`${MASCOT_NAME} the robot waves hello while a rock, paper and scissors float around`}
          >
            <HeroScene />
          </SceneCanvas>
        </Suspense>
      </div>
    </div>
  );
}
