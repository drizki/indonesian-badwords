# Named presets

[Documentation](../README.md) · [Dictionaries](dictionaries.md) · [Evasion](evasion.md) · [Fuzzy matching](fuzzy-matching.md) · [Metadata reference](../metadata.md)

A preset is a named, documented combination of dictionary selection,
normalization, evasion and fuzzy settings, exceptions and resource budgets, so you
do not assemble it from the recipes yourself. It lives in the optional
`indonesian-badwords/presets` subpath; the root import does not grow.

```ts
import { createChecker } from 'indonesian-badwords/presets';

const checker = createChecker('reviewed');
checker.flag('dasar goblok'); // => true
checker.censor('dasar goblok kamu'); // => 'dasar *** kamu'
checker.flag('belajar tai chi pagi ini'); // => false
```

A preset is a starting point for a policy decision, not the decision. Each one
trades false positives against recall differently, and no preset is "more correct"
than another: the right one depends on your audience, on how an error is handled,
and on what a human reviews. The numbers below come from one small corpus; read the
[corpus caveats](../accuracy.md) before relying on them.

## What you need, and what remains hard after the recipes

The recipes in the other guides cover each need. These are the frictions that
remain when you assemble them yourself.

| You need | The recipe | What stays hard |
| --- | --- | --- |
| A sane starting list, without words that are ordinary language | [`reviewedDictionary`](../metadata.md) with `new Badwords({ dictionary })` | You still decide on guards, normalization and the cap, and a guard list has to be kept up to date by you. |
| Phrases such as `tai chi` or `e. coli` not flagged | `allowPhrases` | You must find and maintain the phrases; [`commonFalsePositives`](#the-guard-phrases) is the shared list. |
| Spaced, stretched or look-alike spellings | `boundedEvasion()` | Eight options, each with a false-positive cost and a resource budget to choose and keep in step across services. |
| Typos and swaps | `boundedFuzzy()` | Short words match everyday words (`sampai` is one edit from `sampah`) and the cost grows with the dictionary. |
| The same behavior in the API, the worker and the browser | Copy the recipe | The copies drift. A name is one thing to review and to test. |
| Tell whether a change in your policy made things better | `evaluate()` on your own examples | You need a fixed definition of the policy to compare. A preset is that definition, and it changes only in a minor release with a changelog notice. |

### Recipe-only or a named policy

| | Recipe only | Named preset |
| --- | --- | --- |
| Setup | You pick every option | `createChecker('chat')` |
| What a reviewer reads | Your option object | One name and [its section here](#the-presets) |
| Change over time | When you edit it | Only in a minor release, with a [changelog notice](#semver-and-policy-evolution) |
| Fine control | Everything | The returned checker is a normal `Badwords`: [override one word or one category at a time](#override-one-word-or-one-category) |
| Cost | What you configure | Resolved once per process; each call builds a new checker, see [Cost](#cost) |

Use a recipe when you need a setting no preset has. Start from a preset, and tune
it, when you do not.

## Choose a preset

| Preset | Dictionary | Evasion | Fuzzy | In one line |
| --- | --- | --- | --- | --- |
| [`conservative`](#conservative) | reviewed core, severity 2 and above | no | no | Fewest words, whole words only |
| [`reviewed`](#reviewed) | reviewed core | no | no | The suggested starting point |
| [`expanded`](#expanded) | reviewed core and contextual | no | no | More words, more literal-use matches |
| [`chat`](#chat) | reviewed core and contextual | separators, repeats, look-alikes | no | Disguised spellings in messages |
| [`child-safe`](#child-safe) | reviewed core and contextual | as `chat` | OSA, 1 edit | More recall; gate with `classify()` |
| [`strict`](#strict) | reviewed core and contextual | as `chat`, plus leetspeak across separators | OSA, 1 edit | The widest net |

Every preset uses standard normalization, whole-word matching (except the four
substring words noted under `child-safe`), the shared guard phrases, and
`maxMatches: 10000` that throws a `RangeError` past the limit. `createChecker`
accepts only `{ maxMatches, onMaxMatches }` as a second argument; anything else
throws a `TypeError`, as does an unknown name.

## The presets

Each section starts with the preset's false-positive rate on the evaluation corpus.
Those figures are produced by the corpus run (`node scripts/evaluate-corpus.mjs`)
and inserted between the markers; until then the marker says so.

### `conservative`

<!-- presets-accuracy:conservative:begin -->
> **False-positive rate on the corpus:** pending the corpus run. It will state the rate, `n` (benign cases scored), the 95% Wilson interval, the recall against the default list and the flag cases this preset gives up.
<!-- presets-accuracy:conservative:end -->

| Setting | Value |
| --- | --- |
| Dictionary | `selectDictionary({ profiles: ['reviewed-core'], minSeverity: 2 })` without `nggatheli`: 144 words. Words with no severity are excluded. |
| Normalization | `standard` |
| Matching | Whole words |
| Evasion, fuzzy | None |
| Exceptions | `commonFalsePositives` as `allowPhrases` |
| Budgets | `maxMatches` 10,000, `onMaxMatches: 'throw'` |

Every word is also in the default list (a test checks it) and the preset adds no
evasion, so it matches nothing the default list's words would not. `nggatheli` is in
the reviewed core but not in the default list, so it is left out here.

```ts
import { createChecker } from 'indonesian-badwords/presets';

const checker = createChecker('conservative');
checker.censor('Dasar goblok kamu'); // => 'Dasar *** kamu'
checker.flag('Dasar g-o-b-l-o-k kamu'); // => false
checker.flag('Dasar sinting'); // => false
```

### `reviewed`

<!-- presets-accuracy:reviewed:begin -->
> **False-positive rate on the corpus:** pending the corpus run. It will state the rate, `n` (benign cases scored), the 95% Wilson interval, the recall against the default list and the flag cases this preset gives up.
<!-- presets-accuracy:reviewed:end -->

| Setting | Value |
| --- | --- |
| Dictionary | `reviewedDictionary` without `nggatheli`: 171 words |
| Normalization | `standard` |
| Matching | Whole words |
| Evasion, fuzzy | None |
| Exceptions | `commonFalsePositives` as `allowPhrases` |
| Budgets | `maxMatches` 10,000, `onMaxMatches: 'throw'` |

The suggested starting point: every reviewed-core word, the guard phrases, nothing
that widens matching. Like `conservative`, every word is in the default list.
Repeated-letter evasion was measured for this preset and held back: it added two
true positives and no false positive on the development split, but a policy
that must flag nothing the default list does not flag should not widen matching
on evidence it cannot check. Add it yourself if you accept that
([`evasion`](evasion.md)).

```ts
import { createChecker } from 'indonesian-badwords/presets';

const checker = createChecker('reviewed');
checker.censor('Dasar bajingan kamu'); // => 'Dasar *** kamu'
checker.flag('Belajar tai chi dan e. coli'); // => false
checker.flag('Dasar goooblok'); // => false
```

### `expanded`

<!-- presets-accuracy:expanded:begin -->
> **False-positive rate on the corpus:** pending the corpus run. It will state the rate, `n` (benign cases scored), the 95% Wilson interval, the recall against the default list and the flag cases this preset gives up.
<!-- presets-accuracy:expanded:end -->

| Setting | Value |
| --- | --- |
| Dictionary | `reviewedExpandedDictionary`: 265 words, including the contextual words `anjing`, `babi` and `monyet` that are also ordinary nouns |
| Normalization | `standard` |
| Matching | Whole words |
| Evasion, fuzzy | None |
| Exceptions | `commonFalsePositives` as `allowPhrases` |
| Budgets | `maxMatches` 10,000, `onMaxMatches: 'throw'` |

It trades precision for coverage of words that insult in some uses and name an
animal or object in others. It does not claim to be more correct than `reviewed`;
it flags more, including literal uses.

```ts
import { createChecker } from 'indonesian-badwords/presets';

const checker = createChecker('expanded');
checker.flag('Dasar anjing kamu'); // => true
checker.flag('Cull ewe dan idiot savant'); // => false
```

### `chat`

<!-- presets-accuracy:chat:begin -->
> **False-positive rate on the corpus:** pending the corpus run. It will state the rate, `n` (benign cases scored), the 95% Wilson interval, the recall against the default list and the flag cases this preset gives up.
<!-- presets-accuracy:chat:end -->

| Setting | Value |
| --- | --- |
| Dictionary | As `expanded`: 265 words |
| Normalization | `standard` |
| Matching | Whole words |
| Evasion | `minLength: 4`; separators ` `, `.`, `_`, `-` (`maxGap` 1, `maxTotal` 8); repetitions (2 extra per letter, `maxTotal` 8); `latinLookalikes` (`maxTotal` 2) |
| Fuzzy | None |
| Exceptions | `commonFalsePositives` as `allowPhrases` |
| Budgets | `maxMatches` 10,000, `onMaxMatches: 'throw'`; evasion `maxInputLength` 1,000,000 UTF-16 units, 4,096 states, 10,000,000 steps; an `EvasionLimitError` past a limit |

The evasion recipe from the [evasion guide](evasion.md), applied to the expanded
list. Evasion applies to ASCII dictionary keys of four or more letters.
Digits across separators (`g-0-b-l-0-k`) stay literal; that is `strict`.

```ts
import { createChecker } from 'indonesian-badwords/presets';

const checker = createChecker('chat');
checker.censor('Dasar g-o-b-l-o-k kamu'); // => 'Dasar *** kamu'
checker.censor('Dasar goooblok kamu'); // => 'Dasar *** kamu'
checker.flag('Dasar bajingen kamu'); // => false
```

### `child-safe`

<!-- presets-accuracy:child-safe:begin -->
> **False-positive rate on the corpus:** pending the corpus run. It will state the rate, `n` (benign cases scored), the 95% Wilson interval, the recall against the default list and the flag cases this preset gives up.
<!-- presets-accuracy:child-safe:end -->

| Setting | Value |
| --- | --- |
| Dictionary | As `expanded`: 265 words, with per-entry rules below |
| Normalization | `standard` |
| Matching | Whole words; `cuki mai`, `cukimai`, `cukima`, `cukimay` match inside longer text (`mode: 'substring'`), the only severity-4 words, none with a recorded literal use |
| Evasion | As `chat` |
| Fuzzy | OSA, 1 edit, `minLength: 7`; words shorter than seven letters carry `fuzzy: false`, and so do the substring words; limits as the library defaults (1,000,000 units, 4,096 states, 10,000,000 steps, 100,000 candidates) |
| Exceptions | `commonFalsePositives` as `allowPhrases` |
| Budgets | As `chat`; a `FuzzyLimitError` or `EvasionLimitError` past a limit |

A 1-edit fuzzy rule turns short everyday words into matches (`sampai` for
`sampah`, `kontrol` for `kontol`), which is why the shorter words are exempt;
longer words still have neighbours, so expect some false positives and review
them. Gate on `classify()`, below. Cost is high: see [Cost](#cost).

```ts
import { createChecker } from 'indonesian-badwords/presets';

const checker = createChecker('child-safe');
checker.censor('Dasar bajingen kamu'); // => 'Dasar *** kamu'
checker.flag('Dasar goblox'); // => false
checker.censor('Dasar kamucukimaixx'); // => 'Dasar kamu***xx'
```

### `strict`

<!-- presets-accuracy:strict:begin -->
> **False-positive rate on the corpus:** pending the corpus run. It will state the rate, `n` (benign cases scored), the 95% Wilson interval, the recall against the default list and the flag cases this preset gives up.
<!-- presets-accuracy:strict:end -->

| Setting | Value |
| --- | --- |
| Dictionary | As `child-safe` |
| Normalization | `standard` |
| Matching | As `child-safe` |
| Evasion | As `chat`, plus [`leetspeak: { maxTotal: 3 }`](evasion.md#leetspeak-across-separators): digits and `@ $ (` fold across separators |
| Fuzzy | As `child-safe` |
| Exceptions | `commonFalsePositives` as `allowPhrases` |
| Budgets | As `child-safe` |

Adds `g-0-b-l-0-k` and `g-o-b-l-0-k`. Folding across separators has a
false-positive cost on codes, prices and dates; the corpus has cases for those,
and the setting stays inside the three-fold budget. This is the widest net of the
six, not the most accurate one.

```ts
import { createChecker } from 'indonesian-badwords/presets';

const checker = createChecker('strict');
checker.censor('Dasar g-0-b-l-0-k kamu'); // => 'Dasar *** kamu'
checker.flag('Harga 3.000 dan kode 12-34-56'); // => false
```

## Override one word or one category

A preset returns a normal [`Badwords`](../api.md#constructor-options): it is isolated,
so changing it affects nothing else (not another preset checker, not the root
default, not a later `createChecker` call).

One word, with `addWords` and `removeWords`:

```ts
import { createChecker } from 'indonesian-badwords/presets';

const checker = createChecker('chat');
checker.removeWords('sinting');
checker.addWords('sompret');
checker.addWords({ word: 'tai', mode: 'substring' }); // one word with its own rule
checker.flag('dasar sompret'); // => true
checker.flag('dasar sinting'); // => false
checker.flag('Pantai'); // => true
createChecker('chat').flag('dasar sompret'); // => false
createChecker('chat').flag('dasar sinting'); // => true
```

One category, with `entriesFor` from `indonesian-badwords/metadata`, which selects
by the same catalog data as `classify()`:

```ts
import { createChecker } from 'indonesian-badwords/presets';
import { entriesFor, selectDictionary } from 'indonesian-badwords/metadata';

const checker = createChecker('chat');
const profiles = ['reviewed-core', 'reviewed-contextual'] as const;
// Remove a whole category ...
checker.removeWords(selectDictionary({ profiles, categories: ['coarse-exclamation'] }));
// ... or give one category its own rule: whole words only, no evasion.
checker.addWords(entriesFor({ profiles, categories: ['blasphemy'] }, { evasion: false }));
checker.flag('anjay'); // => false
```

Or build your own checker from the frozen settings, which are the preset exactly:

```ts
import { Badwords } from 'indonesian-badwords';
import { describePreset } from 'indonesian-badwords/presets';

const preset = describePreset('reviewed');
const checker = new Badwords({ ...preset.options, maxMatches: 50, dictionary: [...preset.entries, 'sompret'] });
checker.flag('dasar sompret'); // => true
preset.dictionary.words; // => 171
```

`describePreset(name)` returns the same frozen object every time: the dictionary
selection, `normalization`, the `evasion` and `fuzzy` settings (or `null`), the
`allowPhrases`, the budgets, the `classifyGate` text and the ready-to-spread
`options`. Nothing in it can be changed.

### The guard phrases

`commonFalsePositives` is the guard list of the default checker: the same
frozen array, not a copy. Phrases such as `tai chi` or `e. coli` are exempt when an
occurrence lies fully inside one. Guards are literal and do not cover
obfuscated spellings (`t4i chi`), and for words with no verified harmless phrase
(`pecun`, `pelakor`, `koplok`, `pepek`, `heunceut`, `balegug`, `bedegong`) there
is no guard yet.

## Gate `child-safe` and `strict` with `classify()`

A checker finds words; `classify()` from `indonesian-badwords/metadata` says how
strong they are. The two stricter presets are meant to be gated on its `level`:
act on `mild` and above, and send `unrated` and unclassified matches to review.
Neither is clean. `unrated` is a match with no severity, and a custom word you
added is unclassified.

```ts
import { createChecker } from 'indonesian-badwords/presets';
import { classify } from 'indonesian-badwords/metadata';

const checker = createChecker('child-safe');
checker.addWords('gebleg'); // in the catalog, but without a severity

function gate(text: string): 'allow' | 'review' | 'block' {
  const result = classify(checker.analyze(text));
  if (result.level === 'none') return 'allow'; // nothing matched
  if (result.level === 'unrated') return 'review'; // matched, but no severity: never clean
  return 'block'; // mild, moderate, strong or extreme
}

gate('Apa kabar?'); // => 'allow'
gate('dasar goblok'); // => 'block'
gate('dasar gebleg'); // => 'review'
```

A message with a rated word and an unrated one is `block`, because the rated word
decides `level`; read `result.summary.unrated + result.summary.unclassified` when
you also want to know how much the score could not rate. See
[metadata](../metadata.md#the-score) for the bands.

## Cost

Measured with `node scripts/benchmark.mjs` on Node.js 26, one workstation; they
are for orders of magnitude, not a promise. A clean query is 280 characters.

| Preset | Construct | First query | Clean query | Heap kept |
| --- | --- | --- | --- | --- |
| default (for reference) | 0.03 ms | 0.3 ms | 0.5 µs | 0.3 MiB |
| `conservative`, `reviewed`, `expanded` | 0.7 to 0.8 ms | 1.4 to 2.0 ms | 0.6 µs | 0.8 to 0.9 MiB |
| `chat` | 10 ms | 2.7 ms | 4 µs | 1.5 MiB |
| `child-safe`, `strict` | 13 to 14 ms | 7 ms | 0.7 to 0.8 ms (11 ms for 4 KB) | 2.2 MiB; about 150 MiB peak while compiling |

Importing `indonesian-badwords/presets` costs about 6 ms the first time, because it
loads the metadata, evasion and fuzzy modules it reuses. The resolved dictionaries
are computed once per process and cached, frozen; a call builds a new checker from
them, and the construction figures above are paid per call, so create one checker
per policy and reuse it. The fuzzy presets are roughly 200 times slower than
`chat` and 1,000 times slower than the plain presets on clean text; use them where that is acceptable (a moderation queue),
not on a hot path. See [Performance](../performance.md) for the method.

## SemVer and policy evolution

Adding the subpath, and a new preset name, is a minor change. It does not change
any existing behavior: the root exports and the default list are untouched.

A preset is data. Its definition may change **only in a minor release**, with a
CHANGELOG notice, and with the corpus re-evaluated against the previous version
under the [evaluation protocol](../evaluation-protocol.md) (thresholds T1 to T3: no
newly flagged benign case in the holdout, every lost recall case listed and, in
the holdout, approved). Anything that changes what a name flags, such as a
catalog change, a guard phrase or an evasion or fuzzy setting, counts. A patch
release never changes a preset. If you need results to stay fixed across upgrades,
pin the version, or freeze the policy by building it from `describePreset(name)`
and your own copy of its entries.
