// What each mission teaches. Used by the course outcomes, mission briefings and teacher notes.
export const LEVELS = [
  {
    idea: 'Features and similarity',
    outcome: 'I can spot a feature that creatures share.',
    ml: 'A computer cannot “just see” a creature. It works from features, such as shape, colour or number of eyes.',
    teacher: {
      does: 'Children match each star creature to the family with the same body shape.',
      ask: ['What can you tell me about this creature without saying its name?', 'Two creatures are both coral. Are they the same shape?'],
      watch: 'Some children match by colour. Ask them to trace the outline with a finger.',
      offscreen: 'Hold up two classroom objects. List what is the same and what is different.',
    },
  },
  {
    idea: 'Sorting by a rule',
    outcome: 'I can sort with a rule, and see that a new rule makes new groups.',
    ml: 'Here a person writes the rule and follows it. This is not machine learning yet: it is the contrast for the next missions.',
    teacher: {
      does: 'Children choose a rule, send creatures through the matching gate, then repeat with a second rule.',
      ask: ['Who chose the rule: you or the computer?', 'Which creatures changed neighbours when the rule changed?'],
      watch: 'A creature refused by a gate has not been “got wrong” for ever. Check the rule together and try again.',
      offscreen: 'Sort pencils by colour, then by length. Compare the two sets of piles.',
    },
  },
  {
    idea: 'Clustering (unsupervised learning)',
    outcome: 'I can make my own groups when nobody gives me the answers.',
    ml: 'Clustering means finding groups of similar things in data that has no labels. There is often more than one sensible answer.',
    teacher: {
      does: 'Children build villages of their own, then share the pattern they noticed.',
      ask: ['What do the creatures in this village have in common?', 'Could somebody group them differently and still be sensible?'],
      watch: 'Children may look for the “right” groups. Praise a clear reason rather than one particular answer.',
      offscreen: 'Give groups of children the same picture cards and compare how they grouped them.',
    },
  },
  {
    idea: 'Training and testing a model',
    outcome: 'I can train a computer to make groups, then test it on newcomers.',
    ml: 'The computer builds groups using only the chosen features. Testing uses creatures it did not train on.',
    teacher: {
      does: 'Children pick features, train, predict where three new arrivals will go, change a setting and train again.',
      ask: ['Which features did you let the computer see?', 'Why might the computer disagree with your guess?', 'What changed after you trained again?'],
      watch: 'Group numbers can swap between trainings. Compare who is together, not the number. A disagreement is something to look into, not a mistake.',
      offscreen: 'One child is the “computer” and may only be told two features of a mystery card.',
    },
  },
  {
    idea: 'Running a fair experiment',
    outcome: 'I can choose features, check the results and say what I found.',
    ml: 'People decide what data and features a model uses, and whether its groups are useful. The computer does not know what matters to us.',
    teacher: {
      does: 'Children lead the whole experiment on a new set of creatures and send a field report.',
      ask: ['Why did you choose those features?', 'What surprised you?', 'If a computer grouped people, what might it miss?'],
      watch: 'A changed model is not automatically a better one. Ask what evidence the child has.',
      offscreen: 'Each child tells a partner: what I chose, what happened, what I would try next.',
    },
  },
];
