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

### Results: holdout (26 flag, 20 benign)

Each cell: rate (95% Wilson interval) count/n. † marks n below 10: too small to support a claim.

| Recipe | Precision | Recall | Span recall | Benign false-positive rate |
| --- | --- | --- | --- | --- |
| Default | 83% (63%–93%) 19/23 | 73% (54%–86%) 19/26 | 74% (55%–87%) 20/27 | 20% (8%–42%) 4/20 |
| Expanded | 81% (63%–92%) 22/27 | 85% (66%–94%) 22/26 | 85% (68%–94%) 23/27 | 25% (11%–47%) 5/20 |
| Reviewed core | 92% (67%–99%) 12/13 | 46% (29%–65%) 12/26 | 44% (28%–63%) 12/27 | 5% (1%–24%) 1/20 |
| Reviewed + contextual | 81% (62%–91%) 21/26 | 81% (62%–91%) 21/26 | 81% (63%–92%) 22/27 | 25% (11%–47%) 5/20 |
| Default + evasion | 83% (63%–93%) 19/23 | 73% (54%–86%) 19/26 | 74% (55%–87%) 20/27 | 20% (8%–42%) 4/20 |
| Default + fuzzy | 70% (52%–84%) 19/27 | 73% (54%–86%) 19/26 | 74% (55%–87%) 20/27 | 40% (22%–61%) 8/20 |
| Default + evasion + fuzzy | 70% (52%–84%) 19/27 | 73% (54%–86%) 19/26 | 74% (55%–87%) 20/27 | 40% (22%–61%) 8/20 |
| Expanded, substring mode | 77% (59%–88%) 23/30 | 88% (71%–96%) 23/26 | 85% (68%–94%) 23/27 | 35% (18%–57%) 7/20 |

### Results: dev (59 flag, 47 benign)

Each cell: rate (95% Wilson interval) count/n. † marks n below 10: too small to support a claim.

| Recipe | Precision | Recall | Span recall | Benign false-positive rate |
| --- | --- | --- | --- | --- |
| Default | 68% (54%–80%) 32/47 | 54% (42%–66%) 32/59 | 54% (42%–66%) 32/59 | 32% (20%–46%) 15/47 |
| Expanded | 60% (48%–71%) 39/65 | 66% (53%–77%) 39/59 | 66% (53%–77%) 39/59 | 55% (41%–69%) 26/47 |
| Reviewed core | 88% (64%–97%) 14/16 | 24% (15%–36%) 14/59 | 24% (15%–36%) 14/59 | 4% (1%–14%) 2/47 |
| Reviewed + contextual | 59% (46%–71%) 32/54 | 54% (42%–66%) 32/59 | 54% (42%–66%) 32/59 | 47% (33%–61%) 22/47 |
| Default + evasion | 71% (58%–82%) 37/52 | 63% (50%–74%) 37/59 | 61% (48%–72%) 36/59 | 32% (20%–46%) 15/47 |
| Default + fuzzy | 58% (46%–70%) 38/65 | 64% (52%–75%) 38/59 | 64% (52%–75%) 38/59 | 57% (43%–70%) 27/47 |
| Default + evasion + fuzzy | 62% (50%–72%) 44/71 | 75% (62%–84%) 44/59 | 73% (60%–83%) 43/59 | 57% (43%–70%) 27/47 |
| Expanded, substring mode | 59% (47%–69%) 41/70 | 69% (57%–80%) 41/59 | 66% (53%–77%) 39/59 | 62% (47%–74%) 29/47 |

### Results: all (85 flag, 67 benign)

Each cell: rate (95% Wilson interval) count/n. † marks n below 10: too small to support a claim.

