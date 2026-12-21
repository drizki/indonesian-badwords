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
| This package | indonesian-badwords 2.8.0 (the 2.8.0 runtime, built from the repository working tree) |
| @sideid/id-profanity-filter | 1.13.0 (latest on npm on 2026-10-30) |
| @fldx/sopan | 1.0.1 (latest on npm on 2026-10-30) |
| censorship-id | 2.0.3 (latest on npm on 2026-10-30) |
| Command | `npm run benchmark:compare -- --write` |
<!-- benchmarks:end environment -->

Compared configurations (the column titles used below):

<!-- benchmarks:begin configurations -->
| Column | Package | Effective options |
| --- | --- | --- |
| indonesian-badwords | indonesian-badwords@2.8.0 | defaults (word mode, standard normalization, leetspeak folding) |
| indonesian-badwords + evasion | indonesian-badwords@2.8.0 | `boundedEvasion`: single separators `- _ . *`, up to 2 repeated letters per letter |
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
| clean-short (32 chars: clean ASCII) | **0.09 µs** | 0.38 µs | 278.7 µs | differs | 2.21 µs | 14.8 µs | 287.3 µs |
| clean-chat (280 chars: clean ASCII) | **0.40 µs** | 2.06 µs | 299.9 µs | differs | 15.0 µs | 15.2 µs | 290.8 µs |
| match-chat (280 chars: one plain match in the middle) | **0.31 µs** | 2.31 µs | 305.4 µs | 510.5 µs | 15.2 µs | 15.6 µs | 292.4 µs |
| leet-chat (280 chars: one leetspeak match) | **3.70 µs** | 6.55 µs | 303.8 µs | 513.1 µs | 15.1 µs | differs | 296.2 µs |
| unicode-clean-chat (280 chars: clean, accents and emoji) | **1.45 µs** | 12.1 µs | 299.5 µs | differs | 15.7 µs | 15.1 µs | 293.4 µs |
| unicode-match-chat (280 chars: one match, accents and emoji) | **2.33 µs** | 15.4 µs | 305.7 µs | 526.7 µs | 15.7 µs | 15.4 µs | 293.2 µs |
| fullwidth-chat (280 chars: one full-width match) | **5.62 µs** | 8.35 µs | differs | 517.8 µs | differs | differs | differs |
| invisible-chat (280 chars: one match split by a zero-width space) | **7.31 µs** | 19.5 µs | 298.4 µs | 523.5 µs | differs | differs | 295.6 µs |
| separator-chat (280 chars: one match spelled with hyphens) | differs | **9.47 µs** | 300.5 µs | 503.7 µs | 15.1 µs | differs | 297.3 µs |

#### Paragraph (4,000 characters)

| Input | indonesian-badwords | indonesian-badwords + evasion | @sideid/id-profanity-filter | @sideid/id-profanity-filter + split | @fldx/sopan | censorship-id | censorship-id + smart |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| clean-paragraph (4,000 chars: clean ASCII) | **4.78 µs** | 26.0 µs | 513.3 µs | differs | 204.2 µs | 26.4 µs | 361.8 µs |
| unicode-clean-paragraph (4,000 chars: clean, accents and emoji) | **14.6 µs** | 154.7 µs | 505.7 µs | differs | 216.8 µs | 26.0 µs | 367.2 µs |
| match-start-paragraph (4,000 chars: one match at the start) | **1.57 µs** | 23.3 µs | 523.4 µs | 1.16 ms | 201.6 µs | 26.8 µs | 358.5 µs |
| match-middle-paragraph (4,000 chars: one match at the middle) | **3.17 µs** | 26.5 µs | 528.1 µs | 1.17 ms | 200.6 µs | 26.6 µs | 366.5 µs |
| match-end-paragraph (4,000 chars: one match at the end) | **4.75 µs** | 29.4 µs | 521.1 µs | 1.16 ms | 201.2 µs | 26.9 µs | 366.1 µs |

#### Long text (64,000 characters)

| Input | indonesian-badwords | indonesian-badwords + evasion | @sideid/id-profanity-filter | @sideid/id-profanity-filter + split | @fldx/sopan | censorship-id | censorship-id + smart |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| clean-long (64,000 chars: clean ASCII) | **76.8 µs** | 414.2 µs | 3.95 ms | differs | 3.26 ms | 216.4 µs | 1.50 ms |

#### Adversarial inputs

