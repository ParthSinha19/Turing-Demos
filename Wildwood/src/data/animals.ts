// Central animal dataset. EVERY activity and the AI classifier reads from this
// single source of truth — no contradictory per-module animal records.

export type Habitat = "woodland" | "arctic" | "rainforest" | "grassland";
export type Covering = "fur" | "feathers" | "scales" | "smooth-skin";
export type Diet = "herbivore" | "carnivore" | "omnivore";
export type Movement =
  | "walking"
  | "running"
  | "hopping"
  | "flying"
  | "swimming"
  | "climbing"
  | "waddling"
  | "slithering";
export type AnimalGroup = "mammal" | "bird" | "amphibian" | "reptile";

export interface Footprint {
  toes: number;
  sizeCm: number; // length of print
  shape: "round" | "paw" | "hoofed" | "webbed" | "clawed";
  strideSpacingCm: number; // distance between prints
}

export interface Animal {
  id: string;
  name: string;
  habitat: Habitat[];
  covering: Covering;
  legs: number;
  diet: Diet;
  movement: Movement[];
  animalGroup: AnimalGroup;
  color: string; // primary color for procedural model + UI chip
  accentColor: string;
  size: "small" | "medium" | "large";
  footprint?: Footprint;
  funFact: string;
}

export const ANIMALS: Animal[] = [
  // Woodland
  {
    id: "fox",
    name: "Fox",
    habitat: ["woodland", "grassland"],
    covering: "fur",
    legs: 4,
    diet: "omnivore",
    movement: ["walking", "running"],
    animalGroup: "mammal",
    color: "#d9711f",
    accentColor: "#fff4e6",
    size: "medium",
    footprint: { toes: 4, sizeCm: 5, shape: "paw", strideSpacingCm: 30 },
    funFact: "Foxes use the Earth's magnetic field to help them hunt.",
  },
  {
    id: "rabbit",
    name: "Rabbit",
    habitat: ["woodland", "grassland"],
    covering: "fur",
    legs: 4,
    diet: "herbivore",
    movement: ["hopping"],
    animalGroup: "mammal",
    color: "#cbb7a3",
    accentColor: "#ffffff",
    size: "small",
    footprint: { toes: 4, sizeCm: 3, shape: "paw", strideSpacingCm: 45 },
    funFact: "A rabbit's teeth never stop growing.",
  },
  {
    id: "deer",
    name: "Deer",
    habitat: ["woodland"],
    covering: "fur",
    legs: 4,
    diet: "herbivore",
    movement: ["walking", "running"],
    animalGroup: "mammal",
    color: "#a9754a",
    accentColor: "#f5e6d8",
    size: "large",
    footprint: { toes: 2, sizeCm: 7, shape: "hoofed", strideSpacingCm: 60 },
    funFact: "Deer can rotate their ears to listen in different directions.",
  },
  {
    id: "hedgehog",
    name: "Hedgehog",
    habitat: ["woodland"],
    covering: "fur",
    legs: 4,
    diet: "omnivore",
    movement: ["walking"],
    animalGroup: "mammal",
    color: "#8a7b6c",
    accentColor: "#e8ded2",
    size: "small",
    footprint: { toes: 5, sizeCm: 2, shape: "paw", strideSpacingCm: 10 },
    funFact: "Hedgehogs have around 5,000 spines.",
  },
  {
    id: "squirrel",
    name: "Squirrel",
    habitat: ["woodland"],
    covering: "fur",
    legs: 4,
    diet: "omnivore",
    movement: ["climbing", "running"],
    animalGroup: "mammal",
    color: "#b5651d",
    accentColor: "#f0d9b5",
    size: "small",
    footprint: { toes: 4, sizeCm: 2.5, shape: "paw", strideSpacingCm: 20 },
    funFact:
      "Squirrels forget where they bury up to half their nuts — accidentally planting trees!",
  },
  {
    id: "owl",
    name: "Owl",
    habitat: ["woodland"],
    covering: "feathers",
    legs: 2,
    diet: "carnivore",
    movement: ["flying"],
    animalGroup: "bird",
    color: "#8b6b4a",
    accentColor: "#f5ead6",
    size: "medium",
    funFact: "Owls can turn their heads up to 270 degrees.",
  },

  // Arctic
  {
    id: "penguin",
    name: "Penguin",
    habitat: ["arctic"],
    covering: "feathers",
    legs: 2,
    diet: "carnivore",
    movement: ["waddling", "swimming"],
    animalGroup: "bird",
    color: "#1c1c2b",
    accentColor: "#ffffff",
    size: "medium",
    footprint: { toes: 3, sizeCm: 9, shape: "webbed", strideSpacingCm: 15 },
    funFact: 'Penguins can\'t fly, but they "fly" through water.',
  },
  {
    id: "polar-bear",
    name: "Polar Bear",
    habitat: ["arctic"],
    covering: "fur",
    legs: 4,
    diet: "carnivore",
    movement: ["walking", "swimming"],
    animalGroup: "mammal",
    color: "#f5f5f0",
    accentColor: "#dfe6e9",
    size: "large",
    footprint: { toes: 5, sizeCm: 20, shape: "paw", strideSpacingCm: 80 },
    funFact: "A polar bear's skin is actually black under its fur.",
  },
  {
    id: "arctic-fox",
    name: "Arctic Fox",
    habitat: ["arctic"],
    covering: "fur",
    legs: 4,
    diet: "omnivore",
    movement: ["walking", "running"],
    animalGroup: "mammal",
    color: "#eef2f3",
    accentColor: "#c9d6d9",
    size: "small",
    footprint: { toes: 4, sizeCm: 4, shape: "paw", strideSpacingCm: 25 },
    funFact: "Arctic foxes change colour with the seasons.",
  },
  {
    id: "seal",
    name: "Seal",
    habitat: ["arctic"],
    covering: "fur",
    legs: 0,
    diet: "carnivore",
    movement: ["swimming"],
    animalGroup: "mammal",
    color: "#6b7280",
    accentColor: "#d1d5db",
    size: "large",
    funFact: "Seals can sleep underwater, surfacing automatically to breathe.",
  },

  // Rainforest
  {
    id: "parrot",
    name: "Parrot",
    habitat: ["rainforest"],
    covering: "feathers",
    legs: 2,
    diet: "omnivore",
    movement: ["flying", "climbing"],
    animalGroup: "bird",
    color: "#2ecc71",
    accentColor: "#e74c3c",
    size: "small",
    funFact: "Some parrots can live for over 80 years.",
  },
  {
    id: "monkey",
    name: "Monkey",
    habitat: ["rainforest"],
    covering: "fur",
    legs: 4,
    diet: "omnivore",
    movement: ["climbing", "running"],
    animalGroup: "mammal",
    color: "#8d5524",
    accentColor: "#e8c39e",
    size: "medium",
    footprint: { toes: 5, sizeCm: 8, shape: "paw", strideSpacingCm: 35 },
    funFact: "Monkeys use their tails like an extra hand for balance and gripping.",
  },
  {
    id: "frog",
    name: "Frog",
    habitat: ["rainforest"],
    covering: "smooth-skin",
    legs: 4,
    diet: "carnivore",
    movement: ["hopping", "swimming"],
    animalGroup: "amphibian",
    color: "#27ae60",
    accentColor: "#f1c40f",
    size: "small",
    footprint: { toes: 5, sizeCm: 2, shape: "webbed", strideSpacingCm: 20 },
    funFact: "Frogs absorb water and breathe partly through their skin.",
  },
  {
    id: "toucan",
    name: "Toucan",
    habitat: ["rainforest"],
    covering: "feathers",
    legs: 2,
    diet: "omnivore",
    movement: ["flying"],
    animalGroup: "bird",
    color: "#1c1c1c",
    accentColor: "#f39c12",
    size: "medium",
    funFact: "A toucan's huge beak helps it stay cool.",
  },

  // Grassland
  {
    id: "zebra",
    name: "Zebra",
    habitat: ["grassland"],
    covering: "fur",
    legs: 4,
    diet: "herbivore",
    movement: ["walking", "running"],
    animalGroup: "mammal",
    color: "#1c1c1c",
    accentColor: "#ffffff",
    size: "large",
    footprint: { toes: 1, sizeCm: 10, shape: "hoofed", strideSpacingCm: 90 },
    funFact: "Every zebra's stripe pattern is unique, like a fingerprint.",
  },
  {
    id: "giraffe",
    name: "Giraffe",
    habitat: ["grassland"],
    covering: "fur",
    legs: 4,
    diet: "herbivore",
    movement: ["walking", "running"],
    animalGroup: "mammal",
    color: "#e0a94e",
    accentColor: "#8b5a2b",
    size: "large",
    footprint: { toes: 2, sizeCm: 15, shape: "hoofed", strideSpacingCm: 110 },
    funFact: "A giraffe's tongue can be up to 50cm long.",
  },
  {
    id: "elephant",
    name: "Elephant",
    habitat: ["grassland"],
    covering: "smooth-skin",
    legs: 4,
    diet: "herbivore",
    movement: ["walking"],
    animalGroup: "mammal",
    color: "#8e8e8e",
    accentColor: "#c4c4c4",
    size: "large",
    footprint: { toes: 5, sizeCm: 40, shape: "round", strideSpacingCm: 120 },
    funFact: "Elephants can recognise themselves in a mirror.",
  },
  {
    id: "lion",
    name: "Lion",
    habitat: ["grassland"],
    covering: "fur",
    legs: 4,
    diet: "carnivore",
    movement: ["walking", "running"],
    animalGroup: "mammal",
    color: "#c9942f",
    accentColor: "#7a4a1e",
    size: "large",
    footprint: { toes: 4, sizeCm: 10, shape: "paw", strideSpacingCm: 70 },
    funFact: "A lion's roar can be heard up to 8km away.",
  },
];

