import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Badwords } from '../dist/esm/index.js';
import { boundedEvasion, EvasionLimitError, latinLookalikes } from '../dist/esm/evasion.js';
import { boundedFuzzy } from '../dist/esm/fuzzy.js';
import { bare } from './bare.mjs';

const separators = { characters: [' ', '.', '_', '-'], maxGap: 1, maxTotal: 8 };
const leetspeak = { maxTotal: 3 };
const withLeet = (options = {}) => boundedEvasion({ separators, leetspeak, ...options });
const plain = (options = {}) => boundedEvasion({ separators, ...options });
const words = ['goblok', 'kontol', 'anjing', 'bangsat'];
const spans = locations => {
    const result = [];
    for (const { index, end } of locations) {
        const last = result.at(-1);
        if (last && index < last.end) last.end = Math.max(last.end, end); else result.push({ index, end });
    }
    return result;
};
const render = (text, locations, mask = '***') => {
    let from = 0, out = '';
    for (const { index, end } of spans(locations)) { out += text.slice(from, index) + mask; from = end; }
    return out + text.slice(from);
};
function consistent(checker, text, options) {
    const found = checker.find(text, options), result = checker.analyze(text, options);
    assert.equal(checker.flag(text, options), found.length > 0);
    assert.deepEqual(result.locations, found);
    assert.equal(result.censored, render(text, found));
    assert.equal(checker.censor(text, '$&', options), render(text, found, '$&'));
    assert.equal(checker.filter(text, options), render(text, found, '').replace(/\s+/gu, ' ').trim());
    assert.deepEqual(checker.badwords(text, options), checker.dict.filter(word => found.some(hit => hit.word === word)));
    for (const hit of found) assert.equal(hit.match, text.slice(hit.index, hit.end));
    return found;
}

test('the three issue examples and mixed separators match once leetspeak folding is enabled', () => {
    const on = new Badwords({ dictionary: words, evasion: withLeet() });
    const off = new Badwords({ dictionary: words, evasion: plain() });
    for (const text of ['g-0-b-l-0-k', 'g-o-b-l-0-k', 'g.0.b.l.0.k', 'g-0.b_l 0-k', 'k-0-n-t-0-l', '4-n-j-1-n-g', 'b.4.n.g.5.4.t']) {
        const found = consistent(on, text);
        assert.ok(found.some(hit => hit.end === text.length && hit.index === 0), text);
        assert.equal(consistent(off, text).length, 0, `${text} stays unmatched without leetspeak`);
    }
    assert.equal(on.censor('wah g-0-b-l-0-k lu'), 'wah *** lu');
    assert.equal(on.filter('wah g-0-b-l-0-k lu'), 'wah lu');
    // Ordinary folding without separators keeps working and is unchanged.
    for (const text of ['g0bl0k', 'g0-bl0k', 'goblok']) assert.ok(consistent(on, text).length, text);
});

test('separator and fold budgets are independent and both enforced', () => {
    const check = (separatorTotal, foldTotal, text) => new Badwords({ dictionary: ['goblok'],
        evasion: boundedEvasion({ separators: { ...separators, maxTotal: separatorTotal }, leetspeak: { maxTotal: foldTotal } }) }).flag(text);
    assert.equal(check(5, 2, 'g-0-b-l-0-k'), true);
    assert.equal(check(5, 1, 'g-0-b-l-0-k'), false);
    assert.equal(check(4, 2, 'g-0-b-l-0-k'), false);
    assert.equal(check(5, 1, 'g-o-b-l-0-k'), true);
    assert.equal(check(5, 0 + 1, 'g-o-b-l-o-k'), true);
    // Folds alone, with no separator configured and with the normalizer disabled.
    const bare0 = new Badwords({ dictionary: ['goblok'], normalization: 'none', evasion: boundedEvasion({ leetspeak: { maxTotal: 2 } }) });
    assert.equal(bare0.flag('g0bl0k'), true);
    assert.equal(bare0.flag('g0bl0k0'), false);
    assert.equal(new Badwords({ dictionary: ['goblok'], normalization: 'none', evasion: boundedEvasion({ leetspeak: { maxTotal: 1 } }) }).flag('g0bl0k'), false);
});

test('numeric-only runs, codes, prices and dates never match', () => {
    const dictionary = ['ibon', 'zeti', 'oise', 'bist', 'tesi', 'itit', 'goblok', 'sioz'];
    const checker = new Badwords({ dictionary, mode: 'substring', evasion: boundedEvasion({ minLength: 1, separators,
        leetspeak: { maxTotal: 8, mappings: [...'0123456789'].map((digit, i) => [digit, 'abcdefghij'[i]]) } }) });
    for (const text of ['2024.10.31', 'Rp 1.000', 'Rp 1.000.000', 'A1-B2', 'RT-01', 'RT 05 RW 12', '1-0-0-0', '5-1-7-3', '07.30', '0812-3456-7890', '10 - 10 - 2010', '21:50:07', '3.14159'])
        assert.equal(consistent(checker, text).length, 0, text);
    const defaults = new Badwords({ dictionary: ['ibon', 'tesi', 'zeti', 'bist'], evasion: boundedEvasion({ minLength: 1, separators, leetspeak: { maxTotal: 8 } }) });
    for (const text of ['1-0-0-0', '7-3-5-1', '2-3-7-1', '8-1-5-7', '2024.10.31', 'Rp 1.000']) assert.equal(consistent(defaults, text).length, 0, text);
});

