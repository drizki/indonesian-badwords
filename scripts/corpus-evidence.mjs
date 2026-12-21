// Evidence for a release: the before/after comparison with the previous package (#42 compare()), the T1 to T8 checks and
// the per-preset blocks of docs/guides/presets.md. Library only: evaluate-corpus.mjs renders and writes it.
// The previous package is read from BADWORDS_BASELINE (an unpacked tarball). Its result is committed in evaluation/baseline.json
// under `before`, so everything rendered here can be regenerated and checked without it.
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { readFileSync } from 'node:fs';
import { evaluate, compare } from '../dist/esm/evaluate.js';
import { presetNames } from '../dist/esm/presets.js';
import { catalogUrl, runCorpus, scoredCases, QUALIFIED_FLOOR, SALT } from './corpus-eval.mjs';

/** Recipes that exist in both versions, so a before/after is defined for them. */
export const BEFORE_IDS = ['default', 'expanded', 'reviewed', 'reviewed-expanded', ...presetNames.map(name => `preset-${name}`)];
/** Holdout flag cases that stop being flagged, recorded as approved by the maintainer: `{ id, on }`. Empty until the maintainer decides (T2). */
export const APPROVED_HOLDOUT_LOSSES = [];

const overall = ({ flag, benign, precision, recall, falsePositiveRate, spanRecall }) => ({ flag, benign, precision, recall, falsePositiveRate, spanRecall });
const change = ({ id, before, after }) => [id, before.outcome, after.outcome, before.words];

/** Runs the previous package's recipes against the corpus and compares them with the current ones. `dir` is an unpacked package. */
export function computeBefore(dir, corpus, recipeList) {
  const require = createRequire(import.meta.url);
  const { version } = require(join(dir, 'package.json'));
  const { Badwords, expandedDictionary } = require(join(dir, 'dist/cjs/index.js'));
  const { reviewedDictionary, reviewedExpandedDictionary } = require(join(dir, 'dist/cjs/metadata.js'));
  const makers = {
    default: () => new Badwords(),
    expanded: () => new Badwords({ dictionary: expandedDictionary }),
    reviewed: () => new Badwords({ dictionary: reviewedDictionary }),
    'reviewed-expanded': () => new Badwords({ dictionary: reviewedExpandedDictionary }),
  };
  const { createChecker } = require(join(dir, 'dist/cjs/presets.js'));
  for (const name of presetNames) makers[`preset-${name}`] = () => createChecker(name);
  const cases = scoredCases(corpus.cases);
  return {
    version,
    recipes: BEFORE_IDS.map(id => {
      const result = runCorpus(makers[id](), corpus);
      const c = compare(evaluate(makers[id](), cases), evaluate(recipeList.find(r => r.id === id).make(), cases));
      return {
        id,
        splits: Object.fromEntries(Object.entries(result.splits).map(([name, s]) => [name, overall(s)])),
        uncertain: result.uncertain,
        fixed: c.fixed.map(change), broken: c.broken.map(change), shifted: c.shifted.map(change),
      };
    }),
  };
}

const caseMap = corpus => new Map(corpus.cases.map(c => [c.id, c]));

/** Outcome (tp, fn, fp, tn) of every scored case under the current recipe, from its `all` failures. */
function afterOutcomes(recipe, corpus) {
  const { falsePositives, falseNegatives } = recipe.splits.all.failures;
  const out = new Map();
  for (const c of corpus.cases) {
    if (c.label === 'uncertain') continue;
    out.set(c.id, c.label === 'flag' ? (falseNegatives.includes(c.id) ? 'fn' : 'tp') : (falsePositives.includes(c.id) ? 'fp' : 'tn'));
  }
  return out;
}

/**
 * What can be checked without the previous package: every committed change must agree with the current outcome of its case,
 * and the committed counts for the previous package must equal the current counts adjusted by the changes.
 */
