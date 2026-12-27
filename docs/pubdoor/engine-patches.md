---
type: Reference
title: The patches to the engine source
description: The 14 changes that Pubdoor-clj made to the engine source of Dungeon Master's Vault, D1 to D14, with the reason and the version of each one.
tags: [engine, patch]
status: stable
generated: { by: claude-code/agent, at: 2026-12-27T21:12:00Z }
sources:
  - id: old-plan
    resource: https://github.com/ecfidler/orc-alchemy/blob/2a5b6809/docs/plan/02-engine-library.md
    title: "Plan Set 2, document 02 at 2a5b6809, section Patches to the engine source"
---

# Summary

Pubdoor-clj (`@pubdoor/dmv`) is the engine of Dungeon Master's Vault with a
facade in `engine-js/`. The changes to its source in `src/` are patches with
a number, D1 to D14. The list came from the plan that the project started
with, which was retired on 2026-12-27 (ORC-629).[^old-plan] The plan cites
files and lines of this fork at commit `26f57e07`.

Two later changes to `src/` have no number:

- The import skips a pack or an item that is not a map (ORC-116, version
  0.3.0).
- A spelling error in the prerequisite text of Agonizing Blast is corrected
  in `options.cljc` (ORC-616). No version has it yet.

Alchemy 5e has not used this engine since 2026-12-27 (ORC-243), so no new
patch is planned.

# Rules for a patch

- A patch is a commit to this fork, and it gives the package a new version.
- A patch does not change a content key, `common/name-to-kw`, the 16 explicit
  spell keys, a subclass selection key or a `ref` path. Saved characters and
  packs name content by these keys.
- A change that does not have to be in the engine source goes in
  `facade.cljs`.

# The patches

## D1: Old keys without a namespace

The import of a character (`importCharacter`) reads the old keys that have
no namespace and adds the namespace. The code for this was in
`character.cljc` and disabled with `#_`. The patch also fixed
`add-custom-equipment-namespaces` and made the ability-score step
conditional, to match `orcpub.oracle/legacy-normalize`.

- **Reason:** Old saved characters have such keys. This is quirk R7 of [the
  compatibility rules][compat].
- **Version:** 0.1.0 (ORC-20)

## D2: Weapons and prerequisites without app-db

The Dueling fighting style, the Armor Class bonus of Dual Wielder and the
homebrew `<none>` prerequisite read the character. They read the global
`re-frame.db/app-db` before. Dueling and Dual Wielder find weapons in the
template attribute `?all-weapons-map`. The patch also corrects the arity of
the Dueling function `(fn [weapon _] …)`, which failed only on the JVM. The
Dueling bonus applies only with a one-handed melee weapon in the main hand
and a thing that is not a weapon, such as a shield, in the off hand
(`fixtures/README.md` finding 2).

- **Reason:** A library has no `app-db` with the character in it.
- **Version:** 0.1.0 (ORC-22)

## D3: Boons in the import

`:boons` is in `required-fields` and in `content-type-names` of
`import_validation.cljs`.

- **Reason:** The old importer supported boons only in part.
- **Version:** 0.2.0 (ORC-30, 31, 32 and 34)

## D4: All references in a rename

`key-reference-map` has every key reference in a pack: spells'
`:spell-lists`, the `:type` of each `level-selections` entry in a class or
subclass, a class's or subclass's `[:spellcasting :spell-list-kw]`, a
subclass's `[:spellcasting :spell-list]`, and a feat's `[:path-prereqs
:race]`. `rename-key-in-plugin` also sets the renamed item's `:key`, and
renaming a key that the pack lacks changes nothing.

- **Reason:** The old rename changed only the `:class` and `:race`
  references, so the other references of a pack broke.
- **Version:** 0.2.0 (ORC-35)

## D5: Two forms corrected on import

The import rewrites two homebrew forms that the old engine mishandled
(`import_validation.cljs`). `normalize-ability-keys-in-import` rewrites bare
ability keys such as `:con` as qualified keys in races, feats, classes, and
subclasses (`normalized-ability-key`). Monsters keep their bare keys, and
[the compatibility rules][compat] list every place.
`default-skill-choose-in-import` gives a skill choice without `:choose` the
value 1 (`defaulted-choose`).

- **Reason:** The old engine ignored a bare ability key, and it gave a skill
  choice without `:choose` no maximum.
- **Version:** 0.2.0 (ORC-40 and ORC-39)

## D6: The built key of a subclass

The built `levels.<class>.subclass` takes `name-to-kw` of the subclass name
(`subclass-option` in `options.cljc`), as the subclass option's key does. It
took the value from `:key`, so after `renameKey` on a subclass a character
kept its pick but its built value named the new key.

- **Reason:** A character kept its subclass after a rename, but its built
  value had another key (ORC-78).
- **Version:** 0.3.1 (ORC-132)

## D7: The name of the Hunter's Evasion

The Hunter's Evasion trait (Superior Hunter's Defense, level 15,
`classes.cljc`) has a name. It had none. The option's `:modifiers` also held
the plain map from `opt5e/evasion`, which had no effect, and the patch
removes it. The SRD baseline loses that map's `{"key": null}` entry
(`fixtures/README.md` finding 19).

- **Reason:** The check of the level 20 sheet found it (ORC-177).
- **Version:** 0.3.2 (ORC-178)

## D8: Scaled uses

