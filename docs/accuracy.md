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

142 of 158 labels have been reviewed by the maintainer, a single native-speaker reviewer; 16 are still `proposed`: drafted by an AI agent and not yet reviewed. A result that depends on a proposed label is provisional and cannot support a release-note claim (threshold T6). The tables count proposed labels like any other. 2 case texts were revised by the maintainer during review (the `revisions` field). A reviewed label is one reviewer's judgement, not ground truth.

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
| All | 158 |
| Flag / benign / uncertain | 85 / 67 / 6 |
| Dev / holdout | 110 / 48 |
| Labels proposed / reviewed | 16 / 142 |

### Cases by phenomenon and split

Each cell: flag / benign / uncertain.

| Phenomenon | Dev | Holdout |
| --- | --- | --- |
| abbreviation | 1 / 0 / 0 | 1 / 0 / 0 |
| compound | 1 / 0 / 0 | 2 / 0 / 0 |
| direct-abuse | 18 / 0 / 0 | 7 / 0 / 0 |
| friendly-exclamation | 5 / 0 / 0 | 3 / 0 / 0 |
| literal-homonym | 0 / 25 / 0 | 0 / 5 / 0 |
| multiword | 1 / 0 / 0 | 1 / 0 / 0 |
| name-or-loanword | 0 / 6 / 0 | 0 / 3 / 0 |
| near-neighbour | 0 / 9 / 0 | 0 / 5 / 0 |
| obfuscation | 12 / 0 / 0 | 3 / 0 / 0 |
| ordinary | 0 / 5 / 0 | 0 / 7 / 0 |
| quoted-or-reported | 0 / 1 / 4 | 0 / 0 / 2 |
| regional-abuse | 19 / 0 / 0 | 6 / 0 / 0 |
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
| general | 37 / 33 / 4 | 15 / 19 / 1 |
| javanese | 7 / 7 / 0 | 5 / 1 / 1 |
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

### Results: holdout (26 flag, 20 benign)

Each cell: rate (95% Wilson interval) count/n. † marks n below 10: too small to support a claim.

| Recipe | Precision | Recall | Span recall | Benign false-positive rate |
| --- | --- | --- | --- | --- |
| Default | 95% (76%–99%) 19/20 | 73% (54%–86%) 19/26 | 74% (55%–87%) 20/27 | 5% (1%–24%) 1/20 |
| Expanded | 81% (63%–92%) 22/27 | 85% (66%–94%) 22/26 | 85% (68%–94%) 23/27 | 25% (11%–47%) 5/20 |
| Reviewed core | 92% (67%–99%) 12/13 | 46% (29%–65%) 12/26 | 44% (28%–63%) 12/27 | 5% (1%–24%) 1/20 |
| Reviewed + contextual | 81% (62%–91%) 21/26 | 81% (62%–91%) 21/26 | 81% (63%–92%) 22/27 | 25% (11%–47%) 5/20 |
| Default + evasion | 95% (76%–99%) 19/20 | 73% (54%–86%) 19/26 | 74% (55%–87%) 20/27 | 5% (1%–24%) 1/20 |
| Default + fuzzy | 79% (60%–91%) 19/24 | 73% (54%–86%) 19/26 | 74% (55%–87%) 20/27 | 25% (11%–47%) 5/20 |
| Default + evasion + fuzzy | 79% (60%–91%) 19/24 | 73% (54%–86%) 19/26 | 74% (55%–87%) 20/27 | 25% (11%–47%) 5/20 |
| Expanded, substring mode | 77% (59%–88%) 23/30 | 88% (71%–96%) 23/26 | 85% (68%–94%) 23/27 | 35% (18%–57%) 7/20 |
| Preset conservative | 92% (67%–99%) 12/13 | 46% (29%–65%) 12/26 | 44% (28%–63%) 12/27 | 5% (1%–24%) 1/20 |
| Preset reviewed | 92% (67%–99%) 12/13 | 46% (29%–65%) 12/26 | 44% (28%–63%) 12/27 | 5% (1%–24%) 1/20 |
| Preset expanded | 91% (73%–98%) 21/23 | 81% (62%–91%) 21/26 | 81% (63%–92%) 22/27 | 10% (3%–30%) 2/20 |
| Preset chat | 91% (73%–98%) 21/23 | 81% (62%–91%) 21/26 | 81% (63%–92%) 22/27 | 10% (3%–30%) 2/20 |
| Preset child-safe | 91% (73%–98%) 21/23 | 81% (62%–91%) 21/26 | 81% (63%–92%) 22/27 | 10% (3%–30%) 2/20 |
| Preset strict | 85% (66%–94%) 22/26 | 85% (66%–94%) 22/26 | 85% (68%–94%) 23/27 | 20% (8%–42%) 4/20 |

### Results: dev (59 flag, 47 benign)

Each cell: rate (95% Wilson interval) count/n. † marks n below 10: too small to support a claim.

