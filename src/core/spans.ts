import type { CensorSpan, Match } from './matcher.ts';
import { describe, type MatchVia, type ProvenanceSettings } from './provenance.ts';
import type { DetailedCensorContext, MatchedLocation } from './types.ts';

export function location(text: string, match: Match, settings: ProvenanceSettings, seen: Map<string, MatchVia>): MatchedLocation {
    const source = text.slice(match.start, match.end);
    let via: MatchVia | undefined;
    // Without a scanner trace, via depends only on the surface and the word; dense inputs repeat both.
    if (match.trace || source === match.word) via = describe(source, match, settings);
    else {
        const key = match.word + '\0' + source;
        via = seen.get(key);
        if (!via) seen.set(key, via = describe(source, match, settings));
    }
    return { word: match.word, index: match.start, end: match.end, match: source, via };
}
export function mergeSpan(spans: Array<{ start: number; end: number }>, match: { start: number; end: number }): void {
    let { start, end } = match;
    // End-ordered scanner results can subsume several prior spans.
    while (spans.length && start < spans[spans.length - 1].end) {
        const previous = spans.pop()!;
        start = Math.min(start, previous.start);
        end = Math.max(end, previous.end);
    }
    spans.push({ start, end });
}
export function replaceSpans(text: string, spans: readonly { start: number; end: number }[], replacement: string): string {
    const pieces: string[] = [];
    let index = 0;
    for (const span of spans) {
        pieces.push(text.slice(index, span.start), replacement);
        index = span.end;
    }
    pieces.push(text.slice(index));
    return pieces.join('');
}
/** Calls a censor callback for each cluster; `within` lists the occurrences behind a span. */
export function renderSpans(text: string, spans: readonly CensorSpan[], replacement: (context: DetailedCensorContext) => string,
    within: (span: { readonly index: number; readonly end: number }) => unknown): string {
    const pieces: string[] = [];
    let index = 0;
    for (const span of spans) {
        const words = Object.freeze(span.entries.sort((a, b) => a.order - b.order).map((entry) => entry.word));
        const context = { text, index: span.start, end: span.end, match: text.slice(span.start, span.end), words };
        // A closure, not a this-bound method, so destructured callbacks work.
        Object.defineProperty(context, 'occurrences', { value: () => within(context) });
        const value = replacement(Object.freeze(context) as DetailedCensorContext);
        if (typeof value !== 'string') throw new TypeError('censor callback must return a string');
        pieces.push(text.slice(index, span.start), value);
        index = span.end;
    }
    pieces.push(text.slice(index));
    return pieces.join('');
}
