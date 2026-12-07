import type { Match } from './matcher.ts';
import { describe, type MatchVia, type ProvenanceSettings } from './provenance.ts';
import type { MatchedLocation } from './types.ts';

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
export function mergeSpan(spans: Array<{ start: number; end: number }>, match: Match): void {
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
