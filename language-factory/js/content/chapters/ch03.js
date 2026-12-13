// Chapter 3 definition (data only). Level content lives in ../levels/ch03/ and is registered in ../index.js.
export default {
  id: 'ch03',
  number: 3,
  slug: 'positioning-department',
  title: "The Positioning Department",
  subtitle: "Order matters",
  concept: "Positional encoding",
  kidSummary: "Tokens get a position signal so the factory knows which word came first.",
  department: 'encoder', // encoder | decoder | both
  colour: '#9b5de5',
  icon: '📍',
  station: { x: 0, z: -5 },
  levelIds: ['l01', 'l02', 'l03', 'l04', 'l05', 'l06', 'l07', 'l08', 'l09', 'l10'],
  levelTitles: [
    "Dog Bites Man",
    "Number the Tokens",
    "Wave Stamps",
    "Build a Position Signal",
    "Add Position to Meaning",
    "Far and Near",
    "Fault: The Shuffled Sentence",
    "Fault: Missing Stamps",
    "Design a Position Code",
    "Mastery: The Order Inspection"
  ],
};
