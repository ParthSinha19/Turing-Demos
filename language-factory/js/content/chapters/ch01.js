// Chapter 1 definition (data only). Level content lives in ../levels/ch01/ and is registered in ../index.js.
export default {
  id: 'ch01',
  number: 1,
  slug: 'input-factory',
  title: "The Input Factory",
  subtitle: "Cut language into pieces",
  concept: "Tokenisation",
  kidSummary: "Words are cut into small pieces called tokens, and every token gets its own number.",
  department: 'encoder', // encoder | decoder | both
  colour: '#ff9f1c',
  icon: '✂️',
  station: { x: -12, z: -5 },
  levelIds: ['l01', 'l02', 'l03', 'l04', 'l05', 'l06', 'l07', 'l08', 'l09', 'l10'],
  levelTitles: [
    "Meet the Word Cutter",
    "Cut It Yourself",
    "The Vocabulary Book",
    "Stamp the Numbers",
    "The Unknown Word Jam",
    "Capitals and Commas",
    "Fault: The Wobbly Cutter",
    "Fault: Swapped Stamps",
    "Design a Tokeniser",
    "Mastery: The Input Inspection"
  ],
};