export function verifyBefore(baseline, corpus) {
  const problems = [];
  const cases = caseMap(corpus);
  for (const prev of baseline.before?.recipes ?? []) {
    const recipe = baseline.recipes.find(r => r.id === prev.id);
    if (!recipe) { problems.push(`before/after: no recipe ${prev.id}`); continue; }
    const after = afterOutcomes(recipe, corpus);
    const changes = [...prev.fixed, ...prev.broken, ...prev.shifted];
    for (const [id, , outcome] of changes) if (after.get(id) !== outcome) problems.push(`before/after ${prev.id}: ${id} is ${after.get(id)} now, the committed comparison says ${outcome}`);
    for (const split of ['dev', 'holdout', 'all']) {
      const inSplit = ([id]) => split === 'all' || cases.get(id)?.split === split;
      const count = (outcome, side) => [...after].filter(([id, o]) => (split === 'all' || cases.get(id).split === split) && o === outcome).length
        - changes.filter(inSplit).filter(c => c[2] === outcome).length + changes.filter(inSplit).filter(c => c[side] === outcome).length;
      if (count('fp', 1) !== prev.splits[split].falsePositiveRate.count) problems.push(`before/after ${prev.id} ${split}: false-positive count does not follow from the changes`);
      if (count('tp', 1) !== prev.splits[split].recall.count) problems.push(`before/after ${prev.id} ${split}: recall count does not follow from the changes`);
    }
  }
  return problems;
}

const decisions = () => {
  const bySurface = new Map();
  for (const entry of JSON.parse(readFileSync(catalogUrl, 'utf8')).entries) {
    for (const v of entry.variants) if (v.recommendationStatus === 'decided') bySurface.set(v.surface.toLowerCase(), v.recommendation);
  }
  return bySurface;
};
/** The reason a flag case is no longer flagged: every word the previous version reported was removed by a maintainer decision. */
const lossReason = (words, bySurface) => (words.length && words.every(w => bySurface.get(w) === 'remove')
  ? `${words.map(w => `\`${w}\``).join(', ')} removed by the maintainer's #56 decision`
  : null);

const wilsonCache = new Map();
/** 95% Wilson interval for k of n, from evaluate() itself (recall for kind 'recall', false-positive rate otherwise). */
function interval(kind, k, n) {
  const key = `${kind}:${k}:${n}`;
  if (!wilsonCache.has(key)) {
    const cases = Array.from({ length: n }, (_, i) => ({ id: `c${i}`, text: `t${i}`, expected: kind === 'recall' }));
    const result = evaluate({ find: text => (Number(text.slice(1)) < k ? [{ word: 'x', index: 0, end: 1 }] : []) }, cases);
    const r = kind === 'recall' ? result.recall : result.falsePositiveRate;
    wilsonCache.set(key, { low: r.low, high: r.high });
  }
  return wilsonCache.get(key);
}
const pct = v => `${Math.round(v * 100)}%`;
export const figure = (kind, k, n) => {
  if (!n) return 'n/a';
  const { low, high } = interval(kind, k, n);
  return `${pct(k / n)} (${pct(low)}–${pct(high)}) ${k}/${n}${n < QUALIFIED_FLOOR ? ' †' : ''}`;
};
const ids = list => (list.length ? list.map(id => `\`${id}\``).join(', ') : 'none');

