import { describe, expect, it } from "vitest";
import { ANIMALS, animalsByHabitat, animalsByPrimaryHabitat, getAnimal } from "../data/animals";
import { animalToFeatureInput, type FeatureInput } from "../ai/classifier/features";
import { classify } from "../ai/classifier/knn";
import {
  getBiomeAt,
  getPondCenter,
  getTerrainHeight,
  HABITAT_CENTERS,
} from "../game/world/terrain";
import { getAnimalSpawnPositions } from "../game/world/spawn";

describe("Wild Detectives curriculum data & AI classifier", () => {
  it("keeps all 18 sanctuary animals across the 4 habitats intact", () => {
    expect(ANIMALS).toHaveLength(18);
    expect(animalsByHabitat("woodland").length).toBeGreaterThanOrEqual(6);
    expect(animalsByHabitat("arctic").length).toBeGreaterThanOrEqual(4);
    expect(animalsByHabitat("rainforest").length).toBeGreaterThanOrEqual(4);
    expect(animalsByHabitat("grassland").length).toBeGreaterThanOrEqual(4);
    expect(getAnimal("fox").footprint?.toes).toBe(4);
  });

  it("places every species in exactly one primary habitat roster", () => {
    const habitats = ["woodland", "arctic", "rainforest", "grassland"] as const;
    const roster = habitats.flatMap((habitat) => animalsByPrimaryHabitat(habitat));
    const ids = roster.map((animal) => animal.id);

    expect(roster).toHaveLength(ANIMALS.length);
    expect(new Set(ids).size).toBe(ANIMALS.length);
    expect(ids).toContain("owl");
    expect(ids).toContain("lion");
    expect(animalsByPrimaryHabitat("woodland")).toHaveLength(6);
    expect(animalsByPrimaryHabitat("arctic")).toHaveLength(4);
    expect(animalsByPrimaryHabitat("rainforest")).toHaveLength(4);
    expect(animalsByPrimaryHabitat("grassland")).toHaveLength(4);
  });

  it("keeps every animal spawn inside the sanctuary and clear of pond water", () => {
    const habitats = ["woodland", "arctic", "rainforest", "grassland"] as const;
    const spawned = habitats.flatMap((habitat) => {
      const positions = getAnimalSpawnPositions(habitat, animalsByPrimaryHabitat(habitat).length);
      const [pondX, pondZ] = getPondCenter(habitat);

      for (let i = 0; i < positions.length; i++) {
        for (let j = i + 1; j < positions.length; j++) {
          const [x1, z1] = positions[i]!;
          const [x2, z2] = positions[j]!;
          expect(Math.hypot(x1 - x2, z1 - z2)).toBeGreaterThan(4.5);
        }
      }

      return positions.map(([x, z]) => ({
        habitat,
        x,
        z,
        pondDistance: Math.hypot(x - pondX, z - pondZ),
      }));
    });

    expect(spawned).toHaveLength(ANIMALS.length);
    for (const point of spawned) {
      expect(Math.hypot(point.x, point.z)).toBeLessThan(44);
      expect(point.pondDistance).toBeGreaterThanOrEqual(3.79);
      expect(HABITAT_CENTERS[point.habitat]).toBeDefined();
    }
    expect(getAnimalSpawnPositions("woodland", -2)).toEqual([]);
    expect(getAnimalSpawnPositions("woodland", Number.NaN)).toEqual([]);
  });

  it("classifies a typical robin as a bird and flags tricky bat features transparently", () => {
    const training = ANIMALS.map((a) => ({
      id: a.id,
      name: a.name,
      label: a.animalGroup,
      features: animalToFeatureInput(a),
    }));

    const robinPred = classify(
      {
        legs: 2,
        covering: "feathers",
        diet: "omnivore",
        movement: ["flying"],
        habitat: ["woodland"],
      },
      training,
      3,
    );
    expect(robinPred.label).toBe("bird");
    expect(robinPred.neighbors).toHaveLength(3);

    const batPred = classify(
      { legs: 2, covering: "fur", diet: "omnivore", movement: ["flying"], habitat: ["woodland"] },
      training,
      3,
    );
    expect(batPred.neighbors.length).toBe(3);
    expect(batPred.neighbors[0]?.sharedFeatures.length).toBeGreaterThan(0);
  });

  it("keeps classifier confidence finite when k is zero or negative", () => {
    const training = ANIMALS.map((a) => ({
      id: a.id,
      name: a.name,
      label: a.animalGroup,
      features: animalToFeatureInput(a),
    }));
    const robin: FeatureInput = {
      legs: 2,
      covering: "feathers",
      diet: "omnivore",
      movement: ["flying"],
      habitat: ["woodland"],
    };

    const zeroK = classify(robin, training, 0);
    const negativeK = classify(robin, training, -4);

    expect(zeroK.neighbors).toHaveLength(1);
    expect(negativeK.neighbors).toHaveLength(1);
    expect(Number.isFinite(zeroK.confidence)).toBe(true);
    expect(Number.isFinite(negativeK.confidence)).toBe(true);
  });

  it("computes flat clearing height at Research Centre and resolves all biomes", () => {
    expect(getTerrainHeight(0, 0)).toBeCloseTo(0, 2);
    expect(getBiomeAt(0, 0)).toBe("centre");
    expect(getBiomeAt(-26, -26)).toBe("woodland");
    expect(getBiomeAt(26, -26)).toBe("arctic");
    expect(getBiomeAt(-26, 26)).toBe("rainforest");
    expect(getBiomeAt(26, 26)).toBe("grassland");
  });
});
