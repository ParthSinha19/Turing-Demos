import { useEffect, useMemo, useRef, useState } from "react";
import { Volume2, VolumeX, Compass } from "lucide-react";
import { useGameStore } from "../state/useGameStore";

/**
 * Lightweight procedural ambient soundscape (soft wind pad + occasional bird
 * chirp) built from Web Audio oscillators. No external audio files are
 * fetched, so it works fully offline and on GitHub Pages. Every call is
 * defensively wrapped since AudioContext is unavailable in some embedded
 * browsers and in the test environment.
 */
function useAmbientSound(enabled: boolean) {
  const ctxRef = useRef<AudioContext | null>(null);
  const nodesRef = useRef<{ stop: () => void } | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled) {
      nodesRef.current?.stop();
      nodesRef.current = null;
      if (timerRef.current) window.clearTimeout(timerRef.current);
      return;
    }
    if (
      typeof window === "undefined" ||
      !("AudioContext" in window || "webkitAudioContext" in window)
    )
      return;

    try {
      const AudioCtx = (window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)!;
      const ctx = new AudioCtx();
      ctxRef.current = ctx;
      // A remembered "Sound on" starts suspended until the first tap or key.
      const unlock = () => void ctx.resume().catch(() => {});
      window.addEventListener("pointerdown", unlock, { once: true });
      window.addEventListener("keydown", unlock, { once: true });

      const master = ctx.createGain();
      master.gain.value = 0.05;
      master.connect(ctx.destination);

      // Gentle detuned drone, like wind through leaves.
      const osc1 = ctx.createOscillator();
      osc1.type = "sine";
      osc1.frequency.value = 196;
      const osc2 = ctx.createOscillator();
      osc2.type = "sine";
      osc2.frequency.value = 198.5;
      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.6;
      osc1.connect(droneGain);
      osc2.connect(droneGain);
      droneGain.connect(master);
      osc1.start();
      osc2.start();

      let stopped = false;
      const scheduleChirp = () => {
        if (stopped) return;
        const delay = 3500 + Math.random() * 5000;
        timerRef.current = window.setTimeout(() => {
          if (stopped || !ctxRef.current) return;
          const chirp = ctx.createOscillator();
          chirp.type = "sine";
          const base = 1400 + Math.random() * 900;
          chirp.frequency.setValueAtTime(base, ctx.currentTime);
          chirp.frequency.exponentialRampToValueAtTime(base * 1.4, ctx.currentTime + 0.08);
          chirp.frequency.exponentialRampToValueAtTime(base * 0.9, ctx.currentTime + 0.16);
          const chirpGain = ctx.createGain();
          chirpGain.gain.setValueAtTime(0, ctx.currentTime);
          chirpGain.gain.linearRampToValueAtTime(0.045, ctx.currentTime + 0.02);
          chirpGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.22);
          chirp.connect(chirpGain);
          chirpGain.connect(master);
          chirp.start();
          chirp.stop(ctx.currentTime + 0.25);
          scheduleChirp();
        }, delay);
      };
      scheduleChirp();

      nodesRef.current = {
        stop: () => {
          stopped = true;
          try {
            osc1.stop();
            osc2.stop();
          } catch {
            // already stopped
          }
          ctx.close().catch(() => {});
        },
      };
    } catch {
      // Audio is a nice-to-have; silently continue without it.
    }

    return () => {
      nodesRef.current?.stop();
      nodesRef.current = null;
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [enabled]);
}

function useFireflies(count: number) {
  return useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        top: 35 + Math.random() * 55,
        delay: Math.random() * 6,
        duration: 6 + Math.random() * 6,
        size: 2 + Math.random() * 3,
      })),
    [count],
  );
}

function useTrees(count: number, seedOffset: number) {
  return useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: ((i + 0.5) / count) * 100 + Math.sin(i * 12.9 + seedOffset) * 3.2,
        scale: 0.65 + Math.abs(Math.sin(i * 7.7 + seedOffset)) * 0.6,
      })),
    [count, seedOffset],
  );
}

