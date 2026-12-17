export function createHumanPlayer({ id, name = 'Player', moveProvider } = {}) {
  if (!id) throw new TypeError('A human player needs an id.');
  return {
    id,
    name,
    type: 'human',
    chooseMove(context) {
      if (typeof moveProvider !== 'function') {
        throw new Error(`Human player ${id} must submit a move or provide moveProvider(context).`);
      }
      return moveProvider(context);
    }
  };
}
