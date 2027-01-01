import { useEffect } from "react";
import { pickVisible } from "../utils/declutter";

const FIXED_UI =
  ".wd-hud-group, .wd-hud-hint, .wd-dock, .wd-tutorial, .wd-touch-pad, .turing-badge";

/**
 * World labels are projected from 3D, so several can land on the same pixels.
 * A few times a second, keep the nearest and hide any that would cover it or the HUD.
 */
export function LabelDeclutter() {
  useEffect(() => {
    const tidy = () => {
      const blocked = [...document.querySelectorAll(FIXED_UI)].map((el) =>
        el.getBoundingClientRect(),
      );
      const labels = [...document.querySelectorAll<HTMLElement>("[data-wd-label]")]
        .filter((el) => el.style.display !== "none")
        .map((el) => ({
          el,
          priority: Number(el.dataset["distance"] ?? 999),
          rect: el.getBoundingClientRect(),
        }));
      const shown = pickVisible(labels, blocked);
      for (const label of labels) {
        label.el.style.visibility = shown.has(label) ? "visible" : "hidden";
      }
    };
    const timer = window.setInterval(tidy, 100);
    return () => window.clearInterval(timer);
  }, []);
  return null;
}
