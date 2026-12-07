import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Badwords } from '../dist/esm/index.js';
import { boundedEvasion, latinLookalikes } from '../dist/esm/evasion.js';
import { boundedFuzzy } from '../dist/esm/fuzzy.js';

const separators = { characters: ['-', '.'], maxGap: 1, maxTotal: 8 };
const repetitions = { maxExtraPerLetter: 2, maxTotal: 6 };
const confusables = { mappings: latinLookalikes, maxTotal: 2 };
const via = (checker, text) => checker.find(text).filter(hit => hit.index === 0 && hit.end === text.length).map(hit => hit.via);

test('folds are reported as kind evasion, and only for policies that enable leetspeak', () => {
    const on = new Badwords({ dictionary: ['goblok'], evasion: boundedEvasion({ separators, repetitions, confusables, leetspeak: { maxTotal: 3 } }) });
    assert.deepEqual(via(on, 'g-0-b-l-0-k'), [{ kind: 'evasion', transforms: { separators: 5, repetitions: 0, confusables: 0, folds: 2 } }]);
    assert.deepEqual(via(on, 'g-o-b-l-0-k'), [{ kind: 'evasion', transforms: { separators: 5, repetitions: 0, confusables: 0, folds: 1 } }]);
    assert.deepEqual(via(on, 'g-o-b-l-o-k'), [{ kind: 'evasion', transforms: { separators: 5, repetitions: 0, confusables: 0, folds: 0 } }]);
    assert.deepEqual(via(on, 'g-0-0-b-l-0-k'), [{ kind: 'evasion', transforms: { separators: 6, repetitions: 1, confusables: 0, folds: 3 } }]);
    assert.deepEqual(via(on, 'gοblοk'), [{ kind: 'evasion', transforms: { separators: 0, repetitions: 0, confusables: 2, folds: 0 } }]);
    // Literal and normalizer-folded matches keep their 2.7.0 shapes, with no `folds` key.
    assert.deepEqual(via(on, 'goblok'), [{ kind: 'exact' }]);
    assert.deepEqual(via(on, 'GOBLOK'), [{ kind: 'normalized' }]);
    assert.deepEqual(via(on, 'g0bl0k'), [{ kind: 'leetspeak', folds: 2 }]);
    // The normalizer folded these digits before scanning: reported as the separator it skipped, zero scanner folds.
    assert.deepEqual(via(on, 'g0-bl0k'), [{ kind: 'evasion', transforms: { separators: 1, repetitions: 0, confusables: 0, folds: 0 } }]);
    const off = new Batch(['goblok'], { separators, repetitions, confusables });
    for (const text of ['g-o-b-l-o-k', 'gοblοk', 'g0-bl0k', 'goooblok', 'g-0-b-l-0-k'])
        for (const shape of via(off, text)) assert.equal('folds' in (shape.transforms ?? {}), false, text);
    assert.deepEqual(via(off, 'g-o-b-l-o-k'), [{ kind: 'evasion', transforms: { separators: 5, repetitions: 0, confusables: 0 } }]);
    assert.deepEqual(via(off, 'g-0-b-l-0-k'), []);
});
function Batch(dictionary, options) { return new Badwords({ dictionary, evasion: boundedEvasion(options) }); }

test('fuzzy composition records folds beside edits, and its own kind wins', () => {
    const checker = new Badwords({ dictionary: ['goblok'], evasion: boundedEvasion({ separators, leetspeak: { maxTotal: 3 } }), fuzzy: boundedFuzzy({ maxEdits: 1 }) });
    assert.deepEqual(via(checker, 'g-0-b-l-0-k'), [{ kind: 'evasion', transforms: { separators: 5, repetitions: 0, confusables: 0, folds: 2 } }]);
    assert.deepEqual(via(checker, 'g-0-b-l-0-kk'), [{ kind: 'fuzzy', edits: 1, model: 'levenshtein', transforms: { separators: 5, repetitions: 0, confusables: 0, folds: 2 } }]);
    const plain = new Badwords({ dictionary: ['goblok'], evasion: boundedEvasion({ separators }), fuzzy: boundedFuzzy({ maxEdits: 1 }) });
    assert.deepEqual(via(plain, 'g-o-b-l-o-kk'), [{ kind: 'fuzzy', edits: 1, model: 'levenshtein', transforms: { separators: 5, repetitions: 0, confusables: 0 } }]);
});
