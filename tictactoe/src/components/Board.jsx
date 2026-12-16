import '../styles/board.css';

export default function Board({ board, onCellClick, winningLine = [], disabled }) {
  return (
    <div className="board-stage">
      <div className="board">
        {board.map((mark, i) => {
          const isWinning = winningLine.includes(i);
          const filled = mark !== null;
          return (
            <button
              key={i}
              className={`cell ${filled ? 'filled' : 'empty'} ${isWinning ? 'winning' : ''}`}
              onClick={() => !filled && !disabled && onCellClick(i)}
              disabled={filled || disabled}
              aria-label={`Square ${i + 1}${filled ? `, ${mark}` : ', empty'}`}
            >
              {filled && (
                <span className={`mark ${mark.toLowerCase()}`}>{mark}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
