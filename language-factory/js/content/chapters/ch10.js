// Chapter 10 definition (data only). Level content lives in ../levels/ch10/ and is registered in ../index.js.
export default {
  id: 'ch10',
  number: 10,
  slug: 'complete-transformer',
  title: "The Complete Transformer",
  subtitle: "Connect the whole factory",
  concept: "Encoder-decoder Transformer",
  kidSummary: "Encoder memory flows into every decoder layer, and the finished machine turns a sentence into a new one.",
  department: 'both', // encoder | decoder | both
  colour: '#ffbe0b',
  icon: '🌟',
  station: { x: 16, z: -5 },
  levelIds: ['l01', 'l02', 'l03', 'l04', 'l05', 'l06', 'l07', 'l08', 'l09', 'l10'],
  levelTitles: [
    "Two Departments, One Factory",
    "Trace a Sentence",
    "Encoder Memory Delivery",
    "The First Output Token",
    "Keep Generating",
    "Know When to Stop",
    "Fault: The Cut Cable",
    "Fault: The Mixed-Up Departments",
    "Design the Whole Machine",
    "Mastery: The Grand Inspection"
  ],
};