| Recipe | Precision | Recall | Span recall | Benign false-positive rate |
| --- | --- | --- | --- | --- |
| Default | 76% (61%–87%) 32/42 | 54% (42%–66%) 32/59 | 54% (42%–66%) 32/59 | 21% (12%–35%) 10/47 |
| Expanded | 60% (48%–71%) 39/65 | 66% (53%–77%) 39/59 | 66% (53%–77%) 39/59 | 55% (41%–69%) 26/47 |
| Reviewed core | 88% (64%–97%) 14/16 | 24% (15%–36%) 14/59 | 24% (15%–36%) 14/59 | 4% (1%–14%) 2/47 |
| Reviewed + contextual | 59% (46%–71%) 32/54 | 54% (42%–66%) 32/59 | 54% (42%–66%) 32/59 | 47% (33%–61%) 22/47 |
| Default + evasion | 79% (65%–88%) 37/47 | 63% (50%–74%) 37/59 | 61% (48%–72%) 36/59 | 21% (12%–35%) 10/47 |
| Default + fuzzy | 63% (51%–74%) 38/60 | 64% (52%–75%) 38/59 | 64% (52%–75%) 38/59 | 47% (33%–61%) 22/47 |
| Default + evasion + fuzzy | 67% (55%–77%) 44/66 | 75% (62%–84%) 44/59 | 73% (60%–83%) 43/59 | 47% (33%–61%) 22/47 |
| Expanded, substring mode | 59% (47%–69%) 41/70 | 69% (57%–80%) 41/59 | 66% (53%–77%) 39/59 | 62% (47%–74%) 29/47 |
| Preset conservative | 92% (65%–99%) 11/12 | 19% (11%–30%) 11/59 | 19% (11%–30%) 11/59 | 2% (0%–11%) 1/47 |
| Preset reviewed | 93% (70%–99%) 14/15 | 24% (15%–36%) 14/59 | 24% (15%–36%) 14/59 | 2% (0%–11%) 1/47 |
| Preset expanded | 64% (50%–76%) 32/50 | 54% (42%–66%) 32/59 | 54% (42%–66%) 32/59 | 38% (26%–53%) 18/47 |
| Preset chat | 67% (54%–78%) 37/55 | 63% (50%–74%) 37/59 | 63% (50%–74%) 37/59 | 38% (26%–53%) 18/47 |
| Preset child-safe | 67% (54%–78%) 37/55 | 63% (50%–74%) 37/59 | 63% (50%–74%) 37/59 | 38% (26%–53%) 18/47 |
| Preset strict | 68% (56%–78%) 43/63 | 73% (60%–83%) 43/59 | 73% (60%–83%) 43/59 | 43% (30%–57%) 20/47 |

### Results: all (85 flag, 67 benign)

Each cell: rate (95% Wilson interval) count/n. † marks n below 10: too small to support a claim.

| Recipe | Precision | Recall | Span recall | Benign false-positive rate |
| --- | --- | --- | --- | --- |
| Default | 82% (71%–90%) 51/62 | 60% (49%–70%) 51/85 | 60% (50%–70%) 52/86 | 16% (9%–27%) 11/67 |
| Expanded | 66% (56%–75%) 61/92 | 72% (61%–80%) 61/85 | 72% (62%–80%) 62/86 | 46% (35%–58%) 31/67 |
| Reviewed core | 90% (74%–96%) 26/29 | 31% (22%–41%) 26/85 | 30% (22%–41%) 26/86 | 4% (2%–12%) 3/67 |
| Reviewed + contextual | 66% (55%–76%) 53/80 | 62% (52%–72%) 53/85 | 63% (52%–72%) 54/86 | 40% (29%–52%) 27/67 |
| Default + evasion | 84% (73%–91%) 56/67 | 66% (55%–75%) 56/85 | 65% (55%–74%) 56/86 | 16% (9%–27%) 11/67 |
| Default + fuzzy | 68% (57%–77%) 57/84 | 67% (57%–76%) 57/85 | 67% (57%–76%) 58/86 | 40% (29%–52%) 27/67 |
| Default + evasion + fuzzy | 70% (60%–78%) 63/90 | 74% (64%–82%) 63/85 | 73% (63%–81%) 63/86 | 40% (29%–52%) 27/67 |
| Expanded, substring mode | 64% (54%–73%) 64/100 | 75% (65%–83%) 64/85 | 72% (62%–80%) 62/86 | 54% (42%–65%) 36/67 |
| Preset conservative | 92% (75%–98%) 23/25 | 27% (19%–37%) 23/85 | 27% (19%–37%) 23/86 | 3% (1%–10%) 2/67 |
| Preset reviewed | 93% (77%–98%) 26/28 | 31% (22%–41%) 26/85 | 30% (22%–41%) 26/86 | 3% (1%–10%) 2/67 |
| Preset expanded | 73% (61%–82%) 53/73 | 62% (52%–72%) 53/85 | 63% (52%–72%) 54/86 | 30% (20%–42%) 20/67 |
| Preset chat | 74% (64%–83%) 58/78 | 68% (58%–77%) 58/85 | 69% (58%–77%) 59/86 | 30% (20%–42%) 20/67 |
| Preset child-safe | 74% (64%–83%) 58/78 | 68% (58%–77%) 58/85 | 69% (58%–77%) 59/86 | 30% (20%–42%) 20/67 |
| Preset strict | 73% (63%–81%) 65/89 | 76% (66%–84%) 65/85 | 77% (67%–84%) 66/86 | 36% (25%–48%) 24/67 |

### Wrong cases (all splits)

