import { Suspense, useCallback, useEffect, useState } from "react";
import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { World } from "../game/world/World";
import { HUD } from "../components/HUD";
import { ActivityHost } from "../components/ActivityHost";
import { GameErrorBoundary } from "../components/GameErrorBoundary";
import { Intro } from "../components/Intro";
import { useGameStore } from "../state/useGameStore";

export const Route = createFileRoute("/")({
  ssr: false,
  // The prerendered shell wraps this route in Suspense; hydration must do the same.
  wrapInSuspense: true,
  head: () => ({
    meta: [
      { title: "Wild Detectives — Cozy Storybook Wildlife Sanctuary" },
      {
        name: "description",
        content:
          "Explore Wildwood Sanctuary as a young detective, meet 18 woodland, arctic, rainforest and grassland animals, and train Oliver's Wildlife Scanner.",
      },
      { property: "og:title", content: "Wild Detectives — Cozy Storybook Wildlife Sanctuary" },
      {
        property: "og:description",
        content:
          "Explore Wildwood Sanctuary as a young detective, meet 18 woodland, arctic, rainforest and grassland animals, and train Oliver's Wildlife Scanner.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  // The prerendered shell is empty, so the first browser render must be too.
  component: () => (
    <ClientOnly>
      <WildDetectivesGame />
    </ClientOnly>
  ),
});

function WildDetectivesGame() {
  const scene = useGameStore((s) => s.scene);
  const [ready, setReady] = useState(false);
  const handleReady = useCallback(() => setReady(true), []);

  // Turing Education signature: browser only, so loaded after hydration.
  useEffect(() => {
    void import("../turing-brand.js");
  }, []);

  return (
    <GameErrorBoundary>
      <div className="wd-app-root" data-scene-ready={ready ? "true" : undefined}>
        <Canvas
          shadows="percentage"
          dpr={[1, 1.5]}
          camera={{ fov: 50, position: [0, 4.2, 14.8], near: 0.1, far: 160 }}
          gl={{
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.05,
          }}
        >
          <Suspense fallback={null}>
            <World onSceneReady={handleReady} />
          </Suspense>
        </Canvas>
        {scene.kind !== "intro" && <HUD />}
        {scene.kind === "activity" && <ActivityHost />}
        {scene.kind === "intro" && <Intro />}
      </div>
    </GameErrorBoundary>
  );
}
