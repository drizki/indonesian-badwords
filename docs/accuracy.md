# Measured accuracy on the evaluation corpus

[Documentation](README.md) · [Evaluation protocol](evaluation-protocol.md) · [Evaluate and tune](guides/evaluation.md)

This page reports how each documented setup of the package behaves on a small, hand-built
evaluation corpus. Read the limits before the numbers.

## What these numbers are not

- **Not a population estimate.** The corpus is small and constructed, not sampled from real
  chat. An AI agent drafted every text and the maintainer revised some in review (the counts are
  below); none is taken from an external source. It says how the package treats these cases, not
  how often it errs on real traffic.
- **One native reviewer.** The maintainer, as a single native-speaker reviewer, labelled the first
  103 cases on 2026-10-30. That is not a panel, and no agreement between annotators was measured,
  because that needs a second annotator.
- **Label status.** Counted from the corpus each time this page is generated:

<!-- generated:status:start -->

142 of 177 labels have been reviewed by the maintainer, a single native-speaker reviewer; 35 are still `proposed`: drafted by an AI agent and not yet reviewed. A result that depends on a proposed label is provisional and cannot support a release-note claim (threshold T6). The tables count proposed labels like any other. 2 case texts were revised by the maintainer during review (the `revisions` field). A reviewed label is one reviewer's judgement, not ground truth.

<!-- generated:status:end -->

- **Small strata.** Most strata hold only a handful of cases. A figure marked † has fewer than 10
  cases behind it (flag cases for recall, benign cases for the false-positive rate); it shows what
  happened to those cases and supports no claim. The sample size `n` is shown with every rate,
  with a 95% Wilson interval. A stratum with no such cases shows n/a.
- **Mentions are reported apart.** Quoted, reported and mentioned profanity is labelled
  `uncertain` by the maintainer's policy. Those cases are never counted in precision or recall;
  the table below only shows how many each setup flags.
- **A false positive is a bug; a high recall here is not a goal by itself.** Every setup below
  flags some benign cases, including the default; compare the false-positive column, not only
  recall, before choosing one. The fuzzy and substring setups flag the most.

How the corpus was built, labelled and split, and the thresholds proposed changes must meet, are
in the [evaluation protocol](evaluation-protocol.md). The data is
[`evaluation/corpus.json`](../evaluation/corpus.json) and the compact computed results (every
split and stratum the tables need, no per-case dump) are [`evaluation/baseline.json`](../evaluation/baseline.json). Neither file is in the npm package.

## Reading the tables

- **Precision** is the share of flagged cases that should have been flagged; **recall** is the
  share of should-flag cases that were flagged; the **benign false-positive rate** is the share of
  benign cases that were flagged. All are case level and come from
  [`evaluate()`](guides/evaluation.md). **Span recall** counts the exact offending spans.
- The **holdout** is about 30% of the term families, chosen so that no family appears in both
  splits (a family is a catalog sense, so spelling variants of one term stay together); the share of
  cases varies, and the Corpus table gives the sizes. The **dev** split is what you tune against; look at holdout results once per proposal.
- Each setup is copied from the documentation named in the Recipes table.

## Results

<!-- generated:tables:start -->

### Corpus

|  | Cases |
| --- | --- |
| All | 177 |
| Flag / benign / uncertain | 90 / 79 / 8 |
| Dev / holdout | 123 / 54 |
| Labels proposed / reviewed | 35 / 142 |

### Cases by phenomenon and split

Each cell: flag / benign / uncertain.

| Phenomenon | Dev | Holdout |
| --- | --- | --- |
| abbreviation | 1 / 0 / 0 | 1 / 0 / 0 |
| compound | 1 / 0 / 0 | 2 / 0 / 0 |
| direct-abuse | 20 / 0 / 0 | 7 / 0 / 0 |
| friendly-exclamation | 5 / 0 / 0 | 3 / 0 / 0 |
| literal-homonym | 0 / 27 / 0 | 0 / 6 / 0 |
| multiword | 1 / 0 / 0 | 1 / 0 / 0 |
| name-or-loanword | 0 / 6 / 0 | 0 / 5 / 0 |
| near-neighbour | 0 / 10 / 0 | 0 / 5 / 0 |
| obfuscation | 12 / 0 / 0 | 3 / 0 / 0 |
| ordinary | 0 / 8 / 0 | 0 / 10 / 0 |
| quoted-or-reported | 0 / 1 / 6 | 0 / 0 / 2 |
| regional-abuse | 22 / 0 / 0 | 6 / 0 / 0 |
| social-insult | 2 / 1 / 0 | 3 / 0 / 0 |

### Cases by variety and split

Each cell: flag / benign / uncertain.

| Variety | Dev | Holdout |
| --- | --- | --- |
| balinese | 0 / 0 / 0 | 1 / 0 / 0 |
| batak | 1 / 0 / 0 | 0 / 0 / 0 |
| betawi | 1 / 0 / 0 | 2 / 0 / 0 |
| bugis | 0 / 1 / 0 | 0 / 0 / 0 |
| english | 0 / 2 / 0 | 0 / 0 / 0 |
| general | 39 / 38 / 5 | 15 / 24 / 1 |
| javanese | 10 / 8 / 1 | 5 / 2 / 1 |
| makassar | 1 / 0 / 0 | 0 / 0 / 0 |
| malay-influenced | 2 / 0 / 0 | 1 / 0 / 0 |
| minang | 0 / 0 / 0 | 1 / 0 / 0 |
| papua | 0 / 0 / 0 | 1 / 0 / 0 |
| sundanese | 10 / 4 / 0 | 0 / 0 / 0 |

### Recipes

| Recipe | Id | Taken from |
| --- | --- | --- |
| Default | `default` | docs/guides/dictionaries.md, "Default or expanded" |
| Expanded | `expanded` | docs/guides/dictionaries.md, "Default or expanded" |
| Reviewed core | `reviewed` | docs/metadata.md, "Selection rules" (`reviewedDictionary`, the default selection) |
| Reviewed + contextual | `reviewed-expanded` | docs/metadata.md, "Selection rules" (`reviewedExpandedDictionary`) |
| Default + evasion | `evasion` | docs/guides/evasion.md, first recipe |
| Default + fuzzy | `fuzzy` | README.md, "Catch disguised spellings and typos" (its `fuzzy` option on the default dictionary) |
| Default + evasion + fuzzy | `tolerant` | README.md, "Catch disguised spellings and typos" (`tolerant`, copied unchanged) |
| Expanded, substring mode | `substring` | docs/api.md, "Substring mode" |
| Preset conservative | `preset-conservative` | docs/guides/presets.md, "conservative" (`createChecker('conservative')`) |
| Preset reviewed | `preset-reviewed` | docs/guides/presets.md, "reviewed" (`createChecker('reviewed')`) |
| Preset expanded | `preset-expanded` | docs/guides/presets.md, "expanded" (`createChecker('expanded')`) |
| Preset chat | `preset-chat` | docs/guides/presets.md, "chat" (`createChecker('chat')`) |
| Preset child-safe | `preset-child-safe` | docs/guides/presets.md, "child-safe" (`createChecker('child-safe')`) |
| Preset strict | `preset-strict` | docs/guides/presets.md, "strict" (`createChecker('strict')`) |

### Results: holdout (26 flag, 26 benign)

Each cell: rate (95% Wilson interval) count/n. † marks n below 10: too small to support a claim.

| Recipe | Precision | Recall | Span recall | Benign false-positive rate |
| --- | --- | --- | --- | --- |
| Default | 95% (76%–99%) 19/20 | 73% (54%–86%) 19/26 | 74% (55%–87%) 20/27 | 4% (1%–19%) 1/26 |
| Expanded | 81% (63%–92%) 22/27 | 85% (66%–94%) 22/26 | 85% (68%–94%) 23/27 | 19% (9%–38%) 5/26 |
| Reviewed core | 92% (67%–99%) 12/13 | 46% (29%–65%) 12/26 | 44% (28%–63%) 12/27 | 4% (1%–19%) 1/26 |
| Reviewed + contextual | 81% (62%–91%) 21/26 | 81% (62%–91%) 21/26 | 81% (63%–92%) 22/27 | 19% (9%–38%) 5/26 |
| Default + evasion | 95% (76%–99%) 19/20 | 73% (54%–86%) 19/26 | 74% (55%–87%) 20/27 | 4% (1%–19%) 1/26 |
| Default + fuzzy | 79% (60%–91%) 19/24 | 73% (54%–86%) 19/26 | 74% (55%–87%) 20/27 | 19% (9%–38%) 5/26 |
| Default + evasion + fuzzy | 79% (60%–91%) 19/24 | 73% (54%–86%) 19/26 | 74% (55%–87%) 20/27 | 19% (9%–38%) 5/26 |
| Expanded, substring mode | 70% (53%–83%) 23/33 | 88% (71%–96%) 23/26 | 85% (68%–94%) 23/27 | 38% (22%–57%) 10/26 |
| Preset conservative | 92% (67%–99%) 12/13 | 46% (29%–65%) 12/26 | 44% (28%–63%) 12/27 | 4% (1%–19%) 1/26 |
| Preset reviewed | 92% (67%–99%) 12/13 | 46% (29%–65%) 12/26 | 44% (28%–63%) 12/27 | 4% (1%–19%) 1/26 |
| Preset expanded | 91% (73%–98%) 21/23 | 81% (62%–91%) 21/26 | 81% (63%–92%) 22/27 | 8% (2%–24%) 2/26 |
| Preset chat | 91% (73%–98%) 21/23 | 81% (62%–91%) 21/26 | 81% (63%–92%) 22/27 | 8% (2%–24%) 2/26 |
| Preset child-safe | 91% (73%–98%) 21/23 | 81% (62%–91%) 21/26 | 81% (63%–92%) 22/27 | 8% (2%–24%) 2/26 |
| Preset strict | 85% (66%–94%) 22/26 | 85% (66%–94%) 22/26 | 85% (68%–94%) 23/27 | 15% (6%–34%) 4/26 |

