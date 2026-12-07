import type { FuzzyCompiler, FuzzyPolicy } from '../fuzzy/types.ts';
import type { EvasionCompiler, EvasionPolicy } from '../evasion/types.ts';
import type { Normalization } from '../text/normalize.ts';
import type { CensorSpan } from './matcher.ts';
import type { NativePatterns } from './pattern.ts';
import { Engine, canonicalWord, validateText, wordsArray, type EngineOptions } from './engine.ts';
import { matchAcceptance, type MatchAcceptance } from './exceptions.ts';
import { matchLimitError, maxMatchesMode, type MaxMatchesMode } from './pipeline.ts';
import { occurrencesWithin } from './provenance.ts';
import { mergeSpan, renderSpans, replaceSpans } from './spans.ts';
import type { AnalysisReport, AnalyzeOptions, BadwordsOptions, CheckOptions, DetailedCensorContext, DictionaryEntry,
    FindOptions, FindResult, MatchMode } from './types.ts';

/** Distinct rules, the default one included, one checker may use at once. */
const MAX_LANES = 16;
const KEYS = ['word', 'mode', 'evasion', 'fuzzy', 'ignoreRepeatedLetters'];

export function compiler<T>(policy: unknown, symbol: string, name: string, builder: string): T {
    if (!policy || typeof policy !== 'object' || !Object.isFrozen(policy)) throw new TypeError(`${name} must be created by ${builder}()`);
    const found = Reflect.get(policy, Symbol.for(symbol)) as { version: number; compile: unknown; checkDictionary: unknown; budget: unknown } | undefined;
    if (!found || found.version !== 2 || typeof found.compile !== 'function' || typeof found.checkDictionary !== 'function' || typeof found.budget !== 'function')
        throw new TypeError(`${name} must be created by ${builder}()`);
    return found as T;
}

/** What a word is matched with. Two words share a lane (one Engine) exactly when their rules are the same. */
export interface Rule {
    mode: MatchMode;
    repeats: boolean;
    evasion?: EvasionCompiler;
    fuzzy?: FuzzyCompiler;
    evasionPolicy?: EvasionPolicy;
    fuzzyPolicy?: FuzzyPolicy;
}
/** The checker-level rule plus what every lane shares. */
export interface Base extends Rule {
    normalization: Normalization;
    maxMatches: number;
    onMaxMatches: MaxMatchesMode;
    presets?: NativePatterns;
}
/** `rule` is set only when the entry names at least one option. */
export interface Item { word: string; rule?: Rule }

const same = (a: Rule, b: Rule): boolean => a.mode === b.mode && a.repeats === b.repeats && a.evasion === b.evasion && a.fuzzy === b.fuzzy;

export function spawn(base: Base, rule: Rule, options: EngineOptions): Engine {
    return new Engine(options, rule.mode, base.normalization, rule.repeats, base.maxMatches, base.onMaxMatches, rule.evasion, rule.fuzzy, base.presets);
}

function parseItem(input: unknown, base: Base): Item {
    if (typeof input === 'string') return { word: input };
    if (!input || typeof input !== 'object' || Array.isArray(input) || ![Object.prototype, null].includes(Object.getPrototypeOf(input)))
        throw new TypeError('dictionary entries must be strings or entry objects');
    const entry: Record<string, unknown> = Object.create(null);
    for (const key of Reflect.ownKeys(input)) {
        if (typeof key !== 'string' || !KEYS.includes(key)) throw new TypeError(`Unknown dictionary entry option: ${String(key)}`);
        entry[key] = Reflect.get(input, key);
    }
    const { word, mode, evasion, fuzzy, ignoreRepeatedLetters: repeats } = entry;
    if (typeof word !== 'string') throw new TypeError('dictionary entry word must be a string');
    if (mode === undefined && evasion === undefined && fuzzy === undefined && repeats === undefined) return { word };
    if (mode !== undefined && mode !== 'word' && mode !== 'substring') throw new TypeError('invalid matching mode');
    if (repeats !== undefined && typeof repeats !== 'boolean') throw new TypeError('ignoreRepeatedLetters must be a boolean');
    const rule: Rule = { ...base };
    if (mode) rule.mode = mode as MatchMode;
    if (repeats !== undefined) rule.repeats = repeats;
    if (evasion !== undefined) {
        rule.evasion = evasion === false ? undefined : compiler<EvasionCompiler>(evasion, 'indonesian-badwords.evasion.v2', 'evasion', 'boundedEvasion');
        rule.evasionPolicy = evasion === false ? undefined : evasion as EvasionPolicy;
    }
    if (fuzzy !== undefined) {
        rule.fuzzy = fuzzy === false ? undefined : compiler<FuzzyCompiler>(fuzzy, 'indonesian-badwords.fuzzy.v2', 'fuzzy', 'boundedFuzzy');
        rule.fuzzyPolicy = fuzzy === false ? undefined : fuzzy as FuzzyPolicy;
    }
    if (rule.repeats && rule.evasion) throw new TypeError('bounded evasion cannot use unlimited ignoreRepeatedLetters');
    return { word, rule };
}

