import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Badwords, dictionary, expandedDictionary } from '../dist/esm/index.js';
import { createRequire } from 'node:module';
import { boundedEvasion, latinLookalikes, EvasionLimitError } from '../dist/esm/evasion.js';
import { boundedFuzzy, FuzzyLimitError } from '../dist/esm/fuzzy.js';

const { Badwords: CjsBadwords } = createRequire(import.meta.url)('../dist/cjs/index.js');
const evade = boundedEvasion({
    separators: { characters: [' ', '.', '-', '_'], maxGap: 1, maxTotal: 6 },
    repetitions: { maxExtraPerLetter: 2, maxTotal: 6 },
    confusables: { mappings: latinLookalikes, maxTotal: 2 }
});
const spaced = boundedEvasion({ separators: { characters: [' ', '.'], maxGap: 2, maxTotal: 6 } });
const osa = boundedFuzzy({ maxEdits: 1, model: 'osa', minLength: 5 });
const lev = boundedFuzzy({ maxEdits: 1, model: 'levenshtein', minLength: 4 });

function random(seed) {
    let state = seed >>> 0;
    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let value = Math.imul(state ^ (state >>> 15), 1 | state);
        value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
        return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
}

// ---- brute-force oracle: the union of one single-rule checker per distinct rule ----
const ids = new Map();
const idOf = (value) => value === undefined || value === false ? 0 : ids.get(value) ?? (ids.set(value, ids.size + 1), ids.get(value));
function resolve(base, rule = {}) {
    const pick = (key) => rule[key] === undefined ? base[key] : rule[key] === false ? undefined : rule[key];
    return { mode: rule.mode ?? base.mode ?? 'word', evasion: pick('evasion'), fuzzy: pick('fuzzy'),
        ignoreRepeatedLetters: rule.ignoreRepeatedLetters ?? base.ignoreRepeatedLetters ?? false };
}
function oracle(base, entries, extra = {}) {
    const lanes = new Map();
    const order = [];
    for (const entry of entries) {
        const { word, ...rule } = typeof entry === 'string' ? { word: entry } : entry;
        order.push(word);
        const resolved = resolve(base, rule);
        const key = [resolved.mode, idOf(resolved.evasion), idOf(resolved.fuzzy), resolved.ignoreRepeatedLetters].join('/');
        if (!lanes.has(key)) lanes.set(key, { resolved, words: [] });
        lanes.get(key).words.push(word);
    }
    const options = { normalization: base.normalization, allowPhrases: base.allowPhrases, maxMatches: Infinity, ...extra };
    const checkers = [...lanes.values()].map(({ resolved, words }) => new Badwords({ ...options, ...resolved, dictionary: words }));
    const rank = (word) => order.indexOf(word);
    const find = (text, call) => checkers.flatMap((checker) => checker.find(text, call))
        .sort((a, b) => a.index - b.index || rank(a.word) - rank(b.word) || a.end - b.end);
    const clusters = (text, call) => {
        const all = checkers.flatMap((checker) => {
            const found = [];
            checker.censor(text, (context) => { found.push({ index: context.index, end: context.end, words: [...context.words] }); return context.match; }, call);
            return found;
        }).sort((a, b) => a.index - b.index || a.end - b.end);
        const merged = [];
        for (const cluster of all) {
            const last = merged[merged.length - 1];
            if (last && cluster.index < last.end) {
                last.end = Math.max(last.end, cluster.end);
                last.words = [...new Set([...last.words, ...cluster.words])];
            } else merged.push({ ...cluster, words: [...cluster.words] });
        }
        for (const cluster of merged) cluster.words.sort((a, b) => rank(a) - rank(b));
        return merged;
    };
    const replaced = (text, cluster, value) => {
        let result = '';
        let at = 0;
        for (const { index, end, words } of cluster) {
            result += text.slice(at, index) + (typeof value === 'function' ? value({ index, end, words, match: text.slice(index, end) }) : value);
            at = end;
        }
        return result + text.slice(at);
    };
    return {
        order,
        flag: (text, call) => checkers.some((checker) => checker.flag(text, call)),
        find,
        badwords: (text, call) => order.filter((word) => find(text, call).some((match) => match.word === word)),
        censor: (text, value, call) => replaced(text, clusters(text, call), value),
        clusters
    };
}

// ---- seeded texts ----
const pieces = ['goblok', 'GOBLOK', 'g.o.b.l.o.k', 'gooooblok', 'g0bl0k', 'tai', 'taik', 'Pantai', 'Santai', 'kontol', 'kontoll', 'k0nt0l', 'ＫＯＮＴＯＬ',
    'bangsat', 'b4ngsat', 'bangsaat', 'babi', 'baaabi', 'anjing', 'anjin', 'asu', 'tolol', 'to lol', 'halo', 'apa', 'kabar', 'dasar', 'tai chi', 'bangsat babi'];