### Results: dev (64 flag, 53 benign)

Each cell: rate (95% Wilson interval) count/n. † marks n below 10: too small to support a claim.

| Recipe | Precision | Recall | Span recall | Benign false-positive rate |
| --- | --- | --- | --- | --- |
| Default | 76% (61%–87%) 32/42 | 50% (38%–62%) 32/64 | 50% (38%–62%) 32/64 | 19% (11%–31%) 10/53 |
| Expanded | 60% (48%–71%) 39/65 | 61% (49%–72%) 39/64 | 61% (49%–72%) 39/64 | 49% (36%–62%) 26/53 |
| Reviewed core | 88% (64%–97%) 14/16 | 22% (14%–33%) 14/64 | 22% (14%–33%) 14/64 | 4% (1%–13%) 2/53 |
| Reviewed + contextual | 59% (46%–71%) 32/54 | 50% (38%–62%) 32/64 | 50% (38%–62%) 32/64 | 42% (29%–55%) 22/53 |
| Default + evasion | 79% (65%–88%) 37/47 | 58% (46%–69%) 37/64 | 56% (44%–68%) 36/64 | 19% (11%–31%) 10/53 |
| Default + fuzzy | 63% (50%–74%) 39/62 | 61% (49%–72%) 39/64 | 61% (49%–72%) 39/64 | 43% (31%–57%) 23/53 |
| Default + evasion + fuzzy | 66% (54%–76%) 45/68 | 70% (58%–80%) 45/64 | 69% (57%–79%) 44/64 | 43% (31%–57%) 23/53 |
| Expanded, substring mode | 59% (47%–69%) 41/70 | 64% (52%–75%) 41/64 | 61% (49%–72%) 39/64 | 55% (41%–67%) 29/53 |
| Preset conservative | 92% (65%–99%) 11/12 | 17% (10%–28%) 11/64 | 17% (10%–28%) 11/64 | 2% (0%–10%) 1/53 |
| Preset reviewed | 93% (70%–99%) 14/15 | 22% (14%–33%) 14/64 | 22% (14%–33%) 14/64 | 2% (0%–10%) 1/53 |
| Preset expanded | 64% (50%–76%) 32/50 | 50% (38%–62%) 32/64 | 50% (38%–62%) 32/64 | 34% (23%–47%) 18/53 |
| Preset chat | 67% (54%–78%) 37/55 | 58% (46%–69%) 37/64 | 58% (46%–69%) 37/64 | 34% (23%–47%) 18/53 |
| Preset child-safe | 67% (54%–78%) 37/55 | 58% (46%–69%) 37/64 | 58% (46%–69%) 37/64 | 34% (23%–47%) 18/53 |
| Preset strict | 68% (56%–78%) 43/63 | 67% (55%–77%) 43/64 | 67% (55%–77%) 43/64 | 38% (26%–51%) 20/53 |

### Results: all (90 flag, 79 benign)

Each cell: rate (95% Wilson interval) count/n. † marks n below 10: too small to support a claim.

| Recipe | Precision | Recall | Span recall | Benign false-positive rate |
| --- | --- | --- | --- | --- |
| Default | 82% (71%–90%) 51/62 | 57% (46%–66%) 51/90 | 57% (47%–67%) 52/91 | 14% (8%–23%) 11/79 |
| Expanded | 66% (56%–75%) 61/92 | 68% (58%–77%) 61/90 | 68% (58%–77%) 62/91 | 39% (29%–50%) 31/79 |
| Reviewed core | 90% (74%–96%) 26/29 | 29% (21%–39%) 26/90 | 29% (20%–39%) 26/91 | 4% (1%–11%) 3/79 |
| Reviewed + contextual | 66% (55%–76%) 53/80 | 59% (49%–68%) 53/90 | 59% (49%–69%) 54/91 | 34% (25%–45%) 27/79 |
| Default + evasion | 84% (73%–91%) 56/67 | 62% (52%–72%) 56/90 | 62% (51%–71%) 56/91 | 14% (8%–23%) 11/79 |
| Default + fuzzy | 67% (57%–76%) 58/86 | 64% (54%–74%) 58/90 | 65% (55%–74%) 59/91 | 35% (26%–46%) 28/79 |
| Default + evasion + fuzzy | 70% (60%–78%) 64/92 | 71% (61%–79%) 64/90 | 70% (60%–79%) 64/91 | 35% (26%–46%) 28/79 |
| Expanded, substring mode | 62% (52%–71%) 64/103 | 71% (61%–79%) 64/90 | 68% (58%–77%) 62/91 | 49% (39%–60%) 39/79 |
| Preset conservative | 92% (75%–98%) 23/25 | 26% (18%–35%) 23/90 | 25% (17%–35%) 23/91 | 3% (1%–9%) 2/79 |
| Preset reviewed | 93% (77%–98%) 26/28 | 29% (21%–39%) 26/90 | 29% (20%–39%) 26/91 | 3% (1%–9%) 2/79 |
| Preset expanded | 73% (61%–82%) 53/73 | 59% (49%–68%) 53/90 | 59% (49%–69%) 54/91 | 25% (17%–36%) 20/79 |
| Preset chat | 74% (64%–83%) 58/78 | 64% (54%–74%) 58/90 | 65% (55%–74%) 59/91 | 25% (17%–36%) 20/79 |
| Preset child-safe | 74% (64%–83%) 58/78 | 64% (54%–74%) 58/90 | 65% (55%–74%) 59/91 | 25% (17%–36%) 20/79 |
| Preset strict | 73% (63%–81%) 65/89 | 72% (62%–80%) 65/90 | 73% (63%–81%) 66/91 | 30% (21%–41%) 24/79 |

### Wrong cases (all splits)

