import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import defaultChecker, { Badwords, dictionary, expandedDictionary } from '../dist/esm/index.js';
import * as presets from '../dist/esm/presets.js';
import { EvasionLimitError } from '../dist/esm/evasion.js';
import { FuzzyLimitError } from '../dist/esm/fuzzy.js';
import { classify, reviewedDictionary, reviewedExpandedDictionary } from '../dist/esm/metadata.js';
import { catalog } from '../dist/esm/catalog.js';
import { defaultAllowPhrases } from '../dist/cjs/dictionary/guards.js';

const { createChecker, presetNames, describePreset, commonFalsePositives } = presets;
const require = createRequire(import.meta.url);
const cjsPresets = require('../dist/cjs/presets.js');
const { Badwords: CjsBadwords } = require('../dist/cjs/index.js');
const names = ['conservative', 'reviewed', 'expanded', 'chat', 'child-safe', 'strict'];
const evasive = ['chat', 'child-safe', 'strict'];
const fuzzy = ['strict'];
const gated = ['child-safe', 'strict'];
const substringed = ['child-safe', 'strict'];
const unguarded = (name) => {
    const { allowPhrases, ...options } = describePreset(name).options;
    return new Badwords(options);
};
const collapse = (text) => text.replace(/\s+/gu, ' ').trim();

test('the six names, their order and the type of every export', () => {
    assert.deepEqual([...presetNames], names);
    assert.ok(Object.isFrozen(presetNames));
    assert.ok(Object.isFrozen(commonFalsePositives));
    assert.deepEqual(Object.keys(presets).sort(), ['commonFalsePositives', 'createChecker', 'describePreset', 'presetNames']);
    for (const name of names) assert.ok(createChecker(name) instanceof Badwords);
});

test('commonFalsePositives is the guard list of the default checker, one source', () => {
    assert.deepEqual([...commonFalsePositives], [...defaultAllowPhrases]);
    assert.ok(commonFalsePositives.length >= 8);
    if ('defaultAllowPhrases' in cjsRoot()) assert.equal(commonFalsePositives, cjsRoot().defaultAllowPhrases);
    assert.equal(commonFalsePositives, cjsPresets.commonFalsePositives);
    for (const name of names) assert.equal(describePreset(name).allowPhrases, commonFalsePositives);
    assert.throws(() => commonFalsePositives.push('x'), TypeError);
});
function cjsRoot() { return require('../dist/cjs/index.js'); }

test('ESM and CommonJS share one implementation and one Badwords class', () => {
    assert.equal(createChecker, cjsPresets.createChecker);
    assert.equal(describePreset('chat'), cjsPresets.describePreset('chat'));
    assert.ok(cjsPresets.createChecker('strict') instanceof Badwords);
    assert.ok(createChecker('strict') instanceof CjsBadwords);
    assert.equal(Badwords, CjsBadwords);
});

test('unknown names and options are TypeErrors', () => {
    for (const name of ['Chat', 'loose', '', 'constructor', '__proto__', 'toString', ' chat', 'chat ', undefined, null, 1, {}, ['chat'], Symbol('chat')]) {
        assert.throws(() => createChecker(name), TypeError, String(typeof name));
        assert.throws(() => describePreset(name), TypeError, String(typeof name));
    }
    for (const options of [{ dictionary: [] }, { mode: 'word' }, { evasion: undefined }, { allowPhrases: [] }, { maxMatches: 1, extra: true },
        { normalization: 'none' }, { ignoreRepeatedLetters: true }, { [Symbol('x')]: 1 }, null, [], 'chat', 5, () => ({}), new Map(), new (class { })()]) {
        assert.throws(() => createChecker('chat', options), TypeError, JSON.stringify(options));
    }
    assert.throws(() => createChecker('chat', { maxMatches: 0 }), TypeError);
    assert.throws(() => createChecker('chat', { maxMatches: 1.5 }), TypeError);
    assert.throws(() => createChecker('chat', { onMaxMatches: 'ignore' }), TypeError);
    assert.doesNotThrow(() => createChecker('chat', {}));
    assert.doesNotThrow(() => createChecker('chat', undefined));
    assert.doesNotThrow(() => createChecker('chat', { maxMatches: Infinity }));
    assert.doesNotThrow(() => createChecker('chat', Object.create(null)));
});

