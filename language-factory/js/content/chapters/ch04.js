// Chapter 4 definition (data only). Level content lives in ../levels/ch04/ and is registered in ../index.js.
export default {
  id: 'ch04',
  number: 4,
  slug: 'attention-control-room',
  title: "The Attention Control Room",
  subtitle: "Who should I listen to?",
  concept: "Self-attention",
  kidSummary: "Each token asks questions (queries), checks labels (keys) and collects information (values) from other tokens.",
  department: 'encoder', // encoder | decoder | both
  colour: '#ef476f',
  icon: '🔦',
  station: { x: 6, z: -5 },
  levelIds: ['l01', 'l02', 'l03', 'l04', 'l05', 'l06', 'l07', 'l08', 'l09', 'l10'],
  levelTitles: [
    "Look Who It Means",
    "Draw the Connections",
    "Question, Label, Content",
    "Score the Match",
    "Squash to Weights",
    "Blend the Values",
    "Fault: Everyone Ignored",
    "Fault: Attention Overload",
    "Design an Attention Pattern",
    "Mastery: The Attention Inspection"
  ],
};