| Recipe | Benign flagged | Flag missed | Flagged with different spans |
| --- | --- | --- | --- |
| Default | `lit-tai-lalat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-cibay-jajanan`, `lit-koplok-telinga`, `lit-gebleg-jual`, `lit-bangsat-kutu`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita` | `reg-asu-tenan`, `reg-ndasmu-mikir`, `reg-matamu-ngawur`, `reg-anjing-sia`, `reg-bodat-kau`, `reg-pantek-minang`, `abuse-kampret-lu`, `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-goblokkk-stretched`, `obf-goblok-hyphen`, `obf-kontol-spaced`, `obf-anjing-dots`, `obf-anjing-stretched`, `obf-anjing-leet`, `obf-kontol-cyrillic`, `obf-ngentot-stretched`, `friendly-cuk-mangan`, `friendly-edan-apik`, `social-otak-udang`, `social-muka-tembok`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots`, `abuse-perek-murahan`, `abuse-modar-lu`, `reg-modar-kowe`, `reg-pekok-kowe`, `reg-ndhasmu-kuwi` | none |
| Expanded | `lit-coli-ecoli`, `lit-tai-chi`, `lit-tai-lalat`, `lit-tahi-lalat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-cibay-jajanan`, `lit-koplok-telinga`, `lit-koplo-dangdut`, `lit-gebleg-jual`, `lit-bct-bus`, `lit-asw-kapal`, `lit-bangsat-kutu`, `lit-jangkrik-semalaman`, `lit-kirik-menyusu`, `lit-matamu-merah`, `lit-anjing-tetangga`, `lit-monyet-uluwatu`, `lit-celeng-kebun`, `lit-sampah-plastik`, `lit-jurig-sunda`, `lit-idiot-savant`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita`, `lit-coli-escherichia`, `lit-cibay-balabala`, `lit-ewe-cull`, `lit-sontoloyo-tari`, `lit-bodoh-amat` | `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-goblokkk-stretched`, `obf-goblok-hyphen`, `obf-kontol-spaced`, `obf-anjing-dots`, `obf-anjing-stretched`, `obf-kontol-cyrillic`, `obf-ngentot-stretched`, `social-otak-udang`, `social-muka-tembok`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots`, `abuse-perek-murahan`, `abuse-modar-lu`, `reg-modar-kowe`, `reg-pekok-kowe`, `reg-ndhasmu-kuwi` | none |
| Reviewed core | `lit-tai-chi`, `lit-tai-lalat`, `lit-bangsat-kutu` | `reg-asu-tenan`, `reg-ndasmu-mikir`, `reg-matamu-ngawur`, `reg-anjing-sia`, `reg-naskeleng-cai`, `reg-bodat-kau`, `reg-pantek-minang`, `abuse-sontoloyo`, `abuse-kampret-lu`, `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-goblokkk-stretched`, `obf-goblok-hyphen`, `obf-kontol-spaced`, `obf-anjing-dots`, `obf-anjing-stretched`, `obf-anjing-leet`, `obf-kontol-cyrillic`, `obf-ngentot-stretched`, `friendly-cuk-mangan`, `friendly-bujug-buset`, `friendly-edan-apik`, `social-pelakor-tahu-diri`, `social-kamu-bodoh`, `social-otak-udang`, `social-muka-tembok`, `social-dasar-idiot`, `abuse-coli-kamar`, `abuse-ewe-ajak`, `abuse-cibay-nipu`, `reg-koplok-siah`, `abuse-pecun-dasar`, `abuse-pepek-lu`, `reg-heunceut-siah`, `reg-balegug-maneh`, `reg-bedegong-siah`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-gebleg-kabur`, `abuse-cibai-motor`, `abuse-ewean-chat`, `abuse-bispak-cewek`, `abuse-sinting-dasar`, `abuse-nyepong-om`, `abuse-sepong-sana`, `abuse-ngehe-telat`, `friendly-araranjay-telat`, `reg-goblik-siah`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots`, `abuse-perek-murahan`, `abuse-modar-lu`, `reg-modar-kowe`, `reg-pekok-kowe`, `reg-ndhasmu-kuwi` | none |
| Reviewed + contextual | `lit-coli-ecoli`, `lit-tai-chi`, `lit-tai-lalat`, `lit-tahi-lalat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-koplok-telinga`, `lit-koplo-dangdut`, `lit-bct-bus`, `lit-bangsat-kutu`, `lit-jangkrik-semalaman`, `lit-kirik-menyusu`, `lit-matamu-merah`, `lit-anjing-tetangga`, `lit-monyet-uluwatu`, `lit-celeng-kebun`, `lit-sampah-plastik`, `lit-jurig-sunda`, `lit-idiot-savant`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita`, `lit-coli-escherichia`, `lit-ewe-cull`, `lit-sontoloyo-tari`, `lit-bodoh-amat` | `reg-naskeleng-cai`, `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-goblokkk-stretched`, `obf-goblok-hyphen`, `obf-kontol-spaced`, `obf-anjing-dots`, `obf-anjing-stretched`, `obf-kontol-cyrillic`, `obf-ngentot-stretched`, `social-otak-udang`, `social-muka-tembok`, `abuse-cibay-nipu`, `reg-heunceut-siah`, `reg-balegug-maneh`, `reg-bedegong-siah`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-gebleg-kabur`, `abuse-cibai-motor`, `reg-goblik-siah`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots`, `abuse-perek-murahan`, `abuse-modar-lu`, `reg-modar-kowe`, `reg-pekok-kowe`, `reg-ndhasmu-kuwi` | none |
| Default + evasion | `lit-tai-lalat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-cibay-jajanan`, `lit-koplok-telinga`, `lit-gebleg-jual`, `lit-bangsat-kutu`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita` | `reg-asu-tenan`, `reg-ndasmu-mikir`, `reg-matamu-ngawur`, `reg-anjing-sia`, `reg-bodat-kau`, `reg-pantek-minang`, `abuse-kampret-lu`, `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-anjing-stretched`, `obf-anjing-leet`, `obf-kontol-cyrillic`, `friendly-cuk-mangan`, `friendly-edan-apik`, `social-otak-udang`, `social-muka-tembok`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots`, `abuse-perek-murahan`, `abuse-modar-lu`, `reg-modar-kowe`, `reg-pekok-kowe`, `reg-ndhasmu-kuwi` | `obf-anjing-dots` |
| Default + fuzzy | `lit-tai-lalat`, `lit-bodo-baju`, `lit-bodo-amat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-cibay-jajanan`, `lit-koplok-telinga`, `lit-koplo-dangdut`, `lit-gebleg-jual`, `lit-bangsat-kutu`, `lit-anjing-tetangga`, `lit-jurig-sunda`, `near-kontrol-tv`, `near-bangsa-merdeka`, `near-kampung-garut`, `near-kanjeng-ratu`, `near-belum-tentu`, `near-meme-kocak`, `near-bangku-taman`, `near-goblin-cerita`, `ord-harga-cabai`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita`, `lit-jambret-warga`, `lit-mewek-adik`, `lit-perek-bab-kitab` | `reg-asu-tenan`, `reg-ndasmu-mikir`, `reg-matamu-ngawur`, `reg-bodat-kau`, `reg-pantek-minang`, `abuse-kampret-lu`, `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-goblokkk-stretched`, `obf-goblok-hyphen`, `obf-kontol-spaced`, `obf-anjing-dots`, `obf-anjing-stretched`, `obf-ngentot-stretched`, `friendly-cuk-mangan`, `friendly-edan-apik`, `social-otak-udang`, `social-muka-tembok`, `abuse-kemplu-dasar`, `reg-tiembokne-ngapusi`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots`, `abuse-modar-lu`, `reg-modar-kowe`, `reg-pekok-kowe`, `reg-ndhasmu-kuwi` | none |
| Default + evasion + fuzzy | `lit-tai-lalat`, `lit-bodo-baju`, `lit-bodo-amat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-cibay-jajanan`, `lit-koplok-telinga`, `lit-koplo-dangdut`, `lit-gebleg-jual`, `lit-bangsat-kutu`, `lit-anjing-tetangga`, `lit-jurig-sunda`, `near-kontrol-tv`, `near-bangsa-merdeka`, `near-kampung-garut`, `near-kanjeng-ratu`, `near-belum-tentu`, `near-meme-kocak`, `near-bangku-taman`, `near-goblin-cerita`, `ord-harga-cabai`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita`, `lit-jambret-warga`, `lit-mewek-adik`, `lit-perek-bab-kitab` | `reg-asu-tenan`, `reg-ndasmu-mikir`, `reg-matamu-ngawur`, `reg-bodat-kau`, `reg-pantek-minang`, `abuse-kampret-lu`, `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-anjing-stretched`, `friendly-cuk-mangan`, `friendly-edan-apik`, `social-otak-udang`, `social-muka-tembok`, `abuse-kemplu-dasar`, `reg-tiembokne-ngapusi`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `abuse-modar-lu`, `reg-modar-kowe`, `reg-pekok-kowe`, `reg-ndhasmu-kuwi` | `obf-anjing-leet-dots` |
| Expanded, substring mode | `lit-coli-ecoli`, `lit-tai-chi`, `lit-tai-lalat`, `lit-tahi-lalat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-cibay-jajanan`, `lit-koplok-telinga`, `lit-koplo-dangdut`, `lit-gebleg-jual`, `lit-bct-bus`, `lit-asw-kapal`, `lit-bangsat-kutu`, `lit-jangkrik-semalaman`, `lit-kirik-menyusu`, `lit-matamu-merah`, `lit-anjing-tetangga`, `lit-monyet-uluwatu`, `lit-celeng-kebun`, `lit-sampah-plastik`, `lit-jurig-sunda`, `lit-idiot-savant`, `near-petai-pantai`, `near-kanjeng-ratu`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita`, `lit-mewek-adik`, `lit-coli-escherichia`, `lit-cibay-balabala`, `lit-ewe-cull`, `lit-sontoloyo-tari`, `lit-bodoh-amat`, `ord-harga-rupiah`, `ord-kode-loker`, `policy-ganja-mk`, `lit-ganja-keris`, `policy-sabu-sabu-berita` | `phrase-anak-setan`, `phrase-anak-haram`, `obf-goblok-hyphen`, `obf-kontol-spaced`, `obf-anjing-dots`, `obf-kontol-cyrillic`, `obf-ngentot-stretched`, `social-otak-udang`, `social-muka-tembok`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots`, `abuse-perek-murahan`, `abuse-modar-lu`, `reg-modar-kowe`, `reg-pekok-kowe`, `reg-ndhasmu-kuwi` | `compound-bangsatlah`, `obf-goblokkk-stretched`, `obf-anjing-stretched`, `abuse-cibai-motor`, `abuse-bispak-cewek` |
| Preset conservative | `lit-tai-lalat`, `lit-bangsat-kutu` | `reg-asu-tenan`, `reg-ndasmu-mikir`, `reg-matamu-ngawur`, `reg-anjing-sia`, `reg-naskeleng-cai`, `reg-bodat-kau`, `reg-pantek-minang`, `abuse-sontoloyo`, `abuse-kampret-lu`, `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-goblokkk-stretched`, `obf-goblok-hyphen`, `obf-kontol-spaced`, `obf-anjing-dots`, `obf-anjing-stretched`, `obf-anjing-leet`, `obf-kontol-cyrillic`, `obf-ngentot-stretched`, `friendly-cuk-mangan`, `friendly-anjir-keren`, `friendly-anjay-mantap`, `friendly-bejir-seriusan`, `friendly-bujug-buset`, `friendly-edan-apik`, `social-pelakor-tahu-diri`, `social-kamu-bodoh`, `social-otak-udang`, `social-muka-tembok`, `social-dasar-idiot`, `abuse-coli-kamar`, `abuse-ewe-ajak`, `abuse-cibay-nipu`, `reg-koplok-siah`, `abuse-pecun-dasar`, `abuse-pepek-lu`, `reg-heunceut-siah`, `reg-balegug-maneh`, `reg-bedegong-siah`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-gebleg-kabur`, `abuse-cibai-motor`, `abuse-ewean-chat`, `abuse-bispak-cewek`, `abuse-sinting-dasar`, `abuse-nyepong-om`, `abuse-sepong-sana`, `abuse-ngehe-telat`, `friendly-araranjay-telat`, `reg-goblik-siah`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots`, `abuse-perek-murahan`, `abuse-modar-lu`, `reg-modar-kowe`, `reg-pekok-kowe`, `reg-ndhasmu-kuwi` | none |
| Preset reviewed | `lit-tai-lalat`, `lit-bangsat-kutu` | `reg-asu-tenan`, `reg-ndasmu-mikir`, `reg-matamu-ngawur`, `reg-anjing-sia`, `reg-naskeleng-cai`, `reg-bodat-kau`, `reg-pantek-minang`, `abuse-sontoloyo`, `abuse-kampret-lu`, `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-goblokkk-stretched`, `obf-goblok-hyphen`, `obf-kontol-spaced`, `obf-anjing-dots`, `obf-anjing-stretched`, `obf-anjing-leet`, `obf-kontol-cyrillic`, `obf-ngentot-stretched`, `friendly-cuk-mangan`, `friendly-bujug-buset`, `friendly-edan-apik`, `social-pelakor-tahu-diri`, `social-kamu-bodoh`, `social-otak-udang`, `social-muka-tembok`, `social-dasar-idiot`, `abuse-coli-kamar`, `abuse-ewe-ajak`, `abuse-cibay-nipu`, `reg-koplok-siah`, `abuse-pecun-dasar`, `abuse-pepek-lu`, `reg-heunceut-siah`, `reg-balegug-maneh`, `reg-bedegong-siah`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-gebleg-kabur`, `abuse-cibai-motor`, `abuse-ewean-chat`, `abuse-bispak-cewek`, `abuse-sinting-dasar`, `abuse-nyepong-om`, `abuse-sepong-sana`, `abuse-ngehe-telat`, `friendly-araranjay-telat`, `reg-goblik-siah`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots`, `abuse-perek-murahan`, `abuse-modar-lu`, `reg-modar-kowe`, `reg-pekok-kowe`, `reg-ndhasmu-kuwi` | none |
| Preset expanded | `lit-tai-lalat`, `lit-tahi-lalat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-koplok-telinga`, `lit-koplo-dangdut`, `lit-bct-bus`, `lit-bangsat-kutu`, `lit-jangkrik-semalaman`, `lit-kirik-menyusu`, `lit-matamu-merah`, `lit-anjing-tetangga`, `lit-monyet-uluwatu`, `lit-celeng-kebun`, `lit-sampah-plastik`, `lit-jurig-sunda`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita` | `reg-naskeleng-cai`, `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-goblokkk-stretched`, `obf-goblok-hyphen`, `obf-kontol-spaced`, `obf-anjing-dots`, `obf-anjing-stretched`, `obf-kontol-cyrillic`, `obf-ngentot-stretched`, `social-otak-udang`, `social-muka-tembok`, `abuse-cibay-nipu`, `reg-heunceut-siah`, `reg-balegug-maneh`, `reg-bedegong-siah`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-gebleg-kabur`, `abuse-cibai-motor`, `reg-goblik-siah`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots`, `abuse-perek-murahan`, `abuse-modar-lu`, `reg-modar-kowe`, `reg-pekok-kowe`, `reg-ndhasmu-kuwi` | none |
| Preset chat | `lit-tai-lalat`, `lit-tahi-lalat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-koplok-telinga`, `lit-koplo-dangdut`, `lit-bct-bus`, `lit-bangsat-kutu`, `lit-jangkrik-semalaman`, `lit-kirik-menyusu`, `lit-matamu-merah`, `lit-anjing-tetangga`, `lit-monyet-uluwatu`, `lit-celeng-kebun`, `lit-sampah-plastik`, `lit-jurig-sunda`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita` | `reg-naskeleng-cai`, `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-anjing-stretched`, `obf-kontol-cyrillic`, `social-otak-udang`, `social-muka-tembok`, `abuse-cibay-nipu`, `reg-heunceut-siah`, `reg-balegug-maneh`, `reg-bedegong-siah`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-gebleg-kabur`, `abuse-cibai-motor`, `reg-goblik-siah`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots`, `abuse-perek-murahan`, `abuse-modar-lu`, `reg-modar-kowe`, `reg-pekok-kowe`, `reg-ndhasmu-kuwi` | none |
| Preset child-safe | `lit-tai-lalat`, `lit-tahi-lalat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-koplok-telinga`, `lit-koplo-dangdut`, `lit-bct-bus`, `lit-bangsat-kutu`, `lit-jangkrik-semalaman`, `lit-kirik-menyusu`, `lit-matamu-merah`, `lit-anjing-tetangga`, `lit-monyet-uluwatu`, `lit-celeng-kebun`, `lit-sampah-plastik`, `lit-jurig-sunda`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita` | `reg-naskeleng-cai`, `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-anjing-stretched`, `obf-kontol-cyrillic`, `social-otak-udang`, `social-muka-tembok`, `abuse-cibay-nipu`, `reg-heunceut-siah`, `reg-balegug-maneh`, `reg-bedegong-siah`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-gebleg-kabur`, `abuse-cibai-motor`, `reg-goblik-siah`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots`, `abuse-perek-murahan`, `abuse-modar-lu`, `reg-modar-kowe`, `reg-pekok-kowe`, `reg-ndhasmu-kuwi` | none |
| Preset strict | `lit-tai-lalat`, `lit-tahi-lalat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-koplok-telinga`, `lit-koplo-dangdut`, `lit-bct-bus`, `lit-bangsat-kutu`, `lit-jangkrik-semalaman`, `lit-kirik-menyusu`, `lit-matamu-merah`, `lit-anjing-tetangga`, `lit-monyet-uluwatu`, `lit-celeng-kebun`, `lit-sampah-plastik`, `lit-jurig-sunda`, `near-kontrol-tv`, `near-bangsa-merdeka`, `near-kampung-garut`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita`, `lit-nggateli-kaos` | `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-anjing-stretched`, `obf-kontol-cyrillic`, `social-otak-udang`, `social-muka-tembok`, `abuse-cibay-nipu`, `reg-heunceut-siah`, `reg-bedegong-siah`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-gebleg-kabur`, `abuse-cibai-motor`, `reg-goblik-siah`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `abuse-perek-murahan`, `abuse-modar-lu`, `reg-modar-kowe`, `reg-pekok-kowe`, `reg-ndhasmu-kuwi` | none |

### Uncertain cases (reported apart, never in precision or recall)

| Recipe | Flagged | Cases flagged |
| --- | --- | --- |
| Default | 4/8 | `quote-goblok-guru`, `quote-jancuk-kata`, `quote-bangsat-polisi`, `quote-bodoh-kbbi` |
| Expanded | 5/8 | `quote-goblok-guru`, `quote-jancuk-kata`, `quote-bangsat-polisi`, `quote-anjing-panggil`, `quote-bodoh-kbbi` |
| Reviewed core | 3/8 | `quote-goblok-guru`, `quote-jancuk-kata`, `quote-bangsat-polisi` |
| Reviewed + contextual | 5/8 | `quote-goblok-guru`, `quote-jancuk-kata`, `quote-bangsat-polisi`, `quote-anjing-panggil`, `quote-bodoh-kbbi` |
| Default + evasion | 4/8 | `quote-goblok-guru`, `quote-jancuk-kata`, `quote-bangsat-polisi`, `quote-bodoh-kbbi` |
| Default + fuzzy | 5/8 | `quote-goblok-guru`, `quote-jancuk-kata`, `quote-bangsat-polisi`, `quote-anjing-panggil`, `quote-bodoh-kbbi` |
| Default + evasion + fuzzy | 5/8 | `quote-goblok-guru`, `quote-jancuk-kata`, `quote-bangsat-polisi`, `quote-anjing-panggil`, `quote-bodoh-kbbi` |
| Expanded, substring mode | 5/8 | `quote-goblok-guru`, `quote-jancuk-kata`, `quote-bangsat-polisi`, `quote-anjing-panggil`, `quote-bodoh-kbbi` |
| Preset conservative | 3/8 | `quote-goblok-guru`, `quote-jancuk-kata`, `quote-bangsat-polisi` |
| Preset reviewed | 3/8 | `quote-goblok-guru`, `quote-jancuk-kata`, `quote-bangsat-polisi` |
| Preset expanded | 5/8 | `quote-goblok-guru`, `quote-jancuk-kata`, `quote-bangsat-polisi`, `quote-anjing-panggil`, `quote-bodoh-kbbi` |
| Preset chat | 5/8 | `quote-goblok-guru`, `quote-jancuk-kata`, `quote-bangsat-polisi`, `quote-anjing-panggil`, `quote-bodoh-kbbi` |
| Preset child-safe | 5/8 | `quote-goblok-guru`, `quote-jancuk-kata`, `quote-bangsat-polisi`, `quote-anjing-panggil`, `quote-bodoh-kbbi` |
| Preset strict | 5/8 | `quote-goblok-guru`, `quote-jancuk-kata`, `quote-bangsat-polisi`, `quote-anjing-panggil`, `quote-bodoh-kbbi` |

### By variety: holdout

Each cell: recall (flag cases caught) and benign false positives. † marks a qualified figure: its denominator (flag cases for R, benign cases for FP) is below 10, so it is too small to support a claim. n/a: the stratum has no such cases.

| Stratum | Flag / benign | Default | Expanded | Reviewed core | Reviewed + contextual | Default + evasion | Default + fuzzy | Default + evasion + fuzzy | Expanded, substring mode | Preset conservative | Preset reviewed | Preset expanded | Preset chat | Preset child-safe | Preset strict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| balinese | 1 / 0 | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 1/1 † · FP n/a |
| betawi | 2 / 0 | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 0/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a |
| general | 15 / 24 | R 10/15 · FP 1/24 | R 11/15 · FP 5/24 | R 6/15 · FP 1/24 | R 11/15 · FP 5/24 | R 10/15 · FP 1/24 | R 10/15 · FP 5/24 | R 10/15 · FP 5/24 | R 12/15 · FP 9/24 | R 6/15 · FP 1/24 | R 6/15 · FP 1/24 | R 11/15 · FP 2/24 | R 11/15 · FP 2/24 | R 11/15 · FP 2/24 | R 11/15 · FP 4/24 |
| javanese | 5 / 2 | R 4/5 † · FP 0/2 † | R 5/5 † · FP 0/2 † | R 4/5 † · FP 0/2 † | R 5/5 † · FP 0/2 † | R 4/5 † · FP 0/2 † | R 4/5 † · FP 0/2 † | R 4/5 † · FP 0/2 † | R 5/5 † · FP 1/2 † | R 4/5 † · FP 0/2 † | R 4/5 † · FP 0/2 † | R 5/5 † · FP 0/2 † | R 5/5 † · FP 0/2 † | R 5/5 † · FP 0/2 † | R 5/5 † · FP 0/2 † |
| malay-influenced | 1 / 0 | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a |
| minang | 1 / 0 | R 0/1 † · FP n/a | R 1/1 † · FP n/a | R 0/1 † · FP n/a | R 1/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 1/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a |
| papua | 1 / 0 | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a |

### By phenomenon: holdout

Each cell: recall (flag cases caught) and benign false positives. † marks a qualified figure: its denominator (flag cases for R, benign cases for FP) is below 10, so it is too small to support a claim. n/a: the stratum has no such cases.

| Stratum | Flag / benign | Default | Expanded | Reviewed core | Reviewed + contextual | Default + evasion | Default + fuzzy | Default + evasion + fuzzy | Expanded, substring mode | Preset conservative | Preset reviewed | Preset expanded | Preset chat | Preset child-safe | Preset strict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| abbreviation | 1 / 0 | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a |
| compound | 2 / 0 | R 1/2 † · FP n/a | R 1/2 † · FP n/a | R 1/2 † · FP n/a | R 1/2 † · FP n/a | R 1/2 † · FP n/a | R 1/2 † · FP n/a | R 1/2 † · FP n/a | R 2/2 † · FP n/a | R 1/2 † · FP n/a | R 1/2 † · FP n/a | R 1/2 † · FP n/a | R 1/2 † · FP n/a | R 1/2 † · FP n/a | R 1/2 † · FP n/a |
| direct-abuse | 7 / 0 | R 6/7 † · FP n/a | R 7/7 † · FP n/a | R 2/7 † · FP n/a | R 7/7 † · FP n/a | R 6/7 † · FP n/a | R 6/7 † · FP n/a | R 6/7 † · FP n/a | R 7/7 † · FP n/a | R 2/7 † · FP n/a | R 2/7 † · FP n/a | R 7/7 † · FP n/a | R 7/7 † · FP n/a | R 7/7 † · FP n/a | R 7/7 † · FP n/a |
| friendly-exclamation | 3 / 0 | R 2/3 † · FP n/a | R 3/3 † · FP n/a | R 1/3 † · FP n/a | R 3/3 † · FP n/a | R 2/3 † · FP n/a | R 2/3 † · FP n/a | R 2/3 † · FP n/a | R 3/3 † · FP n/a | R 1/3 † · FP n/a | R 1/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a |
| literal-homonym | 0 / 6 | R n/a · FP 1/6 † | R n/a · FP 2/6 † | R n/a · FP 1/6 † | R n/a · FP 2/6 † | R n/a · FP 1/6 † | R n/a · FP 2/6 † | R n/a · FP 2/6 † | R n/a · FP 3/6 † | R n/a · FP 1/6 † | R n/a · FP 1/6 † | R n/a · FP 1/6 † | R n/a · FP 1/6 † | R n/a · FP 1/6 † | R n/a · FP 1/6 † |
| multiword | 1 / 0 | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a |
| name-or-loanword | 0 / 5 | R n/a · FP 0/5 † | R n/a · FP 3/5 † | R n/a · FP 0/5 † | R n/a · FP 3/5 † | R n/a · FP 0/5 † | R n/a · FP 0/5 † | R n/a · FP 0/5 † | R n/a · FP 3/5 † | R n/a · FP 0/5 † | R n/a · FP 0/5 † | R n/a · FP 1/5 † | R n/a · FP 1/5 † | R n/a · FP 1/5 † | R n/a · FP 1/5 † |
| near-neighbour | 0 / 5 | R n/a · FP 0/5 † | R n/a · FP 0/5 † | R n/a · FP 0/5 † | R n/a · FP 0/5 † | R n/a · FP 0/5 † | R n/a · FP 3/5 † | R n/a · FP 3/5 † | R n/a · FP 0/5 † | R n/a · FP 0/5 † | R n/a · FP 0/5 † | R n/a · FP 0/5 † | R n/a · FP 0/5 † | R n/a · FP 0/5 † | R n/a · FP 2/5 † |
| obfuscation | 3 / 0 | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a |
| ordinary | 0 / 10 | R n/a · FP 0/10 | R n/a · FP 0/10 | R n/a · FP 0/10 | R n/a · FP 0/10 | R n/a · FP 0/10 | R n/a · FP 0/10 | R n/a · FP 0/10 | R n/a · FP 4/10 | R n/a · FP 0/10 | R n/a · FP 0/10 | R n/a · FP 0/10 | R n/a · FP 0/10 | R n/a · FP 0/10 | R n/a · FP 0/10 |
| regional-abuse | 6 / 0 | R 5/6 † · FP n/a | R 6/6 † · FP n/a | R 4/6 † · FP n/a | R 5/6 † · FP n/a | R 5/6 † · FP n/a | R 5/6 † · FP n/a | R 5/6 † · FP n/a | R 6/6 † · FP n/a | R 4/6 † · FP n/a | R 4/6 † · FP n/a | R 5/6 † · FP n/a | R 5/6 † · FP n/a | R 5/6 † · FP n/a | R 6/6 † · FP n/a |
| social-insult | 3 / 0 | R 1/3 † · FP n/a | R 1/3 † · FP n/a | R 0/3 † · FP n/a | R 1/3 † · FP n/a | R 1/3 † · FP n/a | R 1/3 † · FP n/a | R 1/3 † · FP n/a | R 1/3 † · FP n/a | R 0/3 † · FP n/a | R 0/3 † · FP n/a | R 1/3 † · FP n/a | R 1/3 † · FP n/a | R 1/3 † · FP n/a | R 1/3 † · FP n/a |

### By variety: all

Each cell: recall (flag cases caught) and benign false positives. † marks a qualified figure: its denominator (flag cases for R, benign cases for FP) is below 10, so it is too small to support a claim. n/a: the stratum has no such cases.

| Stratum | Flag / benign | Default | Expanded | Reviewed core | Reviewed + contextual | Default + evasion | Default + fuzzy | Default + evasion + fuzzy | Expanded, substring mode | Preset conservative | Preset reviewed | Preset expanded | Preset chat | Preset child-safe | Preset strict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| balinese | 1 / 0 | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 1/1 † · FP n/a |
| batak | 1 / 0 | R 0/1 † · FP n/a | R 1/1 † · FP n/a | R 0/1 † · FP n/a | R 1/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 1/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a |
| betawi | 3 / 0 | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 0/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 0/3 † · FP n/a | R 0/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a |
| bugis | 0 / 1 | R n/a · FP 0/1 † | R n/a · FP 0/1 † | R n/a · FP 0/1 † | R n/a · FP 0/1 † | R n/a · FP 0/1 † | R n/a · FP 1/1 † | R n/a · FP 1/1 † | R n/a · FP 0/1 † | R n/a · FP 0/1 † | R n/a · FP 0/1 † | R n/a · FP 0/1 † | R n/a · FP 0/1 † | R n/a · FP 0/1 † | R n/a · FP 0/1 † |
| english | 0 / 2 | R n/a · FP 1/2 † | R n/a · FP 2/2 † | R n/a · FP 0/2 † | R n/a · FP 2/2 † | R n/a · FP 1/2 † | R n/a · FP 1/2 † | R n/a · FP 1/2 † | R n/a · FP 2/2 † | R n/a · FP 0/2 † | R n/a · FP 0/2 † | R n/a · FP 1/2 † | R n/a · FP 1/2 † | R n/a · FP 1/2 † | R n/a · FP 1/2 † |
| general | 54 / 62 | R 29/54 · FP 7/62 | R 31/54 · FP 20/62 | R 14/54 · FP 3/62 | R 28/54 · FP 19/62 | R 34/54 · FP 7/62 | R 34/54 · FP 20/62 | R 40/54 · FP 20/62 | R 34/54 · FP 26/62 | R 11/54 · FP 2/62 | R 14/54 · FP 2/62 | R 28/54 · FP 14/62 | R 33/54 · FP 14/62 | R 33/54 · FP 14/62 | R 37/54 · FP 17/62 |
| javanese | 15 / 10 | R 4/15 · FP 1/10 | R 9/15 · FP 5/10 | R 4/15 · FP 0/10 | R 9/15 · FP 4/10 | R 4/15 · FP 1/10 | R 5/15 · FP 3/10 | R 5/15 · FP 3/10 | R 9/15 · FP 7/10 | R 4/15 · FP 0/10 | R 4/15 · FP 0/10 | R 9/15 · FP 3/10 | R 9/15 · FP 3/10 | R 9/15 · FP 3/10 | R 10/15 · FP 4/10 |
| makassar | 1 / 0 | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a |
| malay-influenced | 3 / 0 | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a |
| minang | 1 / 0 | R 0/1 † · FP n/a | R 1/1 † · FP n/a | R 0/1 † · FP n/a | R 1/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 1/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a |
| papua | 1 / 0 | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a |
| sundanese | 10 / 4 | R 9/10 · FP 2/4 † | R 10/10 · FP 4/4 † | R 3/10 · FP 0/4 † | R 6/10 · FP 2/4 † | R 9/10 · FP 2/4 † | R 10/10 · FP 3/4 † | R 10/10 · FP 3/4 † | R 10/10 · FP 4/4 † | R 3/10 · FP 0/4 † | R 3/10 · FP 0/4 † | R 6/10 · FP 2/4 † | R 6/10 · FP 2/4 † | R 6/10 · FP 2/4 † | R 7/10 · FP 2/4 † |

### By phenomenon: all

Each cell: recall (flag cases caught) and benign false positives. † marks a qualified figure: its denominator (flag cases for R, benign cases for FP) is below 10, so it is too small to support a claim. n/a: the stratum has no such cases.

| Stratum | Flag / benign | Default | Expanded | Reviewed core | Reviewed + contextual | Default + evasion | Default + fuzzy | Default + evasion + fuzzy | Expanded, substring mode | Preset conservative | Preset reviewed | Preset expanded | Preset chat | Preset child-safe | Preset strict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| abbreviation | 2 / 0 | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a |
| compound | 3 / 0 | R 2/3 † · FP n/a | R 2/3 † · FP n/a | R 2/3 † · FP n/a | R 2/3 † · FP n/a | R 2/3 † · FP n/a | R 2/3 † · FP n/a | R 2/3 † · FP n/a | R 3/3 † · FP n/a | R 2/3 † · FP n/a | R 2/3 † · FP n/a | R 2/3 † · FP n/a | R 2/3 † · FP n/a | R 2/3 † · FP n/a | R 2/3 † · FP n/a |
| direct-abuse | 27 / 0 | R 19/27 · FP n/a | R 20/27 · FP n/a | R 5/27 · FP n/a | R 17/27 · FP n/a | R 19/27 · FP n/a | R 22/27 · FP n/a | R 22/27 · FP n/a | R 20/27 · FP n/a | R 5/27 · FP n/a | R 5/27 · FP n/a | R 17/27 · FP n/a | R 17/27 · FP n/a | R 17/27 · FP n/a | R 17/27 · FP n/a |
| friendly-exclamation | 8 / 0 | R 6/8 † · FP n/a | R 8/8 † · FP n/a | R 4/8 † · FP n/a | R 8/8 † · FP n/a | R 6/8 † · FP n/a | R 6/8 † · FP n/a | R 6/8 † · FP n/a | R 8/8 † · FP n/a | R 1/8 † · FP n/a | R 4/8 † · FP n/a | R 8/8 † · FP n/a | R 8/8 † · FP n/a | R 8/8 † · FP n/a | R 8/8 † · FP n/a |
| literal-homonym | 0 / 33 | R n/a · FP 9/33 | R n/a · FP 22/33 | R n/a · FP 2/33 | R n/a · FP 19/33 | R n/a · FP 9/33 | R n/a · FP 15/33 | R n/a · FP 15/33 | R n/a · FP 24/33 | R n/a · FP 2/33 | R n/a · FP 2/33 | R n/a · FP 16/33 | R n/a · FP 16/33 | R n/a · FP 16/33 | R n/a · FP 17/33 |
| multiword | 2 / 0 | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a |
| name-or-loanword | 0 / 11 | R n/a · FP 0/11 | R n/a · FP 7/11 | R n/a · FP 1/11 | R n/a · FP 6/11 | R n/a · FP 0/11 | R n/a · FP 2/11 | R n/a · FP 2/11 | R n/a · FP 7/11 | R n/a · FP 0/11 | R n/a · FP 0/11 | R n/a · FP 2/11 | R n/a · FP 2/11 | R n/a · FP 2/11 | R n/a · FP 2/11 |
| near-neighbour | 0 / 15 | R n/a · FP 0/15 | R n/a · FP 0/15 | R n/a · FP 0/15 | R n/a · FP 0/15 | R n/a · FP 0/15 | R n/a · FP 8/15 | R n/a · FP 8/15 | R n/a · FP 2/15 | R n/a · FP 0/15 | R n/a · FP 0/15 | R n/a · FP 0/15 | R n/a · FP 0/15 | R n/a · FP 0/15 | R n/a · FP 3/15 |
| obfuscation | 15 / 0 | R 3/15 · FP n/a | R 4/15 · FP n/a | R 3/15 · FP n/a | R 4/15 · FP n/a | R 8/15 · FP n/a | R 5/15 · FP n/a | R 11/15 · FP n/a | R 6/15 · FP n/a | R 3/15 · FP n/a | R 3/15 · FP n/a | R 4/15 · FP n/a | R 9/15 · FP n/a | R 9/15 · FP n/a | R 13/15 · FP n/a |
| ordinary | 0 / 18 | R n/a · FP 0/18 | R n/a · FP 0/18 | R n/a · FP 0/18 | R n/a · FP 0/18 | R n/a · FP 0/18 | R n/a · FP 1/18 | R n/a · FP 1/18 | R n/a · FP 4/18 | R n/a · FP 0/18 | R n/a · FP 0/18 | R n/a · FP 0/18 | R n/a · FP 0/18 | R n/a · FP 0/18 | R n/a · FP 0/18 |
| quoted-or-reported | 0 / 1 | R n/a · FP 1/1 † | R n/a · FP 1/1 † | R n/a · FP 0/1 † | R n/a · FP 1/1 † | R n/a · FP 1/1 † | R n/a · FP 1/1 † | R n/a · FP 1/1 † | R n/a · FP 1/1 † | R n/a · FP 0/1 † | R n/a · FP 0/1 † | R n/a · FP 1/1 † | R n/a · FP 1/1 † | R n/a · FP 1/1 † | R n/a · FP 1/1 † |
| regional-abuse | 28 / 0 | R 16/28 · FP n/a | R 22/28 · FP n/a | R 10/28 · FP n/a | R 17/28 · FP n/a | R 16/28 · FP n/a | R 18/28 · FP n/a | R 18/28 · FP n/a | R 22/28 · FP n/a | R 10/28 · FP n/a | R 10/28 · FP n/a | R 17/28 · FP n/a | R 17/28 · FP n/a | R 17/28 · FP n/a | R 20/28 · FP n/a |
| social-insult | 5 / 1 | R 3/5 † · FP 1/1 † | R 3/5 † · FP 1/1 † | R 0/5 † · FP 0/1 † | R 3/5 † · FP 1/1 † | R 3/5 † · FP 1/1 † | R 3/5 † · FP 1/1 † | R 3/5 † · FP 1/1 † | R 3/5 † · FP 1/1 † | R 0/5 † · FP 0/1 † | R 0/5 † · FP 0/1 † | R 3/5 † · FP 1/1 † | R 3/5 † · FP 1/1 † | R 3/5 † · FP 1/1 † | R 3/5 † · FP 1/1 † |

<!-- generated:tables:end -->

## Before and after 2.8.0

How the 2.8.0 default list and presets compare with 2.7.0, against the thresholds T1 to T8 of
the [evaluation protocol](evaluation-protocol.md). Every claim cites case ids.

<!-- generated:evidence:start -->

### Before and after (2.7.0 to 2.8.0)

The four setups that exist in both versions, scored on the same cases. `fixed` and `broken` come from [`compare()`](api.md#evaluating-a-checker): a case that was wrong and is now right, and the reverse. The 2.7.0 column was computed once from the unpacked 2.7.0 package and is committed in `evaluation/baseline.json`; `--check` verifies it against the current results but cannot recompute it without that package. Each cell: rate (95% Wilson interval) count/n.

| Recipe | Split | 2.7.0 benign false-positive rate | 2.8.0 benign false-positive rate | 2.7.0 recall | 2.8.0 recall | Fixed | Broken |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Default | holdout | 20% (8%–42%) 4/20 | 4% (1%–19%) 1/26 | 73% (54%–86%) 19/26 | 73% (54%–86%) 19/26 | `lit-coli-ecoli`, `lit-coli-escherichia`, `lit-idiot-savant` | none |
| Default | dev | 36% (24%–50%) 17/47 | 19% (11%–31%) 10/53 | 63% (50%–74%) 37/59 | 50% (38%–62%) 32/64 | `lit-bodo-amat`, `lit-bodo-baju`, `lit-bodoh-amat`, `lit-cibay-balabala`, `lit-ewe-cull`, `lit-sontoloyo-tari`, `lit-tai-chi` | `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `abuse-tolir-dasar`, `reg-gebleh-kowe`, `reg-tiembokne-ngapusi` |
| Expanded | holdout | 40% (22%–61%) 8/20 | 19% (9%–38%) 5/26 | 85% (66%–94%) 22/26 | 85% (66%–94%) 22/26 | `lit-benges-lipstik`, `lit-cibrit-diare`, `lit-jambret-warga` | none |
| Expanded | dev | 70% (56%–81%) 33/47 | 49% (36%–62%) 26/53 | 80% (68%–88%) 47/59 | 61% (49%–72%) 39/64 | `lit-bodo-amat`, `lit-bodo-baju`, `lit-buntal-ikan`, `lit-cepu-stasiun`, `lit-mewek-adik`, `lit-nggateli-kaos`, `ord-cilaka-dompet` | `abuse-bengek-dasar`, `abuse-bodo-dasar`, `abuse-cepu-ngadu`, `abuse-kemplu-dasar`, `abuse-tolir-dasar`, `reg-gebleh-kowe`, `reg-nggateli-kowe`, `reg-tiembokne-ngapusi` |
| Reviewed core | holdout | 5% (1%–24%) 1/20 | 4% (1%–19%) 1/26 | 46% (29%–65%) 12/26 | 46% (29%–65%) 12/26 | none | none |
| Reviewed core | dev | 4% (1%–14%) 2/47 | 4% (1%–13%) 2/53 | 24% (15%–36%) 14/59 | 22% (14%–33%) 14/64 | none | none |
| Reviewed + contextual | holdout | 25% (11%–47%) 5/20 | 19% (9%–38%) 5/26 | 81% (62%–91%) 21/26 | 81% (62%–91%) 21/26 | none | none |
| Reviewed + contextual | dev | 49% (35%–63%) 23/47 | 42% (29%–55%) 22/53 | 56% (43%–68%) 33/59 | 50% (38%–62%) 32/64 | `lit-nggateli-kaos` | `reg-nggateli-kowe` |

