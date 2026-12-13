// Chapter 5 definition (data only). Level content lives in ../levels/ch05/ and is registered in ../index.js.
export default {
  id: 'ch05',
  number: 5,
  slug: 'multi-head-machine',
  title: "The Multi-Head Machine",
  subtitle: "Many ways to look",
  concept: "Multi-head attention",
  kidSummary: "Several attention heads look at the same sentence in different ways, then their findings are joined together.",
  department: 'encoder', // encoder | decoder | both
  colour: '#06d6a0',
  icon: '👀',
  station: { x: 6, z: 5 },
  levelIds: ['l01', 'l02', 'l03', 'l04', 'l05', 'l06', 'l07', 'l08', 'l09', 'l10'],
  levelTitles: [
    "Two Pairs of Eyes",
    "What Does Each Head See?",
    "Run the Heads",
    "Join the Findings",
    "Mix with the Output Machine",
    "Head Count Experiment",
    "Fault: A Sleeping Head",
    "Fault: Heads That Copy",
    "Design a Head Team",
    "Mastery: The Head Inspection"
  ],
};