| Input | indonesian-badwords | indonesian-badwords + evasion | @sideid/id-profanity-filter | @sideid/id-profanity-filter + split | @fldx/sopan | censorship-id | censorship-id + smart |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| clean-long-token (64,000 chars: one unbroken 64,000-letter token) | **59.1 µs** | 358.7 µs | 3.95 ms | 9.89 ms | 1.36 ms | 139.3 µs | 406.1 µs |
| dense-paragraph (4,000 chars: a match every 7 characters) | **1.57 µs** | 26.4 µs | 2.13 ms | 3.76 ms | 209.0 µs | 174.1 µs | 482.7 µs |
| bang-dense-paragraph (4,000 chars: `!` repeated (no letters)) | 6.46 µs | 22.4 µs | 494.5 µs | 857.5 µs | **4.74 µs** | 14.8 µs | 7.7 s † |
| separator-run-paragraph (4,000 chars: letters joined by hyphens, no match) | **3.95 µs** | 42.8 µs | 479.2 µs | 888.9 µs | 69.3 µs | 14.8 µs | 362.2 µs |

### Censor

Equivalent calls: this package `censor(text)`, `filter(text).filtered` (@sideid), `clean()` (sopan), `censorId()` (censorship-id).

#### Chat-sized (32 and 280 characters)

| Input | indonesian-badwords | indonesian-badwords + evasion | @sideid/id-profanity-filter | @sideid/id-profanity-filter + split | @fldx/sopan | censorship-id | censorship-id + smart |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| clean-short (32 chars: clean ASCII) | **0.11 µs** | 0.38 µs | 276.2 µs | 838.2 µs | 2.22 µs | 13.5 µs | 282.2 µs |
| clean-chat (280 chars: clean ASCII) | **0.44 µs** | 1.98 µs | 296.6 µs | 986.1 µs | 14.8 µs | 14.2 µs | 286.5 µs |
| match-chat (280 chars: one plain match in the middle) | **0.46 µs** | 2.29 µs | 609.4 µs | 1.02 ms | 15.4 µs | 14.9 µs | 288.2 µs |
| leet-chat (280 chars: one leetspeak match) | **5.68 µs** | 8.33 µs | 610.1 µs | 1.01 ms | 15.5 µs | differs | 284.0 µs |
| unicode-clean-chat (280 chars: clean, accents and emoji) | **1.47 µs** | 11.7 µs | 299.2 µs | 999.4 µs | 15.6 µs | 14.2 µs | 284.0 µs |
| unicode-match-chat (280 chars: one match, accents and emoji) | **2.85 µs** | 15.7 µs | 612.8 µs | 1.03 ms | 15.7 µs | 15.0 µs | 286.0 µs |
| fullwidth-chat (280 chars: one full-width match) | **7.42 µs** | 10.1 µs | differs | differs | differs | differs | differs |
| invisible-chat (280 chars: one match split by a zero-width space) | **9.18 µs** | 21.1 µs | differs | differs | differs | differs | 285.7 µs |
| separator-chat (280 chars: one match spelled with hyphens) | differs | **12.0 µs** | differs | 996.8 µs | 15.1 µs | differs | 285.6 µs |

#### Paragraph (4,000 characters)

| Input | indonesian-badwords | indonesian-badwords + evasion | @sideid/id-profanity-filter | @sideid/id-profanity-filter + split | @fldx/sopan | censorship-id | censorship-id + smart |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| clean-paragraph (4,000 chars: clean ASCII) | **4.84 µs** | 24.7 µs | 515.6 µs | 2.25 ms | 205.4 µs | 25.8 µs | 354.4 µs |
| unicode-clean-paragraph (4,000 chars: clean, accents and emoji) | **14.7 µs** | 152.7 µs | 505.5 µs | 2.45 ms | 212.7 µs | 25.3 µs | 361.9 µs |
| match-start-paragraph (4,000 chars: one match at the start) | **4.93 µs** | 27.9 µs | 1.06 ms | 2.31 ms | 202.1 µs | 26.3 µs | 360.7 µs |
| match-middle-paragraph (4,000 chars: one match at the middle) | **4.94 µs** | 28.0 µs | 1.04 ms | 2.35 ms | 203.1 µs | 26.5 µs | 357.7 µs |
| match-end-paragraph (4,000 chars: one match at the end) | **4.92 µs** | 27.2 µs | 1.05 ms | 2.32 ms | 201.0 µs | 26.4 µs | 358.4 µs |

#### Long text (64,000 characters)

