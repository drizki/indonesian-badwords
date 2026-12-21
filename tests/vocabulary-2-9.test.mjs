import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Badwords, dictionary, contextualDictionary, expandedDictionary } from '../dist/esm/index.js';
import { catalog, catalogReview, getSource } from '../dist/esm/catalog.js';
import { metadata, getMetadata, selectDictionary, reviewedDictionary, reviewedExpandedDictionary, classify } from '../dist/esm/metadata.js';
import { createChecker, presetNames, describePreset } from '../dist/esm/presets.js';

const reviewed = { perek: 'reviewed-core', modar: 'reviewed-core', pekok: 'reviewed-contextual', ndhasmu: 'reviewed-contextual' };
const policy = { ganja: 'drugs', 'sabu-sabu': 'drugs', inex: 'drugs', sakaw: 'drugs', porno: 'adult-content', xnxx: 'adult-content' };
const decision = 'supervisor decision delegated by the maintainer (2026-12-21); not a native-speaker review';
const variantOf = (surface) => catalog.flatMap((entry) => entry.variants).find((variant) => variant.surface === surface);

test('the four reviewed words carry the documented fields', () => {
    const expected = {
        perek: { categories: ['insult', 'sexual-vulgarity'], severity: 3, regions: [] },
        modar: { categories: ['coarse-exclamation'], severity: 2, regions: ['javanese', 'sundanese'] },
        pekok: { categories: ['insult'], severity: 1, regions: ['javanese'] },
        ndhasmu: { categories: ['insult'], severity: 2, regions: ['javanese'] }
    };
    for (const [surface, profile] of Object.entries(reviewed)) {
        const [entry] = getMetadata(surface);
        assert.deepEqual(entry.profiles, [profile], surface);
        assert.deepEqual(entry.categories, expected[surface].categories, surface);
        assert.equal(entry.severity, expected[surface].severity, surface);
        assert.deepEqual(entry.abusiveRegionIds, expected[surface].regions, surface);
        assert.equal(entry.attestation, 'attested');
        assert.equal(entry.registerEvidence, 'attested');
    }
    assert.equal(getMetadata('ndhasmu')[0].senseId, getMetadata('ndasmu')[0].senseId, 'ndhasmu is a variant of the ndasmu sense');
});

test('selection: reviewed words by profile, region and severity', () => {
    assert.deepEqual(selectDictionary({ profiles: ['reviewed-core'] }).filter((word) => word in reviewed), ['perek', 'modar']);
    assert.ok(reviewedDictionary.includes('perek') && reviewedDictionary.includes('modar'));
    assert.ok(!reviewedDictionary.includes('pekok') && !reviewedDictionary.includes('ndhasmu'));
    assert.ok(reviewedExpandedDictionary.includes('pekok') && reviewedExpandedDictionary.includes('ndhasmu'));
    assert.deepEqual(selectDictionary({ profiles: ['reviewed-core'], regions: ['sundanese'] }).filter((word) => word === 'modar'), ['modar']);
    assert.deepEqual(selectDictionary({ profiles: ['reviewed-contextual'], regions: ['javanese'] }).filter((word) => ['pekok', 'ndhasmu', 'ndasmu'].includes(word)).sort(), ['ndhasmu', 'pekok']);
    assert.ok(!selectDictionary({ profiles: ['reviewed-core'], categories: ['sexual-vulgarity'], minSeverity: 3 }).includes('modar'));
    assert.ok(selectDictionary({ profiles: ['reviewed-core'], categories: ['sexual-vulgarity'], minSeverity: 3 }).includes('perek'));
});

test('the six policy words are content-policy only, with null severity and an unverified register', () => {
    assert.deepEqual(selectDictionary({ profiles: ['content-policy'] }), Object.keys(policy));
    assert.deepEqual(selectDictionary({ profiles: ['content-policy'], categories: ['drugs'] }), ['ganja', 'sabu-sabu', 'inex', 'sakaw']);
    assert.deepEqual(selectDictionary({ profiles: ['content-policy'], categories: ['adult-content'] }), ['porno', 'xnxx']);
    assert.deepEqual(selectDictionary({ profiles: ['content-policy'], minSeverity: 1 }), []);
    for (const [surface, category] of Object.entries(policy)) {
        const [entry] = getMetadata(surface);
        assert.deepEqual(entry.profiles, ['content-policy'], surface);
        assert.deepEqual(entry.categories, [category], surface);
        assert.equal(entry.severity, null, surface);
        assert.equal(entry.registerEvidence, 'unverified', surface);
        assert.equal(classify([{ word: surface, index: 0, end: surface.length }]).level, 'unrated', surface);
    }
    assert.equal(getMetadata('sabu').length, 0, 'bare sabu is not a surface');
    assert.ok(!metadata.some((entry) => entry.surface === 'sabu'));
});

