# Choose a dictionary

[Documentation](../README.md) · [Metadata reference](../metadata.md)

A dictionary determines which spellings are candidates. Matching settings decide
which forms of those spellings the checker accepts. The library does not infer
whether a speaker intended an insult.

## Default or expanded

```ts
import { Badwords, expandedDictionary } from 'indonesian-badwords';

const conservative = new Badwords();
const expanded = new Badwords({ dictionary: expandedDictionary });
conservative.flag('anjing peliharaan'); // => false
expanded.flag('anjing peliharaan'); // => true
conservative.flag('jancuk'); // => true
conservative.flag('kehed'); // => true
```

The root exports 222 default terms and variants, 107 contextual additions, and
their combined 329-entry expanded list. The default list excludes common literal
uses such as `anjing` and `babi`. It includes regional profanity, including
Javanese `jancuk` and Sundanese `kehed`; this is not a claim of complete dialect
coverage.

## Guards and removed terms

The default checker also carries built-in [guard phrases](exceptions.md#built-in-guards),
`defaultAllowPhrases`, for known harmless uses of default terms such as `tai chi`
and `e. coli`. They apply only to `new Badwords()`, the module-level functions and
a checker whose `dictionary` is the exported `dictionary` array itself with
`allowPhrases` left undefined. A custom list, including a copy of the default list
(`[...dictionary, 'bodo']`) or `expandedDictionary`, gets no guards unless you pass
`allowPhrases: defaultAllowPhrases`. Disable them with `allowPhrases: []`.

Guarded terms and their phrases: `tai` (`tai chi`), `coli` (`e. coli`,
`escherichia coli`), `ewe` (`cull ewe`), `idiot` (`idiot savant`), `sontoloyo`
(`tari sontoloyo`), `cibay` (`bala-bala dan cibay`) and `bodoh` (`bodoh amat`).
Other terms reviewed as GUARD have no verified harmless phrase yet and stay flagged
everywhere, as in 2.7.0. To drop or change one guard, filter the exported list:
`allowPhrases: defaultAllowPhrases.filter((phrase) => phrase !== 'tai chi')`.

2.8.0 removed five terms from `dictionary` and `expandedDictionary` (`bodo`,
`kemplu`, `gebleh`, `tolir`, `tiembokne`) and ten from `expandedDictionary`
(`cibrit`, `mukil`, `bengek`, `benges`, `buntal`, `cepu`, `cilaka`, `jambret`,
`mewek`, `nggateli`). The catalog keeps them, and their types still compile. To
bring one back:

```ts
import { Badwords, defaultAllowPhrases, dictionary, expandedDictionary } from 'indonesian-badwords';

// Keeps the default guards: extend a default checker.
const restored = new Badwords();
restored.addWords('bodo');

// A copied list is a custom list, so pass the guards if you want them.
const copied = new Badwords({ dictionary: [...dictionary, 'bodo'], allowPhrases: defaultAllowPhrases });
const expandedAgain = new Badwords({ dictionary: [...expandedDictionary, 'cibrit'], allowPhrases: defaultAllowPhrases });
```

## Start from a preset

Instead of choosing a list and every option yourself, [start from a
preset](presets.md) (`createChecker('reviewed')` is the suggested one) and adjust it
one word at a time with `addWords` and `removeWords`. Measure each change with
[`evaluate()` and `compare()`](evaluation.md) before keeping it.

## Select reviewed words

The optional metadata module provides separate source-reviewed profiles. Choose
once during setup; detection calls do not need to consult metadata:

```ts
import { Badwords } from 'indonesian-badwords';
import { selectDictionary } from 'indonesian-badwords/metadata';

const checker = new Badwords({
  dictionary: selectDictionary({
    profiles: ['reviewed-core', 'reviewed-contextual'],
    categories: ['sexual-vulgarity'],
    minSeverity: 3,
  }),
});
checker.flag('kontol'); // => true
```

`reviewedDictionary` contains 174 core spellings; `reviewedExpandedDictionary`
adds 95 contextual spellings. Reviewed profiles do not change the root lists.
The separate opt-in `content-policy` profile (categories `drugs` and
`adult-content`) is for terms that describe content policy rather than profanity.
It holds six terms (`ganja`, `sabu-sabu`, `inex`, `sakaw`, `porno`, `xnxx`),
is not in any list above, and only `profiles: ['content-policy']` selects them;
`profiles: profileIds` includes them too. See [content-policy vocabulary](../metadata.md#content-policy-vocabulary).
A selector can narrow by documented abusive-use region too. Values within one
array are alternatives; different selectors must all match. Empty arrays
select nothing. Unknown values throw instead of broadening the policy.

Read the [selection contract](../metadata.md#selection-rules) before using
severity or region filters. A region label records cited usage, not speaker
identity or current popularity. Unknown severity or region values do not pass
an explicit filter for them.

## Add your own vocabulary

```ts
import { Badwords } from 'indonesian-badwords';

const checker = new Badwords({ dictionary: ['customterm'] });
checker.addWords(['anotherterm']);
checker.removeWords('customterm');
checker.flag('customterm'); // => false
checker.flag('anotherterm'); // => true
```

Supplying `dictionary` replaces the initial list. To extend the default list,
create a default checker and call `addWords`. Mutations affect that instance;
`dict` returns a copy. The module-level `addWords` and `removeWords` (and
`badwords.addWords` on the default export) mutate a process-wide shared checker; the
functions are deprecated, so prefer your own `new Badwords()` instance. Removing a word
removes it everywhere. Use a [phrase exception](exceptions.md) if the word should remain
detectable outside a known name or expression.

With a bounded `evasion` or `fuzzy` policy, `addWords` and `removeWords` still throw
the policy's limit error (for example `maxCompileStates`) from the call that would
exceed it, and leave the dictionary unchanged, so loading words one at a time and
skipping the rejected ones works. The matcher itself is built once, on the next scan.

## Tune one word at a time

A string is matched with the checker's options. To change that for a single word,
use an entry object instead of the string; the rest of the list is untouched.

```ts
import { Badwords } from 'indonesian-badwords';
import { boundedFuzzy } from 'indonesian-badwords/fuzzy';

const checker = new Badwords();
checker.addWords([
  { word: 'tai', mode: 'substring' }, // also inside other words
  { word: 'bangsat', fuzzy: boundedFuzzy({ maxEdits: 1 }) }, // tolerate a typo for this word only
]);
checker.flag('Pantai'); // => true
checker.flag('bangzat'); // => true
console.log(checker.entries.filter((entry) => Object.keys(entry).length > 1)); // only the words with rules
```

Fields are `mode`, `evasion`, `fuzzy` (both accept `false` to switch the checker-level
policy off for that word) and `ignoreRepeatedLetters`; see
[per-entry rules](../api.md#per-entry-rules) for merging, limits and the 16-rule cap.
`checker.entries` is the snapshot that keeps rules (`dict` stays a string array), and
passing it to a new `Badwords` or to `addWords` reproduces the checker; add
`allowPhrases: defaultAllowPhrases` when the original was a default checker, because a copied
list gets no built-in guards. A word has one
rule: the same word twice with different rules in one array throws (so
start from `addWords` when extending the default list), while `addWords` with a
different explicit rule replaces the earlier one.

## Inspect why a term is included

Look up `getMetadata(hit.word)` after matching. Use `/catalog` to inspect source
claims, review status, and editorial decisions. The [source
reference](../metadata.md#inspect-a-policy-decision) explains the records and
their limits. Presence in the inventory does not mean a spelling belongs to a
reviewed matching profile.

For a proposed addition, supply a coarse/abusive usage source and a nearby benign
counterexample. See [contributing](../contributing.md).