export function Intro() {
  const beginAdventure = useGameStore((s) => s.beginAdventure);
  const soundOn = useGameStore((s) => s.soundOn);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const completed = useGameStore((s) => s.completedActivities.length);
  const discovered = useGameStore((s) => s.discoveredAnimals.length);
  const [leaving, setLeaving] = useState(false);

  useAmbientSound(soundOn && !leaving);

  const fireflies = useFireflies(16);
  const backHills = useTrees(9, 1);
  const frontTrees = useTrees(13, 7);

  const hasProgress = completed > 0 || discovered > 0;

  const start = () => {
    if (leaving) return;
    setLeaving(true);
    window.setTimeout(() => beginAdventure(), 520);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Let focused buttons and links (sound, teacher notes) do their own job.
      const onControl = (e.target as HTMLElement | null)?.closest?.("button, a");
      if (!onControl && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        start();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving]);

  return (
    <div
      className={`wd-intro ${leaving ? "wd-intro-leaving" : ""}`}
      role="dialog"
      aria-label="Wild Detectives introduction"
    >
      <div className="wd-intro-sky" />
      <div className="wd-intro-sun" />

      {backHills.map((h) => (
        <div
          key={h.id}
          className="wd-intro-hill wd-intro-hill-back"
          style={{ left: `${h.left}%`, transform: `translateX(-50%) scale(${h.scale})` }}
        />
      ))}
      {frontTrees.map((t) => (
        <div
          key={t.id}
          className="wd-intro-tree"
          style={{ left: `${t.left}%`, transform: `translateX(-50%) scale(${t.scale})` }}
        />
      ))}

      {fireflies.map((f) => (
        <span
          key={f.id}
          className="wd-intro-firefly"
          style={{
            left: `${f.left}%`,
            top: `${f.top}%`,
            width: f.size,
            height: f.size,
            animationDelay: `${f.delay}s`,
            animationDuration: `${f.duration}s`,
          }}
        />
      ))}

      <div className="wd-intro-fog" />

      <button
        className="wd-intro-sound-toggle"
        onClick={toggleSound}
        aria-label={soundOn ? "Mute ambient sound" : "Play ambient sound"}
        type="button"
      >
        {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        <span>{soundOn ? "Sound on" : "Sound off"}</span>
      </button>

      <div className="wd-intro-content">
        <div className="wd-intro-badge">
          <Compass className="h-3.5 w-3.5" />
          <span>Wildwood Sanctuary Field Case</span>
        </div>
        <h1 className="wd-intro-title">Wild Detectives</h1>
        <p className="wd-intro-subtitle">A cozy mystery among the animals of Wildwood Sanctuary</p>

        <div className="wd-intro-story">
          <div className="wd-intro-oliver-badge" aria-hidden="true">
            🦉
          </div>
          <div>
            <strong>Oliver the Detective Owl</strong> has a problem: the sanctuary&apos;s Wildlife
            Scanner has gone completely wonky, and nobody can tell a fox from a footprint anymore.
            He needs a sharp-eyed junior detective — <em>you</em> — to explore the woodland, arctic,
            rainforest and grassland habitats, meet eighteen resident animals, and piece together
            the patterns that will get the scanner working again.
          </div>
        </div>

        <button
          className="wd-btn wd-btn-brass wd-intro-play"
          onClick={start}
          autoFocus
          type="button"
        >
          {hasProgress ? "Continue the Investigation" : "Begin Your Investigation"}
        </button>
        {hasProgress && (
          <p className="wd-intro-resume-note">
            Picking up where you left off — {completed}/9 investigations solved, {discovered}/18
            animals discovered.
          </p>
        )}
        <p className="wd-intro-kbd-hint">Press Enter or Space to begin</p>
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
  );
}