const glue = [' ', ' ', ' ', '  ', ', ', '. ', '\n', '! ', ' - ', '\t'];
function text(next) {
    const parts = [];
    const bounds = [];
    let length = 0;
    const count = 1 + Math.floor(next() * 14);
    for (let index = 0; index < count; index++) {
        const piece = pieces[Math.floor(next() * pieces.length)];
        bounds.push(length, length + piece.length);
        parts.push(piece);
        length += piece.length;
        const gap = glue[Math.floor(next() * glue.length)];
        parts.push(gap);
        length += gap.length;
    }
    return { text: parts.join(''), bounds };
}
function ranges(next, bounds) {
    const result = [];
    for (let count = Math.floor(next() * 3); count > 0; count--) {
        const a = bounds[Math.floor(next() * bounds.length)];
        const b = bounds[Math.floor(next() * bounds.length)];
        result.push({ index: Math.min(a, b), end: Math.max(a, b) });
    }
    return result;
}

const vocabulary = ['goblok', 'tai', 'kontol', 'bangsat', 'babi', 'anjing', 'asu', 'tolol', 'bangsaat'];
const configs = {
    mixed: { base: {}, entries: ['goblok', { word: 'tai', mode: 'substring' }, 'kontol', { word: 'bangsat', fuzzy: osa }, { word: 'babi', ignoreRepeatedLetters: true },
        { word: 'anjing', evasion: evade }, 'asu', { word: 'tolol', evasion: spaced, mode: 'substring' }] },
    inherited: { base: { evasion: evade, fuzzy: osa }, entries: [{ word: 'goblok' }, { word: 'tai', mode: 'substring', evasion: false, fuzzy: false }, 'kontol',
        { word: 'bangsat', fuzzy: false }, { word: 'babi', evasion: false }, { word: 'anjing', fuzzy: lev }, { word: 'asu', evasion: false, fuzzy: false }, 'tolol'] },
    unnormalized: { base: { normalization: 'none', mode: 'substring' }, entries: ['goblok', { word: 'tai', mode: 'word' }, 'kontol', { word: 'bangsat', fuzzy: osa },
        { word: 'babi', ignoreRepeatedLetters: true }, 'asu'] },
    allowed: { base: { allowPhrases: ['tai chi', 'bangsat babi'], fuzzy: lev }, entries: ['goblok', { word: 'tai', mode: 'substring' }, 'kontol', { word: 'bangsat', fuzzy: false },
        { word: 'babi', evasion: spaced }, 'anjing', { word: 'asu', mode: 'substring' }] }
};

for (const [name, { base, entries }] of Object.entries(configs)) {
    test(`mixed rules equal the union of single-rule checkers: ${name}`, () => {
        const checker = new Badwords({ ...base, dictionary: entries });
        const expected = oracle(base, entries);
        const next = random(41 + name.length);
        let hits = 0;
        for (let round = 0; round < 220; round++) {
            const { text: input, bounds } = text(next);
            const call = round % 3 === 0 ? { ignoreRanges: ranges(next, bounds) } : undefined;
            const context = `${name} #${round} ${JSON.stringify(input)} ${JSON.stringify(call)}`;
            assert.equal(checker.flag(input, call), expected.flag(input, call), `flag ${context}`);
            const found = checker.find(input, call);
            assert.deepEqual(found, expected.find(input, call), `find ${context}`);
            hits += found.length ? 1 : 0;
            assert.deepEqual(checker.badwords(input, call), expected.badwords(input, call), `badwords ${context}`);
            const censored = expected.censor(input, '***', call);
            assert.equal(checker.censor(input, '***', call), censored, `censor ${context}`);
            const tagged = (c) => `[${c.words.join('|')}]`;
            assert.equal(checker.censor(input, tagged, call), expected.censor(input, tagged, call), `callback ${context}`);
            const report = checker.analyze(input, call);
            assert.equal(report.censored, censored, `analyze.censored ${context}`);
            assert.deepEqual(report.locations, found, `analyze.locations ${context}`);
            assert.deepEqual(report.badwords, expected.badwords(input, call), `analyze.badwords ${context}`);
            assert.equal(report.occurrenceCount, found.length);
            assert.equal(report.count, report.badwords.length);
            assert.equal(checker.filter(input, call), expected.censor(input, '', call).replace(/\s+/gu, ' ').trim(), `filter ${context}`);
            assert.deepEqual(checker.censor(input, (c) => c.occurrences().map((m) => m.word).join('+'), call),
                expected.censor(input, (c) => found.filter((m) => m.index >= c.index && m.end <= c.end).map((m) => m.word).join('+'), call), `occurrences ${context}`);
        }
        assert.ok(hits > 40, `the texts match often enough to mean something (${hits})`);
    });
}

