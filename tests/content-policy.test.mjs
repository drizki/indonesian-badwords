import assert from 'node:assert/strict';
import { test } from 'node:test';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import * as presets from '../dist/esm/presets.js';
import { dictionary, contextualDictionary, expandedDictionary } from '../dist/esm/index.js';
import { metadata, categoryIds, profileIds, selectDictionary, reviewedDictionary, reviewedExpandedDictionary } from '../dist/esm/metadata.js';
import { loadCatalog, validateCatalog } from '../scripts/catalog-data.mjs';

const policyCategories = ['drugs', 'adult-content'];
const isPolicy = variant => variant.profiles.includes('content-policy') || variant.categories.some(id => policyCategories.includes(id));
const reviewed = ['reviewed-core', 'reviewed-contextual'];

test('registry declares the content-policy categories and profile after the existing ones', async () => {
    const { registry } = await loadCatalog();
    assert.deepEqual(categoryIds.slice(-2), policyCategories);
    assert.equal(categoryIds.length, 8);
    assert.deepEqual(profileIds, ['reviewed-core', 'reviewed-contextual', 'content-policy']);
    assert.match(registry.profiles[2].description, /not profanity/iu);
    assert.deepEqual(selectDictionary({ profiles: ['content-policy'], categories: ['drugs'] }), selectDictionary({ profiles: ['content-policy'] }).filter(word =>
        metadata.some(entry => entry.surface === word && entry.categories.includes('drugs'))));
});

test('validator accepts a content-policy variant and rejects each rule violation', async () => {
    const { data, registry } = await loadCatalog();
    const attempt = (categories, profiles, extra) => {
        const copy = structuredClone(data);
        Object.assign(copy.entries[0].variants[0], { categories, profiles, ...extra });
        return () => validateCatalog(copy, registry);
    };
    assert.doesNotThrow(attempt(['drugs'], ['content-policy']));
    assert.doesNotThrow(attempt(['adult-content'], ['content-policy']));
    assert.doesNotThrow(attempt(['drugs', 'adult-content'], ['content-policy']));
    assert.doesNotThrow(attempt(['drugs'], []));
    // Policy terms need no coarse register; reviewed ones do. Unverified register always means a null severity.
    const unverified = { registerEvidence: 'unverified', severity: null };
    assert.doesNotThrow(attempt(['drugs'], ['content-policy'], unverified));
    assert.throws(attempt(['insult'], ['reviewed-core'], unverified), /Unverified coarse register cannot enter/);
    assert.throws(attempt(['drugs'], ['content-policy'], { registerEvidence: 'unverified', severity: 2 }), /must retain unknown severity/);
    assert.throws(attempt(['drugs'], ['content-policy'], { attestation: 'unresolved' }), /Unresolved variants cannot enter/);
    assert.doesNotThrow(attempt(['insult'], ['reviewed-core']));
    assert.throws(attempt(['insult'], ['content-policy']), /content-policy variant has only/);
    assert.throws(attempt(['drugs', 'insult'], ['content-policy']), /content-policy variant has only/);
    assert.throws(attempt([], ['content-policy']), /content-policy variant has only/);
    assert.throws(attempt(['drugs'], ['reviewed-core']), /may be in no profile but content-policy/);
    assert.throws(attempt(['adult-content'], ['reviewed-contextual']), /may be in no profile but content-policy/);
    assert.throws(attempt(['drugs', 'insult'], ['reviewed-core']), /may be in no profile but content-policy/);
    assert.throws(attempt(['drugs'], ['content-policy', 'reviewed-core']), /at most one profile/);
    assert.throws(attempt(['insult'], ['reviewed-core', 'reviewed-contextual']), /at most one profile/);
});

test('no default, reviewed or preset list contains a content-policy surface', () => {
    const policy = new Set(metadata.filter(isPolicy).map(entry => entry.surface));
    const surfaces = { dictionary, contextualDictionary, expandedDictionary, reviewedDictionary, reviewedExpandedDictionary, default: selectDictionary() };
    for (const name of presets.presetNames) surfaces[`preset ${name}`] = presets.createChecker(name).entries.map(entry => entry.word);
    for (const [name, words] of Object.entries(surfaces)) for (const word of words) assert.ok(!policy.has(word), `${name}: ${word}`);
    assert.deepEqual(reviewedExpandedDictionary, selectDictionary({ profiles: reviewed }));
});

test('with synthetic content-policy words, only the explicit profile selects them', async () => {
    const synthetic = [
        { id: 'p1', senseId: 's1', surface: 'zzdrugword', categories: ['drugs'], severity: null, attestation: 'attested', registerEvidence: 'attested', abusiveRegionIds: [], profiles: ['content-policy'] },
        { id: 'p2', senseId: 's2', surface: 'zzadultword', categories: ['adult-content'], severity: 2, attestation: 'attested', registerEvidence: 'attested', abusiveRegionIds: [], profiles: ['content-policy'] },
        { id: 'p3', senseId: 's3', surface: 'zzcoreword', categories: ['insult'], severity: 3, attestation: 'attested', registerEvidence: 'attested', abusiveRegionIds: [], profiles: ['reviewed-core'] },
    ];
    const bundle = async (entry) => {
        const { outputFiles } = await build({ entryPoints: [fileURLToPath(new URL(entry, import.meta.url))], bundle: true, write: false,
            format: 'esm', platform: 'neutral', target: 'es2022', logLevel: 'silent',
            define: { __BADWORDS_METADATA__: JSON.stringify(synthetic), __BADWORDS_PRESET_PATTERNS__: '[]' } });
        return import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);
    };
    const api = await bundle('../src/dictionary/metadata.ts');
    assert.deepEqual(api.selectDictionary(), ['zzcoreword']);
    assert.deepEqual(api.reviewedDictionary, ['zzcoreword']);
    assert.deepEqual(api.reviewedExpandedDictionary, ['zzcoreword']);
    assert.deepEqual(api.selectDictionary({ profiles: api.profileIds }), ['zzdrugword', 'zzadultword', 'zzcoreword']);
    assert.deepEqual(api.selectDictionary({ profiles: ['content-policy'] }), ['zzdrugword', 'zzadultword']);
    assert.deepEqual(api.selectDictionary({ profiles: ['content-policy'], categories: ['drugs'] }), ['zzdrugword']);
    assert.deepEqual(api.selectDictionary({ profiles: reviewed, categories: ['drugs'] }), []);
    const result = api.classify([{ word: 'zzdrugword' }, { word: 'zzadultword' }]);
    assert.deepEqual(result.summary.categories, policyCategories);
    assert.deepEqual(api.entriesFor({ profiles: ['content-policy'] }, {}).map(entry => entry.word), ['zzdrugword', 'zzadultword']);
    // Presets select by explicit profile IDs, never by profileIds.
    const preset = await bundle('../src/presets/presets.ts');
    for (const name of preset.presetNames) {
        const words = preset.createChecker(name).entries.map(entry => entry.word);
        assert.ok(words.length > 0 && !words.some(word => word.startsWith('zz') && word !== 'zzcoreword'), name);
    }
});