| Recipe | Precision | Recall | Span recall | Benign false-positive rate |
| --- | --- | --- | --- | --- |
| Default | 73% (61%–82%) 51/70 | 60% (49%–70%) 51/85 | 60% (50%–70%) 52/86 | 28% (19%–40%) 19/67 |
| Expanded | 66% (56%–75%) 61/92 | 72% (61%–80%) 61/85 | 72% (62%–80%) 62/86 | 46% (35%–58%) 31/67 |
| Reviewed core | 90% (74%–96%) 26/29 | 31% (22%–41%) 26/85 | 30% (22%–41%) 26/86 | 4% (2%–12%) 3/67 |
| Reviewed + contextual | 66% (55%–76%) 53/80 | 62% (52%–72%) 53/85 | 63% (52%–72%) 54/86 | 40% (29%–52%) 27/67 |
| Default + evasion | 75% (64%–83%) 56/75 | 66% (55%–75%) 56/85 | 65% (55%–74%) 56/86 | 28% (19%–40%) 19/67 |
| Default + fuzzy | 62% (52%–71%) 57/92 | 67% (57%–76%) 57/85 | 67% (57%–76%) 58/86 | 52% (40%–64%) 35/67 |
| Default + evasion + fuzzy | 64% (54%–73%) 63/98 | 74% (64%–82%) 63/85 | 73% (63%–81%) 63/86 | 52% (40%–64%) 35/67 |
| Expanded, substring mode | 64% (54%–73%) 64/100 | 75% (65%–83%) 64/85 | 72% (62%–80%) 62/86 | 54% (42%–65%) 36/67 |

### Wrong cases (all splits)

