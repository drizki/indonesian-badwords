// Compiled by scripts/verify-package.mjs against the packed package: the 2.7.0 literal unions survive the 2.8.0 list removals.
import { Badwords, dictionary, contextualDictionary, expandedDictionary } from 'indonesian-badwords';
import type { ContextualDictionaryWord, DictionaryWord, ExpandedDictionaryWord } from 'indonesian-badwords';

export const removedDefault: readonly DictionaryWord[] = ['bodo', 'kemplu', 'gebleh', 'tolir', 'tiembokne'];
export const removedContextual: readonly ContextualDictionaryWord[] = ['cibrit', 'mukil', 'bengek', 'benges', 'buntal', 'cepu', 'cilaka', 'jambret', 'mewek', 'nggateli'];
export const removedExpanded: readonly ExpandedDictionaryWord[] = [...removedDefault, ...removedContextual];
export const single: DictionaryWord = 'bodo';
export const expandedSingle: ExpandedDictionaryWord = 'cibrit';
// The exported arrays still assign to the retained unions.
export const defaults: readonly DictionaryWord[] = dictionary;
export const contextual: readonly ContextualDictionaryWord[] = contextualDictionary;
export const expanded: readonly ExpandedDictionaryWord[] = expandedDictionary;
// The documented restore recipes compile.
export const restoredDefault = new Badwords({ dictionary: [...dictionary, 'bodo'] });
export const restoredExpanded = new Badwords({ dictionary: [...expandedDictionary, 'cibrit'] });
// @ts-expect-error a word that was never in a list is still rejected
export const unknown: DictionaryWord = 'notaword';
