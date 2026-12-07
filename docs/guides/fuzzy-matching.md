# Catch typos and letter swaps

[Documentation](../README.md) · [API reference](../api.md)

`indonesian-badwords/fuzzy` exports `boundedFuzzy`, `FuzzyLimitError`, and the
`FuzzyPolicy`, `FuzzyOptions`, and `FuzzyLimit` types. The root exports the policy
type without loading the optional scanner or index.

```ts
import { Badwords } from 'indonesian-badwords';
import { boundedFuzzy } from 'indonesian-badwords/fuzzy';

const checker = new Badwords({
  dictionary: ['goblok'],
  fuzzy: boundedFuzzy({ maxEdits: 1, model: 'osa' })
});
checker.censor('goblox'); // '***' (substitution)
checker.censor('goblk');  // '***' (deletion)
checker.censor('golbok'); // '***' (adjacent transposition)
```

Edits operate on **Unicode scalars after the shared normalization**, directed
from a dictionary key to a candidate. An insertion adds a candidate scalar; a
deletion removes a dictionary scalar; a substitution changes one scalar. Each
costs one. `insertions`, `deletions`, and `substitutions` default to `true` and
can be disabled independently. `model: 'levenshtein'` is the default. `model:
'osa'` also permits a unit-cost adjacent transposition under restricted optimal
string alignment: a substring cannot be edited again after a transposition.
OSA is not unrestricted Damerau-Levenshtein distance. Swaps remain available
when all three ordinary edit families are disabled. With Levenshtein and all
three disabled, only exact spelling is accepted.

`maxEdits` defaults to 1 and accepts integers from 0 through 64. Dictionary keys
must consist only of Unicode letters, numbers and marks, contain at least one
letter, and have 5 to 64 scalars by default. Set `minLength`/`maxLength` to change
those positive, ordered bounds. Other dictionary entries retain exact matching.
Candidate spellings may consist entirely of numbers or marks. Empty source
spans never match. With `ignoreRepeatedLetters: true`, fuzzy eligibility and
edits use the same repeat-folded key as exact matching; distinct dictionary
identities remain distinct even when those keys coincide.

Word mode checks complete lexical runs. Substring mode checks every nonempty
lexical window within the length/edit bounds. All results retain the shared
original UTF-16 offsets, complete grapheme/normalization-expansion boundaries,
and dictionary-aware exclamation behavior. Different edit paths producing the
same dictionary identity and original span are reported once. Distinct spans
are retained, including overlaps. Exceptions apply before occurrence limits
and censorship; callbacks receive unioned coverage and unique contributing
words in dictionary order. Callback execution starts after the scan succeeds.

### Switch fuzzy matching on or off for one word

A checker-level policy applies to every eligible word. A dictionary entry object
can switch it off for one word with `fuzzy: false`, or give that word its own
policy, without touching the rest of the list. Fuzzy matching is also length-based:
a key shorter than `minLength` (5 scalars by default) keeps exact matching, and
`minLength` can be raised to keep fuzzy matching away from short words, where one
edit reaches everyday words.

```ts
import { Badwords } from 'indonesian-badwords';
import { boundedFuzzy } from 'indonesian-badwords/fuzzy';

const checker = new Badwords({
  dictionary: ['goblok', { word: 'bangsat', fuzzy: false }],
  fuzzy: boundedFuzzy({ maxEdits: 1 }),
});
checker.flag('goblox'); // => true
checker.flag('bangsot'); // => false
checker.flag('bangsat'); // => true
```