test('every call returns an isolated checker with fresh options', () => {
    for (const name of names) {
        const a = createChecker(name);
        const b = createChecker(name);
        assert.notEqual(a, b);
        const before = b.dict.length;
        a.addWords('qqzzvvx');
        a.addWords({ word: 'qqzzvvy', mode: 'substring' });
        a.removeWords(['goblok', 'kontol']);
        assert.equal(a.flag('dasar qqzzvvx'), true);
        assert.equal(b.flag('dasar qqzzvvx'), false);
        assert.equal(b.flag('dasar qqzzvvy'), false);
        assert.equal(b.flag('dasar goblok'), true);
        assert.equal(a.flag('dasar goblok'), false);
        assert.equal(b.dict.length, before);
        const later = createChecker(name);
        assert.equal(later.flag('dasar qqzzvvx'), false);
        assert.equal(later.flag('dasar goblok'), true);
        assert.deepEqual(later.dict, b.dict);
        assert.equal(describePreset(name).entries.length, before);
        assert.equal(describePreset(name).dictionary.words, before);
    }
    // The root default instance and the named exports are untouched.
    assert.equal(defaultChecker.flag('dasar qqzzvvx'), false);
    assert.equal(defaultChecker.flag('dasar goblok'), true);
    assert.equal(dictionary.includes('qqzzvvx'), false);
});

test('mutating a snapshot, a result or the option objects cannot change another checker', () => {
    const a = createChecker('child-safe');
    const b = createChecker('child-safe');
    a.dict.push('qqzzvvx');
    a.dict.length = 0;
    assert.equal(b.flag('dasar goblok'), true);
    assert.equal(a.flag('dasar goblok'), true);
    assert.throws(() => { a.entries.push({ word: 'x' }); }, TypeError);
    const found = a.find('dasar goblok');
    found[0].word = 'x';
    assert.equal(a.find('dasar goblok')[0].word, 'goblok');
    const options = { maxMatches: 1, onMaxMatches: 'truncate' };
    const limited = createChecker('chat', options);
    options.maxMatches = 100;
    assert.equal(limited.find('goblok goblok goblok').length, 1);
    assert.equal(createChecker('chat').find('goblok goblok goblok').length, 3);
    // Options are read when the checker is built.
    const limits = { maxMatches: 2 };
    const two = createChecker('reviewed', limits);
    limits.maxMatches = 1;
    assert.throws(() => two.find('goblok goblok goblok'), RangeError);
    assert.equal(two.find('goblok goblok').length, 2);
});

test('describePreset is frozen all the way down and always the same object', () => {
    for (const name of names) {
        const description = describePreset(name);
        assert.equal(description, describePreset(name));
        assert.equal(description.name, name);
        assert.ok(description.summary.length > 20);
        const seen = new Set();
        (function freeze(value, path) {
            if (value === null || typeof value !== 'object' || seen.has(value)) return;
            seen.add(value);
            // Compiled policies are opaque objects of the optional modules; everything else is plain data.
            if (path.endsWith('.evasion') && description.options.evasion === value) return;
            if (path.endsWith('.fuzzy') && description.options.fuzzy === value) return;
            assert.ok(Object.isFrozen(value), `${name}${path} must be frozen`);
            for (const [key, item] of Object.entries(value)) freeze(item, `${path}.${key}`);
        })(description, '');
        assert.throws(() => { description.name = 'x'; }, TypeError);
        assert.throws(() => { description.options.maxMatches = 1; }, TypeError);
        assert.throws(() => { description.entries.push('x'); }, TypeError);
        assert.throws(() => { description.dictionary.excluded.push('x'); }, TypeError);
        assert.throws(() => { description.dictionary.selection.minSeverity = 1; }, TypeError);
        assert.equal(description.mode, 'word');
        assert.equal(description.normalization, 'standard');
        assert.equal(description.maxMatches, 10_000);
        assert.equal(description.onMaxMatches, 'throw');
        assert.equal(description.evasion === null, !evasive.includes(name));
        assert.equal(description.fuzzy === null, !fuzzy.includes(name));
        assert.equal(Boolean(description.options.evasion), evasive.includes(name));
        assert.equal(Boolean(description.options.fuzzy), fuzzy.includes(name));
        assert.equal(description.classifyGate === null, !gated.includes(name));
    }
});