| Input | indonesian-badwords | indonesian-badwords + evasion | @sideid/id-profanity-filter | @sideid/id-profanity-filter + split | @fldx/sopan | censorship-id | censorship-id + smart |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| clean-long (64,000 chars: clean ASCII) | **76.7 µs** | 398.6 µs | 3.94 ms | 21.26 ms | 3.35 ms | 211.6 µs | 1.49 ms |

#### Adversarial inputs

| Input | indonesian-badwords | indonesian-badwords + evasion | @sideid/id-profanity-filter | @sideid/id-profanity-filter + split | @fldx/sopan | censorship-id | censorship-id + smart |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| clean-long-token (64,000 chars: one unbroken 64,000-letter token) | **59.1 µs** | 380.1 µs | 3.95 ms | 10.01 ms | 1.38 ms | 136.4 µs | 410.9 µs |
| dense-paragraph (4,000 chars: a match every 7 characters) | **7.16 µs** | 32.7 µs | 4.38 ms | 7.66 ms | 204.1 µs | 185.0 µs | 495.8 µs |
| bang-dense-paragraph (4,000 chars: `!` repeated (no letters)) | 5.63 µs | 22.7 µs | 500.4 µs | 883.1 µs | **4.77 µs** | 14.2 µs | 7.7 s † |
| separator-run-paragraph (4,000 chars: letters joined by hyphens, no match) | **4.01 µs** | 35.9 µs | 471.5 µs | 907.0 µs | 71.8 µs | 14.2 µs | 365.9 µs |

### Locate

Equivalent calls: this package `find()`, `findProfanity()` (sopan), `detect()` (censorship-id). @sideid has no locate operation: `analyze()` returns matched words without offsets (verified by running).

#### Chat-sized (32 and 280 characters)

| Input | indonesian-badwords | indonesian-badwords + evasion | @sideid/id-profanity-filter | @sideid/id-profanity-filter + split | @fldx/sopan | censorship-id | censorship-id + smart |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| clean-short (32 chars: clean ASCII) | **0.13 µs** | 0.43 µs | n/a | n/a | 2.20 µs | 14.5 µs | 284.2 µs |
| clean-chat (280 chars: clean ASCII) | **0.62 µs** | 2.31 µs | n/a | n/a | 14.8 µs | 15.3 µs | 285.6 µs |
| match-chat (280 chars: one plain match in the middle) | **0.83 µs** | 2.68 µs | n/a | n/a | 15.1 µs | 15.6 µs | 289.5 µs |
| leet-chat (280 chars: one leetspeak match) | **5.46 µs** | 8.05 µs | n/a | n/a | 15.3 µs | differs | 286.1 µs |
| unicode-clean-chat (280 chars: clean, accents and emoji) | **1.61 µs** | 11.8 µs | n/a | n/a | 15.8 µs | 15.3 µs | 287.7 µs |
| unicode-match-chat (280 chars: one match, accents and emoji) | **2.80 µs** | 15.8 µs | n/a | n/a | 15.8 µs | 15.6 µs | 294.3 µs |
| fullwidth-chat (280 chars: one full-width match) | **7.33 µs** | 10.1 µs | n/a | n/a | differs | differs | differs |
| invisible-chat (280 chars: one match split by a zero-width space) | **9.01 µs** | 21.2 µs | n/a | n/a | differs | differs | 287.1 µs |
| separator-chat (280 chars: one match spelled with hyphens) | differs | **12.7 µs** | n/a | n/a | 15.2 µs | differs | 286.5 µs |

#### Paragraph (4,000 characters)

| Input | indonesian-badwords | indonesian-badwords + evasion | @sideid/id-profanity-filter | @sideid/id-profanity-filter + split | @fldx/sopan | censorship-id | censorship-id + smart |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| clean-paragraph (4,000 chars: clean ASCII) | **7.10 µs** | 26.7 µs | n/a | n/a | 202.4 µs | 26.8 µs | 355.7 µs |
| unicode-clean-paragraph (4,000 chars: clean, accents and emoji) | **16.0 µs** | 154.2 µs | n/a | n/a | 214.6 µs | 26.4 µs | 360.3 µs |
| match-start-paragraph (4,000 chars: one match at the start) | **7.29 µs** | 30.2 µs | n/a | n/a | 200.9 µs | 27.2 µs | 369.9 µs |
| match-middle-paragraph (4,000 chars: one match at the middle) | **7.40 µs** | 30.2 µs | n/a | n/a | 201.0 µs | 27.2 µs | 356.3 µs |
| match-end-paragraph (4,000 chars: one match at the end) | **7.38 µs** | 30.3 µs | n/a | n/a | 201.2 µs | 27.1 µs | 348.8 µs |

