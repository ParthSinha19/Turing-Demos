import { useMemo, useState } from "react";
import { Trash2, RotateCcw, Radio, Plus } from "lucide-react";
import { ActivityIntro, ActivityShell } from "../../components/ActivityShell";
import { useTrainingStore } from "../../ai/training/useTrainingStore";
import { classify } from "../../ai/classifier/knn";
import type { Covering, Diet, Habitat, Movement } from "../../data/animals";
import { useGameStore } from "../../state/useGameStore";

const COVERINGS: Covering[] = ["fur", "feathers", "scales", "smooth-skin"];
const DIETS: Diet[] = ["herbivore", "carnivore", "omnivore"];
const MOVEMENTS: Movement[] = ["walking", "running", "hopping", "flying", "swimming", "climbing"];
const HABITATS: Habitat[] = ["woodland", "arctic", "rainforest", "grassland"];
const LABELS = ["mammal", "bird", "amphibian", "reptile"];

interface QueryBuilderProps {
  name: string;
  setName: (v: string) => void;
  legs: number;
  setLegs: (v: number) => void;
  covering: Covering;
  setCovering: (v: Covering) => void;
  diet: Diet;
  setDiet: (v: Diet) => void;
  movement: Movement[];
  setMovement: (v: Movement[]) => void;
  habitat: Habitat[];
  setHabitat: (v: Habitat[]) => void;
}

