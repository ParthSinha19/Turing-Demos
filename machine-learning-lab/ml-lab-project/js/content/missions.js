// Missions are data. To add one: add a CSV + manifest entry, then add an object here.
const J = ['colour', 'shape', 'size'];
const AN = ['legs', 'covering', 'habitat', 'movement', 'lays_eggs', 'colour'];

export const MISSIONS = [
  // ---------------- Junior ----------------
  { id: 'j-fruit', level: 'junior', title: 'The Fruit Bowl', icon: '🍎', dataset: 'fruit',
    labels: ['apple', 'orange', 'banana'], features: J, start: J, choose: false, goal: 7,
    brief: 'The kitchen robots keep mixing up the fruit! Can you teach Dot apple, orange and banana?',
    need: 'Name apples, oranges and bananas', have: 'A box of fruit, and more fruit in the crate' },
  { id: 'j-veg', level: 'junior', title: 'Garden Crunch', icon: '🥕', dataset: 'veg',
    labels: ['carrot', 'tomato', 'broccoli'], features: J, start: ['colour'], choose: true, goal: 7,
    brief: 'The garden robot is picking vegetables. Teach Dot carrot, tomato and broccoli. This time YOU pick what Dot looks at!',
    need: 'Name carrots, tomatoes and broccoli', have: 'Vegetables from the garden beds' },
  { id: 'j-bugs', level: 'junior', title: 'Minibeast Patrol', icon: '🐞', dataset: 'minibeasts',
    labels: ['ladybird', 'bee', 'snail'], features: J, start: ['size'], choose: true, goal: 7,
    brief: 'Minibeasts live all over the Glasshouse. Teach Dot ladybird, bee and snail.',
    need: 'Name ladybirds, bees and snails', have: 'Minibeast picture cards' },
  { id: 'j-final', level: 'junior', title: 'The Big Harvest Challenge', icon: '🏆', dataset: 'harvest', final: true,
    labels: ['strawberry', 'lemon', 'grapes', 'pear'], features: J, start: [], choose: true, goal: 8,
    brief: 'Harvest day! Four new fruits. You are the researcher now. Teach Dot all by yourself.',
    need: 'Name strawberries, lemons, grapes and pears', have: 'The harvest baskets' },

  // ---------------- Researcher ----------------
  { id: 'r-census', level: 'researcher', title: 'The Animal Census', icon: '🦇', dataset: 'animals',
    labels: ['mammal', 'bird', 'fish'], features: AN, start: [], choose: true, goal: 0.8, faults: { mislabel: 2 },
    brief: 'Our wildlife cameras spot animals all day. We need a machine that can sort them into mammals, birds and fish. Watch out: an intern filled in some of the labels.',
    need: 'Sort animals into mammal, bird or fish', have: 'Field cards with six recorded features' },
  { id: 'r-recycle', level: 'researcher', title: 'The Recycling Bench', icon: '♻️', dataset: 'recycling',
    labels: ['metal', 'glass', 'plastic', 'paper'], features: ['magnetic', 'see_through', 'bends', 'mass_g', 'colour'], start: [], choose: true, goal: 0.75, faults: { mislabel: 2 },
    brief: 'The Glasshouse recycling arm throws things in the wrong bin. Teach it to tell metal, glass, plastic and paper apart from simple tests.',
    need: 'Sort objects into four materials', have: 'Observation cards (simulated classroom data)' },
  { id: 'r-creatures', level: 'researcher', title: 'The Tricky Six', icon: '🐸', dataset: 'creatures',
    labels: ['mammal', 'bird', 'fish', 'reptile', 'amphibian', 'insect'], features: AN, start: [], choose: true, goal: 0.75, faults: { mislabel: 2 },
    brief: 'The reptile house and the insect dome have opened. Now there are six animal groups, and several look alike.',
    need: 'Sort animals into six groups', have: 'A bigger, muddier set of field cards' },
  { id: 'r-final', level: 'researcher', title: 'Island Survey', icon: '🏝️', dataset: 'island', final: true,
    labels: ['mammal', 'bird', 'fish', 'reptile'], features: AN, start: [], choose: true, goal: 0.8, faults: { mislabel: 3 },
    brief: 'An expedition has returned from an island with unfamiliar animals. Plan the whole study yourself and hand in your best model.',
    need: 'Classify island animals into four groups', have: 'Expedition field cards' },

  // ---------------- Senior ----------------
  { id: 's-iris', level: 'senior', title: 'The Iris Problem', icon: '🌸', dataset: 'iris', auto: { sealed: 0.2 },
    labels: ['setosa', 'versicolor', 'virginica'], features: ['sepal_length_cm', 'sepal_width_cm', 'petal_length_cm', 'petal_width_cm'], start: ['sepal_length_cm', 'sepal_width_cm'], choose: true,
    goal: 0.9, faults: { mislabel: 7, missing: 3, outlier: 2, feature: 'petal_length_cm' },
    brief: 'Build a classifier for three iris species from 150 real measurements. Our working copy of the lab book contains recording errors. Choose features, a model and a split, then justify them.',
    need: 'Classify iris species from measurements', have: '150 flowers, four measurements each' },
  { id: 's-sensors', level: 'senior', title: 'Signal and Noise', icon: '📡', dataset: 'sensors', auto: { sealed: 0.2 },
    labels: ['healthy', 'thirsty', 'overwatered'], features: ['soil_moisture', 'temperature_c', 'light', 'tray_number'], start: ['soil_moisture', 'temperature_c', 'light', 'tray_number'], choose: true,
    goal: 0.65, faults: {},
    brief: 'Predict plant health from glasshouse sensors. The readings are noisy and some labels are simply wrong. A model that scores brilliantly on training data may be fooling you.',
    need: 'Predict plant status from sensor readings', have: '150 simulated, noisy sensor records' },
  { id: 's-final', level: 'senior', title: 'Penguin Field Station', icon: '🐧', dataset: 'penguins', auto: { sealed: 0.2 }, final: true,
    labels: ['Adelie', 'Chinstrap', 'Gentoo'], features: ['bill_length_mm', 'bill_depth_mm', 'flipper_length_mm', 'body_mass_g', 'island', 'sex', 'year'], start: [], choose: true,
    goal: 0.92, faults: { mislabel: 8, outlier: 2, feature: 'body_mass_g' },
    brief: 'A research team in Antarctica needs penguin species identified from field measurements. Real data, real gaps. Design and defend your whole method.',
    need: 'Identify three penguin species', have: '344 real penguin records with missing values' },
];