test('maxMatches across lanes: throw, truncate and the merged cut', () => {
    const entries = ['goblok', { word: 'tai', mode: 'substring' }, 'kontol'];
    const input = 'goblok tai kontol Pantai goblok Santai kontol';
    const all = new Badwords({ dictionary: entries, maxMatches: Infinity }).find(input);
    assert.equal(all.length, 7);
    for (const limit of [1, 3, 6, 7, 8]) {
        const checker = new Badwords({ dictionary: entries, maxMatches: limit });
        if (limit >= all.length) { assert.deepEqual(checker.find(input), all); continue; }
        assert.throws(() => checker.find(input), { name: 'RangeError', message: /Match limit exceeded/ });
        assert.throws(() => checker.analyze(input), RangeError);
        const cut = checker.find(input, { onMaxMatches: 'truncate' });
        assert.deepEqual([...cut], all.slice(0, limit));
        assert.equal(cut.truncated, true);
        const report = checker.analyze(input, { onMaxMatches: 'truncate' });
        assert.deepEqual(report.locations, all.slice(0, limit));
        assert.equal(report.truncated, true);
        assert.equal(report.censored, checker.censor(input), 'censored covers every match');
        assert.equal(checker.censor(input).includes('goblok'), false);
        assert.equal(checker.flag(input), true);
        assert.deepEqual(checker.badwords(input), ['goblok', 'tai', 'kontol']);
    }
    // each lane alone is within the limit; only the merged total exceeds it
    const split = new Badwords({ dictionary: ['goblok', { word: 'tai', mode: 'substring' }], maxMatches: 2 });
    assert.throws(() => split.find('goblok tai Pantai'), RangeError);
    assert.deepEqual(split.find('goblok Pantai').length, 2);
    assert.equal(new Badwords({ dictionary: ['goblok', { word: 'tai', mode: 'substring' }], maxMatches: 2, onMaxMatches: 'truncate' }).find('goblok tai Pantai').truncated, true);
});

test('callback censor occurrences() follows maxMatches and notices dictionary changes', () => {
    const checker = new Badwords({ dictionary: ['goblok', { word: 'tai', mode: 'substring' }], maxMatches: 1 });
    assert.throws(() => checker.censor('goblok tai', (c) => String(c.occurrences().length)), RangeError);
    const lists = [];
    assert.throws(() => checker.censor('goblok tai', (c) => { lists.push(c.occurrences()); return ''; }), RangeError);
    assert.equal(lists.length, 0, 'unreached');
    const truncating = new Badwords({ dictionary: ['goblok', { word: 'tai', mode: 'substring' }], maxMatches: 1, onMaxMatches: 'truncate' });
    truncating.censor('goblok tai', (c) => { lists.push(c.occurrences()); return ''; });
    assert.equal(lists[0].length, 1);
    assert.equal(lists[1].truncated, true);
    const mutable = new Badwords({ dictionary: ['goblok', { word: 'tai', mode: 'substring' }] });
    assert.throws(() => mutable.censor('goblok tai', (c) => { mutable.addWords('x'); return String(c.occurrences().length); }), { name: 'TypeError', message: /changed during censor/ });
    const single = new Badwords({ dictionary: ['goblok'] });
    assert.throws(() => single.censor('goblok', (c) => { single.addWords({ word: 'x', mode: 'substring' }); return String(c.occurrences().length); }), { message: /changed during censor/ });
});

test('substring tai against word tai', () => {
    const substring = new Badwords({ dictionary: [{ word: 'tai', mode: 'substring' }, 'goblok'] });
    const word = new Badwords({ dictionary: ['tai', 'goblok'] });
    for (const input of ['Pantai', 'Santai', 'taik', 'tai', 'pantai goblok']) {
        assert.equal(word.flag(input), input === 'tai' || input.includes('goblok'));
        assert.equal(substring.flag(input), true);
    }
    assert.equal(substring.censor('Pantai goblok santai'), 'Pan*** *** san***');
    assert.deepEqual(substring.badwords('santai goblok'), ['tai', 'goblok']);
    assert.equal(new Badwords({ dictionary: ['goblok', { word: 'tai', mode: 'word' }], mode: 'substring' }).flag('santai'), false);
    assert.equal(new Badwords({ dictionary: ['goblok', { word: 'tai', mode: 'word' }], mode: 'substring' }).flag('xgoblokx'), true);
});

test('fuzzy false keeps short words exact under a checker-level fuzzy policy', () => {
    const checker = new Badwords({ fuzzy: lev, dictionary: ['kontol', { word: 'asu', fuzzy: false }, { word: 'tai', fuzzy: false }] });
    assert.equal(checker.flag('kontoll'), true);
    assert.equal(checker.flag('asa'), false);
    assert.equal(checker.flag('tay'), false);
    assert.equal(checker.flag('tai'), true);
    for (const match of checker.find('kontoll asu tai kontol')) {
        if (match.word !== 'kontol') assert.equal(match.via.kind, 'exact');
        else assert.ok(['fuzzy', 'exact'].includes(match.via.kind));
    }
    const lenient = new Badwords({ fuzzy: boundedFuzzy({ maxEdits: 1, minLength: 3 }), dictionary: ['asu', { word: 'tai', fuzzy: false }] });
    assert.equal(lenient.flag('asa'), true);
    assert.equal(lenient.flag('tay'), false);
});