test('the frozen options rebuild an identical checker, and tuning by entry list works', () => {
    const text = 'Dasar g-o-b-l-o-k, kontol! bajingen kamucukimaixx tai chi';
    for (const name of names) {
        const description = describePreset(name);
        const rebuilt = new Badwords({ ...description.options });
        const direct = createChecker(name);
        assert.deepEqual(rebuilt.find(text), direct.find(text));
        assert.deepEqual(rebuilt.entries, direct.entries);
        assert.deepEqual(new Badwords({ ...description.options, dictionary: [...description.entries, 'qqzzvvx'] }).find('qqzzvvx'),
            [{ word: 'qqzzvvx', index: 0, end: 7, match: 'qqzzvvx', via: { kind: 'exact' } }]);
        assert.deepEqual(direct.dict, rebuilt.dict);
        assert.equal(direct.dict.length, description.dictionary.words);
    }
});

test('dictionary selection per policy, and why a preset is no broader than the default where that is promised', () => {
    const defaults = new Set(dictionary);
    const wordsOf = (name) => createChecker(name).dict;
    const reviewed = new Set(wordsOf('reviewed'));
    for (const name of ['conservative', 'reviewed']) {
        for (const word of wordsOf(name)) assert.ok(defaults.has(word), `${name}: ${word} is not in the default list`);
        assert.deepEqual(describePreset(name).dictionary.excluded, ['nggatheli', 'perek', 'modar']);
        assert.equal(describePreset(name).evasion, null);
        assert.equal(describePreset(name).fuzzy, null);
    }
    assert.deepEqual(wordsOf('reviewed'), reviewedDictionary.filter((word) => !['nggatheli', 'perek', 'modar'].includes(word)));
    for (const word of wordsOf('conservative')) assert.ok(reviewed.has(word));
    const severity = new Map(catalog.flatMap((entry) => entry.variants).map((variant) => [variant.surface, variant.severity]));
    for (const word of wordsOf('conservative')) assert.ok(severity.get(word) >= 2, `conservative: ${word} has no severity of 2 or more`);
    for (const word of wordsOf('reviewed')) if (!new Set(wordsOf('conservative')).has(word)) assert.ok(!(severity.get(word) >= 2), `reviewed-only: ${word}`);
    for (const name of ['expanded', 'chat', 'child-safe', 'strict']) assert.deepEqual(wordsOf(name), [...reviewedExpandedDictionary], name);
    assert.ok(expandedDictionary.length > 0);
    // Words matched inside longer text are severity-4 words with no recorded literal use.
    for (const name of ['conservative', 'reviewed', 'expanded', 'chat']) assert.deepEqual(describePreset(name).dictionary.substringWords, []);
    const substring = describePreset('child-safe').dictionary.substringWords;
    assert.deepEqual(substring, ['cuki mai', 'cukimai', 'cukima', 'cukimay']);
    assert.deepEqual(describePreset('strict').dictionary.substringWords, substring);
    for (const word of substring) {
        const variants = catalog.flatMap((entry) => entry.variants).filter((variant) => variant.surface === word);
        assert.ok(variants.length > 0);
        for (const variant of variants) { assert.equal(variant.severity, 4, word); assert.deepEqual(variant.literalUseRisks, [], word); }
    }
    const rated4 = new Set(catalog.flatMap((entry) => entry.variants).filter((variant) => variant.severity === 4 && variant.profiles.length).map((variant) => variant.surface));
    assert.deepEqual([...rated4].sort(), [...substring].sort(), 'every severity-4 word is a substring word');
});

