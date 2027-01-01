import { useEffect, useRef, type ReactNode } from "react";
import { X, Home, RefreshCw } from "lucide-react";
import { useGameStore } from "../state/useGameStore";
import { CaseCoach } from "./CaseCoach";

export function ActivityShell({
  title,
  icon,
  children,
  onNext,
  nextLabel = "New Challenge",
}: {
  title: string;
  icon: string;
  children: ReactNode;
  onNext?: () => void;
  nextLabel?: string;
}) {
  const closeActivity = useGameStore((s) => s.closeActivity);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeActivity();
    };
    window.addEventListener("keydown", onKeyDown);
    panelRef.current?.focus();
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeActivity]);

  return (
    <div
      className="wd-overlay"
      onClick={(event) => {
        if (event.target === event.currentTarget) closeActivity();
      }}
    >
      <div
        ref={panelRef}
        className="wd-journal-panel wd-parchment"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="wd-panel-header">
          <h2 className="wd-panel-title">
            <span className="wd-title-seal" aria-hidden="true">
              {icon}
            </span>
            <span>{title}</span>
          </h2>
          <button className="wd-close-btn" onClick={closeActivity} aria-label="Close">
            <X className="h-4 w-4" />
          </button>
        </div>
        <CaseCoach />
        <div>{children}</div>
        {onNext && (
          <div className="wd-panel-footer">
            <button className="wd-btn wd-btn-brass" onClick={onNext}>
              <RefreshCw className="h-4 w-4" />
              <span>{nextLabel}</span>
            </button>
            <button className="wd-btn wd-btn-wood" onClick={closeActivity}>
              <Home className="h-4 w-4" />
              <span>Back to Exploring</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/** A short, skippable objective line shown at the top of every redesigned subgame. */
export function ActivityIntro({ children }: { children: ReactNode }) {
  return <p className="wd-activity-intro">{children}</p>;
}

/** Small "Round x/y" progress pill used by subgames with escalating difficulty. */
export function RoundPill({ round, total }: { round: number; total: number }) {
  return (
    <span className="wd-round-pill">
      Round {round}/{total}
    </span>
  );
}

/** Celebratory pop shown once a subgame round is solved correctly. */
export function CompletionBurst({ children }: { children: ReactNode }) {
  return <div className="wd-completion-burst">🎉 {children}</div>;
}

export function FeedbackBanner({
  state,
  correctMsg,
  explain,
}: {
  state: "idle" | "correct" | "incorrect";
  correctMsg: string;
  explain?: string;
}) {
  if (state === "idle") return null;
  return (
    <div className={`wd-feedback ${state}`}>
      {state === "correct" ? (
        <strong>🎉 {correctMsg}</strong>
      ) : (
        <strong>🔎 Not quite — let&apos;s look closer.</strong>
      )}
      {explain && <p>{explain}</p>}
    </div>
  );
}
