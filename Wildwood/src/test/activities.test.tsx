import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ForestFootprints } from "../activities/footprints/ForestFootprints";
import { cluesFor } from "../activities/mystery/MysteryAnimal";
import { buildChallenge as buildParade } from "../activities/sequences/AnimalParade";
import { SpotTheSimilarity } from "../activities/similarities/SpotTheSimilarity";
import { ANIMALS } from "../data/animals";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Forest Footprints", () => {
  it("can be solved by picking up the print and tapping an animal", () => {
    render(<ForestFootprints />);
    const zones = screen.getAllByRole("button", { name: /Place the footprint on the/ });
    for (const zone of zones) {
      if (screen.queryByText(/Correct — those footprints/)) break;
      const print = screen.getByRole("button", { name: /Footprint evidence/ });
      if (!print.className.includes("holding")) fireEvent.click(print);
      fireEvent.click(zone);
    }
    expect(screen.getByText(/Correct — those footprints/)).toBeInTheDocument();
  });
});

describe("The Mystery Animal", () => {
  it("has clues that together single out every animal", () => {
    for (const target of ANIMALS) {
      const clues = cluesFor(target);
      const left = ANIMALS.filter((a) => clues.every((c) => c.test(a)));
      expect(left.map((a) => a.id)).toEqual([target.id]);
    }
  });
});

describe("The Animal Parade", () => {
  it("offers exactly one option that fits the final-level rule", () => {
    for (let i = 0; i < 300; i++) {
      const { answer, options } = buildParade(4);
      const fits = options.filter((a) => a.diet === answer.diet && a.covering === answer.covering);
      expect(fits).toHaveLength(1);
    }
  });
});

describe("Spot the Similarity", () => {
  it("lets a sorted animal be taken back out", () => {
    render(<SpotTheSimilarity />);
    const chip = document.querySelector<HTMLButtonElement>(".wd-dnd-chip")!;
    const name = chip.textContent!;
    fireEvent.click(chip);
    fireEvent.click(screen.getByText(/Matches the rule/));
    fireEvent.click(screen.getByRole("button", { name: `Take back ${name}` }));
    expect(document.querySelectorAll(".wd-dnd-chip")).toHaveLength(8);
  });
});