/** Thresholds T1 to T8 for the before/after of every recipe and the T7 comparison of the presets. Pure over baseline, corpus and the catalog. */
export function thresholdReport(baseline, corpus) {
  const cases = caseMap(corpus);
  const bySurface = decisions();
  const approved = new Set(APPROVED_HOLDOUT_LOSSES.map(a => a.id));
  const recipes = (baseline.before?.recipes ?? []).filter(prev => baseline.recipes.some(r => r.id === prev.id)).map(prev => {
    const recipe = baseline.recipes.find(r => r.id === prev.id);
    const after = afterOutcomes(recipe, corpus);
    const changes = [...prev.fixed, ...prev.broken, ...prev.shifted];
    const was = id => changes.find(c => c[0] === id)?.[1] ?? after.get(id);
    const lost = prev.broken.filter(c => c[1] === 'tp' && c[2] === 'fn').map(([id, , , words]) => ({ id, split: cases.get(id).split, words, reason: lossReason(words, bySurface), approved: approved.has(id) }));
    const newBenign = prev.broken.filter(c => c[1] === 'tn' && c[2] === 'fp').map(([id]) => ({ id, split: cases.get(id).split }));
    const strata = [];
    for (const [key, field] of [['variety', 'variety'], ['phenomenon', 'phenomenon']]) {
      for (const name of [...new Set(corpus.cases.filter(c => c.split === 'holdout').map(c => c[field]))].sort()) {
        const members = corpus.cases.filter(c => c.split === 'holdout' && c[field] === name && c.label !== 'uncertain');
        const flag = members.filter(c => c.label === 'flag');
        const benign = members.filter(c => c.label === 'benign');
        const rows = [['recall', flag, c => was(c.id) === 'tp', c => after.get(c.id) === 'tp'], ['false-positive rate', benign, c => was(c.id) === 'fp', c => after.get(c.id) === 'fp']];
        for (const [metric, group, wasIn, nowIn] of rows) {
          const k0 = group.filter(wasIn).length;
          const k1 = group.filter(nowIn).length;
          if (k0 === k1) continue;
          const worse = metric === 'recall' ? k1 < k0 : k1 > k0;
          const causes = group.filter(c => wasIn(c) !== nowIn(c)).map(c => c.id);
          strata.push({ key, name, metric, n: group.length, before: k0, after: k1, worse, causes });
        }
      }
    }
    return { id: prev.id, prev, recipe, lost, newBenign, strata, fixed: prev.fixed.map(c => c[0]), broken: prev.broken.map(c => c[0]) };
  });
  const allFailures = id => baseline.recipes.find(r => r.id === id)?.splits.all.failures ?? { falsePositives: [], falseNegatives: [] };
  const holdoutFp = id => allFailures(id).falsePositives.filter(c => cases.get(c).split === 'holdout');
  const defaultFp = new Set(holdoutFp('default'));
  const presets = baseline.recipes.filter(r => r.id.startsWith('preset-')).map(recipe => {
    const name = recipe.id.slice('preset-'.length);
    const fn = new Set(recipe.splits.all.failures.falseNegatives);
    const defaultFn = new Set(allFailures('default').falseNegatives);
    const flagIds = split => corpus.cases.filter(c => c.label === 'flag' && c.split === split).map(c => c.id);
    const losses = split => flagIds(split).filter(id => !defaultFn.has(id) && fn.has(id));
    const gains = split => flagIds(split).filter(id => defaultFn.has(id) && !fn.has(id));
    const extra = holdoutFp(recipe.id).filter(id => !defaultFp.has(id));
    return { name, recipe, losses: { dev: losses('dev'), holdout: losses('holdout') }, gains: { dev: gains('dev'), holdout: gains('holdout') }, holdoutFp: holdoutFp(recipe.id), extraFp: extra, subsetRequired: name === 'conservative' || name === 'reviewed', subset: extra.length === 0 };
  });
  const proposed = list => list.filter(id => cases.get(id)?.labelStatus === 'proposed');
  const t = {
    T1: recipes.every(r => !r.newBenign.some(c => c.split === 'holdout')) && recipes.every(r => r.strata.every(s => s.metric !== 'false-positive rate' || !s.worse)),
    T2: recipes.every(r => r.lost.every(c => c.reason)),
    T7: presets.filter(p => p.subsetRequired).every(p => p.subset),
  };
  return { recipes, presets, passes: t, salt: SALT, proposed: Object.fromEntries(recipes.map(r => [r.id, { fixed: proposed(r.fixed), broken: proposed(r.broken) }])), holdoutFpDefault: [...defaultFp] };
}

