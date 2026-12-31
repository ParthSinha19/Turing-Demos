/**
 * Tutorial wording and checks for Part 2. The engine is tutorial.js.
 *
 *   stage   where the step happens: 'welcome' or 0 to 5 (the app's six stages)
 *   target  what to highlight
 *   task    what the learner does
 *   done    true once it has happened (checked only on the step's own stage)
 *   moves   true when the task is to move to another stage; the tutorial then carries on by itself
 */
(function () {
  'use strict';

  const has = selector => !!document.querySelector(selector);
  const count = selector => document.querySelectorAll(selector).length;

  const moveTo = (stage, from, name, text) => ({
    stage: from, moves: true, to: stage, target: '.pager .btn.primary',
    title: `On to “${name}”`, text,
    task: 'Press “Next” at the bottom of the page.'
  });

  const steps = [
    { stage: 'welcome', moves: true, to: 0, target: '.welcome > .btn.primary',
      title: 'From chatbot to text machine',
      text: 'In Part 1, your chatbot <b>found</b> answers in notes you had written. This time, the computer <b>builds</b> new sentences, one word at a time.',
      task: 'Press “Start exploring”.' },

    { stage: 0, target: '.cards', title: 'Predicting the next word',
      text: 'To <b>predict</b> means to make a sensible guess about what comes next. You already do this when you read.',
      task: 'Choose the word you think comes next.',
      done: () => has('.wordcard[aria-pressed=true]') },
    moveTo(1, 0, 'Learn', 'A computer cannot guess from experience as you do. First it needs examples.'),

    { stage: 1, target: '.packs', title: 'Examples to learn from',
      text: 'The sentences a model learns from are called its <b>training data</b>. Each pack covers one subject.',
      task: 'Press “Peek at 6 random sentences”.',
      done: () => has('.peek li') },
    { stage: 1, target: '.inner .btn.primary.big', title: 'Training the model',
      text: 'A <b>model</b> is what the computer builds from the examples. Here, <b>training</b> means counting which words follow which.',
      task: 'Press “Train My Model”.',
      done: () => has('.note.good.inline') },
    moveTo(2, 1, 'Context', 'The model is trained. Next, see what it looks at before it predicts.'),

    { stage: 2, target: '.two', title: 'Context',
      text: '<b>Context</b> means the words that have just been written. This model looks at the last two.',
      task: 'Press “Predict next word” for both Prompt A and Prompt B.',
      done: () => count('.two .result') >= 2 },
    moveTo(3, 2, 'Choose', 'Different words before the gap lead to different predictions.'),

    { stage: 3, target: '.inner .btn.primary', title: 'The most common word',
      text: 'The bars show how often each word followed. The model can simply take the most common one.',
      task: 'Press “Generate 3 times”.',
      done: () => has('.runs li') },
    { stage: 3, target: '.controls', title: 'Adding some variety',
      text: 'The model can also choose a less common word now and then. This is why many AI tools can answer the same question differently.',
      task: 'Press “Try Different Choices”, then “Generate 3 times” again.',
      done: () => Array.from(document.querySelectorAll('.runs .tag')).some(t => t.textContent.includes('Different')) },
    moveTo(4, 3, 'Generate', 'Next, repeat the prediction again and again to write a whole sentence.'),

    { stage: 4, target: '.promptbox', title: 'Writing, one word at a time',
      text: 'To <b>generate</b> means to create. The model predicts a word, adds it, then predicts again.',
      task: 'Press “Generate Text” and watch the sentence grow.',
      done: () => count('.bubble.bot .chip.gen') >= 2 },
    { stage: 4, target: '.inspector', title: 'Look inside',
      text: 'The “Inside the Model” panel shows the words the model looked at and the words it could choose. If it is hidden, use “Show Inside the Model”. On a small screen it is below the activity.' },
    moveTo(5, 4, 'Experiment', 'Finally, find out how the training data changes what is written.'),

    { stage: 5, target: '.inner .seg', title: 'Your experiment',
      text: 'A model only knows the patterns in its own training data. Choose a subject such as Science or Nature.',
      task: 'Choose a collection, press “Train My Model”, then “Generate with this model”.',
      done: () => has('.runs li') },
    { stage: 5, target: '.add', title: 'Now confuse the machine',
      text: 'The model cannot tell sense from nonsense. Teach it that a cat can drink the ocean, then ask it about a <b>dog</b>.',
      task: 'Choose “Starter mix”. Under “Add a sentence”, add “The cat drank the ocean.” twice. Press “Train My Model”, type “The dog drank the” as the starting words, then press “Generate with this model”.',
      done: () => Array.from(document.querySelectorAll('.runs li')).some(li => li.textContent.includes('drank the ocean')) }
  ];

  window.TextMachineTutorial = {
    steps,
    stages: ['Predict', 'Learn', 'Context', 'Choose', 'Generate', 'Experiment'],
    welcome: {
      title: 'Part 2: Inside the Text Machine',
      paragraphs: [
        'You have built a chatbot. Now discover how a computer can learn to <b>write</b>.',
        'This short tutorial takes you through six stages. You may hide or skip it at any time.'
      ],
      start: 'Start the tutorial',
      skip: 'Explore on my own'
    },
    finish: {
      title: 'Tutorial complete',
      paragraphs: ['Here is what you have learned:'],
      recap: [
        'A text model learns word patterns from <b>examples</b>.',
        'It uses the last few words, the <b>context</b>, to predict the next one.',
        'Repeating the prediction <b>generates</b> a sentence.',
        'It does not understand meaning or check facts, so its writing can be wrong.'
      ],
      task: {
        title: 'Curriculum task: the strangest sentence',
        intro: 'Change the training sentences so that the model writes the strangest sentence you can.',
        items: [
          'Add no more than three sentences of your own.',
          'Train the model again, then choose your starting words.',
          'Write down your sentences, your starting words and what the model wrote.',
          'Explain why it happened. Use the words <b>training data</b> and <b>context</b>.'
        ]
      },
      start: 'Start the task'
    }
  };
})();
