# Benchmarks: comparison with other Indonesian filters

[Documentation](README.md) · [Performance and benchmark tooling](performance.md)

This page compares `indonesian-badwords` with three other npm packages that
filter Indonesian profanity. Every package is named and pinned to an exact
version, every operation compared is equivalent across packages (same task, each
package's own call; they are not byte-for-byte the same work), and the script that
produced the numbers is in the repository. Results where this package loses and
inputs where outputs disagree are listed, not hidden.

The tables between `benchmarks:begin` and `benchmarks:end` markers are generated
by `scripts/benchmark-compare.mjs` from the checked-in
[`benchmarks/comparison.json`](../benchmarks/comparison.json); `npm run
benchmark:compare -- --check` fails if they are edited by hand or drift from
that file. The run was made for one release on one machine (see Environment);
it is repeated for each minor release.

## Honesty rules

- Each claim names the operation (boolean check, censor, locate) and the input
  it was measured on. Nothing here is a universal "fastest" claim.
- Speed is not accuracy. A faster package that disagrees with the expected
  verdict did different work; such cells are shown as `differs` and are not
  timed. The expected verdicts in the speed tables come from constructed inputs,
  not from a corpus, and say nothing about precision or recall; those are
  reported separately in the Accuracy section, on a small corpus with stated
  limits.
- Dictionaries, matching rules and options differ between packages. Each
  package runs its default options; the columns marked `+ evasion`, `+ split`
  and `+ smart` show the nearest opt-in modes of the same package.
- Timings are medians of per-call batch averages on one machine. They are not
  request latency percentiles and do not predict your application. Rerun the
  script on your own hardware before drawing conclusions.
- Where another package is faster, this page says so (see "Where this package
  is slower").

## Environment

<!-- benchmarks:begin environment -->
| Item | Value |
| --- | --- |
| Run date | 2026-12-07 |
| CPU | AMD Ryzen 7 9700X 8-Core Processor (16 threads) |
| OS | Linux 7.3.6-arch1-1 |
| Node.js | v26.13.1 (V8 14.6.202.34-node.40) |
| zlib (gzip sizes) | 1.4 |
| Architecture | x64 |
| This package | indonesian-badwords 2.7.0 (the 2.7.0 runtime, built from the repository working tree) |
| @sideid/id-profanity-filter | 1.13.0 (latest on npm on 2026-10-30) |
| @fldx/sopan | 1.0.1 (latest on npm on 2026-10-30) |
| censorship-id | 2.0.3 (latest on npm on 2026-10-30) |
| Command | `npm run benchmark:compare -- --write` |
<!-- benchmarks:end environment -->

Compared configurations (the column titles used below):

<!-- benchmarks:begin configurations -->
| Column | Package | Effective options |
| --- | --- | --- |
| indonesian-badwords | indonesian-badwords@2.7.0 | defaults (word mode, standard normalization, leetspeak folding) |
| indonesian-badwords + evasion | indonesian-badwords@2.7.0 | `boundedEvasion`: single separators `- _ . *`, up to 2 repeated letters per letter |
| @sideid/id-profanity-filter | @sideid/id-profanity-filter@1.13.0 | defaults |
| @sideid/id-profanity-filter + split | @sideid/id-profanity-filter@1.13.0 | `detectSplit: true` |
| @fldx/sopan | @fldx/sopan@1.0.1 | defaults |
| censorship-id | censorship-id@2.0.3 | defaults |
| censorship-id + smart | censorship-id@2.0.3 | `smartMode: true` |
<!-- benchmarks:end configurations -->

Method: each package runs in its own Node.js process with a 256 MiB heap and
a minimal environment. Every case uses 257 distinct inputs of identical length:
a fixed-width identifier (`q`, two letters, `q`) at the start of the text
changes the input, never its length or match structure, so single-input caches
cannot help. The identifier is not assumed to be neutral: before timing, every
identifier used is run through every configuration on this page (all three
operations, alone and before a clean sentence) and the run fails if any
configuration flags one. One identifier (`qcdq`, which `@sideid/id-profanity-filter`
1.13.0 with `detectSplit` reads as "kondom") is excluded for that reason.
A verdict is valid only if all 257 variants agree with the expected result for
the operation; when they do not, the case is reported as a disagreement with the
variants that produced each result, and it is not timed. Then each case warms up
for 100 ms, calibrates a batch of at least 2 ms, and takes 31 batches. The
tables show the median of the per-call batch averages; the fastest correct cell
in each row is bold. Results are consumed through a cheap sink (a boolean, or the
length of the returned string or list) that is the same for every package, so
the timings do not include building a string from a result. Locate and censor
timings include whatever the call returns (offsets, `via`, or only matched words).
Gzip sizes depend on the zlib that Node.js bundles (the version is in the
Environment table); minified sizes do not.

## Speed

Lower is better. `n/a` means the package has no equivalent operation.

<!-- benchmarks:begin speed -->
### Boolean check

Equivalent calls: this package `flag()`, `isProfane()` (both censorship-id and @sideid), `containsProfanity()` (sopan).

#### Chat-sized (32 and 280 characters)

| Input | indonesian-badwords | indonesian-badwords + evasion | @sideid/id-profanity-filter | @sideid/id-profanity-filter + split | @fldx/sopan | censorship-id | censorship-id + smart |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| clean-short (32 chars: clean ASCII) | **0.10 µs** | 0.34 µs | 286.1 µs | differs | 2.22 µs | 14.7 µs | 283.4 µs |
| clean-chat (280 chars: clean ASCII) | **0.41 µs** | 2.14 µs | 307.1 µs | differs | 15.3 µs | 15.3 µs | 291.0 µs |
| match-chat (280 chars: one plain match in the middle) | **0.31 µs** | 2.45 µs | 318.5 µs | 514.0 µs | 15.7 µs | 15.7 µs | 288.3 µs |
| leet-chat (280 chars: one leetspeak match) | **3.79 µs** | 6.68 µs | 312.2 µs | 517.3 µs | 15.7 µs | differs | 286.8 µs |
| unicode-clean-chat (280 chars: clean, accents and emoji) | **1.48 µs** | 12.1 µs | 308.8 µs | differs | 15.6 µs | 15.0 µs | 283.7 µs |
| unicode-match-chat (280 chars: one match, accents and emoji) | **2.33 µs** | 15.5 µs | 308.5 µs | 513.0 µs | 15.6 µs | 15.4 µs | 282.2 µs |
| fullwidth-chat (280 chars: one full-width match) | **5.62 µs** | 8.39 µs | differs | 508.3 µs | differs | differs | differs |
| invisible-chat (280 chars: one match split by a zero-width space) | **7.35 µs** | 19.6 µs | 302.8 µs | 513.5 µs | differs | differs | 283.6 µs |
| separator-chat (280 chars: one match spelled with hyphens) | differs | **9.67 µs** | 313.3 µs | 502.7 µs | 15.3 µs | differs | 282.9 µs |

#### Paragraph (4,000 characters)

| Input | indonesian-badwords | indonesian-badwords + evasion | @sideid/id-profanity-filter | @sideid/id-profanity-filter + split | @fldx/sopan | censorship-id | censorship-id + smart |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| clean-paragraph (4,000 chars: clean ASCII) | **4.79 µs** | 26.9 µs | 533.8 µs | differs | 206.2 µs | 26.4 µs | 354.3 µs |
| unicode-clean-paragraph (4,000 chars: clean, accents and emoji) | **14.4 µs** | 156.6 µs | 519.4 µs | differs | 213.8 µs | 26.0 µs | 359.0 µs |
| match-start-paragraph (4,000 chars: one match at the start) | **1.58 µs** | 24.0 µs | 527.3 µs | 1.15 ms | 204.3 µs | 27.0 µs | 344.8 µs |
| match-middle-paragraph (4,000 chars: one match at the middle) | **3.19 µs** | 26.3 µs | 529.7 µs | 1.17 ms | 206.7 µs | 27.1 µs | 344.9 µs |
| match-end-paragraph (4,000 chars: one match at the end) | **4.82 µs** | 29.8 µs | 531.4 µs | 1.15 ms | 204.6 µs | 26.9 µs | 344.7 µs |

#### Long text (64,000 characters)

| Input | indonesian-badwords | indonesian-badwords + evasion | @sideid/id-profanity-filter | @sideid/id-profanity-filter + split | @fldx/sopan | censorship-id | censorship-id + smart |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| clean-long (64,000 chars: clean ASCII) | **76.0 µs** | 416.1 µs | 3.99 ms | differs | 3.46 ms | 214.0 µs | 1.52 ms |

#### Adversarial inputs

| Input | indonesian-badwords | indonesian-badwords + evasion | @sideid/id-profanity-filter | @sideid/id-profanity-filter + split | @fldx/sopan | censorship-id | censorship-id + smart |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| clean-long-token (64,000 chars: one unbroken 64,000-letter token) | **59.5 µs** | 363.1 µs | 3.97 ms | 10.10 ms | 1.40 ms | 141.4 µs | 402.3 µs |
| dense-paragraph (4,000 chars: a match every 7 characters) | **1.58 µs** | 25.9 µs | 2.16 ms | 3.81 ms | 203.3 µs | 172.1 µs | 472.2 µs |
| bang-dense-paragraph (4,000 chars: `!` repeated (no letters)) | 6.50 µs | 21.3 µs | 500.4 µs | 861.8 µs | **4.73 µs** | 15.0 µs | 7.7 s † |
| separator-run-paragraph (4,000 chars: letters joined by hyphens, no match) | **3.44 µs** | 40.5 µs | 486.4 µs | 885.4 µs | 71.6 µs | 15.0 µs | 376.6 µs |

### Censor

Equivalent calls: this package `censor(text)`, `filter(text).filtered` (@sideid), `clean()` (sopan), `censorId()` (censorship-id).

#### Chat-sized (32 and 280 characters)

| Input | indonesian-badwords | indonesian-badwords + evasion | @sideid/id-profanity-filter | @sideid/id-profanity-filter + split | @fldx/sopan | censorship-id | censorship-id + smart |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| clean-short (32 chars: clean ASCII) | **0.10 µs** | 0.38 µs | 284.4 µs | 845.6 µs | 2.21 µs | 13.7 µs | 271.3 µs |
| clean-chat (280 chars: clean ASCII) | **0.41 µs** | 1.96 µs | 305.0 µs | 975.6 µs | 15.0 µs | 14.3 µs | 279.5 µs |
| match-chat (280 chars: one plain match in the middle) | **0.44 µs** | 2.28 µs | 631.2 µs | 1.02 ms | 15.4 µs | 14.9 µs | 280.5 µs |
| leet-chat (280 chars: one leetspeak match) | **5.80 µs** | 8.14 µs | 628.8 µs | 1.00 ms | 15.4 µs | differs | 280.4 µs |
| unicode-clean-chat (280 chars: clean, accents and emoji) | **1.48 µs** | 11.7 µs | 311.8 µs | 987.5 µs | 15.5 µs | 14.3 µs | 279.5 µs |
| unicode-match-chat (280 chars: one match, accents and emoji) | **2.84 µs** | 16.0 µs | 634.2 µs | 1.03 ms | 15.6 µs | 15.1 µs | 280.8 µs |
| fullwidth-chat (280 chars: one full-width match) | **7.51 µs** | 10.1 µs | differs | differs | differs | differs | differs |
| invisible-chat (280 chars: one match split by a zero-width space) | **9.20 µs** | 21.5 µs | differs | differs | differs | differs | 280.7 µs |
| separator-chat (280 chars: one match spelled with hyphens) | differs | **12.2 µs** | differs | 1.01 ms | 15.1 µs | differs | 278.8 µs |

#### Paragraph (4,000 characters)

| Input | indonesian-badwords | indonesian-badwords + evasion | @sideid/id-profanity-filter | @sideid/id-profanity-filter + split | @fldx/sopan | censorship-id | censorship-id + smart |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| clean-paragraph (4,000 chars: clean ASCII) | **4.79 µs** | 24.3 µs | 517.0 µs | 2.25 ms | 202.8 µs | 25.7 µs | 352.5 µs |
| unicode-clean-paragraph (4,000 chars: clean, accents and emoji) | **14.7 µs** | 157.7 µs | 510.8 µs | 2.46 ms | 210.0 µs | 25.4 µs | 354.3 µs |
| match-start-paragraph (4,000 chars: one match at the start) | **4.89 µs** | 27.5 µs | 1.06 ms | 2.33 ms | 202.7 µs | 26.3 µs | 368.6 µs |
| match-middle-paragraph (4,000 chars: one match at the middle) | **4.88 µs** | 27.3 µs | 1.06 ms | 2.36 ms | 203.0 µs | 26.4 µs | 374.6 µs |
| match-end-paragraph (4,000 chars: one match at the end) | **4.82 µs** | 27.4 µs | 1.06 ms | 2.32 ms | 202.7 µs | 26.4 µs | 363.9 µs |

#### Long text (64,000 characters)

| Input | indonesian-badwords | indonesian-badwords + evasion | @sideid/id-profanity-filter | @sideid/id-profanity-filter + split | @fldx/sopan | censorship-id | censorship-id + smart |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| clean-long (64,000 chars: clean ASCII) | **76.0 µs** | 389.5 µs | 3.97 ms | 21.32 ms | 3.71 ms | 208.2 µs | 1.54 ms |

#### Adversarial inputs

| Input | indonesian-badwords | indonesian-badwords + evasion | @sideid/id-profanity-filter | @sideid/id-profanity-filter + split | @fldx/sopan | censorship-id | censorship-id + smart |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| clean-long-token (64,000 chars: one unbroken 64,000-letter token) | **59.5 µs** | 387.5 µs | 4.06 ms | 10.04 ms | 1.40 ms | 121.0 µs | 412.8 µs |
| dense-paragraph (4,000 chars: a match every 7 characters) | **7.20 µs** | 32.1 µs | 4.47 ms | 7.67 ms | 212.7 µs | 193.7 µs | 506.2 µs |
| bang-dense-paragraph (4,000 chars: `!` repeated (no letters)) | 6.52 µs | 22.1 µs | 501.5 µs | 884.9 µs | **4.90 µs** | 14.4 µs | 7.7 s † |
| separator-run-paragraph (4,000 chars: letters joined by hyphens, no match) | **3.88 µs** | 34.9 µs | 476.8 µs | 913.3 µs | 70.3 µs | 14.3 µs | 382.1 µs |

### Locate

Equivalent calls: this package `find()`, `findProfanity()` (sopan), `detect()` (censorship-id). @sideid has no locate operation: `analyze()` returns matched words without offsets (verified by running).

#### Chat-sized (32 and 280 characters)

| Input | indonesian-badwords | indonesian-badwords + evasion | @sideid/id-profanity-filter | @sideid/id-profanity-filter + split | @fldx/sopan | censorship-id | censorship-id + smart |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| clean-short (32 chars: clean ASCII) | **0.13 µs** | 0.37 µs | n/a | n/a | 2.22 µs | 14.4 µs | 270.4 µs |
| clean-chat (280 chars: clean ASCII) | **0.57 µs** | 2.08 µs | n/a | n/a | 15.1 µs | 15.2 µs | 274.8 µs |
| match-chat (280 chars: one plain match in the middle) | **0.75 µs** | 2.62 µs | n/a | n/a | 15.3 µs | 15.5 µs | 275.7 µs |
| leet-chat (280 chars: one leetspeak match) | **5.59 µs** | 8.26 µs | n/a | n/a | 15.5 µs | differs | 276.0 µs |
| unicode-clean-chat (280 chars: clean, accents and emoji) | **1.64 µs** | 11.9 µs | n/a | n/a | 15.5 µs | 15.1 µs | 275.2 µs |
| unicode-match-chat (280 chars: one match, accents and emoji) | **2.91 µs** | 16.2 µs | n/a | n/a | 15.4 µs | 15.5 µs | 276.0 µs |
| fullwidth-chat (280 chars: one full-width match) | **7.40 µs** | 9.97 µs | n/a | n/a | differs | differs | differs |
| invisible-chat (280 chars: one match split by a zero-width space) | **9.17 µs** | 21.2 µs | n/a | n/a | differs | differs | 280.7 µs |
| separator-chat (280 chars: one match spelled with hyphens) | differs | **12.9 µs** | n/a | n/a | 15.1 µs | differs | 275.2 µs |

#### Paragraph (4,000 characters)

| Input | indonesian-badwords | indonesian-badwords + evasion | @sideid/id-profanity-filter | @sideid/id-profanity-filter + split | @fldx/sopan | censorship-id | censorship-id + smart |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| clean-paragraph (4,000 chars: clean ASCII) | **7.07 µs** | 25.9 µs | n/a | n/a | 204.4 µs | 26.6 µs | 346.8 µs |
| unicode-clean-paragraph (4,000 chars: clean, accents and emoji) | **15.9 µs** | 156.3 µs | n/a | n/a | 213.6 µs | 26.1 µs | 353.1 µs |
| match-start-paragraph (4,000 chars: one match at the start) | **7.23 µs** | 30.1 µs | n/a | n/a | 203.1 µs | 27.0 µs | 341.0 µs |
| match-middle-paragraph (4,000 chars: one match at the middle) | **7.29 µs** | 29.7 µs | n/a | n/a | 203.4 µs | 27.1 µs | 341.4 µs |
| match-end-paragraph (4,000 chars: one match at the end) | **7.24 µs** | 29.9 µs | n/a | n/a | 203.2 µs | 26.9 µs | 339.9 µs |

#### Long text (64,000 characters)

| Input | indonesian-badwords | indonesian-badwords + evasion | @sideid/id-profanity-filter | @sideid/id-profanity-filter + split | @fldx/sopan | censorship-id | censorship-id + smart |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| clean-long (64,000 chars: clean ASCII) | **112.4 µs** | 430.8 µs | n/a | n/a | 3.32 ms | 212.9 µs | 1.52 ms |

#### Adversarial inputs

| Input | indonesian-badwords | indonesian-badwords + evasion | @sideid/id-profanity-filter | @sideid/id-profanity-filter + split | @fldx/sopan | censorship-id | censorship-id + smart |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| clean-long-token (64,000 chars: one unbroken 64,000-letter token) | **60.8 µs** | 353.2 µs | n/a | n/a | 1.39 ms | 154.4 µs | 400.5 µs |
| dense-paragraph (4,000 chars: a match every 7 characters) | **55.9 µs** | 81.7 µs | n/a | n/a | 205.0 µs | 174.3 µs | 467.8 µs |
| bang-dense-paragraph (4,000 chars: `!` repeated (no letters)) | 5.39 µs | 21.8 µs | n/a | n/a | **4.84 µs** | 15.0 µs | 7.8 s † |
| separator-run-paragraph (4,000 chars: letters joined by hyphens, no match) | **10.8 µs** | 41.7 µs | n/a | n/a | 70.3 µs | 15.0 µs | 369.8 µs |

† Reduced protocol: one call took over 200 ms, so the cell is the median of three single calls on different inputs (not 31 calibrated batches), and only those three variants were checked against the expected result. Such a cell shows a package that degrades on that input, not a precise timing.

`differs`: at least one of the checked input variants returned something other than the expected result, so the cell is not timed. The variants and their results are in "Verdict disagreements".
<!-- benchmarks:end speed -->

### Where this package is slower

Generated from the same run: every measured speed cell where another package was
faster than `indonesian-badwords` under comparable options, followed by the
startup, memory and bundle-size measures where another configuration is lower
(load time, first-call time and bundle size are costs this package pays for its
dictionary and its optional features). The inputs with a large gap are the ones
to weigh when judging this package for your workload.

<!-- benchmarks:begin slower -->
**Default options against default options**

| Operation | Input | indonesian-badwords | Fastest other | Ratio |
| --- | --- | ---: | --- | ---: |
| Boolean check | bang-dense-paragraph (4,000 chars: `!` repeated (no letters)) | 6.50 µs | @fldx/sopan 4.73 µs | 1.4x |
| Censor | bang-dense-paragraph (4,000 chars: `!` repeated (no letters)) | 6.52 µs | @fldx/sopan 4.90 µs | 1.3x |
| Locate | bang-dense-paragraph (4,000 chars: `!` repeated (no letters)) | 5.39 µs | @fldx/sopan 4.84 µs | 1.1x |

**Evasion policy against the other packages' opt-in modes (sopan has no separate mode)**

| Operation | Input | indonesian-badwords + evasion | Fastest other | Ratio |
| --- | --- | ---: | --- | ---: |
| Boolean check | bang-dense-paragraph (4,000 chars: `!` repeated (no letters)) | 21.3 µs | @fldx/sopan 4.73 µs | 4.5x |
| Censor | unicode-match-chat (280 chars: one match, accents and emoji) | 16.0 µs | @fldx/sopan 15.6 µs | 1.0x |
| Censor | bang-dense-paragraph (4,000 chars: `!` repeated (no letters)) | 22.1 µs | @fldx/sopan 4.90 µs | 4.5x |
| Locate | unicode-match-chat (280 chars: one match, accents and emoji) | 16.2 µs | @fldx/sopan 15.4 µs | 1.0x |
| Locate | bang-dense-paragraph (4,000 chars: `!` repeated (no letters)) | 21.8 µs | @fldx/sopan 4.84 µs | 4.5x |

**Startup, memory and bundle size: where another configuration is lower**

| Measure | This package | Value | Lower in |
| --- | --- | ---: | --- |
| Load and construct | indonesian-badwords | 1.97 ms | censorship-id + smart 0.98 ms; censorship-id 0.98 ms; @fldx/sopan 1.33 ms |
| First clean boolean check | indonesian-badwords | 0.87 ms | @fldx/sopan 0.12 ms; censorship-id 0.61 ms |
| Retained JS heap after load | indonesian-badwords | 0.3 MiB | censorship-id 0.1 MiB; @fldx/sopan 0.1 MiB; censorship-id + smart 0.2 MiB |
| Load and construct | indonesian-badwords + evasion | 4.88 ms | censorship-id + smart 0.98 ms; censorship-id 0.98 ms; @fldx/sopan 1.33 ms; @sideid/id-profanity-filter + split 2.14 ms; @sideid/id-profanity-filter 2.15 ms |
| First clean boolean check | indonesian-badwords + evasion | 2.77 ms | @fldx/sopan 0.12 ms; censorship-id 0.61 ms |
| Retained JS heap after load | indonesian-badwords + evasion | 0.8 MiB | censorship-id 0.1 MiB; @fldx/sopan 0.1 MiB; censorship-id + smart 0.2 MiB |
| Bundle, minified | indonesian-badwords (default import) | 50,410 B | @fldx/sopan 3,553 B; censorship-id 8,641 B |
| Bundle, gzip level 9 | indonesian-badwords (default import) | 17,375 B | @fldx/sopan 1,622 B; censorship-id 2,006 B; @sideid/id-profanity-filter 13,142 B |
| Bundle, minified | indonesian-badwords + evasion + fuzzy | 84,710 B | @fldx/sopan 3,553 B; censorship-id 8,641 B; @sideid/id-profanity-filter 63,083 B |
| Bundle, gzip level 9 | indonesian-badwords + evasion + fuzzy | 28,620 B | @fldx/sopan 1,622 B; censorship-id 2,006 B; @sideid/id-profanity-filter 13,142 B |
<!-- benchmarks:end slower -->

## Correctness

### Verdict disagreements

A disagreement means a package returned a different result from the expected
one on a constructed input: a boolean for the boolean check, a changed or
unchanged text for censor, and the number of occurrences for locate. The
expected value is the one a reader of the input would assign (a clean sentence
has no match; a planted `goblok`, `kontol` or a spelled-out variant is one
occurrence). Whether a package should detect a variant (for example, one that
requires opt-in options) is a product decision, not a defect, but it changes
what the speed numbers mean, so it is listed.

Every row below holds for all the checked variants unless it says otherwise.
For example, `@sideid/id-profanity-filter` with `detectSplit: true` flags the
clean sentences used here (they begin `Pesanan sudah sampai. Terima kasih ...`)
in all 257 variants, with `analyze().matches` equal to `["asu"]` (verified by
running); the same package without the option does not. Whether that is a false
positive or an accepted trade-off of split detection is for that package's
users to judge; it is listed because it makes those cells incomparable.

<!-- benchmarks:begin disagreements -->
| Package | Operation | Input | Expected | Got |
| --- | --- | --- | --- | --- |
| indonesian-badwords | Boolean check | separator-chat | true | false (all 257 variants) |
| indonesian-badwords | Censor | separator-chat | text changed | text unchanged (all 257 variants) |
| indonesian-badwords | Locate | separator-chat | 1 occurrence | 0 occurrences (all 257 variants) |
| @sideid/id-profanity-filter | Boolean check | fullwidth-chat | true | false (all 257 variants) |
| @sideid/id-profanity-filter | Censor | fullwidth-chat | text changed | text unchanged (all 257 variants) |
| @sideid/id-profanity-filter | Censor | invisible-chat | text changed | text unchanged (all 257 variants) |
| @sideid/id-profanity-filter | Censor | separator-chat | text changed | text unchanged (all 257 variants) |
| @sideid/id-profanity-filter + split | Boolean check | clean-short | false | true (all 257 variants) |
| @sideid/id-profanity-filter + split | Boolean check | clean-chat | false | true (all 257 variants) |
| @sideid/id-profanity-filter + split | Boolean check | unicode-clean-chat | false | true (all 257 variants) |
| @sideid/id-profanity-filter + split | Boolean check | clean-paragraph | false | true (all 257 variants) |
| @sideid/id-profanity-filter + split | Boolean check | unicode-clean-paragraph | false | true (all 257 variants) |
| @sideid/id-profanity-filter + split | Boolean check | clean-long | false | true (all 257 variants) |
| @sideid/id-profanity-filter + split | Censor | fullwidth-chat | text changed | text unchanged (all 257 variants) |
| @sideid/id-profanity-filter + split | Censor | invisible-chat | text changed | text unchanged (all 257 variants) |
| @fldx/sopan | Boolean check | fullwidth-chat | true | false (all 257 variants) |
| @fldx/sopan | Boolean check | invisible-chat | true | false (all 257 variants) |
| @fldx/sopan | Censor | fullwidth-chat | text changed | text unchanged (all 257 variants) |
| @fldx/sopan | Censor | invisible-chat | text changed | text unchanged (all 257 variants) |
| @fldx/sopan | Locate | fullwidth-chat | 1 occurrence | 0 occurrences (all 257 variants) |
| @fldx/sopan | Locate | invisible-chat | 1 occurrence | 0 occurrences (all 257 variants) |
| censorship-id | Boolean check | leet-chat | true | false (all 257 variants) |
| censorship-id | Boolean check | fullwidth-chat | true | false (all 257 variants) |
| censorship-id | Boolean check | invisible-chat | true | false (all 257 variants) |
| censorship-id | Boolean check | separator-chat | true | false (all 257 variants) |
| censorship-id | Censor | leet-chat | text changed | text unchanged (all 257 variants) |
| censorship-id | Censor | fullwidth-chat | text changed | text unchanged (all 257 variants) |
| censorship-id | Censor | invisible-chat | text changed | text unchanged (all 257 variants) |
| censorship-id | Censor | separator-chat | text changed | text unchanged (all 257 variants) |
| censorship-id | Locate | leet-chat | 1 occurrence | 0 occurrences (all 257 variants) |
| censorship-id | Locate | fullwidth-chat | 1 occurrence | 0 occurrences (all 257 variants) |
| censorship-id | Locate | invisible-chat | 1 occurrence | 0 occurrences (all 257 variants) |
| censorship-id | Locate | separator-chat | 1 occurrence | 0 occurrences (all 257 variants) |
| censorship-id + smart | Boolean check | fullwidth-chat | true | false (all 257 variants) |
| censorship-id + smart | Censor | fullwidth-chat | text changed | text unchanged (all 257 variants) |
| censorship-id + smart | Locate | fullwidth-chat | 1 occurrence | 0 occurrences (all 257 variants) |
<!-- benchmarks:end disagreements -->

### Behaviour probes

Each cell is the result of calling the installed package on one planted
sentence with its boolean check. Typo tolerance in this package is the opt-in
`/fuzzy` policy, which is not part of the speed columns above (its cost is in
the [performance notes](performance.md)).

<!-- benchmarks:begin probes -->
| Behaviour | indonesian-badwords | indonesian-badwords + evasion | @sideid/id-profanity-filter | @sideid/id-profanity-filter + split | @fldx/sopan | censorship-id | censorship-id + smart |
| --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Plain match (`goblok`) (verified by running) | flagged | flagged | flagged | flagged | flagged | flagged | flagged |
| Leetspeak (`g0bl0k`) (verified by running) | flagged | flagged | flagged | flagged | flagged | not flagged | flagged |
| Full-width letters (`ＧＯＢＬＯＫ`) (verified by running) | flagged | flagged | not flagged | not flagged | not flagged | not flagged | not flagged |
| Zero-width space inside a word (verified by running) | flagged | flagged | flagged | flagged | not flagged | not flagged | flagged |
| Hyphen-separated letters (`k-o-n-t-o-l`) (verified by running) | not flagged | flagged | flagged | flagged | flagged | not flagged | flagged |
| Repeated letters (`gooobloook`) (verified by running) | not flagged | flagged | not flagged | not flagged | flagged | not flagged | flagged |
| One-letter typo (`goblox`) (verified by running) | not flagged | not flagged | not flagged | not flagged | not flagged | not flagged | not flagged |
| Clean sentence not flagged (control) (verified by running) | not flagged | not flagged | not flagged | flagged | not flagged | not flagged | not flagged |
<!-- benchmarks:end probes -->

## Accuracy

This section scores every compared configuration on the package's evaluation corpus. Read
the limits first; they decide how much the numbers can support.

- **A small constructed corpus, labelled by the maintainer.** The cases were drafted by an AI
  agent and labelled by the maintainer as a single native-speaker reviewer, with no second
  annotator and no agreement statistic. It is not a sample of real chat and it is not a
  population estimate. See [accuracy.md](accuracy.md) for how it was built and
  [evaluation-protocol.md](evaluation-protocol.md) for the labelling rules and the split.
- **The labels follow this package's labelling policy.** For example, quoted or reported
  profanity is labelled `uncertain` and never scored, friendly exclamations of listed words
  are labelled `flag`, and an ordinary word that is also a listed term is labelled `benign`
  when it is used literally. Another package may target a different definition of
  profanity, so a low score here can mean "a different policy", not "a worse filter".
- **Every package is scored the same way.** The corpus runs through [`evaluate()`](guides/evaluation.md)
  with a `{ find }` adapter per package (stored in `benchmarks/comparison.json`). A package
  with a locate operation is scored on its own offsets. A package without one has
  `isProfane()` decide, and a profane text becomes one whole-text location, so only the
  case-level numbers (precision, recall, benign false-positive rate) mean anything and span
  recall is `n/a`.
- **Default and opt-in modes as configured above.** The columns are the same configurations as
  the speed tables, plus this package's `tolerant` recipe from the README. Opt-in modes trade
  more recall for more false positives; compare the false-positive column too.
- **Never speed as accuracy.** Nothing in the speed tables says anything about these results,
  and nothing here says anything about speed.
- **Small strata.** A figure marked † has fewer than 10 cases behind it. Every rate shows its
  count `n` and a 95% Wilson interval, which is wide at these sizes: differences smaller than
  the intervals are not evidence that one package is better.

<!-- benchmarks:begin accuracyCorpus -->
Corpus: `evaluation/corpus.json`, SHA-256 `b4b35fd0c2d7e408d31c83bec92af5f897017116ff99d51bec04782e73b70c7f`: 158 cases, of which 152 are scored (flag or benign) and 6 are `uncertain` and never scored. Labels: The maintainer, as a single native-speaker reviewer.
<!-- benchmarks:end accuracyCorpus -->

The corpus hash is stored in `benchmarks/comparison.json`; `npm run benchmark:compare --
--check` fails if `evaluation/corpus.json` changes without a new run.

### Holdout

The holdout is 30% of the case families, chosen by a pinned, salted hash; the protocol forbids
tuning on it (rule T8), so it is the figure to read first.

<!-- benchmarks:begin accuracyHoldout -->
Scored cases: 26 flag, 20 benign.

| Configuration | Precision | Recall | Benign false-positive rate | Span recall |
| --- | --- | --- | --- | --- |
| indonesian-badwords | 95% (76%–99%) 19/20 | 73% (54%–86%) 19/26 | 5% (1%–24%) 1/20 | 74% (55%–87%) 20/27 |
| indonesian-badwords + evasion | 95% (76%–99%) 19/20 | 73% (54%–86%) 19/26 | 5% (1%–24%) 1/20 | 74% (55%–87%) 20/27 |
| indonesian-badwords + README `tolerant` | 79% (60%–91%) 19/24 | 73% (54%–86%) 19/26 | 25% (11%–47%) 5/20 | 74% (55%–87%) 20/27 |
| @sideid/id-profanity-filter | 82% (59%–94%) 14/17 | 54% (35%–71%) 14/26 | 15% (5%–36%) 3/20 | n/a |
| @sideid/id-profanity-filter + split | 71% (51%–85%) 17/24 | 65% (46%–81%) 17/26 | 35% (18%–57%) 7/20 | n/a |
| @fldx/sopan | 86% (60%–96%) 12/14 | 46% (29%–65%) 12/26 | 10% (3%–30%) 2/20 | 44% (28%–63%) 12/27 |
| censorship-id | 89% (56%–98%) 8/9 † | 31% (17%–50%) 8/26 | 5% (1%–24%) 1/20 | 30% (16%–48%) 8/27 |
| censorship-id + smart | 92% (65%–99%) 11/12 | 42% (26%–61%) 11/26 | 5% (1%–24%) 1/20 | 41% (25%–59%) 11/27 |
<!-- benchmarks:end accuracyHoldout -->

### All scored cases

Dev and holdout together. The protocol says changes to this package are designed and tuned
against the dev split, so this figure is less independent of the package than the holdout.

<!-- benchmarks:begin accuracyAll -->
Scored cases: 85 flag, 67 benign.

| Configuration | Precision | Recall | Benign false-positive rate | Span recall | Uncertain cases flagged |
| --- | --- | --- | --- | --- | --- |
| indonesian-badwords | 82% (71%–90%) 51/62 | 60% (49%–70%) 51/85 | 16% (9%–27%) 11/67 | 60% (50%–70%) 52/86 | 4 of 6 |
| indonesian-badwords + evasion | 83% (73%–90%) 55/66 | 65% (54%–74%) 55/85 | 16% (9%–27%) 11/67 | 64% (53%–73%) 55/86 | 4 of 6 |
| indonesian-badwords + README `tolerant` | 70% (60%–78%) 63/90 | 74% (64%–82%) 63/85 | 40% (29%–52%) 27/67 | 73% (63%–81%) 63/86 | 5 of 6 |
| @sideid/id-profanity-filter | 71% (58%–82%) 37/52 | 44% (34%–54%) 37/85 | 22% (14%–34%) 15/67 | n/a | 4 of 6 |
| @sideid/id-profanity-filter + split | 63% (52%–73%) 50/79 | 59% (48%–69%) 50/85 | 43% (32%–55%) 29/67 | n/a | 5 of 6 |
| @fldx/sopan | 70% (58%–79%) 48/69 | 56% (46%–67%) 48/85 | 31% (22%–43%) 21/67 | 55% (44%–65%) 47/86 | 5 of 6 |
| censorship-id | 67% (49%–81%) 20/30 | 24% (16%–34%) 20/85 | 15% (8%–25%) 10/67 | 22% (15%–32%) 19/86 | 4 of 6 |
| censorship-id + smart | 77% (63%–87%) 34/44 | 40% (30%–51%) 34/85 | 15% (8%–25%) 10/67 | 38% (29%–49%) 33/86 | 4 of 6 |
<!-- benchmarks:end accuracyAll -->

### Where another configuration does better

Compared with this package's default configuration, on the measures above. Differences inside
the intervals shown are within the noise of this small corpus.

<!-- benchmarks:begin accuracyBetter -->
| Split | Configuration | Better than this package's default on |
| --- | --- | --- |
| all cases | indonesian-badwords + evasion | higher recall (65% against 60%); higher precision (83% against 82%) |
| all cases | indonesian-badwords + README `tolerant` | higher recall (74% against 60%) |
| all cases | censorship-id | lower benign false-positive rate (15% against 16%) |
| all cases | censorship-id + smart | lower benign false-positive rate (15% against 16%) |
<!-- benchmarks:end accuracyBetter -->

## Bundle size

Browser bundle of the default checker API with esbuild (ES2022, minified ES
module, gzip level 9). Dictionaries and APIs differ, so these sizes compare
what each package ships, not equal functionality. The second row of this
package adds the optional evasion and fuzzy entrypoints. Minified sizes do not
depend on the Node.js version, but gzip sizes do: they were produced here with
Node.js and zlib as listed in the Environment table, and the same default import
gzips to 13,099 B (rather than 13,022 B) with the zlib of Node.js 22 and 24, so
read gzip figures as accurate to about one percent.

<!-- benchmarks:begin bundles -->
| Import | Minified | Gzip level 9 (zlib 1.4) |
| --- | ---: | ---: |
| indonesian-badwords (default import) | 50,410 B (49.2 KB) | 17,375 B (17.0 KB) |
| indonesian-badwords + evasion + fuzzy | 84,710 B (82.7 KB) | 28,620 B (27.9 KB) |
| @sideid/id-profanity-filter | 63,083 B (61.6 KB) | 13,142 B (12.8 KB) |
| @fldx/sopan | 3,553 B (3.5 KB) | 1,622 B (1.6 KB) |
| censorship-id | 8,641 B (8.4 KB) | 2,006 B (2.0 KB) |
<!-- benchmarks:end bundles -->

## Startup and memory

Single observations in a fresh process per package, excluding Node.js startup:
loading and constructing the checker; the first clean boolean check, which is
each package's own call (`flag()`, `isProfane()` or `containsProfanity()`, see
the Speed section); the JS heap retained after a forced GC taken right after
that first call, minus the same process's heap before the package was loaded
(before any benchmark workload runs); and the whole-process peak resident
memory. The peak includes Node.js itself, the benchmark harness and all
workloads of the run; it is not the memory cost of the library alone.

<!-- benchmarks:begin startup -->
| Package | Load and construct | First clean boolean check (own call) | Retained JS heap after load | Process peak RSS |
| --- | ---: | ---: | ---: | ---: |
| indonesian-badwords | 1.97 ms | 0.87 ms | 0.3 MiB | 202 MiB |
| indonesian-badwords + evasion | 4.88 ms | 2.77 ms | 0.8 MiB | 214 MiB |
| @sideid/id-profanity-filter | 2.15 ms | 4.50 ms | 1.2 MiB | 193 MiB |
| @sideid/id-profanity-filter + split | 2.14 ms | 27.92 ms | 2.6 MiB | 213 MiB |
| @fldx/sopan | 1.33 ms | 0.12 ms | 0.1 MiB | 190 MiB |
| censorship-id | 0.98 ms | 0.61 ms | 0.1 MiB | 189 MiB |
| censorship-id + smart | 0.98 ms | 6.07 ms | 0.2 MiB | 192 MiB |
<!-- benchmarks:end startup -->

## Features

Cells marked "verified by running" are produced by the script by calling the
installed package or reading its installed manifest. Cells marked "documented"
restate the package's own README at the pinned version; "not described" means
the README does not mention the capability, not that the package lacks it.

<!-- benchmarks:begin features -->
| Capability | indonesian-badwords | @sideid/id-profanity-filter | @fldx/sopan | censorship-id |
| --- | --- | --- | --- | --- |
| Locates matches with offsets (verified by running) | yes | no | yes | yes |
| Replaces matched text (`dasar goblok kamu` censored) (verified by running) | yes: `dasar *** kamu` | yes: `dasar ****** kamu` | yes: `dasar *** kamu` | yes: `dasar ****** kamu` |
| Zero runtime dependencies (installed manifest) (verified by running) | yes | yes | yes | yes |
| Ships TypeScript declarations (installed manifest) (verified by running) | yes | yes | yes | yes |
| Severity or category in results (documented) | yes: `classify()` in `/metadata` | yes: severity score, categories | not described | yes: severity, category |
| Region labels in results (documented) | yes: region IDs in `/metadata` | yes: regions | not described | not described |
| Allow list or exceptions (documented) | yes: `allowPhrases`, `ignoreRanges` | yes: whitelist | not described | yes: `allowedWords` |
| Custom dictionary (documented) | yes: `dictionary` option | yes: `wordList` | yes: `createFilter`, `addWords` | yes: `customWords`, `addWords` |
| Why a span matched (provenance) (documented) | yes: `via` on `find()`/`analyze()` | not described | normalized token in `findProfanity()` | not described |
| Opt-in typo tolerance (documented) | yes: `/fuzzy` | yes: similarity, Levenshtein | not described | not described |
<!-- benchmarks:end features -->

<!-- benchmarks:begin featureNotes -->
@sideid/id-profanity-filter has `analyzeWithContext(text, windowSize)`, but its `position` is the span of the context window, not of the match (verified by running: for `satu dua tiga anjing empat lima enam` with window 1 the match `anjing` is at 14-20 and the reported position is 9-26, the span of `tiga anjing empat`). The "Locates matches with offsets" row therefore says "no".
<!-- benchmarks:end featureNotes -->

## Reproduce

From a repository checkout with Node.js 22 or newer:

```bash
npm ci
npm run benchmark:compare -- --quick   # smoke run, nothing is written
npm run benchmark:compare -- --write   # full run; updates the JSON and this page's tables
npm run benchmark:compare -- --check   # verify this page against the checked JSON
```

The run installs the pinned packages into a temporary directory with lifecycle
scripts disabled, then removes it. No project dependency or lockfile changes.
Use a quiet machine and no other heavy processes. To regression-test this
package against a previous release, use the paired timing tool described in
[performance.md](performance.md#compare-two-builds) instead.
