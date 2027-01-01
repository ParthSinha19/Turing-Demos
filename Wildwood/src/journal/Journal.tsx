import { useEffect, useRef } from "react";
import { Award, CheckCircle2, Gift, PawPrint, X } from "lucide-react";
import { useGameStore } from "../state/useGameStore";
import { ANIMALS } from "../data/animals";

export function Journal({ onClose }: { onClose: () => void }) {
  const discoveredAnimals = useGameStore((s) => s.discoveredAnimals);
  const journal = useGameStore((s) => s.journal);
  const badges = useGameStore((s) => s.badges);
  const decorations = useGameStore((s) => s.decorations);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    panelRef.current?.focus();
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      className="wd-overlay"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        className="wd-journal-panel wd-parchment"
        role="dialog"
        aria-modal="true"
        aria-label="Detective Journal"
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="wd-panel-header">
          <h2 className="wd-panel-title">
            <span className="wd-title-seal" aria-hidden="true">
              📔
            </span>
            <span>Detective Field Journal</span>
          </h2>
          <button className="wd-close-btn" onClick={onClose} aria-label="Close journal">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div>
          <h3 className="wd-section-heading">
            <PawPrint className="h-4 w-4 text-wood" />
            <span>
              Discovered Animals ({discoveredAnimals.length}/{ANIMALS.length})
            </span>
          </h3>
          <div className="wd-animal-grid">
            {ANIMALS.map((animal) => {
              const discovered = discoveredAnimals.includes(animal.id);
              return (
                <span
                  key={animal.id}
                  className={`wd-animal-chip ${discovered ? "" : "wd-animal-chip-undiscovered"}`}
                  style={{
                    borderLeftColor: discovered ? animal.color : undefined,
                    cursor: "default",
                  }}
                  title={
                    discovered ? animal.funFact : "Explore this habitat to discover a new animal."
                  }
                  aria-label={discovered ? animal.name : "Undiscovered animal"}
                >
                  <span
                    className="wd-chip-swatch"
                    style={{ background: discovered ? animal.color : "var(--wood)" }}
                  />
                  <span>{discovered ? animal.name : "Unknown species"}</span>
                </span>
              );
            })}
          </div>

          <h3 className="wd-section-heading">
            <CheckCircle2 className="h-4 w-4 text-forest" />
            <span>Completed Investigations ({journal.length}/9)</span>
          </h3>
          <ul className="wd-evidence-list">
            {journal.map((j) => (
              <li key={j.id}>✓ {j.label}</li>
            ))}
            {journal.length === 0 && (
              <li>No investigations logged yet — click any glowing field station to begin!</li>
            )}
          </ul>

          <h3 className="wd-section-heading">
            <Award className="h-4 w-4 text-brass" />
            <span>Explorer Badges</span>
          </h3>
          <div className="wd-animal-grid">
            {badges.map((b) => (
              <span key={b} className="wd-brass-badge">
                🏅 {b}
              </span>
            ))}
            {badges.length === 0 && (
              <p className="text-sm text-ink-soft">
                No badges yet — complete investigations and restore the scanner to earn them!
              </p>
            )}
          </div>

          <h3 className="wd-section-heading">
            <Gift className="h-4 w-4 text-seal" />
            <span>Sanctuary Rewards</span>
          </h3>
          <div className="wd-animal-grid">
            {decorations.map((d) => (
              <span key={d} className="wd-brass-badge">
                🏆 {d}
              </span>
            ))}
            {decorations.length === 0 && (
              <p className="text-sm text-ink-soft">Nothing unlocked yet.</p>
            )}
          </div>
          <p className="wd-intro-links">
            <a
              href={`${import.meta.env.BASE_URL}teacher-notes.html`}
              target="_blank"
              rel="noreferrer"
            >
              Teacher notes
            </a>
          </p>
          <div data-turing-slot />
        </div>
      </div>
    </div>
  );
}
