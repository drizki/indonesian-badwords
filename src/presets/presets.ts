import { Badwords } from '../index.ts';
import type { BadwordsOptions, DictionaryInput, MaxMatchesMode } from '../index.ts';
import { boundedEvasion, latinLookalikes, type EvasionOptions } from '../evasion/policy.ts';
import { boundedFuzzy, type FuzzyOptions } from '../fuzzy/policy.ts';
import { entriesFor, entriesFrom, selectDictionary, type DictionarySelection, type Severity } from '../dictionary/metadata.ts';
import { defaultAllowPhrases } from '../dictionary/guards.ts';

export type { MaxMatchesMode } from '../index.ts';

/** The same frozen array as the guard list of the default checker: one source, not a second list. */
export const commonFalsePositives: readonly string[] = defaultAllowPhrases;

export type PresetName = 'conservative' | 'reviewed' | 'expanded' | 'chat' | 'child-safe' | 'strict';
export const presetNames: readonly PresetName[] = Object.freeze(['conservative', 'reviewed', 'expanded', 'chat', 'child-safe', 'strict']);

/** The only options `createChecker` accepts. Everything else is tuned on the returned checker. */
export interface PresetCheckerOptions {
    readonly maxMatches?: number;
    readonly onMaxMatches?: MaxMatchesMode;
}

/** Frozen, documented settings of a preset. Nothing here is shared mutable state. */
export interface PresetDescription {
    readonly name: PresetName;
    readonly summary: string;
    readonly dictionary: {
        readonly selection: DictionarySelection;
        /** Words removed from the selection so the policy is no broader than the default list. */
        readonly excluded: readonly string[];
        readonly words: number;
        /** Words matched inside longer text (a per-entry rule); every other word matches whole words. */
        readonly substringWords: readonly string[];
        /** Words with fewer letters than this carry the per-entry rule `fuzzy: false`; null when the preset has no fuzzy matching. */
        readonly fuzzyOffBelow: number | null;
        /** Words that carry the per-entry rule `evasion: false`, because folding builds them from ordinary text (`per 3k`, `P3K ok`). */
        readonly evasionOffWords: readonly string[];
    };
    readonly mode: 'word';
    readonly normalization: 'standard';
    /** The settings given to `boundedEvasion`, limits included; null when evasion is off. */
    readonly evasion: EvasionOptions | null;
    /** The settings given to `boundedFuzzy`, limits included; null when fuzzy matching is off. */
    readonly fuzzy: FuzzyOptions | null;
    /** The literal allow phrases (`commonFalsePositives`). */
    readonly allowPhrases: readonly string[];
    readonly maxMatches: number;
    readonly onMaxMatches: MaxMatchesMode;
    /** How the preset is meant to be gated with `classify()`, or null when it names no gate. */
    readonly classifyGate: string | null;
    /** The dictionary exactly as the checker receives it: a word, or a word with its own rule. */
    readonly entries: readonly DictionaryInput[];
    /** Complete checker options, so `new Badwords({ ...describePreset(name).options, maxMatches })` rebuilds the preset. */
    readonly options: Readonly<BadwordsOptions>;
}

const evasionLimits = { maxInputLength: 1_000_000, maxStates: 4096, maxSteps: 10_000_000, maxCompileStates: 65_536, maxDictionaryLength: 1_000_000 };
const fuzzyLimits = { ...evasionLimits, maxIndexPostings: 250_000, maxCandidates: 100_000, maxStateCells: 1_000_000 };
const chatEvasion: EvasionOptions = {
    minLength: 4,
    separators: { characters: [' ', '.', '_', '-'], maxGap: 1, maxTotal: 8 },
    repetitions: { maxExtraPerLetter: 2, maxTotal: 8 },
    confusables: { mappings: latinLookalikes, maxTotal: 2 },
    limits: evasionLimits
};
const childFuzzy: FuzzyOptions = { model: 'osa', maxEdits: 1, minLength: 7, limits: fuzzyLimits };
const fuzzyOffBelow = 7;
const reviewedSelection: DictionarySelection = { profiles: ['reviewed-core'] };
const expandedSelection: DictionarySelection = { profiles: ['reviewed-core', 'reviewed-contextual'] };
/** In reviewed-core but not in the default list: left out where the policy must be no broader than the default. */
const narrower = ['nggatheli', 'perek', 'modar'] as const;

