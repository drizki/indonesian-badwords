# API and matching

[Documentation](README.md)

Use `new Badwords()` for an independent checker, or the named functions for a
shared default instance. All text methods use the same matching policy.

- [Constructor options](#constructor-options) and [methods](#methods)
- [Instances and dictionaries](#instances-and-dictionaries)
- [Evaluating a checker](#evaluating-a-checker)
- [Results and errors](#results-and-errors)
- [Matching and normalization](#matching)
- [Scoped exceptions](#scoped-exceptions)
- [Custom censorship](#custom-censorship)
- [Bounded evasion](#bounded-evasion)
- [Bounded fuzzy matching](#bounded-fuzzy-matching)

## Constructor options

```ts
import { Badwords } from 'indonesian-badwords';

const checker = new Badwords({ mode: 'word' });
checker.flag('dasar g0bl0k!'); // => true
```

`new Badwords(options?)` accepts a `BadwordsOptions` object:

| Option | Default | Meaning |
| --- | --- | --- |
| `dictionary` | `dictionary` export | Readonly array of terms to match: strings, or [entry objects](#per-entry-rules) with their own matching options. An empty array detects nothing. |
| `allowPhrases` | `defaultAllowPhrases` for the default list, otherwise no exceptions | Readonly string array of literal phrases whose contained matches are exempt; `[]` disables the built-in guards. See [scoped exceptions](#scoped-exceptions) and [built-in guards](guides/exceptions.md#built-in-guards). |
| `mode` | `'word'` | `'word'` checks whole words; `'substring'` also checks fragments. |
| `normalization` | `'standard'` | Unicode normalization and substitutions. `'none'` keeps exact spelling and case. |
| `ignoreRepeatedLetters` | `false` | Collapse repeated letters in dictionary keys and input. Incompatible with bounded evasion. |
| `maxMatches` | `10_000` | Maximum accepted occurrences for `find` and `analyze`; positive safe integer or `Infinity`. |
| `onMaxMatches` | `'throw'` | What `find` and `analyze` do past `maxMatches`: `'throw'` a `RangeError`, or `'truncate'` and report `truncated`. Also applies to `censor()` callbacks' `context.occurrences()`. See [match limits](#match-limits-and-truncation). |
| `evasion` | Disabled | Policy created by the optional [`boundedEvasion`](#bounded-evasion) helper. |
| `fuzzy` | Disabled | Policy created by the optional [`boundedFuzzy`](#bounded-fuzzy-matching) helper. |

Compile a checker once and reuse it across messages. Optional policies have
their own finite work limits, independent of `maxMatches`.

## Methods

`text` is a string. `options` is an optional `CheckOptions` object containing
per-call `ignoreRanges`; `filter`, `find` and `analyze` accept extensions of it
(`FilterOptions`, `FindOptions`, `AnalyzeOptions`) described below.
`replacement` is a string or synchronous callback.

| Method | Returns | Behavior |
| --- | --- | --- |
| `flag(text, options?)` | `boolean` | Whether any accepted occurrence exists; stops at the first match. |
| `find(text, options?)` | `FindResult` | Every accepted occurrence, including overlaps. A `MatchedLocation[]`; see [match limits](#match-limits-and-truncation). |
| `badwords(text, options?)` | `string[]` | Unique matching dictionary terms, in dictionary insertion order. |
| `censor(text, replacement?, options?)` | `string` | Replace matching spans; default replacement is `'***'`. |
| `filter(text, options?)` | `string` | Remove matching spans, collapse whitespace, and trim. `options.preserveLineBreaks` keeps [line breaks](#filter-and-line-breaks). |
| `analyze(text, options?)` | `AnalysisReport` | Original text, censorship (`options.replacement`), counts, unique terms, and locations. An `AnalysisResult` plus an optional `truncated`. |
| `addWords(words)` | `void` | Add a string, an entry object or a readonly array of them to this checker. Enforces every limit now; [builds the matcher on the next scan](#dictionary-updates). |
| `removeWords(words)` | `void` | Remove a string or readonly string array from this checker. Enforces every limit now; [builds the matcher on the next scan](#dictionary-updates). |
| `dict` | `string[]` | A normalized dictionary snapshot (words only, in insertion order); changing the array does not change the checker. |
| `entries` | `readonly DictionaryEntry[]` | A frozen snapshot of every word with the [rules](#per-entry-rules) that differ from the checker's options. |

All methods above are also named exports except the `dict` property. Named
functions and the default export use the same instance. The module-level
`addWords` and `removeWords` are deprecated (see below). See
[instance ownership](#instances-and-dictionaries) before changing its dictionary.

## Per-entry rules

A dictionary item is a string, or a `DictionaryEntry` that overrides the checker's
matching options for one word. A field left out inherits the checker option.

| Field | Meaning |
| --- | --- |
| `word` | The term, required. Normalized like a string item. |
| `mode` | `'word'` or `'substring'` for this word only. |
| `evasion` | A `boundedEvasion()` policy for this word, or `false` to never apply the checker's evasion to it. |
| `fuzzy` | A `boundedFuzzy()` policy for this word, or `false` to never apply the checker's fuzzy matching to it. |
| `ignoreRepeatedLetters` | Collapse repeated letters for this word. Cannot be combined with an evasion policy, as at checker level. |

```ts
import { Badwords } from 'indonesian-badwords';

const checker = new Badwords();
checker.addWords({ word: 'kontol', mode: 'substring' }); // replaces the default rule of 'kontol'
checker.flag('kontolnya'); // => true
checker.flag('Pantai'); // => false
```

Words that share a rule share one matcher (a "lane"); a checker without any
override has exactly one lane and behaves as in 2.7.0. Results of all lanes are
merged: occurrences in source order with dictionary insertion order breaking ties,
one shared `allowPhrases`/`ignoreRanges` decision per occurrence, one `maxMatches`
limit over the merged total (`'throw'` or `'truncate'`), and one merged censor span
per overlapping group (`context.words` and `context.occurrences()` cover every lane).
`via` stays accurate: a word with `fuzzy: false` never reports `kind: 'fuzzy'`, and a
word with `evasion: false` never reports `kind: 'evasion'`.

Rules and limits:

- Entries accept only the fields above; an unknown key, a wrong type or a policy not
  created by `boundedEvasion()`/`boundedFuzzy()` throws a `TypeError`.
- At most 16 distinct rules (the checker's own included) may be in use at once;
  policy objects count by identity, so build a policy once and share it. More throws a `RangeError`.
- A word has one rule. Listing the same word twice with different rules in one array
  throws a `TypeError`; `addWords` of an existing word with an explicit, different
  rule replaces its rule, and `addWords('word')` or an entry without options keeps it.
  `removeWords(word)` removes the word from whichever lane holds it.
- Each lane enforces its own policy limits (`maxInputLength`, `maxDictionaryLength`,
  `maxCompileStates`, step budgets) with the same typed errors; step budgets apply per
  lane per call, so a call with several evasion or fuzzy lanes can do up to that many steps in each.
- `checker.entries` lists every word, with only the fields that differ from the
  checker's options; `new Badwords({ ...options, dictionary: checker.entries })`
  rebuilds an equivalent checker, and `addWords(checker.entries)` restores rules on another one.
  `entries` is a copied list, so a checker built from it gets no built-in guards: pass
  `allowPhrases: defaultAllowPhrases` too when the original was a default checker.
  `dict` stays a plain `string[]`.

## Instances and dictionaries

ESM and CommonJS share the same class, functions, and default instance within one
installed copy. Changing the default instance also changes the behavior of the
named functions. Use `new Badwords()` for an independent checker.

The module-level `addWords` and `removeWords` are **deprecated**: they mutate a
process-wide checker, so one dependency can change another's results. Create an
isolated checker instead (`new Badwords()` keeps the default list; pass
`dictionary` to replace it) and call its own `addWords`. The deprecated functions
keep working, with no warning, throughout 2.x. The default export is the same
shared instance, so `import badwords from 'indonesian-badwords'; badwords.addWords(...)`
mutates it just as the module-level function does, but TypeScript and editors
show no deprecation hint for it.

The package exports three frozen lists:

| Export | Contents |
| --- | --- |
| `dictionary` | 222 default profanity terms and spelling variants. |
| `contextualDictionary` | 107 additional terms with common literal uses. |
| `expandedDictionary` | Both lists, 329 entries in total. |

Contextual terms include `anjing`, `babi`, `asu`, `monyet`, `buta`, and `homo`.
The expanded list flags these words in ordinary sentences too. Names and unrelated
slang such as `Riyad`, `item`, `suhu`, and `sepuh` are absent from both lists.

The optional [`indonesian-badwords/metadata` entry point](metadata.md) adds
reviewed profiles and selection by lexical category, documented abusive-use
region, and editorial severity, and `classify()` to attach categories, severity,
regions, and a register-intensity score to matches. `entriesFor()` and `entriesFrom()` turn a
selection or any word list into dictionary entries that share one per-entry rule.
`indonesian-badwords/catalog` provides source
claims and policy explanations. Both are separate from the root runtime; they
do not change the three existing lists.

Use the default checker for conservative matching, or opt in to the expanded
list when your application also needs words with common literal uses:

```ts
import { Badwords, expandedDictionary } from 'indonesian-badwords';

const conservative = new Badwords();
const expanded = new Badwords({ dictionary: expandedDictionary });
conservative.flag('anjing peliharaan'); // => false
expanded.flag('anjing peliharaan'); // => true
```

You can also supply your own list:

```ts
import { Badwords } from 'indonesian-badwords';

const custom = new Badwords({ dictionary: ['customterm'] });
custom.addWords(['anotherterm']);
custom.removeWords('customterm');
const snapshot = custom.dict; // a copy; changing it does not mutate the checker
```

Entries are trimmed, normalized using the configured settings, and deduplicated.
Blank entries are ignored. Invalid types throw `TypeError` before any mutation.
`addWords` and `removeWords` are also named exports that change the shared default.

## Upgrading to 2.8

2.8.0 is a minor release with one intentional behavior change: the default list
changed. Types and call signatures are unchanged; `via` only gains `folds` when you
opt in to `leetspeak` in an evasion policy.

- Removed from `dictionary` and `expandedDictionary`: `bodo`, `kemplu`, `gebleh`,
  `tolir`, `tiembokne`. Removed from `expandedDictionary` only: `cibrit`, `mukil`,
  `bengek`, `benges`, `buntal`, `cepu`, `cilaka`, `jambret`, `mewek`, `nggateli`.
- Guarded in the default checker (not flagged inside the listed phrase, flagged
  everywhere else): `tai` (`tai chi`), `coli` (`e. coli`, `escherichia coli`), `ewe`
  (`cull ewe`), `idiot` (`idiot savant`), `sontoloyo` (`tari sontoloyo`), `cibay`
  (`bala-bala dan cibay`) and `bodoh` (`bodoh amat`).

To keep the 2.7.0 behavior for a term, restore it or switch the guards off:

```ts
import { Badwords } from 'indonesian-badwords';

const checker = new Badwords({ allowPhrases: [] }); // no guards, as in 2.7.0
checker.addWords(['bodo', 'kemplu']); // restore removed terms
checker.flag('latihan tai chi'); // => true
checker.flag('dasar bodo'); // => true
```

See [dictionaries](guides/dictionaries.md#guards-and-removed-terms) and
[allow phrases](guides/exceptions.md#built-in-guards) for the details, including why a
copied list gets no guards.

## Presets

`indonesian-badwords/presets` returns named, documented policies; the
[presets guide](guides/presets.md) has the settings of each.

| Export | Description |
| --- | --- |
| `createChecker(name, options?)` | A new isolated `Badwords` for `'conservative'`, `'reviewed'`, `'expanded'`, `'chat'`, `'child-safe'` or `'strict'`. `options` accepts only `maxMatches` and `onMaxMatches`. An unknown name or option throws a `TypeError`. |
| `presetNames` | The frozen list of names, in the order above. |
| `describePreset(name)` | The frozen settings of a preset: dictionary selection, normalization, `evasion` and `fuzzy` settings or `null`, `allowPhrases`, budgets, `classifyGate`, the frozen `entries` and ready-to-spread `options`. The same object on every call. |
| `commonFalsePositives` | The frozen guard-phrase array of the default checker (the same array, not a copy). |
| `PresetName`, `PresetDescription`, `PresetCheckerOptions` | Types. A name that is not a `PresetName` is a type error. |

```ts
import { createChecker, describePreset } from 'indonesian-badwords/presets';

const checker = createChecker('chat', { maxMatches: 50, onMaxMatches: 'truncate' });
checker.censor('dasar g-o-b-l-o-k'); // => 'dasar ***'
checker.addWords('sompret'); // this checker only
describePreset('chat').dictionary.words; // => 265
```

Every call builds a new checker from fresh options; the resolved entry lists are
computed once per process, frozen, and shared, so one checker's `addWords()` never
changes another checker, the root default instance or a later call. Tune a
returned checker with `addWords` and `removeWords`, or build your own from
`describePreset(name).options`. A preset changes only in a minor release (see
[policy evolution](guides/presets.md#semver-and-policy-evolution)).

## Classifying matches

`classify(input)` is exported from the optional `indonesian-badwords/metadata`
entry point, so the root import does not grow.

```text
classify<T extends { word: string }>(
    input: readonly T[] | { locations: readonly T[] },
): ClassificationResult<T>
```

`input` is the array from `find()` or the whole result of `analyze()`. It throws
`TypeError` for other input, for a location without a string `word`, and for holes
in a sparse array.

| Result field | Value |
| --- | --- |
| `occurrences` | Each input location, fields passed through, plus `classified`, `variantIds`, `senseIds`, `categories`, `severity`, `regionIds`, and `profiles`. Custom words are `classified: false`. |
| `summary` | `categories`, `maxSeverity`, `bySeverity`, `byCategory`, `classified`, `unclassified`, and `unrated`. |
| `score` | Integer 0-100 editorial register intensity, `0` with no occurrences, `null` when none has a severity. |
| `level` | `none`, `mild`, `moderate`, `strong`, `extreme`, or `unrated`. |

The score measures the register intensity of matched words. It is not a toxicity
probability and infers no intent. The formula, score bands, and how to gate on
`level` and `summary.unrated` are in the [metadata guide](metadata.md#classify-matches).

## Evaluating a checker

`evaluate()` and `compare()` come from the optional `indonesian-badwords/evaluate`
entry point, which has no runtime dependencies and does not load the root import
or the catalog. The [evaluation guide](guides/evaluation.md) walks through a
tuning loop.

```text
evaluate(
    checker: { find(text, options?): { word, index, end, via? }[] },
    cases: readonly EvaluateCase[],
    options?: { classify?: typeof classify; top?: number },
): EvaluateResult

compare(before: EvaluateResult, after: EvaluateResult): EvaluateComparison
```

A `checker` is a `Badwords` instance or any object with a compatible `find()`.
The options are `classify` (the function from `indonesian-badwords/metadata`) and
`top` (a non-negative integer or `Infinity`, default 10).

| Case field | Value |
| --- | --- |
| `id` | Optional unique string; defaults to `case-N` by 1-based position. |
| `text` | The string to check. |
| `expected` | `boolean` (should it be flagged), `string[]` (exact set of reported dictionary words), or `{ index, end }[]` (exact set of source spans). An empty array means nothing should match and counts at both the word level and the span level. |
| `ignoreRanges` | Optional ranges passed to `find()`; must satisfy `0 <= index <= end <= text.length`. |

Expected words are the `word` that `find()` reports: the dictionary key after the
checker's `normalization`, not the matched text. `GOBLOK` and fullwidth `Ｇｏｂｌｏｋ`
both report `goblok`, so label `['goblok']`; `['GOBLOK']` never matches. When you label
raw text, use spans or a boolean instead.

Malformed cases throw `TypeError` before the checker runs: duplicate ids, a
non-string `text`, an `expected` of the wrong type, sparse arrays, duplicate or empty
words, duplicate, empty, out-of-range or surrogate-splitting spans, `ignoreRanges`
outside the text, and bad options. Errors raised by `find()` during the run propagate
unchanged (for example the `RangeError` for an `ignoreRanges` bound inside a grapheme),
and a checker whose `find()` returns a malformed or out-of-range location throws
`TypeError` naming the case.

Matches on identical or overlapping spans form one **detection**: `find()` with fuzzy
matching can report `goblik`, `goblo` and `goblok` on the same 6-12 span. A detection is a
true positive when its case expects a flag, or when any of its words (words mode) or
spans (spans mode) is expected; otherwise it is a false positive. Each detection is
counted once in `byVia`, under its strongest kind in the order `exact`, `normalized`,
`leetspeak`, `evasion`, `fuzzy`, and once in `byCategory` and `bySeverity` by the word
that carries that kind. At the word level, `tp` is the expected words that were reported,
`fn` the expected words reported nowhere, and `fp` the unique words on detections with no
expected member. Spans work the same way with unique spans. Spans that only touch (one ends
where the next begins) are separate detections. `failures[].matches` keeps every match.

| Result field | Value |
| --- | --- |
| `schemaVersion`, `total`, `correct` | `1`, the number of cases, and how many were correct. |
| `counts` | Case-level `{ tp, fp, fn, tn }`: flagged versus expected to be flagged. |
| `precision`, `recall`, `falsePositiveRate` | `{ count, n, value, low, high }`: `TP/(TP+FP)`, `TP/(TP+FN)`, and `FP/(FP+TN)`, with a 95% Wilson interval (z = 1.96) rounded to six decimals. `value`, `low` and `high` are `null` when `n` is 0. |
| `words`, `spans` | `{ cases, tp, fp, fn, precision, recall }` over the cases whose `expected` is a word list or a span list. |
| `byVia` | `{ truePositives, falsePositives }` per detection, per `via.kind` (`exact`, `normalized`, `leetspeak`, `evasion` and `fuzzy` are always present; `unknown` appears when the checker gives no `via`). |
| `byCategory`, `bySeverity` | The same counts per category and per severity (`1`-`4`, `unrated`, `unclassified`); `null` unless `options.classify` is given. |
| `topFalsePositiveWords` | `{ word, cases }[]`: words on false-positive detections, each counted once per case, by cases descending then word ascending (code-unit order), at most `top` (default 10). |
| `cases` | `{ id, expected, outcome, correct, words }` for every case, in input order. |
| `failures` | The incorrect cases, in input order, with `text` and `matches` as `{ word, index, end, match, via }`. |

The case outcome is `tp` when something was flagged
and a flag was expected, even if the words are wrong; `correct` is the exact check.

`compare()` returns `{ schemaVersion, delta, fixed, broken, shifted, added, removed }`.
Each change is `{ id, before: { outcome, words }, after: { outcome, words } }`; every
list is sorted by id (code-unit order). `shifted` lists cases wrong in both results with a
different outcome or a different set of reported words (order is ignored). `delta` is
after minus before over only the ids present in both results; `added` and `removed`
list the other ids. Cases are identified by id alone, so text edited under the same id
shows up as a change. It throws `TypeError` for values that are not `evaluate()`
results, for duplicate ids in a result, and when a shared id has a different `expected`.

## Results and errors

`find(text)` returns all occurrences. `analyze(text)` returns:

| Field | Meaning |
| --- | --- |
| `text` | Original input. |
| `words` | Number of nonempty whitespace-separated tokens. |
| `censored` | Input with matched spans replaced by `***`, or by `options.replacement`. Always covers every match, even when `locations` is truncated. |
| `badwords` | Unique matching terms, in dictionary insertion order. |
| `count` | Number of unique matching terms. |
| `occurrenceCount` | Number of occurrences. |
| `locations` | All occurrences as `{ word, index, end, match, via }`. |
| `truncated` | Present, as `true`, only when `onMaxMatches: 'truncate'` dropped occurrences. Absent otherwise, so untruncated results are unchanged. |

Locations are sorted by source index, then dictionary insertion order. `index`
and exclusive `end` are JavaScript UTF-16 offsets. `match` equals
`text.slice(index, end)`, including any invisible characters inside the span.

### How an occurrence matched

`via` is plain data that says how that occurrence reached its word, so the
application can decide what to do with it. The library reports; it does not
infer intent.

| `via` | Meaning |
| --- | --- |
| `{ kind: 'exact' }` | `match` equals the dictionary word. |
| `{ kind: 'normalized' }` | Only case, width, compatibility or invisible-character normalization differs. |
| `{ kind: 'leetspeak', folds }` | Digits or symbols were folded into letters; `folds` counts them. |
| `{ kind: 'evasion', transforms }` | Bounded evasion applied; `transforms` is `{ separators, repetitions, confusables }` counts, plus `folds` when the policy enables `leetspeak`. `ignoreRepeatedLetters` reports `repetitions`. |
| `{ kind: 'fuzzy', edits, model, transforms? }` | `edits` edits under `'levenshtein'` or `'osa'`; `transforms` appears when evasion was also used. |

When several paths reach the same word and span, the most literal wins:
`exact`, `normalized`, `leetspeak`, `evasion`, then `fuzzy`, and within the last
two the fewest edits and transforms. Leetspeak combined with repeated-letter
folding reports `leetspeak`. `find` and `analyze` always agree. `flag`,
`badwords`, `censor` with a string and `filter` never compute `via`.

With `ignoreRepeatedLetters`, `repetitions` counts the repeated letters actually
collapsed in the source. It is `0` when the dictionary word itself has doubled
letters that the source lacks (`kabulama` for `kabbulamma`). The same text can
report different kinds under `ignoreRepeatedLetters` and under a bounded evasion
policy: `g0ooblok` is `leetspeak` for the former and `evasion` for the latter.

`find` and `analyze` return `MatchedLocation`, a `BadwordLocation` plus `via`;
`BadwordLocation` itself is unchanged. The context passed to a censor callback
has a non-enumerable `occurrences()` method (type `DetailedCensorContext`)
returning the `MatchedLocation`s inside that merged span, as `find` reports them.
Call it as `context.occurrences()`. It scans once per `censor` call, only when first used,
applies the same `allowPhrases` and `ignoreRanges`, follows the checker's
[overflow mode](#match-limits-and-truncation) (past `maxMatches` it throws the same
`RangeError` as `find`, or with `onMaxMatches: 'truncate'` lists only the kept
occurrences and may carry `truncated`), and throws `TypeError` if the dictionary
changed during the call. The context's enumerable fields, spreads and equality checks are
unchanged. See
[act on how a word matched](guides/chat-moderation.md#act-on-how-a-word-matched).

Results include overlapping occurrences. Censorship replaces overlapping spans
once and adjacent matches separately. Replacement strings are literal.
`filter` removes matches, collapses whitespace, and trims the result.

### Analyze replacement

`analyze(text, { replacement })` builds `censored` with the same replacement as
`censor()`: a literal string or a callback, including strategies such as `mask()`
and callbacks that call `context.occurrences()`. `undefined` keeps `'***'`.

```ts
import { Badwords } from 'indonesian-badwords';

const checker = new Badwords({ dictionary: ['goblok', 'kontol'] });
const text = 'dasar goblok dan kontol';
checker.analyze(text).censored; // => 'dasar *** dan ***'
checker.analyze(text, { replacement: '[sensor]' }).censored; // => 'dasar [sensor] dan [sensor]'
checker.analyze(text, { replacement: ({ words }) => `<${words[0]}>` }).censored; // => 'dasar <goblok> dan <kontol>'
```

A callback replacement runs the same pass as `censor(text, callback, options)`, so
the string equals what `censor()` returns, at the cost of one extra scan.

### Filter and line breaks

`filter` collapses every whitespace run into one space, so line breaks vanish.
`filter(text, { preserveLineBreaks: true })` keeps them:

- A whitespace run that contains line breaks (LF, CR, CRLF, U+2028 or U+2029)
  becomes exactly those breaks, verbatim. `\r\n` stays one unit, and mixed
  endings are not normalized.
- Blank lines are kept: three consecutive `\n` stay three.
- Spaces, tabs and other whitespace around a break, including trailing whitespace
  on a line and indentation, are dropped.
- A run without a line break (also vertical tab and form feed) still becomes one
  space, and the whole result is still trimmed, line breaks at either end included.
- A removed word on a line of its own leaves an empty line.

```ts
import { Badwords } from 'indonesian-badwords';

const checker = new Badwords({ dictionary: ['goblok'] });
const text = 'baris  satu   \r\n\r\n  goblok\n  baris   tiga';
checker.filter(text); // => 'baris satu baris tiga'
checker.filter(text, { preserveLineBreaks: true }); // => 'baris satu\r\n\r\n\nbaris tiga'
```

### Match limits and truncation

By default `find` and `analyze` throw a `RangeError` when accepted occurrences
exceed `maxMatches`, so a caller that does not catch it can crash on hostile
input. `onMaxMatches: 'truncate'` returns a bounded, usable result instead:

- It keeps the **first `maxMatches` occurrences in source order** (start offset,
  then dictionary order, then end offset): exactly the prefix of the unlimited
  result, even though scanners find occurrences in a different order. A result of
  exactly `maxMatches` occurrences is not truncated.
- It is a constructor option (the checker's policy) and a per-call option on
  `find` and `analyze` that overrides it either way. `maxMatches: Infinity` never
  truncates.
- `find` returns the usual array with a non-enumerable `truncated` property that
  is `true` only when occurrences were dropped. Deep equality, `JSON.stringify`
  and spreading ignore it, and `slice` or `map` copies do not carry it, so read it
  from the returned array: `const found = checker.find(text); if (found.truncated) ...`.
- `analyze` adds `truncated: true` to the result only when truncated.
  `censored` still covers every match, so truncation never leaks text. `locations`,
  `occurrenceCount`, `badwords` and `count` describe the kept occurrences only;
  `words` counts the whole text.
- `classify()` accepts truncated `find()` output and `analyze()` results and
  classifies only what they contain; check `truncated` first if a partial answer
  is not acceptable.
- `flag`, `badwords`, `censor` and `filter` are not capped. A `censor()` callback's
  `context.occurrences()` follows the checker's mode, so a constructor
  `onMaxMatches: 'truncate'` also affects `censor()` callbacks: it returns only the
  kept occurrences instead of throwing. For `analyze()` callbacks, the call's own
  `onMaxMatches` decides.
- When `occurrences()` truncates and the span reaches the last kept occurrence or
  beyond, so a dropped occurrence could lie inside it, the frozen array carries a
  non-enumerable `truncated: true` (read it as `context.occurrences().truncated`),
  like `find()`. An empty list without the flag really is empty. Spans that end before
  the last kept occurrence starts are complete and unmarked. Check the flag before
  treating a short or empty list as clean, for example
  `occurrences().length || occurrences().truncated`.
- Truncation does not scan the whole input when it can prove it need not: the
  general matcher and the native word pattern stop once no later occurrence can
  be among the first `maxMatches` (about 5 to 35 ms instead of 300 ms for 1 MB of
  `a` against `a` to `aaaaa` in substring mode). `analyze()` without a callback still
  scans on, because `censored` covers every match. The evasion, fuzzy and Unicode-view
  scanners have no safe bound on where later occurrences start, so they scan the
  whole input; at most twice `maxMatches` occurrences are buffered.

```ts
import { Badwords } from 'indonesian-badwords';

const checker = new Badwords({ dictionary: ['goblok'], maxMatches: 2, onMaxMatches: 'truncate' });
const found = checker.find('goblok goblok goblok');
found.length; // => 2
found.truncated; // => true
checker.analyze('goblok goblok goblok').censored; // => '*** *** ***'
```

### Dictionary updates

`addWords` and `removeWords` enforce every limit when you call them, exactly as
they did before 2.7: a wrong type, a list that exceeds a policy's
`maxDictionaryLength`, or a dictionary that no longer fits a compile budget
(`maxCompileStates`, `maxIndexPostings`, `maxStateCells`) throws the usual typed
error from that call. A failed call changes nothing: the dictionary keeps every
earlier update, including pending removals. `dict` reflects every update at once.

With `evasion` or `fuzzy`, only building the matcher is deferred to the next
scan, so loading many words one call at a time costs one build instead of one per
call (300 single-word calls with a fuzzy policy: a few milliseconds of checks instead of
about 300 ms of compiles). The deferred build cannot fail on a budget, because
the same budgets were already checked, call by call, on the exact quantities the
compiler counts. Without those policies the matcher was already built lazily.

Empty strings return no matches, zero counts, and unchanged text. Non-string
inputs and invalid options throw `TypeError`.

`find` and `analyze` throw `RangeError` beyond 10,000 occurrences by default.
`maxMatches` accepts a positive safe integer or `Infinity`. `flag` stops at the
first match; `badwords`, `censor`, and `filter` aggregate results without keeping
every occurrence in memory. These four methods have no occurrence cap. Optional
evasion and fuzzy work limits still apply to every method.

Types exported from the package root include `BadwordsOptions`, `MatchMode`,
`Normalization`, `BadwordLocation`, `MatchedLocation`, `MatchVia`, `EvasionTransforms`,
`AnalysisResult`, `CensorContext`, `DetailedCensorContext`, `CensorCallback`, `CensorReplacement`, `CheckOptions`, `IgnoreRange`, and the
dictionary word types. `indonesian-badwords/censor` also exports the censorship
types, `KeepOptions`, `MaskOptions`, and `GrawlixOptions`.

## Matching

Every text method uses the same settings. Whole-word matching is the default:

```ts
import { Badwords } from 'indonesian-badwords';

const checker = new Badwords();
checker.flag('kontol'); // => true
checker.flag('kontolnya');    // false: no automatic stemming
checker.flag('intelektual'); // => false
```

The list includes specific inflections such as `kontolmu`, `gobloknya`, and
`ngentotin`. The checker does not apply general stemming or translation, or infer
intent from context.

Substring mode catches joined words ([issue #3](https://github.com/drizki/indonesian-badwords/issues/3)).
It also matches fragments in ordinary words:

```ts
import { Badwords, expandedDictionary } from 'indonesian-badwords';

const joined = new Badwords({ dictionary: expandedDictionary, mode: 'substring' });
joined.censor('kamuasu'); // => 'kamu***'
joined.censor('asusila'); // => '***sila'
```

### Normalization

Standard normalization applies Unicode NFKC, lowercase, and internal character
substitutions. It removes default-ignorable characters for matching, including
the zero-width space in `kon\u200btol`, while preserving the original text and offsets.

Word boundaries use normalized Unicode letters, numbers, and combining marks.
That keeps `a$u$ila` as one word instead of matching its `asu` fragment.

| Input | Standard behavior |
| --- | --- |
| `g0bl0k`, `b@col` | Recognizes the disguised word. |
| `741`, `8@81` | Keeps numeric-only runs literal; substitutions require a real letter. |
| `pukima!` | Replaces the word and keeps `!`. |
| `b4b\|` | Does not treat the final symbol as a letter. |
| `goblok!tolol` | Matches both words and keeps the separator. |
| `anj!ng` | Can treat the internal `!` as `i`. |
| `cuk!ma` | Prefers the complete `cukima` match over a shorter `cuk` prefix. |

Removing invisible separators can join words. Ordinary spaces and inserted
periods remain separators. Accents and combining marks are preserved.

Exact spelling and repeated-letter matching are separate options:

```ts
import { Badwords } from 'indonesian-badwords';

const literal = new Badwords({ dictionary: ['Kontol'], normalization: 'none' });
literal.flag('kontol'); // false: exact, case-sensitive spelling

const stretched = new Badwords({ ignoreRepeatedLetters: true });
stretched.censor('gooooblokk!'); // => '***!'
```

Repeated-letter matching is off by default. When enabled, it collapses repeated
letters in both lookup keys and input, keeping the complete source span. This can
make distinct spellings match the same word.

## Scoped exceptions

See the [scoped exceptions guide](guides/exceptions.md) for complete examples and contracts.

## Custom censorship

See the [custom censorship guide](guides/censoring.md) for complete examples and contracts.

### Grapheme-safe strategies

See [mask and grawlix](guides/censoring.md#grapheme-safe-strategies).

## Bounded evasion

See the [bounded evasion guide](guides/evasion.md) for complete examples and contracts.

### Resource limits

See [evasion limits](guides/evasion.md#resource-limits).

## Bounded fuzzy matching

See the [bounded fuzzy matching guide](guides/fuzzy-matching.md) for complete examples and contracts.

### Combining fuzzy matching and evasion

See [policy composition](guides/fuzzy-matching.md#combining-fuzzy-matching-and-evasion).

### Fuzzy resource limits

See [fuzzy limits](guides/fuzzy-matching.md#fuzzy-resource-limits).