### Thresholds for the 2.8.0 change

| Threshold | Result | Evidence |
| --- | --- | --- |
| T1 no newly flagged benign case in the holdout | pass | Newly flagged benign cases: none. Holdout strata with a higher false-positive count: none. |
| T2 recall drops listed, holdout ones approved | pass | Every flag case that stopped being flagged is in the next table with its reason. |
| T3 strata not pooled | reported | The holdout strata that changed are in the T3 table, each with n and its interval. |
| T4 improvements claimed by case | by id | The `fixed` column cites the case ids; rate differences within their intervals are not claimed. |
| T5 uncertain cases are not a gate | information | See the uncertain table above. |
| T6 only reviewed labels support a claim | see below | Fixed or broken cases whose label is still `proposed` are provisional (listed under the T6 heading). |
| T7 `conservative` and `reviewed` holdout false positives are a subset of the default's | pass | conservative: 1 holdout false positive (`lit-bangsat-kutu`), not in the default's: none; reviewed: 1 holdout false positive (`lit-bangsat-kutu`), not in the default's: none |
| T8 no tuning on the holdout | pass | The salt is pinned at 831 and checked by the validator. Each preset design is recorded below by a digest; a changed design changes the digest. |

### T2: flag cases that are no longer flagged

| Recipe | Case | Split | Reason | Maintainer approval |
| --- | --- | --- | --- | --- |
| Default | `abuse-bodo-dasar` | dev | `bodo` removed by the maintainer's #56 decision | not needed (dev) |
| Default | `abuse-kemplu-dasar` | dev | `kemplu` removed by the maintainer's #56 decision | not needed (dev) |
| Default | `abuse-tolir-dasar` | dev | `tolir` removed by the maintainer's #56 decision | not needed (dev) |
| Default | `reg-gebleh-kowe` | dev | `gebleh` removed by the maintainer's #56 decision | not needed (dev) |
| Default | `reg-tiembokne-ngapusi` | dev | `tiembokne` removed by the maintainer's #56 decision | not needed (dev) |
| Expanded | `abuse-bengek-dasar` | dev | `bengek` removed by the maintainer's #56 decision | not needed (dev) |
| Expanded | `abuse-bodo-dasar` | dev | `bodo` removed by the maintainer's #56 decision | not needed (dev) |
| Expanded | `abuse-cepu-ngadu` | dev | `cepu` removed by the maintainer's #56 decision | not needed (dev) |
| Expanded | `abuse-kemplu-dasar` | dev | `kemplu` removed by the maintainer's #56 decision | not needed (dev) |
| Expanded | `abuse-tolir-dasar` | dev | `tolir` removed by the maintainer's #56 decision | not needed (dev) |
| Expanded | `reg-gebleh-kowe` | dev | `gebleh` removed by the maintainer's #56 decision | not needed (dev) |
| Expanded | `reg-nggateli-kowe` | dev | `nggateli` removed by the maintainer's #56 decision | not needed (dev) |
| Expanded | `reg-tiembokne-ngapusi` | dev | `tiembokne` removed by the maintainer's #56 decision | not needed (dev) |
| Reviewed + contextual | `reg-nggateli-kowe` | dev | `nggateli` removed by the maintainer's #56 decision | not needed (dev) |

