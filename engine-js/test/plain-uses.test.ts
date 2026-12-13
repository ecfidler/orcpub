// Plain uses that the engine data had wrong (ORC-307). Each test names one
// value of the ticket. The golden suite checks the whole character.
import { describe, expect, it } from "vitest";
import { type BuiltCharacter, evaluate, type Feature, select } from "@pubdoor/dmv";
import { base, type FeatureList, named } from "./support.js";

const LONG_REST = { amount: 1, units: "orcpub.dnd.e5.units/long-rest" };
const REST = { amount: 1, units: "orcpub.dnd.e5.units/rest" };

/** The entity with each [path, option] selection made in order. */
function withPicks(entity: object, picks: [string[], string][]): BuiltCharacter {
  return evaluate(picks.reduce((e, [path, option]) => select(e, path, option), entity)).built;
}

/** The one feature of the name in the list. */
function only(built: BuiltCharacter, list: FeatureList, name: string): Feature {
  const features = named(built, list, name);
  expect(features, name).toHaveLength(1);
  return features[0]!;
}

const LAND = ["class", "druid", "levels", "level-2", "druid-circle"];
const PATRON = ["class", "warlock", "levels", "level-1", "otherworldly-patron"];
const ARCHETYPE = ["class", "ranger", "levels", "level-3", "ranger-archetype"];
const HUNTER = [...ARCHETYPE, "hunter"];

describe("uses that were missing", () => {
  it("gives Relentless Endurance 1 use for each long rest", () => {
    const built = withPicks(base([["fighter", 1]]), [[["race"], "half-orc"]]);
    expect(only(built, "traits", "Relentless Endurance").frequency).toEqual(LONG_REST);
  });

  describe("Breath Weapon", () => {
    const built = withPicks(base([["fighter", 1]]), [
      [["race"], "dragonborn"],
      [["race", "dragonborn", "draconic-ancestry"], "red"],
    ]);

    it("adds an action with 1 use for each short or long rest", () => {
      expect(only(built, "actions", "Breath Weapon").frequency).toEqual(REST);
    });

    it("gives the action a path that starts with the race", () => {
      expect(only(built, "actions", "Breath Weapon")["option-path"]?.slice(0, 2)).toEqual(["race", "dragonborn"]);
    });

    it("keeps the special attack", () => {
      const attacks = (built.attacks ?? []).filter((attack) => attack.name === "Breath Weapon");
      expect(attacks).toEqual([
        {
          name: "Breath Weapon",
          summary: "Fire",
          page: 34,
          "attack-type": "area",
          "area-type": "cone",
          length: 15,
          "damage-type": "fire",
          "damage-die": 6,
          "damage-die-count": 2,
          save: "orcpub.dnd.e5.character/dex",
          "save-dc": 12,
        },
      ]);
    });
  });

  it("gives Natural Recovery 1 use for each long rest", () => {
    const built = withPicks(base([["druid", 2]]), [[LAND, "circle-of-the-land"]]);
    expect(only(built, "traits", "Natural Recovery").frequency).toEqual(LONG_REST);
  });
});

describe("uses that were wrong", () => {
  it("gives Hurl Through Hell 1 use for each long rest", () => {
    const built = withPicks(base([["warlock", 14]]), [[PATRON, "the-fiend"]]);
    expect(only(built, "traits", "Hurl Through Hell").frequency).toEqual(LONG_REST);
  });

  it("gives Cleansing Touch at least 1 use", () => {
    const low = evaluate(base([["paladin", 14]], 9)).built;
    expect(only(low, "actions", "Cleansing Touch").frequency).toEqual(LONG_REST);
    const high = evaluate(base([["paladin", 14]], 16)).built;
    expect(only(high, "actions", "Cleansing Touch").frequency).toEqual({ ...LONG_REST, amount: 3 });
  });
});

describe("uses that the SRD does not give", () => {
  it("gives Eldritch Invocation: Chains of Carceri no frequency", () => {
    const built = withPicks(base([["warlock", 15]]), [
      [["class", "warlock", "levels", "level-3", "pact-boon"], "pact-of-the-chain"],
      [["class", "warlock", "eldritch-invocations"], "chains-of-carceri"],
    ]);
    expect(only(built, "traits", "Eldritch Invocation: Chains of Carceri").frequency).toBeUndefined();
  });

  it("gives Giant Killer no frequency", () => {
    const built = withPicks(base([["ranger", 3]]), [
      [ARCHETYPE, "hunter"],
      [[...HUNTER, "hunters-prey"], "giant-killer"],
    ]);
    expect(only(built, "reactions", "Giant Killer").frequency).toBeUndefined();
  });

  it.each([
    ["escape-the-horde", "Escape the Horde"],
    ["multiattack-defense", "Multiattack Defense"],
  ])("gives %s no frequency", (key, name) => {
    const built = withPicks(base([["ranger", 7]]), [
      [ARCHETYPE, "hunter"],
      [[...HUNTER, "defensive-tactics"], key],
    ]);
    expect(only(built, "traits", name).frequency).toBeUndefined();
  });
});

describe("names", () => {
  it("names Eldritch Master", () => {
    const built = evaluate(base([["warlock", 20]])).built;
    expect(only(built, "traits", "Eldritch Master").frequency).toEqual(LONG_REST);
    expect(named(built, "traits", "Eldrich Master")).toHaveLength(0);
  });

  it("names Nature's Sanctuary", () => {
    const built = withPicks(base([["druid", 14]]), [[LAND, "circle-of-the-land"]]);
    expect(only(built, "traits", "Nature's Sanctuary").name).toBe("Nature's Sanctuary");
    expect(named(built, "traits", "Nature's Santuary")).toHaveLength(0);
  });
});