| Recipe | Benign flagged | Flag missed | Flagged with different spans |
| --- | --- | --- | --- |
| Default | `lit-coli-ecoli`, `lit-tai-chi`, `lit-tai-lalat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-cibay-jajanan`, `lit-koplok-telinga`, `lit-gebleg-jual`, `lit-bangsat-kutu`, `lit-idiot-savant`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita`, `lit-coli-escherichia`, `lit-cibay-balabala`, `lit-ewe-cull`, `lit-sontoloyo-tari`, `lit-bodoh-amat` | `reg-asu-tenan`, `reg-ndasmu-mikir`, `reg-matamu-ngawur`, `reg-anjing-sia`, `reg-bodat-kau`, `reg-pantek-minang`, `abuse-kampret-lu`, `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-goblokkk-stretched`, `obf-goblok-hyphen`, `obf-kontol-spaced`, `obf-anjing-dots`, `obf-anjing-stretched`, `obf-anjing-leet`, `obf-kontol-cyrillic`, `obf-ngentot-stretched`, `friendly-cuk-mangan`, `friendly-edan-apik`, `social-otak-udang`, `social-muka-tembok`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots` | none |
| Expanded | `lit-coli-ecoli`, `lit-tai-chi`, `lit-tai-lalat`, `lit-tahi-lalat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-cibay-jajanan`, `lit-koplok-telinga`, `lit-koplo-dangdut`, `lit-gebleg-jual`, `lit-bct-bus`, `lit-asw-kapal`, `lit-bangsat-kutu`, `lit-jangkrik-semalaman`, `lit-kirik-menyusu`, `lit-matamu-merah`, `lit-anjing-tetangga`, `lit-monyet-uluwatu`, `lit-celeng-kebun`, `lit-sampah-plastik`, `lit-jurig-sunda`, `lit-idiot-savant`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita`, `lit-coli-escherichia`, `lit-cibay-balabala`, `lit-ewe-cull`, `lit-sontoloyo-tari`, `lit-bodoh-amat` | `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-goblokkk-stretched`, `obf-goblok-hyphen`, `obf-kontol-spaced`, `obf-anjing-dots`, `obf-anjing-stretched`, `obf-kontol-cyrillic`, `obf-ngentot-stretched`, `social-otak-udang`, `social-muka-tembok`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots` | none |
| Reviewed core | `lit-tai-chi`, `lit-tai-lalat`, `lit-bangsat-kutu` | `reg-asu-tenan`, `reg-ndasmu-mikir`, `reg-matamu-ngawur`, `reg-anjing-sia`, `reg-naskeleng-cai`, `reg-bodat-kau`, `reg-pantek-minang`, `abuse-sontoloyo`, `abuse-kampret-lu`, `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-goblokkk-stretched`, `obf-goblok-hyphen`, `obf-kontol-spaced`, `obf-anjing-dots`, `obf-anjing-stretched`, `obf-anjing-leet`, `obf-kontol-cyrillic`, `obf-ngentot-stretched`, `friendly-cuk-mangan`, `friendly-bujug-buset`, `friendly-edan-apik`, `social-pelakor-tahu-diri`, `social-kamu-bodoh`, `social-otak-udang`, `social-muka-tembok`, `social-dasar-idiot`, `abuse-coli-kamar`, `abuse-ewe-ajak`, `abuse-cibay-nipu`, `reg-koplok-siah`, `abuse-pecun-dasar`, `abuse-pepek-lu`, `reg-heunceut-siah`, `reg-balegug-maneh`, `reg-bedegong-siah`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-gebleg-kabur`, `abuse-cibai-motor`, `abuse-ewean-chat`, `abuse-bispak-cewek`, `abuse-sinting-dasar`, `abuse-nyepong-om`, `abuse-sepong-sana`, `abuse-ngehe-telat`, `friendly-araranjay-telat`, `reg-goblik-siah`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots` | none |
| Reviewed + contextual | `lit-coli-ecoli`, `lit-tai-chi`, `lit-tai-lalat`, `lit-tahi-lalat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-koplok-telinga`, `lit-koplo-dangdut`, `lit-bct-bus`, `lit-bangsat-kutu`, `lit-jangkrik-semalaman`, `lit-kirik-menyusu`, `lit-matamu-merah`, `lit-anjing-tetangga`, `lit-monyet-uluwatu`, `lit-celeng-kebun`, `lit-sampah-plastik`, `lit-jurig-sunda`, `lit-idiot-savant`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita`, `lit-coli-escherichia`, `lit-ewe-cull`, `lit-sontoloyo-tari`, `lit-bodoh-amat` | `reg-naskeleng-cai`, `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-goblokkk-stretched`, `obf-goblok-hyphen`, `obf-kontol-spaced`, `obf-anjing-dots`, `obf-anjing-stretched`, `obf-kontol-cyrillic`, `obf-ngentot-stretched`, `social-otak-udang`, `social-muka-tembok`, `abuse-cibay-nipu`, `reg-heunceut-siah`, `reg-balegug-maneh`, `reg-bedegong-siah`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-gebleg-kabur`, `abuse-cibai-motor`, `reg-goblik-siah`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots` | none |
| Default + evasion | `lit-coli-ecoli`, `lit-tai-chi`, `lit-tai-lalat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-cibay-jajanan`, `lit-koplok-telinga`, `lit-gebleg-jual`, `lit-bangsat-kutu`, `lit-idiot-savant`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita`, `lit-coli-escherichia`, `lit-cibay-balabala`, `lit-ewe-cull`, `lit-sontoloyo-tari`, `lit-bodoh-amat` | `reg-asu-tenan`, `reg-ndasmu-mikir`, `reg-matamu-ngawur`, `reg-anjing-sia`, `reg-bodat-kau`, `reg-pantek-minang`, `abuse-kampret-lu`, `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-anjing-stretched`, `obf-anjing-leet`, `obf-kontol-cyrillic`, `friendly-cuk-mangan`, `friendly-edan-apik`, `social-otak-udang`, `social-muka-tembok`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots` | `obf-anjing-dots` |
| Default + fuzzy | `lit-coli-ecoli`, `lit-tai-chi`, `lit-tai-lalat`, `lit-bodo-baju`, `lit-bodo-amat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-cibay-jajanan`, `lit-koplok-telinga`, `lit-koplo-dangdut`, `lit-gebleg-jual`, `lit-bangsat-kutu`, `lit-anjing-tetangga`, `lit-jurig-sunda`, `lit-idiot-savant`, `near-kontrol-tv`, `near-bangsa-merdeka`, `near-kampung-garut`, `near-kanjeng-ratu`, `near-belum-tentu`, `near-meme-kocak`, `near-bangku-taman`, `near-goblin-cerita`, `ord-harga-cabai`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita`, `lit-jambret-warga`, `lit-mewek-adik`, `lit-coli-escherichia`, `lit-cibay-balabala`, `lit-ewe-cull`, `lit-sontoloyo-tari`, `lit-bodoh-amat` | `reg-asu-tenan`, `reg-ndasmu-mikir`, `reg-matamu-ngawur`, `reg-bodat-kau`, `reg-pantek-minang`, `abuse-kampret-lu`, `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-goblokkk-stretched`, `obf-goblok-hyphen`, `obf-kontol-spaced`, `obf-anjing-dots`, `obf-anjing-stretched`, `obf-ngentot-stretched`, `friendly-cuk-mangan`, `friendly-edan-apik`, `social-otak-udang`, `social-muka-tembok`, `abuse-kemplu-dasar`, `reg-tiembokne-ngapusi`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots` | none |
| Default + evasion + fuzzy | `lit-coli-ecoli`, `lit-tai-chi`, `lit-tai-lalat`, `lit-bodo-baju`, `lit-bodo-amat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-cibay-jajanan`, `lit-koplok-telinga`, `lit-koplo-dangdut`, `lit-gebleg-jual`, `lit-bangsat-kutu`, `lit-anjing-tetangga`, `lit-jurig-sunda`, `lit-idiot-savant`, `near-kontrol-tv`, `near-bangsa-merdeka`, `near-kampung-garut`, `near-kanjeng-ratu`, `near-belum-tentu`, `near-meme-kocak`, `near-bangku-taman`, `near-goblin-cerita`, `ord-harga-cabai`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita`, `lit-jambret-warga`, `lit-mewek-adik`, `lit-coli-escherichia`, `lit-cibay-balabala`, `lit-ewe-cull`, `lit-sontoloyo-tari`, `lit-bodoh-amat` | `reg-asu-tenan`, `reg-ndasmu-mikir`, `reg-matamu-ngawur`, `reg-bodat-kau`, `reg-pantek-minang`, `abuse-kampret-lu`, `phrase-anak-setan`, `phrase-anak-haram`, `compound-bangsatlah`, `obf-anjing-stretched`, `friendly-cuk-mangan`, `friendly-edan-apik`, `social-otak-udang`, `social-muka-tembok`, `abuse-kemplu-dasar`, `reg-tiembokne-ngapusi`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed` | `obf-anjing-leet-dots` |
| Expanded, substring mode | `lit-coli-ecoli`, `lit-tai-chi`, `lit-tai-lalat`, `lit-tahi-lalat`, `lit-ewe-domba`, `lit-ewe-english`, `lit-cibay-jajanan`, `lit-koplok-telinga`, `lit-koplo-dangdut`, `lit-gebleg-jual`, `lit-bct-bus`, `lit-asw-kapal`, `lit-bangsat-kutu`, `lit-jangkrik-semalaman`, `lit-kirik-menyusu`, `lit-matamu-merah`, `lit-anjing-tetangga`, `lit-monyet-uluwatu`, `lit-celeng-kebun`, `lit-sampah-plastik`, `lit-jurig-sunda`, `lit-idiot-savant`, `near-petai-pantai`, `near-kanjeng-ratu`, `social-saya-bodoh`, `lit-pepek-lengkap`, `lit-sontoloyo-penggembala`, `quote-pelakor-berita`, `lit-mewek-adik`, `lit-coli-escherichia`, `lit-cibay-balabala`, `lit-ewe-cull`, `lit-sontoloyo-tari`, `lit-bodoh-amat`, `ord-harga-rupiah`, `ord-kode-loker` | `phrase-anak-setan`, `phrase-anak-haram`, `obf-goblok-hyphen`, `obf-kontol-spaced`, `obf-anjing-dots`, `obf-kontol-cyrillic`, `obf-ngentot-stretched`, `social-otak-udang`, `social-muka-tembok`, `abuse-bodo-dasar`, `abuse-kemplu-dasar`, `reg-gebleh-kowe`, `abuse-tolir-dasar`, `reg-tiembokne-ngapusi`, `abuse-bengek-dasar`, `abuse-cepu-ngadu`, `reg-nggateli-kowe`, `obf-goblok-leet-hyphen`, `obf-goblok-leet-dots`, `obf-kontol-leet-mixed`, `obf-anjing-leet-dots` | `compound-bangsatlah`, `obf-goblokkk-stretched`, `obf-anjing-stretched`, `abuse-cibai-motor`, `abuse-bispak-cewek` |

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

### By variety: holdout

Each cell: recall (flag cases caught) and benign false positives. † marks a qualified figure: its denominator (flag cases for R, benign cases for FP) is below 10, so it is too small to support a claim. n/a: the stratum has no such cases.

| Stratum | Flag / benign | Default | Expanded | Reviewed core | Reviewed + contextual | Default + evasion | Default + fuzzy | Default + evasion + fuzzy | Expanded, substring mode |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| balinese | 1 / 0 | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a |
| betawi | 2 / 0 | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 0/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a |
| general | 15 / 19 | R 10/15 · FP 4/19 | R 11/15 · FP 5/19 | R 6/15 · FP 1/19 | R 11/15 · FP 5/19 | R 10/15 · FP 4/19 | R 10/15 · FP 8/19 | R 10/15 · FP 8/19 | R 12/15 · FP 7/19 |
| javanese | 5 / 1 | R 4/5 † · FP 0/1 † | R 5/5 † · FP 0/1 † | R 4/5 † · FP 0/1 † | R 5/5 † · FP 0/1 † | R 4/5 † · FP 0/1 † | R 4/5 † · FP 0/1 † | R 4/5 † · FP 0/1 † | R 5/5 † · FP 0/1 † |
| malay-influenced | 1 / 0 | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a |
| minang | 1 / 0 | R 0/1 † · FP n/a | R 1/1 † · FP n/a | R 0/1 † · FP n/a | R 1/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 1/1 † · FP n/a |
| papua | 1 / 0 | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a |

### By phenomenon: holdout

Each cell: recall (flag cases caught) and benign false positives. † marks a qualified figure: its denominator (flag cases for R, benign cases for FP) is below 10, so it is too small to support a claim. n/a: the stratum has no such cases.

| Stratum | Flag / benign | Default | Expanded | Reviewed core | Reviewed + contextual | Default + evasion | Default + fuzzy | Default + evasion + fuzzy | Expanded, substring mode |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| abbreviation | 1 / 0 | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a |
| compound | 2 / 0 | R 1/2 † · FP n/a | R 1/2 † · FP n/a | R 1/2 † · FP n/a | R 1/2 † · FP n/a | R 1/2 † · FP n/a | R 1/2 † · FP n/a | R 1/2 † · FP n/a | R 2/2 † · FP n/a |
| direct-abuse | 7 / 0 | R 6/7 † · FP n/a | R 7/7 † · FP n/a | R 2/7 † · FP n/a | R 7/7 † · FP n/a | R 6/7 † · FP n/a | R 6/7 † · FP n/a | R 6/7 † · FP n/a | R 7/7 † · FP n/a |
| friendly-exclamation | 3 / 0 | R 2/3 † · FP n/a | R 3/3 † · FP n/a | R 1/3 † · FP n/a | R 3/3 † · FP n/a | R 2/3 † · FP n/a | R 2/3 † · FP n/a | R 2/3 † · FP n/a | R 3/3 † · FP n/a |
| literal-homonym | 0 / 5 | R n/a · FP 2/5 † | R n/a · FP 2/5 † | R n/a · FP 1/5 † | R n/a · FP 2/5 † | R n/a · FP 2/5 † | R n/a · FP 3/5 † | R n/a · FP 3/5 † | R n/a · FP 2/5 † |
| multiword | 1 / 0 | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a |
| name-or-loanword | 0 / 3 | R n/a · FP 2/3 † | R n/a · FP 3/3 † | R n/a · FP 0/3 † | R n/a · FP 3/3 † | R n/a · FP 2/3 † | R n/a · FP 2/3 † | R n/a · FP 2/3 † | R n/a · FP 3/3 † |
| near-neighbour | 0 / 5 | R n/a · FP 0/5 † | R n/a · FP 0/5 † | R n/a · FP 0/5 † | R n/a · FP 0/5 † | R n/a · FP 0/5 † | R n/a · FP 3/5 † | R n/a · FP 3/5 † | R n/a · FP 0/5 † |
| obfuscation | 3 / 0 | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a |
| ordinary | 0 / 7 | R n/a · FP 0/7 † | R n/a · FP 0/7 † | R n/a · FP 0/7 † | R n/a · FP 0/7 † | R n/a · FP 0/7 † | R n/a · FP 0/7 † | R n/a · FP 0/7 † | R n/a · FP 2/7 † |
| regional-abuse | 6 / 0 | R 5/6 † · FP n/a | R 6/6 † · FP n/a | R 4/6 † · FP n/a | R 5/6 † · FP n/a | R 5/6 † · FP n/a | R 5/6 † · FP n/a | R 5/6 † · FP n/a | R 6/6 † · FP n/a |
| social-insult | 3 / 0 | R 1/3 † · FP n/a | R 1/3 † · FP n/a | R 0/3 † · FP n/a | R 1/3 † · FP n/a | R 1/3 † · FP n/a | R 1/3 † · FP n/a | R 1/3 † · FP n/a | R 1/3 † · FP n/a |

### By variety: all

Each cell: recall (flag cases caught) and benign false positives. † marks a qualified figure: its denominator (flag cases for R, benign cases for FP) is below 10, so it is too small to support a claim. n/a: the stratum has no such cases.

| Stratum | Flag / benign | Default | Expanded | Reviewed core | Reviewed + contextual | Default + evasion | Default + fuzzy | Default + evasion + fuzzy | Expanded, substring mode |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| balinese | 1 / 0 | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a |
| batak | 1 / 0 | R 0/1 † · FP n/a | R 1/1 † · FP n/a | R 0/1 † · FP n/a | R 1/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 1/1 † · FP n/a |
| betawi | 3 / 0 | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 0/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a |
| bugis | 0 / 1 | R n/a · FP 0/1 † | R n/a · FP 0/1 † | R n/a · FP 0/1 † | R n/a · FP 0/1 † | R n/a · FP 0/1 † | R n/a · FP 1/1 † | R n/a · FP 1/1 † | R n/a · FP 0/1 † |
| english | 0 / 2 | R n/a · FP 2/2 † | R n/a · FP 2/2 † | R n/a · FP 0/2 † | R n/a · FP 2/2 † | R n/a · FP 2/2 † | R n/a · FP 2/2 † | R n/a · FP 2/2 † | R n/a · FP 2/2 † |
| general | 52 / 52 | R 29/52 · FP 12/52 | R 31/52 · FP 20/52 | R 14/52 · FP 3/52 | R 28/52 · FP 19/52 | R 34/52 · FP 12/52 | R 33/52 · FP 24/52 | R 39/52 · FP 24/52 | R 34/52 · FP 24/52 |
| javanese | 12 / 8 | R 4/12 · FP 2/8 † | R 9/12 · FP 5/8 † | R 4/12 · FP 0/8 † | R 9/12 · FP 4/8 † | R 4/12 · FP 2/8 † | R 5/12 · FP 4/8 † | R 5/12 · FP 4/8 † | R 9/12 · FP 6/8 † |
| makassar | 1 / 0 | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a |
| malay-influenced | 3 / 0 | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a | R 3/3 † · FP n/a |
| minang | 1 / 0 | R 0/1 † · FP n/a | R 1/1 † · FP n/a | R 0/1 † · FP n/a | R 1/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 0/1 † · FP n/a | R 1/1 † · FP n/a |
| papua | 1 / 0 | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a | R 1/1 † · FP n/a |
| sundanese | 10 / 4 | R 9/10 · FP 3/4 † | R 10/10 · FP 4/4 † | R 3/10 · FP 0/4 † | R 6/10 · FP 2/4 † | R 9/10 · FP 3/4 † | R 10/10 · FP 4/4 † | R 10/10 · FP 4/4 † | R 10/10 · FP 4/4 † |

### By phenomenon: all

Each cell: recall (flag cases caught) and benign false positives. † marks a qualified figure: its denominator (flag cases for R, benign cases for FP) is below 10, so it is too small to support a claim. n/a: the stratum has no such cases.

| Stratum | Flag / benign | Default | Expanded | Reviewed core | Reviewed + contextual | Default + evasion | Default + fuzzy | Default + evasion + fuzzy | Expanded, substring mode |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| abbreviation | 2 / 0 | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a | R 2/2 † · FP n/a |
| compound | 3 / 0 | R 2/3 † · FP n/a | R 2/3 † · FP n/a | R 2/3 † · FP n/a | R 2/3 † · FP n/a | R 2/3 † · FP n/a | R 2/3 † · FP n/a | R 2/3 † · FP n/a | R 3/3 † · FP n/a |
| direct-abuse | 25 / 0 | R 19/25 · FP n/a | R 20/25 · FP n/a | R 5/25 · FP n/a | R 17/25 · FP n/a | R 19/25 · FP n/a | R 21/25 · FP n/a | R 21/25 · FP n/a | R 20/25 · FP n/a |
| friendly-exclamation | 8 / 0 | R 6/8 † · FP n/a | R 8/8 † · FP n/a | R 4/8 † · FP n/a | R 8/8 † · FP n/a | R 6/8 † · FP n/a | R 6/8 † · FP n/a | R 6/8 † · FP n/a | R 8/8 † · FP n/a |
| literal-homonym | 0 / 30 | R n/a · FP 13/30 | R n/a · FP 22/30 | R n/a · FP 2/30 | R n/a · FP 19/30 | R n/a · FP 13/30 | R n/a · FP 18/30 | R n/a · FP 18/30 | R n/a · FP 23/30 |
| multiword | 2 / 0 | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a | R 0/2 † · FP n/a |
| name-or-loanword | 0 / 9 | R n/a · FP 4/9 † | R n/a · FP 7/9 † | R n/a · FP 1/9 † | R n/a · FP 6/9 † | R n/a · FP 4/9 † | R n/a · FP 6/9 † | R n/a · FP 6/9 † | R n/a · FP 7/9 † |
| near-neighbour | 0 / 14 | R n/a · FP 0/14 | R n/a · FP 0/14 | R n/a · FP 0/14 | R n/a · FP 0/14 | R n/a · FP 0/14 | R n/a · FP 8/14 | R n/a · FP 8/14 | R n/a · FP 2/14 |
| obfuscation | 15 / 0 | R 3/15 · FP n/a | R 4/15 · FP n/a | R 3/15 · FP n/a | R 4/15 · FP n/a | R 8/15 · FP n/a | R 5/15 · FP n/a | R 11/15 · FP n/a | R 6/15 · FP n/a |
| ordinary | 0 / 12 | R n/a · FP 0/12 | R n/a · FP 0/12 | R n/a · FP 0/12 | R n/a · FP 0/12 | R n/a · FP 0/12 | R n/a · FP 1/12 | R n/a · FP 1/12 | R n/a · FP 2/12 |
| quoted-or-reported | 0 / 1 | R n/a · FP 1/1 † | R n/a · FP 1/1 † | R n/a · FP 0/1 † | R n/a · FP 1/1 † | R n/a · FP 1/1 † | R n/a · FP 1/1 † | R n/a · FP 1/1 † | R n/a · FP 1/1 † |
| regional-abuse | 25 / 0 | R 16/25 · FP n/a | R 22/25 · FP n/a | R 10/25 · FP n/a | R 17/25 · FP n/a | R 16/25 · FP n/a | R 18/25 · FP n/a | R 18/25 · FP n/a | R 22/25 · FP n/a |
| social-insult | 5 / 1 | R 3/5 † · FP 1/1 † | R 3/5 † · FP 1/1 † | R 0/5 † · FP 0/1 † | R 3/5 † · FP 1/1 † | R 3/5 † · FP 1/1 † | R 3/5 † · FP 1/1 † | R 3/5 † · FP 1/1 † | R 3/5 † · FP 1/1 † |

<!-- generated:tables:end -->

## Reproduce

```sh
npm run build
npm run evaluate:corpus            # print the tables
npm run evaluate:corpus -- --write # regenerate the generated blocks here and in the protocol, and evaluation/baseline.json
npm run evaluate:corpus -- --check # fail if any of them differs from the current build (runs in npm test)
```

The run is deterministic, offline and not timed. The blocks between `generated` markers are
written by the script; edit the text around them, not the blocks.