test('per-entry rules: evasion: false for three short words, substring in child-safe and strict, fuzzy: false below seven letters in strict', () => {
    for (const name of names) {
        const description = describePreset(name);
        const rules = description.entries.filter((entry) => typeof entry !== 'string');
        const literal = evasive.includes(name) ? ['perek', 'modar', 'pekok'] : [];
        assert.deepEqual([...description.dictionary.evasionOffWords].sort(), [...literal].sort(), name);
        if (!substringed.includes(name)) {
            assert.deepEqual(rules.map((entry) => ({ ...entry })).sort((a, b) => a.word.localeCompare(b.word)), [...literal].sort().map((word) => ({ word, evasion: false })), name);
            assert.equal(description.dictionary.fuzzyOffBelow, null);
            continue;
        }
        const strict = fuzzy.includes(name);
        assert.equal(description.dictionary.fuzzyOffBelow, strict ? 7 : null);
        for (const entry of description.entries) {
            const word = typeof entry === 'string' ? entry : entry.word;
            const substring = description.dictionary.substringWords.includes(word);
            if (literal.includes(word)) assert.deepEqual({ ...entry }, strict ? { word, evasion: false, fuzzy: false } : { word, evasion: false });
            else if (substring) assert.deepEqual({ ...entry }, strict ? { word, mode: 'substring', fuzzy: false } : { word, mode: 'substring' });
            else if (strict && [...word].length < 7) assert.deepEqual({ ...entry }, { word, fuzzy: false }, word);
            else assert.equal(typeof entry, 'string', word);
        }
        const checker = createChecker(name);
        assert.deepEqual(checker.entries.filter(({ word }) => word === 'goblok'), [strict ? { word: 'goblok', fuzzy: false } : { word: 'goblok' }]);
        assert.deepEqual(checker.entries.filter(({ word }) => word === 'bajingan'), [{ word: 'bajingan' }]);
    }
});

test('golden examples per policy', () => {
    const cases = {
        conservative: [
            ['Dasar goblok kamu', 'Dasar *** kamu', ['goblok']],
            ['Dasar g-o-b-l-o-k kamu', 'Dasar g-o-b-l-o-k kamu', []],
            ['Dasar bajingen kamu', 'Dasar bajingen kamu', []],
            ['Sayang, tai chi pagi ini', 'Sayang, tai chi pagi ini', []],
            ['dasar sinting', 'dasar sinting', []]
        ],
        reviewed: [
            ['Dasar goblok kamu', 'Dasar *** kamu', ['goblok']],
            ['Dasar bajingan kamu', 'Dasar *** kamu', ['bajingan']],
            ['Dasar sinting kamu', 'Dasar sinting kamu', []],
            ['Dasar g-o-b-l-o-k kamu', 'Dasar g-o-b-l-o-k kamu', []],
            ['Dasar goooblok', 'Dasar goooblok', []],
            ['Belajar tai chi dan e. coli', 'Belajar tai chi dan e. coli', []],
            ['Dasar tai', 'Dasar ***', ['tai']]
        ],
        expanded: [
            ['Dasar anjing kamu', 'Dasar *** kamu', ['anjing']],
            ['Dasar goblok kamu', 'Dasar *** kamu', ['goblok']],
            ['Dasar g-o-b-l-o-k kamu', 'Dasar g-o-b-l-o-k kamu', []],
            ['Cull ewe dan idiot savant', 'Cull ewe dan idiot savant', []]
        ],
        chat: [
            ['Dasar g-o-b-l-o-k kamu', 'Dasar *** kamu', ['goblok', 'goblo']],
            ['Dasar goooblok kamu', 'Dasar *** kamu', ['goblok']],
            ['Dasar g.o.b.l.o.k kamu', 'Dasar *** kamu', ['goblok', 'goblo']],
            ['Dasar gοblοk kamu', 'Dasar *** kamu', ['goblok']],
            ['Dasar bajingen kamu', 'Dasar bajingen kamu', []],
            ['Dasar g-0-b-l-0-k kamu', 'Dasar g-0-b-l-0-k kamu', []]
        ],
        'child-safe': [
            ['Dasar bajingen kamu', 'Dasar bajingen kamu', []],
            ['Dasar goblox kamu', 'Dasar goblox kamu', []],
            ['Dasar kamucukimaixx', 'Dasar kamu***xx', ['cukima', 'cukimai']],
            ['Dasar g-0-b-l-0-k kamu', 'Dasar g-0-b-l-0-k kamu', []],
            ['Apa kabar? Pesanan sudah sampai.', 'Apa kabar? Pesanan sudah sampai.', []]
        ],
        strict: [
            ['Dasar g-0-b-l-0-k kamu', 'Dasar *** kamu', ['goblok', 'goblo']],
            ['Dasar g-o-b-l-0-k kamu', 'Dasar *** kamu', ['goblok', 'goblo']],
            ['Dasar bajingen kamu', 'Dasar *** kamu', ['bajingan']],
            ['Harga 3.000 dan kode 12-34-56', 'Harga 3.000 dan kode 12-34-56', []],
            ['Apa kabar? Pesanan sudah sampai.', 'Apa kabar? Pesanan sudah sampai.', []]
        ]
    };
    for (const name of names) {
        const checker = createChecker(name);
        for (const [text, censored, words] of cases[name]) {
            assert.equal(checker.censor(text), censored, `${name}: ${text}`);
            assert.deepEqual(checker.badwords(text).sort(), [...words].sort(), `${name}: ${text}`);
            assert.equal(checker.flag(text), words.length > 0, `${name}: ${text}`);
        }
    }
});

