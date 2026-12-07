# Allow phrases and source ranges

[Documentation](../README.md) · [API reference](../api.md)

Use `allowPhrases` for a known literal phrase. Only dictionary occurrences fully
contained in that phrase are exempt; other occurrences in the message still match.

```ts
import { Badwords, dictionary } from 'indonesian-badwords';

const checker = new Badwords({ dictionary: [...dictionary, 'bodo'], allowPhrases: ['Baju Bodo'] });
checker.censor('Baju Bodo goblok bodo'); // => 'Baju Bodo *** ***'
```

Phrases are copied and compiled at construction, independently of dictionary
changes. Standard mode applies NFKC, lowercase, and default-ignorable removal to
both phrases and text. It preserves accents and finishes in NFKC form. Phrases
do not use leetspeak substitutions, repeated-letter collapsing, fuzzy matching,
or whitespace guessing: `Baju B0d0` and `Baju  Bodo` remain detectable. With
`normalization: 'none'`, phrases require exact spelling, case, and invisibles.

Phrase edges must be complete source graphemes and whole Unicode word boundaries
(letters, numbers, and combining marks count as word characters), even in
substring mode. A partial compatibility expansion cannot grant an exemption.
Overlapping or adjacent phrases never combine into a larger exemption, and a
longer dictionary occurrence merely overlapping a phrase still matches. Leading
and trailing complete whitespace graphemes are trimmed from configured phrases.
Empty entries after the configured normalization throw `RangeError`; invalid
types throw `TypeError`. An empty list disables phrase exceptions.

## Built-in guards

The default checker ships a short list of literal guard phrases, exported as
`defaultAllowPhrases`. They exempt known harmless uses of default terms:
`tai chi`, `e. coli`, `escherichia coli`, `cull ewe`, `idiot savant`,
`tari sontoloyo`, `bala-bala dan cibay` and `bodoh amat` (2.8.0). Terms with no verified harmless phrase stay
matched everywhere. The list is generated from the guard data in the
[catalog](../metadata.md) and follows the rules above: whole words, literal text,
occurrence-scoped.

```ts
import { Badwords, defaultAllowPhrases, dictionary } from 'indonesian-badwords';

new Badwords().flag('latihan tai chi');                  // false: inside a guard phrase
new Badwords().flag('latihan tai chi, dasar tai');       // true: the second tai is outside it
new Badwords({ allowPhrases: [] }).flag('tai chi');      // true: guards switched off
new Badwords({ allowPhrases: [...defaultAllowPhrases, 'tai cuek'] }).flag('tai cuek'); // false: extended
new Badwords({ allowPhrases: defaultAllowPhrases.filter((phrase) => phrase !== 'tai chi') }).flag('tai chi'); // true: one removed
```

When they apply: a checker uses the guards when `allowPhrases` is `undefined` and
`dictionary` is omitted or is the exported `dictionary` array itself (the same
array, by identity). That covers `new Badwords()` and the module-level default
instance. Anything else gets no guards implicitly:

- `allowPhrases: []` turns them off; any other array replaces them, so
  `[...defaultAllowPhrases, 'x']` extends and a filtered copy removes some.
- A custom dictionary never gets guards, and neither does a copy of the default
  list such as `[...dictionary, 'bodo']` or `expandedDictionary`: the check is by
  identity, so a copied list is a custom list. To keep the guards with one, pass
  them: `new Badwords({ dictionary: [...dictionary, 'bodo'], allowPhrases: defaultAllowPhrases })`.
  To add a word and keep the guards without passing them, start from
  `new Badwords()` and call `addWords('bodo')`: guards follow the checker's
  construction options, not later word changes.
- Guards are literal, like every allow phrase. `t4i chi`, `tai  chi` (two
  spaces) and `tai-chi` are not exempt, and neither is a spelling that only an
  evasion or fuzzy policy matches. The exact phrase is exempt in any case and in
  compatibility forms such as fullwidth letters or with zero-width characters,
  which standard normalization removes from both sides.
- A guard covers exactly its own spelling: `E.coli` (no space after the period) is
  not `e. coli`, so it is flagged. Add the spelling your users write with `allowPhrases: [...defaultAllowPhrases, 'e.coli']`.
- The presets use the same list under another name: `commonFalsePositives` from
  `indonesian-badwords/presets` is the identical frozen array as
  `defaultAllowPhrases`, so a preset checker and the default checker exempt the
  same phrases. A term with no verified harmless phrase has no guard; it stays
  flagged everywhere.
- Guards also apply to evasion and fuzzy matches and to per-entry lanes, and they
  combine with `ignoreRanges` and `maxMatches` like any `allowPhrases` entry:
  exempt occurrences count for nothing.

The guards cost nothing on text without a match. A matched occurrence is checked
against the phrases by its own text first, so only a match that could sit inside
a phrase takes the full phrase scan.

Pass `CheckOptions` to ignore spans such as code or quotes identified by your
application. Every text method accepts it as the second argument, except
`censor(text, replacement?, options?)`, which accepts it as the third.

```ts
import { Badwords } from 'indonesian-badwords';

const checker = new Badwords();
const text = 'bodo goblok';
const options = { ignoreRanges: [{ index: 0, end: 4 }] } as const;
checker.flag(text, options);                  // true: goblok still matches
checker.censor(text, '[removed]', options); // => 'bodo [removed]'
checker.find(text, options);                  // goblok at [5, 11)
```

Ranges use half-open original UTF-16 offsets, with integer bounds satisfying
`0 <= index <= end <= text.length`. Both endpoints must be complete original
extended grapheme boundaries; splitting emoji, combining sequences, or CRLF is
invalid. Ranges are copied, sorted, and united across overlaps and adjacency.
Any occurrence intersecting a nonempty range is suppressed; touching an edge
does not count. Empty ranges `[n, n)` are no-ops, with the same boundary validation.
Invalid option or bound types throw `TypeError`; invalid numeric bounds or
grapheme splits throw `RangeError`, including for clean text and empty dictionaries.

Ignored text is never removed before matching, so surrounding fragments cannot
join into a new match. Exceptions filter original occurrences before merging,
callbacks, counts, and `maxMatches`. Callback word lists contain accepted
contributors only. Configured phrases and per-call ranges can be used together.
Without exceptions, detection retains its ordinary streaming and native paths.

See [chat moderation](chat-moderation.md) to combine this with your application policy.
