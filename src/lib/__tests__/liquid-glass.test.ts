import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Liquid Glass redesign (Dec 24 2026): preview v3 style applied to the
// existing app as it is. Job swipe and every original feature stay;
// the dashboard stays a real dashboard. Pin the theme layer and the
// preserved surfaces so neither can silently regress.
const root = join(__dirname, "..", "..");
const read = (p: string) => readFileSync(join(root, p), "utf8");
const css = read("app/globals.css");
const glass = css.slice(css.indexOf("LIQUID GLASS REDESIGN"));

describe("liquid glass theme layer", () => {
  it("carries the preview glass, pill controls and tab lens", () => {
    expect(glass).toContain("backdrop-filter: blur(16px) saturate(160%)");
    expect(glass).toContain("border-radius: 999px");
    expect(glass).toContain(".pf-glass-panel");
    expect(glass).toContain(".pf-swipe-glass");
    expect(glass).toContain("rgb(248 52 62 / 0.34)");
  });
  it("keeps sticky sheet cells solid over the glass field", () => {
    expect(glass).toContain(".sheet-sticky { background-color: #1c1116;");
  });
});

describe("original features preserved under the redesign", () => {
  it("job swipe deck still decides save/pass by drag and buttons", () => {
    const deck = read("app/jobs/SwipeDeck.tsx");
    expect(deck).toContain("pf-swipe-glass");
    expect(deck).toContain('decide("saved")');
    expect(deck).toContain('decide("hidden")');
    expect(deck).toContain("SAVE");
    expect(deck).toContain("PASS");
  });
  it("dashboard panels use the glass panel treatment", () => {
    expect(read("components/dashboard/ui.tsx")).toContain("pf-glass-panel");
    expect(read("components/dashboard/Overview.tsx")).toContain("Waiting on you");
  });
});