// ---- per-preset consistency suite ----
const sample = 'Dasar goblok kamu! Lalu kontol, g-o-b-l-o-k, bajingen dan goblok lagi. Aman: tai chi, e. coli, cull ewe.';
function spansOf(found) {
    const spans = [];
    for (const { index, end } of [...found].sort((a, b) => a.index - b.index || a.end - b.end)) {
        const last = spans.at(-1);
        if (last && index < last.end) last.end = Math.max(last.end, end);
        else spans.push({ index, end });
    }
    return spans;
}
function replaceSpans(text, spans, replacement) {
    let output = '', position = 0;
    for (const { index, end } of spans) { output += text.slice(position, index) + replacement; position = end; }
    return output + text.slice(position);
}

for (const name of names) {
    test(`${name}: find, censor, analyze, flag, badwords and filter agree`, () => {
        const checker = createChecker(name);
        for (const text of [sample, 'goblok', '', 'Apa kabar?', 'kontolgoblok', 'goblok\nkontol\n\ngoblok', `${'halo '.repeat(50)}kontol${' halo'.repeat(50)}`]) {
            const found = checker.find(text);
            const report = checker.analyze(text);
            assert.equal(checker.flag(text), found.length > 0, text);
            assert.deepEqual(report.locations, found, text);
            assert.equal(report.occurrenceCount, found.length, text);
            assert.equal(report.text, text);
            const censored = replaceSpans(text, spansOf(found), '***');
            assert.equal(checker.censor(text), censored, text);
            assert.equal(report.censored, censored, text);
            assert.deepEqual(report.badwords, checker.badwords(text), text);
            assert.deepEqual(checker.badwords(text), checker.dict.filter((word) => found.some((location) => location.word === word)), text);
            assert.equal(report.count, report.badwords.length);
            assert.equal(checker.filter(text), collapse(replaceSpans(text, spansOf(found), '')), text);
            for (const location of found) {
                assert.equal(text.slice(location.index, location.end), location.match);
                assert.ok(location.via.kind);
            }
            for (let index = 1; index < found.length; index++) assert.ok(found[index - 1].index <= found[index].index);
        }
    });

    test(`${name}: ignoreRanges exempt whole matches`, () => {
        const checker = createChecker(name);
        const text = 'goblok dan kontol';
        assert.equal(checker.find(text).length >= 2, true);
        const ignored = { ignoreRanges: [{ index: 0, end: 6 }] };
        const kept = checker.find(text, ignored).map(({ word }) => word);
        assert.ok(kept.includes('kontol') && !kept.includes('goblok'));
        assert.equal(checker.censor(text, '***', ignored), 'goblok dan ***');
        assert.deepEqual(checker.analyze(text, ignored).locations, checker.find(text, ignored));
        assert.equal(checker.flag(text, ignored), true);
        assert.equal(checker.flag('goblok', { ignoreRanges: [{ index: 2, end: 3 }] }), false);
        assert.equal(checker.flag('goblok', { ignoreRanges: [{ index: 6, end: 6 }] }), true);
        assert.equal(checker.flag('goblok goblok', { ignoreRanges: [{ index: 0, end: 6 }] }), true);
        assert.equal(checker.filter(text, ignored), 'goblok dan');
        assert.throws(() => checker.find(text, { ignoreRanges: [{ index: 3, end: 1 }] }), RangeError);
    });

    test(`${name}: guards are honored and the allow phrases are scoped to their own occurrence`, () => {
        const checker = createChecker(name);
        const bare = unguarded(name);
        const phrases = [...commonFalsePositives];
        let exercised = 0;
        for (const phrase of phrases) {
            if (bare.flag(phrase)) {
                exercised++;
                assert.equal(checker.flag(phrase), false, `${name}: ${phrase}`);
                assert.deepEqual(checker.find(phrase), [], phrase);
                assert.equal(checker.censor(`x ${phrase} y`), `x ${phrase} y`);
                assert.equal(checker.flag(`${phrase.toUpperCase()}`), false, 'case is folded like the dictionary');
            }
        }
        assert.ok(exercised >= (['expanded', 'chat'].includes(name) ? 3 : 1), `${name}: only ${exercised} guard phrases reach this dictionary`);
        // A guarded word outside its phrase is still matched, and only its own occurrence is exempt.
        assert.equal(checker.flag('tai chi dan tai'), bare.flag('tai'));
        assert.equal(checker.flag('e. coli'), false);
        const kept = checker.find('tai chi, kontol').map(({ word }) => word);
        assert.ok(kept.includes('kontol') && !kept.includes('tai') && !kept.includes('chi'));
    });

    test(`${name}: maxMatches throws by default and truncates on request`, () => {
        const text = 'goblok kontol goblok kontol goblok';
        const total = createChecker(name).find(text).length;
        assert.ok(total >= 5);
        const throwing = createChecker(name, { maxMatches: 3 });
        assert.throws(() => throwing.find(text), RangeError);
        assert.throws(() => throwing.analyze(text), RangeError);
        const truncating = createChecker(name, { maxMatches: 3, onMaxMatches: 'truncate' });
        const found = truncating.find(text);
        assert.equal(found.length, 3);
        assert.equal(found.truncated, true);
        assert.deepEqual(found.map(({ index }) => index), createChecker(name).find(text).slice(0, 3).map(({ index }) => index));
        const report = truncating.analyze(text);
        assert.equal(report.truncated, true);
        assert.equal(report.locations.length, 3);
        assert.equal(report.censored, createChecker(name).censor(text), 'censored always covers every match');
        assert.equal(truncating.flag(text), true);
        assert.equal(createChecker(name, { maxMatches: Infinity }).find(text).length, total);
        assert.equal(createChecker(name).find(text).truncated, undefined);
    });

    test(`${name}: oversized input is a typed budget error where a bounded policy applies`, () => {
        const huge = 'a '.repeat(500_001);
        const checker = createChecker(name);
        if (!evasive.includes(name)) {
            assert.equal(checker.flag(huge), false);
            return;
        }
        for (const call of [(text) => checker.flag(text), (text) => checker.find(text), (text) => checker.censor(text), (text) => checker.analyze(text)]) {
            assert.throws(() => call(huge), (error) => (error instanceof EvasionLimitError || error instanceof FuzzyLimitError) && error.limit === 'input' && error.maximum === 1_000_000 && error.used > 1_000_000);
        }
        assert.equal(checker.flag('a '.repeat(100)), false);
        if (name === 'chat') assert.throws(() => checker.flag(huge), EvasionLimitError);
    });

    test(`${name}: via reports only what the word's own rule allows`, () => {
        const checker = createChecker(name);
        const text = 'goblok kontol g-o-b-l-o-k goooblok gοblοk bajingen goblox kamucukimaixx cukimaj g-0-b-l-0-k konthol anjrit';
        const found = checker.find(text);
        assert.ok(found.length > 0);
        const substringWords = new Set(describePreset(name).dictionary.substringWords);
        for (const { word, match, via } of found) {
            if (via.kind === 'fuzzy') {
                assert.ok(fuzzy.includes(name), `${name}: ${word} fuzzy`);
                assert.ok([...word].length >= 7, `${name}: fuzzy needs 7 letters, ${word}`);
                assert.ok(!substringWords.has(word), `${name}: ${word} has fuzzy off`);
                assert.equal(via.edits, 1);
                assert.equal(via.model, 'osa');
            } else if (via.kind === 'evasion') {
                assert.ok(evasive.includes(name), `${name}: ${word} evasion`);
                assert.ok(via.transforms.separators + via.transforms.repetitions + via.transforms.confusables + (via.transforms.folds ?? 0) > 0, match);
                if (name !== 'strict') assert.ok(!(via.transforms.folds > 0), `${name}: folds are strict only`);
            } else assert.equal(via.kind, 'exact', `${name}: ${match}`);
        }
        const kinds = new Set(found.map(({ via }) => via.kind));
        assert.equal(kinds.has('fuzzy'), fuzzy.includes(name));
        assert.equal(kinds.has('evasion'), evasive.includes(name));
        assert.equal(found.some(({ via }) => via.kind === 'evasion' && via.transforms.folds > 0), name === 'strict');
        // Short words and substring-rule words never use fuzzy, in any policy.
        assert.ok(!checker.find('goblox').length);
        assert.ok(!checker.find('cukimaj').some(({ word }) => word === 'cukimai'), 'a substring-rule word is not fuzzy matched');
        for (const word of substringWords) assert.ok(!found.some((location) => location.word === word && location.via.kind === 'fuzzy'));
    });
}

