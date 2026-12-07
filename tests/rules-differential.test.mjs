import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';

// Differential harness against the 2.7.0 release. Seeded random inputs go through every public API (flag, find,
// analyze, string and callback censor, badwords, filter and the /censor strategies) for each configuration below.
//  - tests/fixtures/rules-golden.json holds one short digest per input, generated from the 2.7.0 package. CI compares
//    against it and needs no baseline.
//  - With BADWORDS_BASELINE=<unpacked 2.7.0 package directory containing dist/esm>, every case is also compared live
//    against that package, naming the API that differs.
//  - Regenerate (only from a 2.7.0 baseline): BADWORDS_BASELINE=<dir> BADWORDS_WRITE_GOLDEN=1 node tests/rules-differential.test.mjs
// tests/fixtures/rules-words.json freezes the 2.7.0 expanded dictionary, so inputs and the `expanded` and `custom`
// configurations stay exact when the default list changes. Only configurations marked `defaultList` may differ, and
// only for the cases declared in `allowedDifferences`: a package that changes the default list adds its own entries
// there ({ configName: { cases: [indexes], reason } }) and nothing else.
const removedFromDefault = ['bodo', 'kemplu', 'gebleh', 'tolir', 'tiembokne'];
const reason = 'the default list no longer holds bodo, kemplu, gebleh, tolir and tiembokne, and the built-in guard phrases exempt occurrences inside tai chi, e. coli and the other defaultAllowPhrases (2026-10-29 review, #56); the "default-list differences" tests prove nothing else changed and that every guard-only difference has a guard phrase in its input';
const allowedDifferences = {
    default: { cases: [1, 21, 31, 37, 45, 57, 66, 71, 82, 104, 115, 143, 144, 145, 159], reason },
    defaultSubstring: { cases: [0, 3, 6, 49, 55, 62, 63, 73, 75, 76, 77, 81, 88, 93, 94, 98, 115, 130, 135, 137, 141, 143, 145, 149, 150, 157], reason },
    defaultEvasion: { cases: [13, 14, 23, 34, 62, 64, 69, 73, 75, 101, 104, 117, 119, 122, 124, 133, 149, 153, 155, 157, 158], reason },
    defaultFuzzy: { cases: [30, 41, 52, 61, 72, 84, 85, 88, 119, 146, 150, 151, 158], reason }
};

const load = async (directory) => {
    const base = directory ? pathToFileURL(`${directory}/dist/esm/`).href : new URL('../dist/esm/', import.meta.url).href;
    return {
        ...await import(`${base}index.js`), ...await import(`${base}censor.js`), ...await import(`${base}evasion.js`), ...await import(`${base}fuzzy.js`)
    };
};
const baselineDirectory = process.env.BADWORDS_BASELINE;
const writing = process.env.BADWORDS_WRITE_GOLDEN === '1';
if (writing && !baselineDirectory) throw new Error('BADWORDS_WRITE_GOLDEN needs BADWORDS_BASELINE pointing at an unpacked 2.7.0 package');
const goldenFile = new URL('./fixtures/rules-golden.json', import.meta.url);
const frozen = JSON.parse(readFileSync(new URL('./fixtures/rules-words.json', import.meta.url), 'utf8'));
const current = await load(writing ? baselineDirectory : undefined);
const baseline = baselineDirectory && !writing ? await load(baselineDirectory) : undefined;

