/**
 * Short, friendly lines for the helper bot. Written for a reading age of 7–11:
 * one idea per line, positive framing, and a hint about *why* things happen.
 */
export const LINES = {
  welcome: "Hi, I'm {name}! Let's play games, build clever bots and find out how computers spot patterns.",
  arenaStart: 'Pick Rock, Paper or Scissors. I will cheer you on!',
  arenaThinking: 'Rock… Paper… Scissors…',
  win: ['Brilliant move! You read that one perfectly.', 'Yes! Nice one!', 'You got it! The bot did not see that coming.'],
  lose: ['Ooh, so close! Try to spot what the bot likes to do.', 'No worries — every round teaches you something.', 'Hmm! Can you see a pattern in its moves?'],
  draw: ['Same move! Spooky.', 'A draw! Great minds think alike.', 'You both picked the same. Try again!'],
  matchWon: 'You won the whole match! Time to build a bot that does it all by itself.',
  matchLost: 'That bot was tough! Head to the Workshop and build one that can beat it.',
  matchDrawn: 'A tied match! Wow. Want a rematch?',
  workshop: 'A bot is a set of rules. Pick how smart yours should be, then give it a name.',
  assisted: 'Tap a strategy card. Each one is a ready-made plan for your bot.',
  barebones: 'Add pieces from the toolbox to build a brain. Pieces with a lower priority number are checked first.',
  programmer: 'Now you are writing real code! Your code decides which move the bot plays.',
  training: 'Training is like practice for your bot. It plays lots of quick matches so we can see how good it is.',
  trainingEmpty: 'You need a saved bot first. Pop over to the Workshop and build one!',
  leaderboard: 'Pick some bots and let them battle it out. Who will be the champion?',
  missions: 'Six missions, six chances to collect stars. Pick one and let’s go!'
};

export function line(key, name, index = 0) {
  const value = LINES[key];
  const text = Array.isArray(value) ? value[index % value.length] : value;
  return String(text ?? '').replace('{name}', name);
}
