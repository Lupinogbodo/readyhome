import { describe, expect, it } from "vitest";
import { buildKit, foodKcal, people, waterLitres, type Household } from "./kit";

const base: Household = { adults: 2, seniors: 0, children: 1, infants: 0, pets: 0, days: 3, hazards: [], needs: [] };

describe("quantities", () => {
  it("counts water per person per day", () => {
    // (2 adults x 4 L + 1 child x 3 L) x 3 days
    expect(waterLitres(base)).toBe(33);
  });

  it("adds water for pets and extra for heat", () => {
    expect(waterLitres({ ...base, pets: 2 })).toBe(39);
    expect(waterLitres({ ...base, hazards: ["heat"] })).toBe(49.5);
  });

  it("scales with the number of days", () => {
    expect(waterLitres({ ...base, days: 14 })).toBeCloseTo((33 / 3) * 14, 5);
    expect(foodKcal({ ...base, days: 7 })).toBe((2 * 2100 + 1500) * 7);
  });

  it("ignores negative or invalid people counts", () => {
    const h = { ...base, adults: -3, children: Number.NaN, seniors: 1.9 };
    expect(people(h)).toBe(1);
    expect(Number.isFinite(waterLitres(h))).toBe(true);
  });
});

describe("buildKit", () => {
  const ids = (h: Household) => buildKit(h).flatMap((s) => s.items.map((i) => i.id));

  it("returns nothing for an empty household", () => {
    expect(buildKit({ ...base, adults: 0, children: 0 })).toEqual([]);
  });

  it("only shows pet, infant and need items when relevant", () => {
    expect(ids(base)).not.toContain("pets-food");
    expect(ids({ ...base, pets: 1 })).toContain("pets-food");
    expect(ids(base)).not.toContain("food-infant");
    expect(ids({ ...base, infants: 1 })).toContain("food-infant");
    expect(ids({ ...base, needs: ["insulin"] })).toContain("need-insulin");
  });

  it("adds items for each chosen hazard and none otherwise", () => {
    expect(buildKit(base).some((s) => s.id === "hazard")).toBe(false);
    const all = ids({ ...base, hazards: ["flood", "earthquake", "storm", "wildfire", "heat", "outage"] });
    for (const prefix of ["flood-", "quake-", "storm-", "fire-", "heat-", "outage-"]) {
      expect(all.some((i) => i.startsWith(prefix)), prefix).toBe(true);
    }
  });

  it("uses unique, stable ids so ticked items survive changes", () => {
    const h: Household = { ...base, pets: 1, infants: 1, hazards: ["flood", "heat"], needs: ["medication", "mobility"] };
    const a = ids(h);
    expect(new Set(a).size).toBe(a.length);
    expect(ids({ ...h, days: 14 }).filter((i) => a.includes(i))).toEqual(a);
  });

  it("states a litre figure that matches the calculation", () => {
    const water = buildKit(base)[0].items[0];
    expect(water.qty).toContain("33");
  });
});