test('the evaluation corpus benign cases are flagged identically with and without leetspeak', () => {
    const cases = JSON.parse(readFileSync(new URL('../evaluation/corpus.json', import.meta.url), 'utf8')).cases;
    const extra = ['Total Rp 1.000.000 lunas', 'Kode A1-B2 sudah dicek', 'RT-01 RW-05 Menteng', 'Rapat 2024.10.31 pukul 07.30', 'Plat B 1234 XYZ', 'iPhone 15 Pro Max 256GB',
        'Tiket PNR 7K3-9X2 booking', 'Skor 3-1 untuk tim tamu', 'Order #4-5-6 dikirim 10-10-2024', 'Telp 0812-3456-7890'];
    const texts = [...cases.filter(item => item.label === 'benign').map(item => item.text), ...extra];
    const evasion = { separators: { characters: [' ', '.', '_', '-', '*'], maxGap: 2, maxTotal: 10 }, repetitions: { maxExtraPerLetter: 2, maxTotal: 8 },
        confusables: { mappings: latinLookalikes, maxTotal: 3 } };
    const off = new Badwords({ evasion: boundedEvasion(evasion) });
    const on = new Badwords({ evasion: boundedEvasion({ ...evasion, leetspeak: { maxTotal: 3 } }) });
    const added = texts.filter(text => on.flag(text) && !off.flag(text));
    assert.deepEqual(added, []);
    for (const text of texts) assert.deepEqual(bare(on.find(text)), bare(off.find(text)), text);
});

test('spans, censoring and analysis stay consistent around emoji and multi-grapheme neighbours', () => {
    const checker = new Badwords({ dictionary: words, evasion: withLeet() });
    for (const text of ['😀 g-0-b-l-0-k 😀', 'x👩‍💻 g.0.b.l.0.k!', 'é g-o-b-l-0-k é', 'g-0-b-l-0-k kontol g-0-b-l-0-k', '🇮🇩g-0-b-l-0-k',
        'ｇ－０－ｂ－ｌ－０－ｋ'])
        consistent(checker, text);
    assert.deepEqual(bare(checker.find('😀 g-0-b-l-0-k').filter(hit => hit.word === 'goblok')),
        [{ word: 'goblok', index: 3, end: 14, match: 'g-0-b-l-0-k' }]);
    for (const text of ['g-0-b-l-0-ḱ', 'xg-0-b-l-0-k', 'g-0-b-l-0-kx', 'g\n0-b-l-0-k', 'g-0-b-l-0-👩‍💻'])
        assert.equal(consistent(checker, text).filter(hit => hit.word === 'goblok').length, 0, text);
});

test('allowPhrases, ignoreRanges and maxMatches apply to folded occurrences', () => {
    const checker = new Badwords({ dictionary: ['goblok'], allowPhrases: ['g-0-b-l-0-k'], evasion: withLeet() });
    assert.equal(consistent(checker, 'g-0-b-l-0-k').length, 0, 'an allowed literal phrase is still allowed');
    assert.equal(consistent(checker, 'g-0-b-l-0-k g.0.b.l.0.k').length, 1);
    const scoped = new Badwords({ dictionary: ['goblok'], evasion: withLeet() });
    assert.equal(consistent(scoped, 'g-0-b-l-0-k', { ignoreRanges: [{ index: 2, end: 3 }] }).length, 0);
    assert.equal(consistent(scoped, 'g-0-b-l-0-k g-0-b-l-0-k', { ignoreRanges: [{ index: 2, end: 3 }] }).length, 1);
    assert.equal(consistent(scoped, 'g-0-b-l-0-k', { ignoreRanges: [{ index: 11, end: 11 }] }).length, 1);
    const capped = new Badwords({ dictionary: ['goblok'], maxMatches: 1, evasion: withLeet() });
    assert.equal(capped.find('g-0-b-l-0-k').length, 1);
    assert.throws(() => capped.find('g-0-b-l-0-k g-0-b-l-0-k'), RangeError);
    assert.equal(capped.flag('g-0-b-l-0-k g-0-b-l-0-k'), true);
    assert.equal(capped.censor('g-0-b-l-0-k g-0-b-l-0-k'), '*** ***');
});

test('state and step limits are typed errors, never clean results', () => {
    const text = '0-1-3-4-5-7-0-1-3-4-5-7-g-0-b-l-0-k';
    const policy = limits => boundedEvasion({ separators, leetspeak: { maxTotal: 3 }, limits });
    for (const [limit, limits] of [['states', { maxStates: 1 }], ['steps', { maxSteps: 5 }], ['input', { maxInputLength: 10 }]]) {
        const checker = new Badwords({ dictionary: ['goblok', 'oioi'], mode: 'substring', evasion: policy(limits) });
        for (const call of [() => checker.flag(text), () => checker.find(text), () => checker.censor(text), () => checker.analyze(text)])
            assert.throws(call, error => error instanceof EvasionLimitError && error.limit === limit);
    }
});