#### Long text (64,000 characters)

| Input | indonesian-badwords | indonesian-badwords + evasion | @sideid/id-profanity-filter | @sideid/id-profanity-filter + split | @fldx/sopan | censorship-id | censorship-id + smart |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| clean-long (64,000 chars: clean ASCII) | **111.5 µs** | 434.1 µs | n/a | n/a | 3.35 ms | 213.4 µs | 1.49 ms |

#### Adversarial inputs

| Input | indonesian-badwords | indonesian-badwords + evasion | @sideid/id-profanity-filter | @sideid/id-profanity-filter + split | @fldx/sopan | censorship-id | censorship-id + smart |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| clean-long-token (64,000 chars: one unbroken 64,000-letter token) | **60.9 µs** | 386.2 µs | n/a | n/a | 1.34 ms | 154.4 µs | 408.9 µs |
| dense-paragraph (4,000 chars: a match every 7 characters) | **56.9 µs** | 81.0 µs | n/a | n/a | 207.6 µs | 174.0 µs | 482.4 µs |
| bang-dense-paragraph (4,000 chars: `!` repeated (no letters)) | 6.51 µs | 20.9 µs | n/a | n/a | **4.75 µs** | 15.2 µs | 7.7 s † |
| separator-run-paragraph (4,000 chars: letters joined by hyphens, no match) | **11.3 µs** | 43.1 µs | n/a | n/a | 72.0 µs | 15.2 µs | 361.9 µs |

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
| Boolean check | bang-dense-paragraph (4,000 chars: `!` repeated (no letters)) | 6.46 µs | @fldx/sopan 4.74 µs | 1.4x |
| Censor | bang-dense-paragraph (4,000 chars: `!` repeated (no letters)) | 5.63 µs | @fldx/sopan 4.77 µs | 1.2x |
| Locate | bang-dense-paragraph (4,000 chars: `!` repeated (no letters)) | 6.51 µs | @fldx/sopan 4.75 µs | 1.4x |

**Evasion policy against the other packages' opt-in modes (sopan has no separate mode)**

| Operation | Input | indonesian-badwords + evasion | Fastest other | Ratio |
| --- | --- | ---: | --- | ---: |
| Boolean check | bang-dense-paragraph (4,000 chars: `!` repeated (no letters)) | 22.4 µs | @fldx/sopan 4.74 µs | 4.7x |
| Censor | unicode-match-chat (280 chars: one match, accents and emoji) | 15.7 µs | @fldx/sopan 15.7 µs | 1.0x |
| Censor | bang-dense-paragraph (4,000 chars: `!` repeated (no letters)) | 22.7 µs | @fldx/sopan 4.77 µs | 4.8x |
| Locate | bang-dense-paragraph (4,000 chars: `!` repeated (no letters)) | 20.9 µs | @fldx/sopan 4.75 µs | 4.4x |

**Startup, memory and bundle size: where another configuration is lower**

| Measure | This package | Value | Lower in |
| --- | --- | ---: | --- |
| Load and construct | indonesian-badwords | 1.98 ms | censorship-id + smart 0.97 ms; censorship-id 1.00 ms; @fldx/sopan 1.33 ms |
| First clean boolean check | indonesian-badwords | 0.86 ms | @fldx/sopan 0.13 ms; censorship-id 0.60 ms |
| Retained JS heap after load | indonesian-badwords | 0.3 MiB | @fldx/sopan 0.1 MiB; censorship-id 0.1 MiB; censorship-id + smart 0.2 MiB |
| Load and construct | indonesian-badwords + evasion | 4.85 ms | censorship-id + smart 0.97 ms; censorship-id 1.00 ms; @fldx/sopan 1.33 ms; @sideid/id-profanity-filter + split 2.10 ms; @sideid/id-profanity-filter 2.11 ms |
| First clean boolean check | indonesian-badwords + evasion | 2.81 ms | @fldx/sopan 0.13 ms; censorship-id 0.60 ms |
| Retained JS heap after load | indonesian-badwords + evasion | 0.8 MiB | @fldx/sopan 0.1 MiB; censorship-id 0.1 MiB; censorship-id + smart 0.2 MiB |
| Bundle, minified | indonesian-badwords (default import) | 50,453 B | @fldx/sopan 3,553 B; censorship-id 8,641 B |
| Bundle, gzip level 9 | indonesian-badwords (default import) | 17,391 B | @fldx/sopan 1,622 B; censorship-id 2,006 B; @sideid/id-profanity-filter 13,142 B |
| Bundle, minified | indonesian-badwords + evasion + fuzzy | 84,753 B | @fldx/sopan 3,553 B; censorship-id 8,641 B; @sideid/id-profanity-filter 63,083 B |
| Bundle, gzip level 9 | indonesian-badwords + evasion + fuzzy | 28,634 B | @fldx/sopan 1,622 B; censorship-id 2,006 B; @sideid/id-profanity-filter 13,142 B |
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
Corpus: `evaluation/corpus.json`, SHA-256 `f83db5b24b4ee798cd750d7e76ce812c18e7410e7681714d4ddee9bc2c03bf00`: 180 cases, of which 172 are scored (flag or benign) and 8 are `uncertain` and never scored. 142 labels were reviewed (The maintainer, as a single native-speaker reviewer); 38 are still `proposed`, drafted by an AI agent, so results that depend on them are provisional.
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
Scored cases: 90 flag, 82 benign.