export function parseItems(input: unknown, base: Base): Item[] {
    if (typeof input === 'string' || (input && typeof input === 'object' && !Array.isArray(input))) return [parseItem(input, base)];
    if (!Array.isArray(input)) throw new TypeError('dictionary words must be a string, an entry object or an array of them');
    return input.map((item) => parseItem(item, base));
}

interface Lane { engine: Engine; rule: Rule; count: number }

/** A checker whose words use more than one rule: one Engine per rule, merged here in global insertion order. */
export class Lanes {
    #lanes: Lane[];
    readonly #owner: Map<string, Lane>;
    readonly #base: Base;
    #ranks: Map<string, number> | undefined;
    #generation = 0;

    /** Lane 0 is the checker's own rule and always exists. `owner` lists every word in global insertion order. */
    constructor(base: Base, lanes: Lane[], owner: Map<string, Lane>) {
        this.#base = base;
        this.#lanes = lanes;
        this.#owner = owner;
    }

    /** One lane holding the whole dictionary of `engine`. */
    static seed(base: Base, engine: Engine): Lanes {
        const lane: Lane = { engine, rule: base, count: 0 };
        const owner = new Map<string, Lane>();
        for (const word of engine.dict) { owner.set(word, lane); lane.count++; }
        return new Lanes(base, [lane], owner);
    }

    /** The words of validated constructor entries, spread over lanes; lane 0 is `engine`, built from the first rule's words. */
    static build(base: Base, options: BadwordsOptions, items: readonly Item[]): { engine: Engine; lanes: Lanes } {
        const placed = Lanes.#place(base, items, new Map());
        const rules: Rule[] = [base];
        const words: string[][] = [[]];
        for (const { word, rule } of placed.values()) {
            let at = rules.findIndex((known) => same(known, rule));
            if (at < 0) {
                if (rules.length >= MAX_LANES) throw new RangeError(`A checker supports at most ${MAX_LANES} distinct entry rules`);
                at = rules.push(rule) - 1;
                words.push([]);
            }
            words[at].push(word);
        }
        const lanes = rules.map((rule, at): Lane => ({ engine: undefined as unknown as Engine, rule, count: words[at].length }));
        lanes[0].engine = spawn(base, base, { allowPhrases: options.allowPhrases, dictionary: words[0] });
        for (let at = 1; at < lanes.length; at++) lanes[at].engine = spawn(base, rules[at], { dictionary: words[at] });
        const owner = new Map<string, Lane>();
        for (const [key, { rule }] of placed) owner.set(key, lanes[rules.findIndex((known) => same(known, rule))]);
        return { engine: lanes[0].engine, lanes: new Lanes(base, lanes, owner) };
    }

