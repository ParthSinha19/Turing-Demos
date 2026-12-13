// Chapter 8 definition (data only). Level content lives in ../levels/ch08/ and is registered in ../index.js.
export default {
  id: 'ch08',
  number: 8,
  slug: 'assemble-encoder',
  title: "Assemble the Encoder",
  subtitle: "Build the Encoder Tower",
  concept: "Encoder layers",
  kidSummary: "An encoder layer joins attention, feed-forward and stabilising parts; stacking layers builds deeper understanding.",
  department: 'encoder', // encoder | decoder | both
  colour: '#f78c6b',
  icon: '🏗️',
  station: { x: -12, z: 5 },
  levelIds: ['l01', 'l02', 'l03', 'l04', 'l05', 'l06', 'l07', 'l08', 'l09', 'l10'],
  levelTitles: [
    "The Encoder Blueprint",
    "Place the Parts",
    "Connect the Belts",
    "Run One Layer",
    "Stack Two Layers",
    "Spot the Missing Part",
    "Fault: The Wrong Order",
    "Fault: The Broken Link",
    "Design an Encoder",
    "Mastery: The Encoder Inspection"
  ],
};
