import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { useCalm } from '../hooks/useCalmMode.jsx';

let webglSupport = null;
export function hasWebGL() {
  if (webglSupport === null) {
    try {
      const canvas = document.createElement('canvas');
      webglSupport = Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
    } catch {
      webglSupport = false;
    }
  }
  return webglSupport;
}

class SceneBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error) {
    // eslint-disable-next-line no-console
    console.warn('3D scene failed, showing the flat fallback instead:', error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * Shared wrapper for every 3D scene:
 *  - falls back to a flat illustration if WebGL is missing or crashes
 *  - pauses rendering when scrolled off-screen
 *  - uses on-demand rendering in calm mode
 *  - caps pixel ratio so school laptops stay smooth
 */
export default function SceneCanvas({ children, fallback = null, className = '', style, camera, orthographic = false, label, interactive = true }) {
  const { calm } = useCalm();
  const hostRef = useRef(null);
  const [visible, setVisible] = useState(true);
  const supported = useMemo(() => hasWebGL(), []);

  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  if (!supported) return <div className={className} style={style}>{fallback}</div>;

  return (
    <div ref={hostRef} className={className} style={style} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <SceneBoundary fallback={fallback}>
        <Canvas
          dpr={[1, 1.5]}
          flat
          orthographic={orthographic}
          camera={camera}
          frameloop={!visible ? 'never' : calm ? 'demand' : 'always'}
          gl={{ antialias: true, alpha: true, powerPreference: 'default' }}
          style={{ pointerEvents: interactive ? 'auto' : 'none' }}
        >
          <ambientLight intensity={1.15} />
          <directionalLight position={[4, 7, 6]} intensity={2.1} />
          <directionalLight position={[-5, 2, -3]} intensity={0.5} color="#b9d7ff" />
          {children}
        </Canvas>
      </SceneBoundary>
    </div>
  );
}
