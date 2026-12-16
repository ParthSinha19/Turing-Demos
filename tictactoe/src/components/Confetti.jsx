const COLORS = ['#f16f62', '#378fc5', '#f4c95d', '#70c6a4', '#9bb9df'];

export default function Confetti({ active }) {
  if (!active) return null;
  const pieces = Array.from({ length: 36 }, (_, i) => i);
  return (
    <div className="confetti-layer">
      {pieces.map((i) => {
        const left = Math.random() * 100;
        const delay = Math.random() * 0.4;
        const duration = 1.6 + Math.random() * 1.2;
        const color = COLORS[i % COLORS.length];
        return (
          <span
            key={i}
            className="confetti-piece"
            style={{
              left: `${left}%`,
              background: color,
              animationDelay: `${delay}s`,
              animationDuration: `${duration}s`,
            }}
          />
        );
      })}
    </div>
  );
}