    /** Canonical word to its first spelling and rule; the same word under two different rules is an error. */
    static #place(base: Base, items: readonly Item[], known: ReadonlyMap<string, unknown>, specified?: Set<string>): Map<string, { word: string; rule: Rule }> {
        const placed = new Map<string, { word: string; rule: Rule }>();
        for (const item of items) {
            const key = known.has(item.word) ? item.word : canonicalWord(item.word, base.normalization);
            if (!key) continue;
            const rule = item.rule ?? base;
            const prior = placed.get(key);
            if (prior && !same(prior.rule, rule)) throw new TypeError(`dictionary word "${key}" is listed with different rules`);
            if (!prior) placed.set(key, { word: item.word, rule });
            if (item.rule) specified?.add(key);
        }
        return placed;
    }

    get size(): number { return this.#lanes.length; }
    get dict(): string[] { return [...this.#owner.keys()]; }
    get entries(): readonly DictionaryEntry[] {
        const base = this.#base;
        return Object.freeze([...this.#owner].map(([word, { rule }]) => Object.freeze({
            word,
            ...(rule.mode !== base.mode && { mode: rule.mode }),
            ...(rule.evasion !== base.evasion && { evasion: rule.evasionPolicy ?? false }),
            ...(rule.fuzzy !== base.fuzzy && { fuzzy: rule.fuzzyPolicy ?? false }),
            ...(rule.repeats !== base.repeats && { ignoreRepeatedLetters: rule.repeats })
        })));
    }

    #rank(): Map<string, number> {
        return this.#ranks ??= new Map([...this.#owner.keys()].map((word, index) => [word, index]));
    }
    #changed(): void {
        this.#ranks = undefined;
        this.#generation++;
        this.#lanes = this.#lanes.filter((lane, at) => !at || lane.count);
        this.#lanes[0].engine.bump();
    }

    add(input: unknown): void {
        const items = parseItems(input, this.#base);
        const specified = new Set<string>();
        const batch = Lanes.#place(this.#base, items, this.#owner, specified);
        const lanes = [...this.#lanes];
        const groups = new Map<Lane, string[]>();
        const moves: Array<[string, Lane]> = [];
        const created: Lane[] = [];
        for (const [key, { word, rule }] of batch) {
            const current = this.#owner.get(key);
            if (current && (!specified.has(key) || same(current.rule, rule))) { batch.delete(key); continue; }
            if (current) moves.push([key, current]);
            let lane = lanes.find((known) => same(known.rule, rule));
            if (!lane) {
                if (lanes.length >= MAX_LANES) throw new RangeError(`A checker supports at most ${MAX_LANES} distinct entry rules`);
                lanes.push(lane = { engine: undefined as unknown as Engine, rule, count: 0 });
                created.push(lane);
            }
            const group = groups.get(lane) ?? [];
            group.push(word);
            groups.set(lane, group);
        }
        const done: Array<[Engine, string[]]> = [];
        try {
            for (const [lane, words] of groups) {
                if (created.includes(lane)) lane.engine = spawn(this.#base, lane.rule, { dictionary: words });
                else {
                    lane.engine.addWords(words);
                    done.push([lane.engine, words.map((word) => this.#key(word))]);
                }
            }
        } catch (error) {
            // Nothing failed after a lane applied anything it could not undo: new words only ever sit at the end.
            for (const [engine, keys] of done.reverse()) engine.removeWords(keys);
            throw error;
        }
        for (const [key, from] of moves) { from.engine.removeWords(key); from.count--; this.#owner.delete(key); }
        this.#lanes = lanes;
        for (const [key, { rule }] of batch) {
            const lane = lanes.find((known) => same(known.rule, rule))!;
            this.#owner.set(key, lane);
            lane.count++;
        }
        this.#changed();
    }

    #key(word: string): string { return this.#owner.has(word) ? word : canonicalWord(word, this.#base.normalization); }

    remove(input: unknown): void {
        const words = wordsArray(input as string | readonly string[]);
        for (const lane of this.#lanes) lane.engine.removeWords(words);
        for (const word of words) {
            const key = this.#key(word);
            const lane = this.#owner.get(key);
            if (lane) { lane.count--; this.#owner.delete(key); }
        }
        this.#changed();
    }

    #accept(text: string, options?: CheckOptions): MatchAcceptance | undefined {
        for (const { engine } of this.#lanes) engine.prepare(text);
        const allowed = this.#lanes[0].engine.allowed;
        if (options === undefined && !allowed) return;
        validateText(text);
        return matchAcceptance(text, options, allowed);
    }

    flag(text: string, options?: CheckOptions): boolean {
        validateText(text);
        const accept = this.#accept(text, options);
        for (const { engine } of this.#lanes) if (engine.test(text, accept)) return true;
        return false;
    }

    /** Each lane keeps its own first maxMatches, so the merged first maxMatches is among them. */
    #locate(text: string, accept: MatchAcceptance | undefined, mode: MaxMatchesMode | undefined): FindResult {
        const parts = this.#lanes.map(({ engine }) => engine.locate(text, accept, mode)).filter((part) => part.length);
        if (parts.length < 2) return parts[0] ?? [] as unknown as FindResult;
        const rank = this.#rank();
        const all = parts.flat() as FindResult;
        let truncated = parts.some((part) => part.truncated);
        all.sort((a, b) => a.index - b.index || rank.get(a.word)! - rank.get(b.word)! || a.end - b.end);
        if (all.length > this.#base.maxMatches) {
            if ((mode ?? this.#base.onMaxMatches) !== 'truncate') throw matchLimitError();
            all.length = this.#base.maxMatches;
            truncated = true;
        }
        return (truncated ? Object.defineProperty(all, 'truncated', { value: true }) : all) as FindResult;
    }

    find(text: string, options?: FindOptions): FindResult {
        const accept = this.#accept(text, options);
        return this.#locate(text, accept, maxMatchesMode(options?.onMaxMatches));
    }

    badwords(text: string, options?: CheckOptions): string[] {
        const accept = this.#accept(text, options);
        const found = new Set<string>();
        for (const { engine } of this.#lanes) for (const word of engine.names(text, accept)) found.add(word);
        return this.dict.filter((word) => found.has(word));
    }

    #callback(text: string, replacement: (context: DetailedCensorContext) => string, accept?: MatchAcceptance, mode?: MaxMatchesMode): string {
        validateText(text);
        const rank = this.#rank();
        const all: CensorSpan[] = [];
        for (const { engine } of this.#lanes) {
            for (const { start, end, entries } of engine.clusters(text, accept)) {
                all.push({ start, end, entries: entries.map(({ word, key }) => ({ word, key, order: rank.get(word)! })) });
            }
        }
        all.sort((a, b) => a.start - b.start || a.end - b.end);
        const spans: CensorSpan[] = [];
        for (const span of all) {
            const last = spans[spans.length - 1];
            if (!last || span.start >= last.end) { spans.push(span); continue; }
            last.end = Math.max(last.end, span.end);
            for (const entry of span.entries) last.entries.push(entry);
        }
        if (!spans.length) return text;
        const generation = this.#generation;
        const within = occurrencesWithin(() => {
            if (generation !== this.#generation) throw new TypeError('dictionary changed during censor()');
            return this.#locate(text, accept, mode);
        });
        return renderSpans(text, spans, replacement, within);
    }

    #censor(text: string, replacement: string | ((context: DetailedCensorContext) => string), accept?: MatchAcceptance, mode?: MaxMatchesMode): string {
        if (typeof replacement === 'function') return this.#callback(text, replacement, accept, mode);
        validateText(text);
        validateText(replacement);
        if (!text.length) return text;
        // A lane that matches alone renders through its own native path; only overlapping lanes need merged spans.
        const hit = this.#lanes.filter(({ engine }) => engine.test(text, accept));
        if (hit.length < 2) return hit[0] ? hit[0].engine.render(text, replacement, accept) : text;
        const spans: Array<{ start: number; end: number }> = [];
        for (const span of hit.flatMap(({ engine }) => engine.spans(text, accept)).sort((a, b) => a.end - b.end || a.start - b.start)) mergeSpan(spans, span);
        return replaceSpans(text, spans, replacement);
    }

    censor(text: string, replacement: string | ((context: DetailedCensorContext) => string) = '***', options?: CheckOptions): string {
        return this.#censor(text, replacement, this.#accept(text, options));
    }

    analyze(text: string, options?: AnalyzeOptions): AnalysisReport {
        const accept = this.#accept(text, options);
        const mode = maxMatchesMode(options?.onMaxMatches);
        const replacement = options?.replacement === undefined ? '***' : options.replacement;
        if (typeof replacement !== 'function') validateText(replacement);
        const locations = this.#locate(text, accept, mode);
        const found = new Set(locations.map((location) => location.word));
        const badwords = this.dict.filter((word) => found.has(word));
        const censored = this.#censor(text, replacement, accept, mode);
        const result: AnalysisReport = { text, words: text.match(/\S+/gu)?.length ?? 0, censored,
            badwords, count: badwords.length, occurrenceCount: locations.length, locations: [...locations] };
        return locations.truncated ? { ...result, truncated: true } : result;
    }
}