/** Short words that separators plus digit folding find in ordinary text: `per 3k`, `P3K ok`, `mod AR`. Matched as written only. */
const evasionOff: readonly string[] = ['perek', 'modar', 'pekok'];

interface Spec {
    readonly summary: string;
    readonly selection: DictionarySelection;
    readonly excluded: readonly string[];
    readonly evasion?: EvasionOptions;
    readonly fuzzy?: FuzzyOptions;
    /** Words of this selection matched in substring mode (with `fuzzy: false` when the preset has a fuzzy policy). */
    readonly substring?: DictionarySelection;
    /** Words shorter than this get the per-entry rule `fuzzy: false`, which is also faster than a minLength alone. */
    readonly fuzzyOffBelow?: number;
    readonly classifyGate?: string;
}
const classifyGate = 'Treat a classify() level of mild or above as blocked. unrated and unclassified are not clean: send them to review.';
const specs: Readonly<Record<PresetName, Spec>> = {
    conservative: {
        summary: 'Reviewed-core words with a rated severity of 2 or higher; whole words, guards on, no evasion, no fuzzy matching.',
        selection: { profiles: ['reviewed-core'], minSeverity: 2 }, excluded: narrower
    },
    reviewed: {
        summary: 'All reviewed-core words; whole words, guards on, no evasion, no fuzzy matching. The suggested starting point.',
        selection: reviewedSelection, excluded: narrower
    },
    expanded: {
        summary: 'Reviewed-core plus contextual words; whole words, guards on, no evasion, no fuzzy matching.',
        selection: expandedSelection, excluded: []
    },
    chat: {
        summary: 'The expanded list with bounded separator, repetition and look-alike evasion; guards on, no fuzzy matching.',
        selection: expandedSelection, excluded: [], evasion: chatEvasion
    },
    'child-safe': {
        summary: 'The chat policy plus substring matching for severity-4 words. No fuzzy matching. Gate results with classify() at mild and above.',
        selection: expandedSelection, excluded: [], evasion: chatEvasion,
        substring: { profiles: expandedSelection.profiles, minSeverity: 4 }, classifyGate
    },
    strict: {
        summary: 'The child-safe policy plus leetspeak folding across separators (g-0-b-l-0-k) and bounded OSA fuzzy matching for words of seven or more letters (shorter words carry fuzzy: false). More matches, higher cost and a higher chance of false positives; not a more correct policy.',
        selection: expandedSelection, excluded: [], evasion: { ...chatEvasion, leetspeak: { maxTotal: 3 } }, fuzzy: childFuzzy,
        substring: { profiles: expandedSelection.profiles, minSeverity: 4 }, fuzzyOffBelow, classifyGate
    }
};

function copy<T>(value: T): T {
    if (Array.isArray(value)) return value.map(copy) as T;
    if (value !== null && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, copy(item)])) as T;
    return value;
}
function deepFreeze<T>(value: T): T {
    if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
        for (const item of Object.values(value)) deepFreeze(item);
        Object.freeze(value);
    }
    return value;
}

const resolved = new Map<PresetName, PresetDescription>();