test('per-entry evasion works without a checker-level policy and via stays accurate', () => {
    const checker = new Badwords({ dictionary: [{ word: 'goblok', evasion: evade }, 'kontol', { word: 'bangsat', fuzzy: osa }] });
    assert.equal(checker.flag('g.o.b.l.o.k'), true);
    assert.equal(checker.flag('k.o.n.t.o.l'), false);
    assert.equal(checker.flag('bangsta'), true);
    assert.equal(checker.flag('goblokk'), true);
    const kinds = Object.fromEntries(checker.find('g.o.b.l.o.k kontol bangsta bangsat').map((m) => [m.match, m.via]));
    assert.equal(kinds['g.o.b.l.o.k'].kind, 'evasion');
    assert.equal(kinds['g.o.b.l.o.k'].transforms.separators, 5);
    assert.equal(kinds.kontol.kind, 'exact');
    assert.equal(kinds.bangsta.kind, 'fuzzy');
    assert.equal(kinds.bangsat.kind, 'exact');
});

test('a word with evasion or fuzzy switched off never reports them, through every API', () => {
    const checker = new Badwords({ evasion: evade, fuzzy: osa, dictionary: [{ word: 'goblok', evasion: false, fuzzy: false }, 'kontol', { word: 'bangsat', fuzzy: false }, { word: 'anjing', evasion: false }] });
    const next = random(7);
    const forbidden = { goblok: ['evasion', 'fuzzy', 'leetspeak'], bangsat: ['fuzzy'], anjing: ['evasion'] };
    let seen = 0;
    for (let round = 0; round < 300; round++) {
        const { text: input } = text(next);
        const locations = [...checker.find(input), ...checker.analyze(input).locations];
        for (const match of locations) {
            seen++;
            if (match.word === 'goblok') assert.ok(['exact', 'normalized', 'leetspeak'].includes(match.via.kind) || match.via.kind === 'leetspeak');
            assert.ok(!(forbidden[match.word] ?? []).filter((kind) => kind !== 'leetspeak').includes(match.via.kind), `${match.word} ${JSON.stringify(match.via)} in ${JSON.stringify(input)}`);
        }
    }
    assert.ok(seen > 50);
    assert.equal(checker.flag('g.o.b.l.o.k'), false);
    assert.equal(checker.flag('goblokk'), false);
    assert.equal(checker.flag('k.o.n.t.o.l'), true);
});

test('object entries equal to the checker options are plain strings: one lane, equal results', () => {
    const plain = new Badwords({ evasion: evade, mode: 'substring', dictionary: ['goblok', 'kontol', 'tai'] });
    const objects = new Badwords({ evasion: evade, mode: 'substring', dictionary: ['goblok', { word: 'kontol', mode: 'substring' }, { word: 'tai', evasion: evade, ignoreRepeatedLetters: false }] });
    assert.deepEqual(objects.entries, [{ word: 'goblok' }, { word: 'kontol' }, { word: 'tai' }]);
    assert.deepEqual(objects.entries, plain.entries);
    const next = random(11);
    for (let round = 0; round < 80; round++) {
        const { text: input } = text(next);
        assert.deepEqual(objects.find(input), plain.find(input));
        assert.equal(objects.censor(input), plain.censor(input));
        assert.deepEqual(objects.analyze(input), plain.analyze(input));
    }
    assert.equal(objects.flag('t.a.i'), plain.flag('t.a.i'));
    assert.equal(objects.flag('k.o.n.t.o.l'), true);
});

test('string dictionaries are untouched: entries, dict and defaults', () => {
    const checker = new Badwords({ dictionary: ['Goblok', 'kontol', ' tai '] });
    assert.deepEqual(checker.dict, ['goblok', 'kontol', 'tai']);
    assert.deepEqual(checker.entries, [{ word: 'goblok' }, { word: 'kontol' }, { word: 'tai' }]);
    assert.equal(Array.isArray(checker.dict) && checker.dict.every((word) => typeof word === 'string'), true);
    assert.deepEqual(new Badwords().dict, [...dictionary]);
    assert.equal(new Badwords({ dictionary: expandedDictionary }).dict.length, expandedDictionary.length);
    assert.throws(() => { checker.entries.push({ word: 'x' }); }, TypeError);
    assert.throws(() => { checker.entries[0].word = 'x'; }, TypeError);
    checker.dict.push('x');
    assert.equal(checker.flag('x'), false);
});

test('a default checker keeps its preset path when one rule is added', () => {
    const checker = new Badwords();
    checker.addWords({ word: 'kata', mode: 'substring' });
    assert.equal(checker.flag('berkata'), true);
    assert.equal(checker.flag('dasar goblok'), true);
    assert.equal(checker.flag('Apa kabar? Terima kasih'), false);
    assert.equal(checker.dict.length, dictionary.length + 1);
    assert.deepEqual(checker.entries.at(-1), { word: 'kata', mode: 'substring' });
    checker.removeWords('kata');
    assert.equal(checker.flag('berkata'), false);
    assert.deepEqual(checker.dict, [...dictionary]);
    const fresh = new Badwords();
    assert.deepEqual(checker.find('dasar goblok anjing'), fresh.find('dasar goblok anjing'));
    assert.equal(checker.censor('dasar goblok'), fresh.censor('dasar goblok'));
});