/** Markdown for the before/after, T1 to T8 and preset sections of docs/accuracy.md. */
export function renderEvidence(baseline, corpus) {
  const report = thresholdReport(baseline, corpus);
  if (!report.recipes.length) return '';
  const version = baseline.before.version;
  const table = (head, rows) => [`| ${head.join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`, ...rows.map(r => `| ${r.join(' | ')} |`)].join('\n');
  const out = [];
  const split = (prev, name) => prev.splits[name];
  out.push(`### Before and after (${version} to 2.9.0)\n\nThe ${report.recipes.length} setups compared across both versions, presets included, scored on the same cases. \`fixed\` and \`broken\` come from [\`compare()\`](api.md#evaluating-a-checker): a case that was wrong and is now right, and the reverse. The ${version} column was computed once from the unpacked ${version} package and is committed in \`evaluation/baseline.json\`; \`--check\` verifies it against the current results but cannot recompute it without that package. Each cell: rate (95% Wilson interval) count/n.\n\n${table(
    ['Recipe', 'Split', `${version} benign false-positive rate`, '2.9.0 benign false-positive rate', `${version} recall`, '2.9.0 recall', 'Fixed', 'Broken'],
    report.recipes.flatMap(r => ['holdout', 'dev'].map(name => {
      const b = split(r.prev, name);
      const a = r.recipe.splits[name];
      const inSplit = id => corpus.cases.find(c => c.id === id).split === name;
      return [r.recipe.label, name, figure('fp', b.falsePositiveRate.count, b.falsePositiveRate.n), figure('fp', a.falsePositiveRate.count, a.falsePositiveRate.n), figure('recall', b.recall.count, b.recall.n), figure('recall', a.recall.count, a.recall.n), ids(r.fixed.filter(inSplit)), ids(r.broken.filter(inSplit))];
    })))}`);
  out.push(`### Thresholds for the 2.9.0 change\n\n${table(['Threshold', 'Result', 'Evidence'], [
    ['T1 no newly flagged benign case in the holdout', report.passes.T1 ? 'pass' : 'FAIL', `Newly flagged benign cases: ${ids(report.recipes.flatMap(r => r.newBenign.map(c => `${r.id}:${c.id}`)))}. Holdout strata with a higher false-positive count: ${ids(report.recipes.flatMap(r => r.strata.filter(s => s.metric === 'false-positive rate' && s.worse).map(s => `${r.id}:${s.name}`)))}. Every case added for the 2.9.0 words belongs to a dev family, so this result shows that nothing else regressed; it does not measure the new words.`],
    ['T2 recall drops listed, holdout ones approved', report.passes.T2 ? (report.recipes.some(r => r.lost.some(c => c.split === 'holdout' && !c.approved)) ? 'listed; holdout losses await the maintainer' : 'pass') : 'FAIL', 'Every flag case that stopped being flagged is in the next table with its reason.'],
    ['T3 strata not pooled', 'reported', 'The holdout strata that changed are in the T3 table, each with n and its interval.'],
    ['T4 improvements claimed by case', 'by id', 'The `fixed` column cites the case ids; rate differences within their intervals are not claimed.'],
    ['T5 uncertain cases are not a gate', 'information', 'See the uncertain table above.'],
    ['T6 only reviewed labels support a claim', 'see below', 'Fixed or broken cases whose label is still `proposed` are provisional (listed under the T6 heading).'],
    ['T7 `conservative` and `reviewed` holdout false positives are a subset of the default\'s', report.passes.T7 ? 'pass' : 'FAIL', report.presets.filter(p => p.subsetRequired).map(p => `${p.name}: ${p.holdoutFp.length} holdout false positive${p.holdoutFp.length === 1 ? '' : 's'} (${ids(p.holdoutFp)}), not in the default's: ${ids(p.extraFp)}`).join('; ')],
    ['T8 no tuning on the holdout', 'pass', `The salt is pinned at ${report.salt} and checked by the validator. Each preset design is recorded below by a digest; a changed design changes the digest.`],
  ])}`);
  const lost = report.recipes.flatMap(r => r.lost.map(c => [r.recipe.label, `\`${c.id}\``, c.split, c.reason ?? 'NO REASON RECORDED', c.split === 'holdout' ? (c.approved ? 'approved' : 'awaiting the maintainer') : 'not needed (dev)']));
  out.push(`### T2: flag cases that are no longer flagged\n\n${lost.length ? table(['Recipe', 'Case', 'Split', 'Reason', 'Maintainer approval'], lost) : 'None.'}\n\nHoldout recall after the listed drops, (caught − listed drops) / F: ${report.recipes.map(r => `${r.recipe.label} ${figure('recall', r.recipe.splits.holdout.recall.count, r.recipe.splits.holdout.recall.n)}`).join('; ')}.`);
  const strata = report.recipes.flatMap(r => r.strata.map(s => [r.recipe.label, `${s.key} ${s.name}`, s.metric, `${figure(s.metric === 'recall' ? 'recall' : 'fp', s.before, s.n)}`, `${figure(s.metric === 'recall' ? 'recall' : 'fp', s.after, s.n)}`, s.worse ? 'worse' : 'better', ids(s.causes)]));
  out.push(`### T3: holdout strata that changed\n\n${strata.length ? table(['Recipe', 'Stratum', 'Metric', `${version}`, '2.9.0', 'Direction', 'Cases behind the change'], strata) : 'None.'}\n\nA worse stratum passes only when every case behind it is a listed (and, in the holdout, approved) drop in the T2 table. † marks n below ${QUALIFIED_FLOOR}.`);
  const prov = report.recipes.flatMap(r => [...r.fixed, ...r.broken].filter(id => corpus.cases.find(c => c.id === id).labelStatus === 'proposed').map(id => `${r.id}:${id}`));
  out.push(`### T6: provisional cases\n\nFixed or broken cases whose label is still \`proposed\` (drafted by an AI agent, not yet reviewed): ${ids(prov)}. A claim that rests on them is provisional.`);
  out.push(`### Presets against the default (T7)

Recall is against the default list: the flag cases the default flags that the preset does not (given up) and the reverse (gained), by split. Only \`conservative\` and \`reviewed\` are held to the holdout subset rule; the others state their rates and are not "more correct". The digest identifies the preset design the holdout was scored for (T8).

${table(['Preset', 'Design digest', 'Holdout false positives', 'Subset of the default\'s'], report.presets.map(p => [`\`${p.name}\``, `\`${p.recipe.design}\``, ids(p.holdoutFp), p.subsetRequired ? (p.subset ? 'yes' : `NO: ${ids(p.extraFp)}`) : 'not required']))}

