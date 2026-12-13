// Chapter 6 definition (data only). Level content lives in ../levels/ch06/ and is registered in ../index.js.
export default {
  id: 'ch06',
  number: 6,
  slug: 'processing-workshop',
  title: "The Processing Workshop",
  subtitle: "Think about each token",
  concept: "Feed-forward network",
  kidSummary: "After mixing information, each token is processed on its own by the same small neural network.",
  department: 'encoder', // encoder | decoder | both
  colour: '#ffd166',
  icon: '⚙️',
  station: { x: 0, z: 5 },
  levelIds: ['l01', 'l02', 'l03', 'l04', 'l05', 'l06', 'l07', 'l08', 'l09', 'l10'],
  levelTitles: [
    "Squeeze and Stretch",
    "The Wide Workshop",
    "The Switch That Blocks",
    "Run One Token",
    "Same Machine, Every Token",
    "Experiment: Width",
    "Fault: The Stuck Switch",
    "Fault: Wrong Shape",
    "Design a Processor",
    "Mastery: The Processing Inspection"
  ],
};
