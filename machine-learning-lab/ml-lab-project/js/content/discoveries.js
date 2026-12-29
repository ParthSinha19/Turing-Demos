// Unlocked only when the child's own experiment actually shows the thing.
export const DISCOVERIES = {
  first: ['🌱', 'Machines learn from examples', 'Dot knew nothing until you gave it examples.'],
  unseen: ['🆕', 'New things are the real test', 'You tested Dot on things it had never seen.'],
  gap: ['🕳️', 'Missing kinds cause mistakes', 'Dot got something wrong that was unlike anything it had learned from.'],
  wrongLabel: ['🏷️', 'Wrong labels teach wrong things', 'You found a mislabelled example in your own training data.'],
  better: ['📈', 'Better data, better results', 'You changed something and the test score went up.'],
  worse: ['📉', 'Not every change helps', 'You changed something and the score went down. That is real science.'],
  clueChange: ['🔀', 'Clues matter', 'Changing which features Dot sees changed its answers.'],
  overfit: ['🪢', 'Memorising is not learning', 'Your model scored far higher on training data than on new data.'],
  generalise: ['🔓', 'Generalisation checked', 'You opened the sealed box and saw how the model does on completely fresh data.'],
  cluster: ['🫧', 'Groups without names', 'A computer found groups without being told any labels.'],
};