export const getAnimal = (id: string): Animal => {
  const found = ANIMALS.find((a) => a.id === id);
  if (!found) throw new Error(`Unknown animal id: ${id}`);
  return found;
};

export const animalsByHabitat = (h: Habitat) => ANIMALS.filter((a) => a.habitat.includes(h));

/**
 * Returns the unique animal roster physically placed in a habitat.
 * Animals with multiple suitable habitats are assigned to their first habitat
 * so the 3D world contains every species exactly once instead of duplicating
 * shared species and accidentally omitting others.
 */
export const animalsByPrimaryHabitat = (h: Habitat) =>
  ANIMALS.filter((animal) => animal.habitat[0] === h);

export const HABITATS: {
  id: Habitat;
  name: string;
  blurb: string;
  skyColor: string;
  groundColor: string;
  fogColor: string;
}[] = [
  {
    id: "woodland",
    name: "Whispering Woodland",
    blurb: "Tall trees, dappled light, rustling leaves.",
    skyColor: "#bcd6b0",
    groundColor: "#4f7a3a",
    fogColor: "#cfe3c4",
  },
  {
    id: "arctic",
    name: "Frostlight Arctic",
    blurb: "Snowy plains and icy winds.",
    skyColor: "#dceeff",
    groundColor: "#eef6fb",
    fogColor: "#e8f4ff",
  },
  {
    id: "rainforest",
    name: "Emerald Rainforest",
    blurb: "Dense canopy, bright colours, warm mist.",
    skyColor: "#a9d6c0",
    groundColor: "#2f6b3c",
    fogColor: "#bfe3cf",
  },
  {
    id: "grassland",
    name: "Sunlit Grassland",
    blurb: "Golden grass stretching to the horizon.",
    skyColor: "#ffe6a8",
    groundColor: "#c2a84e",
    fogColor: "#ffe9bd",
  },
];
