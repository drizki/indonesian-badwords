import { dictionary as defaultDictionary } from '../dictionary/presets.ts';
import { Matcher, type CensorSpan, type Match } from './matcher.ts';
import { occurrencesWithin, type MatchVia, type ProvenanceSettings } from './provenance.ts';
import type { FuzzyCompiler } from '../fuzzy/types.ts';
import type { EvasionCompiler, EvasionRuntime } from '../evasion/types.ts';
import { compileAllowedPhrases, guardPhrases, matchAcceptance, type AllowedPhrases, type MatchAcceptance } from './exceptions.ts';
import { canonicalSearchView, foldCandidateText, isSimpleUnicodeAtom, normalize, normalizeKey, trimDictionaryWord,
    type Normalization, type NormalizedText } from '../text/normalize.ts';
import { bangCandidates, prepareNativePatterns, potentialPattern, type NativePatterns } from './pattern.ts';
import { UnicodeMatcher, UnicodeView } from '../text/unicode.ts';
import type { DictionaryBudget } from './budget.ts';
import { MatchWindow, maxMatchesMode, type MaxMatchesMode } from './pipeline.ts';
import { location, mergeSpan, renderSpans, replaceSpans } from './spans.ts';
import type { DetailedCensorContext, CheckOptions, FindOptions, AnalyzeOptions, FindResult, AnalysisReport, MatchMode, BadwordsOptions } from './types.ts';

/** The part of the checker options an engine reads: its own words and the allow phrases. */
export type EngineOptions = Pick<BadwordsOptions, 'allowPhrases'> & { dictionary?: readonly string[] };

export function validateText(text: unknown): asserts text is string {
    if (typeof text !== 'string') throw new TypeError('string expected');
}
export function wordsArray(words: string | readonly string[]): readonly string[] {
    if (typeof words === 'string') return [words];
    if (!Array.isArray(words)) {
        throw new TypeError('dictionary words must be a string or an array of strings');
    }
    for (const word of words) {
        if (typeof word !== 'string') throw new TypeError('dictionary entries must be strings');
    }
    return words;
}
/** The dictionary key a word is stored under. */
export function canonicalWord(word: string, normalization: Normalization): string {
    return trimDictionaryWord(normalizeKey(trimDictionaryWord(word), normalization));
}
interface NativeMatcher {
    pattern?: RegExp;
    orders?: Map<string, number>;
    complex: RegExp | undefined;
    censorPattern: RegExp | undefined;
    crossing: RegExp | undefined;
    crossingTrigger: string | undefined;
    hazards: RegExp;
    quiet: RegExp;
    words: readonly string[];
    patterns: NativePatterns;
    potential?: RegExp;
    bangPotential?: RegExp;
    tokenWork?: number;
    unicode?: UnicodeMatcher;
    guard?: AllowedPhrases;
    inline?: { empty: boolean; patterns?: NativePatterns; simple?: RegExp; censor?: RegExp } | null;
}

const ASCII_TEXT = /^[\x00-\x7f]*$/;
const ALNUM = /[A-Za-z0-9]/;
const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Pure numbers do not fold. Digits attached to letters, or joining symbols,
// require the normalization engine and its original-source span mapping.
const ASCII_WORD = /^[A-Za-z0-9]+$/;
const WORD_TOKENS = /[a-z0-9]+/gi;
// Compiling the dictionary regex costs ~1 ms: flag() stays on the Set path until it has tokenized this much text.
const PATTERN_WARMUP = 262_144;
let internalBang: RegExp | undefined;
let bareEmoji: RegExp | undefined;
const emojiDelimiters = new Map<number, boolean>();
const CLEAN = 'clean';
const RETAINED_BUDGET_WORDS = 2048;
function asciiLetter(code: number): boolean { return (code >= 65 && code <= 90) || (code >= 97 && code <= 122); }
function asciiWord(code: number): boolean { return asciiLetter(code) || (code >= 48 && code <= 57); }
function emojiDelimiter(character: string): boolean {
    const code = character.codePointAt(0)!;
    let safe = emojiDelimiters.get(code);
    if (safe === undefined) {
        bareEmoji ??= new RegExp(String.raw`^(?![\p{L}\p{N}\p{M}])\p{Extended_Pictographic}$`, 'u');
        safe = bareEmoji.test(character) && character.normalize('NFKC') === character;
        if (emojiDelimiters.size < 128) emojiDelimiters.set(code, safe);
    }
    return safe;
}