test('addWords and removeWords round-trip rules, including replacing a rule', () => {
    const checker = new Badwords({ dictionary: ['goblok'] });
    checker.addWords([{ word: 'tai', mode: 'substring' }, 'kontol', { word: 'bangsat', evasion: evade }]);
    assert.deepEqual(checker.dict, ['goblok', 'tai', 'kontol', 'bangsat']);
    assert.deepEqual(checker.entries, [{ word: 'goblok' }, { word: 'tai', mode: 'substring' }, { word: 'kontol' }, { word: 'bangsat', evasion: evade }]);
    assert.equal(checker.entries[3].evasion, evade, 'policies are shared, not copied');
    const rebuilt = new Badwords({ dictionary: checker.entries });
    assert.deepEqual(rebuilt.entries, checker.entries);
    for (const input of ['Pantai goblok', 'b.a.n.g.s.a.t', 'taik kontol']) assert.deepEqual(rebuilt.find(input), checker.find(input));
    // a plain word that is already present keeps its rule
    checker.addWords(['tai', { word: 'goblok' }]);
    assert.deepEqual(checker.entries, rebuilt.entries);
    // naming a different rule replaces it, and the word moves to the end of the insertion order
    checker.addWords({ word: 'tai', mode: 'word' });
    assert.deepEqual(checker.entries.map((entry) => entry.word), ['goblok', 'kontol', 'bangsat', 'tai']);
    assert.deepEqual(checker.entries.at(-1), { word: 'tai' });
    assert.equal(checker.flag('Pantai'), false);
    assert.equal(checker.flag('tai'), true);
    checker.addWords({ word: 'kontol', mode: 'substring' });
    assert.equal(checker.flag('kontolan'), true);
    assert.deepEqual(checker.dict, ['goblok', 'bangsat', 'tai', 'kontol']);
    checker.removeWords(['kontol', 'BANGSAT']);
    assert.deepEqual(checker.entries, [{ word: 'goblok' }, { word: 'tai' }]);
    assert.equal(checker.flag('kontolan'), false);
    assert.deepEqual(checker.find('goblok tai'), new Badwords({ dictionary: ['goblok', 'tai'] }).find('goblok tai'));
    // rebuilt checkers keep acting equal through random edits
    const next = random(5);
    const model = new Badwords({ dictionary: ['goblok'] });
    const live = [{ word: 'goblok' }];
    for (let step = 0; step < 60; step++) {
        const word = vocabulary[Math.floor(next() * vocabulary.length)];
        const mode = ['word', 'substring', undefined][Math.floor(next() * 3)];
        if (next() < 0.7) {
            model.addWords(mode === undefined ? word : { word, mode });
            const at = live.findIndex((entry) => entry.word === word);
            if (at < 0) live.push(mode === undefined ? { word } : { word, mode });
            else if (mode !== undefined && (live[at].mode ?? 'word') !== mode) { live.splice(at, 1); live.push({ word, mode }); }
        } else {
            model.removeWords(word);
            const at = live.findIndex((entry) => entry.word === word);
            if (at >= 0) live.splice(at, 1);
        }
        const reference = new Badwords({ dictionary: live.map((entry) => entry.mode === 'word' ? { word: entry.word } : entry) });
        assert.deepEqual(model.dict, reference.dict, `step ${step}`);
        const sample = 'goblok tai kontol bangsat babi anjing asu tolol Pantai bangsaat';
        assert.deepEqual(model.find(sample), reference.find(sample), `step ${step}`);
        assert.equal(model.censor(sample), reference.censor(sample));
    }
});

test('a failed addWords leaves every lane unchanged', () => {
    const tight = boundedEvasion({ separators: { characters: ['.'], maxGap: 1, maxTotal: 2 }, limits: { maxDictionaryLength: 20 } });
    const checker = new Badwords({ dictionary: ['goblok', { word: 'tai', mode: 'substring' }, { word: 'kontol', evasion: tight }] });
    const before = checker.entries;
    assert.throws(() => checker.addWords(['bangsat', { word: 'x'.repeat(30), evasion: tight }]), EvasionLimitError);
    assert.deepEqual(checker.entries, before);
    assert.equal(checker.flag('bangsat'), false);
    assert.throws(() => checker.addWords([{ word: 'babi', mode: 'substring' }, { word: 'y'.repeat(30), evasion: tight }]), EvasionLimitError);
    assert.deepEqual(checker.entries, before);
    assert.equal(checker.flag('babi'), false);
    checker.addWords('babi');
    assert.equal(checker.flag('babi'), true);
    assert.throws(() => checker.addWords([{ word: 'ok' }, { word: 'ok', mode: 'substring' }]), { name: 'TypeError', message: /different rules/ });
    assert.equal(checker.flag('ok'), false);
});

