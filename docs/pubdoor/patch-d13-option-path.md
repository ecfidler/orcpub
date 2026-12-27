---
type: Reference
title: "Engine patch D13: the option path of a feature, and the level of 8 subclass features"
description: What engine patch D13 in @pubdoor/dmv 0.6.0 writes, the forms of an option path, and the 8 SRD subclass features that get a level.
tags: [engine, patch, features]
status: stable
generated: { by: claude-code/agent, at: 2026-12-13T01:04:09Z }
sources:
  - id: features-spec
    resource: https://github.com/ecfidler/orc-alchemy/blob/main/docs/design/features-and-traits.md
    title: "Features and traits spec, sections The option path, The level of a feature and The engine release"
  - id: patch-list
    resource: https://github.com/ecfidler/orc-alchemy/blob/main/docs/plan/02-engine-library.md
    title: "The engine as a library, section Patches to the engine source"
---

# Summary

Patch D13 is the thirteenth patch to the engine source.[^patch-list] It is in
Pubdoor-clj (`@pubdoor/dmv`) 0.6.0 (ORC-464). The features and traits work of
the new app needs it.[^features-spec]

- The engine writes the path of the option that gave a feature, in the
  field `option-path` of the feature.
- 8 SRD subclass features get a `:level`.

In this document, a feature is an entry in one of the four feature lists
of the built character: `traits`, `actions`, `bonus-actions` and
`reactions`.

# What the patch writes

The patch changes two functions.

- `collect-modifiers-2` in `src/cljc/orcpub/entity.cljc` writes
  `::mods/option-path` on each modifier of an option. The value is the
  path of the option. The patch writes it after the deferred modifiers
  give their modifiers, thus those modifiers get it too.
- `apply-modifiers` in `src/cljc/orcpub/modifiers.cljc` reads
  `::mods/option-path`. When the modifier changes one of the four feature
  lists, the function compares the list before and after the modifier.
  It writes `:option-path` on each map in the list that is new and has no
  path. `with-option-path` does this work.

A map is new when it is not identical to a map of the list before the
modifier. The function compares by identity, not by value, because two
options can give equal features. A feature that the modifier keeps or
changes keeps its path. A modifier with no path writes no path, and a
later modifier does not write a path on its feature. When the modifier
gives a lazy sequence, the list becomes a vector again.

The path is a list of keys. In `built`, each key is a string.

| Feature | Path |
|---|---|
| A class feature on the class | `class, fighter` |
| A class feature of a level | `class, fighter, levels, level-2` |
| A subclass feature | `class, wizard, levels, level-2, arcane-tradition, school-of-evocation` |
| A pick | `class, warlock, eldritch-invocations, agonizing-blast` |
| A pick below a level | `class, warlock, levels, level-3, pact-boon, pact-of-the-tome` |
| A pick below a subclass | `class, ranger, levels, level-3, ranger-archetype, hunter, hunters-prey, colossus-slayer` |
| A race feature, a subrace feature | `race, elf` and `race, elf, subrace, dark-elf-drow-` |
| A background feature | `background, acolyte` |
| A feat | `feats, keen-mind` |
| A magic item | `other-magic-items, alchemy-jug` |

A pack and the custom content of one character give paths of the same
forms.

# Facts about the path

- No engine modifier replaces a feature list. Each modifier adds to the
  list. A modifier that makes each feature again loses the old paths:
  each feature then gets the path of that modifier.
- A subclass feature path has the level of the subclass pick, not of the
  feature. For example, Channel Divinity: Preserve Life starts at cleric
  level 2, but its path has `level-1`, the level of the Divine Domain
  pick. Thus the level of a subclass feature must come from its `level`
  field.
- A class can give the same feature from a different option. In a cleric
  3 and paladin 3, Channel Divinity has the path
  `class, cleric, levels, level-2` once and `class, paladin` once.

# The level of 8 subclass features

Each of these features is in the `:levels` map of its subclass, and the
key of that map gates it by class level. The feature now also has
`:level`, with the same value as the gate. The feature shows at the same
class levels as before the patch.

| Feature | Subclass | Level |
|---|---|---|
| Channel Divinity: Preserve Life | Life Domain | 2 |
| Nature's Ward | Circle of the Land | 10 |
| Survivor | Champion | 18 |
| Aura of Devotion | Oath of Devotion | 7 |
| Holy Nimbus | Oath of Devotion | 20 |
| Elemental Affinity | Draconic Bloodline | 6 |
| Dragon Wings | Draconic Bloodline | 14 |
| Draconic Presence | Draconic Bloodline | 18 |

The levels are the same as the SRD levels.

# TypeScript types

The output `Feature` has `"option-path"?: string[]`.

# Fixtures and tests

- Patch D13 changes the 25 `expected.json` files (14 in
  `fixtures/characters`, 11 in `fixtures/legacy`) only by the new
  `option-path` field and by the new `level` values. Each feature in
  them has a path. Patch D13 changes no `selections.json` file and no
  template fixture.
- `test/cljc/orcpub/option_path_test.cljc` tests `apply-modifiers`.
- `engine-js/test/option-path.test.ts` tests the four lists, a magic
  item, two multiclass characters and the 8 levels.

# The release

The release is `@pubdoor/dmv` 0.6.0. It also has the uses fixes of
ORC-307 (ORC-465).

[^features-spec]: orc-alchemy `docs/design/features-and-traits.md`,
    sections "The option path", "The level of a feature" and "The engine
    release".
[^patch-list]: orc-alchemy `docs/plan/02-engine-library.md`, section
    "Patches to the engine source".