${report.presets.map(p => `- \`${p.name}\`: gives up ${ids(p.losses.holdout)} (holdout) and ${ids(p.losses.dev)} (dev); gains ${ids(p.gains.holdout)} (holdout) and ${ids(p.gains.dev)} (dev).`).join('\n')}`);
  return out.join('\n\n');
}

/** The text between the `presets-accuracy:<name>` markers of docs/guides/presets.md: false-positive rate first, then recall. */
export function renderPresetBlock(baseline, corpus, name) {
  const report = thresholdReport(baseline, corpus);
  const p = report.presets.find(item => item.name === name);
  if (!p) return null;
  const def = baseline.recipes.find(r => r.id === 'default');
  const s = p.recipe.splits;
  const line = (label, k, kind) => `${label}: ${figure(kind, k.count, k.n)}`;
  const given = split => (p.losses[split].length ? ids(p.losses[split]) : 'none');
  return [
    `> **False-positive rate on the corpus, holdout:** ${line('benign cases flagged', s.holdout.falsePositiveRate, 'fp')}. Dev: ${line('benign cases flagged', s.dev.falsePositiveRate, 'fp')}. The default list: holdout ${figure('fp', def.splits.holdout.falsePositiveRate.count, def.splits.holdout.falsePositiveRate.n)}, dev ${figure('fp', def.splits.dev.falsePositiveRate.count, def.splits.dev.falsePositiveRate.n)}.`,
    `> **Recall:** holdout ${figure('recall', s.holdout.recall.count, s.holdout.recall.n)}; dev ${figure('recall', s.dev.recall.count, s.dev.recall.n)}; the default list: holdout ${figure('recall', def.splits.holdout.recall.count, def.splits.holdout.recall.n)}, dev ${figure('recall', def.splits.dev.recall.count, def.splits.dev.recall.n)}.`,
    `> **Against the default list:** flag cases it gives up, holdout ${given('holdout')}, dev ${given('dev')}; flag cases it gains, holdout ${ids(p.gains.holdout)}, dev ${ids(p.gains.dev)}.${p.subsetRequired ? ` Its holdout false positives are ${p.subset ? 'a subset of' : 'NOT a subset of'} the default's (T7).` : ' It is not held to the holdout subset rule (T7) and does not claim to be more correct.'}`,
    `> Corpus: ${baseline.corpus.cases} cases, ${baseline.corpus.byLabelStatus.proposed} labels still \`proposed\` (provisional); \`n\` above is the number of scored cases. See [accuracy](../accuracy.md).`,
  ].join('\n>\n');
}