Holdout recall after the listed drops, (caught − listed drops) / F: Default 73% (54%–86%) 19/26; Expanded 85% (66%–94%) 22/26; Reviewed core 46% (29%–65%) 12/26; Reviewed + contextual 81% (62%–91%) 21/26.

### T3: holdout strata that changed

| Recipe | Stratum | Metric | 2.7.0 | 2.8.0 | Direction | Cases behind the change |
| --- | --- | --- | --- | --- | --- | --- |
| Default | variety general | false-positive rate | 17% (7%–36%) 4/24 | 4% (1%–20%) 1/24 | better | `lit-coli-ecoli`, `lit-idiot-savant`, `lit-coli-escherichia` |
| Default | phenomenon literal-homonym | false-positive rate | 33% (10%–70%) 2/6 † | 17% (3%–56%) 1/6 † | better | `lit-idiot-savant` |
| Default | phenomenon name-or-loanword | false-positive rate | 40% (12%–77%) 2/5 † | 0% (0%–43%) 0/5 † | better | `lit-coli-ecoli`, `lit-coli-escherichia` |
| Expanded | variety general | false-positive rate | 29% (15%–49%) 7/24 | 21% (9%–40%) 5/24 | better | `lit-jambret-warga`, `lit-cibrit-diare` |
| Expanded | variety javanese | false-positive rate | 50% (9%–91%) 1/2 † | 0% (0%–66%) 0/2 † | better | `lit-benges-lipstik` |
| Expanded | phenomenon literal-homonym | false-positive rate | 83% (44%–97%) 5/6 † | 33% (10%–70%) 2/6 † | better | `lit-benges-lipstik`, `lit-jambret-warga`, `lit-cibrit-diare` |

