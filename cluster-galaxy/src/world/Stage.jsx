import React, { Component, Suspense, lazy } from 'react';
import { creatureLabel } from './label.js';

// three.js is only downloaded when a 3D scene is first shown.
const World = lazy(() => import('./World.jsx'));

export const canDraw3D = (() => {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
})();

export class WorldBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

/** The same game with picture cards, for devices that cannot draw 3D. */
function Flat({ creatures, zones = [], art }) {
  return <div className="flat-world">
    <div className="flat-zones">{zones.map((zone) => zone.label && <button key={zone.key} type="button" data-help={zone.key} aria-disabled={!zone.onSelect} className={`creature-tag zone-tag ${zone.active ? 'is-selected' : ''}`} style={{ '--zone': zone.color }} onClick={zone.onSelect}><b>{zone.label}</b>{zone.detail && <small>{zone.detail}</small>}</button>)}</div>
    <div className="flat-cards">{creatures.map((c) => <button key={c.alien.id} type="button" data-help={c.alien.id} className={`flat-card ${c.selected || c.example ? 'is-selected' : ''}`} aria-label={creatureLabel(c.alien)} onClick={() => c.onSelect?.(c.alien)}>{art(c.alien)}<span>{c.tag || c.alien.name}</span></button>)}</div>
  </div>;
}

export default function Stage({ label, children, ...world }) {
  const flat = <Flat {...world} />;
  return <section className="nova-stage" aria-label={label}>
    <div className="nova-view">
      {canDraw3D
        ? <WorldBoundary fallback={flat}><Suspense fallback={<p className="nova-loading">Landing…</p>}><World {...world} /></Suspense></WorldBoundary>
        : flat}
    </div>
    {children}
  </section>;
}