test('validation: entry shape, policies, duplicates and the lane cap', () => {
    const bad = (entry, message) => assert.throws(() => new Badwords({ dictionary: [entry] }), message ?? TypeError);
    bad({}, /word must be a string/);
    bad({ word: 1 }, /word must be a string/);
    bad({ word: 'a', mode: 'x' }, /invalid matching mode/);
    bad({ word: 'a', color: 'red' }, /Unknown dictionary entry option: color/);
    bad({ word: 'a', evasion: {} }, /boundedEvasion/);
    bad({ word: 'a', evasion: true }, /boundedEvasion/);
    bad({ word: 'a', fuzzy: evade }, /boundedFuzzy/);
    bad({ word: 'a', fuzzy: Object.freeze({}) }, /boundedFuzzy/);
    bad({ word: 'a', ignoreRepeatedLetters: 'yes' }, /ignoreRepeatedLetters must be a boolean/);
    bad({ word: 'abcd', ignoreRepeatedLetters: true, evasion: evade }, /unlimited ignoreRepeatedLetters/);
    bad(null, /strings or entry objects/);
    bad(5, /strings or entry objects/);
    bad([], /strings or entry objects/);
    bad(new (class Entry { word = 'a'; })(), /strings or entry objects/);
    bad(Object.assign(Object.create(null), { word: 'a', mode: 'substring', extra: 1 }), /Unknown dictionary entry option: extra/);
    assert.throws(() => new Badwords({ dictionary: [JSON.parse('{"word":"a","__proto__":{"mode":"substring"}}')] }), /Unknown dictionary entry option: __proto__/);
    assert.throws(() => new Badwords({ dictionary: [{ word: 'a', [Symbol('x')]: 1 }] }), /Unknown dictionary entry option/);
    assert.throws(() => new Badwords({ ignoreRepeatedLetters: true, dictionary: [{ word: 'abcd', evasion: evade }] }), /unlimited ignoreRepeatedLetters/);
    assert.throws(() => new Badwords({ dictionary: 'goblok' }), /array/);
    const ok = new Badwords({ ignoreRepeatedLetters: true, dictionary: [{ word: 'abcd', evasion: false }, { word: 'efgh', ignoreRepeatedLetters: false }] });
    assert.deepEqual(ok.entries, [{ word: 'abcd' }, { word: 'efgh', ignoreRepeatedLetters: false }]);
    assert.equal(ok.flag('aabbccdd'), true);
    assert.equal(ok.flag('eefgh'), false);
    const mode = new Badwords({ dictionary: [{ word: 'a', mode: undefined, evasion: undefined }] });
    assert.deepEqual(mode.entries, [{ word: 'a' }]);
    // duplicates
    assert.throws(() => new Badwords({ dictionary: ['tai', { word: 'tai', mode: 'substring' }] }), { name: 'TypeError', message: /different rules/ });
    assert.throws(() => new Badwords({ dictionary: [{ word: 'Tai', mode: 'substring' }, { word: 'tai' }] }), /different rules/);
    assert.deepEqual(new Badwords({ dictionary: [{ word: 'tai', mode: 'substring' }, { word: 'TAI', mode: 'substring' }, { word: ' ', mode: 'substring' }] }).entries, [{ word: 'tai', mode: 'substring' }]);
    assert.deepEqual(new Badwords({ dictionary: ['tai', { word: 'tai', mode: 'word' }] }).entries, [{ word: 'tai' }]);
    // the lane cap: 16 distinct rules, the default included
    const distinct = (count) => Array.from({ length: count }, (_, index) => ({ word: `kata${'abcdefghijklmnop'[index]}`, evasion: boundedEvasion({ separators: { characters: ['.'], maxGap: 1 + index, maxTotal: 40 } }) }));
    assert.equal(new Badwords({ dictionary: ['x1', ...distinct(15)] }).entries.length, 16);
    assert.throws(() => new Badwords({ dictionary: ['x1', ...distinct(16)] }), { name: 'RangeError', message: /at most 16/ });
    const fifteen = distinct(15);
    const full = new Badwords({ dictionary: fifteen });
    assert.throws(() => full.addWords({ word: 'lagi', mode: 'substring' }), RangeError);
    full.addWords({ word: 'sama', evasion: fifteen[0].evasion });
    assert.equal(full.entries.length, 16);
    assert.throws(() => new Badwords().addWords({ word: 'a', color: 1 }), /Unknown dictionary entry option/);
    assert.throws(() => new Badwords({ dictionary: ['a'] }).addWords(7), TypeError);
    assert.throws(() => new Badwords({ dictionary: ['a'] }).addWords(['b', 7]), TypeError);
    // a policy object from elsewhere, equal in content, is a different rule
    const other = boundedEvasion({ separators: { characters: ['.'], maxGap: 1, maxTotal: 2 } });
    const twin = boundedEvasion({ separators: { characters: ['.'], maxGap: 1, maxTotal: 2 } });
    assert.equal(new Badwords({ dictionary: [{ word: 'abcd', evasion: other }, { word: 'efgh', evasion: other }, { word: 'ijkl', evasion: twin }] }).entries.length, 3);
});

