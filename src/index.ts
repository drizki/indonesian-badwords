import type { FuzzyCompiler } from './fuzzy/types.ts';
import type { EvasionCompiler } from './evasion/types.ts';
import type { NativePatterns } from './core/pattern.ts';
import { collapseWhitespace, maxMatchesMode } from './core/pipeline.ts';
import type { Engine, EngineOptions } from './core/engine.ts';
import { Lanes, compiler, spawn, parseItems, type Base } from './core/lanes.ts';

declare const __BADWORDS_PRESET_PATTERNS__: NativePatterns | undefined;
const presetPatterns = typeof __BADWORDS_PRESET_PATTERNS__ === 'undefined' ? undefined : __BADWORDS_PRESET_PATTERNS__;

export { dictionary, contextualDictionary, expandedDictionary } from './dictionary/presets.ts';
export type { DictionaryWord, ContextualDictionaryWord, ExpandedDictionaryWord } from './dictionary/presets.ts';
export type { Normalization } from './text/normalize.ts';
export type { FuzzyPolicy } from './fuzzy/types.ts';
export type { EvasionPolicy } from './evasion/types.ts';
export type { EvasionTransforms, MatchVia } from './core/provenance.ts';
export type { MaxMatchesMode } from './core/pipeline.ts';

export type { DictionaryEntry, DictionaryInput, BadwordLocation, MatchedLocation, CensorContext, DetailedCensorContext, CensorCallback, CensorReplacement, IgnoreRange, CheckOptions, FilterOptions, FindOptions, AnalyzeOptions, FindResult, AnalysisResult, AnalysisReport, MatchMode, BadwordsOptions } from './core/types.ts';
import type { DictionaryEntry, DictionaryInput, DetailedCensorContext, CheckOptions, FilterOptions, FindOptions, AnalyzeOptions, FindResult, AnalysisReport, BadwordsOptions } from './core/types.ts';

/** An isolated dictionary matcher. It does not infer intent or context. */
export class Badwords {
    readonly #engine: Engine;
    readonly #base: Base;
    #lanes: Lanes | undefined;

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
        const base: Base = { mode, normalization, repeats: ignoreRepeatedLetters, maxMatches, onMaxMatches, evasion, fuzzy,
            evasionPolicy: options.evasion, fuzzyPolicy: options.fuzzy, presets: presetPatterns };
        this.#base = base;
        if (options.dictionary?.some((word) => typeof word !== 'string')) {
            // Entry rules: one engine per distinct rule. Without any override this stays one engine and today's code path.
            const built = Lanes.build(base, options, parseItems(options.dictionary, base));
            this.#engine = built.engine;
            if (built.lanes.size > 1) this.#lanes = built.lanes;
        } else this.#engine = spawn(base, base, options as EngineOptions);
    }

    /** A snapshot of the words, in insertion order; mutating it does not change the checker. */
    get dict(): string[] { return this.#lanes ? this.#lanes.dict : this.#engine.dict; }
    /** A snapshot of every word with the rules it differs from the checker's options by; `new Badwords({ ...options, dictionary: checker.entries })` rebuilds it. */
    get entries(): readonly DictionaryEntry[] { return this.#lanes ? this.#lanes.entries : Object.freeze(this.#engine.dict.map((word) => Object.freeze({ word }))); }

    /** An existing word keeps its rule unless the entry names one; naming a different rule replaces it. */
    addWords(words: DictionaryInput | readonly DictionaryInput[]): void {
        if (!this.#lanes && (typeof words === 'string' || (Array.isArray(words) && words.every((word) => typeof word === 'string')))) this.#engine.addWords(words);
        else this.#change((lanes) => lanes.add(words));
    }
    removeWords(words: string | readonly string[]): void {
        if (this.#lanes) this.#change((lanes) => lanes.remove(words));
        else this.#engine.removeWords(words);
    }
    #change(apply: (lanes: Lanes) => void): void {
        const lanes = this.#lanes ?? Lanes.seed(this.#base, this.#engine);
        try { apply(lanes); } finally { this.#lanes = lanes.size > 1 ? lanes : undefined; }
    }

    /** True if any dictionary word matches. Empty input is clean. */
    flag(text: string, options?: CheckOptions): boolean { return (this.#lanes ?? this.#engine).flag(text, options); }
    /**
     * All occurrences in source order; dictionary order breaks ties. Past maxMatches it throws a RangeError, or with
     * onMaxMatches: 'truncate' returns the first maxMatches in source order and sets `truncated`.
     */
    find(text: string, options?: FindOptions): FindResult { return (this.#lanes ?? this.#engine).find(text, options); }
    /** Unique found dictionary words in dictionary insertion order. */
    badwords(text: string, options?: CheckOptions): string[] { return (this.#lanes ?? this.#engine).badwords(text, options); }
    /** Replace merged spans in source order; adjacent occurrences stay separate. */
    censor(text: string, replacement: string | ((context: DetailedCensorContext) => string) = '***', options?: CheckOptions): string {
        return (this.#lanes ?? this.#engine).censor(text, replacement, options);
    }
    /** Remove matches and collapse whitespace runs to one space (or, with preserveLineBreaks, to their line breaks); the result is trimmed. */
    filter(text: string, options?: FilterOptions): string {
        const keep = options?.preserveLineBreaks;
        if (keep !== undefined && typeof keep !== 'boolean') throw new TypeError('preserveLineBreaks must be a boolean');
        return collapseWhitespace(this.censor(text, '', options), keep === true);
    }
    /**
     * Scan once for source spans, unique words, counts and censored output. `censored` always covers every match.
     * Past maxMatches it throws a RangeError, or with onMaxMatches: 'truncate' every field except `censored` and
     * `words` describes the first maxMatches occurrences in source order, and `truncated: true` is added.
     */
    analyze(text: string, options?: AnalyzeOptions): AnalysisReport { return (this.#lanes ?? this.#engine).analyze(text, options); }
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
