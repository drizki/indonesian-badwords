import type { FuzzyCompiler } from './fuzzy/types.ts';
import type { EvasionCompiler } from './evasion/types.ts';
import type { NativePatterns } from './core/pattern.ts';
import { collapseWhitespace, maxMatchesMode } from './core/pipeline.ts';
import { Engine } from './core/engine.ts';

declare const __BADWORDS_PRESET_PATTERNS__: NativePatterns | undefined;
const presetPatterns = typeof __BADWORDS_PRESET_PATTERNS__ === 'undefined' ? undefined : __BADWORDS_PRESET_PATTERNS__;

export { dictionary, contextualDictionary, expandedDictionary } from './dictionary/presets.ts';
export type { DictionaryWord, ContextualDictionaryWord, ExpandedDictionaryWord } from './dictionary/presets.ts';
export type { Normalization } from './text/normalize.ts';
export type { FuzzyPolicy } from './fuzzy/types.ts';
export type { EvasionPolicy } from './evasion/types.ts';
export type { EvasionTransforms, MatchVia } from './core/provenance.ts';
export type { MaxMatchesMode } from './core/pipeline.ts';

export type { BadwordLocation, MatchedLocation, CensorContext, DetailedCensorContext, CensorCallback, CensorReplacement, IgnoreRange, CheckOptions, FilterOptions, FindOptions, AnalyzeOptions, FindResult, AnalysisResult, AnalysisReport, MatchMode, BadwordsOptions } from './core/types.ts';
import type { DetailedCensorContext, CheckOptions, FilterOptions, FindOptions, AnalyzeOptions, FindResult, AnalysisReport, BadwordsOptions } from './core/types.ts';

function compiler<T>(policy: unknown, symbol: string, name: string, builder: string): T {
    if (!policy || typeof policy !== 'object' || !Object.isFrozen(policy)) throw new TypeError(`${name} must be created by ${builder}()`);
    const found = Reflect.get(policy, Symbol.for(symbol)) as { version: number; compile: unknown; checkDictionary: unknown; budget: unknown } | undefined;
    if (!found || found.version !== 2 || typeof found.compile !== 'function' || typeof found.checkDictionary !== 'function' || typeof found.budget !== 'function')
        throw new TypeError(`${name} must be created by ${builder}()`);
    return found as T;
}

/** An isolated dictionary matcher. It does not infer intent or context. */
export class Badwords {
    readonly #engine: Engine;

    constructor(options: BadwordsOptions = {}) {
        if (!options || typeof options !== 'object' || Array.isArray(options)) {
            throw new TypeError('options must be an object');
        }
        const { mode = 'word', normalization = 'standard', ignoreRepeatedLetters = false } = options;
        if (mode !== 'word' && mode !== 'substring') throw new TypeError('invalid matching mode');
        if (normalization !== 'standard' && normalization !== 'none') throw new TypeError('invalid normalization');
        if (typeof ignoreRepeatedLetters !== 'boolean') throw new TypeError('ignoreRepeatedLetters must be a boolean');
        const maxMatches = options.maxMatches === undefined ? 10_000 : options.maxMatches;
        if (maxMatches !== Infinity && (!Number.isSafeInteger(maxMatches) || maxMatches < 1)) {
            throw new TypeError('maxMatches must be a positive safe integer or Infinity');
        }
        const onMaxMatches = maxMatchesMode(options.onMaxMatches) ?? 'throw';
        if (options.dictionary !== undefined && !Array.isArray(options.dictionary)) {
            throw new TypeError('dictionary must be an array of strings');
        }
        let evasion: EvasionCompiler | undefined;
        let fuzzy: FuzzyCompiler | undefined;
        if (options.evasion !== undefined) {
            if (ignoreRepeatedLetters) throw new TypeError('bounded evasion cannot use unlimited ignoreRepeatedLetters');
            evasion = compiler<EvasionCompiler>(options.evasion, 'indonesian-badwords.evasion.v2', 'evasion', 'boundedEvasion');
        }
        if (options.fuzzy !== undefined) fuzzy = compiler<FuzzyCompiler>(options.fuzzy, 'indonesian-badwords.fuzzy.v2', 'fuzzy', 'boundedFuzzy');
        this.#engine = new Engine(options, mode, normalization, ignoreRepeatedLetters, maxMatches, onMaxMatches, evasion, fuzzy, presetPatterns);
    }

    /** A snapshot; mutating it does not change the checker. */
    get dict(): string[] { return this.#engine.dict; }

    addWords(words: string | readonly string[]): void { this.#engine.addWords(words); }
    removeWords(words: string | readonly string[]): void { this.#engine.removeWords(words); }

    /** True if any dictionary word matches. Empty input is clean. */
    flag(text: string, options?: CheckOptions): boolean { return this.#engine.flag(text, options); }
    /**
     * All occurrences in source order; dictionary order breaks ties. Past maxMatches it throws a RangeError, or with
     * onMaxMatches: 'truncate' returns the first maxMatches in source order and sets `truncated`.
     */
    find(text: string, options?: FindOptions): FindResult { return this.#engine.find(text, options); }
    /** Unique found dictionary words in dictionary insertion order. */
    badwords(text: string, options?: CheckOptions): string[] { return this.#engine.badwords(text, options); }
    /** Replace merged spans in source order; adjacent occurrences stay separate. */
    censor(text: string, replacement: string | ((context: DetailedCensorContext) => string) = '***', options?: CheckOptions): string {
        return this.#engine.censor(text, replacement, options);
    }
    /** Remove matches and collapse whitespace runs to one space (or, with preserveLineBreaks, to their line breaks); the result is trimmed. */
    filter(text: string, options?: FilterOptions): string {
        const keep = options?.preserveLineBreaks;
        if (keep !== undefined && typeof keep !== 'boolean') throw new TypeError('preserveLineBreaks must be a boolean');
        return collapseWhitespace(this.#engine.censor(text, '', options), keep === true);
    }
    /**
     * Scan once for source spans, unique words, counts and censored output. `censored` always covers every match.
     * Past maxMatches it throws a RangeError, or with onMaxMatches: 'truncate' every field except `censored` and
     * `words` describes the first maxMatches occurrences in source order, and `truncated: true` is added.
     */
    analyze(text: string, options?: AnalyzeOptions): AnalysisReport { return this.#engine.analyze(text, options); }
}

const instance = new Badwords();
export default instance;
export const flag = instance.flag.bind(instance);
export const find = instance.find.bind(instance);
export const badwords = instance.badwords.bind(instance);
export const filter = instance.filter.bind(instance);
export const censor = instance.censor.bind(instance);
export const analyze = instance.analyze.bind(instance);
/** @deprecated Mutates the process-wide default checker, so one dependency can change another's results. Use an isolated `new Badwords({ dictionary })` and its `addWords()`. The default export is the same shared instance, so `badwords.addWords()` does the same without a deprecation hint. Still works throughout 2.x. */
export const addWords = instance.addWords.bind(instance);
/** @deprecated Mutates the process-wide default checker, so one dependency can change another's results. Use an isolated `new Badwords({ dictionary })` and its `removeWords()`. The default export is the same shared instance, so `badwords.removeWords()` does the same without a deprecation hint. Still works throughout 2.x. */
export const removeWords = instance.removeWords.bind(instance);
