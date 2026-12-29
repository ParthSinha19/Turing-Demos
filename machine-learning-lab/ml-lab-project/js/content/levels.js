export const LEVELS = {
  junior: {
    id: 'junior', name: 'Junior Researcher', years: 'Years 1–2', emoji: '🌱',
    blurb: 'Sort things into baskets and teach Dot by showing.',
    words: { features: 'clues', label: 'name', accuracy: 'right answers', model: 'Dot’s brain', train: 'Teach Dot', test: 'Surprise test' },
  },
  researcher: {
    id: 'researcher', name: 'Researcher', years: 'Years 3–5', emoji: '🔬',
    blurb: 'Choose features, label examples, train and investigate mistakes.',
    words: { features: 'features', label: 'label', accuracy: 'accuracy', model: 'the model', train: 'Train the model', test: 'Test on unseen examples' },
  },
  senior: {
    id: 'senior', name: 'Senior Researcher', years: 'Years 6+', emoji: '🧪',
    blurb: 'Clean real datasets, compare models and prove they generalise.',
    words: { features: 'features', label: 'class label', accuracy: 'accuracy', model: 'the model', train: 'Fit the model', test: 'Evaluate on the test set' },
  },
};
