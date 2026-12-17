import { ProgrammerBot } from '../bots/Bot.js';

export function createProgrammerBot(options) {
  return new ProgrammerBot(options);
}

export const PROGRAMMER_STARTER = `export function chooseMove(context) {
  // context.opponentHistory contains the opponent's earlier moves.
  const lastMove = context.opponentHistory.at(-1);

  if (lastMove === 'rock') return 'paper';
  if (lastMove === 'paper') return 'scissors';
  if (lastMove === 'scissors') return 'rock';

  // No history yet: make a random choice.
  const moves = ['rock', 'paper', 'scissors'];
  return moves[Math.floor(context.random() * moves.length)];
}`;
