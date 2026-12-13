// The option path of a feature (ORC-464, patch D13). The golden suite checks
// the paths of the fixture characters; these tests name the cases the ticket
// lists.
import { describe, expect, it } from "vitest";
import { addInventoryItem, autofill, type BuiltCharacter, emptyCharacter, evaluate, select } from "@pubdoor/dmv";
import { base, FEATURE_LISTS, type FeatureList, named } from "./support.js";

/** A character of the classes, with each selection filled. */
function build(classes: [string, number][]): BuiltCharacter {
  return evaluate(autofill(base(classes), { seed: 1, keepAll: true })).built;
}

const pathOf = (built: BuiltCharacter, list: FeatureList, name: string) => named(built, list, name)[0]?.["option-path"];

describe("option path", () => {
  // A half-elf acolyte fighter 2 with the Protection fighting style
  let fighter = base([["fighter", 2]]);
  fighter = select(fighter, ["race"], "half-elf");
  fighter = select(fighter, ["background"], "acolyte");
  fighter = select(fighter, ["class", "fighter", "fighting-style"], "protection");
  const { built } = evaluate(fighter);

  it("writes the path on a trait", () => {
    expect(pathOf(built, "traits", "Fey Ancestry")).toEqual(["race", "half-elf"]);
    expect(pathOf(built, "traits", "Shelter the Faithful")).toEqual(["background", "acolyte"]);
  });

  it("writes the path on an action", () => {
    expect(pathOf(built, "actions", "Action Surge")).toEqual(["class", "fighter", "levels", "level-2"]);
  });

  it("writes the path on a bonus action", () => {
    expect(pathOf(built, "bonus-actions", "Second Wind")).toEqual(["class", "fighter"]);
  });

  it("writes the path on a reaction", () => {
    expect(pathOf(built, "reactions", "Protection Fighting Style")).toEqual([
      "class",
      "fighter",
      "fighting-style",
      "protection",
    ]);
  });

  it("writes a path on each feature", () => {
    for (const list of FEATURE_LISTS) {
      for (const feature of built[list]) expect(feature["option-path"], feature.name).toBeDefined();
    }
  });

  it("writes the path of a magic item on its actions", () => {
    const jug = evaluate(addInventoryItem(emptyCharacter(), "other-magic-items", "alchemy-jug")).built;
    const actions = jug.actions.filter((action) => action.name.startsWith("Alchemy Jug"));
    expect(actions.map((action) => action.name)).toEqual(["Alchemy Jug: Create Liquid", "Alchemy Jug: Pour Liquid"]);
    for (const action of actions) expect(action["option-path"]).toEqual(["other-magic-items", "alchemy-jug"]);
  });

  it("gives each Channel Divinity of cleric 3 and paladin 3 the path of its class", () => {
    const channels = named(build([["cleric", 3], ["paladin", 3]]), "traits", "Channel Divinity");
    expect(channels.map((trait) => trait["option-path"])).toEqual([
      ["class", "cleric", "levels", "level-2"],
      ["class", "paladin"],
    ]);
  });

  it("gives Channel Divinity of paladin 2 and warlock 3 the path of the paladin", () => {
    const channels = named(build([["paladin", 2], ["warlock", 3]]), "traits", "Channel Divinity");
    expect(channels.map((trait) => trait["option-path"])).toEqual([["class", "paladin"]]);
  });
});

describe("the level of a subclass feature", () => {
  // The path of a subclass feature has the level of the subclass pick, so
  // these features carry their own level.
  const cases: [string, number, FeatureList, string, number][] = [
    ["cleric", 2, "actions", "Channel Divinity: Preserve Life", 2],
    ["druid", 10, "traits", "Nature's Ward", 10],
    ["fighter", 18, "traits", "Survivor", 18],
    ["paladin", 7, "traits", "Aura of Devotion", 7],
    ["paladin", 20, "actions", "Holy Nimbus", 20],
    ["sorcerer", 6, "traits", "Elemental Affinity", 6],
    ["sorcerer", 14, "bonus-actions", "Dragon Wings", 14],
    ["sorcerer", 18, "actions", "Draconic Presence", 18],
  ];

  it.each(cases)("%s %i has %s %s at level %i", (cls, classLevel, list, name, level) => {
    const built = build([[cls, classLevel]]);
    const features = named(built, list, name);
    expect(features).toHaveLength(1);
    expect(features[0]?.level).toBe(level);
  });

  it("does not show a feature below its level", () => {
    expect(named(build([["paladin", 6]]), "traits", "Aura of Devotion")).toHaveLength(0);
    expect(named(build([["sorcerer", 13]]), "bonus-actions", "Dragon Wings")).toHaveLength(0);
  });
});