A homebrew feature can have scaled uses. The `:amount` of its `:frequency`
is then a map with one base: `:ability`, `:prof-bonus`, or `:level` with an
optional `:times`. `:plus` adds to the base, and `:min` is the lowest
result. For a class or subclass feature, the level is the class level. For
any other feature, it is the character level. `scaled-amount` and
`plugin-trait-cfg` in `modifiers.cljc` change the map to a number when the
engine evaluates the character. A homebrew feat also reads `:frequency` and
`:type` for its own trait, and its `:traits` go through `traits-modifiers`
(`options.cljc`). The TypeScript types add `Feature.type`, `ScaledAmount`,
and `PackFrequency`. SRD content and the earlier fixtures do not change.
[The record of patch D8](patch-d8-scaled-uses.md) gives the details.

- **Reason:** The homebrew forms of Alchemy 5e needed it (orc-alchemy
  `docs/design/homebrew-forms.md`, section "Uses").
- **Version:** 0.4.0 (ORC-192)

## D9: Unknown weapons in a race choice

A homebrew race's weapon proficiency choice
(`weapon-proficiency-selection-2` in `options.cljc`) skips a weapon key that
the weapon map does not have, such as `:thunder-cannon` from the UA
Artificer in old packs. It looked up each key with `map`, so an unknown key
gave `nil` and `buildTemplate` threw `Doesn't support namespace: `. The
choice now asks for no more weapons than it has remaining, and a choice with
no known weapon is removed (`fixtures/README.md` finding 20).

- **Reason:** Save on the Review uses page failed for two old packs (ORC-310).
- **Version:** 0.4.1 (ORC-310)

## D10: The weight of a weapon

Each SRD weapon has a `:weight` in pounds (`weapons.cljc`), a number as in
`armor.cljc`. The weights are those of the Weapons table of SRD 5.1, which
gives the sling no weight. The three firearms are not in the SRD and have no
weight. `expand-weapon` in `magic_items.cljc` did not change: it merges the
base weapon, so a magic weapon now has the weight of its base weapon. In the
content export, 36 of the 40 items of `weapons.json` have `weight`. The old
app reads the weight of a weapon nowhere, and the fixtures do not change.

- **Reason:** The Equipment step of Alchemy 5e showed a dash for the weight
  of each weapon (ORC-377).
- **Version:** 0.4.2 (ORC-377)

## D11: The memo of the spell options

The memo of the spell options (`memoized-spell-option` in `options.cljc`)
has the spell record in its key, not the map of all the spells. With the map
in the key, a second homebrew with the same spells made each spell option
compare the two full maps: the template of a 2.2 MB homebrew then took 7.2 s
and not 0.7 s. The options that the template gets do not change, and the
fixtures do not change. The facade of the same version also keeps the JSON
text of each homebrew object and magicItems array, keeps the last eight
builds for the mutations, and `renameKey` takes an array of renames. A
caller must not change a homebrew object or a magicItems array after a call
got it.

- **Reason:** The builder of Alchemy 5e did not respond for 6 s when it
  first opened with a large homebrew (ORC-418, ORC-425).
- **Version:** 0.5.0 (ORC-418)

## D12: One Druidic Focus selection

The SRD Druid has one Druidic Focus starting equipment selection
(`classes.cljc`). It also had a Druidic Focus entry in `:equipment-choices`,
which made a second selection with the key
`starting-equipment-druidic-focus` at the same path. `select` then found two
selections and threw "More than one selection". The entry is removed, and
the selection with one option for each focus stays. The SRD baseline and the
`templateDelta` of `community-gmbinder-homebrew` change in one place each
(`fixtures/README.md` finding 21).

- **Reason:** A Druid could not pick a focus in the builder of Alchemy 5e,
  and the section showed on each step (ORC-436).
- **Version:** 0.5.1 (ORC-436)

## D13: The option path of a feature

Each feature of the four feature lists of `built` (`traits`, `actions`,
`bonus-actions`, `reactions`) has the field `option-path`, a `string[]`. It
is the path of the option that gave the feature. The type `Feature` gets
`"option-path"?: string[]`. `collect-modifiers-2` writes the path on each
modifier of an option, and `apply-modifiers` writes it on each new feature
that has no path. Eight SRD subclass features get a `:level`, because their
path gives the level of the subclass pick, not the level of the feature:
Channel Divinity: Preserve Life, Nature's Ward, Survivor, Aura of Devotion,
Holy Nimbus, Elemental Affinity, Dragon Wings and Draconic Presence. The 25
`expected.json` files change only by these fields. [The record of patch
D13](patch-d13-option-path.md) gives the details.

- **Reason:** The Features & traits section of Alchemy 5e shows the source
  and the level of each feature, and the engine did not give them (ORC-464).
- **Version:** 0.6.0 (ORC-464)

## D14: The plain uses of nine SRD features

The plain uses of nine SRD features are correct. Relentless Endurance
(half-orc) has 1 use for each long rest. The Dragonborn gets an action
"Breath Weapon" with 1 use for each short or long rest, and the special
attack of the same name stays. Natural Recovery (Circle of the Land) has 1
use for each long rest. Hurl Through Hell comes back on a long rest, not on
a short rest. Cleansing Touch has 1 use at the minimum. Chains of Carceri,
Giant Killer, Escape the Horde and Multiattack Defense have no `:frequency`.
"Eldrich Master" is now "Eldritch Master", and "Nature's Santuary" is now
"Nature's Sanctuary". No keyword key changes. The SRD baseline gets the
Breath Weapon action, and `fighter-11.expected.json` gets the uses of
Relentless Endurance.

- **Reason:** The sheet of Alchemy 5e showed no use bubbles or wrong use
  bubbles for these features, and two feature names had spelling errors
  (ORC-307).
- **Version:** 0.6.0 (ORC-307)

[^old-plan]: Plan Set 2, document 02 at `2a5b6809`, section "Patches to the
    engine source"

[compat]: https://github.com/ecfidler/orc-alchemy/blob/main/docs/design/dmv-compatibility.md
