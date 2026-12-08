import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { Badwords, dictionary, contextualDictionary, expandedDictionary, defaultAllowPhrases } from '../dist/esm/index.js';
import { catalog } from '../dist/esm/catalog.js';
import { metadata, reviewedDictionary, reviewedExpandedDictionary } from '../dist/esm/metadata.js';
import { loadCatalog, validateCatalog } from '../scripts/catalog-data.mjs';

// The maintainer's native-speaker review of 2026-10-29, as listed in #56.
const decided = {
    guard: ['cibay', 'coli', 'ewe', 'pecun', 'pelakor', 'sontoloyo', 'bodoh', 'idiot', 'koplok', 'pepek', 'heunceut', 'balegug', 'bedegong', 'tai'],
    removeDefault: ['bodo', 'kemplu', 'gebleh', 'tolir', 'tiembokne'],
    removeExpanded: ['cibrit', 'mukil', 'bengek', 'benges', 'buntal', 'cepu', 'cilaka', 'jambret', 'mewek', 'nggateli'],
    keep: ['gebleg', 'cibai', 'ewean', 'bispak', 'sinting', 'nyepong', 'sepong', 'bujug', 'buset', 'ngehe', 'araranjay', 'goblik', 'ngentu', 'ngentd', 'kontil', 'cukimak', 'wancok', 'dyancok', 'colai', 'colay']
};
// Reviewed by nobody: recommendations in the notes marked as drafts. Their list membership must not change.
const drafts = { guard: ['toket', 'henceut', 'hencet', 'sange'], remove: ['jembret', 'kacrut', 'ublag'] };
const variants = catalog.flatMap(entry => entry.variants);
const bySurface = new Map(variants.map(variant => [variant.surface, variant]));
const whole = (phrase, surface) => new RegExp(`(?<![\\p{L}\\p{N}\\p{M}])${surface.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}\\p{M}])`, 'u').test(phrase);

test('every guard phrase contains its surface as a whole word, and is a literal lowercase phrase with read evidence', () => {
    const guarded = variants.filter(variant => variant.guards.length);
    assert.ok(guarded.length > 0);
    for (const variant of guarded) {
        assert.equal(variant.recommendation, 'guard', variant.surface);
        assert.equal(variant.recommendationStatus, 'decided', variant.surface);
        assert.ok(decided.guard.includes(variant.surface), variant.surface);
        assert.deepEqual(variant.guardEvidence.map(item => item.guard), variant.guards, variant.surface);
        for (const phrase of variant.guards) {
            assert.ok(whole(phrase, variant.surface), `${phrase} must contain ${variant.surface} as a whole word`);
            assert.equal(phrase, phrase.normalize('NFKC').toLowerCase().trim(), phrase);
            assert.ok(!phrase.includes('  '), phrase);
            const { claims } = variant.guardEvidence.find(item => item.guard === phrase);
            assert.ok(claims.some(claim => claim.verification === 'read' && claim.usageScope === 'literal-use'
                && claim.subjectForms.some(form => form.toLowerCase().includes(phrase))), `${phrase} needs a read literal-use claim naming it`);
        }
    }
    for (const variant of variants) if (!variant.guards.length) assert.deepEqual(variant.guardEvidence, [], variant.surface);
});

test('only decided guard variants may carry guards, and the validator enforces the guard rules', async () => {
    const { data, registry } = await loadCatalog();
    const find = (copy, surface) => copy.entries.flatMap(entry => entry.variants).find(variant => variant.surface === surface);
    const reject = (change, message) => {
        const copy = structuredClone(data);
        change(copy);
        assert.throws(() => validateCatalog(copy, registry), message);
    };
    reject(copy => { const v = find(copy, 'tai'); v.guards = ['tai chi', 'taichi']; }, /whole word/);
    reject(copy => { const v = find(copy, 'tai'); v.guards = ['tai chi']; v.guardEvidence = []; }, /evidence record/);
    reject(copy => { const v = find(copy, 'tai'); v.guards = ['Tai Chi']; v.guardEvidence = [{ guard: 'Tai Chi', claims: v.guardEvidence[0]?.claims ?? [] }]; }, /lowercase/);
    reject(copy => { const v = find(copy, 'gebleg'); v.guards = ['gebleg goreng']; v.guardEvidence = [{ guard: 'gebleg goreng', claims: find(copy, 'tai').guardEvidence[0].claims }]; }, /decided guard/);
    reject(copy => { const v = find(copy, 'toket'); v.guards = ['toket x']; v.guardEvidence = [{ guard: 'toket x', claims: find(copy, 'tai').guardEvidence[0].claims }]; }, /decided guard/);
    reject(copy => { const v = find(copy, 'tai'); v.guardEvidence[0].claims[0].verification = 'inherited-reference'; }, /needs a read literal-use claim/);
    reject(copy => { const v = find(copy, 'tai'); v.guardEvidence[0].claims[0].subjectForms = ['unrelated']; }, /needs a read literal-use claim whose subject form/);
    reject(copy => { find(copy, 'nggateli').profiles = ['reviewed-contextual']; }, /removed variant is in no preset/);
    reject(copy => { const v = find(copy, 'toket'); v.recommendationReview = 'native-speaker review (2026-10-29)'; }, /draft/);
    reject(copy => { const v = find(copy, 'tai'); v.recommendationReview = 'someone said so'; }, /names its review/);
    reject(copy => { const v = find(copy, 'anjing'); v.recommendationStatus = 'decided'; }, /unreviewed/);
});