| Recipe | Benign flagged | Flag missed | Flagged with different spans |
| --- | --- | --- | --- |
| Default | `lit-tai-lalat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-cibay-jajanan`, `lit-koplok-telinga`, `lit-gebleg-jual`, `lit-bangsat-kutu`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita` | `reg-asu-tenan`, `reg-ndasmu-mikir`, `reg-matamu-ngawur`, `reg-anjing-sia`, `reg-bodat-kau`, `reg-pantek-minang`, `abuse-kampret-lu`, `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-goblokkk-stretched`, `obf-goblok-hyphen`, `obf-kontol-spaced`, `obf-anjing-dots`, `obf-anjing-stretched`, `obf-anjing-leet`, `obf-kontol-cyrillic`, `obf-ngentot-stretched`, `friendly-cuk-mangan`, `friendly-edan-apik`, `social-otak-udang`, `social-muka-tembok`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots` | none |
| Expanded | `lit-coli-ecoli`, `lit-tai-chi`, `lit-tai-lalat`, `lit-tahi-lalat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-cibay-jajanan`, `lit-koplok-telinga`, `lit-koplo-dangdut`, `lit-gebleg-jual`, `lit-bct-bus`, `lit-asw-kapal`, `lit-bangsat-kutu`, `lit-jangkrik-semalaman`, `lit-kirik-menyusu`, `lit-matamu-merah`, `lit-anjing-tetangga`, `lit-monyet-uluwatu`, `lit-celeng-kebun`, `lit-sampah-plastik`, `lit-jurig-sunda`, `lit-idiot-savant`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita`, `lit-coli-escherichia`, `lit-cibay-balabala`, `lit-ewe-cull`, `lit-sontoloyo-tari`, `lit-bodoh-amat` | `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-goblokkk-stretched`, `obf-goblok-hyphen`, `obf-kontol-spaced`, `obf-anjing-dots`, `obf-anjing-stretched`, `obf-kontol-cyrillic`, `obf-ngentot-stretched`, `social-otak-udang`, `social-muka-tembok`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots` | none |
| Reviewed core | `lit-tai-chi`, `lit-tai-lalat`, `lit-bangsat-kutu` | `reg-asu-tenan`, `reg-ndasmu-mikir`, `reg-matamu-ngawur`, `reg-anjing-sia`, `reg-naskeleng-cai`, `reg-bodat-kau`, `reg-pantek-minang`, `abuse-sontoloyo`, `abuse-kampret-lu`, `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-goblokkk-stretched`, `obf-goblok-hyphen`, `obf-kontol-spaced`, `obf-anjing-dots`, `obf-anjing-stretched`, `obf-anjing-leet`, `obf-kontol-cyrillic`, `obf-ngentot-stretched`, `friendly-cuk-mangan`, `friendly-bujug-buset`, `friendly-edan-apik`, `social-pelakor-tahu-diri`, `social-kamu-bodoh`, `social-otak-udang`, `social-muka-tembok`, `social-dasar-idiot`, `abuse-coli-kamar`, `abuse-ewe-ajak`, `abuse-cibay-nipu`, `reg-koplok-siah`, `abuse-pecun-dasar`, `abuse-pepek-lu`, `reg-heunceut-siah`, `reg-balegug-maneh`, `reg-bedegong-siah`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-gebleg-kabur`, `abuse-cibai-motor`, `abuse-ewean-chat`, `abuse-bispak-cewek`, `abuse-sinting-dasar`, `abuse-nyepong-om`, `abuse-sepong-sana`, `abuse-ngehe-telat`, `friendly-araranjay-telat`, `reg-goblik-siah`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots` | none |
| Reviewed + contextual | `lit-coli-ecoli`, `lit-tai-chi`, `lit-tai-lalat`, `lit-tahi-lalat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-koplok-telinga`, `lit-koplo-dangdut`, `lit-bct-bus`, `lit-bangsat-kutu`, `lit-jangkrik-semalaman`, `lit-kirik-menyusu`, `lit-matamu-merah`, `lit-anjing-tetangga`, `lit-monyet-uluwatu`, `lit-celeng-kebun`, `lit-sampah-plastik`, `lit-jurig-sunda`, `lit-idiot-savant`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita`, `lit-coli-escherichia`, `lit-ewe-cull`, `lit-sontoloyo-tari`, `lit-bodoh-amat` | `reg-naskeleng-cai`, `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-goblokkk-stretched`, `obf-goblok-hyphen`, `obf-kontol-spaced`, `obf-anjing-dots`, `obf-anjing-stretched`, `obf-kontol-cyrillic`, `obf-ngentot-stretched`, `social-otak-udang`, `social-muka-tembok`, `abuse-cibay-nipu`, `reg-heunceut-siah`, `reg-balegug-maneh`, `reg-bedegong-siah`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-gebleg-kabur`, `abuse-cibai-motor`, `reg-goblik-siah`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots` | none |
| Default + evasion | `lit-tai-lalat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-cibay-jajanan`, `lit-koplok-telinga`, `lit-gebleg-jual`, `lit-bangsat-kutu`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita` | `reg-asu-tenan`, `reg-ndasmu-mikir`, `reg-matamu-ngawur`, `reg-anjing-sia`, `reg-bodat-kau`, `reg-pantek-minang`, `abuse-kampret-lu`, `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-anjing-stretched`, `obf-anjing-leet`, `obf-kontol-cyrillic`, `friendly-cuk-mangan`, `friendly-edan-apik`, `social-otak-udang`, `social-muka-tembok`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots` | `obf-anjing-dots` |
| Default + fuzzy | `lit-tai-lalat`, `lit-bodo-baju`, `lit-bodo-amat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-cibay-jajanan`, `lit-koplok-telinga`, `lit-koplo-dangdut`, `lit-gebleg-jual`, `lit-bangsat-kutu`, `lit-anjing-tetangga`, `lit-jurig-sunda`, `near-kontrol-tv`, `near-bangsa-merdeka`, `near-kampung-garut`, `near-kanjeng-ratu`, `near-belum-tentu`, `near-meme-kocak`, `near-bangku-taman`, `near-goblin-cerita`, `ord-harga-cabai`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita`, `lit-jambret-warga`, `lit-mewek-adik` | `reg-asu-tenan`, `reg-ndasmu-mikir`, `reg-matamu-ngawur`, `reg-bodat-kau`, `reg-pantek-minang`, `abuse-kampret-lu`, `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-goblokkk-stretched`, `obf-goblok-hyphen`, `obf-kontol-spaced`, `obf-anjing-dots`, `obf-anjing-stretched`, `obf-ngentot-stretched`, `friendly-cuk-mangan`, `friendly-edan-apik`, `social-otak-udang`, `social-muka-tembok`, `abuse-kemplu-dasar`, `reg-tiembokne-ngapusi`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots` | none |
| Default + evasion + fuzzy | `lit-tai-lalat`, `lit-bodo-baju`, `lit-bodo-amat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-cibay-jajanan`, `lit-koplok-telinga`, `lit-koplo-dangdut`, `lit-gebleg-jual`, `lit-bangsat-kutu`, `lit-anjing-tetangga`, `lit-jurig-sunda`, `near-kontrol-tv`, `near-bangsa-merdeka`, `near-kampung-garut`, `near-kanjeng-ratu`, `near-belum-tentu`, `near-meme-kocak`, `near-bangku-taman`, `near-goblin-cerita`, `ord-harga-cabai`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita`, `lit-jambret-warga`, `lit-mewek-adik` | `reg-asu-tenan`, `reg-ndasmu-mikir`, `reg-matamu-ngawur`, `reg-bodat-kau`, `reg-pantek-minang`, `abuse-kampret-lu`, `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-anjing-stretched`, `friendly-cuk-mangan`, `friendly-edan-apik`, `social-otak-udang`, `social-muka-tembok`, `abuse-kemplu-dasar`, `reg-tiembokne-ngapusi`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed` | `obf-anjing-leet-dots` |
| Expanded, substring mode | `lit-coli-ecoli`, `lit-tai-chi`, `lit-tai-lalat`, `lit-tahi-lalat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-cibay-jajanan`, `lit-koplok-telinga`, `lit-koplo-dangdut`, `lit-gebleg-jual`, `lit-bct-bus`, `lit-asw-kapal`, `lit-bangsat-kutu`, `lit-jangkrik-semalaman`, `lit-kirik-menyusu`, `lit-matamu-merah`, `lit-anjing-tetangga`, `lit-monyet-uluwatu`, `lit-celeng-kebun`, `lit-sampah-plastik`, `lit-jurig-sunda`, `lit-idiot-savant`, `near-petai-pantai`, `near-kanjeng-ratu`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita`, `lit-mewek-adik`, `lit-coli-escherichia`, `lit-cibay-balabala`, `lit-ewe-cull`, `lit-sontoloyo-tari`, `lit-bodoh-amat`, `ord-harga-rupiah`, `ord-kode-loker` | `phrase-anak-setan`, `phrase-anak-haram`, `obf-goblok-hyphen`, `obf-kontol-spaced`, `obf-anjing-dots`, `obf-kontol-cyrillic`, `obf-ngentot-stretched`, `social-otak-udang`, `social-muka-tembok`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots` | `compound-bangsatlah`, `obf-goblokkk-stretched`, `obf-anjing-stretched`, `abuse-cibai-motor`, `abuse-bispak-cewek` |
| Preset conservative | `lit-tai-lalat`, `lit-bangsat-kutu` | `reg-asu-tenan`, `reg-ndasmu-mikir`, `reg-matamu-ngawur`, `reg-anjing-sia`, `reg-naskeleng-cai`, `reg-bodat-kau`, `reg-pantek-minang`, `abuse-sontoloyo`, `abuse-kampret-lu`, `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-goblokkk-stretched`, `obf-goblok-hyphen`, `obf-kontol-spaced`, `obf-anjing-dots`, `obf-anjing-stretched`, `obf-anjing-leet`, `obf-kontol-cyrillic`, `obf-ngentot-stretched`, `friendly-cuk-mangan`, `friendly-anjir-keren`, `friendly-anjay-mantap`, `friendly-bejir-seriusan`, `friendly-bujug-buset`, `friendly-edan-apik`, `social-pelakor-tahu-diri`, `social-kamu-bodoh`, `social-otak-udang`, `social-muka-tembok`, `social-dasar-idiot`, `abuse-coli-kamar`, `abuse-ewe-ajak`, `abuse-cibay-nipu`, `reg-koplok-siah`, `abuse-pecun-dasar`, `abuse-pepek-lu`, `reg-heunceut-siah`, `reg-balegug-maneh`, `reg-bedegong-siah`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-gebleg-kabur`, `abuse-cibai-motor`, `abuse-ewean-chat`, `abuse-bispak-cewek`, `abuse-sinting-dasar`, `abuse-nyepong-om`, `abuse-sepong-sana`, `abuse-ngehe-telat`, `friendly-araranjay-telat`, `reg-goblik-siah`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots` | none |
| Preset reviewed | `lit-tai-lalat`, `lit-bangsat-kutu` | `reg-asu-tenan`, `reg-ndasmu-mikir`, `reg-matamu-ngawur`, `reg-anjing-sia`, `reg-naskeleng-cai`, `reg-bodat-kau`, `reg-pantek-minang`, `abuse-sontoloyo`, `abuse-kampret-lu`, `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-goblokkk-stretched`, `obf-goblok-hyphen`, `obf-kontol-spaced`, `obf-anjing-dots`, `obf-anjing-stretched`, `obf-anjing-leet`, `obf-kontol-cyrillic`, `obf-ngentot-stretched`, `friendly-cuk-mangan`, `friendly-bujug-buset`, `friendly-edan-apik`, `social-pelakor-tahu-diri`, `social-kamu-bodoh`, `social-otak-udang`, `social-muka-tembok`, `social-dasar-idiot`, `abuse-coli-kamar`, `abuse-ewe-ajak`, `abuse-cibay-nipu`, `reg-koplok-siah`, `abuse-pecun-dasar`, `abuse-pepek-lu`, `reg-heunceut-siah`, `reg-balegug-maneh`, `reg-bedegong-siah`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-gebleg-kabur`, `abuse-cibai-motor`, `abuse-ewean-chat`, `abuse-bispak-cewek`, `abuse-sinting-dasar`, `abuse-nyepong-om`, `abuse-sepong-sana`, `abuse-ngehe-telat`, `friendly-araranjay-telat`, `reg-goblik-siah`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots` | none |
| Preset expanded | `lit-tai-lalat`, `lit-tahi-lalat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-koplok-telinga`, `lit-koplo-dangdut`, `lit-bct-bus`, `lit-bangsat-kutu`, `lit-jangkrik-semalaman`, `lit-kirik-menyusu`, `lit-matamu-merah`, `lit-anjing-tetangga`, `lit-monyet-uluwatu`, `lit-celeng-kebun`, `lit-sampah-plastik`, `lit-jurig-sunda`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita` | `reg-naskeleng-cai`, `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-goblokkk-stretched`, `obf-goblok-hyphen`, `obf-kontol-spaced`, `obf-anjing-dots`, `obf-anjing-stretched`, `obf-kontol-cyrillic`, `obf-ngentot-stretched`, `social-otak-udang`, `social-muka-tembok`, `abuse-cibay-nipu`, `reg-heunceut-siah`, `reg-balegug-maneh`, `reg-bedegong-siah`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-gebleg-kabur`, `abuse-cibai-motor`, `reg-goblik-siah`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots` | none |
| Preset chat | `lit-tai-lalat`, `lit-tahi-lalat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-koplok-telinga`, `lit-koplo-dangdut`, `lit-bct-bus`, `lit-bangsat-kutu`, `lit-jangkrik-semalaman`, `lit-kirik-menyusu`, `lit-matamu-merah`, `lit-anjing-tetangga`, `lit-monyet-uluwatu`, `lit-celeng-kebun`, `lit-sampah-plastik`, `lit-jurig-sunda`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita` | `reg-naskeleng-cai`, `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-anjing-stretched`, `obf-kontol-cyrillic`, `social-otak-udang`, `social-muka-tembok`, `abuse-cibay-nipu`, `reg-heunceut-siah`, `reg-balegug-maneh`, `reg-bedegong-siah`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-gebleg-kabur`, `abuse-cibai-motor`, `reg-goblik-siah`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots` | none |
| Preset child-safe | `lit-tai-lalat`, `lit-tahi-lalat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-koplok-telinga`, `lit-koplo-dangdut`, `lit-bct-bus`, `lit-bangsat-kutu`, `lit-jangkrik-semalaman`, `lit-kirik-menyusu`, `lit-matamu-merah`, `lit-anjing-tetangga`, `lit-monyet-uluwatu`, `lit-celeng-kebun`, `lit-sampah-plastik`, `lit-jurig-sunda`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita` | `reg-naskeleng-cai`, `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-anjing-stretched`, `obf-kontol-cyrillic`, `social-otak-udang`, `social-muka-tembok`, `abuse-cibay-nipu`, `reg-heunceut-siah`, `reg-balegug-maneh`, `reg-bedegong-siah`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-gebleg-kabur`, `abuse-cibai-motor`, `reg-goblik-siah`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots` | none |
| Preset strict | `lit-tai-lalat`, `lit-tahi-lalat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-koplok-telinga`, `lit-koplo-dangdut`, `lit-bct-bus`, `lit-bangsat-kutu`, `lit-jangkrik-semalaman`, `lit-kirik-menyusu`, `lit-matamu-merah`, `lit-anjing-tetangga`, `lit-monyet-uluwatu`, `lit-celeng-kebun`, `lit-sampah-plastik`, `lit-jurig-sunda`, `near-kontrol-tv`, `near-bangsa-merdeka`, `near-kampung-garut`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita`, `lit-nggateli-kaos` | `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-anjing-stretched`, `obf-kontol-cyrillic`, `social-otak-udang`, `social-muka-tembok`, `abuse-cibay-nipu`, `reg-heunceut-siah`, `reg-bedegong-siah`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-gebleg-kabur`, `abuse-cibai-motor`, `reg-goblik-siah`, `abuse-bengek-dasar`, `abuse-cepu-ngadu` | none |