function QueryBuilder({
  name,
  setName,
  legs,
  setLegs,
  covering,
  setCovering,
  diet,
  setDiet,
  movement,
  setMovement,
  habitat,
  setHabitat,
}: QueryBuilderProps) {
  const toggle = <T extends string>(arr: T[], v: T, setter: (a: T[]) => void) =>
    setter(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  return (
    <div className="my-3 flex flex-col gap-3 rounded-2xl border-2 border-border bg-parchment-deep/40 p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-xs font-extrabold uppercase tracking-wide text-wood-dark">
          Animal Name
          <input
            className="wd-field-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Mystery Creature"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs font-extrabold uppercase tracking-wide text-wood-dark">
          Legs
          <select
            className="wd-field-select"
            value={legs}
            onChange={(e) => setLegs(Number(e.target.value))}
          >
            {[0, 2, 4, 6].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-extrabold uppercase tracking-wide text-wood-dark">
          Body covering
          <select
            className="wd-field-select"
            value={covering}
            onChange={(e) => setCovering(e.target.value as Covering)}
          >
            {COVERINGS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-extrabold uppercase tracking-wide text-wood-dark">
          Diet
          <select
            className="wd-field-select"
            value={diet}
            onChange={(e) => setDiet(e.target.value as Diet)}
          >
            {DIETS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-wood-dark">
        <span>Moves by:</span>
        {MOVEMENTS.map((m) => (
          <button
            key={m}
            type="button"
            className={`wd-clue-chip ${movement.includes(m) ? "active" : ""}`}
            onClick={() => toggle<Movement>(movement, m, setMovement)}
          >
            {m}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-wood-dark">
        <span>Habitat:</span>
        {HABITATS.map((h) => (
          <button
            key={h}
            type="button"
            className={`wd-clue-chip ${habitat.includes(h) ? "active" : ""}`}
            onClick={() => toggle<Habitat>(habitat, h, setHabitat)}
          >
            {h}
          </button>
        ))}
      </div>
    </div>
  );
}

export function WildlifeScanner() {
  const [tab, setTab] = useState<"train" | "test">("train");
  const examples = useTrainingStore((s) => s.examples);
  const removeExample = useTrainingStore((s) => s.removeExample);
  const relabelExample = useTrainingStore((s) => s.relabelExample);
  const resetToDefault = useTrainingStore((s) => s.resetToDefault);
  const addExample = useTrainingStore((s) => s.addExample);
  const setScannerTrained = useGameStore((s) => s.setScannerTrained);
  const completeActivity = useGameStore((s) => s.completeActivity);

  const [name, setName] = useState("Mystery Creature");
  const [legs, setLegs] = useState(4);
  const [covering, setCovering] = useState<Covering>("fur");
  const [diet, setDiet] = useState<Diet>("omnivore");
  const [movement, setMovement] = useState<Movement[]>(["walking"]);
  const [habitat, setHabitat] = useState<Habitat[]>(["woodland"]);
  const [trueLabel, setTrueLabel] = useState<string>("mammal");
  const [scanned, setScanned] = useState(false);

  const prediction = useMemo(() => {
    if (!scanned) return null;
    return classify({ legs, covering, diet, movement, habitat }, examples, 3);
  }, [scanned, legs, covering, diet, movement, habitat, examples]);

  const invalidateTraining = () => {
    setScannerTrained(false);
    setScanned(false);
  };

  const removeTrainingExample = (id: string) => {
    removeExample(id);
    invalidateTraining();
  };

  const changeTrainingLabel = (id: string, label: string) => {
    relabelExample(id, label);
    invalidateTraining();
  };

  const resetTrainingData = () => {
    resetToDefault();
    invalidateTraining();
  };

  const scan = () => {
    if (examples.length === 0) return;
    setScanned(true);
    setScannerTrained(true);
    completeActivity(
      "wildlife-scanner",
      "Oliver's Wildlife Scanner — trained and tested the classifier",
    );
  };

  const teachCorrection = () => {
    addExample({
      id: `custom-${Date.now()}`,
      name: name.trim() || "Custom Creature",
      label: trueLabel,
      features: { legs, covering, diet, movement, habitat },
    });
    invalidateTraining();
  };

  const loadPreset = (preset: "bat" | "platypus" | "typical-bird") => {
    setScanned(false);
    if (preset === "bat") {
      setName("Bat");
      setLegs(2);
      setCovering("fur");
      setDiet("omnivore");
      setMovement(["flying"]);
      setHabitat(["woodland"]);
      setTrueLabel("mammal");
    } else if (preset === "platypus") {
      setName("Platypus");
      setLegs(4);
      setCovering("fur");
      setDiet("carnivore");
      setMovement(["swimming", "walking"]);
      setHabitat(["woodland"]);
      setTrueLabel("mammal");
    } else {
      setName("Robin");
      setLegs(2);
      setCovering("feathers");
      setDiet("omnivore");
      setMovement(["flying"]);
      setHabitat(["woodland"]);
      setTrueLabel("bird");
    }
  };

  return (
    <ActivityShell title="Oliver's Wildlife Scanner" icon="📡">
      <ActivityIntro>
        <strong>Objective:</strong> Review the scanner&apos;s training examples, then feed it a new
        animal&apos;s features and see whether it correctly predicts the group — correcting it when
        it gets confused.
      </ActivityIntro>
      <p className="wd-prompt-text">
        Oliver wants to teach the scanner to recognise animal groups (mammal, bird, amphibian,
        reptile) from their features. Inspect the training data, then test the scanner on something
        new!
      </p>

      <div className="wd-tab-row">
        <button
          className={`wd-tab ${tab === "train" ? "active" : ""}`}
          onClick={() => setTab("train")}
        >
          📋 Training Data ({examples.length})
        </button>
        <button
          className={`wd-tab ${tab === "test" ? "active" : ""}`}
          onClick={() => setTab("test")}
        >
          🔬 Test the Scanner
        </button>
      </div>

      {tab === "train" && (
        <div>
          <p className="mb-3 text-sm text-ink-soft">
            Each example shows the computer what a <em>{"{mammal, bird, amphibian, reptile}"}</em>{" "}
            looks like in terms of features. Remove an example or change its label and see how that
            changes future predictions.
          </p>
          {examples.length === 0 && (
            <div className="wd-feedback incorrect">
              <strong>There are no training examples yet.</strong>
              <p>Reset the training data to give the scanner labelled animals to learn from.</p>
            </div>
          )}
          <div className="wd-training-list">
            {examples.map((ex) => (
              <div key={ex.id} className="wd-training-row">
                <span className="wd-font-display flex-1 text-sm font-bold text-ink">{ex.name}</span>
                <select
                  className="wd-field-select"
                  value={ex.label}
                  onChange={(e) => changeTrainingLabel(ex.id, e.target.value)}
                >
                  {LABELS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
                <button
                  className="wd-close-btn"
                  style={{ width: 32, height: 32 }}
                  onClick={() => removeTrainingExample(ex.id)}
                  aria-label={`Remove ${ex.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
          <button className="wd-btn wd-btn-wood" onClick={resetTrainingData}>
            <RotateCcw className="h-4 w-4" />
            <span>Reset training data</span>
          </button>
        </div>
      )}

      {tab === "test" && (
        <div>
          <p className="mb-2 text-sm text-ink-soft">
            Describe an unfamiliar animal&apos;s features, then scan it.
          </p>
          <div className="mb-3 flex flex-wrap items-center gap-2 text-sm font-bold text-wood-dark">
            <span>Try a tricky preset:</span>
            <button
              className="wd-btn wd-btn-brass"
              style={{ padding: "6px 13px", fontSize: 13 }}
              onClick={() => loadPreset("bat")}
            >
              🦇 Bat
            </button>
            <button
              className="wd-btn wd-btn-brass"
              style={{ padding: "6px 13px", fontSize: 13 }}
              onClick={() => loadPreset("platypus")}
            >
              🦫 Platypus
            </button>
            <button
              className="wd-btn wd-btn-brass"
              style={{ padding: "6px 13px", fontSize: 13 }}
              onClick={() => loadPreset("typical-bird")}
            >
              🐦 Robin
            </button>
          </div>

          <QueryBuilder
            name={name}
            setName={setName}
            legs={legs}
            setLegs={setLegs}
            covering={covering}
            setCovering={setCovering}
            diet={diet}
            setDiet={setDiet}
            movement={movement}
            setMovement={setMovement}
            habitat={habitat}
            setHabitat={setHabitat}
          />

          <button className="wd-btn" onClick={scan} disabled={examples.length === 0}>
            <Radio className="h-4 w-4" />
            <span>Scan this animal</span>
          </button>
          {examples.length === 0 && (
            <p className="mt-2 text-sm text-ink-soft" role="status">
              Add at least one labelled example before scanning.
            </p>
          )}

          {prediction && (
            <div className="wd-scanner-result">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="wd-font-display m-0 text-lg font-bold text-wood-dark">
                  Prediction:{" "}
                  <span className="uppercase text-forest">{prediction.label ?? "unknown"}</span>
                </h3>
                <span className="wd-brass-badge" style={{ padding: "4px 12px", fontSize: 13 }}>
                  Neighbour agreement: {Math.round(prediction.confidence * 100)}%
                </span>
              </div>
              <p className="mt-1 text-xs text-ink-soft">
                This percentage is neighbour agreement, not a guarantee that the prediction is
                correct.
              </p>

              {prediction.conflicting && (
                <div className="wd-feedback incorrect">
                  <strong>⚠️ Mixed signals!</strong>
                  <p>
                    The scanner isn&apos;t very sure — its nearest matches disagree with each other.
                    That can happen with unusual animals that mix features from different groups.
                  </p>
                </div>
              )}

              <p className="mt-3 mb-1 text-sm font-bold text-wood-dark">
                Nearest matches it compared against:
              </p>
              <ul className="wd-evidence-list">
                {prediction.neighbors.map((n) => (
                  <li key={n.example.id}>
                    <strong>{n.example.name}</strong> ({n.example.label}) — shares:{" "}
                    {n.sharedFeatures.join(", ") || "very little"}
                  </li>
                ))}
              </ul>

              <label className="my-3 flex flex-wrap items-center gap-2 text-sm font-bold text-wood-dark">
                <span>What is {name} actually?</span>
                <select
                  className="wd-field-select"
                  value={trueLabel}
                  onChange={(e) => setTrueLabel(e.target.value)}
                >
                  {LABELS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>

              {prediction.label === trueLabel ? (
                <div className="wd-feedback correct">
                  <strong>🎉 The scanner got it right!</strong>
                </div>
              ) : (
                <div className="wd-feedback incorrect">
                  <strong>🔎 The scanner was wrong this time.</strong>
                  <p>
                    That&apos;s normal — it only knows what&apos;s in its training data. You can
                    teach it by adding this example with the correct label.
                  </p>
                  <button
                    className="wd-btn wd-btn-brass"
                    style={{ marginTop: 10 }}
                    onClick={teachCorrection}
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add to training data</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </ActivityShell>
  );
}
