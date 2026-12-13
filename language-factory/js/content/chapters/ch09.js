// Chapter 9 definition (data only). Level content lives in ../levels/ch09/ and is registered in ../index.js.
export default {
  id: 'ch09',
  number: 9,
  slug: 'build-decoder',
  title: "Build the Decoder",
  subtitle: "Write one token at a time",
  concept: "Decoder",
  kidSummary: "The decoder writes an answer one token at a time, can only look backwards, and listens to the encoder memory.",
  department: 'decoder', // encoder | decoder | both
  colour: '#c77dff',
  icon: '✍️',
  station: { x: 16, z: 5 },
  levelIds: ['l01', 'l02', 'l03', 'l04', 'l05', 'l06', 'l07', 'l08', 'l09', 'l10'],
  levelTitles: [
    "Writing Without Peeking",
    "Close the Shutters",
    "Masked Attention",
    "Listen to the Encoder",
    "Cross-Attention Wires",
    "Generate One Token",
    "Fault: Peeking Ahead",
    "Fault: Deaf Decoder",
    "Design a Decoder",
    "Mastery: The Decoder Inspection"
  ],
};