// The walking-tour practice activity. It runs through the real stations.
const P = (id, colour, shape, label, pool) => ({ id, colour, shape, size: 5, label, pool, name: '', art: '' });
export const PRACTICE = {
  mission: { id: 'practice', level: 'junior', title: 'Practice: Leaf or Pebble?', icon: '🍃', dataset: 'practice',
    labels: ['leaf', 'pebble'], features: ['colour', 'shape'], start: ['colour', 'shape'], choose: false, goal: 4,
    brief: 'Practice time! Teach Dot which things are leaves and which are pebbles.', need: 'Tell leaves from pebbles', have: 'A few things from the path' },
  data: {
    spec: { id: 'practice', targetColumn: 'kind', columns: [{ name: 'colour', label: 'Colour', type: 'category' }, { name: 'shape', label: 'Shape', type: 'category' }], attribution: 'Practice objects.' },
    rows: [
      P('p1', 'green', 'pointed', 'leaf', 'box'), P('p2', 'green', 'pointed', 'leaf', 'box'),
      P('p3', 'grey', 'smooth', 'pebble', 'box'), P('p4', 'grey', 'smooth', 'pebble', 'box'),
      P('p5', 'brown', 'pointed', 'leaf', 'crate'), P('p6', 'brown', 'smooth', 'pebble', 'crate'),
      P('t1', 'green', 'pointed', 'leaf', 'test'), P('t2', 'grey', 'smooth', 'pebble', 'test'),
      P('t3', 'brown', 'pointed', 'leaf', 'test'), P('t4', 'grey', 'smooth', 'pebble', 'test'),
    ],
  },
};

export const missionsFor = (level) => MISSIONS.filter((m) => m.level === level);
export const findMission = (id) => (id === 'practice' ? PRACTICE.mission : MISSIONS.find((m) => m.id === id));
