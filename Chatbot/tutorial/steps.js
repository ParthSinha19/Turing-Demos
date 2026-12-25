/**
 * Chatbot Lab tutorial content: wording, what to highlight, and how each
 * "Your turn" action is verified. The engine (tutorial.js) knows nothing
 * about chatbots; everything specific to this lab lives here.
 *
 * Step fields
 *   panel    which stage the step happens on: 'build' | 'teach' | 'chat'
 *   target   selector (or function returning one) to highlight
 *   task     the action the child must do; steps without it are read-only
 *   done     (ctx) => true once the action has really happened
 *   auto     move on by itself when done (used for "go to the next stage")
 *   demo     (ctx) => [{ target, text }] shown by "Show me"; never changes the bot
 *   nav      true when the step's action IS changing stage
 *
 * ctx gives read-only access to the app:
 *   ctx.state()   the bot, as saved by the app
 *   ctx.panel()   the visible stage
 *   ctx.reply     the last reply to a question asked during this step, or null
 *   ctx.used      what the child did during this step (clicked / changed selectors)
 *   ctx.start     snapshot of the child's own cards when the step began
 *   ctx.memo      values kept for the whole tutorial run
 */
(function () {
  'use strict';

  // Cards the child wrote or edited (untouched pack cards do not count).
  const ownCards = state => (state.knowledge || []).filter(k => !k.pid || k.edited);
  const cardKey = k => `${k.id}|${k.topic}|${k.info}`;
  const snapshotCards = state => ownCards(state).map(cardKey);
  const taughtSinceStart = ctx => ownCards(ctx.state()).some(k => !ctx.start.includes(cardKey(k)));

  const saysDontKnow = text => /don't know|do not know/i.test(text || '');

  // A "my favourite ___" question none of the child's cards can answer yet.
  function stumpWord(ctx) {
    if (ctx.memo.stumpWord) return ctx.memo.stumpWord;
    const taught = ownCards(ctx.state()).map(k => `${k.topic} ${k.info}`).join(' ').toLowerCase();
    const word = ['animal', 'food', 'colour', 'sport', 'song', 'season'].find(w => !taught.includes(w)) || 'planet';
    ctx.memo.stumpWord = word;
    return word;
  }
  const stumpQuestion = ctx => `What is my favourite ${stumpWord(ctx)}?`;

  const EXAMPLE_ANSWER = {
    animal: 'My favourite animal is a red panda. It has a fluffy tail.',
    food: 'My favourite food is pasta with tomato sauce.',
    colour: 'My favourite colour is teal.',
    sport: 'My favourite sport is swimming.',
    song: 'My favourite song is the one we sing on birthdays.',
    season: 'My favourite season is summer.',
    planet: 'My favourite planet is Neptune because it is very blue.'
  };

  const STEPS = [
    {
      id: 'build-name', panel: 'build', target: '#botName',
      title: 'Give your bot a name',
      text: 'Every chatbot needs a name. Your bot uses it when it says hello.',
      task: 'Type a name in the “Bot name” box.',
      done: ctx => {
        const name = (ctx.state().bot.name || '').trim();
        return name !== '' && name !== 'My Bot';
      },
      demo: () => [{ target: '#botName', text: 'Nova' }]
    },
    {
      id: 'build-avatar', panel: 'build', target: '#avatarGrid',
      title: 'Pick a face',
      text: 'The avatar is the picture that appears next to your bot’s replies.',
      task: 'Tap the avatar you like best.',
      done: ctx => ctx.used.has('.avatar-choice'),
      demo: () => [{ target: '#avatarGrid .avatar-choice:nth-child(4)', text: 'Tap any picture' }]
    },
    {
      id: 'build-personality', panel: 'build', target: '.slider-block',
      title: 'Choose its personality',
      text: 'These sliders are instructions. They change <b>how</b> your bot talks, not what it knows.',
      task: 'Move any personality slider.',
      done: ctx => ctx.used.has('input[type=range]'),
      demo: () => [
        { target: '#sliderFriendly', text: 'Drag towards “Friendly” or “Serious”' },
        { target: '#sliderLength', text: 'Short or detailed answers?' }
      ]
    },
    {
      id: 'build-go', panel: 'build', nav: true, auto: true, target: '#toTeachBtn',
      title: 'Time to train',
      text: 'Your bot has a name and a style, but it needs things to talk about.',
      task: 'Press “Next: Train my bot”.',
      done: ctx => ctx.panel() === 'teach',
      demo: () => [{ target: '#toTeachBtn', text: 'Press this button' }]
    },
    {
      id: 'train-card', panel: 'teach', target: '.add-card-form',
      title: 'Teach it something about you',
      text: 'A <b>knowledge card</b> is a note with a topic. When you ask a question, your bot searches its cards for matching words.',
      task: 'Write a card, such as your favourite game, then press “Add / update card”.',
      done: ctx => taughtSinceStart(ctx) || ctx.start.length > 0,
      doneText: 'Your card is saved. What you write is what your bot can say, so change the card and you change the answer.',
      demo: () => [
        { target: '#newTopic', text: 'My Favourite Game' },
        { target: '#newInfo', text: 'My favourite game is hide and seek. I always hide behind the sofa.' },
        { target: '#addCardBtn', text: 'Then press this' }
      ]
    },
    {
      id: 'train-go', panel: 'teach', nav: true, auto: true, target: '#toChatBtn',
      title: 'Now test it',
      text: 'Good chatbot builders always check what their bot really says. (Knowledge packs below add more cards if you want to explore later.)',
      task: 'Press “Next: Test my bot”.',
      done: ctx => ctx.panel() === 'chat',
      demo: () => [{ target: '#toChatBtn', text: 'Press this button' }]
    },
    {
      id: 'test-ask', panel: 'chat', target: '.chat-input-row',
      title: 'Ask about your card',
      text: 'Ask a question that uses words from your card’s topic. The buttons above the chat can fill one in for you.',
      task: 'Ask about something you taught, then press “Send”.',
      done: ctx => !!(ctx.reply && ctx.reply.trace.own),
      doneText: 'That answer came from <b>your</b> card. Read it: is it what you expected?',
      retry: 'That reply did not use your card. Try again with a word from your card’s topic.',
      demo: ctx => {
        const card = ownCards(ctx.state()).slice(-1)[0];
        return [
          { target: '#chatInput', text: `Tell me about ${card ? card.topic : 'My Favourite Game'}` },
          { target: '#sendBtn', text: 'Then press Send' }
        ];
      }
    },
    {
      id: 'test-why', panel: 'chat', target: '.msg.bot:last-child .investigate',
      title: 'Be a bot detective',
      text: 'You can check how your bot chose its answer.',
      task: 'Press “How did I answer?” under a reply.',
      done: ctx => ctx.used.has('.investigate'),
      doneText: 'This shows which words matched and which card was used. It is your best clue when an answer is wrong.',
      demo: () => [{ target: '.msg.bot:last-child .investigate', text: 'Press here' }]
    },
    {
      id: 'improve-stump', panel: 'chat', target: '.chat-input-row',
      title: 'Find a gap',
      text: 'No bot knows everything. Let’s find something yours cannot answer.',
      task: ctx => `Ask: “${stumpQuestion(ctx)}”`,
      done: ctx => !!(ctx.reply && saysDontKnow(ctx.reply.text)),
      doneText: 'It said it doesn’t know. That is better than guessing, and it tells you what to teach next.',
      retry: 'Your bot answered that one. Check the question matches the one above.',
      demo: ctx => [{ target: '#chatInput', text: stumpQuestion(ctx) }, { target: '#sendBtn', text: 'Then press Send' }]
    },
    {
      id: 'improve-teach', panel: 'teach', nav: true, goButton: '#retrainBtn', target: '.add-card-form',
      title: 'Fix the gap',
      text: 'Improve your bot by giving it the missing information.',
      task: ctx => `Press “Re-train my bot”, then add a card with the topic “My Favourite ${cap(stumpWord(ctx))}”.`,
      done: taughtSinceStart,
      doneText: 'New card saved. Your bot can use it straight away.',
      demo: ctx => ctx.panel() !== 'teach'
        ? [{ target: '#retrainBtn', text: 'Press this first' }]
        : [
          { target: '#newTopic', text: `My Favourite ${cap(stumpWord(ctx))}` },
          { target: '#newInfo', text: EXAMPLE_ANSWER[stumpWord(ctx)] },
          { target: '#addCardBtn', text: 'Then press this' }
        ]
    },
    {
      id: 'improve-again', panel: 'chat', nav: true, goButton: '#toChatBtn', target: '.chat-input-row',
      title: 'Test it again',
      text: 'Did your change work? There is only one way to find out.',
      task: ctx => `Go to Test and ask “${stumpQuestion(ctx)}” again.`,
      done: ctx => !!(ctx.reply && ctx.reply.trace.own && ctx.reply.question.toLowerCase().includes(stumpWord(ctx))),
      doneText: 'You improved your chatbot! Ask, check, improve: that is how builders work.',
      retry: ctx => `Not there yet. Make sure your card’s topic has the word “${stumpWord(ctx)}”, then ask again.`,
      demo: ctx => ctx.panel() !== 'chat'
        ? [{ target: '#toChatBtn', text: 'Press this first' }]
        : [{ target: '#chatInput', text: stumpQuestion(ctx) }, { target: '#sendBtn', text: 'Then press Send' }]
    }
  ];

  function cap(word) { return word.charAt(0).toUpperCase() + word.slice(1); }

  window.ChatbotTutorial = {
    stateKey: 'ailab_bot_state_v3',   // must match STORAGE_KEY in ../index.html
    steps: STEPS,
    snapshotCards,
    stages: [
      { panel: 'build', label: 'Build' },
      { panel: 'teach', label: 'Train' },
      { panel: 'chat', label: 'Test' }
    ],
    welcome: {
      title: 'Meet your first chatbot',
      paragraphs: [
        'A <b>chatbot</b> is a computer program you can talk to. You type a question and it types back.',
        'You are going to build your own. You will <b>Build</b> its personality, <b>Train</b> it with facts you write, then <b>Test</b> it and make it better.'
      ],
      start: 'Show me how',
      skip: 'Skip, I’ll explore'
    },
    finish: {
      title: 'You built a chatbot!',
      paragraphs: ['Here is what you learned:'],
      recap: [
        'A chatbot follows instructions about <b>how</b> to talk.',
        'This bot finds answers by matching words in the notes you give it.',
        'It can only be as good as its notes.',
        'Test, spot mistakes, improve, and test again.'
      ],
      start: 'Keep experimenting'
    }
  };
})();
