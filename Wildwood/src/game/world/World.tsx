import { memo, useEffect, useMemo, useRef } from "react";
import { Environment, Lightformer, Sky, ContactShadows } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { PlayerController } from "../player/PlayerController";
import { TerrainMesh } from "./TerrainMesh";
import { ResearchCentre } from "./ResearchCentre";
import { BiomeProps, habitatObstacles } from "./BiomeProps";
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
  const playerPos = useRef(new THREE.Vector3(0, getTerrainHeight(0, 8), 8));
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

  const obstacles = useMemo(() => {
    const lodge = [{ x: 0, z: 0, r: 4.35 }];
    const biomeObs = (Object.entries(HABITAT_CENTERS) as [Habitat, [number, number]][]).flatMap(
      ([h, c]) => habitatObstacles(c, 15, h),
    );
    return [...lodge, ...biomeObs];
  }, []);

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
      {(Object.entries(HABITAT_CENTERS) as [Habitat, [number, number]][]).map(([h, center]) => (
        <BiomeProps key={h} habitat={h} center={center} radius={15} />
      ))}

      {/* Floating ambient particles (pollen, fireflies, snow) & drifting clouds */}
      <AmbientParticles reducedEffects={reducedEffects} />

      {/* Sanctuary animals placed cleanly on terrain */}
      {(Object.entries(HABITAT_CENTERS) as [Habitat, [number, number]][]).map(([h, center]) => {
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
      <Oliver position={stationPos(2.0, 5.2)} getPlayerPos={getPlayerPos} />

      {/* Phase 1 intro activities, at the Research Centre */}
      <ActivityStation
        position={stationPos(-5.2, 1.5)}
        activity="spot-similarity"
        title={ACTIVITY_META["spot-similarity"].title}
        icon={ACTIVITY_META["spot-similarity"].icon}
        getPlayerPos={getPlayerPos}
      />
      <ActivityStation
        position={stationPos(5.2, 1.5)}
        activity="animal-parade"
        title={ACTIVITY_META["animal-parade"].title}
        icon={ACTIVITY_META["animal-parade"].icon}
        getPlayerPos={getPlayerPos}
      />

      {/* Phase 3: the Wildlife Scanner and final mission, behind the Research Centre */}
      <ActivityStation
        position={stationPos(-3.2, -5.8)}
        activity="wildlife-scanner"
        title={ACTIVITY_META["wildlife-scanner"].title}
        icon={ACTIVITY_META["wildlife-scanner"].icon}
        getPlayerPos={getPlayerPos}
      />
      <ActivityStation
        position={stationPos(3.2, -5.8)}
        activity="restore-mission"
        title={ACTIVITY_META["restore-mission"].title}
        icon={ACTIVITY_META["restore-mission"].icon}
        getPlayerPos={getPlayerPos}
      />

      {/* Phase 2 activities, distributed in habitats */}
      <ActivityStation
        position={stationPos(HABITAT_CENTERS.woodland[0], HABITAT_CENTERS.woodland[1] + 9.5)}
        activity="missing-animal"
        title={ACTIVITY_META["missing-animal"].title}
        icon={ACTIVITY_META["missing-animal"].icon}
        getPlayerPos={getPlayerPos}
      />
      <ActivityStation
        position={stationPos(HABITAT_CENTERS.woodland[0] + 9.5, HABITAT_CENTERS.woodland[1])}
        activity="forest-footprints"
        title={ACTIVITY_META["forest-footprints"].title}
        icon={ACTIVITY_META["forest-footprints"].icon}
        getPlayerPos={getPlayerPos}
      />
      <ActivityStation
        position={stationPos(HABITAT_CENTERS.arctic[0], HABITAT_CENTERS.arctic[1] + 9.5)}
        activity="mystery-animal"
        title={ACTIVITY_META["mystery-animal"].title}
        icon={ACTIVITY_META["mystery-animal"].icon}
        getPlayerPos={getPlayerPos}
      />
      <ActivityStation
        position={stationPos(HABITAT_CENTERS.rainforest[0] + 9.5, HABITAT_CENTERS.rainforest[1])}
        activity="unusual-visitor"
        title={ACTIVITY_META["unusual-visitor"].title}
        icon={ACTIVITY_META["unusual-visitor"].icon}
        getPlayerPos={getPlayerPos}
      />
      <ActivityStation
        position={stationPos(HABITAT_CENTERS.grassland[0], HABITAT_CENTERS.grassland[1] - 9.5)}
        activity="hidden-pattern"
        title={ACTIVITY_META["hidden-pattern"].title}
        icon={ACTIVITY_META["hidden-pattern"].icon}
        getPlayerPos={getPlayerPos}
      />

      {!reducedEffects && (
        <ContactShadows position={[0, 0.02, 0]} opacity={0.32} blur={2.4} far={12} />
      )}

      <PlayerController playerPosRef={playerPos} obstacles={obstacles} />
    </>
  );
});