test('validation mirrors confusables, and policies are immutable snapshots', () => {
    for (const bad of [{}, { maxTotal: 0 }, { maxTotal: 1.5 }, { maxTotal: 1, mappings: [] }, { maxTotal: 1, mappings: [['0']] }, { maxTotal: 1, mappings: [['00', 'o']] },
        { maxTotal: 1, mappings: [['a', 'b']] }, { maxTotal: 1, mappings: [[' ', 'o']] }, { maxTotal: 1, mappings: [['0', 'oo']] }, { maxTotal: 1, mappings: [['0', '1']] },
        { maxTotal: 1, mappings: [['0', 'é']] }, { maxTotal: 1, extra: true }, { maxTotal: 1, mappings: 'x' }, null, []])
        assert.throws(() => boundedEvasion({ separators, leetspeak: bad }), Error, JSON.stringify(bad));
    assert.throws(() => new Badwords({ dictionary: ['abcd'], evasion: boundedEvasion({ leetspeak: { maxTotal: 1, mappings: [['0', 'o'], ['0', 'a']] } }) }), TypeError);
    assert.throws(() => new Badwords({ dictionary: ['abcd'], evasion: boundedEvasion({ separators: { characters: ['('], maxGap: 1, maxTotal: 1 }, leetspeak: { maxTotal: 1, mappings: [['(', 'c']] } }) , normalization: 'none' }), TypeError);
    assert.doesNotThrow(() => boundedEvasion({ leetspeak: { maxTotal: 1 } }), 'leetspeak alone is a valid selection');
    const mappings = [['0', 'o'], ['!', 'i']], input = { maxTotal: 2, mappings };
    const checker = new Badwords({ dictionary: ['goblok', 'kontol'], normalization: 'none', evasion: boundedEvasion({ separators, leetspeak: input }) });
    mappings.push(['9', 'g']); mappings[0][1] = 'a'; input.maxTotal = 9;
    assert.equal(checker.flag('g-0-b-l-0-k'), true);
    assert.equal(checker.flag('k-0-nt-0-l'), true);
    assert.equal(checker.flag('9-0-b-l-0-k'), false);
    const unknown = () => boundedEvasion({ leetspeak: { maxTotal: 1, extra: 1 } });
    assert.throws(unknown, /Unknown leetspeak option/);
    // `!` and `|` fold only through explicit mappings.
    const defaults = new Badwords({ dictionary: ['kontol'], normalization: 'none', evasion: boundedEvasion({ leetspeak: { maxTotal: 2 } }) });
    assert.equal(defaults.flag('k0nt0l'), true);
    assert.equal(defaults.flag('k0nt|l'), false);
    const piped = new Badwords({ dictionary: ['kontol'], normalization: 'none', evasion: boundedEvasion({ leetspeak: { maxTotal: 2, mappings: [['0', 'o'], ['|', 'l']] } }) });
    assert.equal(piped.flag('k0nto|'), true);
    assert.equal(piped.flag('k0nt|l'), false);
});

test('folds combine with fuzzy matching and keep numeric-only runs literal', () => {
    const checker = new Badwords({ dictionary: ['goblok', 'kontol'], evasion: withLeet(), fuzzy: boundedFuzzy({ maxEdits: 1 }) });
    for (const text of ['g-0-b-l-0-k', 'g.0.b.l.0.k', 'g-0-b-l-0-kk', 'k-0-n-t-0-l']) assert.ok(consistent(checker, text).length, text);
    assert.equal(consistent(checker, 'RT-01 2024.10.31 Rp 1.000').length, 0);
    const plainFuzzy = new Badwords({ dictionary: ['goblok'], evasion: plain(), fuzzy: boundedFuzzy({ maxEdits: 1 }) });
    assert.equal(plainFuzzy.flag('g-0-b-l-0-k'), false);
});

test('folds the normalizer performs before scanning are still reported as before', () => {
    const on = new Badwords({ dictionary: ['goblok'], evasion: withLeet() });
    const off = new Badwords({ dictionary: ['goblok'], evasion: plain() });
    assert.deepEqual(on.find('g0bl0k').map(hit => hit.via), off.find('g0bl0k').map(hit => hit.via));
    assert.deepEqual(on.find('g0-bl0k').map(hit => hit.via), [{ kind: 'evasion', transforms: { separators: 1, repetitions: 0, confusables: 0, folds: 0 } }]);
    assert.deepEqual(off.find('g0bl0k').map(hit => hit.via), [{ kind: 'leetspeak', folds: 2 }]);
    assert.deepEqual(off.find('g0-bl0k').map(hit => hit.via), [{ kind: 'evasion', transforms: { separators: 1, repetitions: 0, confusables: 0 } }]);
});
