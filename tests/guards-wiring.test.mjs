import assert from 'node:assert/strict';
import { test } from 'node:test';
import badwordsDefault, { Badwords, dictionary, defaultAllowPhrases } from '../dist/esm/index.js';
import * as root from '../dist/esm/index.js';
import { boundedEvasion } from '../dist/esm/evasion.js';
import { boundedFuzzy } from '../dist/esm/fuzzy.js';
import { bare } from './bare.mjs';

const phrases = [...defaultAllowPhrases];
const surfaces = ['tai', 'bodoh', 'coli', 'cibay', 'ewe', 'sontoloyo', 'idiot', 'goblok', 'anjing', 'kontol'];
const separators = [' ', '  ', ' ', '\n', '\r\n', '\t', '-', '. ', ', ', '', '​', ' ', '　'];
const fullwidth = text => text.replace(/[a-z]/g, char => String.fromCharCode(char.charCodeAt(0) + 0xfee0));
function random(seed) { let state = seed >>> 0; return () => { state = (state + 0x6d2b79f5) >>> 0; let t = Math.imul(state ^ (state >>> 15), 1 | state); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pick = (rng, list) => list[Math.floor(rng() * list.length)];
function piece(rng) {
    let text = rng() < 0.5 ? pick(rng, phrases) : pick(rng, surfaces);
    if (rng() < 0.2) text = text.replace(/ /, pick(rng, separators));
    if (rng() < 0.15) text = text.slice(0, 1) + '​' + text.slice(1);
    if (rng() < 0.3) text = text.toUpperCase();
    else if (rng() < 0.2) text = text.replace(/./, char => char.toUpperCase());
    if (rng() < 0.1) text = fullwidth(text);
    if (rng() < 0.1) text = text.slice(0, -1);
    if (rng() < 0.15) { const at = Math.floor(rng() * text.length); text = text.slice(0, at) + pick(rng, ['😀', '👍', '\u2139\ufe0f', '\u2122', '\u00e9', '\u212a']) + text.slice(at); }
    return text;
}
function input(rng) {
    let text = '';
    for (let count = 1 + Math.floor(rng() * 5); count--;) text += pick(rng, separators) + piece(rng) + pick(rng, ['', ' ', '!', '.', 'x']);
    if (rng() < 0.3) text = text.normalize('NFD');
    return text;
}
function ranges(rng, text) {
    if (rng() < 0.6) return undefined;
    const cuts = [0, ...[...new Intl.Segmenter().segment(text)].map(({ index, segment }) => index + segment.length)];
    const from = Math.floor(rng() * cuts.length);
    return [{ index: cuts[from], end: cuts[Math.min(cuts.length - 1, from + Math.floor(rng() * 8))] }];
}
const lanes = checker => { checker.addWords({ word: 'zzz', mode: 'substring' }); return checker; };
const configs = {
    default: [{}, a => a],
    none: [{ normalization: 'none' }, a => a],
    lanes: [{}, lanes],
    evasion: [{ evasion: boundedEvasion({ separators: { characters: [' ', '.', '-'], maxGap: 1, maxTotal: 4 } }) }, a => a],
    fuzzy: [{ fuzzy: boundedFuzzy() }, a => a],
    substring: [{ mode: 'substring' }, a => a],
};

for (const [name, [options, setup]] of Object.entries(configs)) {
    test(`the default checker equals one with the guards passed explicitly: ${name}`, () => {
        const gated = setup(new Badwords(options));
        const ungated = setup(new Badwords({ ...options, allowPhrases: defaultAllowPhrases }));
        const rng = random(0x5eed + name.length + 7919 * Number(process.env.BADWORDS_GUARD_SEED ?? 0));
        const count = name === 'fuzzy' || name === 'evasion' ? 150 : 400;
        let guarded = 0;
        for (let round = 0; round < count; round++) {
            const text = input(rng);
            const check = { ignoreRanges: ranges(rng, text) };
            const callback = ({ text: span, index, end, occurrences }) => `<${span}|${index}|${end}|${JSON.stringify(bare(occurrences()))}>`;
            for (const opts of [undefined, check]) {
                const label = JSON.stringify(text);
                assert.equal(gated.flag(text, opts), ungated.flag(text, opts), label);
                assert.deepEqual(gated.find(text, opts), ungated.find(text, opts), label);
                assert.deepEqual(gated.badwords(text, opts), ungated.badwords(text, opts), label);
                assert.equal(gated.censor(text, '*', opts), ungated.censor(text, '*', opts), label);
                assert.equal(gated.censor(text, callback, opts), ungated.censor(text, callback, opts), label);
                assert.equal(gated.filter(text, opts), ungated.filter(text, opts), label);
                assert.deepEqual(gated.analyze(text, opts), ungated.analyze(text, opts), label);
            }
            if (gated.flag(text) !== new Badwords({ ...options, allowPhrases: [] }).flag(text)) guarded++;
        }
        assert.ok(guarded > 5, `the generator must exercise guards (${guarded})`);
    });
}

test('the per-occurrence prefilter never hides a guarded occurrence: every UTF-16 code unit and every phrase surface', () => {
    const checker = new Badwords();
    const ungated = new Badwords({ allowPhrases: defaultAllowPhrases });
    for (let code = 0; code < 0x10000; code++) {
        const text = `tai${String.fromCharCode(code)}chi ${String.fromCharCode(code)}tai chi`;
        assert.equal(checker.flag(text), ungated.flag(text), code.toString(16));
    }
    for (const phrase of phrases) {
        const surface = phrase.match(/tai|bodoh|coli|cibay|ewe|sontoloyo|idiot/)[0];
        for (const text of [phrase, phrase.toUpperCase(), ` ${phrase}!`, phrase.replace(/ /g, '\n'), `x${phrase}`, `${phrase}x`]) {
            assert.deepEqual(checker.find(text), ungated.find(text), text);
        }
        assert.equal(checker.flag(phrase), false, phrase);
        assert.equal(checker.flag(`${phrase} ${surface}`), true, phrase);
    }
});

test('compatibility characters that normalize into a phrase still count as phrase text', () => {
    const checker = new Badwords();
    const ungated = new Badwords({ allowPhrases: defaultAllowPhrases });
    const compat = { i: ['\u2139', '\uff49', '\u2170'], t: ['\uff54'], c: ['\u217d', '\uff43'], a: ['\uff41', '\u00aa'], o: ['\uff4f'], l: ['\u217c'], e: ['\uff45', '\u212f'], s: ['\u017f'], d: ['\u217e'], b: ['\uff42'] };
    let exempt = 0;
    for (const phrase of phrases) for (let at = 0; at < phrase.length; at++) for (const variant of compat[phrase[at]] ?? []) {
        const text = `${phrase.slice(0, at)}${variant}${phrase.slice(at + 1)}`;
        assert.deepEqual(checker.find(text), ungated.find(text), JSON.stringify(text));
        if (!checker.flag(text)) exempt++;
    }
    assert.ok(exempt > 3, `compatibility spellings of phrases are exempt (${exempt})`);
});

test('the root exports defaultAllowPhrases and no other guard names', () => {
    assert.ok(Object.isFrozen(defaultAllowPhrases));
    assert.ok(defaultAllowPhrases.length > 0);
    assert.deepEqual(Object.keys(root).filter(name => /allow|guard/i.test(name)), ['defaultAllowPhrases']);
});

test('when guards apply', () => {
    const phrase = 'latihan tai chi';
    assert.equal(new Badwords().flag(phrase), false);
    assert.equal(badwordsDefault.flag(phrase), false);
    assert.equal(new Badwords({ dictionary }).flag(phrase), false);
    assert.equal(new Badwords({ allowPhrases: undefined }).flag(phrase), false);
    assert.equal(new Badwords({ allowPhrases: [] }).flag(phrase), true);
    assert.equal(new Badwords({ allowPhrases: [...defaultAllowPhrases, 'tai cuek'] }).flag('tai chi, tai cuek'), false);
    assert.equal(new Badwords({ allowPhrases: [...defaultAllowPhrases, 'tai cuek'] }).flag('tai cuek tai'), true);
    assert.equal(new Badwords({ allowPhrases: defaultAllowPhrases.filter(item => item !== 'tai chi') }).flag(phrase), true);
    assert.equal(new Badwords({ allowPhrases: defaultAllowPhrases.filter(item => item !== 'tai chi') }).flag('e. coli'), false);
    // Custom and copied lists never get guards implicitly; the explicit option restores them.
    assert.equal(new Badwords({ dictionary: ['tai'] }).flag(phrase), true);
    assert.equal(new Badwords({ dictionary: [...dictionary] }).flag(phrase), true);
    assert.equal(new Badwords({ dictionary: [...dictionary, 'bodo'] }).flag(phrase), true);
    assert.equal(new Badwords({ dictionary: [...dictionary, 'bodo'], allowPhrases: defaultAllowPhrases }).flag(phrase), false);
    assert.equal(new Badwords({ dictionary: ['tai', { word: 'x', mode: 'substring' }] }).flag(phrase), true);
    // Guards follow the construction-time options, so later word changes keep them.
    const checker = new Badwords();
    checker.addWords('bodo');
    assert.equal(checker.flag('tai chi'), false);
    assert.equal(checker.flag('tai chi bodo'), true);
});

test('guards are literal: obfuscated and re-spaced forms are not exempt (pinned)', () => {
    const checker = new Badwords();
    const explicit = new Badwords({ allowPhrases: defaultAllowPhrases });
    for (const text of ['t4i chi', 'tai  chi', 'tai-chi', 'tai\u200b chi tai', 'ｔａｉ ｃｈｉ tai', 'tai\nchi']) {
        assert.equal(checker.flag(text), true, text);
        assert.equal(explicit.flag(text), true, text);
    }
    assert.equal(checker.flag('Tai Chi'), false);
    assert.equal(checker.flag('TAI CHI'), false);
    assert.equal(checker.flag('ＴＡＩ ＣＨＩ'), false);
    const evasive = new Badwords({ evasion: boundedEvasion({ separators: { characters: [' ', '-', '.'], maxGap: 1, maxTotal: 4 } }) });
    assert.equal(evasive.flag('tai chi'), false);
    assert.equal(evasive.flag('g-o-b-l-o-k'), true);
});

test('a guard exempts an occurrence only inside the phrase: items (b) and (c)', () => {
    const checker = new Badwords();
    assert.deepEqual(checker.find('latihan tai chi'), []);
    assert.deepEqual(checker.find('E. Coli dan ESCHERICHIA COLI'), []);
    assert.deepEqual(bare(checker.find('tai chi dan tai')).map(({ word, index }) => [word, index]), [['tai', 12]]);
    assert.deepEqual(checker.badwords('tai chi dan tai'), ['tai']);
    assert.equal(checker.censor('tai chi, tai', '#'), 'tai chi, #');
    assert.equal(checker.filter('tai chi tai'), 'tai chi');
    assert.equal(checker.flag('bodoh amat'), false);
    assert.equal(checker.flag('bodoh amat, dasar bodoh'), true);
    assert.equal(checker.flag('bodoh'), true);
});

test('guards with ignoreRanges, occurrences(), analyze().censored and maxMatches', () => {
    const checker = new Badwords({ maxMatches: 2, onMaxMatches: 'truncate' });
    const text = 'tai chi tai goblok tai chi tai';
    assert.deepEqual(checker.find(text).map(({ index }) => index), [8, 12]);
    assert.equal(checker.find(text).truncated, true);
    const report = checker.analyze(text);
    assert.equal(report.censored, 'tai chi *** *** tai chi ***');
    assert.equal(report.truncated, true);
    assert.equal(report.locations.length, 2);
    const seen = [];
    assert.equal(checker.censor(text, ({ text: whole, index, end, occurrences }) => { seen.push([whole.slice(index, end), index, occurrences().length]); return '_'; }), 'tai chi _ _ tai chi _');
    assert.deepEqual(seen.map(item => item.slice(0, 2)), [['tai', 8], ['goblok', 12], ['tai', 27]]);
    assert.throws(() => new Badwords({ maxMatches: 1 }).find('tai tai chi tai'), RangeError);
    assert.equal(new Badwords({ maxMatches: 1 }).find('tai chi tai chi tai').length, 1);
    assert.equal(new Badwords({ maxMatches: 1 }).flag('tai chi tai chi'), false);
    const ranged = new Badwords();
    assert.equal(ranged.flag('tai chi tai', { ignoreRanges: [{ index: 8, end: 11 }] }), false);
    assert.equal(ranged.flag('tai chi goblok', { ignoreRanges: [{ index: 8, end: 14 }] }), false);
    assert.equal(ranged.flag('tai chi goblok', { ignoreRanges: [{ index: 0, end: 3 }] }), true);
});

test('guards apply to evasion and fuzzy matches and to entry lanes', () => {
    const evasion = new Badwords({ evasion: boundedEvasion({ separators: { characters: [' ', '-', '.'], maxGap: 1, maxTotal: 4 } }) });
    assert.equal(evasion.flag('tai chi'), false);
    assert.equal(evasion.flag('tai chi g-o-b-l-o-k'), true);
    assert.equal(new Badwords({ fuzzy: boundedFuzzy() }).flag('latihan tai chi'), false);
    const mixed = new Badwords();
    mixed.addWords({ word: 'zzz', mode: 'substring' });
    assert.equal(mixed.flag('tai chi'), false);
    assert.equal(mixed.flag('tai chi azzzb'), true);
    assert.equal(mixed.censor('tai chi tai azzzb', '#'), 'tai chi # a#b');
});

// The native paths keep the exemptions inside the compiled pattern (or skip the acceptance for words no phrase holds). A call with an
// ignored sacrificial suffix has a real acceptance function, so it takes the per-occurrence route; both must agree on the text itself.
const shapes = {
    default: {},
    none: { normalization: 'none' },
    nested: { dictionary: ['tai', 'coli', 'goblok', 'bodoh', 'amat', 'x tai', 'tai chi lu'], allowPhrases: ['tai chi', 'e. coli', 'x tai', 'bodoh amat', 'amat bodoh amat', 'a tai b'] },
    repeated: { dictionary: ['tai', 'chi', 'goblok'], allowPhrases: ['tai chi tai', 'chi'] },
    unicodePhrase: { dictionary: ['tai', 'goblok'], allowPhrases: ['café tai', 'tai chi'] },
    noneCase: { normalization: 'none', dictionary: ['tai', 'Tai', 'goblok'], allowPhrases: ['Tai chi', 'tai chi'] },
};
const words = ['tai', 'Tai', 'TAI', 'chi', 'coli', 'e.', 'x', 'a', 'b', 'amat', 'bodoh', 'tai chi', 'goblok', 'lu', 'café', 'cull ewe', 'kontol'];
for (const [name, options] of Object.entries(shapes)) {
    test(`native guard paths equal the per-occurrence acceptance: ${name}`, () => {
        const checker = new Badwords(options);
        const rng = random(0xc0ffee + name.length + 104729 * Number(process.env.BADWORDS_GUARD_SEED ?? 0));
        let guarded = 0;
        for (let round = 0; round < 400; round++) {
            let text = '';
            for (let count = 1 + Math.floor(rng() * 6); count--;) text += pick(rng, ['', ' ', ' ', '  ', ', ', '.', '-', '\n', '😀']) + pick(rng, words);
            const probe = `${text}\n#`;
            const check = { ignoreRanges: [{ index: text.length + 1, end: text.length + 2 }] };
            const label = JSON.stringify(text);
            const cut = value => value.slice(0, -2);
            assert.equal(checker.flag(text), checker.flag(probe, check), label);
            assert.deepEqual(checker.find(text), checker.find(probe, check), label);
            assert.deepEqual(checker.badwords(text), checker.badwords(probe, check), label);
            assert.equal(checker.censor(text, '*'), cut(checker.censor(probe, '*', check)), label);
            assert.equal(checker.censor(text, '$&'), cut(checker.censor(probe, '$&', check)), label);
            assert.deepEqual(checker.analyze(text).locations, checker.analyze(probe, check).locations, label);
            if (checker.flag(text) !== new Badwords({ ...options, allowPhrases: [] }).flag(text)) guarded++;
        }
        assert.ok(guarded > 3, `the generator must exercise the phrases (${guarded})`);
    });
}

test('only a guarded word is ever asked: a guarded word keeps its exemption beside unguarded matches', () => {
    const checker = new Badwords();
    assert.equal(checker.censor('goblok tai chi kontol'), '*** tai chi ***');
    assert.equal(checker.censor('goblok tai kontol tai chi'), '*** *** *** tai chi');
    assert.deepEqual(checker.find('Kontol TAI CHI').map(({ word }) => word), ['kontol']);
    assert.deepEqual(checker.find('tai chi, tai').map(({ word, index }) => [word, index]), [['tai', 9]]);
    assert.equal(checker.flag('goblok'), true);
    assert.equal(new Badwords().flag('tai chi'), false);
    // Warm checker: the compiled pattern route, then the token route on a fresh one.
    for (let round = 0; round < 3; round++) assert.equal(checker.flag('e. coli goblok'), true);
    assert.equal(new Badwords().flag('escherichia coli'), false);
});

test('entries copy the words, not the guards: a default checker rebuilt from them passes defaultAllowPhrases', () => {
    const checker = new Badwords();
    checker.addWords({ word: 'kontol', mode: 'substring' });
    assert.equal(new Badwords({ dictionary: checker.entries }).flag('latihan tai chi'), true);
    const rebuilt = new Badwords({ dictionary: checker.entries, allowPhrases: defaultAllowPhrases });
    for (const input of ['latihan tai chi', 'tai', 'kontolan', 'E. coli dan coli']) assert.deepEqual(rebuilt.find(input), checker.find(input), input);
});
