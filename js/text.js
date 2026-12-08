// Pure token resolution for the story-forgets system.
// Tokens have the form {{cardId:Shown|Fallback}}.

const STORY_TOKEN_PATTERN = /\{\{([a-zA-Z0-9_-]+):([^|{}]*)\|([^{}]*)\}\}/g;

/**
 * Splits story text into resolved segments, marking segments that came from
 * spent memory cards as forgotten so UI/effects can style them without DOM coupling.
 */
export function resolveStorySegments(text, memories = []) {
  if (typeof text !== "string" || text.length === 0) {
    return [];
  }

  const spentIds = new Set(
    Array.isArray(memories)
      ? memories.filter(memory => memory?.spent).map(memory => memory.id)
      : []
  );

  const segments = [];
  let lastIndex = 0;

  for (const match of text.matchAll(STORY_TOKEN_PATTERN)) {
    const [raw, cardId, shown, fallback] = match;
    const matchIndex = match.index;

    if (matchIndex > lastIndex) {
      segments.push({
        text: text.slice(lastIndex, matchIndex),
        forgotten: false
      });
    }

    const isSpent = spentIds.has(cardId);
    segments.push({
      text: isSpent ? fallback : shown,
      forgotten: isSpent,
      cardId
    });

    lastIndex = matchIndex + raw.length;
  }

  if (lastIndex < text.length) {
    segments.push({
      text: text.slice(lastIndex),
      forgotten: false
    });
  }

  return segments;
}

/**
 * Resolves {{cardId:Shown|Fallback}} tokens against the current memories list.
 * Unspent cards render Shown; spent cards render Fallback.
 */
export function resolveStoryText(text, memories = []) {
  return resolveStorySegments(text, memories).map(segment => segment.text).join("");
}