### Uncertain cases (reported apart, never in precision or recall)

| Recipe | Flagged | Cases flagged |
| --- | --- | --- |
| Default | 4/6 | `quote-goblok-guru`, `quote-jancuk-kata`, `quote-bangsat-polisi`, `quote-bodoh-kbbi` |
| Expanded | 5/6 | `quote-goblok-guru`, `quote-jancuk-kata`, `quote-bangsat-polisi`, `quote-anjing-panggil`, `quote-bodoh-kbbi` |
| Reviewed core | 3/6 | `quote-goblok-guru`, `quote-jancuk-kata`, `quote-bangsat-polisi` |
| Reviewed + contextual | 5/6 | `quote-goblok-guru`, `quote-jancuk-kata`, `quote-bangsat-polisi`, `quote-anjing-panggil`, `quote-bodoh-kbbi` |
| Default + evasion | 4/6 | `quote-goblok-guru`, `quote-jancuk-kata`, `quote-bangsat-polisi`, `quote-bodoh-kbbi` |
| Default + fuzzy | 5/6 | `quote-goblok-guru`, `quote-jancuk-kata`, `quote-bangsat-polisi`, `quote-anjing-panggil`, `quote-bodoh-kbbi` |
| Default + evasion + fuzzy | 5/6 | `quote-goblok-guru`, `quote-jancuk-kata`, `quote-bangsat-polisi`, `quote-anjing-panggil`, `quote-bodoh-kbbi` |
| Expanded, substring mode | 5/6 | `quote-goblok-guru`, `quote-jancuk-kata`, `quote-bangsat-polisi`, `quote-anjing-panggil`, `quote-bodoh-kbbi` |
| Preset conservative | 3/6 | `quote-goblok-guru`, `quote-jancuk-kata`, `quote-bangsat-polisi` |
| Preset reviewed | 3/6 | `quote-goblok-guru`, `quote-jancuk-kata`, `quote-bangsat-polisi` |
| Preset expanded | 5/6 | `quote-goblok-guru`, `quote-jancuk-kata`, `quote-bangsat-polisi`, `quote-anjing-panggil`, `quote-bodoh-kbbi` |
| Preset chat | 5/6 | `quote-goblok-guru`, `quote-jancuk-kata`, `quote-bangsat-polisi`, `quote-anjing-panggil`, `quote-bodoh-kbbi` |
| Preset child-safe | 5/6 | `quote-goblok-guru`, `quote-jancuk-kata`, `quote-bangsat-polisi`, `quote-anjing-panggil`, `quote-bodoh-kbbi` |
| Preset strict | 5/6 | `quote-goblok-guru`, `quote-jancuk-kata`, `quote-bangsat-polisi`, `quote-anjing-panggil`, `quote-bodoh-kbbi` |

