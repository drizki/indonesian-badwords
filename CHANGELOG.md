# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project uses
[Semantic Versioning](https://semver.org/). Release PRs update this file; see
[release preparation](docs/maintaining.md#prepare-a-release-pr).

## [Unreleased]

## [2.9.0] - 2026-12-21

- `indonesian-badwords/metadata` and `/catalog` gain machinery for opt-in vocabulary that describes content policy rather than profanity; the first six words follow in the next entry. `categoryIds` gains `drugs` and `adult-content`, `profileIds` gains `content-policy`, and `classify().summary.byCategory` gains the two category keys. `selectDictionary({ profiles: ['content-policy'], categories: ['drugs'] })` selects the four drug terms. Content-policy words never enter the default, reviewed or preset lists: `reviewedExpandedDictionary` is pinned to `reviewed-core` plus `reviewed-contextual`. Callers who pass `profiles: profileIds` now receive those six words; pass `['reviewed-core', 'reviewed-contextual']` to keep the reviewed set. The catalog validator enforces that a `content-policy` variant has only `drugs` or `adult-content` categories, that such a variant is in no other profile, and that a variant is in at most one profile; a `content-policy` variant may keep an `unverified` register, always with a `null` severity. `CategoryId` and `ReviewedProfileId` grow, so an exhaustive `Record<CategoryId, ...>` in your own TypeScript needs the two new keys.
- First vocabulary batch (#25), ten catalog surfaces, none added to `dictionary`, `contextualDictionary` or `expandedDictionary`: the default checker behaves exactly as in 2.8.2.
  - Reviewed words, selected by `selectDictionary()` and the reviewed lists: `perek` (`reviewed-core`; `insult`, `sexual-vulgarity`; severity 3), `modar` (`reviewed-core`; `coarse-exclamation`; severity 2; regions `javanese`, `sundanese`), `pekok` (`reviewed-contextual`; `insult`; severity 1; region `javanese`) and `ndhasmu` (`reviewed-contextual`; `insult`; severity 2; region `javanese`; the dh spelling, added as a variant of the existing `ndasmu` sense).
  - Content-policy words, selected only by `profiles: ['content-policy']` (severity `null`, `registerEvidence: 'unverified'`, so `classify()` reports them `unrated`): `ganja`, `sabu-sabu`, `inex`, `sakaw` (category `drugs`) and `porno`, `xnxx` (category `adult-content`). The bare `sabu` is deliberately not listed because it names a people, an island and the Sabu Raijua regency; `sabu-sabu` is one hyphenated surface, so `Sabu Raijua` is not matched. `sakaw` is the glossary spelling; the dictionary spelling `sakau` is not listed.
  - Lists and counts: `reviewedDictionary` 172 to 174 words, `reviewedExpandedDictionary` 265 to 269, catalog `metadata` 344 to 354 surfaces. The `expanded`, `chat`, `child-safe` and `strict` presets gain `perek`, `modar`, `pekok` and `ndhasmu` (265 to 269 words); `conservative` and `reviewed` keep their 144 and 171 words because they promise to be no broader than the default list, so they now also leave out `perek` and `modar` beside `nggatheli`. No preset contains a content-policy word. In `chat`, `child-safe` and `strict`, `perek`, `modar` and `pekok` carry the per-entry rule `evasion: false`, because separator and digit folding would otherwise find them in ordinary text such as `per 3K`, `P3K ok` and `mod AR`; spaced or stretched spellings of these three words are therefore not matched. `describePreset(name).dictionary.evasionOffWords` lists them.
  - Behavior change to expect: `Perek pertama dari kitab itu dibahas di kelas studi Yahudi.` (a chapter of a religious text) is now flagged by `reviewedDictionary`, `reviewedExpandedDictionary` and the four presets that gained the words; `Tiang pekok itu perlu diluruskan.` (a bent pole) by the same setups except `reviewedDictionary`. Both are harmless dev cases of the evaluation corpus; no holdout case changed.
  - Accuracy results for this batch are provisional (threshold T6): the 22 new corpus cases are `proposed` labels drafted by an AI agent, and the before/after comparison on the accuracy page is now against 2.8.2.
  - Review status: the maintainer did not review these words individually. On 2026-12-21 they delegated the choice of the words, categories and severities to the supervising agent; each variant's notes and rationales record a supervisor decision delegated by the maintainer (2026-12-21); not a native-speaker review. `catalogReview.humanReviewed` and `nativeReviewed` stay `false`.
  - Bundle sizes: only the optional `/catalog` and `/metadata` entry points grow (catalog 1,058,131 to 1,113,552 B minified, metadata 78,215 to 80,201 B); the default import stays at 50,453 / 17,391 B minified / gzip.

## [2.8.2] - 2026-12-11

- Maintenance release with no runtime, API, dictionary or type change: the published files differ from 2.8.1 only in the version. The example apps type-check with `vue-tsc` 3.4.1 (#76).

## [2.8.1] - 2026-12-08

- Maintenance release with no runtime, API, dictionary or type change: the published files differ from 2.8.0 only in the version. CI, validation and publishing use `actions/setup-node` 7.2.0 (#71), and the example apps move to Playwright 1.65.2, Svelte 5.60.2, svelte-check 4.7.9, Vite 8.4.1, Vue 3.5.47 and current Vite plugins (#72). The examples still check against TypeScript 6.0.3.

## [2.8.0] - 2026-12-07

- Per-entry matching rules (#41): `dictionary` and `addWords()` accept entry objects `{ word, mode, evasion, fuzzy, ignoreRepeatedLetters }` next to strings; omitted fields inherit the checker options, and `evasion: false` or `fuzzy: false` switches a checker-level policy off for one word. New `DictionaryEntry` and `DictionaryInput` types and an `entries` snapshot that round-trips rules through the constructor and `addWords()` (`dict` stays `string[]`). Words with the same rule share one matcher (at most 16 distinct rules); string-only dictionaries behave exactly as before. Each rule keeps its own fast path, so a mixed checker costs about the sum of its parts.
- `boundedEvasion({ leetspeak: { maxTotal, mappings? } })` opts in to folding leetspeak digits and symbols across inserted separators, so `g-0-b-l-0-k`, `g-o-b-l-0-k` and `g.0.b.l.0.k` match (#39). Folds have their own budget beside the separator budget; the default mappings are digits plus `@ $ (` (`!` and `|` only via explicit `mappings`); an occurrence needs at least one unfolded ASCII letter, so numeric-only runs such as dates and prices never match, and codes such as `RT-01` match only when their letters spell a dictionary word. `via` reports `kind: 'evasion'` with `transforms.folds`, present only when the policy enables `leetspeak`; every other `via` shape and result is unchanged. Fuzzy composes with it.
- `indonesian-badwords/metadata` adds `entriesFor(selection, rule)` and `entriesFrom(words, rule)`: frozen `DictionaryEntry[]` carrying one per-entry rule, with the same words and order as `selectDictionary()` (#41). `/catalog` variants gain `recommendation`, `recommendationStatus` (`decided` or `draft`), `guards`, `guardEvidence`, `guardStatus` (`phrases` or `none-verified`) and `guardReview` (#56).
- The default checker applies built-in guard phrases (#56): an occurrence fully inside `tai chi`, `e. coli`, `escherichia coli`, `cull ewe`, `idiot savant`, `tari sontoloyo`, `bala-bala dan cibay` or `bodoh amat` is not flagged, while the same words elsewhere still are. The root exports the list as `defaultAllowPhrases`. `new Badwords()`, the module-level functions and any checker whose `dictionary` is omitted or is the exported `dictionary` array use it when `allowPhrases` is undefined; `allowPhrases: []` turns it off, `[...defaultAllowPhrases, 'x']` extends it, a filtered copy removes phrases. Custom dictionaries and copies of the default list (`[...dictionary, 'bodo']`, `expandedDictionary`) get no guards unless you pass `allowPhrases: defaultAllowPhrases`. Guards are literal phrases: `t4i chi`, `tai  chi` (two spaces), `tai-chi` and `E.coli` are not exempt. Text without a guarded word runs as fast as before. See [Allow phrases](docs/guides/exceptions.md#built-in-guards).
- New optional subpath `indonesian-badwords/presets` (#26): `createChecker(name)` returns an isolated `Badwords` for six named, documented policies (`conservative`, `reviewed`, `expanded`, `chat`, `child-safe`, `strict`), built from `entriesFor` rules and the shared guard phrases (`commonFalsePositives`, the same array as `defaultAllowPhrases`). `child-safe` is `chat` plus substring matching for the most severe words and a `classify()` gate at `mild`, with no fuzzy matching; `strict` adds leetspeak across separators and OSA fuzzy matching to that. `describePreset(name)` exposes each policy's frozen settings and `presetNames` lists the names. The second argument accepts only `maxMatches` and `onMaxMatches`; unknown names and options throw a `TypeError`. A preset changes only in a minor release, with a changelog notice and a corpus re-evaluation. `reviewed` is the suggested starting point. The root import does not grow because of it. See [docs/guides/presets.md](docs/guides/presets.md).
- Default import size: 50,453 / 17,391 B minified / gzip (2.7.0: 40,709 / 14,223 B), the cost of per-entry rules and in-pattern guard exemptions. Clean text and matched chat text keep their 2.7.0 speed (paired timing shows no clear change). Optional entry points keep their own budgets.
- Docs: the READMEs gain a "start from a preset, then tune one word at a time" recipe, and the dictionary, exceptions, evasion, fuzzy, chat moderation, troubleshooting, evaluation and maintaining guides and the API page cover per-entry rules, guards, restoring removed terms and presets.
- Compatibility: types and call signatures are retained, `via` gains `transforms.folds` only when you opt in to `leetspeak`, and the default-list changes below are intentional behavior changes in a minor release (see [Upgrading to 2.8](docs/api.md#upgrading-to-28)). Guard phrases are a supervisor decision delegated by the maintainer (2026-12-07), not a native-speaker review.

### Default list changes (#56)

- Removed from `dictionary` and `expandedDictionary`: `bodo`, `kemplu`, `gebleh`, `tolir`, `tiembokne`.
- Removed from `expandedDictionary` only: `cibrit`, `mukil`, `bengek`, `benges`, `buntal`, `cepu`, `cilaka`, `jambret`, `mewek`, `nggateli`.
- Guarded in the default checker (exempt only inside the phrase, flagged elsewhere): `tai` (`tai chi`), `coli` (`e. coli`, `escherichia coli`), `ewe` (`cull ewe`), `idiot` (`idiot savant`), `sontoloyo` (`tari sontoloyo`), `cibay` (`bala-bala dan cibay`), `bodoh` (`bodoh amat`).
- Terms the maintainer reviewed as GUARD with no verified harmless phrase yet stay flagged everywhere, as in 2.7.0 (`pecun`, `pelakor`, `koplok`, `pepek`, `heunceut`, `balegug`, `bedegong`; `tai` as a name or in rice terms).
- Removed terms stay in the catalog and their types still compile. Restore one with `new Badwords()` then `addWords('bodo')`, which keeps the guards, or `new Badwords({ dictionary: [...dictionary, 'bodo'], allowPhrases: defaultAllowPhrases })`.

## [2.7.0] - 2026-10-31

- `filter(text, { preserveLineBreaks: true })` keeps line breaks: a whitespace run containing LF, CR, CRLF, U+2028 or U+2029 collapses to exactly those breaks (blank lines kept, trailing and leading spaces on a line dropped, CRLF kept as one unit). The default still collapses everything to one space. New `FilterOptions` type.
- `analyze(text, { replacement })` accepts the same string or callback as `censor()`, including `mask()`/`grawlix()` and callbacks that use `context.occurrences()`, for `censored`. The default stays `***`. New `AnalyzeOptions` type.
- New `onMaxMatches: 'throw' | 'truncate'` option for the constructor and, per call, for `find()` and `analyze()`. `'throw'` (default) keeps the `RangeError`; `'truncate'` keeps the first `maxMatches` occurrences in source order and sets `truncated`: `true` on the `analyze()` result (the field is absent otherwise, so untruncated results are unchanged) and a non-enumerable `truncated` property on the `find()` array (new `FindResult` type; deep equality and JSON are unaffected). `censored` still covers every match, and `classify()` accepts truncated results. A constructor `onMaxMatches: 'truncate'` also applies to `censor()` callbacks: `context.occurrences()` then lists only the kept occurrences, and carries a non-enumerable `truncated: true` when the span reaches past the last kept one (so an empty list is distinguishable from a clean span). Truncation stops scanning early where it can prove nothing later qualifies (the general matcher and the native word pattern), so a flood of matches no longer costs more than throwing; the evasion and fuzzy scanners still scan the whole input.
- `addWords()`/`removeWords()` build the evasion or fuzzy matcher on the next scan instead of on every call, so 300 single-word `addWords` calls with a fuzzy policy cost a few milliseconds of checks plus one compile instead of 300 compiles (about 300 ms). Limits are unchanged and still enforced by the call itself: `maxDictionaryLength`, `maxCompileStates`, `maxIndexPostings` and `maxStateCells` throw their typed error from `addWords`/`removeWords` and leave the dictionary untouched, pending updates included, because the same budgets are checked incrementally on the exact quantities the compiler counts. `dict` reflects updates immediately.
- Deprecates the module-level `addWords` and `removeWords` (`@deprecated`): they mutate a process-wide checker. Use an isolated `new Badwords()`. They keep working throughout 2.x, with no runtime warning. The default export is the same shared instance, so `badwords.addWords(...)` on it mutates it without any deprecation hint.
- Performance (#37): `flag()` now uses the same compiled pattern as `censor()` and stops at the first match, so it is no longer slower than `censor()` on long clean text or separator runs (4 KB clean prose: about 6x faster than 2.6.0 in paired timing). The first checks of a fresh checker still use the cheaper-to-start token path until about 256 KB of text has been checked or another operation has built the pattern, so one-off calls do not pay the one-time regex compile. Text dense with `!` or other symbol runs skips repeated hazard scans, the protected-bang analysis and normalization when no dictionary word can contain a folded bang. Results are unchanged; differential tests compare every API with the 2.6.0 engine across the default, expanded, substring, repeated-letter, `normalization` none and standard, allowed-phrase, `ignoreRanges`, evasion, fuzzy, combined and `onMaxMatches` configurations.
- Docs: new public comparison page, [docs/benchmarks.md](docs/benchmarks.md), benchmarking this package against three other Indonesian profanity filters at pinned versions (speed per operation and input size, verdict disagreements, bundle sizes, startup, a verified/documented feature matrix, and the cases where this package is slower). Maintainer tooling: the benchmark records its environment and writes a JSON summary (`--json`) and covers `via` cost, `classify()`, combined evasion and fuzzy policies, fuzzy substring mode, long unbroken runs, cold start and memory; `npm test` now checks correctness and bundle-size budgets (`benchmarks/budgets.json`); and `npm run benchmark:paired` compares two builds with alternating timing. No runtime change (the tarball's `package.json` gains the new maintainer scripts).
- Docs: [docs/benchmarks.md](docs/benchmarks.md) gains an Accuracy section: every compared package and mode, plus this package's README `tolerant` recipe, scored on the evaluation corpus through `evaluate()` (holdout and all-case precision, recall and benign false-positive rate with n and Wilson intervals; span recall where a package locates matches). It states the corpus limits and that the labels follow this package's policy, and lists where other packages score higher. `benchmark:compare` stores the corpus hash, so `--check` fails when `evaluation/corpus.json` changes without a rerun.
- Adds `evaluate(checker, cases)` and `compare(before, after)` in the optional `indonesian-badwords/evaluate` entry point (#42): score a checker on your own labelled examples (an expected flag, words, or exact spans) for case-level and word/span-level counts, precision, recall and false-positive rate with 95% Wilson intervals, failures with matched words and `via`, the top false-positive words (matches on overlapping spans count as one detection), breakdowns by `via` (and by category and severity when you pass `classify`), and a stable before/after list of fixed and broken cases. It is pure local computation with deterministic, JSON-serializable output; the root import is unchanged.
- Adds a source-aware evaluation corpus (#23): `evaluation/corpus.json` (142 constructed cases labelled flag, benign or uncertain, with spans, catalog-sense term families, a deterministic dev/holdout split with a pinned salt, variety and phenomenon labels; 103 reviewed by the maintainer, 39 #56 evidence cases still `proposed`), the [evaluation protocol](docs/evaluation-protocol.md) with acceptance thresholds for default-list and preset changes, and a reproducible baseline of the default, expanded, reviewed, evasion, fuzzy, evasion + fuzzy and substring setups on the [accuracy page](docs/accuracy.md) (`npm run evaluate:corpus`, checked in `npm test`). A single native reviewer, the maintainer, reviewed the first 103 labels; no agreement metric exists. The corpus and tooling are repository-only and not in the npm package.

## [2.6.0] - 2026-10-30

- Docs: the READMEs, `package.json` description and keywords, and a new `llms.txt` now lead with capabilities (classification, `via`, evasion, fuzzy matching, exceptions, censoring, offsets) before performance; `test:docs` checks `llms.txt` links and recipes.
- Adds `classify()` to `indonesian-badwords/metadata`: it joins variant and sense IDs, categories, severity, regions, and profiles to `find()` or `analyze()` matches and returns a summary, a deterministic 0-100 editorial register-intensity `score` (`null` when matches exist but none has a severity), and a `level`. Custom words are reported as unclassified. The root import size is unchanged.
- `find()` and `analyze().locations` return `MatchedLocation`, a `BadwordLocation` with `via` describing how the occurrence matched (`exact`, `normalized`, `leetspeak`, `evasion` with transform counts, or `fuzzy` with edit count and model). Censor contexts gain a non-enumerable `occurrences()` method for the occurrences behind a merged span. `flag`, `badwords` and string `censor` pay nothing.
- Compatibility: locations from `find()`/`analyze()` gain a `via` field, so deep-equality tests, snapshots and strict JSON schemas see a new field. Strip it with `locations.map(({ via, ...location }) => location)`. `BadwordLocation`, `CensorContext` enumerable fields and callback signatures are unchanged.
- Catalog metadata (#35): resolves severities and categories across the catalog, with values set or confirmed by the maintainer's native-speaker review (2026-10-29) for the covered terms (marked per variant in `notes`; the catalog-wide `nativeReviewed` and `humanReviewed` flags stay `false` because the review was partial) and the remaining values taken only where fetched sources allow or left `null`. Adds `identity-slur` for `homo` and `monyet` (`monyet` keeps `insult`), records keep/guard/remove recommendations and literal-use risks for default-list terms and for expanded-list terms the maintainer judged not coarse. The recommendations are metadata only: `dictionary`, `contextualDictionary` and `expandedDictionary` are unchanged, but `selectDictionary` results and `classify` results change where severity or category filters and categories apply (for example, the `minSeverity: 1` selection grows and `homo` and `monyet` now classify as `identity-slur`).

## [2.5.3] - 2026-10-29

- Combined evasion and fuzzy scans, and fuzzy substring mode, now complete within the default step budget: projections are pruned soundly, one-edit signatures are hashed in linear time, and insertion edits no longer absorb separator-delimited neighbours (`censor('x-goblok')` is now `x-***`). The default `maxSteps` stays at 10,000,000; supported input sizes per policy combination are documented in the evasion and fuzzy guides.
- Policy checks are stricter: policies carry a v2 brand and are validated at construction, so forged objects and policies created by a different installed copy of the package are rejected with `TypeError`.
- Adds this changelog, a security policy with private vulnerability reporting, grouped Dependabot updates, and a CI coverage report. TypeScript is pinned to an exact version.

## [2.5.2] - 2026-10-28

- READMEs in English and Bahasa Indonesia now show real input/output examples for capabilities such as Levenshtein and OSA matching, custom censorship, scoped exceptions, Unicode positions, and measured performance.
- Technical documentation starts at a new documentation index, with focused guides for setup, moderation, dictionaries, censorship, exceptions, evasion, fuzzy matching, integration, and troubleshooting.
- Adds runnable browser, React, Vue, and Svelte examples and a structured dictionary report form.
- The release workflow checks executable docs and all four example apps against the exact package artifact before publishing. No API, dictionary, banner, or runtime dependency changes.

## [2.5.1] - 2026-10-28

- Adds a Bahasa Indonesia README and trims the English README to library features, a quick start, and measured performance.
- Completes the constructor and method reference, adds metadata enrichment guidance, and moves the full benchmark snapshot to a performance guide.
- Corrects migration and package-validation instructions and includes both READMEs in the npm package.

## [2.5.0] - 2026-10-28

- Adds opt-in bounded fuzzy matching through `indonesian-badwords/fuzzy`, with configurable scalar edits, restricted adjacent transpositions, original source spans, and composition with bounded evasion.
- Organizes `src/` into six focused folders while preserving supported package imports and shared ESM/CommonJS identities.
- Fuzzy matching can match benign spellings, so choose its policy using your application's text.

## [2.4.0] - 2026-10-28

- Adds the optional `indonesian-badwords/evasion` import for separated letters, bounded stretching, and selected lookalike letters, with application-chosen mappings and budgets.
- Detection, analysis, and censorship share original source spans and scoped exclusions; censorship merges overlapping coverage.
- Dictionary updates compile atomically, and finite resource limits throw `EvasionLimitError` when a complete answer cannot be produced.

## [2.3.0] - 2026-10-28

- Adds the optional `indonesian-badwords/metadata` import for selecting dictionaries by lexical category, documented coarse-use region, or editorial severity.
- Adds the optional `indonesian-badwords/catalog` import with explanations, scoped source claims, and literal-use risks behind each dictionary row.
- Existing default dictionaries, matching behavior, and runtime bytes are unchanged; neither optional module is loaded by the default checker.

## [2.2.1] - 2026-10-28

- Speeds up stable Unicode inputs while preserving matching behavior and original source locations across detection, analysis, and censor callbacks.
- Expands the recurring benchmark suite to 79 workloads and refreshes README statistics.
- No API or dictionary changes.

## [2.2.0] - 2026-10-28

- Adds occurrence-scoped exceptions through `allowPhrases` and per-call `ignoreRanges`, across detection, analysis, and censorship.
- Exceptions exempt only detections fully contained in each literal phrase; other profanity in the same message still matches.
- Existing behavior is unchanged when exceptions are disabled.

## [2.1.0] - 2026-10-28

- Adds custom censorship: `censor(text, callback)` receives frozen source text, exclusive UTF-16 offsets, matched text, and contributing dictionary words.
- Adds the optional `indonesian-badwords/censor` import with grapheme-safe `mask()` and `grawlix()` strategies.
- Fixed-string censorship and dictionary behavior remain compatible.

## [2.0.2] - 2026-10-28

- Clean complex-Unicode messages avoid unnecessary grapheme and source-map allocation, with returned words, UTF-16 locations, and censorship behavior preserved.
- Cached candidate searches are invalidated with dictionary changes.
- Adds regressions for Unicode composition, custom literals, mutation, limits, and fallback guards.

## [2.0.1] - 2026-10-28

- Redesigns the README with working examples and measured performance.
- Adds 50 self-checking benchmark workloads and an optional comparison against pinned Indonesian libraries.
- Improves npm search metadata and project and support links. Matching behavior and the public API are unchanged.