test('sabu-sabu is one surface: it matches as written and "Sabu Raijua" does not match', () => {
    const checker = new Badwords({ dictionary: selectDictionary({ profiles: ['content-policy'] }) });
    assert.deepEqual(checker.badwords('Polisi menangkap pengedar sabu-sabu di Medan.'), ['sabu-sabu']);
    assert.deepEqual(checker.find('Sabu-Sabu').map((hit) => hit.word), ['sabu-sabu']);
    for (const text of ['Bupati Sabu Raijua meresmikan jembatan baru.', 'Suku Sabu tinggal di Pulau Sabu, Nusa Tenggara Timur.', 'sabu raijua', 'sabusabu']) {
        assert.deepEqual(checker.badwords(text), [], text);
    }
    assert.deepEqual(checker.badwords('Gejala sakaw muncul. Situs porno dan xnxx diblokir; ganja dan inex disita.').sort(), ['ganja', 'inex', 'porno', 'sakaw', 'xnxx']);
    assert.deepEqual(checker.badwords('sakau'), [], 'only the glossary spelling sakaw is listed');
});

test('the default checker and the root lists are unchanged', () => {
    assert.equal(dictionary.length, 222);
    assert.equal(contextualDictionary.length, 107);
    assert.equal(expandedDictionary.length, 329);
    const added = [...Object.keys(reviewed), ...Object.keys(policy)];
    for (const word of added) {
        for (const list of [dictionary, contextualDictionary, expandedDictionary]) assert.ok(!list.includes(word), word);
    }
    const checker = new Badwords();
    for (const text of ['Dasar perek!', 'Modar lu', 'Pekok kowe', 'Ndhasmu kuwi', 'sabu-sabu ganja inex sakaw porno xnxx']) assert.equal(checker.flag(text), false, text);
    assert.equal(checker.flag('dasar goblok'), true);
});

test('no policy word reaches a preset, and only the four reviewed words change the presets', () => {
    const policyWords = new Set(Object.keys(policy));
    const wordsOf = (name) => createChecker(name).dict;
    for (const name of presetNames) for (const word of wordsOf(name)) assert.ok(!policyWords.has(word), `${name}: ${word}`);
    // conservative and reviewed promise to be no broader than the default list, so they leave out reviewed-core words it lacks.
    for (const name of ['conservative', 'reviewed']) {
        assert.deepEqual(describePreset(name).dictionary.excluded, ['nggatheli', 'perek', 'modar']);
        for (const word of Object.keys(reviewed)) assert.ok(!wordsOf(name).includes(word), `${name}: ${word}`);
    }
    for (const name of ['expanded', 'chat', 'child-safe', 'strict']) {
        for (const word of Object.keys(reviewed)) assert.ok(wordsOf(name).includes(word), `${name}: ${word}`);
        assert.equal(wordsOf(name).length, 269, name);
    }
    assert.equal(createChecker('chat').flag('Pekok kowe, ngono wae ora ngerti!'), true);
    assert.equal(createChecker('reviewed').flag('Dasar perek!'), false);
});

test('every new variant records the delegated decision and no native-speaker review', () => {
    assert.equal(catalogReview.humanReviewed, false);
    assert.equal(catalogReview.nativeReviewed, false);
    for (const surface of [...Object.keys(reviewed), ...Object.keys(policy)]) {
        const variant = variantOf(surface);
        assert.ok(variant.notes.some((note) => note.includes(decision)), `${surface}: notes`);
        assert.ok(variant.severityRationale.includes(decision), `${surface}: severityRationale`);
        assert.ok(variant.presetReason.includes(decision), `${surface}: presetReason`);
        // The only mention of a review anywhere in the record is the exact delegated wording.
        assert.ok(!/native[- ]?(?:speaker )?review/iu.test(JSON.stringify(variant).replaceAll(decision, '')), `${surface}: claims a review`);
        assert.ok(variant.literalUseRisks.length > 0, `${surface}: literal-use risks`);
        assert.equal(variant.recommendation, null, surface);
        assert.equal(variant.recommendationStatus, null, surface);
        assert.ok(variant.evidence.every((claim) => claim.verification === 'read' && getSource(claim.sourceId).url === claim.url), surface);
    }
});

test('ndhasmu cites only what the article shows: example (30), coarse register, insult inferred', () => {
    const variant = variantOf('ndhasmu');
    for (const claim of [...variant.evidence, ...variant.abusiveRegions.flatMap((region) => region.evidence)]) {
        assert.equal(claim.locator, 'Printed p.254 (PDF p.6), example (30)');
        assert.doesNotMatch(claim.subjectSense, /taunt|insult/u);
    }
    assert.ok(variant.notes.some((note) => note.includes('insult category is inferred from ndasmu')));
});

test('evasive presets match the short new words as written, not inside ordinary number text', () => {
    for (const name of ['expanded', 'chat', 'child-safe', 'strict']) {
        const checker = createChecker(name);
        for (const text of ['Harga promo 25rb per 3K followers', 'Upah per 3k kata', '1k per 3k', 'Naik gaji per 3 k', 'Kotak P3K ok?', 'Tes P3K ok, tinggal tunggu',
            'Pasang mod ar dulu', 'Mod-AR', 'Pe kok mahal', 'per ek']) assert.deepEqual(checker.badwords(text), [], `${name}: ${text}`);
        for (const [text, word] of [['Dasar perek!', 'perek'], ['MODAR lu', 'modar'], ['Pekok kowe', 'pekok'], ['p3r3k', 'perek']]) assert.deepEqual(checker.badwords(text), [word], `${name}: ${text}`);
    }
});
