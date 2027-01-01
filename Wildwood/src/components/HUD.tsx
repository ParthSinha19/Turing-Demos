import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Compass,
  HelpCircle,
  Search,
  Sparkles,
  PawPrint,
} from "lucide-react";
import { useGameStore } from "../state/useGameStore";
import { ANIMALS } from "../data/animals";
import { BIOME_LABELS } from "../game/world/terrain";
import { Journal } from "../journal/Journal";
import { useTutorialStore } from "../state/useTutorialStore";
import { useWorldUi } from "../state/useWorldUi";
import { DialogueDock } from "./DialogueDock";
import { LabelDeclutter } from "./LabelDeclutter";
import { Tutorial } from "./Tutorial";

const TOTAL_ACTIVITIES = 9;

export function HUD() {
  const completed = useGameStore((s) => s.completedActivities.length);
  const discovered = useGameStore((s) => s.discoveredAnimals.length);
  const currentHabitat = useGameStore((s) => s.currentHabitat);
  const reducedEffects = useGameStore((s) => s.reducedEffects);
  const toggleReducedEffects = useGameStore((s) => s.toggleReducedEffects);
  const setPanelOpen = useWorldUi((s) => s.setPanelOpen);
  const restartTutorial = useTutorialStore((s) => s.restart);
  const [journalOpen, setJournalOpen] = useState(false);
  const closeJournal = useCallback(() => setJournalOpen(false), []);

  // The detective shouldn't wander off while the journal covers the view.
  useEffect(() => {
    setPanelOpen(journalOpen);
    return () => setPanelOpen(false);
  }, [journalOpen, setPanelOpen]);

  return (
    <div className="wd-hud">
      <div className="wd-hud-top">
        {/* Left: Wooden title plaque + current biome compass */}
        <div className="wd-hud-group">
          <div className="wd-brand-plaque">
            <Compass className="h-4 w-4 text-brass-light" />
            <span>Wild Detectives</span>
          </div>
          <div className="wd-biome-pill">
            <span>{BIOME_LABELS[currentHabitat]}</span>
          </div>
        </div>

        {/* Right: Brass field counters + Journal + Controls */}
        <div className="wd-hud-group">
          <div className="wd-brass-badge" title="Completed investigations">
            <Search className="h-4 w-4 text-forest" />
            <span>
              Investigations: {completed}/{TOTAL_ACTIVITIES}
            </span>
          </div>
          <div className="wd-brass-badge" title="Animals discovered">
            <PawPrint className="h-4 w-4 text-wood" />
            <span>
              Animals: {discovered}/{ANIMALS.length}
            </span>
          </div>
          <button className="wd-btn wd-btn-brass" onClick={() => setJournalOpen(true)}>
            <BookOpen className="h-4 w-4" />
            <span>Journal</span>
          </button>
          <button className="wd-btn wd-btn-wood" onClick={toggleReducedEffects}>
            <Sparkles className="h-4 w-4 text-brass-light" />
            <span>{reducedEffects ? "Effects: Low" : "Effects: High"}</span>
          </button>
          <button className="wd-btn wd-btn-wood" onClick={restartTutorial}>
            <HelpCircle className="h-4 w-4 text-brass-light" />
            <span>How to play</span>
          </button>
        </div>
      </div>

      <Tutorial />
      <DialogueDock />
      <LabelDeclutter />
      <TouchMovementPad />

      <div className="wd-hud-bottom">
        <div className="wd-hud-hint">
          <span className="wd-hint-desktop">
            WASD / Arrows to explore • Drag to look around • Click animals &amp; stations
          </span>
          <span className="wd-hint-touch">
            Use the pad to move • Drag to look around • Tap animals &amp; stations
          </span>
        </div>
      </div>

      {journalOpen && <Journal onClose={closeJournal} />}
    </div>
  );
}

const TOUCH_DIRECTIONS = [
  { key: "w", label: "Move forward", icon: ArrowUp, gridArea: "up" },
  { key: "a", label: "Move left", icon: ArrowLeft, gridArea: "left" },
  { key: "s", label: "Move backward", icon: ArrowDown, gridArea: "down" },
  { key: "d", label: "Move right", icon: ArrowRight, gridArea: "right" },
] as const;

/** Small on-screen movement pad for phones/tablets; keyboard controls remain unchanged. */
function TouchMovementPad() {
  const heldKeys = useRef(new Set<string>());

  const releaseKey = useCallback((key: string) => {
    if (!heldKeys.current.delete(key)) return;
    window.dispatchEvent(new KeyboardEvent("keyup", { key, bubbles: true }));
  }, []);

  const releaseAll = useCallback(() => {
    [...heldKeys.current].forEach(releaseKey);
  }, [releaseKey]);

  useEffect(() => {
    window.addEventListener("blur", releaseAll);
    return () => {
      window.removeEventListener("blur", releaseAll);
      releaseAll();
    };
  }, [releaseAll]);

  return (
    <div className="wd-touch-controls" aria-label="Touch movement controls">
      <span className="wd-touch-controls-label">MOVE</span>
      <div className="wd-touch-pad">
        {TOUCH_DIRECTIONS.map(({ key, label, icon: Icon, gridArea }) => (
          <button
            key={key}
            type="button"
            aria-label={label}
            style={{ gridArea }}
            onContextMenu={(event) => event.preventDefault()}
            onPointerDown={(event) => {
              event.preventDefault();
              event.stopPropagation();
              if (!heldKeys.current.has(key)) {
                heldKeys.current.add(key);
                window.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
              }
              try {
                event.currentTarget.setPointerCapture(event.pointerId);
              } catch {
                // Pointer capture is not available in a few embedded browsers.
              }
            }}
            onPointerUp={() => releaseKey(key)}
            onPointerCancel={() => releaseKey(key)}
            onLostPointerCapture={() => releaseKey(key)}
          >
            <Icon className="h-5 w-5" />
          </button>
        ))}
      </div>
    </div>
  );
}