/** One matching runtime over one dictionary. `Badwords` delegates to it. */
export class Engine {
    #dictionary = new Set<string>();
    readonly #evasionCompiler: EvasionCompiler | undefined;
    readonly #fuzzyCompiler: FuzzyCompiler | undefined;
    #evasion: EvasionRuntime | undefined;
    readonly #mode: MatchMode;
    readonly #normalization: Normalization;
    readonly #ignoreRepeatedLetters: boolean;
    readonly #maxMatches: number;
    readonly #onMaxMatches: MaxMatchesMode;
    #stale = false;
    #budget: DictionaryBudget | undefined;
    #allowed: AllowedPhrases | undefined;
    /** Built-in guards, compiled at the first call that needs them. */
    #guarded = false;
    #matcher: Matcher | undefined;
    #maxKeyLength = 0;
    #maxWordLength = 0;
    #native: NativeMatcher | null | undefined;
    #preset = false;
    #version = 0;
    #bangGuard: { matcher: Matcher; pattern: RegExp | undefined } | undefined;
    readonly #provenance: ProvenanceSettings;
    readonly #presetPatterns: NativePatterns | undefined;

    /** `options` is already validated; the rest are its resolved defaults and compilers. */
    constructor(options: EngineOptions, mode: MatchMode, normalization: Normalization, ignoreRepeatedLetters: boolean, maxMatches: number,
        onMaxMatches: MaxMatchesMode, evasion?: EvasionCompiler, fuzzy?: FuzzyCompiler, presetPatterns?: NativePatterns) {
        this.#onMaxMatches = onMaxMatches;
        this.#evasionCompiler = evasion;
        this.#fuzzyCompiler = fuzzy;
        this.#presetPatterns = presetPatterns;
        if (this.#evasionCompiler || this.#fuzzyCompiler) this.#checkDictionary(wordsArray(options.dictionary ?? defaultDictionary));
        this.#mode = mode;
        this.#normalization = normalization;
        this.#ignoreRepeatedLetters = ignoreRepeatedLetters;
        this.#provenance = { normalization, ignoreRepeatedLetters };
        this.#maxMatches = maxMatches;
        this.#allowed = compileAllowedPhrases(options.allowPhrases, normalization);
        if (options.dictionary === undefined || options.dictionary === defaultDictionary) {
            this.#guarded = options.allowPhrases === undefined;
            // The bundled, frozen lexicon is already canonical. Copy its values
            // without allocating normalization maps for every term at import.
            this.#preset = true;
            for (const word of defaultDictionary) {
                this.#dictionary.add(word);
                this.#maxWordLength = Math.max(this.#maxWordLength, word.length);
            }
        } else {
            // The first compile below is the authority for the initial dictionary; the budget starts at the first update.
            if (this.#evasionCompiler || this.#fuzzyCompiler) this.#changeDictionary(options.dictionary, true, false);
            else this.addWords(options.dictionary);
        }
        if ((this.#evasionCompiler || this.#fuzzyCompiler) && !this.#evasion) this.#setEvasion(this.#dictionary, this.#preset);
    }

    /** A snapshot; mutating it does not change the checker. */
    get dict(): string[] { return [...this.#dictionary]; }
    /** The compiled allow phrases; the default lane owns them for every lane. */
    get allowed(): AllowedPhrases | undefined {
        if (this.#guarded) { this.#allowed = guardPhrases(this.#normalization); this.#guarded = false; }
        return this.#allowed;
    }
    /** Invalidates in-flight censor callbacks after the owning facade restructured its lanes. */
    bump(): void { this.#version++; }

    addWords(words: string | readonly string[]): void {
        if (this.#evasionCompiler || this.#fuzzyCompiler) { this.#changeDictionary(words, true); return; }
        for (const word of wordsArray(words)) {
            // Canonical keys may themselves contain whitespace introduced by
            // compatibility normalization. A snapshot must round-trip unchanged.
            if (this.#dictionary.has(word)) continue;
            const canonical = canonicalWord(word, this.#normalization);
            if (canonical && !this.#dictionary.has(canonical)) {
                this.#dictionary.add(canonical);
                this.#maxWordLength = Math.max(this.#maxWordLength, canonical.length);
                this.#matcher = undefined;
                this.#native = undefined;
                this.#version++;
                this.#preset = false;
            }
        }
    }
    removeWords(words: string | readonly string[]): void {
        if (this.#evasionCompiler || this.#fuzzyCompiler) { this.#changeDictionary(words, false); return; }
        for (const word of wordsArray(words)) {
            if (this.#dictionary.delete(word)
                || this.#dictionary.delete(canonicalWord(word, this.#normalization))) {
                this.#matcher = undefined;
                this.#native = undefined;
                this.#version++;
                this.#preset = false;
            }
        }
    }

    #checkDictionary(words: readonly string[]): void {
        if (this.#fuzzyCompiler) this.#fuzzyCompiler.checkDictionary(words, this.#evasionCompiler);
        else this.#evasionCompiler?.checkDictionary(words);
    }

    #setEvasion(words: Set<string>, preset = false): void {
        const entries = [...words].map((word, order) => ({ word, order,
            key: this.#ignoreRepeatedLetters ? normalize(word, 'none', true).text : word }));
        this.#checkDictionary([...words]);
        let matcher: Matcher | undefined;
        const runtime = (this.#fuzzyCompiler ?? this.#evasionCompiler)!.compile(entries, this.#normalization, normalizeKey, limit => {
            matcher = new Matcher(entries, limit);
            return matcher.view();
        }, text => foldCandidateText(canonicalSearchView(text).text)?.normalize('NFKC'), this.#evasionCompiler);
        // Policy objects cross bundle boundaries, so a brand alone cannot prove origin.
        if (!matcher || !runtime || (['checkInput', 'potential', 'scan', 'censor'] as const).some(name => typeof runtime[name] !== 'function'))
            throw new TypeError(`${this.#fuzzyCompiler ? 'fuzzy' : 'evasion'} policy did not compile; create it with ${this.#fuzzyCompiler ? 'boundedFuzzy()' : 'boundedEvasion()'}`);
        this.#dictionary = words;
        this.#matcher = matcher;
        this.#evasion = runtime;
        this.#maxKeyLength = entries.reduce((maximum, entry) => Math.max(maximum, entry.key.length), 0);
        this.#maxWordLength = this.#maxKeyLength;
        this.#native = undefined;
        this.#stale = false;
        // Large dictionaries release the budget trie and footprints (re-seeded on the next update); small ones keep them so
        // interleaved updates and scans don't pay a re-seed each time.
        if (words.size > RETAINED_BUDGET_WORDS) this.#budget = undefined;
        this.#preset = preset;
    }

    /** Build the runtime for pending updates. Budgets were already enforced by #changeDictionary, so this cannot fail on them. */
    #refresh(): void { this.#setEvasion(this.#dictionary); }

    #key(word: string): string { return this.#ignoreRepeatedLetters ? normalize(word, 'none', true).text : word; }

    /** Seeded with the current dictionary, pending updates included; released when a large dictionary's runtime compiles. */
    #newBudget(): DictionaryBudget {
        const budget = this.#fuzzyCompiler ? this.#fuzzyCompiler.budget(this.#normalization, normalizeKey, this.#evasionCompiler)
            : this.#evasionCompiler!.budget();
        budget.change([...this.#dictionary].map(word => this.#key(word)), []);
        return budget;
    }

    /** Enforces every budget eagerly and applies atomically, but defers building the (expensive) runtime to the next scan. */
    #changeDictionary(words: string | readonly string[], add: boolean, enforce = true): void {
        const batch = wordsArray(words);
        this.#checkDictionary(batch);
        const dictionary = this.#dictionary;
        const changes = new Set<string>();
        for (const word of batch) {
            if (dictionary.has(word)) { if (!add) changes.add(word); continue; }
            const canonical = canonicalWord(word, this.#normalization);
            if (add ? canonical && !dictionary.has(canonical) : dictionary.has(canonical)) changes.add(canonical);
        }
        if (!changes.size) return;
        if (add) this.#checkDictionary([...dictionary, ...changes]);
        if (enforce) {
            const budget = this.#budget ??= this.#newBudget();
            const keys = [...changes].map(word => this.#key(word));
            if (add) budget.change(keys, []); else budget.change([], keys);
        }
        for (const word of changes) { if (add) dictionary.add(word); else dictionary.delete(word); }
        this.#stale = true;
        this.#native = undefined;
        this.#version++;
        this.#preset = false;
    }

    #longWord(text: string): boolean {
        // A single unbroken ASCII word cannot contain a shorter whole-word
        // entry. Standard folding preserves its length unless repeats are enabled.
        return this.#mode === 'word' && !this.#ignoreRepeatedLetters
            && text.length > this.#maxWordLength && ASCII_WORD.test(text);
    }

    #canonicalSearch(text: string, native: NativeMatcher): typeof CLEAN | UnicodeView | undefined {
        native.unicode ??= new UnicodeMatcher(native.patterns, () => this.#compileMatcher());
        return native.unicode.search(text);
    }

    #nativeFor(text: string, censorship = false, literal?: string): NativeMatcher | typeof CLEAN | UnicodeView | undefined {
        if (this.#mode !== 'word' || this.#ignoreRepeatedLetters) return;
        if (this.#native === undefined) {
            // Keep custom/adversarial dictionaries on the automaton. A bounded
            // literal alternation has no dictionary-supplied regex operators.
            const words = this.#preset ? defaultDictionary : [...this.#dictionary];
            if (!this.#preset && (!words.length || words.length > 512 || words.some((word) =>
                word.length > 64 || !ASCII_TEXT.test(word))
                || words.reduce((size, word) => size + word.length, 0) > 16_384)) {
                this.#native = null;
            } else {
                const patterns = (this.#preset && this.#presetPatterns) || prepareNativePatterns(words);
                this.#native = {
                    complex: undefined,
                    censorPattern: undefined,
                    crossing: undefined,
                    crossingTrigger: undefined,
                    hazards: /[0-9@$(|!_\x80-\uffff]/g,
                    quiet: /[0-9@$(|_\x80-\uffff]/g,
                    words, patterns
                };
            }
        }
        const native = this.#native;
        if (native && censorship && native.patterns.censor && !native.censorPattern) {
            native.censorPattern = new RegExp(`\\b(?:${native.patterns.censor})\\b`,
                this.#normalization === 'standard' ? 'gi' : 'g');
            native.crossingTrigger = native.patterns.crossingTrigger;
            if (native.patterns.crossing) native.crossing = new RegExp(native.patterns.crossing,
                this.#normalization === 'standard' ? 'i' : '');
        }
        // Multi-part literal terms may overlap across apostrophes. The general
        // scanner retains all such occurrences and merges their complete spans.
        if (!native) return;
        if (censorship && native.censorPattern) {
            if (native.crossing && (!native.crossingTrigger || text.includes(native.crossingTrigger)) && native.crossing.test(text)) return;
        } else if (native.patterns.complex) {
            if (literal !== undefined) {
                if (native.patterns.complexWords!.some((word) => literal.includes(word))) return;
            } else {
                native.complex ??= new RegExp(native.patterns.complex, this.#normalization === 'standard' ? 'i' : '');
                if (native.complex.test(text)) return;
            }
        }
        let hazards = native.hazards;
        hazards.lastIndex = 0;
        let hazard: RegExpExecArray | null;
        let folding = false;
        let bangs = false;
        while ((hazard = hazards.exec(text)) !== null) {
            const code = hazard[0].charCodeAt(0);
            if (code > 127) {
                const point = text.codePointAt(hazard.index)!;
                // Common bare pictographs need no temporary string or Unicode
                // classification; modifiers immediately after these ranges do.
                if (!((point >= 0x1f300 && point <= 0x1f3fa) || (point >= 0x1f400 && point <= 0x1f64f))
                    && !emojiDelimiter(String.fromCodePoint(point))) {
                    // Keep already-inexpensive fullwidth/control/symbol paths.
                    if (this.#normalization === 'standard' && !isSimpleUnicodeAtom(String.fromCodePoint(point))) {
                        return this.#canonicalSearch(text, native);
                    }
                    return;
                }
                hazards.lastIndex += point > 0xffff ? 1 : 0;
                continue;
            }
            let end = hazard.index + 1;
            if ((code < 48 || code > 57) && text.charCodeAt(end) === code) {
                // Only a lone symbol between word characters can join letters; skip runs.
                while (text.charCodeAt(end) === code) end++;
                hazards.lastIndex = end;
                if (code === 95) folding = true;
                continue;
            }
            if (code === 95) { folding = true; continue; }
            if (this.#normalization === 'none') continue;
            const before = text.charCodeAt(hazard.index - 1);
            if (code >= 48 && code <= 57) {
                while (text.charCodeAt(end) >= 48 && text.charCodeAt(end) <= 57) end++;
                hazards.lastIndex = end;
            }
            const after = text.charCodeAt(end);
            if (code >= 48 && code <= 57) {
                if (asciiLetter(before) || asciiLetter(after)) folding = true;
            } else if (asciiWord(before) && asciiWord(after)) {
                if (code === 33) {
                    bangs = true;
                    native.quiet.lastIndex = hazards.lastIndex;
                    hazards = native.quiet;
                } else folding = true;
            }
            if (folding) {
                native.potential ??= potentialPattern(native.words, false, native.patterns);
                return native.potential.test(text) ? undefined : CLEAN;
            }
        }
        // The candidate pattern permits every ASCII substitution. Its outer
        // checks only reject alphanumeric neighbors, which cannot become separators.
        if (folding) {
            native.potential ??= potentialPattern(native.words, false, native.patterns);
            return native.potential.test(text) ? undefined : CLEAN;
        }
        if (bangs) {
            native.bangPotential ??= potentialPattern(native.words, true);
            if (native.bangPotential.test(text)) return;
        }
        if (native.pattern) native.pattern.lastIndex = 0;
        if (native.censorPattern) native.censorPattern.lastIndex = 0;
        return native;
    }

    /**
     * With only the built-in phrases to honor, the exemptions can ride inside the native pattern itself: a lookbehind
     * at the end of a guarded word refuses it exactly where a phrase occurrence contains it, so no match needs a call and only
     * guarded words cost anything. Undefined when the phrases or entries cannot be written that way; the pattern then needs the acceptance.
     */
    #inline(native: NativeMatcher, accept: MatchAcceptance | undefined, censor: boolean): RegExp | undefined {
        const guard = accept?.guard;
        if (!guard) return;
        if (native.guard !== guard) {
            native.guard = guard;
            native.inline = this.#exemptions(native, guard);
        }
        const inline = native.inline;
        if (!inline) return;
        if (inline.empty) return censor ? native.censorPattern : this.#pattern(native);
        if (censor && !inline.patterns!.censor) return;
        const flags = this.#normalization === 'standard' ? 'gi' : 'g';
        const pattern = censor ? inline.censor ??= new RegExp(`\\b(?:${inline.patterns!.censor})\\b`, flags)
            : inline.simple ??= new RegExp(`\\b(?:${inline.patterns!.simple})\\b`, flags);
        pattern.lastIndex = 0;
        return pattern;
    }

    #exemptions(native: NativeMatcher, guard: AllowedPhrases): NativeMatcher['inline'] {
        if (guard.normalization !== this.#normalization || !guard.phrases.every((phrase) => ASCII_TEXT.test(phrase))) return null;
        const words = native.words.filter((word) => guard.mentions(word));
        if (!words.length) return { empty: true };
        if (!words.every((word) => /^[a-z]+$/i.test(word))) return null;
        // Each guarded word carries its own lookbehind at its end in the pattern, so every other entry matches as with no guards.
        const ends = new Map<string, string>();
        for (const word of words) {
            const options: string[] = [];
            for (const phrase of guard.phrases) {
                for (let at = phrase.indexOf(word); at >= 0; at = phrase.indexOf(word, at + 1)) {
                    const end = at + word.length;
                    if (ALNUM.test(phrase[at - 1] ?? ' ') || ALNUM.test(phrase[end] ?? ' ')) continue;
                    options.push(`(?<![A-Za-z0-9])${escapeRegExp(phrase.slice(0, end))}(?=${escapeRegExp(phrase.slice(end))}(?![A-Za-z0-9]))`);
                }
            }
            if (options.length) ends.set(word, `(?<!${options.join('|')})`);
        }
        return ends.size ? { empty: false, patterns: prepareNativePatterns(native.words, ends) } : { empty: true };
    }

    #pattern(native: NativeMatcher): RegExp {
        return native.pattern ??= new RegExp(`\\b(?:${native.patterns.simple})\\b`,
            this.#normalization === 'standard' ? 'gi' : 'g');
    }

    #compileMatcher(): Matcher {
        if (!this.#matcher) {
            const entries = [...this.#dictionary].map((word, order) => ({ word, order,
                key: this.#ignoreRepeatedLetters ? normalize(word, 'none', true).text : word }));
            this.#maxKeyLength = entries.reduce((maximum, entry) => Math.max(maximum, entry.key.length), 0);
            this.#matcher = new Matcher(entries);
        }
        return this.#matcher;
    }

    /** Applies pending updates and enforces the input budget, once per call. */
    prepare(text: string): void {
        if (this.#stale) this.#refresh();
        if (this.#evasion) { validateText(text); this.#evasion.checkInput(text); }
    }

    #acceptance(text: string, options?: CheckOptions): MatchAcceptance | undefined {
        this.prepare(text);
        const allowed = this.allowed;
        if (options === undefined && !allowed) return;
        validateText(text);
        return matchAcceptance(text, options, allowed);
    }

    /** Visits every occurrence; `window` receives the scanner's ordering hints. */
    scan(text: string, visit: (match: Match) => boolean | void, spansOnly = false, skipNative = false,
        accept?: MatchAcceptance, unique = false, knownEvasion?: boolean, detail = false, window?: MatchWindow): void {
        validateText(text);
        if (!text.length || !this.#dictionary.size) return;
        if (knownEvasion === undefined ? this.#evasion?.potential(text) : knownEvasion) {
            this.#evasion!.scan(this.#normalizeInput(text), this.#mode === 'word', visit,
                unique ? 'unique' : spansOnly ? 'spans' : 'all', accept?.make(text), detail);
            return;
        }
        if (this.#longWord(text)) return;
        const native = skipNative ? undefined : this.#nativeFor(text);
        if (native === CLEAN) return;
        if (native instanceof UnicodeView) { native.scan(visit, accept?.make(text)); return; }
        if (native) {
            const base = this.#pattern(native);
            const pattern = this.#inline(native, accept, false) ?? base;
            const check = pattern === base ? accept?.make(text) : undefined;
            window?.ordered();
            let occurrence: RegExpExecArray | null;
            while ((occurrence = pattern.exec(text)) !== null) {
                native.orders ??= new Map(native.words.map((word, order) => [word, order]));
                const start = occurrence.index;
                const end = start + occurrence[0].length;
                if (check && !check(start, end)) continue;
                const word = this.#normalization === 'standard' ? occurrence[0].toLowerCase() : occurrence[0];
                if (visit({ word, start, end, from: start, to: end, order: native.orders.get(word)! }) === false) break;
            }
            return;
        }
        const matcher = this.#compileMatcher();
        const value = this.#normalizeInput(text, true);
        window?.frontier(value.starts, this.#maxKeyLength);
        matcher.scan(value, this.#mode === 'word', visit, spansOnly, undefined, accept?.make(text));
    }

    /** `plain`: the result feeds only the exact matcher, so bangs no word can use may stay literal. */
    #normalizeInput(text: string, plain = false): NormalizedText {
        if (this.#normalization !== 'standard' || (!text.includes('!') && !/[^\x00-\x7f]/.test(text))) {
            return normalize(text, this.#normalization, this.#ignoreRepeatedLetters);
        }
        const literal = normalize(text, 'standard', this.#ignoreRepeatedLetters, true);
        internalBang ??= new RegExp(String.raw`[\p{L}\p{N}\p{M}]![\p{L}\p{N}\p{M}]`, 'u');
        if (!internalBang.test(literal.text)) return literal;
        // In word mode a folded bang only adds matches beside an `i` neighborhood; without one the literal form holds
        // every match. Substring matches can sit inside a run the fold joins (`abc!123` -> `abciize`), so they always fold.
        if (plain && this.#mode === 'word' && !this.#ignoreRepeatedLetters && ASCII_TEXT.test(text) && !this.#bangNeighborhood(text)) return literal;
        const starts = new Set<number>();
        const ends = new Set<number>();
        // An exclamation between already complete literal dictionary words is
        // punctuation, rather than a way to hide them by joining them with i.
        this.#matcher!.scan(literal, true, (match) => { starts.add(match.start); ends.add(match.end); });
        const protectedBangs = new Set<number>();
        for (let index = 0; index < literal.text.length; index++) {
            if (literal.text[index] === '!' && (ends.has(literal.ends[index - 1]) || starts.has(literal.starts[index + 1]))) {
                protectedBangs.add(literal.starts[index]);
            }
        }
        if (protectedBangs.size) {
            const folded = normalize(text, 'standard', this.#ignoreRepeatedLetters);
            const bangOffsets = [...new Set(literal.starts.filter((_, index) => literal.text[index] === '!'))];
            let firstBang = 0;
            const bangs = folded.starts.map((start, index) => {
                while (firstBang < bangOffsets.length && bangOffsets[firstBang] < start) firstBang++;
                return folded.wordCharacters[index] && firstBang < bangOffsets.length
                    && bangOffsets[firstBang] < folded.ends[index];
            });
            const prefix = [0];
            for (const bang of bangs) prefix.push(prefix[prefix.length - 1] + Number(bang));
            const covered = new Int32Array(folded.text.length + 1);
            // A complete folded word takes precedence over a shorter literal
            // prefix, even when another exclamation separates it from a neighbor.
            this.#matcher!.scan(folded, false, ({ from, to }) => {
                if ((folded.wordCharacters[from - 1] && !bangs[from - 1])
                    || (folded.wordCharacters[to] && !bangs[to]) || prefix[to] === prefix[from]) return;
                covered[from]++;
                covered[to]--;
            }, false, (end) => (!folded.wordCharacters[end] || bangs[end])
                && prefix[end] > prefix[Math.max(0, end - this.#maxKeyLength)]);
            let depth = 0;
            firstBang = 0;
            for (let index = 0; index < folded.text.length; index++) {
                depth += covered[index];
                while (firstBang < bangOffsets.length && bangOffsets[firstBang] < folded.starts[index]) firstBang++;
                if (depth && bangs[index]) {
                    for (let bang = firstBang; bang < bangOffsets.length && bangOffsets[bang] < folded.ends[index]; bang++) {
                        protectedBangs.delete(bangOffsets[bang]);
                    }
                }
            }
        }
        return normalize(text, 'standard', this.#ignoreRepeatedLetters, protectedBangs);
    }

    #bangNeighborhood(text: string): boolean {
        const matcher = this.#compileMatcher();
        if (this.#bangGuard?.matcher !== matcher) this.#bangGuard = { matcher, pattern: bangCandidates([...this.#dictionary]) };
        return !this.#bangGuard.pattern || this.#bangGuard.pattern.test(text);
    }

    #window(mode?: MaxMatchesMode): MatchWindow {
        return new MatchWindow(this.#maxMatches, (mode ?? this.#onMaxMatches) === 'truncate');
    }

    /** True if any dictionary word matches. Empty input is clean. */
    flag(text: string, options?: CheckOptions): boolean {
        validateText(text);
        return this.test(text, this.#acceptance(text, options));
    }
    /** flag() with the call's acceptance already prepared. */
    test(text: string, accept?: MatchAcceptance): boolean {
        if (this.#evasion) {
            let found = false;
            this.scan(text, () => { found = true; return false; }, false, false, accept);
            return found;
        }
        if (!text.length || !this.#dictionary.size) return false;
        if (this.#longWord(text)) return false;
        const warm = this.#native?.censorPattern ?? this.#native?.pattern ?? ((this.#native?.tokenWork ?? 0) >= PATTERN_WARMUP);
        const value = warm || this.#normalization !== 'standard' ? text : text.toLowerCase();
        const native = this.#nativeFor(text, !!warm, warm ? undefined : value);
        if (native === CLEAN) return false;
        if (native instanceof UnicodeView) {
            let found = false;
            native.scan(() => { found = true; return false; }, accept?.make(text));
            return found;
        }
        if (native) {
            if (accept && warm) {
                const base = native.censorPattern ?? this.#pattern(native);
                const pattern = this.#inline(native, accept, !!native.censorPattern) ?? base;
                pattern.lastIndex = 0;
                if (pattern !== base) return pattern.test(text);
                const check = accept.make(text);
                for (let hit = pattern.exec(text); hit; hit = pattern.exec(text)) if (check(hit.index, hit.index + hit[0].length)) { pattern.lastIndex = 0; return true; }
                return false;
            }
            if (warm) {
                return (native.censorPattern ?? this.#pattern(native)).test(text);
            }
            native.tokenWork = (native.tokenWork ?? 0) + text.length;
            WORD_TOKENS.lastIndex = 0;
            let token: RegExpExecArray | null;
            let check: ReturnType<MatchAcceptance['make']> | undefined;
            while ((token = WORD_TOKENS.exec(value)) !== null) {
                // A word no phrase can hold is never exempt, so only the others reach the acceptance.
                if (this.#dictionary.has(token[0]) && (!accept || (accept.guard && !accept.guard.mentions(token[0])) || (check ??= accept.make(text))(token.index, token.index + token[0].length, token[0]))) return true;
            }
            return false;
        }
        let found = false;
        this.scan(text, () => { found = true; return false; }, false, true, accept);
        return found;
    }
    locate(text: string, accept?: MatchAcceptance, mode?: MaxMatchesMode): FindResult {
        const window = this.#window(mode);
        this.scan(text, (match) => window.add(match), false, false, accept, false, undefined, true, window);
        const seen = new Map<string, MatchVia>();
        const result = window.finish().map((match) => location(text, match, this.#provenance, seen));
        return (window.truncated ? Object.defineProperty(result, 'truncated', { value: true }) : result) as FindResult;
    }
    /**
     * All occurrences in source order; dictionary order breaks ties. Past maxMatches it throws a RangeError, or with
     * onMaxMatches: 'truncate' returns the first maxMatches in source order and sets `truncated`.
     */
    find(text: string, options?: FindOptions): FindResult {
        const accept = this.#acceptance(text, options);
        return this.locate(text, accept, maxMatchesMode(options?.onMaxMatches));
    }
    /** Unique found dictionary words in dictionary insertion order. */
    badwords(text: string, options?: CheckOptions): string[] { return this.names(text, this.#acceptance(text, options)); }
    /** badwords() with the call's acceptance already prepared. */
    names(text: string, accept?: MatchAcceptance): string[] {
        const found = new Set<string>();
        this.scan(text, ({ word }) => { found.add(word); return found.size < this.#dictionary.size; }, false, false, accept, true);
        return [...this.#dictionary].filter((word) => found.has(word));
    }
    /** Merged censor clusters with their contributing entries; empty when nothing matches. */
    clusters(text: string, accept?: MatchAcceptance): CensorSpan[] {
        validateText(text);
        const advanced = this.#evasion?.potential(text);
        if (!text.length || !this.#dictionary.size || (!advanced && this.#longWord(text))) return [];
        const native = advanced ? undefined : this.#nativeFor(text);
        if (native === CLEAN) return [];
        const spans = advanced ? this.#evasion!.censor(this.#normalizeInput(text), this.#mode === 'word', accept?.make(text))
            : native ? [] : this.#compileMatcher().scanCensor(this.#normalizeInput(text, true), this.#mode === 'word', accept?.make(text));
        if (native) {
            const collect = ({ word, start, end, order }: Match) => {
                spans.push({ start, end, entries: [{ word, key: word, order }] });
            };
            // Unicode views only accept independent simple whole-word matches.
            if (native instanceof UnicodeView) native.scan(collect, accept?.make(text));
            else this.scan(text, collect, false, false, accept);
        }
        return spans;
    }

    #censorCallback(text: string, replacement: (context: DetailedCensorContext) => string, accept?: MatchAcceptance, mode?: MaxMatchesMode): string {
        const spans = this.clusters(text, accept);
        if (!spans.length) return text;
        const version = this.#version;
        const within = occurrencesWithin(() => {
            if (version !== this.#version) throw new TypeError('dictionary changed during censor()');
            return this.locate(text, accept, mode);
        });
        return renderSpans(text, spans, replacement, within);
    }

    /** The fast-path decision shared by spans() and render(); undefined when nothing can match. */
    #plan(text: string, accept?: MatchAcceptance): { advanced?: boolean; native?: NativeMatcher | UnicodeView } | undefined {
        validateText(text);
        if (!text.length || !this.#dictionary.size) return;
        const advanced = this.#evasion?.potential(text);
        if (!advanced && this.#longWord(text)) return;
        const native = advanced ? undefined : this.#nativeFor(text, true);
        if (native !== CLEAN) return { advanced, native: native as NativeMatcher | UnicodeView | undefined };
    }

    /** Merged source spans of every occurrence, in source order. */
    spans(text: string, accept?: MatchAcceptance): Array<{ start: number; end: number }> {
        const plan = this.#plan(text, accept);
        return plan ? this.#cover(text, accept, plan) : [];
    }
    #cover(text: string, accept: MatchAcceptance | undefined, { advanced, native }: { advanced?: boolean; native?: NativeMatcher | UnicodeView }): Array<{ start: number; end: number }> {
        const spans: Array<{ start: number; end: number }> = [];
        if (native && !(native instanceof UnicodeView)) {
            const base = native.censorPattern ?? this.#pattern(native);
            const pattern = this.#inline(native, accept, !!native.censorPattern) ?? base;
            const check = pattern === base ? accept?.make(text) : undefined;
            pattern.lastIndex = 0;
            for (let found = pattern.exec(text); found; found = pattern.exec(text)) if (!check || check(found.index, found.index + found[0].length)) spans.push({ start: found.index, end: found.index + found[0].length });
        } else if (native) native.scan((match) => { mergeSpan(spans, match); }, accept?.make(text));
        else this.scan(text, (match) => { mergeSpan(spans, match); }, true, !accept, accept, false, advanced);
        return spans;
    }

    /** Replace merged spans in source order; adjacent occurrences stay separate. */
    censor(text: string, replacement: string | ((context: DetailedCensorContext) => string) = '***', options?: CheckOptions): string {
        const accept = this.#acceptance(text, options);
        return typeof replacement === 'function' ? this.#censorCallback(text, replacement, accept) : this.render(text, replacement, accept);
    }
    /** censor() with a string replacement and the call's acceptance already prepared. */
    render(text: string, replacement: string, accept?: MatchAcceptance): string {
        validateText(replacement);
        const plan = this.#plan(text, accept);
        if (!plan) return text;
        const { native } = plan;
        if (native && !(native instanceof UnicodeView)) {
            const base = native.censorPattern ?? this.#pattern(native);
            const pattern = this.#inline(native, accept, !!native.censorPattern) ?? base;
            // An accepted occurrence keeps its text; the callback form never interprets $ in the replacement.
            if (accept && pattern === base) {
                const check = accept.make(text);
                return text.replace(pattern, (...found: unknown[]) => {
                    const at = found[found.length - 2] as number, hit = found[0] as string;
                    return check(at, at + hit.length) ? replacement : hit;
                });
            }
            // Native replacement strings interpret $&, $1, $` and $'. Escape
            // dollars once so the public replacement remains entirely literal.
            return text.replace(pattern, replacement.includes('$') ? replacement.split('$').join('$$') : replacement);
        }
        return replaceSpans(text, this.#cover(text, accept, plan), replacement);
    }
    /**
     * Scan once for source spans, unique words, counts and censored output. `censored` always covers every match.
     * Past maxMatches it throws a RangeError, or with onMaxMatches: 'truncate' every field except `censored` and
     * `words` describes the first maxMatches occurrences in source order, and `truncated: true` is added.
     */
    analyze(text: string, options?: AnalyzeOptions): AnalysisReport {
        const accept = this.#acceptance(text, options);
        const mode = maxMatchesMode(options?.onMaxMatches);
        const replacement = options?.replacement === undefined ? '***' : options.replacement;
        if (typeof replacement !== 'function') validateText(replacement);
        const window = this.#window(mode);
        const spans: Array<{ start: number; end: number }> = [];
        const found = new Set<string>();
        const merge = typeof replacement !== 'function';
        // Without a callback, `censored` needs every span, so the scan continues past a full window (which then ignores the rest).
        this.scan(text, merge
            ? (match) => { window.add(match); found.add(match.word); mergeSpan(spans, match); }
            : (match) => window.add(match), false, false, accept, false, undefined, true, window);
        const matches = window.finish();
        // A truncating window may have seen (and ignored) more words than it kept.
        if (window.truncating || !merge) { found.clear(); for (const match of matches) found.add(match.word); }
        const seen = new Map<string, MatchVia>();
        const badwords = [...this.#dictionary].filter((word) => found.has(word));
        const censored = merge ? replaceSpans(text, spans, replacement) : this.#censorCallback(text, replacement, accept, mode);
        const result: AnalysisReport = { text, words: text.match(/\S+/gu)?.length ?? 0, censored,
            badwords, count: badwords.length, occurrenceCount: matches.length,
            locations: matches.map((match) => location(text, match, this.#provenance, seen)) };
        return window.truncated ? { ...result, truncated: true } : result;
    }
}
