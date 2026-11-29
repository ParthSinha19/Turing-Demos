import { useGameStore } from "../state/useGameStore";
import { SpotTheSimilarity } from "../activities/similarities/SpotTheSimilarity";
import { AnimalParade } from "../activities/sequences/AnimalParade";
import { MissingAnimal } from "../activities/mystery/MissingAnimal";
import { ForestFootprints } from "../activities/footprints/ForestFootprints";
import { MysteryAnimal } from "../activities/mystery/MysteryAnimal";
import { UnusualVisitor } from "../activities/similarities/UnusualVisitor";
import { HiddenPattern } from "../activities/patterns/HiddenPattern";
import { WildlifeScanner } from "../activities/scanner/WildlifeScanner";
import { RestoreMission } from "../activities/scanner/RestoreMission";

export function ActivityHost() {
  const scene = useGameStore((s) => s.scene);
  if (scene.kind !== "activity") return null;

  switch (scene.activity) {
    case "spot-similarity":
      return <SpotTheSimilarity />;
    case "animal-parade":
      return <AnimalParade />;
    case "missing-animal":
      return <MissingAnimal />;
    case "forest-footprints":
      return <ForestFootprints />;
    case "mystery-animal":
      return <MysteryAnimal />;
    case "unusual-visitor":
      return <UnusualVisitor />;
    case "hidden-pattern":
      return <HiddenPattern />;
    case "wildlife-scanner":
      return <WildlifeScanner />;
    case "restore-mission":
      return <RestoreMission />;
    default:
      return null;
  }
}