| Configuration | Precision | Recall | Benign false-positive rate | Span recall | Uncertain cases flagged |
| --- | --- | --- | --- | --- | --- |
| indonesian-badwords | 82% (71%–90%) 51/62 | 57% (46%–66%) 51/90 | 13% (8%–22%) 11/82 | 57% (47%–67%) 52/91 | 4 of 8 |
| indonesian-badwords + evasion | 83% (73%–90%) 55/66 | 61% (51%–71%) 55/90 | 13% (8%–22%) 11/82 | 60% (50%–70%) 55/91 | 4 of 8 |
| indonesian-badwords + README `tolerant` | 69% (59%–77%) 64/93 | 71% (61%–79%) 64/90 | 35% (26%–46%) 29/82 | 70% (60%–79%) 64/91 | 5 of 8 |
| @sideid/id-profanity-filter | 70% (57%–80%) 42/60 | 47% (37%–57%) 42/90 | 22% (14%–32%) 18/82 | n/a | 6 of 8 |
| @sideid/id-profanity-filter + split | 59% (49%–69%) 55/93 | 61% (51%–71%) 55/90 | 46% (36%–57%) 38/82 | n/a | 7 of 8 |
| @fldx/sopan | 69% (58%–79%) 52/75 | 58% (47%–67%) 52/90 | 28% (19%–39%) 23/82 | 56% (46%–66%) 51/91 | 6 of 8 |
| censorship-id | 64% (47%–78%) 21/33 | 23% (16%–33%) 21/90 | 15% (9%–24%) 12/82 | 22% (15%–32%) 20/91 | 4 of 8 |
| censorship-id + smart | 73% (59%–83%) 35/48 | 39% (29%–49%) 35/90 | 16% (10%–25%) 13/82 | 37% (28%–48%) 34/91 | 4 of 8 |
<!-- benchmarks:end accuracyAll -->

### Where another configuration does better

Compared with this package's default configuration, on the measures above. Differences inside
the intervals shown are within the noise of this small corpus.

<!-- benchmarks:begin accuracyBetter -->
| Split | Configuration | Better than this package's default on |
| --- | --- | --- |
| all cases | indonesian-badwords + evasion | higher recall (61% against 57%); higher precision (83% against 82%) |
| all cases | indonesian-badwords + README `tolerant` | higher recall (71% against 57%) |
| all cases | @sideid/id-profanity-filter + split | higher recall (61% against 57%) |
| all cases | @fldx/sopan | higher recall (58% against 57%) |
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
| indonesian-badwords (default import) | 50,453 B (49.3 KB) | 17,391 B (17.0 KB) |
| indonesian-badwords + evasion + fuzzy | 84,753 B (82.8 KB) | 28,634 B (28.0 KB) |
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
| indonesian-badwords | 1.98 ms | 0.86 ms | 0.3 MiB | 201 MiB |
| indonesian-badwords + evasion | 4.85 ms | 2.81 ms | 0.8 MiB | 212 MiB |
| @sideid/id-profanity-filter | 2.11 ms | 4.41 ms | 1.2 MiB | 193 MiB |
| @sideid/id-profanity-filter + split | 2.10 ms | 26.65 ms | 2.6 MiB | 212 MiB |
| @fldx/sopan | 1.33 ms | 0.13 ms | 0.1 MiB | 189 MiB |
| censorship-id | 1.00 ms | 0.60 ms | 0.1 MiB | 189 MiB |
| censorship-id + smart | 0.97 ms | 6.06 ms | 0.2 MiB | 189 MiB |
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
