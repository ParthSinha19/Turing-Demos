// Chapter 2 definition (data only). Level content lives in ../levels/ch02/ and is registered in ../index.js.
export default {
  id: 'ch02',
  number: 2,
  slug: 'meaning-workshop',
  title: "The Meaning Workshop",
  subtitle: "Give every word a meaning",
  concept: "Embeddings",
  kidSummary: "Every token becomes a list of numbers (a vector) so that words with similar meanings sit close together.",
  department: 'encoder', // encoder | decoder | both
  colour: '#2ec4b6',
  icon: '🧠',
  station: { x: -6, z: -5 },
  levelIds: ['l01', 'l02', 'l03', 'l04', 'l05', 'l06', 'l07', 'l08', 'l09', 'l10'],
  levelTitles: [
    "Meaning Has a Place",
    "Word Neighbours",
    "Dials of Meaning",
    "Build a Vector",
    "Compare Two Words",
    "Try Your Own Words",
    "Fault: Mixed-Up Meanings",
    "Fault: Identical Twins",
    "Design a Meaning Map",
    "Mastery: The Meaning Inspection"
  ],
};