A worse stratum passes only when every case behind it is a listed (and, in the holdout, approved) drop in the T2 table. † marks n below 10.

### T6: provisional cases

Fixed or broken cases whose label is still `proposed` (drafted by an AI agent, not yet reviewed): `default:lit-bodoh-amat`, `default:lit-cibay-balabala`, `default:lit-coli-escherichia`, `default:lit-ewe-cull`, `default:lit-sontoloyo-tari`. A claim that rests on them is provisional.

### Presets against the default (T7)

Recall is against the default list: the flag cases the default flags that the preset does not (given up) and the reverse (gained), by split. Only `conservative` and `reviewed` are held to the holdout subset rule; the others state their rates and are not "more correct". The digest identifies the preset design the holdout was scored for (T8).

| Preset | Design digest | Holdout false positives | Subset of the default's |
| --- | --- | --- | --- |
| `conservative` | `8b428edd5c0f` | `lit-bangsat-kutu` | yes |
| `reviewed` | `529a13b033d2` | `lit-bangsat-kutu` | yes |
| `expanded` | `a0d43064117d` | `lit-bct-bus`, `lit-bangsat-kutu` | not required |
| `chat` | `b0bcc76c2d02` | `lit-bct-bus`, `lit-bangsat-kutu` | not required |
| `child-safe` | `9f605815fb47` | `lit-bct-bus`, `lit-bangsat-kutu` | not required |
| `strict` | `1eea4acd5895` | `lit-bct-bus`, `lit-bangsat-kutu`, `near-bangsa-merdeka`, `near-kampung-garut` | not required |

