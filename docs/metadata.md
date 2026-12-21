# Reviewed dictionaries and sources

[Documentation](README.md)

Use `indonesian-badwords/metadata` to choose terms by profile, category,
documented regional usage, or editorial severity. Selection happens during setup
and adds no metadata lookup to each detection call. This optional entrypoint
loads neither the detection engine nor the larger source catalog.

- [Choose a dictionary](#choose-a-dictionary)
- [Selection rules](#selection-rules)
- [Attach metadata to matches](#attach-metadata-to-matches)
- [Classify matches](#classify-matches)
- [What the metadata means](#what-the-metadata-means)
- [Inspect a policy decision](#inspect-a-policy-decision)
- [Review limits](#review-limits)

## Choose a dictionary

| List | Use |
| --- | --- |
| Root `dictionary` | Default conservative policy. |
| Root `expandedDictionary` | Includes terms with common literal uses. |
| `reviewedDictionary` | Entries accepted into the source-reviewed core profile. |
| `reviewedExpandedDictionary` | The `reviewed-core` and `reviewed-contextual` profiles, including contextual terms. Never includes `content-policy`. |
| `selectDictionary(options)` | A subset of reviewed entries matching your selectors. |
| `entriesFor(options, rule)` | The same subset as dictionary entries that all carry one matching rule. |

The reviewed lists are separate selections; they do not replace or change the
root `dictionary`, `contextualDictionary`, or `expandedDictionary`. “Reviewed”
describes the source-checking process and its [limits](#review-limits).

See the [dictionary guide](guides/dictionaries.md) for complete default, expanded,
reviewed-selection, and custom-vocabulary recipes.

## Selection rules

`selectDictionary(options?)` returns a frozen, deduplicated list of matching
spellings in catalog order. `reviewedDictionary` is the default selection;
`reviewedExpandedDictionary` selects `reviewed-core` and `reviewed-contextual` only.

| Option | Omitted | Meaning |
| --- | --- | --- |
| `profiles` | `['reviewed-core']` | `reviewed-contextual` adds ambiguous terms for explicit opt-in. `content-policy` selects opt-in vocabulary about drugs or adult content (see [Content-policy vocabulary](#content-policy-vocabulary)). Pending and excluded rows belong to no profile. |
| `categories` | Unrestricted | Any of the selected lexical categories. |
| `regions` | Unrestricted | Any of the selected documented coarse/abusive usage labels. |
| `minSeverity` | Includes unknown values | Editorial ordinal threshold from 1 to 4. Supplying it excludes unknown (`null`) values. |

Values within an array are alternatives; different options must all match.
An empty array deliberately selects nothing. Duplicate IDs are harmless. Invalid
types, unknown option names, or unknown selector IDs throw rather than silently
broadening the dictionary. Returned lists and metadata are immutable.

Category IDs are `insult`, `sexual-vulgarity`, `excretion-vulgarity`, `identity-slur`,
`coarse-exclamation`, `blasphemy`, `drugs`, and `adult-content`. An ID can exist without currently selected
entries; the registry is a vocabulary, not a claim of coverage.

```ts
import { categoryIds, profileIds, usageRegions, getMetadata } from 'indonesian-badwords/metadata';

usageRegions; // { id, label, kind } records for available region selectors
getMetadata('kontol'); // frozen array of exact-spelling variant metadata
getMetadata('KONTOL'); // []: this lookup does not normalize or detect text
```

## Apply a rule to a selection

`entriesFor(selection, rule)` returns the words `selectDictionary(selection)` would,
in the same order, as frozen `DictionaryEntry` objects that all carry `rule`
(`mode`, `evasion`, `fuzzy`, `ignoreRepeatedLetters`; see [per-entry
rules](api.md)). The selection takes the same options and the same validation,
including the treatment of words without a severity: they are dropped when
`minSeverity` is set and kept otherwise. It reads the data `classify()` uses.
`entriesFrom(words, rule)` does the same for any list of strings. Pass the
result straight to the `dictionary` option; the checker validates the rule.

```ts
import { Badwords } from 'indonesian-badwords';
import { entriesFor, entriesFrom } from 'indonesian-badwords/metadata';

const checker = new Badwords({
    dictionary: [
        ...entriesFor({ categories: ['insult'], minSeverity: 2 }, { mode: 'substring' }),
        ...entriesFrom(['anjing'], { evasion: false }),
    ],
});
```

The metadata bundle imports `DictionaryEntry` as a type only, so these helpers
do not load the matching engine. `rule` must be a plain object without `word`;
nested `evasion` and `fuzzy` policy objects are shared with it, not copied.

## Attach metadata to matches

Detection returns dictionary words and original-text spans. Look up metadata
only when you need it for display or a moderation report:

```ts
import { Badwords } from 'indonesian-badwords';
import { reviewedDictionary, getMetadata } from 'indonesian-badwords/metadata';

const checker = new Badwords({ dictionary: reviewedDictionary });
const matches = checker.find('dasar g0bl0k!').map(hit => ({
  ...hit,
  metadata: getMetadata(hit.word),
}));
```

Use `hit.word`, the matched dictionary spelling, rather than `hit.match`, which
may contain obfuscation from the original text. A spelling can have several
senses, so the lookup returns an array.

## Classify matches

`classify(input)` joins catalog metadata to every occurrence and summarizes the
message. It accepts the `BadwordLocation[]` from `find()` or the whole result of
`analyze()`, never touches the detection engine, and costs nothing unless you
call it.

```ts
import { Badwords } from 'indonesian-badwords';
import { reviewedDictionary, classify } from 'indonesian-badwords/metadata';

const checker = new Badwords({ dictionary: [...reviewedDictionary, 'zzcustom'] });
const result = classify(checker.analyze('dasar g0bl0k, kontol, zzcustom'));

result.occurrences[0]?.word; // => 'goblok'
result.occurrences[0]?.match; // => 'g0bl0k'
result.occurrences[0]?.severity; // => 2
result.occurrences[2]?.classified; // => false
result.summary.maxSeverity; // => 3
result.summary.bySeverity; // => { 1: 0, 2: 1, 3: 1, 4: 0 }
result.summary.unclassified; // => 1
result.score; // => 61
result.level; // => 'strong'
```

| Result field | Contract |
| --- | --- |
| `occurrences` | Each input location with all its fields passed through (it is spread, so fields added to locations later flow through), plus the fields below. The classification fields take precedence: an input field with the same name (`severity`, `classified`, `categories`, ...) is overwritten. |
| `occurrences[].classified` | `false` when the matched `word` has no catalog entry, such as a custom dictionary word. Such occurrences get empty arrays and `severity: null`; nothing is guessed. |
| `occurrences[].variantIds`, `senseIds` | IDs of every catalog variant of the spelling and their canonical senses. |
| `occurrences[].categories`, `regionIds`, `profiles` | Unions over the spelling's variants, in registry order. |
| `occurrences[].severity` | The highest severity among its variants, or `null` when none is rated. |
| `summary.categories` | Categories present, in registry order. |
| `summary.maxSeverity` | Highest severity, or `null`. |
| `summary.bySeverity` | Occurrence counts for `1`, `2`, `3`, `4`. |
| `summary.byCategory` | Occurrence counts for every category ID (zero when absent); an occurrence counts once in each of its categories. |
| `summary.classified`, `unclassified`, `unrated` | Occurrences with and without a catalog entry, and classified occurrences whose severity is `null`. |
| `score`, `level` | See [the score](#the-score). |

Classification uses `location.word`, the matched dictionary spelling, so
evasion and fuzzy matches classify through the dictionary word they matched,
not through their obfuscated source text. Each location is one occurrence:
overlapping matches from different dictionary words are counted separately, the
same as in `analyze().occurrenceCount`. Words that your `allowPhrases` or
`ignoreRanges` exempted never reach `classify`, because detection removed them.
`classify` throws `TypeError` for input that is neither an array of locations nor
an object with a `locations` array, or for a location without a string `word`.
Results are frozen.

### The score

The score measures the **editorial register intensity of the matched words**.
It is not a toxicity or harm probability, it does not infer intent, target, or
context, and a low score does not mean a message is safe. It is a deterministic
function of the occurrence severities and counts only.

Let `max` be the highest occurrence severity and `n` the number of occurrences
that have a severity (`unclassified` and `unrated` occurrences are not counted).

```text
score = 0       when there are no occurrences
score = null    when occurrences exist but none has a severity
score = base[max] + min(cap[max], n - 1)    otherwise

base = { 1: 15, 2: 35, 3: 60, 4: 80 }
cap  = { 1: 19, 2: 19, 3: 19, 4: 20 }
```

A non-null score is an integer from 0 to 100. The first rated occurrence sets
the anchor for its severity; each further rated occurrence adds 1 point, up to the
cap. The bonus can never lift a score into the next level, so the bands are
disjoint: mild 15-34, moderate 35-59, strong 60-79, extreme 80-100. Adding an
occurrence never lowers the score (a `null` score becoming a number counts as an
increase), and the order of occurrences does not matter. The maximum, 100, needs a
severity 4 word and at least 21 rated occurrences.

`score` is `null`, not `0`, when occurrences exist but none has a severity (custom
words or unresolved catalog entries): a clean-looking 0 would hide a real match.
With mixed input the score comes from the rated occurrences alone. Do not gate on
`score` alone. Gate on `level` together with `summary.unrated + summary.unclassified`,
which tells you how many matches the score could not rate:

```ts
import { find } from 'indonesian-badwords';
import { classify } from 'indonesian-badwords/metadata';

const result = classify(find('dasar gebleg'));
result.level; // => 'unrated'
result.score; // => null
result.summary.unrated + result.summary.unclassified; // => 1
const needsReview = result.level !== 'none' && (result.score === null || result.score >= 35 || result.summary.unrated + result.summary.unclassified > 0);
needsReview; // => true
```

| `level` | When |
| --- | --- |
| `none` | There are no occurrences. |
| `unrated` | Occurrences exist but none has a severity (custom words or unresolved catalog entries). The score is `null`. |
| `mild`, `moderate`, `strong`, `extreme` | `maxSeverity` is 1, 2, 3, or 4, per the [severity rubric](#what-the-metadata-means). |

## Content-policy vocabulary

The `content-policy` profile and the `drugs` and `adult-content` categories are
machinery for opt-in vocabulary that describes content policy rather than
profanity: a term can name a drug or adult content without being abusive. Since
2.9.0 the catalog holds six such terms: `ganja`, `sabu-sabu`, `inex` and `sakaw`
(`drugs`), `porno` and `xnxx` (`adult-content`). Each has `severity: null`,
`registerEvidence: 'unverified'` and the single profile `content-policy`.

```ts
import { selectDictionary } from 'indonesian-badwords/metadata';

selectDictionary({ profiles: ['content-policy'], categories: ['drugs'] }); // => ['ganja', 'sabu-sabu', 'inex', 'sakaw']
selectDictionary({ profiles: ['content-policy'], categories: ['adult-content'] }); // => ['porno', 'xnxx']
```

The bare spelling `sabu` is deliberately not listed: it names a people, an island
and, in `Sabu Raijua`, a regency. The hyphenated `sabu-sabu` is one surface, so
`Sabu Raijua` and `Suku Sabu` are not matched. `sakaw` is the spelling of a
government glossary; the dictionary spelling `sakau` is not listed.

- A `content-policy` variant has only `drugs` or `adult-content` categories, and
  a variant with either category is in no profile other than `content-policy`.
  A variant is in at most one profile. The catalog validator enforces this.
- A `content-policy` variant needs an attested or explained spelling, but no
  evidence of coarse register. Without that evidence its `registerEvidence` is
  `unverified` and its severity is `null`, so `classify()` reports it as `unrated`.
- Name the profile to select these terms: `categories: ['drugs']` alone searches
  `reviewed-core` and returns nothing. `minSeverity` excludes `null`-severity terms,
  and `regions` excludes terms without documented coarse regional use.
- The profile is never part of the default list, `reviewedDictionary`,
  `reviewedExpandedDictionary`, the root lists or any preset. Only an explicit
  `profiles` selection reaches it.
- `reviewedExpandedDictionary` is pinned to `reviewed-core` plus
  `reviewed-contextual`. A caller who passes `profiles: profileIds` selects every
  profile, so it receives the six content-policy words; list
  `['reviewed-core', 'reviewed-contextual']` to keep the reviewed set.
- `categoryIds` gains `drugs` and `adult-content`, and `profileIds` gains
  `content-policy`. `classify().summary.byCategory` therefore has two more keys,
  and `summary.categories` can list them.

## What the metadata means

`metadata` contains every inventoried surface, including entries that remain
unresolved or were excluded. Presence in the inventory does not mean an entry
is accepted for matching: `profiles` records its accepted selections.
Each `VariantMetadata` has a stable `id`, `senseId`, `surface`,
`categories`, nullable `severity`, `attestation`, `registerEvidence`,
`abusiveRegionIds`, and `profiles`. An exact lexical citation and evidence of
coarse use are separate fields. An editorial alias is identified as derived;
it is not presented as an observed spelling.

| `VariantMetadata` field | Contract |
| --- | --- |
| `id`, `senseId` | Stable variant and canonical-sense IDs. |
| `surface` | Exact matching spelling. |
| `categories` | Readonly lexical `CategoryId` values. |
| `severity` | `1`, `2`, `3`, `4`, or `null` when unresolved. |
| `attestation` | `attested`, `editorial-alias`, or `unresolved`. |
| `registerEvidence` | `attested`, `editorial-inference`, or `unverified`. A maintainer native-speaker judgment with no cited source is recorded as `editorial-inference`; `unverified` always keeps a `null` severity. |
| `abusiveRegionIds` | Readonly region IDs supported for coarse/abusive use. |
| `profiles` | The one accepted `reviewed-core`, `reviewed-contextual` or `content-policy` selection; empty for unaccepted entries. |

`categoryIds` (eight IDs) and `profileIds` (three) expose frozen selector ID arrays. `usageRegions`
exposes frozen `{ id, label, kind }` records. `metadata` is the frozen variant
inventory. `reviewedDictionary` and `reviewedExpandedDictionary` are frozen
spelling arrays. Every export in this paragraph comes from `/metadata`.

Regions identify cited language, variety, or usage settings. They do not imply
exclusive origin, current popularity, or a speaker's identity. A citation for a
literal homonym does not add that region to the abusive-use filter. Unknown
regions remain empty and do not pass an explicit region selection. Matching does
not translate between dialects or infer variants beyond the selected spellings.

Severity measures editorial register intensity under a documented coarse use:
1 is a mild coarse exclamation or taunt; 2 a direct coarse insult; 3 strong vulgar
sexual or excretory usage; 4 extreme fixed identity or family-directed humiliation.
It is neither a toxicity probability nor an assessment of the current message.

## Inspect a policy decision

`indonesian-badwords/catalog` is a separate, larger entry point for explanations
and source inspection. It does not load the checker or thin metadata module.

```ts
import { getMetadata } from 'indonesian-badwords/metadata';
import { getCatalogEntry, getSource, catalogReview, severityRubric } from 'indonesian-badwords/catalog';

const [word] = getMetadata('kontol');
const sense = word && getCatalogEntry(word.senseId);
const variant = sense?.variants.find(entry => entry.id === word?.id);
const claim = variant?.evidence[0];
const source = claim && getSource(claim.sourceId);
```

`catalog` contains canonical sense records and their matching variants; display
labels are not extra matching patterns. Variants explain their spelling,
profile choice, severity, derivation, and literal-use risks. Claims retain exact
URLs and locators, original paraphrases, subject spellings and senses, the
supported claim types, scope, and verification status. `abusiveRegions` and
`literalSenseRegions` keep their evidence separate; dictionary meanings and
unverified locality leads have their own fields. Literal-risk citations identify
the risk they explain. Empty risk lists mean the review has no documented risk
for that spelling and provide no guarantee about other uses. `sources` contains the linked
bibliography and rights notes; public access does not grant permission to copy
the original source material.

`getCatalogEntry(id)` and `getSource(id)` return frozen records, or `undefined`
for unknown IDs. `getMetadata(surface)` returns a frozen array, or `[]` for an
unknown exact spelling. All three reject non-string arguments.

### Catalog records

All catalog exports and nested records are frozen. `/catalog` exports `catalog`,
`sources`, `catalogReview`, `severityRubric`, `getCatalogEntry`, and `getSource`.

| Record | Fields |
| --- | --- |
| `CatalogEntry` | Stable `id`, display `canonical`, `canonicalNote`, `explanation`, and `variants`. |
| `CatalogVariant` | All metadata fields plus `explanation`, `presetReason`, `severityRationale`, `registerRationale`, `notes`, evidence, literal risks, region records, nullable `derivation`, and the default-list review fields `recommendation`, `recommendationStatus`, `recommendationReview`, `guards`, `guardEvidence`, `guardStatus` and `guardReview`. |
| `CatalogSource` | `id`, `title`, `url`, `alternateUrls`, `type`, nullable `license`, and `rightsNote`. |
| `CatalogReview` | `reviewedOn`, `method: 'ai-source-review'`, `humanReviewed`, `nativeReviewed`, and `corpusValidated`. |
| `SeverityRubric` | `version`, `levels` keyed by severity, and a scope `note`. |

A variant's `literalUseRisks` are explanatory strings. `literalRiskEvidence`
links each `riskIndex` to its supporting `claims`; `literalUseRiskCoverage`
explains the review scope. Its separate region arrays are `abusiveRegions`,
`literalSenseRegions`, `lexicalSenseRegions`, and `unverifiedRegionLeads`.
Each region record has `id`, `sourceLabels`, and `evidence`. `evidence` and
`literalSenseEvidence` retain the claim records rather than only source IDs.

A `CatalogClaim` has `sourceId`, `url`, `locator`, paraphrased `statement`,
`subjectForms`, `subjectSense`, and the following scope fields:

| Field | Values |
| --- | --- |
| `supports` | Array drawn from `surface`, `sense`, `variant-relation`, `register`, `regional-use`, `literal-use`. |
| `verification` | `read`, `inherited-reference`, `unavailable`. |
| `usageScope` | `coarse-use`, `literal-use`, `lexical-sense`, `form-relation`, `unverified-lead`. |
| `scope` | `exact-surface`, `canonical-base`, `related-form`, `record-family`, `compound`. |

Optional claim fields are `attestationType`, `expandedForms`, and `method`.
A non-null `derivation` records `baseSenseId`, nullable `baseSurface`, `operation`,
`basis`, and `exactSurfaceAttested`. These fields explain an editorial relation;
they do not turn an unattested alias into an observed spelling.

## Review limits

AI agents checked the catalog against the cited material. There is no native
human panel or independent corpus validation; `catalogReview` exposes those
limits.

On 2026-10-29 the maintainer, a native Indonesian speaker, reviewed a subset of
variants: it set or confirmed their severity and categories and decided the
keep, guard or remove recommendation for some default and expanded-list terms.
That review is one person's judgment, not a cited source and not a panel. It did
not cover the whole catalog, so `catalogReview.humanReviewed` and
`catalogReview.nativeReviewed` stay `false`: they mean the whole catalog was
reviewed. Coverage is recorded per variant, in `notes` (each covered variant has
a note starting `Covered by maintainer native-speaker review (2026-10-29)`, or a
recommendation note naming that review) and in the variant's `severityRationale`.
Variants without such a note are not covered. Since 2.8.0 the decided
recommendations are applied to the default and expanded dictionaries; each is
stored in the catalog as `recommendation` (`keep`, `guard` or `remove`) with
`recommendationStatus: 'decided'`, and `recommendationReview` names the review.
A variant whose status is `draft` is an unreviewed suggestion and changes no
list. `guards` holds the literal phrases that exempt a guarded term, and
`guardEvidence` the read source for each phrase. The guard phrases were chosen by
a supervisor decision delegated by the maintainer (2026-12-07), recorded in
`guardReview`; that is not a native-speaker review. `guardStatus` is `phrases`
for a guarded term with phrases and `none-verified` for a decided guard with no
verified harmless phrase yet (such a term stays flagged, as in 2.7.0), and null
for every other variant.

The ten surfaces added in 2.9.0 (`perek`, `modar`, `pekok`, `ndhasmu` and the six
content-policy terms) were not reviewed word by word by the maintainer. On 2026-12-21
the maintainer delegated the choice of these words, categories and severities to the
supervising agent. Each variant's notes and rationales say so (a supervisor decision
delegated by the maintainer (2026-12-21); not a native-speaker review), and none of
them starts with the 2026-10-29 coverage note. Source evidence can support one claim
without establishing another, and lexical matches do not determine intent, hostility,
or whole-message safety.

## CommonJS

```js
const { Badwords } = require('indonesian-badwords');
const { reviewedDictionary, selectDictionary, classify } = require('indonesian-badwords/metadata');
const { getCatalogEntry } = require('indonesian-badwords/catalog');
```

ESM and CommonJS share the same frozen data and functions within one installed
copy. TypeScript exports include `DictionarySelection`, `VariantMetadata`,
`CategoryId`, `UsageRegionId`, `ReviewedProfileId`, `Severity`, `ClassificationResult`,
`ClassificationSummary`, `ClassificationLevel`, `ClassifiedOccurrence`, `ClassifyInput`, `CatalogEntry`,
`CatalogVariant`, `CatalogClaim`, and `CatalogSource`.
