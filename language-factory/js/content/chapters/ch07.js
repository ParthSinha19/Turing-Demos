// Chapter 7 definition (data only). Level content lives in ../levels/ch07/ and is registered in ../index.js.
export default {
  id: 'ch07',
  number: 7,
  slug: 'stability-station',
  title: "The Stability Station",
  subtitle: "Keep the factory steady",
  concept: "Residuals and layer norm",
  kidSummary: "Residual connections keep the original message safe; layer normalisation keeps the numbers tidy.",
  department: 'encoder', // encoder | decoder | both
  colour: '#118ab2',
  icon: '⚖️',
  station: { x: -6, z: 5 },
  levelIds: ['l01', 'l02', 'l03', 'l04', 'l05', 'l06', 'l07', 'l08', 'l09', 'l10'],
  levelTitles: [
    "Lost in the Machines",
    "The Shortcut Belt",
    "Add It Back",
    "Tidy the Numbers",
    "Both Together",
    "Stack Without Stabilising",
    "Fault: The Vanishing Message",
    "Fault: The Runaway Numbers",
    "Design a Stable Block",
    "Mastery: The Stability Inspection"
  ],
};
