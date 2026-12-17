import React, { Suspense, lazy } from 'react';
const SceneCanvas = lazy(() => import('../three/SceneCanvas.jsx'));
import { useCalm } from '../hooks/useCalmMode.jsx';

const BackdropScene = lazy(() => import('../three/BackdropScene.jsx'));

/** Fixed, full-screen layer of floating 3D toys behind the whole app. Off in calm mode. */
export default function Backdrop() {
  const { calm } = useCalm();
  if (calm) return null;
  return (
    <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
      <Suspense fallback={null}>
        <SceneCanvas interactive={false} camera={{ position: [0, 0, 10], fov: 50 }} className="w-full h-full">
          <BackdropScene />
        </SceneCanvas>
      </Suspense>
    </div>
  );
}
