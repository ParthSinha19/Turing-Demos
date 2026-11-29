import { useCallback, useState, type DragEvent } from "react";

/**
 * Minimal "pick up, then place" interaction used by the redesigned subgames
 * (Spot the Similarity, The Animal Parade, The Unusual Visitor, Forest
 * Footprints). Tapping/clicking an item picks it up; tapping/clicking a drop
 * zone places it there. Native HTML5 drag-and-drop is layered on top as a
 * progressive enhancement for desktop mouse users, carrying the same id via
 * `dataTransfer` — but every zone also accepts the picked-up id so the whole
 * interaction works perfectly on touch devices where HTML5 DnD does not.
 */
export function usePickPlace() {
  const [holding, setHolding] = useState<string | null>(null);
  const [hoverZone, setHoverZone] = useState<string | null>(null);

  const pick = useCallback((id: string) => {
    setHolding((prev) => (prev === id ? null : id));
  }, []);

  const clear = useCallback(() => {
    setHolding(null);
    setHoverZone(null);
  }, []);

  const dragProps = useCallback(
    (id: string) => ({
      draggable: true,
      onDragStart: (e: DragEvent) => {
        e.dataTransfer.setData("text/plain", id);
        e.dataTransfer.effectAllowed = "move";
        setHolding(id);
      },
      onDragEnd: () => setHoverZone(null),
    }),
    [],
  );

  const dropProps = useCallback(
    (zoneId: string, onDrop: (id: string) => void) => ({
      onDragOver: (e: DragEvent) => {
        e.preventDefault();
        setHoverZone(zoneId);
      },
      onDragLeave: () => setHoverZone((z) => (z === zoneId ? null : z)),
      onDrop: (e: DragEvent) => {
        e.preventDefault();
        const id = e.dataTransfer.getData("text/plain") || holding;
        setHoverZone(null);
        if (id) onDrop(id);
      },
    }),
    [holding],
  );

  /** For tap/click placement: resolves the currently-held item onto a zone. */
  const place = useCallback(
    (onDrop: (id: string) => void) => {
      if (holding) onDrop(holding);
    },
    [holding],
  );

  return { holding, hoverZone, pick, clear, dragProps, dropProps, place };
}