function resolve(name: PresetName): PresetDescription {
    const cached = resolved.get(name);
    if (cached) return cached;
    const spec = specs[name];
    const skip = new Set<string>(spec.excluded);
    const words = selectDictionary(spec.selection).filter((word) => !skip.has(word));
    const substring = spec.substring ? entriesFor(spec.substring, spec.fuzzy ? { mode: 'substring', fuzzy: false } : { mode: 'substring' }).filter(({ word }) => !skip.has(word)) : [];
    const substringByWord = new Map(substring.map((entry) => [entry.word, entry]));
    const short = spec.fuzzyOffBelow === undefined ? new Map<string, DictionaryInput>()
        : new Map(entriesFrom(words.filter((word) => [...word].length < spec.fuzzyOffBelow!), { fuzzy: false }).map((entry) => [entry.word, entry]));
    const literal = new Map(entriesFrom(spec.evasion ? words.filter((word) => evasionOff.includes(word)) : [],
        spec.fuzzy ? { evasion: false, fuzzy: false } : { evasion: false }).map((entry) => [entry.word, entry]));
    const entries = Object.freeze(words.map((word): DictionaryInput => substringByWord.get(word) ?? literal.get(word) ?? short.get(word) ?? word));
    const evasion = spec.evasion && boundedEvasion(spec.evasion);
    const fuzzy = spec.fuzzy && boundedFuzzy(spec.fuzzy);
    const options: BadwordsOptions = {
        dictionary: entries, allowPhrases: commonFalsePositives, mode: 'word', normalization: 'standard', maxMatches: 10_000, onMaxMatches: 'throw' as const,
        ...(evasion && { evasion }), ...(fuzzy && { fuzzy })
    };
    const settings = deepFreeze({
        name, summary: spec.summary,
        dictionary: { selection: copy(spec.selection), excluded: [...spec.excluded], words: entries.length, substringWords: substring.map(({ word }) => word), fuzzyOffBelow: spec.fuzzyOffBelow ?? null, evasionOffWords: [...literal.keys()] },
        mode: 'word' as const, normalization: 'standard' as const,
        evasion: spec.evasion ? copy(spec.evasion) : null, fuzzy: spec.fuzzy ? copy(spec.fuzzy) : null,
        allowPhrases: commonFalsePositives, maxMatches: 10_000, onMaxMatches: 'throw' as const,
        classifyGate: spec.classifyGate ?? null, entries
    });
    // The compiled policies are opaque and immutable already; only the options object itself is frozen here.
    const description: PresetDescription = Object.freeze({ ...settings, options: Object.freeze(options) });
    resolved.set(name, description);
    return description;
}

function known(name: unknown): PresetName {
    if (typeof name !== 'string' || !presetNames.includes(name as PresetName)) {
        throw new TypeError(`Unknown preset: ${typeof name === 'string' ? JSON.stringify(name) : typeof name}. Expected one of ${presetNames.join(', ')}`);
    }
    return name as PresetName;
}

/** Frozen settings of a preset: dictionary selection, normalization, evasion and fuzzy settings, allow phrases and budgets. Always the same frozen object. */
export function describePreset(name: PresetName): PresetDescription {
    return resolve(known(name));
}

/**
 * A new, isolated `Badwords` for the named policy. Each call builds fresh options; only immutable data (the frozen
 * entry list, the allow phrases and the compiled policies) is shared. Tune the returned checker with `addWords` and
 * `removeWords`, or build your own from `describePreset(name).entries`.
 */
export function createChecker(name: PresetName, options?: PresetCheckerOptions): Badwords {
    const preset = known(name);
    if (options !== undefined) {
        if (options === null || typeof options !== 'object' || Array.isArray(options)
            || ![Object.prototype, null].includes(Object.getPrototypeOf(options))) throw new TypeError('options must be a plain object');
        for (const key of Reflect.ownKeys(options)) {
            if (key !== 'maxMatches' && key !== 'onMaxMatches') throw new TypeError(`Unknown preset option: ${String(key)}`);
        }
    }
    return new Badwords({
        ...resolve(preset).options,
        ...(options?.maxMatches !== undefined && { maxMatches: options.maxMatches }),
        ...(options?.onMaxMatches !== undefined && { onMaxMatches: options.onMaxMatches })
    });
}