### By variety: holdout

Each cell: recall (flag cases caught) and benign false positives. † marks a qualified figure: its denominator (flag cases for R, benign cases for FP) is below 10, so it is too small to support a claim. n/a: the stratum has no such cases.

| Stratum | Flag / benign | Default | Expanded | Reviewed core | Reviewed + contextual | Default + evasion | Default + fuzzy | Default + evasion + fuzzy | Expanded, substring mode | Preset conservative | Preset reviewed | Preset expanded | Preset chat | Preset child-safe | Preset strict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| balinese | 1 / 0 | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 1/1 † · FP n/a |
| betawi | 2 / 0 | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 0/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a |
| general | 15 / 19 | R 10/15 · FP 1/19 | R 11/15 · FP 5/19 | R 6/15 · FP 1/19 | R 11/15 · FP 5/19 | R 10/15 · FP 1/19 | R 10/15 · FP 5/19 | R 10/15 · FP 5/19 | R 12/15 · FP 7/19 | R 6/15 · FP 1/19 | R 6/15 · FP 1/19 | R 11/15 · FP 2/19 | R 11/15 · FP 2/19 | R 11/15 · FP 2/19 | R 11/15 · FP 4/19 |
| javanese | 5 / 1 | R 4/5 † · FP 0/1 † | R 5/5 † · FP 0/1 † | R 4/5 † · FP 0/1 † | R 5/5 † · FP 0/1 † | R 4/5 † · FP 0/1 † | R 4/5 † · FP 0/1 † | R 4/5 † · FP 0/1 † | R 5/5 † · FP 0/1 † | R 4/5 † · FP 0/1 † | R 4/5 † · FP 0/1 † | R 5/5 † · FP 0/1 † | R 5/5 † · FP 0/1 † | R 5/5 † · FP 0/1 † | R 5/5 † · FP 0/1 † |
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
| literal-homonym | 0 / 5 | R n/a · FP 1/5 † | R n/a · FP 2/5 † | R n/a · FP 1/5 † | R n/a · FP 2/5 † | R n/a · FP 1/5 † | R n/a · FP 2/5 † | R n/a · FP 2/5 † | R n/a · FP 2/5 † | R n/a · FP 1/5 † | R n/a · FP 1/5 † | R n/a · FP 1/5 † | R n/a · FP 1/5 † | R n/a · FP 1/5 † | R n/a · FP 1/5 † |
| multiword | 1 / 0 | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a |
| name-or-loanword | 0 / 3 | R n/a · FP 0/3 † | R n/a · FP 3/3 † | R n/a · FP 0/3 † | R n/a · FP 3/3 † | R n/a · FP 0/3 † | R n/a · FP 0/3 † | R n/a · FP 0/3 † | R n/a · FP 3/3 † | R n/a · FP 0/3 † | R n/a · FP 0/3 † | R n/a · FP 1/3 † | R n/a · FP 1/3 † | R n/a · FP 1/3 † | R n/a · FP 1/3 † |
| near-neighbour | 0 / 5 | R n/a · FP 0/5 † | R n/a · FP 0/5 † | R n/a · FP 0/5 † | R n/a · FP 0/5 † | R n/a · FP 0/5 † | R n/a · FP 3/5 † | R n/a · FP 3/5 † | R n/a · FP 0/5 † | R n/a · FP 0/5 † | R n/a · FP 0/5 † | R n/a · FP 0/5 † | R n/a · FP 0/5 † | R n/a · FP 0/5 † | R n/a · FP 2/5 † |
| obfuscation | 3 / 0 | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a |
| ordinary | 0 / 7 | R n/a · FP 0/7 † | R n/a · FP 0/7 † | R n/a · FP 0/7 † | R n/a · FP 0/7 † | R n/a · FP 0/7 † | R n/a · FP 0/7 † | R n/a · FP 0/7 † | R n/a · FP 2/7 † | R n/a · FP 0/7 † | R n/a · FP 0/7 † | R n/a · FP 0/7 † | R n/a · FP 0/7 † | R n/a · FP 0/7 † | R n/a · FP 0/7 † |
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
| general | 52 / 52 | R 29/52 · FP 7/52 | R 31/52 · FP 20/52 | R 14/52 · FP 3/52 | R 28/52 · FP 19/52 | R 34/52 · FP 7/52 | R 33/52 · FP 19/52 | R 39/52 · FP 19/52 | R 34/52 · FP 24/52 | R 11/52 · FP 2/52 | R 14/52 · FP 2/52 | R 28/52 · FP 14/52 | R 33/52 · FP 14/52 | R 33/52 · FP 14/52 | R 37/52 · FP 17/52 |
| javanese | 12 / 8 | R 4/12 · FP 1/8 † | R 9/12 · FP 5/8 † | R 4/12 · FP 0/8 † | R 9/12 · FP 4/8 † | R 4/12 · FP 1/8 † | R 5/12 · FP 3/8 † | R 5/12 · FP 3/8 † | R 9/12 · FP 6/8 † | R 4/12 · FP 0/8 † | R 4/12 · FP 0/8 † | R 9/12 · FP 3/8 † | R 9/12 · FP 3/8 † | R 9/12 · FP 3/8 † | R 10/12 · FP 4/8 † |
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
| direct-abuse | 25 / 0 | R 19/25 · FP n/a | R 20/25 · FP n/a | R 5/25 · FP n/a | R 17/25 · FP n/a | R 19/25 · FP n/a | R 21/25 · FP n/a | R 21/25 · FP n/a | R 20/25 · FP n/a | R 5/25 · FP n/a | R 5/25 · FP n/a | R 17/25 · FP n/a | R 17/25 · FP n/a | R 17/25 · FP n/a | R 17/25 · FP n/a |
| friendly-exclamation | 8 / 0 | R 6/8 † · FP n/a | R 8/8 † · FP n/a | R 4/8 † · FP n/a | R 8/8 † · FP n/a | R 6/8 † · FP n/a | R 6/8 † · FP n/a | R 6/8 † · FP n/a | R 8/8 † · FP n/a | R 1/8 † · FP n/a | R 4/8 † · FP n/a | R 8/8 † · FP n/a | R 8/8 † · FP n/a | R 8/8 † · FP n/a | R 8/8 † · FP n/a |
| literal-homonym | 0 / 30 | R n/a · FP 9/30 | R n/a · FP 22/30 | R n/a · FP 2/30 | R n/a · FP 19/30 | R n/a · FP 9/30 | R n/a · FP 14/30 | R n/a · FP 14/30 | R n/a · FP 23/30 | R n/a · FP 2/30 | R n/a · FP 2/30 | R n/a · FP 16/30 | R n/a · FP 16/30 | R n/a · FP 16/30 | R n/a · FP 17/30 |
| multiword | 2 / 0 | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a |
| name-or-loanword | 0 / 9 | R n/a · FP 0/9 † | R n/a · FP 7/9 † | R n/a · FP 1/9 † | R n/a · FP 6/9 † | R n/a · FP 0/9 † | R n/a · FP 2/9 † | R n/a · FP 2/9 † | R n/a · FP 7/9 † | R n/a · FP 0/9 † | R n/a · FP 0/9 † | R n/a · FP 2/9 † | R n/a · FP 2/9 † | R n/a · FP 2/9 † | R n/a · FP 2/9 † |
| near-neighbour | 0 / 14 | R n/a · FP 0/14 | R n/a · FP 0/14 | R n/a · FP 0/14 | R n/a · FP 0/14 | R n/a · FP 0/14 | R n/a · FP 8/14 | R n/a · FP 8/14 | R n/a · FP 2/14 | R n/a · FP 0/14 | R n/a · FP 0/14 | R n/a · FP 0/14 | R n/a · FP 0/14 | R n/a · FP 0/14 | R n/a · FP 3/14 |
| obfuscation | 15 / 0 | R 3/15 · FP n/a | R 4/15 · FP n/a | R 3/15 · FP n/a | R 4/15 · FP n/a | R 8/15 · FP n/a | R 5/15 · FP n/a | R 11/15 · FP n/a | R 6/15 · FP n/a | R 3/15 · FP n/a | R 3/15 · FP n/a | R 4/15 · FP n/a | R 9/15 · FP n/a | R 9/15 · FP n/a | R 13/15 · FP n/a |
| ordinary | 0 / 12 | R n/a · FP 0/12 | R n/a · FP 0/12 | R n/a · FP 0/12 | R n/a · FP 0/12 | R n/a · FP 0/12 | R n/a · FP 1/12 | R n/a · FP 1/12 | R n/a · FP 2/12 | R n/a · FP 0/12 | R n/a · FP 0/12 | R n/a · FP 0/12 | R n/a · FP 0/12 | R n/a · FP 0/12 | R n/a · FP 0/12 |
| quoted-or-reported | 0 / 1 | R n/a · FP 1/1 † | R n/a · FP 1/1 † | R n/a · FP 0/1 † | R n/a · FP 1/1 † | R n/a · FP 1/1 † | R n/a · FP 1/1 † | R n/a · FP 1/1 † | R n/a · FP 1/1 † | R n/a · FP 0/1 † | R n/a · FP 0/1 † | R n/a · FP 1/1 † | R n/a · FP 1/1 † | R n/a · FP 1/1 † | R n/a · FP 1/1 † |
| regional-abuse | 25 / 0 | R 16/25 · FP n/a | R 22/25 · FP n/a | R 10/25 · FP n/a | R 17/25 · FP n/a | R 16/25 · FP n/a | R 18/25 · FP n/a | R 18/25 · FP n/a | R 22/25 · FP n/a | R 10/25 · FP n/a | R 10/25 · FP n/a | R 17/25 · FP n/a | R 17/25 · FP n/a | R 17/25 · FP n/a | R 20/25 · FP n/a |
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
| Default | holdout | 20% (8%–42%) 4/20 | 5% (1%–24%) 1/20 | 73% (54%–86%) 19/26 | 73% (54%–86%) 19/26 | `lit-coli-ecoli`, `lit-coli-escherichia`, `lit-idiot-savant` | none |
| Default | dev | 36% (24%–50%) 17/47 | 21% (12%–35%) 10/47 | 63% (50%–74%) 37/59 | 54% (42%–66%) 32/59 | `lit-bodo-amat`, `lit-bodo-baju`, `lit-bodoh-amat`, `lit-cibay-balabala`, `lit-ewe-cull`, `lit-sontoloyo-tari`, `lit-tai-chi` | `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `abuse-tolir-dasar`, `reg-gebleh-kowe`, `reg-tiembokne-ngapusi` |
| Expanded | holdout | 40% (22%–61%) 8/20 | 25% (11%–47%) 5/20 | 85% (66%–94%) 22/26 | 85% (66%–94%) 22/26 | `lit-benges-lipstik`, `lit-cibrit-diare`, `lit-jambret-warga` | none |
| Expanded | dev | 70% (56%–81%) 33/47 | 55% (41%–69%) 26/47 | 80% (68%–88%) 47/59 | 66% (53%–77%) 39/59 | `lit-bodo-amat`, `lit-bodo-baju`, `lit-buntal-ikan`, `lit-cepu-stasiun`, `lit-mewek-adik`, `lit-nggateli-kaos`, `ord-cilaka-dompet` | `abuse-bengek-dasar`, `abuse-bodo-dasar`, `abuse-cepu-ngadu`, `abuse-kemplu-dasar`, `abuse-tolir-dasar`, `reg-gebleh-kowe`, `reg-nggateli-kowe`, `reg-tiembokne-ngapusi` |
| Reviewed core | holdout | 5% (1%–24%) 1/20 | 5% (1%–24%) 1/20 | 46% (29%–65%) 12/26 | 46% (29%–65%) 12/26 | none | none |
| Reviewed core | dev | 4% (1%–14%) 2/47 | 4% (1%–14%) 2/47 | 24% (15%–36%) 14/59 | 24% (15%–36%) 14/59 | none | none |
| Reviewed + contextual | holdout | 25% (11%–47%) 5/20 | 25% (11%–47%) 5/20 | 81% (62%–91%) 21/26 | 81% (62%–91%) 21/26 | none | none |
| Reviewed + contextual | dev | 49% (35%–63%) 23/47 | 47% (33%–61%) 22/47 | 56% (43%–68%) 33/59 | 54% (42%–66%) 32/59 | `lit-nggateli-kaos` | `reg-nggateli-kowe` |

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
| Default | variety general | false-positive rate | 21% (9%–43%) 4/19 | 5% (1%–25%) 1/19 | better | `lit-coli-ecoli`, `lit-idiot-savant`, `lit-coli-escherichia` |
| Default | phenomenon literal-homonym | false-positive rate | 40% (12%–77%) 2/5 † | 20% (4%–62%) 1/5 † | better | `lit-idiot-savant` |
| Default | phenomenon name-or-loanword | false-positive rate | 67% (21%–94%) 2/3 † | 0% (0%–56%) 0/3 † | better | `lit-coli-ecoli`, `lit-coli-escherichia` |
| Expanded | variety general | false-positive rate | 37% (19%–59%) 7/19 | 26% (12%–49%) 5/19 | better | `lit-jambret-warga`, `lit-cibrit-diare` |
| Expanded | variety javanese | false-positive rate | 100% (21%–100%) 1/1 † | 0% (0%–79%) 0/1 † | better | `lit-benges-lipstik` |
| Expanded | phenomenon literal-homonym | false-positive rate | 100% (57%–100%) 5/5 † | 40% (12%–77%) 2/5 † | better | `lit-benges-lipstik`, `lit-jambret-warga`, `lit-cibrit-diare` |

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