test('per-lane resource budgets raise the same typed errors', () => {
    const small = boundedEvasion({ separators: { characters: ['.'], maxGap: 1, maxTotal: 2 }, limits: { maxInputLength: 50 } });
    const checker = new Badwords({ dictionary: ['goblok', { word: 'kontol', evasion: small }, { word: 'tai', mode: 'substring' }] });
    assert.equal(checker.flag('x'.repeat(40)), false);
    for (const call of [(t) => checker.flag(t), (t) => checker.find(t), (t) => checker.badwords(t), (t) => checker.censor(t), (t) => checker.analyze(t), (t) => checker.filter(t), (t) => checker.censor(t, () => '')]) {
        assert.throws(() => call('x'.repeat(60)), (error) => error instanceof EvasionLimitError && error.limit === 'input' && error.maximum === 50);
    }
    const one = new Badwords({ dictionary: ['goblok', { word: 'tai', mode: 'substring' }] });
    assert.equal(one.flag('x'.repeat(60)), false);
    const steps = boundedFuzzy({ maxEdits: 1, limits: { maxInputLength: 30 } });
    const fuzzyLane = new Badwords({ dictionary: ['goblok', { word: 'bangsat', fuzzy: steps }] });
    assert.throws(() => fuzzyLane.flag('y'.repeat(31)), FuzzyLimitError);
    assert.throws(() => new Badwords({ dictionary: ['goblok', { word: 'z'.repeat(40), evasion: boundedEvasion({ separators: { characters: ['.'], maxGap: 1, maxTotal: 2 }, limits: { maxDictionaryLength: 10 } }) }] }),
        (error) => error instanceof EvasionLimitError && error.limit === 'dictionaryLength');
    assert.throws(() => checker.flag(5), TypeError);
    assert.throws(() => checker.censor('x', 5), TypeError);
    assert.throws(() => checker.censor('goblok', () => 5), TypeError);
    assert.throws(() => checker.analyze('x', { replacement: 5 }), TypeError);
    assert.throws(() => checker.find('x', { onMaxMatches: 'no' }), TypeError);
    assert.throws(() => checker.find('x', { ignoreRanges: [{ index: 3, end: 1 }] }), RangeError);
});

test('scoped exceptions apply to every lane', () => {
    const checker = new Badwords({ dictionary: ['goblok', { word: 'tai', mode: 'substring' }, { word: 'kontol', evasion: evade }], allowPhrases: ['tai chi', 'pantai indah', 'k.o.n.t.o.l'] });
    assert.equal(checker.flag('main tai chi'), false);
    assert.equal(checker.flag('pantai indah'), false);
    assert.equal(checker.flag('pantai kotor'), true);
    assert.equal(checker.flag('k.o.n.t.o.l'), false);
    assert.equal(checker.flag('k.o.n.t.o.l goblok'), true);
    assert.equal(checker.censor('tai chi tai goblok'), 'tai chi *** ***');
    assert.deepEqual(checker.find('goblok tai', { ignoreRanges: [{ index: 0, end: 6 }] }).map((m) => m.word), ['tai']);
    assert.equal(checker.censor('goblok tai', '#', { ignoreRanges: [{ index: 7, end: 10 }] }), '# tai');
    assert.deepEqual(checker.analyze('tai chi goblok pantai indah').badwords, ['goblok']);
});

test('instanceof and the CommonJS build', () => {
    const checker = new Badwords({ dictionary: [{ word: 'tai', mode: 'substring' }, 'goblok'] });
    assert.ok(checker instanceof Badwords);
    assert.equal(Badwords, CjsBadwords, 'ESM and CJS share one class');
    assert.equal(Badwords.name, 'Badwords');
    const cjs = new CjsBadwords({ dictionary: [{ word: 'tai', mode: 'substring' }, 'goblok'] });
    assert.deepEqual(cjs.find('Pantai goblok'), checker.find('Pantai goblok'));
    assert.deepEqual(Object.keys(checker), []);
    assert.deepEqual(Object.getOwnPropertyNames(Badwords.prototype).sort(),
        ['addWords', 'analyze', 'badwords', 'censor', 'constructor', 'dict', 'entries', 'filter', 'find', 'flag', 'removeWords']);
});

test('entry objects are read once and never retained', () => {
    const entry = { word: 'tai', mode: 'substring' };
    const checker = new Badwords({ dictionary: ['goblok', entry] });
    entry.mode = 'word';
    entry.word = 'x';
    assert.deepEqual(checker.entries, [{ word: 'goblok' }, { word: 'tai', mode: 'substring' }]);
    assert.equal(checker.flag('Pantai'), true);
    const frozen = Object.freeze({ word: 'tai', mode: 'substring' });
    assert.equal(new Badwords({ dictionary: [frozen] }).flag('pantai'), true);
    let reads = 0;
    const getter = { get word() { reads++; return 'tai'; }, mode: 'substring' };
    new Badwords({ dictionary: [getter] });
    assert.equal(reads, 1);
    const polluted = Object.create(null);
    Object.assign(polluted, { word: 'tai', mode: 'substring' });
    assert.equal(new Badwords({ dictionary: [polluted] }).flag('pantai'), true);
    assert.equal({}.mode, undefined);
});