test('removed terms leave the default and expanded lists but stay in the catalog with no profile', () => {
    for (const term of [...decided.removeDefault, ...decided.removeExpanded]) {
        assert.ok(!dictionary.includes(term), term);
        assert.ok(!contextualDictionary.includes(term), term);
        assert.ok(!expandedDictionary.includes(term), term);
        assert.ok(!reviewedDictionary.includes(term) && !reviewedExpandedDictionary.includes(term), term);
        const variant = bySurface.get(term);
        assert.ok(variant, `${term} stays in the catalog`);
        assert.deepEqual([variant.recommendation, variant.recommendationStatus], ['remove', 'decided'], term);
        assert.deepEqual(variant.profiles, [], term);
        assert.match(variant.presetReason, /^Not in a preset since 2\.8\.0/, term);
        assert.ok(variant.notes.some(note => note.includes('native-speaker review (2026-10-29)') && /Applied in 2\.8\.0: removed from/.test(note)), term);
        assert.deepEqual(metadata.find(entry => entry.surface === term).profiles, [], term);
        assert.equal(new Badwords().flag(`Pesan: ${term}!`), false, term);
        assert.equal(new Badwords({ dictionary: expandedDictionary }).flag(`Pesan: ${term}!`), false, term);
    }
    assert.equal(decided.removeDefault.length + decided.removeExpanded.length, 15);
    const restored = new Badwords({ dictionary: [...dictionary, 'bodo'] });
    assert.equal(restored.flag('Dasar bodo'), true);
    assert.equal(new Badwords({ dictionary: [...expandedDictionary, 'cibrit'] }).flag('cibrit'), true);
    assert.deepEqual([dictionary.length, contextualDictionary.length, expandedDictionary.length], [222, 107, 329]);
});

test('removals touch exactly the decided lists: nothing else left the 2.7.0 lists, and drafts changed nothing', () => {
    const frozen = JSON.parse(readFileSync(new URL('./fixtures/rules-words.json', import.meta.url), 'utf8')).expanded;
    const removed = new Set([...decided.removeDefault, ...decided.removeExpanded]);
    assert.deepEqual(frozen.filter(word => !expandedDictionary.includes(word)).sort(), [...removed].sort());
    assert.deepEqual(expandedDictionary.filter(word => !frozen.includes(word)), []);
    assert.deepEqual(frozen.slice(0, 227).filter(word => !dictionary.includes(word)).sort(), [...decided.removeDefault].sort());
    for (const term of [...drafts.guard, ...drafts.remove]) {
        const variant = bySurface.get(term);
        assert.deepEqual([variant.recommendationStatus, variant.recommendationReview, variant.guards], ['draft', null, []], term);
        assert.ok(variant.notes.some(note => note.includes('draft recommendation') && note.includes('Draft only, not applied')), term);
        assert.ok(dictionary.includes(term), `${term} keeps its list membership`);
    }
    assert.deepEqual(drafts.guard.map(term => bySurface.get(term).recommendation), ['guard', 'guard', 'guard', 'guard']);
    assert.deepEqual(drafts.remove.map(term => bySurface.get(term).recommendation), ['remove', 'remove', 'remove']);
});

test('the structured recommendation field carries exactly the maintainer decisions', () => {
    const picked = (recommendation, status = 'decided') => variants.filter(variant => variant.recommendation === recommendation && variant.recommendationStatus === status).map(variant => variant.surface).sort();
    assert.deepEqual(picked('guard'), [...decided.guard].sort());
    assert.deepEqual(picked('remove'), [...decided.removeDefault, ...decided.removeExpanded].sort());
    assert.deepEqual(picked('keep'), [...decided.keep].sort());
    for (const variant of variants.filter(item => item.recommendationStatus === 'decided')) assert.equal(variant.recommendationReview, 'native-speaker review (2026-10-29)', variant.surface);
    assert.equal(variants.filter(variant => variant.recommendation !== null && variant.recommendationStatus === 'draft').length, 18);
    for (const variant of variants.filter(item => item.recommendation === null)) assert.deepEqual([variant.recommendationStatus, variant.recommendationReview], [null, null]);
});

