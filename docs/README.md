# Documentation

Configure Indonesian Badwords, integrate it into your app, and look up the exact
matching and result contracts.

## Start here

1. [Get started](getting-started.md): install the package and run your first check.
2. [Moderate chat and comments](guides/chat-moderation.md): choose a dictionary,
   apply exceptions, and use the result in your application.
3. [Integrate with a browser or framework](guides/browser-and-frameworks.md):
   use the runnable browser, React, Vue, and Svelte examples.

## Configure your policy

| I want to… | Guide |
| --- | --- |
| Choose words, categories, regional usage, or editorial severity | [Dictionaries](guides/dictionaries.md) |
| Replace, partially mask, or customize matched text | [Censoring](guides/censoring.md) |
| Allow a phrase or ignore an app-identified part of a message | [Exceptions](guides/exceptions.md) |
| Catch inserted separators, repeated letters, or selected lookalikes | [Evasion](guides/evasion.md) |
| Catch typos or letter swaps, including alongside evasion | [Fuzzy matching](guides/fuzzy-matching.md) |
| Start from a named, documented policy (`reviewed`, `chat`, `child-safe`, ...) instead of assembling options | [Presets](guides/presets.md) |
| Measure precision, recall and false positives on your own examples, and compare two configurations | [Evaluate and tune](guides/evaluation.md) |

## Look up behavior

- [API reference](api.md): constructor options, methods, result types, core
  errors, and occurrence limits.
- [Metadata and source reference](metadata.md): selectors, profiles, lookup
  functions, catalog records, and review limits.
- [Performance](performance.md): measured workloads, bundle scope, size and
  correctness budgets, paired build comparison, and commands for reproducing
  benchmarks.
- [Benchmarks](benchmarks.md): public comparison with other Indonesian
  profanity filters, with pinned versions, disagreements, and where this
  package is slower.
- [Migration](migrating-v2.md): changes to account for when moving from v1.

## Investigate or contribute

- [Measured accuracy](accuracy.md): precision, recall and false positives of each documented
  setup on a small evaluation corpus, with its limits. [Evaluation protocol](evaluation-protocol.md):
  how the corpus is labelled and split, and the thresholds changes must meet.
- [Troubleshoot a result](guides/troubleshooting.md): missed words, false
  positives, censorship, highlighting, and incomplete checks.
- [Report or improve dictionary coverage](contributing.md): useful examples,
  source evidence, and the report form.
- [Develop and release the package](maintaining.md): build, test, curate data,
  validate a tarball, and publish through the release pipeline.

[Changelog](../CHANGELOG.md): release history; release PRs update it.

[English README](../README.md) · [Bahasa Indonesia README](../README.id.md)