test('evasion and fuzzy lanes keep source spans across multiple grapheme and emoji neighbours', () => {
    const checker = new Badwords({ dictionary: [{ word: 'goblok', evasion: evade }, { word: 'tai', mode: 'substring' }, { word: 'kontol', fuzzy: lev }] });
    const input = '😀g.o.b.l.o.k😀 pantai kontoll é';
    const found = checker.find(input);
    assert.deepEqual(found.map((m) => [m.word, m.match]), [['goblok', 'g.o.b.l.o.k'], ['tai', 'tai'], ['kontol', 'kontoll']]);
    for (const m of found) assert.equal(input.slice(m.index, m.end), m.match);
    assert.equal(checker.censor(input, '*'), '😀*😀 pan* *   é'.replace('*   é', '* é'));
});

test('the default checker and string-only options behave as before', () => {
    const checker = new Badwords({ evasion: evade, fuzzy: osa, dictionary: [...dictionary] });
    const single = new Badwords({ evasion: evade, fuzzy: osa, dictionary: dictionary.map((word) => ({ word })) });
    assert.deepEqual(single.entries, checker.entries);
    for (const input of ['dasar g.o.b.l.o.k', 'Pantai Santai', 'k0ntol anjing']) {
        assert.deepEqual(single.find(input), checker.find(input));
        assert.equal(single.censor(input), checker.censor(input));
    }
});

test('a cluster bridged by another lane lists each contributing word once, as a single matcher does', () => {
    const lanes = new Badwords({ dictionary: [{ word: 'asu', mode: 'substring' }, { word: 'uas', mode: 'substring', ignoreRepeatedLetters: true }] });
    const single = new Badwords({ dictionary: ['asu', 'uas'], mode: 'substring' });
    const clusters = (checker) => { const seen = []; checker.censor('asuasu', (context) => (seen.push([context.index, context.end, context.words]), '#')); return seen; };
    assert.deepEqual(clusters(lanes), [[0, 6, ['asu', 'uas']]]);
    assert.deepEqual(clusters(lanes), clusters(single));
    assert.equal(lanes.analyze('asuasu', { replacement: (context) => context.words.join('+') }).censored, 'asu+uas');
});

test('a sparse dictionary with entry objects fails validation, not destructuring', () => {
    // eslint-disable-next-line no-sparse-arrays
    assert.throws(() => new Badwords({ dictionary: [, 'asu', { word: 'tai', mode: 'substring' }] }), { name: 'TypeError', message: 'dictionary entries must be strings or entry objects' });
    const checker = new Badwords({ dictionary: ['asu'] });
    // eslint-disable-next-line no-sparse-arrays
    assert.throws(() => checker.addWords([{ word: 'tai', mode: 'substring' }, , 'babi']), { name: 'TypeError', message: 'dictionary entries must be strings or entry objects' });
    assert.deepEqual(checker.dict, ['asu']);
});

test('merged lanes keep the single-matcher order and boundaries', () => {
    // Same start: dictionary order breaks the tie, not the end offset.
    assert.deepEqual(new Badwords({ dictionary: ['taik', { word: 'tai', mode: 'substring' }] }).find('taik').map((m) => [m.word, m.index, m.end]),
        [['taik', 0, 4], ['tai', 0, 3]]);
    // Adjacent clusters from different lanes stay separate, as adjacent occurrences do in one matcher.
    const adjacent = new Badwords({ dictionary: [{ word: 'asu', mode: 'substring' }, { word: 'tai', mode: 'substring', ignoreRepeatedLetters: true }] });
    const seen = [];
    assert.equal(adjacent.censor('asutai', (context) => (seen.push([context.index, context.end, context.words]), '#')), '##');
    assert.deepEqual(seen, [[0, 3, ['asu']], [3, 6, ['tai']]]);
    assert.equal(adjacent.censor('asutai', '*'), '**');
    // analyze() passes its own onMaxMatches to the callback's occurrences().
    const capped = new Badwords({ dictionary: ['asu', { word: 'tai', mode: 'substring' }], maxMatches: 1 });
    const report = capped.analyze('asu pantai asu', { onMaxMatches: 'truncate', replacement: (context) => String(context.occurrences().length) });
    assert.equal(report.censored, '1 pan0 0');
    assert.equal(report.truncated, true);
    // false switches a policy off only for an entry; the checker option still requires a policy.
    assert.throws(() => new Badwords({ evasion: false }), { name: 'TypeError', message: 'evasion must be created by boundedEvasion()' });
    assert.throws(() => new Badwords({ fuzzy: false }), { name: 'TypeError', message: 'fuzzy must be created by boundedFuzzy()' });
});