test('KEEP terms are still matched by the default checker', () => {
    const checker = new Badwords();
    for (const term of decided.keep) {
        assert.ok(dictionary.includes(term), `${term} stays in the default list`);
        for (const text of [term, `Dasar ${term.toUpperCase()}!`]) assert.equal(checker.flag(text), true, text);
        assert.deepEqual(checker.badwords(`Dasar ${term}!`), [term], term);
    }
});

test('defaultAllowPhrases is the frozen, sorted, deduplicated union of the catalog guards', () => {
    const union = [...new Set(variants.flatMap(variant => variant.guards))].sort();
    assert.deepEqual([...defaultAllowPhrases], union);
    assert.ok(Object.isFrozen(defaultAllowPhrases));
    assert.equal(new Set(defaultAllowPhrases).size, defaultAllowPhrases.length);
    assert.ok(defaultAllowPhrases.length > 0);
    for (const phrase of defaultAllowPhrases) assert.ok(variants.some(variant => variant.guards.includes(phrase) && whole(phrase, variant.surface)), phrase);
    // Wired into the default checker (tests/guards-wiring.test.mjs): inside a phrase the surface is not flagged, outside it still is.
    for (const phrase of defaultAllowPhrases) assert.equal(new Badwords().flag(phrase), false, phrase);
    assert.equal(new Badwords().flag('latihan tai chi'), false);
    assert.equal(new Badwords().flag('latihan tai chi, dasar tai'), true);
});

test('guarded surfaces are in the default or contextual list', () => {
    for (const variant of variants.filter(item => item.guards.length)) assert.ok(dictionary.includes(variant.surface) || contextualDictionary.includes(variant.surface), variant.surface);
});

test('the type-retention fixture names every removed term and is compiled by verify-package', () => {
    const fixture = readFileSync(new URL('./fixtures/type-retention.ts', import.meta.url), 'utf8');
    for (const term of [...decided.removeDefault, ...decided.removeExpanded]) assert.ok(fixture.includes(`'${term}'`), term);
    assert.match(fixture, /const single: DictionaryWord = 'bodo'/);
    assert.match(fixture, /const expandedSingle: ExpandedDictionaryWord = 'cibrit'/);
    assert.match(readFileSync(new URL('../scripts/verify-package.mjs', import.meta.url), 'utf8'), /tests\/fixtures\/type-retention\.ts/);
});

test('guardStatus separates phrase guards, decided guards with no verified phrase, and everything else', () => {
    const none = ['pecun', 'pelakor', 'koplok', 'pepek', 'heunceut', 'balegug', 'bedegong'];
    for (const variant of variants) {
        const guarded = variant.recommendation === 'guard' && variant.recommendationStatus === 'decided';
        assert.equal(variant.guardStatus, !guarded ? null : variant.guards.length ? 'phrases' : 'none-verified', variant.surface);
        assert.equal(variant.guardReview, variant.guards.length ? 'supervisor decision delegated by the maintainer (2026-12-07)' : null, variant.surface);
        assert.ok(!/native-speaker review \(2026-12-07\)/u.test(JSON.stringify(variant)), variant.surface);
    }
    for (const surface of none) assert.deepEqual([bySurface.get(surface).guards, bySurface.get(surface).guardStatus], [[], 'none-verified'], surface);
    for (const surface of ['tai', 'bodoh', 'coli', 'cibay', 'ewe', 'sontoloyo', 'idiot']) assert.equal(bySurface.get(surface).guardStatus, 'phrases', surface);
    assert.deepEqual(bySurface.get('bodoh').guards, ['bodoh amat']);
    assert.deepEqual(defaultAllowPhrases, ['bala-bala dan cibay', 'bodoh amat', 'cull ewe', 'e. coli', 'escherichia coli', 'idiot savant', 'tai chi', 'tari sontoloyo']);
});

test('the validator rejects inconsistent guard status and review records', async () => {
    const { data: base, registry } = await loadCatalog();
    const copy = () => structuredClone(base);
    const find = (data, surface) => data.entries.flatMap(entry => entry.variants).find(variant => variant.surface === surface);
    const bad = (mutate, pattern) => { const data = copy(); mutate(data); assert.throws(() => validateCatalog(data, registry), pattern); };
    bad(data => { find(data, 'pecun').guardStatus = null; }, /guardStatus/);
    bad(data => { find(data, 'tai').guardStatus = 'none-verified'; }, /guardStatus/);
    bad(data => { find(data, 'tai').guardReview = 'native-speaker review (2026-12-07)'; }, /decision record/);
    bad(data => { find(data, 'pecun').guardReview = 'supervisor decision delegated by the maintainer (2026-12-07)'; }, /review record/);
});
