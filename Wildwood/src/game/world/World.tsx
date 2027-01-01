import { memo, useEffect, useMemo, useRef } from "react";
import { GuideArrow } from "./GuideArrow";
import { Environment, Lightformer, Sky } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { PlayerController } from "../player/PlayerController";
import { TerrainMesh } from "./TerrainMesh";
import { ResearchCentre } from "./ResearchCentre";
import { BiomeProps } from "./BiomeProps";
import { getObstacles } from "./layout";
import { LODGE, OLIVER_SITE, PLAYER_START, STATION_SITES } from "./sites";
import { AmbientParticles } from "./AmbientParticles";
import { HABITAT_CENTERS, getTerrainHeight } from "./terrain";
import { getAnimalSpawnPositions } from "./spawn";
import { InteractableAnimal } from "../interactions/InteractableAnimal";
import { ActivityStation } from "../interactions/ActivityStation";
import { Oliver } from "../../characters/Oliver";
import { animalsByPrimaryHabitat, type Habitat } from "../../data/animals";
import { ACTIVITY_META } from "../../data/activityMeta";
import { useGameStore, type ActivityId } from "../../state/useGameStore";

export const World = memo(function World({ onSceneReady }: { onSceneReady?: () => void }) {
  const playerPos = useRef(
    new THREE.Vector3(PLAYER_START[0], getTerrainHeight(...PLAYER_START), PLAYER_START[1]),
  );
  const reducedEffects = useGameStore((s) => s.reducedEffects);
  const signaledReady = useRef(false);

  useFrame(() => {
    if (!signaledReady.current) {
      signaledReady.current = true;
      queueMicrotask(() => onSceneReady?.());
    }
  });

  // Dev-only inspection hook for automated visual & behavioral checks
  useEffect(() => {
    if (typeof window === "undefined") return;
    const w = window as unknown as Record<string, unknown>;
    w["__game"] = {
      getPlayerPos: () => ({
        x: Number(playerPos.current.x.toFixed(2)),
        y: Number(playerPos.current.y.toFixed(2)),
        z: Number(playerPos.current.z.toFixed(2)),
      }),
      teleport: (x: number, z: number) => {
        playerPos.current.set(x, getTerrainHeight(x, z), z);
      },
      openActivity: (id: ActivityId) => useGameStore.getState().openActivity(id),
      closeActivity: () => useGameStore.getState().closeActivity(),
      getState: () => {
        const s = useGameStore.getState();
        return {
          scene: s.scene,
          currentHabitat: s.currentHabitat,
          completed: s.completedActivities.length,
          discovered: s.discoveredAnimals.length,
        };
      },
    };
    return () => {
      delete w["__game"];
    };
  }, []);

  const obstacles = useMemo(() => getObstacles(), []);
  // Only the lodge pushes the camera in; trees turn see-through instead (BiomeProps).
  const viewBlockers = useMemo(() => [LODGE], []);

  const getPlayerPos = () => playerPos.current;
  const stationPos = (x: number, z: number): [number, number, number] => [
    x,
    getTerrainHeight(x, z),
    z,
  ];

  return (
    <>
      {/* Cozy warm golden-afternoon sky & soft atmospheric fog */}
      <color attach="background" args={["#d8ead6"]} />
      <fog attach="fog" args={["#dfecd8", 34, 92]} />
      <Sky
        sunPosition={[55, 34, 24]}
        turbidity={5.5}
        rayleigh={1.15}
        mieCoefficient={0.005}
        mieDirectionalG={0.82}
      />

      {/* Local image-based lighting (no external HDR CDN fetch) */}
      <Environment resolution={128}>
        <Lightformer intensity={1.8} color="#fff2d6" position={[12, 12, 8]} scale={[14, 14, 1]} />
        <Lightformer intensity={1.1} color="#c5e3f2" position={[-12, 6, -8]} scale={[16, 8, 1]} />
        <Lightformer
          intensity={0.7}
          color="#d9c698"
          position={[0, -6, 0]}
          rotation-x={-Math.PI / 2}
          scale={[20, 20, 1]}
        />
      </Environment>

      {/* Warm key sunlight + cool sky / warm grass hemisphere fill */}
      <hemisphereLight args={["#e8f4ff", "#889e64", 0.72]} />
      <directionalLight
        position={[28, 38, 18]}
        intensity={1.45}
        color="#fff3d6"
        castShadow={!reducedEffects}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-45}
        shadow-camera-right={45}
        shadow-camera-top={45}
        shadow-camera-bottom={-45}
        shadow-camera-near={1}
        shadow-camera-far={120}
        shadow-bias={-0.0005}
      />

      {/* Continuous rolling painterly terrain & cobblestone paths */}
      <TerrainMesh />

      {/* Storybook Research Centre lodge */}
      <ResearchCentre />

      {/* Biome-specific flora, trees, boulders, wildflowers & ponds */}
      {(Object.keys(HABITAT_CENTERS) as Habitat[]).map((h) => (
        <BiomeProps key={h} habitat={h} getPlayerPos={getPlayerPos} />
      ))}

      {/* Floating ambient particles (pollen, fireflies, snow) & drifting clouds */}
      <AmbientParticles reducedEffects={reducedEffects} />

      {/* Sanctuary animals placed cleanly on terrain */}
      {(Object.entries(HABITAT_CENTERS) as [Habitat, [number, number]][]).map(([h]) => {
        const animals = animalsByPrimaryHabitat(h);
        const positions = getAnimalSpawnPositions(h, animals.length);
        return animals.map((animal, i) => {
          const [x, z] = positions[i]!;
          return (
            <InteractableAnimal
              key={animal.id}
              animal={animal}
              position={[x, getTerrainHeight(x, z), z]}
              getPlayerPos={getPlayerPos}
            />
          );
        });
      })}

      {/* Oliver the Detective Owl */}
      <Oliver position={stationPos(...OLIVER_SITE)} getPlayerPos={getPlayerPos} />

      {(Object.keys(STATION_SITES) as ActivityId[]).map((id) => (
        <ActivityStation
          key={id}
          position={stationPos(...STATION_SITES[id])}
          activity={id}
          title={ACTIVITY_META[id].title}
          icon={ACTIVITY_META[id].icon}
          getPlayerPos={getPlayerPos}
        />
      ))}

      <GuideArrow getPlayerPos={getPlayerPos} />
      <PlayerController
        playerPosRef={playerPos}
        obstacles={obstacles}
        viewBlockers={viewBlockers}
      />
    </>
  );
});
