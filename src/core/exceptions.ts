import type { CheckOptions, IgnoreRange } from '../index.ts';
import { Matcher } from './matcher.ts';
import { defaultAllowPhrases } from '../dictionary/guards.ts';
import { normalizeLiteral, sourceBoundaryChecker, trimDictionaryWord, type Normalization } from '../text/normalize.ts';

const ASCII = /^[\x00-\x7f]*$/;
/** `word` is the dictionary entry when the span is that entry's own exact text. */
export type MatchCheck = (start: number, end: number, word?: string) => boolean;
/** What a call must honor: `make` binds it to the text. `guard` is set when only the built-in phrases can reject. */
export interface MatchAcceptance { readonly guard?: AllowedPhrases; make(text: string): MatchCheck }

/** Literal allow phrases have their own immutable, dictionary-independent matcher. */
export class AllowedPhrases {
    readonly #matcher: Matcher;
    readonly #keys: string;
    readonly #normalization: Normalization;
    readonly #table: Uint8Array | undefined;
    readonly #words = new Map<string, boolean>();
    readonly acceptance: MatchAcceptance = { guard: this, make: (text) => checkFor(text, undefined, this) };

    constructor(phrases: readonly string[], normalization: Normalization) {
        const keys = new Set<string>();
        for (const phrase of phrases) {
            if (typeof phrase !== 'string') throw new TypeError('allowPhrases entries must be strings');
            const key = trimDictionaryWord(normalizeLiteral(trimDictionaryWord(phrase), normalization).text);
            if (!key) throw new RangeError('allowPhrases entries must contain literal text');
            keys.add(key);
        }
        this.#normalization = normalization;
        this.#keys = [...keys].join('\0');
        const letters = new Set<string>();
        for (const char of this.#keys) if (char > '\0' && char < '\x80') { letters.add(char); if (normalization === 'standard') letters.add(char.toUpperCase()); }
        this.#table = ASCII.test(this.#keys) ? new Uint8Array(128).map((_, code) => Number(letters.has(String.fromCharCode(code)))) : undefined;
        this.#matcher = new Matcher([...keys].map((key, order) => ({ key, word: key, order })));
    }

    /**
     * False only when the span's own literal text is no part of any phrase, so no phrase region can contain it and the
     * whole-text containment scan is skipped. A valid span ends on source boundaries, so its units normalize on their own.
     */
    covers(span: string): boolean {
        return this.#keys.includes(ASCII.test(span) ? (this.#normalization === 'standard' ? span.toLowerCase() : span) : normalizeLiteral(span, this.#normalization).text);
    }

    get normalization(): Normalization { return this.#normalization; }
    /** The normalized phrases. */
    get phrases(): string[] { return this.#keys.split('\0'); }

    /** False when a span's own ASCII characters already rule out every phrase (a digit, or a letter no phrase has), without slicing it. */
    mayCover(text: string, start: number, end: number): boolean {
        const table = this.#table;
        if (table) for (let at = start; at < end; at++) {
            let code = text.charCodeAt(at);
            // Standard folding turns a fullwidth form into its ASCII letter.
            if (code >= 0xff01 && code <= 0xff5e && this.#normalization === 'standard') code -= 0xfee0;
            if (code < 128 && !table[code]) return false;
        }
        return true;
    }

    /** Whether a dictionary entry's exact text can sit inside a phrase; an entry that cannot is never exempt as itself. */
    mentions(word: string): boolean {
        let known = this.#words.get(word);
        if (known === undefined) this.#words.set(word, known = this.#keys.includes(word));
        return known;
    }

    containment(text: string): MatchCheck {
        const spans: IgnoreRange[] = [];
        this.#matcher.scan(normalizeLiteral(text, this.#normalization), true, ({ start, end }) => {
            // End-ordered occurrences can discard individually contained spans.
            // Never union overlaps: two phrases cannot grant a larger exemption.
            while (spans.length && spans[spans.length - 1].index >= start) spans.pop();
            if (!spans.length || spans[spans.length - 1].end < end) spans.push({ index: start, end });
        }, true);
        return (start, end) => {
            let low = 0;
            let high = spans.length;
            while (low < high) {
                const middle = (low + high) >>> 1;
                if (spans[middle].index <= start) low = middle + 1;
                else high = middle;
            }
            return low > 0 && spans[low - 1].end >= end;
        };
    }
}

/** The built-in guards: the default dictionary's literal phrases. */
export function guardPhrases(normalization: Normalization): AllowedPhrases {
    return new AllowedPhrases(defaultAllowPhrases, normalization);
}

export function compileAllowedPhrases(phrases: readonly string[] | undefined,
    normalization: Normalization): AllowedPhrases | undefined {
    if (phrases === undefined) return;
    if (!Array.isArray(phrases)) throw new TypeError('allowPhrases must be an array of strings');
    return phrases.length ? new AllowedPhrases(phrases, normalization) : undefined;
}

function ignoredRanges(text: string, options: CheckOptions | undefined): IgnoreRange[] | undefined {
    if (options === undefined) return;
    if (!options || typeof options !== 'object' || Array.isArray(options)) {
        throw new TypeError('check options must be an object');
    }
    const input = options.ignoreRanges;
    if (input === undefined) return;
    if (!Array.isArray(input)) throw new TypeError('ignoreRanges must be an array');
    if (!input.length) return;
    const copied: IgnoreRange[] = [];
    for (const range of input) {
        if (!range || typeof range !== 'object' || Array.isArray(range)) {
            throw new TypeError('ignoreRanges entries must be objects');
        }
        const { index, end } = range;
        if (typeof index !== 'number' || typeof end !== 'number') {
            throw new TypeError('ignoreRanges bounds must be numbers');
        }
        if (!Number.isInteger(index) || !Number.isInteger(end) || index < 0 || end < index || end > text.length) {
            throw new RangeError('ignoreRanges bounds must be integers within the input');
        }
        copied.push({ index, end });
    }
    const boundary = sourceBoundaryChecker(text);
    for (const { index, end } of copied) {
        if (!boundary(index) || !boundary(end)) {
            throw new RangeError('ignoreRanges bounds must be complete source grapheme boundaries');
        }
    }
    copied.sort((a, b) => a.index - b.index || a.end - b.end);
    const union: IgnoreRange[] = [];
    for (const range of copied) {
        if (range.index === range.end) continue;
        const previous = union[union.length - 1];
        if (previous && range.index <= previous.end) {
            union[union.length - 1] = { index: previous.index, end: Math.max(previous.end, range.end) };
        } else union.push(range);
    }
    return union.length ? union : undefined;
}

function checkFor(text: string, ranges: IgnoreRange[] | undefined, allowed: AllowedPhrases | undefined): MatchCheck {
    let contained: MatchCheck | undefined;
    let seen: Map<string, boolean> | undefined;
    // Normalizing a non-ASCII span is the costly part, and dense text repeats spellings: answer each once after a few calls.
    let calls = 0;
    const possible = (span: string): boolean => {
        if (++calls < 8 && ASCII.test(span)) return allowed!.covers(span);
        seen ??= new Map();
        let maybe = seen.get(span);
        if (maybe === undefined) seen.set(span, maybe = allowed!.covers(span));
        return maybe;
    };
    return (start, end, word) => {
        if (ranges) {
            let low = 0;
            let high = ranges.length;
            while (low < high) {
                const middle = (low + high) >>> 1;
                if (ranges[middle].end <= start) low = middle + 1;
                else high = middle;
            }
            if (low < ranges.length && ranges[low].index < end) return false;
        }
        if (allowed && (word === undefined || allowed.mentions(word)) && allowed.mayCover(text, start, end) && possible(text.slice(start, end))) {
            contained ??= allowed.containment(text);
            if (contained(start, end)) return false;
        }
        return true;
    };
}

/** Prepare source exceptions once; with only phrases to honor, the handle is shared and nothing is built until a guarded word matches. */
export function matchAcceptance(text: string, options: CheckOptions | undefined,
    allowed: AllowedPhrases | undefined): MatchAcceptance | undefined {
    if (options === undefined) return allowed?.acceptance;
    const ranges = ignoredRanges(text, options);
    if (!ranges) return allowed?.acceptance;
    let check: MatchCheck | undefined;
    return { make: (bound) => check ??= checkFor(bound, ranges, allowed) };
}