function random(seed) {
    return () => {
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
const custom = ['goblok', 'bangsat', 'kontol', 'anjing', 'asu', 'babi hutan', 'cebong', 'ngentot', 'idiot', 'bodoh', 'tai'];
const policies = (module) => ({
    evasion: () => module.boundedEvasion({ minLength: 3, separators: { characters: [' ', '.', '_', '-'], maxGap: 1, maxTotal: 8 },
        repetitions: { maxExtraPerLetter: 2, maxTotal: 8 }, confusables: { mappings: module.latinLookalikes, maxTotal: 2 } }),
    fuzzy: () => module.boundedFuzzy({ maxEdits: 1, model: 'osa' })
});
// `defaultList` configurations use the package's own default dictionary; every other one is pinned to frozen words.
const configs = (module) => {
    const make = policies(module);
    return {
        default: { defaultList: true, options: {} },
        defaultSubstring: { defaultList: true, options: { mode: 'substring' } },
        defaultEvasion: { defaultList: true, options: { evasion: make.evasion() } },
        defaultFuzzy: { defaultList: true, options: { fuzzy: make.fuzzy() } },
        expandedCopy: { options: { dictionary: [...frozen.expanded] } },
        custom: { options: { dictionary: custom } },
        substring: { options: { dictionary: custom, mode: 'substring' } },
        repeated: { options: { dictionary: custom, ignoreRepeatedLetters: true } },
        none: { options: { dictionary: custom, normalization: 'none' } },
        allowed: { options: { dictionary: custom, allowPhrases: ['anjing laut', 'asu kaya', 'tai chi'] } },
        evasion: { options: { dictionary: custom, evasion: make.evasion() } },
        fuzzy: { options: { dictionary: custom, fuzzy: make.fuzzy() } },
        combined: { options: { dictionary: custom, evasion: make.evasion(), fuzzy: module.boundedFuzzy(), allowPhrases: ['asu kaya'] } },
        maxThrow: { options: { dictionary: custom, maxMatches: 3 } },
        maxTruncate: { options: { dictionary: custom, maxMatches: 3, onMaxMatches: 'truncate' } }
    };
};

// The 2.7.0 default list is the first 227 words of the frozen expanded list.
const frozenDefault = frozen.expanded.slice(0, 227);
const words = [...frozen.expanded.slice(0, 80), ...custom];
const indonesian = ['kamu', 'sangat', 'baik', 'sekali', 'terima kasih', 'selamat pagi', 'apa kabar', 'jangan', 'dasar', 'pantai', 'santai', 'tai chi',
    'anjing laut', 'asu kaya', 'bodoh amat', 'main bola', 'rumah makan', 'kontolan', 'bukan', 'sama', 'itu', 'di sana'];
const separators = [' ', ' ', ' ', '.', '-', '_', ',', '\n', "'", '/', '. ', ' - '];
const leet = { a: ['4', '@'], e: ['3'], i: ['1', '!'], o: ['0'], s: ['5', '$'], l: ['1'], g: ['9'], t: ['7'] };
const extras = ['😀', '👍🏽', '🇮🇩', 'ｇｏｂｌｏｋ', 'ＡＳＵ', '！', '？', 'ｋｏｎｔｏｌ', 'é', 'о', 'İ', 'ǆ', '​', '‍', '­', '\u{feff}', '\ud83d', '\ude00',
    'a\ud83d', '\ude00b', 'g​o​b​lok'];
function build(next) {
    const pick = (list) => list[Math.floor(next() * list.length)];
    const pieces = [];
    for (let count = 1 + Math.floor(next() * 12); count > 0; count--) {
        const roll = next();
        let piece;
        if (roll < 0.26) piece = pick(words);
        else if (roll < 0.4) piece = pick(indonesian);
        else if (roll < 0.52) piece = [...pick(words)].map((letter) => next() < 0.5 && leet[letter] ? pick(leet[letter]) : letter).join('');
        else if (roll < 0.62) piece = [...pick(words)].map((letter) => letter.repeat(1 + Math.floor(next() * 3))).join('');
        else if (roll < 0.7) piece = [...pick(words)].join(pick(['.', '-', ' ', '_', '', '!']));
        else if (roll < 0.78) piece = pick(['a!', '!a', 'ab!', 'x!y ', 'g-o-', '! ', '!!', 'i!']).repeat(1 + Math.floor(next() * 40));
        else if (roll < 0.9) piece = pick(extras);
        else piece = pick(['', pick(words).toUpperCase(), pick(words)[0].toUpperCase() + pick(words).slice(1)]);
        pieces.push(piece, pick(separators));
        if (next() < 0.2) pieces.push(pick(extras));
    }
    return pieces.join('');
}
const total = 160;
function sample(name) {
    const next = random([...name].reduce((n, c) => Math.imul(n, 31) + c.charCodeAt(0) | 0, 91));
    return Array.from({ length: total }, (_, at) => {
        const input = build(next);
        const range = at % 5 === 0 && input.length > 4 ? { index: 1, end: Math.min(input.length, 4 + Math.floor(next() * 12)) } : undefined;
        return { input, range };
    });
}

const run = (operation) => {
    try { return JSON.stringify(operation()); } catch (error) { return `${error.name}: ${error.message}`; }
};
const withTruncated = (list) => ({ list, truncated: list.truncated });
function observations(module, checker, input, range) {
    const calls = range ? { ignoreRanges: [range] } : undefined;
    const tracing = (context) => ({ index: context.index, end: context.end, match: context.match, words: context.words, within: context.occurrences().map((hit) => [hit.word, hit.index, hit.end]) });
    let counter = 0;
    const steady = () => ((counter += 0.37) % 1);
    return {
        flag: run(() => checker.flag(input, calls)),
        find: run(() => withTruncated(checker.find(input, calls))),
        findTruncate: run(() => withTruncated(checker.find(input, { ...calls, onMaxMatches: 'truncate' }))),
        analyze: run(() => ({ ...checker.analyze(input, calls) })),
        analyzeTruncate: run(() => ({ ...checker.analyze(input, { ...calls, onMaxMatches: 'truncate' }) })),
        analyzeCallback: run(() => checker.analyze(input, { ...calls, replacement: (context) => `<${context.words.join('|')}>` })),
        badwords: run(() => checker.badwords(input, calls)),
        censor: run(() => checker.censor(input, '*', calls)),
        censorLiteral: run(() => checker.censor(input, "$&$'", calls)),
        censorCallback: run(() => { const seen = []; return [checker.censor(input, (context) => (seen.push(tracing(context)), `[${context.match.length}]`), calls), seen]; }),
        filter: run(() => checker.filter(input, calls)),
        filterLines: run(() => checker.filter(input, { ...calls, preserveLineBreaks: true })),
        mask: run(() => checker.censor(input, module.mask({ keepFirst: 1, keepLast: 1 }), calls)),
        grawlix: run(() => checker.censor(input, module.grawlix({ random: steady, keepFirst: 1 }), calls))
    };
}
const digest = (observed) => createHash('sha1').update(JSON.stringify(observed)).digest('hex').slice(0, 10);
function observeAll(module) {
    const detail = {};
    for (const [name, config] of Object.entries(configs(module))) {
        const checker = new module.Badwords(config.options);
        detail[name] = sample(name).map(({ input, range }) => observations(module, checker, input, range));
    }
    return detail;
}
const result = observeAll(current);
// Reference for the allowed differences: the same configuration over the 2.7.0 default list minus the removed words, with the built-in guards.
const reference = (() => {
    const detail = {};
    for (const [name, config] of Object.entries(configs(current))) if (config.defaultList) {
        const checker = new current.Badwords({ ...config.options, dictionary: frozenDefault.filter((word) => !removedFromDefault.includes(word)), allowPhrases: current.defaultAllowPhrases });
        detail[name] = sample(name).map(({ input, range }) => observations(current, checker, input, range));
    }
    return detail;
})();
// The same without guards: a difference from this reference exists only where the input holds a guard phrase.
const unguarded = (() => {
    const detail = {};
    for (const [name, config] of Object.entries(configs(current))) if (config.defaultList) {
        const checker = new current.Badwords({ ...config.options, dictionary: frozenDefault.filter((word) => !removedFromDefault.includes(word)) });
        detail[name] = sample(name).map(({ input, range }) => observations(current, checker, input, range));
    }
    return detail;
})();
const digests = Object.fromEntries(Object.entries(result).map(([name, cases]) => [name, cases.map(digest)]));

if (writing) {
    writeFileSync(goldenFile, `${JSON.stringify(digests)}\n`);
    console.log(`wrote ${Object.keys(digests).length} configurations x ${total} inputs`);
} else {
    const expected = JSON.parse(readFileSync(goldenFile, 'utf8'));
    const listed = configs(current);
    const allowed = (name, at) => Boolean(allowedDifferences[name]?.cases.includes(at));
    const live = baseline ? observeAll(baseline) : undefined;
    for (const name of Object.keys(listed)) {
        test(`results match the 2.7.0 digests: ${name}`, () => {
            if (allowedDifferences[name]) assert.ok(listed[name].defaultList && allowedDifferences[name].reason, `${name}: only default-list configurations may differ, with a reason`);
            assert.equal(digests[name].length, expected[name].length);
            const cases = sample(name);
            for (const [at, digestValue] of digests[name].entries()) {
                if (allowed(name, at)) continue;
                assert.equal(digestValue, expected[name][at], `${name} #${at} ${JSON.stringify(cases[at].input)}`);
            }
        });
        if (listed[name].defaultList) test(`default-list differences come only from the removed words: ${name}`, () => {
            const cases = sample(name);
            assert.equal(frozenDefault.length, 227);
            assert.ok(removedFromDefault.every((word) => frozenDefault.includes(word) && !current.dictionary.includes(word)));
            assert.deepEqual(frozenDefault.filter((word) => !current.dictionary.includes(word)).sort(), [...removedFromDefault].sort());
            for (const [at, observed] of result[name].entries()) assert.deepEqual(observed, reference[name][at], `${name} #${at} ${JSON.stringify(cases[at].input)}`);
            const holdsPhrase = (input) => { const text = input.normalize('NFKC').toLowerCase().replace(/[\u00ad\u200b-\u200d\ufeff]/g, ''); return current.defaultAllowPhrases.some((phrase) => text.includes(phrase)); };
            for (const [at, observed] of result[name].entries()) if (JSON.stringify(observed) !== JSON.stringify(unguarded[name][at])) assert.ok(holdsPhrase(cases[at].input), `${name} #${at} differs without a guard phrase in ${JSON.stringify(cases[at].input)}`);
            // Every case that differs from 2.7.0 must be listed, and every listed case must really differ.
            const differing = digests[name].flatMap((value, at) => (value === expected[name][at] ? [] : [at]));
            assert.deepEqual(differing, allowedDifferences[name]?.cases ?? []);
        });
        if (live) test(`results match the live 2.7.0 baseline: ${name}`, () => {
            const cases = sample(name);
            for (const [at, observed] of result[name].entries()) {
                if (allowed(name, at)) continue;
                for (const api of Object.keys(observed)) {
                    assert.equal(observed[api], live[name][at][api], `${name} #${at} ${api} ${JSON.stringify(cases[at].input)}`);
                }
            }
        });
    }
}

test('the harness exercises matches, errors and every API', () => {
    const observed = Object.values(result).flat();
    for (const api of Object.keys(observed[0])) assert.ok(observed.some((item) => item[api] !== observed[0][api]), api);
    const found = Object.entries(result).map(([name, cases]) => [name, cases.filter((item) => item.flag === 'true').length]);
    for (const [name, count] of found) assert.ok(count > 3 && count < total, `${name} should flag some but not all inputs: ${count}`);
    assert.ok(observed.some((item) => /^RangeError/.test(item.find)), 'maxMatches throw case');
    assert.ok(result.maxTruncate.some((item) => item.find.includes('"truncated":true')), 'maxMatches truncate case');
});