test('regional and dense text: every policy keeps source spans exact', () => {
    const text = `Dasar ${'goblok '.repeat(20)}ＧＯＢＬＯＫ kon​tol 😀 g-o-b-l-o-k`;
    for (const name of names) {
        const checker = createChecker(name);
        for (const location of checker.find(text)) assert.equal(text.slice(location.index, location.end), location.match);
        const censored = checker.censor(text);
        assert.ok(!/goblok/iu.test(censored.normalize('NFKC')));
        assert.equal(censored.includes('😀'), true);
    }
});

test('child-safe and strict: classify() gates at mild and above and never read unrated or unclassified as clean', () => {
    const gate = (checker, text) => {
        const result = classify(checker.analyze(text));
        if (['mild', 'moderate', 'strong', 'extreme'].includes(result.level)) return 'block';
        if (result.level === 'unrated' || result.summary.unrated + result.summary.unclassified > 0) return 'review';
        return 'allow';
    };
    for (const name of gated) {
        const checker = createChecker(name);
        assert.match(describePreset(name).classifyGate, /mild/);
        assert.match(describePreset(name).classifyGate, /unrated/);
        assert.match(describePreset(name).classifyGate, /unclassified/);
        assert.equal(gate(checker, 'Apa kabar? Pesanan sudah sampai.'), 'allow');
        assert.equal(gate(checker, 'dasar goblok'), 'block');
        // gebleg is in the catalog without a severity: unrated, never clean.
        checker.addWords('gebleg');
        const unrated = classify(checker.analyze('dasar gebleg'));
        assert.equal(unrated.level, 'unrated');
        assert.equal(unrated.score, null);
        assert.equal(gate(checker, 'dasar gebleg'), 'review');
        // A custom word has no catalog entry: unclassified, never clean.
        checker.addWords('qqzzvvx');
        const custom = classify(checker.analyze('dasar qqzzvvx'));
        assert.equal(custom.summary.unclassified, 1);
        assert.equal(gate(checker, 'dasar qqzzvvx'), 'review');
        assert.equal(gate(checker, 'dasar qqzzvvx goblok'), 'block');
        // The lowest severity is already gated: nothing matched may pass as 'none'.
        for (const word of checker.dict) {
            const found = checker.find(`dasar ${word}`);
            if (!found.length) continue;
            const level = classify(checker.analyze(`dasar ${word}`)).level;
            assert.notEqual(level, 'none', `${name}: ${word}`);
        }
    }
});

test('presets stay independent of each other and of the default checker', () => {
    const results = names.map((name) => createChecker(name).censor('Dasar anjing, sinting, goblok!'));
    assert.deepEqual(results, names.map((name) => createChecker(name).censor('Dasar anjing, sinting, goblok!')));
    assert.equal(defaultChecker.censor('Dasar goblok!'), 'Dasar ***!');
    assert.equal(createChecker('conservative').censor('Dasar anjing!'), 'Dasar anjing!');
    assert.equal(createChecker('expanded').censor('Dasar anjing!'), 'Dasar ***!');
});

test('the resolved lists are computed once: each call shares the same frozen entries and builds a new checker', () => {
    for (const name of names) {
        const options = describePreset(name).options;
        const one = createChecker(name);
        const two = createChecker(name);
        assert.equal(options.dictionary, describePreset(name).entries);
        assert.ok(Object.isFrozen(options.dictionary));
        assert.notEqual(one.dict, two.dict);
        assert.deepEqual(one.entries, two.entries);
        assert.ok(Object.isFrozen(one.entries));
    }
});