See [per-entry rules](../api.md#per-entry-rules) for the other fields and the limit on
distinct rules. The `strict` [preset](presets.md) uses this: fuzzy matching with a
`minLength` of 7 and `fuzzy: false` for shorter words.

### Combining fuzzy matching and evasion

Passing both `fuzzy` and `evasion` applies **shared normalization → bounded
evasion transformations → edits**, including paths with no transformation or
no edit. The composition retains each family's key eligibility: mixed paths
apply only to their intersection. A Unicode key such as `caféx` can use fuzzy
edits, but does not acquire ASCII evasion transformations. A short ASCII key
below the fuzzy minimum can still use its eligible evasion transformations.
Unlimited repeat folding remains incompatible with bounded evasion.

```ts
import { Badwords } from 'indonesian-badwords';
import { boundedFuzzy } from 'indonesian-badwords/fuzzy';
import { boundedEvasion } from 'indonesian-badwords/evasion';
const composed = new Badwords({
  dictionary: ['goblok'],
  fuzzy: boundedFuzzy(),
  evasion: boundedEvasion({
    separators: { characters: ['-'], maxGap: 1, maxTotal: 8 }
  })
});
composed.censor('g-o-b-l-o-x'); // => '***'
```

Gap, repetition, mapping, and edit budgets are independent. OSA adjacency is
measured among retained intermediate scalars, so skipped separators and repeated
copies do not break a swap. A mapped repeated copy consumes both evasion
budgets. The ASCII-input requirement counts an unmapped ASCII letter consumed
by the evasion stage, including one later removed by an edit. Separators still
form word boundaries: both a shorter deletion-enabled span and its longer
substitution-enabled span may be reported in `g-o-b-l-o-x`.

An insertion edit never absorbs a neighbouring word. A span that crosses a
separator must align at least one dictionary scalar with its first and with its
last separator-delimited segment, so `censor('x-goblok')` is `'x-***'` and
`g-o-b-l-o-k-s` does not report a span ending in `s`.
Leetspeak folding does not currently cross inserted separators: `g0blok` and
`g0-blok` fold, but `g-0-b-l-0-k` does not. Opt-in support is tracked in
[#39](https://github.com/drizki/indonesian-badwords/issues/39).

Combined scans keep a projection only while its text stays within the fuzzy
edit bound of some dictionary-key prefix (two Levenshtein edits per OSA swap,
and only for bounds up to two), and skip projection entirely for text with no
separator between letters, doubled ASCII letter or mapped letter. Both checks
only discard projections that could never match, so results equal an
exhaustive scan.

### Fuzzy resource limits

All methods check `limits.maxInputLength` before normalization, even for an
empty dictionary or a clean input. Resource exhaustion throws `FuzzyLimitError`
(a `RangeError`) with stable `limit`, `maximum`, and `used` fields. It never
returns a partial clean answer. With both policies, shared limits use the smaller
bound and one cumulative scan budget; an evasion bound throws `EvasionLimitError`
when it is the smaller applicable bound. Exact accepted boolean hits may return
early. Detailed caps remain controlled separately by `maxMatches`.

| Limit | Default | Unit |
| --- | ---: | --- |
| `maxInputLength` | 1,000,000 | Original UTF-16 units. |
| `maxDictionaryLength` | 1,000,000 | Supplied/canonical dictionary UTF-16 material, including mutation batches. |
| `maxCompileStates` | 65,536 | Shared exact trie nodes, including root. |
| `maxIndexPostings` | 250,000 | Compiled signature/key or gram/key postings. |
| `maxStates` | 4,096 | Unique projection states at one source position; maximum 1,048,576. |
| `maxSteps` | 10,000,000 | Scan transitions, string/gram processing, postings and verifier cells. |
| `maxCandidates` | 100,000 | Full key verifications during one scan. |
| `maxStateCells` | 1,000,000 | Numeric query workspace cells plus simultaneous UTF-16 projection-string cells and state fields. |

### Supported input size

The 1,000,000-unit input default is a ceiling, not a promise that every input
completes under the default 10,000,000 steps. Steps are deterministic counts,
not time; a scan that uses the whole default budget takes roughly 0.2–0.6 s on a
current laptop CPU. Measured with the bundled dictionary and `boundedFuzzy()`;
the evasion policy is the separators, repetitions and `latinLookalikes` example
from the [evasion guide](evasion.md). Figures are the largest complete
`censor()` scans across Indonesian prose, slang chat with emoji, separator-heavy,
doubled-letter and leetspeak-with-separator text, and unbroken letter runs,
rounded down.

| Policy combination | Ordinary text completes up to | Worst tested adversarial text completes up to |
| --- | ---: | ---: |
| Fuzzy, word mode | 400,000 characters | 400,000 characters |
| Fuzzy, substring mode | 200,000 characters | 40,000 characters (one unbroken letter run) |
| Fuzzy + evasion, word mode | 130,000 characters | 15,000 characters (separator-heavy) |
| Fuzzy + evasion, substring mode | 35,000 characters | 4,000 characters (separator-heavy) |

Applications should cap message length well below these figures. Raise
`limits.maxSteps` only for larger trusted documents; CPU time grows in
proportion to the budget.

Larger edit bounds, bigger dictionaries and longer keys cost more; measure your
own profile, or raise `maxSteps`. Separator-heavy input can reach
`maxCandidates` (100,000) before `maxSteps`. `maxStates` (4,096) and
`maxStateCells` (1,000,000) are not reached by these inputs.

### Which APIs can hit a budget

`flag()` returns at the first accepted occurrence, so text with an early match
can return `true` while later work would exhaust a budget. `find`, `badwords`,
`censor` (string and callback) and `analyze` must examine the whole input and
throw the typed error instead. `input`, `compileStates` and `dictionaryLength`
limits are checked identically by every method; `flag()` on text with no
accepted occurrence does the same work as the others. Treat a thrown
`FuzzyLimitError` as an incomplete moderation check, never as clean text.

Limits are positive integers through 4,294,967,295, except `maxSteps` may reach
`Number.MAX_SAFE_INTEGER`. Unknown options and invalid types are rejected.
Dictionary updates stage the trie and every index before replacing the previous
snapshot. Failed updates preserve dictionary contents and matching behavior.
No full-message or result cache is used. Larger edit budgets, substring windows,
and ambiguous transformation combinations can reach their finite work bounds;
handle the typed error or deliberately increase the relevant bound.

The implementation chooses bounded one-edit deletion signatures for compact
profiles, otherwise packed length/q-gram postings. Hash collisions can increase
candidate overlap estimates and cannot remove candidates; every candidate is
verified. Cached bit-vector verification covers ordinary Levenshtein keys up to
32 scalars; longer keys, OSA, and disabled edit families use bounded dynamic
programming. These choices preserve the same edit semantics. Fuzzy spelling is
lexical and can match benign words: `kontrol` is one insertion from `kontol`.
Choose thresholds using your own corpus.

See [chat moderation](chat-moderation.md) to combine this with your application policy.