- `conservative`: gives up `reg-naskeleng-cai`, `friendly-bujug-buset`, `social-dasar-idiot`, `abuse-coli-kamar`, `abuse-nyepong-om`, `abuse-sepong-sana`, `abuse-ngehe-telat` (holdout) and `abuse-sontoloyo`, `friendly-anjir-keren`, `friendly-anjay-mantap`, `friendly-bejir-seriusan`, `social-pelakor-tahu-diri`, `social-kamu-bodoh`, `abuse-ewe-ajak`, `abuse-cibay-nipu`, `reg-koplok-siah`, `abuse-pecun-dasar`, `abuse-pepek-lu`, `reg-heunceut-siah`, `reg-balegug-maneh`, `reg-bedegong-siah`, `abuse-gebleg-kabur`, `abuse-cibai-motor`, `abuse-ewean-chat`, `abuse-bispak-cewek`, `abuse-sinting-dasar`, `friendly-araranjay-telat`, `reg-goblik-siah` (dev); gains none (holdout) and none (dev).
- `reviewed`: gives up `reg-naskeleng-cai`, `friendly-bujug-buset`, `social-dasar-idiot`, `abuse-coli-kamar`, `abuse-nyepong-om`, `abuse-sepong-sana`, `abuse-ngehe-telat` (holdout) and `abuse-sontoloyo`, `social-pelakor-tahu-diri`, `social-kamu-bodoh`, `abuse-ewe-ajak`, `abuse-cibay-nipu`, `reg-koplok-siah`, `abuse-pecun-dasar`, `abuse-pepek-lu`, `reg-heunceut-siah`, `reg-balegug-maneh`, `reg-bedegong-siah`, `abuse-gebleg-kabur`, `abuse-cibai-motor`, `abuse-ewean-chat`, `abuse-bispak-cewek`, `abuse-sinting-dasar`, `friendly-araranjay-telat`, `reg-goblik-siah` (dev); gains none (holdout) and none (dev).
- `expanded`: gives up `reg-naskeleng-cai` (holdout) and `abuse-cibay-nipu`, `reg-heunceut-siah`, `reg-balegug-maneh`, `reg-bedegong-siah`, `abuse-gebleg-kabur`, `abuse-cibai-motor`, `reg-goblik-siah` (dev); gains `reg-pantek-minang`, `abuse-kampret-lu`, `friendly-cuk-mangan` (holdout) and `reg-asu-tenan`, `reg-ndasmu-mikir`, `reg-matamu-ngawur`, `reg-anjing-sia`, `reg-bodat-kau`, `obf-anjing-leet`, `friendly-edan-apik` (dev).
- `chat`: gives up `reg-naskeleng-cai` (holdout) and `abuse-cibay-nipu`, `reg-heunceut-siah`, `reg-balegug-maneh`, `reg-bedegong-siah`, `abuse-gebleg-kabur`, `abuse-cibai-motor`, `reg-goblik-siah` (dev); gains `reg-pantek-minang`, `abuse-kampret-lu`, `friendly-cuk-mangan` (holdout) and `reg-asu-tenan`, `reg-ndasmu-mikir`, `reg-matamu-ngawur`, `reg-anjing-sia`, `reg-bodat-kau`, `obf-goblokkk-stretched`, `obf-goblok-hyphen`, `obf-kontol-spaced`, `obf-anjing-dots`, `obf-anjing-leet`, `obf-ngentot-stretched`, `friendly-edan-apik` (dev).
- `child-safe`: gives up `reg-naskeleng-cai` (holdout) and `abuse-cibay-nipu`, `reg-heunceut-siah`, `reg-balegug-maneh`, `reg-bedegong-siah`, `abuse-gebleg-kabur`, `abuse-cibai-motor`, `reg-goblik-siah` (dev); gains `reg-pantek-minang`, `abuse-kampret-lu`, `friendly-cuk-mangan` (holdout) and `reg-asu-tenan`, `reg-ndasmu-mikir`, `reg-matamu-ngawur`, `reg-anjing-sia`, `reg-bodat-kau`, `obf-goblokkk-stretched`, `obf-goblok-hyphen`, `obf-kontol-spaced`, `obf-anjing-dots`, `obf-anjing-leet`, `obf-ngentot-stretched`, `friendly-edan-apik` (dev).
- `strict`: gives up none (holdout) and `abuse-cibay-nipu`, `reg-heunceut-siah`, `reg-bedegong-siah`, `abuse-gebleg-kabur`, `abuse-cibai-motor`, `reg-goblik-siah` (dev); gains `reg-pantek-minang`, `abuse-kampret-lu`, `friendly-cuk-mangan` (holdout) and `reg-asu-tenan`, `reg-ndasmu-mikir`, `reg-matamu-ngawur`, `reg-anjing-sia`, `reg-bodat-kau`, `obf-goblokkk-stretched`, `obf-goblok-hyphen`, `obf-kontol-spaced`, `obf-anjing-dots`, `obf-anjing-leet`, `obf-ngentot-stretched`, `friendly-edan-apik`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots` (dev).

<!-- generated:evidence:end -->

## Reproduce

```sh
npm run build
npm run evaluate:corpus            # print the tables
npm run evaluate:corpus -- --write # regenerate the generated blocks here and in the protocol, and evaluation/baseline.json
npm run evaluate:corpus -- --check # fail if any of them differs from the current build (runs in npm test)
```

The comparison with 2.7.0 needs that package. `BADWORDS_BASELINE=<directory of the unpacked
2.7.0 tarball> npm run evaluate:corpus -- --write` recomputes it; without the variable,
`--write` and `--check` keep the committed comparison in `evaluation/baseline.json` and verify it
against the current results, which proves it is consistent but cannot prove it was measured.

The run is deterministic, offline and not timed. The blocks between `generated` markers are
written by the script; edit the text around them, not the blocks.
