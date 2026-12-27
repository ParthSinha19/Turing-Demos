import React, { Suspense, lazy } from 'react';
import { WorldBoundary, canDraw3D } from './Stage.jsx';
import { useMedia } from '../useMedia.js';

const GalaxyWorld = lazy(() => import('./GalaxyWorld.jsx'));

/** The planets of the story: all five, or one close up. `fallback` covers devices without 3D. */
export default function PlanetView({ fallback = null, ...world }) {
  const still = useMedia('(prefers-reduced-motion: reduce)');
  if (!canDraw3D) return fallback;
  return <WorldBoundary fallback={fallback}><Suspense fallback={null}><GalaxyWorld still={still} {...world} /></Suspense></WorldBoundary>;
}
